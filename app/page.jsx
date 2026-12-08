"use client";

import { useEffect, useMemo, useState } from "react";

const initialTasks = [
  { id: 1, title: "Read chapter 6: Neural Networks", subject: "Computer Science", due: "2026-12-10", priority: "High", done: false, kind: "Reading" },
  { id: 2, title: "Problem set 4 — integration", subject: "Mathematics", due: "2026-12-11", priority: "High", done: false, kind: "Assignment" },
  { id: 3, title: "Outline research essay", subject: "Psychology", due: "2026-12-13", priority: "Medium", done: false, kind: "Project" },
  { id: 4, title: "Review lecture notes", subject: "Biology", due: "2026-12-09", priority: "Low", done: true, kind: "Revision" },
  { id: 5, title: "Prepare lab report", subject: "Chemistry", due: "2026-12-16", priority: "Medium", done: false, kind: "Assignment" },
  { id: 6, title: "Flashcards: cell structure", subject: "Biology", due: "2026-12-12", priority: "Low", done: false, kind: "Revision" },
];

const subjects = ["Computer Science", "Mathematics", "Psychology", "Biology", "Chemistry"];
const accounts = [
  { id: "jamie", name: "Jamie Parker", email: "jamie@example.com", role: "Student account" },
  { id: "alex", name: "Alex Morgan", email: "alex@example.com", role: "Student account" },
  { id: "taylor", name: "Taylor Kim", email: "taylor@example.com", role: "Student account" },
];
const workspaces = [
  { id: "personal", name: "Personal workspace", description: "Your own tasks and plans" },
  { id: "exam-prep", name: "Exam prep", description: "A separate planning space" },
];
const navItems = [
  { id: "Overview", icon: "grid" },
  { id: "My tasks", icon: "check" },
  { id: "Study planner", icon: "clock" },
  { id: "Calendar", icon: "calendar" },
  { id: "AI assistant", icon: "spark" },
];

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    check: <><path d="m5 12 4 4L19 6" /><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 14 1.1 2.2L22 17l-1.9.8L19 20l-.9-2.2L16 17l2.1-.8L19 14Z" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    down: <path d="m7 10 5 5 5-5" />,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></>,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L5.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1L9 7.4h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.spark}</svg>;
}

function formatDate(dateString, options = { month: "short", day: "numeric" }) {
  if (!dateString) return "No date";
  return new Date(`${dateString}T12:00:00`).toLocaleDateString("en-US", options);
}

function getTodayString() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getContextStorageKey(account, workspace) {
  return `daymark-tasks:${account.id}:${workspace.id}`;
}

function readContextTasks(account, workspace) {
  const saved = window.localStorage.getItem(getContextStorageKey(account, workspace));
  if (saved !== null) {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Saved tasks must be a list.");
    return parsed;
  }

  if (account.id === "jamie" && workspace.id === "personal") {
    const legacy = window.localStorage.getItem("daymark-tasks");
    if (legacy !== null) {
      const parsed = JSON.parse(legacy);
      if (!Array.isArray(parsed)) throw new Error("Saved tasks must be a list.");
      return parsed;
    }
    return initialTasks;
  }

  return [];
}

function TaskModal({ task, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(task || { title: "", subject: subjects[0], due: getTodayString(), priority: "Medium", kind: "Assignment", done: false });
  const [error, setError] = useState("");

  function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Give your task a name before saving.");
      return;
    }
    onSave({ ...form, title: form.title.trim(), id: task?.id ?? Date.now() });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="task-modal" onSubmit={submit}>
        <div className="modal-heading">
          <div><span className="eyebrow">{task ? "KEEP IT MOVING" : "MAKE A LITTLE PROGRESS"}</span><h2>{task ? "Edit task" : "Add a task"}</h2></div>
          <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button>
        </div>
        <label className="field-label">Task name<input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Finish biology notes" /></label>
        {error && <p className="field-error">{error}</p>}
        <div className="form-grid">
          <label className="field-label">Subject<select value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label>
          <label className="field-label">Due date<input type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></label>
          <label className="field-label">Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option>High</option><option>Medium</option><option>Low</option></select></label>
          <label className="field-label">Task type<select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}><option>Assignment</option><option>Reading</option><option>Project</option><option>Revision</option><option>Exam</option></select></label>
        </div>
        <div className="modal-actions">
          {task && <button type="button" className="delete-button" onClick={() => onDelete(task.id)}>Delete task</button>}
          <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button button-primary">{task ? "Save changes" : "Add task"}</button>
        </div>
      </form>
    </div>
  );
}

function TaskRow({ task, onToggle, onEdit, compact = false }) {
  return (
    <div className={`task-row ${task.done ? "is-done" : ""} ${compact ? "task-row-compact" : ""}`}>
      <button className={`task-check ${task.done ? "checked" : ""}`} onClick={() => onToggle(task.id)} aria-label={task.done ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}>{task.done && <span>✓</span>}</button>
      <div className="task-main"><div className="task-title">{task.title}</div><div className="task-meta"><span className={`subject-dot subject-${subjects.indexOf(task.subject) % 5}`} />{task.subject}<span className="meta-divider">·</span>{task.kind}</div></div>
      {!compact && <span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span>}
      <span className={`task-due ${!task.done && task.due < getTodayString() ? "overdue" : ""}`}>{formatDate(task.due)}</span>
      <button className="icon-button task-edit" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}><Icon name="more" size={17} /></button>
    </div>
  );
}

function EmptyState({ title, note }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name="check" size={20} /></span><strong>{title}</strong><span>{note}</span></div>;
}

function AccountMenu({ accounts, currentAccount, onSelect, onSettings }) {
  return (
    <div className="switcher-menu account-menu" role="menu" aria-label="Switch account">
      <div className="switcher-menu-heading"><span>SWITCH ACCOUNT</span><small>Choose a local profile</small></div>
      {accounts.map((account) => (
        <button key={account.id} className={`switcher-option ${currentAccount.id === account.id ? "switcher-option-active" : ""}`} role="menuitem" onClick={() => onSelect(account)}>
          <span className={`avatar switcher-avatar account-avatar-${account.id}`}>{account.name.split(" ").map((part) => part[0]).join("")}</span>
          <span className="switcher-option-copy"><strong>{account.name}</strong><small>{account.email}</small></span>
          {currentAccount.id === account.id && <span className="switcher-selected" aria-label="Current account">✓</span>}
        </button>
      ))}
      <div className="switcher-menu-footer"><span>Profiles are stored on this device.</span><button role="menuitem" onClick={onSettings}><Icon name="settings" size={14} /> Account settings</button></div>
    </div>
  );
}

export default function Home() {
  const [tasks, setTasks] = useState(initialTasks);
  const [currentAccount, setCurrentAccount] = useState(accounts[0]);
  const [currentWorkspace, setCurrentWorkspace] = useState(workspaces[0]);
  const [activePage, setActivePage] = useState("Overview");
  const [modalTask, setModalTask] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All tasks");
  const [monthOffset, setMonthOffset] = useState(0);
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantReply, setAssistantReply] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [openSwitcher, setOpenSwitcher] = useState(null);

  useEffect(() => {
    try {
      const savedAccountId = window.localStorage.getItem("daymark-account");
      const savedWorkspaceId = window.localStorage.getItem("daymark-workspace");
      const account = accounts.find((item) => item.id === savedAccountId) || accounts[0];
      const workspace = workspaces.find((item) => item.id === savedWorkspaceId) || workspaces[0];
      setCurrentAccount(account);
      setCurrentWorkspace(workspace);
      setTasks(readContextTasks(account, workspace));
    } catch (error) {
      console.error("Could not load the saved account context.", error);
    } finally {
      setStorageLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!storageLoaded) return;
    try {
      window.localStorage.setItem(getContextStorageKey(currentAccount, currentWorkspace), JSON.stringify(tasks));
    } catch (error) {
      console.error("Could not save tasks.", error);
    }
  }, [tasks, storageLoaded, currentAccount, currentWorkspace]);

  useEffect(() => {
    function closeSwitcher(event) {
      if (!event.target.closest(".switcher-anchor")) setOpenSwitcher(null);
    }
    function closeOnEscape(event) {
      if (event.key === "Escape") setOpenSwitcher(null);
    }
    document.addEventListener("pointerdown", closeSwitcher);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeSwitcher);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  const completed = tasks.filter((task) => task.done).length;
  const pending = tasks.filter((task) => !task.done);
  const today = getTodayString();
  const dueSoon = pending.filter((task) => task.due >= today).sort((a, b) => a.due.localeCompare(b.due));
  const filteredTasks = useMemo(() => tasks.filter((task) => {
    const matchesSearch = `${task.title} ${task.subject} ${task.kind}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === "All tasks" || (filter === "To do" && !task.done) || (filter === "Completed" && task.done);
    return matchesSearch && matchesFilter;
  }).sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due)), [tasks, search, filter]);

  function saveTask(task) {
    setTasks((current) => current.some((item) => item.id === task.id) ? current.map((item) => item.id === task.id ? task : item) : [task, ...current]);
    setIsAdding(false);
    setModalTask(null);
  }
  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id));
    setModalTask(null);
  }
  function toggleTask(id) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, done: !task.done } : task));
  }
  function navigate(page) {
    setActivePage(page);
    setMobileNavOpen(false);
    setOpenSwitcher(null);
  }
  function switchAccount(account) {
    try {
      setTasks(readContextTasks(account, currentWorkspace));
      setCurrentAccount(account);
      window.localStorage.setItem("daymark-account", account.id);
    } catch (error) {
      console.error("Could not switch accounts.", error);
      return;
    }
    setOpenSwitcher(null);
    setActivePage("Overview");
    setMobileNavOpen(false);
    setSearch("");
    setFilter("All tasks");
  }
  function switchWorkspace(workspace) {
    try {
      setTasks(readContextTasks(currentAccount, workspace));
      setCurrentWorkspace(workspace);
      window.localStorage.setItem("daymark-workspace", workspace.id);
    } catch (error) {
      console.error("Could not switch workspaces.", error);
      return;
    }
    setOpenSwitcher(null);
    setActivePage("Overview");
    setMobileNavOpen(false);
    setSearch("");
    setFilter("All tasks");
  }
  function askAssistant(event) {
    event.preventDefault();
    const urgent = pending.filter((task) => task.due <= new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)).sort((a, b) => a.due.localeCompare(b.due));
    const first = urgent[0] || pending[0];
    if (!assistantPrompt.trim()) {
      setAssistantReply(first ? `You have ${pending.length} open ${pending.length === 1 ? "task" : "tasks"}. Start with “${first.title}”${first.due ? `, due ${formatDate(first.due)}` : ""}. Try a focused 25-minute session, then take a 5-minute break.` : "You’ve cleared your task list — enjoy the breathing room, or add something you’d like to work on next." );
    } else {
      setAssistantReply(first ? `Based on your ${pending.length} open tasks, I’d start with “${first.title}” (${first.subject}). Break it into one small step, work for 25 minutes, then take a short break. Your question: “${assistantPrompt.trim()}” — try tying it to a specific topic for a more focused study plan.` : `You’re all caught up. Add a task or topic and I can help you make a study plan for it.`);
    }
  }

  const monthDate = new Date(new Date().getFullYear(), new Date().getMonth() + monthOffset, 1);
  const monthDays = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 0).getDate();
  const monthStart = (monthDate.getDay() + 6) % 7;
  const monthCells = [...Array(monthStart).fill(null), ...Array.from({ length: monthDays }, (_, i) => i + 1)];
  while (monthCells.length % 7) monthCells.push(null);
  const selectedMonthTasks = tasks.filter((task) => {
    const date = new Date(`${task.due}T12:00:00`);
    return date.getMonth() === monthDate.getMonth() && date.getFullYear() === monthDate.getFullYear();
  });
  const todayDate = new Date();
  const weekStart = new Date(todayDate);
  weekStart.setDate(todayDate.getDate() - ((todayDate.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return date;
  });

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <a className="brand" href="#" onClick={(e) => { e.preventDefault(); navigate("Overview"); }}><span className="brand-mark"><span /></span><span>daymark<span className="brand-period">.</span></span></a>
        <div className="workspace-label">WORKSPACE</div>
        <div className="switcher-anchor workspace-anchor">
          <button className="workspace-switch" aria-haspopup="menu" aria-expanded={openSwitcher === "workspace"} onClick={() => setOpenSwitcher(openSwitcher === "workspace" ? null : "workspace")}><span className="avatar avatar-small">{currentAccount.name.split(" ").map((part) => part[0]).join("")}</span><span><strong>{currentWorkspace.id === "personal" ? `${currentAccount.name.split(" ")[0]}’s space` : currentWorkspace.name}</strong><small>{currentWorkspace.name}</small></span><Icon name="down" size={15} /></button>
          {openSwitcher === "workspace" && <div className="switcher-menu workspace-menu" role="menu" aria-label="Switch workspace"><div className="switcher-menu-heading"><span>YOUR WORKSPACES</span><small>Keep plans in separate spaces</small></div>{workspaces.map((workspace) => <button key={workspace.id} className={`switcher-option ${currentWorkspace.id === workspace.id ? "switcher-option-active" : ""}`} role="menuitem" onClick={() => switchWorkspace(workspace)}><span className="workspace-option-mark"><Icon name="grid" size={15} /></span><span className="switcher-option-copy"><strong>{workspace.id === "personal" ? `${currentAccount.name.split(" ")[0]}’s space` : workspace.name}</strong><small>{workspace.description}</small></span>{currentWorkspace.id === workspace.id && <span className="switcher-selected" aria-label="Current workspace">✓</span>}</button>)}</div>}
        </div>
        <div className="nav-section-label">MENU</div>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => <button key={item.id} className={`nav-item ${activePage === item.id ? "nav-active" : ""}`} onClick={() => navigate(item.id)}><Icon name={item.icon} size={18} /><span>{item.id}</span>{item.id === "My tasks" && <span className="nav-count">{pending.length}</span>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="weekly-card"><div className="weekly-card-top"><span>This week</span><span className="weekly-spark"><Icon name="spark" size={15} /></span></div><strong>{completed}<span>/{tasks.length}</span></strong><p>tasks completed</p><div className="progress-track"><span style={{ width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }} /></div><div className="weekly-caption">{completed === tasks.length && tasks.length ? "Everything wrapped up!" : "A little progress adds up."}</div></div>
          <button className={`nav-item settings-link ${activePage === "Settings" ? "nav-active" : ""}`} onClick={() => navigate("Settings")}><Icon name="settings" size={18} /><span>Settings</span></button>
          <div className="user-profile switcher-anchor">
            <button className="profile-trigger" aria-haspopup="menu" aria-expanded={openSwitcher === "account-sidebar"} onClick={() => setOpenSwitcher(openSwitcher === "account-sidebar" ? null : "account-sidebar")}><span className={`avatar account-avatar-${currentAccount.id}`}>{currentAccount.name.split(" ").map((part) => part[0]).join("")}</span><span className="profile-copy"><strong>{currentAccount.name}</strong><small>{currentAccount.role}</small></span></button>
            <button className="icon-button profile-menu" aria-label="Switch account" aria-haspopup="menu" aria-expanded={openSwitcher === "account-sidebar"} onClick={() => setOpenSwitcher(openSwitcher === "account-sidebar" ? null : "account-sidebar")}><Icon name="more" /></button>
            {openSwitcher === "account-sidebar" && <AccountMenu accounts={accounts} currentAccount={currentAccount} onSelect={switchAccount} onSettings={() => navigate("Settings")} />}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" aria-label="Toggle navigation" onClick={() => setMobileNavOpen(!mobileNavOpen)}><span className="menu-lines">☰</span></button>
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={14} /><strong>{activePage}</strong></div>
          <div className="topbar-right"><span className="today-label">{new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span><button className="icon-button notification-button" aria-label="Notifications"><Icon name="bell" size={19} /><i /></button><div className="switcher-anchor header-account-anchor"><button className={`avatar top-avatar account-avatar-${currentAccount.id}`} aria-label={`Switch account, current account ${currentAccount.name}`} aria-haspopup="menu" aria-expanded={openSwitcher === "account-header"} onClick={() => setOpenSwitcher(openSwitcher === "account-header" ? null : "account-header")}>{currentAccount.name.split(" ").map((part) => part[0]).join("")}</button>{openSwitcher === "account-header" && <AccountMenu accounts={accounts} currentAccount={currentAccount} onSelect={switchAccount} onSettings={() => navigate("Settings")} />}</div></div>
        </header>

        <div className="page-content">
          {activePage === "Overview" && <section className="dashboard-page">
            <div className="welcome-row"><div><div className="eyebrow welcome-eyebrow">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase()} <span className="eyebrow-line" /></div><h1>A fresh week, <span>{currentAccount.name.split(" ")[0]}.</span></h1><p className="page-intro">Make space for what matters. You’ve got this.</p></div><button className="button button-primary add-task-button" onClick={() => setIsAdding(true)}><Icon name="plus" size={17} /> Add a task</button></div>
            <div className="stat-grid">
              <article className="stat-card stat-total"><div className="stat-label">Total tasks <span className="stat-icon"><Icon name="book" size={17} /></span></div><div className="stat-value">{tasks.length.toString().padStart(2, "0")}</div><div className="stat-note">Across all your subjects</div></article>
              <article className="stat-card stat-pending"><div className="stat-label">To do <span className="stat-icon"><Icon name="clock" size={17} /></span></div><div className="stat-value">{pending.length.toString().padStart(2, "0")}</div><div className="stat-note"><span className="tiny-dot" /> Keep the momentum going</div></article>
              <article className="stat-card stat-completed"><div className="stat-label">Completed <span className="stat-icon"><Icon name="check" size={17} /></span></div><div className="stat-value">{completed.toString().padStart(2, "0")}</div><div className="stat-note">Nice work, keep it up</div></article>
              <article className="stat-card stat-progress"><div className="stat-label">Your progress <span className="stat-icon"><Icon name="arrow" size={16} /></span></div><div className="progress-value">{tasks.length ? Math.round(completed / tasks.length * 100) : 0}<span>%</span></div><div className="mini-progress"><span style={{ width: `${tasks.length ? completed / tasks.length * 100 : 0}%` }} /></div><div className="stat-note">You’re building good habits</div></article>
            </div>
            <div className="dashboard-grid">
              <section className="panel tasks-panel">
                <div className="panel-heading"><div><span className="eyebrow">THE IMPORTANT STUFF</span><h2>Coming up</h2></div><button className="text-link" onClick={() => navigate("My tasks")}>All tasks <Icon name="chevron" size={15} /></button></div>
                <div className="task-list">{dueSoon.slice(0, 4).map((task) => <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={setModalTask} compact />)}{!dueSoon.length && <EmptyState title="All caught up!" note="Add a task whenever you’re ready." />}</div>
                {dueSoon.length > 4 && <button className="view-all-link" onClick={() => navigate("My tasks")}>See all {dueSoon.length} upcoming tasks <Icon name="chevron" size={14} /></button>}
              </section>
              <section className="panel focus-panel">
                <div className="panel-heading"><div><span className="eyebrow">A GENTLE NUDGE</span><h2>Today’s focus</h2></div><span className="focus-icon"><Icon name="spark" size={19} /></span></div>
                <div className="focus-date"><span className="focus-date-icon"><Icon name="calendar" size={17} /></span><span>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</span></div>
                <p className="focus-description">{pending.length ? <>You have <strong>{pending.length} things</strong> on your plate. Start small and give your attention to one thing at a time.</> : <>Your task list is clear. Use this time to rest, or get ahead on something you care about.</>}</p>
                <div className="focus-tip"><span className="tip-mark">✳</span><span><strong>Little tip</strong>Try a 25-minute focus session, then step away for a short break.</span></div>
                <button className="focus-button" onClick={() => navigate("Study planner")}>Plan a study session <Icon name="arrow" size={15} /></button>
              </section>
              <section className="panel planner-preview">
                <div className="panel-heading"><div><span className="eyebrow">FIND YOUR RHYTHM</span><h2>This week</h2></div><button className="text-link" onClick={() => navigate("Study planner")}>Study planner <Icon name="chevron" size={15} /></button></div>
                <div className="week-strip">{weekDays.map((date, index) => <button key={index} className={`week-day ${date.toDateString() === todayDate.toDateString() ? "week-day-today" : ""}`} onClick={() => navigate("Study planner")}><span>{date.toLocaleDateString("en-US", { weekday: "short" })}</span><strong>{date.getDate()}</strong><i className={tasks.some((task) => new Date(`${task.due}T12:00:00`).toDateString() === date.toDateString() && !task.done) ? "day-has-task" : ""} /></button>)}</div>
                <div className="week-summary"><span><span className="legend-dot" /> Upcoming deadlines</span><strong>{dueSoon.filter((task) => new Date(`${task.due}T12:00:00`) >= weekStart && new Date(`${task.due}T12:00:00`) < new Date(weekStart.getTime() + 7 * 86400000)).length} this week</strong></div>
              </section>
              <section className="assistant-banner"><div className="assistant-banner-icon"><Icon name="spark" size={21} /></div><div className="assistant-banner-copy"><span>YOUR STUDY SIDEKICK</span><strong>A little help goes a long way.</strong><p>Get a fresh perspective on your study plan, whenever you need it.</p></div><button className="assistant-cta" onClick={() => navigate("AI assistant")}>Meet your assistant <Icon name="arrow" size={16} /></button><div className="banner-decoration banner-decoration-one" /><div className="banner-decoration banner-decoration-two" /></section>
            </div>
          </section>}

          {activePage === "My tasks" && <section className="subpage"><div className="subpage-title-row"><div><span className="eyebrow">ONE THING AT A TIME</span><h1>My tasks</h1><p className="page-intro">All your coursework, in one calm little place.</p></div><button className="button button-primary" onClick={() => setIsAdding(true)}><Icon name="plus" size={17} /> Add a task</button></div><div className="panel full-panel"><div className="task-toolbar"><div className="filter-tabs">{["All tasks", "To do", "Completed"].map((item) => <button key={item} className={filter === item ? "filter-active" : ""} onClick={() => setFilter(item)}>{item}<span>{item === "All tasks" ? tasks.length : item === "To do" ? pending.length : completed}</span></button>)}</div><label className="search-field"><Icon name="search" size={16} /><input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} /></label></div><div className="task-list full-task-list">{filteredTasks.map((task) => <TaskRow key={task.id} task={task} onToggle={toggleTask} onEdit={setModalTask} />)}{!filteredTasks.length && <EmptyState title="No tasks found" note="Try another search or add a new task." />}</div></div></section>}

          {activePage === "Study planner" && <section className="subpage"><div className="subpage-title-row"><div><span className="eyebrow">MAKE TIME FOR YOU</span><h1>Study planner</h1><p className="page-intro">A little structure can make a big difference.</p></div><button className="button button-primary" onClick={() => setIsAdding(true)}><Icon name="plus" size={17} /> Plan a session</button></div><div className="panel full-panel planner-page-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR WEEK AT A GLANCE</span><h2>{weekDays[0].toLocaleDateString("en-US", { month: "long", day: "numeric" })} – {weekDays[6].toLocaleDateString("en-US", { month: "long", day: "numeric" })}</h2></div><span className="current-week-label">THIS WEEK</span></div><div className="planner-week-grid">{weekDays.map((date, index) => { const dayTasks = tasks.filter((task) => new Date(`${task.due}T12:00:00`).toDateString() === date.toDateString()); return <div className={`planner-day ${date.toDateString() === todayDate.toDateString() ? "planner-day-today" : ""}`} key={index}><div className="planner-day-heading"><span>{date.toLocaleDateString("en-US", { weekday: "short" })}</span><strong>{date.getDate()}</strong></div>{dayTasks.map((task) => <button key={task.id} className={`planner-event subject-bg-${subjects.indexOf(task.subject) % 5} ${task.done ? "event-done" : ""}`} onClick={() => setModalTask(task)}><strong>{task.title}</strong><span>{task.subject}</span></button>)}{!dayTasks.length && <button className="add-session-placeholder" onClick={() => setIsAdding(true)}><Icon name="plus" size={13} /><span>Add task</span></button>}</div>; })}</div></div><div className="planner-note"><span className="focus-icon"><Icon name="spark" size={17} /></span><span><strong>Keep it flexible.</strong> Your plan is here to support you, not add pressure. Move things around as you need.</span></div></section>}

          {activePage === "Calendar" && <section className="subpage"><div className="subpage-title-row"><div><span className="eyebrow">THE BIG PICTURE</span><h1>Your calendar</h1><p className="page-intro">See what’s coming up, then take it one day at a time.</p></div><button className="button button-primary" onClick={() => setIsAdding(true)}><Icon name="plus" size={17} /> Add a task</button></div><div className="panel full-panel calendar-panel"><div className="calendar-heading"><div><span className="eyebrow">MONTH VIEW</span><h2>{monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2></div><div className="calendar-nav"><button className="icon-button calendar-prev" aria-label="Previous month" onClick={() => setMonthOffset((value) => value - 1)}><Icon name="chevron" size={17} /></button><button className="button button-quiet today-button" onClick={() => setMonthOffset(0)}>Today</button><button className="icon-button" aria-label="Next month" onClick={() => setMonthOffset((value) => value + 1)}><Icon name="chevron" size={17} /></button></div></div><div className="calendar-grid">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <div className="calendar-weekday" key={day}>{day}</div>)}{monthCells.map((day, index) => { const dayTasks = day && selectedMonthTasks.filter((task) => Number(task.due.slice(-2)) === day); const isToday = day && monthDate.getMonth() === todayDate.getMonth() && monthDate.getFullYear() === todayDate.getFullYear() && day === todayDate.getDate(); return <div key={index} className={`calendar-cell ${!day ? "calendar-blank" : ""} ${isToday ? "calendar-today" : ""}`}><span className="calendar-day-number">{day && <>{day}</>}</span>{dayTasks?.slice(0, 2).map((task) => <button key={task.id} className={`calendar-event subject-bg-${subjects.indexOf(task.subject) % 5} ${task.done ? "event-done" : ""}`} onClick={() => setModalTask(task)}>{task.title}</button>)}{dayTasks?.length > 2 && <span className="more-events">+{dayTasks.length - 2} more</span>}</div>; })}</div><div className="calendar-legend">{subjects.slice(0, 5).map((subject, index) => <span key={subject}><i className={`subject-dot subject-${index}`} />{subject}</span>)}</div></div></section>}

          {activePage === "AI assistant" && <section className="subpage assistant-page"><div className="subpage-title-row"><div><span className="eyebrow">A STUDY BUDDY, IN YOUR CORNER</span><h1>Study assistant</h1><p className="page-intro">Thoughtful nudges to help you find your next step.</p></div><span className="assistant-online"><i /> HERE WHEN YOU NEED</span></div><div className="assistant-layout"><div className="panel chat-panel"><div className="chat-heading"><div className="assistant-avatar"><Icon name="spark" size={20} /></div><div><strong>Your study sidekick</strong><span>Here to help you find your flow</span></div><span className="online-dot" /></div><div className="chat-body"><div className="chat-date">A FRESH START</div><div className="chat-message assistant-message"><div className="message-avatar"><Icon name="spark" size={14} /></div><div><p>Hey {currentAccount.name.split(" ")[0]}! I’ve got your back. I can help you figure out what to study next or make a plan that feels manageable.</p><span>Just now</span></div></div>{assistantReply && <div className="chat-message assistant-message"><div className="message-avatar"><Icon name="spark" size={14} /></div><div><p>{assistantReply}</p><span>Just now</span></div></div>}<div className="suggestion-label">A FEW IDEAS TO GET STARTED</div><div className="suggestion-chips"><button onClick={() => setAssistantPrompt("What should I focus on first?")}>What should I focus on first?</button><button onClick={() => setAssistantPrompt("Help me make a study plan")}>Help me make a study plan</button><button onClick={() => setAssistantPrompt("How can I beat procrastination?")}>Help me beat procrastination</button></div></div><form className="chat-input-area" onSubmit={askAssistant}><input value={assistantPrompt} onChange={(e) => setAssistantPrompt(e.target.value)} placeholder="Ask for a study tip or a little guidance..." /><button className="send-button" type="submit" aria-label="Send message"><Icon name="send" size={17} /></button><span className="chat-disclaimer">Your assistant uses your task list to offer practical study prompts.</span></form></div><aside className="assistant-sidebar"><div className="panel workload-card"><span className="eyebrow">YOUR WORKLOAD</span><h3>You’re doing just fine.</h3><p>Progress isn’t always a straight line. Here’s what’s on your plate right now.</p><div className="workload-stat"><span>Open tasks</span><strong>{pending.length}</strong></div><div className="workload-stat"><span>Completed</span><strong>{completed}</strong></div><div className="workload-stat"><span>Next deadline</span><strong>{dueSoon[0] ? formatDate(dueSoon[0].due) : "All clear"}</strong></div></div><div className="kindness-card"><span>✳</span><p>“You don’t have to see the whole staircase, just take the first step.”</p><small>ONE STEP AT A TIME</small></div></aside></div></section>}

          {activePage === "Settings" && <section className="subpage"><div className="subpage-title-row"><div><span className="eyebrow">MAKE YOURSELF AT HOME</span><h1>Settings</h1><p className="page-intro">A few details about your Daymark space.</p></div></div><div className="panel settings-panel"><div className="settings-profile"><div className={`avatar settings-avatar account-avatar-${currentAccount.id}`}>{currentAccount.name.split(" ").map((part) => part[0]).join("")}</div><div><h2>{currentAccount.name}</h2><p>{currentAccount.role} · {currentWorkspace.id === "personal" ? `${currentAccount.name.split(" ")[0]}’s space` : currentWorkspace.name}</p></div></div><div className="settings-divider" /><div className="settings-row"><div><strong>Your data stays yours</strong><p>Your tasks are saved in this browser on this device.</p></div><span className="local-badge"><i /> SAVED LOCALLY</span></div><div className="settings-divider" /><div className="settings-row"><div><strong>Clear all tasks</strong><p>Remove your tasks from this browser. This can’t be undone.</p></div><button className="delete-button" onClick={() => { if (window.confirm("Delete all tasks? This cannot be undone.")) setTasks([]); }}>Clear tasks</button></div></div></section>}
        </div>
      </main>
      {(isAdding || modalTask) && <TaskModal key={modalTask?.id || "new"} task={modalTask} onClose={() => { setIsAdding(false); setModalTask(null); }} onSave={saveTask} onDelete={deleteTask} />}
      {mobileNavOpen && <button className="mobile-nav-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    </div>
  );
}
