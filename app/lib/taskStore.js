import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { initialTasks } from "./taskData";

const storePath = path.join(process.cwd(), ".data", "tasks.json");
let operationQueue = Promise.resolve();
let database;
let schemaReady;

function getDatabase() {
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("DATABASE_URL must be configured for production task storage.");
    }
    return null;
  }
  if (!database) database = neon(process.env.DATABASE_URL);
  return database;
}

async function ensureSchema(sql) {
  if (!schemaReady) {
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS daymark_task_lists (
        account_id TEXT NOT NULL,
        workspace_id TEXT NOT NULL,
        tasks JSONB NOT NULL DEFAULT '[]'::jsonb,
        PRIMARY KEY (account_id, workspace_id)
      )
    `.catch((error) => {
      schemaReady = undefined;
      throw error;
    });
  }
  await schemaReady;
}

async function ensureList(sql, scope) {
  const defaults = scope.accountId === "jamie" && scope.workspaceId === "personal" ? initialTasks : [];
  await sql`
    INSERT INTO daymark_task_lists (account_id, workspace_id, tasks)
    VALUES (${scope.accountId}, ${scope.workspaceId}, ${JSON.stringify(defaults)}::jsonb)
    ON CONFLICT (account_id, workspace_id) DO NOTHING
  `;
}

function withStoreLock(operation) {
  const result = operationQueue.then(operation, operation);
  operationQueue = result.then(() => undefined, () => undefined);
  return result;
}

async function readStore() {
  try {
    return JSON.parse(await readFile(storePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}

async function writeStore(store) {
  await mkdir(path.dirname(storePath), { recursive: true });
  const temporaryPath = `${storePath}.${randomUUID()}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(store, null, 2), "utf8");
  await rename(temporaryPath, storePath);
}

export async function getTasks(scope) {
  const sql = getDatabase();
  if (sql) {
    await ensureSchema(sql);
    await ensureList(sql, scope);
    const [row] = await sql`
      SELECT tasks FROM daymark_task_lists
      WHERE account_id = ${scope.accountId} AND workspace_id = ${scope.workspaceId}
    `;
    return row.tasks;
  }
  return withStoreLock(async () => {
    const store = await readStore();
    const key = `${scope.accountId}:${scope.workspaceId}`;
    return store[key] || (key === "jamie:personal" ? initialTasks : []);
  });
}

export async function createTask(scope, task) {
  const created = { ...task, id: randomUUID() };
  const sql = getDatabase();
  if (sql) {
    await ensureSchema(sql);
    await ensureList(sql, scope);
    await sql`
      UPDATE daymark_task_lists
      SET tasks = jsonb_build_array(${JSON.stringify(created)}::jsonb) || tasks
      WHERE account_id = ${scope.accountId} AND workspace_id = ${scope.workspaceId}
    `;
    return created;
  }
  return withStoreLock(async () => {
    const store = await readStore();
    const key = `${scope.accountId}:${scope.workspaceId}`;
    const tasks = store[key] || (key === "jamie:personal" ? initialTasks : []);
    store[key] = [created, ...tasks];
    await writeStore(store);
    return created;
  });
}

export async function updateTask(scope, task) {
  const sql = getDatabase();
  if (sql) {
    await ensureSchema(sql);
    await ensureList(sql, scope);
    const [row] = await sql`
      UPDATE daymark_task_lists AS task_list
      SET tasks = (
        SELECT COALESCE(
          jsonb_agg(
            CASE WHEN item ->> 'id' = ${String(task.id)}
              THEN ${JSON.stringify(task)}::jsonb
              ELSE item
            END ORDER BY ordinal
          ),
          '[]'::jsonb
        )
        FROM jsonb_array_elements(task_list.tasks) WITH ORDINALITY AS entry(item, ordinal)
      )
      WHERE task_list.account_id = ${scope.accountId}
        AND task_list.workspace_id = ${scope.workspaceId}
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(task_list.tasks) AS entry(item)
          WHERE entry.item ->> 'id' = ${String(task.id)}
        )
      RETURNING task_list.tasks
    `;
    return row ? task : null;
  }
  return withStoreLock(async () => {
    const store = await readStore();
    const key = `${scope.accountId}:${scope.workspaceId}`;
    const tasks = store[key] || (key === "jamie:personal" ? initialTasks : []);
    const index = tasks.findIndex((item) => String(item.id) === String(task.id));
    if (index === -1) return null;
    const updated = tasks.map((item, taskIndex) => taskIndex === index ? task : item);
    store[key] = updated;
    await writeStore(store);
    return updated[index];
  });
}

export async function replaceTasks(scope, tasks) {
  const sql = getDatabase();
  if (sql) {
    await ensureSchema(sql);
    await ensureList(sql, scope);
    const [row] = await sql`
      UPDATE daymark_task_lists
      SET tasks = ${JSON.stringify(tasks)}::jsonb
      WHERE account_id = ${scope.accountId} AND workspace_id = ${scope.workspaceId}
      RETURNING tasks
    `;
    return row.tasks;
  }
  return withStoreLock(async () => {
    const store = await readStore();
    const key = `${scope.accountId}:${scope.workspaceId}`;
    store[key] = tasks;
    await writeStore(store);
    return tasks;
  });
}

export async function removeTask(scope, id) {
  const sql = getDatabase();
  if (sql) {
    await ensureSchema(sql);
    await ensureList(sql, scope);
    const [row] = await sql`
      UPDATE daymark_task_lists AS task_list
      SET tasks = COALESCE(
        (
          SELECT jsonb_agg(item ORDER BY ordinal)
          FROM jsonb_array_elements(task_list.tasks) WITH ORDINALITY AS entry(item, ordinal)
          WHERE item ->> 'id' <> ${String(id)}
        ),
        '[]'::jsonb
      )
      WHERE task_list.account_id = ${scope.accountId}
        AND task_list.workspace_id = ${scope.workspaceId}
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(task_list.tasks) AS entry(item)
          WHERE entry.item ->> 'id' = ${String(id)}
        )
      RETURNING TRUE AS removed
    `;
    return Boolean(row);
  }
  return withStoreLock(async () => {
    const store = await readStore();
    const key = `${scope.accountId}:${scope.workspaceId}`;
    const tasks = store[key] || (key === "jamie:personal" ? initialTasks : []);
    const updated = tasks.filter((task) => String(task.id) !== String(id));
    if (updated.length === tasks.length) return false;
    store[key] = updated;
    await writeStore(store);
    return true;
  });
}

export async function removeAllTasks(scope) {
  const sql = getDatabase();
  if (sql) {
    await ensureSchema(sql);
    await ensureList(sql, scope);
    await sql`
      UPDATE daymark_task_lists
      SET tasks = '[]'::jsonb
      WHERE account_id = ${scope.accountId} AND workspace_id = ${scope.workspaceId}
    `;
    return;
  }
  return withStoreLock(async () => {
    const store = await readStore();
    store[`${scope.accountId}:${scope.workspaceId}`] = [];
    await writeStore(store);
  });
}
