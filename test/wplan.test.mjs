/* ============================================================================
 * 🏭 แปลนคลังพาเลท — ทดสอบตัวคิดเลขล้วน ๆ (ไม่ต้องเปิดเบราว์เซอร์ ไม่ต้องมีไฟล์จริง)
 *
 * ใบโจทย์ของเจ้าของ (2 ม.ค. 70) ข้อ 11 สั่งเทสต์ไว้ 6 ข้อ — อยู่ใน §① ถึง §⑥ ตามลำดับนั้น:
 *   ① ผังพลิกซ้าย-ขวาแล้วต้องยังตรงกัน (12 พลิกกับ 13 · 14 พลิกกับ 15)
 *   ② ชั้น 3 กับชั้น 4 แยกกันเด็ดขาด เขียนชั้นหนึ่งห้ามไปโดนอีกชั้น
 *   ③ ย้ายพาเลทแล้วจำนวนพาเลททั้งคลังต้องเท่าเดิมเป๊ะ
 *   ④ ช่องที่ล้างแล้วต้องยังว่างอยู่หลังโหลดใหม่ (ของเก่าห้ามเด้งกลับ)
 *   ⑤ "?" (ยังไม่ได้นับ) ห้ามถูกนับเป็น 0
 *   ⑥ โหลดผังไม่สำเร็จ = ห้ามเขียนอะไรทั้งนั้น
 * แล้วเติม §⑦ ของตัวเอง: รหัสช่อง · แถวพาเลทกับชั้นต้องไม่ปนกัน · กฎ repo สาธารณะ
 *
 * รัน: node test/wplan.test.mjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
import { readFileSync } from "fs";
import {
  WH_LIST, WH_BD, WH_MIRROR, WPLAN_DEF, BRAND_COLORS,
  slotCode, parseSlot, slotsOf, aisleOrder, isMirrored,
  caseNum, countWh, caseText,
  canWrite, putPallet, clearPallet, movePallet, putBrand, brandsOf, gridOf,
} from "../lib/wplan.js";

let ok = 0, bad = 0;
const t = (name, cond, extra) => {
  if (cond) { ok++; console.log("  ✓ " + name + (extra ? "  [" + extra + "]" : "")); }
  else { bad++; console.log("  ✗ FAIL: " + name + (extra ? "  → " + extra : "")); }
};
/* 🧯 อ่านช่องที่ "อาจไม่มี" โดยไม่ทำให้ทั้งชุดตาย
   เจอเอง 2 ม.ค. 70 ตอนถอดด่าน movePallet/canWrite: พอด่านหาย ช่องที่เทสต์อ่านอยู่ก็หายตาม
   แล้ว .brand ของ undefined ทำให้ทั้งชุด crash ⇒ ไม่มีสรุปผลออกมาเลย
   กฎบ้านนี้: ด่านที่ถูกถอดต้อง "รายงานว่าไม่ผ่าน" ไม่ใช่ฆ่าทั้งชุด */
const at = (o, k) => ((o && o[k]) || {});

/* ผังเปล่าที่เขียนได้ — ต่างจาก "โหลดไม่สำเร็จ" (ดู §⑥) */
const blank = () => ({ pallets: {}, brands: {}, del: {}, moves: [] });

/* วางพาเลทให้ครบทุกช่องของโกดังหนึ่งหลัง เอาไว้นับก่อน-หลัง */
function fill(plan, wh, brand = "OMO", cases = 30) {
  for (const code of slotsOf(wh)) putPallet(plan, code, { brand, size: "18x500ml", cases });
  return plan;
}

console.log("\n🏭 แปลนคลังพาเลท — ตัวคิดเลข\n");

/* ========================================================================
 * ① ผังพลิกซ้าย-ขวาแล้วยังตรงกัน
 * ======================================================================*/
console.log("① ผังแม่ชุดเดียว แล้วพลิกเอา");
{
  t("โกดังบีดีมี 3 หลัง (12·13·14) และ 15 เป็นของ Choice ใส่ไว้เทียบ",
    WH_BD.join() === "12,13,14" && WH_LIST.join() === "12,13,14,15");

  /* ใบโจทย์: 12 พลิกกับ 13 · 14 พลิกกับ 15 ⇒ คู่ที่พลิกกันต้อง "ไม่เหมือนกัน" พอดี 1 ใน 2 */
  t("12 พลิกกับ 13", isMirrored("12") !== isMirrored("13"));
  t("14 พลิกกับ 15", isMirrored("14") !== isMirrored("15"));

  const master = aisleOrder("13");          /* ผังแม่ = ฝั่งที่ทางเดินเรียง 4·3·2·1 ซ้าย→ขวา */
  const flip = aisleOrder("12");
  t("ผังแม่ทางเดินเรียง 4·3·2·1 ซ้าย→ขวา (ใบโจทย์ห้ามสลับเลข)", master.join() === "4,3,2,1", master.join());
  t("หลังที่พลิกเรียงกลับกันพอดี", flip.join() === master.slice().reverse().join(), flip.join());
  t("พลิกแล้วเลขทางเดินยังเป็นชุดเดิม ไม่ได้เปลี่ยนเลข",
    flip.slice().sort().join() === master.slice().sort().join());

  /* 🔑 หัวใจของข้อนี้: พลิกแค่ "ลำดับที่วาด" — รหัสช่องห้ามเปลี่ยนแม้แต่ตัวเดียว */
  const p = blank();
  putPallet(p, "12-B4-3", { brand: "OMO", cases: 10 });
  t("ทางเดิน 4 ของหลังที่พลิก ก็ยังชื่อ 4 ในรหัสช่อง (ไปโผล่อีกฝั่งของภาพเท่านั้น)",
    !!p.pallets["12-B4-3"] && at({v:parseSlot("12-B4-3")},"v").aisle === 4);

  const g12 = gridOf(p, "12"), g13 = gridOf(blank(), "13");
  t("ภาพของสองหลังมีจำนวนช่องเท่ากันเป๊ะ",
    g12.rows.length === g13.rows.length && (at(g12.rows,0).cells||[]).length === (at(g13.rows,0).cells||[]).length);
  t("ภาพบอกเองว่าหลังนี้พลิกอยู่", g12.mirror === true && g13.mirror === false);
  t("ช่องแรกซ้ายสุดของสองหลังคนละทางเดินกัน (ภาพพลิกกันจริง)",
    at(at(g12.rows,0).cells,0).aisle !== at(at(g13.rows,0).cells,0).aisle,
    "12 ซ้ายสุด=" + at(at(g12.rows,0).cells,0).aisle + " · 13 ซ้ายสุด=" + at(at(g13.rows,0).cells,0).aisle);

  /* ⛔ ผังต้องมีชุดเดียว — ถ้ามีใครก๊อปเป็น 4 ชุด ไฟล์จะมีคำว่า rows: ซ้ำหลายที่ */
  const src = readFileSync(new URL("../lib/wplan.js", import.meta.url), "utf8");
  t("ผังแม่ถูกประกาศที่เดียว ไม่ได้ก๊อปเป็น 4 ชุด",
    (src.match(/rows:\s*\[/g) || []).length === 1, (src.match(/rows:\s*\[/g) || []).length + " ที่");
}

/* ========================================================================
 * ② ชั้น 3 กับชั้น 4 แยกกันเด็ดขาด
 * ======================================================================*/
console.log("\n② ชั้น 3 กับชั้น 4 ไม่ปนกัน");
{
  t("ใบโจทย์ใช้ชั้น 3 กับ 4 เท่านั้น", WPLAN_DEF.levels.join() === "3,4");

  const p = blank();
  putPallet(p, "13-B4-3", { brand: "OMO", size: "18x500ml", cases: 40 });
  putPallet(p, "13-B4-4", { brand: "Breeze", size: "12x800ml", cases: 25 });
  t("ช่องเดียวกันคนละชั้น เก็บคนละแบรนด์ได้",
    at(p.pallets,"13-B4-3").brand === "OMO" && at(p.pallets,"13-B4-4").brand === "Breeze");

  putPallet(p, "13-B4-3", { brand: "Comfort", cases: 5 });
  t("เขียนทับชั้น 3 แล้วชั้น 4 ไม่ขยับเลย",
    at(p.pallets,"13-B4-3").brand === "Comfort" && at(p.pallets,"13-B4-4").brand === "Breeze" &&
    at(p.pallets,"13-B4-4").cases === 25);

  clearPallet(p, "13-B4-3");
  t("ล้างชั้น 3 แล้วชั้น 4 ยังอยู่ครบ", !p.pallets["13-B4-3"] && !!p.pallets["13-B4-4"]);

  const c = countWh(p, "13");
  t("นับแยกตามชั้นได้ และชั้นที่ว่างไม่ถูกนับ", c.byLevel[4] === 1 && !c.byLevel[3], JSON.stringify(c.byLevel));

  /* แถวพาเลท (A–D) กับชั้น (3/4) เป็นคนละเรื่อง — ตัวแปรต้องไม่ชื่อ row ทั้งคู่ */
  const s = parseSlot("13-B4-3");
  t("รหัสช่องแยก 'แถวพาเลท' กับ 'ชั้น' ออกจากกัน",
    at({s:s},"s").rackRow === "B" && at({s:s},"s").level === 3 && at({s:s},"s").aisle === 4, JSON.stringify(s));
  const src = readFileSync(new URL("../lib/wplan.js", import.meta.url), "utf8");
  t("โค้ดไม่ได้ตั้งชื่อตัวแปรว่า row เฉย ๆ (กันสับสนกับชั้น)", !/\brow\s*[:=,)]/.test(src.replace(/rows/g, "")));
}

/* ========================================================================
 * ③ ย้ายพาเลทแล้วจำนวนต้องเท่าเดิม
 * ======================================================================*/
console.log("\n③ ย้ายพาเลทแล้วของไม่หายไม่งอก");
{
  const p = blank();
  putPallet(p, "13-A4-3", { brand: "OMO", size: "18x500ml", cases: 40 });
  putPallet(p, "13-C2-4", { brand: "Dove", size: "24x100g", cases: 18 });
  const before = countWh(p, "13");

  const r = movePallet(p, "13-A4-3", "13-D1-3");
  const after = countWh(p, "13");
  t("ย้ายสำเร็จ", r.ok === true);
  t("จำนวนพาเลทเท่าเดิมเป๊ะ", after.pallets === before.pallets, before.pallets + " → " + after.pallets);
  t("จำนวนลังรวมเท่าเดิมเป๊ะ", after.cases === before.cases, before.cases + " → " + after.cases);
  t("ของไปอยู่ช่องใหม่ครบทั้งใบ (แบรนด์ ขนาด จำนวน)",
    at(p.pallets,"13-D1-3").brand === "OMO" && at(p.pallets,"13-D1-3").size === "18x500ml" &&
    at(p.pallets,"13-D1-3").cases === 40);
  t("ช่องเดิมว่างแล้ว", !p.pallets["13-A4-3"]);
  t("พาเลทตัวอื่นไม่โดนอะไรเลย", at(p.pallets,"13-C2-4").brand === "Dove" && at(p.pallets,"13-C2-4").cases === 18);
  t("ลงประวัติการย้ายไว้", p.moves.length === 1 && at(p.moves,0).f === "13-A4-3" && at(p.moves,0).t === "13-D1-3");

  /* ⛔ ปลายทางมีของอยู่แล้ว = ห้ามทับ ไม่งั้นของปลายทางหายเงียบ ๆ */
  const q = movePallet(p, "13-D1-3", "13-C2-4");
  t("ปลายทางไม่ว่าง = ไม่ย้าย และบอกเหตุผล", q.ok === false && /มีพาเลทอยู่แล้ว/.test(q.err), q.err);
  t("ปฏิเสธแล้วของทั้งสองฝั่งยังอยู่ครบ",
    at(p.pallets,"13-D1-3").brand === "OMO" && at(p.pallets,"13-C2-4").brand === "Dove");
  t("ปฏิเสธแล้วจำนวนยังเท่าเดิม", countWh(p, "13").pallets === before.pallets);

  t("ย้ายจากช่องว่าง = ไม่ทำอะไร", movePallet(p, "13-B3-4", "13-B2-4").ok === false);
  t("ย้ายลงช่องตัวเอง = ไม่ทำอะไร", movePallet(p, "13-D1-3", "13-D1-3").ok === false);
  t("รหัสช่องมั่ว = ไม่ทำอะไร", movePallet(p, "13-D1-3", "ZZ").ok === false);

  /* ย้ายทั้งคลังทีละช่องแล้วจำนวนยังต้องเท่าเดิม */
  const big = fill(blank(), "14", "Clear", 12);
  const n0 = countWh(big, "14").pallets;
  movePallet(big, slotsOf("14")[0], "14-A1-3");    /* ปลายทางนี้มีของ ⇒ ต้องถูกปฏิเสธ */
  t("คลังเต็มแล้วย้ายไปช่องที่มีของ = จำนวนไม่เปลี่ยน", countWh(big, "14").pallets === n0, String(n0));
}

/* ========================================================================
 * ④ ช่องที่ล้างแล้วต้องยังว่างหลังโหลดใหม่
 * ======================================================================*/
console.log("\n④ ล้างช่องแล้วของเก่าห้ามเด้งกลับ");
{
  const p = blank();
  putPallet(p, "13-B4-3", { brand: "OMO", cases: 40 });
  clearPallet(p, "13-B4-3");
  t("ล้างแล้วช่องว่างทันที", !p.pallets["13-B4-3"]);
  t("ล้างแล้วมี tombstone ไว้ (ไม่ใช่ลบทิ้งเฉย ๆ)", !!p.del["13-B4-3"]);

  /* จำลอง "โหลดใหม่" = ส่งก้อนเดิมผ่าน JSON ไป-กลับ เหมือนที่ผ่านเซิร์ฟเวอร์จริง */
  const again = JSON.parse(JSON.stringify(p));
  t("โหลดใหม่แล้วช่องยังว่างอยู่", !again.pallets["13-B4-3"] && !!again.del["13-B4-3"]);
  t("นับแล้วไม่เหลือพาเลทในคลังนั้น", countWh(again, "13").pallets === 0);

  /* ของกลับมาวางใหม่ = tombstone ต้องหาย ไม่งั้นช่องจะ "ว่างทั้งที่มีของ" */
  putPallet(again, "13-B4-3", { brand: "Vaseline", cases: 7 });
  t("วางของใหม่แล้ว tombstone หายไป", !again.del["13-B4-3"] && at(again.pallets,"13-B4-3").brand === "Vaseline");
  t("ล้างช่องที่ว่างอยู่แล้ว = บอกว่าว่างอยู่แล้ว ไม่ใช่เงียบ ๆ",
    clearPallet(blank(), "13-A1-3").ok === false);
}

/* ========================================================================
 * ⑤ "ยังไม่ได้นับ" ห้ามกลายเป็น 0
 * ======================================================================*/
console.log("\n⑤ ไม่รู้ ≠ ศูนย์");
{
  t("ค่าว่างทุกแบบ = ยังไม่ได้นับ (null)",
    caseNum(null) === null && caseNum(undefined) === null && caseNum("") === null && caseNum("?") === null);
  t("ศูนย์ที่ตั้งใจใส่ = ศูนย์จริง ๆ ไม่ใช่ 'ไม่รู้'", caseNum(0) === 0 && caseNum("0") === 0);
  t("ตัวเลขมีจุลภาคอ่านได้", caseNum("1,200") === 1200);
  t("ตัวหนังสือมั่ว = ยังไม่ได้นับ ไม่ใช่ 0", caseNum("เยอะ") === null);
  t("ติดลบ = ยังไม่ได้นับ", caseNum(-5) === null);

  const p = blank();
  putPallet(p, "13-A4-3", { brand: "OMO", cases: 40 });
  putPallet(p, "13-A4-4", { brand: "OMO" });              /* ยังไม่ได้นับ */
  putPallet(p, "13-B4-3", { brand: "Dove", cases: 0 });    /* นับแล้ว = 0 จริง */
  const c = countWh(p, "13");
  t("นับ 3 พาเลท", c.pallets === 3, String(c.pallets));
  t("ลังรวม 40 ไม่ใช่ 40+0 ปลอม ๆ", c.cases === 40, String(c.cases));
  t("บอกด้วยว่ามี 1 พาเลทที่ยังไม่ได้นับ", c.unknown === 1, String(c.unknown));
  t("พาเลทที่นับแล้วได้ 0 ไม่ถูกนับเป็น 'ยังไม่ได้นับ'", at(c.byBrand,"Dove").unknown === 0);
  t("ข้อความบนจอพูดถึงของที่ยังไม่ได้นับ", /ยังไม่ได้นับ/.test(caseText(c)), caseText(c));
  t("ถ้านับครบทุกพาเลท ข้อความไม่ต้องมีวงเล็บ",
    !/ยังไม่ได้นับ/.test(caseText(countWh(fill(blank(), "12", "OMO", 5), "12"))));
  t("คลังเปล่าบอกว่ายังไม่มีพาเลท ไม่ใช่ '0 ลัง'", caseText(countWh(blank(), "13")) === "ยังไม่มีพาเลท");
}

/* ========================================================================
 * ⑥ โหลดผังไม่สำเร็จ = ห้ามเขียนอะไรทั้งนั้น
 * ======================================================================*/
console.log("\n⑥ โหลดไม่สำเร็จ = ไม่เขียน");
{
  const dead = { loadFail: true, pallets: { "13-B4-3": { brand: "OMO", cases: 40 } } };
  const acts = {
    "วางพาเลท": () => putPallet(dead, "13-A1-3", { brand: "OMO", cases: 1 }),
    "ล้างช่อง": () => clearPallet(dead, "13-B4-3"),
    "ย้ายพาเลท": () => movePallet(dead, "13-B4-3", "13-A1-3"),
    "สร้างแบรนด์": () => putBrand(dead, "ใหม่"),
  };
  for (const k of Object.keys(acts)) {
    const r = acts[k]();
    t(k + " ตอนโหลดไม่สำเร็จ = ไม่ทำ และบอกว่ายังไม่ได้บันทึก", r.ok === false && /ยังไม่ได้บันทึก/.test(r.err || ""));
  }
  t("ของเดิมในก้อนไม่ถูกแตะเลยสักช่อง",
    Object.keys(dead.pallets).length === 1 && at(dead.pallets,"13-B4-3").cases === 40 && !dead.brands);
  t("ก้อนที่ไม่ใช่ออบเจกต์ก็เขียนไม่ได้",
    canWrite(null).ok === false && canWrite(undefined).ok === false && canWrite("x").ok === false);
  t("ผังเปล่า (ยังไม่เคยมีของ) ต่างจากโหลดไม่สำเร็จ — เขียนได้", canWrite(blank()).ok === true);
}

/* ========================================================================
 * ⑦ ของเพิ่มเอง — รหัสช่อง แบรนด์ และกฎ repo สาธารณะ
 * ======================================================================*/
console.log("\n⑦ รหัสช่อง · แบรนด์ · กฎ repo สาธารณะ");
{
  t("รหัสช่องเป็นรูปแบบเดียวทั้งระบบ", slotCode("13", "B", 4, 3) === "13-B4-3");
  t("อ่านรหัสกลับมาได้ครบ", JSON.stringify(parseSlot(slotCode("14", "D", 1, 4))) ===
    JSON.stringify({ wh: "14", rackRow: "D", aisle: 1, level: 4 }));
  t("รหัสมั่วอ่านไม่ได้ = null ไม่ใช่เดา",
    parseSlot("") === null && parseSlot("13-B4") === null && parseSlot("abc") === null);
  t("หนึ่งคลังมี 4 แถว × 4 ทางเดิน × 2 ชั้น = 32 ช่อง", slotsOf("13").length === 32, String(slotsOf("13").length));
  t("ทุกช่องไม่ซ้ำกัน", new Set(slotsOf("13")).size === 32);
  t("ช่องของคนละคลังไม่ปนกัน", slotsOf("13").every((c) => c.slice(0, 2) === "13"));

  const p = blank();
  t("สร้างแบรนด์ใหม่ได้", putBrand(p, "แบรนด์ทดสอบ").ok === true && !!p.brands["แบรนด์ทดสอบ"]);
  t("แบรนด์ไม่มีชื่อ = ไม่สร้าง", putBrand(p, "  ").ok === false);
  t("สีที่ใส่มั่ว ๆ ไม่ถูกเก็บ (กันหน้าเว็บเพี้ยน)",
    putBrand(p, "สีมั่ว", { bg: "red; }", fg: "x" }).ok === true && at(p.brands,"สีมั่ว").bg === "#6B7686");
  t("สีที่ถูกต้องถูกเก็บเป็นตัวใหญ่", putBrand(p, "สีดี", { bg: "#1f36c7", fg: "#ffffff" }).ok === true &&
    at(p.brands,"สีดี").bg === "#1F36C7");
  t("แบรนด์ที่วัดสีมาจากป้ายจริงมีครบ 9 ตัวตามใบโจทย์", Object.keys(BRAND_COLORS).length === 9);
  t("แบรนด์ที่ทีมคลังแก้เอง ทับค่าตั้งต้นได้",
    putBrand(p, "OMO", { bg: "#000000", fg: "#FFFFFF" }).ok === true && at(brandsOf(p),"OMO").bg === "#000000");
  t("แบรนด์ตั้งต้นยังอยู่ครบแม้แก้ไปตัวเดียว", Object.keys(brandsOf(p)).length >= 9);

  /* 🔒 repo นี้เป็น public — โค้ดก้อนนี้ห้ามมีต้นทุน/ราคา/ลูกค้า/รหัสผ่าน */
  const src = readFileSync(new URL("../lib/wplan.js", import.meta.url), "utf8");
  const body = src.replace(/\/\*[\s\S]*?\*\//g, "");       /* ตัดคอมเมนต์ออกก่อน เหลือแต่โค้ดจริง */
  t("ไม่มีต้นทุน/ราคา/มาร์จิ้นในโค้ด",
    !/(ต้นทุน|ราคา|กำไร|มาร์จิ้น|\bprofit\b|\bcost\b|\bprice\b)/i.test(body));
  t("ไม่มีข้อมูลลูกค้าปลายทางในโค้ด", !/(customer|ลูกค้า|ที่อยู่|เบอร์โทร)/i.test(body));
  t("ไม่มีรหัสผ่านหรือ token ในโค้ด", !/(password|passwd|token|secret|WH_PASSWORD)/i.test(body));
  t("ไม่มีขนาดโกดังที่ยังไม่รู้ถูกเขียนเป็นของจริง", WPLAN_DEF.dimKnown === false);
  t("ขนาดตั้งต้นคือของโกดัง 15 ที่วัดมาแล้วจริง ๆ", WPLAN_DEF.w === 14.00 && WPLAN_DEF.d === 18.67);
}

/* ========================================================================
 * ⑧ สำเนาฝั่งเบราว์เซอร์ต้องตรงกับไฟล์นี้เป๊ะ
 *   หน้าเว็บเป็นไฟล์เดียวจบ ไม่มี bundler ⇒ import lib/wplan.js ไม่ได้ ต้องมีสำเนาในหน้า
 *   ด่านนี้คือสิ่งเดียวที่กันสองฝั่ง "เพี้ยนออกจากกัน" (หลักเดียวกับ match.cjs ที่เทียบ md5 สองรีโป)
 *   แก้ที่ไฟล์ไหนก็ต้องแก้อีกไฟล์ ไม่งั้นตกด่านนี้ทันที
 * ======================================================================*/
console.log("\n⑧ สำเนาในหน้าเว็บตรงกับ lib/wplan.js");
{
  const tpl = readFileSync(new URL("../dashboard_template.html", import.meta.url), "utf8");
  const grab = (name) => {
    const m = new RegExp("const " + name + "\\s*=\\s*([\\s\\S]*?);\\s*(?:\\/\\*|\\n(?:const|let|function))").exec(tpl);
    return m ? m[1].replace(/\/\*[\s\S]*?\*\//g, "").trim() : null;
  };
  const jsonEq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const evalLit = (src) => { try { return src === null ? null : (0, eval)("(" + src + ")"); } catch { return null; } };

  const tMirror = evalLit(grab("WP_MIRROR"));
  t("WP_MIRROR ในหน้าเว็บตรงกับ WH_MIRROR", jsonEq(tMirror, WH_MIRROR), JSON.stringify(tMirror));

  const tWh = evalLit(grab("WP_WH")), tBd = evalLit(grab("WP_BD"));
  t("รายชื่อโกดังตรงกัน", jsonEq(tWh, WH_LIST) && jsonEq(tBd, WH_BD), JSON.stringify([tWh, tBd]));

  const tDef = evalLit(grab("WP_DEF"));
  t("ค่าตั้งต้นของผังตรงกัน (ขนาด · แถว · ทางเดิน · ชั้น)",
    jsonEq(tDef, JSON.parse(JSON.stringify(WPLAN_DEF))), JSON.stringify(tDef));

  const tCol = evalLit(grab("WP_COLORS"));
  t("สีป้ายแบรนด์ตรงกันทั้ง 9 ตัว",
    jsonEq(tCol, JSON.parse(JSON.stringify(BRAND_COLORS))), JSON.stringify(tCol && Object.keys(tCol)));

  /* รหัสช่องต้องประกอบเหมือนกันทั้งสองฝั่ง — เทียบจากสูตรในหน้าเว็บจริง ๆ */
  const codeFn = /function wpCode\(wh,rackRow,aisle,level\)\{([^}]*)\}/.exec(tpl);
  t("สูตรรหัสช่องในหน้าเว็บประกอบแบบเดียวกัน",
    !!codeFn && codeFn[1].replace(/\s/g, "") ===
      'returnString(wh)+"-"+String(rackRow)+String(aisle)+"-"+String(level);',
    codeFn ? codeFn[1].trim() : "(หาไม่เจอ)");

  /* หน้าเว็บต้องเขียนผ่านประตู /api/wplan เท่านั้น — ห้ามไปโผล่ที่ /api/save */
  t("หน้าเว็บเขียนแปลนผ่าน /api/wplan", /bdPost\("\/api\/wplan"/.test(tpl));
  const wpBlock = (tpl.split("async function wpPost(")[1] || "").slice(0, 900);
  t("ในเส้นทางเขียนแปลนไม่มีการยิง /api/save", !/api\/save/.test(wpBlock));

  /* ⛔ หน้าเว็บส่วนนี้ห้ามมีต้นทุน/ราคา/ลูกค้า (ใบโจทย์สั่งไว้ · repo เป็น public) */
  /* ตัดเอาเฉพาะก้อนโค้ดของหน้านี้จริง ๆ — เริ่มที่ const WP_WH จบที่คอมเมนต์ถัดไป
     (ครั้งแรกผมหั่นด้วยข้อความหัวบล็อก แต่ข้อความนั้นอยู่ในคอมเมนต์ CSS ด้วย
      เลยได้มาเกือบทั้งไฟล์ 1.4 ล้านตัวอักษร แล้วด่านนี้ฟ้องคำว่า "ราคา" ของหน้าอื่น) */
  const page = (tpl.split("const WP_WH=")[1] || "")
    .split("focus login credential list")[0].replace(/\/\*[\s\S]*?\*\//g, "");
  /* ⚠️ อย่าใส่คำว่า margin เปล่า ๆ ในรายการคำต้องห้าม — CSS มี margin-top เต็มไปหมด
     ตอนแรกใส่ไว้แล้วด่านนี้ฟ้อง margin-top ของตัวเอง (เจอเอง 2 ม.ค. 70) */
  t("หน้าแปลนคลังไม่มีต้นทุน/ราคา/กำไร",
    page.length > 2000 && !/(ต้นทุน|ราคา|กำไร|มาร์จิ้น|\bprofit\b|\bcost\b)/i.test(page),
    String(page.length));
  t("หน้าแปลนคลังไม่มีข้อมูลลูกค้าปลายทาง", !/(ลูกค้า|ที่อยู่|เบอร์โทร|customer)/i.test(page));
}

console.log("\n" + (bad === 0 ? "ALL PASS" : "FAILED") + "  (" + ok + " ผ่าน · " + bad + " ไม่ผ่าน)\n");
process.exit(bad === 0 ? 0 : 1);
