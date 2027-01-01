// Version 4: what a student sees.
const self = () => studentBy(me.student);
route("#/s/home", 4, "student", () => {
  const s = self(), list = s.circles.map(circleBy), next = list.map(c => ({ c, d: nextDate(c) })).sort((a, b) => (a.d + a.c.from).localeCompare(b.d + b.c.from)), last = historyOf(s)[0], p = progress(s, undefined, true), due = feeMonths(s).filter(m => ["late", "due"].includes(feeState(s, m).key));
  return { title: "الرئيسية", html: page({ title: `أهلًا ${s.name.split(" ")[0]}`, sub: `${day(TODAY)} ${longDate(TODAY)}`,
    body: h`<section><h2>الحصة القادمة</h2>${next[0] ? h`<div class="next"><div><strong>${next[0].c.name}</strong><p>${next[0].d === TODAY ? "اليوم" : day(next[0].d) + " " + longDate(next[0].d)}، الساعة ${clock(next[0].c.from)}</p><small>المعلم: ${teacherBy(next[0].c.teacher).name}</small></div>${btn("link", "", "دخول الحصة", "primary")}</div>` : h`<p class="note">لم تُضف إلى حلقة بعد. ستتواصل معك الإدارة عند تحديد الحلقة.</p>`}</section>
      ${nextWork(s)}
      ${last && h`<section><h2>آخر حصة</h2><dl class="pair">${[["الحلقة", circleBy(last.circle)?.name], ["التاريخ", longDate(last.date)], ["الحضور", ATT[last.att]], ["المطلوب", portion(last.due)], ["ما حفظه", last.done === "none" ? DONE.none : portion(last.new)], ["المراجعة", review(last.rev)], ["التقييم", last.grade], ["ملاحظة المعلم", last.note]].filter(x => x[1]).map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></section>`}
      ${list.length > 0 && h`<section><h2>حلقاتي</h2>${paged("my-circles-" + s.id, list, PAGE_HOME, rows => grid(["الحلقة", "المعلم", "الموعد", "النوع"], rows.map(c => [h`<strong>${c.name}</strong>`, teacherBy(c.teacher).name, h`${c.days.join("، ")}<small>الساعة ${clock(c.from)}</small>`, c.type])))}</section>`}`,
    side: h`${due.length > 0 && h`<section><h2>الرسوم</h2>${rowsOrNote(due, m => h`<span>${monthName(m)}</span><span class="end">${feeState(s, m).amount} ${st(feeState(s, m).key, feeState(s, m).text)}</span>`, "")}</section>`}${p.summary}` }) };
}, "رئيسية الطالب");
route("#/s/progress", 4, "student", () => { const s = self(), p = progress(s), last = lastNew(s);
  return { title: "تقدمي", html: page({ title: "تقدمي", sub: last ? `آخر حفظ: ${portion(last)}` : "لم يُسجل حفظ جديد بعد", body: p.log(), side: p.summary }) }; }, "تقدم الطالب");
route("#/s/fees", 4, "student", () => { const s = self(), list = feeMonths(s);
  return { title: "الرسوم", html: page({ title: "الرسوم الشهرية", sub: s.free ? "اشتراكك مجاني" : "", body: h`<div class="body"><section>${list.length ? grid(["الشهر", "المبلغ", "الحالة", "تاريخ الدفع"], list.map(m => { const f = feeState(s, m), p = db.fees[`${s.id}|${m}`]; return [monthName(m), f.amount || "", st(f.key, f.text), p && longDate(p.on)]; })) : h`<p class="note">لا توجد رسوم حتى الآن.</p>`}</section></div>` }) }; }, "رسوم الطالب");
