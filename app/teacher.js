// Version 3: what a teacher sees, and recording a session.
const mine = () => circlesOf(teacherBy(me.teacher));
route("#/t/home", 3, "teacher", () => {
  const list = mine(), open = list.flatMap(c => unrecorded(c).map(d => ({ c, d }))).sort((a, b) => b.d.localeCompare(a.d));
  return { title: "الرئيسية", html: page({ title: "الرئيسية", sub: `${day(TODAY)} ${longDate(TODAY)}`,
    body: h`<section><h2>حصص تنتظر التسجيل</h2>${rowsOrNote(open, ({ c, d }) => line("#/t/circle/" + c.id, c.name, `${d === TODAY ? "اليوم" : day(d) + " " + longDate(d)}، الساعة ${clock(c.from)}، الطلاب: ${members(c).length}`, h`${d === TODAY && btn("link", "", "فتح رابط الحصة")}<a class="btn primary" href="#/t/record/${c.id}/${d}">تسجيل الحصة</a>`), "كل الحصص مسجلة.")}</section>
      <section><h2>حلقاتي</h2>${list.length ? circleGrid(list, "#/t/circle/") : h`<p class="note">لم تُسند إليك حلقات بعد.</p>`}</section>`,
    side: h`<section><h2>الحصص القادمة</h2>${rowsOrNote(list.map(c => ({ c, d: nextDate(c) })).filter(x => x.d > TODAY).sort((a, b) => a.d.localeCompare(b.d)), ({ c, d }) => line("#/t/circle/" + c.id, c.name, `${day(d)} ${longDate(d)}، ${clock(c.from)}`), "لا توجد حصص قادمة.")}</section>` }) };
}, "رئيسية المعلم");

const own = id => mine().find(c => c.id === id);
route("#/t/circle/:id", 3, "teacher", id => {
  const c = own(id); if (!c) return missing("#/t/home"); const open = unrecorded(c);
  return { title: c.name, html: page({ crumb: ["#/t/home", "الرئيسية"], title: c.name, sub: schedule(c), actions: open.length > 0 && h`<a class="btn primary" href="#/t/record/${c.id}/${open[0]}">تسجيل حصة ${open[0] === TODAY ? "اليوم" : longDate(open[0])}</a>`,
    body: h`<section><h2>الطلاب</h2>${members(c).length ? grid(["الطالب", "العمر", "آخر حفظ", "الحضور"], members(c).map(s => { const a = attendance(s); return [h`<a href="#/t/student/${s.id}"><strong>${s.name}</strong></a>`, ageOf(s.birth), portion(lastNew(s)) || h`<span class="muted">لم يبدأ بعد</span>`, a.all ? `${a.came} من ${a.all}` : ""]; })) : h`<p class="note">لا يوجد طلاب في هذه الحلقة بعد.</p>`}</section><section><h2>الحصص المسجلة</h2>${sessionGrid(c, true)}</section>`,
    side: circleInfo(c) }) };
}, "صفحة الحلقة عند المعلم");

route("#/t/student/:id", 3, "teacher", id => {
  const s = studentBy(id); if (!s || !s.circles.some(own)) return missing("#/t/home"); const p = progress(s);
  return { title: s.name, html: page({ crumb: ["#/t/home", "الرئيسية"], title: s.name, sub: person(s), body: p.log(), side: p.summary }) };
}, "متابعة طالب عند المعلم");

const surahPick = (name, now, label) => h`<select name="${name}" aria-label="${label}">${option("", "السورة", now)}${SURAHS.map((t, i) => option(i + 1, t, now))}</select>`;
route("#/t/record/:id/:date", 3, "teacher", (id, date) => {
  const c = own(id); if (!c || !/^\d{4}-\d\d-\d\d$/.test(date) || date > TODAY) return missing("#/t/home");
  const old = sessionOf(id, date), list = old ? Object.keys(old.rows).map(studentBy).filter(Boolean) : members(c);
  return { title: "تسجيل الحصة", html: page({ crumb: ["#/t/circle/" + id, c.name], title: old ? "تعديل الحصة" : "تسجيل الحصة", sub: `${day(date)} ${longDate(date)}`, body: !list.length ? h`<div class="body"><p class="note">لا يوجد طلاب في هذه الحلقة بعد.</p></div>` : h`<form class="body" id="record" data-circle="${id}" data-date="${date}" novalidate>${list.map(s => {
    const r = old?.rows[s.id], last = lastNew(s), next = after(last, s.level), n = r ? r.new : c.type === "مراجعة" ? null : next, k = s.id, now = r?.att || "present";
    return h`<fieldset class="rec" data-sid="${k}"><legend>${s.name}</legend>
      <p class="note last">آخر حفظ: ${portion(last) || "لم يبدأ بعد"}</p>
      <div class="picks att" role="radiogroup" aria-label="حضور ${s.name}">${Object.entries(ATT).map(([v, t]) => h`<label><input type="radio" name="att-${k}" value="${v}" ${v === now && "checked"}> ${t}</label>`)}</div>
      <div class="work-fields" ${now !== "present" && "hidden"}>
        <div class="field"><span class="label">الحفظ الجديد</span><div class="inline">${surahPick("ns-" + k, n?.[0], "سورة الحفظ الجديد")}<label>من <input type="number" name="nf-${k}" min="1" value="${n?.[1]}" aria-label="من الآية"></label><label>إلى <input type="number" name="nt-${k}" min="1" value="${r?.new?.[2]}" aria-label="إلى الآية"></label></div></div>
        <div class="field"><span class="label">المراجعة</span><div class="inline"><label>من ${surahPick("rf-" + k, r?.rev?.[0], "المراجعة من سورة")}</label><label>إلى ${surahPick("rt-" + k, r?.rev?.[1], "المراجعة إلى سورة")}</label></div></div>
        <div class="field short"><label for="g-${k}">التقييم</label><select id="g-${k}" name="g-${k}">${option("", "اختر", r?.grade)}${GRADES.map(g => option(g, g, r?.grade))}</select></div></div>
      <div class="field wide"><label for="n-${k}">ملاحظة (اختياري)</label><input id="n-${k}" name="n-${k}" maxlength="200" autocomplete="off" value="${r?.note}"></div><p class="err" role="alert"></p></fieldset>`; })}
    <div class="acts"><button class="btn primary">حفظ الحصة</button><a class="btn" href="#/t/circle/${id}">إلغاء</a></div></form>` }) };
}, "تسجيل الحصة اليومية");

function saveRecord(form) {
  const d = new FormData(form), rows = {}, { circle, date } = form.dataset; let bad = null;
  for (const box of $$(".rec", form)) {
    const k = box.dataset.sid, get = n => d.get(`${n}-${k}`) || "", n = x => +get(x), row = { att: get("att"), note: get("n").trim() }; let err = "";
    if (row.att === "present") {
      // The next surah and first ayah are filled in as a suggestion; it only counts once the last ayah is written.
      if (get("nt")) {
        const [s, a, b] = [n("ns"), n("nf"), n("nt")];
        if (!s) err = "اختر سورة الحفظ الجديد";
        else if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b > AYAHS[s - 1]) err = `آيات الحفظ غير صحيحة. عدد آيات سورة ${SURAHS[s - 1]}: ${AYAHS[s - 1]}`;
        else row.new = [s, a, b];
      }
      const f = n("rf"), t = n("rt"); if (f || t) row.rev = [f || t, t || f];
      if (get("g")) row.grade = get("g"); else if (!err && (row.new || row.rev)) err = "اختر التقييم";
      if (!err && !row.new && !row.rev) err = "اكتب نهاية الحفظ الجديد أو اختر سورة للمراجعة";
    }
    $(".err", box).textContent = err; if (err) bad ||= box; rows[k] = row;
  }
  if (bad) { bad.scrollIntoView({ block: "center" }); return $('input[name^="nt"]', bad).focus({ preventScroll: true }); }
  commit("تم حفظ الحصة", () => { db.sessions = db.sessions.filter(x => !(x.circle === circle && x.date === date)); db.sessions.push({ circle, date, rows }); }, "#/t/circle/" + circle);
}
