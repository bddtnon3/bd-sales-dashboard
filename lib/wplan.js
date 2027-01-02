/* ============================================================================
 * 🏭 แปลนคลังพาเลท — ตัวคิดเลขล้วน ๆ (ไม่แตะ DOM ไม่แตะเน็ตเวิร์ก)
 *
 * มาจากใบโจทย์ "แปลนคลังพาเลทสำหรับทีมคลังบีดี (โกดัง 12 · 13 · 14)" 2 ม.ค. 70
 * แล้วเจ้าของสั่งแก้โครงในวันเดียวกัน (รอบสอง) ตามนี้:
 *   · แนวตั้ง (column) = แถวพาเลท A B C D   · แนวนอน (row) = ล็อก 1–6   ⇒ แถวละ 6 ล็อก
 *   · เลิกใช้คำว่า "ทางเดิน" บนหน้าจอ
 *   · กดสลับดูชั้น 3 / ชั้น 4 ได้ ทีละชั้น (เดิมซ้อนสองชั้นในช่องเดียว)
 *   · เอาโกดัง 15 (ของฝั่ง Choice) ออกจากหน้านี้
 *   · เลือกสินค้าจากรหัสใน Product Master / ไฟล์สต็อกได้ แล้วใส่จำนวนลัง
 *     แต่ "ในรูปสินค้า" ขึ้นแค่ โลโก้ · ปริมาตร · จำนวน เท่านั้น
 *
 * ⛔ ห้ามมีต้นทุน ราคาซื้อ ราคาขาย หรือมาร์จิ้นในไฟล์นี้หรือในหมวด WPLAN เด็ดขาด
 * ⛔ ห้ามมีข้อมูลลูกค้าปลายทาง (ชื่อ ที่อยู่ เบอร์ เลขคำสั่งซื้อ)
 * ⛔ repo นี้เป็น public — ห้ามมีรหัสผ่านจริงของ wh1–wh4 และห้ามมีรหัส/ชื่อสินค้าจริง
 *    (รายชื่อสินค้ามาจากไฟล์ที่อัปขึ้นระบบตอนรันเท่านั้น ไม่มีอะไรฝังในโค้ด)
 *
 * 📐 ของที่ "วัดมาแล้ว" กับของที่ "ยังเดาอยู่" แยกกันชัด ๆ:
 *    วัดแล้ว  — โกดัง 15 ของ Choice กว้าง 14.00 ม. ลึก 18.67 ม.
 *               แถวพาเลท A–D · ล็อก 1–6 ต่อแถว · ชั้นที่ใช้จริงคือ 3 กับ 4 (เจ้าของสั่ง)
 *    ยังไม่รู้ — ขนาดจริงของ 12·13·14 · ชั้น 1–2 ใช้เก็บของไหม
 *               (cfg.dimKnown=false แปลว่าตัวเลขขนาดยัง "ยืมมา" ไม่ใช่ของจริง — หน้าเว็บต้องบอกผู้ใช้)
 * ========================================================================== */

/* โกดังของบีดี — 2 ม.ค. 70 เจ้าของสั่งเอาโกดัง 15 (ของฝั่ง Choice) ออกจากหน้านี้ */
export const WH_LIST = ["12", "13", "14"];
export const WH_BD = ["12", "13", "14"];

/* 🪞 ผังแม่มีชุดเดียว แล้วพลิกซ้าย-ขวาเอา — ⛔ ห้ามก๊อปผังเป็นหลายชุดแยกกัน
   (ใบโจทย์: 12 พลิกกับ 13 · 14 พลิกกับ 15) ผังแม่คือฝั่งที่แถว A อยู่ซ้ายสุด */
export const WH_MIRROR = { "12": true, "13": false, "14": true };

export const WPLAN_DEF = Object.freeze({
  w: 14.00,                      /* เมตร — ยืมจากโกดัง 15 ที่วัดแล้ว */
  d: 18.67,
  dimKnown: false,               /* ⚠️ false = ขนาดยังเป็นค่ายืม ต้องขึ้นป้ายบอกบนหน้าเว็บ */
  cols: ["A", "B", "C", "D"],    /* แถวพาเลท — วาดเป็น "แนวตั้ง" เรียงซ้าย→ขวาของผังแม่ */
  locks: 6,                      /* ล็อกในหนึ่งแถว นับ 1–6 จากบนลงล่าง */
  levels: [3, 4],                /* ชั้นที่ใช้เก็บพาเลทจริง (ชั้น 1–2 ยังไม่ยืนยันว่าใช้) */
});

/* สีป้ายแบรนด์ที่วัดมาจากป้ายจริง (ใบโจทย์ข้อ 8) — เป็นแค่ "ค่าตั้งต้น" ทีมคลังแก้เองได้
   bg = สีพื้นป้าย · fg = สีตัวหนังสือบนป้ายนั้น (แบรนด์ที่ใบโจทย์ให้มาสองสี = พื้น/ตัวอักษร) */
export const BRAND_COLORS = Object.freeze({
  "OMO":      { bg: "#D1021C", fg: "#FFFFFF" },
  "Breeze":   { bg: "#0B5FC1", fg: "#FFFFFF" },
  "Comfort":  { bg: "#E0218A", fg: "#FFFFFF" },
  "Sunlight": { bg: "#7AB317", fg: "#11300A" },
  "Sunsilk":  { bg: "#E4A11B", fg: "#4A3200" },
  "Clear":    { bg: "#16284F", fg: "#FFFFFF" },
  "Dove":     { bg: "#B08A3E", fg: "#FFFFFF" },
  "Vaseline": { bg: "#2BA3D6", fg: "#06304A" },
  "Pond's":   { bg: "#F28CA6", fg: "#5A1026" },
});

/* 🖼 โลโก้แบรนด์ที่ "มีไฟล์จริงอยู่ใน public/img/brand/ แล้ว" เท่านั้น
   ⚠️ เขียนชื่อไฟล์ผิด = ช่องนั้นขึ้นรูปแตก ซึ่งแย่กว่าไม่มีรูป —
      `test/wplan.test.mjs` §⑦ เปิดโฟลเดอร์จริงมาเทียบทุกชื่อให้ทุกครั้ง
   แบรนด์ที่ทีมคลังสร้างเองจะไม่มีในตารางนี้ → หน้าเว็บขึ้นป้ายสีแทนรูป */
export const BRAND_LOGO = Object.freeze({
  "OMO": "omo.png", "Breeze": "breeze.jpg", "Comfort": "comfort.png",
  "Sunlight": "sunlight.jpg", "Sunsilk": "sunsilk.png", "Clear": "clear.png",
  "Dove": "dove.png", "Vaseline": "vaseline.jpg", "Pond's": "ponds.png",
  "Lux": "lux.png", "Vim": "vim.jpg", "Citra": "citra.png",
  "Knorr": "knorr.png", "Best Foods": "bestfoods.jpg",
  "TRESemmé": "tresemme.png", "Promax": "promax.jpg",
});

/* ---------------------------------------------------------------------------
 * รหัสช่อง — รูปแบบเดียวทั้งระบบ: <โกดัง>-<แถว><ล็อก>-<ชั้น>  เช่น 13-A3-4
 *   13 = โกดัง · A = แถวพาเลท (แนวตั้งในภาพ) · 3 = ล็อกที่ 3 ของแถวนั้น · 4 = ชั้น 4
 * ⚠️ "แถว" (A–D) กับ "ชั้น" (3/4) คนละเรื่องกัน — ตัวแปรชื่อ col กับ level แยกกันตลอด
 *    และห้ามเรียกอะไรว่า `row` เฉย ๆ เพราะบนหน้าจอ row หมายถึงเลขล็อก 1–6 ไปแล้ว
 * ------------------------------------------------------------------------- */
export function slotCode(wh, col, lock, level) {
  return String(wh) + "-" + String(col) + String(lock) + "-" + String(level);
}

export function parseSlot(code) {
  const m = /^(\d{2})-([A-Z])(\d+)-(\d+)$/.exec(String(code || ""));
  if (!m) return null;
  return { wh: m[1], col: m[2], lock: parseInt(m[3], 10), level: parseInt(m[4], 10) };
}

export function lockList(cfg) {
  const c = cfg || WPLAN_DEF;
  const n = parseInt(c.locks, 10);
  const out = [];
  for (let i = 1; i <= (isFinite(n) && n > 0 ? n : WPLAN_DEF.locks); i++) out.push(i);
  return out;
}

/* ทุกช่องของโกดังหนึ่งหลัง ตามลำดับที่ "เดินดูจริง" — แถวตามที่ตาเห็น, ล็อก 1→6, ชั้นล่างขึ้นบน */
export function slotsOf(wh, cfg) {
  const c = cfg || WPLAN_DEF;
  const out = [];
  for (const col of colOrder(wh, c))
    for (const lock of lockList(c))
      for (const level of c.levels)
        out.push(slotCode(wh, col, lock, level));
  return out;
}

/* 🪞 แถวเรียงซ้าย→ขวา "ตามที่ยืนมองจากหน้าโกดังหลังนั้น"
   ⚠️ พลิกแค่ "ลำดับที่วาด" เท่านั้น — ชื่อแถวไม่เปลี่ยน และรหัสช่องไม่เปลี่ยนแม้แต่ตัวเดียว
      (แถว A ของโกดัง 12 ก็ยังชื่อ A แค่ไปโผล่อีกฝั่งของภาพ) */
export function colOrder(wh, cfg) {
  const c = cfg || WPLAN_DEF;
  const a = c.cols.slice();
  return WH_MIRROR[String(wh)] ? a.reverse() : a;
}

export function isMirrored(wh) { return !!WH_MIRROR[String(wh)]; }

/* ---------------------------------------------------------------------------
 * 🔢 จำนวน — "ไม่รู้ ≠ ศูนย์"
 *    cases = null/undefined/"" แปลว่า "ยังไม่ได้นับ" ไม่ใช่ 0
 *    ผลรวมจึงต้องบอกด้วยว่ามีกี่พาเลทที่ยังไม่ได้นับ ห้ามกลืนเป็น 0 เงียบ ๆ
 * ------------------------------------------------------------------------- */
export function caseNum(v) {
  if (v === null || v === undefined || v === "" || v === "?") return null;
  const n = parseInt(String(v).replace(/[, ]/g, ""), 10);
  return isFinite(n) && n >= 0 ? n : null;
}

export function countWh(plan, wh, cfg, level) {
  const pal = (plan && plan.pallets) || {};
  const only = level === undefined || level === null ? null : parseInt(level, 10);
  const out = { pallets: 0, cases: 0, unknown: 0, byBrand: {}, byLevel: {} };
  for (const code of slotsOf(wh, cfg)) {
    const s = parseSlot(code);
    if (only !== null && s.level !== only) continue;
    const p = pal[code];
    if (!p || !p.brand) continue;
    out.pallets++;
    out.byLevel[s.level] = (out.byLevel[s.level] || 0) + 1;
    const b = out.byBrand[p.brand] || (out.byBrand[p.brand] = { pallets: 0, cases: 0, unknown: 0 });
    b.pallets++;
    const n = caseNum(p.cases);
    if (n === null) { out.unknown++; b.unknown++; }
    else { out.cases += n; b.cases += n; }
  }
  return out;
}

/* ข้อความจำนวนที่เอาไปขึ้นจอได้ตรง ๆ — มีของที่ยังไม่ได้นับต้องพูดถึงเสมอ */
export function caseText(c) {
  if (!c || !c.pallets) return "ยังไม่มีพาเลท";
  const t = c.pallets + " พาเลท · " + c.cases.toLocaleString("th-TH") + " ลัง";
  return c.unknown ? t + " (อีก " + c.unknown + " พาเลทยังไม่ได้นับ)" : t;
}

/* ---------------------------------------------------------------------------
 * 🏷 อ่าน "แบรนด์" และ "ปริมาตร" ออกจากชื่อสินค้าในไฟล์ของ dcode
 *    เจ้าของสั่ง: เลือกสินค้าจากรหัสได้ แล้วในช่องขึ้นแค่ โลโก้ · ปริมาตร · จำนวน
 *    ⚠️ สองฟังก์ชันนี้ "เดาจากข้อความ" — เดาไม่ออกต้องคืนค่าว่าง ห้ามเดามั่ว
 *       หน้าเว็บให้คนแก้ทับได้เสมอ (คนเห็นของจริง ระบบไม่เห็น)
 * ------------------------------------------------------------------------- */
/* 🇹🇭 คำอ่านไทยของแบรนด์ — ชื่อสินค้าในไฟล์ของ dcode เป็นภาษาไทย เช่น
   "โอโมน้ำยาล้างจานสูตรทดสอบ12X3X400มล" ถ้าอ่านแต่อังกฤษจะเดาไม่ออกสักตัว
   (เจ้าของส่งภาพหน้าจอจริงมาให้ดู 2 ม.ค. 70 — ต้องกดเลือกแบรนด์เองทุกครั้ง)
   ⚠️ คำอ่านพวกนี้เป็นการ "สะกดตามที่เจอบ่อย" ไม่ใช่ตารางทางการของยูนิลีเวอร์
   สะกดในไฟล์ไม่ตรงกับที่นี่ = เดาไม่ออก คืนค่าว่าง ⛔ ห้ามเดามั่ว คนกรอกเลือกเองได้ */
export const BRAND_TH = Object.freeze({
  "โอโม": "OMO", "บรีส": "Breeze",
  "คอมฟอร์ท": "Comfort", "คอมฟอร์ต": "Comfort",
  "ซันไลต์": "Sunlight", "ซันไลท์": "Sunlight",
  "ซันซิล": "Sunsilk", "เคลียร์": "Clear", "โดฟ": "Dove",
  "วาสลีน": "Vaseline", "พอนด์": "Pond's",
  "ลักส์": "Lux", "ลักซ์": "Lux", "วิม": "Vim", "คนอร์": "Knorr",
  "เบสท์ฟู้ด": "Best Foods", "เบสฟู้ด": "Best Foods",
  "ซิตร้า": "Citra", "ซิตรา": "Citra",
  "เทรซาเม่": "TRESemmé", "โปรแม็กซ์": "Promax", "โปรแมกซ์": "Promax",
});

export function brandFromName(name) {
  const raw = String(name || "");
  if (!raw) return "";
  /* ไทยก่อน เพราะชื่อในไฟล์จริงเป็นไทย · เรียงคำยาวก่อนกันคำสั้นชิงไปก่อน */
  const th = Object.keys(BRAND_TH).sort((a, b) => b.length - a.length);
  for (const k of th) if (raw.indexOf(k) >= 0) return BRAND_TH[k];
  const s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!s) return "";
  const keys = Object.keys(BRAND_LOGO).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    const plain = k.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (plain && s.indexOf(plain) >= 0) return k;
  }
  return "";
}

/* ปริมาตร/น้ำหนักบนฉลาก เช่น 3000G · 500ML · 1.8L — เอาตัวท้ายสุดที่เจอ
   ไม่เจอเลยแต่รู้ขนาดบรรจุ (กี่ชิ้นต่อลัง) ก็บอกเป็น "แพ็ค N" แทน ไม่ปล่อยว่างเปล่า */
const VOL_TH = Object.freeze({
  "มิลลิลิตร": "ML", "มล.": "ML", "มล": "ML", "ซีซี": "CC",
  "กิโลกรัม": "KG", "กก.": "KG", "กก": "KG",
  "กรัม": "G", "ก.": "G", "ลิตร": "L", "ล.": "L",
});
/* หน่วยไทยเรียงยาวก่อนสั้น ไม่งั้น "กรัม" จะโดน "ก." หรือ "กก" ชิงไปครึ่งคำ */
const VOL_TH_RE = new RegExp(
  "(\\d+(?:[.,]\\d+)?)\\s*(" +
  Object.keys(VOL_TH).sort((a, b) => b.length - a.length)
    .map((u) => u.replace(".", "\\.")).join("|") + ")", "g");

export function volOf(name, packSize) {
  const raw = String(name || "");
  const s = raw.toUpperCase();
  let best = null;  /* เอาตัวที่อยู่ "ท้ายสุดของชื่อ" ไม่ว่าจะไทยหรืออังกฤษ */
  const take = (m, unit) => {
    if (!best || m.index > best.i) best = { i: m.index, t: m[1].replace(",", ".") + unit };
  };
  let m;
  const reEn = /(\d+(?:[.,]\d+)?)\s*(ML|CC|KG|GR|GM|G|L)\b/g;
  while ((m = reEn.exec(s)) !== null) take(m, m[2]);
  VOL_TH_RE.lastIndex = 0;
  while ((m = VOL_TH_RE.exec(raw)) !== null) take(m, VOL_TH[m[2]]);
  if (best) return best.t;
  const ps = parseInt(packSize, 10);
  return isFinite(ps) && ps > 0 ? "แพ็ค " + ps : "";
}

/* ---------------------------------------------------------------------------
 * ✍️ สิ่งที่ทีมคลังทำได้ (ใบโจทย์ข้อ 5) — คิดที่นี่ ใช้ได้ทั้งฝั่งเว็บและฝั่งเซิร์ฟเวอร์
 *    1) สร้างแบรนด์  2) ใส่สินค้า+จำนวนลังของทั้งพาเลท  3) ย้ายพาเลท
 * ทุกตัวคืน {ok,err} — ห้ามโยน exception ให้หน้าเว็บค้าง และห้ามแก้ของเดิมถ้า err
 * ------------------------------------------------------------------------- */
export function canWrite(plan) {
  /* ⛔ โหลดผังไม่สำเร็จ = ห้ามเขียนอะไรทั้งนั้น (ใบโจทย์ข้อ 10.2 · กฎเดียวกับทั้งเว็บ)
     ผังที่ยังไม่เคยมีของเลย (pallets ว่าง) ต่างจาก "โหลดไม่สำเร็จ" — อันแรกเขียนได้ */
  if (!plan || typeof plan !== "object") return { ok: false, err: "ยังโหลดผังไม่สำเร็จ — ยังไม่ได้บันทึกอะไร ลองเปิดหน้านี้ใหม่" };
  if (plan.loadFail) return { ok: false, err: "ยังโหลดผังไม่สำเร็จ — ยังไม่ได้บันทึกอะไร ลองเปิดหน้านี้ใหม่" };
  return { ok: true };
}

export function putPallet(plan, code, item) {
  const w = canWrite(plan); if (!w.ok) return w;
  const s = parseSlot(code);
  if (!s) return { ok: false, err: "รหัสช่องไม่ถูกต้อง" };
  if (!item || !String(item.brand || "").trim()) return { ok: false, err: "ยังไม่ได้เลือกแบรนด์" };
  if (!plan.pallets) plan.pallets = {};
  if (!plan.del) plan.del = {};
  const old = plan.pallets[code] || null;
  plan.pallets[code] = {
    brand: String(item.brand).trim(),
    pcode: String(item.pcode == null ? "" : item.pcode).trim().slice(0, 40),  /* รหัสสินค้าจากไฟล์ dcode */
    size: String(item.size == null ? "" : item.size).trim(),                  /* ปริมาตรที่ขึ้นในช่อง */
    cases: caseNum(item.cases),          /* null = ยังไม่ได้นับ ไม่ใช่ 0 */
    note: String(item.note == null ? "" : item.note).trim(),
    at: (old && old.at) || Date.now(),
    up: Date.now(),
  };
  delete plan.del[code];                  /* ของกลับมาแล้ว — ล้าง tombstone ของช่องนั้น */
  return { ok: true, code: code };
}

/* ล้างช่อง = tombstone ไม่ใช่ลบทิ้ง (กฎข้อมูลห้ามหายของทั้งเว็บ)
   ช่องที่ล้างแล้วต้อง "ว่างอยู่เหมือนเดิม" หลังโหลดใหม่ ไม่ใช่ของเก่าเด้งกลับมา */
export function clearPallet(plan, code) {
  const w = canWrite(plan); if (!w.ok) return w;
  if (!parseSlot(code)) return { ok: false, err: "รหัสช่องไม่ถูกต้อง" };
  if (!plan.pallets) plan.pallets = {};
  if (!plan.del) plan.del = {};
  if (!plan.pallets[code]) return { ok: false, err: "ช่องนี้ว่างอยู่แล้ว" };
  delete plan.pallets[code];
  plan.del[code] = Date.now();
  return { ok: true, code: code };
}

/* ย้ายพาเลท — จำนวนพาเลททั้งคลัง "ต้องเท่าเดิมเป๊ะ" ก่อนและหลังย้าย
   ⚠️ ปลายทางมีของอยู่แล้ว = ไม่ย้าย และไม่แตะอะไรเลย (ไม่งั้นของปลายทางหายไปเงียบ ๆ) */
export function movePallet(plan, from, to) {
  const w = canWrite(plan); if (!w.ok) return w;
  const a = parseSlot(from), b = parseSlot(to);
  if (!a || !b) return { ok: false, err: "รหัสช่องไม่ถูกต้อง" };
  if (from === to) return { ok: false, err: "ช่องต้นทางกับปลายทางเป็นช่องเดียวกัน" };
  if (!plan.pallets) plan.pallets = {};
  if (!plan.del) plan.del = {};
  const it = plan.pallets[from];
  if (!it) return { ok: false, err: "ช่องต้นทางไม่มีพาเลท" };
  if (plan.pallets[to]) return { ok: false, err: "ช่องปลายทางมีพาเลทอยู่แล้ว — ย้ายตัวนั้นออกก่อน" };
  plan.pallets[to] = Object.assign({}, it, { up: Date.now() });
  delete plan.pallets[from];
  plan.del[from] = Date.now();
  delete plan.del[to];
  if (!Array.isArray(plan.moves)) plan.moves = [];
  plan.moves.push({ f: from, t: to, at: Date.now() });
  if (plan.moves.length > 2000) plan.moves = plan.moves.slice(-2000);
  return { ok: true, from: from, to: to };
}

export function putBrand(plan, name, color) {
  const w = canWrite(plan); if (!w.ok) return w;
  const nm = String(name == null ? "" : name).trim().slice(0, 40);
  if (!nm) return { ok: false, err: "ยังไม่ได้ใส่ชื่อแบรนด์" };
  if (!plan.brands) plan.brands = {};
  const c = color || BRAND_COLORS[nm] || { bg: "#6B7686", fg: "#FFFFFF" };
  const hex = (v, d) => (/^#[0-9A-Fa-f]{6}$/.test(String(v || "")) ? String(v).toUpperCase() : d);
  plan.brands[nm] = {
    bg: hex(c.bg, "#6B7686"),
    fg: hex(c.fg, "#FFFFFF"),
    at: (plan.brands[nm] && plan.brands[nm].at) || Date.now(),
  };
  return { ok: true, name: nm };
}

/* แบรนด์ที่หน้าเว็บเอาไปขึ้นปุ่ม — ของที่ทีมคลังสร้างเอง มาก่อนค่าตั้งต้นเสมอ */
export function brandsOf(plan) {
  const out = {};
  for (const k of Object.keys(BRAND_COLORS)) out[k] = Object.assign({}, BRAND_COLORS[k]);
  const b = (plan && plan.brands) || {};
  for (const k of Object.keys(b)) out[k] = Object.assign({}, out[k] || {}, b[k]);
  return out;
}

/* ---------------------------------------------------------------------------
 * 🖨 ผังสำหรับวาด/พิมพ์ — กระดานไวท์บอร์ด 90×120 ซม. (ใบโจทย์ข้อ 9)
 *    คืนเป็น "ตาราง" ล้วน ๆ ไม่มี HTML — ฝั่งหน้าเว็บค่อยเอาไปวาด
 *    ทีละชั้น: ชั้นไหนไม่ได้บอกมา เอาชั้นแรกใน cfg.levels
 * ------------------------------------------------------------------------- */
export function gridOf(plan, wh, cfg, level) {
  const c = cfg || WPLAN_DEF;
  const pal = (plan && plan.pallets) || {};
  const cols = colOrder(wh, c);
  const lv = level === undefined || level === null ? c.levels[0] : parseInt(level, 10);
  return {
    wh: String(wh),
    mirror: isMirrored(wh),
    level: lv,
    cols: cols,
    locks: lockList(c).map((lock) => ({
      lock: lock,
      cells: cols.map((col) => {
        const code = slotCode(wh, col, lock, lv);
        return { col: col, code: code, pallet: pal[code] || null };
      }),
    })),
  };
}
