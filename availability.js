import { fetchSlots } from "/js/wix/booking.js";
import { fetchServiceBySlug } from "/js/wix/services.js";

const TIME_ZONE = "America/Detroit";
const CARE_SLUG = "private-pay-in-home-care-1-hour";
const SEGMENTS = {
  morning: [7, 8, 9, 10, 11],
  afternoon: [12, 13, 14, 15, 16],
  evening: [17, 18, 19, 20, 21]
};
const WEEK_LIMIT = 8;

function dateKeyInDetroit() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const get = key => parts.find(p => p.type === key)?.value || "";
  return get("year") + "-" + get("month") + "-" + get("day");
}
function fromKey(key) {
  return new Date(key + "T12:00:00");
}
function keyFromUTC(date) {
  return date.getUTCFullYear() + "-" +
    String(date.getUTCMonth() + 1).padStart(2, "0") + "-" +
    String(date.getUTCDate()).padStart(2, "0");
}
function startOfWeek(key) {
  const date = new Date(key + "T00:00:00Z");
  const daysFromMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - daysFromMonday);
  return keyFromUTC(date);
}
function addDays(key, offset) {
  const date = new Date(key + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return keyFromUTC(date);
}
function dayLabel(key) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC", weekday: "short", day: "numeric", month: "short"
  }).format(new Date(key + "T12:00:00Z"));
}
function timeLabel(time) {
  const hour = Number(time.slice(0, 2));
  const minute = time.slice(3, 5);
  return ((hour % 12) || 12) + ":" + minute + " " + (hour < 12 ? "AM" : "PM");
}
function escapeHTML(v) {
  return String(v ?? "").replace(/[&<>"']/g, c =>
    ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
}
function setupAvailability(root) {
  let weekOffset = 0;
  let segment = "morning";
  let service = null;
  let slots = [];
  let loading = true;
  let error = "";
  let lastUpdated = null;
  let fetchSequence = 0;
  const sourceWeek = startOfWeek(dateKeyInDetroit());

  const weekPrev = root.querySelector("[data-action='prev-week']");
  const weekNext = root.querySelector("[data-action='next-week']");
  const refresh = root.querySelector("[data-action='refresh']");
  const weekTitle = root.querySelector("[data-week-label]");
  const grid = root.querySelector("[data-time-grid]");
  const statusLine = root.querySelector("[data-load-status]");
  const segmentsBox = root.querySelector(".av-segments");
  const fallback = root.querySelector("[data-availability-fallback]");

  function display() {
    const first = addDays(sourceWeek, weekOffset * 7);
    const days = Array.from({length:7}, (_,n)=>addDays(first,n));
    const last = days[6];
    weekTitle.textContent = dayLabel(first) + " – " + dayLabel(last);
    weekPrev.disabled = weekOffset === 0;
    weekNext.disabled = weekOffset >= WEEK_LIMIT - 1;
    refresh.disabled = loading;

    for (const button of root.querySelectorAll("[data-segment]")) {
      const active = button.dataset.segment === segment;
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("is-active", active);
    }

    // If live times can't load, hide the empty grid and show the posted hours instead.
    const failed = !loading && !!error;
    root.classList.toggle("av-failed", failed);
    if (segmentsBox) segmentsBox.hidden = failed;
    grid.hidden = failed;
    if (fallback) fallback.hidden = !failed;

    if (loading) {
      statusLine.textContent = "Checking open times…";
      root.setAttribute("aria-busy","true");
    } else {
      root.removeAttribute("aria-busy");
      if (error) {
        statusLine.textContent = "Open times can't be shown right now.";
      } else {
        const stamp = new Intl.DateTimeFormat("en-US", {
          timeZone: TIME_ZONE, hour:"numeric", minute:"2-digit"
        }).format(lastUpdated || new Date());
        statusLine.textContent = "Current as of " + stamp + " Eastern Time · Automatically refreshes while this page is open.";
      }
    }

    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hourCycle: "h23"
    }).formatToParts(new Date());
    const part = name => parts.find(p => p.type === name)?.value || "";
    const currentLocalMinute = part("year") + "-" + part("month") + "-" + part("day") + "T" + part("hour") + ":" + part("minute");
    const starts = new Set(
      (slots || []).filter(slot => slot.bookable)
        .map(slot => String(slot.startLocal || "").slice(0,16))
    );
    const times = SEGMENTS[segment].flatMap(hour =>
      [String(hour).padStart(2, "0") + ":00", String(hour).padStart(2, "0") + ":30"]
    );
    let html = '<table class="av-grid"><caption class="sr-only">Open times for one-hour private-pay care. Green pulses mean this exact half-hour start time can be requested. A red X means it cannot currently be requested.</caption><thead><tr><th scope="col">Time (ET)</th>';
    for (const day of days) {
      const isToday = day === dateKeyInDetroit();
      html += '<th scope="col"' + (isToday ? ' class="av-today"' : '') + '>' + escapeHTML(dayLabel(day)) + '</th>';
    }
    html += "</tr></thead><tbody>";
    for (const time of times) {
      html += '<tr><th scope="row">' + escapeHTML(timeLabel(time)) + '</th>';
      for (const day of days) {
        const combined = day + "T" + time;
        if (loading || error) {
          html += '<td><span class="av-cell av-unknown"><span aria-hidden="true">–</span><span class="sr-only">Status unavailable</span></span></td>';
        } else if (starts.has(combined) && combined > currentLocalMinute) {
          const link = "/service.html?slug=" + encodeURIComponent(CARE_SLUG) +
            "&date=" + encodeURIComponent(day) + "&time=" + encodeURIComponent(time);
          html += '<td><a class="av-cell av-open" href="' + link + '" aria-label="' +
            escapeHTML(dayLabel(day) + " at " + timeLabel(time) + ": Available to request. Opens care inquiry") +
            '" title="Request this time"><span class="av-led" aria-hidden="true"></span>' +
            '<span class="av-cell-word" aria-hidden="true">Open</span></a></td>';
        } else {
          html += '<td><span class="av-cell av-closed"><span class="av-x" aria-hidden="true">×</span><span class="av-cell-word" aria-hidden="true">No</span><span class="sr-only">' +
            escapeHTML(dayLabel(day) + " at " + timeLabel(time) + ": Not currently available") + '</span></span></td>';
        }
      }
      html += "</tr>";
    }
    html += "</tbody></table>";
    grid.innerHTML = html;
  }
  async function load() {
    const id = ++fetchSequence;
    loading = true;
    error = "";
    display();
    try {
      if (!service) {
        service = await fetchServiceBySlug(CARE_SLUG);
        if (!service) throw new Error("Care service could not be found");
      }
      const from = addDays(sourceWeek, weekOffset * 7);
      const response = await fetchSlots(service, {
        from: fromKey(from),
        days: 7,
        timeZone: TIME_ZONE
      });
      if (id !== fetchSequence) return;
      slots = response.slots || [];
      lastUpdated = new Date();
    } catch (e) {
      if (id !== fetchSequence) return;
      slots = [];
      error = "Unavailable";
    } finally {
      if (id === fetchSequence) {
        loading = false;
        display();
      }
    }
  }
  root.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.segment && SEGMENTS[button.dataset.segment]) {
      segment = button.dataset.segment;
      display();
    } else if (button.dataset.action === "prev-week" && weekOffset > 0) {
      weekOffset--;
      load();
    } else if (button.dataset.action === "next-week" && weekOffset < WEEK_LIMIT - 1) {
      weekOffset++;
      load();
    } else if (button.dataset.action === "refresh") {
      load();
    }
  });
  load();
  const interval = setInterval(() => {
    if (document.visibilityState === "visible" && !loading) load();
  }, 90000);
  window.addEventListener("pagehide", () => clearInterval(interval), {once:true});
}
for (const container of document.querySelectorAll("[data-availability-calendar]")) {
  setupAvailability(container);
}
