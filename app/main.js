// Menu, review bar, routing and events.
const MENU = {
  admin: () => [["#/home", "الرئيسية"], ["#/requests", "طلبات التسجيل", byStatus("pending").length], ["#/students", "الطلاب"], ["#/teachers", "المعلمون"], ["#/circles", "الحلقات"], ["#/fees", "الرسوم الشهرية"], ["#/salaries", "مستحقات المعلمين"]],
  teacher: () => [["#/t/home", "الرئيسية"], ["#/t/money", "مستحقاتي"]],
  student: () => [["#/s/home", "الرئيسية"], ["#/s/progress", "تقدمي"], ["#/s/fees", "الرسوم"]],
};
const HOME = { admin: "#/home", teacher: "#/t/home", student: "#/s/home" };
// Which menu item is lit on inner pages.
const parent = hash => MENU[me.role]().map(m => m[0]).filter(m => hash === m || hash.startsWith(m + "/") || (m.endsWith("s") && hash.startsWith(m.slice(0, -1) + "/")) || (m === "#/circles" && hash.startsWith("#/session/")) || (m === "#/t/home" && /^#\/t\/(circle|record)\//.test(hash))).sort((a, b) => b.length - a.length)[0];

let shown = "";
function render() {
  const hash = at, hit = routes.map(r => [r, hash.match(r.re)]).find(x => x[1]);
  LIST = FORM = null;
  // The sample accounts may have been undone or reset.
  if (!teacherBy(me.teacher)) me.teacher = "t2";
  if (!studentBy(me.student) || !["active", "nocircle"].includes(self().status)) me.student = 8;
  if (hit?.[0].role) me.role = hit[0].role;
  saveUi();
  const r = hit?.[0], s = r ? r.screen(...hit[1].slice(1).map(decodeURIComponent)) : missing(HOME[me.role]), b = document.body, same = shown === hash;
  const keep = same && ["main", ".scroll"].map(q => [q, $(q)?.scrollTop]), y = scrollY;
  document.title = s.title;
  if (s.kind === "list") delete b.dataset.screen; else b.dataset.screen = s.kind || "page";
  const role = r?.role ?? "", on = role !== "" ? parent(hash) : "";
  $("#switch").innerHTML = val(h`<strong>نموذج تجريبي ببيانات وهمية</strong>
    <span class="sep">تصفح كـ:</span>${[["admin", "إدارة"], ["teacher", "معلم"], ["student", "طالب"]].map(([k, t]) => h`<a href="${HOME[k]}" ${role === k && 'aria-current="page"'}>${t}</a>`)}<a href="#/register" ${hash === "#/register" && 'aria-current="page"'}>طالب جديد</a>
    <span class="sep"></span><a href="#/map" ${hash === "#/map" && 'aria-current="page"'}>البداية</a><button type="button" data-act="reset">إعادة البيانات</button><span class="ver">الإصدار 1</span>`);
  $("#app").innerHTML = val(role === "" && r ? s.html : h`<div class="app"><aside><div class="brand"><span class="logo" role="img" aria-label="شعار الدار"></span><span class="brand-name">دار عمر بن عبدالعزيز</span></div>${trail}<nav aria-label="القائمة الرئيسية">${MENU[me.role]().map(([to, t, n]) => h`<a href="${to}" ${to === on && 'aria-current="page"'}>${t} ${n > 0 && h`<b>${n}</b>`}</a>`)}</nav></aside><main>${s.html}</main></div>`);
  $("main > header")?.insertAdjacentHTML("beforeend", val(h`<div class="user">${me.role === "admin" && h`<span>${me.title || "مدير"}</span>`}<a href="#/login">خروج</a></div>`));
  if (LIST) drawList();
  if (FORM) liveForm();
  if (keep) { keep.forEach(([q, top]) => { if ($(q) && top) $(q).scrollTop = top; }); scrollTo(0, y); }
  else { scrollTo(0, 0); current = null; if (LIST) drawList(); if (shown) { const t = $("#app h1"); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } } }
  shown = hash;
}
acts.reset = () => { const before = JSON.stringify(db); db = seed(); save(); render(); toast("عادت البيانات التجريبية إلى بدايتها", () => { db = JSON.parse(before); save(); render(); }); };

document.addEventListener("click", e => {
  const to = e.target.closest('a[href^="#/"]');
  if (to && !(e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); return go(to.getAttribute("href")); }
  const a = e.target.closest("[data-act]"), d = e.target.closest("button")?.dataset;
  if (a) return acts[a.dataset.act](a.dataset.id);
  if (!d || !LIST) return;
  const s = stateOf(LIST);
  if (d.sort) { s.sort = { key: d.sort, dir: s.sort.key === d.sort ? -s.sort.dir : 1 }; openPage[LIST.id] = 1; drawList(); }
});
document.addEventListener("input", e => {
  const t = e.target;
  if (LIST && (t.dataset.search !== undefined || t.dataset.filter)) { const s = stateOf(LIST); t.dataset.filter ? s.f[t.dataset.filter] = t.value : s.q = t.value; s.picks.clear(); openPage[LIST.id] = 1; drawList(); }
  if (t.form?.id === "form") liveForm();
  if (t.form?.id === "record") recordChange(t);
});
document.addEventListener("change", e => {
  const t = e.target, d = t.dataset;
  if (t.id === "record-who") return pickStudent(t.value);
  if (d.join) $("#w" + d.join).textContent = joinWarn(studentBy(d.join), circleBy(t.value));
  if (d.month) { month[d.month] = t.value; if (LIST) openPage[LIST.id] = 1; render(); $(`[data-month="${d.month}"]`).focus(); }
  if (d.pick || d.pickall !== undefined) { const p = stateOf(LIST).picks; (d.pick ? [+d.pick] : listPage(LIST).rows.map(r => r.id)).forEach(id => t.checked ? p.add(id) : p.delete(id)); drawList(); if (d.pick) $(`[data-pick="${d.pick}"]`).focus(); }
  if (t.name?.startsWith("att-")) $(".work-fields", t.closest(".rec")).hidden = t.value !== "present";
});
document.addEventListener("submit", e => {
  e.preventDefault(); const f = e.target;
  if (f.id === "form") { FORM.tried = true; const v = readForm(); if (checkForm(v)) FORM.save(v); else $('#form [aria-invalid="true"]').focus(); }
  if (f.id === "record") saveRecord(f);
  if (f.id === "login") { const [role, id] = $("#who").value.split(":"); me.title = role === "moderator" ? "مشرف" : "مدير"; me.role = role === "moderator" ? "admin" : role; if (role === "teacher") me.teacher = id; if (role === "student") me.student = +id; go(HOME[me.role]); }
  if (f.dataset.teacher) { const t = teacherBy(f.dataset.teacher), left = owed(t, month.salaries).left, n = +$("#pa").value, on = $("#po").value;
    const bad = !(Number.isInteger(n) && n > 0) ? "اكتب مبلغًا صحيحًا" : n > left ? `المتبقي ${left} فقط` : !on || on > TODAY ? "حدد تاريخًا لا يتجاوز اليوم" : "";
    if (bad) { $("#pe").textContent = bad; $(on && on <= TODAY ? "#pa" : "#po").focus(); } else payTeacher(t, month.salaries, n, on); }
  if (f.dataset.student) { const s = studentBy(f.dataset.student), c = circleBy($("#pick").value); if (c) commit(`تمت إضافة ${s.name} إلى ${c.name}`, () => join(s, c)); }
});
addEventListener("hashchange", () => { if (location.hash.startsWith("#/") && location.hash !== at) { at = location.hash; render(); } });
if (!location.hash) try { history.replaceState(null, "", at); } catch { /* address bar only */ }
render();
