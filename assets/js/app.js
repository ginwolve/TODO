/*
 * Daily Todo — read-only Markdown dashboard
 * Edit the CONFIG block to match your GitHub Pages repository.
 */
const CONFIG = {
  // Leave as "." when index.html and the Markdown files are in the same Pages site.
  basePath: ".",
  tasksFile: "TODO.md",
  inboxFile: "INBOX.md",
  historyIndexFile: "daily/INDEX.md",
  // Optional label displayed in the footer.
  repositoryLabel: "Markdown · GitHub Pages"
};

const $ = (id) => document.getElementById(id);
const today = new Date();
const localISODate = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0")
].join("-");

function pathFor(path) {
  return `${CONFIG.basePath.replace(/\/$/, "")}/${path}`.replace(/^\.\/\//, "./");
}

async function readText(path) {
  const url = `${pathFor(path)}?v=${Date.now()}`;
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
  return response.text();
}

function parseTaskLine(line, source) {
  // Supported syntax:
  // - [ ] [P1] Task title <!-- category: Work | due: 2026-12-15 | status: waiting -->
  const match = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
  if (!match) return null;

  const done = match[1].toLowerCase() === "x";
  let content = match[2].trim();
  const metaMatch = content.match(/\s*<!--\s*(.*?)\s*-->\s*$/);
  const metadata = {};
  if (metaMatch) {
    metaMatch[1].split("|").forEach((part) => {
      const pair = part.trim().match(/^([\w-]+)\s*:\s*(.+)$/);
      if (pair) metadata[pair[1].toLowerCase()] = pair[2].trim();
    });
    content = content.slice(0, metaMatch.index).trim();
  }

  let priority = "P2";
  const priorityMatch = content.match(/^\[(P[1-3])\]\s*/i);
  if (priorityMatch) {
    priority = priorityMatch[1].toUpperCase();
    content = content.slice(priorityMatch[0].length);
  }

  // Remove simple Markdown emphasis and inline code for display.
  const title = content.replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .trim();

  return {
    title, done, priority, source,
    category: metadata.category || "",
    due: metadata.due || "",
    status: metadata.status || (done ? "done" : "todo")
  };
}

function parseTasks(markdown, source) {
  return markdown.split(/\r?\n/).map(line => parseTaskLine(line, source)).filter(Boolean);
}

function makeTask(task) {
  const row = document.createElement("div");
  row.className = `task${task.done ? " done" : ""}`;

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "task-check";
  check.checked = task.done;
  check.disabled = true;
  check.setAttribute("aria-label", task.done ? "Completed" : "Not completed");

  const body = document.createElement("div");
  body.className = "task-body";
  const title = document.createElement("div");
  title.className = "task-title";
  title.textContent = task.title;
  body.appendChild(title);

  const meta = document.createElement("div");
  meta.className = "task-meta";
  const p = document.createElement("span");
  p.className = `tag ${task.priority.toLowerCase()}`;
  p.textContent = task.priority;
  meta.appendChild(p);
  if (task.category) {
    const category = document.createElement("span");
    category.className = "tag";
    category.textContent = task.category;
    meta.appendChild(category);
  }
  if (task.status === "waiting" || task.status === "blocked") {
    const status = document.createElement("span");
    status.className = "tag waiting";
    status.textContent = task.status.toUpperCase();
    meta.appendChild(status);
  }
  if (task.due) {
    const due = document.createElement("span");
    due.className = "tag";
    due.textContent = `Due ${task.due}`;
    meta.appendChild(due);
  }
  body.appendChild(meta);
  row.append(check, body);
  return row;
}

function renderList(target, tasks, emptyMessage) {
  target.replaceChildren();
  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = emptyMessage;
    target.appendChild(empty);
    return;
  }
  tasks.forEach(task => target.appendChild(makeTask(task)));
}

function renderInbox(target, tasks) {
  target.replaceChildren();
  if (!tasks.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Inbox is clear.";
    target.appendChild(empty);
    return;
  }
  tasks.slice(0, 8).forEach(task => {
    const item = document.createElement("div");
    item.className = "inbox-item";
    item.textContent = task.title;
    target.appendChild(item);
  });
}

function parseHistoryIndex(markdown) {
  const items = [];
  markdown.split(/\r?\n/).forEach(line => {
    const match = line.match(/^\s*[-*]\s+\[([^\]]+)\]\(([^)]+)\)/);
    if (match) items.push({ label: match[1].trim(), path: match[2].trim() });
  });
  return items;
}

function renderHistory(items) {
  const target = $("historyList");
  target.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "No daily files listed yet.";
    target.appendChild(empty);
    return;
  }
  items.slice(0, 10).forEach(item => {
    const link = document.createElement("a");
    link.className = "history-link";
    link.href = pathFor(item.path);
    link.target = "_blank";
    link.rel = "noopener";
    const name = document.createElement("span");
    name.textContent = item.label;
    const hint = document.createElement("small");
    hint.textContent = "Open ↗";
    link.append(name, hint);
    target.appendChild(link);
  });
}

async function loadDashboard() {
  $("errorBox").style.display = "none";
  $("syncStatus").innerHTML = '<span class="dot"></span> Loading repository…';
  try {
    const [todoMarkdown, inboxMarkdown, historyMarkdown] = await Promise.all([
      readText(CONFIG.tasksFile),
      readText(CONFIG.inboxFile),
      readText(CONFIG.historyIndexFile)
    ]);

    const tasks = parseTasks(todoMarkdown, "TODO.md");
    const inbox = parseTasks(inboxMarkdown, "INBOX.md");
    const active = tasks.filter(t => !t.done);
    const completed = tasks.filter(t => t.done);
    const todayTasks = active.filter(t => t.due === localISODate || t.due === "");
    todayTasks.sort((a, b) => a.priority.localeCompare(b.priority));

    $("weekday").textContent = today.toLocaleDateString(undefined, { weekday: "long" }).toUpperCase();
    $("todayDate").textContent = today.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    $("totalCount").textContent = tasks.length;
    $("doneCount").textContent = completed.length;
    $("remainingCount").textContent = active.length;
    $("progressBar").style.width = `${tasks.length ? completed.length / tasks.length * 100 : 0}%`;
    $("todayCount").textContent = `${todayTasks.length} shown`;
    $("activeCount").textContent = `${active.length} open`;
    $("inboxCount").textContent = `${inbox.filter(t => !t.done).length} items`;

    renderList($("todayTasks"), todayTasks, "No tasks due today. Enjoy the breathing room.");
    renderList($("activeTasks"), active, "All caught up. Nice work.");
    renderInbox($("inboxTasks"), inbox.filter(t => !t.done));
    renderHistory(parseHistoryIndex(historyMarkdown));

    $("syncStatus").innerHTML = '<span class="dot"></span> Loaded from repository';
    $("repoInfo").textContent = CONFIG.repositoryLabel;
  } catch (error) {
    $("syncStatus").textContent = "Unable to load";
    $("errorBox").textContent = `${error.message}. Check the file paths and make sure GitHub Pages is enabled.`;
    $("errorBox").style.display = "block";
  }
}

$("refreshBtn").addEventListener("click", loadDashboard);
loadDashboard();
