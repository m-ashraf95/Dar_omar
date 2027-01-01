// Small building blocks: safe HTML, lists, forms, toast, routing.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const val = v => v == null || v === false ? "" : Array.isArray(v) ? v.map(val).join("") : v instanceof Raw ? v.s : esc(v);
const h = (p, ...v) => new Raw(p.reduce((a, x, i) => a + val(v[i - 1]) + x));
const fold = s => s.replace(/[\u064B-\u0652\u0640\s]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
const ltr = t => h`<bdi dir="ltr">${t}</bdi>`;
const st = (key, text) => h`<span class="st ${key}">${text}</span>`;
const btn = (act, id, text, cls = "") => h`<button type="button" class="btn ${cls}" data-act="${act}" data-id="${id}">${text}</button>`;
const option = (v, text, now, off) => h`<option value="${v}" ${String(v) === String(now ?? "") && "selected"} ${off && "disabled"}>${text}</option>`;

let me = { role: "admin", teacher: "t2", student: 8 };
try { const u = JSON.parse(sessionStorage.getItem(KEY + "-ui")); if (u) me = u.me; } catch { /* defaults */ }
const saveUi = () => { try { sessionStorage.setItem(KEY + "-ui", JSON.stringify({ me })); } catch { /* ignore */ } };

const acts = {}, routes = [];
// route("#/path/:id", part of the screens map, role, screen(params) -> { title, html, kind }, name for the screens map)
const route = (path, part, role, screen, name) => routes.push({ path, part, role, screen, name, re: new RegExp("^" + path.replace(/:\w+/g, "([^/]+)") + "$") });
// The open screen is kept here, so links still work where the host page does not pass the address on.
let at = location.hash.startsWith("#/") ? location.hash : "#/map";
const go = to => { at = to; render(); if (location.hash !== to) try { location.hash = to; } catch { /* address bar only */ } };

/* ---- changes with undo ---- */
let undo = null;
function toast(msg, undoFn) {
  undo = undoFn || null;
  $("#toast span").textContent = msg;
  $("#toast button").hidden = !undo;
  $("#toast").classList.add("on");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $("#toast").classList.remove("on"), 7000);
}
function commit(msg, change, to) {
  const before = JSON.stringify(db);
  change(); save();
  to ? go(to) : render();
  toast(msg, () => { db = JSON.parse(before); save(); render(); });
}
acts.undo = () => { undo?.(); undo = null; $("#toast").classList.remove("on"); };

/* ---- pages of long lists ---- */
const PAGE_ROWS = 20, PAGE_SESSIONS = 10, PAGE_HOME = 4, PAGE_MEMBERS = 10, PAGE_CIRCLE = 5;
const openPage = {};
function cutPage(key, list, size) {
  const last = Math.max(1, Math.ceil(list.length / size)), now = openPage[key] = Math.min(openPage[key] || 1, last), start = (now - 1) * size;
  return { key, now, last, rows: list.slice(start, start + size), from: list.length ? start + 1 : 0, to: Math.min(start + size, list.length) };
}
// Nothing is drawn for a single page. Long ones keep the first, the last and the ones around the open page.
const pager = ({ key, now, last }) => { if (last < 2) return "";
  const near = Array.from({ length: last }, (_, i) => i + 1).filter(n => n === 1 || n === last || Math.abs(n - now) < 2);
  const step = (n, text) => h`<button type="button" class="btn" data-act="turn" data-id="${key}|${n}" ${(n < 1 || n > last) && "disabled"}>${text}</button>`;
  return h`<div class="pager" role="navigation" data-pager="${key}" aria-label="الصفحات">${step(now - 1, "السابق")}${near.map((n, i) => h`${i > 0 && n - near[i - 1] > 1 && h`<span>…</span>`}<button type="button" class="btn" data-act="turn" data-id="${key}|${n}" aria-label="صفحة ${n} من ${last}" ${n === now && 'aria-current="page"'}>${n}</button>`)}${step(now + 1, "التالي")}</div>`; };
const paged = (key, list, size, draw) => { const p = cutPage(key, list, size); return h`${draw(p.rows)}${pager(p)}`; };
acts.turn = id => { const i = id.lastIndexOf("|"), key = id.slice(0, i); openPage[key] = +id.slice(i + 1);
  if (LIST) { drawList(); $(".work .scroll").scrollTop = 0; } else render();
  const nav = $(`[data-pager="${key}"]`); $("[aria-current]", nav)?.focus({ preventScroll: true });
  if (!LIST) { const box = nav?.closest("section"); if (box?.getBoundingClientRect().top < 0) box.scrollIntoView(); } };

/* ---- lists: one description, drawn as a full-height sheet ---- */
let LIST = null;
const listState = {};
const stateOf = L => listState[L.id] ??= { q: "", f: {}, sort: L.sort, picks: new Set() };
function listRows(L) {
  const s = stateOf(L), q = fold(s.q), col = L.cols.find(c => c.key === s.sort.key) || L.cols[0];
  return L.rows().filter(r => (!q || fold(L.search(r)).includes(q)) && L.filters.every(f => !s.f[f.key] || f.test(r, s.f[f.key])))
    .sort((a, b) => { const x = col.sort(a), y = col.sort(b); return s.sort.dir * (typeof x === "number" ? x - y : String(x).localeCompare(String(y), "ar")); });
}
const listPage = L => cutPage(L.id, listRows(L), PAGE_ROWS);
function listView(L) {
  LIST = L;
  const s = stateOf(L), cols = L.cols, bulk = L.bulk;
  const pick = f => h`<select data-filter="${f.key}" aria-label="${f.label}">${option("", "الكل", s.f[f.key])}${f.options.map(([v, t]) => option(v, t, s.f[f.key]))}</select>`;
  const search = h`<input type="search" data-search aria-label="بحث" placeholder="${L.hint}" value="${s.q}">`;
  const table = h`<div class="scroll"><table><thead><tr>${bulk && h`<th class="num"><input type="checkbox" data-pickall aria-label="تحديد كل الصفحة"></th>`}${cols.map(c => h`<th scope="col" data-col="${c.key}">${c.sort ? h`<button type="button" data-sort="${c.key}">${c.label}</button>` : c.label || h`<span class="sr">إجراءات</span>`}</th>`)}</tr>
    ${L.filters.length > 0 && h`<tr class="f">${bulk && h`<th></th>`}${cols.map(c => { const f = L.filters.find(f => f.key === c.key); return h`<th>${f && pick(f)}</th>`; })}</tr>`}</thead><tbody id="rows"></tbody></table>
    <div id="empty" hidden><p>لا توجد نتائج مطابقة.</p><button type="button" class="btn" data-act="clear">مسح البحث والتصفية</button></div></div>`;
  return h`<header><h1>${L.title}</h1>${search}<button type="button" class="btn" data-act="clear">مسح التصفية</button>${L.extra?.()}<span class="gap"></span>${bulk && h`<button type="button" class="btn" id="bulk" data-act="${L.bulk.act}">${L.bulk.text}</button>`}${L.action}</header>
    <div class="work">${table}${L.panel && h`<section id="panel" aria-label="اللوحة الجانبية"></section>`}</div><footer id="foot"></footer>`;
}
function drawList() {
  const L = LIST, s = stateOf(L), found = listRows(L).length, p = listPage(L), rows = p.rows, all = L.rows(), bulk = L.bulk;
  $("#rows").innerHTML = val(rows.map(r => h`<tr class="${L.selected?.(r) && "sel"}">${bulk && h`<td class="num"><input type="checkbox" data-pick="${r.id}" ${s.picks.has(r.id) && "checked"} aria-label="تحديد ${r.name}"></td>`}${L.cols.map(c => h`<td class="${c.cls}">${c.cell(r)}</td>`)}</tr>`));
  $("#empty").hidden = rows.length > 0;
  $$("[data-sort]").forEach(b => b.closest("th").setAttribute("aria-sort", b.dataset.sort !== s.sort.key ? "none" : s.sort.dir > 0 ? "ascending" : "descending"));
  const f = L.filters.find(f => f.key === L.counts);
  if ($("#panel")) $("#panel").innerHTML = val(L.panel());
  if ($("#foot")) $("#foot").innerHTML = val(h`<span>المعروض <b>${p.last > 1 ? `${p.from}–${p.to}` : found}</b> من <b>${p.last > 1 ? found : all.length}</b></span>${p.last > 1 && found < all.length && h`<span>الإجمالي <b>${all.length}</b></span>`}${f?.options.map(([v, t]) => h`<span>${t} <b>${all.filter(r => f.test(r, v)).length}</b></span>`)}${bulk && h`<span>المحدد <b>${s.picks.size}</b></span>`}${pager(p)}`);
  if ($("#bulk")) { $("#bulk").disabled = !s.picks.size; $("[data-pickall]").checked = rows.length > 0 && rows.every(r => s.picks.has(r.id)); }
}
acts.clear = () => { const s = stateOf(LIST); s.q = ""; s.f = {}; s.picks.clear(); openPage[LIST.id] = 1; render(); };

/* ---- forms ---- */
let FORM = null;
// field: { name, label, type, options, req, cls, attrs, check(value, all), when(all) }
function formView(F) {
  FORM = F; F.tried = false;
  const v = F.values || {};
  const control = f => {
    const a = h`id="f-${f.name}" name="${f.name}" aria-describedby="e-${f.name}" ${new Raw(f.attrs || "")}`, now = v[f.name];
    if (f.type === "select") return h`<select ${a}>${option("", "اختر", now)}${f.options.map(([x, t]) => option(x, t, now))}</select>`;
    if (f.type === "radio" || f.type === "days") return h`<div class="picks">${f.options.map(([x, t]) => h`<label><input type="${f.type === "radio" ? "radio" : "checkbox"}" name="${f.name}" value="${x}" ${(f.type === "radio" ? now === x : now?.includes(x)) && "checked"}> ${t}</label>`)}</div>`;
    if (f.type === "check") return h`<div class="picks"><label><input type="checkbox" name="${f.name}" value="1" ${now && "checked"}> ${f.text}</label></div>`;
    return f.type === "textarea" ? h`<textarea ${a} rows="3">${now}</textarea>` : h`<input type="${f.type || "text"}" ${a} value="${now}">`;
  };
  const field = f => { const group = ["radio", "days", "check"].includes(f.type);
    return h`<div class="field ${f.cls}" data-field="${f.name}" ${group && new Raw(`role="group" aria-labelledby="l-${f.name}"`)}>${group ? h`<span class="label" id="l-${f.name}">${f.label}</span>` : h`<label for="f-${f.name}">${f.label}</label>`}${control(f)}<p class="err" id="e-${f.name}"></p></div>`; };
  return h`<form class="body form" id="form" novalidate>${F.groups.map(g => h`<fieldset><legend>${g.title}</legend>${g.fields.map(field)}</fieldset>`)}
    <p class="warn" id="formwarn" role="status"></p><div class="acts"><button class="btn primary">${F.submit}</button>${F.cancel && h`<a class="btn" href="${F.cancel}">إلغاء</a>`}</div></form>`;
}
function readForm() {
  const d = new FormData($("#form")), out = {};
  for (const f of FORM.groups.flatMap(g => g.fields)) out[f.name] = f.type === "days" ? d.getAll(f.name) : f.type === "check" ? d.has(f.name) : f.type === "number" ? (d.get(f.name) === "" ? null : +d.get(f.name)) : (d.get(f.name) || "").trim();
  return out;
}
function liveForm() {
  const v = readForm();
  for (const f of FORM.groups.flatMap(g => g.fields)) if (f.when) $(`[data-field="${f.name}"]`).hidden = !f.when(v);
  $("#formwarn").textContent = FORM.warn?.(v) || "";
  if (FORM.side) $("#formside").innerHTML = val(FORM.side(v));
  if (FORM.tried) checkForm(v);
  return v;
}
function checkForm(v) {
  let ok = true;
  for (const f of FORM.groups.flatMap(g => g.fields)) {
    const x = v[f.name], blank = x === "" || x === null || (Array.isArray(x) && !x.length), el = $(`#f-${f.name}`);
    let bad = "";
    if (!f.when || f.when(v)) {
      if (el?.validity?.badInput) bad = "القيمة غير صحيحة";
      else if (blank) bad = f.req || "";
      else if (f.type === "number" && !el.checkValidity()) bad = "اكتب رقمًا صحيحًا مناسبًا";
      else bad = f.check?.(x, v) || "";
    }
    $(`#e-${f.name}`).textContent = bad;
    $$(`[name="${f.name}"]`).forEach(e => e.setAttribute("aria-invalid", !!bad));
    if (bad) ok = false;
  }
  return ok;
}
const okPhone = v => v.replace(/\D/g, "").length < 8 ? "رقم الهاتف غير مكتمل" : "";
const okUrl = v => /^https?:\/\/[^\s.]+\.\S+$/.test(v) ? "" : "الرابط غير صحيح، مثال: https://meet.example.com/abc";
const pairs = list => list.map(x => [x, x]);

/* ---- shared fragments ---- */
const rowsOrNote = (list, draw, note) => list.length ? h`<ul class="plain">${list.map(x => h`<li>${draw(x)}</li>`)}</ul>` : h`<p class="note">${note}</p>`;
const line = (href, title, sub, end) => h`<div><a href="${href}"><strong>${title}</strong></a><small>${sub}</small></div>${end && h`<div class="end">${end}</div>`}`;
const grid = (head, rows) => h`<div class="scroll"><table><thead><tr>${head.map(t => h`<th scope="col">${t || h`<span class="sr">إجراءات</span>`}</th>`)}</tr></thead><tbody>${rows.map(r => h`<tr>${r.map(c => h`<td>${c}</td>`)}</tr>`)}</tbody></table></div>`;
const page = ({ crumb, title, sub, actions, body, side }) => h`${crumb && h`<a class="crumb" href="${crumb[0]}">${crumb[1]}</a>`}<header><div><h1>${title}</h1>${sub && h`<p class="sub">${sub}</p>`}</div>${actions && h`<div class="acts">${actions}</div>`}</header>
  <div class="cols ${!side && "one"}">${side ? h`${body instanceof Raw && body.s.startsWith("<form") ? body : h`<div class="body">${body}</div>`}<div class="side" id="formside">${side}</div>` : body}</div>`;
const missing = back => ({ title: "غير موجود", html: page({ title: "هذه الصفحة غير موجودة", sub: "ربما تم التراجع عن إضافتها.", body: h`<div class="body"><p><a class="btn" href="${back}">رجوع</a></p></div>` }) });
const wrapped = text => text && h`<span class="wrap">${text}</span>`;
const ofCame = a => a.all ? `${a.came} من ${a.all}` : h`<span class="muted">لا يوجد</span>`;
const gradeOf = (g, note) => h`${g === REDO ? st("pending", REDO) : g}${note && h`<small>${note}</small>`}`;
const gotOf = r => r.done === "none" ? st("nocircle", DONE.none) : h`${portion(r.new)}${r.done === "part" && h`<small>جزء من المطلوب</small>`}`;
const workOf = x => x.due || x.rev ? h`${portion(x.due)}${x.rev && h`<small>مراجعة: ${review(x.rev)}</small>`}` : h`<span class="muted">لا يوجد</span>`;
// The students of a circle and their progress in it, for the teacher and the admin. Each page adds its own last cell.
const circleProgress = (c, href, last) => { const list = members(c), none = h`<span class="muted">لا يوجد</span>`;
  return list.length ? paged("members-" + c.id, list, PAGE_MEMBERS, rows => grid(["الطالب", "الحضور", "السور المكتملة", "آخر حفظ", "آخر مراجعة", "آخر تقييم", "المطلوب للحصة القادمة", ""], rows.map(s => {
    const came = historyOf(s, c.id).filter(r => r.att === "present"), grade = came.find(r => r.grade)?.grade;
    return [h`<a href="${href(s)}"><strong>${s.name}</strong></a><small>العمر ${ageOf(s.birth)}، ${s.level}</small>`, ofCame(attendance(s, c.id)), memorized(s, c.id).filter(x => x.done === x.total).length, portion(lastNew(s, c.id)) || none, wrapped(review(came.find(r => r.rev)?.rev)) || none, grade ? gradeOf(grade) : none, workOf(dueOf(c.id, s, "9999")), last(s)];
  }))) : h`<p class="note">لا يوجد طلاب في هذه الحلقة بعد.</p>`; };
// What is required from a student next, in each of their circles.
const nextWork = s => { const work = s.circles.map(circleBy).map(c => ({ c, ...dueOf(c.id, s, "9999") })).filter(x => x.due || x.rev);
  return work.length > 0 && h`<section><h2>المطلوب للحصة القادمة</h2>${paged("work-" + s.id, work, PAGE_HOME, rows => rowsOrNote(rows, x => h`<strong>${x.c.name}</strong><span>${[x.due && `حفظ: ${portion(x.due)}`, x.rev && `مراجعة: ${review(x.rev)}`].filter(Boolean).join("، ")}</span>`, ""))}</section>`; };
const DONE = { full: "حفظ المطلوب كاملًا", part: "حفظ جزءًا منه", none: "لم يحفظ" };
// All 114 surahs as numbered squares: green is finished, yellow is in progress, white is not started.
const surahMap = (m, title) => { const by = new Map(m.map(x => [x.n, x])), full = m.filter(x => x.done === x.total).length, going = m.filter(x => x.done < x.total), part = x => `${x.name}: ${x.done} من ${x.total} آية`;
  return h`<h3>${title}</h3><ul class="surah-key"><li><i class="full"></i>مكتملة <b>${full}</b></li><li><i class="part"></i>قيد الحفظ <b>${going.length}</b></li><li><i></i>لم تبدأ <b>${114 - m.length}</b></li></ul>
    <div class="surah-map" role="group" aria-label="سور القرآن">${SURAHS.map((name, i) => { const x = by.get(i + 1), text = !x ? `${name}: لم تبدأ` : x.done === x.total ? `${name}: مكتملة` : part(x);
      return h`<button type="button" class="${!x ? "" : x.done === x.total ? "full" : "part"}" data-act="surah" data-id="${i + 1}" title="${text}" aria-label="${text}" aria-pressed="false">${i + 1}</button>`; })}</div>
    <p class="surah-now" role="status">${going.length ? going.map(part).join("، ") : "اضغط على رقم السورة لعرض اسمها"}</p>`; };
acts.surah = n => { $$(".surah-map button").forEach(b => b.setAttribute("aria-pressed", b.dataset.id === n)); $(".surah-now").textContent = $(`.surah-map [data-id="${n}"]`).title; };
// Every session of the student with its attendance. The counts are buttons that show one kind only.
let attShown = "all";
const attendanceList = log => { const of = k => k === "all" ? log : log.filter(r => r.att === k);
  return h`<h3>الحضور</h3>${log.length ? h`<div class="att-pick" role="group" aria-label="عرض الحصص حسب الحضور">${[["all", "الكل"], ...Object.entries(ATT)].map(([k, t]) => h`<button type="button" data-act="att" data-id="${k}" aria-pressed="${String(k === attShown)}">${t} <b>${of(k).length}</b></button>`)}</div>
    ${paged("att-" + attShown, of(attShown), PAGE_CIRCLE, rows => rowsOrNote(rows, r => h`<div><strong>${day(r.date)} ${longDate(r.date)}</strong><small>${circleBy(r.circle)?.name}</small></div>${st(r.att === "present" ? "paid" : r.att === "absent" ? "late" : "due", ATT[r.att])}`, "لا توجد حصص."))}` : h`<p class="note">لا توجد حصص مسجلة بعد.</p>`}`; };
acts.att = k => { attShown = k; openPage["att-" + k] = 1; render(); $(`.att-pick [data-id="${k}"]`)?.focus({ preventScroll: true }); };
function progress(s, cid, records) {
  const a = attendance(s, cid), m = memorized(s), log = historyOf(s, cid);
  return { summary: h`<section class="s-sum"><h2>الحفظ والحضور</h2>${records ? attendanceList(log) : h`<dl class="pair"><div><dt>الحضور</dt><dd>${a.all ? `${a.came} من ${a.all}` : "لا توجد حصص"}</dd></div></dl>`}${surahMap(m, cid ? "السور في كل الحلقات" : "السور")}</section>`,
    log: () => h`<section class="s-log"><h2>${cid ? "السجل الكامل في هذه الحلقة" : "سجل الحصص"}</h2>${log.length ? paged(`log-${s.id}-${cid || ""}`, log, PAGE_SESSIONS, rows => grid(["التاريخ", ...(cid ? [] : ["الحلقة"]), "الحضور", "المطلوب", "ما حفظه", "المراجعة", "التقييم"], rows.map(r => [h`<span class="date">${longDate(r.date)}</span>`, ...(cid ? [] : [circleBy(r.circle)?.name]), r.att === "present" ? ATT.present : st("nocircle", ATT[r.att]), portion(r.due), gotOf(r), wrapped(review(r.rev)), gradeOf(r.grade, r.note)]))) : h`<p class="note">لا توجد حصص مسجلة بعد.</p>`}</section>` };
}
