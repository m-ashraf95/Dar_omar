// Version 3: what a teacher sees, and recording a session.
const mine = () => circlesOf(teacherBy(me.teacher));
const recordText = (cid, d, text) => sessionOf(cid, d) ? "متابعة التسجيل" : text;
route("#/t/home", 3, "teacher", () => {
  const list = mine(), week = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(TODAY, i)).flatMap(d => list.filter(c => c.days.includes(day(d)) && d >= c.start).sort((a, b) => a.from.localeCompare(b.from)).map(c => ({ c, d })));
  const todo = ({ c, d }) => d === TODAY && (isRecorded(c.id, d) ? st("paid", "تم التسجيل") : h`${btn("link", "", "فتح رابط الحصة")}${members(c).length > 0 && h`<a class="btn primary" href="#/t/record/${c.id}/${d}">${recordText(c.id, d, "تسجيل الحصة")}</a>`}`);
  return { title: "الرئيسية", html: page({ title: `أهلًا ${teacherBy(me.teacher).name.split(" ")[0]}`, sub: `${day(TODAY)} ${longDate(TODAY)}`,
    body: h`<div class="body"><section><h2>حصص الأيام السبعة القادمة</h2>${paged("week-" + me.teacher, week, PAGE_HOME, rows => rowsOrNote(rows, x => line("#/t/circle/" + x.c.id, x.c.name, `${x.d === TODAY ? "اليوم" : day(x.d) + " " + longDate(x.d)}، الساعة ${clock(x.c.from)}، الطلاب: ${members(x.c).length}`, todo(x)), "لا توجد حصص في الأيام السبعة القادمة."))}</section>
      <section><h2>حلقاتي</h2>${list.length ? paged("circles-" + me.teacher, list, PAGE_HOME, rows => circleGrid(rows, "#/t/circle/", "فتح الحلقة")) : h`<p class="note">لم تُسند إليك حلقات بعد.</p>`}</section></div>` }) };
}, "رئيسية المعلم");

// The teacher sees their own costs and payments here but cannot change them.
route("#/t/money", 3, "teacher", () => {
  const t = teacherBy(me.teacher), m = month.mine, o = owed(t, m), all = PAY_MONTHS.map(x => [x, owed(t, x)]).filter(x => x[1].key !== "none");
  return { title: "مستحقاتي", html: page({ title: "مستحقاتي",
    body: h`<section class="money"><div class="bar-head"><h2>تفاصيل الشهر</h2>${monthPick("mine")}</div>${costTable(o, m, "#/t/circle/")}</section>
      <section><h2>كل الشهور</h2>${all.length ? grid(["الشهر", "الإجمالي", "المدفوع", "المتبقي", "الحالة"], all.map(([x, a]) => [h`<strong>${monthName(x)}</strong>`, a.total, a.paid, a.left, st(a.key === "part" ? "due" : a.key, a.text)])) : h`<p class="note">لا توجد مستحقات بعد.</p>`}</section>`,
    side: h`${monthBox(o, m)}<section><h2>الدفعات</h2>${rowsOrNote(o.payments, p => h`<strong>${p.amount}</strong><span class="muted">${longDate(p.on)}</span>`, "لم تُسجل دفعات لهذا الشهر.")}</section>` }) };
}, "مستحقات المعلم عنده");

const own = id => mine().find(c => c.id === id);
route("#/t/circle/:id", 3, "teacher", id => {
  const c = own(id); if (!c) return missing("#/t/home"); const open = unrecorded(c), missed = open.filter(d => d < TODAY);
  return { title: c.name, html: page({ crumb: ["#/t/home", "الرئيسية"], title: c.name, sub: schedule(c), actions: open[0] === TODAY && h`<a class="btn primary" href="#/t/record/${c.id}/${TODAY}">${recordText(c.id, TODAY, "تسجيل حصة اليوم")}</a>`,
    body: h`${missed.length > 0 && h`<section><h2>حصص سابقة لم تُسجل</h2>${paged("missed-" + c.id, missed, PAGE_CIRCLE, rows => rowsOrNote(rows, d => h`<div><strong>${day(d)} ${longDate(d)}</strong>${sessionOf(c.id, d) && h`<small>${leftText(sessionOf(c.id, d))}</small>`}</div><a class="btn" href="#/t/record/${c.id}/${d}">${recordText(c.id, d, "تسجيل الحصة")}</a>`, ""))}</section>`}<section><h2>الطلاب وتقدمهم في هذه الحلقة</h2>${circleProgress(c, s => `#/t/circle/${c.id}/student/${s.id}`, s => h`<a class="btn" href="#/t/circle/${c.id}/student/${s.id}" aria-label="السجل الكامل: ${s.name}">السجل الكامل</a>`)}</section><section><h2>الحصص المسجلة</h2>${sessionGrid(c, "#/t/record/")}</section>`,
    side: circleInfo(c) }) };
}, "صفحة الحلقة عند المعلم");

route("#/t/circle/:id/student/:sid", 3, "teacher", (id, sid) => {
  const c = own(id), s = studentBy(sid); if (!c || !s?.circles.includes(id)) return missing("#/t/home"); const p = progress(s, id);
  return { title: s.name, html: page({ crumb: ["#/t/circle/" + id, c.name], title: s.name, sub: person(s), body: p.log(), side: p.summary }) };
}, "متابعة طالب عند المعلم");

const surahPick = (name, now, label) => h`<select name="${name}" aria-label="${label}">${option("", "السورة", now)}${SURAHS.map((t, i) => option(i + 1, t, now))}</select>`;
// The open student of the session being recorded.
let recording = { key: "", sid: null };
const recordList = (c, date) => { const x = sessionOf(c.id, date); return x ? [...new Set([...Object.keys(x.rows).map(Number), ...leftIn(x)])].map(studentBy).filter(Boolean) : rosterOn(c, date); };
function pickStudent(sid) {
  recording.sid = +sid;
  $$("#record .rec").forEach(b => b.hidden = b.dataset.sid !== String(sid));
}
route("#/t/record/:id/:date", 3, "teacher", (id, date) => {
  const c = own(id); if (!c || !/^\d{4}-\d\d-\d\d$/.test(date) || date > TODAY) return missing("#/t/home");
  const old = sessionOf(id, date), list = recordList(c, date), key = id + "|" + date, count = list.filter(s => old?.rows[s.id]).length;
  if (recording.key !== key || !list.some(s => s.id === recording.sid)) recording = { key, sid: (list.find(s => !old?.rows[s.id]) || list[0])?.id };
  return { title: "تسجيل الحصة", html: page({ crumb: ["#/t/circle/" + id, c.name], title: isRecorded(id, date) ? "تعديل الحصة" : "تسجيل الحصة", sub: `${day(date)} ${longDate(date)}`, body: !list.length ? h`<div class="body"><p class="note">لا يوجد طلاب في هذه الحلقة بعد.</p></div>` : h`<form class="body" id="record" data-circle="${id}" data-date="${date}" novalidate>
    <div class="who"><label for="record-who">الطالب</label><select id="record-who">${list.map(s => option(s.id, s.name + (old?.rows[s.id] ? " (تم التسجيل)" : ""), recording.sid))}</select><span class="muted">تم تسجيل ${count} من ${list.length}</span></div>${list.map(s => {
    const r = old?.rows[s.id], k = s.id, now = r?.att || "present", was = r && r.att === "present" ? { due: r.due, rev: r.rev } : dueOf(id, s, date), due = was.due;
    const n = r?.att === "present" ? r.next : c.type === "مراجعة" ? null : due || portionAfter(lastNew(s), s.level), nr = r?.nextRev, got = r?.done === "part" ? r.new : due && [due[0], due[1], ""];
    return h`<fieldset class="rec" ${s.id !== recording.sid && "hidden"} data-sid="${k}" data-due="${JSON.stringify(was)}" ${r?.next && "data-touched"}><legend>${s.name}</legend>
      <div class="picks att" role="radiogroup" aria-label="حضور ${s.name}">${Object.entries(ATT).map(([v, t]) => h`<label><input type="radio" name="att-${k}" value="${v}" ${v === now && "checked"}> ${t}</label>`)}</div>
      <div class="work-fields" ${now !== "present" && "hidden"}>
        <div class="step"><h3>المطلوب اليوم</h3>
          <p class="req">${due ? h`الحفظ: <strong>${portion(due)}</strong>` : h`<span class="muted">لا يوجد حفظ مطلوب من حصة سابقة.</span>`}${was.rev && h`<br>المراجعة: <strong>${review(was.rev)}</strong>`}</p>
          ${due && h`<div class="picks did" role="radiogroup" aria-label="ما حفظه ${s.name}">${Object.entries(DONE).map(([v, t]) => h`<label><input type="radio" name="did-${k}" value="${v}" ${r?.done === v && "checked"}> ${t}</label>`)}</div>
          <div class="inline part" ${r?.done !== "part" && "hidden"}><span>ما حفظه من ${SURAHS[due[0] - 1]}:</span><label>من <input type="number" name="pf-${k}" min="${due[1]}" max="${due[2]}" value="${got[1]}" aria-label="حفظ من الآية"></label><label>إلى <input type="number" name="pt-${k}" min="${due[1]}" max="${due[2]}" value="${got[2]}" aria-label="حفظ إلى الآية"></label></div>`}
          ${(due || was.rev) && h`<div class="field short"><label for="g-${k}">التقييم</label><select id="g-${k}" name="g-${k}">${option("", "اختر", r?.grade)}${GRADES.map(g => option(g, g, r?.grade))}</select></div>`}</div>
        <div class="step"><h3>للحصة القادمة</h3>
          <div class="field"><span class="label">الحفظ الجديد${c.type === "مراجعة" && " (اختياري)"}</span><div class="inline">${surahPick("ns-" + k, n?.[0], "سورة الحفظ الجديد")}<label>من <input type="number" name="nf-${k}" min="1" value="${n?.[1]}" aria-label="من الآية"></label><label>إلى <input type="number" name="nt-${k}" min="1" value="${n?.[2]}" aria-label="إلى الآية"></label></div></div>
          <div class="field"><span class="label">المراجعة (اختياري)</span><div class="inline rev"><span>من</span>${surahPick("rf-" + k, nr?.[0], "المراجعة من سورة")}<label>آية <input type="number" name="ra-${k}" min="1" value="${nr?.[2]}" aria-label="المراجعة من الآية"></label></div><div class="inline rev"><span>إلى</span>${surahPick("rt-" + k, nr?.[1], "المراجعة إلى سورة")}<label>آية <input type="number" name="rb-${k}" min="1" value="${nr?.[3]}" aria-label="المراجعة إلى الآية"></label></div></div></div></div>
      <div class="field wide"><label for="n-${k}">ملاحظة (اختياري)</label><input id="n-${k}" name="n-${k}" maxlength="200" autocomplete="off" value="${r?.note}"></div><p class="err" role="alert"></p></fieldset>`; })}
    <div class="acts"><button class="btn primary">حفظ</button><a class="btn" href="#/t/circle/${id}">رجوع إلى الحلقة</a></div></form>` }) };
}, "تسجيل الحصة اليومية");

// What the student memorized today, from the choice and the two ayah numbers.
function gotToday(box) {
  const k = box.dataset.sid, { due } = JSON.parse(box.dataset.due), done = $(`[name="did-${k}"]:checked`, box)?.value, [a, b] = ["pf", "pt"].map(n => +$(`[name="${n}-${k}"]`, box)?.value);
  return { due, done, got: done === "full" ? due : done === "part" ? [due[0], a, b] : undefined };
}
// Keeps the suggestion for the next session in step with today's result, until the teacher changes it.
function recordChange(t) {
  const box = t.closest(".rec"), k = box?.dataset.sid; if (!box) return;
  if (/^n[sft]-/.test(t.name)) return void (box.dataset.touched = "");
  if (!/^(did|pf|pt|g)-/.test(t.name)) return;
  const { due, done, got } = gotToday(box);
  if (due) $(".part", box).hidden = done !== "part";
  if (!due || !done || box.dataset.touched !== undefined || (done === "part" && !(got[2] >= got[1] && got[2] <= due[2]))) return;
  nextPortion({ due, new: got, grade: $(`[name="g-${k}"]`, box).value }, studentBy(k).level).forEach((x, i) => $(`[name="${["ns", "nf", "nt"][i]}-${k}"]`, box).value = x);
}
// Saves the open student only, then opens the next one without a record.
function saveRecord(form) {
  const d = new FormData(form), { circle, date } = form.dataset, revising = circleBy(circle).type === "مراجعة", box = $(".rec:not([hidden])", form);
  const k = box.dataset.sid, get = n => d.get(`${n}-${k}`) || "", n = x => +get(x), row = { att: get("att"), note: get("n").trim() }; let err = "", at = "";
  const fail = (text, field) => { if (!err) { err = text; at = field; } };
  if (row.att === "present") {
    const { due, done, got } = gotToday(box), { rev } = JSON.parse(box.dataset.due);
    if (rev) row.rev = rev;
    if (due) {
      row.due = due;
      if (!done) fail("حدد ما حفظه الطالب اليوم", "did");
      else if (done === "part" && !(Number.isInteger(got[1]) && Number.isInteger(got[2]) && got[1] >= due[1] && got[2] >= got[1] && got[2] <= due[2])) fail(`اكتب الآيات التي حفظها، من ${due[1]} إلى ${due[2]}`, "pt");
      row.done = done === "part" && got[1] === due[1] && got[2] === due[2] ? "full" : done;
      if (got) row.new = got;
    }
    if (get("g")) row.grade = get("g"); else if (row.new || (rev && !due)) fail("اختر التقييم", "g");
    const [s, a, b] = [n("ns"), n("nf"), n("nt")];
    if (s || get("nt") || !revising) {
      if (!s) fail("اختر سورة الحفظ الجديد للحصة القادمة", "ns");
      else if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b > AYAHS[s - 1]) fail(`آيات الحفظ الجديد غير صحيحة. عدد آيات سورة ${SURAHS[s - 1]}: ${AYAHS[s - 1]}`, "nt");
      else row.next = [s, a, b];
    }
    // Empty ayah numbers mean from the start of the first surah and to the end of the last one.
    if (get("rf") || get("rt") || get("ra") || get("rb")) {
      const f = n("rf") || n("rt"), t = n("rt") || f, x = get("ra") ? n("ra") : 1, y = get("rb") ? n("rb") : AYAHS[t - 1], ok = (v, s) => Number.isInteger(v) && v >= 1 && v <= AYAHS[s - 1];
      if (!f) fail("اختر سورة المراجعة", "rf");
      else if (!ok(x, f)) fail(`آية المراجعة غير صحيحة. عدد آيات سورة ${SURAHS[f - 1]}: ${AYAHS[f - 1]}`, "ra");
      else if (!ok(y, t)) fail(`آية المراجعة غير صحيحة. عدد آيات سورة ${SURAHS[t - 1]}: ${AYAHS[t - 1]}`, "rb");
      else if (f === t && y < x) fail("نهاية المراجعة قبل بدايتها", "rb");
      else row.nextRev = [f, t, x, y];
    }
  }
  $(".err", box).textContent = err;
  if (err) return $(`[name^="${at}-"]`, box).focus();
  const c = circleBy(circle), all = recordList(c, date).map(s => s.id), before = sessionOf(circle, date), was = !!before && !leftIn(before).length;
  const left = all.filter(id => id !== +k && !before?.rows[id]), finished = !left.length && !was, name = studentBy(k).name;
  if (left.length) recording.sid = left.find(id => all.indexOf(id) > all.indexOf(+k)) ?? left[0];
  const drafts = $$(".rec", form).filter(b => b !== box);
  commit(finished ? "تم تسجيل كل الطلاب في هذه الحصة" : `تم حفظ ${name}`, () => {
    const x = sessionOf(circle, date) || db.sessions[db.sessions.push({ circle, date, rows: {} }) - 1];
    x.rows[k] = row; if (left.length) x.left = left; else delete x.left;
  }, finished ? "#/t/circle/" + circle : undefined);
  if (finished) return;
  // Anything already typed for the other students stays.
  for (const b of drafts) $(`#record .rec[data-sid="${b.dataset.sid}"]`)?.replaceWith(b);
  pickStudent(recording.sid); scrollTo(0, 0); $("#record-who").focus({ preventScroll: true });
}
