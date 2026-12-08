"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { accounts, workspaces } from "../lib/taskData";

const TaskContext = createContext(null);

function tasksUrl(account, workspace, params = {}) {
  const search = new URLSearchParams({
    accountId: account.id,
    workspaceId: workspace.id,
    ...params,
  });
  return `/api/tasks?${search.toString()}`;
}

async function readResponse(response) {
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The task request failed.");
  return result;
}

export function TaskProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const [currentAccount, setCurrentAccount] = useState(accounts[0]);
  const [currentWorkspace, setCurrentWorkspace] = useState(workspaces[0]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");

  useEffect(() => {
    try {
      const savedAccountId = window.localStorage.getItem("daymark-account");
      const savedWorkspaceId = window.localStorage.getItem("daymark-workspace");
      setCurrentAccount(accounts.find((account) => account.id === savedAccountId) || accounts[0]);
      setCurrentWorkspace(workspaces.find((workspace) => workspace.id === savedWorkspaceId) || workspaces[0]);
    } catch (error) {
      console.error("Could not load the saved account context.", error);
      setTasksError("Could not restore the saved account and workspace.");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadTasks() {
      setTasksLoading(true);
      setTasksError("");
      setTasks([]);
      try {
        const response = await fetch(tasksUrl(currentAccount, currentWorkspace), { signal: controller.signal });
        let result = await readResponse(response);
        if (!Array.isArray(result.tasks)) throw new Error("The task API returned an invalid list.");
        const scopedLegacyKey = `daymark-tasks:${currentAccount.id}:${currentWorkspace.id}`;
        const legacyKey = currentAccount.id === "jamie" && currentWorkspace.id === "personal" ? "daymark-tasks" : null;
        const legacyKeyToImport = window.localStorage.getItem(scopedLegacyKey) !== null
          ? scopedLegacyKey
          : legacyKey && window.localStorage.getItem(legacyKey) !== null ? legacyKey : null;
        if (legacyKeyToImport) {
          const legacyTasks = JSON.parse(window.localStorage.getItem(legacyKeyToImport));
          if (!Array.isArray(legacyTasks)) throw new Error("Saved tasks must be a list.");
          const importResponse = await fetch(tasksUrl(currentAccount, currentWorkspace, { replace: "true" }), {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tasks: legacyTasks }),
            signal: controller.signal,
          });
          result = await readResponse(importResponse);
          if (!Array.isArray(result.tasks)) throw new Error("The task API returned an invalid imported list.");
          window.localStorage.removeItem(legacyKeyToImport);
          if (legacyKeyToImport === scopedLegacyKey && legacyKey) window.localStorage.removeItem(legacyKey);
        }
        setTasks(result.tasks);
      } catch (error) {
        if (error.name !== "AbortError") {
          setTasksError(error.message);
          console.error("Could not load tasks.", error);
        }
      } finally {
        if (!controller.signal.aborted) setTasksLoading(false);
      }
    }
    loadTasks();
    return () => controller.abort();
  }, [currentAccount, currentWorkspace]);

  const switchAccount = useCallback((account) => {
    setCurrentAccount(account);
    setTasksError("");
    try {
      window.localStorage.setItem("daymark-account", account.id);
    } catch (error) {
      console.error("Could not save the selected account.", error);
      setTasksError("The account changed, but this browser could not save the selection.");
    }
  }, []);

  const switchWorkspace = useCallback((workspace) => {
    setCurrentWorkspace(workspace);
    setTasksError("");
    try {
      window.localStorage.setItem("daymark-workspace", workspace.id);
    } catch (error) {
      console.error("Could not save the selected workspace.", error);
      setTasksError("The workspace changed, but this browser could not save the selection.");
    }
  }, []);

  const saveTask = useCallback(async (task) => {
    setTasksError("");
    const isEditing = tasks.some((item) => item.id === task.id);
    try {
      const response = await fetch(tasksUrl(currentAccount, currentWorkspace), {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task),
      });
      const result = await readResponse(response);
      setTasks((current) => isEditing
        ? current.map((item) => item.id === result.task.id ? result.task : item)
        : [result.task, ...current]);
      return true;
    } catch (error) {
      setTasksError(error.message);
      console.error("Could not save the task.", error);
      return false;
    }
  }, [currentAccount, currentWorkspace, tasks]);

  const deleteTask = useCallback(async (id) => {
    setTasksError("");
    try {
      const response = await fetch(tasksUrl(currentAccount, currentWorkspace, { id: String(id) }), { method: "DELETE" });
      await readResponse(response);
      setTasks((current) => current.filter((task) => task.id !== id));
      return true;
    } catch (error) {
      setTasksError(error.message);
      console.error("Could not delete the task.", error);
      return false;
    }
  }, [currentAccount, currentWorkspace]);

  const toggleTask = useCallback(async (id) => {
    const task = tasks.find((item) => item.id === id);
    if (!task) return false;
    return saveTask({ ...task, done: !task.done });
  }, [saveTask, tasks]);

  const clearTasks = useCallback(async () => {
    setTasksError("");
    try {
      const response = await fetch(tasksUrl(currentAccount, currentWorkspace, { clear: "true" }), { method: "DELETE" });
      await readResponse(response);
      setTasks([]);
      return true;
    } catch (error) {
      setTasksError(error.message);
      console.error("Could not clear tasks.", error);
      return false;
    }
  }, [currentAccount, currentWorkspace]);

  const value = {
    tasks,
    tasksLoading,
    tasksError,
    clearTasksError: () => setTasksError(""),
    currentAccount,
    currentWorkspace,
    switchAccount,
    switchWorkspace,
    saveTask,
    deleteTask,
    toggleTask,
    clearTasks,
  };

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}

export function useTaskContext() {
  const context = useContext(TaskContext);
  if (!context) throw new Error("useTaskContext must be used within a TaskProvider.");
  return context;
}
