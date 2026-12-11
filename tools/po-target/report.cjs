#!/usr/bin/env node
/* ============================================================================
 * "พรุ่งนี้ต้องสั่ง PO เท่าไหร่ถึงจะปิดเป้า 1st Sale"
 *
 * เจ้าของสั่ง 11 ธ.ค. 69: *"พรุ่งนี้จะเป็นวันสุดท้ายของปี ที่ Unilever จะให้เครดิต 14 วัน
 * ผมจึงจะต้องเตรียมที่จะสั่งของลอตใหญ่ในวันพรุ่งนี้ โดยต้องสั่งให้แทบจะปิดเป้าหมาย 1st sale
 * ที่ยอด 11.14 ล้านบาท … สรุปจำนวนมาก่อน เทียบกับสต็อคปัจจุบัน"*
 *
 * วิธีใช้:
 *   npm i --no-save xlsx                       # ครั้งแรกครั้งเดียว
 *   node tools/po-target/report.cjs <ไฟล์ ...> --target=11140000 [--month=2026-12] [--days=30]
 *
 * โยนไฟล์เข้าไปกี่ไฟล์ก็ได้ ไม่ต้องเรียง — แยกชนิดจาก **หัวตารางของไฟล์เอง**
 *   PSI_Detail_Report*.xlsx              → ยอดซื้อ 1st Sale + ต้นทุนต่อลังจริง
 *   Sales_Analysis_report_Invoice_Level* → ยอดขายออก 2nd Sale + ความเร็วขายรายรหัส
 *   DataExtract*.xlsx (ไฟล์สต็อก dcode)  → ของที่มีอยู่ในคลังขาย
 *   Salesman_BU_Brand_Target_*           → เป้า 2nd Sale รายหมวด
 *
 * 🔒 ไฟล์จริงมีชื่อร้าน/ยอดขายจริง — **ห้าม commit เข้ามาใน repo นี้** (repo เป็น public)
 * ==========================================================================*/
const L = require("./lib.cjs");
const B = v => Math.round(v).toLocaleString();
const P = s => console.log(s);

const args = process.argv.slice(2);
const files = args.filter(a => a[0] !== "-");
const opt = {};
args.filter(a => a[0] === "-").forEach(a => { const m = a.match(/^--([a-z]+)=?(.*)$/); if (m) opt[m[1]] = m[2]; });
if (!files.length) { P("ใส่ไฟล์มาอย่างน้อย 1 ไฟล์ — ดูวิธีใช้ที่หัวไฟล์ report.cjs"); process.exit(1); }

const TARGET = L.num(opt.target || 0);
const DAYS = L.num(opt.days || 0) || 30;      /* อยากมีของขายกี่วัน */
let MONTH = opt.month || "";

/* ---------- อ่านไฟล์ทั้งหมด ---------- */
const got = { psi: null, sales: [], stock: null, target: null };
const bad = [];
files.forEach(f => {
  const k = L.kindOf(f);
  const short = f.split("/").pop();
  try {
    if (k.kind === "psi") { got.psi = L.readPSI(f); got.psi.file = short; }
    else if (k.kind === "sales") { const s = L.readSales(f); s.file = short; got.sales.push(s); }
    else if (k.kind === "stock") { got.stock = L.readStock(f); got.stock.file = short; }
    else if (k.kind === "target") { got.target = L.readTarget(f); got.target.file = short; }
    else bad.push(short + " — " + (k.why || "ไม่รู้จักไฟล์นี้"));
  } catch (e) { bad.push(short + " — " + e.message); }
});

P("════════ ไฟล์ที่อ่านได้ ════════");
if (got.psi) P("  ✅ PSI (ยอดซื้อ)      " + got.psi.file + "  ศูนย์ออกบิล " + got.psi.from + " → " + got.psi.to);
else P("  ❌ ยังไม่มีไฟล์ PSI — คิดยอดซื้อและต้นทุนต่อลังไม่ได้");
got.sales.forEach(s => P("  ✅ ยอดขายออก        " + s.file + "  บิล " + s.days[0] + " → " + s.days[s.days.length - 1] + " (" + s.days.length + " วัน)"));
if (!got.sales.length) P("  ❌ ยังไม่มีไฟล์ยอดขาย — คิดความเร็วขายรายรหัสไม่ได้");
if (got.stock) P("  ✅ สต็อก             " + got.stock.file + "  คลังขาย " + got.stock.rows + " รหัส (ของแถม " + got.stock.gift + " · ของเสีย " + got.stock.damage + (got.stock.unknown ? " · ไม่รู้คลัง " + got.stock.unknown : "") + ")");
else P("  ⚠️ ยังไม่มีไฟล์สต็อก — ตัวเลขที่แนะนำจะ **ไม่ได้หักของที่มีอยู่แล้ว**");
if (got.target) P("  ✅ เป้ารายหมวด       " + got.target.file);
bad.forEach(b => P("  ⛔ อ่านไม่ได้: " + b));

/* ---------- ① ยอดซื้อ 1st Sale ---------- */
let bought = 0, lastBuy = "";
if (got.psi) {
  const ds = Object.keys(got.psi.byDay).sort();
  if (!MONTH && ds.length) MONTH = ds[ds.length - 1].slice(0, 7);
  P("\n════════ ① ยอดซื้อ 1st Sale (NIV ที่ศูนย์ออกบิลให้บีดี) ════════");
  const byM = {};
  ds.forEach(d => { byM[d.slice(0, 7)] = (byM[d.slice(0, 7)] || 0) + got.psi.byDay[d]; });
  Object.keys(byM).sort().forEach(m => P("   " + m + "   " + B(byM[m]).padStart(12) + (m === MONTH ? "   ← เดือนที่คิดเป้า" : "")));
  P("   ── รายวันของ " + MONTH + " ──");
  ds.filter(d => d.slice(0, 7) === MONTH).forEach(d => { bought += got.psi.byDay[d]; lastBuy = d; P("      " + d + "   " + B(got.psi.byDay[d]).padStart(12)); });
  P("   รวมซื้อแล้ว " + B(bought) + " บาท (ถึง " + (lastBuy || "-") + ")");
}

/* ---------- ② ยอดขายออก 2nd Sale ---------- */
const sell = {}; let sellTot = 0, sellDays = {};
got.sales.forEach(s => {
  Object.keys(s.code).forEach(c => {
    sell[c] = sell[c] || { cs: 0, niv: 0, nm: "" };
    if (!MONTH || s.days.some(d => d.slice(0, 7) === MONTH)) {
      sell[c].cs += s.code[c].cs; sell[c].niv += s.code[c].niv;
      if (!sell[c].nm) sell[c].nm = s.code[c].nm;
    }
  });
  s.days.forEach(d => { if (!MONTH || d.slice(0, 7) === MONTH) sellDays[d] = 1; });
});
Object.keys(sell).forEach(c => { sellTot += sell[c].niv; });
const nDay = Object.keys(sellDays).length;
if (got.sales.length) {
  P("\n════════ ② ยอดขายออก 2nd Sale ════════");
  got.sales.forEach(s => Object.keys(s.byMonth).sort().forEach(m => P("   " + m + "   " + B(s.byMonth[m]).padStart(12) + "   (" + s.file + ")")));
  P("   เดือน " + MONTH + ": " + Object.keys(sell).length + " รหัส · NIV " + B(sellTot) + " · มีบิล " + nDay + " วัน");
}
if (got.target) {
  P("\n════════ ③ เป้า 2nd Sale รายหมวด ════════");
  P("   เป้ารวม " + B(got.target.target) + " · ทำได้ " + B(got.target.done) +
    " = " + (got.target.target ? Math.round(got.target.done / got.target.target * 1000) / 10 : 0) + "%");
  Object.keys(got.target.byBU).sort().forEach(b =>
    P("   " + b.padEnd(20) + " เป้า " + B(got.target.byBU[b].t).padStart(11) + "   ทำได้ " + B(got.target.byBU[b].a).padStart(11)));
}

/* ---------- ④ ต้องสั่งเท่าไหร่ ---------- */
if (!TARGET) { P("\n(ใส่ --target=... เพื่อให้คำนวณว่าต้องสั่งอีกเท่าไหร่)"); process.exit(0); }
if (!got.psi) { P("\n⛔ ไม่มีไฟล์ PSI จึงคิดต่อไม่ได้ — ต้นทุนต่อลังมาจากไฟล์นั้นเท่านั้น"); process.exit(1); }
const gap = TARGET - bought;
P("\n════════ ④ ต้องสั่งอีกเท่าไหร่ ════════");
P("   เป้า 1st Sale " + B(TARGET) + " − ซื้อแล้ว " + B(bought) + " = ยังขาด " + B(gap) + " บาท");
P("   ⚠️ 'ซื้อแล้ว' นับเฉพาะที่ศูนย์ออกบิลถึง " + lastBuy + " — บิลหลังจากนั้นยังไม่อยู่ในไฟล์");
P("   ⚠️ ของที่สั่งไปแล้วแต่ศูนย์ยังไม่ออกบิล ก็ยังไม่ถูกหักออกจากช่องนี้");
if (gap <= 0) { P("   🟢 ปิดเป้าแล้ว"); process.exit(0); }
if (!got.sales.length) { P("   ⛔ ไม่มีไฟล์ยอดขาย จึงแบ่งเป็นรายสินค้าไม่ได้"); process.exit(1); }

/* สั่งตาม "สัดส่วนที่ขายจริงเดือนนี้" — ซื้อในส่วนผสมที่ขายออกจริง
   ⚠️ ต้นทุนต่อลังมาจากไฟล์ PSI (เงินที่ศูนย์เรียกเก็บจริง) ไม่ใช่ราคาตั้ง
   ⚠️ รหัสที่ไฟล์ PSI ไม่เคยมี = ไม่รู้ต้นทุน → **ไม่ใส่ในใบสั่ง และบอกจำนวนไว้** ห้ามเดา */
const plan = []; const noCost = [];
Object.keys(sell).forEach(c => {
  const k = got.psi.cost[c];
  if (!k || k.cs <= 0) { if (sell[c].niv > 0) noCost.push({ c: c, nm: sell[c].nm, v: sell[c].niv }); return; }
  const cpc = k.niv / k.cs;
  const share = sellTot > 0 ? sell[c].niv / sellTot : 0;
  let cs = Math.round(gap * share / cpc);
  const have = got.stock ? (got.stock.on[c] || 0) : 0;
  const rate = nDay > 0 ? sell[c].cs / nDay : 0;          /* ลัง/วันที่มีบิล */
  const cover = rate > 0 ? have / rate : null;            /* มีของพอขายกี่วัน */
  if (got.stock) cs = Math.max(0, cs - Math.floor(have));  /* หักของที่มีอยู่แล้ว */
  if (cs < 1) return;
  plan.push({ c, cs, cpc, baht: cs * cpc, sold: sell[c].cs, rate, have, cover, nm: sell[c].nm || got.psi.name[c] || "" });
});
plan.sort((a, b) => b.baht - a.baht);
const sum = plan.reduce((s, p) => s + p.baht, 0);

P("\n   สั่งตามสัดส่วนที่ขายจริงเดือนนี้" + (got.stock ? " · หักของที่มีในคลังขายแล้ว" : " · ยังไม่ได้หักสต็อก"));
P("   " + "รหัส".padEnd(11) + "ขาย(ลัง)".padStart(9) + "ลัง/วัน".padStart(8) +
  (got.stock ? "คงเหลือ".padStart(9) + "พอขาย(วัน)".padStart(11) : "") +
  "ทุน/ลัง".padStart(9) + "สั่ง(ลัง)".padStart(10) + "เป็นเงิน".padStart(12) + "  สินค้า");
plan.slice(0, Number(opt.top || 40)).forEach(p => P("   " + p.c.padEnd(11) +
  String(Math.round(p.sold)).padStart(9) + (Math.round(p.rate * 10) / 10).toFixed(1).padStart(8) +
  (got.stock ? String(Math.round(p.have)).padStart(9) + (p.cover == null ? "—" : String(Math.round(p.cover))).padStart(11) : "") +
  String(Math.round(p.cpc)).padStart(9) + String(p.cs).padStart(10) + B(p.baht).padStart(12) + "  " + p.nm.slice(0, 32)));
if (plan.length > Number(opt.top || 40)) P("   ... อีก " + (plan.length - Number(opt.top || 40)) + " รหัส");
P("   รวม " + plan.length + " รหัส = " + B(sum) + " บาท  (ขาดอยู่ " + B(gap) + ")");
if (noCost.length) {
  noCost.sort((a, b) => b.v - a.v);
  P("\n   ⚠️ ขายได้แต่ไฟล์ PSI ไม่เคยมีการซื้อ จึงไม่รู้ต้นทุน — ไม่ได้ใส่ในใบสั่ง " + noCost.length + " รหัส");
  P("      (ยอดขายรวม " + B(noCost.reduce((s, x) => s + x.v, 0)) + " บาท · สูงสุด: " +
    noCost.slice(0, 3).map(x => x.c).join(", ") + ")");
}
if (!got.stock) P("\n   ⚠️ ยังไม่ได้ใส่ไฟล์สต็อก ตัวเลขนี้จึงเป็น 'ซื้อเท่าที่ขาด' ไม่ใช่ 'ซื้อเพิ่มจากที่มี'");
