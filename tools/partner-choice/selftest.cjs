/* ============================================================================
 * ตรวจตรรกะจับคู่สินค้า BD ↔ Choice — ใช้ชื่อสินค้าที่แต่งขึ้นเอง
 * ⛔ รีโปนี้เป็นสาธารณะ ห้ามเอารายชื่อสินค้า/รหัสจริงของลูกค้าเข้ามาในไฟล์นี้
 * รัน: node tools/partner-choice/selftest.cjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/
const M = require("./match.cjs");
const A = [];
const t = (n, c, x) => A.push([!!c, n, x === undefined ? "" : String(x)]);

/* ───────── ① อ่านชื่อ: แบรนด์ / ขนาด / จำนวนต่อลัง ───────── */
t("① แบรนด์ = คำไทยคำแรก", M.brandOf("โอโมทดสอบ ซันชายน์ FO99 6X2600G") === "โอโมทดสอบ",
  M.brandOf("โอโมทดสอบ ซันชายน์ FO99 6X2600G"));
t("① ชื่ออังกฤษล้วนก็อ่านได้", M.brandOf("TESTBRAND Fresh 12X500ML") === "TESTBRAND",
  M.brandOf("TESTBRAND Fresh 12X500ML"));
t("① ขนาด = ตัวท้ายสุดของชื่อ", (M.sizeOf("ทดสอบ 6X2600G") || {}).key === "2600G",
  JSON.stringify(M.sizeOf("ทดสอบ 6X2600G")));
t("① มล. กับ ML เป็นหน่วยเดียวกัน",
  (M.sizeOf("ทดสอบ 12X560มล") || {}).key === (M.sizeOf("ทดสอบ 12X560ML") || {}).key,
  (M.sizeOf("ทดสอบ 12X560มล") || {}).key + " / " + (M.sizeOf("ทดสอบ 12X560ML") || {}).key);
t("① 1 ลิตร = 1000 มล.", (M.sizeOf("ทดสอบ 6X1ลิตร") || {}).key === "1000ML",
  JSON.stringify(M.sizeOf("ทดสอบ 6X1ลิตร")));
t("① กก. = 1000 กรัม", (M.sizeOf("ทดสอบ 4X2กก.") || {}).key === "2000G",
  JSON.stringify(M.sizeOf("ทดสอบ 4X2กก.")));
t("① อ่านขนาดไม่ออก ต้องคืน null ไม่ใช่เดา", M.sizeOf("ทดสอบ ไม่มีขนาด") === null,
  JSON.stringify(M.sizeOf("ทดสอบ ไม่มีขนาด")));
t("① จำนวนต่อลัง 6X2600G = 6", M.packOf("ทดสอบ 6X2600G") === 6, M.packOf("ทดสอบ 6X2600G"));
t("① จำนวนต่อลัง 16X10X20มล = 160", M.packOf("ทดสอบ 16X10X20มล") === 160, M.packOf("ทดสอบ 16X10X20มล"));
t("① จำนวนต่อลัง 4x3x320มล = 12", M.packOf("ทดสอบ 4x3x320มล") === 12, M.packOf("ทดสอบ 4x3x320มล"));
t("① จำนวนต่อลัง 8X(2X450)มล = 16", M.packOf("ทดสอบ 8X(2X450)มล") === 16, M.packOf("ทดสอบ 8X(2X450)มล"));
t("① อ่านจำนวนต่อลังไม่ออก = 0 ห้ามเดาเป็น 1", M.packOf("ทดสอบ 500มล") === 0, M.packOf("ทดสอบ 500มล"));

/* ───────── ② กุญแจตัวตน: ไม่รวมจำนวนต่อลัง ───────── */
const kA = M.keyOf("ทดสอบแบรนด์ ซันชายน์ 6X2600G");
const kB = M.keyOf("ทดสอบแบรนด์ซันชายน์ 2600 กรัม");          /* ฝั่ง Choice เขียนติดกัน ขายปลีก */
t("② ยกลังกับขายปลีกของเดียวกัน ต้องได้กุญแจเดียวกัน", kA.full === kB.full, kA.full + " / " + kB.full);
t("② จำนวนต่อลังไม่อยู่ในกุญแจ", kA.full.indexOf("6") < 0 || kA.pack === 6, kA.full + " pack=" + kA.pack);
t("② ช่องว่างหายไปไม่ทำให้คนละกุญแจ",
  M.keyOf("ทดสอบแบรนด์ ซันชายน์ 2600G").full === M.keyOf("ทดสอบแบรนด์ซันชายน์2600G").full,
  M.keyOf("ทดสอบแบรนด์ซันชายน์2600G").full);
/* ⚠️ กุญแจหลักยุบช่องว่าง จึง "ไวต่อลำดับคำ" โดยตั้งใจ — สลับคำจะไม่ใช่ชั้น exact
   แต่ต้องยังจับคู่ได้ในชั้นถัดไป (tokens) ซึ่งเป็นข้อเสนอให้คนยืนยัน ไม่ใช่คำตอบสุดท้าย */
t("② สลับลำดับคำ ⇒ ไม่ใช่กุญแจเดียวกัน (ตรงไปตรงมา ไม่แกล้งว่าเหมือน)",
  M.keyOf("ทดสอบแบรนด์ ซันชายน์ ฟลอรัล 2600G").full !== M.keyOf("ทดสอบแบรนด์ ฟลอรัล ซันชายน์ 2600G").full,
  M.keyOf("ทดสอบแบรนด์ ฟลอรัล ซันชายน์ 2600G").full);
{
  const rr = M.matchAll(
    [{ code: "90000050", name: "ทดสอบแบรนด์ ซันชายน์ ฟลอรัล 6X2600G" }],
    [{ sku: "CH-REV", name: "ทดสอบแบรนด์ ฟลอรัล ซันชายน์ 2600 กรัม" }], []);
  t("② แต่ยังจับคู่ได้ในชั้น tokens (คำครบ แค่สลับลำดับ)",
    rr.pairs.length === 1 && rr.pairs[0].tier === "tokens", JSON.stringify(rr.pairs.map(x => x.tier)));
}

/* ───────── ③ เคสจริงที่พิสูจน์ว่า "แบรนด์+ขนาด" ไม่พอ ───────── */
const bd3 = [
  { code: "90000001", name: "ทดสอบแบรนด์ ซันชายน์ FO99 6X2600G" },
  { code: "90000002", name: "ทดสอบแบรนด์ ซันชายน์ ฟลอรัล FO99 6X2600G" },
];
const ch3 = [
  { sku: "CH-SUN-2600", name: "ทดสอบแบรนด์ ซันชายน์ FO99 2600 กรัม" },
  { sku: "CH-FLO-2600", name: "ทดสอบแบรนด์ ซันชายน์ ฟลอรัล FO99 2600 กรัม" },
];
let r = M.matchAll(bd3, ch3, []);
const pairOf = (res, sku) => (res.pairs.filter(p => p.sku === sku)[0] || {});
t("③ สองสูตร แบรนด์+ขนาดเดียวกัน ต้องจับถูกตัว ไม่สลับกัน",
  pairOf(r, "CH-SUN-2600").code === "90000001" && pairOf(r, "CH-FLO-2600").code === "90000002",
  JSON.stringify(r.pairs.map(p => p.sku + "→" + p.code)));
t("③ ทั้งคู่เป็นชั้น exact", r.pairs.every(p => p.tier === "exact"),
  JSON.stringify(r.pairs.map(p => p.tier)));
t("③ ไม่มีตัวไหนตกค้าง", r.stats.unmatchedBd === 0 && r.stats.unmatchedCh === 0 && r.stats.ambiguous === 0,
  JSON.stringify(r.stats));

/* ───────── ④ ชื่อย่อ / ชื่อเต็ม — ชั้น subset ───────── */
r = M.matchAll(
  [{ code: "90000010", name: "ทดสอบวีต้า เคราติน ดีป รีแพร์ N 16X10X20มล" }],
  [{ sku: "CH-VITA-DEEP", name: "ทดสอบวีต้า เคราติน ดีป รีแพร์ 20ml" }], []);
t("④ ชื่อฝั่งหนึ่งมีคำเกินมา ยังจับคู่ได้ และบอกว่าเป็นชั้น subset",
  r.pairs.length === 1 && r.pairs[0].tier === "subset", JSON.stringify(r.pairs.map(p => p.tier)));

/* ───────── ⑤ กำกวมต้องรายงาน ห้ามเลือกให้ ───────── */
r = M.matchAll(
  [{ code: "90000020", name: "ทดสอบคอมฟอร์ท สีฟ้า 12X450มล" },
   { code: "90000021", name: "ทดสอบคอมฟอร์ท สีชมพู 12X450มล" }],
  [{ sku: "CH-COM-450", name: "ทดสอบคอมฟอร์ท 450 มล" }], []);
t("⑤ สูตรไม่ชัด ⇒ เข้ากองกำกวม ไม่จับให้มั่ว", r.pairs.length === 0 && r.ambiguous.length === 1,
  JSON.stringify({ p: r.pairs.length, a: r.ambiguous.length }));
t("⑤ กองกำกวมต้องบอกว่าชนกับรหัสไหนบ้าง",
  (r.ambiguous[0].with || []).length === 2, JSON.stringify(r.ambiguous[0]));
t("⑤ ของที่ยังไม่ได้จับคู่ ต้องถูกรายงานทั้งสองฝั่ง",
  r.stats.unmatchedBd === 2 && r.stats.unmatchedCh === 1, JSON.stringify(r.stats));

/* ───────── ⑥ คู่ที่คนยืนยันแล้ว ชนะเสมอ ───────── */
r = M.matchAll(
  [{ code: "90000020", name: "ทดสอบคอมฟอร์ท สีฟ้า 12X450มล" },
   { code: "90000021", name: "ทดสอบคอมฟอร์ท สีชมพู 12X450มล" }],
  [{ sku: "CH-COM-450", name: "ทดสอบคอมฟอร์ท 450 มล" }],
  [{ sku: "CH-COM-450", code: "90000021" }]);
t("⑥ คู่ที่คนยืนยันไว้ ใช้ทันที ไม่ต้องผ่านการเดา",
  r.pairs.length === 1 && r.pairs[0].code === "90000021" && r.pairs[0].tier === "confirmed",
  JSON.stringify(r.pairs));
t("⑥ ยืนยันแล้ว กองกำกวมต้องหายไป", r.ambiguous.length === 0, JSON.stringify(r.ambiguous));

/* ───────── ⑦ รหัส BD เปลี่ยนรอบใหม่ — SKU เดิมต้องไปจับรหัสใหม่เอง ───────── */
r = M.matchAll(
  [{ code: "91119999", name: "ทดสอบแบรนด์ ซันชายน์ FO99 6X2600G" }],   /* รหัสใหม่ของเดือนถัดไป */
  [{ sku: "CH-SUN-2600", name: "ทดสอบแบรนด์ ซันชายน์ FO99 2600 กรัม" }], []);
t("⑦ รหัสฝั่ง BD เปลี่ยน แต่ SKU ฝั่ง Choice เท่าเดิม ⇒ จับคู่ใหม่ได้เอง",
  r.pairs.length === 1 && r.pairs[0].code === "91119999", JSON.stringify(r.pairs));

/* ───────── ⑧ อ่านขนาดไม่ออก = ไม่จับคู่ และต้องบอกเหตุผล ───────── */
r = M.matchAll(
  [{ code: "90000030", name: "ทดสอบของแถม ไม่มีขนาด" }],
  [{ sku: "CH-GIFT", name: "ทดสอบของแถม ไม่มีขนาด" }], []);
t("⑧ อ่านขนาดไม่ออก ⇒ ไม่จับคู่ (ไม่รู้ ≠ ใช่)", r.pairs.length === 0, JSON.stringify(r.pairs));
t("⑧ และบอกเหตุผลเป็นคำทั้งสองฝั่ง",
  r.unmatchedBd[0].reason.indexOf("ขนาด") >= 0 && r.unmatchedCh[0].reason.indexOf("ขนาด") >= 0,
  JSON.stringify([r.unmatchedBd[0], r.unmatchedCh[0]]));

/* ───────── ⑨ หนึ่งรหัสจับได้ครั้งเดียว ───────── */
r = M.matchAll(
  [{ code: "90000040", name: "ทดสอบซันไลต์ เลมอน 12X500มล" }],
  [{ sku: "CH-A", name: "ทดสอบซันไลต์ เลมอน 500 มล" },
   { sku: "CH-B", name: "ทดสอบซันไลต์ เลมอน 500 มล" }], []);
t("⑨ ฝั่ง Choice ซ้ำกันเอง ⇒ ไม่จับให้ รายงานแทน",
  r.pairs.length === 0 && r.ambiguous.length >= 1, JSON.stringify({ p: r.pairs.length, a: r.ambiguous.length }));

/* ───────── ⑩ สรุปตัวเลขต้องบวกกันได้จริง ───────── */
r = M.matchAll(bd3, ch3, []);
t("⑩ paired + unmatchedCh = จำนวนสินค้าฝั่ง Choice ทั้งหมด",
  r.stats.paired + r.stats.unmatchedCh === r.stats.ch, JSON.stringify(r.stats));
t("⑩ paired + unmatchedBd = จำนวนสินค้าฝั่ง BD ทั้งหมด",
  r.stats.paired + r.stats.unmatchedBd === r.stats.bd, JSON.stringify(r.stats));

/* ───────── ⑪ ชั้น code — SKU ของ Choice เป็นรหัสยูนิลีเวอร์ตัวเดียวกัน ─────────
   วัดกับไฟล์จริง 10 ธ.ค. 69: 208 จาก 967 SKU เป็นรหัสที่บีดีขายอยู่ และถูกทั้ง 208 คู่
   ชื่อสองฝั่งคนละภาษาการตลาด จึงต้องจับได้ "ถึงชื่อจะไม่เหมือนกันเลย"                     */
t("⑪ codeLike รับเฉพาะเลข 8 หลักล้วน",
  M.codeLike("90000001") && M.codeLike(" 90000001 ") &&
  !M.codeLike("9000001") && !M.codeLike("900000012") && !M.codeLike("CH-900001") && !M.codeLike(""),
  "");

r = M.matchAll(
  [{ code: "90000060", name: "ทดสอบลักส์สบู่เหลวโรสขวด G 16X6X80มล" }],
  [{ sku: "90000060", name: "ทดสอบลักส์ ครีมอาบน้ำ สูตรซอฟโรส โรซี่ โกลว์ 80มล." }], []);
t("⑪ รหัสตรงกัน ⇒ จับคู่ได้ ถึงชื่อจะคนละทรงกันเลย",
  r.pairs.length === 1 && r.pairs[0].tier === "code", JSON.stringify(r.pairs));

/* ขนาดต่างกันบนรหัสเดียวกัน — ของจริงมี 18 จาก 208 คู่ ⇒ ยังจับ แต่ต้องรายงาน */
r = M.matchAll(
  [{ code: "90000061", name: "ทดสอบโดฟแชมพู หัวปั๊ม 12X360มล" }],
  [{ sku: "90000061", name: "ทดสอบโดฟ แชมพูสระผม หัวปั๊ม ขวดเดี่ยว สีน้ำเงิน 380มล." }], []);
t("⑪ รหัสเดียวกันแต่ขนาดไม่ตรง ⇒ ยังจับคู่ (รหัสไม่โกหก)",
  r.pairs.length === 1 && r.pairs[0].tier === "code", JSON.stringify(r.pairs));
t("⑪ …และความต่างของขนาดต้องถูกรายงาน ไม่ใช่เงียบ",
  r.stats.sizeDiff === 1 && r.sizeDiff[0].bdSize === "360ML" && r.sizeDiff[0].chSize === "380ML",
  JSON.stringify(r.sizeDiff));

/* คนยืนยันไว้แล้วชนะชั้น code — กฎ OCR: ระบบอ่าน คนยืนยัน */
r = M.matchAll(
  [{ code: "90000062", name: "ทดสอบวิมสีเขียว 12X900มล" },
   { code: "90000063", name: "ทดสอบวิมสีฟ้า 12X900มล" }],
  [{ sku: "90000062", name: "ทดสอบวิม น้ำยาล้างห้องน้ำ สีเขียว 900มล." }],
  [{ sku: "90000062", code: "90000063" }]);
t("⑪ คู่ที่คนยืนยันไว้ ชนะชั้น code",
  r.pairs.length === 1 && r.pairs[0].tier === "confirmed" && r.pairs[0].code === "90000063",
  JSON.stringify(r.pairs));

/* ชั้น code ต้องมาก่อนชั้นชื่อ — ไม่งั้นชื่อที่เหมือนกว่าจะแย่งคู่ไปจากรหัสที่ตรงกัน */
r = M.matchAll(
  [{ code: "90000064", name: "ทดสอบคนอร์ซุปก้อนรสเนื้อ 24X20ก" },
   { code: "90000065", name: "ทดสอบคนอร์ซุปก้อน เนื้อ 24X20ก" }],
  [{ sku: "90000064", name: "ทดสอบคนอร์ซุปก้อน เนื้อ 20กรัม" }], []);
t("⑪ ชั้น code มาก่อนชั้นชื่อ",
  r.pairs.length === 1 && r.pairs[0].tier === "code" && r.pairs[0].code === "90000064",
  JSON.stringify(r.pairs));

/* ชีทฝั่งใดมีรหัสซ้ำ ⇒ กำกวม ห้ามเลือกให้ */
r = M.matchAll(
  [{ code: "90000066", name: "ทดสอบซันไลต์ เลมอน 12X500มล" },
   { code: "90000066", name: "ทดสอบซันไลต์ เลมอน แถวซ้ำ 12X500มล" }],
  [{ sku: "90000066", name: "ทดสอบซันไลต์ น้ำยาล้างจาน กลิ่นเลมอน 500มล." }], []);
t("⑪ รหัสซ้ำในชีทฝั่ง BD ⇒ ไม่จับให้ รายงานแทน",
  r.pairs.length === 0 && r.ambiguous.length === 1 && r.ambiguous[0].tier === "code",
  JSON.stringify({ p: r.pairs, a: r.ambiguous }));

/* SKU ที่ไม่ใช่เลข 8 หลัก (ของฝั่ง Choice เองที่ไม่ใช่สินค้าบีดี) ⇒ ชั้น code ไม่ทำงาน */
r = M.matchAll(
  [{ code: "90000067", name: "ทดสอบคอมฟอร์ท สีฟ้า 12X500มล" }],
  [{ sku: "BOX-A4", name: "ทดสอบกล่องพัสดุ เบอร์ A4" }], []);
t("⑪ SKU ที่ไม่ใช่รหัส ⇒ ไม่เข้าชั้น code และไม่จับมั่ว",
  r.pairs.length === 0 && r.unmatchedCh.length === 1, JSON.stringify(r.stats));

/* ───────── ⑫ codeOnly — ปิดชั้นที่จับด้วยชื่อ ─────────
   ใช้เมื่อฝั่ง BD เป็น Product Master ทั้งก้อน: วัดกับไฟล์จริงแล้วชั้นชื่อให้ 0 คู่ที่ถูกเพิ่ม
   แต่สร้างกำกวม 12 ตัว เพราะมาสเตอร์มีสินค้าทั้งประเทศ (MEASURED.md §⑤)             */
/* ฝั่ง BD สามตัว: หนึ่งจับด้วยรหัส · หนึ่งชื่อตรงเป๊ะ (ชั้น exact ซึ่งอยู่ใน `run`) ·
   หนึ่งชื่อเป็นส่วนหนึ่งของกัน (ชั้น subset/loose ซึ่งเป็นอีกด่าน)
   ⇒ ปิดชั้นชื่อแล้วต้องเหลือคู่เดียว และ **ทั้งสองด่าน** ถูกพิสูจน์ด้วย fixture ชุดนี้ */
const bd12 = [{ code: "90000070", name: "ทดสอบวาสลีนโลชั่น ขาว 12X400มล" },
               { code: "90000071", name: "ทดสอบวาสลีนเซรั่มบำรุงผิวกาย 12X180มล" },
               { code: "90000074", name: "ทดสอบพอนด์สครีมกลางคืน 24X50ก" }];
const ch12 = [{ sku: "90000070", name: "ทดสอบวาสลีน โลชั่นบำรุงผิว สีขาว 400มล." },
               { sku: "CH-VAS-S",  name: "ทดสอบวาสลีนเซรั่มบำรุงผิวกาย 180มล." },
               { sku: "CH-POND-N", name: "ทดสอบพอนด์สครีมกลางคืนสูตรใหม่ 50กรัม" }];
r = M.matchAll(bd12, ch12, []);
t("⑫ ปกติ: ชั้น code จับได้ และชั้นชื่อจับตัวที่เหลือต่อ (ทั้งสองด่าน)",
  r.pairs.length === 3 && r.pairs.filter(x => x.tier === "code").length === 1 &&
  r.pairs.some(x => x.tier === "exact") &&
  r.pairs.some(x => x.tier === "subset" || x.tier === "loose"),
  JSON.stringify(r.stats.byTier));
r = M.matchAll(bd12, ch12, [], { codeOnly: true });
t("⑫ codeOnly: เหลือเฉพาะชั้น code · ชั้นชื่อไม่ทำงาน",
  r.pairs.length === 1 && r.pairs[0].tier === "code" && r.stats.unmatchedCh === 2,
  JSON.stringify(r.stats));
t("⑫ codeOnly ไม่ปิดชั้น confirmed (คนยืนยันต้องชนะเสมอ)",
  M.matchAll([{ code: "90000072", name: "ทดสอบของแถม ไม่มีขนาด" }],
    [{ sku: "CH-GIFT2", name: "ทดสอบของแถม ไม่มีขนาด" }],
    [{ sku: "CH-GIFT2", code: "90000072" }], { codeOnly: true }).pairs.length === 1, "");
t("⑫ codeOnly ยังรายงาน sizeDiff เหมือนเดิม",
  M.matchAll([{ code: "90000073", name: "ทดสอบโดฟแชมพู 12X360มล" }],
    [{ sku: "90000073", name: "ทดสอบโดฟ แชมพู 380มล." }], [], { codeOnly: true }).stats.sizeDiff === 1, "");

let p = 0, f = 0;
A.forEach(([ok, n, x]) => { if (ok) { p++; console.log("  ✓ " + n); } else { f++; console.log("  ✗ " + n + (x ? "  → " + x : "")); } });
console.log("\n" + (f === 0 ? "ALL PASS (" + p + " checks)" : f + " FAILED of " + (p + f)));
process.exit(f === 0 ? 0 : 1);
