const STORE_KEY = "fitnessOnlineV1";
const initialState = { workouts: [], weightEntries: [], meals: [], profile: { weight: null } };
let state = loadState();

function loadState() {
  try { return { ...initialState, ...JSON.parse(localStorage.getItem(STORE_KEY) || "{}") }; }
  catch { return structuredClone(initialState); }
}
function saveState() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
function formatDate(date) { return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(date); }
function mondayStart(d) { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate() - ((x.getDay()+6)%7)); return x; }
function updateDashboard() {
  const start = mondayStart(new Date());
  const thisWeek = state.workouts.filter(w => new Date(w.date) >= start);
  document.querySelector("#weekCount").textContent = thisWeek.length;
  document.querySelector("#weekMinutes").textContent = thisWeek.reduce((n,w)=>n + Number(w.minutes||0),0);
  const latest = [...state.weightEntries].sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
  document.querySelector("#weightValue").innerHTML = latest ? `${Number(latest.weight).toLocaleString("de-DE")} <small>kg</small>` : "– <small>kg</small>";
  const recent = document.querySelector("#recentList");
  recent.innerHTML = state.workouts.length ? state.workouts.slice(-4).reverse().map(w=>`<div class="activity-row"><b>${escapeHtml(w.name)}</b><small>${formatDate(new Date(w.date))} · ${w.minutes||0} Min.</small></div>`).join("") : "Noch keine Aktivitäten. Erfasse dein erstes Training!";
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function setPage(page) {
  document.querySelectorAll("[data-page]").forEach(b=>b.classList.toggle("active", b.dataset.page===page));
  const content = document.querySelector("#content");
  const pages = {
    dashboard: null,
    training: `<section class="welcome"><div><p class="eyebrow">WORKOUT</p><h1>Training erfassen</h1><p class="muted">Halte deine Einheiten einfach fest.</p></div></section><section class="panel"><form id="workoutForm" class="form-grid"><label>Training / Einheit<input name="name" required placeholder="z. B. Ganzkörper A"></label><label>Datum<input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required></label><label>Dauer in Minuten<input name="minutes" type="number" min="1" placeholder="60" required></label><label>Notizen<textarea name="notes" placeholder="Wie lief das Training?"></textarea></label><button class="primary-btn" type="submit">Training speichern</button></form></section>`,
    exercises: `<section class="welcome"><div><p class="eyebrow">WISSEN & TECHNIK</p><h1>Übungsbibliothek</h1><p class="muted">Deine Sammlung für den Trainingsaufbau.</p></div></section><section class="panel"><h2>Übungen folgen in V1.1</h2><p class="muted">Wir ergänzen eine durchsuchbare Bibliothek mit Muskelgruppen, Ausführungshinweisen und Trainingsvarianten.</p></section>`,
    nutrition: `<section class="welcome"><div><p class="eyebrow">ERNÄHRUNG</p><h1>Mahlzeit eintragen</h1><p class="muted">Erfasse deine Mahlzeiten und Nährwerte.</p></div></section><section class="panel"><form id="mealForm" class="form-grid"><label>Mahlzeit<input name="name" required placeholder="z. B. Frühstück"></label><label>Kalorien (kcal)<input name="calories" type="number" min="0" placeholder="450"></label><label>Eiweiß (g)<input name="protein" type="number" min="0" placeholder="30"></label><button class="primary-btn" type="submit">Mahlzeit speichern</button></form><div id="mealList" class="record-list">${state.meals.map(m=>`<p>${escapeHtml(m.name)} · ${m.calories||0} kcal · ${m.protein||0} g Eiweiß</p>`).join("") || "Noch keine Mahlzeiten erfasst."}</div></section>`,
    diary: `<section class="welcome"><div><p class="eyebrow">DEIN VERLAUF</p><h1>Trainingstagebuch</h1><p class="muted">Alle gespeicherten Trainingseinheiten.</p></div></section><section class="panel">${state.workouts.length ? state.workouts.slice().reverse().map(w=>`<div class="activity-row"><b>${escapeHtml(w.name)}</b><small>${formatDate(new Date(w.date))} · ${w.minutes} Min. ${w.notes ? "· "+escapeHtml(w.notes):""}</small></div>`).join("") : '<div class="empty-state">Noch keine Trainings gespeichert.</div>'}</section>`,
    stats: `<section class="welcome"><div><p class="eyebrow">AUSWERTUNG</p><h1>Statistiken</h1><p class="muted">Deine bisher erfassten Aktivitäten.</p></div></section><section class="stat-grid"><article class="stat-card"><span class="stat-label">Trainings gesamt</span><strong>${state.workouts.length}</strong></article><article class="stat-card"><span class="stat-label">Trainingsminuten</span><strong>${state.workouts.reduce((n,w)=>n+Number(w.minutes||0),0)}</strong></article><article class="stat-card"><span class="stat-label">Mahlzeiten</span><strong>${state.meals.length}</strong></article><article class="stat-card"><span class="stat-label">Gewichtseinträge</span><strong>${state.weightEntries.length}</strong></article></section>`,
    body: `<section class="welcome"><div><p class="eyebrow">KÖRPERTRACKING</p><h1>Gewicht dokumentieren</h1><p class="muted">Beobachte deine Entwicklung über die Zeit.</p></div></section><section class="panel"><form id="weightForm" class="form-grid"><label>Gewicht (kg)<input name="weight" type="number" min="1" max="500" step=".1" required placeholder="z. B. 80.5"></label><label>Datum<input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required></label><button class="primary-btn" type="submit">Eintrag speichern</button></form><div class="record-list">${state.weightEntries.slice().reverse().map(e=>`<p>${formatDate(new Date(e.date))} · <b>${e.weight} kg</b></p>`).join("") || "Noch keine Gewichtseinträge."}</div></section>`,
    calendar: `<section class="welcome"><div><p class="eyebrow">PLANUNG</p><h1>Trainingskalender</h1><p class="muted">Deine eingetragenen Einheiten nach Datum.</p></div></section><section class="panel">${state.workouts.length ? state.workouts.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).map(w=>`<div class="activity-row"><b>${formatDate(new Date(w.date))} · ${escapeHtml(w.name)}</b><small>${w.minutes} Minuten</small></div>`).join("") : '<div class="empty-state">Dein Kalender füllt sich, sobald du Trainings speicherst.</div>'}</section>`,
    timer: `<section class="welcome"><div><p class="eyebrow">REGENERATION</p><h1>Pausentimer</h1><p class="muted">Stelle deine Satzpause ein.</p></div></section><section class="panel timer-panel"><div id="timerDisplay">01:30</div><div class="timer-controls"><button class="secondary-btn" data-seconds="60">60 Sek.</button><button class="secondary-btn" data-seconds="90">90 Sek.</button><button class="secondary-btn" data-seconds="120">120 Sek.</button></div><button id="timerStart" class="primary-btn">Start</button><button id="timerReset" class="text-btn">Zurücksetzen</button></section>`,
    coach: `<section class="welcome"><div><p class="eyebrow">DEIN DIGITALER COACH</p><h1>KI-Trainingsplaner</h1><p class="muted">Plane dein Training passend zu deinem Alltag.</p></div></section><section class="panel"><h2>Planer in Vorbereitung</h2><p class="muted">In einer späteren Version ergänzen wir einen Plan-Assistenten. Für echte KI-Funktionen brauchen wir dann einen KI-Dienst und einen geschützten API-Zugang. Wir achten darauf, dass keine geheimen Schlüssel im öffentlichen GitHub-Projekt landen.</p></section>`
  };
  if(page==="dashboard"){ location.hash="dashboard"; location.reload(); return; }
  content.innerHTML = pages[page] || pages.dashboard;
  location.hash = page;
  bindForms();
}
function bindForms() {
  const wf=document.querySelector("#workoutForm");
  if(wf) wf.addEventListener("submit",e=>{e.preventDefault();const d=new FormData(wf);state.workouts.push({name:d.get("name"),date:d.get("date"),minutes:Number(d.get("minutes")),notes:d.get("notes")});saveState();updateDashboard();setPage("diary");});
  const mf=document.querySelector("#mealForm");
  if(mf) mf.addEventListener("submit",e=>{e.preventDefault();const d=new FormData(mf);state.meals.push({name:d.get("name"),calories:Number(d.get("calories")),protein:Number(d.get("protein"))});saveState();setPage("nutrition");});
  const bf=document.querySelector("#weightForm");
  if(bf) bf.addEventListener("submit",e=>{e.preventDefault();const d=new FormData(bf);state.weightEntries.push({weight:Number(d.get("weight")),date:d.get("date")});saveState();setPage("body");updateDashboard();});
  const display=document.querySelector("#timerDisplay");
  if(display){
    let seconds=90, interval=null;
    const paint=()=>display.textContent=`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
    document.querySelectorAll("[data-seconds]").forEach(b=>b.onclick=()=>{clearInterval(interval);interval=null;seconds=Number(b.dataset.seconds);paint();document.querySelector("#timerStart").textContent="Start";});
    document.querySelector("#timerStart").onclick=()=>{if(interval){clearInterval(interval);interval=null;document.querySelector("#timerStart").textContent="Weiter";return;}document.querySelector("#timerStart").textContent="Pause";interval=setInterval(()=>{seconds=Math.max(0,seconds-1);paint();if(seconds===0){clearInterval(interval);interval=null;document.querySelector("#timerStart").textContent="Fertig";}},1000);};
    document.querySelector("#timerReset").onclick=()=>{clearInterval(interval);interval=null;seconds=90;paint();document.querySelector("#timerStart").textContent="Start";};
  }
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b){e.preventDefault();setPage(b.dataset.page);}});
document.querySelector("#todayLabel").textContent = new Intl.DateTimeFormat("de-DE",{weekday:"long",day:"2-digit",month:"long"}).format(new Date());
updateDashboard();
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
