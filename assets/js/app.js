(() => {
  const $ = (id) => document.getElementById(id);
  const ALL = "__all__";
  const NONE = "__none__";
  const state = { tasks: [], inbox: [], notes: [], search: "", days: 30, category: ALL, scope: "all", showDone: false };
  let today = new Date();

  const localISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dateFromPath = (path) => (path.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || null;
  const weekStart = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const plusDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inRange = (date, start, end) => date && date >= localISO(start) && date <= localISO(end);
  const fmtShort = (d) => d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const fmtRange = (start, end) => {
    const sy = start.getFullYear(), ey = end.getFullYear();
    return sy === ey
      ? `${fmtShort(start)} – ${fmtShort(end)}, ${ey}`
      : `${fmtShort(start)}, ${sy} – ${fmtShort(end)}, ${ey}`;
  };

  const matches = (t) => {
    if (!state.search) return true;
    const hay = `${t.text} ${t.category || ""} ${t.priority || ""} ${t.date || ""} ${t.source === "INBOX.md" ? "inbox" : ""}`.toLowerCase();
    return hay.includes(state.search);
  };
  const matchesCategory = (t) => state.category === ALL || (state.category === NONE ? !t.category : t.category === state.category);
  function isOpen(t) { return t.status !== "done"; }
  const visibleList = (t) => matches(t) && (state.showDone || isOpen(t));

  async function getText(path) {
    const res = await fetch(`./${path}?v=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`Cannot load ${path} (${res.status})`);
    return res.text();
  }

  function parseTasks(md, date, source) {
    const out = [];
    md.split(/\r?\n/).forEach((line, index) => {
      const m = line.match(/^\s*[-*]\s+\[([ xX>])\]\s+(.*)$/);
      if (!m) return;
      const raw = m[2];
      const meta = {};
      raw.replace(/<!--([\s\S]*?)-->/g, (_, body) => {
        body.split("|").forEach((part) => {
          const p = part.match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
          if (p) meta[p[1].toLowerCase()] = p[2].trim();
        });
        return "";
      });
      const clean = raw.replace(/<!--[\s\S]*?-->/g, "").trim();
      const pm = clean.match(/^\[(P[1-3])\]\s*/i);
      const text = clean.replace(/^\[(P[1-3])\]\s*/i, "").trim();
      if (!text) return;
      out.push({
        id: `${source}:${index}`,
        text,
        status: m[1].toLowerCase() === "x" ? "done" : m[1] === ">" ? "active" : "remaining",
        priority: pm ? pm[1].toUpperCase() : "P3",
        category: meta.category || "",
        date,
        source,
        order: index,
      });
    });
    return out;
  }

  function taskHTML(t, showDate = true) {
    const p = `<span class="tag ${t.priority.toLowerCase()}">${esc(t.priority)}</span>`;
    const c = t.category ? `<span class="tag category">${esc(t.category)}</span>` : "";
    const check = t.status === "done" ? "✓" : t.status === "active" ? "›" : "";
    const label = t.date || (t.source === "INBOX.md" ? "Inbox" : "");
    const date = showDate && label ? `<span class="task-date">${esc(label)}</span>` : "";
    return `<li class="task ${t.status === "done" ? "done" : ""}"><span class="check ${t.status}" aria-hidden="true">${check}</span><div class="task-text">${p}${c}${esc(t.text)}</div>${date}</li>`;
  }

  function renderList(id, tasks, empty = "No tasks here.", showDate = true) {
    const el = $(id);
    const filtered = tasks.filter(visibleList);
    el.innerHTML = filtered.length
      ? `<ul class="task-list">${filtered.map((t) => taskHTML(t, showDate)).join("")}</ul>`
      : `<div class="empty">${esc(empty)}</div>`;
  }

  function count(tasks, status) { return tasks.filter((t) => t.status === status).length; }
  function pct(done, total) { return total ? Math.round((done / total) * 100) : 0; }

  function periods() {
    const startW = weekStart(today), endW = plusDays(startW, 6);
    const startM = new Date(today.getFullYear(), today.getMonth(), 1), endM = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const startY = new Date(today.getFullYear(), 0, 1), endY = new Date(today.getFullYear(), 11, 31);
    const recentStart = plusDays(today, -(state.days - 1));
    return { startW, endW, startM, endM, startY, endY, recentStart };
  }

  function inScope(t, p) {
    switch (state.scope) {
      case "today": return t.date === localISO(today);
      case "week": return inRange(t.date, p.startW, p.endW);
      case "month": return inRange(t.date, p.startM, p.endM);
      case "year": return inRange(t.date, p.startY, p.endY);
      case "inbox": return t.source === "INBOX.md";
      default: return true;
    }
  }

  function renderStats() {
    const all = state.tasks.filter((t) => matches(t) && matchesCategory(t));
    const p = periods();
    const rows = [
      Object.assign([...all], { label: "All", key: "all" }),
      Object.assign(all.filter((t) => t.date === localISO(today)), { label: "Today", key: "today" }),
      Object.assign(all.filter((t) => inRange(t.date, p.startW, p.endW)), { label: "Week", key: "week" }),
      Object.assign(all.filter((t) => inRange(t.date, p.startM, p.endM)), { label: "Month", key: "month" }),
      Object.assign(all.filter((t) => inRange(t.date, p.startY, p.endY)), { label: "Year", key: "year" }),
      Object.assign(all.filter((t) => inRange(t.date, p.recentStart, today)), { label: `Last ${state.days} days`, key: "recent" }),
    ];
    $("stats-body").innerHTML = rows.map((tasks) => {
      const done = count(tasks, "done");
      const total = tasks.length;
      const percent = pct(done, total);
      return `<tr class="${tasks.key === "today" ? "is-today" : ""}"><td>${esc(tasks.label)}</td><td>${count(tasks, "active")}</td><td>${done}</td><td>${count(tasks, "remaining")}</td><td>${total}</td><td class="done-cell"><div class="done-wrap"><div class="bar" aria-hidden="true"><span style="width:${percent}%"></span></div><span class="done-pct">${percent}%</span></div></td></tr>`;
    }).join("");

    const filters = [];
    if (state.search) filters.push("search");
    if (state.category !== ALL) filters.push("category");
    $("stats-hint").textContent = filters.length
      ? `Filtered by ${filters.join(" + ")} · Active = in progress · Remaining = not started`
      : "Active = in progress · Remaining = not started";
  }

  function sortOpen(tasks) {
    const rank = { active: 0, remaining: 1, done: 2 };
    return tasks
      .filter(isOpen)
      .sort((a, b) =>
        (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99") ||
        (rank[a.status] ?? 9) - (rank[b.status] ?? 9) ||
        a.priority.localeCompare(b.priority) ||
        a.order - b.order ||
        a.source.localeCompare(b.source)
      );
  }

  function sortTasks(tasks) {
    const rank = { active: 0, remaining: 1, done: 2 };
    return tasks.slice().sort((a, b) =>
      (rank[a.status] ?? 9) - (rank[b.status] ?? 9) ||
      (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99") ||
      a.priority.localeCompare(b.priority) ||
      a.order - b.order ||
      a.source.localeCompare(b.source)
    );
  }

  function summarize(tasks) {
    const visible = tasks.filter(visibleList);
    const open = visible.filter(isOpen).length;
    return `${open} open / ${visible.length} total`;
  }

  function filteredTasks() {
    const p = periods();
    const all = [...state.tasks, ...state.inbox];
    return all
      .filter(matches)
      .filter(matchesCategory)
      .filter((t) => inScope(t, p))
      .filter((t) => state.showDone || isOpen(t));
  }

  function renderFilters() {
    const select = $("category-filter");
    const allTasks = [...state.tasks, ...state.inbox];
    const cats = [...new Set(allTasks.map((t) => t.category).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const signature = JSON.stringify([cats, allTasks.length]);
    if (select.dataset.signature !== signature) {
      select.innerHTML = `<option value="${ALL}">All categories (${allTasks.length})</option><option value="${NONE}">No category</option>${cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}`;
      select.dataset.signature = signature;
    }
    if (![...select.options].some((o) => o.value === state.category)) state.category = ALL;
    select.value = state.category;
    $("scope-filter").value = state.scope;
    const toggle = $("toggle-done");
    toggle.setAttribute("aria-pressed", String(state.showDone));
    $("toggle-done-label").textContent = state.showDone ? "Show done" : "Hide done";

    const categoryLabel = state.category === ALL ? "All categories" : state.category === NONE ? "No category" : state.category;
    const scopeLabel = { all: "All", today: "Today", week: "This week", month: "This month", year: "This year", inbox: "Inbox" }[state.scope];
    const searchLabel = state.search ? ` · Search: “${state.search}”` : "";
    $("filter-summary").textContent = `${categoryLabel} · ${scopeLabel} · ${state.showDone ? "Show done" : "Hide done"}${searchLabel}`;
  }

  function render() {
    today = new Date();
    const p = periods();
    const todayStr = localISO(today);
    const all = state.tasks;

    const todayTasks = sortTasks(all.filter((t) => t.date === todayStr));
    const week = sortOpen(all.filter((t) => inRange(t.date, p.startW, p.endW)));
    const month = sortOpen(all.filter((t) => inRange(t.date, p.startM, p.endM)));
    const year = sortOpen(all.filter((t) => inRange(t.date, p.startY, p.endY)));
    const recent = sortOpen(all.filter((t) => inRange(t.date, p.recentStart, today)));
    const every = sortOpen([...all, ...state.inbox]);
    const weekAll = all.filter((t) => inRange(t.date, p.startW, p.endW));
    const monthAll = all.filter((t) => inRange(t.date, p.startM, p.endM));
    const yearAll = all.filter((t) => inRange(t.date, p.startY, p.endY));
    const recentAll = all.filter((t) => inRange(t.date, p.recentStart, today));
    const filtered = sortTasks(filteredTasks());

    $("today-label").textContent = today.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    $("filtered-count").textContent = `${filtered.length} shown`;
    $("today-count").textContent = summarize(todayTasks);
    $("all-open-count").textContent = `${every.filter(visibleList).length} open`;
    $("week-count").textContent = summarize(weekAll);
    $("month-count").textContent = summarize(monthAll);
    $("year-count").textContent = summarize(yearAll);
    $("recent-count").textContent = summarize(recentAll);
    $("days-title").textContent = String(state.days);
    $("week-range").textContent = `Mon–Sun · ${fmtRange(p.startW, p.endW)}`;
    $("month-range").textContent = today.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    $("year-range").textContent = String(today.getFullYear());
    $("recent-range").textContent = `${fmtRange(p.recentStart, today)} · includes today`;

    renderFilters();
    renderList("filtered-list", filtered, "No tasks match these filters.");
    renderList("today-list", todayTasks, "No tasks scheduled for today.");
    renderList("all-open", every, "No open tasks.");
    renderList("week-open", week, "No open tasks this week.");
    renderList("month-open", month, "No open tasks this month.");
    renderList("year-open", year, "No open tasks this year.");
    renderList("recent-open", recent, "No open tasks in this range.");
    renderList("inbox-list", state.inbox, "Inbox is empty.", false);
    renderStats();
    renderHistory();
  }

  function renderHistory() {
    const noteFiltered = Boolean(state.search) || state.category !== ALL;
    const notes = state.notes
      .slice()
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .map((n) => ({ ...n, tasks: n.tasks.filter((t) => matches(t) && matchesCategory(t)) }))
      .filter((n) => !noteFiltered || n.tasks.length || (state.search && (n.date || "").toLowerCase().includes(state.search)));

    $("history").innerHTML = notes.length
      ? notes.map((n) => {
          const total = n.tasks.length;
          const open = n.tasks.filter(isOpen).length;
          return `<details><summary><span>${esc(n.date || "Unknown date")}</span><span class="pill">${open} open / ${total} total</span></summary>${
            n.tasks.length
              ? `<ul class="task-list">${n.tasks.map((t) => taskHTML(t, false)).join("")}</ul>`
              : `<div class="empty">${noteFiltered ? "No matching tasks in this note." : "No tasks in this note."}</div>`
          }</details>`;
        }).join("")
      : `<div class="empty">${esc(noteFiltered ? "No matching notes." : "No daily notes found.")}</div>`;
  }

  async function load() {
    const refresh = $("refresh");
    refresh.disabled = true;
    today = new Date();
    $("today-label").textContent = today.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    try {
      const manifest = JSON.parse(await getText("daily/manifest.json"));
      const files = Array.isArray(manifest.files)
        ? [...new Set(manifest.files.filter((f) => typeof f === "string" && f.endsWith(".md")))]
        : [];
      const loaded = await Promise.allSettled(files.map(async (path) => {
        const md = await getText(path);
        const date = dateFromPath(path);
        return { path, date, tasks: parseTasks(md, date, path) };
      }));

      const notes = [];
      const failures = [];
      loaded.forEach((result, i) => {
        if (result.status === "fulfilled") notes.push(result.value);
        else failures.push(files[i]);
      });

      state.tasks = notes.flatMap((n) => n.tasks);
      state.notes = notes.map((n) => ({ path: n.path, date: n.date || "Unknown date", tasks: n.tasks }));

      const inbox = await getText("INBOX.md").catch(() => "");
      state.inbox = parseTasks(inbox, null, "INBOX.md");
      render();

      if (failures.length) {
        const msg = document.createElement("div");
        msg.className = "empty";
        msg.textContent = `Warning: could not load ${failures.length} daily file(s): ${failures.join(", ")}`;
        $("history").appendChild(msg);
      }
    } catch (err) {
      state.tasks = [];
      state.inbox = [];
      state.notes = [];
      state.category = ALL;
      renderFilters();
      const msg = `<div class="empty">Could not load task data. ${esc(err.message)}<br>Make sure <code>daily/manifest.json</code> exists. On GitHub Pages it is generated during deploy; locally run <code>python3 scripts/build_manifest.py</code>.</div>`;
      ["filtered-list", "today-list", "all-open", "week-open", "month-open", "year-open", "recent-open", "inbox-list", "history"].forEach((id) => { $(id).innerHTML = msg; });
      $("stats-body").innerHTML = "";
      ["filtered-count", "today-count", "all-open-count", "week-count", "month-count", "year-count", "recent-count", "week-range", "month-range", "year-range", "recent-range"].forEach((id) => { $(id).textContent = ""; });
    } finally {
      refresh.disabled = false;
    }
  }

  $("search").addEventListener("input", (e) => {
    state.search = e.target.value.toLowerCase().trim();
    render();
  });
  $("category-filter").addEventListener("change", (e) => { state.category = e.target.value; render(); });
  $("scope-filter").addEventListener("change", (e) => { state.scope = e.target.value; render(); });
  $("toggle-done").addEventListener("click", () => { state.showDone = !state.showDone; render(); });
  $("days").addEventListener("change", (e) => {
    const parsed = Number(e.target.value);
    const v = Math.max(1, Math.min(365, Math.round(parsed) || 30));
    state.days = v;
    e.target.value = String(v);
    render();
  });
  $("refresh").addEventListener("click", load);
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT" && !document.activeElement?.isContentEditable) {
        e.preventDefault();
        $("search").focus();
      }
    }
    if (e.key === "Escape" && document.activeElement === $("search")) {
      $("search").value = "";
      state.search = "";
      render();
    }
  });
  load();
})();
