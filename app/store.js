// All dummy data and the rules about it. Kept for this browser tab only (sessionStorage); no real data.
const TODAY = "2027-01-01";
const DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const LEVELS = ["مبتدئ", "متوسط", "متقدم"];
const TYPES = ["حفظ", "مراجعة", "تجويد"];
const GRADES = ["ممتاز", "جيد جدًا", "جيد", "يحتاج إعادة"];
const REDO = GRADES[3];
const GENDER = { m: "ذكر", f: "أنثى" };
const GENDERS = { m: "ذكور", f: "إناث" };
const STATUS = { pending: "بانتظار الموافقة", nocircle: "بدون حلقة", active: "ضمن حلقة", stopped: "متوقف", rejected: "طلب مرفوض" };
const BASIS = { month: "مبلغ شهري ثابت", session: "لكل حصة", student: "لكل طالب" };
const ATT = { present: "حاضر", absent: "غائب", excused: "غائب بعذر" };
const SURAHS = "الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبأ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبأ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس".split(",");
const AYAHS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];

/* ---- dates ---- */
const day = iso => DAYS[(new Date(iso + "T00:00Z").getUTCDay() + 1) % 7];
const addDays = (iso, n) => new Date(Date.parse(iso + "T00:00Z") + n * 864e5).toISOString().slice(0, 10);
const longDate = iso => { const [y, m, d] = iso.split("-"); return `${+d} ${MONTHS[m - 1]} ${y}`; };
const monthName = ym => { const [y, m] = ym.split("-"); return `${MONTHS[m - 1]} ${y}`; };
const clock = t => { const [hh, mm] = t.split(":"); return `${hh % 12 || 12}:${mm} ${hh < 12 ? "ص" : "م"}`; };
const ageOf = birth => { const [y, m, d] = birth.split("-"), [Y, M, D] = TODAY.split("-"); return Y - y - (M + D < m + d ? 1 : 0); };
const THIS_MONTH = TODAY.slice(0, 7);
const PAY_MONTHS = ["2027-01", "2026-12", "2026-11", "2026-10"];

/* ---- starting data, built from ../data.js ---- */
function seed() {
  const people = [["محمود السيد", "m"], ["يوسف عبدالحميد", "m"], ["هدى إبراهيم", "f"], ["إيمان فتحي", "f"], ["خالد عبدالسلام", "m"], ...MORE.people];
  const teachers = people.map(([name, gender], i) => ({ id: "t" + (i + 1), name, gender, phone: "0100 000 01" + (i + 11), since: i < 5 ? "2026-09-01" : "2026-12-01" }));
  const pm = (t, add = 0) => { const [hh, mm] = t.split(":"); return `${+hh + 12 + add}:${mm}`; };
  const circles = [...CIRCLES, ...MORE.circles].map(c => ({
    id: c.id, name: c.name, teacher: teachers.find(t => t.name === c.teacher).id, gender: c.gender, min: c.min, max: c.max, days: c.days,
    from: pm(c.time), to: pm(c.time, 1), type: c.type, cap: c.cap, start: { zayd: "2026-11-08", ubay: "2026-11-14" }[c.id] || "2026-12-12", link: "https://meet.example.com/" + c.id,
    level: { zayd: "متوسط", hafsa: "متوسط", aisha: "متقدم" }[c.id] || c.level || "مبتدئ", basis: c.basis, rate: c.rate,
  }));
  const price = { ubay: ["month", 2000], zayd: ["month", 2500], masud: ["session", 250], salama: ["month", 2200], hafsa: ["student", 600], aisha: ["session", 300], musa: ["student", 500] };
  for (const c of circles) if (price[c.id]) [c.basis, c.rate] = price[c.id];
  const students = [...STUDENTS, ...MORE.students].map(s => ({
    id: s.id, name: s.name, gender: s.gender, birth: `${2026 - s.age}-${String(s.id % 12 + 1).padStart(2, "0")}-15`, level: s.level, status: s.status,
    circles: [...s.circles, ...([10, 16, 22].includes(s.id) ? ["musa"] : [])], date: s.date, phone: s.phone,
    guardian: s.age < 18 ? s.guardian : "", fee: s.status === "active" ? s.fee : null, free: s.status === "active" && s.free, note: "",
    log: [{ on: s.date, status: "pending" }, ...(s.status === "pending" ? [] : [{ on: s.date, status: s.status }])],
  }));
  const db = { students, teachers, circles, sessions: [], fees: {}, costs: {}, payouts: [], seq: 100 };

  // Session history: every scheduled day is recorded, except a few left for the teacher to record.
  const skip = ["2026-11-10", "2026-11-24", "2026-12-01", "2026-12-08", "2026-12-22", "2026-12-29"].map(d => "zayd|" + d).concat("masud|2026-12-31"), place = {};
  for (let d = "2026-11-08"; d < TODAY; d = addDays(d, 1)) for (const c of circles) {
    if (d < c.start || !c.days.includes(day(d)) || skip.includes(c.id + "|" + d)) continue;
    const rows = {};
    for (const s of students.filter(s => s.circles.includes(c.id) && s.date <= d)) {
      const p = place[s.id] ??= { n: 0, last: null }, k = ++p.n;
      const roll = (s.id * 7 + k * 3) % 11;
      if (roll === 0) { rows[s.id] = { att: k % 2 ? "absent" : "excused", note: "" }; continue; }
      const back = !p.last ? null : s.level === "مبتدئ" ? [114, p.last[0], 1, AYAHS[p.last[0] - 1]] : [p.last[0], p.last[0], 1, p.last[2]];
      const row = rows[s.id] = { att: "present", grade: (s.id * 3 + k) % 17 === 0 ? REDO : GRADES[[0, 0, 1, 2, 0][(s.id + k) % 5]], rev: back, note: "" };
      if (c.type === "مراجعة") { row.rev = back || [114, 110, 1, AYAHS[109]]; continue; }
      row.due = row.new = portionAfter(p.last, s.level); row.done = "full";
      const [surah, from, to] = row.due;
      if (row.grade !== REDO && s.level !== "مبتدئ" && to - from > 3 && (s.id + k) % 4 === 2) { row.new = [surah, from, from + 2]; row.done = "part"; }
      if (row.grade !== REDO) p.last = row.new;
    }
    db.sessions.push({ circle: c.id, date: d, rows });
  }
  // What was required in one session is what the teacher set at the end of the one before it.
  for (const c of circles) for (const s of students) {
    const rows = db.sessions.filter(x => x.circle === c.id && x.rows[s.id]?.att === "present").map(x => x.rows[s.id]);
    rows.forEach((r, i) => { const n = rows[i + 1]; r.next = n ? n.due : c.type === "مراجعة" ? undefined : nextPortion(r, s.level); r.nextRev = n ? n.rev : r.rev; });
  }
  // New memorization is optional in a revision circle: two of its students were given some last time, the others only revise.
  const lastRevision = db.sessions.filter(x => x.circle === "musa").at(-1).rows;
  lastRevision[8].next = [91, 1, 15]; lastRevision[16].next = [87, 1, 10];
  for (const s of students) if (s.status === "active" && !s.free) for (const m of PAY_MONTHS)
    if (m >= s.date.slice(0, 7) && (m < THIS_MONTH ? !(s.id === 12 || s.id % 29 === 0 || (s.id === 20 && m === "2026-12")) : s.id % 5 === 0)) db.fees[`${s.id}|${m}`] = { amount: s.fee, on: m === THIS_MONTH ? TODAY : s.date > m + "-05" ? s.date : m + "-05" };
  // Past months keep the teacher and price they had then. A null count is read from the recorded sessions.
  for (const m of PAY_MONTHS.slice(1)) db.costs[m] = circles.slice(0, m === "2026-12" ? undefined : CIRCLES.length).map(c => {
    let n = 0; for (let d = m + "-01"; d.startsWith(m); d = addDays(d, 1)) if (c.days.includes(day(d))) n++;
    return { circle: c.id, teacher: c.teacher, basis: c.basis, rate: c.rate, count: c.basis === "month" ? 1 : c.basis === "student" ? students.filter(s => s.circles.includes(c.id)).length : m === "2026-12" ? null : n };
  });
  const pay = (teacher, month, amount, on) => db.payouts.push({ id: ++db.seq, teacher, month, amount, on });
  for (const m of ["2026-11", "2026-10"]) for (const t of teachers) { const sum = db.costs[m].filter(x => x.teacher === t.id).reduce((n, x) => n + x.rate * x.count, 0); if (sum) pay(t.id, m, sum, m + "-28"); }
  const sessionsIn = id => db.sessions.filter(x => x.circle === id).length;
  pay("t1", "2026-12", 2000 + 250 * sessionsIn("masud"), "2026-12-30");
  pay("t2", "2026-12", 3000, "2026-12-28");
  pay("t3", "2026-12", 2200, "2026-12-27"); pay("t3", "2026-12", 300 * sessionsIn("aisha"), "2026-12-31");
  // The teachers who started in December are paid for it, except four.
  db.costs["2026-12"].slice(CIRCLES.length).forEach((x, i) => { if (x.teacher !== "t2" && i % 4) pay(x.teacher, "2026-12", x.rate * (x.count ?? sessionsIn(x.circle)), "2026-12-30"); });
  return db;
}

// Where the next new memorization starts: beginners go from the short surahs backwards, others go forwards.
function after(last, level) {
  if (!last) return level === "مبتدئ" ? [114, 1] : level === "متوسط" ? [78, 1] : [2, 1];
  const [s, , to] = last;
  if (to < AYAHS[s - 1]) return [s, to + 1];
  return [level === "مبتدئ" ? Math.max(1, s - 1) : s % 114 + 1, 1];
}

const portionAfter = (last, level) => { const [s, from] = after(last, level), all = AYAHS[s - 1]; return [s, from, level === "مبتدئ" ? all : Math.min(from + (level === "متوسط" ? 9 : 4), all)]; };
// Suggestion for the next session: repeat, finish the rest, or move on.
function nextPortion({ due, new: got, grade }, level) {
  if (due && (!got || grade === REDO)) return due;
  if (due && got[2] < due[2]) return [due[0], got[2] + 1, due[2]];
  return portionAfter(got, level);
}

const KEY = "dar-prototype-7";
let db;
try { db = JSON.parse(sessionStorage.getItem(KEY)); } catch { db = null; }
db ||= seed();
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(db)); } catch { /* still works until refresh */ } };

/* ---- lookups and rules ---- */
const studentBy = id => db.students.find(s => s.id === +id);
const teacherBy = id => db.teachers.find(t => t.id === id);
const circleBy = id => db.circles.find(c => c.id === id);
const byStatus = st => db.students.filter(s => s.status === st);
const members = c => db.students.filter(s => s.circles.includes(c.id));
const places = c => c.cap - members(c).length;
const circlesOf = t => db.circles.filter(c => c.teacher === t.id);
const fitsAge = (s, c) => { const a = ageOf(s.birth); return a >= c.min && a <= c.max; };
const suitable = s => db.circles.filter(c => c.gender === s.gender && fitsAge(s, c) && places(c) > 0 && !s.circles.includes(c.id));
const schedule = c => `${c.days.join("، ")}، الساعة ${clock(c.from)}`;
const clash = (a, b) => a.id !== b.id && a.days.some(d => b.days.includes(d)) && a.from < b.to && b.from < a.to;
const nextDate = c => { for (let i = 0; i < 7; i++) { const d = addDays(TODAY, i); if (c.days.includes(day(d)) && !isRecorded(c.id, d)) return d; } return addDays(TODAY, 7); };
const sessionOf = (cid, date) => db.sessions.find(x => x.circle === cid && x.date === date);
// A session is recorded one student at a time. It is finished once nobody in "left" is still in the circle without a record.
const rosterOn = (c, date) => members(c).filter(s => s.date <= date);
const leftIn = x => (x.left || []).filter(id => studentBy(id)?.circles.includes(x.circle));
const isRecorded = (cid, date) => { const x = sessionOf(cid, date); return !!x && !leftIn(x).length; };
function unrecorded(c) {
  const out = [];
  for (let d = TODAY; d >= c.start; d = addDays(d, -1)) if (c.days.includes(day(d)) && !isRecorded(c.id, d) && (sessionOf(c.id, d) || rosterOn(c, d).length)) out.push(d);
  return out;
}
// Give a circle id to count that circle only.
const historyOf = (s, cid) => db.sessions.filter(x => x.rows[s.id] && (!cid || x.circle === cid)).map(x => ({ ...x.rows[s.id], date: x.date, circle: x.circle })).sort((a, b) => b.date.localeCompare(a.date));
const lastNew = (s, cid) => historyOf(s, cid).find(r => r.new && r.grade !== REDO)?.new;
function memorized(s, cid) {
  const map = new Map();
  for (const r of historyOf(s, cid)) if (r.new && r.grade !== REDO) {
    const set = map.get(r.new[0]) || new Set();
    for (let a = r.new[1]; a <= r.new[2]; a++) set.add(a);
    map.set(r.new[0], set);
  }
  return [...map].map(([n, set]) => ({ n, name: SURAHS[n - 1], done: set.size, total: AYAHS[n - 1] }));
}
const attendance = (s, cid) => { const all = historyOf(s, cid); return { came: all.filter(r => r.att === "present").length, all: all.length }; };
// What the teacher set for this student in the last session they attended in this circle before the date.
function dueOf(cid, s, date) {
  const r = historyOf(s, cid).find(r => r.date < date && r.att === "present");
  return { due: r?.next, rev: r?.nextRev };
}
const portion = p => p ? `${SURAHS[p[0] - 1]} ${p[1]}\u2060–\u2060${p[2]}` : "";
// A revision is [first surah, last surah, first ayah, last ayah]. Ayah numbers are left out when whole surahs are meant.
function review(r) {
  if (!r) return "";
  const [s, e, a, b] = r, whole = a === 1 && b === AYAHS[e - 1], from = SURAHS[s - 1], to = SURAHS[e - 1];
  return s === e ? whole ? from : `${from} ${a}\u2060–\u2060${b}` : whole ? `من ${from} إلى ${to}` : `من ${from} ${a} إلى ${to} ${b}`;
}
function feeState(s, m) {
  const p = db.fees[`${s.id}|${m}`];
  if (p) return { key: "paid", text: "مدفوع", amount: p.amount };
  if (s.free) return { key: "free", text: "مجاني", amount: 0 };
  if (s.fee == null) return { key: "unset", text: "لم تُحدد الرسوم", amount: 0 };
  return m < THIS_MONTH ? { key: "late", text: "متأخر", amount: s.fee } : { key: "due", text: "مستحق", amount: s.fee };
}
// Someone who stopped or left every circle gets no new fees, but old payments and debts stay.
const feeMonths = s => ["pending", "rejected"].includes(s.status) ? [] : PAY_MONTHS.filter(m => m >= s.date.slice(0, 7) && (s.status === "active" || db.fees[`${s.id}|${m}`] || (!s.free && s.fee != null && m < (s.status === "stopped" ? s.log.at(-1).on.slice(0, 7) : THIS_MONTH))));
function setStatus(s, status, reason = "") { s.status = status; if (status !== "active") s.circles = []; s.log.push({ on: TODAY, status, reason }); }
const canDelete = s => !historyOf(s).length && !Object.keys(db.fees).some(k => k.startsWith(s.id + "|"));

/* ---- what each circle costs, and what each teacher is owed ---- */
function costsIn(m) {
  const rows = m === THIS_MONTH ? db.circles.map(c => ({ circle: c.id, teacher: c.teacher, basis: c.basis, rate: c.rate, count: c.basis === "month" ? 1 : c.basis === "student" ? members(c).length : null })) : db.costs[m] || [];
  return rows.map(r => { const count = r.count ?? db.sessions.filter(x => x.circle === r.circle && x.date.startsWith(m)).length; return { ...r, count, amount: count * r.rate }; });
}
const costText = r => r.basis === "month" ? BASIS.month : `${r.basis === "session" ? "عدد الحصص" : "عدد الطلاب"}: ${r.count} × ${r.rate}`;
function owed(t, m) {
  const rows = costsIn(m).filter(r => r.teacher === t.id), payments = db.payouts.filter(p => p.teacher === t.id && p.month === m).sort((a, b) => a.on.localeCompare(b.on));
  const total = rows.reduce((n, r) => n + r.amount, 0), paid = payments.reduce((n, p) => n + p.amount, 0), left = Math.max(0, total - paid);
  const key = !total && !paid ? "none" : !left ? "paid" : paid ? "part" : m < THIS_MONTH ? "late" : "due";
  return { rows, payments, total, paid, left, over: Math.max(0, paid - total), key, text: { none: "لا توجد مستحقات", paid: "مدفوع", part: "مدفوع جزئيًا", late: "متأخر", due: "لم يُدفع" }[key], last: payments.at(-1)?.on || "" };
}
