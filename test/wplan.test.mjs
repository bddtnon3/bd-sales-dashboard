/* ============================================================================
 * 🏭 แปลนคลังพาเลท — ทดสอบตัวคิดเลขล้วน ๆ (ไม่ต้องเปิดเบราว์เซอร์ ไม่ต้องมีไฟล์จริง)
 *
 * ใบโจทย์ของเจ้าของ (2 ม.ค. 70) ข้อ 11 สั่งเทสต์ไว้ 6 ข้อ — อยู่ใน §① ถึง §⑥ ตามลำดับนั้น:
 *   ① ผังพลิกซ้าย-ขวาแล้วต้องยังตรงกัน (12 พลิกกับ 13)
 *   ② ชั้น 3 กับชั้น 4 แยกกันเด็ดขาด เขียนชั้นหนึ่งห้ามไปโดนอีกชั้น
 *   ③ ย้ายพาเลทแล้วจำนวนพาเลททั้งคลังต้องเท่าเดิมเป๊ะ
 *   ④ ช่องที่ล้างแล้วต้องยังว่างอยู่หลังโหลดใหม่ (ของเก่าห้ามเด้งกลับ)
 *   ⑤ "?" (ยังไม่ได้นับ) ห้ามถูกนับเป็น 0
 *   ⑥ โหลดผังไม่สำเร็จ = ห้ามเขียนอะไรทั้งนั้น
 * แล้วเติมของตัวเอง: §⑦ รหัสช่อง/แบรนด์/โลโก้/กฎ repo สาธารณะ · §⑧ สำเนาในหน้าเว็บต้องตรงกัน
 *
 * 🔁 โครงรอบสอง (เจ้าของสั่งวันเดียวกัน): แนวตั้ง = แถว A B C D · แนวนอน = ล็อก 1–6
 *    ⇒ หนึ่งโกดังมี 4 แถว × 6 ล็อก × 2 ชั้น = 48 ช่อง · โกดัง 15 ไม่อยู่ในหน้านี้แล้ว
 *
 * รัน: node test/wplan.test.mjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
import { readFileSync, readdirSync } from "fs";
import {
  WH_LIST, WH_BD, WPLAN_DEF, BRAND_COLORS, BRAND_LOGO,
  slotCode, parseSlot, slotsOf, colOrder, lockList,
  caseNum, countWh, caseText, brandFromName, volOf, BRAND_TH,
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
  for (const code of slotsOf(wh)) putPallet(plan, code, { brand, size: "3000G", cases });
  return plan;
}

console.log("\n🏭 แปลนคลังพาเลท — ตัวคิดเลข\n");

/* ========================================================================
 * ① ผังพลิกซ้าย-ขวาแล้วยังตรงกัน
 * ======================================================================*/
console.log("① ผังชุดเดียว เรียงเหมือนกันทุกโกดัง (เลิกพลิกซ้าย-ขวาแล้ว)");
{
  t("หน้านี้มีแต่โกดังของบีดี 3 หลัง (12·13·14) — โกดัง 15 ของ Choice ถูกเอาออกแล้ว",
    WH_BD.join() === "12,13,14" && WH_LIST.join() === "12,13,14", WH_LIST.join());

  /* 🔄 ใบโจทย์รอบแรกสั่งให้ 12 พลิกกับ 13 · 14 พลิกกับ 15
     เจ้าของเห็นของจริงแล้วสั่งกลับ 2 ม.ค. 70: "ไล่ A B C D จากซ้ายไปขวาเหมือนคลัง 13"
     ⛔ ด่านพวกนี้เฝ้าไม่ให้การพลิกกลับมาเอง */
  const all = WH_LIST.map((w) => colOrder(w).join());
  t("ทุกโกดังเรียง A·B·C·D ซ้าย→ขวาเหมือนกันหมด",
    all.every((x) => x === "A,B,C,D"), WH_LIST.map((w, i) => w + "=" + all[i]).join(" · "));
  t("ไม่มีโกดังไหนเรียงกลับหลัง (ไม่มีการพลิกหลงเหลือ)",
    all.every((x) => x !== "D,C,B,A"), all.join(" / "));

  /* 🔑 การพลิกเป็นเรื่อง "ภาพที่วาด" ล้วน ๆ — เอาออกแล้วรหัสช่องต้องไม่ขยับแม้แต่ตัวเดียว */
  const p = blank();
  putPallet(p, "12-A4-3", { brand: "OMO", cases: 10 });
  t("แถว A ของโกดัง 12 ก็ยังชื่อ A ในรหัสช่องเหมือนเดิม",
    !!p.pallets["12-A4-3"] && at({ v: parseSlot("12-A4-3") }, "v").col === "A");

  const g12 = gridOf(p, "12", null, 3), g13 = gridOf(blank(), "13", null, 3);
  t("ภาพของสองหลังมีจำนวนช่องเท่ากันเป๊ะ",
    g12.locks.length === g13.locks.length && (at(g12.locks, 0).cells || []).length === (at(g13.locks, 0).cells || []).length);
  t("ช่องซ้ายสุดของทุกหลังเป็นแถวเดียวกัน (A)",
    at(at(g12.locks, 0).cells, 0).col === "A" && at(at(g13.locks, 0).cells, 0).col === "A",
    "12 ซ้ายสุด=" + at(at(g12.locks, 0).cells, 0).col + " · 13 ซ้ายสุด=" + at(at(g13.locks, 0).cells, 0).col);
  t("ภาพบอกด้วยว่ากำลังดูชั้นไหน", g12.level === 3 && gridOf(blank(), "13", null, 4).level === 4);

  /* ⛔ ผังต้องมีชุดเดียว — ถ้ามีใครก๊อปเป็นหลายชุด ไฟล์จะมีคำว่า cols: ซ้ำหลายที่ */
  const src = readFileSync(new URL("../lib/wplan.js", import.meta.url), "utf8");
  t("ผังแม่ถูกประกาศที่เดียว ไม่ได้ก๊อปเป็นหลายชุด",
    (src.match(/cols:\s*\[/g) || []).length === 1, (src.match(/cols:\s*\[/g) || []).length + " ที่");
}

/* ========================================================================
 * ② ชั้น 3 กับชั้น 4 แยกกันเด็ดขาด
 * ======================================================================*/
console.log("\n② ชั้น 3 กับชั้น 4 ไม่ปนกัน");
{
  t("ใบโจทย์ใช้ชั้น 3 กับ 4 เท่านั้น", WPLAN_DEF.levels.join() === "3,4");

  const p = blank();
  putPallet(p, "13-B4-3", { brand: "OMO", size: "3000G", cases: 40 });
  putPallet(p, "13-B4-4", { brand: "Breeze", size: "800ML", cases: 25 });
  t("ช่องเดียวกันคนละชั้น เก็บคนละแบรนด์ได้",
    at(p.pallets, "13-B4-3").brand === "OMO" && at(p.pallets, "13-B4-4").brand === "Breeze");

  putPallet(p, "13-B4-3", { brand: "Comfort", cases: 5 });
  t("เขียนทับชั้น 3 แล้วชั้น 4 ไม่ขยับเลย",
    at(p.pallets, "13-B4-3").brand === "Comfort" && at(p.pallets, "13-B4-4").brand === "Breeze" &&
    at(p.pallets, "13-B4-4").cases === 25);

  clearPallet(p, "13-B4-3");
  t("ล้างชั้น 3 แล้วชั้น 4 ยังอยู่ครบ", !p.pallets["13-B4-3"] && !!p.pallets["13-B4-4"]);

  const c = countWh(p, "13");
  t("นับแยกตามชั้นได้ และชั้นที่ว่างไม่ถูกนับ", c.byLevel[4] === 1 && !c.byLevel[3], JSON.stringify(c.byLevel));

  /* 🔑 หน้าจอรอบสองดูทีละชั้น ⇒ ตัวนับต้องกรองชั้นได้ ไม่งั้นเลขบนหัวผังเป็นของทั้งคลัง */
  putPallet(p, "13-A1-3", { brand: "Dove", cases: 7 });
  t("นับเฉพาะชั้น 3 ได้ตัวเลขของชั้น 3 จริง ๆ", countWh(p, "13", null, 3).pallets === 1,
    String(countWh(p, "13", null, 3).pallets));
  t("นับเฉพาะชั้น 4 ไม่เอาของชั้น 3 มาปน", countWh(p, "13", null, 4).pallets === 1 &&
    countWh(p, "13", null, 4).cases === 25, JSON.stringify(countWh(p, "13", null, 4)));
  t("ไม่ระบุชั้น = นับทั้งคลังเหมือนเดิม", countWh(p, "13").pallets === 2);

  /* แถวพาเลท (A–D) กับชั้น (3/4) เป็นคนละเรื่อง — ตัวแปรต้องแยกชื่อกันชัด ๆ */
  const s = parseSlot("13-B4-3");
  t("รหัสช่องแยก 'แถว' 'ล็อก' และ 'ชั้น' ออกจากกัน",
    at({ s }, "s").col === "B" && at({ s }, "s").lock === 4 && at({ s }, "s").level === 3, JSON.stringify(s));
  const src = readFileSync(new URL("../lib/wplan.js", import.meta.url), "utf8");
  const body = src.replace(/\/\*[\s\S]*?\*\//g, "");
  t("โค้ดไม่ได้ตั้งชื่ออะไรว่า row (บนหน้าจอ row แปลว่าเลขล็อกไปแล้ว)", !/\brows?\b/.test(body));
}

/* ========================================================================
 * ③ ย้ายพาเลทแล้วจำนวนต้องเท่าเดิม
 * ======================================================================*/
console.log("\n③ ย้ายพาเลทแล้วของไม่หายไม่งอก");
{
  const p = blank();
  putPallet(p, "13-A4-3", { brand: "OMO", size: "3000G", cases: 40 });
  putPallet(p, "13-C2-4", { brand: "Dove", size: "100G", cases: 18 });
  const before = countWh(p, "13");

  const r = movePallet(p, "13-A4-3", "13-D6-3");
  const after = countWh(p, "13");
  t("ย้ายสำเร็จ", r.ok === true);
  t("จำนวนพาเลทเท่าเดิมเป๊ะ", after.pallets === before.pallets, before.pallets + " → " + after.pallets);
  t("จำนวนลังรวมเท่าเดิมเป๊ะ", after.cases === before.cases, before.cases + " → " + after.cases);
  t("ของไปอยู่ช่องใหม่ครบทั้งใบ (แบรนด์ ปริมาตร จำนวน)",
    at(p.pallets, "13-D6-3").brand === "OMO" && at(p.pallets, "13-D6-3").size === "3000G" &&
    at(p.pallets, "13-D6-3").cases === 40);
  t("ช่องเดิมว่างแล้ว", !p.pallets["13-A4-3"]);
  t("พาเลทตัวอื่นไม่โดนอะไรเลย", at(p.pallets, "13-C2-4").brand === "Dove" && at(p.pallets, "13-C2-4").cases === 18);
  t("ลงประวัติการย้ายไว้", p.moves.length === 1 && at(p.moves, 0).f === "13-A4-3" && at(p.moves, 0).t === "13-D6-3");

  /* ⛔ ปลายทางมีของอยู่แล้ว = ห้ามทับ ไม่งั้นของปลายทางหายเงียบ ๆ */
  const q = movePallet(p, "13-D6-3", "13-C2-4");
  t("ปลายทางไม่ว่าง = ไม่ย้าย และบอกเหตุผล", q.ok === false && /มีพาเลทอยู่แล้ว/.test(q.err), q.err);
  t("ปฏิเสธแล้วของทั้งสองฝั่งยังอยู่ครบ",
    at(p.pallets, "13-D6-3").brand === "OMO" && at(p.pallets, "13-C2-4").brand === "Dove");
  t("ปฏิเสธแล้วจำนวนยังเท่าเดิม", countWh(p, "13").pallets === before.pallets);

  t("ย้ายจากช่องว่าง = ไม่ทำอะไร", movePallet(p, "13-B3-4", "13-B2-4").ok === false);
  t("ย้ายลงช่องตัวเอง = ไม่ทำอะไร", movePallet(p, "13-D6-3", "13-D6-3").ok === false);
  t("รหัสช่องมั่ว = ไม่ทำอะไร", movePallet(p, "13-D6-3", "ZZ").ok === false);

  /* ย้ายข้ามชั้นได้ แต่จำนวนรวมต้องเท่าเดิม (ชั้นเป็นแค่ตำแหน่ง ไม่ใช่กำแพง) */
  const n1 = countWh(p, "13").pallets;
  t("ย้ายข้ามชั้นได้", movePallet(p, "13-D6-3", "13-D6-4").ok === true);
  t("ย้ายข้ามชั้นแล้วจำนวนรวมเท่าเดิม", countWh(p, "13").pallets === n1);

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
  t("วางของใหม่แล้ว tombstone หายไป", !again.del["13-B4-3"] && at(again.pallets, "13-B4-3").brand === "Vaseline");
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
  t("พาเลทที่นับแล้วได้ 0 ไม่ถูกนับเป็น 'ยังไม่ได้นับ'", at(c.byBrand, "Dove").unknown === 0);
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
    Object.keys(dead.pallets).length === 1 && at(dead.pallets, "13-B4-3").cases === 40 && !dead.brands);
  t("ก้อนที่ไม่ใช่ออบเจกต์ก็เขียนไม่ได้",
    canWrite(null).ok === false && canWrite(undefined).ok === false && canWrite("x").ok === false);
  t("ผังเปล่า (ยังไม่เคยมีของ) ต่างจากโหลดไม่สำเร็จ — เขียนได้", canWrite(blank()).ok === true);
}

/* ========================================================================
 * ⑦ ของเพิ่มเอง — รหัสช่อง · สินค้า · โลโก้ · กฎ repo สาธารณะ
 * ======================================================================*/
console.log("\n⑦ รหัสช่อง · สินค้า · โลโก้ · กฎ repo สาธารณะ");
{
  t("รหัสช่องเป็นรูปแบบเดียวทั้งระบบ", slotCode("13", "B", 4, 3) === "13-B4-3");
  t("อ่านรหัสกลับมาได้ครบ", JSON.stringify(parseSlot(slotCode("14", "D", 6, 4))) ===
    JSON.stringify({ wh: "14", col: "D", lock: 6, level: 4 }));
  t("รหัสมั่วอ่านไม่ได้ = null ไม่ใช่เดา",
    parseSlot("") === null && parseSlot("13-B4") === null && parseSlot("abc") === null);
  t("หนึ่งแถวมี 6 ล็อก ตามที่เจ้าของสั่ง", lockList().join() === "1,2,3,4,5,6", lockList().join());
  t("หนึ่งคลังมี 4 แถว × 6 ล็อก × 2 ชั้น = 48 ช่อง", slotsOf("13").length === 48, String(slotsOf("13").length));
  t("ทุกช่องไม่ซ้ำกัน", new Set(slotsOf("13")).size === 48);
  t("ช่องของคนละคลังไม่ปนกัน", slotsOf("13").every((c) => c.slice(0, 2) === "13"));

  const p = blank();
  t("สร้างแบรนด์ใหม่ได้", putBrand(p, "แบรนด์ทดสอบ").ok === true && !!p.brands["แบรนด์ทดสอบ"]);
  t("แบรนด์ไม่มีชื่อ = ไม่สร้าง", putBrand(p, "  ").ok === false);
  t("สีที่ใส่มั่ว ๆ ไม่ถูกเก็บ (กันหน้าเว็บเพี้ยน)",
    putBrand(p, "สีมั่ว", { bg: "red; }", fg: "x" }).ok === true && at(p.brands, "สีมั่ว").bg === "#6B7686");
  t("สีที่ถูกต้องถูกเก็บเป็นตัวใหญ่", putBrand(p, "สีดี", { bg: "#1f36c7", fg: "#ffffff" }).ok === true &&
    at(p.brands, "สีดี").bg === "#1F36C7");
  t("แบรนด์ที่วัดสีมาจากป้ายจริงมีครบ 9 ตัวตามใบโจทย์", Object.keys(BRAND_COLORS).length === 9);
  t("แบรนด์ที่ทีมคลังแก้เอง ทับค่าตั้งต้นได้",
    putBrand(p, "OMO", { bg: "#000000", fg: "#FFFFFF" }).ok === true && at(brandsOf(p), "OMO").bg === "#000000");
  t("แบรนด์ตั้งต้นยังอยู่ครบแม้แก้ไปตัวเดียว", Object.keys(brandsOf(p)).length >= 9);

  /* 🖼 โลโก้ทุกชื่อในตารางต้องมีไฟล์จริง — ชื่อผิด = ช่องนั้นขึ้นรูปแตก ซึ่งแย่กว่าไม่มีรูป */
  const dir = readdirSync(new URL("../public/img/brand/", import.meta.url));
  const missing = Object.keys(BRAND_LOGO).filter((k) => dir.indexOf(BRAND_LOGO[k]) < 0);
  t("โลโก้ทุกแบรนด์ในตารางมีไฟล์จริงในเครื่อง", missing.length === 0, missing.join(", "));
  t("แบรนด์ที่ใบโจทย์วัดสีมา มีโลโก้ครบทุกตัว",
    Object.keys(BRAND_COLORS).every((k) => !!BRAND_LOGO[k]),
    Object.keys(BRAND_COLORS).filter((k) => !BRAND_LOGO[k]).join(", "));

  /* 🏷 อ่านแบรนด์ออกจากชื่อสินค้าในไฟล์ dcode — ชื่อสมมุติล้วน ๆ (repo นี้เป็น public) */
  t("อ่านแบรนด์จากชื่อสินค้าได้", brandFromName("OMO PLUS SS 3000G") === "OMO");
  t("ชื่อพิมพ์เล็กก็อ่านได้", brandFromName("breeze excel 800ml") === "Breeze");
  t("ชื่อที่มีเครื่องหมายคั่นก็ยังจับได้", brandFromName("POND'S WHITE 50G") === "Pond's");
  t("ชื่อที่ไม่มีแบรนด์ที่รู้จัก = ว่าง ไม่ใช่เดามั่ว", brandFromName("XYZ SOAP 90G") === "");
  t("ชื่อว่าง = ว่าง", brandFromName("") === "" && brandFromName(null) === "");

  /* 🇹🇭 ชื่อสินค้าจริงในไฟล์ของ dcode เป็นภาษาไทย — เจ้าของส่งภาพหน้าจอมายืนยัน 2 ม.ค. 70
     ว่าต้องกดเลือกแบรนด์เองทุกครั้ง เพราะตัวอ่านเดิมอ่านแต่อังกฤษ
     (ชื่อข้างล่างพิมพ์ตามรูปแบบที่เห็น แต่เป็นสินค้าสมมุติ ไม่ใช่รหัสจริง — repo นี้ public) */
  t("อ่านแบรนด์จากชื่อไทยได้",
    brandFromName("โอโมน้ำยาล้างจานสูตรทดสอบ12X3X400มล") === "OMO",
    brandFromName("โอโมน้ำยาล้างจานสูตรทดสอบ12X3X400มล"));
  t("อ่านแบรนด์ไทยตัวอื่นได้ด้วย",
    brandFromName("บรีสผงซักฟอกทดสอบ") === "Breeze" &&
    brandFromName("คอมฟอร์ทน้ำยาปรับผ้านุ่มทดสอบ") === "Comfort" &&
    brandFromName("วาสลีนโลชั่นทดสอบ") === "Vaseline");
  t("ชื่อไทยที่ไม่รู้จัก = ว่าง ไม่ใช่เดามั่ว", brandFromName("สบู่ทดสอบยี่ห้อหนึ่ง") === "");
  t("ตารางคำอ่านไทยชี้ไปที่แบรนด์ที่มีโลโก้จริงทุกตัว",
    Object.values(BRAND_TH).every((v) => !!BRAND_LOGO[v]),
    Object.values(BRAND_TH).filter((v) => !BRAND_LOGO[v]).join(", "));

  /* 📐 ปริมาตรบนฉลาก */
  t("อ่านปริมาตรตัวท้ายสุดของชื่อ", volOf("OMO PLUS SS 3000G") === "3000G", volOf("OMO PLUS SS 3000G"));
  t("อ่านมิลลิลิตรได้", volOf("BREEZE EXCEL 800ML") === "800ML");
  t("จุดทศนิยมอ่านได้", volOf("SUNLIGHT 1.8L") === "1.8L", volOf("SUNLIGHT 1.8L"));
  t("ไม่มีปริมาตรในชื่อ แต่รู้ขนาดบรรจุ = บอกเป็นแพ็ค", volOf("DOVE BAR", 12) === "แพ็ค 12");
  t("ไม่รู้อะไรเลย = ว่าง ไม่ใช่เดา", volOf("DOVE BAR") === "" && volOf("", 0) === "");
  /* 🇹🇭 หน่วยไทยบนฉลาก — แปลงเป็นหน่วยสั้นอังกฤษ เพื่อให้ทั้งผังใช้หน่วยชุดเดียวกัน */
  t("อ่านมิลลิลิตรไทยได้", volOf("โอโมน้ำยาล้างจานทดสอบ12X3X400มล") === "400ML",
    volOf("โอโมน้ำยาล้างจานทดสอบ12X3X400มล"));
  t("อ่านกรัมไทยได้", volOf("บรีสผงซักฟอกทดสอบ 2500 กรัม") === "2500G");
  t("อ่านกิโลกรัมไทยได้ ไม่สับกับกรัม", volOf("สินค้าทดสอบ 1.5 กิโลกรัม") === "1.5KG",
    volOf("สินค้าทดสอบ 1.5 กิโลกรัม"));
  t("อ่านลิตรไทยได้", volOf("ซันไลต์ทดสอบ 3.6ลิตร") === "3.6L");
  t("ชื่อไทยที่ไม่มีหน่วย = ว่าง ไม่ใช่เดา", volOf("สบู่ทดสอบยี่ห้อหนึ่ง") === "");

  /* พาเลทเก็บรหัสสินค้าได้ และรหัสต้องรอดข้ามการบันทึก */
  const q = blank();
  putPallet(q, "13-A1-3", { brand: "OMO", pcode: "TEST-001", size: "3000G", cases: 9 });
  t("พาเลทเก็บรหัสสินค้าไว้ด้วย", at(q.pallets, "13-A1-3").pcode === "TEST-001");
  movePallet(q, "13-A1-3", "13-A2-3");
  t("ย้ายแล้วรหัสสินค้าไปด้วย ไม่หาย", at(q.pallets, "13-A2-3").pcode === "TEST-001");

  /* 🔒 repo นี้เป็น public — โค้ดก้อนนี้ห้ามมีต้นทุน/ราคา/ลูกค้า/รหัสผ่าน/รหัสสินค้าจริง */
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

  /* 🪞 ห้ามมีตารางพลิกผังโผล่กลับมาในหน้าเว็บ และห้ามมีการ reverse แถว */
  t("หน้าเว็บไม่มีตารางพลิกผังหลงเหลือ", !/WP_MIRROR/.test(tpl));
  const colsFn = /function wpCols\(wh\)\{([^}]*)\}/.exec(tpl);
  t("หน้าเว็บเรียงแถวเหมือนกันทุกโกดัง ไม่มีการพลิก",
    !!colsFn && !/reverse/.test(colsFn[1]), colsFn ? colsFn[1].trim() : "(หาไม่เจอ)");

  const tWh = evalLit(grab("WP_WH")), tBd = evalLit(grab("WP_BD"));
  t("รายชื่อโกดังตรงกัน และไม่มี 15 โผล่ในหน้าเว็บ",
    jsonEq(tWh, WH_LIST) && jsonEq(tBd, WH_BD), JSON.stringify([tWh, tBd]));

  const tDef = evalLit(grab("WP_DEF"));
  t("ค่าตั้งต้นของผังตรงกัน (ขนาด · แถว · จำนวนล็อก · ชั้น)",
    jsonEq(tDef, JSON.parse(JSON.stringify(WPLAN_DEF))), JSON.stringify(tDef));

  const tCol = evalLit(grab("WP_COLORS"));
  t("สีป้ายแบรนด์ตรงกันทั้ง 9 ตัว",
    jsonEq(tCol, JSON.parse(JSON.stringify(BRAND_COLORS))), JSON.stringify(tCol && Object.keys(tCol)));

  const tLogo = evalLit(grab("WP_LOGO"));
  t("ตารางโลโก้ตรงกันทุกชื่อไฟล์",
    jsonEq(tLogo, JSON.parse(JSON.stringify(BRAND_LOGO))), JSON.stringify(tLogo && Object.keys(tLogo).length));

  const tTh = evalLit(grab("WP_TH"));
  t("ตารางคำอ่านไทยตรงกันทั้งสองฝั่ง",
    jsonEq(tTh, JSON.parse(JSON.stringify(BRAND_TH))), JSON.stringify(tTh && Object.keys(tTh).length));

  /* รหัสช่องต้องประกอบเหมือนกันทั้งสองฝั่ง — เทียบจากสูตรในหน้าเว็บจริง ๆ */
  const codeFn = /function wpCode\(wh,col,lock,level\)\{([^}]*)\}/.exec(tpl);
  t("สูตรรหัสช่องในหน้าเว็บประกอบแบบเดียวกัน",
    !!codeFn && codeFn[1].replace(/\s/g, "") ===
      'returnString(wh)+"-"+String(col)+String(lock)+"-"+String(level);',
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
  /* รายชื่อสินค้าต้องมาจากไฟล์ที่อัปขึ้นระบบ ⛔ ห้ามมีรหัส/ชื่อสินค้าจริงฝังในหน้า */
  t("หน้าเว็บดึงรายชื่อสินค้าจากไฟล์ที่อัปไว้ ไม่ได้ฝังรหัสจริงในโค้ด",
    /ISL\.rows/.test(page) && /MASTER\.items/.test(page));
}

console.log("\n" + (bad === 0 ? "ALL PASS" : "FAILED") + "  (" + ok + " ผ่าน · " + bad + " ไม่ผ่าน)\n");
process.exit(bad === 0 ? 0 : 1);
