// Local persistence layer for Personal Life Tracker.
// All data is stored in the browser (auto-saved). Mirrors a REST/SQLite schema:
//   skincare_logs(date, items{})   workouts(day, title, link)   workout_logs(date)
//   study_logs(id, date, subject, minutes, notes)

const KEYS = {
  skincare: "plt_skincare",
  workoutPlan: "plt_workout_plan",
  workoutLogs: "plt_workout_logs",
  study: "plt_study",
};

const read = (k, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

const write = (k, v) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(k, JSON.stringify(v));
  window.dispatchEvent(new Event("plt-data"));
};

// ---- date helpers ----
export const todayKey = () => toKey(new Date());
export const toKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const fromKey = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const dayName = (d = new Date()) => DAYS[new Date(d).getDay()];
export const lastNDays = (n) => {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(toKey(d));
  }
  return out;
};

// ---- skincare ----
export const SKINCARE_GROUPS = [
  { group: "Hair Care", items: ["Shampoo", "Hair Oil", "Hair Wash"] },
  { group: "Face Care", items: ["Morning Face Wash", "Night Face Wash", "Acne Cream", "Moisturizer", "Sunscreen"] },
];
export const SKINCARE_ITEMS = SKINCARE_GROUPS.flatMap((g) => g.items);

export const getSkincare = () => read(KEYS.skincare, {});
export const getSkincareDay = (date) => getSkincare()[date] || {};
// 3-state skincare status: "done" | "notdone" | null (not logged)
export const SKIN_STATUSES = ["done", "notdone"];
// normalize legacy boolean (true => done) into the new string statuses
const normSkin = (v) => (v === true ? "done" : v === "done" || v === "notdone" ? v : null);
export const getSkincareStatus = (date, item) => normSkin(getSkincareDay(date)[item]);
export const setSkincareStatus = (date, item, status) => {
  const all = getSkincare();
  const day = { ...(all[date] || {}) };
  if (normSkin(day[item]) === status) delete day[item]; // toggle off -> not logged
  else day[item] = status;
  all[date] = day;
  write(KEYS.skincare, all);
};
// kept for backward compatibility
export const toggleSkincare = (date, item) => setSkincareStatus(date, item, "done");
export const skincareCompletion = (date) => {
  const day = getSkincareDay(date);
  const done = SKINCARE_ITEMS.filter((i) => normSkin(day[i]) === "done").length;
  return Math.round((done / SKINCARE_ITEMS.length) * 100);
};
// per-task stats over a list of date keys
export const skincareTaskStats = (item, dates) => {
  let done = 0;
  let notdone = 0;
  for (const d of dates) {
    const s = getSkincareStatus(d, item);
    if (s === "done") done++;
    else if (s === "notdone") notdone++;
  }
  const logged = done + notdone;
  return { done, notdone, logged, completion: logged ? Math.round((done / logged) * 100) : 0 };
};
// overall skincare consistency: done vs not-done across all tasks/days
export const skincareConsistency = (dates) => {
  let done = 0;
  let notdone = 0;
  for (const d of dates)
    for (const it of SKINCARE_ITEMS) {
      const s = getSkincareStatus(d, it);
      if (s === "done") done++;
      else if (s === "notdone") notdone++;
    }
  const logged = done + notdone;
  return logged ? Math.round((done / logged) * 100) : 0;
};

// ---- workout plan ----
const DEFAULT_PLAN = {
  Sunday: { title: "Chest Workout", link: "" },
  Monday: { title: "Back Workout", link: "" },
  Tuesday: { title: "Leg Workout", link: "" },
  Wednesday: { title: "Shoulder Workout", link: "" },
  Thursday: { title: "Arms Workout", link: "" },
  Friday: { title: "Core & Cardio", link: "" },
  Saturday: { title: "Rest / Mobility", link: "" },
};
export const getWorkoutPlan = () => ({ ...DEFAULT_PLAN, ...read(KEYS.workoutPlan, {}) });
export const setWorkoutPlan = (day, patch) => {
  const plan = getWorkoutPlan();
  plan[day] = { ...plan[day], ...patch };
  write(KEYS.workoutPlan, plan);
};

// ---- workout logs: 3-state status "completed" | "rest" | "missed" | null ----
export const WORKOUT_STATUSES = ["completed", "rest", "missed"];
export const getWorkoutLogs = () => read(KEYS.workoutLogs, {});
// normalize legacy boolean (true => completed)
const normWorkout = (v) =>
  v === true ? "completed" : WORKOUT_STATUSES.includes(v) ? v : null;
export const getWorkoutStatus = (date) => normWorkout(getWorkoutLogs()[date]);
export const isWorkoutDone = (date) => getWorkoutStatus(date) === "completed";
export const setWorkoutStatus = (date, status) => {
  const logs = getWorkoutLogs();
  if (getWorkoutStatus(date) === status) delete logs[date]; // toggle off -> not logged
  else logs[date] = status;
  write(KEYS.workoutLogs, logs);
};
// kept for backward compatibility
export const toggleWorkout = (date) => setWorkoutStatus(date, "completed");
export const workoutStats = (dates) => {
  let completed = 0;
  let rest = 0;
  let missed = 0;
  for (const d of dates) {
    const s = getWorkoutStatus(d);
    if (s === "completed") completed++;
    else if (s === "rest") rest++;
    else if (s === "missed") missed++;
  }
  const active = completed + missed;
  return { completed, rest, missed, consistency: active ? Math.round((completed / active) * 100) : 0 };
};
export const workoutConsistency = (dates) => workoutStats(dates).consistency;
// list of date keys for a given month
export const monthKeys = (year, month) => {
  const n = new Date(year, month + 1, 0).getDate();
  const out = [];
  for (let d = 1; d <= n; d++) out.push(toKey(new Date(year, month, d)));
  return out;
};

// ============================================================
// Exercise-by-exercise workout system (personal split)
// ============================================================
const WRIST_GROUP = { group: "Wrist", items: ["Wrist Curl", "Hammer Curl", "Concentration Curl"] };
const PUSH_DAY = [
  { group: "Chest", items: ["Dumbbell Floor Press", "Dumbbell Fly", "Close-Grip Dumbbell Press"] },
  { group: "Shoulders", items: ["Dumbbell Shoulder Press", "Lateral Raises", "Front Raises"] },
  { group: "Triceps", items: ["Overhead Extension", "Skull Crushers", "Kickbacks"] },
  WRIST_GROUP,
];
const PULL_DAY = [
  { group: "Back", items: ["One Arm Dumbbell Row", "Romanian Deadlift", "Reverse Fly"] },
  { group: "Biceps", items: ["Biceps Curl", "Hammer Curl", "Concentration Curl"] },
  WRIST_GROUP,
];
const LEG_DAY = [
  { group: "Legs", items: ["Goblet Squat", "Dumbbell Lunges", "Calf Raises"] },
  { group: "Abs", items: ["Weighted Russian Twists", "Dumbbell Sit Ups", "Leg Raises"] },
  WRIST_GROUP,
];
// "rest" marks a rest day with recovery options
export const WORKOUT_SCHEDULE = {
  Monday: PUSH_DAY,
  Thursday: PUSH_DAY,
  Tuesday: PULL_DAY,
  Friday: PULL_DAY,
  Wednesday: LEG_DAY,
  Saturday: LEG_DAY,
  Sunday: "rest",
};
export const WORKOUT_DAY_TITLE = {
  Monday: "Chest · Shoulders · Triceps",
  Thursday: "Chest · Shoulders · Triceps",
  Tuesday: "Back · Biceps",
  Friday: "Back · Biceps",
  Wednesday: "Legs · Abs",
  Saturday: "Legs · Abs",
  Sunday: "Rest Day",
};
export const REST_OPTIONS = [
  { key: "rest", label: "Rest Completed" },
  { key: "active", label: "Active Recovery" },
];
export const workoutScheduleFor = (day) => WORKOUT_SCHEDULE[day];
export const isRestDay = (day) => WORKOUT_SCHEDULE[day] === "rest";

const KEY_WEX = "plt_workout_ex";
export const getWorkoutExAll = () => read(KEY_WEX, {});
export const getWorkoutExDay = (date) => getWorkoutExAll()[date] || { ex: {}, rest: null };
export const getExerciseStatus = (date, group, item) => getWorkoutExDay(date).ex?.[group]?.[item] || null;
export const setExerciseStatus = (date, group, item, status) => {
  const all = getWorkoutExAll();
  const day = { ...(all[date] || { ex: {}, rest: null }) };
  const ex = { ...(day.ex || {}) };
  const g = { ...(ex[group] || {}) };
  if (g[item] === status) delete g[item];
  else g[item] = status;
  ex[group] = g;
  day.ex = ex;
  all[date] = day;
  write(KEY_WEX, all);
};
export const getRestChoice = (date) => getWorkoutExDay(date).rest || null;
export const setRestChoice = (date, choice) => {
  const all = getWorkoutExAll();
  const day = { ...(all[date] || { ex: {}, rest: null }) };
  day.rest = day.rest === choice ? null : choice;
  all[date] = day;
  write(KEY_WEX, all);
};

// day-level status: "completed" | "partial" | "missed" | "rest" | "active" | null
export const workoutDayStatus = (date) => {
  const day = getWorkoutExDay(date);
  const sched = workoutScheduleFor(dayName(fromKey(date)));
  if (sched === "rest") return day.rest || null;
  let total = 0;
  let done = 0;
  let logged = false;
  for (const g of sched)
    for (const it of g.items) {
      total++;
      const st = day.ex?.[g.group]?.[it];
      if (st) logged = true;
      if (st === "done") done++;
    }
  if (!logged && !day.saved_at) return null;
  if (done === total) return "completed";
  if (done > 0) return "partial";
  return "missed";
};

export const saveWorkoutDay = (date) => {
  const all = getWorkoutExAll();
  const day = { ...(all[date] || { ex: {}, rest: null }) };
  day.saved_at = new Date().toISOString();
  all[date] = day;
  write(KEY_WEX, all);
  // mirror to legacy workout_logs so dashboard/insights/analytics stay in sync
  const logs = getWorkoutLogs();
  const st = workoutDayStatus(date);
  if (st === "rest" || st === "active") logs[date] = "rest";
  else if (st === "completed") logs[date] = "completed";
  else if (st === "partial" || st === "missed") logs[date] = "missed";
  else delete logs[date];
  write(KEYS.workoutLogs, logs);
  return true;
};

// analytics over a list of date keys
export const workoutExAnalytics = (dates) => {
  let workoutDays = 0;
  let restDays = 0;
  let activeDays = 0;
  const completedCount = {};
  const skippedCount = {};
  for (const d of dates) {
    const st = workoutDayStatus(d);
    if (st === "rest") restDays++;
    else if (st === "active") activeDays++;
    else if (st === "completed" || st === "partial") workoutDays++;
    const day = getWorkoutExDay(d);
    for (const g of Object.values(day.ex || {}))
      for (const [it, stt] of Object.entries(g)) {
        if (stt === "done") completedCount[it] = (completedCount[it] || 0) + 1;
        else if (stt === "notdone") skippedCount[it] = (skippedCount[it] || 0) + 1;
      }
  }
  const top = (m) => Object.entries(m).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  return {
    workoutDays,
    restDays,
    activeDays,
    mostCompleted: top(completedCount),
    mostSkipped: top(skippedCount),
  };
};



// ---- study ----
// Goal-based learning categories with example topics.
export const STUDY_CATEGORIES = [
  {
    key: "Full Stack Development",
    short: "Full Stack",
    color: "#4F9DFF",
    topics: ["HTML", "CSS", "JavaScript", "React", "Node.js", "Express", "APIs"],
  },
  {
    key: "Python",
    short: "Python",
    color: "#4ade80",
    topics: ["Python Basics", "OOP", "Flask", "Data Analysis", "Automation"],
  },
  {
    key: "Placement Training",
    short: "Placement",
    color: "#fbbf24",
    topics: ["Aptitude", "Reasoning", "Verbal Ability", "Quantitative Aptitude"],
  },
  {
    key: "Communication Skills",
    short: "Communication",
    color: "#7B61FF",
    topics: ["Spoken English", "Vocabulary", "Public Speaking", "Interview Communication"],
  },
  { key: "Other", short: "Other", color: "#9aa3b2", topics: [] },
];
export const STUDY_CATEGORY_KEYS = STUDY_CATEGORIES.map((c) => c.key);
export const studyCategoryColor = (cat) =>
  STUDY_CATEGORIES.find((c) => c.key === cat)?.color || "#9aa3b2";
// normalize a study entry (back-compat: legacy `subject` becomes topic, category defaults to Other)
export const normStudyEntry = (e) => ({
  ...e,
  category: e.category || "Other",
  topic: e.topic || e.subject || "—",
});

export const getStudy = () => read(KEYS.study, []).map(normStudyEntry);
export const addStudy = (entry) => {
  const list = read(KEYS.study, []);
  list.push({ id: Date.now() + Math.random(), ...entry });
  write(KEYS.study, list);
};
export const deleteStudy = (id) => write(KEYS.study, read(KEYS.study, []).filter((e) => e.id !== id));
export const studyMinutesByDate = (date) =>
  getStudy().filter((e) => e.date === date).reduce((s, e) => s + Number(e.minutes || 0), 0);

// ---- study analytics (category / topic based) ----
const inDates = (dates, d) => !dates || dates.includes(d);
export const studyByCategory = (dates) => {
  const map = {};
  for (const k of STUDY_CATEGORY_KEYS) map[k] = 0;
  for (const e of getStudy()) if (inDates(dates, e.date)) map[e.category] = (map[e.category] || 0) + Number(e.minutes || 0);
  return map;
};
export const studyByTopic = (dates) => {
  const map = {};
  for (const e of getStudy()) if (inDates(dates, e.date)) map[e.topic] = (map[e.topic] || 0) + Number(e.minutes || 0);
  return map;
};
export const topEntry = (map) => Object.entries(map).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0] || null;
export const mostStudiedCategory = (dates) => topEntry(studyByCategory(dates))?.[0] || "—";
export const mostStudiedTopic = (dates) => topEntry(studyByTopic(dates))?.[0] || "—";

// ---- streaks ----
export const computeStreak = (isDone) => {
  let streak = 0;
  const d = new Date();
  // if today not done, start counting from yesterday
  if (!isDone(toKey(d))) d.setDate(d.getDate() - 1);
  while (isDone(toKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
};

// ---- daily overall progress ----
export const dailyProgress = (date) => {
  const skin = skincareCompletion(date);
  const workout = isWorkoutDone(date) ? 100 : 0;
  const study = studyMinutesByDate(date) > 0 ? 100 : 0;
  return Math.round((skin + workout + study) / 3);
};

// ---- daily confirmations ----
// Mirrors DailyConfirmations(id, date, tracker_type, confirmed, confirmed_at)
const KEY_CONFIRM = "plt_confirmations";
export const TRACKERS = ["skincare", "workout", "study"];

export const getConfirmations = () => read(KEY_CONFIRM, {});
export const getConfirmation = (tracker, date = todayKey()) =>
  getConfirmations()[date]?.[tracker] || null;
export const isConfirmed = (tracker, date = todayKey()) =>
  !!getConfirmation(tracker, date)?.confirmed;

export const confirmDay = (tracker, date = todayKey()) => {
  const all = getConfirmations();
  const day = { ...(all[date] || {}) };
  if (day[tracker]?.confirmed) return false; // prevent duplicates
  day[tracker] = {
    id: `${date}_${tracker}`,
    date,
    tracker_type: tracker,
    confirmed: true,
    confirmed_at: new Date().toISOString(),
  };
  all[date] = day;
  write(KEY_CONFIRM, all);
  return true;
};

export const isDayFullyConfirmed = (date) => TRACKERS.every((t) => isConfirmed(t, date));
export const isDayPartlyConfirmed = (date) => TRACKERS.some((t) => isConfirmed(t, date));
export const confirmStreak = (tracker) => computeStreak((d) => isConfirmed(tracker, d));

// ---- streaks per tracker ----
export const studyStreak = () => computeStreak((d) => studyMinutesByDate(d) > 0);
export const skincareStreak = () => computeStreak((d) => skincareCompletion(d) === 100);
export const workoutStreak = () => computeStreak((d) => isWorkoutDone(d));

// ---- missed-day reasons ----
// Mirrors MissedReasons(id, date, tracker_type, reason, note, created_at)
const KEY_REASONS = "plt_reasons";
export const MISSED_REASONS = ["Busy", "Sick", "Traveling", "Forgot", "No Motivation", "Other"];
export const getReasons = () => read(KEY_REASONS, {});
export const getReason = (tracker, date = todayKey()) => getReasons()[date]?.[tracker] || null;
export const setReason = (tracker, reason, note = "", date = todayKey()) => {
  const all = getReasons();
  const day = { ...(all[date] || {}) };
  if (!reason) delete day[tracker];
  else day[tracker] = { id: `${date}_${tracker}`, date, tracker_type: tracker, reason, note, created_at: new Date().toISOString() };
  if (Object.keys(day).length) all[date] = day;
  else delete all[date];
  write(KEY_REASONS, all);
};
export const clearReason = (tracker, date = todayKey()) => setReason(tracker, null, "", date);
// reason analytics over a list of date keys
export const reasonStats = (tracker, dates) => {
  const counts = {};
  let total = 0;
  for (const d of dates) {
    const r = getReason(tracker, d);
    if (r) {
      counts[r.reason] = (counts[r.reason] || 0) + 1;
      total++;
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return { counts, total, sorted, top: sorted[0]?.[0] || null };
};

// ---- month helpers + monthly insights ----
export const prevMonthOf = (year, month) => (month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 });
const longestRun = (dates, pred) => {
  let best = 0;
  let cur = 0;
  for (const d of dates) {
    if (pred(d)) best = Math.max(best, ++cur);
    else cur = 0;
  }
  return best;
};
const pctChange = (cur, prev) => (prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 100));

const studyMonth = (dates) => {
  const elapsed = dates.filter((d) => d <= todayKey());
  const total = dates.reduce((s, d) => s + studyMinutesByDate(d), 0);
  const activeDays = dates.filter((d) => studyMinutesByDate(d) > 0).length;
  const topCategory = mostStudiedCategory(dates);
  const topTopic = mostStudiedTopic(dates);
  const denom = elapsed.length || dates.length;
  return {
    totalMinutes: total,
    totalHours: Math.round((total / 60) * 10) / 10,
    activeDays,
    avgDailyMin: Math.round(total / denom),
    topCategory,
    topTopic,
    topSubject: topCategory, // back-compat alias
    byCategory: studyByCategory(dates),
    longestStreak: longestRun(dates, (d) => studyMinutesByDate(d) > 0),
  };
};
const workoutMonth = (dates) => {
  const s = workoutStats(dates);
  return { ...s, completionRate: s.consistency, longestStreak: longestRun(dates, (d) => isWorkoutDone(d)) };
};
const skincareMonth = (dates) => {
  const completedDays = dates.filter((d) => skincareCompletion(d) === 100).length;
  const missedDays = dates.filter((d) => SKINCARE_ITEMS.some((it) => getSkincareStatus(d, it) === "notdone")).length;
  return {
    consistency: skincareConsistency(dates),
    completedDays,
    missedDays,
    longestStreak: longestRun(dates, (d) => skincareCompletion(d) === 100),
  };
};

export const monthlyInsights = (year, month) => {
  const cur = monthKeys(year, month);
  const pm = prevMonthOf(year, month);
  const prev = monthKeys(pm.year, pm.month);
  const study = studyMonth(cur);
  const workout = workoutMonth(cur);
  const skincare = skincareMonth(cur);
  const pStudy = studyMonth(prev);
  const pWorkout = workoutMonth(prev);
  const pSkincare = skincareMonth(prev);
  return {
    study,
    workout,
    skincare,
    comparison: {
      studyHours: pctChange(study.totalHours, pStudy.totalHours),
      workoutConsistency: pctChange(workout.completionRate, pWorkout.completionRate),
      skincareConsistency: pctChange(skincare.consistency, pSkincare.consistency),
    },
  };
};

// ---- backup & restore ----
const KEY_BACKUPS = "plt_backups";
const ALL_KEYS = {
  skincare: KEYS.skincare,
  workoutPlan: KEYS.workoutPlan,
  workoutLogs: KEYS.workoutLogs,
  workoutExercises: KEY_WEX,
  study: KEYS.study,
  confirmations: KEY_CONFIRM,
  reasons: KEY_REASONS,
};
export const exportData = () => {
  const data = {};
  for (const [name, k] of Object.entries(ALL_KEYS)) data[name] = read(k, null);
  return { version: 1, app: "Personal Life Tracker", exported_at: new Date().toISOString(), data };
};
export const countRecords = () => {
  const d = exportData().data;
  return (
    (d.study?.length || 0) +
    Object.keys(d.skincare || {}).length +
    Object.keys(d.workoutLogs || {}).length +
    Object.keys(d.confirmations || {}).length +
    Object.keys(d.reasons || {}).length
  );
};
export const validateBackup = (obj) =>
  !!obj && typeof obj === "object" && obj.data && typeof obj.data === "object" && ("study" in obj.data || "skincare" in obj.data);
export const importData = (obj) => {
  if (!validateBackup(obj)) throw new Error("Invalid backup file format");
  for (const [name, k] of Object.entries(ALL_KEYS)) {
    if (obj.data[name] !== undefined && obj.data[name] !== null) localStorage.setItem(k, JSON.stringify(obj.data[name]));
  }
  addBackupHistory("restore");
  if (typeof window !== "undefined") window.dispatchEvent(new Event("plt-data"));
};
export const getBackupHistory = () => read(KEY_BACKUPS, []);
export const addBackupHistory = (type) => {
  const list = getBackupHistory();
  list.unshift({ id: Date.now(), type, at: new Date().toISOString(), records: countRecords() });
  write(KEY_BACKUPS, list.slice(0, 20));
};
export const lastBackup = () => getBackupHistory().find((b) => b.type === "export") || getBackupHistory()[0] || null;
const csvSafe = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
export const exportCSV = () => {
  const lines = ["category,date,detail,value"];
  const sk = getSkincare();
  for (const date of Object.keys(sk)) for (const [item, st] of Object.entries(sk[date])) lines.push(`skincare,${date},${csvSafe(item)},${st}`);
  for (const [date, st] of Object.entries(getWorkoutLogs())) lines.push(`workout,${date},status,${st}`);
  for (const e of getStudy()) lines.push(`study,${e.date},${csvSafe(e.category + " · " + e.topic)},${e.minutes}`);
  const r = getReasons();
  for (const date of Object.keys(r)) for (const [t, info] of Object.entries(r[date])) lines.push(`reason,${date},${t},${csvSafe(info.reason)}`);
  return lines.join("\n");
};
