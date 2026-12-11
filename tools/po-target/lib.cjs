/* ============================================================================
 * ตัวอ่านไฟล์สำหรับ "ต้องสั่ง PO เท่าไหร่ถึงจะปิดเป้า 1st Sale"
 *
 * ⚠️ ชื่อคอลัมน์ทุกตัวในไฟล์นี้ **ลอกมาจากตัวอ่านของเว็บเอง** (`dashboard_template.html`
 *    → parsePSI / parseDailyDcode / parseStockDcode) เพื่อให้เครื่องมือกับเว็บอ่านไฟล์
 *    เดียวกันด้วยกฎเดียวกัน — กฎเล่มเดียว ห้ามมีสองเล่ม
 * ==========================================================================*/
const path = require("path");
function req(n) {
  try { return require(n); } catch (e) {
    try { return require(path.join(__dirname, "..", "..", "node_modules", n)); } catch (e2) {
      throw new Error('ไม่พบโมดูล "' + n + '" — รัน:  npm i --no-save ' + n);
    }
  }
}
const XLSX = req("xlsx");

const num = v => { const x = parseFloat(String(v == null ? "" : v).replace(/,/g, "")); return isNaN(x) ? 0 : x; };

/* วันที่ใน Excel เป็นตัวเลข serial · สร้างด้วย Date.UTC แล้วอ่านกลับด้วย getUTC*
   (กฎของโปรเจกต์ — ห้ามใช้ toISOString กับเวลาท้องถิ่น ศูนย์อยู่ UTC+7) */
function xdate(v) {
  if (typeof v === "number" && v > 20000 && v < 80000) {
    const t = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
    return t.getUTCFullYear() + "-" + String(t.getUTCMonth() + 1).padStart(2, "0") +
           "-" + String(t.getUTCDate()).padStart(2, "0");
  }
  const s = String(v == null ? "" : v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = s.match(/^(\d{2})[\/-](\d{2})[\/-](\d{4})/); if (m) return m[3] + "-" + m[2] + "-" + m[1];
  return "";
}

/* หาคอลัมน์จากหัวตาราง — ตรงทั้งช่อง ไม่สนตัวพิมพ์ใหญ่เล็ก (กฎ hdrNorm ของเว็บ) */
const hnorm = s => String(s == null ? "" : s).replace(/ /g, " ").replace(/\s+/g, " ").trim().toLowerCase();
function colOf(head, name) { const t = hnorm(name); return head.findIndex(x => hnorm(x) === t); }
function colLike(head, re) { return head.findIndex(x => re.test(String(x == null ? "" : x))); }

function sheet(file, name) {
  const wb = XLSX.readFile(file);
  const s = name && wb.Sheets[name] ? name : wb.SheetNames[0];
  return { rows: XLSX.utils.sheet_to_json(wb.Sheets[s], { header: 1, raw: true }), name: s, all: wb.SheetNames };
}

/* ---------- แยกชนิดไฟล์จาก "หัวตารางของไฟล์เอง" ไม่ใช่จากชื่อไฟล์ -------------
   (กฎเดียวกับ upSniff ในเว็บ — ไฟล์ที่แยกไม่ออกต้องบอกชื่อ ห้ามเดาแล้วอ่านมั่ว) */
function kindOf(file) {
  let s; try { s = sheet(file); } catch (e) { return { kind: "", why: "เปิดไฟล์ไม่ได้: " + e.message }; }
  const h = s.rows[0] || [];
  if (colOf(h, "Stock Type") >= 0 && colOf(h, "Received Date") >= 0) return { kind: "psi", s: s };
  if (colLike(h, /\(PJP Code\)/) >= 0 && colLike(h, /\(NIV\)/) >= 0) return { kind: "sales", s: s };
  if (colOf(h, "ประเภทสต็อก") >= 0) return { kind: "stock", s: s };
  if (colOf(h, "Salesman Sales Target") >= 0) return { kind: "target", s: s };
  if (colOf(h, "Item Code") >= 0 && colOf(h, "Status") >= 0) return { kind: "master", s: s };
  return { kind: "", why: "หัวตารางไม่ตรงกับไฟล์ที่รู้จัก (ชีท " + s.all.join("/") + ")" };
}

/* ---------- ① ไฟล์ PSI = ยอดซื้อ 1st Sale (ศูนย์ออกบิลให้บีดี) ----------------
   · คีย์ด้วย **Invoice Date** = วันที่นับเป็นยอดซื้อ (กฎ psiCrOf ของเว็บ)
   · แถว Stock Type = Free คือของแถม GSV/NIV เป็น 0 → ไม่นับเป็นเงิน และไม่เอามาคิดต้นทุน
   · ต้นทุนต่อลัง = Value (NIV) ÷ Invoice Qty (CS) — **เงินที่ศูนย์เรียกเก็บจริง**
     ไม่ใช่ราคาตั้งจากไฟล์ราคา รหัสที่ไม่เคยซื้อจะไม่มีต้นทุน และต้องบอกชื่อ ห้ามเดา */
function readPSI(file) {
  const { rows } = sheet(file, "Export"); const h = rows[0] || [];
  const need = t => { const i = colOf(h, t); if (i < 0) throw new Error('ไฟล์ PSI ไม่มีคอลัมน์ "' + t + '"'); return i; };
  const ci = need("Invoice Date"), pi = need("Product Code"), qi = need("Invoice Qty (CS)"),
        vi = need("Value (NIV)"), st = need("Stock Type");
  const di = colOf(h, "Product Description");
  const byDay = {}, cost = {}, name = {};
  let buy = 0, free = 0, lo = "", hi = "";
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] || [], d = xdate(r[ci]); if (!d) continue;
    if (/free/i.test(String(r[st] == null ? "" : r[st]))) { free++; continue; }
    buy++;
    const v = num(r[vi]), q = num(r[qi]), c = String(r[pi] == null ? "" : r[pi]).trim();
    byDay[d] = (byDay[d] || 0) + v;
    if (c && q > 0) { cost[c] = cost[c] || { cs: 0, niv: 0 }; cost[c].cs += q; cost[c].niv += v; }
    if (c && di >= 0 && !name[c]) name[c] = String(r[di] == null ? "" : r[di]).trim();
    if (!lo || d < lo) lo = d; if (!hi || d > hi) hi = d;
  }
  return { byDay, cost, name, buy, free, from: lo, to: hi };
}

/* ---------- ② ไฟล์ยอดขาย dcode = ยอดขายออก 2nd Sale --------------------------
   คีย์ด้วย **วันที่ออกใบแจ้งหนี้** เหมือน parseDailyDcode · เงินคือ NIV ไม่ใช่ GSV
   ⚠️ "วัน" ที่เอาไปหารหาความเร็วขาย = วันที่มีบิลจริงในไฟล์ ไม่ใช่วันตามปฏิทิน
      (อาทิตย์ไม่มีบิล — หารด้วยวันปฏิทินจะได้ความเร็วต่ำกว่าจริง) */
function readSales(file) {
  const { rows } = sheet(file, "Export"); const h = rows[0] || [];
  const di = colLike(h, /ออกใบแจ้งหนี้.*Invoice Date|Invoice Date.*ออกใบแจ้งหนี้/);
  const vi = colLike(h, /\(NIV\)/);
  const pi = colLike(h, /รหัสสินค้า/);
  const ni = colLike(h, /ชื่อผลิตภัณฑ์/);
  const qi = colLike(h, /ปริมาณการขาย \(หีบ\)/);
  if (di < 0 || vi < 0 || pi < 0 || qi < 0) throw new Error("ไฟล์ยอดขายไม่มีคอลัมน์ วันที่ออกใบแจ้งหนี้ / NIV / รหัสสินค้า / ปริมาณการขาย (หีบ)");
  const byMonth = {}, days = {}, code = {};
  let lo = "", hi = "", n = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] || [], d = xdate(r[di]); if (!d) continue;
    n++; days[d] = 1;
    const v = num(r[vi]);
    byMonth[d.slice(0, 7)] = (byMonth[d.slice(0, 7)] || 0) + v;
    const c = String(r[pi] == null ? "" : r[pi]).trim(); if (!c) continue;
    code[c] = code[c] || { cs: 0, niv: 0, nm: "" };
    code[c].cs += num(r[qi]); code[c].niv += v;
    if (!code[c].nm && ni >= 0) code[c].nm = String(r[ni] == null ? "" : r[ni]).trim();
  }
  return { byMonth, code, days: Object.keys(days).sort(), rows: n, from: lo || Object.keys(days).sort()[0] || "", to: Object.keys(days).sort().pop() || "" };
}

/* ---------- ③ ไฟล์สต็อก dcode ------------------------------------------------
   ⚠️ นับเฉพาะ **คลังขาย (Sound)** — ของแถม (Free) และของเสีย (Damaged) ขายไม่ได้
      (กฎ DC_WH ของเว็บ · ห้ามเขียนเป็น "ที่ไม่ใช่ของแถม" ซึ่งจะดึงของเสียกลับเข้ามา) */
const WH = { sale: ["sound", "sales"], gift: ["free", "gift"], damage: ["damage"] };
function whOf(t) {
  const s = String(t == null ? "" : t).toLowerCase();
  const hit = Object.keys(WH).filter(k => WH[k].some(w => s.indexOf(w) >= 0));
  return hit.length === 1 ? hit[0] : "";          /* ตรงหลายถัง/ไม่ตรงเลย = ไม่รู้ ห้ามเดา */
}
function readStock(file) {
  const { rows } = sheet(file); const h = rows[0] || [];
  const need = t => { const i = colOf(h, t); if (i < 0) throw new Error('ไฟล์สต็อกไม่มีคอลัมน์ "' + t + '"'); return i; };
  const cCode = need("รหัสสินค้า"), cType = need("ประเภทสต็อก"),
        atCs = need("จำนวนสต๊อกคงเหลือปัจจุบัน (ลัง)"),
        trCs = colOf(h, "อยู่ระหว่างการขนส่ง (ลัง)"),
        cName = colOf(h, "ชื่อสินค้า");
  const on = {}, name = {}; let unknown = 0, gift = 0, dmg = 0, n = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] || [], c = String(r[cCode] == null ? "" : r[cCode]).trim(); if (!c) continue;
    const w = whOf(r[cType]);
    if (w === "gift") { gift++; continue; }
    if (w === "damage") { dmg++; continue; }
    if (!w) { unknown++; continue; }             /* ไม่รู้ว่าคลังอะไร = ไม่นับว่าขายได้ และรายงาน */
    n++;
    on[c] = (on[c] || 0) + num(r[atCs]) + (trCs >= 0 ? num(r[trCs]) : 0);
    if (cName >= 0 && !name[c]) name[c] = String(r[cName] == null ? "" : r[cName]).trim();
  }
  return { on, name, rows: n, gift, damage: dmg, unknown };
}

/* ---------- ④ ไฟล์เป้ารายหมวด (2nd Sale) ----------------------------------- */
function readTarget(file) {
  const { rows } = sheet(file, "Export"); const h = rows[0] || [];
  const ti = colOf(h, "Salesman Sales Target"), ai = colOf(h, "Salesman Sales Target Achieved"),
        bi = colOf(h, "Business Group");
  if (ti < 0 || ai < 0) throw new Error("ไฟล์เป้าไม่มีคอลัมน์ Salesman Sales Target");
  const byBU = {}; let target = 0, done = 0, n = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] || [], b = String(r[bi] == null ? "" : r[bi]).trim();
    if (!b || !/^[A-Za-z]/.test(b)) continue;     /* แถว "Applied filters:" ไม่ใช่ข้อมูล */
    n++; target += num(r[ti]); done += num(r[ai]);
    byBU[b] = byBU[b] || { t: 0, a: 0 }; byBU[b].t += num(r[ti]); byBU[b].a += num(r[ai]);
  }
  return { target, done, byBU, rows: n };
}

module.exports = { XLSX, req, num, xdate, colOf, colLike, sheet, kindOf, whOf,
  readPSI, readSales, readStock, readTarget };
