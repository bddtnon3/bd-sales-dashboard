/* ============================================================================
 * 🔗 ตรรกะจับคู่สินค้า BD ↔ Choice — "เล่มเดียว" ที่ทั้งสองเว็บต้องใช้เหมือนกัน
 *
 * เจ้าของ 10 ธ.ค. 69 (ตอบคำถามว่าฝั่ง Choice เพิ่มช่องรหัส Unilever ได้ไหม):
 *   *"เรื่องรหัสให้คุณลองจับจากระบบได้เลย สินค้าในร้าน choice เกือบ 100% เป็นสินค้าเดียวกัน
 *     แค่รหัสฝั่ง choice จะไม่ได้อัพเดตเพราะรหัสบีดีจะเปลี่ยนทุก ๆ เดือน/ปี แต่ choice ตั้งไว้
 *     ครั้งแรกแล้วใช้ยาว ๆ ให้ระบบจับคู่เองจากชื่อแบรนด์ ขนาดสินค้า และปริมาตรได้เลย …
 *     สามารถทำไฟล์กลางไว้ได้เลย ว่าสินค้าปัจจุบันที่ขายของบีดี ฝั่ง choice ใช้รหัสอะไร vice versa"*
 *
 * ⇒ รหัสฝั่ง BD เป็นฝั่งที่ "ขยับ" ทุกเดือน/ปี · รหัสฝั่ง Choice เป็นฝั่งที่ "นิ่ง"
 *   ดังนั้น **กุญแจของไฟล์กลางคือ SKU ของ Choice** และรหัส BD เป็นค่าที่เปลี่ยนได้ตามรอบ
 *
 * 📏 วัดกับไฟล์จริงรอบแรก 10 ธ.ค. 69 (ตัวเลขทั้งหมดอยู่ใน MEASURED.md) แล้วได้คำตอบที่
 *    กลับทิศคำถามเดิม: **SKU ของ Choice 871 จาก 967 ตัวเป็นเลข 8 หลัก ทรงเดียวกับรหัส
 *    ยูนิลีเวอร์ และ 208 ตัวตรงกับรหัสที่บีดีขายอยู่วันนี้เป๊ะ ๆ — ทั้ง 208 เป็นสินค้าตัวเดียวกันจริง**
 *    (ตรวจทีละคู่: แบรนด์ตรงกัน 206/208 และสองคู่ที่เหลือคือบีดีเขียนประเภทนำหน้าแบรนด์)
 *    ⇒ ชั้นแรกของการจับคู่คือ **รหัส** ไม่ใช่ชื่อ · การจับด้วยชื่อเป็นตัวช่วยสำหรับส่วนที่เหลือ
 *    วัดแล้วการจับด้วยชื่ออย่างเดียวได้ 13.9% (ผิด 0) เท่านั้น เพราะสองฝั่งเขียนชื่อคนละภาษา
 *    การตลาด — เหตุผลเต็มอยู่ใน MEASURED.md ห้ามเดาว่าปรับกฎชื่ออีกหน่อยแล้วจะดีขึ้นเอง
 *
 * 🧩 ตัวตนของสินค้า = แบรนด์ + สูตร/รุ่น + ขนาดต่อชิ้น   (ไม่รวมจำนวนต่อลัง)
 *   เพราะ BD ขายยกลัง ส่วน Choice ขายปลีกออนไลน์ — เป็นของชิ้นเดียวกัน แค่คนละหน่วยขาย
 *   จำนวนต่อลัง (pack) จึงเป็น "ตัวแปลงหน่วย" ไม่ใช่ "ตัวระบุตัวตน"
 *
 * ⚠️ แบรนด์+ขนาด อย่างเดียวไม่พอ และพิสูจน์ได้จากไฟล์จริงของเจ้าของ:
 *      โอโม ซันชายน์ FO99 6X2600G   กับ   โอโม ซันชายน์ ฟลอรัล FO99 6X2600G
 *    แบรนด์เดียวกัน ขนาดเดียวกัน แต่คนละสินค้า ⇒ **สูตรต้องอยู่ในกุญแจด้วย**
 *
 * ⚠️ กฎเหล็กของโปรเจกต์นี้ที่ใช้กับการจับคู่: **เจอหลายตัว = รายงาน ห้ามเลือกให้**
 *    (กฎเดียวกับ spOrdFind ที่หางเลข 6 หลักชนกัน และ pmFileHit ที่ชื่อไฟล์ซ้ำ)
 *    จับผิดคู่ = ย้ายจำนวนสินค้าข้ามตัวแบบเงียบ ๆ ซึ่งแย่กว่าจับไม่ได้
 *
 * ⚠️ คู่ที่ "คนยืนยันแล้ว" ในไฟล์กลาง **ชนะเสมอ** เหนือผลจับคู่อัตโนมัติ
 *    (กฎ OCR: ระบบอ่านให้ คนเป็นคนกดยืนยัน)
 *
 * 📏 กฎการอ่านชื่อ ลอกมาจากฟังก์ชันที่วัดกับไฟล์จริงแล้วในเว็บ BD เพื่อให้เป็นเล่มเดียวกัน:
 *    psBrandKey (คำไทยคำแรก = ตระกูลสินค้า) · spSizeKey (ขนาดตัวท้ายสุดของชื่อ, ML≡มล)
 *    bdNorm (ยุบช่องว่างทุกชนิดรวมทั้ง   แล้วพิมพ์เล็ก)
 *
 * ใช้ได้ทั้งใน Node และในเบราว์เซอร์ (ไม่มี dependency)
 * ทดสอบ: node tools/partner-choice/selftest.cjs   ต้องขึ้น ALL PASS
 * ==========================================================================*/

/* ---- หน่วย: ยุบให้เหลือหน่วยฐานเดียว จะได้เทียบ 1 ลิตร กับ 1000 มล. ได้ ----
   ⚠️ UNIT_RE เรียง "คำยาวก่อน" เสมอ (ดูบรรทัดล่าง) เพราะ `กิโลกรัม` มี `กรัม` และ `ก`
      อยู่ในตัวมันเอง — สลับลำดับแล้ว `4.5 กิโลกรัม` จะอ่านได้ `4.5 ก` = 4.5 กรัม เงียบ ๆ
   ⚠️ `ล.` ใส่ "พร้อมจุด" เท่านั้น — ตัวที่กันไม่ให้หน่วยไปกินต้นคำไทยคือ **lookahead
      `(?![A-Za-z฀-๿])` ท้าย UNIT_RE** ไม่ใช่การเว้น `ล` เปล่า (ทดลองแล้ว: ใส่ `ล` เปล่าเข้าไป
      `6 ลูก` ก็ยังไม่กลายเป็น 6 ลิตร เพราะ `ู` เป็นอักษรไทย) · ที่ยังเลือกรูปมีจุดเพราะเป็น
      รูปที่ฝั่ง Choice แจ้งมาเอง และแคบกว่า — ⛔ ห้ามถอด lookahead นั้นออก
      (วัดกับไฟล์จริงของทั้งสองฝั่ง 11 ธ.ค. 69: `ล.` ไม่มีในไฟล์ไหนเลยสักชื่อ จึงยังไม่
       เปลี่ยนคำตอบของชื่อใด ใส่ไว้เผื่อชีทฝั่งเขาเขียนรูปนี้) */
const UNIT = {
  ML: { u: "ML", k: 1 }, "มล": { u: "ML", k: 1 }, "มล.": { u: "ML", k: 1 }, CC: { u: "ML", k: 1 },
  L: { u: "ML", k: 1000 }, LT: { u: "ML", k: 1000 }, "ลิตร": { u: "ML", k: 1000 },
  "ล.": { u: "ML", k: 1000 },
  G: { u: "G", k: 1 }, GM: { u: "G", k: 1 }, GR: { u: "G", k: 1 },
  "ก": { u: "G", k: 1 }, "ก.": { u: "G", k: 1 }, "กรัม": { u: "G", k: 1 },
  KG: { u: "G", k: 1000 }, "กก": { u: "G", k: 1000 }, "กก.": { u: "G", k: 1000 },
  "กิโลกรัม": { u: "G", k: 1000 }, "กิโล": { u: "G", k: 1000 },
  PC: { u: "PC", k: 1 }, PCS: { u: "PC", k: 1 }, "ชิ้น": { u: "PC", k: 1 },
  "แผ่น": { u: "PC", k: 1 }, "ซอง": { u: "PC", k: 1 },
};
/* หน่วยนับจำนวน (ไม่ใช่ขนาดสินค้า) — sizeOf ต้องไม่หยิบมาเป็นขนาดถ้ามีขนาดจริงอยู่ในชื่อ */
const UNIT_COUNT = { PC: 1 };
const UNIT_RE = new RegExp(
  "(\\d+(?:\\.\\d+)?)\\s*(" +
  Object.keys(UNIT).sort((a, b) => b.length - a.length).map(u => u.replace(/\./g, "\\.")).join("|") +
  ")(?![A-Za-z฀-๿])", "gi");

/* ยุบช่องว่างทุกชนิด (รวม \u00a0 ที่ dcode ชอบแอบใส่) แล้วพิมพ์เล็ก — กฎเดียวกับ bdNorm */
function norm(s) { return String(s == null ? "" : s).replace(/[\s\u00a0]+/g, "").toLowerCase(); }

/* วงเล็บต้องถูกถอดออกก่อนอ่านทุกอย่าง — ของจริงเขียน `6X(2X560)มล` คือหน่วยอยู่นอกวงเล็บ
   ถ้าไม่ถอด ตัวเลข 560 จะไม่ติดหน่วย แล้วระบบจะอ่านว่า "ไม่รู้ขนาด" ทั้งที่ชื่อบอกไว้ชัด */
function clean(s) { return String(s || "").replace(/[()\[\]]/g, " "); }

/* คำไทยคำแรก = ตระกูลสินค้า (กฎ psBrandKey) — ใช้แสดงผล/จัดกลุ่ม
   ⚠️ ห้ามใช้เป็นกุญแจจับคู่: ชื่อที่เขียนติดกันแบบ dcode (`ซิตร้าเพิร์ลสปอตเลสเซรั่ม`)
      จะถูกอ่านเป็นแบรนด์ทั้งก้อน แล้วสูตรหายไปทั้งหมด */
function brandOf(name) {
  const s = clean(name).trim();
  const th = s.match(/^[\u0e00-\u0e7f]+/);
  if (th) return th[0];
  const en = s.match(/^[A-Za-z]+/);
  return en ? en[0].toUpperCase() : s.slice(0, 14);
}

/* ขนาดต่อชิ้น = ตัวเลข+หน่วย "ตัวท้ายสุด" ของชื่อ (กฎ spSizeKey)
   คืน null เมื่ออ่านไม่ออก — ต้องบอก ไม่ใช่เดา

   ⚠️ "ตัวท้ายสุด" ใช้ได้กับชื่อทรง dcode (`6X2600G`) ที่ขนาดอยู่ท้ายจริง แต่ฝั่งคู่ค้าเขียน
      **จำนวนแพ็คต่อท้ายขนาด** (`ขนาด 110 มล. แพ็ค 3 ชิ้น`) แล้ว `3 ชิ้น` ชนะ ⇒ ขนาดสินค้า
      กลายเป็น 3PC ซึ่งผิด (จำนวนแพ็คไม่ใช่ขนาด) · ฝั่ง Choice แจ้งมา 11 ธ.ค. 69
   ✅ กฎจึงเป็น "ตัวท้ายสุดที่ไม่ใช่หน่วยนับจำนวน" และถอยไปใช้หน่วยนับ **เฉพาะเมื่อชื่อนั้น
      ไม่มีหน่วยปริมาตร/น้ำหนักเลย** (เช่น `คนอร์ คัพโจ๊ก 6 ชิ้น` ที่ขนาดเป็นจำนวนจริง ๆ)
   📏 วัดก่อนแก้ ตามกฎของโปรเจกต์: ชื่อยูนิลีเวอร์ในมาสเตอร์ของบีดี **0 ชื่อ** ที่มีทั้งหน่วย
      นับและหน่วยขนาดอยู่ด้วยกัน ⇒ ของบีดีไม่มีคำตอบไหนเปลี่ยนเลย · ฝั่ง Choice 967 ชื่อ
      อ่านผิดอยู่ **149 ชื่อ (15.4%)** ⇒ ได้ฝ่ายเดียว ไม่เสียฝ่ายใด */
function sizeOf(name) {
  const s = clean(name);
  let m, last = null, lastCount = null;
  UNIT_RE.lastIndex = 0;
  while ((m = UNIT_RE.exec(s))) {
    const u = UNIT[m[2].toUpperCase()] || UNIT[m[2]];
    if (!u) continue;
    const v = Math.round(parseFloat(m[1]) * u.k * 1000) / 1000;
    const hit = { v: v, u: u.u, key: v + u.u, at: m.index, txt: m[0] };
    if (UNIT_COUNT[u.u]) lastCount = hit; else last = hit;
  }
  return last || lastCount;
}

/* จำนวนต่อลังที่อ่านได้จากชื่อ — คูณตัวเลขทุกตัวในโซ่ AxBxC ยกเว้นตัวสุดท้ายที่เป็นขนาด
     6X2600G → 6 · 16X10X20มล → 160 · 4x3x320มล → 12 · 6X(2X560)มล → 12
   คืน 0 เมื่ออ่านไม่ออก — ห้ามเดาเป็น 1 (กฎ alShrink/spPsOf ของเว็บ BD)
   ⚠️ ใช้เป็นตัวแปลงหน่วยเท่านั้น ไม่ใช่ส่วนหนึ่งของตัวตนสินค้า */
function packOf(name) {
  const sz = sizeOf(name);
  if (!sz) return 0;
  const head = clean(name).slice(0, sz.at);
  const m = head.match(/(\d+)\s*[xX×]/g);
  if (!m) return 0;
  let p = 1, n = 0;
  m.forEach(x => { const d = parseInt(x, 10); if (d > 0) { p *= d; n++; } });
  return n ? p : 0;
}

/* ตัวชื่อล้วน ๆ = ทุกอย่างก่อนขนาด ตัดโซ่คูณและเครื่องหมายออก แล้วยุบช่องว่างทั้งหมด
   ⚠️ นี่คือกุญแจหลัก ไม่ใช่ "แบรนด์+สูตร" เพราะสองเว็บเว้นวรรคไม่เหมือนกัน
      `ทดสอบ ซันชายน์` กับ `ทดสอบซันชายน์` ต้องเป็นตัวเดียวกัน (กฎ bdNorm) */
function bodyOf(name) {
  const s = clean(name);
  const sz = sizeOf(s);
  let b = sz ? s.slice(0, sz.at) : s;
  b = b.replace(/\d+\s*[xX×]\s*/g, " ").replace(/[_\-+/.,]/g, " ");
  return norm(b);
}

/* คำบอกสูตรเป็นเซต — ใช้ได้เฉพาะชื่อที่เว้นวรรค ถ้าเขียนติดกันจะเหลือคำเดียว */
function variantOf(name) {
  const s = clean(name);
  const sz = sizeOf(s);
  const br = brandOf(s);
  let b = sz ? s.slice(0, sz.at) : s;
  if (b.indexOf(br) === 0) b = b.slice(br.length);
  b = b.replace(/\d+\s*[xX×]\s*/g, " ").replace(/[_\-+/.,]/g, " ");
  const out = [];
  b.split(/[\s\u00a0]+/).forEach(w => {
    const t = norm(w);
    if (!t || /^\d+$/.test(t)) return;
    if (out.indexOf(t) < 0) out.push(t);
  });
  return out.sort();
}

/* กุญแจตัวตน = ชื่อล้วน + ขนาดต่อชิ้น (ไม่มีจำนวนต่อลัง) */
function keyOf(name) {
  const sz = sizeOf(name), bd = bodyOf(name);
  return {
    brand: norm(brandOf(name)), variant: variantOf(name), body: bd,
    size: sz ? sz.key : "", pack: packOf(name),
    full: bd + "|" + (sz ? sz.key : "?"),
    loose: norm(brandOf(name)) + "|" + (sz ? sz.key : "?"),
    ok: !!sz && !!bd,
  };
}

/* รหัสยูนิลีเวอร์มีทรงเดียว: เลข 8 หลักล้วน — วัดแล้วรหัสบีดีเป็นทรงนี้ 609/609 ตัว
   ⚠️ ห้ามยุบ/ตัดหน้า-ตัดท้ายเลขก่อนเทียบ ต้องตรงทุกตัวอักษร เพราะรหัสคนละตัวต่างกันหลักเดียวได้ */
const CODE_RE = /^[0-9]{8}$/;
function codeLike(s) { return CODE_RE.test(String(s == null ? "" : s).trim()); }

function uniq(arr, f) { const o = {}; arr.forEach(x => (o[f(x)] = (o[f(x)] || 0) + 1)); return o; }
/* คำนำหน้าที่ยาวที่สุดที่ตรงกัน — ใช้กันการจับมั่วในชั้นสุดท้าย (กฎ SP_GRP_MIN ของ spGrpMerge) */
function common(a, b) { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }
const MIN_PREFIX = 4;

/* ---------------------------------------------------------------------------
 * จับคู่ทั้งสองรายการ
 *   bd  = [{code, name}]   ← รหัส Unilever (ฝั่งที่เปลี่ยนทุกเดือน/ปี)
 *   ch  = [{sku, name}]    ← SKU ของ Choice (ฝั่งที่นิ่ง ตั้งครั้งเดียวใช้ยาว)
 *   fix = [{sku, code}]    ← คู่ที่คนยืนยันแล้วในไฟล์กลาง (ชนะเสมอ)
 *   opt = {codeOnly:true}  ← ปิดทุกชั้นที่จับด้วยชื่อ เหลือ confirmed + code
 *
 * ⚠️ **ฝั่ง bd ต้องเป็น Product Master ไม่ใช่รายการที่มีบิล** — วัดแล้ว (`MEASURED.md` §⑤):
 *    ป้อนรหัสจากไฟล์ยอดขายเดือนเดียว (609 รหัส) จับได้ 208 · ป้อน Product Master ที่ Active
 *    (13,910 รหัส) จับได้ **843 ด้วยชั้น code ล้วน** และกำกวมแค่ 12 — ตัวเลข 208 เป็นข้อจำกัด
 *    ของฝั่งเรา ไม่ใช่ของการจับคู่
 * ⚠️ **`codeOnly` ควรใช้เมื่อฝั่ง bd คือมาสเตอร์ทั้งก้อน** — วัดแล้วชั้นชื่อให้ **0 คู่ที่ถูกเพิ่ม**
 *    แต่สร้างกำกวม 12 ตัว เพราะมาสเตอร์มีสินค้าทั้งประเทศ ชื่อจึงชนกันเอง (กฎ `pmCodeSet`)
 *
 * ชั้นการจับ เรียงจากมั่นใจที่สุดลงมา · **ทุกชั้นต้องไม่ซ้ำทั้งสองฝั่ง** ไม่งั้นเข้ากองกำกวม
 *   confirmed → **code (SKU เป็นรหัสยูนิลีเวอร์ตัวเดียวกัน)** → exact (ชื่อล้วน+ขนาดตรงเป๊ะ)
 *   → tokens → subset (ชื่อหนึ่งอยู่ในอีกชื่อ)
 *   → loose (ขนาดตรง + ขึ้นต้นเหมือนกันอย่างน้อย 4 ตัวอักษร)
 * ------------------------------------------------------------------------- */
function matchAll(bd, ch, fix, opt) {
  const codeOnly = !!(opt && opt.codeOnly);
  const B = (bd || []).map(x => Object.assign({}, x, { k: keyOf(x.name) }));
  const C = (ch || []).map(x => Object.assign({}, x, { k: keyOf(x.name) }));
  const pairs = [], amb = [], usedB = {}, usedC = {}, ambFor = {}, szDiff = [];
  const freeB = () => B.filter(x => !usedB[x.code]);
  const freeC = () => C.filter(x => !usedC[x.sku]);
  const take = (b, c, tier, why) => {
    usedB[b.code] = usedC[c.sku] = 1;
    pairs.push({ sku: c.sku, code: b.code, tier: tier, why: why,
      bdName: b.name, chName: c.name, pack: b.k.pack || c.k.pack || 0 });
    /* ⚠️ รหัสเดียวกันแต่ชื่อสองฝั่งบอกขนาดต่างกัน — วัดแล้วมีจริง 18 จาก 208 คู่
       (1350/1300 มล · 360/380 มล · 7/6 ก) คือยูนิลีเวอร์เปลี่ยนปริมาณแต่คงรหัส หรือชีท
       ฝั่งใดฝั่งหนึ่งค้างของเก่า ⇒ **ไม่ตัดคู่ออก แต่ต้องรายงาน** (ไม่รู้ ≠ ผิด) */
    if (b.k.size && c.k.size && b.k.size !== c.k.size)
      szDiff.push({ sku: c.sku, code: b.code, tier: tier, bdSize: b.k.size, chSize: c.k.size });
  };
  const flag = (c, tier, reason, withIds) => {
    if (ambFor[c.sku]) return;
    ambFor[c.sku] = 1;
    amb.push({ sku: c.sku, chName: c.name, tier: tier, reason: reason, with: withIds });
  };

  /* ① คู่ที่คนยืนยันแล้ว — ชนะทุกอย่าง (กฎ OCR: ระบบอ่าน คนยืนยัน) */
  (fix || []).forEach(f => {
    const b = B.filter(x => String(x.code) === String(f.code) && !usedB[x.code])[0];
    const c = C.filter(x => String(x.sku) === String(f.sku) && !usedC[x.sku])[0];
    if (b && c) take(b, c, "confirmed", "คนยืนยันไว้ในไฟล์กลาง");
  });

  /* ①.5 SKU ของ Choice เป็นรหัสยูนิลีเวอร์ตัวเดียวกับที่บีดีขายอยู่
     วัดกับไฟล์จริง: 208 คู่ · ถูกทั้ง 208 · นี่คือชั้นที่แม่นที่สุดรองจากที่คนยืนยันเอง
     ⚠️ ชั้นนี้ **ไม่เช็กขนาด** โดยเจตนา — ถ้าบังคับให้ขนาดตรงจะตัดคู่ที่ถูกออก 18 คู่
        (ชีทฝั่ง Choice บอกปริมาณค้างของเก่าได้ แต่รหัสไม่โกหก) ความต่างถูกรายงานใน sizeDiff
     ⚠️ ยังต้องไม่ซ้ำทั้งสองฝั่ง: ถ้าชีทฝั่งใดมี SKU/รหัสเดียวกันสองแถว เข้ากองกำกวม */
  {
    const fb = freeB().filter(x => codeLike(x.code)), fc = freeC().filter(x => codeLike(x.sku));
    const nb = uniq(fb, x => String(x.code).trim()), nc = uniq(fc, x => String(x.sku).trim());
    fc.forEach(c => {
      if (usedC[c.sku]) return;
      const k = String(c.sku).trim();
      if (!nb[k]) return;                                   /* บีดีไม่มีรหัสนี้ — ไปชั้นชื่อต่อ */
      if (nb[k] > 1 || nc[k] > 1) {
        flag(c, "code", nb[k] > 1 ? "ฝั่ง BD มีรหัสนี้ซ้ำกันหลายแถว" : "ฝั่ง Choice มี SKU นี้ซ้ำกันหลายแถว",
          fb.filter(x => String(x.code).trim() === k).map(x => x.code));
        return;
      }
      const b = fb.filter(x => String(x.code).trim() === k && !usedB[x.code])[0];
      if (b) take(b, c, "code", "SKU ของ Choice คือรหัสยูนิลีเวอร์ตัวเดียวกัน");
    });
  }

  /* ② ชื่อล้วน + ขนาด ตรงกันเป๊ะ (ยุบช่องว่างแล้ว) */
  const run = (keyFn, tier, why) => {
    if (codeOnly) return;
    const fb = freeB().filter(x => x.k.ok), fc = freeC().filter(x => x.k.ok);
    const nb = uniq(fb, keyFn), nc = uniq(fc, keyFn);
    fc.forEach(c => {
      if (usedC[c.sku]) return;
      const k = keyFn(c);
      if (nb[k] === 1 && nc[k] === 1) {
        const b = fb.filter(x => keyFn(x) === k && !usedB[x.code])[0];
        if (b) take(b, c, tier, why);
      } else if (nb[k] > 1 || (nb[k] === 1 && nc[k] > 1)) {
        flag(c, tier, nb[k] > 1 ? "ฝั่ง BD มีหลายรหัสที่กุญแจเดียวกัน" : "ฝั่ง Choice มีหลายตัวที่กุญแจเดียวกัน",
          fb.filter(x => keyFn(x) === k).map(x => x.code));
      }
    });
  };
  run(x => x.k.full, "exact", "ชื่อสินค้า (ยุบช่องว่าง) และขนาดต่อชิ้นตรงกัน");

  /* ②.5 คำเหมือนกันครบ แค่เรียงคนละลำดับ — ใช้ได้เฉพาะชื่อที่ "เว้นวรรค" ทั้งสองฝั่ง
     ชื่อที่เขียนติดกันจะเหลือคำเดียว ถ้าปล่อยให้เข้าชั้นนี้จะชนกันมั่วไปหมด */
  {
    const tok = x => (x.k.variant.length >= 2 ? x.k.brand + "|" + x.k.variant.join(".") + "|" + x.k.size : "\u0000" + x.code + x.sku);
    run(tok, "tokens", "คำบอกสูตรเหมือนกันครบ แค่เรียงคนละลำดับ");
  }

  /* ③ ขนาดตรง และชื่อฝั่งหนึ่งอยู่ในอีกฝั่ง (ชื่อย่อ / ชื่อเต็ม / เขียนติดกัน) */
  if (!codeOnly) freeC().filter(c => c.k.ok).forEach(c => {
    const cand = freeB().filter(b => b.k.ok && b.k.size === c.k.size &&
      (b.k.body.indexOf(c.k.body) >= 0 || c.k.body.indexOf(b.k.body) >= 0));
    const peers = freeC().filter(x => x.k.ok && x.k.size === c.k.size && cand.some(b =>
      b.k.body.indexOf(x.k.body) >= 0 || x.k.body.indexOf(b.k.body) >= 0));
    if (cand.length === 1 && peers.length === 1) take(cand[0], c, "subset", "ขนาดตรง และชื่อเป็นส่วนหนึ่งของกัน");
    else if (cand.length > 1) flag(c, "subset", "ตรงหลายตัว ต้องให้คนเลือก", cand.map(x => x.code));
    else if (peers.length > 1) flag(c, "subset", "ฝั่ง Choice มีหลายตัวที่เข้าได้", peers.map(x => x.sku));
  });

  /* ④ ขนาดตรง + ขึ้นต้นเหมือนกันอย่างน้อย 4 ตัวอักษร และเหลือฝั่งละตัวเดียว */
  if (!codeOnly) freeC().filter(c => c.k.ok).forEach(c => {
    const cand = freeB().filter(b => b.k.ok && b.k.size === c.k.size && common(b.k.body, c.k.body) >= MIN_PREFIX);
    const peers = freeC().filter(x => x.k.ok && x.k.size === c.k.size &&
      cand.some(b => common(b.k.body, x.k.body) >= MIN_PREFIX));
    if (cand.length === 1 && peers.length === 1) take(cand[0], c, "loose", "ขนาดตรง และชื่อขึ้นต้นเหมือนกัน");
    else if (cand.length > 1 || peers.length > 1)
      flag(c, "loose", "ขนาดตรงกันหลายตัว", cand.map(x => x.code));
  });

  /* ⑤ ที่เหลือ = จับไม่ได้ ต้องบอกออกมาเป็นรายชื่อ ห้ามเงียบ */
  const why = x => (x.k.ok ? "ไม่มีคู่ที่ตรง" : (x.k.size ? "อ่านชื่อสินค้าไม่ออก" : "อ่านขนาดจากชื่อไม่ออก"));
  const unB = B.filter(x => !usedB[x.code]).map(x => ({ code: x.code, name: x.name, reason: why(x) }));
  const unC = C.filter(x => !usedC[x.sku]).map(x => ({ sku: x.sku, name: x.name, reason: why(x) }));
  const ambU = amb.filter(a => !usedC[a.sku]);

  return { pairs: pairs, ambiguous: ambU, unmatchedBd: unB, unmatchedCh: unC, sizeDiff: szDiff,
    stats: { bd: B.length, ch: C.length, paired: pairs.length,
      byTier: pairs.reduce((o, p) => (o[p.tier] = (o[p.tier] || 0) + 1, o), {}),
      ambiguous: ambU.length, unmatchedBd: unB.length, unmatchedCh: unC.length,
      sizeDiff: szDiff.length } };
}

module.exports = { norm, clean, brandOf, sizeOf, packOf, bodyOf, variantOf, keyOf, matchAll,
  codeLike: codeLike, UNIT: UNIT };
