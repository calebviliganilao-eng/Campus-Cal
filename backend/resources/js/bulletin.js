const x = ["Campus events", "Room changes", "Cancelled"], re = { month: new Date((/* @__PURE__ */ new Date()).getFullYear(), (/* @__PURE__ */ new Date()).getMonth(), 1), day: 0, type: "", venue: "", search: "", expired: true, desc: false, expand: false, zoom: false }, g = (e) => String(e ?? "").replace(/[&<>"']/g, (n) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[n]), I = (e) => e.status === "cancelled" || /cancel/i.test(e.category) ? x[2] : e.previous_venue || /room change|classroom change|venue change/i.test(e.category) ? x[1] : x[0];
function calendarJump(date) {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const options = months.map((month, index) =>
    '<option value="' + index + '"' + (index === date.getMonth() ? " selected" : "") + ">" + month + "</option>"
  ).join("");
  return '<form class="calendar-jump" aria-label="Go to month and year"><label>Month<select name="month">' + options +
    '</select></label><label>Year<input name="year" type="text" inputmode="numeric" pattern="[1-9][0-9]{3}" title="Enter a four-digit year" required value="' +
    date.getFullYear() + '"></label><button type="submit" aria-label="Go to selected month and year">Go</button></form>';
}
function P(e, n, r = []) {
  const i = re, t = i.month, p = new Set(r.map((d) => Number(d.event_id))), c = t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0"), u = t.toLocaleDateString("en-US", { month: "long", year: "numeric" }), h = n.filter((d) => d.date.startsWith(c)), y = (d) => h.filter((o) => !d || I(o) === d).length;
  document.querySelector("#stats").innerHTML = x.map((d, o) => '<div class="stat k' + o + '"><b>' + y(d) + "</b>" + d + "</div>").join("");
  const a = (d) => ["", ...x].map((o) => '<button data-type="' + o + '" aria-pressed="' + (i.type === o) + '">' + (o || (d ? "All announcements" : "All")) + (d ? "<em>" + y(o) + "</em>" : "") + "</button>").join(""), l = (d) => '<input id="' + d + '" type="search" aria-label="Search announcements" placeholder="' + (d === "side-search" ? "Search titles or venues\u2026" : "Search title, room, subject\u2026") + '" value="' + g(i.search) + '">';
  let b = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => "<span>" + d + "</span>").join("") + "<i></i>".repeat(t.getDay());
  for (let d = 1; d <= new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); d++) {
    const o = c + "-" + String(d).padStart(2, "0");
    b += '<button aria-label="' + o + '" data-pick="' + d + '" class="' + ((/* @__PURE__ */ new Date()).toDateString() === new Date(t.getFullYear(), t.getMonth(), d).toDateString() ? "today " : "") + (h.some((M) => M.date === o) ? "marked" : "") + '" aria-pressed="' + (d === i.day) + '">' + d + "</button>";
  }
  const H = '<div class="mini-nav"><button type="button" data-move="-1" aria-label="Previous month">‹</button><span>' +
    t.toLocaleDateString("en-US", { month: "short", year: "numeric" }) +
    '</span><button type="button" data-move="1" aria-label="Next month">›</button></div>' + calendarJump(t);
  e.innerHTML = '<div class="spread"><aside class="rail"><section><h3 class="quick-calendar-title">Quick date jump<button type="button" id="zoom-calendar" class="calendar-zoom-trigger" aria-label="Expand calendar" title="Expand calendar">\u2922</button></h3>' + H + '<div class="mini">' + b + "</div></section><section><h3>Keyword search</h3>" + l("side-search") + '</section><section><h3>Announcement category</h3><div class="railcats">' + a(true) + '</div></section><section><label>College / venue filter<select id="venue"><option value="">All venues</option>' + [...new Set(h.map((d) => d.venue))].map((d) => "<option " + (i.venue === d ? "selected" : "") + ">" + g(d) + "</option>").join("") + '</select></label></section><label class="toggle">Include expired notices<input id="expired" type="checkbox" ' + (i.expired ? "checked" : "") + '></label></aside><section class="paper"><div class="issue"><h1>' + u + '</h1><button data-move="-1" aria-label="Previous month">\u2039</button><button data-move="1" aria-label="Next month">\u203A</button><button id="expand">Expand all</button></div><div class="legend"><span>Event</span><span>Room change</span><span>Cancelled</span></div><div class="controls"><label>Sort &amp; filter options' + l("main-search") + '</label><label class="sort">Sort by<select id="sort"><option>Date (ascending)</option><option ' + (i.desc ? "selected" : "") + '>Date (descending)</select></label><div class="chips">' + a(false) + '</div></div><div id="feed"></div><footer id="count"></footer></section></div>';
  const f = e.querySelector(".spread");
  if (i.zoom) {
    let d = '<div class="zoom-weekdays">' + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((o) => "<span>" + o + "</span>").join("") + '</div><div class="zoom-grid">' + "<i></i>".repeat(t.getDay());
    for (let o = 1; o <= new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); o++) {
      const M = c + "-" + String(o).padStart(2, "0"), z = h.filter((L) => L.date === M);
      const dayLabel = new Date(t.getFullYear(), t.getMonth(), o).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      d += '<div class="zoom-day ' + (new Date(t.getFullYear(), t.getMonth(), o).toDateString() === (/* @__PURE__ */ new Date()).toDateString() ? "today " : "") + (o === i.day ? "selected" : "") + '"><button type="button" class="zoom-date" data-zoom-pick="' + o + '" aria-label="Show events for ' + dayLabel + '">' + o + '</button>' + z.slice(0, 3).map((L) => '<button type="button" class="zoom-event k' + x.indexOf(I(L)) + '" data-event-detail="' + L.id + '" title="' + g(L.title) + '" aria-label="Open details for ' + g(L.title) + '">' + g(new Date("2000-01-01T" + L.start).toLocaleTimeString("en-PH", {hour:"numeric", minute:"2-digit", timeZone:"Asia/Manila"}) + " " + L.title) + "</button>").join("") + (z.length > 3 ? "<small>+" + (z.length - 3) + " more</small>" : "") + "</div>";
    }
    d += "<i></i>".repeat((7 - (t.getDay() + new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()) % 7) % 7) + "</div>", f.insertAdjacentHTML("beforeend", '<div class="calendar-zoom-overlay"><section class="calendar-zoom" role="dialog" aria-modal="true" aria-labelledby="zoom-title"><div class="calendar-zoom-head"><div><h2 id="zoom-title">' + u + '</h2>' + calendarJump(t) + '</div><div class="zoom-actions"><button type="button" data-move="-1" aria-label="Previous month">\u2039</button><button type="button" data-move="1" aria-label="Next month">\u203A</button><button type="button" data-zoom-today>Today</button><button type="button" id="zoom-close" aria-label="Close calendar">×</button></div></div><div class="zoom-legend"><span>Campus event</span><span>Venue change</span><span>Cancelled</span></div>' + d + '<p class="zoom-hint">Select a date to view that day\u2019s announcements.</p></section></div>'), f.querySelector("#zoom-close").focus();
    document.body.classList.add("calendar-modal-open");
  }
  function F() {
    const d = h.filter((o) => (!i.day || Number(o.date.slice(-2)) === i.day) && (!i.venue || o.venue === i.venue) && (!i.type || I(o) === i.type) && (i.expired || /* @__PURE__ */ new Date(o.date + "T" + o.end) >= /* @__PURE__ */ new Date()) && (o.title + " " + o.venue + " " + o.previous_venue + " " + o.description + " " + o.organizer + " " + o.participants).toLowerCase().includes(i.search.toLowerCase()));
    i.desc && d.reverse(), f.querySelector("#feed").innerHTML = d.map((o) => '<article class="notice k' + x.indexOf(I(o)) + '"><time><strong>' + g(o.date.slice(-2)) + "</strong>" + t.toLocaleString("en-US", { month: "short" }) + "</time><div><small>" + g(o.status === "cancelled" ? "Cancelled activity" : o.category) + '</small><h2><a href="#Event ' + o.id + '">' + g(o.title) + "</a></h2>" + (o.status === "approved" ? pinButton(o.id, p.has(Number(o.id))) : "") + "<p>\u25F7 " + g(o.start.slice(0, 5) + " \u2013 " + o.end.slice(0, 5)) + "</p><p>\u2316 " + (o.previous_venue ? "<del>" + g(o.previous_venue) + "</del> \u2192 " : "") + g(o.venue) + "</p><p>" + g(o.organizer) + " \xB7 Written by " + g(o.written_by) + "</p><details " + (i.expand ? "open" : "") + "><summary>View full details</summary><p>" + g(o.description) + "</p><p>Who&#39;s involved: " + g(o.participants || o.organizer) + "</p><p>Approval: " + g(o.status) + '</p><img alt="Event poster" loading="lazy" decoding="async" src="' + g(o.poster_url || "/site/events/" + o.id + "/poster") + '"></details></div></article>').join("") || '<div class="quiet empty-state"><div class="date-icon" aria-hidden="true">' + t.toLocaleString("en-US", { month: "short" }) + "</div><h2>" + (n.length ? "No matching announcements" : "No events have been published yet") + "</h2><p>" + (n.length ? "Choose another date or clear the filters." : "Approved campus notices will appear here.") + "</p></div>", f.querySelector("#count").textContent = d.length + " announcement" + (d.length === 1 ? "" : "s"), f.querySelector("#expand").textContent = i.expand ? "Collapse all" : "Expand all", f.querySelector("#expand").disabled = !d.length;
  }
  f.onclick = (d) => {
    if (d.target.classList.contains("calendar-zoom-overlay")) {
      i.zoom = false, P(e, n, r);
      return;
    }
    const o = d.target.closest("button");
    if (o) {
      if (o.dataset.move) {
        const next = new Date(t.getFullYear(), t.getMonth() + Number(o.dataset.move), 1);
        if (next.getFullYear() < 1000 || next.getFullYear() > 9999) return;
        i.month = next;
        i.day = 0;
        i.venue = "";
      }
      else if (o.id === "zoom-calendar") i.zoom = true;
      else if (o.id === "zoom-close") i.zoom = false;
      else if (o.hasAttribute("data-zoom-today")) i.month = new Date(new Date().getFullYear(), new Date().getMonth(), 1), i.day = new Date().getDate();
      else if (o.dataset.zoomPick) i.day = Number(o.dataset.zoomPick), i.zoom = false;
      else if (o.dataset.pick) i.day = i.day === Number(o.dataset.pick) ? 0 : Number(o.dataset.pick);
      else if (o.hasAttribute("data-type")) i.type = o.dataset.type;
      else if (o.id === "expand") {
        i.expand = !i.expand, F();
        return;
      } else return;
      P(e, n, r);
    }
  }, f.oninput = (d) => {
    d.target.type === "search" && (i.search = d.target.value, f.querySelectorAll("input[type=search]").forEach((o) => o.value = i.search), F());
  }, f.onchange = (d) => {
    if (d.target.id === "venue") i.venue = d.target.value;
    else if (d.target.id === "expired") i.expired = d.target.checked;
    else if (d.target.id === "sort") i.desc = d.target.selectedIndex === 1;
    else return;
    F();
  }, f.onsubmit = (event) => {
    const form = event.target;
    if (!form.matches(".calendar-jump")) return;
    event.preventDefault();
    event.stopPropagation();
    i.month = new Date(Number(form.elements.year.value), Number(form.elements.month.value), 1);
    i.day = 0;
    i.venue = "";
    P(e, n, r);
    e.querySelector((i.zoom ? ".calendar-zoom" : ".rail") + ' .calendar-jump button').focus({ preventScroll: true });
  }, f.onkeydown = (d) => {
    d.key === "Escape" && i.zoom && (i.zoom = false, P(e, n, r));
  }, document.body.classList.toggle("calendar-modal-open", i.zoom), F();
}
const N = document.querySelector("#page"), C = document.querySelector("#message"), V = document.querySelector("nav");
let toastTimer;
function toast(message) { clearTimeout(toastTimer); C.textContent = message; toastTimer = setTimeout(() => { if (C.textContent === message) C.textContent = ""; }, 3000); }
let q, qFetchedAt = 0, v = decodeURIComponent(location.hash.slice(1)) || "Dashboard", S = /* @__PURE__ */ new Date(), O = "all", T = false, ae = [], B = null, dashboardCarouselTimer = null;
const pendingPins = new Map();
let pinRevision = 0;
const settingsKey = "campuscal-settings", themes = ["light", "dim", "dark", "system"], defaultSettings = {notifications: true, savedReminders: true, theme: "light", reducedMotion: false};
function readSettings() { try { const settings = {...defaultSettings, ...JSON.parse(localStorage.getItem(settingsKey) || "{}")} ; return {...settings, theme: themes.includes(settings.theme) ? settings.theme : "light"}; } catch { return {...defaultSettings}; } }
function applySettings() { const settings = readSettings(), systemDark = matchMedia("(prefers-color-scheme: dark)").matches, dark = settings.theme === "dark" || settings.theme === "dim" || settings.theme === "system" && systemDark; document.documentElement.dataset.theme = settings.theme; document.documentElement.dataset.colorMode = dark ? "dark" : "light"; document.documentElement.dataset.reduceMotion = settings.reducedMotion ? "true" : "false"; document.documentElement.style.colorScheme = dark ? "dark" : "light"; }
function saveSettings(settings) { try { localStorage.setItem(settingsKey, JSON.stringify(settings)); } catch {} applySettings(); }
const s = (e) => String(e ?? "").replace(/[&<>"']/g, (n) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[n]), R = (e, n = e) => '<a href="#' + encodeURIComponent(e) + '">' + s(n) + "</a>", le = (e) => "<button>" + s(e) + "</button>", m = (e, n = "text", r = "") => "<label>" + s(e.replaceAll("_", " ")) + '<input required name="' + e + '" type="' + n + '" value="' + s(r) + '" ' + (n === "file" ? 'accept="' + (e === "poster" ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,application/pdf") + '"' : "") + "></label>", j = (e, n, r) => '<form data-path="' + e + '">' + n + le(r) + "</form>", ne = (e) => '<p class="empty">' + e + "</p>", D = (e, n) => "<article><h2>" + s(e) + "</h2>" + n + "</article>", k = (e, n, r) => e.length ? e.map(n).join("") : ne(r), A = (e) => [e.getFullYear(), String(e.getMonth() + 1).padStart(2, "0"), String(e.getDate()).padStart(2, "0")].join("-"), de = (e) => '<article class="card"><img alt="" src="' + s(e.poster_url) + '"><section><small>' + s(e.category) + "</small><h2>" + R("Event " + e.id, e.title) + "</h2><p>" + s(e.date + " \xB7 " + e.start.slice(0, 5) + " \xB7 " + e.venue) + "</p><p>" + s(e.description.slice(0, 160)) + "</p></section></article>", Z = (e) => {
  const notice = e.notices.find((item) => !item.is_read && item.message.startsWith("Venue changed for "));
  if (!notice) return "";
  if (v === "Dashboard") {
    return '<aside class="venue-alert venue-alert-classic"><span role="status">' + s(notice.message) +
      '</span><button type="button" data-dismiss="' + s(notice.id) + '" aria-label="Dismiss venue alert">Dismiss ×</button></aside>';
  }
  const change = venueChange(notice.message);
  return '<aside class="venue-alert"><span class="notification-icon" aria-hidden="true">↪</span><div class="venue-alert-copy" role="status"><span class="notification-kind">Venue change</span><strong>' + s(change?.title || notice.message) + '</strong>' + venueLocations(change) + '</div><button type="button" data-dismiss="' + s(notice.id) + '" aria-label="Dismiss venue change" title="Dismiss">×</button></aside>';
}, ee = (e, n) => n.pinned_events.some((r) => Number(r.event_id) === Number(e.id)), se = (e, n) => pinButton(e.id, ee(e, n)), K = (e) => {
  const n = new Map(e.pinned_events.map((t) => [Number(t.event_id), t])), r = A(/* @__PURE__ */ new Date()), i = /* @__PURE__ */ new Date();
  return i.setDate(i.getDate() + 7), e.events.filter((t) => t.status === "approved" && n.has(Number(t.id)) && (t.date > r || t.date === r && t.end >= new Date().toLocaleTimeString("en-GB", {timeZone:"Asia/Manila",hour12:false})) && t.date <= A(i)).map((t) => ({ event: t, pin: n.get(Number(t.id)) }));
}, X = (e) => { const settings = readSettings(); return settings.notifications ? e.notices.filter((n) => !n.is_read).length + (settings.savedReminders ? K(e).filter((n) => n.pin.reminder_for !== n.event.date).length : 0) : 0; };
function venueChange(message) {
  const match = message.match(/^Venue changed for (.+?): (.+?) → (.+)$/s);
  if (!match || match[2].includes(": ") || match[3].includes(" → ")) return null;
  return { title: match[1], from: match[2], to: match[3] };
}
function venueLocations(change) {
  if (!change) return "";
  return '<div class="venue-locations"><span><span class="sr-only">Previous venue: </span><del>' + s(change.from) + '</del></span><span aria-hidden="true">→</span><span><span class="sr-only">New venue: </span><b>' + s(change.to) + '</b></span></div>';
}
function relativeTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const elapsed = (date.getTime() - Date.now()) / 1000, units = [[60, "second"], [3600, "minute"], [86400, "hour"], [604800, "day"], [2629800, "week"], [31557600, "month"], [Infinity, "year"]];
  const [limit, unit] = units.find(([limit]) => Math.abs(elapsed) < limit);
  const divisor = unit === "second" ? 1 : unit === "minute" ? 60 : unit === "hour" ? 3600 : unit === "day" ? 86400 : unit === "week" ? 604800 : unit === "month" ? 2629800 : 31557600;
  return new Intl.RelativeTimeFormat("en", {numeric:"auto"}).format(Math.round(elapsed / divisor), unit);
}
function eventDateTime(date, time) {
  const value = new Date(date + "T" + time), day = value.toLocaleDateString("en-US", {month:"long", day:"numeric", year:"numeric"}), hour = value.toLocaleTimeString("en-US", {hour:"numeric", minute:"2-digit"});
  return Number.isNaN(value.getTime()) ? date + " " + time : day + " at " + hour;
}
function notificationRow({ kind, icon, title, details, when, action, id }) {
  return '<li class="notification-row' + (action ? ' is-unread' : '') + '"><span class="notification-icon" aria-hidden="true">' + icon + '</span><div class="notification-copy"><div class="notification-label"><span class="notification-kind">' + kind + '</span>' + (action ? '<span class="notification-unread-dot" role="img" aria-label="Unread"></span>' : '') + '</div>' + title + details + '<div class="notification-meta">' + when + (action ? '<button type="button" ' + action + '="' + s(id) + '">Mark read</button>' : '') + '</div></div></li>';
}
function notificationList(data, full = false) {
  const settings = readSettings();
  if (!settings.notifications && !full) return '<p class="notification-empty">Notifications are turned off. Turn them on in Account preferences.</p>';
  const reminders = (settings.savedReminders ? K(data) : []).map(({ event, pin }) => notificationRow({
    kind: "Upcoming saved event", icon: "◷",
    title: '<a class="notification-title" href="#Event ' + s(event.id) + '">' + s(event.title) + '</a>',
    details: '<p>' + s(event.venue) + '</p>',
    when: '<time datetime="' + s(event.date + "T" + event.start.slice(0, 5)) + '">' + s(eventDateTime(event.date, event.start)) + '</time>',
    action: pin.reminder_for !== event.date ? "data-reminder-read" : "", id: event.id,
  }));
  const notices = data.notices.map((notice) => {
    const change = venueChange(notice.message);
    const venue = notice.message.startsWith("Venue changed for ");
    const cancelled = notice.message.startsWith("Cancelled activity: ");
    const saved = notice.message.startsWith("Saved event: ");
    const savedEvent = notice.message.match(/^Saved event: (.+?) is on (\d{4}-\d{2}-\d{2}) at (\d{2}:\d{2}:\d{2}) in (.+?)\.?$/s);
    const cancellation = notice.message.match(/^Cancelled activity: (.+)$/s);
    const eventUpdate = notice.message.match(/^Event (submitted|approved|rejected) #(\d+): (.+)$/s);
    const report = /^Website report(?: #\d+)?: /.test(notice.message);
    const kind = eventUpdate ? 'Event ' + eventUpdate[1] : venue ? "Venue change" : cancelled ? "Event cancelled" : saved ? "Saved event" : report ? "Website report" : notice.message.startsWith("Your requested description change") ? "Description request" : "CampusCal update";
    const title = eventUpdate?.[3] || change?.title || savedEvent?.[1] || cancellation?.[1] || (report ? notice.message.slice(notice.message.indexOf(": ") + 2) : notice.message);
    const event = data.events.find((item) => item.title === title || notice.message.includes(item.title));
    const href = eventUpdate ? eventUpdate[1] === "submitted" ? "#Admin" : "#My%20Events" : event ? "#Event " + event.id : "";
    const detail = report && data.user.admin ? '<button type="button" class="activity-detail" data-report-notice="' + s(notice.id) + '">View full report</button>' : eventUpdate ? '<a class="activity-detail" href="' + href + '">' + (eventUpdate[1] === "submitted" ? "Review submission" : "View my events") + '</a>' : savedEvent ? '<p>' + s(eventDateTime(savedEvent[2], savedEvent[3])) + ' · ' + s(savedEvent[4]) + '</p>' : '';
    const date = new Date(notice.created_at), relative = relativeTime(notice.created_at);
    const when = Number.isNaN(date.getTime()) ? '' : '<time datetime="' + date.toISOString() + '" title="' + s(date.toLocaleString("en-US", {month:"long", day:"numeric", year:"numeric", hour:"numeric", minute:"2-digit"})) + '">' + s(relative) + '</time>';
    return notificationRow({
      kind, icon: eventUpdate ? ({submitted:"↗",approved:"✓",rejected:"×"}[eventUpdate[1]]) : venue ? "↪" : cancelled ? "×" : saved ? "★" : report ? "!" : "•",
      title: href ? '<a class="notification-title" href="' + href + '">' + s(title) + '</a>' : '<strong class="notification-title">' + s(title) + '</strong>',
      details: venueLocations(change) + detail, when, action: notice.is_read ? "" : "data-dismiss", id: notice.id,
    });
  });
  const rows = reminders.concat(notices).join("");
  return rows ? '<ul class="notification-list" role="list">' + rows + '</ul>' : emptyState("check", "No notifications yet", "Campus updates and reminders will appear here.");
}
function ce(data) {
  const unread = X(data);
  return '<div class="notification-widget"><button type="button" id="notification-toggle" aria-label="Notifications, ' + unread + ' unread" aria-expanded="' + T + '" aria-controls="notification-panel"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>' + (unread ? '<span aria-hidden="true">' + unread + '</span>' : '') + '</button><section class="notification-panel" id="notification-panel" aria-label="Notifications" ' + (T ? "" : "hidden") + '><div class="notification-panel-head"><div><b>Notifications</b><span class="notification-count"' + (unread ? '>' + unread + ' unread</span>' : ' hidden></span>') + '</div><div class="notification-panel-actions">' + (unread ? '<button type="button" data-mark-all-read>Mark all as read</button>' : '') + '<a href="#Activity">All activity <span aria-hidden="true">↗</span></a></div></div>' + notificationList(data) + '</section></div>';
}
function activityPage(data) {
  return '<section class="activity-page"><div class="activity-heading"><div><small>CAMPUSCAL UPDATES</small><h2>All activity</h2><p>Your saved reminders, event decisions, and campus updates.</p></div><span class="notification-count">' + X(data) + ' unread</span></div>' + notificationList(data, true) + '</section>';
}
async function refreshActivity() {
  if (!q || document.hidden || document.body.classList.contains('auth-page')) return;
  try {
    const updates = await E('activity');
    const changed = JSON.stringify(q.notices) !== JSON.stringify(updates.notices) || q.pending_events !== updates.pending_events;
    Object.assign(q, updates);
    if (!changed) return;
    qFetchedAt = 0;
    const center = document.querySelector('#notification-center');
    if (!center.contains(document.activeElement)) center.innerHTML = ce(q);
    const adminLink = V.querySelector('a[href="#Admin"]');
    if (adminLink) adminLink.textContent = 'Admin' + (q.pending_events ? ' · ' + q.pending_events : '');
    const accountLink = V.querySelector('a[href="#Account"]');
    if (accountLink) accountLink.textContent = 'Account' + (X(q) ? ' · ' + X(q) : '');
    const activity = N.querySelector('.activity-page');
    if (activity && !activity.contains(document.activeElement)) activity.outerHTML = activityPage(q);
  } catch { /* Keep the last known activity during a network interruption. */ }
}
function pe(e) {
  const n = e.user, r = s(n.name.trim().slice(0, 1).toUpperCase() || "U"), i = n.avatar_url ? '<img src="' + s(n.avatar_url) + '" alt="Profile photo">' : "<span>" + r + "</span>", t = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "Graduate", "Faculty / Staff"], p = (c, u, h, y = "text", a = "") => "<label>" + u + '<input name="' + c + '" type="' + y + '" value="' + s(h || "") + '" ' + a + "></label>";
  return '<section class="account-card profile-card"><form data-path="profile" class="account-profile-form"><div class="profile-heading"><div class="profile-avatar">' + i + "</div><div><small>CampusCal account</small><h2>" + s(n.name) + "</h2><p>" + s(n.email) + '</p></div><span class="profile-role">' + (n.admin ? "Administrator" : "Student / Organizer") + '</span></div><div class="profile-fields">' + p("name", "Full name", n.name, "text", "required") + p("campus_id", "Campus ID number", n.campus_id, "text", 'placeholder="e.g. CC-DEMO-0002"') + p("college", "College / unit", n.college, "text", 'placeholder="Your MSU-IIT college"') + p("program", "Program / role", n.program, "text", 'placeholder="Degree program or staff role"') + '<label>Year level<select name="year_level"><option value="">Choose year level</option>' + t.map((c) => "<option value=\"" + s(c) + "\" " + (n.year_level === c ? "selected" : "") + ">" + s(c) + "</option>").join("") + "</select></label>" + p("phone", "Contact number", n.phone, "tel", 'placeholder="Optional"') + '<label class="profile-email">Email address<input type="email" value="' + s(n.email) + '" readonly></label><label class="profile-bio">About me<textarea name="bio" rows="3" maxlength="500" placeholder="A short introduction">' + s(n.bio || "") + '</textarea></label><label class="profile-photo">Profile photo<input name="avatar" type="file" accept="image/jpeg,image/png,image/webp"><small>JPG, PNG, or WebP \xB7 up to 3 MB</small></label></div><button type="submit" class="profile-save">Save profile</button></form></section>';
}
function ue(data) {
  return '<section class="account-card account-activity"><div class="notification-panel-head"><h2>Notifications</h2><a href="#Activity">View all activity</a>' + (X(data) ? '<button type="button" data-mark-all-read>Mark all as read</button>' : '') + '</div>' + notificationList(data) + '</section>';
}
function pinLabel(saved) {
  return saved ? "★ Saved" : "☆ Save event";
}
function pinButton(id, saved) {
  const pending = pendingPins.get(Number(id));
  return '<button type="button" class="pin-event" data-pin="' + id + '" aria-pressed="' + (pending ?? saved) + '"' + (pending !== undefined ? ' aria-disabled="true"' : '') + '>' + pinLabel(pending ?? saved) + '</button>';
}
async function togglePin(button) {
  const id = Number(button.dataset.pin);
  if (pendingPins.has(id)) return;
  const saved = button.getAttribute("aria-pressed") !== "true";
  const syncButtons = (state, pending) => {
    document.querySelectorAll('[data-pin="' + id + '"]').forEach((item) => {
      item.setAttribute("aria-pressed", String(state));
      item.setAttribute("aria-disabled", String(pending));
      item.textContent = pinLabel(state);
    });
  };
  pendingPins.set(id, saved);
  v = v.split("?")[0];
  C.textContent = "";
  syncButtons(saved, true);
  try {
    await E("events/" + id + "/pin", null, saved ? "POST" : "DELETE");
    const isPinned = (pin) => Number(pin.event_id) === id;
    if (!saved) q.pinned_events = q.pinned_events.filter((pin) => !isPinned(pin));
    else if (!q.pinned_events.some(isPinned)) q.pinned_events.push({event_id: id, reminder_for: null});
    pinRevision++;
    qFetchedAt = 0;
    await _();
    toast(saved ? "Event saved. You’ll be notified about this event." : "Saved event cancelled.");
  } catch (error) {
    C.textContent = error.message || "Could not update the saved event.";
  } finally {
    pendingPins.delete(id);
    syncButtons(q.pinned_events.some((pin) => Number(pin.event_id) === id), false);
  }
}
const w = (e, n, r, i) => '<form class="admin-review-action ' + r + '" data-path="' + (e.includes("/") ? e : "review/" + e + "/" + n) + '"><input type="hidden" name="status" value="' + r + '"><button type="submit">' + s(i) + "</button></form>", U = (e) => e?.poster_url || (e?.poster ? "/site/events/" + e.id + "/poster" : ""), ie = (e, n) => {
  const i = U(e), t = '<button type="button" class="modal-close" data-close-event-detail aria-label="Close event details">\xD7</button>', p = n.user.admin && e.status === "pending" ? '<div class="event-review-actions">' + w("events", e.id, "approved", "Approve event") + w("events", e.id, "rejected", "Reject submission") + "</div>" : "", c = ["pending", "approved", "rejected", "cancelled"].includes(e.status) ? e.status : "pending", u = new Date(e.date + "T00:00:00").toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" }), h = (label, value) => '<div class="event-fact"><small>' + label + "</small><b>" + value + "</b></div>", y = e.previous_venue ? '<span class="event-venue-old">' + s(e.previous_venue) + "</span><b aria-hidden=\"true\">\u2192</b> " + s(e.venue) : s(e.venue), a = n.user.admin && e.user_id === n.user.id && e.status === "approved" ? '<div class="event-modal-request">' + D("Request a venue change", j("events/" + e.id + "/venue-request", m("venue", "text", e.venue), "Send for approval")) + "</div>" : "";
  return '<div class="event-overlay" data-event-dialog><section class="event-modal" role="dialog" aria-modal="true" aria-labelledby="event-title">' + t + '<header class="event-modal-top"><div class="event-modal-kicker"><span class="event-category-pill">' + s(e.category || "Campus event") + '</span><span class="event-status-pill ' + c + '">' + s(e.status) + '</span></div><div class="event-modal-title-row"><h1 id="event-title">' + s(e.title) + "</h1>" + (e.status === "approved" ? se(e, n) : "") + '</div><p class="event-modal-description">' + s(e.description || "") + '</p></header><div class="event-modal-content"><div class="event-modal-grid">' + h("Date", u) + h("Time", s(e.start.slice(0, 5) + "–" + e.end.slice(0, 5))) + h("Venue", y) + h("Who is involved", s(e.participants || e.organizer || "Not specified")) + h("Organizer", s(e.organizer || "Campus organizer")) + h("Written by", s(e.written_by || e.author || "CampusCal organizer")) + "</div>" + (i ? '<figure class="event-modal-poster"><img alt="Event poster for ' + s(e.title) + '" src="' + s(i) + '"><figcaption>Event poster</figcaption></figure>' : '<div class="event-modal-no-poster">No event photo was uploaded.</div>') + (p ? '<footer class="event-modal-actions">' + p + "</footer>" : "") + a + "</div></section></div>";
}, Y = (e, n, r, i) => '<section class="admin-panel ' + i + '"><header class="admin-panel-head"><div><small>Review queue</small><h3>' + e + '</h3></div><span class="admin-queue-count">' + n + '</span></header><div class="admin-card-list">' + (r || '<p class="admin-empty"><span aria-hidden="true">✓</span> All caught up</p>') + "</div></section>";
function me(e, n) {
  const r = e.events.map((a) => ({ ...a, ...n.events.find((l) => Number(l.id) === Number(a.id)) || {} }));
  ae = [...new Map([...n.events, ...r].map((a) => [Number(a.id), a])).values()];
  const i = r.map((a) => {
    const l = U(a), b = (/* @__PURE__ */ new Date(a.date + "T00:00:00")).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
    return '<article class="admin-review-card event-review-card"><button type="button" class="admin-review-thumb" data-review-event="' + a.id + '" aria-label="Open details and photo for ' + s(a.title) + '">' + (l ? '<img src="' + s(l) + '" alt="Poster for ' + s(a.title) + '">' : "<span>No photo</span>") + '</button><div class="admin-review-content"><div class="admin-review-title"><div><small>' + s(a.category || "Campus event") + "</small><h4>" + s(a.title) + '</h4></div><span class="admin-badge pending">Pending</span></div><p class="admin-review-description">' + s(a.description || "") + '</p><div class="admin-review-facts"><span>\u25F7 ' + s(b + " \xB7 " + a.start.slice(0, 5) + "\u2013" + a.end.slice(0, 5)) + "</span><span>\u2316 " + s(a.venue) + "</span><span>By " + s(a.author || a.written_by || "Organizer") + '</span></div><div class="admin-review-actions"><button type="button" class="admin-detail-link" data-review-event="' + a.id + '">Review details \u2197</button>' + w("events", a.id, "approved", "Approve") + w("events", a.id, "rejected", "Reject") + "</div></div></article>";
  }).join(""), p = e.access_requests.map((a) => '<article class="admin-simple-card"><div class="admin-card-heading"><div><small>Role request</small><h4>' + s(a.requester_name || "Account #" + a.user_id) + '</h4></div><span class="admin-badge pending">Pending</span></div><p class="admin-card-meta">' + s(a.requester_email || "") + (a.campus_id ? " \xB7 " + s(a.campus_id) : "") + '</p><div class="admin-review-actions">' + w("access_requests", a.id, "approved", "Grant admin access") + w("access_requests", a.id, "rejected", "Reject request") + "</div></article>").join(""), c = e.venue_requests.map((a) => {
    const l = n.events.find((H) => Number(H.id) === Number(a.event_id)), b = U(l);
    return '<article class="admin-review-card venue-review-card"><button type="button" class="admin-review-thumb" data-review-event="' + a.event_id + '" aria-label="Open ' + s(a.title) + ' details">' + (b ? '<img src="' + s(b) + '" alt="Event poster">' : "<span>Campus</span>") + '</button><div class="admin-review-content"><div class="admin-review-title"><div><small>Venue update \xB7 ' + s(a.author) + "</small><h4>" + s(a.title) + '</h4></div><span class="admin-badge pending">Pending</span></div><div class="venue-compare admin-venue-compare"><div><small>Current venue</small><span>' + s(a.from_venue) + '</span></div><b aria-hidden="true">\u2192</b><div><small>Proposed venue</small><span>' + s(a.to_venue) + "</span></div></div>" + (l ? '<p class="admin-card-meta">' + s(l.date + " \xB7 " + l.start.slice(0, 5) + "\u2013" + l.end.slice(0, 5)) + ' \xB7 <button type="button" class="admin-inline-detail" data-review-event="' + l.id + '">View event details</button></p>' : "") + '<div class="admin-review-actions">' + w("venue-review/" + a.id, a.id, "approved", "Approve venue") + w("venue-review/" + a.id, a.id, "rejected", "Reject request") + "</div></div></article>";
  }).join(""), d = e.description_requests.map((a) => {
    const l = n.events.find((b) => Number(b.id) === Number(a.event_id)), b = U(l) || a.poster_url;
    return '<article class="admin-review-card description-review-card"><button type="button" class="admin-review-thumb" data-review-event="' + a.event_id + '" aria-label="Open event details and poster for ' + s(a.event_title) + '">' + (b ? '<img src="' + s(b) + '" alt="Poster for ' + s(a.event_title) + '">' : "<span>Campus</span>") + '</button><div class="admin-review-content"><div class="admin-review-title"><div><small>Description update · ' + s(a.author) + '</small><h4>' + s(a.event_title) + '</h4></div><span class="admin-badge pending">Pending</span></div><div class="description-compare"><div><small>Current description</small><p>' + s(a.current_description) + '</p></div><b aria-hidden="true">→</b><div><small>Proposed description</small><p>' + s(a.proposed_description) + '</p></div></div><p class="admin-card-meta">' + s(a.event_date + " · " + a.event_start.slice(0, 5) + " · " + a.event_venue) + '</p><div class="admin-review-actions"><button type="button" class="admin-detail-link" data-review-event="' + a.event_id + '">View event ↗</button>' + w("description-review/" + a.id, a.id, "approved", "Approve change") + w("description-review/" + a.id, a.id, "rejected", "Reject") + "</div></div></article>";
  }).join(""), u = n.events.map((a) => {
    const l = U(a);
    return '<details class="admin-managed-event" data-managed-event data-status="' + s(a.status) + '" data-search="' + s([a.title,a.date,a.venue,a.organizer].join(" ").toLowerCase()) + '"><summary><span class="admin-badge ' + (a.status === "cancelled" ? "cancelled" : a.status === "approved" ? "approved" : "pending") + '">' + s(a.status) + '</span><span class="managed-event-copy"><b>' + s(a.title) + "</b><small>" + s(a.date + " \xB7 " + a.start.slice(0, 5) + " \xB7 " + a.venue) + '</small></span><span class="managed-chevron" aria-hidden="true">\u2304</span></summary><div class="admin-managed-body"><button type="button" class="admin-detail-link" data-review-event="' + a.id + '">' + (l ? "View full details & photo \u2197" : "View full details \u2197") + '</button><form class="admin-edit-form" data-path="change/' + a.id + '"><div class="admin-edit-grid">' + m("title", "text", a.title) + '<label>Description<textarea name="description" rows="3" required>' + s(a.description) + "</textarea></label>" + m("category", "text", a.category) + m("organizer", "text", a.organizer) + m("participants", "text", a.participants) + m("venue", "text", a.venue) + m("date", "date", a.date) + m("start", "time", a.start.slice(0, 5)) + m("end", "time", a.end.slice(0, 5)) + '</div><button type="submit">Save event changes</button></form><div class="admin-event-danger">' + (a.status === "cancelled" ? '<span class="admin-cancelled-note">This event is cancelled.</span>' : '<form class="admin-cancel-form" data-path="change/' + a.id + '"><input type="hidden" name="status" value="cancelled"><button type="submit">Cancel event and notify users</button></form>') + '<button type="button" class="admin-delete-event" data-delete="' + a.id + '">Delete permanently</button></div></div></details>';
  }).join(""), h = e.events.length + e.access_requests.length + e.venue_requests.length + e.description_requests.length, y = [["Event submissions", e.events.length], ["Description edits", e.description_requests.length], ["Venue changes", e.venue_requests.length], ["Admin requests", e.access_requests.length]], openReports = (e.reports || []).filter((a) => a.status === "open").length;
  const queues = Y("Event submissions", e.events.length, i, "admin-event-queue") + Y("Description edits", e.description_requests.length, d, "admin-description-queue") + Y("Administrator requests", e.access_requests.length, p, "") + Y("Venue change requests", e.venue_requests.length, c, "admin-venue-queue");
  const users = (e.users || []).map((a) => {
    const self = Number(a.id) === Number(n.user.id), role = a.admin ? "admin" : "student";
    return '<form class="admin-user-row" data-path="users/' + Number(a.id) + '/role" data-role-change><div><b>' + s(a.name) + (self ? ' <span class="admin-user-you">You</span>' : "") + '</b><small>' + s(a.email) + '</small></div><label><span class="sr-only">Role for ' + s(a.name) + '</span><select name="role" data-role-select data-current-role="' + role + '" ' + (self ? "disabled" : "") + '><option value="student" ' + (!a.admin ? "selected" : "") + '>Student / Organizer</option><option value="admin" ' + (a.admin ? "selected" : "") + '>Administrator</option></select></label><button type="submit" disabled ' + (self ? 'title="You cannot change your own role"' : "") + '>Save role</button></form>';
  }).join("");
  const usersPanel = '<details class="admin-panel admin-users-panel"><summary class="admin-panel-head"><span><small>Access control</small><b>Manage user roles</b></span><span class="admin-queue-count">' + (e.users || []).length + '</span></summary><p class="admin-section-intro">Grant administrator access only to trusted CampusCal staff.</p><div class="admin-user-list">' + (users || '<p class="admin-empty">No users found.</p>') + '</div></details>';
  const managed = '<section class="admin-panel admin-manage-panel" data-admin-panel="events" role="tabpanel" hidden><header class="admin-panel-head"><div><small>Campus bulletin</small><h3>Manage campus events</h3></div><a class="admin-detail-link" href="#Publish%20event">+ Publish an event</a></header><p class="admin-section-intro">Open an event to edit details, view its poster, cancel it, or remove it.</p><div class="admin-event-filters"><label><span class="sr-only">Search campus events</span><input type="search" data-admin-search placeholder="Search events, venues, organizers…"></label><label><span class="sr-only">Filter by event status</span><select data-admin-status><option value="all">All statuses</option><option value="approved">Approved</option><option value="cancelled">Cancelled</option></select></label></div><div class="admin-managed-list">' + (u || '<p class="admin-empty">No events to manage yet.</p>') + '<p class="admin-empty admin-filter-empty" data-admin-no-results hidden>No events match these filters.</p></div></section>';
  return '<div class="admin-console"><nav class="admin-tabs" role="tablist" aria-label="Administration sections"><button type="button" role="tab" id="admin-tab-overview" aria-controls="admin-panel-overview" aria-selected="true" tabindex="0" data-admin-tab="overview">Overview &amp; Queues</button><button type="button" role="tab" id="admin-tab-events" aria-controls="admin-panel-events" aria-selected="false" tabindex="-1" data-admin-tab="events">Manage Events (' + n.events.length + ')</button><button type="button" role="tab" id="admin-tab-reports" aria-controls="admin-panel-reports" aria-selected="false" tabindex="-1" data-admin-tab="reports">Website Reports (' + openReports + ')</button></nav><section class="admin-overview" data-admin-panel="overview" id="admin-panel-overview" role="tabpanel" aria-labelledby="admin-tab-overview"><div class="admin-metrics">' + y.map(([a, l]) => '<article><span>' + a + '</span><b>' + l + '</b></article>').join("") + '</div><div class="admin-review-grid">' + queues + '</div>' + usersPanel + '</section>' + managed + '<section data-admin-panel="reports" id="admin-panel-reports" role="tabpanel" aria-labelledby="admin-tab-reports" hidden>' + reportPanel(e.reports) + '</section></div>';
}
function filterManagedEvents() {
  const root = document.querySelector(".admin-managed-list");
  if (!root) return;
  const query = root.closest("[data-admin-panel]").querySelector("[data-admin-search]").value.trim().toLowerCase(), status = root.closest("[data-admin-panel]").querySelector("[data-admin-status]").value;
  let visible = 0;
  root.querySelectorAll("[data-managed-event]").forEach((event) => { event.hidden = !(event.dataset.search.includes(query) && (status === "all" || event.dataset.status === status)); if (!event.hidden) visible++; });
  root.querySelector("[data-admin-no-results]").hidden = visible > 0;
}
function reportPanel(reports) {
  const all = reports || [], open = all.filter((r) => r.status === "open").length;
  const cards = all.map((r) => {
    const resolved = r.status === "resolved", when = new Date(r.created_at).toLocaleString("en-PH", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
    return '<article class="admin-report-card ' + (resolved ? "resolved" : "open") + '"><div class="admin-report-title"><div><small>' + s(r.category) + " \xB7 " + s(r.page) + '</small><h4>' + s(r.title) + '</h4></div><span class="admin-badge ' + (resolved ? "approved" : "pending") + '">' + (resolved ? "Resolved" : "Open") + '</span></div><p>' + s(r.description) + '</p><footer><span>Reported by ' + s(r.reporter_name) + " \xB7 " + s(r.reporter_email) + " \xB7 " + s(when) + "</span>" + (resolved ? "" : '<form data-path="reports/' + r.id + '/resolve"><button type="submit">Mark resolved</button></form>') + "</footer></article>";
  }).join("");
  return '<section class="admin-panel admin-report-panel"><header class="admin-panel-head"><div><small>CampusCal support</small><h3>Website reports</h3></div><span class="admin-queue-count">' + open + " open</span></header><p class=\"admin-section-intro\">Student and organizer reports are listed here for review.</p><div class=\"admin-report-list\">" + (cards || emptyState("check", "No website reports yet", "New reports will appear here for review.")) + "</div></section>";
}
async function E(e, n, r = n ? "POST" : "GET") {
  if (r !== "GET" && !e.endsWith("/pin")) qFetchedAt = 0;
  const url = "/site/" + e;
  const headers = new Headers({ Accept: "application/json", "X-CSRF-TOKEN": document.querySelector("meta[name=csrf-token]").content });
  const options = { method: r, headers, body: r === "GET" ? undefined : n };
  let response = await fetch(url, options);
  if (e === "login" && r === "POST" && response.status === 419) {
    const refresh = await fetch("/sanctum/csrf-cookie", { cache: "no-store" });
    const cookie = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)?.[1];
    if (refresh.ok && cookie) {
      headers.delete("X-CSRF-TOKEN");
      headers.set("X-XSRF-TOKEN", decodeURIComponent(cookie));
      response = await fetch(url, options);
    }
    if (response.status === 419) throw Error("Your sign-in session expired. Reload the page and try again with cookies enabled.");
  }
  const data = await response.json();
  if (!response.ok) throw Error(Object.values(data.errors || {}).flat().join(" ") || data.message);
  return data;
}
function ve() {
  const e = document.body.dataset.token ? "Reset password" : ["Register", "Forgot password"].includes(v) ? v : "Sign in", n = (e === "Register" ? m("name") : "") + m("email", "email", new URLSearchParams(location.search).get("email") || "") + (e === "Forgot password" ? "" : m("password", "password")) + (e === "Register" ? m("password_confirmation", "password") : "") + (e === "Reset password" ? '<input type="hidden" name="token" value="' + s(document.body.dataset.token) + '">' : ""), r = { "Sign in": "Sign in to CampusCal", Register: "Create your CampusCal account", "Forgot password": "Recover your account", "Reset password": "Choose a new password" }[e], i = { "Sign in": "Sign in", Register: "Register", "Forgot password": "Send reset link", "Reset password": "Save password" }[e], t = { Register: "register", "Forgot password": "forgot", "Reset password": "reset", "Sign in": "login" }, p = e === "Sign in" ? R("Register", "Register") + R("Forgot password", "Forgot password?") : R("Sign in", "Back to sign in");
  N.innerHTML = '<div class="entry"><aside class="entry-cover"><img src="/images/graduation.jpg" alt="MSU-IIT students at a campus event"><div class="entry-brand"><img class="entry-logo" src="/images/campuscal-logo.png" alt="CampusCal \xB7 MSU-IIT"></div><div class="entry-caption">Campus event<br>&amp; room change<br><em>bulletin.</em></div></aside><section class="entry-form"><h1>' + r + "</h1>" + j(t[e], n, i) + '<div class="entry-links">' + p + "</div></section></div>";
  N.querySelectorAll('.entry-form input[type="password"]').forEach((input) => {
    const wrapper = document.createElement("span");
    wrapper.className = "password-visibility";
    input.parentNode.insertBefore(wrapper, input);
    wrapper.append(input);
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "password-visibility-toggle";
    toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="eye-slash" d="m4 4 16 16"/></svg>';
    toggle.setAttribute("aria-label", "Show " + input.name.replaceAll("_", " "));
    toggle.setAttribute("aria-pressed", "false");
    toggle.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.setAttribute("aria-label", (show ? "Hide " : "Show ") + input.name.replaceAll("_", " "));
      toggle.setAttribute("aria-pressed", String(show));
      toggle.classList.toggle("is-visible", show);
      input.focus();
    });
    wrapper.append(toggle);
  });
  if (e === "Register") {
    const email = N.querySelector('[name="email"]'), password = N.querySelector('[name="password"]');
    email.placeholder = "example@g.msuiit.edu.ph";
    email.pattern = "[^@\\s]+@[gG]\\.[mM][sS][uU][iI][iI][tT]\\.[eE][dD][uU]\\.[pP][hH]";
    email.autocomplete = "email";
    email.setAttribute("aria-describedby", "register-email-help");
    email.insertAdjacentHTML("afterend", '<span id="register-email-help" class="registration-help">Use your @g.msuiit.edu.ph email address.</span>');
    password.minLength = 10;
    password.maxLength = 128;
    password.pattern = "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^a-zA-Z0-9]).{10,128}";
    password.title = "Use 10–128 characters with uppercase, lowercase, a number, and a symbol.";
    password.autocomplete = "new-password";
    password.setAttribute("aria-describedby", "register-password-help");
    password.closest(".password-visibility").insertAdjacentHTML("afterend", '<ul id="register-password-help" class="password-checklist" aria-label="Password requirements">' + [["length", "10–128 characters"], ["upper", "An uppercase letter"], ["lower", "A lowercase letter"], ["number", "A number"], ["symbol", "A symbol"]].map(([rule, text]) => '<li data-password-rule="' + rule + '"><span aria-hidden="true"></span>' + text + "</li>").join("") + "</ul>");
    const updatePasswordRequirements = () => {
      const value = password.value, checks = {length: value.length >= 10 && value.length <= 128, upper: /[A-Z]/.test(value), lower: /[a-z]/.test(value), number: /[0-9]/.test(value), symbol: /[^a-zA-Z0-9]/.test(value)};
      Object.entries(checks).forEach(([rule, valid]) => N.querySelector('[data-password-rule="' + rule + '"]').classList.toggle("is-met", valid));
    };
    password.addEventListener("input", updatePasswordRequirements);
    updatePasswordRequirements();
    const confirmation = N.querySelector('[name="password_confirmation"]');
    confirmation.setAttribute("aria-describedby", "register-confirmation-help");
    confirmation.closest(".password-visibility").insertAdjacentHTML("afterend", '<span id="register-confirmation-help" class="registration-help registration-match" data-state="empty" aria-live="polite">Re-enter your password to confirm.</span>');
    const validateMatch = () => {
      const matches = !confirmation.value || confirmation.value === password.value;
      confirmation.setCustomValidity(matches ? "" : "Passwords do not match.");
      confirmation.setAttribute("aria-invalid", String(!matches));
      const status = document.getElementById("register-confirmation-help");
      status.dataset.state = !confirmation.value ? "empty" : matches ? "match" : "mismatch";
      status.textContent = !confirmation.value ? "Re-enter your password to confirm." : matches ? "Passwords match." : "Passwords do not match.";
    };
    confirmation.addEventListener("input", validateMatch);
    password.addEventListener("input", validateMatch);
  }
}
function he() {
  const e = S.getFullYear(), n = S.getMonth(), r = new Set(q.events.map((t) => t.date));
  let i = '<div class="month"><button data-shift="-1" aria-label="Previous month">\u2039</button><h2>' + S.toLocaleString(void 0, { month: "long", year: "numeric" }) + '</h2><button data-shift="1" aria-label="Next month">\u203A</button></div><div class="grid">' + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((t) => "<small>" + t + "</small>").join("") + "<i></i>".repeat(new Date(e, n, 1).getDay());
  for (let t = 1; t <= new Date(e, n + 1, 0).getDate(); t++) {
    const p = A(new Date(e, n, t));
    i += '<button aria-pressed="' + (p === A(S)) + '" data-day="' + t + '">' + t + (r.has(p) ? q.events.filter((c) => c.date === p).slice(0, 2).map((c) => '<span class="cal-note">' + s(c.start.slice(0, 5) + " " + c.title) + "</span>").join("") : "") + "</button>";
  }
  return i + "</div>" + k(q.events.filter((t) => t.date === A(S)), de, "No events on this date.");
}
function submitEventPage(t) {
  const admin = t.user.admin;
  const heading = admin ? "Publish a campus event" : "Bring your campus event to the calendar.";
  const intro = admin ? "Add an official event directly to the campus calendar." : "Share the plan, add a poster, and our admin team will review it before it goes live.";
  const steps = admin ? "" : '<div class="submission-steps"><span><b>01</b> Tell us about it</span><span><b>02</b> Admin review</span><span><b>03</b> On the calendar</span></div>';
  const next = admin ? "" : '<div class="preview-next"><span>AFTER SUBMITTING</span><p><b>1.</b> Admin reviews your proposal</p><p><b>2.</b> You see the decision in My Events</p><p><b>3.</b> Approved events appear on the calendar</p></div>';
  return '<section class="submission-page"><header class="submission-intro"><div><small>MSU-IIT · ' + (admin ? "OFFICIAL EVENT" : "EVENT PROPOSAL") + '</small><h2>' + heading + '</h2><p>' + intro + '</p></div>' + steps + '</header><div class="submission-layout"><form data-path="events" data-event-composer class="event-composer"><section><div class="composer-section-head"><span>01</span><div><h3>Event details</h3><p>Give students a clear reason to join.</p></div></div><div class="composer-fields"><label class="wide">Event title<input required name="title" maxlength="255" placeholder="e.g. Campus Innovation Week" data-preview-title-input></label><label class="wide">Description<textarea required name="description" maxlength="10000" rows="4" placeholder="What is happening, and what should students know?" data-preview-description-input></textarea></label><label>Category<select required name="category"><option value="">Choose a category</option><option>Campus Event</option><option>Academic &amp; Research</option><option>Student Organization</option><option>Arts &amp; Culture</option><option>Sports &amp; Recreation</option><option>Workshop &amp; Seminar</option><option>Other</option></select></label><label class="poster-file">Event poster<input required name="poster" type="file" accept="image/jpeg,image/png,image/webp" data-preview-poster-input><small>JPG, PNG, or WebP · up to 3 MB</small></label></div></section><section><div class="composer-section-head"><span>02</span><div><h3>Time and place</h3><p>Help everyone arrive at the right place.</p></div></div><div class="composer-fields"><label>Date<input required name="date" type="date" data-preview-date-input></label><label>Starts at<input required name="start" type="time" data-preview-start-input></label><label>Ends at<input required name="end" type="time"></label><label class="wide">Venue<input required name="venue" maxlength="255" placeholder="Building, room, or campus area" data-preview-venue-input></label><label>Organizer<input required name="organizer" maxlength="255" value="' + s(t.user.name) + '" placeholder="Organization or contact person"></label><label>Who is involved?<input name="participants" maxlength="1000" placeholder="Clubs, colleges, or guest speakers"></label></div></section><footer class="composer-submit"><div><b>' + (admin ? "Ready to publish?" : "Ready to send?") + '</b><small>' + (admin ? "This event will appear on the calendar." : "You can track the review status in My Events.") + '</small></div><button type="submit">' + (admin ? "Publish event" : "Submit for review") + ' <span aria-hidden="true">→</span></button></footer></form><aside class="event-preview"><div class="preview-heading"><span>LIVE PREVIEW</span><small>How it will appear</small></div><article class="preview-event-card"><div class="preview-poster"><img data-preview-poster alt="Your event poster preview" hidden><div data-poster-empty><span aria-hidden="true">▧</span><b>Your poster goes here</b><small>Choose a photo to preview</small></div></div><div class="preview-event-copy"><small data-preview-category>Campus event</small><h3 data-preview-title>Your event title</h3><p data-preview-date>Choose a date and start time</p><p data-preview-venue>Venue will appear here</p><p data-preview-description>Your event description will appear here.</p></div></article>' + next + '</aside></div></section>';
}
function eventChangeRequest(event, descriptionPending, venuePending) {
  const start = '<details class="description-request event-change-request"><summary>Request changes</summary>';
  if (descriptionPending && venuePending) {
    return start + '<p class="organizer-note">Both requests are awaiting review.</p></details>';
  }
  const type = descriptionPending ? "venue" : "description";
  const option = (value, name, pending) => '<option value="' + value + '"' + (pending ? ' disabled' : '') + (value === type ? ' selected' : '') + '>' + name + (pending ? ' (in review)' : '') + '</option>';
  const attrs = (name) => ' data-change-field="' + name + '"' + (name === type ? '' : ' hidden disabled');
  return start + '<form data-change-event="' + s(event.id) + '" data-path="events/' + s(event.id) + '/' + type + '-request">' +
    '<p>An administrator reviews changes before they go live.</p>' +
    '<label>Change type<select data-change-type>' + option("description", "Description", descriptionPending) + option("venue", "Venue", venuePending) + '</select></label>' +
    '<fieldset' + attrs("description") + '><label>Proposed description<textarea required name="description" minlength="10" maxlength="10000" rows="4">' + s(event.description) + '</textarea></label></fieldset>' +
    '<fieldset' + attrs("venue") + '><p>Current venue: ' + s(event.venue) + '</p><label>Proposed venue<input name="venue" maxlength="255" required></label></fieldset>' +
    '<button type="submit">Submit request</button></form></details>';
}
document.addEventListener("change", (event) => {
  if (event.target.closest("[data-settings-form]")) {
    const form = event.target.form, settings = readSettings();
    if (event.target.name === "theme") settings.theme = event.target.value;
    else if (event.target.name in settings) settings[event.target.name] = event.target.checked;
    saveSettings(settings);
    if (q && v === "Account") { document.querySelector("#notification-center").innerHTML = ce(q); V.querySelectorAll("a").forEach((link) => { if (link.getAttribute("href") === "#Account") link.textContent = "Account" + (X(q) ? " · " + X(q) : ""); }); }
    return;
  }
  if (!event.target.matches("[data-change-type]")) return;
  const type = event.target.value, form = event.target.form;
  form.dataset.path = "events/" + form.dataset.changeEvent + "/" + type + "-request";
  form.querySelectorAll("[data-change-field]").forEach((field) => {
    field.hidden = field.disabled = field.dataset.changeField !== type;
  });
});
function myEventsPage(t) {
  const latest = new Map();
  (t.description_requests || []).forEach((r) => { if (!latest.has(Number(r.event_id))) latest.set(Number(r.event_id), r); });
  const pendingVenues = new Set((t.pending_venue_event_ids || []).map(Number));
  const status = new URLSearchParams(location.hash.split("?")[1] || "").get("status");
  const cards = t.submissions.filter(e => !["pending","approved","rejected"].includes(status) || e.status === status).map((e) => {
    const request = latest.get(Number(e.id)), pending = request?.status === "pending", poster = U(e) || "/images/graduation.jpg";
    const venuePending = pendingVenues.has(Number(e.id));
    const requestState = pending ? '<aside class="description-request-state pending"><b>Description request awaiting review</b><small>Proposed description</small><p>' + s(request.proposed_description) + "</p></aside>" : request ? '<p class="description-request-result ' + s(request.status) + '">Last description request: ' + s(request.status) + "</p>" : "";
    const venueState = venuePending ? '<p class="organizer-note">Venue request awaiting review.</p>' : "";
    const edit = !t.user.admin && e.status === "approved" ? eventChangeRequest(e, pending, venuePending) : e.status === "pending" ? '<p class="organizer-note">Change requests open after this event is approved.</p>' : "";
    return '<article class="organizer-event-card"><div class="organizer-event-poster"><img loading="lazy" decoding="async" src="' + s(poster) + '" alt="Poster for ' + s(e.title) + '"><span class="event-status ' + s(e.status) + '">' + s(e.status) + '</span></div><div class="organizer-event-body"><div class="organizer-event-date"><span>EVENT DATE</span><b>' + s(e.date + " · " + e.start.slice(0, 5) + "–" + e.end.slice(0, 5)) + '</b></div><h3>' + s(e.title) + '</h3><p class="organizer-event-description">' + s(e.description) + '</p><div class="organizer-event-facts"><span><small>Venue</small>' + s(e.venue) + '</span><span><small>Category</small>' + s(e.category) + '</span><span><small>Organizer</small>' + s(e.organizer) + '</span><span><small>Who is involved</small>' + s(e.participants || "Not specified") + '</span></div><button type="button" class="organizer-detail-button" data-event-detail="' + e.id + '">View event details</button>' + requestState + venueState + edit + "</div></article>";
  }).join("");
  return '<section class="my-events-page"><header class="my-events-heading"><div><small>YOUR CAMPUS PLANS</small><h2>My Events</h2><p>See each proposal, poster, and review status in one place.</p></div>' + (t.user.admin ? "" : '<a href="#Submit%20event">+ Propose an event</a>') + '</header><div class="my-events-summary"><span><b>' + t.submissions.length + '</b> submitted</span><span><b>' + t.submissions.filter((e) => e.status === "pending").length + '</b> in review</span><span><b>' + t.submissions.filter((e) => e.status === "approved").length + '</b> approved</span></div><div class="organizer-event-grid">' + (cards || (t.user.admin ? emptyState("calendar", "No events yet", "Events you publish will appear here.") : emptyState("calendar", "Your next campus event starts here", "Submit an event for admin review, then follow its progress here.", "Submit event", "Start a proposal"))) + "</div></section>";
}
function emptyState(icon, title, description, route, action) {
  const symbols = {
    bookmark: '<path d="M6 4.5h12v15l-6-4-6 4z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  };
  return '<div class="empty-state"><svg class="empty-state-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + symbols[icon] + '</svg><h3>' + s(title) + '</h3><p>' + s(description) + '</p>' + (route && action ? '<a class="empty-state-action" href="#' + encodeURIComponent(route) + '">' + s(action) + '</a>' : '') + '</div>';
}
function navIcon(route) {
  const paths = {
    Dashboard: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-7h6v7"/>',
    Calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    'Saved events': '<path d="M6 4.5h12v15l-6-4-6 4z"/>',
    'My Events': '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8m-8 4h8m-8 4h5"/>',
    'Submit event': '<path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="10"/>',
    Account: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    Admin: '<path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/>',
  };
  return '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[route] + '</svg>';
}
function savedEventsPage(t) {
  const ids = new Set(t.pinned_events.map((pin) => Number(pin.event_id)));
  const saved = t.events.filter((event) => ids.has(Number(event.id))), cards = saved.map((event) => '<article class="saved-event-card"><div class="saved-event-poster"><img loading="lazy" decoding="async" src="' + s(U(event) || "/images/graduation.jpg") + '" alt="Poster for ' + s(event.title) + '"><span class="event-status ' + s(event.status) + '">' + s(event.status) + '</span></div><div class="saved-event-body"><small>SAVED EVENT · ' + s(new Date(event.date + "T00:00:00").toLocaleDateString("en-PH", {month:"short", day:"numeric", year:"numeric"})) + '</small><h3>' + s(event.title) + '</h3><p>' + s(event.description || "") + '</p><div class="saved-event-facts"><span><b>Time</b>' + s(event.start.slice(0, 5) + "–" + event.end.slice(0, 5)) + '</span><span><b>Venue</b>' + s(event.venue) + '</span><span><b>Organizer</b>' + s(event.organizer) + '</span></div><div class="saved-event-actions"><button type="button" class="organizer-detail-button" data-event-detail="' + event.id + '">View event details</button><button type="button" class="pin-event" data-pin="' + event.id + '" aria-pressed="true">Cancel saved event</button></div></div></article>').join("");
  return '<section class="saved-events-page"><div class="saved-events-grid">' + (cards || emptyState("bookmark", "No saved events yet", "Save an approved event from the bulletin or calendar to find it here.", "Calendar", "Browse the calendar")) + '</div></section>';
}
function settingsPage() {
  const settings = readSettings(), toggle = (name, title, description) => '<label class="settings-toggle"><span><b>' + title + '</b><small>' + description + '</small></span><input type="checkbox" name="' + name + '" ' + (settings[name] ? "checked" : "") + '><i aria-hidden="true"></i></label>';
  return '<section class="settings-page account-preferences"><header class="account-preferences-head"><div><small>ACCOUNT PREFERENCES</small><h2>Preferences</h2><p>Display, notifications, and accessibility.</p></div></header><form class="settings-card" data-settings-form><section class="settings-section"><div class="settings-section-copy"><small>APPEARANCE</small><h2>Display</h2><p>Choose how CampusCal looks.</p></div><div class="settings-control"><label class="settings-select"><span>Theme</span><select name="theme"><option value="light" ' + (settings.theme === "light" ? "selected" : "") + '>Light</option><option value="dim" ' + (settings.theme === "dim" ? "selected" : "") + '>Warm dim</option><option value="dark" ' + (settings.theme === "dark" ? "selected" : "") + '>Dark</option><option value="system" ' + (settings.theme === "system" ? "selected" : "") + '>System default</option></select></label></div></section><section class="settings-section"><div class="settings-section-copy"><small>NOTIFICATIONS</small><h2>Notifications</h2><p>Choose which updates you receive.</p></div><div class="settings-control settings-options">' + toggle("notifications", "Campus updates", "Announcements and account changes.") + toggle("savedReminders", "Saved event reminders", "Reminders for events you saved.") + '</div></section><section class="settings-section"><div class="settings-section-copy"><small>ACCESSIBILITY</small><h2>Accessibility</h2><p>Reduce animation for a calmer browsing experience.</p></div><div class="settings-control settings-options">' + toggle("reducedMotion", "Reduce motion", "Limit animations and transitions.") + '</div></section><footer><button type="submit">Save preferences</button><span>Changes apply on this device.</span></footer></form></section>';
}
function updateEventPreview(form, posterChanged = false) {
  const value = (name) => form.elements[name]?.value.trim() || "";
  const preview = form.closest(".submission-layout").querySelector(".event-preview");
  preview.querySelector("[data-preview-title]").textContent = value("title") || "Your event title";
  preview.querySelector("[data-preview-description]").textContent = value("description") || "Your event description will appear here.";
  preview.querySelector("[data-preview-category]").textContent = value("category") || "Campus event";
  preview.querySelector("[data-preview-venue]").textContent = value("venue") || "Venue will appear here";
  const date = value("date"), start = value("start");
  preview.querySelector("[data-preview-date]").textContent = date ? new Date(date + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" }) + (start ? " · " + start : "") : "Choose a date and start time";
  if (!posterChanged) return;
  const file = form.elements.poster.files[0], image = preview.querySelector("[data-preview-poster]"), empty = preview.querySelector("[data-poster-empty]");
  if (form.dataset.previewUrl) URL.revokeObjectURL(form.dataset.previewUrl);
  if (file && file.type.startsWith("image/")) { form.dataset.previewUrl = URL.createObjectURL(file); image.src = form.dataset.previewUrl; image.hidden = false; empty.hidden = true; }
  else { delete form.dataset.previewUrl; image.removeAttribute("src"); image.hidden = true; empty.hidden = false; }
}
document.addEventListener("input", (e) => { const form = e.target.closest("form[data-event-composer]"); form && e.target.type !== "file" && updateEventPreview(form); });
document.addEventListener("change", (e) => { const form = e.target.closest("form[data-event-composer]"); form && updateEventPreview(form, e.target.name === "poster"); });
async function _() {
  C.textContent = "";
  if (v === "Settings") { v = "Account"; history.replaceState(null, "", "/#Account"); }
  if (v === "Tickets" || v.startsWith("Event ")) { v = "Dashboard"; history.replaceState(null, "", "/#Dashboard"); }
  const authPage = !document.body.dataset.user || !!document.body.dataset.token;
  document.body.classList.toggle("auth-page", authPage);
  if (authPage) {
    T = false, V.innerHTML = "", document.querySelector("#stats").innerHTML = "", document.querySelector("#notification-center").replaceChildren(), ve();
    return;
  }
  if (!q || Date.now() - qFetchedAt > 10000) {
    const revision = pinRevision;
    const data = await E("data");
    if (revision !== pinRevision) data.pinned_events = q.pinned_events;
    q = data;
    qFetchedAt = Date.now();
  }
  const t = q, admin = t.user.admin;
  const adminOnStudentPage = admin && ["My Events", "Submit event"].includes(v);
  if (adminOnStudentPage || (!admin && ["Admin", "Publish event"].includes(v)) || ["Sign in", "Administrator sign in", "Register", "Forgot password", "Reset password"].includes(v)) {
    v = adminOnStudentPage ? "Admin" : "Dashboard";
    history.replaceState(null, "", "#" + encodeURIComponent(v));
  }
  const calendar = v === "Calendar", submission = v === "Submit event" || v === "Publish event";
  document.body.classList.toggle("board", calendar);
  document.body.classList.toggle("home-view", v === "Dashboard");
  document.body.classList.toggle("admin-view", v === "Admin");
  document.body.classList.toggle("submission-view", submission);
  document.body.classList.toggle("account-view", v === "Account");
  document.body.classList.remove("settings-view");
  const nav = ["Dashboard", "Calendar", "Saved events", ...(admin ? [] : ["My Events", "Submit event"]), "Account", ...(admin ? ["Admin"] : [])];
  V.innerHTML = nav.map((item) => '<a href="#' + encodeURIComponent(item) + '">' + navIcon(item) + '<span>' + s(item === "Dashboard" ? "Bulletin" : item === "Account" ? "Settings" : item === "Admin" ? "Admin" + (t.pending_events ? " · " + t.pending_events : "") : item) + '</span>' + (item === 'Account' && X(t) ? '<span class="nav-count" aria-label="' + X(t) + ' unread notifications">' + X(t) + '</span>' : '') + '</a>').join("");
  V.querySelectorAll("a").forEach((link, index) => {
    if (nav[index] === (v === "Publish event" ? "Admin" : v)) link.setAttribute("aria-current", "page");
  });
  document.querySelector("#notification-center").innerHTML = ce(t);
  document.querySelector(".mast b").textContent = calendar ? "Campus bulletin" : v === "Admin" ? "Administration" : v === "Account" ? "Account Settings" : v;
  const mast = document.querySelector(".mast");
  if (!mast.querySelector("#page-description")) mast.querySelector("b").insertAdjacentHTML("afterend", '<p id="page-description"></p>');
  mast.querySelector("#page-description").textContent = v === "Saved events" ? "Keep the events you care about close. We’ll notify you before they begin." : "";
  mast.classList.toggle("saved-mast", v === "Saved events");
  mast.querySelector(".saved-events-count")?.remove();
  if (v === "Saved events") mast.querySelector("b").insertAdjacentHTML("afterend", '<span class="saved-events-count">' + t.pinned_events.filter((pin) => t.events.some((event) => Number(event.id) === Number(pin.event_id))).length + ' saved</span>');
  ae = [...new Map([...t.events, ...t.submissions].map((a) => [Number(a.id), a])).values()];
  if (calendar) {
    P(N, t.events, t.pinned_events), N.insertAdjacentHTML("afterbegin", Z(t));
    return;
  }
  document.querySelector("#stats").replaceChildren();
  let p = "";
  if (v === "Dashboard") p = dashboardPage(t);
  else if (submission) p = submitEventPage(t);
  else if (v === "Saved events") p = savedEventsPage(t);
  else if (v === "My Events") p = myEventsPage(t);
  else if (v === "Activity") { Object.assign(t, await E('activity')); p = activityPage(t); }
  else if (v === "Account") p = "";
  else if (v === "Admin" && t.user.admin) p = me(await E("admin"), t);
  if (v === "Account") {
    const submissionBoard = admin ? "" : '<nav class="submission-summary" aria-label="Your submissions">' + ["pending", "approved", "rejected"].map(status => '<a href="#My%20Events?status=' + status + '">' + status[0].toUpperCase() + status.slice(1) + ' <b>' + t.submissions.filter(event => event.status === status).length + '</b></a>').join('') + '</nav>';
    p = '<div class="account-dashboard"><nav class="account-tabs" role="tablist" aria-label="Account sections"><button type="button" role="tab" id="account-tab-overview" aria-controls="account-panel-overview" aria-selected="true" tabindex="0" data-account-tab="overview">Profile &amp; activity</button><button type="button" role="tab" id="account-tab-preferences" aria-controls="account-panel-preferences" aria-selected="false" tabindex="-1" data-account-tab="preferences">Preferences</button></nav><section class="account-panel" data-account-panel="overview" id="account-panel-overview" role="tabpanel" aria-labelledby="account-tab-overview">' + '<div class="account-main-grid"><div>' + pe(t) + submissionBoard + '</div>' + ue(t) + '</div></section><section class="account-panel" data-account-panel="preferences" id="account-panel-preferences" role="tabpanel" aria-labelledby="account-tab-preferences" hidden>' + settingsPage() + '</section></div>';
  }
  N.innerHTML = Z(t) + p, v === "Dashboard" && (J(), oe(), startDashboardCarousel());
}
function dashboardCarouselMove(delta) {
  const root = document.querySelector("[data-dashboard-carousel]"), slides = root && [...root.querySelectorAll("[data-carousel-slide]")];
  if (!slides?.length) return;
  const next = (Number(root.dataset.carouselIndex || 0) + delta + slides.length) % slides.length;
  root.dataset.carouselIndex = next;
  slides.forEach((slide, index) => {
    const active = index === next;
    slide.classList.toggle("is-active", active);
    slide.setAttribute("aria-hidden", String(!active));
  });
  const position = root.querySelector("[data-carousel-position]");
  if (position) position.textContent = next + 1 + " / " + slides.length;
}
function startDashboardCarousel() {
  clearInterval(dashboardCarouselTimer);
  dashboardCarouselTimer = null;
  const root = document.querySelector("[data-dashboard-carousel]"), slides = root && root.querySelectorAll("[data-carousel-slide]");
  if (!root || !slides || slides.length < 2) return;
  const pause = () => clearInterval(dashboardCarouselTimer);
  const resume = () => {
    clearInterval(dashboardCarouselTimer);
    dashboardCarouselTimer = setInterval(() => dashboardCarouselMove(1), 20000);
  };
  root.onmouseenter = pause;
  root.onmouseleave = resume;
  root.onfocusin = pause;
  root.onfocusout = resume;
  resume();
}
function oe() {
  const e = document.querySelector(".scroll-cue");
  e && e.classList.toggle("is-hidden", window.scrollY > 80);
}
function J() {
  const e = [...document.querySelectorAll("#home-cards .event-card")], n = document.querySelector("#home-search")?.value.trim().toLowerCase() || "";
  let r = 0;
  e.forEach((c) => {
    const u = (O === "all" || c.dataset.category === O) && c.textContent.toLowerCase().includes(n);
    c.hidden = !u, u && r++;
  });
  const i = document.querySelector("#home-no-events"), t = e.length > 0;
  i && (i.hidden = r > 0, i.querySelector("h3").textContent = t ? "No events match those filters" : "No upcoming events yet", i.querySelector("p").textContent = t ? "Try another keyword or event category." : "When approved campus events are added, you\u2019ll find them here.");
  const p = document.querySelector("#home-result-count");
  p && (p.textContent = r + " upcoming event" + (r === 1 ? "" : "s"));
}
function ge(e) {
  const n = new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Manila"}), r = e.events.filter((l) => ["approved", "cancelled"].includes(l.status)), i = r.filter((l) => l.date >= n).sort((l, b) => l.date.localeCompare(b.date) || l.start.localeCompare(b.start)), t = r.filter((l) => l.date === n && l.status === "approved").length, p = X(e), c = i.find((l) => l.status === "approved"), u = ["pending", "approved", "rejected"].map((l) => e.submissions.filter((b) => b.status === l).length), h = (l) => l.status === "cancelled" ? "cancelled" : l.previous_venue || /room|venue|classroom/i.test(l.category) ? "venue" : "campus", y = (l) => '<article class="event-card" data-category="' + h(l) + '"><a class="event-photo" href="#Event ' + l.id + '"><img loading="lazy" decoding="async" src="' + s(l.poster_url) + '" alt="Event poster for ' + s(l.title) + '"><span>' + s(l.status === "cancelled" ? "Cancelled" : l.category) + "</span></a>" + (l.status === "approved" ? se(l, e) : "") + '<div class="event-copy"><p class="event-date">' + s((/* @__PURE__ */ new Date(l.date + "T00:00:00")).toLocaleDateString("en-PH", { month: "short", day: "numeric" })) + " \xB7 " + s(l.start.slice(0, 5)) + '</p><h3><a href="#Event ' + l.id + '">' + s(l.title) + '</a></h3><p class="event-place">\u2316 ' + s(l.venue) + "</p><footer><span>" + s(l.organizer) + '</span><a href="#Event ' + l.id + '" aria-label="View ' + s(l.title) + ' details">Details <b>\u2197</b></a></footer></div></article>', a = [["all", "All events"], ["campus", "Campus events"], ["venue", "Venue changes"], ["cancelled", "Cancelled"]];
  return '<section class="home"><div class="home-head"><div><p class="eyebrow">MSU-IIT \xB7 ' + (/* @__PURE__ */ new Date()).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" }) + '</p><h1>Find your next campus moment.</h1><p class="subhead">Events, venue updates, and campus notices, together.</p></div>' + (e.user.admin ? "" : '<a class="primary-link" href="#Submit%20event">Submit an event <span>\uFF0B</span></a>') + '</div><section class="campus-hero"><div class="hero-copy"><p class="eyebrow">MSU-IIT CampusCal</p><h2>Campus life, <em>well planned.</em></h2><p>Discover what\u2019s happening around campus and keep every change in view.</p><div class="hero-actions"><a class="primary-link" href="#Calendar">Explore events <span>\u2197</span></a></div>' + (c ? '<a class="featured-event" href="#Event ' + c.id + '"><small>UP NEXT</small><b>' + s(c.title) + "</b><span>" + s(c.date + " \xB7 " + c.start.slice(0, 5) + " \xB7 " + c.venue) + "</span></a>" : '<div class="featured-event"><small>MADE FOR MSU-IIT</small><b>One campus. Plenty to discover.</b><span>Approved events and updates appear here.</span></div>') + '</div><div class="hero-photo"><img src="/images/graduation.jpg" alt="MSU-IIT students celebrating a campus event"><span class="photo-caption"><i></i> Mindanao State University\u2013Iligan Institute of Technology</span></div></section><section class="home-overview" aria-label="Campus overview"><article><span>Today</span><b>' + t + "</b><small>approved events</small></article><article><span>Coming up</span><b>" + i.filter((l) => l.status === "approved").length + "</b><small>approved events</small></article>" + "<article><span>In review</span><b>" + u[0] + '</b><small>your submissions</small></article><a href="#Account"><span>Alerts</span><b>' + p + '</b><small>unread notifications</small></a></section><section class="choice-section" id="campus-events"><div class="choice-heading"><div><p class="eyebrow">Explore campus life</p><h2>What\u2019s happening on campus</h2><p>Find an event by title, organizer, category, or venue.</p></div><label class="home-search"><span aria-hidden="true">\u2315</span><span class="sr-only">Search campus events</span><input id="home-search" type="search" placeholder="Search events, organizers, venues\u2026"></label></div><div class="home-categories" role="group" aria-label="Filter events">' + a.map(([l, b]) => '<button type="button" data-home-category="' + l + '" aria-pressed="' + (O === l) + '">' + b + "</button>").join("") + '</div><div class="event-cards" id="home-cards">' + i.map(y).join("") + '</div><div class="home-no-events empty-state" id="home-no-events" ' + (i.length ? "hidden" : "") + '><span class="empty-mark">\u2733</span><h3>No upcoming events yet</h3><p>When approved campus events are added, you\u2019ll find them here.</p><a class="empty-state-action" href="#Calendar">Browse the calendar</a></div><p class="home-result-count" id="home-result-count">' + i.length + " upcoming event" + (i.length === 1 ? "" : "s") + '</p><a class="all-events-link" href="#Calendar">View full calendar <span>\u2197</span></a></section><section class="home-bottom">' + (e.user.admin ? "" : '<div class="home-panel progress-panel"><div class="panel-head"><div><p class="eyebrow">Your activity</p><h2>Event submissions</h2></div><a href="#My%20Events">View My Events \u2192</a></div><div class="progress-stats"><div><b>' + u[0] + "</b><span>Pending</span></div><div><b>" + u[1] + "</b><span>Approved</span></div><div><b>" + u[2] + '</b><span>Rejected</span></div></div><a class="text-link" href="#Submit%20event">\uFF0B Submit a campus event</a></div>') + '<div class="how-card"><p class="eyebrow">Simple from start to finish</p><h2>Campus plans, made clearer.</h2><div class="how-steps"><div><b>01</b><span>Discover approved events</span></div><div><b>02</b><span>' + (e.user.admin ? "Review event proposals in Admin" : "Submit an event for review") + '</span></div><div><b>03</b><span>Get venue change alerts</span></div></div></div></section></section>';
}
function dashboardHero(events) {
  if (!events.length) return '<section class="campus-hero"><div class="hero-copy"><p class="eyebrow">MSU-IIT CampusCal</p><h2>Campus life, <em>well planned.</em></h2><p>Discover what’s happening around campus and keep every change in view.</p><div class="hero-actions"><a class="primary-link" href="#Calendar">Explore events <span>↗</span></a></div><div class="featured-event"><small>MADE FOR MSU-IIT</small><b>One campus. Plenty to discover.</b><span>Approved events and updates appear here.</span></div></div><div class="hero-photo"><img src="/images/graduation.jpg" alt="MSU-IIT students celebrating a campus event"><span class="photo-caption"><i></i> Mindanao State University–Iligan Institute of Technology</span></div></section>';
  const slides = events.map((event, index) => {
    const date = new Date(event.date + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
    const imageAttrs = index === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
    return '<article class="dashboard-carousel-slide ' + (index === 0 ? "is-active" : "") + '" data-carousel-slide="' + index + '" aria-hidden="' + (index !== 0) + '"><div class="hero-copy"><p class="eyebrow">APPROVED CAMPUS EVENT</p><h2>' + s(event.title) + '</h2><p>' + s(event.description || "Discover what’s happening around campus and keep every change in view.") + '</p><div class="hero-actions"><a class="primary-link" href="#Event ' + event.id + '">View event details <span>↗</span></a></div><div class="featured-event"><small>' + s(date + " · " + new Date(event.date + "T" + event.start + "+08:00").toLocaleTimeString("en-PH", {timeZone:"Asia/Manila",hour:"numeric",minute:"2-digit"})) + '</small><span>⌖ ' + s(event.venue) + '</span></div></div><div class="hero-photo"><img ' + imageAttrs + ' decoding="async" src="' + s(event.poster_url || "/images/graduation.jpg") + '" alt="Event poster for ' + s(event.title) + '"><span class="photo-caption"><i></i> ' + s(event.organizer || "MSU-IIT CampusCal") + '</span></div></article>';
  }).join("");
  return '<section class="campus-hero dashboard-carousel" data-dashboard-carousel aria-label="Approved campus events"><div class="dashboard-carousel-slides">' + slides + '</div>' + (events.length > 1 ? '<div class="dashboard-carousel-controls" role="group" aria-label="Approved event carousel controls"><button type="button" data-carousel-move="-1" aria-label="Previous approved event">‹</button><span data-carousel-position aria-live="polite">1 / ' + events.length + '</span><button type="button" data-carousel-move="1" aria-label="Next approved event">›</button></div>' : '') + '</section>';
}
function dashboardPage(e) {
  const n = new Date().toLocaleDateString("en-CA", {timeZone:"Asia/Manila"}), r = e.events.filter((l) => ["approved", "cancelled"].includes(l.status)), i = r.filter((l) => l.date >= n).sort((l, b) => l.date.localeCompare(b.date) || l.start.localeCompare(b.start)), t = r.filter((l) => l.date === n && l.status === "approved").length, p = X(e), u = ["pending", "approved", "rejected"].map((l) => e.submissions.filter((b) => b.status === l).length), h = (l) => l.status === "cancelled" ? "cancelled" : l.previous_venue || /room|venue|classroom/i.test(l.category) ? "venue" : "campus", y = (l) => '<article class="event-card" data-category="' + h(l) + '"><a class="event-photo" href="#Event ' + l.id + '"><img loading="lazy" decoding="async" src="' + s(l.poster_url) + '" alt="Event poster for ' + s(l.title) + '"><span>' + s(l.status === "cancelled" ? "Cancelled" : l.category) + "</span></a>" + (l.status === "approved" ? se(l, e) : "") + '<div class="event-copy"><p class="event-date">' + s((/* @__PURE__ */ new Date(l.date + "T00:00:00")).toLocaleDateString("en-PH", { month: "short", day: "numeric" })) + " · " + s(l.start.slice(0, 5)) + '</p><h3><a href="#Event ' + l.id + '">' + s(l.title) + '</a></h3><p class="event-place">⌖ ' + s(l.venue) + '</p><footer><span>' + s(l.organizer) + '</span><a href="#Event ' + l.id + '" aria-label="View ' + s(l.title) + ' details">Details <b>↗</b></a></footer></div></article>', a = [["all", "All events"], ["campus", "Campus events"], ["venue", "Venue changes"], ["cancelled", "Cancelled"]];
  const heroEvents = r.filter((event) => event.status === "approved" && (event.date > n || event.date === n && event.end >= new Date().toLocaleTimeString("en-GB", {timeZone:"Asia/Manila",hour12:false}))).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const history = r.filter((event) => event.date < n || event.date === n && event.end < new Date().toLocaleTimeString("en-GB", {timeZone:"Asia/Manila",hour12:false})).sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start));
  return '<section class="home"><div class="home-head"><div><p class="eyebrow">MSU-IIT · ' + (/* @__PURE__ */ new Date()).toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" }) + '</p><h1>Find your next campus moment.</h1><p class="subhead">Events, venue updates, and campus notices, together.</p></div>' + (e.user.admin ? "" : '<a class="primary-link" href="#Submit%20event">Submit an event <span>＋</span></a>') + '</div>' + dashboardHero(heroEvents) + '<section class="home-overview" aria-label="Campus overview"><article><span>Today</span><b>' + t + '</b><small>approved events</small></article><article><span>Coming up</span><b>' + i.filter((l) => l.status === "approved").length + '</b><small>approved events</small></article><article><span>In review</span><b>' + u[0] + '</b><small>your submissions</small></article><a href="#Account"><span>Alerts</span><b>' + p + '</b><small>unread notifications</small></a></section><section class="choice-section" id="campus-events"><div class="choice-heading"><div><p class="eyebrow">Explore campus life</p><h2>What’s happening on campus</h2><p>Find an event by title, organizer, category, or venue.</p></div><label class="home-search"><span aria-hidden="true">⌕</span><span class="sr-only">Search campus events</span><input id="home-search" type="search" placeholder="Search events, organizers, venues…"></label></div><div class="home-categories" role="group" aria-label="Filter events">' + a.map(([l, b]) => '<button type="button" data-home-category="' + l + '" aria-pressed="' + (O === l) + '">' + b + '</button>').join("") + '</div><div class="event-cards" id="home-cards">' + i.map(y).join("") + '</div><div class="home-no-events empty-state" id="home-no-events" ' + (i.length ? "hidden" : "") + '><span class="empty-mark">✳</span><h3>No upcoming events yet</h3><p>When approved campus events are added, you’ll find them here.</p><a class="empty-state-action" href="#Calendar">Browse the calendar</a></div><p class="home-result-count" id="home-result-count">' + i.length + " upcoming event" + (i.length === 1 ? "" : "s") + '</p><a class="all-events-link" href="#Calendar">View full calendar <span>↗</span></a></section>' + (history.length ? '<section class="choice-section event-history"><div class="choice-heading"><div><p class="eyebrow">Archive</p><h2>Event history</h2></div><a href="#Calendar">View calendar</a></div><div class="event-cards">' + history.slice(0, 6).map(y).join('') + '</div></section>' : '') + '<section class="home-bottom">' + (e.user.admin ? "" : '<div class="home-panel progress-panel"><div class="panel-head"><div><p class="eyebrow">Your activity</p><h2>Event submissions</h2></div><a href="#My%20Events">View My Events →</a></div><div class="progress-stats"><div><b>' + u[0] + '</b><span>Pending</span></div><div><b>' + u[1] + '</b><span>Approved</span></div><div><b>' + u[2] + '</b><span>Rejected</span></div></div><a class="text-link" href="#Submit%20event">＋ Submit a campus event</a></div>') + '<div class="how-card"><p class="eyebrow">Simple from start to finish</p><h2>Campus plans, made clearer.</h2><div class="how-steps"><div><b>01</b><span>Discover approved events</span></div><div><b>02</b><span>' + (e.user.admin ? "Review event proposals in Admin" : "Submit an event for review") + '</span></div><div><b>03</b><span>Get venue change alerts</span></div></div></div></section></section>';
}
function G() {
  document.querySelector(".event-overlay[data-event-dialog]")?.remove(), B?.focus(), B = null;
}
function closeHelp(focus = false) {
  const panel = document.querySelector("#help-panel"), toggle = document.querySelector("#help-toggle");
  if (panel && !panel.hidden) panel.hidden = true, toggle?.setAttribute("aria-expanded", "false"), focus && toggle?.focus();
}
function setNotificationsOpen(open, focus = false) {
  const panel = document.querySelector("#notification-panel"), toggle = document.querySelector("#notification-toggle");
  T = open;
  if (panel) panel.hidden = !open;
  toggle?.setAttribute("aria-expanded", String(open));
  if (focus) toggle?.focus();
}
document.addEventListener("click", (e) => {
  const carouselButton = e.target.closest("[data-carousel-move]");
  if (carouselButton) {
    e.preventDefault();
    dashboardCarouselMove(Number(carouselButton.dataset.carouselMove));
    startDashboardCarousel();
    return;
  }
  const n = e.target.closest('[data-review-event], [data-event-detail], a[href^="#Event"]');
  if (n) {
    const anchor = n.matches('a[href^="#Event"]');
    if (anchor) e.preventDefault();
    const id = n.dataset.reviewEvent || n.dataset.eventDetail || decodeURIComponent(n.getAttribute("href").slice(1)).split(" ")[1];
    const r = ae.find((i) => Number(i.id) === Number(id));
    if (r) {
      G(); B = n; N.insertAdjacentHTML("beforeend", ie(r, q));
      N.querySelector("[data-close-event-detail]")?.focus();
    }
    return;
  }
  (e.target.closest("[data-close-event-detail]") || e.target.matches(".event-overlay[data-event-dialog]")) && G();
});
document.addEventListener("keydown", (e) => {
  const tabs = [...document.querySelectorAll("[data-admin-tab]")], activeTab = e.target.closest?.("[data-admin-tab]");
  if (activeTab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const index = tabs.indexOf(activeTab), next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (index + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    tabs[next]?.focus(); tabs[next]?.click(); return;
  }
  const accountTabs = [...document.querySelectorAll("[data-account-tab]")], accountTab = e.target.closest?.("[data-account-tab]");
  if (accountTab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const index = accountTabs.indexOf(accountTab), next = e.key === "Home" ? 0 : e.key === "End" ? accountTabs.length - 1 : (index + (e.key === "ArrowRight" ? 1 : accountTabs.length - 1)) % accountTabs.length;
    accountTabs[next]?.focus(); accountTabs[next]?.click(); return;
  }
  if (e.key !== "Escape") return;
  const inNotifications = e.target.closest?.("#notification-center");
  G();
  closeHelp(true);
  if (T) setNotificationsOpen(false, Boolean(inNotifications));
});
document.addEventListener("click", async (e) => {
  const adminTab = e.target.closest("[data-admin-tab]");
  if (adminTab) {
    document.querySelectorAll("[data-admin-tab]").forEach((tab) => { const active = tab === adminTab; tab.setAttribute("aria-selected", String(active)); tab.tabIndex = active ? 0 : -1; });
    document.querySelectorAll("[data-admin-panel]").forEach((panel) => { panel.hidden = panel.dataset.adminPanel !== adminTab.dataset.adminTab; });
    return;
  }
  const accountTab = e.target.closest("[data-account-tab]");
  if (accountTab) {
    document.querySelectorAll("[data-account-tab]").forEach((tab) => { const active = tab === accountTab; tab.setAttribute("aria-selected", String(active)); tab.tabIndex = active ? 0 : -1; });
    document.querySelectorAll("[data-account-panel]").forEach((panel) => { panel.hidden = panel.dataset.accountPanel !== accountTab.dataset.accountTab; });
    return;
  }
  if (e.target.closest("#notification-toggle")) {
    setNotificationsOpen(!T);
    return;
  }
  if (e.target.closest("#notification-panel .notification-panel-head a")) {
    setNotificationsOpen(false);
    return;
  }
  if (e.target.closest("[data-mark-all-read]")) {
    const button = e.target.closest("[data-mark-all-read]");
    button.disabled = true;
    try {
      const unread = (q?.notices || []).filter((notice) => !notice.is_read);
      const reminders = readSettings().savedReminders ? K(q).filter(({event, pin}) => pin.reminder_for !== event.date) : [];
      await Promise.all([
        ...unread.map(({id}) => E("notices/" + id + "/read", new FormData(), "POST")),
        ...reminders.map(({event}) => E("events/" + event.id + "/reminder-read", new FormData(), "POST")),
      ]);
      qFetchedAt = 0;
      await _();
      toast("All notifications marked as read.");
    } catch (error) {
      C.textContent = error.message;
      button.disabled = false;
    }
    return;
  }
  const reportButton = e.target.closest('[data-report-notice]');
  if (reportButton) {
    try {
      reportButton.disabled = true;
      const report = await E('notices/' + reportButton.dataset.reportNotice + '/report');
      document.querySelector('[data-report-dialog]')?.remove();
      N.insertAdjacentHTML('beforeend', '<dialog data-report-dialog class="report-dialog" aria-labelledby="report-title"><form method="dialog"><button type="submit" aria-label="Close report">×</button></form><small>' + s(report.category + ' · ' + report.status) + '</small><h2 id="report-title">' + s(report.title) + '</h2><dl><dt>Submitted by</dt><dd>' + s(report.reporter_name) + ' · ' + s(report.reporter_email) + '</dd><dt>Page</dt><dd>' + s(report.page) + '</dd><dt>Submitted</dt><dd>' + s(report.created_at) + '</dd></dl><h3>Full report</h3><p class="report-description">' + s(report.description) + '</p></dialog>');
      N.querySelector('[data-report-dialog]').showModal();
    } catch(error) { C.textContent = error.message; }
    finally { reportButton.disabled = false; }
    return;
  }
  if (T && !e.target.closest("#notification-center")) setNotificationsOpen(false);
  const n = e.target.closest("[data-scroll-down]");
  if (n) {
    document.getElementById(n.dataset.scrollDown)?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const helpToggle = e.target.closest("#help-toggle");
  if (helpToggle) {
    const panel = document.querySelector("#help-panel"), open = panel?.hidden;
    if (panel) panel.hidden = !open, helpToggle.setAttribute("aria-expanded", String(open)), open && panel.querySelector("a, summary")?.focus();
    return;
  }
  if (e.target.closest("[data-help-close]")) {
    closeHelp(true);
    return;
  }
  if (e.target.closest("#help-panel a")) {
    closeHelp();
    return;
  }
  const i = e.target.closest("[data-pin]");
  if (i) {
    await togglePin(i);
    return;
  }
  const t = e.target.closest("[data-reminder-read]");
  if (t) {
    try {
      await E("events/" + t.dataset.reminderRead + "/reminder-read", new FormData(), "POST"), qFetchedAt = 0, await _();
    } catch (a) {
      C.textContent = a.message;
    }
    return;
  }
  const p = e.target.closest("[data-home-category]");
  if (p) {
    O = p.dataset.homeCategory, document.querySelectorAll("[data-home-category]").forEach((a) => a.setAttribute("aria-pressed", String(a === p))), J();
    return;
  }
  const { shift: c, day: u, dismiss: h, delete: y } = e.target.dataset;
  if (c || u) S = c ? new Date(S.getFullYear(), S.getMonth() + Number(c), 1) : new Date(S.getFullYear(), S.getMonth(), Number(u)), Q();
  else if (h) try {
    await E("notices/" + h + "/read", new FormData(), "POST"), qFetchedAt = 0, await _();
  } catch (a) {
    C.textContent = a.message;
  }
  else if (y && confirm("Delete this event permanently?")) try {
    await E("events/" + y, null, "DELETE"), qFetchedAt = 0, await _(), toast("Event deleted.");
  } catch (a) {
    C.textContent = a.message;
  }
});
document.addEventListener("input", (e) => {
  e.target.id === "home-search" && J();
  if (e.target.matches("[data-admin-search]")) filterManagedEvents();
  if (e.target.matches("[data-role-select]")) e.target.form.querySelector('button[type="submit"]').disabled = e.target.value === e.target.dataset.currentRole;
});
document.addEventListener("change", (e) => {
  if (e.target.matches("[data-admin-status]")) filterManagedEvents();
  if (e.target.matches("[data-role-select]")) e.target.form.querySelector('button[type="submit"]').disabled = e.target.value === e.target.dataset.currentRole;
});
document.addEventListener("submit", async (e) => {
  if (e.target.getAttribute('method') === 'dialog') return;
  e.preventDefault();
  const n = e.target, r = n.dataset.path, i = n.querySelector("button");
  if (n.matches("[data-settings-form]")) { saveSettings({theme: n.elements.theme.value, notifications: n.elements.notifications.checked, savedReminders: n.elements.savedReminders.checked, reducedMotion: n.elements.reducedMotion.checked}); toast("Preferences saved."); return; }
  if (r === "reports") n.querySelector('[name="page"]').value = decodeURIComponent(location.hash.slice(1)).slice(0, 80) || "Dashboard";
  if (n.hasAttribute("data-role-change") && !confirm("Change this user's role to " + (n.elements.role.value === "admin" ? "Administrator" : "Student / Organizer") + "?")) return;
  if (!(r.startsWith("change/") && n.querySelector("[name=status]")?.value === "cancelled" && !confirm("Cancel this event? It will remain listed as cancelled and users will be notified."))) {
    i.disabled = true;
    try {
      const data = new FormData(n);
      if (r === "register") data.delete("password_confirmation");
      const t = await E(r, data);
      if (["login", "register", "reset", "logout"].includes(r)) {
        r === "login" ? (history.replaceState(null, "", t.admin ? "/#Admin" : "/#Dashboard"), location.reload()) : location.assign("/");
        return;
      }
      if (n.dataset.previewUrl) URL.revokeObjectURL(n.dataset.previewUrl);
      if (r === "reports") n.reset(), n.querySelector("[data-report-status]").textContent = "Report sent to the CampusCal administrators.";
      qFetchedAt = 0;
      await _();
      toast(r === "events" ? document.body.dataset.admin === "1" ? "Event published." : "Event sent for admin review." : r === "reports" ? "Report sent to the CampusCal administrators." : r.startsWith("reports/") ? "Report marked reviewed." : r.endsWith("/description-request") ? "Description update sent for admin review." : r.endsWith("/venue-request") ? "Venue update sent for admin review." : r.startsWith("description-review/") ? "Description request decision saved." : r.startsWith("users/") ? "User role updated." : "Saved.");
    } catch (t) {
      C.textContent = t.message;
    } finally {
      i.disabled = false;
    }
  }
});
function Q() {
  _().catch((e) => C.textContent = e.message);
}
applySettings();
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (readSettings().theme === "system") applySettings(); });
history.scrollRestoration = "manual";
window.addEventListener("hashchange", () => {
  T = false, v = decodeURIComponent(location.hash.slice(1)) || "Dashboard", Q();
  requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }));
});
Q();
setInterval(refreshActivity, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshActivity(); });
window.addEventListener("scroll", oe, { passive: true });
