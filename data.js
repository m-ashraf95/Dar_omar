// Fictional sample data. No real people.
const CIRCLES = [
  { id: "ubay",   name: "حلقة أبي بن كعب",       teacher: "محمود السيد",     gender: "m", min: 7,  max: 12, days: ["السبت", "الاثنين", "الأربعاء"], time: "4:00", type: "حفظ", cap: 12 },
  { id: "zayd",   name: "حلقة زيد بن ثابت",      teacher: "يوسف عبدالحميد",  gender: "m", min: 13, max: 17, days: ["الأحد", "الثلاثاء"], time: "5:30", type: "حفظ", cap: 16 },
  { id: "masud",  name: "حلقة عبدالله بن مسعود", teacher: "محمود السيد",     gender: "m", min: 18, max: 40, days: ["الاثنين", "الخميس"], time: "8:00", type: "تجويد", cap: 2 },
  { id: "salama", name: "حلقة أم سلمة",          teacher: "هدى إبراهيم",     gender: "f", min: 7,  max: 12, days: ["السبت", "الثلاثاء"], time: "4:30", type: "حفظ", cap: 12 },
  { id: "hafsa",  name: "حلقة حفصة بنت عمر",     teacher: "إيمان فتحي",      gender: "f", min: 13, max: 17, days: ["الأحد", "الأربعاء"], time: "6:00", type: "حفظ", cap: 10 },
  { id: "aisha",  name: "حلقة عائشة",            teacher: "هدى إبراهيم",     gender: "f", min: 18, max: 45, days: ["الاثنين", "الأربعاء"], time: "7:00", type: "مراجعة", cap: 15 },
  { id: "musa",   name: "حلقة أبي موسى الأشعري", teacher: "يوسف عبدالحميد",  gender: "m", min: 7,  max: 17, days: ["الجمعة"], time: "5:00", type: "مراجعة", cap: 20 },
];

// status: pending | nocircle | active | rejected
const STUDENTS = [
  ["عبدالرحمن محمد عبدالعزيز الشناوي", "m", 10, "مبتدئ", "pending", [], "2026-12-31"],
  ["مريم أحمد حسن", "f", 9, "مبتدئ", "pending", [], "2026-12-30"],
  ["ياسين خالد منصور", "m", 15, "متوسط", "pending", [], "2026-12-30"],
  ["سارة عبدالله فؤاد", "f", 22, "متقدم", "pending", [], "2026-12-28"],
  ["عمر طارق سليمان", "m", 11, "متوسط", "nocircle", [], "2026-12-27"],
  ["فاطمة الزهراء مصطفى عبدالمنعم", "f", 14, "متوسط", "nocircle", [], "2026-12-26"],
  ["حمزة علي رضوان", "m", 24, "مبتدئ", "nocircle", [], "2026-12-22"],
  ["آدم حسام الدين", "m", 8, "مبتدئ", "active", ["ubay", "musa", "uthman", "abbas", "muadh"], "2026-11-14"],
  ["جنى محمود عطية", "f", 12, "متوسط", "active", ["salama"], "2026-12-15"],
  ["إبراهيم سعيد النجار", "m", 16, "متقدم", "active", ["zayd"], "2026-12-11"],
  ["نور وليد شاكر", "f", 17, "متقدم", "active", ["hafsa"], "2026-12-08"],
  ["زياد عماد الدين عبدالفتاح", "m", 19, "متوسط", "active", ["masud"], "2026-12-03"],
  ["رقية هاني صالح", "f", 7, "مبتدئ", "active", ["salama"], "2026-11-29"],
  ["مالك شريف", "m", 13, "مبتدئ", "rejected", [], "2026-11-25"],
  ["خديجة أسامة بدوي", "f", 31, "متقدم", "active", ["aisha"], "2026-11-20"],
  ["يحيى رامي الجندي", "m", 9, "متوسط", "active", ["ubay"], "2026-11-17"],
  ["سلمى إيهاب كامل", "f", 15, "مبتدئ", "active", ["hafsa"], "2026-11-12"],
  ["أنس عبدالرحيم", "m", 28, "متقدم", "active", ["masud"], "2026-11-06"],
  ["هاجر مجدي يونس", "f", 20, "متوسط", "active", ["aisha"], "2026-10-30"],
  ["معاذ أيمن الحداد", "m", 14, "متوسط", "active", ["zayd"], "2026-10-24"],
  ["لينا كريم زكي", "f", 10, "متقدم", "active", ["salama"], "2026-10-19"],
  ["بلال ناصر حجازي", "m", 12, "متقدم", "active", ["ubay"], "2026-10-13"],
  ["أسماء جمال الدين عبدالوهاب", "f", 26, "مبتدئ", "active", ["aisha"], "2026-10-07"],
  ["عبدالله فارس", "m", 17, "متقدم", "active", ["zayd"], "2026-10-02"],
].map(([name, gender, age, level, status, circles, date], i) => ({
  id: i + 1, name, gender, age, level, status, circles, date,
  fee: [250, 300, 200, 350][i % 4], free: i === 10 || i === 17, // the fee differs per student
  guardian: name.split(" ").slice(name.startsWith("فاطمة الزهراء") ? 2 : 1).join(" "),
  phone: "0100 000 00" + String(i + 11),
}));

// More made-up records, so that long lists have a second page. The names are random combinations.
const MORE = (() => {
  const boys = "أحمد,علي,يوسف,حسن,كريم,مروان,سيف,طه,فارس,نادر,رامز,باسم,تامر,شادي,وائل".split(","), girls = "ملك,دعاء,رنا,آية,شهد,ندى,هنا,ريم,بسمة,إسراء,نهى,أمل,سماح,داليا,عبير".split(",");
  const fathers = "سامي,عادل,فتحي,رأفت,حمدي,صبري,لطفي,منير,عزت,رفعت,نبيل".split(","), families = "البدري,الشريف,المنصوري,القاضي,الحلواني,النمر,العطار,الفقي,السقا,الدسوقي,البنا,الصاوي,الغنام".split(",");
  let n = 0;
  const named = g => { const i = n++; return `${(g === "m" ? boys : girls)[i % 15]} ${fathers[i * 3 % 11]} ${families[i * 5 % 13]}`; };
  const date = (from, step) => new Date(Date.parse(from + "T00:00Z") + step * 864e5).toISOString().slice(0, 10);
  const people = [..."mmmmmffffffffmmffm"].map(g => [named(g), g]);
  const Y = "يوسف عبدالحميد", own = i => people[i][0];
  // id, name, teacher, gender, ages, days, time, type, level, places, students, cost
  const circles = [
    ["uthman", "عثمان بن عفان", Y, "m", 7, 12, "السبت,الاثنين", "5:30", "حفظ", "مبتدئ", 12, 4, "month", 1500],
    ["ali", "علي بن أبي طالب", Y, "m", 18, 40, "الأحد,الثلاثاء", "7:00", "حفظ", "متوسط", 10, 3, "session", 200],
    ["anas", "أنس بن مالك", Y, "m", 13, 17, "الأربعاء", "5:30", "تجويد", "متقدم", 8, 2, "student", 400],
    ["muadh", "معاذ بن جبل", Y, "m", 7, 12, "الخميس", "5:30", "مراجعة", "متوسط", 10, 3, "month", 1000],
    ["abbas", "عبدالله بن عباس", own(0), "m", 7, 12, "الجمعة,الأحد", "4:00", "حفظ", "مبتدئ", 10, 4, "month", 1800],
    ["salim", "سالم مولى أبي حذيفة", own(1), "m", 13, 17, "الجمعة", "6:00", "تجويد", "متوسط", 3, 3, "session", 250],
    ["darda", "أبي الدرداء", own(2), "m", 18, 50, "الجمعة,الثلاثاء", "8:00", "مراجعة", "متقدم", 12, 3, "month", 1600],
    ["hudhayfa", "حذيفة بن اليمان", own(3), "m", 13, 17, "السبت,الأربعاء", "6:00", "حفظ", "متوسط", 2, 2, "student", 450],
    ["bilal", "بلال بن رباح", own(4), "m", 7, 12, "الاثنين,الخميس", "4:30", "حفظ", "مبتدئ", 10, 3, "month", 1700],
    ["habiba", "أم حبيبة", own(5), "f", 7, 12, "الجمعة,الاثنين", "4:30", "حفظ", "مبتدئ", 12, 4, "month", 1800],
    ["juwayriya", "جويرية", own(6), "f", 13, 17, "الجمعة", "5:30", "مراجعة", "متوسط", 3, 3, "session", 250],
    ["zaynab", "زينب بنت جحش", own(7), "f", 18, 45, "الأحد,الأربعاء", "7:30", "حفظ", "متقدم", 10, 3, "month", 2000],
    ["asma", "أسماء بنت أبي بكر", own(8), "f", 7, 12, "السبت,الثلاثاء", "5:00", "حفظ", "متوسط", 12, 3, "student", 400],
    ["umara", "أم عمارة", own(9), "f", 13, 17, "الاثنين,الخميس", "6:30", "تجويد", "مبتدئ", 2, 2, "month", 1500],
    ["ayman", "أم أيمن", own(10), "f", 18, 45, "الثلاثاء", "7:00", "مراجعة", "متقدم", 10, 2, "session", 300],
    ["sumayya", "سمية", own(11), "f", 7, 12, "الأربعاء", "4:00", "حفظ", "مبتدئ", 10, 2, "month", 1200],
    ["khadija", "خديجة بنت خويلد", own(12), "f", 13, 17, "السبت,الخميس", "5:00", "حفظ", "متوسط", 10, 2, "month", 1900],
  ].map(([id, name, teacher, gender, min, max, days, time, type, level, cap, size, basis, rate]) => ({ id, name: "حلقة " + name, teacher, gender, min, max, days: days.split(","), time, type, level, cap, size, basis, rate }));
  const students = [], levels = ["مبتدئ", "متوسط", "متقدم"];
  const add = (gender, age, level, status, circles, on) => { const id = 25 + students.length, name = named(gender);
    students.push({ id, name, gender, age, level, status, circles, date: on, fee: [250, 300, 200, 350][id % 4], free: id % 23 === 0, guardian: name.split(" ").slice(1).join(" "), phone: "0100 000 " + String(id + 10).padStart(4, "0") }); };
  for (let i = 0; i < 10; i++) add("m", 13 + i % 5, levels[i % 3], "active", ["zayd"], date("2026-10-05", i * 4));
  for (const c of circles) for (let i = 0; i < c.size; i++) add(c.gender, c.min + i * 2 % 6, c.level, "active", [c.id], date("2026-11-10", (students.length * 7) % 30));
  for (let i = 0; i < 6; i++) add("m", 13 + i % 5, levels[i % 3], "nocircle", [], date("2026-12-20", i));
  for (let i = 0; i < 20; i++) add(i % 2 ? "f" : "m", 7 + i * 5 % 20, levels[i % 3], "pending", [], date("2026-12-10", i % 18));
  for (let i = 0; i < 3; i++) add(i % 2 ? "f" : "m", 9 + i * 4, levels[i], "rejected", [], date("2026-12-02", i * 3));
  return { people, circles, students };
})();
