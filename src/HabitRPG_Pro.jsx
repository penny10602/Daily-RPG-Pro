import { useState, useEffect, useRef } from "react";

/* ─── Design tokens ─── */
const CLAY = "#C1644B", CLAY_DEEP = "#9C4A35";
const SAGE = "#6E8763";
const GOLD = "#C99A3E", AMETHYST = "#8B6A9E";
const COIN = "#D4A72C";

const LIGHT = {
  bg: "linear-gradient(160deg, #FBF1E9 0%, #F3E3DD 45%, #ECD9DE 100%)",
  card: "#FFFCFA", cardAlt: "#FBF6F3", ink: "#3A2E2C",
  muted: "#9C8A85", mutedSoft: "#B4A39E",
  border: "rgba(58,46,44,0.08)", borderStrong: "rgba(58,46,44,0.16)",
  chip: "rgba(58,46,44,0.06)", overlay: "rgba(58,46,44,0.4)",
};
const DARK = {
  bg: "linear-gradient(160deg, #241B19 0%, #2B2020 45%, #2F2228 100%)",
  card: "#332726", cardAlt: "#3B2E2C", ink: "#F3E9E4",
  muted: "#B8A39C", mutedSoft: "#8C7972",
  border: "rgba(255,245,240,0.08)", borderStrong: "rgba(255,245,240,0.16)",
  chip: "rgba(255,245,240,0.07)", overlay: "rgba(10,6,5,0.55)",
};

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..700&family=Inter:wght@400;500;600;700&display=swap');`;

const CATEGORIES = [
  { key: "health",  label: "健康",   emoji: "🏃", color: SAGE },
  { key: "study",   label: "學習",   emoji: "📚", color: AMETHYST },
  { key: "work",    label: "工作",   emoji: "💼", color: "#5C7A93" },
  { key: "finance", label: "財務",   emoji: "💰", color: GOLD },
  { key: "growth",  label: "個人成長", emoji: "🎯", color: CLAY },
];

const LEVEL_STEP = 150;
const XP_PER_COMPLETION = 10;
const COINS_PER_CHECKIN = 5;
const COINS_CHALLENGE_COMPLETE = 30;

const PLANT_STAGES = [
  { level: 15, emoji: "🌸", label: "盛開" },
  { level: 10, emoji: "🌳", label: "大樹" },
  { level: 6,  emoji: "🪴", label: "小樹" },
  { level: 3,  emoji: "🌿", label: "幼苗" },
  { level: 1,  emoji: "🌱", label: "種子" },
];

const ALL_TITLES = [
  { id: "rookie",     label: "新人冒險者", cost: 0,    desc: "剛開始旅程（預設）",    emoji: "🌱" },
  { id: "apprentice", label: "習慣學徒",  cost: 50,   desc: "連續打卡 7 天後可解鎖", emoji: "📖" },
  { id: "focused",    label: "專注者",    cost: 150,  desc: "30 天挑戰老手",         emoji: "🎯" },
  { id: "disciplined",label: "自律達人",  cost: 300,  desc: "金幣收藏家的榮耀",      emoji: "⚔️" },
  { id: "master",     label: "習慣大師",  cost: 600,  desc: "傳奇等級的意志力",      emoji: "🏆" },
  { id: "legend",     label: "傳說冒險者", cost: 1200, desc: "最高榮耀稱號",          emoji: "👑" },
];

const DEFAULT_AVATARS = [
  { id: "male",       emoji: "🧑", label: "男生角色" },
  { id: "female",     emoji: "👩", label: "女生角色" },
  { id: "adventurer", emoji: "🧙", label: "冒險家" },
  { id: "student",    emoji: "🎓", label: "學生" },
  { id: "athlete",    emoji: "🏋️", label: "運動員" },
];

const EMOJI_CHOICES = ["💧","🏃","📖","🧘","🍎","😴","✍️","🎨","💪","🦷","🌞","🎯","🧹","🥗","🚴","🛏️","📵","🙏","🎵","🐶","🧺","☕","🚭","🌱"];

/* ══════════════════════════════════════════
   Google Apps Script 後端設定
   把你的 GAS 網址貼在這裡
   ══════════════════════════════════════════ */
const GAS_URL = "https://script.google.com/macros/s/AKfycbzg1YjxCIOFt7urLurPPU0ASpd8F62PAR_6Qpr2oxwClW6jdJg_nsrvrkclGm7lQisYfg/exec";
const GAS_CONFIGURED = !GAS_URL.includes("YOUR_SCRIPT_ID");

/* ══════════════════════════════════════════
   GAS API helpers — 帳號全部由後端 (Google Sheet) 驗證
   ══════════════════════════════════════════ */
async function gasPost(action, payload) {
  const r = await fetch(GAS_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain" }, // avoid CORS preflight
    body: JSON.stringify({ action, ...payload }),
  });
  return r.json();
}

// 註冊：後端會檢查 email / username 是否已被使用，重複則回傳 ok:false
async function gasRegister(username, email, password) {
  if (!GAS_CONFIGURED) return { ok: false, error: "尚未設定後端 GAS_URL，無法跨裝置註冊" };
  try { return await gasPost("register", { username, email, password }); }
  catch { return { ok: false, error: "連線後端失敗，請檢查網路" }; }
}

// 登入：後端驗證密碼是否正確，正確才回傳完整使用者資料
async function gasLogin(email, password) {
  if (!GAS_CONFIGURED) return { ok: false, error: "尚未設定後端 GAS_URL，無法跨裝置登入" };
  try { return await gasPost("login", { email, password }); }
  catch { return { ok: false, error: "連線後端失敗，請檢查網路" }; }
}

async function gasResetPassword(email) {
  if (!GAS_CONFIGURED) return { ok: false, error: "尚未設定後端 GAS_URL" };
  try { return await gasPost("resetPassword", { email }); }
  catch { return { ok: false, error: "連線後端失敗，請檢查網路" }; }
}

// 依 email 從後端拉取最新資料（換裝置時用來補齊本機快取）
async function gasFetchByEmail(email) {
  if (!GAS_CONFIGURED) return null;
  try {
    const url = `${GAS_URL}?action=search&email=${encodeURIComponent(email)}`;
    const r = await fetch(url);
    const data = await r.json();
    return data.found ? data.user : null;
  } catch { return null; }
}

// 同步使用者資料（習慣 / 等級 / 金幣等）到後端；不會更動密碼
async function gasSyncUser(user) {
  if (!GAS_CONFIGURED) return { ok: false };
  try {
    return await gasPost("upsert", {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatarPreset: user.avatarPreset,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        activeTitle: user.activeTitle,
        level: levelInfo(computeUserXP(user)).level,
        coins: user.coins || 0,
        habits: JSON.stringify(user.habits || []),
        friendIds: JSON.stringify(user.friendIds || []),
        unlockedTitles: JSON.stringify(user.unlockedTitles || ["rookie"]),
        claimedChallenges: JSON.stringify(user.claimedChallenges || []),
      },
    });
  } catch { return { ok: false }; }
}

/* ─── Helpers ─── */
function pad(n) { return String(n).padStart(2, "0"); }
function toKey(d) { return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate()+n); return r; }
function startOfWeek(d) {
  const r = new Date(d); const day = r.getDay();
  r.setDate(r.getDate() + (day === 0 ? -6 : 1 - day)); r.setHours(0,0,0,0); return r;
}
function loadJSON(key, def) {
  try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : def; } catch { return def; }
}
function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

function computeStreak(completions, today) {
  let streak = 0, cursor = new Date(today);
  if (!completions.includes(toKey(today))) cursor = addDays(cursor, -1);
  while (completions.includes(toKey(cursor))) { streak++; cursor = addDays(cursor, -1); }
  return streak;
}
function rateForDays(habits, today, days) {
  if (!habits.length) return 0;
  let total = 0;
  habits.forEach(h => {
    let count = 0;
    for (let i = 0; i < days; i++) {
      if ((h.completions||[]).includes(toKey(addDays(today, -i)))) count++;
    }
    total += Math.round((count / days) * 100);
  });
  return Math.round(total / habits.length);
}
function plantStage(level) { return PLANT_STAGES.find(p => level >= p.level) || PLANT_STAGES[PLANT_STAGES.length-1]; }
function levelInfo(xp) {
  const level = 1 + Math.floor(xp / LEVEL_STEP);
  const within = xp % LEVEL_STEP;
  return { level, within, pct: Math.round((within / LEVEL_STEP) * 100) };
}
function getWeekChallenge(habits, today) {
  if (!habits.length) return null;
  const ws = startOfWeek(today);
  const wsKey = toKey(ws);
  const seed = wsKey.replace(/-/g,"");
  const idx = parseInt(seed.slice(-2), 10) % habits.length;
  const habit = habits[idx];
  const days = Array.from({length:7}).map((_,i) => addDays(ws, i));
  const countDone = days.filter(d => d <= today && (habit.completions||[]).includes(toKey(d))).length;
  const complete = countDone === 7;
  return { habit, days, wsKey, countDone, complete };
}

/* ─── Local storage backend ─── */
const USERS_KEY = "rpg:users";
const SESSION_KEY = "rpg:session";
const REMINDERS_KEY = "rpg:reminders";

function getAllUsers() { return loadJSON(USERS_KEY, []); }
function saveAllUsers(u) { saveJSON(USERS_KEY, u); }
function getCurrentSession() { return loadJSON(SESSION_KEY, null); }
function saveSession(uid) { saveJSON(SESSION_KEY, uid); }
function clearSession() { localStorage.removeItem(SESSION_KEY); }
function getUserById(uid) { return getAllUsers().find(u => u.id === uid) || null; }
function updateUser(uid, patch) {
  const users = getAllUsers();
  const idx = users.findIndex(u => u.id === uid);
  if (idx === -1) return;
  users[idx] = { ...users[idx], ...patch };
  saveAllUsers(users);
}
function computeUserXP(user) {
  return (user.habits||[]).reduce((s,h) => {
    const uniqueDays = new Set(h.completions||[]).size;
    return s + uniqueDays * XP_PER_COMPLETION;
  }, 0);
}

/* ══════════════════════════════════════════
   小元件
   ══════════════════════════════════════════ */
function ProgressBar({ value, color, t, height = 8 }) {
  return (
    <div style={{ width:"100%", height, borderRadius:height, background:t.chip, overflow:"hidden" }}>
      <div style={{ width:`${Math.min(100,value)}%`, height:"100%", borderRadius:height, background:color, transition:"width 0.5s cubic-bezier(.22,1,.36,1)" }} />
    </div>
  );
}

function Avatar({ user, size = 44 }) {
  if (user?.avatarUrl) return <img src={user.avatarUrl} alt="" style={{ width:size, height:size, borderRadius:"50%", objectFit:"cover", flexShrink:0 }} />;
  const preset = DEFAULT_AVATARS.find(a => a.id === user?.avatarPreset) || DEFAULT_AVATARS[0];
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:`${CLAY}22`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.48, flexShrink:0 }}>
      {preset.emoji}
    </div>
  );
}

function CoinBadge({ coins, style={} }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:4, background:`${COIN}20`, border:`1px solid ${COIN}55`, borderRadius:10, padding:"3px 9px", fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13.5, color:COIN, ...style }}>
      🪙 {coins}
    </span>
  );
}

function StatCard({ label, value, color, t }) {
  return (
    <div style={{ background:t.cardAlt, borderRadius:14, padding:"12px 8px", textAlign:"center", flex:1 }}>
      <div style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:20, color:color||t.ink }}>{value}</div>
      <div style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif", marginTop:3 }}>{label}</div>
    </div>
  );
}

/* ══════════════════════════════════════════
   今日進度橫幅
   ══════════════════════════════════════════ */
function TodayProgressBanner({ habits, todayKey, t }) {
  const total = habits.length;
  if (total === 0) return null;
  const done = habits.filter(h => (h.completions||[]).includes(todayKey)).length;
  const pct = Math.round((done / total) * 100);
  const BLOCKS = 10;
  const filled = Math.round((done / total) * BLOCKS);
  const bar = "█".repeat(filled) + "░".repeat(BLOCKS - filled);
  const color = pct >= 80 ? SAGE : pct >= 50 ? AMETHYST : CLAY;
  return (
    <div style={{ background:t.card, border:`1px solid ${color}33`, borderRadius:18, padding:"14px 16px", marginBottom:12, borderLeft:`4px solid ${color}` }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
        <span style={{ fontFamily:"Inter, sans-serif", fontWeight:700, fontSize:13.5, color:t.ink }}>
          今天完成 <span style={{ color, fontFamily:"Fraunces, serif", fontSize:16 }}>{done}</span>
          <span style={{ color:t.muted }}> / {total}</span> 個習慣
        </span>
        <span style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:15, color }}>{pct}%</span>
      </div>
      <div style={{ fontFamily:"monospace", fontSize:13, letterSpacing:1.5, color, marginBottom:6 }}>{bar}</div>
      <ProgressBar value={pct} color={color} t={t} height={5} />
      {done === total && <div style={{ marginTop:8, fontSize:12, color:SAGE, fontWeight:700, fontFamily:"Inter, sans-serif" }}>🎉 今日所有習慣完成！太棒了！</div>}
    </div>
  );
}

/* ══════════════════════════════════════════
   月曆熱力圖
   ══════════════════════════════════════════ */
function MonthHeatmap({ habits, t }) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalHabits = habits.length;
  const dayData = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(year, month, i + 1);
    const key = toKey(d);
    const done = habits.filter(h => (h.completions||[]).includes(key)).length;
    const pct = totalHabits > 0 ? done / totalHabits : 0;
    return { day: i+1, done, pct, isFuture: d > today, isToday: toKey(d) === toKey(today) };
  });
  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  function cellColor(pct, isFuture) {
    if (isFuture) return t.chip;
    if (pct === 0) return t.borderStrong;
    if (pct <= 0.33) return `${CLAY}55`;
    if (pct <= 0.66) return `${CLAY}99`;
    return CLAY;
  }
  const WEEKDAYS = ["一","二","三","四","五","六","日"];
  const monthNames = ["一","二","三","四","五","六","七","八","九","十","十一","十二"];
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      <div style={{ background:t.card, border:`1px solid ${t.border}`, borderRadius:18, padding:"18px 16px" }}>
        <div style={{ fontFamily:"Fraunces, serif", fontSize:15, fontWeight:700, color:t.ink, marginBottom:14 }}>
          {year} 年 {monthNames[month]} 月　習慣熱力圖
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4, marginBottom:6 }}>
          {WEEKDAYS.map(d => <div key={d} style={{ textAlign:"center", fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:600 }}>{d}</div>)}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7, 1fr)", gap:4 }}>
          {Array.from({ length: offset }).map((_,i) => <div key={`off-${i}`} />)}
          {dayData.map(({ day, done, pct, isFuture, isToday }) => (
            <div key={day} title={isFuture ? "" : `${month+1}/${day}：完成 ${done}/${totalHabits}`}
              style={{ aspectRatio:"1", borderRadius:6, background:cellColor(pct, isFuture), display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, color:pct>0.5?"#fff":t.muted, fontFamily:"Inter, sans-serif", fontWeight:700, outline:isToday?`2px solid ${CLAY}`:"none", outlineOffset:1, cursor:isFuture?"default":"help" }}>
              {day}
            </div>
          ))}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:14, justifyContent:"flex-end" }}>
          <span style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>少</span>
          {["#ddd",`${CLAY}55`,`${CLAY}99`,CLAY].map((c,i) => <div key={i} style={{ width:12, height:12, borderRadius:3, background:c }} />)}
          <span style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>多</span>
        </div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:9 }}>
        <StatCard label="本月打卡天數" value={dayData.filter(d=>!d.isFuture&&d.done>0).length} color={CLAY} t={t} />
        <StatCard label="全勤天數" value={dayData.filter(d=>!d.isFuture&&d.pct===1).length} color={SAGE} t={t} />
        <StatCard label="本月完成率" value={`${rateForDays(habits, today, today.getDate())}%`} color={AMETHYST} t={t} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   好友監督卡片（核心新功能）
   ══════════════════════════════════════════ */
function FriendHabitCard({ friend, t, onRemind, remCount }) {
  const [expanded, setExpanded] = useState(false);
  const today = new Date();
  const todayKey = toKey(today);
  const fHabits = (() => {
    // habits might be stringified if came from GAS
    if (typeof friend.habits === "string") {
      try { return JSON.parse(friend.habits); } catch { return []; }
    }
    return friend.habits || [];
  })();

  const fXP = computeUserXP({ habits: fHabits });
  const { level } = levelInfo(fXP);
  const plant = plantStage(level);
  const activeTitle = ALL_TITLES.find(tt => tt.id === (friend.activeTitle || "rookie")) || ALL_TITLES[0];

  const completedToday = fHabits.filter(h => (h.completions||[]).includes(todayKey)).length;
  const totalToday = fHabits.length;
  const todayPct = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;
  const weekRate = rateForDays(fHabits, today, 7);
  const monthRate = rateForDays(fHabits, today, 30);

  const todayColor = todayPct >= 80 ? SAGE : todayPct >= 50 ? AMETHYST : CLAY;

  // This week's days (Mon–Sun)
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(startOfWeek(today), i));
  const weekDayLabels = ["一","二","三","四","五","六","日"];

  return (
    <div style={{ background:t.card, border:`1px solid ${t.border}`, borderRadius:20, overflow:"hidden" }}>
      {/* ── Header row ── */}
      <div style={{ padding:"14px 16px", display:"flex", alignItems:"center", gap:10 }}>
        <Avatar user={friend} size={42} />
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:15, color:t.ink, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{friend.username}</div>
          <div style={{ fontSize:11.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>{plant.emoji} Lv.{level} · {activeTitle.emoji} {activeTitle.label}</div>
        </div>
        <div style={{ display:"flex", gap:5, flexShrink:0, alignItems:"center" }}>
          <button onClick={onRemind} disabled={remCount>=3}
            style={{ padding:"5px 9px", borderRadius:9, border:"none", background:remCount>=3?t.chip:`${CLAY}18`, color:remCount>=3?t.mutedSoft:CLAY, fontWeight:700, fontSize:11, cursor:remCount>=3?"not-allowed":"pointer", fontFamily:"Inter, sans-serif" }}>
            🔔 {remCount}/3
          </button>
          <button onClick={() => setExpanded(e => !e)}
            style={{ padding:"5px 10px", borderRadius:9, border:"none", background:t.chip, color:t.muted, fontWeight:700, fontSize:11, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>
            {expanded ? "收起 ▲" : "詳情 ▼"}
          </button>
        </div>
      </div>

      {/* ── Today summary bar ── */}
      <div style={{ padding:"0 16px 14px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
          <span style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:600 }}>
            今日完成 <span style={{ color:todayColor, fontFamily:"Fraunces, serif", fontSize:14 }}>{completedToday}</span> / {totalToday}
          </span>
          <span style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13, color:todayColor }}>{todayPct}%</span>
        </div>
        <ProgressBar value={todayPct} color={todayColor} t={t} height={6} />
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginTop:10 }}>
          <div style={{ background:t.cardAlt, borderRadius:10, padding:"8px 10px", textAlign:"center" }}>
            <div style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:14, color:AMETHYST }}>{weekRate}%</div>
            <div style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>本週完成率</div>
          </div>
          <div style={{ background:t.cardAlt, borderRadius:10, padding:"8px 10px", textAlign:"center" }}>
            <div style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:14, color:SAGE }}>{monthRate}%</div>
            <div style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>本月完成率</div>
          </div>
        </div>
      </div>

      {/* ── Expanded: per-habit detail ── */}
      {expanded && (
        <div style={{ borderTop:`1px solid ${t.border}`, padding:"14px 16px", display:"flex", flexDirection:"column", gap:12 }}>
          {fHabits.length === 0 && (
            <div style={{ textAlign:"center", color:t.muted, fontSize:13, fontFamily:"Inter, sans-serif", padding:"10px 0" }}>這位好友還沒有習慣</div>
          )}
          {fHabits.map(h => {
            const cat = CATEGORIES.find(c => c.key === h.category) || CATEGORIES[4];
            const completions = h.completions || [];
            const doneToday = completions.includes(todayKey);
            const streak = computeStreak(completions, today);
            const hWeekRate = rateForDays([h], today, 7);
            const hMonthRate = rateForDays([h], today, 30);

            return (
              <div key={h.id} style={{ background:t.cardAlt, borderRadius:14, padding:"12px 14px" }}>
                {/* Habit header */}
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                  <div style={{ width:28, height:28, borderRadius:"50%", border:`2px solid ${doneToday ? SAGE : t.borderStrong}`, background:doneToday ? SAGE : "transparent", display:"flex", alignItems:"center", justifyContent:"center", fontSize:13, color:"#fff", flexShrink:0 }}>
                    {doneToday ? "✓" : ""}
                  </div>
                  <span style={{ fontSize:18 }}>{h.emoji}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontFamily:"Inter, sans-serif", fontWeight:600, fontSize:13.5, color:t.ink, textDecoration:doneToday?"line-through":"none", opacity:doneToday?0.6:1 }}>{h.name}</div>
                    <div style={{ display:"flex", gap:6, marginTop:2, flexWrap:"wrap" }}>
                      <span style={{ fontSize:10.5, color:cat.color, fontWeight:700 }}>{cat.emoji} {cat.label}</span>
                      {streak > 1 && <span style={{ fontSize:10.5, color:CLAY, fontWeight:700 }}>🔥 {streak}天連續</span>}
                    </div>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    <div style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13, color:doneToday?SAGE:t.muted }}>{doneToday?"✅ 完成":"⏳ 未完成"}</div>
                  </div>
                </div>

                {/* This week mini calendar */}
                <div style={{ marginBottom:8 }}>
                  <div style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:600, marginBottom:5 }}>本週打卡</div>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:3 }}>
                    {weekDays.map((d, i) => {
                      const key = toKey(d);
                      const done = completions.includes(key);
                      const isFuture = d > today;
                      const isToday = key === todayKey;
                      return (
                        <div key={i} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:2 }}>
                          <div style={{ fontSize:9, color:isToday?CLAY:t.muted, fontFamily:"Inter, sans-serif", fontWeight:isToday?700:400 }}>{weekDayLabels[i]}</div>
                          <div style={{
                            width:"100%", aspectRatio:"1", borderRadius:5,
                            background: isFuture ? t.chip : done ? cat.color : t.borderStrong,
                            outline: isToday ? `2px solid ${CLAY}` : "none",
                            outlineOffset: 1,
                            display:"flex", alignItems:"center", justifyContent:"center",
                            fontSize:9, color:"#fff", fontWeight:700,
                          }}>
                            {done && !isFuture ? "✓" : ""}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Week/month rates */}
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
                  <div>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                      <span style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>本週</span>
                      <span style={{ fontSize:10.5, fontWeight:700, color:AMETHYST, fontFamily:"Fraunces, serif" }}>{hWeekRate}%</span>
                    </div>
                    <ProgressBar value={hWeekRate} color={AMETHYST} t={t} height={4} />
                  </div>
                  <div>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                      <span style={{ fontSize:10.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>本月</span>
                      <span style={{ fontSize:10.5, fontWeight:700, color:SAGE, fontFamily:"Fraunces, serif" }}>{hMonthRate}%</span>
                    </div>
                    <ProgressBar value={hMonthRate} color={SAGE} t={t} height={4} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════
   Auth Screen
   ══════════════════════════════════════════ */
function AuthScreen({ onLogin, t }) {
  const [tab, setTab] = useState("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [username, setUsername] = useState("");
  const [error, setError] = useState(""); const [forgotMode, setForgotMode] = useState(false); const [forgotMsg, setForgotMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const inputStyle = { width:"100%", padding:"12px 14px", borderRadius:12, border:`1px solid ${t.borderStrong}`, background:t.cardAlt, color:t.ink, fontSize:14, fontFamily:"Inter, sans-serif", outline:"none", boxSizing:"border-box" };
  const btnStyle = { width:"100%", height:56, padding:"0 13px", borderRadius:12, border:"none", background:busy?t.mutedSoft:`linear-gradient(135deg, ${CLAY}, ${CLAY_DEEP})`, color:"#FFFCFA", fontWeight:700, fontSize:14.5, cursor:busy?"default":"pointer", fontFamily:"Inter, sans-serif", marginTop:4 };

  // 登入：一律向後端 (Google Sheet) 驗證，密碼正確才能登入 → 換手機/換裝置也能用同帳號登入
  async function handleLogin() {
    setError("");
    if (!email.trim() || !password.trim()) { setError("請輸入 Email 與密碼"); return; }
    setBusy(true);
    const res = await gasLogin(email.trim(), password);
    setBusy(false);
    if (!res.ok) { setError(res.error || "Email 或密碼錯誤"); return; }
    const users = getAllUsers();
    const idx = users.findIndex(u => u.id === res.user.id);
    if (idx === -1) users.push(res.user); else users[idx] = { ...users[idx], ...res.user };
    saveAllUsers(users);
    saveSession(res.user.id);
    onLogin(res.user.id);
  }

  // 註冊：後端會檢查 email / username 是否已被使用（任一重複都禁止建立新帳號）
  async function handleRegister() {
    setError("");
    if (!username.trim() || !email.trim() || !password.trim()) { setError("請填寫所有欄位"); return; }
    if (password.length < 6) { setError("密碼至少 6 個字元"); return; }
    setBusy(true);
    const res = await gasRegister(username.trim(), email.trim(), password);
    setBusy(false);
    if (!res.ok) { setError(res.error || "此帳號已被註冊"); return; }
    const users = getAllUsers();
    users.push(res.user);
    saveAllUsers(users);
    saveSession(res.user.id);
    onLogin(res.user.id);
  }

  async function handleForgot() {
    setBusy(true);
    const res = await gasResetPassword(email.trim());
    setBusy(false);
    setForgotMsg(res.ok ? `✅ 已重設，暫時密碼為：${res.tempPassword}（請登入後盡快至個人檔案修改）` : (res.error || "找不到此 Email 對應的帳號"));
  }

  if (forgotMode) return (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
      <p style={{ color:t.ink, fontSize:14, fontFamily:"Inter, sans-serif", margin:0 }}>輸入你的 Email，找回密碼。</p>
      <input style={inputStyle} placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} type="email" />
      {forgotMsg && <p style={{ color:SAGE, fontSize:13, margin:0, fontFamily:"Inter, sans-serif" }}>{forgotMsg}</p>}
      <button style={btnStyle} disabled={busy} onClick={handleForgot}>{busy?"處理中…":"送出"}</button>
      <button onClick={()=>{setForgotMode(false);setForgotMsg("");}} style={{ background:"none", border:"none", color:t.muted, fontSize:13, cursor:"pointer", fontFamily:"Inter, sans-serif", padding:0 }}>← 返回登入</button>
    </div>
  );

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      {!GAS_CONFIGURED && (
        <p style={{ color:CLAY_DEEP, fontSize:12, margin:0, fontFamily:"Inter, sans-serif", lineHeight:1.5 }}>
          ⚠️ 尚未連接後端資料庫，帳號僅會存在本機，換裝置將無法登入。請設定 GAS_URL。
        </p>
      )}
      <div style={{ display:"flex", background:t.chip, borderRadius:12, padding:3, marginBottom:4 }}>
        {[["login","登入"],["register","註冊"]].map(([k,l]) => (
          <button key={k} onClick={()=>{setTab(k);setError("");}} style={{ flex:1, padding:"9px 0", borderRadius:10, border:"none", background:tab===k?t.card:"transparent", color:tab===k?t.ink:t.muted, fontWeight:700, fontSize:13, cursor:"pointer", fontFamily:"Inter, sans-serif", boxShadow:tab===k?"0 2px 8px rgba(0,0,0,0.10)":"none" }}>{l}</button>
        ))}
      </div>
      {tab==="register" && <input style={inputStyle} placeholder="使用者名稱" value={username} onChange={e=>setUsername(e.target.value)} />}
      <input style={inputStyle} placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} type="email" />
      <input style={inputStyle} placeholder="密碼" value={password} onChange={e=>setPassword(e.target.value)} type="password" />
      {error && <p style={{ color:CLAY_DEEP, fontSize:13, margin:0, fontFamily:"Inter, sans-serif" }}>{error}</p>}
      <button style={btnStyle} disabled={busy} onClick={tab==="login"?handleLogin:handleRegister}>{busy?"處理中…":(tab==="login"?"登入":"建立帳號")}</button>
      {tab==="login" && <button onClick={()=>setForgotMode(true)} style={{ background:"none", border:"none", color:t.muted, fontSize:13, cursor:"pointer", fontFamily:"Inter, sans-serif", padding:0 }}>忘記密碼？</button>}
    </div>
  );
}

/* ══════════════════════════════════════════
   Profile Screen
   ══════════════════════════════════════════ */
function ProfileScreen({ user, onBack, onSave, t }) {
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio||"");
  const [avatarPreset, setAvatarPreset] = useState(user.avatarPreset||"adventurer");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl||null);
  const fileRef = useRef(null);
  const inputStyle = { width:"100%", padding:"11px 13px", borderRadius:12, border:`1px solid ${t.borderStrong}`, background:t.cardAlt, color:t.ink, fontSize:14, fontFamily:"Inter, sans-serif", outline:"none", boxSizing:"border-box" };

  function handleFileChange(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = ev => setAvatarUrl(ev.target.result); reader.readAsDataURL(file);
  }
  function handleSave() { onSave({ username, bio, avatarPreset, avatarUrl }); onBack(); }

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
        <button onClick={onBack} style={{ background:"none", border:"none", color:t.muted, fontSize:13, cursor:"pointer", fontFamily:"Inter, sans-serif", padding:0 }}>← 返回</button>
        <span style={{ fontFamily:"Fraunces, serif", fontSize:18, fontWeight:600, color:t.ink }}>個人資料</span>
      </div>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10 }}>
        <Avatar user={{ ...user, username, bio, avatarPreset, avatarUrl }} size={72} />
        <button onClick={()=>fileRef.current?.click()} style={{ fontSize:12, color:CLAY, background:"none", border:"none", cursor:"pointer", fontFamily:"Inter, sans-serif", fontWeight:600 }}>上傳自訂頭像</button>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display:"none" }} />
      </div>
      <div>
        <div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", marginBottom:8, fontWeight:600 }}>預設角色</div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
          {DEFAULT_AVATARS.map(a => (
            <button key={a.id} onClick={()=>{setAvatarPreset(a.id);setAvatarUrl(null);}} style={{ padding:"6px 10px", borderRadius:10, border:`1.5px solid ${avatarPreset===a.id&&!avatarUrl?CLAY:t.border}`, background:avatarPreset===a.id&&!avatarUrl?`${CLAY}15`:t.chip, cursor:"pointer", fontSize:20 }}>{a.emoji}</button>
          ))}
        </div>
      </div>
      <div><div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", marginBottom:6, fontWeight:600 }}>使用者名稱</div><input style={inputStyle} value={username} onChange={e=>setUsername(e.target.value)} /></div>
      <div><div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", marginBottom:6, fontWeight:600 }}>Email（唯讀）</div><input style={{ ...inputStyle, opacity:0.6 }} value={user.email} readOnly /></div>
      <div><div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", marginBottom:6, fontWeight:600 }}>個人簡介</div><textarea style={{ ...inputStyle, height:72, resize:"none" }} value={bio} onChange={e=>setBio(e.target.value)} placeholder="簡單介紹一下自己…" /></div>
      <button onClick={handleSave} style={{ padding:"13px", borderRadius:14, border:"none", background:`linear-gradient(135deg, ${CLAY}, ${CLAY_DEEP})`, color:"#FFFCFA", fontWeight:700, fontSize:14, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>儲存</button>
    </div>
  );
}

/* ══════════════════════════════════════════
   Titles Screen
   ══════════════════════════════════════════ */
function TitlesScreen({ user, onBack, onUpdate, t }) {
  const coins = user.coins || 0;
  const unlocked = user.unlockedTitles || ["rookie"];
  const activeTitle = user.activeTitle || "rookie";
  const [, forceUpdate] = useState(0);

  function unlock(titleId) {
    const title = ALL_TITLES.find(t => t.id === titleId);
    if (!title || coins < title.cost || unlocked.includes(titleId)) return;
    onUpdate({ coins: coins - title.cost, unlockedTitles: [...unlocked, titleId] });
    forceUpdate(n=>n+1);
  }
  function activate(titleId) { onUpdate({ activeTitle: titleId }); forceUpdate(n=>n+1); }

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <button onClick={onBack} style={{ background:"none", border:"none", color:t.muted, fontSize:13, cursor:"pointer", fontFamily:"Inter, sans-serif", padding:0 }}>← 返回</button>
          <span style={{ fontFamily:"Fraunces, serif", fontSize:18, fontWeight:600, color:t.ink }}>稱號商店</span>
        </div>
        <CoinBadge coins={coins} />
      </div>
      <p style={{ fontSize:13, color:t.muted, fontFamily:"Inter, sans-serif", margin:0 }}>用金幣解鎖稱號，然後點選啟用顯示在你的個人資料。</p>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {ALL_TITLES.map(title => {
          const isUnlocked = unlocked.includes(title.id);
          const isActive = activeTitle === title.id;
          const canAfford = coins >= title.cost;
          return (
            <div key={title.id} style={{ background:t.card, border:`1.5px solid ${isActive?CLAY:isUnlocked?`${SAGE}55`:t.border}`, borderRadius:18, padding:"14px 16px", display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ fontSize:28, flexShrink:0 }}>{title.emoji}</div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:15, color:isUnlocked?t.ink:t.muted }}>{title.label}</div>
                <div style={{ fontSize:11.5, color:t.muted, fontFamily:"Inter, sans-serif", marginTop:2 }}>{title.desc}</div>
              </div>
              <div style={{ flexShrink:0 }}>
                {isUnlocked || title.cost===0 ? (
                  <button onClick={()=>activate(title.id)} disabled={isActive} style={{ padding:"6px 12px", borderRadius:10, border:"none", background:isActive?`${CLAY}18`:`${SAGE}18`, color:isActive?CLAY:SAGE, fontWeight:700, fontSize:12, cursor:isActive?"default":"pointer", fontFamily:"Inter, sans-serif" }}>{isActive?"✓ 使用中":"啟用"}</button>
                ) : (
                  <button onClick={()=>unlock(title.id)} disabled={!canAfford} style={{ padding:"6px 12px", borderRadius:10, border:"none", background:canAfford?`${COIN}20`:t.chip, color:canAfford?COIN:t.mutedSoft, fontWeight:700, fontSize:12, cursor:canAfford?"pointer":"not-allowed", fontFamily:"Inter, sans-serif" }}>🪙 {title.cost}</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   Friends Screen（Google Sheet 搜尋 + 監督）
   ══════════════════════════════════════════ */
function FriendsScreen({ user, onBack, t }) {
  const [tab, setTab] = useState("friends");
  const [searchEmail, setSearchEmail] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);
  // Cache GAS-fetched friend data (with habits) keyed by friendId
  const [friendCache, setFriendCache] = useState({});
  const [loadingFriend, setLoadingFriend] = useState(null);
  const [, forceUpdate] = useState(0);
  const today = new Date();

  function getLocalFriendIds() { return getUserById(user.id)?.friendIds || []; }

  // Merge local + cached GAS data for a friend
  function getFriendData(id) {
    return friendCache[id] || getUserById(id) || null;
  }

  // Fetch latest data for a friend from GAS (so we see their habits from any device)
  async function fetchFriendFromGAS(friendId, email) {
    if (!GAS_CONFIGURED || !email) return;
    setLoadingFriend(friendId);
    try {
      const data = await gasFetchByEmail(email);
      if (data && data.id !== user.id) {
        // parse habits if stringified
        if (typeof data.habits === "string") {
          try { data.habits = JSON.parse(data.habits); } catch { data.habits = []; }
        }
        setFriendCache(prev => ({ ...prev, [friendId]: data }));
      }
    } finally {
      setLoadingFriend(null);
    }
  }

  async function handleSearch() {
    setSearchError(""); setSearchResult(null);
    if (!searchEmail.trim()) return;
    setSearching(true);
    try {
      let found = null;
      if (GAS_CONFIGURED) {
        const u = await gasFetchByEmail(searchEmail.trim());
        found = (u && u.id !== user.id) ? u : null;
      }
      if (!found) {
        found = getAllUsers().find(u => u.email === searchEmail.trim() && u.id !== user.id) || null;
      }
      if (!found) { setSearchError("找不到此使用者"); }
      else { setSearchResult(found); }
    } finally { setSearching(false); }
  }

  function addFriend(friendId) {
    const u = getUserById(user.id); if (!u) return;
    const ids = u.friendIds || [];
    if (ids.length >= 50) { alert("好友上限 50 位"); return; }
    if (ids.includes(friendId)) { alert("已是好友"); return; }
    updateUser(user.id, { friendIds: [...ids, friendId] });
    // cache the search result so we can show their habits immediately
    if (searchResult) setFriendCache(prev => ({ ...prev, [friendId]: searchResult }));
    forceUpdate(n=>n+1); setSearchResult(null); setSearchEmail("");
  }
  function removeFriend(friendId) {
    const u = getUserById(user.id); if (!u) return;
    updateUser(user.id, { friendIds: (u.friendIds||[]).filter(id => id !== friendId) });
    forceUpdate(n=>n+1);
  }
  function sendReminder(friendId) {
    const reminders = loadJSON(REMINDERS_KEY, {});
    const key = `${user.id}_${friendId}_${toKey(today)}`;
    const count = reminders[key] || 0;
    if (count >= 3) { alert("今天已達每日提醒上限（3次）"); return; }
    reminders[key] = count + 1; saveJSON(REMINDERS_KEY, reminders);
    forceUpdate(n=>n+1); alert(`✅ 已向好友發送提醒！（今日第 ${count+1}/3 次）`);
  }
  function getReminderCount(friendId) { return loadJSON(REMINDERS_KEY, {})[`${user.id}_${friendId}_${toKey(today)}`] || 0; }

  const friendIds = getLocalFriendIds();

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        <button onClick={onBack} style={{ background:"none", border:"none", color:t.muted, fontSize:13, cursor:"pointer", fontFamily:"Inter, sans-serif", padding:0 }}>← 返回</button>
        <span style={{ fontFamily:"Fraunces, serif", fontSize:18, fontWeight:600, color:t.ink }}>好友 · 監督</span>
      </div>

      {/* GAS status badge */}
      <div style={{ background:GAS_CONFIGURED?`${SAGE}18`:`${GOLD}18`, border:`1px solid ${GAS_CONFIGURED?SAGE:GOLD}44`, borderRadius:10, padding:"8px 12px", fontSize:11.5, color:GAS_CONFIGURED?SAGE:GOLD, fontFamily:"Inter, sans-serif", fontWeight:600 }}>
        {GAS_CONFIGURED ? "✅ 已連線 Google Sheet，支援跨裝置搜尋與習慣同步" : "⚠️ 本機模式：請設定 GAS_URL 以支援跨手機搜尋"}
      </div>

      <div style={{ display:"flex", background:t.chip, borderRadius:12, padding:3 }}>
        {[["friends",`好友（${friendIds.length}/50）`],["add","新增好友"]].map(([k,l]) => (
          <button key={k} onClick={()=>setTab(k)} style={{ flex:1, padding:"8px 0", borderRadius:9, border:"none", background:tab===k?t.card:"transparent", color:tab===k?t.ink:t.muted, fontWeight:700, fontSize:12.5, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>{l}</button>
        ))}
      </div>

      {/* ── 新增好友 tab ── */}
      {tab === "add" && (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <p style={{ fontSize:13, color:t.muted, margin:0, fontFamily:"Inter, sans-serif" }}>
            輸入對方 Email 搜尋。{GAS_CONFIGURED ? "支援跨裝置！" : "目前限同一裝置。"}
          </p>
          <input
            value={searchEmail} onChange={e=>setSearchEmail(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&handleSearch()}
            placeholder="對方的 Email" type="email"
            style={{ width:"100%", padding:"12px 14px", borderRadius:12, border:`1px solid ${t.borderStrong}`, background:t.cardAlt, color:t.ink, fontSize:15, fontFamily:"Inter, sans-serif", outline:"none", boxSizing:"border-box" }}
          />
          <button onClick={handleSearch} disabled={searching}
            style={{ width:"100%", padding:"12px", borderRadius:12, border:"none", background:searching?t.chip:`linear-gradient(135deg,${CLAY},${CLAY_DEEP})`, color:searching?t.muted:"#FFFCFA", fontWeight:700, fontSize:14, cursor:searching?"not-allowed":"pointer", fontFamily:"Inter, sans-serif" }}>
            {searching ? "搜尋中…" : "🔍 搜尋好友"}
          </button>
          {searchError && <p style={{ color:CLAY_DEEP, fontSize:13, margin:0, fontFamily:"Inter, sans-serif", textAlign:"center" }}>{searchError}</p>}
          {searchResult && (
            <div style={{ background:t.card, border:`1.5px solid ${SAGE}55`, borderRadius:16, padding:"14px 16px" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
                <Avatar user={searchResult} size={44} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:700, fontSize:15, color:t.ink, fontFamily:"Fraunces, serif" }}>{searchResult.username}</div>
                  <div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{searchResult.email}</div>
                  {searchResult._fromGAS && <div style={{ fontSize:11, color:SAGE, fontFamily:"Inter, sans-serif", marginTop:2 }}>✅ 從 Google Sheet 找到</div>}
                </div>
              </div>
              <button onClick={()=>addFriend(searchResult.id)}
                style={{ width:"100%", padding:"10px", borderRadius:10, border:"none", background:`${SAGE}22`, color:SAGE, fontWeight:700, fontSize:13.5, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>
                ＋ 加入好友
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── 好友列表 tab ── */}
      {tab === "friends" && (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {friendIds.length === 0 && (
            <div style={{ textAlign:"center", color:t.muted, fontSize:13.5, padding:"30px 0", fontFamily:"Inter, sans-serif" }}>還沒有好友，去新增吧！</div>
          )}
          {friendIds.map(fid => {
            const fData = getFriendData(fid);
            const remCount = getReminderCount(fid);
            if (!fData) return (
              <div key={fid} style={{ background:t.card, border:`1px solid ${t.border}`, borderRadius:18, padding:"14px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:10 }}>
                <div style={{ color:t.muted, fontSize:13, fontFamily:"Inter, sans-serif" }}>
                  {loadingFriend===fid ? "載入中…" : "⚠️ 找不到好友資料（可能在其他裝置）"}
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  {GAS_CONFIGURED && (
                    <button onClick={()=>{ /* need email — prompt */ alert("請至「新增好友」重新搜尋對方 Email，資料會自動更新"); }}
                      style={{ padding:"5px 10px", borderRadius:9, border:"none", background:`${AMETHYST}18`, color:AMETHYST, fontWeight:700, fontSize:11, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>
                      🔄 重新載入
                    </button>
                  )}
                  <button onClick={()=>removeFriend(fid)}
                    style={{ padding:"5px 10px", borderRadius:9, border:"none", background:`${CLAY_DEEP}14`, color:CLAY_DEEP, fontWeight:700, fontSize:11, cursor:"pointer" }}>移除</button>
                </div>
              </div>
            );
            return (
              <div key={fid}>
                {/* Refresh from GAS button */}
                {GAS_CONFIGURED && fData.email && (
                  <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:4 }}>
                    <button onClick={()=>fetchFriendFromGAS(fid, fData.email)} disabled={loadingFriend===fid}
                      style={{ padding:"4px 10px", borderRadius:8, border:"none", background:t.chip, color:t.muted, fontSize:11, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>
                      {loadingFriend===fid ? "同步中…" : "🔄 同步最新習慣"}
                    </button>
                  </div>
                )}
                <FriendHabitCard
                  friend={fData}
                  t={t}
                  onRemind={() => sendReminder(fid)}
                  remCount={remCount}
                />
                <div style={{ display:"flex", justifyContent:"flex-end", marginTop:4 }}>
                  <button onClick={()=>removeFriend(fid)}
                    style={{ padding:"4px 10px", borderRadius:8, border:"none", background:`${CLAY_DEEP}14`, color:CLAY_DEEP, fontWeight:700, fontSize:11, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>
                    移除好友
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════
   Habit Form Sheet
   ══════════════════════════════════════════ */
function HabitFormSheet({ initial, onClose, onSave, t }) {
  const [name, setName] = useState(initial?.name||"");
  const [emoji, setEmoji] = useState(initial?.emoji||"🎯");
  const [category, setCategory] = useState(initial?.category||"growth");
  return (
    <div style={{ position:"fixed", inset:0, background:t.overlay, backdropFilter:"blur(2px)", display:"flex", alignItems:"flex-end", justifyContent:"center", zIndex:55 }} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"100%", maxWidth:"100vw", background:t.card, borderRadius:"24px 24px 0 0", padding:"20px 16px max(env(safe-area-inset-bottom,28px),28px)", boxShadow:"0 -10px 40px rgba(0,0,0,0.25)", maxHeight:"90dvh", overflowY:"auto", boxSizing:"border-box" }}>
        <div style={{ fontFamily:"Fraunces, serif", fontSize:18, fontWeight:600, color:t.ink, marginBottom:16 }}>{initial?"編輯習慣":"新增習慣"}</div>
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:600, marginBottom:6 }}>習慣名稱</div>
          <input value={name} onChange={e=>setName(e.target.value)} placeholder="例：每天喝水 2 公升" style={{ width:"100%", padding:"11px 13px", borderRadius:12, border:`1px solid ${t.borderStrong}`, background:t.cardAlt, color:t.ink, fontSize:15, fontFamily:"Inter, sans-serif", outline:"none", boxSizing:"border-box" }} />
        </div>
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:600, marginBottom:8 }}>選擇 Emoji</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {EMOJI_CHOICES.map(e=><button key={e} onClick={()=>setEmoji(e)} style={{ width:40, height:40, borderRadius:10, border:`1.5px solid ${emoji===e?CLAY:t.border}`, background:emoji===e?`${CLAY}18`:t.chip, fontSize:20, cursor:"pointer" }}>{e}</button>)}
          </div>
        </div>
        <div style={{ marginBottom:20 }}>
          <div style={{ fontSize:12, color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:600, marginBottom:8 }}>類別</div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            {CATEGORIES.map(c=><button key={c.key} onClick={()=>setCategory(c.key)} style={{ padding:"7px 13px", borderRadius:10, border:"none", background:category===c.key?`${c.color}22`:t.chip, boxShadow:category===c.key?`inset 0 0 0 1.5px ${c.color}`:"none", color:category===c.key?c.color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:700, fontSize:12.5, cursor:"pointer" }}>{c.emoji} {c.label}</button>)}
          </div>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={onClose} style={{ flex:1, padding:"13px", borderRadius:14, border:`1px solid ${t.borderStrong}`, background:"transparent", color:t.ink, fontWeight:700, fontSize:14, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>取消</button>
          <button onClick={()=>{if(name.trim()){onSave({name:name.trim(),emoji,category});onClose();}}} style={{ flex:2, padding:"13px", borderRadius:14, border:"none", background:`linear-gradient(135deg,${CLAY},${CLAY_DEEP})`, color:"#FFFCFA", fontWeight:700, fontSize:14, cursor:"pointer", fontFamily:"Inter, sans-serif" }}>{initial?"儲存":"新增"}</button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   Stats View
   ══════════════════════════════════════════ */
function StatsView({ habits, t }) {
  const today = new Date();
  if (!habits.length) return <div style={{ textAlign:"center", color:t.muted, fontSize:13.5, padding:"40px 0", fontFamily:"Inter, sans-serif" }}>還沒有習慣資料</div>;
  const totalCheckins = habits.reduce((s,h)=>s+(h.completions||[]).length,0);
  const longestStreak = habits.reduce((m,h)=>{
    let best=0,run=0;
    const sorted=[...(h.completions||[])].sort();
    for(let i=0;i<sorted.length;i++){
      if(i>0&&(new Date(sorted[i])-new Date(sorted[i-1]))/86400000===1){run++;}else{run=1;}
      best=Math.max(best,run);
    }
    return Math.max(m,best);
  },0);
  const todayRate=rateForDays(habits,today,1);
  const weekRate=rateForDays(habits,today,7);
  const monthRate=rateForDays(habits,today,30);
  const catStats=CATEGORIES.map(c=>{const ch=habits.filter(h=>h.category===c.key);if(!ch.length)return null;return{...c,count:ch.length,rate:rateForDays(ch,today,30)};}).filter(Boolean);
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
        <StatCard label="總打卡次數" value={totalCheckins} color={CLAY} t={t} />
        <StatCard label="最長連續天數" value={`${longestStreak}天`} color={GOLD} t={t} />
      </div>
      <div style={{ background:t.card, border:`1px solid ${t.border}`, borderRadius:18, padding:"16px" }}>
        <div style={{ fontFamily:"Fraunces, serif", fontSize:14, fontWeight:600, color:t.ink, marginBottom:14 }}>完成率</div>
        {[["今日完成率",todayRate,CLAY],["本週完成率",weekRate,AMETHYST],["本月完成率",monthRate,SAGE]].map(([label,val,color])=>(
          <div key={label} style={{ marginBottom:12 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
              <span style={{ fontSize:12.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>{label}</span>
              <span style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13.5, color }}>{val}%</span>
            </div>
            <ProgressBar value={val} color={color} t={t} height={7} />
          </div>
        ))}
      </div>
      {catStats.length>0 && (
        <div style={{ background:t.card, border:`1px solid ${t.border}`, borderRadius:18, padding:"16px" }}>
          <div style={{ fontFamily:"Fraunces, serif", fontSize:14, fontWeight:600, color:t.ink, marginBottom:14 }}>分類概覽（近30天）</div>
          {catStats.map(c=>(
            <div key={c.key} style={{ marginBottom:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                <span style={{ fontSize:12.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>{c.emoji} {c.label} <span style={{ opacity:0.6 }}>({c.count}個)</span></span>
                <span style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13.5, color:c.color }}>{c.rate}%</span>
              </div>
              <ProgressBar value={c.rate} color={c.color} t={t} height={6} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════
   Main App
   ══════════════════════════════════════════ */
export default function App() {
  const [darkMode, setDarkMode] = useState(()=>loadJSON("rpg:dark",false));
  const t = darkMode ? DARK : LIGHT;
  const [screen, setScreen] = useState("auth");
  const [userId, setUserId] = useState(null);
  const [user, setUser] = useState(null);
  const [subScreen, setSubScreen] = useState(null);
  const [view, setView] = useState("today");
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [coinToast, setCoinToast] = useState(null);
  const [, forceUpdate] = useState(0);

  useEffect(()=>{
    const session=getCurrentSession();
    if(session){
      const u=getUserById(session);
      if(u){
        setUserId(session);setUser(u);setScreen("home");
        // 換裝置或在其他裝置更新過資料時，回來同步一次最新版本
        if (GAS_CONFIGURED && u.email) {
          gasFetchByEmail(u.email).then(remote=>{
            if(remote && remote.id===session){
              updateUser(session, remote);
              setUser(getUserById(session));
            }
          });
        }
      }
    }
  },[]);
  useEffect(()=>{saveJSON("rpg:dark",darkMode);},[darkMode]);

  function refreshUser() { const u=getUserById(userId); if(u){setUser({...u});forceUpdate(n=>n+1);} }
  function showCoinGain(amount,reason) { setCoinToast({amount,reason,id:Date.now()}); setTimeout(()=>setCoinToast(null),2200); }
  function handleLogin(uid) { const u=getUserById(uid); setUserId(uid); setUser(u); setScreen("home"); }
  function handleLogout() { clearSession(); setUserId(null); setUser(null); setScreen("auth"); setSubScreen(null); setView("today"); }
  function handleSaveProfile(patch) {
    updateUser(userId,patch); refreshUser();
    const updated = getUserById(userId);
    if (updated) gasSyncUser(updated);
  }
  function handleUpdateUser(patch) { updateUser(userId,patch); refreshUser(); }

  /* ── Anti-cheat toggle ── */
  function toggleHabit(habitId) {
    const u=getUserById(userId); if(!u) return;
    const today=toKey(new Date());
    let coinEarned=0;
    const habits=(u.habits||[]).map(h=>{
      if(h.id!==habitId) return h;
      const completions=h.completions||[];
      const rewardedDays=h.rewardedDays||[];
      const alreadyDone=completions.includes(today);
      if(alreadyDone){
        return {...h,completions:completions.filter(d=>d!==today)};
      } else {
        if(!rewardedDays.includes(today)){
          coinEarned=COINS_PER_CHECKIN;
          return {...h,completions:[...completions,today],rewardedDays:[...rewardedDays,today]};
        }
        return {...h,completions:[...completions,today]};
      }
    });
    updateUser(userId,{habits});
    if(coinEarned>0){ updateUser(userId,{coins:(u.coins||0)+coinEarned}); showCoinGain(coinEarned,"習慣打卡"); }
    const updatedU=getUserById(userId);
    const challenge=getWeekChallenge(updatedU?.habits||[],new Date());
    if(challenge?.complete){
      const claimed=(updatedU?.claimedChallenges||[]).includes(challenge.wsKey);
      if(!claimed){
        updateUser(userId,{coins:(updatedU?.coins||0)+COINS_CHALLENGE_COMPLETE,claimedChallenges:[...(updatedU?.claimedChallenges||[]),challenge.wsKey]});
        setTimeout(()=>showCoinGain(COINS_CHALLENGE_COMPLETE,"本週挑戰達成！"),400);
      }
    }
    refreshUser();
    // Sync to GAS so friends can see updated habits
    const finalUser = getUserById(userId);
    if(finalUser) gasSyncUser(finalUser);
  }

  function addHabit(data) {
    const u=getUserById(userId); if(!u) return;
    const newHabit={id:`h_${Date.now()}`,...data,completions:[],rewardedDays:[],createdAt:new Date().toISOString()};
    updateUser(userId,{habits:[...(u.habits||[]),newHabit]}); refreshUser();
    const updated=getUserById(userId); if(updated) gasSyncUser(updated);
  }
  function saveEditHabit(habitId,data) {
    const u=getUserById(userId); if(!u) return;
    updateUser(userId,{habits:(u.habits||[]).map(h=>h.id===habitId?{...h,...data}:h)}); refreshUser();
    const updated=getUserById(userId); if(updated) gasSyncUser(updated);
  }
  function deleteHabit(habitId) {
    const u=getUserById(userId); if(!u) return;
    updateUser(userId,{habits:(u.habits||[]).filter(h=>h.id!==habitId)}); refreshUser();
  }

  if(screen==="auth") return (
    <div style={{ width:"100%", minHeight:"100vh", background:t.bg, fontFamily:"Inter, sans-serif", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <style>{FONT_IMPORT+`* { box-sizing:border-box; } html,body,#root { margin:0; width:100%; min-height:100vh; }`}</style>
      <div style={{ width:"100%", maxWidth:480, padding:"clamp(24px,8vw,60px) clamp(16px,4vw,32px) 40px" }}>
        <div style={{ textAlign:"center", marginBottom:36 }}>
          <div style={{ fontSize:52, marginBottom:8 }}>🌱</div>
          <h1 style={{ fontFamily:"Fraunces, serif", fontSize:32, fontWeight:700, color:t.ink, margin:"0 0 6px" }}>Daily RPG</h1>
          <p style={{ color:t.muted, fontSize:14, margin:0 }}>習慣養成冒險旅程</p>
        </div>
        <div style={{ background:t.card, borderRadius:16, padding:"24px 22px", boxShadow:"0 8px 32px rgba(0,0,0,0.08)" }}>
          <AuthScreen onLogin={handleLogin} t={t} />
        </div>
      </div>
    </div>
  );

  if(!user) return null;

  const today=new Date(); const todayKey=toKey(today);
  const habits=user.habits||[];
  const xp=computeUserXP(user); const {level,pct:levelPct}=levelInfo(xp);
  const plant=plantStage(level); const coins=user.coins||0;
  const activeTitle=ALL_TITLES.find(tt=>tt.id===(user.activeTitle||"rookie"))||ALL_TITLES[0];
  const challenge=getWeekChallenge(habits,today);
  const challengeClaimed=challenge&&(user.claimedChallenges||[]).includes(challenge.wsKey);
  const completedToday=habits.filter(h=>(h.completions||[]).includes(todayKey)).length;
  const todayPct=habits.length>0?Math.round((completedToday/habits.length)*100):0;
  const weekPct=rateForDays(habits,today,7);
  const monthPct=rateForDays(habits,today,30);

  const subScreenWrapper=(child)=>(
    <div style={{ width:"100%", minHeight:"100vh", background:t.bg, display:"flex", justifyContent:"center" }}>
      <style>{FONT_IMPORT+`* { box-sizing:border-box; } html,body,#root { margin:0; width:100%; min-height:100vh; }`}</style>
      <div style={{ width:"100%", maxWidth:720, padding:"clamp(20px,5vw,32px) clamp(16px,4vw,32px) 80px" }}>{child}</div>
    </div>
  );

  if(subScreen==="profile") return subScreenWrapper(<ProfileScreen user={user} onBack={()=>setSubScreen(null)} onSave={handleSaveProfile} t={t} />);
  if(subScreen==="friends") return subScreenWrapper(<FriendsScreen user={user} onBack={()=>{setSubScreen(null);refreshUser();}} t={t} />);
  if(subScreen==="titles") return subScreenWrapper(<TitlesScreen user={user} onBack={()=>{setSubScreen(null);refreshUser();}} onUpdate={handleUpdateUser} t={t} />);

  const VIEWS=[["today","今天"],["week","本週"],["month","本月"],["stats","統計"]];

  return (
    <div style={{ width:"100%", minHeight:"100vh", background:t.bg, display:"flex", justifyContent:"center", fontFamily:"Inter, sans-serif" }}>
      <style>{FONT_IMPORT+`
        @keyframes fade-in{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}
        @keyframes coin-pop{0%{opacity:0;transform:translateX(-50%) translateY(0);}15%{opacity:1;}80%{opacity:1;transform:translateX(-50%) translateY(-32px);}100%{opacity:0;transform:translateX(-50%) translateY(-40px);}}
        * { box-sizing:border-box; } html,body,#root { margin:0; width:100%; min-height:100vh; }
      `}</style>

      {coinToast&&(
        <div key={coinToast.id} style={{ position:"fixed", top:70, left:"50%", transform:"translateX(-50%)", zIndex:99, background:`${COIN}ee`, color:"#fff", padding:"8px 18px", borderRadius:20, fontFamily:"Fraunces, serif", fontWeight:700, fontSize:14, whiteSpace:"nowrap", animation:"coin-pop 2.2s ease forwards", pointerEvents:"none" }}>
          🪙 +{coinToast.amount} {coinToast.reason}
        </div>
      )}

      <div style={{ width:"100%", maxWidth:960, padding:"clamp(20px,5vw,32px) clamp(16px,4vw,32px) 100px" }}>
        {/* Header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, minWidth:0, flex:1 }}>
            <button onClick={()=>setSubScreen("profile")} style={{ background:"none", border:"none", cursor:"pointer", padding:0, flexShrink:0 }}><Avatar user={user} size={42} /></button>
            <div style={{ minWidth:0 }}>
              <div style={{ fontFamily:"Fraunces, serif", fontSize:17, fontWeight:600, color:t.ink, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{user.username}</div>
              <div style={{ fontSize:11.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>{activeTitle.emoji} {activeTitle.label} · {plant.emoji} Lv.{level}</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:5, alignItems:"center", flexShrink:0 }}>
            <button onClick={()=>setSubScreen("titles")} style={{ display:"flex", alignItems:"center", gap:4, border:`1px solid ${COIN}55`, background:`${COIN}15`, borderRadius:10, padding:"5px 9px", cursor:"pointer" }}>
              <span style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13, color:COIN }}>🪙 {coins}</span>
            </button>
            <button onClick={()=>setSubScreen("friends")} style={{ border:"none", background:t.chip, borderRadius:10, width:34, height:34, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", fontSize:15 }}>👥</button>
            <button onClick={()=>setDarkMode(v=>!v)} style={{ border:"none", background:t.chip, borderRadius:10, width:34, height:34, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", fontSize:14 }}>{darkMode?"☀️":"🌙"}</button>
            <button onClick={handleLogout} style={{ border:"none", background:t.chip, borderRadius:10, padding:"0 9px", height:34, cursor:"pointer", color:t.muted, fontFamily:"Inter, sans-serif", fontWeight:700, fontSize:12 }}>登出</button>
          </div>
        </div>

        {/* XP bar */}
        <div style={{ display:"flex", alignItems:"center", gap:10, background:t.card, border:`1px solid ${t.border}`, borderRadius:16, padding:"10px 14px", marginBottom:12 }}>
          <div style={{ fontSize:26 }}>{plant.emoji}</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
              <span style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13, color:t.ink }}>Lv.{level} · {plant.label}</span>
              <span style={{ fontSize:11, color:t.muted, fontFamily:"Inter, sans-serif" }}>{xp} XP</span>
            </div>
            <ProgressBar value={levelPct} color={AMETHYST} t={t} height={6} />
          </div>
        </div>

        {/* Today progress banner */}
        {view==="today"&&habits.length>0&&<TodayProgressBanner habits={habits} todayKey={todayKey} t={t} />}

        {/* Weekly challenge */}
        {challenge&&view!=="month"&&(
          <div style={{ background:t.card, border:`1.5px solid ${challengeClaimed?`${SAGE}55`:`${CLAY}33`}`, borderRadius:18, padding:"14px 16px", marginBottom:12 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10, gap:8 }}>
              <span style={{ fontFamily:"Inter, sans-serif", fontWeight:700, fontSize:12.5, color:t.ink, flex:1, minWidth:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>🎯 本週：{challenge.habit.emoji} {challenge.habit.name}</span>
              <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
                {challengeClaimed&&<span style={{ fontSize:11, color:SAGE, fontWeight:700, fontFamily:"Inter, sans-serif" }}>✅ 已領</span>}
                <span style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:13, color:CLAY }}>{challenge.countDone}/7</span>
              </div>
            </div>
            <div style={{ display:"flex", gap:4 }}>
              {challenge.days.map((d,i)=>{const isFuture=d>today;const done=(challenge.habit.completions||[]).includes(toKey(d));return<div key={i} style={{ flex:1, height:7, borderRadius:4, background:isFuture?t.chip:done?CLAY:t.borderStrong, transition:"background 0.3s ease" }}/>;})}
            </div>
            {challenge.complete&&<div style={{ marginTop:8, fontSize:12, color:SAGE, fontWeight:700, fontFamily:"Inter, sans-serif" }}>🏅 本週挑戰達成！{!challengeClaimed?"（🪙 ×30 已發）":""}</div>}
            {!challenge.complete&&<div style={{ marginTop:6, fontSize:11.5, color:t.muted, fontFamily:"Inter, sans-serif" }}>完成 7 天獲得 🪙 ×30</div>}
          </div>
        )}

        {/* View tabs */}
        <div style={{ display:"flex", background:t.chip, borderRadius:14, padding:4, marginBottom:12 }}>
          {VIEWS.map(([k,l])=>(
            <button key={k} onClick={()=>setView(k)} style={{ flex:1, padding:"9px 0", borderRadius:10, border:"none", background:view===k?t.card:"transparent", boxShadow:view===k?"0 2px 8px rgba(0,0,0,0.12)":"none", color:view===k?t.ink:t.muted, fontWeight:700, fontSize:12, cursor:"pointer", transition:"all 0.2s ease", fontFamily:"Inter, sans-serif" }}>{l}</button>
          ))}
        </div>

        {/* Today stat cards */}
        {habits.length>0&&view==="today"&&(
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:12 }}>
            {[["今日",`${todayPct}%`,CLAY],["本週",`${weekPct}%`,AMETHYST],["本月",`${monthPct}%`,SAGE]].map(([l,v,c])=>(
              <div key={l} style={{ background:t.card, border:`1px solid ${t.border}`, borderRadius:14, padding:"10px 8px", textAlign:"center" }}>
                <div style={{ fontFamily:"Fraunces, serif", fontWeight:700, fontSize:18, color:c }}>{v}</div>
                <div style={{ fontSize:11, color:t.muted, fontFamily:"Inter, sans-serif", marginTop:2 }}>{l}完成率</div>
                <div style={{ marginTop:5 }}><ProgressBar value={parseInt(v)} color={c} t={t} height={4} /></div>
              </div>
            ))}
          </div>
        )}

        {/* Main content */}
        {view==="stats" ? <StatsView habits={habits} t={t} />
        : view==="month" ? <div style={{ animation:"fade-in 0.3s ease" }}><MonthHeatmap habits={habits} t={t} /></div>
        : habits.length===0 ? (
          <div style={{ textAlign:"center", padding:"48px 20px", animation:"fade-in 0.4s ease" }}>
            <div style={{ fontSize:52, marginBottom:12 }}>🌱</div>
            <div style={{ fontFamily:"Fraunces, serif", fontSize:18, fontWeight:600, color:t.ink, marginBottom:6 }}>冒險從第一步開始</div>
            <div style={{ color:t.muted, fontSize:13.5, fontFamily:"Inter, sans-serif" }}>新增你的第一個習慣，開始養成旅程！</div>
          </div>
        ) : (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))", gap:10, animation:"fade-in 0.3s ease" }}>
            {habits.map(h=>{
              const cat=CATEGORIES.find(c=>c.key===h.category)||CATEGORIES[4];
              const done=(h.completions||[]).includes(todayKey);
              const alreadyRewarded=(h.rewardedDays||[]).includes(todayKey);
              const streak=computeStreak(h.completions||[],today);
              const weekR=rateForDays([h],today,7);
              const monthR=rateForDays([h],today,30);
              const isWeekView=view==="week";
              return (
                <div key={h.id} style={{ position:"relative", borderRadius:20, background:done?`linear-gradient(135deg,${SAGE}22,${SAGE}10)`:t.card, border:done?`1px solid ${SAGE}55`:`1px solid ${t.border}`, borderLeft:`4px solid ${cat.color}`, boxShadow:"0 1px 2px rgba(0,0,0,0.04),0 8px 20px -12px rgba(0,0,0,0.18)", transition:"all 0.3s ease", overflow:"hidden" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10, padding:"14px 12px 14px 10px" }}>
                    <button onClick={()=>toggleHabit(h.id)} style={{ width:36, height:36, borderRadius:"50%", border:`2px solid ${done?SAGE:t.borderStrong}`, background:done?SAGE:"transparent", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", flexShrink:0, fontSize:15, color:"#fff", transition:"all 0.25s ease", position:"relative" }}>
                      {done?"✓":""}
                      {!done&&alreadyRewarded&&<span style={{ position:"absolute", top:-4, right:-4, fontSize:9, background:GOLD, borderRadius:999, padding:"1px 4px", color:"#fff", fontWeight:700 }}>已領</span>}
                    </button>
                    <div style={{ fontSize:22, flexShrink:0 }}>{h.emoji}</div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontFamily:"Inter, sans-serif", fontWeight:600, fontSize:14, color:t.ink, textDecoration:done?"line-through":"none", opacity:done?0.65:1 }}>{h.name}</div>
                      <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:2, flexWrap:"wrap" }}>
                        <span style={{ fontSize:11, color:cat.color, fontWeight:700 }}>{cat.emoji} {cat.label}</span>
                        {streak>1&&<span style={{ fontSize:11, color:CLAY, fontWeight:700 }}>🔥 {streak}天</span>}
                        {isWeekView&&<span style={{ fontSize:11, color:AMETHYST, fontWeight:700 }}>本週 {weekR}%</span>}
                        {view==="month"&&<span style={{ fontSize:11, color:SAGE, fontWeight:700 }}>本月 {monthR}%</span>}
                      </div>
                    </div>
                    <div style={{ display:"flex", gap:5, flexShrink:0 }}>
                      <button onClick={()=>setEditingHabit(h)} style={{ background:t.chip, border:"none", borderRadius:8, width:28, height:28, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", fontSize:12 }}>✏️</button>
                      <button onClick={()=>deleteHabit(h.id)} style={{ background:`${CLAY_DEEP}14`, border:"none", borderRadius:8, width:28, height:28, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", fontSize:12 }}>🗑️</button>
                    </div>
                  </div>
                  {isWeekView&&(
                    <div style={{ display:"flex", gap:3, padding:"0 14px 10px" }}>
                      {Array.from({length:7}).map((_,i)=>{
                        const d=addDays(startOfWeek(today),i);
                        const doneDay=(h.completions||[]).includes(toKey(d));
                        const fut=d>today;
                        return<div key={i} style={{ flex:1, height:5, borderRadius:3, background:fut?t.chip:doneDay?cat.color:t.borderStrong }}/>;
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* FAB */}
        <button onClick={()=>setShowAddHabit(true)} style={{ position:"fixed", bottom:28, left:"50%", transform:"translateX(-50%)", display:"flex", alignItems:"center", gap:8, padding:"14px 22px", borderRadius:30, border:"none", background:`linear-gradient(135deg,${CLAY},${CLAY_DEEP})`, color:"#FFFCFA", fontWeight:700, fontSize:14.5, cursor:"pointer", boxShadow:`0 10px 28px -8px ${CLAY_DEEP}99`, zIndex:30, fontFamily:"Inter, sans-serif", whiteSpace:"nowrap" }}>
          ＋ 新增習慣
        </button>
      </div>

      {showAddHabit&&<HabitFormSheet onClose={()=>setShowAddHabit(false)} onSave={addHabit} t={t} />}
      {editingHabit&&<HabitFormSheet initial={editingHabit} onClose={()=>setEditingHabit(null)} onSave={(data)=>{saveEditHabit(editingHabit.id,data);setEditingHabit(null);}} t={t} />}
    </div>
  );
}
