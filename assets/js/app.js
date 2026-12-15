(() => {
  const $ = (id) => document.getElementById(id);
  const state = { tasks: [], inbox: [], notes: [], search: "", days: 30 };
  const today = new Date();
  const localISO = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const dateFromPath = (path) => (path.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || null;
  const weekStart = (d) => { const x = new Date(d.getFullYear(),d.getMonth(),d.getDate()); x.setDate(x.getDate() - ((x.getDay()+6)%7)); return x; };
  const plusDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
  const esc = (s) => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const inRange = (date,start,end) => date && date >= localISO(start) && date <= localISO(end);
  const matches = (t) => !state.search || `${t.text} ${t.category||""} ${t.priority||""}`.toLowerCase().includes(state.search);

  async function getText(path) {
    const res = await fetch(`./${path}?v=${Date.now()}`, {cache:"no-store"});
    if (!res.ok) throw new Error(`Cannot load ${path} (${res.status})`);
    return res.text();
  }
  function parseTasks(md, date, source) {
    const out = [];
    md.split(/\r?\n/).forEach((line,index) => {
      const m = line.match(/^\s*[-*]\s+\[([ xX>])\]\s+(.*)$/);
      if (!m) return;
      const raw = m[2];
      const meta = {};
      raw.replace(/<!--([\s\S]*?)-->/g,(_,body) => {
        body.split("|").forEach(part => { const p=part.match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/); if(p) meta[p[1].toLowerCase()]=p[2]; });
        return "";
      });
      const clean = raw.replace(/<!--[\s\S]*?-->/g,"").trim();
      const pm = clean.match(/^\[(P[1-3])\]\s*/i);
      out.push({
        id:`${source}:${index}`, text:clean.replace(/^\[(P[1-3])\]\s*/i,""),
        status:m[1].toLowerCase()==="x"?"done":m[1]===">"?"active":"remaining",
        priority:pm?pm[1].toUpperCase():"P3", category:meta.category||"",
        date, source, order:index
      });
    });
    return out;
  }
  function taskHTML(t, showDate=true) {
    const p = `<span class="tag ${t.priority.toLowerCase()}">${t.priority}</span>`;
    const c = t.category ? `<span class="tag category">${esc(t.category)}</span>` : "";
    const check = t.status==="done" ? "✓" : t.status==="active" ? "›" : "";
    return `<li class="task ${t.status==="done"?"done":""}"><span class="check ${t.status}">${check}</span><div class="task-text">${p}${c}${esc(t.text)}</div>${showDate&&t.date?`<span class="task-date">${t.date}</span>`:""}</li>`;
  }
  function renderList(id, tasks, empty="No tasks here.") {
    const el=$(id), filtered=tasks.filter(matches);
    el.innerHTML = filtered.length ? `<ul class="task-list">${filtered.map(t=>taskHTML(t)).join("")}</ul>` : `<div class="empty">${empty}</div>`;
  }
  function openTasks(tasks) { return tasks.filter(t=>t.status!=="done"); }
  function count(tasks,status) { return tasks.filter(t=>t.status===status).length; }
  function periodStats(tasks) {
    return `<tr><td>${tasks.label}</td><td>${count(tasks,"active")}</td><td>${count(tasks,"done")}</td><td>${count(tasks,"remaining")}</td><td>${tasks.length}</td></tr>`;
  }
  function renderStats() {
    const all=state.tasks;
    const startW=weekStart(today), endW=plusDays(startW,6);
    const startM=new Date(today.getFullYear(),today.getMonth(),1), endM=new Date(today.getFullYear(),today.getMonth()+1,0);
    const startY=new Date(today.getFullYear(),0,1), endY=new Date(today.getFullYear(),11,31);
    const periods=[
      Object.assign([...all],{label:"All"}),
      Object.assign(all.filter(t=>t.date===localISO(today)),{label:"Today"}),
      Object.assign(all.filter(t=>inRange(t.date,startW,endW)),{label:"Week"}),
      Object.assign(all.filter(t=>inRange(t.date,startM,endM)),{label:"Month"}),
      Object.assign(all.filter(t=>inRange(t.date,startY,endY)),{label:"Year"})
    ];
    $("stats-body").innerHTML=periods.map(periodStats).join("");
  }
  function sortOpen(tasks) {
    return openTasks(tasks).sort((a,b)=>(a.date||"").localeCompare(b.date||"") || a.order-b.order);
  }
  function render() {
    const all=state.tasks, todayStr=localISO(today);
    const startW=weekStart(today), endW=plusDays(startW,6);
    const startM=new Date(today.getFullYear(),today.getMonth(),1), endM=new Date(today.getFullYear(),today.getMonth()+1,0);
    const startY=new Date(today.getFullYear(),0,1), endY=new Date(today.getFullYear(),11,31);
    const recentStart=plusDays(today,-(state.days-1));
    const todayTasks=all.filter(t=>t.date===todayStr).sort((a,b)=>a.priority.localeCompare(b.priority)||a.order-b.order);
    const week=sortOpen(all.filter(t=>inRange(t.date,startW,endW)));
    const month=sortOpen(all.filter(t=>inRange(t.date,startM,endM)));
    const year=sortOpen(all.filter(t=>inRange(t.date,startY,endY)));
    const recent=sortOpen(all.filter(t=>inRange(t.date,recentStart,today)));
    const every=sortOpen(all);
    $("today-label").textContent=today.toLocaleDateString(undefined,{weekday:"long",year:"numeric",month:"long",day:"numeric"});
    $("today-count").textContent=`${todayTasks.length} tasks`;
    $("all-open-count").textContent=`${every.length} open`;
    $("week-count").textContent=`${week.length} open`;
    $("month-count").textContent=`${month.length} open`;
    $("year-count").textContent=`${year.length} open`;
    $("recent-count").textContent=`${recent.length} open`;
    $("days-title").textContent=state.days;
    renderList("today-list",todayTasks,"No priorities scheduled for today.");
    renderList("all-open",every);
    renderList("week-open",week);
    renderList("month-open",month);
    renderList("year-open",year);
    renderList("recent-open",recent);
    renderList("inbox-list",state.inbox,"Inbox is empty.",false);
    renderStats();
    $("history").innerHTML=state.notes.length ? state.notes.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(n=>
      `<details><summary><span>${esc(n.date)}</span><span class="pill">${n.count} tasks</span></summary><div data-note="${esc(n.path)}" class="history-note empty">Loading…</div></details>`
    ).join("") : `<div class="empty">No daily notes found.</div>`;
    document.querySelectorAll("[data-note]").forEach(async el=>{
      try { const md=await getText(el.dataset.note); const ts=parseTasks(md,dateFromPath(el.dataset.note),el.dataset.note); el.className=""; el.innerHTML=ts.length?`<ul class="task-list">${ts.map(t=>taskHTML(t,false)).join("")}</ul>`:`<div class="empty">No tasks in this note.</div>`; }
      catch { el.textContent="Could not load this note."; }
    });
  }
  async function load() {
    $("today-label").textContent=localISO(today);
    try {
      const manifest=JSON.parse(await getText("daily/manifest.json"));
      const loaded=await Promise.all(manifest.files.map(async path=>{
        const md=await getText(path); return parseTasks(md,dateFromPath(path),path);
      }));
      state.tasks=loaded.flat();
      const inbox=await getText("INBOX.md").catch(()=> "");
      state.inbox=parseTasks(inbox,null,"INBOX.md");
      state.notes=manifest.files.map(path=>({path,date:dateFromPath(path),count:0}));
      state.notes.forEach(n=>n.count=state.tasks.filter(t=>t.source===n.path).length);
      render();
    } catch(err) {
      $("all-open").innerHTML=`<div class="empty">Could not load task data. ${esc(err.message)}<br>Make sure GitHub Pages has finished deploying.</div>`;
    }
  }
  $("search").addEventListener("input",e=>{state.search=e.target.value.toLowerCase();render();});
  $("days").addEventListener("change",e=>{state.days=Math.max(1,Math.min(365,Number(e.target.value)||30));e.target.value=state.days;render();});
  $("refresh").addEventListener("click",load);
  load();
})();