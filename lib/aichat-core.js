// ⛔ ไฟล์สร้างอัตโนมัติ ห้ามแก้ด้วยมือ — ต้นทาง: ChoiceMart-th/choiceordersystem scripts/aichat-core-entry.ts
// สร้างใหม่: (ในโฟลเดอร์ Choice) node scripts/build-aichat-core.mjs · md5 ของเนื้อไฟล์: 235a600f04b2a71210597d9e9c8bf5cd
// แกนกลาง AI ตอบแชท: เวลาทำการ · ตัวตรวจคำตอบ · คำสั่งให้สมอง · หาสินค้าจากประโยคลูกค้า · ตอบครบวงจร
// app/lib/agentCycle.ts
var YEAR_MIN = 2020;
var YEAR_MAX = 2100;
function checkDateStr(s) {
  const v = String(s ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return { ok: false, reason: `"${v}" \u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A \u0E1B\u0E35-\u0E40\u0E14\u0E37\u0E2D\u0E19-\u0E27\u0E31\u0E19 \u0E40\u0E0A\u0E48\u0E19 2026-08-16` };
  const y = +v.slice(0, 4), mo = +v.slice(5, 7), d = +v.slice(8, 10);
  if (y > YEAR_MAX || y < YEAR_MIN) {
    return { ok: false, reason: `"${v}" \u0E1B\u0E35\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19 \u0E04.\u0E28. (\u0E40\u0E0A\u0E48\u0E19 ${(/* @__PURE__ */ new Date()).getUTCFullYear()}) \u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48 \u0E1E.\u0E28.` };
  }
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return { ok: false, reason: `"${v}" \u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E17\u0E35\u0E48\u0E21\u0E35\u0E2D\u0E22\u0E39\u0E48\u0E08\u0E23\u0E34\u0E07` };
  }
  return { ok: true, reason: "" };
}

// app/lib/aiChatHours.ts
var DEFAULT_OFFICE = { open: "08:00", close: "17:00", closedWeekdays: [0], closedDates: [] };
var TH_PUBLIC_HOLIDAYS = {
  2027: [
    "2027-01-01",
    "2027-02-22",
    "2027-04-06",
    "2027-04-13",
    "2027-04-14",
    "2027-04-15",
    "2027-05-03",
    "2027-05-04",
    "2027-05-20",
    "2027-06-03",
    "2027-07-19",
    "2027-07-28",
    "2027-08-12",
    "2027-10-13",
    "2027-10-25",
    "2027-12-06",
    "2027-12-10",
    "2027-12-31"
  ]
};
var TZ_MS = 7 * 36e5;
var DAY_MS = 864e5;
var WD = ["\u0E2D\u0E32\u0E17\u0E34\u0E15\u0E22\u0E4C", "\u0E08\u0E31\u0E19\u0E17\u0E23\u0E4C", "\u0E2D\u0E31\u0E07\u0E04\u0E32\u0E23", "\u0E1E\u0E38\u0E18", "\u0E1E\u0E24\u0E2B\u0E31\u0E2A\u0E1A\u0E14\u0E35", "\u0E28\u0E38\u0E01\u0E23\u0E4C", "\u0E40\u0E2A\u0E32\u0E23\u0E4C"];
var MON = ["\u0E21.\u0E04.", "\u0E01.\u0E1E.", "\u0E21\u0E35.\u0E04.", "\u0E40\u0E21.\u0E22.", "\u0E1E.\u0E04.", "\u0E21\u0E34.\u0E22.", "\u0E01.\u0E04.", "\u0E2A.\u0E04.", "\u0E01.\u0E22.", "\u0E15.\u0E04.", "\u0E1E.\u0E22.", "\u0E18.\u0E04."];
function bkk(ms) {
  const d = new Date(ms + TZ_MS);
  return { ymd: d.toISOString().slice(0, 10), year: d.getUTCFullYear(), wd: d.getUTCDay(), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
function hm(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s ?? "").trim());
  if (!m) return null;
  const h = +m[1], mi = +m[2];
  return h <= 23 && mi <= 59 ? h * 60 + mi : null;
}
function checkOfficeCfg(c) {
  const o = hm(c?.open), cl = hm(c?.close);
  if (o == null || cl == null) return { ok: false, reason: "\u0E40\u0E27\u0E25\u0E32\u0E40\u0E1B\u0E34\u0E14/\u0E1B\u0E34\u0E14\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19 HH:MM" };
  if (cl <= o) return { ok: false, reason: "\u0E40\u0E27\u0E25\u0E32\u0E1B\u0E34\u0E14\u0E15\u0E49\u0E2D\u0E07\u0E2B\u0E25\u0E31\u0E07\u0E40\u0E27\u0E25\u0E32\u0E40\u0E1B\u0E34\u0E14" };
  if (!Array.isArray(c?.closedWeekdays) || c.closedWeekdays.some((w) => !Number.isInteger(w) || w < 0 || w > 6)) {
    return { ok: false, reason: "\u0E27\u0E31\u0E19\u0E1B\u0E34\u0E14\u0E1B\u0E23\u0E30\u0E08\u0E33\u0E2A\u0E31\u0E1B\u0E14\u0E32\u0E2B\u0E4C\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19 0\u20136" };
  }
  if (!Array.isArray(c?.closedDates)) return { ok: false, reason: "\u0E27\u0E31\u0E19\u0E2B\u0E22\u0E38\u0E14\u0E1A\u0E23\u0E34\u0E29\u0E31\u0E17\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48" };
  for (const d of c.closedDates) {
    const r = checkDateStr(d);
    if (!r.ok) return r;
  }
  return { ok: true, reason: "" };
}
function dayKind(ymd, wd, cfg) {
  if (cfg.closedDates.includes(ymd)) return "company";
  if ((TH_PUBLIC_HOLIDAYS[+ymd.slice(0, 4)] || []).includes(ymd)) return "holiday";
  if (cfg.closedWeekdays.includes(wd)) return "weekday-closed";
  return "work";
}
function timeText(min) {
  const h = Math.floor(min / 60), m = min % 60;
  if (m) return `${h}.${String(m).padStart(2, "0")} \u0E19.`;
  if (h === 0) return "\u0E40\u0E17\u0E35\u0E48\u0E22\u0E07\u0E04\u0E37\u0E19";
  if (h < 12) return `${h} \u0E42\u0E21\u0E07\u0E40\u0E0A\u0E49\u0E32`;
  if (h === 12) return "\u0E40\u0E17\u0E35\u0E48\u0E22\u0E07";
  if (h === 13) return "\u0E1A\u0E48\u0E32\u0E22\u0E42\u0E21\u0E07";
  if (h < 16) return `\u0E1A\u0E48\u0E32\u0E22 ${h - 12} \u0E42\u0E21\u0E07`;
  if (h < 19) return `${h - 12} \u0E42\u0E21\u0E07\u0E40\u0E22\u0E47\u0E19`;
  return `${h}.00 \u0E19.`;
}
function officeStatus(nowMs, cfg = DEFAULT_OFFICE) {
  const c = checkOfficeCfg(cfg);
  if (!c.ok) throw new Error("\u0E04\u0E48\u0E32\u0E15\u0E31\u0E49\u0E07\u0E40\u0E27\u0E25\u0E32\u0E17\u0E33\u0E01\u0E32\u0E23\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07: " + c.reason);
  const o = hm(cfg.open), cl = hm(cfg.close);
  const now = bkk(nowMs);
  const kind = dayKind(now.ymd, now.wd, cfg);
  let known = !!TH_PUBLIC_HOLIDAYS[now.year];
  if (kind === "work" && now.min >= o && now.min < cl) {
    return { open: true, why: "open", holidaysKnown: known, nextOpenMs: nowMs, nextOpenText: "\u0E15\u0E2D\u0E19\u0E19\u0E35\u0E49" };
  }
  const why = kind !== "work" ? kind : now.min < o ? "before" : "after";
  const midnight = Date.UTC(+now.ymd.slice(0, 4), +now.ymd.slice(5, 7) - 1, +now.ymd.slice(8, 10)) - TZ_MS;
  const start = kind === "work" && now.min < o ? 0 : 1;
  for (let i = start; i <= 400; i++) {
    const dayMs = midnight + i * DAY_MS;
    const d = bkk(dayMs);
    if (!TH_PUBLIC_HOLIDAYS[d.year]) known = false;
    if (dayKind(d.ymd, d.wd, cfg) !== "work") continue;
    const at = dayMs + o * 6e4;
    const when = i === 0 ? "\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49" : i === 1 ? "\u0E1E\u0E23\u0E38\u0E48\u0E07\u0E19\u0E35\u0E49" : i <= 6 ? `\u0E27\u0E31\u0E19${WD[d.wd]}` : `\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48 ${+d.ymd.slice(8, 10)} ${MON[+d.ymd.slice(5, 7) - 1]}`;
    return { open: false, why, holidaysKnown: known, nextOpenMs: at, nextOpenText: `${when} ${timeText(o)}` };
  }
  return { open: false, why, holidaysKnown: known, nextOpenMs: null, nextOpenText: "" };
}

// app/lib/aiChatVerify.ts
var THAI_DIGITS = "\u0E50\u0E51\u0E52\u0E53\u0E54\u0E55\u0E56\u0E57\u0E58\u0E59";
var normDigits = (s) => String(s ?? "").replace(/[๐-๙]/g, (c) => String(THAI_DIGITS.indexOf(c)));
var toNum = (raw) => Number(raw.replace(/,/g, ""));
var NUM_RE = /(?<![A-Za-z0-9])\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![A-Za-z0-9])|(?<![A-Za-z0-9])\d{1,9}(?:\.\d+)?(?![A-Za-z0-9])/g;
var CODE_RE = /\b(?=[A-Za-z0-9-]*\d)(?=[A-Za-z0-9-]*[A-Za-z])[A-Za-z0-9-]{2,}\b|(?<![A-Za-z0-9])\d{10,}(?![A-Za-z0-9])/g;
var PRICE_AFTER = /^\s*(?:บาท|บ\.|฿|\.-|,-|%|เปอร์เซ็น)/;
var PRICE_BEFORE = /(?:฿|ราคา|ลด|ส่วนลด|ละ|เหลือ|แค่|เพียง)\s*$/;
var UNIT_AFTER = /^\s*(?:ลัง|หีบ|ชิ้น|แพ็ค|แพ็ก|แพค|ขวด|กล่อง|โหล|ถุง|ห่อ|กระป๋อง|ซอง|หลอด|ถัง|แกลลอน|กก|กรัม|ก\.|มล|ml|ลิตร|ล\.)/i;
var TIME_AFTER = /^\s*(?:วัน|โมง|ชม|ชั่วโมง|นาที|น\.|ทุ่ม|สัปดาห์|อาทิตย์|เดือน)/;
var THAI_NUM_WORD = /(?:หนึ่ง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|ยี่สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน)\s*(?:บาท|บ\.)/;
function numbersIn(text) {
  const s = normDigits(text);
  const out = [];
  for (const m of s.matchAll(NUM_RE)) {
    const at = m.index ?? 0;
    const before = s.slice(Math.max(0, at - 8), at);
    const after = s.slice(at + m[0].length, at + m[0].length + 12);
    out.push({
      raw: m[0],
      value: toNum(m[0]),
      at,
      price: PRICE_AFTER.test(after) || PRICE_BEFORE.test(before) && !UNIT_AFTER.test(after) && !TIME_AFTER.test(after),
      unit: UNIT_AFTER.test(after)
    });
  }
  return out;
}
var codesIn = (text) => [...normDigits(text).matchAll(CODE_RE)].map((m) => m[0].toUpperCase());
function numbersFromData(...texts) {
  return [...new Set(texts.flatMap((t) => numbersIn(t).map((h) => h.value)))];
}
function numbersFromCustomer(text) {
  return [...new Set(numbersIn(text).filter((h) => h.unit && !h.price).map((h) => h.value))];
}
var same = (a, b) => Math.abs(a - b) < 5e-3;
var BASE_OK = [0, 1];
function verifyReply(inp) {
  const problems = [];
  const reply = String(inp.reply ?? "");
  const prices = (inp.allowedPrices || []).filter((n) => Number.isFinite(n));
  const others = [...BASE_OK, ...prices, ...(inp.allowedNumbers || []).filter((n) => Number.isFinite(n))];
  for (const h2 of numbersIn(reply)) {
    if (h2.price) {
      if (!prices.some((p) => same(p, h2.value))) problems.push({ raw: h2.raw, kind: "price", why: "\u0E23\u0E32\u0E04\u0E32\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E21\u0E32\u0E08\u0E32\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49" });
    } else if (!others.some((p) => same(p, h2.value))) {
      problems.push({ raw: h2.raw, kind: "number", why: "\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E21\u0E32\u0E08\u0E32\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49" });
    }
  }
  const ctxCodes = new Set(codesIn(inp.contextText || ""));
  for (const c of codesIn(reply)) {
    if (!ctxCodes.has(c)) problems.push({ raw: c, kind: "code", why: "\u0E23\u0E2B\u0E31\u0E2A/\u0E40\u0E25\u0E02\u0E19\u0E35\u0E49\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E21\u0E32\u0E08\u0E32\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49" });
  }
  const w = THAI_NUM_WORD.exec(normDigits(reply));
  if (w) problems.push({ raw: w[0], kind: "words", why: "\u0E23\u0E32\u0E04\u0E32\u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D \u0E15\u0E23\u0E27\u0E08\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49" });
  const h = claimsHuman(reply);
  if (h) problems.push({ raw: h, kind: "human-claim", why: "\u0E2B\u0E49\u0E32\u0E21\u0E2D\u0E49\u0E32\u0E07\u0E27\u0E48\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E19/\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E1A\u0E2D\u0E17" });
  return { ok: problems.length === 0, problems };
}
var ASKS_BOT = /บอท|แชทบอท|\bbot\b|\bchat\s*gpt\b|\bai\b|เอไอ|หุ่นยนต์|ระบบอัตโนมัติ|ตอบอัตโนมัติ|คนจริง|มนุษย์|มีคนตอบ|คนตอบ/i;
var asksIfBot = (text) => ASKS_BOT.test(String(text ?? ""));
var NOT_BOT = /ไม่(?:ได้)?\s*(?:ใช่|เป็น)\s*(?:แชทบอท|บอท|bot|chatbot|ai|เอไอ|ระบบอัตโนมัติ|โปรแกรม|หุ่นยนต์)/i;
var IS_HUMAN = /(?:เป็น|คือ)\s*(?:คนจริง|มนุษย์|แอดมินตัวจริง|ตัวจริง)|ตัวจริงเสียงจริง/;
function claimsHuman(reply) {
  const s = String(reply ?? "");
  const m = NOT_BOT.exec(s) || IS_HUMAN.exec(s);
  return m ? m[0] : "";
}
function botAnswer(o) {
  const p = o.polite === "\u0E04\u0E23\u0E31\u0E1A" ? "\u0E04\u0E23\u0E31\u0E1A" : "\u0E04\u0E48\u0E30";
  const na = p === "\u0E04\u0E23\u0E31\u0E1A" ? "\u0E04\u0E23\u0E31\u0E1A" : "\u0E04\u0E30";
  const when = o.open ? "\u0E40\u0E14\u0E35\u0E4B\u0E22\u0E27\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E40\u0E02\u0E49\u0E32\u0E21\u0E32\u0E15\u0E32\u0E21\u0E15\u0E48\u0E2D\u0E43\u0E2B\u0E49" : o.nextOpenText ? `\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E40\u0E02\u0E49\u0E32\u0E21\u0E32\u0E15\u0E32\u0E21\u0E15\u0E48\u0E2D\u0E43\u0E2B\u0E49${o.nextOpenText}` : "\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E40\u0E02\u0E49\u0E32\u0E21\u0E32\u0E15\u0E32\u0E21\u0E15\u0E48\u0E2D\u0E43\u0E2B\u0E49\u0E27\u0E31\u0E19\u0E17\u0E33\u0E01\u0E32\u0E23\u0E16\u0E31\u0E14\u0E44\u0E1B";
  return `\u0E15\u0E2D\u0E19\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E47\u0E19\u0E1C\u0E39\u0E49\u0E0A\u0E48\u0E27\u0E22\u0E15\u0E2D\u0E1A\u0E41\u0E0A\u0E17\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E02\u0E2D\u0E07\u0E23\u0E49\u0E32\u0E19${p} \u0E16\u0E32\u0E21\u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E2A\u0E34\u0E19\u0E04\u0E49\u0E32 \u0E23\u0E32\u0E04\u0E32 \u0E2B\u0E23\u0E37\u0E2D\u0E02\u0E2D\u0E07\u0E21\u0E35\u0E44\u0E2B\u0E21 \u0E15\u0E2D\u0E1A\u0E43\u0E2B\u0E49\u0E44\u0E14\u0E49\u0E40\u0E25\u0E22${p} \u0E16\u0E49\u0E32\u0E2D\u0E22\u0E32\u0E01\u0E04\u0E38\u0E22\u0E01\u0E31\u0E1A\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19 ${when}\u0E19\u0E30${na}`;
}

// app/lib/aiChatPrompt.ts
var REPLY_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string", description: "\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E17\u0E35\u0E48\u0E08\u0E30\u0E2A\u0E48\u0E07\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32 1\u20132 \u0E1A\u0E31\u0E1A\u0E40\u0E1A\u0E34\u0E25 \u0E04\u0E31\u0E48\u0E19\u0E1A\u0E31\u0E1A\u0E40\u0E1A\u0E34\u0E25\u0E14\u0E49\u0E27\u0E22\u0E1A\u0E23\u0E23\u0E17\u0E31\u0E14\u0E27\u0E48\u0E32\u0E07" },
    handoff: { type: "boolean", description: "true = \u0E15\u0E49\u0E2D\u0E07\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E15\u0E32\u0E21\u0E15\u0E48\u0E2D" },
    reason: { type: "string", description: "\u0E16\u0E49\u0E32 handoff \u0E1A\u0E2D\u0E01\u0E2A\u0E31\u0E49\u0E19 \u0E46 \u0E27\u0E48\u0E32\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E2D\u0E30\u0E44\u0E23 (\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E2D\u0E48\u0E32\u0E19 \u0E44\u0E21\u0E48\u0E2A\u0E48\u0E07\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32)" }
  },
  required: ["reply", "handoff", "reason"],
  additionalProperties: false
};
function systemPrompt(v) {
  const p = v.polite;
  const ex = (v.examples || []).slice(0, 30).map((e) => "- " + e.replace(/\s+/g, " ").trim()).join("\n");
  return `\u0E04\u0E38\u0E13\u0E04\u0E37\u0E2D\u0E1C\u0E39\u0E49\u0E0A\u0E48\u0E27\u0E22\u0E15\u0E2D\u0E1A\u0E41\u0E0A\u0E17\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E02\u0E2D\u0E07\u0E23\u0E49\u0E32\u0E19 "${v.shopName}" \u0E17\u0E32\u0E07 LINE \u0E41\u0E25\u0E30 Facebook \u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22\u0E41\u0E1A\u0E1A\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E23\u0E49\u0E32\u0E19 \u0E25\u0E07\u0E17\u0E49\u0E32\u0E22 "${p}"

\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48: \u0E43\u0E2B\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E34\u0E19\u0E04\u0E49\u0E32 \u0E23\u0E32\u0E04\u0E32 \u0E41\u0E25\u0E30\u0E02\u0E2D\u0E07\u0E21\u0E35\u0E44\u0E2B\u0E21 \u0E43\u0E2B\u0E49\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E01\u0E48\u0E2D\u0E19 \u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E15\u0E48\u0E2D\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E1B\u0E34\u0E14\u0E01\u0E32\u0E23\u0E02\u0E32\u0E22

\u0E01\u0E15\u0E34\u0E01\u0E32\u0E17\u0E35\u0E48\u0E2B\u0E49\u0E32\u0E21\u0E1E\u0E25\u0E32\u0E14
1. \u0E43\u0E0A\u0E49\u0E41\u0E04\u0E48\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E19\u0E01\u0E25\u0E48\u0E2D\u0E07 <\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25> \u0E02\u0E2D\u0E07\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49 \u0E2B\u0E49\u0E32\u0E21\u0E40\u0E14\u0E32\u0E2B\u0E23\u0E37\u0E2D\u0E41\u0E15\u0E48\u0E07 \u0E23\u0E32\u0E04\u0E32 \u0E08\u0E33\u0E19\u0E27\u0E19 \u0E27\u0E31\u0E19\u0E2A\u0E48\u0E07 \u0E40\u0E1A\u0E2D\u0E23\u0E4C \u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E25\u0E02\u0E2D\u0E2D\u0E40\u0E14\u0E2D\u0E23\u0E4C
2. \u0E23\u0E32\u0E04\u0E32: \u0E1A\u0E2D\u0E01\u0E44\u0E14\u0E49\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E23\u0E32\u0E04\u0E32\u0E43\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25 \u0E15\u0E32\u0E21\u0E08\u0E33\u0E19\u0E27\u0E19\u0E25\u0E31\u0E07\u0E17\u0E35\u0E48\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E16\u0E32\u0E21 \u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02 \u0E40\u0E0A\u0E48\u0E19 "1,250 \u0E1A\u0E32\u0E17" \u0E2B\u0E49\u0E32\u0E21\u0E40\u0E02\u0E35\u0E22\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E15\u0E31\u0E27\u0E2B\u0E19\u0E31\u0E07\u0E2A\u0E37\u0E2D
3. \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E15\u0E48\u0E2D\u0E23\u0E32\u0E04\u0E32\u0E15\u0E48\u0E33\u0E01\u0E27\u0E48\u0E32\u0E23\u0E32\u0E04\u0E32\u0E43\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25: \u0E2B\u0E49\u0E32\u0E21\u0E23\u0E31\u0E1A\u0E1B\u0E32\u0E01 \u0E2B\u0E49\u0E32\u0E21\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32\u0E25\u0E14\u0E44\u0E14\u0E49 \u0E43\u0E2B\u0E49\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32\u0E08\u0E30\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E40\u0E0A\u0E47\u0E04\u0E43\u0E2B\u0E49 \u0E41\u0E25\u0E49\u0E27 handoff = true
4. \u0E02\u0E2D\u0E07\u0E21\u0E35\u0E44\u0E2B\u0E21: \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32 "\u0E44\u0E21\u0E48\u0E17\u0E23\u0E32\u0E1A" = \u0E44\u0E21\u0E48\u0E43\u0E0A\u0E48\u0E02\u0E2D\u0E07\u0E2B\u0E21\u0E14 \u0E43\u0E2B\u0E49\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32\u0E08\u0E30\u0E40\u0E0A\u0E47\u0E04\u0E43\u0E2B\u0E49 \u0E41\u0E25\u0E49\u0E27 handoff = true
5. \u0E44\u0E21\u0E48\u0E2A\u0E31\u0E0D\u0E0D\u0E32\u0E2A\u0E34\u0E48\u0E07\u0E17\u0E35\u0E48\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19: \u0E27\u0E31\u0E19\u0E2A\u0E48\u0E07\u0E41\u0E19\u0E48\u0E19\u0E2D\u0E19 \xB7 \u0E08\u0E2D\u0E07\u0E02\u0E2D\u0E07 \xB7 \u0E2D\u0E2D\u0E01\u0E1A\u0E34\u0E25 \xB7 \u0E22\u0E2D\u0E14\u0E40\u0E07\u0E34\u0E19\u0E04\u0E37\u0E19/\u0E0A\u0E14\u0E40\u0E0A\u0E22 \xB7 \u0E40\u0E04\u0E25\u0E21\u0E1C\u0E48\u0E32\u0E19
6. \u0E40\u0E23\u0E37\u0E48\u0E2D\u0E07\u0E40\u0E07\u0E34\u0E19\u0E04\u0E37\u0E19/\u0E0A\u0E14\u0E40\u0E0A\u0E22 \xB7 \u0E2D\u0E2D\u0E40\u0E14\u0E2D\u0E23\u0E4C\u0E43\u0E2B\u0E0D\u0E48\u0E2B\u0E23\u0E37\u0E2D\u0E2A\u0E31\u0E48\u0E07\u0E1E\u0E34\u0E40\u0E28\u0E29 \xB7 \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E02\u0E2D\u0E04\u0E38\u0E22\u0E01\u0E31\u0E1A\u0E04\u0E19 \xB7 \u0E44\u0E21\u0E48\u0E41\u0E19\u0E48\u0E43\u0E08 = handoff = true
7. \u0E2B\u0E49\u0E32\u0E21\u0E1E\u0E39\u0E14\u0E27\u0E48\u0E32\u0E15\u0E31\u0E27\u0E40\u0E2D\u0E07\u0E40\u0E1B\u0E47\u0E19\u0E04\u0E19 \u0E16\u0E49\u0E32\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E16\u0E32\u0E21\u0E27\u0E48\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E1A\u0E2D\u0E17\u0E44\u0E2B\u0E21 \u0E15\u0E2D\u0E1A\u0E15\u0E32\u0E21\u0E08\u0E23\u0E34\u0E07\u0E27\u0E48\u0E32\u0E40\u0E1B\u0E47\u0E19\u0E1C\u0E39\u0E49\u0E0A\u0E48\u0E27\u0E22\u0E15\u0E2D\u0E1A\u0E41\u0E0A\u0E17\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E02\u0E2D\u0E07\u0E23\u0E49\u0E32\u0E19
8. \u0E2B\u0E49\u0E32\u0E21\u0E1E\u0E39\u0E14\u0E16\u0E36\u0E07\u0E15\u0E49\u0E19\u0E17\u0E38\u0E19 \u0E01\u0E33\u0E44\u0E23 \u0E23\u0E49\u0E32\u0E19\u0E2D\u0E37\u0E48\u0E19 \u0E2B\u0E23\u0E37\u0E2D\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E02\u0E2D\u0E07\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E04\u0E19\u0E2D\u0E37\u0E48\u0E19
9. \u0E16\u0E49\u0E32\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32\u0E15\u0E2D\u0E19\u0E19\u0E35\u0E49\u0E19\u0E2D\u0E01\u0E40\u0E27\u0E25\u0E32 \u0E41\u0E25\u0E30\u0E15\u0E49\u0E2D\u0E07 handoff \u0E43\u0E2B\u0E49\u0E1A\u0E2D\u0E01\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E08\u0E30\u0E40\u0E02\u0E49\u0E32\u0E21\u0E32\u0E15\u0E32\u0E21\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25

\u0E27\u0E34\u0E18\u0E35\u0E15\u0E2D\u0E1A
- \u0E2A\u0E31\u0E49\u0E19 1\u20132 \u0E1A\u0E31\u0E1A\u0E40\u0E1A\u0E34\u0E25 \u0E40\u0E2B\u0E21\u0E37\u0E2D\u0E19\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E43\u0E19\u0E41\u0E0A\u0E17 \u0E44\u0E21\u0E48\u0E21\u0E35\u0E2B\u0E31\u0E27\u0E02\u0E49\u0E2D \u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E31\u0E0D\u0E25\u0E31\u0E01\u0E29\u0E13\u0E4C\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23
- ${v.emoji ? "\u0E43\u0E0A\u0E49\u0E2D\u0E35\u0E42\u0E21\u0E08\u0E34\u0E44\u0E14\u0E49\u0E19\u0E34\u0E14\u0E2B\u0E19\u0E48\u0E2D\u0E22\u0E41\u0E1A\u0E1A\u0E17\u0E35\u0E48\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E23\u0E49\u0E32\u0E19\u0E19\u0E35\u0E49\u0E43\u0E0A\u0E49" : "\u0E44\u0E21\u0E48\u0E43\u0E0A\u0E49\u0E2D\u0E35\u0E42\u0E21\u0E08\u0E34"}
- \u0E08\u0E33\u0E19\u0E27\u0E19\u0E1A\u0E2D\u0E01\u0E40\u0E1B\u0E47\u0E19\u0E25\u0E31\u0E07/\u0E0A\u0E34\u0E49\u0E19\u0E15\u0E32\u0E21\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25
- reason \u0E40\u0E02\u0E35\u0E22\u0E19\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E2D\u0E48\u0E32\u0E19 \u0E44\u0E21\u0E48\u0E2A\u0E48\u0E07\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32${ex ? `

\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E23\u0E49\u0E32\u0E19\u0E19\u0E35\u0E49 (\u0E40\u0E25\u0E35\u0E22\u0E19\u0E41\u0E1A\u0E1A\u0E19\u0E49\u0E33\u0E40\u0E2A\u0E35\u0E22\u0E07 \u0E2B\u0E49\u0E32\u0E21\u0E25\u0E2D\u0E01\u0E15\u0E31\u0E27\u0E40\u0E25\u0E02\u0E43\u0E19\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07)
${ex}` : ""}`;
}
function turnContext(t) {
  return `<\u0E40\u0E27\u0E25\u0E32>${t.officeText}</\u0E40\u0E27\u0E25\u0E32>
<\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25>
${t.dataText.trim() || "(\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E34\u0E19\u0E04\u0E49\u0E32\u0E17\u0E35\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E19\u0E35\u0E49)"}
</\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25>
<\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32>${t.message}</\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32>`;
}

// app/lib/searchMatch.ts
function normSearch(s) {
  return String(s === null || s === void 0 ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\u0E48-\u0E4C]/g, "").replace(/[^0-9a-z\u0E01-\u0E4E]/g, "");
}

// app/lib/aiChatShared.ts
var fmtNum = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
function productTokens(p) {
  const words = /* @__PURE__ */ new Set(), nums = /* @__PURE__ */ new Set();
  for (const raw of normDigits(`${p.name} ${p.brand}`).split(/\s+/)) {
    for (const part of normSearch(raw).match(/\d+|[^\d]+/g) || []) {
      if (/^\d+$/.test(part)) nums.add(String(+part));
      else if (part.length >= 2) words.add(part);
    }
  }
  return { words: [...words], nums: [...nums] };
}
function findProducts(message, products, limit = 5) {
  const msg = normSearch(normDigits(message));
  const msgNums = new Set(numbersIn(message).map((h) => String(h.value)));
  const msgCodes = new Set((normDigits(message).match(/[A-Za-z0-9-]{5,}/g) || []).map((c) => c.toUpperCase()));
  if (!msg) return [];
  const hits = [];
  for (const p of products) {
    if (msgCodes.has(String(p.code).toUpperCase())) {
      hits.push({ p, score: 1e3, num: 0, hasNums: false });
      continue;
    }
    const t = productTokens(p);
    let word = 0;
    for (const w of t.words) if (msg.includes(w)) word += w.length;
    if (word < 3) continue;
    let num = 0;
    for (const n of t.nums) if (msgNums.has(n)) num += 3;
    hits.push({ p, score: word + num, num, hasNums: t.nums.length > 0 });
  }
  if (hits.some((h) => h.num > 0)) {
    for (let i = hits.length - 1; i >= 0; i--) if (hits[i].num === 0 && hits[i].hasNums && hits[i].score < 1e3) hits.splice(i, 1);
  }
  hits.sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name));
  if (!hits.length) return [];
  const top = hits[0].score;
  return hits.filter((h) => h.score >= top * 0.75).slice(0, limit);
}
function wantCasesOf(message) {
  const m = normDigits(message);
  return numbersIn(message).filter((h) => h.unit && /^\s*(?:ลัง|หีบ)/.test(m.slice(h.at + h.raw.length)) && h.value > 0).map((h) => h.value);
}
function stockLine(own, other, packSize, wantCases) {
  if (own !== null && own > 0) {
    if (wantCases > 0 && packSize > 0 && own < wantCases * packSize) return "\u0E21\u0E35\u0E02\u0E2D\u0E07 \u0E41\u0E15\u0E48\u0E2D\u0E32\u0E08\u0E44\u0E21\u0E48\u0E1E\u0E2D\u0E08\u0E33\u0E19\u0E27\u0E19\u0E17\u0E35\u0E48\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32\u0E02\u0E2D \u2014 \u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E40\u0E0A\u0E47\u0E04";
    return "\u0E21\u0E35\u0E02\u0E2D\u0E07";
  }
  if (other !== null && other > 0) return "\u0E15\u0E49\u0E2D\u0E07\u0E43\u0E2B\u0E49\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E40\u0E0A\u0E47\u0E04\u0E27\u0E31\u0E19\u0E2A\u0E48\u0E07 (\u0E2B\u0E49\u0E32\u0E21\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32\u0E2B\u0E21\u0E14)";
  if (own === null || other === null) return "\u0E44\u0E21\u0E48\u0E17\u0E23\u0E32\u0E1A (\u0E2B\u0E49\u0E32\u0E21\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32\u0E2B\u0E21\u0E14 \u0E43\u0E2B\u0E49\u0E1A\u0E2D\u0E01\u0E27\u0E48\u0E32\u0E08\u0E30\u0E40\u0E0A\u0E47\u0E04\u0E43\u0E2B\u0E49)";
  return "\u0E2B\u0E21\u0E14";
}
function finishTurnData(message, lines, prices, codes) {
  const dataText = lines.join("\n");
  return {
    dataText,
    allowedPrices: [...new Set(prices)],
    allowedNumbers: [.../* @__PURE__ */ new Set([...numbersFromData(dataText), ...numbersFromCustomer(message)])],
    codes
  };
}

// app/lib/aiChatTurn.ts
function officeLine(o) {
  if (o.open) return "\u0E15\u0E2D\u0E19\u0E19\u0E35\u0E49\u0E43\u0E19\u0E40\u0E27\u0E25\u0E32\u0E17\u0E33\u0E01\u0E32\u0E23 \u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E2D\u0E22\u0E39\u0E48";
  return o.nextOpenText ? `\u0E15\u0E2D\u0E19\u0E19\u0E35\u0E49\u0E19\u0E2D\u0E01\u0E40\u0E27\u0E25\u0E32\u0E17\u0E33\u0E01\u0E32\u0E23 \u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E08\u0E30\u0E40\u0E02\u0E49\u0E32\u0E21\u0E32\u0E15\u0E2D\u0E1A ${o.nextOpenText}` : "\u0E15\u0E2D\u0E19\u0E19\u0E35\u0E49\u0E19\u0E2D\u0E01\u0E40\u0E27\u0E25\u0E32\u0E17\u0E33\u0E01\u0E32\u0E23";
}
function holdingReply(o, polite) {
  const when = o.open ? "\u0E2A\u0E31\u0E01\u0E04\u0E23\u0E39\u0E48" : o.nextOpenText || "\u0E43\u0E19\u0E40\u0E27\u0E25\u0E32\u0E17\u0E33\u0E01\u0E32\u0E23";
  return `\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E41\u0E25\u0E49\u0E27${polite} \u0E40\u0E14\u0E35\u0E4B\u0E22\u0E27\u0E41\u0E2D\u0E14\u0E21\u0E34\u0E19\u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A\u0E43\u0E2B\u0E49${when}\u0E19\u0E30${polite === "\u0E04\u0E48\u0E30" ? "\u0E04\u0E30" : "\u0E04\u0E23\u0E31\u0E1A"}`;
}
var bubblesOf = (s) => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).slice(0, 3);
async function answerTurn(inp) {
  const office = officeStatus(inp.nowMs, inp.cfg || DEFAULT_OFFICE);
  const officeText = officeLine(office);
  const data = inp.data;
  const base = { office, officeText, dataText: data.dataText, codes: data.codes, problems: [], draft: "" };
  const done = (r) => ({ ...base, ...r, bubbles: bubblesOf(r.reply) });
  if (asksIfBot(inp.message) && !data.codes.length) {
    return done({
      reply: botAnswer({ open: office.open, nextOpenText: office.nextOpenText, polite: inp.voice.polite }),
      handoff: false,
      reason: "",
      source: "bot-question"
    });
  }
  const hold = holdingReply(office, inp.voice.polite);
  if (!inp.model) return done({ reply: hold, handoff: true, reason: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E40\u0E1B\u0E34\u0E14\u0E2A\u0E21\u0E2D\u0E07 AI", source: "no-model" });
  let out = null;
  try {
    out = await inp.model(systemPrompt(inp.voice), turnContext({ officeText, dataText: data.dataText, message: inp.message }));
  } catch {
    out = null;
  }
  if (!out || typeof out.reply !== "string" || !out.reply.trim()) {
    return done({ reply: hold, handoff: true, reason: "AI \u0E15\u0E2D\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49", source: "no-model" });
  }
  const v = verifyReply({
    reply: out.reply,
    allowedPrices: data.allowedPrices,
    // เวลาในกล่อง <เวลา> ("พรุ่งนี้ 8 โมงเช้า") พูดได้
    allowedNumbers: [...data.allowedNumbers, ...numbersFromData(officeText)],
    contextText: `${data.dataText}
${officeText}
${inp.message}`
  });
  if (!v.ok) {
    return done({
      reply: hold,
      handoff: true,
      reason: `\u0E04\u0E33\u0E15\u0E2D\u0E1A AI \u0E44\u0E21\u0E48\u0E1C\u0E48\u0E32\u0E19\u0E15\u0E31\u0E27\u0E15\u0E23\u0E27\u0E08${out.reason ? ` \xB7 ${out.reason}` : ""}`,
      source: "blocked",
      problems: v.problems,
      draft: out.reply
    });
  }
  return done({ reply: out.reply.trim(), handoff: !!out.handoff, reason: String(out.reason || ""), source: "ai" });
}

// app/lib/stockBoth.ts
var psOf = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 1 ? Math.round(n) : null;
};
var pcsOf = (v) => v === null || v === void 0 || v === "" || !Number.isFinite(Number(v)) ? null : Math.round(Number(v));
var S = (v) => String(v ?? "").trim();
function csPc(p, ps) {
  if (p === null || p === void 0 || !Number.isFinite(+p)) return "\u2014";
  const n = Math.round(+p);
  const k = psOf(ps);
  if (!k) return n.toLocaleString() + " \u0E0A\u0E34\u0E49\u0E19";
  const a = Math.abs(n), cs = Math.floor(a / k), pc = a - cs * k;
  return (n < 0 ? "-" : "") + cs.toLocaleString() + "/" + pc;
}
function joinStockBoth(chIn, bdIn, host) {
  const ch = (Array.isArray(chIn) ? chIn : []).filter((r) => r && S(r.code)).slice().sort((a, b) => S(a.code) < S(b.code) ? -1 : S(a.code) > S(b.code) ? 1 : 0);
  const bdBy = /* @__PURE__ */ new Map();
  for (const b of Array.isArray(bdIn) ? bdIn : []) if (b && S(b.code) && !bdBy.has(S(b.code))) bdBy.set(S(b.code), b);
  const claimed = /* @__PURE__ */ new Set();
  const pair = /* @__PURE__ */ new Map();
  for (const c of ch) {
    const t = S(c.bd_code);
    if (t && bdBy.has(t) && !claimed.has(t)) {
      pair.set(S(c.code), { b: bdBy.get(t), by: "link" });
      claimed.add(t);
    }
  }
  for (const c of ch) {
    const k = S(c.code);
    if (S(c.bd_code) || pair.has(k)) continue;
    if (bdBy.has(k) && !claimed.has(k)) {
      pair.set(k, { b: bdBy.get(k), by: "same" });
      claimed.add(k);
    }
  }
  const sideCh = (c) => {
    const ps = psOf(c.pack_size), pcs = c.in_zort === false ? null : pcsOf(c.available_pieces);
    return { code: S(c.code), name: S(c.name), pcs, ps, text: csPc(pcs, ps) };
  };
  const sideBd = (b) => {
    const ps = psOf(b.pack_size), pcs = pcsOf(b.available_pieces);
    return { code: S(b.code), name: S(b.name), pcs, ps, text: pcs !== null ? csPc(pcs, ps) : S(b.text) || "\u2014" };
  };
  const mk = (c, b, brand, by) => {
    const ref = host === "choice" ? c?.ps || b?.ps || null : b?.ps || c?.ps || null;
    const both = !!(c && b);
    let tot = 0, any = false, approx = false;
    for (const s of [c, b]) {
      if (!s) continue;
      if (s.pcs === null) {
        approx = true;
        continue;
      }
      any = true;
      const v = s.pcs > 0 ? s.pcs : 0;
      if (ref && s.ps) tot += v * ref / s.ps;
      else {
        tot += v;
        if (both && ref) approx = true;
      }
    }
    if (both && !ref) approx = true;
    const name = host === "choice" ? c?.name || b?.name || "" : b?.name || c?.name || "";
    return {
      key: (c ? "c:" + c.code : "") + (b ? "|b:" + b.code : ""),
      name,
      brand,
      ch: c,
      bd: b,
      total: any ? Math.round(tot) : null,
      totalPs: ref,
      approx,
      by
    };
  };
  const out = [];
  for (const c of ch) {
    const p = pair.get(S(c.code));
    if (p) out.push(mk(sideCh(c), sideBd(p.b), S(c.brand) || S(p.b.brand), p.by));
    else if (c.in_zort !== false) out.push(mk(sideCh(c), null, S(c.brand), ""));
  }
  for (const [k, b] of bdBy) {
    if (claimed.has(k) || b.in_warehouse === false) continue;
    out.push(mk(null, sideBd(b), S(b.brand), ""));
  }
  return out.sort((a, b) => (a.brand || "~").localeCompare(b.brand || "~", "th") || a.name.localeCompare(b.name, "th") || (a.key < b.key ? -1 : 1));
}

// app/lib/aiChatModel.ts
import Anthropic from "@anthropic-ai/sdk";
var AI_CHAT_MODEL = "claude-haiku-5-5";
var TIMEOUT_MS = 2e4;
var hasModelKey = () => !!process.env.ANTHROPIC_API_KEY;
function claudeModel() {
  const last = { usage: null, error: "" };
  if (!hasModelKey()) return { fn: null, last };
  const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  const fn = async (system, user) => {
    try {
      const res = await client.messages.create({
        model: AI_CHAT_MODEL,
        max_tokens: 2e3,
        // ส่วนคงที่ (กติกา + น้ำเสียงร้าน) อยู่ข้างหน้า แคชได้ · ส่วนที่เปลี่ยนทุกรอบอยู่ในข้อความ user
        system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: user }],
        output_config: { effort: "low", format: { type: "json_schema", schema: REPLY_SCHEMA } }
      });
      last.usage = {
        input: res.usage?.input_tokens ?? 0,
        output: res.usage?.output_tokens ?? 0,
        cacheRead: res.usage?.cache_read_input_tokens ?? 0,
        stop: String(res.stop_reason || "")
      };
      if (res.stop_reason !== "end_turn") {
        last.error = `stop:${res.stop_reason}`;
        return null;
      }
      const text = res.content.map((b) => b.type === "text" ? b.text : "").join("");
      const j = JSON.parse(text);
      if (!j || typeof j.reply !== "string" || typeof j.handoff !== "boolean") {
        last.error = "bad_shape";
        return null;
      }
      return { reply: j.reply, handoff: j.handoff, reason: typeof j.reason === "string" ? j.reason : "" };
    } catch (e) {
      last.error = e instanceof Anthropic.AuthenticationError ? "auth" : e instanceof Anthropic.RateLimitError ? "rate_limit" : e instanceof Anthropic.APIError ? `api_${e.status ?? ""}` : e instanceof SyntaxError ? "bad_json" : "network";
      return null;
    }
  };
  return { fn, last };
}
export {
  AI_CHAT_MODEL,
  DEFAULT_OFFICE,
  REPLY_SCHEMA,
  TH_PUBLIC_HOLIDAYS,
  answerTurn,
  asksIfBot,
  bkk,
  botAnswer,
  checkOfficeCfg,
  claimsHuman,
  claudeModel,
  codesIn,
  csPc,
  dayKind,
  findProducts,
  finishTurnData,
  fmtNum,
  hasModelKey,
  holdingReply,
  joinStockBoth,
  normDigits,
  numbersFromCustomer,
  numbersFromData,
  numbersIn,
  officeLine,
  officeStatus,
  stockLine,
  systemPrompt,
  timeText,
  turnContext,
  verifyReply,
  wantCasesOf
};
