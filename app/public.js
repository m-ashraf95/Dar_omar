// Screens without a menu: map of all screens, login, registration.
const SCREENS = { 1: "التسجيل والطلاب والمعلمون والحلقات", 2: "رسوم الطلاب ورواتب المعلمين", 3: "دخول المعلم والمتابعة اليومية", 4: "دخول الطالب وتقدمه" };
const gate = (title, sub, body, cls = "") => h`<div class="gate ${cls}"><div class="gate-brand"><span class="logo" role="img" aria-label="شعار الدار"></span><p>دار عمر بن عبدالعزيز</p>${trail}</div><div class="gate-body"><header><div><h1>${title}</h1>${sub && h`<p class="sub">${sub}</p>`}</div></header>${body}</div></div>`;
const trail = new Raw(`<svg class="trail" width="176" height="12" aria-hidden="true">${Array.from({ length: 11 }, (_, i) => `<circle cx="${168 - i * 15}" cy="6" r="${(4.2 - i * 0.32).toFixed(2)}"/>`).join("")}</svg>`);

function sampleLink(r) {
  return r.path.replace("record/:id/:date", "record/musa/" + TODAY).replace("/student/:id", "/student/8").replace("/teacher/:id", "/teacher/t2").replace("/circle/:id", r.role === "teacher" ? "/circle/musa" : "/circle/ubay");
}
route("#/map", "", "", () => ({ title: "كل الشاشات", html: gate("كل الشاشات", "اختر أي شاشة لفتحها. يمكن تغيير التصميم من الشريط العلوي في أي وقت.",
  h`<div class="map">${Object.entries(SCREENS).map(([v, name]) => h`<section><h2>الإصدار ${v}</h2><p class="note">${name}</p><ul class="plain">${routes.filter(r => r.v == v && r.name).map(r => h`<li><a href="${sampleLink(r)}">${r.name}</a></li>`)}</ul></section>`)}</div>`, "wide") }));

route("#/login", 1, "", () => ({ title: "تسجيل الدخول", html: gate("تسجيل الدخول", "", h`<form class="form" id="login">
  <div class="field"><label for="u">رقم الهاتف</label><input id="u" value="0100 000 0000" readonly dir="ltr"></div>
  <div class="field"><label for="p">كلمة المرور</label><input id="p" value="••••••" readonly autocomplete="off" dir="ltr"></div>
  <div class="field"><label for="who">الدخول كـ (للنموذج فقط)</label><select id="who">
    <option value="admin">مدير</option><option value="moderator">مشرف</option>
    <optgroup label="معلم">${db.teachers.map(t => option("teacher:" + t.id, t.name))}</optgroup>
    <optgroup label="طالب">${db.students.filter(s => ["active", "nocircle"].includes(s.status)).map(s => option("student:" + s.id, s.name))}</optgroup></select></div>
  <div class="acts"><button class="btn primary">دخول</button></div></form>
  <p class="alt">طالب جديد؟ <a href="#/register">سجّل من هنا</a></p>`) }), "تسجيل الدخول");

const personFields = extra => [
  { name: "name", label: "الاسم الكامل", req: "اكتب الاسم الكامل", cls: "wide", attrs: 'autocomplete="off" maxlength="80"', check: v => v.split(/\s+/).length < 2 ? "اكتب الاسم الأول واسم العائلة على الأقل" : "" },
  { name: "gender", label: "الجنس", type: "radio", options: Object.entries(GENDER), req: "اختر الجنس" },
  { name: "birth", label: "تاريخ الميلاد", type: "date", req: "حدد تاريخ الميلاد", attrs: `max="${TODAY}"`, check: v => { const a = ageOf(v); return a < 3 || a > 99 ? "تاريخ الميلاد غير صحيح" : ""; } },
  ...extra];
const minor = v => !!v.birth && ageOf(v.birth) < 18;
const contactFields = [
  { name: "phone", label: "رقم الهاتف", type: "tel", req: "اكتب رقم الهاتف", check: okPhone, attrs: 'dir="ltr" autocomplete="off"' },
  { name: "guardian", label: "اسم ولي الأمر", req: "اكتب اسم ولي الأمر", when: minor, attrs: 'autocomplete="off" maxlength="80"' }];
const levelField = { name: "level", label: "المستوى", type: "select", options: pairs(LEVELS), req: "اختر المستوى" };

route("#/register", 1, "", () => ({ title: "تسجيل طالب جديد", form: true, html: gate("تسجيل طالب جديد", "بعد الإرسال تراجع الإدارة الطلب، ثم تتواصل معك لتحديد الحلقة.", formView({
  submit: "إرسال الطلب", cancel: "#/login",
  groups: [{ title: "بيانات الطالب", fields: personFields([levelField]) },
    { title: "التواصل", fields: [...contactFields, { name: "note", label: "ملاحظات، مثل مقدار الحفظ أو الأوقات المناسبة (اختياري)", type: "textarea", cls: "wide", attrs: 'maxlength="400"' }] }],
  warn: v => minor(v) ? "الطالب أقل من 18 سنة، لذلك اكتب رقم هاتف ولي الأمر." : "",
  save: v => { db.students.push({ id: ++db.seq, name: v.name, gender: v.gender, birth: v.birth, level: v.level, phone: v.phone, guardian: minor(v) ? v.guardian : "", note: v.note, status: "pending", circles: [], date: TODAY, fee: null, free: false }); save(); go("#/registered"); },
})) }), "نموذج تسجيل طالب جديد");
route("#/registered", 1, "", () => ({ title: "تم استلام الطلب", html: gate("تم استلام طلبك", "ستراجع الإدارة الطلب وتتواصل معك على رقم الهاتف الذي كتبته.", h`<p class="acts"><a class="btn" href="#/register">تسجيل طالب آخر</a><a class="btn" href="#/login">صفحة الدخول</a></p>`) }), "تأكيد استلام الطلب");
