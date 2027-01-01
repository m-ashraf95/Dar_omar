// Versions 1 and 2: everything an admin or moderator sees.
const person = s => `${GENDER[s.gender]}، العمر ${ageOf(s.birth)}، ${s.level}`;
const circleText = s => !s.circles.length ? "" : h`${circleBy(s.circles[0]).name}${s.circles.length > 1 && h` ${ltr("+" + (s.circles.length - 1))}`}`;
const decide = s => h`${btn("approve", s.id, "قبول", "primary")}${btn("reject", s.id, "رفض")}`;
const joinWarn = (s, c) => { if (!c) return ""; const w = [];
  if (!fitsAge(s, c)) w.push(`العمر ${ageOf(s.birth)} خارج نطاق هذه الحلقة (من ${c.min} إلى ${c.max}).`);
  const k = s.circles.map(circleBy).find(x => clash(x, c)); if (k) w.push(`الموعد يتعارض مع ${k.name}.`);
  return w.length ? w.join(" ") + " يمكنك المتابعة إذا كان ذلك مقصودًا." : ""; };
const circleOptions = s => db.circles.filter(c => c.gender === s.gender && !s.circles.includes(c.id)).sort((a, b) => fitsAge(s, b) - fitsAge(s, a))
  .map(c => option(c.id, `${c.name} (من ${c.min} إلى ${c.max} سنة، ${places(c) > 0 ? "أماكن متاحة: " + places(c) : "مكتملة"})`, "", places(c) < 1));
const join = (s, c) => { const now = [...s.circles, c.id]; if (s.status !== "active") setStatus(s, "active"); s.circles = now; };

acts.approve = id => { const s = studentBy(id), c = circleBy($(`[data-join="${id}"]`)?.value);
  commit(c ? `تم قبول ${s.name} والإضافة إلى ${c.name}` : `تم قبول ${s.name}. الخطوة التالية: الإضافة إلى حلقة`, () => { setStatus(s, "nocircle"); if (c) join(s, c); }); };
acts.reject = id => { const s = studentBy(id); commit(`تم رفض طلب ${s.name}`, () => setStatus(s, "rejected")); };
acts.reopen = id => { const s = studentBy(id); commit(`عاد طلب ${s.name} إلى الانتظار`, () => setStatus(s, "pending")); };
acts.leave = id => { const [sid, cid] = id.split("|"), s = studentBy(sid);
  commit(`تمت إزالة ${s.name} من ${circleBy(cid).name}`, () => { s.circles = s.circles.filter(x => x !== cid); if (!s.circles.length) setStatus(s, "nocircle"); }); };
acts.bulkApprove = () => { const p = stateOf(LIST).picks, list = byStatus("pending").filter(s => p.has(s.id)); p.clear();
  if (!list.length) { drawList(); return toast("لا توجد طلبات بانتظار الموافقة في التحديد"); }
  commit(`تم قبول الطلبات المحددة (${list.length})`, () => list.forEach(s => setStatus(s, "nocircle"))); };
acts.show = id => { current = +id; drawList(); $("#panel .back").focus(); };
acts.back = () => { const id = current; current = null; drawList(); $(`#rows [data-id="${id}"]`)?.focus(); };
acts.pay = key => { const [id, m] = key.split("|"), s = studentBy(id); commit(`تم تسجيل دفع ${monthName(m)}: ${s.name}`, () => db.fees[key] = { amount: s.fee, on: TODAY }); };
acts.unpay = key => commit("تم إلغاء تسجيل الدفع", () => delete db.fees[key]);
acts.stop = id => { const s = studentBy(id), why = $("#why").value.trim(); commit(`تم إيقاف ${s.name}`, () => setStatus(s, "stopped", why)); };
acts.resume = id => { const s = studentBy(id); commit(`عاد ${s.name}. الخطوة التالية: الإضافة إلى حلقة`, () => setStatus(s, "nocircle", "عودة بعد التوقف")); };
acts.remove = id => { const s = studentBy(id); if (canDelete(s)) commit(`تم حذف ${s.name}`, () => db.students = db.students.filter(x => x !== s), "#/students"); };
const payTeacher = (t, m, amount, on) => commit(`تم تسجيل دفعة ${amount} إلى ${t.name}`, () => db.payouts.push({ id: ++db.seq, teacher: t.id, month: m, amount, on }));
acts.payRest = id => { const t = teacherBy(id); payTeacher(t, month.salaries, owed(t, month.salaries).left, TODAY); };
acts.unpayout = id => commit("تم حذف الدفعة", () => db.payouts = db.payouts.filter(p => p.id !== +id));

/* ---- home: what needs action ---- */
const block = (title, count, list, href, none) => h`<section><h2>${title} ${count > 0 && h`<span class="count">${count}</span>`}</h2>${list.length ? h`<ul class="plain">${list.slice(0, 4).map(x => h`<li>${x}</li>`)}</ul>${count > 4 && h`<p><a class="more" href="${href}">عرض الكل</a></p>`}` : h`<p class="note">${none}</p>`}</section>`;
route("#/home", 1, "admin", () => {
  const wait = byStatus("pending"), free = byStatus("nocircle"), unset = byStatus("active").filter(s => !s.free && s.fee == null);
  const late = db.students.flatMap(s => feeMonths(s).filter(m => feeState(s, m).key === "late").map(m => ({ s, m })));
  const debts = db.teachers.flatMap(t => PAY_MONTHS.slice(1).map(m => ({ t, m, o: owed(t, m) }))).filter(x => x.o.left);
  const gaps = db.circles.flatMap(c => unrecorded(c).filter(d => d < TODAY).map(d => ({ c, d })));
  const today = db.circles.filter(c => c.days.includes(day(TODAY))), full = db.circles.filter(c => places(c) < 1);
  return { title: "الرئيسية", html: page({ title: "الرئيسية", sub: `${day(TODAY)} ${longDate(TODAY)}`, body: h`
    ${block("طلبات بانتظار الموافقة", wait.length, wait.map(s => line("#/student/" + s.id, s.name, person(s), h`<div class="acts">${decide(s)}</div>`)), "#/requests", "لا توجد طلبات جديدة.")}
    ${block("طلاب بدون حلقة", free.length, free.map(s => line("#/student/" + s.id, s.name, person(s), h`<a class="btn" href="#/student/${s.id}">اختيار حلقة</a>`)), "#/students", "كل الطلاب المقبولين ضمن حلقات.")}
    ${block("رسوم متأخرة", late.length, late.map(({ s, m }) => line("#/student/" + s.id, s.name, `${monthName(m)}، المبلغ ${s.fee}`, btn("pay", `${s.id}|${m}`, "تسجيل الدفع"))), "#/fees", "لا توجد رسوم متأخرة.")}
    ${unset.length > 0 && block("طلاب لم تُحدد رسومهم", unset.length, unset.map(s => line("#/student/" + s.id, s.name, person(s))), "#/fees", "")}`,
    side: h`<section><h2>حصص اليوم</h2>${paged("home-today", today, PAGE_HOME, rows => rowsOrNote(rows, c => line("#/circle/" + c.id, c.name, `${clock(c.from)}، ${teacherBy(c.teacher).name}`), "لا توجد حصص اليوم."))}</section>
    <section><h2>حصص لم تُسجل</h2>${paged("home-gaps", gaps, PAGE_HOME, rows => rowsOrNote(rows, ({ c, d }) => line("#/circle/" + c.id, c.name, `${longDate(d)}، ${teacherBy(c.teacher).name}`), "كل الحصص السابقة مسجلة."))}</section>
    <section><h2>مستحقات معلمين متأخرة</h2>${paged("home-debts", debts, PAGE_HOME, rows => rowsOrNote(rows, ({ t, m, o }) => line("#/teacher/" + t.id, t.name, monthName(m), `المتبقي ${o.left}`), "لا توجد مستحقات متأخرة."))}</section>
    <section><h2>حلقات مكتملة</h2>${paged("home-full", full, PAGE_HOME, rows => rowsOrNote(rows, c => line("#/circle/" + c.id, c.name, `${members(c).length} من ${c.cap}`), "توجد أماكن في كل الحلقات."))}</section>` }) };
}, "الرئيسية");

/* ---- registration requests ---- */
route("#/requests", 1, "admin", () => {
  const wait = byStatus("pending").sort((a, b) => a.date.localeCompare(b.date)), no = byStatus("rejected");
  return { title: "طلبات التسجيل", html: page({ title: "طلبات التسجيل", sub: "الأقدم أولًا. يمكنك اختيار الحلقة عند القبول أو لاحقًا.", body: h`<div class="body"><section>${wait.length ? paged("requests", wait, PAGE_ROWS, rows => h`<ul class="reqs">${rows.map(s => h`<li>
      <div><a href="#/student/${s.id}"><strong>${s.name}</strong></a><small>${person(s)}</small><small>${longDate(s.date)}، ${ltr(s.phone)}</small>${s.guardian && h`<small>ولي الأمر: ${s.guardian}</small>`}${s.note && h`<small>${s.note}</small>`}</div>
      <div><label class="label" for="j${s.id}">الحلقة</label><select id="j${s.id}" data-join="${s.id}"><option value="">تحديد الحلقة لاحقًا</option>${circleOptions(s)}</select><p class="warn" id="w${s.id}" role="status"></p></div>
      <div class="acts">${decide(s)}</div></li>`)}</ul>`) : h`<p class="note">لا توجد طلبات جديدة.</p>`}</section>
    ${no.length > 0 && h`<section><h2>طلبات مرفوضة</h2>${paged("rejected", no, PAGE_ROWS, rows => h`<ul class="plain">${rows.map(s => h`<li>${line("#/student/" + s.id, s.name, person(s), btn("reopen", s.id, "إعادة النظر"))}</li>`)}</ul>`)}</section>`}</div>` }) };
}, "طلبات التسجيل");

/* ---- students ---- */
let current = null;
const waiting = () => { const list = byStatus("pending"); return h`<h2>بانتظار موافقتك</h2><ul>${list.length ? list.map(s => h`<li><button type="button" class="name" data-act="show" data-id="${s.id}">${s.name}</button><p>${person(s)}</p><p>حلقات مناسبة: ${suitable(s).map(c => c.name).join("، ") || "لا توجد"}</p><div class="acts">${decide(s)}</div></li>`) : h`<li><p>لا توجد طلبات جديدة.</p></li>`}</ul>`; };
const peek = s => h`<button type="button" class="btn back" data-act="back">إغلاق</button><h2>${s.name}</h2><a class="more" href="#/student/${s.id}">فتح صفحة الطالب</a><dl><dt>الحالة</dt><dd>${st(s.status, STATUS[s.status])}</dd><dt>الجنس والعمر والمستوى</dt><dd>${person(s)}</dd><dt>الهاتف</dt><dd>${ltr(s.phone)}</dd>${s.guardian && h`<dt>ولي الأمر</dt><dd>${s.guardian}</dd>`}
  ${s.circles.length ? h`<dt>الحلقات</dt>${s.circles.map(circleBy).map(c => h`<dd>${c.name}<br><small>${schedule(c)}</small></dd>`)}` : h`<dt>حلقات مناسبة</dt><dd>${suitable(s).map(c => c.name).join("، ") || "لا توجد"}</dd>`}</dl>${s.status === "pending" && h`<div class="acts">${decide(s)}</div>`}`;
const filterBy = {
  gender: { key: "gender", label: "الجنس", options: Object.entries(GENDERS), test: (r, v) => r.gender === v },
  level: { key: "level", label: "المستوى", options: pairs(LEVELS), test: (r, v) => r.level === v },
};
route("#/students", 1, "admin", () => ({ title: "الطلاب", kind: "list", html: listView({
  id: "students", title: "الطلاب", hint: "ابحث بالاسم أو رقم الهاتف", rows: () => db.students, search: s => s.name + s.phone, sort: { key: "date", dir: -1 }, counts: "status",
  action: h`<a class="btn primary" href="#/students/new">إضافة طالب</a>`, bulk: { act: "bulkApprove", text: "قبول المحدد" },
  selected: s => s.id === current, panel: () => current && studentBy(current) ? peek(studentBy(current)) : waiting(),
  filters: [{ key: "status", label: "الحالة", options: Object.entries(STATUS), test: (r, v) => r.status === v },
    { key: "circle", label: "الحلقة", options: db.circles.map(c => [c.id, c.name]), test: (r, v) => r.circles.includes(v) }, filterBy.level, filterBy.gender],
  cols: [
    { key: "name", label: "الاسم", sort: s => s.name, cell: s => h`<button type="button" class="name" data-act="show" data-id="${s.id}">${s.name}</button>` },
    { key: "gender", label: "الجنس", sort: s => s.gender, cell: s => GENDER[s.gender] },
    { key: "age", label: "العمر", sort: s => ageOf(s.birth), cell: s => ageOf(s.birth) },
    { key: "level", label: "المستوى", sort: s => LEVELS.indexOf(s.level), cell: s => s.level },
    { key: "circle", label: "الحلقة", sort: s => val(circleText(s)), cell: circleText },
    { key: "status", label: "الحالة", sort: s => STATUS[s.status], cell: s => st(s.status, STATUS[s.status]) },
    { key: "phone", label: "الهاتف", cell: s => ltr(s.phone), cls: "muted" },
    { key: "date", label: "التسجيل", sort: s => s.date, cls: "muted date", cell: s => s.date.replaceAll("-", "/") },
  ] }) }), "قائمة الطلاب");

route("#/student/:id", 1, "admin", id => {
  const s = studentBy(id); if (!s) return missing("#/students");
  const p = progress(s), closed = ["pending", "rejected", "stopped"].includes(s.status), choices = circleOptions(s);
  return { title: s.name, kind: "student", html: page({ crumb: ["#/students", "الطلاب"], title: s.name, sub: h`${person(s)}، ${st(s.status, STATUS[s.status])}`,
    actions: s.status === "pending" ? decide(s) : s.status === "rejected" ? btn("reopen", s.id, "إعادة النظر") : s.status === "stopped" ? btn("resume", s.id, "إعادة الطالب", "primary") : h`<a class="btn" href="#/student/${s.id}/edit">تعديل البيانات</a>`,
    body: h`<section class="s-circles"><h2>الحلقات</h2>${s.circles.length ? paged("circles-of-" + s.id, s.circles.map(circleBy), PAGE_HOME, rows => grid(["الحلقة", "المعلم", "الموعد", "النوع", ""], rows.map(c => [h`<a href="#/circle/${c.id}"><strong>${c.name}</strong></a>`, teacherBy(c.teacher).name, h`${c.days.join("، ")}<small>الساعة ${clock(c.from)}</small>`, c.type, h`<button type="button" class="link" data-act="leave" data-id="${s.id}|${c.id}" aria-label="إزالة من ${c.name}">إزالة</button>`])))
        : h`<p class="note">${s.status === "pending" ? "يمكن الإضافة إلى حلقة بعد قبول الطلب." : s.status === "stopped" ? "الطالب متوقف، لذلك خرج من حلقاته." : s.status === "rejected" ? "تم رفض هذا الطلب." : "لم تتم الإضافة إلى أي حلقة بعد."}</p>`}
      ${!closed && choices.length > 0 && h`<form class="join" data-student="${s.id}"><label for="pick">إضافة إلى حلقة</label><select id="pick" data-join="${s.id}" required><option value="">اختر الحلقة</option>${choices}</select><button class="btn">إضافة</button><p class="warn" id="w${s.id}" role="status"></p></form>`}</section>${nextWork(s)}${p.log()}
      <section class="s-log"><h2>سجل الحالة</h2><ul class="plain">${[...s.log].reverse().map(x => h`<li><div><strong>${STATUS[x.status]}</strong>${x.reason && h`<small>${x.reason}</small>`}</div><span class="muted">${longDate(x.on)}</span></li>`)}</ul></section>
      ${(!closed || canDelete(s)) && h`<section class="s-end"><details><summary>${closed ? "حذف الطالب" : "إيقاف الطالب أو حذفه"}</summary>
        ${!closed && h`<p class="note">عند الإيقاف يخرج الطالب من حلقاته ولا تُحسب عليه رسوم جديدة. تبقى حصصه ومدفوعاته محفوظة، ويمكن إعادته لاحقًا.</p><div class="join"><label for="why">السبب (اختياري)</label><input id="why" maxlength="120" autocomplete="off">${btn("stop", s.id, "إيقاف الطالب")}</div>`}
        ${canDelete(s) ? h`<p class="note">الحذف للتسجيلات الخاطئة فقط. ليس لهذا الطالب حصص أو مدفوعات، لذلك يمكن حذفه.</p><div class="acts">${btn("remove", s.id, "حذف نهائي", "danger")}</div>` : h`<p class="note">لا يمكن حذف هذا الطالب لأن له حصصًا أو مدفوعات مسجلة.</p>`}</details></section>`}`,
    side: h`<section class="s-info"><h2>البيانات</h2><dl class="pair">${s.guardian && h`<div><dt>ولي الأمر</dt><dd>${s.guardian}</dd></div>`}<div><dt>الهاتف</dt><dd>${ltr(s.phone)}</dd></div><div><dt>تاريخ الميلاد</dt><dd>${longDate(s.birth)}</dd></div><div><dt>تاريخ التسجيل</dt><dd>${longDate(s.date)}</dd></div></dl>${s.note && h`<p class="note">${s.note}</p>`}</section>
      ${(!closed || feeMonths(s).length > 0) && h`<section class="s-fee"><h2>الرسوم الشهرية</h2><p class="amount">${s.free ? "مجاني" : s.fee ?? "لم تُحدد"}</p>${!s.free && s.fee == null && h`<p><a class="more" href="#/student/${s.id}/edit">تحديد الرسوم</a></p>`}
      <ul class="plain">${feeMonths(s).map(m => { const f = feeState(s, m), key = `${s.id}|${m}`; return h`<li><span>${monthName(m)}</span><span class="end">${st(f.key, f.text)}${["late", "due"].includes(f.key) && btn("pay", key, "تسجيل الدفع")}</span></li>`; })}</ul></section>`}${historyOf(s).length > 0 && p.summary}` }) };
}, "صفحة الطالب");

const studentForm = s => ({ values: s || { level: "" }, submit: s ? "حفظ التعديلات" : "إضافة الطالب", cancel: s ? "#/student/" + s.id : "#/students",
  groups: [{ title: "بيانات الطالب", fields: personFields([levelField]) }, { title: "التواصل", fields: contactFields },
    { title: "الرسوم الشهرية", fields: [{ name: "free", label: "نوع الاشتراك", type: "check", text: "طالب مجاني، لا يدفع رسومًا" }, { name: "fee", label: "المبلغ الشهري", type: "number", cls: "short", attrs: 'min="1" max="100000" inputmode="numeric"', when: v => !v.free }] }],
  save: v => { const data = { ...v, guardian: minor(v) ? v.guardian : "", fee: v.free ? s?.fee ?? null : v.fee }, id = s?.id ?? db.seq + 1;
    commit(s ? "تم حفظ التعديلات" : `تمت إضافة ${v.name}. الخطوة التالية: الإضافة إلى حلقة`, () => s ? Object.assign(s, data) : db.students.push({ id: ++db.seq, note: "", ...data, status: "nocircle", circles: [], date: TODAY, log: [{ on: TODAY, status: "nocircle", reason: "أضافته الإدارة" }] }), "#/student/" + id); } });
route("#/students/new", 1, "admin", () => ({ title: "إضافة طالب", form: true, html: page({ crumb: ["#/students", "الطلاب"], title: "إضافة طالب", body: formView(studentForm()) }) }), "إضافة طالب");
route("#/student/:id/edit", 1, "admin", id => { const s = studentBy(id); if (!s) return missing("#/students");
  const F = studentForm(s); F.warn = v => v.gender && s.circles.length && v.gender !== s.gender ? "تغيير الجنس لا يناسب الحلقات الحالية لهذا الطالب. راجع حلقاته بعد الحفظ." : "";
  return { title: "تعديل بيانات الطالب", form: true, html: page({ crumb: ["#/student/" + id, s.name], title: "تعديل بيانات الطالب", body: formView(F) }) }; }, "تعديل بيانات الطالب");

/* ---- teachers ---- */
route("#/teachers", 1, "admin", () => ({ title: "المعلمون", kind: "list", html: listView({
  id: "teachers", title: "المعلمون", hint: "ابحث بالاسم أو رقم الهاتف", rows: () => db.teachers, search: t => t.name + t.phone, sort: { key: "name", dir: 1 }, filters: [filterBy.gender],
  action: h`<a class="btn primary" href="#/teachers/new">إضافة معلم</a>`,
  cols: [{ key: "name", label: "المعلم", sort: t => t.name, cell: t => h`<a class="name" href="#/teacher/${t.id}">${t.name}</a>` }, { key: "gender", label: "الجنس", sort: t => t.gender, cell: t => GENDER[t.gender] },
    { key: "circles", label: "الحلقات", sort: t => circlesOf(t).length, cell: t => circlesOf(t).map(c => c.name).join("، ") || h`<span class="muted">بدون حلقات</span>` },
    { key: "count", label: "عدد الطلاب", sort: t => studentsOf(t).length, cell: t => studentsOf(t).length }, { key: "phone", label: "الهاتف", cell: t => ltr(t.phone), cls: "muted" }, { key: "cost", label: "تكلفة " + monthName(PAY_MONTHS[1]), sort: t => owed(t, PAY_MONTHS[1]).total, cell: t => owed(t, PAY_MONTHS[1]).total }, { key: "left", label: "المتبقي له", sort: t => debt(t), cell: t => debt(t) ? st("late", debt(t)) : h`<span class="muted">0</span>` }] }) }), "قائمة المعلمين");
const debt = t => PAY_MONTHS.reduce((n, m) => n + owed(t, m).left, 0);
const studentsOf = t => db.students.filter(s => s.circles.some(c => circleBy(c).teacher === t.id));
const circleGrid = (list, base, open) => grid(["الحلقة", "الموعد", "الطلاب", "الفئة", ...(open ? [""] : [])], list.map(c => [h`<a href="${base}${c.id}"><strong>${c.name}</strong></a>`, h`${c.days.join("، ")}<small>الساعة ${clock(c.from)}</small>`, `${members(c).length} من ${c.cap}`, `${GENDERS[c.gender]}، من ${c.min} إلى ${c.max} سنة`, ...(open ? [h`<a class="btn" href="${base}${c.id}">${open}</a>`] : [])]));
// Also used on the teacher's own money page.
const costTable = (o, m, to) => h`${o.rows.length ? h`<div class="scroll"><table><thead><tr><th scope="col">الحلقة</th><th scope="col">طريقة الحساب</th><th scope="col">التكلفة</th></tr></thead><tbody>${o.rows.map(r => h`<tr><td><a href="${to}${r.circle}"><strong>${circleBy(r.circle)?.name}</strong></a></td><td>${costText(r)}</td><td>${r.amount}</td></tr>`)}</tbody>
        <tfoot><tr><th scope="row" colspan="2">الإجمالي${m === THIS_MONTH && " حتى الآن"}</th><td>${o.total}</td></tr><tr><th scope="row" colspan="2">المدفوع</th><td>${o.paid}</td></tr><tr class="left"><th scope="row" colspan="2">المتبقي</th><td>${o.left ? st("late", o.left) : 0}</td></tr></tfoot></table></div>` : h`<p class="note">لا توجد مستحقات في ${monthName(m)}.</p>`}
        ${o.over > 0 && h`<p class="warn">المدفوع أكثر من المستحق بمقدار ${o.over}.</p>`}`;
const monthBox = (o, m) => h`<section><h2>${monthName(m)}</h2><p class="amount">${o.key === "none" ? "0" : o.total}</p><p>${st(o.key === "part" ? "due" : o.key, o.text)}</p></section>`;
route("#/teacher/:id", 1, "admin", id => {
  const t = teacherBy(id); if (!t) return missing("#/teachers"); const m = month.salaries, o = owed(t, m), list = circlesOf(t), gaps = list.flatMap(c => unrecorded(c).filter(d => d < TODAY).map(d => ({ c, d })));
  return { title: t.name, html: page({ crumb: ["#/teachers", "المعلمون"], title: t.name, sub: `${GENDER[t.gender]}، ${ltrText(t.phone)}`, actions: h`<a class="btn" href="#/teacher/${t.id}/edit">تعديل البيانات</a>`,
    body: h`<section class="money"><div class="bar-head"><h2>التكلفة والمدفوعات</h2>${monthPick("salaries")}</div>${costTable(o, m, "#/circle/")}</section>
      <section><h2>الحلقات</h2>${list.length ? circleGrid(list, "#/circle/") : h`<p class="note">لا توجد حلقات لهذا المعلم بعد.</p>`}</section>
      ${gaps.length > 0 && h`<section><h2>حصص لم تُسجل</h2>${paged("gaps-" + t.id, gaps, PAGE_CIRCLE, rows => rowsOrNote(rows, ({ c, d }) => line("#/circle/" + c.id, c.name, longDate(d)), ""))}</section>`}`,
    side: h`${monthBox(o, m)}
      <section><h2>الدفعات</h2>${rowsOrNote(o.payments, p => h`<div><strong>${p.amount}</strong><small>${longDate(p.on)}</small></div><button type="button" class="link" data-act="unpayout" data-id="${p.id}" aria-label="حذف دفعة ${p.amount}">حذف</button>`, "لم تُسجل دفعات لهذا الشهر.")}
      ${o.left > 0 && h`<form class="payform" data-teacher="${t.id}" novalidate><div class="field"><label for="pa">مبلغ الدفعة</label><input id="pa" type="number" min="1" max="${o.left}" value="${o.left}" inputmode="numeric"></div><div class="field"><label for="po">تاريخ الدفع</label><input id="po" type="date" max="${TODAY}" value="${TODAY}"></div><p class="err" id="pe" role="alert"></p><button class="btn primary">تسجيل الدفعة</button></form>`}</section>` }) };
}, "صفحة المعلم");
const ltrText = t => `\u2066${t}\u2069`;
const teacherForm = t => ({ values: t || {}, submit: t ? "حفظ التعديلات" : "إضافة المعلم", cancel: t ? "#/teacher/" + t.id : "#/teachers",
  groups: [{ title: "بيانات المعلم", fields: [personFields([])[0], personFields([])[1], contactFields[0]] }],
  save: v => { const id = t?.id ?? "t" + (db.seq + 1); commit(t ? "تم حفظ التعديلات" : `تمت إضافة ${v.name}`, () => t ? Object.assign(t, v) : (db.seq++, db.teachers.push({ id, since: TODAY, ...v })), "#/teacher/" + id); } });
route("#/teachers/new", 1, "admin", () => ({ title: "إضافة معلم", form: true, html: page({ crumb: ["#/teachers", "المعلمون"], title: "إضافة معلم", body: formView(teacherForm()) }) }), "إضافة معلم");
route("#/teacher/:id/edit", 1, "admin", id => { const t = teacherBy(id); return t ? { title: "تعديل بيانات المعلم", form: true, html: page({ crumb: ["#/teacher/" + id, t.name], title: "تعديل بيانات المعلم", body: formView(teacherForm(t)) }) } : missing("#/teachers"); }, "تعديل بيانات المعلم");

/* ---- circles ---- */
route("#/circles", 1, "admin", () => ({ title: "الحلقات", kind: "list", html: listView({
  id: "circles", title: "الحلقات", hint: "ابحث باسم الحلقة أو المعلم", rows: () => db.circles, search: c => c.name + teacherBy(c.teacher).name, sort: { key: "name", dir: 1 },
  action: h`<a class="btn primary" href="#/circles/new">إضافة حلقة</a>`,
  filters: [filterBy.gender, filterBy.level, { key: "type", label: "النوع", options: pairs(TYPES), test: (c, v) => c.type === v }],
  cols: [{ key: "name", label: "الحلقة", sort: c => c.name, cell: c => h`<a class="name" href="#/circle/${c.id}">${c.name}</a>` },
    { key: "teacher", label: "المعلم", sort: c => teacherBy(c.teacher).name, cell: c => teacherBy(c.teacher).name },
    { key: "gender", label: "الفئة", sort: c => c.gender + c.min, cell: c => `${GENDERS[c.gender]}، ${c.min} إلى ${c.max} سنة` }, { key: "level", label: "المستوى", sort: c => LEVELS.indexOf(c.level), cell: c => c.level }, { key: "type", label: "النوع", sort: c => c.type, cell: c => c.type },
    { key: "when", label: "الموعد", cell: c => h`${c.days.join("، ")}، ${clock(c.from)}` },
    { key: "seats", label: "الطلاب", sort: c => members(c).length / c.cap, cell: c => places(c) < 1 ? st("late", `${members(c).length} من ${c.cap}، مكتملة`) : `${members(c).length} من ${c.cap}` },
    { key: "cost", label: "التكلفة", sort: c => c.rate, cell: c => h`${c.rate}<small>${c.basis === "month" ? "شهريًا" : BASIS[c.basis]}</small>` }] }) }), "قائمة الحلقات");
const leftText = x => `لم يكتمل التسجيل، المتبقي: ${leftIn(x).length}`;
const sessionGrid = (c, to) => { const list = db.sessions.filter(x => x.circle === c.id).sort((a, b) => b.date.localeCompare(a.date));
  return list.length ? paged("sessions-" + c.id, list, PAGE_CIRCLE, rows => grid(["التاريخ", "الحضور", ""], rows.map(x => { const r = Object.values(x.rows); return [h`${day(x.date)} ${longDate(x.date)}${leftIn(x).length > 0 && h`<small>${leftText(x)}</small>`}`, `${r.filter(y => y.att === "present").length} من ${r.length}`, h`<a href="${to}${c.id}/${x.date}">فتح</a>`]; }))) : h`<p class="note">لا توجد حصص مسجلة بعد.</p>`; };
const circleInfo = c => h`<section><h2>بيانات الحلقة</h2><dl class="pair"><div><dt>الأيام</dt><dd>${c.days.join("، ")}</dd></div><div><dt>الوقت</dt><dd>${clock(c.from)} إلى ${clock(c.to)}</dd></div><div><dt>النوع</dt><dd>${c.type}</dd></div><div><dt>المستوى</dt><dd>${c.level}</dd></div><div><dt>الفئة</dt><dd>${GENDERS[c.gender]}، ${c.min} إلى ${c.max} سنة</dd></div><div><dt>الأماكن المتاحة</dt><dd>${Math.max(0, places(c))} من ${c.cap}</dd></div></dl><p class="acts"><button type="button" class="btn" data-act="link">فتح رابط الحصة</button></p></section>`;
const costBox = c => h`<section><h2>تكلفة الحلقة</h2><dl class="pair"><div><dt>طريقة الحساب</dt><dd>${BASIS[c.basis]}</dd></div><div><dt>${c.basis === "month" ? "المبلغ الشهري" : "المبلغ " + BASIS[c.basis]}</dt><dd>${c.rate}</dd></div>${PAY_MONTHS.slice(0, 2).map(m => [m, costsIn(m).find(r => r.circle === c.id)]).filter(x => x[1]).map(([m, r]) => h`<div><dt>${monthName(m)}</dt><dd>${r.amount}</dd></div>`)}</dl></section>`;
acts.link = () => toast("رابط الحصة تجريبي في هذا النموذج");
route("#/circle/:id", 1, "admin", id => {
  const c = circleBy(id); if (!c) return missing("#/circles"); const fit = byStatus("nocircle").filter(s => s.gender === c.gender && fitsAge(s, c));
  return { title: c.name, html: page({ crumb: ["#/circles", "الحلقات"], title: c.name, sub: h`المعلم: <a href="#/teacher/${c.teacher}">${teacherBy(c.teacher).name}</a>`, actions: h`<a class="btn" href="#/circle/${c.id}/edit">تعديل الحلقة</a>`,
    body: h`<section><h2>الطلاب وتقدمهم في هذه الحلقة</h2>${circleProgress(c, s => "#/student/" + s.id, s => h`<button type="button" class="link" data-act="leave" data-id="${s.id}|${c.id}" aria-label="إزالة ${s.name}">إزالة</button>`)}</section><section><h2>الحصص المسجلة</h2>${sessionGrid(c, "#/session/")}</section>`,
    side: h`${circleInfo(c)}${costBox(c)}<section><h2>طلاب يناسبون الحلقة</h2>${places(c) < 1 ? h`<p class="note">الحلقة مكتملة.</p>` : paged("fit-" + c.id, fit, PAGE_CIRCLE, rows => rowsOrNote(rows, s => line("#/student/" + s.id, s.name, person(s), btn("joinHere", `${s.id}|${c.id}`, "إضافة")), "لا يوجد طلاب بدون حلقة يناسبون هذه الحلقة."))}</section>` }) };
}, "صفحة الحلقة");
acts.joinHere = key => { const [sid, cid] = key.split("|"), s = studentBy(sid), c = circleBy(cid); commit(`تمت إضافة ${s.name} إلى ${c.name}`, () => join(s, c)); };
const num = (name, label, req, max) => ({ name, label, req, type: "number", cls: "short", attrs: `min="${name === "cap" ? 1 : 3}" max="${max}" inputmode="numeric"` });
const circleForm = c => ({ values: c || {}, submit: c ? "حفظ التعديلات" : "حفظ الحلقة", cancel: c ? "#/circle/" + c.id : "#/circles",
  groups: [{ title: "الحلقة", fields: [{ name: "name", label: "اسم الحلقة", req: "اكتب اسم الحلقة", cls: "wide", attrs: 'autocomplete="off" maxlength="60"' }, { name: "teacher", label: "المعلم", type: "select", options: db.teachers.map(t => [t.id, t.name]), req: "اختر المعلم" }, { name: "type", label: "النوع", type: "select", options: pairs(TYPES), req: "اختر النوع" }, levelField] },
    { title: "الطلاب", fields: [{ name: "gender", label: "الجنس", type: "radio", options: Object.entries(GENDERS), req: "اختر الجنس", check: v => c && v !== c.gender && members(c).length ? "لا يمكن تغيير الجنس وفي الحلقة طلاب" : "" }, num("min", "أقل عمر", "اكتب أقل عمر", 99), { ...num("max", "أكبر عمر", "اكتب أكبر عمر", 99), check: (x, v) => v.min && x < v.min ? "يجب ألا يقل عن أقل عمر" : "" }, { ...num("cap", "الحد الأقصى للطلاب", "اكتب الحد الأقصى", 200), check: x => c && x < members(c).length ? `في الحلقة الآن ${members(c).length}` : "" }] },
    { title: "الموعد", fields: [{ name: "days", label: "الأيام", type: "days", options: pairs(DAYS), req: "اختر يومًا واحدًا على الأقل", cls: "wide" }, { name: "from", label: "من الساعة", type: "time", req: "حدد وقت البداية", cls: "short" }, { name: "to", label: "إلى الساعة", type: "time", req: "حدد وقت النهاية", cls: "short", check: (x, v) => v.from && x <= v.from ? "يجب أن يكون بعد وقت البداية" : "" }, { name: "link", label: "رابط الحصة", type: "url", req: "أضف رابط الحصة", cls: "wide", check: okUrl, attrs: 'dir="ltr" placeholder="https://"' }] },
    { title: "التكلفة", fields: [{ name: "basis", label: "طريقة الحساب", type: "select", options: Object.entries(BASIS), req: "اختر طريقة الحساب" }, { name: "rate", label: "المبلغ", type: "number", req: "اكتب المبلغ", attrs: 'min="0" max="1000000" inputmode="numeric"' }] }],
  warn: v => { if (!v.teacher || !v.from || !v.to) return ""; const k = db.circles.find(x => x.teacher === v.teacher && clash(x, { id: c?.id ?? "new", ...v })); return k ? `هذا الموعد يتعارض مع ${k.name} عند المعلم نفسه.` : ""; },
  side: v => { const ready = v.gender && v.min && v.max && v.min <= v.max; return h`<section><h2>طلاب بدون حلقة</h2>${!ready ? h`<p class="note">حدد الجنس والعمر لعرض الطلاب المناسبين.</p>` : rowsOrNote(byStatus("nocircle").filter(s => s.gender === v.gender && fitsAge(s, v)), s => h`<div><strong>${s.name}</strong><small>${person(s)}</small></div>`, "لا يوجد طلاب بدون حلقة بهذه المواصفات.")}</section>`; },
  save: v => { const id = c?.id ?? "c" + (db.seq + 1); commit(c ? "تم حفظ التعديلات" : `تمت إضافة ${v.name}`, () => c ? Object.assign(c, v) : (db.seq++, db.circles.push({ id, start: TODAY, ...v })), "#/circle/" + id); } });
// A recorded session, to read only. Changes are the teacher's.
route("#/session/:id/:date", 1, "admin", (id, date) => {
  const c = circleBy(id), x = c && sessionOf(id, date); if (!x) return missing("#/circles");
  const list = Object.entries(x.rows).map(([k, r]) => ({ s: studentBy(k), r })).filter(y => y.s);
  return { title: "تفاصيل الحصة", html: page({ crumb: ["#/circle/" + id, c.name], title: "تفاصيل الحصة", sub: `${day(date)} ${longDate(date)}${leftIn(x).length ? "، " + leftText(x) : ""}`, body: h`<div class="body"><section>${grid(["الطالب", "الحضور", "المطلوب", "ما حفظه", "المراجعة", "التقييم", "المطلوب للحصة القادمة"], list.map(({ s, r }) => [h`<a href="#/student/${s.id}"><strong>${s.name}</strong></a>`, r.att === "present" ? ATT.present : st("nocircle", ATT[r.att]), portion(r.due), gotOf(r), wrapped(review(r.rev)), gradeOf(r.grade, r.note), r.att === "present" && workOf({ due: r.next, rev: r.nextRev })]))}</section></div>` }) };
}, "تفاصيل الحصة");
route("#/circles/new", 1, "admin", () => ({ title: "إضافة حلقة", form: true, html: page({ crumb: ["#/circles", "الحلقات"], title: "إضافة حلقة", body: formView(circleForm()), side: " " }) }), "إضافة حلقة");
route("#/circle/:id/edit", 1, "admin", id => { const c = circleBy(id); return c ? { title: "تعديل الحلقة", form: true, html: page({ crumb: ["#/circle/" + id, c.name], title: "تعديل الحلقة", body: formView(circleForm(c)), side: " " }) } : missing("#/circles"); }, "تعديل الحلقة");

/* ---- fees and teacher payments ---- */
const month = { fees: THIS_MONTH, salaries: THIS_MONTH, mine: THIS_MONTH };
const monthPick = which => h`<select data-month="${which}" aria-label="الشهر">${PAY_MONTHS.map(m => option(m, monthName(m), month[which]))}</select>`;
const totals = (title, items) => h`<h2>${title}</h2><dl class="pair">${items.map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
const feeTotals = () => { const list = db.students.filter(s => feeMonths(s).includes(month.fees)).map(s => feeState(s, month.fees)), sum = k => list.filter(f => k.includes(f.key)).reduce((n, f) => n + f.amount, 0);
  return totals(monthName(month.fees), [["المطلوب", sum(["paid", "late", "due"])], ["المدفوع", sum(["paid"])], ["المتبقي", sum(["late", "due"])], ["طلاب مجانيون", list.filter(f => f.key === "free").length], ["لم تُحدد رسومهم", list.filter(f => f.key === "unset").length]]); };
route("#/fees", 2, "admin", () => ({ title: "الرسوم الشهرية", kind: "list", html: listView({
  id: "fees", title: "الرسوم الشهرية", hint: "ابحث باسم الطالب أو الهاتف", rows: () => db.students.filter(s => feeMonths(s).includes(month.fees)), search: s => s.name + s.phone, sort: { key: "state", dir: -1 }, counts: "state",
  extra: () => monthPick("fees"), panel: feeTotals,
  filters: [{ key: "state", label: "الحالة", options: [["open", "لم يُدفع"], ["paid", "مدفوع"], ["free", "مجاني"]], test: (s, v) => { const k = feeState(s, month.fees).key; return v === "open" ? ["late", "due", "unset"].includes(k) : k === v; } }],
  cols: [{ key: "name", label: "الطالب", sort: s => s.name, cell: s => h`<a class="name" href="#/student/${s.id}">${s.name}</a>${s.status === "stopped" && h` ${st("stopped", "متوقف")}`}` }, { key: "phone", label: "الهاتف", cell: s => ltr(s.phone), cls: "muted" },
    { key: "amount", label: "المبلغ", sort: s => feeState(s, month.fees).amount, cell: s => feeState(s, month.fees).amount || "" }, { key: "state", label: "الحالة", sort: s => ["free", "paid", "unset", "due", "late"].indexOf(feeState(s, month.fees).key), cell: s => { const f = feeState(s, month.fees); return st(f.key, f.text); } },
    { key: "on", label: "تاريخ الدفع", sort: s => db.fees[`${s.id}|${month.fees}`]?.on || "", cls: "muted", cell: s => { const p = db.fees[`${s.id}|${month.fees}`]; return p && longDate(p.on); } },
    { key: "act", label: "", cell: s => { const k = feeState(s, month.fees).key, key = `${s.id}|${month.fees}`; return k === "paid" ? h`<button type="button" class="link" data-act="unpay" data-id="${key}">إلغاء</button>` : k === "unset" ? h`<a class="btn" href="#/student/${s.id}/edit">تحديد الرسوم</a>` : k !== "free" && btn("pay", key, "تسجيل الدفع"); } }] }) }), "الرسوم الشهرية للطلاب");
const dueTeachers = () => db.teachers.filter(t => t.since.slice(0, 7) <= month.salaries), dues = t => owed(t, month.salaries);
const payTotals = () => { const sum = k => dueTeachers().reduce((n, t) => n + dues(t)[k], 0); return totals(monthName(month.salaries), [["إجمالي التكلفة", sum("total")], ["المدفوع", sum("paid")], ["المتبقي", sum("left")]]); };
route("#/salaries", 2, "admin", () => ({ title: "مستحقات المعلمين", kind: "list", html: listView({
  id: "salaries", title: "مستحقات المعلمين", hint: "ابحث باسم المعلم", rows: dueTeachers, search: t => t.name, sort: { key: "left", dir: -1 }, counts: "state",
  extra: () => monthPick("salaries"), panel: payTotals,
  filters: [{ key: "state", label: "الحالة", options: [["open", "لم يكتمل دفعه"], ["paid", "مدفوع"]], test: (t, v) => v === "paid" ? dues(t).key === "paid" : dues(t).left > 0 }],
  cols: [{ key: "name", label: "المعلم", sort: t => t.name, cell: t => h`<a class="name" href="#/teacher/${t.id}">${t.name}</a>` }, { key: "circles", label: "الحلقات", sort: t => dues(t).rows.length, cell: t => dues(t).rows.length },
    { key: "total", label: "التكلفة", sort: t => dues(t).total, cell: t => dues(t).total }, { key: "paid", label: "المدفوع", sort: t => dues(t).paid, cell: t => dues(t).paid }, { key: "left", label: "المتبقي", sort: t => dues(t).left, cell: t => dues(t).left },
    { key: "state", label: "الحالة", sort: t => dues(t).text, cell: t => { const o = dues(t); return st(o.key === "part" ? "due" : o.key, o.text); } }, { key: "on", label: "آخر دفعة", sort: t => dues(t).last, cls: "muted date", cell: t => dues(t).last && longDate(dues(t).last) },
    { key: "act", label: "", cell: t => h`<div class="acts">${dues(t).left > 0 && btn("payRest", t.id, "دفع المتبقي")}<a class="btn" href="#/teacher/${t.id}">التفاصيل</a></div>` }] }) }), "مستحقات المعلمين");
