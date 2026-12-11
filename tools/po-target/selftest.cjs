#!/usr/bin/env node
/* ตรวจตัวอ่านของ tools/po-target ด้วยไฟล์ที่สร้างเอง
   ⛔ รหัส/ชื่อสินค้าสมมติทั้งหมด — repo เป็น public ไฟล์จริงห้ามเข้ามา
   รัน:  node tools/po-target/selftest.cjs   ต้องขึ้น ALL PASS */
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const L = require("./lib.cjs"), X = L.XLSX;
const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? "" : String(x)]);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "potgt-"));
const wr = (name, rows, sheet) => {
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), sheet || "Export");
  const f = path.join(dir, name); X.writeFile(wb, f); return f;
};
/* วันที่ → serial แบบที่ dcode เขียนลงไฟล์จริง */
const ser = ymd => { const [y, m, d] = ymd.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000); };

/* ───────── ① ไฟล์ PSI ───────── */
const psiH = ["Region","Distributor Code","Product Code","Product Description","Invoice Date",
  "Invoice Number","Received Date","Stock Type","Invoice Qty (CS)","Received Qty (CS)","GSV","Value (NIV)"];
const psiF = wr("PSI_Detail_Report_9.xlsx", [psiH,
  /* A: ซื้อ 2 บิล 10+10 ลัง เป็นเงิน 1000+1400 ⇒ ทุน/ลัง = 120 */
  ["BKK","15389839","90000001","สบู่ทดสอบ ก 12X100ก",ser("2026-12-02"),"INV1",ser("2026-12-02"),"Sound",10,10,2000,1000],
  ["BKK","15389839","90000001","สบู่ทดสอบ ก 12X100ก",ser("2026-12-05"),"INV2",ser("2026-12-05"),"Sound",10,10,2800,1400],
  /* B: ซื้อ 5 ลัง 2500 ⇒ ทุน/ลัง = 500 */
  ["BKK","15389839","90000002","ผงซักฟอกทดสอบ ข 6X2000ก",ser("2026-12-05"),"INV2",ser("2026-12-05"),"Sound",5,5,4000,2500],
  /* ของแถม — GSV/NIV เป็น 0 ห้ามนับเป็นเงิน และห้ามเอามาคิดต้นทุน */
  ["BKK","15389839","90000001","สบู่ทดสอบ ก 12X100ก",ser("2026-12-05"),"INV2",ser("2026-12-05"),"Free",99,99,0,0],
  /* เดือนก่อน — ต้องแยกเดือนได้ */
  ["BKK","15389839","90000001","สบู่ทดสอบ ก 12X100ก",ser("2026-11-20"),"INV0",ser("2026-11-21"),"Sound",10,10,1800,900]]);
const psi = L.readPSI(psiF);
t("① PSI แยกชนิดไฟล์จากหัวตารางได้", L.kindOf(psiF).kind === "psi", L.kindOf(psiF).kind);
t("① อ่านวันที่แบบ serial ของ Excel ถูก", psi.from === "2026-11-20" && psi.to === "2026-12-05", psi.from + "→" + psi.to);
t("① คีย์ยอดซื้อด้วยวันที่ศูนย์ออกบิล (ไม่ใช่วันคลังรับ)", psi.byDay["2026-11-20"] === 900, JSON.stringify(psi.byDay));
t("① ของแถมไม่ถูกนับเป็นเงิน", psi.byDay["2026-12-05"] === 1400 + 2500, psi.byDay["2026-12-05"]);
t("① นับแถวซื้อ/ของแถมแยกกัน", psi.buy === 4 && psi.free === 1, psi.buy + "/" + psi.free);
t("🔑 ① ต้นทุนต่อลัง = NIV ที่ศูนย์เรียกเก็บจริง ÷ ลังที่บิล",
  Math.round(psi.cost["90000001"].niv / psi.cost["90000001"].cs) === 110 &&
  psi.cost["90000002"].niv / psi.cost["90000002"].cs === 500,
  JSON.stringify(psi.cost));
t("🔑 ① ของแถมไม่ทำให้ต้นทุนต่อลังเพี้ยน (ลังของแถมไม่เข้าตัวหาร)",
  psi.cost["90000001"].cs === 30, psi.cost["90000001"].cs);

/* ───────── ② ไฟล์ยอดขาย dcode ───────── */
const slH = ["รหัสศูนย์จัดจําหน่าย (Distributor Code)","รหัส (PJP Code)","วันที่ออกใบแจ้งหนี้ (Invoice Date)",
  "รหัสสินค้า (Product Code)","ชื่อผลิตภัณฑ์ (Product Name)","ปริมาณการขาย (หีบ) (Sale Quantity in Aggr.CS)",
  " จีเอสวี (GSV)","เอ็นไอวี (NIV)"];
const slF = wr("Sales_Analysis_report_Invoice_Level_9.xlsx", [slH,
  ["2096","209611",ser("2026-12-03"),"90000001","สบู่ทดสอบ ก",6,1500,900],
  ["2096","209612",ser("2026-12-03"),"90000002","ผงซักฟอกทดสอบ ข",2,900,600],
  ["2096","209611",ser("2026-12-05"),"90000001","สบู่ทดสอบ ก",4,1000,600],
  /* รหัสที่ขายได้แต่ไม่เคยซื้อในไฟล์ PSI — ต้องถูกกันออกและบอกจำนวน */
  ["2096","209611",ser("2026-12-05"),"90000009","ของทดสอบ ค",3,800,500]]);
const sl = L.readSales(slF);
t("② ยอดขายแยกชนิดไฟล์จากหัวตารางได้", L.kindOf(slF).kind === "sales", L.kindOf(slF).kind);
t("🔑 ② ใช้ช่อง NIV ไม่ใช่ GSV", sl.byMonth["2026-12"] === 2600, sl.byMonth["2026-12"]);
t("🔑 ② นับ 'วัน' จากวันที่มีบิลจริง ไม่ใช่วันตามปฏิทิน", sl.days.length === 2, JSON.stringify(sl.days));
t("② รวมลังต่อรหัสถูก", sl.code["90000001"].cs === 10, sl.code["90000001"].cs);

/* ───────── ③ ไฟล์สต็อก dcode ───────── */
const stH = ["รหัสสินค้า","ชื่อสินค้า","ประเภทสต็อก","จำนวนลังคงเหลือปิดวัน","จำนวนชิ้นคงเหลือปิดวัน",
  "จำนวนสต๊อกคงเหลือปัจจุบัน (ลัง)","จำนวนสต๊อกคงเหลือปัจจุบัน (ชิ้น)","อยู่ระหว่างการขนส่ง (ลัง)","อยู่ระหว่างการขนส่ง (ชิ้น)"];
const stF = wr("DataExtract_9.xlsx", [stH,
  ["90000001","สบู่ทดสอบ ก","01-Sound",20,0,12,0,3,0],
  ["90000002","ผงซักฟอกทดสอบ ข","01-Sound",8,0,5,0,0,0],
  ["90000001","สบู่ทดสอบ ก","99-Free",50,0,50,0,0,0],      /* ของแถม — ขายไม่ได้ */
  ["90000002","ผงซักฟอกทดสอบ ข","02-Damaged",7,0,7,0,0,0], /* ของเสีย — ขายไม่ได้ */
  ["90000003","ของทดสอบ ง","77-Quarantine",9,0,9,0,0,0]],  /* ไม่รู้จัก — ไม่นับ และต้องรายงาน */
  "DataExtract");
const st = L.readStock(stF);
t("③ สต็อกแยกชนิดไฟล์จากหัวตารางได้", L.kindOf(stF).kind === "stock", L.kindOf(stF).kind);
t("🔑 ③ นับเฉพาะคลังขาย (Sound) + ของที่กำลังขนส่งเข้ามา", st.on["90000001"] === 15 && st.on["90000002"] === 5,
  JSON.stringify(st.on));
t("🔑 ③ ของแถมและของเสียไม่ถูกนับว่าขายได้", st.gift === 1 && st.damage === 1 && !("90000003" in st.on),
  st.gift + "/" + st.damage);
t("🔑 ③ ประเภทสต็อกที่ไม่รู้จัก = ไม่นับ และนับแยกไว้รายงาน (ไม่รู้ ≠ ขายได้)",
  st.unknown === 1, st.unknown);
t("③ whOf ไม่เดาเมื่อเข้าได้หลายถัง", L.whOf("99-Free Damaged") === "" && L.whOf("01-Sound") === "sale",
  L.whOf("99-Free Damaged") + "/" + L.whOf("01-Sound"));

/* ───────── ④ ไฟล์เป้ารายหมวด ───────── */
const tgF = wr("Salesman_BU_Brand_Target_Achievement_9.xlsx", [
  ["Region","PJP Code","Business Group","Salesman Sales Target","Salesman Sales Target Achieved","Achieved %"],
  ["BKK","209611","HOME CARE",100000,40000,0.4],
  ["BKK","209612","HOME CARE",50000,30000,0.6],
  ["Applied filters:\nmonth is Current Month"]]);
const tg = L.readTarget(tgF);
t("④ เป้ารายหมวดอ่านได้ และข้ามแถว Applied filters", tg.rows === 2 && tg.target === 150000 && tg.done === 70000,
  JSON.stringify([tg.rows, tg.target, tg.done]));

/* ───────── ⑤ ไฟล์ที่ไม่รู้จัก ต้องบอกชื่อ ไม่ใช่เดา ───────── */
const junk = wr("อะไรก็ไม่รู้.xlsx", [["ก","ข","ค"], [1, 2, 3]]);
t("⑤ ไฟล์ที่แยกชนิดไม่ออก ต้องตอบว่าไม่รู้จัก พร้อมเหตุผล",
  L.kindOf(junk).kind === "" && !!L.kindOf(junk).why, JSON.stringify(L.kindOf(junk)));

/* ───────── ⑥ รันทั้งเครื่องมือจริง ───────── */
const out = cp.execFileSync(process.execPath,
  [path.join(__dirname, "report.cjs"), psiF, slF, stF, tgF, junk, "--target=100000", "--month=2026-12"],
  { encoding: "utf8" });
t("⑥ รายงานบอกยอดซื้อสะสมของเดือนที่เลือก", /รวมซื้อแล้ว 4,900 บาท/.test(out), (out.match(/รวมซื้อแล้ว.*/) || [""])[0]);
t("⑥ รายงานบอกว่ายังขาดเท่าไหร่", /ยังขาด 95,100 บาท/.test(out), (out.match(/ยังขาด.*/) || [""])[0]);
t("🔑 ⑥ รหัสที่ไม่รู้ต้นทุน ไม่อยู่ในใบสั่ง และถูกนับไว้บอก",
  /ไม่รู้ต้นทุน — ไม่ได้ใส่ในใบสั่ง 1 รหัส/.test(out) && !/90000009\s+\d/.test(out),
  (out.match(/ไม่รู้ต้นทุน.*/) || [""])[0]);
t("🔑 ⑥ หักของที่มีในคลังขายออกจากจำนวนที่สั่ง", /หักของที่มีในคลังขายแล้ว/.test(out),
  (out.match(/สั่งตามสัดส่วน.*/) || [""])[0]);
t("⑥ บอกชื่อไฟล์ที่อ่านไม่ได้ ไม่เงียบ", /อ่านไม่ได้:.*อะไรก็ไม่รู้/.test(out), (out.match(/อ่านไม่ได้.*/) || [""])[0]);
t("⑥ เตือนว่ายอดซื้อนับถึงวันที่ไฟล์มีเท่านั้น", /บิลหลังจากนั้นยังไม่อยู่ในไฟล์/.test(out));

/* ไม่มีไฟล์สต็อก ⇒ ต้องบอกว่ายังไม่ได้หักสต็อก ไม่ใช่เงียบ */
const out2 = cp.execFileSync(process.execPath,
  [path.join(__dirname, "report.cjs"), psiF, slF, "--target=100000", "--month=2026-12"], { encoding: "utf8" });
t("🔑 ⑥ ไม่มีไฟล์สต็อก ต้องบอกออกมา ไม่ใช่คิดว่าสต็อกเป็นศูนย์",
  /ยังไม่ได้หักสต็อก/.test(out2) && /ยังไม่มีไฟล์สต็อก/.test(out2));

fs.rmSync(dir, { recursive: true, force: true });
let p = 0, f = 0;
A.forEach(([ok, n, x]) => { if (ok) { p++; console.log("  ✓ " + n); } else { f++; console.log("  ✗ " + n + (x ? "  → " + x : "")); } });
console.log("\n" + (f === 0 ? "ALL PASS (" + p + " checks)" : f + " FAILED of " + (p + f)));
process.exit(f === 0 ? 0 : 1);
