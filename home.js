"use strict";

const theme = document.querySelector(".theme");

theme.addEventListener("click", () => {
  const light = document.body.classList.toggle("light");
  theme.setAttribute("aria-pressed", String(light));
  theme.dispatchEvent(new Event("themechange"));
});

const picker = document.querySelector(".sky-picker");
const toggle = picker.querySelector(".open-picker");
const skies = picker.querySelector("#skies");
const choices = [...skies.querySelectorAll("button")];
const skyKey = "tghyscifi.home.sky";
function useSky(name) {
  if (!choices.some(button => button.dataset.choice === name)) return;
  document.body.dataset.sky = name;
  for (const button of choices) {
    button.setAttribute("aria-pressed", String(button.dataset.choice === name));
  }
}
function openPicker(open) {
  skies.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
}
useSky(window.HOME_CONFIG.background);
try { useSky(localStorage.getItem(skyKey)); } catch { /* Storage can be disabled for local files. */ }
toggle.addEventListener("click", () => openPicker(skies.hidden));
for (const button of choices) {
  button.addEventListener("click", () => {
    useSky(button.dataset.choice);
    try { localStorage.setItem(skyKey, button.dataset.choice); } catch { /* Keep this session's choice. */ }
    openPicker(false);
    toggle.focus({ preventScroll: true });
  });
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !skies.hidden) {
    openPicker(false);
    toggle.focus({ preventScroll: true });
  }
});
for (const type of ["pointerdown", "focusin"]) {
  document.addEventListener(type, event => {
    if (!skies.hidden && !picker.contains(event.target)) openPicker(false);
  });
}

const { from, through, days } = JSON.parse(document.getElementById("calendar").textContent);
const year = document.getElementById("year");
const detail = document.getElementById("detail");
const compact = matchMedia("(max-width: 640px)");
const dayMs = 86400000;
const start = Date.parse(from);
const length = Math.round((Date.parse(through) - start) / dayMs) + 1;
const weeks = Math.ceil(length / 7);
const englishDate = options => new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
const shortMonth = englishDate({ month: "short" });
const fullMonth = englishDate({ month: "long" });
const shortDate = englishDate({ month: "short", day: "numeric" });
function ordinal(day) {
  if (day >= 11 && day <= 13) return day + "th";
  return day + (["th", "st", "nd", "rd"][day % 10] || "th");
}
const entries = Array.from({ length }, (_, i) => {
  const date = new Date(start + i * dayMs);
  const iso = date.toISOString().slice(0, 10);
  const [count, level] = days[iso] || [0, 0];
  return { date, iso, count, level };
});

const total = entries.reduce((sum, entry) => sum + entry.count, 0);
const caption = document.getElementById("total");
caption.textContent = (total || "No").toLocaleString("en-US") +
  (total === 1 ? " contribution" : " contributions") + " in the last year";
caption.title = "GitHub · " + from + " – " + through;

const buttons = entries.map(({ date, iso, count, level }, index) => {
  const cell = document.createElement("button");
  cell.type = "button";
  cell.className = "cell";
  cell.tabIndex = index === length - 1 ? 0 : -1;
  cell.dataset.date = iso;
  cell.dataset.level = level;
  const label = (count || "No") + (count === 1 ? " contribution" : " contributions") +
    " on " + fullMonth.format(date) + " " + ordinal(date.getUTCDate());
  cell.setAttribute("aria-label", label + ", " + date.getUTCFullYear());
  return cell;
});

function drawPeriod(firstWeek, endWeek) {
  const period = document.createElement("div");
  period.className = "period";
  period.style.setProperty("--columns", endWeek - firstWeek);
  const axis = document.createElement("div");
  axis.className = "axis";
  axis.setAttribute("aria-hidden", "true");
  for (const label of ["", "Mon", "", "Wed", "", "Fri", ""]) {
    const tick = document.createElement("span");
    tick.textContent = label;
    axis.append(tick);
  }
  period.append(axis);
  for (let w = firstWeek; w < endWeek; w++) {
    const week = document.createElement("div");
    week.className = "week";
    const offset = w * 7;
    const first = entries.slice(offset, offset + 7).find(d => d.date.getUTCDate() === 1);
    if (first) {
      const month = document.createElement("span");
      month.className = w === endWeek - 1 ? "month last" : "month";
      month.textContent = shortMonth.format(first.date);
      week.append(month);
    }
    week.append(...buttons.slice(offset, offset + 7));
    period.append(week);
  }
  year.append(period);
}

function renderYear() {
  const focused = year.contains(document.activeElement) ? document.activeElement : null;
  detail.hidden = true;
  year.replaceChildren();
  // Keep the calendar chronological on small screens, splitting only at a Sunday.
  if (compact.matches) {
    const middle = Math.floor(weeks / 2);
    drawPeriod(0, middle);
    drawPeriod(middle, weeks);
  } else {
    drawPeriod(0, weeks);
  }
  focused?.focus({ preventScroll: true });
}
renderYear();
compact.addEventListener("change", renderYear);

let current = buttons.at(-1);
function show(cell) {
  detail.hidden = !cell;
  if (!cell) return;
  detail.textContent = cell.getAttribute("aria-label").split(",")[0] + ".";
  const frame = detail.parentElement.getBoundingClientRect();
  const rect = cell.getBoundingClientRect();
  const half = detail.offsetWidth / 2;
  const center = rect.left - frame.left + rect.width / 2;
  detail.style.left = Math.max(half, Math.min(frame.width - half, center)) + "px";
  detail.style.top = rect.top - frame.top - 7 + "px";
}
function select(cell) {
  current.tabIndex = -1;
  current = cell;
  current.tabIndex = 0;
  show(current);
}

year.addEventListener("focusin", event => select(event.target));
year.addEventListener("focusout", () => show(null));
year.addEventListener("pointerover", event => {
  if (event.target.matches(".cell")) show(event.target);
});
year.addEventListener("pointerleave", () => {
  show(year.contains(document.activeElement) ? current : null);
});
year.addEventListener("click", event => {
  if (event.target.matches(".cell")) select(event.target);
});
document.addEventListener("pointerdown", event => {
  if (!year.contains(event.target)) show(null);
});
window.addEventListener("resize", () => show(null));
year.addEventListener("keydown", event => {
  const i = buttons.indexOf(event.target);
  if (i === -1) return;
  if (event.key === "Escape") return show(null);
  const index = {
    ArrowLeft: i - 7, ArrowRight: i + 7, ArrowUp: i - 1, ArrowDown: i + 1,
    Home: 0, End: length - 1
  }[event.key];
  if (typeof index !== "number") return;
  event.preventDefault();
  buttons[Math.max(0, Math.min(length - 1, index))].focus();
});

function renderActivity(snapshot) {
  const { month, commits, created, privateCount, privateFrom, privateTo } = snapshot;
  const first = new Date(month + "-01");
  const next = new Date(Date.parse(snapshot.through) + dayMs).toISOString().slice(0, 10);
  const monthTitle = document.getElementById("activity-month");
  monthTitle.textContent = fullMonth.format(first) + " ";
  const yearLabel = document.createElement("span");
  yearLabel.textContent = first.getUTCFullYear();
  monthTitle.append(yearLabel);
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  const sum = commits.reduce((n, item) => n + item.count, 0);

  function link(url, text) {
    const a = document.createElement("a");
    a.href = url;
    a.textContent = text;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }
  function list(id, items, title) {
    if (!items.length) return;
    const group = document.getElementById(id);
    group.hidden = false;
    group.querySelector("summary span").textContent = title;
    for (const item of items) {
      const row = document.createElement("li");
      const repo = "https://github.com/" + item.repo;
      row.append(link(repo, item.repo));
      if (id === "commits") {
        const filter = "?author=tghyscifi&since=" + month + "-01&until=" + next;
        const bar = document.createElement("i");
        bar.style.setProperty("--share", Math.ceil(item.count * 100 / sum) + "%");
        row.append(link(repo + "/commits" + filter, plural(item.count, "commit", "commits")), bar);
      } else {
        const lang = document.createElement("small");
        lang.textContent = item.language;
        const date = document.createElement("time");
        date.dateTime = item.date;
        date.textContent = shortDate.format(new Date(item.date));
        row.append(lang, date);
      }
      group.querySelector("ul").append(row);
    }
  }
  list("commits", commits, "Created " + plural(sum, "commit", "commits") + " in " +
    plural(commits.length, "repository", "repositories"));
  list("created", created, "Created " + plural(created.length, "repository", "repositories"));
  if (privateCount) {
    const hiddenRepos = document.getElementById("private");
    hiddenRepos.hidden = false;
    hiddenRepos.querySelector("span").textContent =
      plural(privateCount, "contribution", "contributions") + " in private repositories";
    hiddenRepos.querySelector("small").textContent = shortDate.format(new Date(privateFrom)) +
      " – " + shortDate.format(new Date(privateTo));
  }
  if (!privateCount && !commits.length && !created.length) monthTitle.parentElement.hidden = true;
}
renderActivity(JSON.parse(document.getElementById("activity").textContent));
