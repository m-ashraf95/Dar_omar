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

let look = "mix", me = { role: "admin", teacher: "t2", student: 8 };
try { const u = JSON.parse(sessionStorage.getItem(KEY + "-ui")); if (u) ({ look, me } = u); } catch { /* defaults */ }
const saveUi = () => { try { sessionStorage.setItem(KEY + "-ui", JSON.stringify({ look, me })); } catch { /* ignore */ } };

const acts = {}, routes = [];
// route("#/path/:id", version, role, screen(params) -> { title, html, kind }, name for the screens map)
const route = (path, v, role, screen, name) => routes.push({ path, v, role, screen, name, re: new RegExp("^" + path.replace(/:\w+/g, "([^/]+)") + "$") });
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

/* ---- lists: one description, drawn as a full-height sheet (mix) or an open page (quiet) ---- */
let LIST = null;
const listState = {};
const stateOf = L => listState[L.id] ??= { q: "", f: {}, sort: L.sort, picks: new Set() };
const colsOf = L => L.cols.filter(c => !c.look || c.look === look);
function listRows(L) {
  const s = stateOf(L), q = fold(s.q), col = L.cols.find(c => c.key === s.sort.key) || L.cols[0];
  return L.rows().filter(r => (!q || fold(L.search(r)).includes(q)) && L.filters.every(f => !s.f[f.key] || f.test(r, s.f[f.key])))
    .sort((a, b) => { const x = col.sort(a), y = col.sort(b); return s.sort.dir * (typeof x === "number" ? x - y : String(x).localeCompare(String(y), "ar")); });
}
function listView(L) {
  LIST = L;
  const s = stateOf(L), mix = look === "mix", cols = colsOf(L), bulk = mix && L.bulk;
  const pick = f => h`<select data-filter="${f.key}" aria-label="${f.label}">${option("", mix ? "الكل" : f.all, s.f[f.key])}${f.options.map(([v, t]) => option(v, t, s.f[f.key]))}</select>`;
  const search = h`<input type="search" data-search aria-label="بحث" placeholder="${L.hint}" value="${s.q}">`;
  const tab = !mix && L.filters.find(f => f.key === L.tabs);
  const table = h`<div class="scroll"><table><thead><tr>${bulk && h`<th class="num"><input type="checkbox" data-pickall aria-label="تحديد الكل"></th>`}${cols.map(c => h`<th scope="col" data-col="${c.key}">${c.sort ? h`<button type="button" data-sort="${c.key}">${c.label}</button>` : c.label || h`<span class="sr">إجراءات</span>`}</th>`)}</tr>
    ${mix && L.filters.length && h`<tr class="f">${bulk && h`<th></th>`}${cols.map(c => { const f = L.filters.find(f => f.key === c.key); return h`<th>${f && pick(f)}</th>`; })}</tr>`}</thead><tbody id="rows"></tbody></table>
    <div id="empty" hidden><p>لا توجد نتائج مطابقة.</p><button type="button" class="btn" data-act="clear">مسح البحث والتصفية</button></div></div>`;
  return mix ? h`<header><h1>${L.title}</h1>${search}<button type="button" class="btn" data-act="clear">مسح التصفية</button>${L.extra?.()}<span class="gap"></span>${bulk && h`<button type="button" class="btn" id="bulk" data-act="${L.bulk.act}">${L.bulk.text}</button>`}${L.action}</header>
    <div class="work">${table}${L.panel && h`<section id="panel" aria-label="اللوحة الجانبية"></section>`}</div><footer id="foot"></footer>`
  : h`<header><h1>${L.title}</h1>${L.action}</header>${L.summary && h`<div id="summary"></div>`}
    ${tab && h`<div class="tabs" role="group" aria-label="${tab.label}">${[["", "الكل"], ...tab.options].map(([v, t]) => h`<button type="button" data-tab="${v}">${t} <span></span></button>`)}</div>`}
    <div class="tools">${search}${L.extra?.()}${L.filters.filter(f => f !== tab).map(pick)}</div>${table}`;
}
function drawList() {
  const L = LIST, s = stateOf(L), rows = listRows(L), all = L.rows(), bulk = look === "mix" && L.bulk;
  $("#rows").innerHTML = val(rows.map(r => h`<tr class="${L.selected?.(r) && "sel"}">${bulk && h`<td class="num"><input type="checkbox" data-pick="${r.id}" ${s.picks.has(r.id) && "checked"} aria-label="تحديد ${r.name}"></td>`}${colsOf(L).map(c => h`<td class="${c.cls}">${c.cell(r)}</td>`)}</tr>`));
  $("#empty").hidden = rows.length > 0;
  $$("[data-sort]").forEach(b => b.closest("th").setAttribute("aria-sort", b.dataset.sort !== s.sort.key ? "none" : s.sort.dir > 0 ? "ascending" : "descending"));
  const f = L.filters.find(f => f.key === L.tabs);
  $$("[data-tab]").forEach(b => { b.setAttribute("aria-pressed", b.dataset.tab === (s.f[f.key] || "")); $("span", b).textContent = b.dataset.tab ? all.filter(r => f.test(r, b.dataset.tab)).length : all.length; });
  if ($("#panel")) $("#panel").innerHTML = val(L.panel());
  if ($("#summary")) $("#summary").innerHTML = val(L.summary());
  if ($("#foot")) $("#foot").innerHTML = val(h`<span>المعروض <b>${rows.length}</b> من <b>${all.length}</b></span>${f?.options.map(([v, t]) => h`<span>${t} <b>${all.filter(r => f.test(r, v)).length}</b></span>`)}${bulk && h`<span>المحدد <b>${s.picks.size}</b></span>`}`);
  if ($("#bulk")) { $("#bulk").disabled = !s.picks.size; $("[data-pickall]").checked = rows.length > 0 && rows.every(r => s.picks.has(r.id)); }
}
acts.clear = () => { const s = stateOf(LIST); s.q = ""; s.f = {}; s.picks.clear(); render(); };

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
function progress(s) {
  const a = attendance(s), m = memorized(s), log = historyOf(s);
  return { summary: h`<section class="s-sum"><h2>الحفظ والحضور</h2><dl class="pair"><div><dt>الحضور</dt><dd>${a.all ? `${a.came} من ${a.all}` : "لا توجد حصص"}</dd></div><div><dt>الآيات المحفوظة هنا</dt><dd>${m.reduce((n, x) => n + x.done, 0)}</dd></div></dl>
      ${m.length > 0 && h`<ul class="plain surahs">${m.slice(0, 8).map(x => h`<li><span>${x.name}</span><i class="bar"><i style="width:${Math.round(100 * x.done / x.total)}%"></i></i><span>${x.done === x.total ? "مكتملة" : `${x.done} من ${x.total}`}</span></li>`)}</ul>`}</section>`,
    log: (limit = 99) => h`<section class="s-log"><h2>${limit < 99 ? "آخر الحصص" : "سجل الحصص"}</h2>${log.length ? grid(["التاريخ", "الحلقة", "الحضور", "الحفظ الجديد", "المراجعة", "التقييم"], log.slice(0, limit).map(r => [h`<span class="date">${longDate(r.date)}</span>`, circleBy(r.circle)?.name, r.att === "present" ? ATT.present : st("nocircle", ATT[r.att]), portion(r.new), review(r.rev), h`${r.grade === REDO ? st("pending", REDO) : r.grade}${r.note && h`<small>${r.note}</small>`}`])) : h`<p class="note">لا توجد حصص مسجلة بعد.</p>`}</section>` };
}
