#!/usr/bin/env node
/* ============================================================================
 * 🚫 cancel.cjs — ผูกรหัสสำหรับ "ยกเลิก DT Discount" ใน dcode
 *
 * ทำไมต้องมีเครื่องมือนี้ (เจ้าของ 7 ธ.ค. 69):
 *   *"ดูท่าน่าจะต้องให้คุณผูกรหัสให้ เพราะรายการพวกนี้เป็นรายร้านเลย มันเยอะมาก"*
 *
 * dcode เก็บ DT Discount เป็น **1 เรคอร์ด ต่อ 1 ร้าน × 1 สินค้า × 1 ขั้น** และคู่มือ
 * "วิธีการยกเลิก DT Discount 1/7–7/7" ให้ยกเลิกทีละรหัส โดยต้องเดินสองต่อ:
 *
 *   ① เมนู Customer Discount      → ได้ "รหัสส่วนลด"  CDP-xxxxxxxx (1 ร้าน × 1 สินค้า)
 *   ② เมนู Current Promotion      → วาง CDP ในช่อง Ref. Promo Code → ได้ "Promo Code" JCxx-xxxxxxx
 *   ③ เมนู Current Promotion Approver → ใส่ Promo Code → Edit → เลื่อน End Date → Save
 *
 * ต่อนี้คือ "ผูกรหัส" ที่เครื่องมือนี้ทำให้: อ่านไฟล์ Excel ของทั้งสองเมนู แล้ว join
 * CDP → JC ให้ครบทุกแถวในครั้งเดียว แทนที่จะวางทีละรหัสหลายพันครั้ง
 *
 * ใช้:
 *   node tools/dtdiscount/cancel.cjs <CustomerDiscount.xlsx> [CurrentPromotion.xlsx] [--opts]
 *     --start 05-12-2026     เลือกเฉพาะโปรที่ "วันที่เริ่มต้น" ตรงนี้ (ตัวคัดที่แม่นที่สุด)
 *     --codes 6559…,6576…    จำกัดเฉพาะรหัสสินค้า (คั่นด้วยคอมมา)
 *     --fe N                 เลือกเฉพาะ ForEvery นี้ (N = จำกัดตามขั้น · Y = ไม่จำกัด)
 *     --end 08-12-2026       วันจบใหม่ที่จะไปกรอกใน Approver (เขียนลงไฟล์ไว้เตือน)
 *     --out <file.xlsx>      ที่เก็บผลลัพธ์ (ค่าเริ่มต้น: ข้าง ๆ ไฟล์แรก)
 *   node tools/dtdiscount/cancel.cjs --selftest     ← ต้องขึ้น ALL PASS
 *
 * ⛔ ไฟล์ที่อ่านและไฟล์ที่เขียน มีรหัสร้านลูกค้าจริง — repo เป็น public
 *    ห้ามคอมมิตไฟล์เหล่านั้นเด็ดขาด เครื่องมือนี้เก็บเฉพาะ "วิธีอ่าน" ไม่เก็บข้อมูล
 *
 * กฎที่ยึด (กฎเดิมของโปรเจกต์ทั้งนั้น):
 *   · หาคอลัมน์จาก "ข้อความหัวตารางทั้งช่อง" ไม่ใช่ตำแหน่ง · หัวที่ต้องมีแล้วหาย = หยุด ไม่เก็บอะไร
 *   · dcode สะกดหัวตารางไม่เหมือนกันสองครั้ง (ไทย/อังกฤษ) จึงลองทั้งสองชุด แล้ว**ถอยไปจับจาก
 *     รูปแบบของค่าในคอลัมน์** (CDP-… / JCxx-…) และ**บอกออกมาว่าใช้กฎไหน** ไม่เดาเงียบ ๆ
 *   · CDP ที่หา JC ไม่เจอ = **นับและระบุรหัส** ไม่ตัดทิ้ง (ไม่รู้ ≠ ไม่มี)
 *   · ไม่มีไฟล์ Current Promotion = เขียนว่า "รอไฟล์" ไม่ใช่เว้นว่างเฉย ๆ
 * ========================================================================== */
"use strict";
const path = require("path");
const XLSX = require(path.join(__dirname, "..", "..", "node_modules", "xlsx"));

/* ---------- หัวตาราง: ตัดช่องว่าง (รวม  ) + ตัวพิมพ์เล็ก เหมือน hdrNorm ในเว็บ ---------- */
const hdrNorm = (s) => String(s == null ? "" : s).replace(/[\s ]+/g, " ").trim().toLowerCase();
function hdrIx(hdr, names) {
  const H = hdr.map(hdrNorm);
  for (const n of names) {
    const i = H.indexOf(hdrNorm(n));
    if (i >= 0) return i;
  }
  return -1;
}
/* หาคอลัมน์จาก "รูปร่างของค่า" เมื่อหัวตารางสะกดไม่ตรงชุดไหนเลย */
function shapeIx(rows, re, minHit) {
  const n = Math.min(rows.length, 400);
  let best = -1, bestHit = 0;
  const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  for (let c = 0; c < cols; c++) {
    let hit = 0;
    for (let i = 0; i < n; i++) if (re.test(String(rows[i][c] == null ? "" : rows[i][c]).trim())) hit++;
    if (hit > bestHit) { bestHit = hit; best = c; }
  }
  return bestHit >= (minHit || Math.max(1, Math.floor(n * 0.8))) ? best : -1;
}
const RE_CDP = /^CDP-[0-9a-f]{8,}$/i;
const RE_JC  = /^JC\d{1,4}-\d{3,}$/i;

const sheetRows = (wb, name) =>
  XLSX.utils.sheet_to_json(wb.Sheets[name || wb.SheetNames[0]], { header: 1, raw: true, defval: "" });
const txt = (v) => String(v == null ? "" : v).trim();

/* ---------- ① ไฟล์ Customer Discount (เมนู Customer Discount → ดาวน์โหลด Excel) ---------- */
function readCustomerDiscount(rows) {
  if (!rows.length) throw new Error("ไฟล์ Customer Discount ว่างเปล่า");
  const H = rows[0];
  const ix = {
    cdp: hdrIx(H, ["รหัสส่วนลด", "Discount Code"]),
    shop: hdrIx(H, ["รหัสร้านค้า", "Outlet Code", "Outlet Code*"]),
    prod: hdrIx(H, ["Product Hierarchy value", "Product Hierarchy Value"]),
    free: hdrIx(H, ["รหัสสินค้า", "Product Code"]),
    bt: hdrIx(H, ["customer_discount.buy_type", "Buy Type", "Buy Type*"]),
    min: hdrIx(H, ["ขั้นต่ำในการซื้อ", "Minimum Buy", "Min Buy", "Min Buy*"]),
    gt: hdrIx(H, ["ประเภทที่ได้รับ", "Get Type", "Get Type*"]),
    gv: hdrIx(H, ["มูลค่าที่ได้รับ", "Get Value", "Get Value*"]),
    fe: hdrIx(H, ["customer_discount.forEvery", "For Every"]),
    d1: hdrIx(H, ["วันที่เริ่มต้น", "Start Date", "Start Date*"]),
    d2: hdrIx(H, ["วันที่สิ้นสุด", "End Date", "End Date*"]),
    st: hdrIx(H, ["สถานะ", "Status"]),
  };
  const how = [];
  if (ix.cdp < 0) {
    ix.cdp = shapeIx(rows.slice(1), RE_CDP);
    if (ix.cdp < 0) throw new Error('ไม่พบคอลัมน์ "รหัสส่วนลด" (Discount Code) ในไฟล์ Customer Discount — ยังไม่ได้อ่านอะไรเลย');
    how.push("หา 'รหัสส่วนลด' จากรูปแบบ CDP-… เพราะหัวตารางสะกดไม่ตรงที่รู้จัก");
  }
  for (const k of ["shop", "d1"]) {
    if (ix[k] < 0) throw new Error('ไม่พบคอลัมน์ "' + (k === "shop" ? "รหัสร้านค้า" : "วันที่เริ่มต้น") + '" ในไฟล์ Customer Discount — ยังไม่ได้อ่านอะไรเลย');
  }
  const out = [];
  for (const r of rows.slice(1)) {
    const cdp = txt(r[ix.cdp]);
    if (!cdp) continue;
    out.push({
      cdp,
      shop: txt(r[ix.shop]),
      lvl: hdrIx(H, ["Product Hierarchy level"]) >= 0 ? txt(r[hdrIx(H, ["Product Hierarchy level"])]) : "",
      uom: hdrIx(H, ["UOM"]) >= 0 ? txt(r[hdrIx(H, ["UOM"])]) : "",
      prod: ix.prod >= 0 ? txt(r[ix.prod]) : "",
      free: ix.free >= 0 ? txt(r[ix.free]) : "",
      bt: ix.bt >= 0 ? txt(r[ix.bt]) : "",
      min: ix.min >= 0 ? txt(r[ix.min]) : "",
      gt: ix.gt >= 0 ? txt(r[ix.gt]) : "",
      gv: ix.gv >= 0 ? txt(r[ix.gv]) : "",
      fe: ix.fe >= 0 ? txt(r[ix.fe]) : "",
      d1: txt(r[ix.d1]),
      d2: ix.d2 >= 0 ? txt(r[ix.d2]) : "",
      st: ix.st >= 0 ? txt(r[ix.st]) : "",
    });
  }
  return { rows: out, how };
}

/* ---------- ② ไฟล์ Current Promotion (เมนู Current Promotion → ดาวน์โหลด Excel) ----------
   คู่มือหน้า 4/7: กรอง Ref. Promo Type = CD แล้วดาวน์โหลด ⇒ ได้ Promo Code คู่กับ Ref. Promo Code
   ยังไม่เคยเห็นไฟล์จริง จึงลองหัวตารางทั้งไทยและอังกฤษ แล้วถอยไปจับรูปแบบของค่า */
function readCurrentPromotion(rows) {
  if (!rows.length) throw new Error("ไฟล์ Current Promotion ว่างเปล่า");
  const H = rows[0], body = rows.slice(1);
  const how = [];
  let iJC = hdrIx(H, ["Promo Code", "รหัสโปรโมชั่น", "Promotion Code", "Code"]);
  let iRef = hdrIx(H, ["Ref. Promo Code", "Ref Promo Code", "Reference Code", "รหัสอ้างอิง"]);
  if (iJC < 0) {
    iJC = shapeIx(body, RE_JC);
    if (iJC >= 0) how.push("หา 'Promo Code' จากรูปแบบ JCxx-xxxxxxx");
  }
  if (iRef < 0) {
    iRef = shapeIx(body, RE_CDP);
    if (iRef >= 0) how.push("หา 'Ref. Promo Code' จากรูปแบบ CDP-…");
  }
  if (iJC < 0 || iRef < 0)
    throw new Error('ไม่พบคอลัมน์ "Promo Code" หรือ "Ref. Promo Code" ในไฟล์ Current Promotion — ยังไม่ได้อ่านอะไรเลย');
  if (iJC === iRef) throw new Error("คอลัมน์ Promo Code กับ Ref. Promo Code ชี้คอลัมน์เดียวกัน — ไฟล์ผิดรูปแบบ");
  const iSt = hdrIx(H, ["Status", "สถานะ"]);
  const iD2 = hdrIx(H, ["End Date", "วันที่สิ้นสุด"]);
  const map = new Map();
  let dup = 0;
  for (const r of body) {
    const ref = txt(r[iRef]), jc = txt(r[iJC]);
    if (!ref || !jc) continue;
    if (map.has(ref) && map.get(ref).jc !== jc) dup++;
    map.set(ref, { jc, st: iSt >= 0 ? txt(r[iSt]) : "", d2: iD2 >= 0 ? txt(r[iD2]) : "" });
  }
  return { map, how, dup, n: map.size };
}

/* ---------- เลือกเฉพาะรายการที่จะยกเลิก ---------- */
function pick(rows, o) {
  const codes = o.codes && o.codes.length ? new Set(o.codes) : null;
  return rows.filter((r) => {
    if (o.start && r.d1 !== o.start) return false;
    if (o.fe && r.fe !== o.fe) return false;
    if (codes && !codes.has(r.prod) && !codes.has(r.free)) return false;
    return true;
  });
}
/* สรุปเป็นกลุ่ม: 1 กลุ่ม = 1 เงื่อนไขโปร (สินค้า+กติกา+ช่วงวัน) */
function groups(sel) {
  const g = new Map();
  for (const r of sel) {
    const k = [r.prod, r.free, r.min, r.bt, r.gt, r.gv, r.fe, r.d1, r.d2].join("|");
    if (!g.has(k)) g.set(k, { r, n: 0, shops: new Set() });
    const x = g.get(k);
    x.n++;
    x.shops.add(r.shop);
  }
  return [...g.values()];
}

/* ---------- เขียนไฟล์ผลลัพธ์ ---------- */
function build(sel, gs, jc, opt) {
  const wb = XLSX.utils.book_new();
  const got = (c) => (jc && jc.map.get(c)) || null;
  const miss = sel.filter((r) => !got(r.cdp));

  const sum = [["สรุปรายการที่ต้องยกเลิก (เลื่อนวันจบโปร)"], []];
  sum.push(["จำนวนรายการ (1 รายการ = 1 ร้าน × 1 สินค้า)", sel.length]);
  sum.push(["จำนวนร้าน", new Set(sel.map((r) => r.shop)).size]);
  sum.push(["จำนวนสินค้า", new Set(sel.map((r) => r.prod || r.free)).size]);
  sum.push(["วันจบใหม่ที่จะไปกรอก", opt.end || "(ยังไม่ระบุ — ใส่ --end)"]);
  sum.push([]);
  sum.push(["เลขที่ใช้แก้ (Promo Code JC…)", jc ? "ผูกได้ " + (sel.length - miss.length) + " · ยังไม่เจอ " + miss.length
    : "⏳ รอไฟล์ Current Promotion — ยังผูกไม่ได้"]);
  sum.push([]);
  sum.push(["สินค้าที่ซื้อ", "ของแถม", "ซื้อครบ", "หน่วยเงื่อนไข", "ได้", "ForEvery", "เริ่ม", "จบ", "รายการ", "ร้าน"]);
  for (const x of gs)
    sum.push([x.r.prod, x.r.free, x.r.min, x.r.bt === "A" ? "บาท" : x.r.bt === "Q" ? "ชิ้น" : x.r.bt,
      (x.r.gt === "F" ? "แถม " : x.r.gt === "P" ? "ลด " : "") + x.r.gv, x.r.fe, x.r.d1, x.r.d2, x.n, x.shops.size]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sum), "สรุป");

  const head = ["ลำดับ", "รหัสส่วนลด (CDP)", "Promo Code (JC) ที่ต้องแก้", "สถานะโปร", "รหัสร้านค้า",
    "สินค้าที่ซื้อ", "ของแถม", "ซื้อครบ", "ได้", "ForEvery", "วันเริ่ม", "วันจบเดิม", "วันจบใหม่"];
  const body = sel.map((r, i) => {
    const m = got(r.cdp);
    return [i + 1, r.cdp, m ? m.jc : (jc ? "⚠️ ไม่พบในไฟล์ Current Promotion" : "⏳ รอไฟล์ Current Promotion"),
      m ? m.st : "", r.shop, r.prod, r.free, r.min, r.gv, r.fe, r.d1, r.d2, opt.end || ""];
  });
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head].concat(body)), "รายการที่ต้องยกเลิก");

  /* ชีทสำหรับ "วางทีละรหัส" ตามคู่มือ — คอลัมน์เดียว ไม่มีหัวอื่นมากวน */
  const paste = jc
    ? [["Promo Code (วางในหน้า Current Promotion Approver)"]].concat(
        sel.map((r) => [got(r.cdp) ? got(r.cdp).jc : ""]).filter((x) => x[0]))
    : [["รหัสส่วนลด CDP (วางในช่อง Ref. Promo Code หน้า Current Promotion)"]].concat(sel.map((r) => [r.cdp]));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(paste), "เลขสำหรับวาง");

  if (miss.length && jc)
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(
      [["รหัสส่วนลดที่ยังหา Promo Code ไม่เจอ", "รหัสร้านค้า", "สินค้า"]].concat(
        miss.map((r) => [r.cdp, r.shop, r.prod]))), "ยังหาไม่เจอ");
  return { wb, miss };
}

/* ============================================================================
 * 📤 ไฟล์สำหรับ "อัปโหลด Excel" ในหน้า Customer Discount
 *
 * วัดแล้ว 7 ธ.ค. 69: ไฟล์ที่ **ดาวน์โหลด** จากหน้านั้น มีครบทั้ง 13 ช่องของเทมเพลตอัพ (DT_H2)
 * ไม่ขาดสักช่อง ต่างกันแค่สองอย่าง — **ลำดับคอลัมน์** (Buy Type/Min Buy สลับกัน และ For Every
 * อยู่คนละที่) กับการที่ช่อง **Discount Code ถูกเติมมาแล้ว** (ตอนอัพของใหม่ช่องนี้เว้นว่าง)
 * บวกอีก 2 ช่องที่ระบบใส่เอง (สถานะ · SALAB_UNITS)
 *
 * ⚠️ **นี่ยังไม่ใช่ข้อพิสูจน์ว่าอัพทับแล้วจะ "แก้ของเดิม"** — คู่มือไม่ได้เขียนไว้
 *    จึงต้อง **ทดลองกับ 1 รายการก่อนเสมอ** (--only 1) แล้วดาวน์โหลดมาดูว่า
 *      · รหัสเดิมเปลี่ยนวันจบ  = อัพทับได้ → ทำทั้ง 6,363 รายการได้ในครั้งเดียว
 *      · มีรหัส CDP ใหม่โผล่   = มันสร้างซ้ำ → **หยุดทันที** กลับไปใช้วิธีทีละรายการ
 *
 * ⚠️ รูปแบบวันที่ต่างกันด้วย: ไฟล์ดาวน์โหลดเขียน dd-mm-yyyy ส่วนเทมเพลตอัพต้องเป็น
 *    **yyyy-mm-dd เป็นข้อความ** (วัดจากไฟล์ของมาโครเอง) — แปลงให้แล้ว ถ้าไม่แปลงคือผิดทั้งไฟล์
 * ========================================================================== */
const DT_H2 = ["Discount Code", "Outlet Code*", "Product Hierarchy level", "Product Hierarchy value",
  "Min Buy*", "Buy Type*", "Get Type*", "Get Value*", "Product Code", "UOM", "For Every",
  "Start Date*", "End Date*"];

/* dd-mm-yyyy → yyyy-mm-dd · ที่เป็น yyyy-mm-dd อยู่แล้วปล่อยผ่าน · อ่านไม่ออก = โยน ไม่เดา */
function isoDate(s) {
  const t = txt(s);
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) return t;
  m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(t);
  if (!m) throw new Error('อ่านวันที่ "' + t + '" ไม่ออก — ต้องเป็น dd-mm-yyyy หรือ yyyy-mm-dd');
  const d = +m[1], mo = +m[2];
  if (d < 1 || d > 31 || mo < 1 || mo > 12) throw new Error('วันที่ "' + t + '" ไม่ใช่วันที่จริง');
  return m[3] + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
}
const num = (v) => { const n = Number(txt(v)); return Number.isFinite(n) && txt(v) !== "" ? n : null; };

function buildUpload(sel, endDate) {
  if (!endDate) throw new Error("ต้องบอกวันจบใหม่ด้วย --end dd-mm-yyyy");
  const end = isoDate(endDate);
  const body = sel.map((r) => [
    r.cdp || null,                 /* ← ช่องนี้คือหัวใจ: ของใหม่เว้นว่าง ของแก้ใส่รหัสเดิม */
    r.shop || null, r.lvl || null, r.prod || null,
    num(r.min), r.bt || null, r.gt || null, num(r.gv),
    r.free || null, r.uom || null, r.fe || null,
    isoDate(r.d1), end,
  ]);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([DT_H2].concat(body));
  ws["!cols"] = DT_H2.map((h) => ({ wch: Math.max(11, Math.min(26, h.length + 3)) }));
  XLSX.utils.book_append_sheet(wb, ws, "V2");
  return wb;
}

/* ---------- selftest: ข้อมูลสมมติล้วน repo เป็น public ---------- */
function selftest() {
  let pass = 0, fail = 0;
  const t = (name, ok, got) => { if (ok) { pass++; console.log("  ✓ " + name); }
    else { fail++; console.log("  ✗ FAIL: " + name + (got === undefined ? "" : " → " + got)); } };

  const cd = [
    ["รหัสส่วนลด", "รหัสร้านค้า", "Product Hierarchy level", "Product Hierarchy value",
     "customer_discount.buy_type", "ขั้นต่ำในการซื้อ", "ประเภทที่ได้รับ", "มูลค่าที่ได้รับ",
     "customer_discount.forEvery", "รหัสสินค้า", "UOM", "วันที่เริ่มต้น", "วันที่สิ้นสุด", "สถานะ"],
    ["CDP-aaaa1111bbbb2222", "9000001", "P", "60000001", "Q", 11, "F", "3", "N", "60000001", "PCS", "05-12-2026", "31-12-2026", "อนุมัติ"],
    ["CDP-aaaa1111bbbb3333", "9000002", "P", "60000001", "Q", 11, "F", "3", "N", "60000001", "PCS", "05-12-2026", "31-12-2026", "อนุมัติ"],
    ["CDP-aaaa1111bbbb4444", "9000001", "P", "60000002", "Q", 7, "F", "1", "N", "60000002", "PCS", "05-12-2026", "31-12-2026", "อนุมัติ"],
    ["CDP-cccc1111dddd5555", "9000003", "P", "60000009", "Q", 8, "F", "1", "Y", "60000009", "PCS", "01-12-2026", "31-12-2026", "อนุมัติ"],
  ];
  const R = readCustomerDiscount(cd);
  t("อ่านไฟล์ Customer Discount ได้ครบทุกแถว", R.rows.length === 4, R.rows.length);
  t("หัวตารางภาษาไทยอ่านได้ตรง", R.rows[0].prod === "60000001" && R.rows[0].fe === "N", JSON.stringify(R.rows[0]));

  const sel = pick(R.rows, { start: "05-12-2026" });
  t("คัดด้วยวันที่เริ่ม → ได้เฉพาะของเรา ไม่ปนของทีม dcode", sel.length === 3, sel.length);
  t("…และของทีม dcode (เริ่มคนละวัน) ไม่หลุดเข้ามา", !sel.some((r) => r.fe === "Y"));
  t("คัดด้วย ForEvery ได้", pick(R.rows, { fe: "Y" }).length === 1);
  t("คัดด้วยรหัสสินค้าได้", pick(R.rows, { codes: ["60000002"] }).length === 1);

  const gs = groups(sel);
  t("จัดกลุ่มตามเงื่อนไขโปร ไม่ใช่ตามร้าน", gs.length === 2, gs.length);
  t("…นับร้านแบบไม่ซ้ำในกลุ่ม", gs[0].shops.size === 2 && gs[0].n === 2, gs[0].n + "/" + gs[0].shops.size);

  /* ไฟล์ Current Promotion — หัวอังกฤษตามภาพในคู่มือ */
  const cp = [
    ["Promo Code", "Promo Description", "Start Date", "End Date", "Status", "Ref. Promo Code", "Ref. Promo Type"],
    ["JC99-0000011", "DT Customer Discount", "05-12-2026", "31-12-2026", "Active", "CDP-aaaa1111bbbb2222", "CD"],
    ["JC99-0000022", "DT Customer Discount", "05-12-2026", "31-12-2026", "Active", "CDP-aaaa1111bbbb3333", "CD"],
    ["JC99-0000099", "DT Customer Discount", "01-12-2026", "31-12-2026", "Active", "CDP-cccc1111dddd5555", "CD"],
  ];
  const J = readCurrentPromotion(cp);
  t("อ่านไฟล์ Current Promotion ได้", J.n === 3, J.n);
  t("ผูก CDP → Promo Code ถูกคู่", J.map.get("CDP-aaaa1111bbbb2222").jc === "JC99-0000011");

  const B = build(sel, gs, J, { end: "08-12-2026" });
  t("รหัสที่ผูกไม่ได้ ต้องนับและระบุ ไม่ตัดทิ้ง", B.miss.length === 1 && B.miss[0].cdp === "CDP-aaaa1111bbbb4444",
    B.miss.length);
  const names = B.wb.SheetNames.join(",");
  t("มีชีท สรุป / รายการ / เลขสำหรับวาง / ยังหาไม่เจอ",
    /สรุป/.test(names) && /รายการที่ต้องยกเลิก/.test(names) && /เลขสำหรับวาง/.test(names) && /ยังหาไม่เจอ/.test(names), names);
  const det = XLSX.utils.sheet_to_json(B.wb.Sheets["รายการที่ต้องยกเลิก"], { header: 1 });
  t("ทุกแถวอยู่ครบ (ไม่หายแม้ผูกไม่ได้)", det.length === 1 + sel.length, det.length);
  t("แถวที่ผูกไม่ได้ เขียนเหตุผลไว้ ไม่ปล่อยว่าง", /ไม่พบ/.test(String(det[3][2])), String(det[3][2]));

  const B2 = build(sel, gs, null, {});
  t('ไม่มีไฟล์ Current Promotion → เขียน "รอไฟล์" ไม่ใช่ช่องว่าง',
    /รอไฟล์/.test(String(XLSX.utils.sheet_to_json(B2.wb.Sheets["รายการที่ต้องยกเลิก"], { header: 1 })[1][2])));
  t("…และชีทเลขสำหรับวาง ให้ CDP แทน เพื่อไปหา Promo Code ต่อ",
    /Ref\. Promo Code/.test(String(XLSX.utils.sheet_to_json(B2.wb.Sheets["เลขสำหรับวาง"], { header: 1 })[0][0])));

  /* หัวตารางสะกดคนละแบบ → ต้องถอยไปจับรูปแบบของค่า แล้วบอกว่าใช้กฎไหน */
  const cp2 = cp.map((r, i) => (i === 0 ? ["รหัส", "คำอธิบาย", "เริ่ม", "จบ", "สถานะ", "อ้างอิง", "ชนิด"] : r));
  const J2 = readCurrentPromotion(cp2);
  t("หัวตารางที่ไม่รู้จัก → จับจากรูปแบบ CDP-/JC- ได้", J2.n === 3, J2.n);
  t("…และบอกออกมาว่าใช้กฎไหน ไม่เดาเงียบ ๆ", J2.how.length === 2, JSON.stringify(J2.how));

  /* ---- ไฟล์สำหรับอัปโหลด ---- */
  const UW = buildUpload(sel, "08-12-2026");
  const ua = XLSX.utils.sheet_to_json(UW.Sheets.V2, { header: 1, defval: null, raw: true });
  t("หัวตารางไฟล์อัพ = เทมเพลต V2 เป๊ะทุกตัวอักษร", JSON.stringify(ua[0]) === JSON.stringify(DT_H2), JSON.stringify(ua[0]));
  t("ชีทชื่อ V2", UW.SheetNames.join(",") === "V2", UW.SheetNames.join(","));
  t("เรียงคอลัมน์ตามเทมเพลตอัพ ไม่ใช่ตามไฟล์ดาวน์โหลด (Min Buy มาก่อน Buy Type)",
    ua[1][4] === 11 && ua[1][5] === "Q", JSON.stringify(ua[1]));
  t("ใส่ Discount Code เดิมไว้ (ของใหม่ช่องนี้เว้นว่าง — นี่คือจุดต่าง)",
    ua[1][0] === "CDP-aaaa1111bbbb2222", String(ua[1][0]));
  t("แปลงวันที่ dd-mm-yyyy → yyyy-mm-dd ทั้งวันเริ่มและวันจบ",
    ua[1][11] === "2026-12-05" && ua[1][12] === "2026-12-08", ua[1][11] + " / " + ua[1][12]);
  t("วันจบใหม่ทับทุกแถว ส่วนวันเริ่มคงเดิม", ua.slice(1).every((r) => r[12] === "2026-12-08"));
  t("จำนวนเป็นตัวเลข รหัสเป็นข้อความ",
    typeof ua[1][4] === "number" && typeof ua[1][7] === "number" && typeof ua[1][1] === "string",
    typeof ua[1][4] + "/" + typeof ua[1][7] + "/" + typeof ua[1][1]);
  t("ทุกแถวของที่เลือก ลงไฟล์ครบ", ua.length === 1 + sel.length, ua.length);
  t("ForEvery/UOM/level ยกมาจากของเดิม ไม่ได้คิดใหม่",
    ua[1][10] === "N" && ua[1][9] === "PCS" && ua[1][2] === "P", JSON.stringify([ua[1][2], ua[1][9], ua[1][10]]));
  let uthrew = "";
  try { buildUpload(sel, ""); } catch (e) { uthrew = e.message; }
  t("ไม่บอกวันจบใหม่ → หยุด ไม่เขียนไฟล์", /--end/.test(uthrew), uthrew);
  uthrew = "";
  try { buildUpload([{ ...sel[0], d1: "ไม่ใช่วันที่" }], "08-12-2026"); } catch (e) { uthrew = e.message; }
  t("วันที่อ่านไม่ออก → หยุดและฟ้อง ไม่เดา", /อ่านวันที่/.test(uthrew), uthrew);
  t("isoDate ปล่อยผ่านรูปแบบที่ถูกอยู่แล้ว", isoDate("2026-12-08") === "2026-12-08");
  uthrew = "";
  try { isoDate("32-13-2026"); } catch (e) { uthrew = e.message; }
  t("วันที่ที่ไม่มีจริง → ฟ้อง", /ไม่ใช่วันที่จริง/.test(uthrew), uthrew);

  let threw = "";
  try { readCurrentPromotion([["a", "b"], ["1", "2"]]); } catch (e) { threw = e.message; }
  t("ไฟล์ที่ไม่ใช่ → หยุดและฟ้อง ไม่เก็บอะไร", /ไม่พบคอลัมน์/.test(threw), threw);
  threw = "";
  try { readCustomerDiscount([["x"], ["y"]]); } catch (e) { threw = e.message; }
  t("ไฟล์ Customer Discount ที่ไม่ใช่ → หยุดและฟ้อง", /ไม่พบคอลัมน์/.test(threw), threw);

  console.log(fail ? "\n" + fail + " FAILED of " + (pass + fail) : "\nALL PASS (" + pass + " checks)");
  process.exit(fail ? 1 : 0);
}

/* ---------- main ---------- */
function main(argv) {
  if (argv.includes("--selftest")) return selftest();
  const opt = { codes: [] };
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--start") opt.start = argv[++i];
    else if (a === "--end") opt.end = argv[++i];
    else if (a === "--fe") opt.fe = argv[++i];
    else if (a === "--codes") opt.codes = String(argv[++i] || "").split(/[,\s]+/).filter(Boolean);
    else if (a === "--out") opt.out = argv[++i];
    else if (a === "--upload") opt.upload = argv[++i];
    else if (a === "--only") opt.only = Math.max(1, parseInt(argv[++i], 10) || 1);
    else if (!a.startsWith("--")) files.push(a);
  }
  if (!files.length) {
    console.log("ใช้: node tools/dtdiscount/cancel.cjs <CustomerDiscount.xlsx> [CurrentPromotion.xlsx] " +
      "[--start dd-mm-yyyy] [--fe N] [--codes a,b] [--end dd-mm-yyyy] [--out x.xlsx]");
    process.exit(1);
  }
  const R = readCustomerDiscount(sheetRows(XLSX.readFile(files[0])));
  R.how.forEach((h) => console.log("ℹ️  " + h));
  console.log("อ่าน Customer Discount: " + R.rows.length.toLocaleString() + " รายการ");

  /* ยังไม่ได้เลือกตัวคัด → แสดงช่วงวันที่ให้เลือก แล้วหยุด (ไม่เดาให้) */
  if (!opt.start && !opt.fe && !opt.codes.length) {
    const by = {};
    R.rows.forEach((r) => { const k = r.d1 + " → " + r.d2 + "  (ForEvery " + (r.fe || "ว่าง") + ")"; by[k] = (by[k] || 0) + 1; });
    console.log("\nยังไม่ได้บอกว่าจะยกเลิกชุดไหน — ในไฟล์มีชุดเหล่านี้:");
    Object.entries(by).sort((a, b) => b[1] - a[1]).forEach(([k, v]) => console.log("   " + k + "   " + v.toLocaleString() + " รายการ"));
    console.log("\nเลือกด้วย --start dd-mm-yyyy (แม่นที่สุด) หรือ --fe / --codes");
    process.exit(1);
  }
  let sel = pick(R.rows, opt);
  if (!sel.length) { console.log("⚠️ ไม่มีรายการตรงเงื่อนไขที่เลือก — ไม่ได้เขียนไฟล์"); process.exit(1); }
  const selAll = sel.length;
  if (opt.only) {
    sel = sel.slice(0, opt.only);
    console.log("🧪 โหมดทดลอง: เอาแค่ " + sel.length + " รายการแรก จาก " + selAll.toLocaleString() + " รายการ");
  }
  const gs = groups(sel);

  let jc = null;
  if (files[1]) {
    jc = readCurrentPromotion(sheetRows(XLSX.readFile(files[1])));
    jc.how.forEach((h) => console.log("ℹ️  " + h));
    console.log("อ่าน Current Promotion: " + jc.n.toLocaleString() + " รหัส" + (jc.dup ? "  ⚠️ ซ้ำ " + jc.dup : ""));
  } else {
    console.log("⏳ ยังไม่ได้ให้ไฟล์ Current Promotion — จะเขียนเฉพาะรหัส CDP ไว้ก่อน");
  }

  const B = build(sel, gs, jc, opt);
  const out = opt.out || path.join(path.dirname(files[0]), "DT-Cancel-" + (opt.start || "list").replace(/\D/g, "") + ".xlsx");
  XLSX.writeFile(B.wb, out, { bookSST: true });

  console.log("\nรายการที่ต้องยกเลิก: " + sel.length.toLocaleString() + " รายการ · " +
    new Set(sel.map((r) => r.shop)).size.toLocaleString() + " ร้าน · " +
    new Set(sel.map((r) => r.prod || r.free)).size + " สินค้า");
  gs.forEach((x) => console.log("   " + (x.r.prod || "-") + " ซื้อครบ " + x.r.min +
    (x.r.bt === "A" ? " บาท" : " ชิ้น") + " " + (x.r.gt === "F" ? "แถม " : "ลด ") + x.r.gv +
    " · ForEvery=" + x.r.fe + "  → " + x.n + " รายการ / " + x.shops.size + " ร้าน"));
  if (jc) console.log("ผูก Promo Code ได้ " + (sel.length - B.miss.length).toLocaleString() +
    " · ยังหาไม่เจอ " + B.miss.length.toLocaleString() + (B.miss.length ? " (อยู่ในชีท 'ยังหาไม่เจอ')" : ""));
  console.log("เขียนไฟล์: " + out);

  if (opt.upload) {
    XLSX.writeFile(buildUpload(sel, opt.end), opt.upload, { bookSST: true });
    console.log("\n📤 ไฟล์สำหรับลองอัปโหลด: " + opt.upload + "  (" + sel.length.toLocaleString() + " แถว)");
    console.log("   เรียงคอลัมน์ตามเทมเพลตอัพ · ใส่ Discount Code เดิมไว้ · วันที่เป็น yyyy-mm-dd");
    if (!opt.only || sel.length > 1)
      console.log("   ⚠️ ยังไม่เคยพิสูจน์ว่าอัพทับแล้วแก้ของเดิมได้ — ควรลอง --only 1 ก่อนเสมอ");
    else
      console.log("   ✅ ลองอัพไฟล์นี้ แล้วดาวน์โหลด Customer Discount ใหม่: รหัสเดิมเปลี่ยนวันจบ = ใช้ได้ ·" +
        " มีรหัส CDP ใหม่โผล่ = มันสร้างซ้ำ ให้หยุดทันที");
  }
}
main(process.argv.slice(2));
