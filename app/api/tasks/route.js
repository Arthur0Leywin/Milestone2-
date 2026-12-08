import { accounts, subjects, workspaces } from "../../lib/taskData";
import { createTask, getTasks, removeAllTasks, removeTask, replaceTasks, updateTask } from "../../lib/taskStore";

const priorities = new Set(["High", "Medium", "Low"]);
const taskKinds = new Set(["Assignment", "Reading", "Project", "Revision", "Exam"]);
const accountIds = new Set(accounts.map((account) => account.id));
const workspaceIds = new Set(workspaces.map((workspace) => workspace.id));

function jsonError(message, status) {
  return Response.json({ error: message }, { status });
}

function getScope(request) {
  const url = new URL(request.url);
  const accountId = url.searchParams.get("accountId");
  const workspaceId = url.searchParams.get("workspaceId");
  if (!accountIds.has(accountId) || !workspaceIds.has(workspaceId)) return null;
  return { url, accountId, workspaceId };
}

function validateTask(value, requireId = false) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "Provide a task object.";
  if (typeof value.title !== "string" || !value.title.trim() || value.title.trim().length > 200) return "Task name must be between 1 and 200 characters.";
  if (!subjects.includes(value.subject)) return "Choose a valid subject.";
  if (typeof value.due !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value.due)) return "Provide a valid due date.";
  const dueDate = new Date(`${value.due}T00:00:00.000Z`);
  if (Number.isNaN(dueDate.getTime()) || dueDate.toISOString().slice(0, 10) !== value.due) return "Provide a valid due date.";
  if (!priorities.has(value.priority)) return "Choose a valid priority.";
  if (!taskKinds.has(value.kind)) return "Choose a valid task type.";
  if (typeof value.done !== "boolean") return "Task completion status must be true or false.";
  if (requireId && (value.id === undefined || value.id === null || String(value.id).length > 100)) return "Task ID is required.";
  return null;
}

export async function GET(request) {
  const scope = getScope(request);
  if (!scope) return jsonError("Choose a valid account and workspace.", 400);
  try {
    return Response.json({ tasks: await getTasks(scope) });
  } catch (error) {
    console.error("Task API could not read its data store.", error);
    return jsonError("Tasks could not be loaded.", 500);
  }
}

export async function POST(request) {
  const scope = getScope(request);
  if (!scope) return jsonError("Choose a valid account and workspace.", 400);
  let task;
  try {
    task = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  const validationError = validateTask(task);
  if (validationError) return jsonError(validationError, 400);
  try {
    return Response.json({ task: await createTask(scope, { ...task, title: task.title.trim() }) }, { status: 201 });
  } catch (error) {
    console.error("Task API could not create a task.", error);
    return jsonError("The task could not be saved.", 500);
  }
}

export async function PUT(request) {
  const scope = getScope(request);
  if (!scope) return jsonError("Choose a valid account and workspace.", 400);
  let task;
  try {
    task = await request.json();
  } catch {
    return jsonError("Request body must be valid JSON.", 400);
  }
  if (scope.url.searchParams.get("replace") === "true") {
    if (!Array.isArray(task?.tasks) || task.tasks.length > 500) return jsonError("Provide a list of up to 500 tasks.", 400);
    const validationError = task.tasks.map((item) => validateTask(item, true)).find(Boolean);
    if (validationError) return jsonError(validationError, 400);
    const uniqueIds = new Set(task.tasks.map((item) => String(item.id)));
    if (uniqueIds.size !== task.tasks.length) return jsonError("Task IDs must be unique.", 400);
    try {
      const tasks = await replaceTasks(scope, task.tasks.map((item) => ({ ...item, title: item.title.trim() })));
      return Response.json({ tasks });
    } catch (error) {
      console.error("Task API could not import saved tasks.", error);
      return jsonError("Saved tasks could not be imported.", 500);
    }
  }
  const validationError = validateTask(task, true);
  if (validationError) return jsonError(validationError, 400);
  try {
    const updated = await updateTask(scope, { ...task, title: task.title.trim() });
    return updated ? Response.json({ task: updated }) : jsonError("Task not found.", 404);
  } catch (error) {
    console.error("Task API could not update a task.", error);
    return jsonError("The task could not be updated.", 500);
  }
}

export async function DELETE(request) {
  const scope = getScope(request);
  if (!scope) return jsonError("Choose a valid account and workspace.", 400);
  const id = scope.url.searchParams.get("id");
  try {
    if (scope.url.searchParams.get("clear") === "true") {
      await removeAllTasks(scope);
      return Response.json({ success: true });
    }
    if (!id) return jsonError("Task ID is required.", 400);
    const removed = await removeTask(scope, id);
    return removed ? Response.json({ success: true }) : jsonError("Task not found.", 404);
  } catch (error) {
    console.error("Task API could not delete tasks.", error);
    return jsonError("The task could not be deleted.", 500);
  }
}
