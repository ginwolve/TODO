(() => {
  const $ = (id) => document.getElementById(id);
  const state = { tasks: [], inbox: [], notes: [], search: "", days: 30 };
  const today = new Date();
  const localISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const dateFromPath = (path) => (path.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || null;
  const weekStart = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const plusDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inRange = (date, start, end) => date && date >= localISO(start) && date <= localISO(end);
  const matches = (t) => !state.search || `${t.text} ${t.category || ""} ${t.priority || ""} ${t.date || ""}`.toLowerCase().includes(state.search);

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
          if (p) meta[p[1].toLowerCase()] = p[2];
        });
        return "";
      });
      const clean = raw.replace(/<!--[\s\S]*?-->/g, "").trim();
      const pm = clean.match(/^\[(P[1-3])\]\s*/i);
      out.push({
        id: `${source}:${index}`,
        text: clean.replace(/^\[(P[1-3])\]\s*/i, ""),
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
    const date = showDate && t.date ? `<span class="task-date">${esc(t.date)}</span>` : "";
    return `<li class="task ${t.status === "done" ? "done" : ""}"><span class="check ${t.status}">${check}</span><div class="task-text">${p}${c}${esc(t.text)}</div>${date}</li>`;
  }

  function renderList(id, tasks, empty = "No tasks here.", showDate = true) {
    const el = $(id);
    const filtered = tasks.filter(matches);
    el.innerHTML = filtered.length
      ? `<ul class="task-list">${filtered.map((t) => taskHTML(t, showDate)).join("")}</ul>`
      : `<div class="empty">${esc(empty)}</div>`;
  }

  function openTasks(tasks) { return tasks.filter((t) => t.status !== "done"); }
  function count(tasks, status) { return tasks.filter((t) => t.status === status).length; }

  function renderStats() {
    const all = state.tasks;
    const startW = weekStart(today), endW = plusDays(startW, 6);
    const startM = new Date(today.getFullYear(), today.getMonth(), 1), endM = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const startY = new Date(today.getFullYear(), 0, 1), endY = new Date(today.getFullYear(), 11, 31);
    const periods = [
      Object.assign([...all], { label: "All" }),
      Object.assign(all.filter((t) => t.date === localISO(today)), { label: "Today" }),
      Object.assign(all.filter((t) => inRange(t.date, startW, endW)), { label: "Week" }),
      Object.assign(all.filter((t) => inRange(t.date, startM, endM)), { label: "Month" }),
      Object.assign(all.filter((t) => inRange(t.date, startY, endY)), { label: "Year" }),
    ];
    $("stats-body").innerHTML = periods.map((tasks) =>
      `<tr><td>${esc(tasks.label)}</td><td>${count(tasks, "active")}</td><td>${count(tasks, "done")}</td><td>${count(tasks, "remaining")}</td><td>${tasks.length}</td></tr>`
    ).join("");
  }

  function sortOpen(tasks) {
    return openTasks(tasks).sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.order - b.order || a.source.localeCompare(b.source));
  }

  function render() {
    const all = state.tasks;
    const todayStr = localISO(today);
    const startW = weekStart(today), endW = plusDays(startW, 6);
    const startM = new Date(today.getFullYear(), today.getMonth(), 1), endM = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const startY = new Date(today.getFullYear(), 0, 1), endY = new Date(today.getFullYear(), 11, 31);
    const recentStart = plusDays(today, -(state.days - 1));

    const todayTasks = all.filter((t) => t.date === todayStr).sort((a, b) => a.priority.localeCompare(b.priority) || a.order - b.order);
    const week = sortOpen(all.filter((t) => inRange(t.date, startW, endW)));
    const month = sortOpen(all.filter((t) => inRange(t.date, startM, endM)));
    const year = sortOpen(all.filter((t) => inRange(t.date, startY, endY)));
    const recent = sortOpen(all.filter((t) => inRange(t.date, recentStart, today)));
    const every = sortOpen(all);

    $("today-label").textContent = today.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    $("today-count").textContent = `${todayTasks.filter(matches).length} shown`;
    $("all-open-count").textContent = `${every.filter(matches).length} open`;
    $("week-count").textContent = `${week.filter(matches).length} open`;
    $("month-count").textContent = `${month.filter(matches).length} open`;
    $("year-count").textContent = `${year.filter(matches).length} open`;
    $("recent-count").textContent = `${recent.filter(matches).length} open`;
    $("days-title").textContent = String(state.days);

    renderList("today-list", todayTasks, "No priorities scheduled for today.");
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
    const notes = state.notes
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((n) => ({ ...n, tasks: n.tasks.filter(matches) }))
      .filter((n) => !state.search || n.tasks.length || n.date.includes(state.search));

    $("history").innerHTML = notes.length
      ? notes.map((n) => `<details><summary><span>${esc(n.date)}</span><span class="pill">${n.tasks.length} task${n.tasks.length === 1 ? "" : "s"}</span></summary>${
          n.tasks.length
            ? `<ul class="task-list">${n.tasks.map((t) => taskHTML(t, false)).join("")}</ul>`
            : `<div class="empty">No matching tasks in this note.</div>`
        }</details>`).join("")
      : `<div class="empty">${state.search ? "No matching notes." : "No daily notes found."}</div>`;
  }

  async function load() {
    $("refresh").disabled = true;
    $("today-label").textContent = today.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    try {
      const manifest = JSON.parse(await getText("daily/manifest.json"));
      const files = Array.isArray(manifest.files) ? manifest.files.filter((f) => typeof f === "string") : [];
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
        msg.textContent = `Warning: could not load ${failures.length} daily file(s).`;
        $("all-open").appendChild(msg);
      }
    } catch (err) {
      $("all-open").innerHTML = `<div class="empty">Could not load task data. ${esc(err.message)}<br>Make sure GitHub Pages has finished deploying and <code>daily/manifest.json</code> exists.</div>`;
      $("today-list").innerHTML = `<div class="empty">No data loaded.</div>`;
      $("week-open").innerHTML = `<div class="empty">No data loaded.</div>`;
      $("month-open").innerHTML = `<div class="empty">No data loaded.</div>`;
      $("year-open").innerHTML = `<div class="empty">No data loaded.</div>`;
      $("recent-open").innerHTML = `<div class="empty">No data loaded.</div>`;
      $("inbox-list").innerHTML = `<div class="empty">No data loaded.</div>`;
      $("history").innerHTML = `<div class="empty">No data loaded.</div>`;
      $("stats-body").innerHTML = "";
    } finally {
      $("refresh").disabled = false;
    }
  }

  $("search").addEventListener("input", (e) => { state.search = e.target.value.toLowerCase().trim(); render(); });
  $("days").addEventListener("change", (e) => {
    const v = Math.max(1, Math.min(365, Number(e.target.value) || 30));
    state.days = v;
    e.target.value = String(v);
    render();
  });
  $("refresh").addEventListener("click", load);
  load();
})();
