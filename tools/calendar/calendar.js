const COMMON_EVENTS_URL = "./calendar.json";
const STORAGE_KEY = "attsuu-calendar-personal-v2";

const grid = document.querySelector("#calendar-grid");
const monthLabel = document.querySelector("#month-label");
const selectedDateLabel = document.querySelector("#selected-date-label");
const eventList = document.querySelector("#event-list");
const addPanel = document.querySelector("#add-panel");
const form = document.querySelector("#event-form");
const dateInput = document.querySelector("#event-date");
const endDateInput = document.querySelector("#event-end-date");
const titleInput = document.querySelector("#event-title");
const timeInput = document.querySelector("#event-time");
const categoryInput = document.querySelector("#event-category");
const editingIdInput = document.querySelector("#editing-id");

const today = new Date();
today.setHours(0, 0, 0, 0);
let shownMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = toISO(today);
let commonEvents = [];
let personalEvents = readPersonalEvents();
let visibleKinds = { common: true, personal: true };

function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function parseISO(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function readPersonalEvents() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function savePersonalEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(personalEvents));
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function vernalEquinoxDay(year) {
  return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}
function autumnalEquinoxDay(year) {
  return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}
function nthWeekday(year, month, weekday, nth) {
  const first = new Date(year, month - 1, 1).getDay();
  return 1 + (weekday - first + 7) % 7 + (nth - 1) * 7;
}
function japaneseHolidays(year) {
  // æ¥æ¬ã®ç¥æ¥ã»æ¯æ¿ä¼æ¥ã»å½æ°ã®ä¼æ¥ãçæï¼éå¸¸ã®å¹´ã®ç¥æ¥æ³ã«å¯¾å¿ï¼
  const map = new Map();
  const add = (month, day, name) => map.set(`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`, name);
  add(1, 1, "åæ¥");
  if (year >= 2000) add(1, nthWeekday(year, 1, 1, 2), "æäººã®æ¥");
  else add(1, 15, "æäººã®æ¥");
  add(2, 11, "å»ºå½è¨å¿µã®æ¥");
  if (year >= 2020) add(2, 23, "å¤©çèªçæ¥");
  else if (year >= 1989 && year <= 2018) add(12, 23, "å¤©çèªçæ¥");
  add(3, vernalEquinoxDay(year), "æ¥åã®æ¥");
  add(4, 29, year >= 2007 ? "æ­åã®æ¥" : "ã¿ã©ãã®æ¥");
  add(5, 3, "æ²æ³è¨å¿µæ¥");
  add(5, 4, year >= 2007 ? "ã¿ã©ãã®æ¥" : "å½æ°ã®ä¼æ¥");
  add(5, 5, "ãã©ãã®æ¥");
  if (year >= 2003) add(7, nthWeekday(year, 7, 1, 3), "æµ·ã®æ¥");
  else if (year >= 1996) add(7, 20, "æµ·ã®æ¥");
  if (year >= 2016) add(8, 11, "å±±ã®æ¥");
  if (year >= 2003) add(9, nthWeekday(year, 9, 1, 3), "æ¬èã®æ¥");
  else add(9, 15, "æ¬èã®æ¥");
  add(9, autumnalEquinoxDay(year), "ç§åã®æ¥");
  if (year >= 2000) add(10, nthWeekday(year, 10, 1, 2), "ã¹ãã¼ãã®æ¥");
  else if (year >= 1966) add(10, 10, "ä½è²ã®æ¥");
  add(11, 3, "æåã®æ¥");
  add(11, 23, "å¤å´æè¬ã®æ¥");

  // ç¹ä¾ã§ç§»åããç¥æ¥ï¼ç¾è¡å¶åº¦ã§ä»£è¡¨çãªå¹´ï¼
  const special = {
    2020: [[7,23,"æµ·ã®æ¥"],[7,24,"ã¹ãã¼ãã®æ¥"],[8,10,"å±±ã®æ¥"]],
    2021: [[7,22,"æµ·ã®æ¥"],[7,23,"ã¹ãã¼ãã®æ¥"],[8,8,"å±±ã®æ¥"]]
  };
  if (special[year]) {
    for (const [m,d,n] of special[year]) add(m,d,n);
    if (year === 2020) { map.delete(`${year}-07-${String(nthWeekday(year,7,1,3)).padStart(2,"0")}`); map.delete(`${year}-10-${String(nthWeekday(year,10,1,2)).padStart(2,"0")}`); }
    if (year === 2021) { map.delete(`${year}-07-${String(nthWeekday(year,7,1,3)).padStart(2,"0")}`); map.delete(`${year}-10-${String(nthWeekday(year,10,1,2)).padStart(2,"0")}`); }
  }

  // å½æ°ã®ä¼æ¥ï¼ç¥æ¥ã«æã¾ããå¹³æ¥
  const dates = [...map.keys()].sort();
  for (let i = 0; i < dates.length - 1; i++) {
    const a = parseISO(dates[i]), b = parseISO(dates[i + 1]);
    const between = new Date(a); between.setDate(a.getDate() + 2);
    const middle = new Date(a); middle.setDate(a.getDate() + 1);
    if (toISO(between) === dates[i + 1] && middle.getDay() !== 0) {
      const iso = toISO(middle);
      if (!map.has(iso)) map.set(iso, "å½æ°ã®ä¼æ¥");
    }
  }
  // æ¯æ¿ä¼æ¥ï¼æ¥æã®ç¥æ¥ã®æ¬¡ã®ãç¥æ¥ã§ãªãæ¥ï¼
  const originals = [...map.entries()];
  for (const [iso] of originals) {
    const date = parseISO(iso);
    if (date.getDay() === 0) {
      const substitute = new Date(date);
      do {
        substitute.setDate(substitute.getDate() + 1);
      } while (map.has(toISO(substitute)));
      map.set(toISO(substitute), "æ¯æ¿ä¼æ¥");
    }
  }
  return map;
}
function eventStart(e) {
  return e.startDate || e.date;
}
function eventEnd(e) {
  return e.endDate || e.startDate || e.date;
}
function eventIncludesDate(e, date) {
  const start = eventStart(e), end = eventEnd(e);
  return Boolean(start && end && start <= date && date <= end);
}
function eventsFor(date) {
  const holiday = japaneseHolidays(parseISO(date).getFullYear()).get(date);
  const holidayEvent = holiday ? [{id:`holiday-${date}`, date, title:holiday, category:"ç¥æ¥", kind:"holiday"}] : [];
  return [
    ...holidayEvent,
    ...(visibleKinds.common ? commonEvents.filter(e => eventIncludesDate(e, date)).map(e => ({...e, kind:"common"})) : []),
    ...(visibleKinds.personal ? personalEvents.filter(e => eventIncludesDate(e, date)).map(e => ({...e, kind:"personal"})) : [])
  ];
}
function renderCalendar() {
  const year = shownMonth.getFullYear(), month = shownMonth.getMonth();
  monthLabel.textContent = `${year}å¹´ ${month + 1}æ`;
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);
  const weekdays = [...grid.querySelectorAll(".weekday")];
  grid.innerHTML = "";
  weekdays.forEach(day => grid.appendChild(day));
  const holidays = japaneseHolidays(year);
  for (let i = 0; i < 42; i++) {
    const date = new Date(start); date.setDate(start.getDate() + i);
    const iso = toISO(date), events = eventsFor(iso);
    const button = document.createElement("button");
    button.type = "button"; button.className = "day";
    if (date.getMonth() !== month) button.classList.add("outside");
    if (iso === toISO(today)) button.classList.add("today");
    if (iso === selectedDate) button.classList.add("selected");
    if (date.getDay() === 0 || holidays.has(iso)) button.classList.add("holiday-day");
    const chips = events.slice(0, 2).map(e =>
      `<span class="event-chip ${e.kind}">${escapeHTML(e.title)}</span>`).join("");
    const more = events.length > 2 ? `<span class="more-events">ã»ã${events.length-2}ä»¶</span>` : "";
    button.innerHTML = `<span class="day-number">${date.getDate()}</span><span class="day-events">${chips}${more}</span>`;
    button.setAttribute("aria-label", `${year}å¹´${month+1}æ${date.getDate()}æ¥`);
    button.addEventListener("click", () => { selectedDate = iso; if (date.getMonth() !== shownMonth.getMonth()) shownMonth = new Date(date.getFullYear(),date.getMonth(),1); render(); });
    grid.appendChild(button);
  }
}
function renderSelectedEvents() {
  const d = parseISO(selectedDate);
  selectedDateLabel.textContent = `${d.getFullYear()}å¹´${d.getMonth()+1}æ${d.getDate()}æ¥`;
  const events = eventsFor(selectedDate);
  if (!events.length) { eventList.innerHTML = '<p class="empty-message">ãã®æ¥ã®äºå®ã¯ã¾ã ããã¾ããã</p>'; return; }
  eventList.innerHTML = events.map(e => {
    const personal = e.kind === "personal";
    const isHoliday = e.kind === "holiday";
    const time = e.time ? ` Â· ${escapeHTML(e.time)}` : "";
    const start = eventStart(e), end = eventEnd(e);
    const period = start && end && start !== end
      ? ` Â· ${escapeHTML(start)}ã${escapeHTML(end)}`
      : "";
    return `<div class="event-row">
      <span class="event-kind ${personal ? "personal" : isHoliday ? "holiday" : ""}"></span>
      <div class="event-info"><strong>${escapeHTML(e.title)}</strong>
      <small>${escapeHTML(e.category || (isHoliday ? "ç¥æ¥" : "ãã®ä»"))}${period}${time} Â· ${personal ? "åäººäºå®" : isHoliday ? "ç¥æ¥" : "å±éäºå®"}</small></div>
      ${personal ? `<div class="event-tools"><button class="edit-button" type="button" data-edit="${escapeHTML(e.id)}">ç·¨é</button><button class="delete-button" type="button" data-delete="${escapeHTML(e.id)}">åé¤</button></div>` : isHoliday ? '<span class="common-label">ç¥æ¥</span>' : '<span class="common-label">å±é</span>'}
    </div>`;
  }).join("");
  eventList.querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => editEvent(b.dataset.edit)));
  eventList.querySelectorAll("[data-delete]").forEach(b => b.addEventListener("click", () => {
    personalEvents = personalEvents.filter(e => e.id !== b.dataset.delete); savePersonalEvents(); render();
  }));
}
function render() { renderCalendar(); renderSelectedEvents(); }
function openForm() {
  addPanel.hidden = false;
  editingIdInput.value = "";
  document.querySelector("#form-title").textContent = "åäººã®äºå®ãè¿½å ";
  document.querySelector("#submit-event").textContent = "äºå®ãä¿å­";
  form.reset(); dateInput.value = selectedDate; endDateInput.value = selectedDate;
  addPanel.scrollIntoView({behavior:"smooth",block:"nearest"});
  titleInput.focus();
}
function editEvent(id) {
  const e = personalEvents.find(item => item.id === id);
  if (!e) return;
  addPanel.hidden = false;
  editingIdInput.value = id;
  document.querySelector("#form-title").textContent = "åäººã®äºå®ãç·¨é";
  document.querySelector("#submit-event").textContent = "å¤æ´ãä¿å­";
  titleInput.value = e.title;
  dateInput.value = eventStart(e);
  endDateInput.value = eventEnd(e);
  timeInput.value = e.time || "";
  categoryInput.value = e.category || "ãã©ã¤ãã¼ã";
  addPanel.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function closeForm() { addPanel.hidden = true; form.reset(); editingIdInput.value = ""; }

document.querySelector("#prev-month").addEventListener("click", () => { shownMonth = new Date(shownMonth.getFullYear(),shownMonth.getMonth()-1,1); render(); });
document.querySelector("#next-month").addEventListener("click", () => { shownMonth = new Date(shownMonth.getFullYear(),shownMonth.getMonth()+1,1); render(); });
document.querySelector("#today-button").addEventListener("click", () => { shownMonth = new Date(today.getFullYear(),today.getMonth(),1); selectedDate = toISO(today); render(); });
document.querySelector("#show-form").addEventListener("click", openForm);
document.querySelector("#close-form").addEventListener("click", closeForm);
document.querySelector("#cancel-form").addEventListener("click", closeForm);
document.querySelector("#toggle-common").addEventListener("change", e => { visibleKinds.common = e.target.checked; render(); });
document.querySelector("#toggle-personal").addEventListener("change", e => { visibleKinds.personal = e.target.checked; render(); });

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = titleInput.value.trim(), date = dateInput.value, endDate = endDateInput.value, id = editingIdInput.value;
  if (!title || !date || !endDate || endDate < date) {
    alert("çµäºæ¥ã¯éå§æ¥ä»¥éã®æ¥ä»ã«ãã¦ãã ããã");
    return;
  }
  const data = {title,date,endDate,time:timeInput.value,category:categoryInput.value};
  if (id) personalEvents = personalEvents.map(e => e.id === id ? {...e,...data} : e);
  else personalEvents.push({id:`${Date.now()}-${Math.random().toString(16).slice(2)}`,...data});
  savePersonalEvents(); selectedDate = date;
  const d = parseISO(date); shownMonth = new Date(d.getFullYear(),d.getMonth(),1);
  closeForm(); render();
});
async function loadCommonEvents() {
  try {
    const response = await fetch(COMMON_EVENTS_URL,{cache:"no-store"});
    if (!response.ok) throw new Error("calendar.json could not be loaded");
    const data = await response.json();
    commonEvents = Array.isArray(data)
      ? data.filter(e => (e.startDate || e.date) && e.title && (e.endDate || e.startDate || e.date))
      : [];
  } catch (error) { console.warn("å±éäºå®ãèª­ã¿è¾¼ãã¾ããã§ããã",error); commonEvents=[]; }
  render();
}
render();
