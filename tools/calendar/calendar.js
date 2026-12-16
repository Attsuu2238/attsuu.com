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
  } catch {
    return [];
  }
}

function savePersonalEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(personalEvents));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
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
  // 日本の祝日・振替休日・国民の休日を生成（通常の年の祝日法に対応）
  const map = new Map();

  const add = (month, day, name) =>
    map.set(`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`, name);

  add(1, 1, "元日");

  if (year >= 2000) add(1, nthWeekday(year, 1, 1, 2), "成人の日");
  else add(1, 15, "成人の日");

  add(2, 11, "建国記念の日");

  if (year >= 2020) add(2, 23, "天皇誕生日");
  else if (year >= 1989 && year <= 2018) add(12, 23, "天皇誕生日");

  add(3, vernalEquinoxDay(year), "春分の日");
  add(4, 29, year >= 2007 ? "昭和の日" : "みどりの日");
  add(5, 3, "憲法記念日");
  add(5, 4, year >= 2007 ? "みどりの日" : "国民の休日");
  add(5, 5, "こどもの日");

  if (year >= 2003) add(7, nthWeekday(year, 7, 1, 3), "海の日");
  else if (year >= 1996) add(7, 20, "海の日");

  if (year >= 2016) add(8, 11, "山の日");

  if (year >= 2003) add(9, nthWeekday(year, 9, 1, 3), "敬老の日");
  else add(9, 15, "敬老の日");

  add(9, autumnalEquinoxDay(year), "秋分の日");

  if (year >= 2000) add(10, nthWeekday(year, 10, 1, 2), "スポーツの日");
  else if (year >= 1966) add(10, 10, "体育の日");

  add(11, 3, "文化の日");
  add(11, 23, "勤労感謝の日");

  // 特例で移動した祝日（現行制度で代表的な年）
  const special = {
    2020: [[7,23,"海の日"],[7,24,"スポーツの日"],[8,10,"山の日"]],
    2021: [[7,22,"海の日"],[7,23,"スポーツの日"],[8,8,"山の日"]]
  };

  if (special[year]) {
    for (const [m,d,n] of special[year]) add(m,d,n);

    if (year === 2020) {
      map.delete(`${year}-07-${String(nthWeekday(year,7,1,3)).padStart(2,"0")}`);
      map.delete(`${year}-10-${String(nthWeekday(year,10,1,2)).padStart(2,"0")}`);
    }

    if (year === 2021) {
      map.delete(`${year}-07-${String(nthWeekday(year,7,1,3)).padStart(2,"0")}`);
      map.delete(`${year}-10-${String(nthWeekday(year,10,1,2)).padStart(2,"0")}`);
    }
  }

  // 国民の休日：祝日に挟まれた平日
  const dates = [...map.keys()].sort();

  for (let i = 0; i < dates.length - 1; i++) {
    const a = parseISO(dates[i]);
    const b = parseISO(dates[i + 1]);

    const between = new Date(a);
    between.setDate(a.getDate() + 2);

    const middle = new Date(a);
    middle.setDate(a.getDate() + 1);

    if (toISO(between) === dates[i + 1] && middle.getDay() !== 0) {
      const iso = toISO(middle);
      if (!map.has(iso)) map.set(iso, "国民の休日");
    }
  }

  // 振替休日（日曜の祝日の次の、祝日でない日）
  const originals = [...map.entries()];

  for (const [iso] of originals) {
    const date = parseISO(iso);

    if (date.getDay() === 0) {
      const substitute = new Date(date);

      do {
        substitute.setDate(substitute.getDate() + 1);
      } while (map.has(toISO(substitute)));

      map.set(toISO(substitute), "振替休日");
    }
  }

  return map;
}

// 予定の開始日を取得
function eventStart(e) {
  return e.startDate || e.date;
}

// 予定の終了日を取得
function eventEnd(e) {
  return e.endDate || e.startDate || e.date;
}

// 指定日が予定期間内か判定
function eventIncludesDate(e, date) {
  const start = eventStart(e);
  const end = eventEnd(e);

  return Boolean(start && end && start <= date && date <= end);
}

function eventsFor(date) {
  const holiday = japaneseHolidays(parseISO(date).getFullYear()).get(date);

  const holidayEvent = holiday
    ? [{
        id: `holiday-${date}`,
        date,
        title: holiday,
        category: "祝日",
        kind: "holiday"
      }]
    : [];

  return [
    ...holidayEvent,

    ...(visibleKinds.common
      ? commonEvents
          .filter(e => eventIncludesDate(e, date))
          .map(e => ({...e, kind: "common"}))
      : []),

    ...(visibleKinds.personal
      ? personalEvents
          .filter(e => eventIncludesDate(e, date))
          .map(e => ({...e, kind: "personal"}))
      : [])
  ];
}

function renderCalendar() {
  const year = shownMonth.getFullYear();
  const month = shownMonth.getMonth();

  monthLabel.textContent = `${year}年 ${month + 1}月`;

  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);

  const weekdays = [...grid.querySelectorAll(".weekday")];

  grid.innerHTML = "";
  weekdays.forEach(day => grid.appendChild(day));

  const holidays = japaneseHolidays(year);

  for (let i = 0; i < 42; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);

    const iso = toISO(date);
    const events = eventsFor(iso);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "day";

    if (date.getMonth() !== month) button.classList.add("outside");
    if (iso === toISO(today)) button.classList.add("today");
    if (iso === selectedDate) button.classList.add("selected");

    if (date.getDay() === 0 || holidays.has(iso)) {
      button.classList.add("holiday-day");
    }

    const chips = events.slice(0, 2).map(e =>
      `<span class="event-chip ${e.kind}">${escapeHTML(e.title)}</span>`
    ).join("");

    const more = events.length > 2
      ? `<span class="more-events">ほか${events.length - 2}件</span>`
      : "";

    button.innerHTML = `
      <span class="day-number">${date.getDate()}</span>
      <span class="day-events">${chips}${more}</span>
    `;

    button.setAttribute(
      "aria-label",
      `${year}年${month + 1}月${date.getDate()}日`
    );

    button.addEventListener("click", () => {
      selectedDate = iso;

      if (date.getMonth() !== shownMonth.getMonth()) {
        shownMonth = new Date(date.getFullYear(), date.getMonth(), 1);
      }

      render();
    });

    grid.appendChild(button);
  }
}

function renderSelectedEvents() {
  const d = parseISO(selectedDate);

  selectedDateLabel.textContent =
    `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;

  const events = eventsFor(selectedDate);

  if (!events.length) {
    eventList.innerHTML =
      '<p class="empty-message">この日の予定はまだありません。</p>';
    return;
  }

  eventList.innerHTML = events.map(e => {
    const personal = e.kind === "personal";
    const isHoliday = e.kind === "holiday";
    const time = e.time ? ` · ${escapeHTML(e.time)}` : "";

    const start = eventStart(e);
    const end = eventEnd(e);

    const period = start && end && start !== end
      ? ` · ${escapeHTML(start)}〜${escapeHTML(end)}`
      : "";

    return `
      <div class="event-row">
        <span class="event-kind ${personal ? "personal" : isHoliday ? "holiday" : ""}"></span>

        <div class="event-info">
          <strong>${escapeHTML(e.title)}</strong>
          <small>
            ${escapeHTML(e.category || (isHoliday ? "祝日" : "その他"))}${period}${time}
            · ${personal ? "個人予定" : isHoliday ? "祝日" : "共通予定"}
          </small>
        </div>

        ${personal
          ? `<div class="event-tools">
              <button class="edit-button" type="button" data-edit="${escapeHTML(e.id)}">編集</button>
              <button class="delete-button" type="button" data-delete="${escapeHTML(e.id)}">削除</button>
            </div>`
          : isHoliday
            ? '<span class="common-label">祝日</span>'
            : '<span class="common-label">共通</span>'
        }
      </div>
    `;
  }).join("");

  eventList.querySelectorAll("[data-edit]").forEach(b =>
    b.addEventListener("click", () => editEvent(b.dataset.edit))
  );

  eventList.querySelectorAll("[data-delete]").forEach(b =>
    b.addEventListener("click", () => {
      personalEvents = personalEvents.filter(e => e.id !== b.dataset.delete);
      savePersonalEvents();
      render();
    })
  );
}

function render() {
  renderCalendar();
  renderSelectedEvents();
}

function openForm() {
  addPanel.hidden = false;

  editingIdInput.value = "";

  document.querySelector("#form-title").textContent = "個人の予定を追加";
  document.querySelector("#submit-event").textContent = "予定を保存";

  form.reset();

  dateInput.value = selectedDate;
  endDateInput.value = selectedDate;

  addPanel.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });

  titleInput.focus();
}

function editEvent(id) {
  const e = personalEvents.find(item => item.id === id);

  if (!e) return;

  addPanel.hidden = false;
  editingIdInput.value = id;

  document.querySelector("#form-title").textContent = "個人の予定を編集";
  document.querySelector("#submit-event").textContent = "変更を保存";

  titleInput.value = e.title;
  dateInput.value = eventStart(e);
  endDateInput.value = eventEnd(e);
  timeInput.value = e.time || "";
  categoryInput.value = e.category || "プライベート";

  addPanel.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}

function closeForm() {
  addPanel.hidden = true;
  form.reset();
  editingIdInput.value = "";
}

// 月の移動
document.querySelector("#prev-month").addEventListener("click", () => {
  shownMonth = new Date(
    shownMonth.getFullYear(),
    shownMonth.getMonth() - 1,
    1
  );
  render();
});

document.querySelector("#next-month").addEventListener("click", () => {
  shownMonth = new Date(
    shownMonth.getFullYear(),
    shownMonth.getMonth() + 1,
    1
  );
  render();
});

// 今日へ移動
document.querySelector("#today-button").addEventListener("click", () => {
  shownMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedDate = toISO(today);
  render();
});

// フォーム操作
document.querySelector("#show-form").addEventListener("click", openForm);
document.querySelector("#close-form").addEventListener("click", closeForm);
document.querySelector("#cancel-form").addEventListener("click", closeForm);

// 表示切り替え
document.querySelector("#toggle-common").addEventListener("change", e => {
  visibleKinds.common = e.target.checked;
  render();
});

document.querySelector("#toggle-personal").addEventListener("change", e => {
  visibleKinds.personal = e.target.checked;
  render();
});

// 予定の保存
form.addEventListener("submit", event => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const date = dateInput.value;
  const endDate = endDateInput.value;
  const id = editingIdInput.value;

  if (!title || !date || !endDate || endDate < date) {
    alert("終了日は開始日以降の日付にしてください。");
    return;
  }

  const data = {
    title,
    date,
    endDate,
    time: timeInput.value,
    category: categoryInput.value
  };

  if (id) {
    personalEvents = personalEvents.map(e =>
      e.id === id ? {...e, ...data} : e
    );
  } else {
    personalEvents.push({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      ...data
    });
  }

  savePersonalEvents();

  selectedDate = date;

  const d = parseISO(date);
  shownMonth = new Date(d.getFullYear(), d.getMonth(), 1);

  closeForm();
  render();
});

// 共通予定の読み込み
async function loadCommonEvents() {
  try {
    const response = await fetch(COMMON_EVENTS_URL, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("calendar.json could not be loaded");
    }

    const data = await response.json();

    commonEvents = Array.isArray(data)
      ? data.filter(e =>
          (e.startDate || e.date) &&
          e.title &&
          (e.endDate || e.startDate || e.date)
        )
      : [];

  } catch (error) {
    console.warn("共通予定を読み込めませんでした。", error);
    commonEvents = [];
  }

  render();
}

render();
loadCommonEvents();
