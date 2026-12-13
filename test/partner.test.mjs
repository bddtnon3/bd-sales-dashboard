/* ============================================================================
 * 🤝 ตรวจประตูของคู่ค้า — `api/partner.js` (ping + meta) · `api/ptnstock.js` (feed stock ของบีดี)
 * และ `api/ptnpub.js` (ตัวเผยแพร่ ขาออก) — §⑩ §⑪
 * รัน: node test/partner.test.mjs   ต้องขึ้น ALL PASS
 *
 * ทุกด่านในไฟล์นี้พิสูจน์ได้ด้วยการถอดกฎออกทีละอันแล้วดูว่าพัง (ดูท้ายไฟล์)
 * ⛔ ห้ามใส่ token จริง รหัสร้านจริง หรือรหัสสินค้าจริง — รีโปนี้เป็นสาธารณะ
 * ==========================================================================*/
const A = [];
const t = (n, c, x) => A.push([!!c, n, x === undefined ? "" : String(x)]);

/* 📏 ด่านรูปของ "ซอง" (กฎข้อ 54) — ช่องระดับบนสุดที่ชื่อฟังดูเป็น **ค่าเดียว** ต้องไม่เป็น object
   ⛔ ตัวอ่านที่เดาว่าเป็นข้อความจะได้ `[object Object]` ซึ่ง **ดูเหมือนค่าจริง** จึงไม่มีใครเห็นว่าพลาด
   ⚠️ ด่านนี้กวาด **ทั้งซอง** ไม่ใช่ช่องที่เพิ่งถูกทัก — ตอนแก้ `complete_through` (รอบ 7) เรากวาด
   แค่ช่องเดียว แล้ว `unit` ก็หลุดมาอีกรอบในรอบ 11 · ช่องที่เป็น object ได้ต้อง **ชื่อบอกรูปไว้เอง**
   และต้องลิสต์ตรงนี้ทีละชื่อ ⇒ ช่อง object ใหม่ที่ไม่ได้ตั้งใจจะทำให้ด่านนี้พังทันที */
const OBJ_OK = ["rows", "days", "health", "basis", "unit_rules", "feeds", "configured",
  "never_send", "cost_sharing", "sales_basis"];
function envShape(label, body, extraObjOk) {
  const okSet = OBJ_OK.concat(extraObjOk || []);
  const bad = Object.keys(body || {}).filter(k =>
    body[k] !== null && typeof body[k] === "object" && okSet.indexOf(k) < 0);
  t(label + " ⛔ ช่องระดับซองที่ชื่อฟังดูเป็นค่าเดียว ต้องไม่เป็น object (กฎข้อ 54)",
    bad.length === 0, bad.join(","));
}

/* ---- ของปลอมแทน req/res ของ Vercel ---- */
function mkRes() {
  const r = { code: 0, body: null, hdr: {}, ended: false };
  r.setHeader = (k, v) => { r.hdr[String(k).toLowerCase()] = v; };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; r.ended = true; return r; };
  return r;
}
const mkReq = (o) => ({ method: "GET", query: {}, headers: {}, ...(o || {}) });

/* env ต้องตั้งก่อน import เพราะ metaBody อ่านตอนเรียก (ไม่ใช่ตอน import) — แต่ตั้งก่อนไว้ชัดกว่า */
const TOK = "test-token-not-real-0000";
process.env.PARTNER_TOKEN_IN = TOK;
delete process.env.PARTNER_TOKEN_OUT;
delete process.env.PARTNER_BASE_CHOICE;
delete process.env.HC_OUTLETS;

const mod = await import("../api/partner.js");
const handler = mod.default;
const { CONTRACT, FEEDS, NEVER_SEND, tokenOk, bearerOf, nowBkk, metaBody } = mod;

const call = async (req) => { const res = mkRes(); await handler(req, res); return res; };
const auth = (r) => mkReq({ ...(r || {}), headers: { authorization: "Bearer " + TOK } });

/* ───────── ① ไม่มี token ตั้งไว้ = 501 ห้ามปล่อยผ่าน ───────── */
{
  const keep = process.env.PARTNER_TOKEN_IN;
  delete process.env.PARTNER_TOKEN_IN;
  const res = await call(mkReq({ query: { r: "ping" } }));
  t("① ไม่ตั้ง PARTNER_TOKEN_IN ⇒ 501 ไม่ใช่ 200", res.code === 501, res.code);
  t("① และต้องบอกว่ายังไม่ได้ตั้งค่า (ไม่ใช่ unauthorized ลอย ๆ)",
    res.body && res.body.error === "not_configured" && /PARTNER_TOKEN_IN/.test(res.body.why || ""),
    JSON.stringify(res.body));
  const res2 = await call(auth({ query: { r: "meta" } }));
  t("① ไม่ตั้ง token แล้วส่ง token ที่ถูกมาด้วย ก็ยังต้อง 501 (ห้ามเดา)", res2.code === 501, res2.code);
  process.env.PARTNER_TOKEN_IN = keep;
}

/* ───────── ② token: ผิดอย่างไรก็ 401 เหมือนกันหมด ───────── */
{
  const no = await call(mkReq({ query: { r: "ping" } }));
  const bad = await call(mkReq({ query: { r: "ping" }, headers: { authorization: "Bearer wrong" } }));
  const sameLen = await call(mkReq({ query: { r: "ping" },
    headers: { authorization: "Bearer " + "x".repeat(TOK.length) } }));
  const noScheme = await call(mkReq({ query: { r: "ping" }, headers: { authorization: TOK } }));
  t("② ไม่มี header ⇒ 401", no.code === 401, no.code);
  t("② token ผิด ⇒ 401", bad.code === 401, bad.code);
  t("② token ผิดแต่ยาวเท่ากัน ⇒ 401", sameLen.code === 401, sameLen.code);
  t("② ไม่มีคำว่า Bearer ⇒ 401", noScheme.code === 401, noScheme.code);
  t("② ทั้งสี่กรณีตอบข้อความเหมือนกันหมด (ไม่บอกใบ้ว่าพลาดตรงไหน)",
    [no, bad, sameLen, noScheme].every(r => JSON.stringify(r.body) === JSON.stringify(no.body)),
    JSON.stringify([no.body, bad.body, sameLen.body, noScheme.body]));
  t("② tokenOk: ความยาวต่างกันต้องไม่โยน error และต้องเป็น false",
    tokenOk("a", "abc") === false && tokenOk("", TOK) === false && tokenOk(TOK, "") === false, "");
  t("② tokenOk: ตรงกันเป๊ะ ⇒ true", tokenOk(TOK, TOK) === true, "");
  t("② bearerOf อ่านได้ทั้ง Bearer และ bearer และตัดช่องว่างให้",
    bearerOf({ headers: { authorization: "  bearer   " + TOK + "  " } }) === TOK,
    bearerOf({ headers: { authorization: "  bearer   " + TOK + "  " } }));
}

/* ───────── ③ ping: ผ่านแล้วต้องไม่มีข้อมูลธุรกิจติดมาเลย ───────── */
{
  const res = await call(auth({ query: { r: "ping" } }));
  t("③ ping ด้วย token ถูก ⇒ 200", res.code === 200, res.code);
  t("③ ping ตอบ ok:true + as_of + contract", res.body && res.body.ok === true &&
    !!res.body.as_of && res.body.contract === CONTRACT, JSON.stringify(res.body));
  const txt = JSON.stringify(res.body);
  t("③ ping ไม่มี rows/qty/ราคา/รหัสร้าน ติดมาเลย",
    !/rows|qty|price|ราคา|outlet|stock/i.test(txt), txt);
  t("③ ping ไม่คืนค่า token กลับมา", txt.indexOf(TOK) < 0, "");
  t("③ ไม่ส่ง r มาเลย ⇒ ถือเป็น ping", (await call(auth({}))).code === 200, "");
}

/* ───────── ④ meta: บอกโครง ไม่บอกข้อมูล และไม่บอกค่า env ───────── */
{
  const res = await call(auth({ query: { r: "meta" } }));
  const b = res.body || {};
  t("④ meta ⇒ 200", res.code === 200, res.code);
  t("④ meta บอกครบทุกเส้นในสัญญา", Array.isArray(b.feeds) && b.feeds.length === FEEDS.length &&
    ["ping", "meta", "stock", "promo", "sales"].every(r => b.feeds.some(f => f.r === r)),
    JSON.stringify((b.feeds || []).map(f => f.r)));
  /* ⚠️ นับจาก FEEDS เอง ⛔ ไม่ฝังเลข — จำนวนเส้นที่เปิดเปลี่ยนไปตามที่ตกลงกับคู่ค้าแต่ละรอบ
     สิ่งที่ต้องจริงตลอดคือ **เส้นที่ยังไม่เปิดต้องบอกเหตุผล** (ไม่งั้นคู่ค้าไม่รู้ว่ารออะไร) */
  t("④ meta บอกว่าเส้นไหนยังไม่เปิด พร้อมเหตุผลทุกเส้น",
    b.feeds.filter(f => !f.open).length === FEEDS.filter(f => !f.open).length &&
    b.feeds.filter(f => !f.open).every(f => !!f.needs),
    JSON.stringify(b.feeds));
  t("④ เส้นที่เปิดแล้วไม่ต้องมี needs ค้างอยู่ (อ่านว่ายังรออะไรอยู่)",
    b.feeds.filter(f => f.open).every(f => !f.needs),
    JSON.stringify(b.feeds.filter(f => f.open)));
  /* 🔻 รอบ 9 — "สวิตช์เปิด" ≠ "มีข้อมูล": จดหมายของ Choice ลิสต์ให้บีดี "พลิก stock เป็น open"
     ทั้งที่เปิดมาตั้งแต่รอบ 7 ⇒ สิ่งที่เขาเห็นคือ 503 "ยังไม่เคยเผยแพร่" ของ `api/ptnstock.js`
     ⇒ เส้นที่เปิดแล้วแต่ก้อนข้อมูลมาจากการอัพไฟล์ ต้องประกาศความต่างนี้ให้เครื่องอ่าน */
  t("④ 📦 เส้น stock เปิดแล้ว · มี note บอกว่า 503 อาจแปลว่า 'ยังไม่มีใครอัพไฟล์' ⛔ ไม่ใช่ 'ปิด'",
    b.feeds.some(f => f.r === "stock" && f.open === true &&
      /503/.test(f.note || "") && /อัพไฟล์สต็อก/.test(f.note || "") &&
      /ไม่ใช่ 'เส้นปิด'|ไม่ใช่ 'บีดีไม่มีของ'/.test(f.note || "")),
    JSON.stringify((b.feeds.find(f => f.r === "stock") || {}).note));
  /* ⚠️ กฎข้อ 30 ซ้ำอีกช่อง: `needs` ของ promo เคยเขียนว่า "เปิดหลัง stock" ซึ่งอ่านได้ว่า
     stock ยังไม่เปิด — ผิดตั้งแต่รอบ 7 ⇒ ต้องเป็นเหตุผลเชิงโครงสร้าง + บอกว่าจะส่งอะไร */
  t("④ 🔑 needs ของ promo บอกว่ายังไม่ได้สร้าง + ตัวตั้งคือใบสั่งซื้อ ⛔ ไม่ใช่ 'เปิดหลัง stock'",
    b.feeds.some(f => f.r === "promo" && f.open === false &&
      /ยังไม่ได้สร้าง/.test(f.needs || "") && /On-inv/.test(f.needs || "") &&
      !/^เปิดหลัง stock/.test(f.needs || "")),
    JSON.stringify((b.feeds.find(f => f.r === "promo") || {}).needs));
  t("④ complete_through เป็นหลายค่า และยังเป็น null ทุกตัว + มีเหตุผล",
    b.complete_through && Object.keys(b.complete_through).length >= 3 &&
    Object.values(b.complete_through).every(v => v === null) && !!b.complete_through_why,
    JSON.stringify(b.complete_through));
  t("④ ⛔ complete_through ห้ามเป็น 0 (ไม่รู้ ≠ ศูนย์)",
    !Object.values(b.complete_through).some(v => v === 0), "");
  t("④ หน่วยอยู่ต่อแถว ไม่ใช่หน่วยรวมระดับไฟล์",
    b.unit_rules && (b.unit_rules||{}).primary === "qty_pieces" &&
    /ต่อแถว|ไม่มีหน่วยรวม/.test((b.unit_rules||{}).note || ""),
    JSON.stringify(b.unit_rules));
  /* 📏 รอบ 11 — `unit` ต้องเป็นข้อความค่าเดียว ⛔ ไม่ใช่ object (กฎข้อ 54) */
  t("④ unit เป็นข้อความค่าเดียว ⛔ ไม่ใช่ object (ตัวอ่านคู่ค้าจะได้ [object Object])",
    typeof b.unit === "string" && b.unit === "piece", JSON.stringify(b.unit));
  t("④ ⛔ ใบสัญญาต้องไม่อ้างว่าทุกแถวมี qty_cases (เส้น sales ไม่ส่งช่องนั้น)",
    !/qty_cases/.test((b.unit_rules||{}).note || ""), (b.unit_rules||{}).note);
  envShape("④", b, ["complete_through"]);
  t("④ configured บอกแค่ true/false ⛔ ห้ามคืนค่า env",
    b.configured && b.configured.PARTNER_TOKEN_IN === true &&
    b.configured.HC_OUTLETS === false &&
    Object.values(b.configured).every(v => typeof v === "boolean"),
    JSON.stringify(b.configured));
  t("④ meta ไม่คืนค่า token ไม่ว่าทางใด", JSON.stringify(b).indexOf(TOK) < 0, "");
  t("④ meta พก never_send มาด้วย เพื่อให้สองฝั่งอ่านกฎจากที่เดียว",
    Array.isArray(b.never_send) && b.never_send.length === NEVER_SEND.length &&
    b.never_send.length === 3, JSON.stringify(b.never_send));
  /* ✅ ปลดแล้ว 11 ธ.ค. 69 — เจ้าของยืนยันกับฝั่งเราเอง ไม่ใช่ตามจดหมายของคู่ค้า
     ด่านนี้กลับทิศจากรอบก่อน: เดิมบังคับว่า never_send ต้องมี BUM ตอนนี้บังคับว่าต้องไม่มี */
  t("④ never_send ไม่มีเรื่องต้นทุน/มาร์จิ้นแล้ว (เจ้าของปลดเอง 11 ธ.ค. 69)",
    !b.never_send.some(s => /BUM|ต้นทุน|มาร์จิ้น/.test(s)), JSON.stringify(b.never_send));
  t("④ meta บอกเงื่อนไขการแชร์ต้นทุน และย้ำว่ายังห้ามขึ้นหน้าลูกค้า",
    b.cost_sharing && b.cost_sharing.since === "2026-12-11" &&
    /server-to-server/.test(b.cost_sharing.how || "") &&
    /แคตตาล็อก/.test(b.cost_sharing.still_never || ""), JSON.stringify(b.cost_sharing));
  /* 💰🎁 รอบที่ 8 (12 ธ.ค. 69) — ฝั่ง Choice ขอกฎข้อ ② ของบีดีกลับคืน: ให้ประกาศว่าเงินของบีดี
     เป็น GSV / NIV / Total Amount และรวม VAT ไหม ⇒ ประกาศไว้ใน meta ให้เครื่องอ่าน
     ⚠️ ด่านสำคัญที่สุดของกลุ่มนี้คือ `status` — ประกาศ "นิยาม" ได้ แต่ "ใบอนุญาตส่ง" ยังไม่มี */
  /* ⚠️ ด่านที่ถอดออกต้อง **รายงาน** ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง (บทเรียน borrow/butgt):
     ถอด sales_basis ออกจาก meta แล้วอ่าน sb.money ตรง ๆ จะ throw แล้วด่านที่เหลือทั้งหมด
     จะดูเหมือน "ไม่มีใครตรวจ" ⇒ ใส่ก้อนเปล่าแทนเมื่อหาย เพื่อให้ทุกด่านฟ้องครบ */
  const sb = b.sales_basis || { money: {}, gift: {}, returns: {}, scope: "" };
  if (!sb.returns) sb.returns = {};
  t("④ 💰 meta ประกาศ sales_basis — นิยามเงินของบีดี ให้คู่ค้าเขียนตัวอ่านรอได้",
    !!(b.sales_basis && b.sales_basis.money && b.sales_basis.gift), JSON.stringify(b.sales_basis));
  t("④ 💰 ยอดเงินของบีดีคือ NIV ⛔ ไม่ใช่ GSV และไม่ใช่ Total Amount (อ่านผิดช่อง = ผิดทั้งระบบ)",
    sb.money.column === "NIV" && sb.money.currency === "THB", JSON.stringify(sb.money));
  t("④ 💰 NIV หักส่วนลดทุกชั้นแล้ว แต่ ⛔ ยังไม่รวม VAT (ภาษีอยู่คนละช่องในไฟล์)",
    sb.money.line_discount_deducted === true && sb.money.bill_discount_deducted === true &&
    sb.money.vat_included === false, JSON.stringify(sb.money));
  t("④ 💰 อ่านจากช่องของไฟล์ ⛔ ไม่คำนวณจากราคา × จำนวน (กฎ NTT — เคยคิดเองผิด 36 เท่า)",
    sb.money.recomputed_from_unit_price === false, JSON.stringify(sb.money));
  /* 📏 วัดแล้วว่าไฟล์ลงค่ามาแบบ 175.33000008 ⇒ ปัดเป็นสตางค์ ⛔ ห้ามเคลมว่า "ไม่ปัด" */
  t("④ 💰 บอกการปัดตามที่โค้ดทำจริง (สตางค์) ⛔ ไม่เคลมว่า 'ไม่ปัด'",
    /สตางค์/.test(sb.money.rounding || "") && !/^ไม่ปัด/.test(sb.money.rounding || ""),
    sb.money.rounding);
  t("④ 💰 ของคืนยังไม่ได้หัก — บอกตามจริงเหมือนที่ฝั่งเขาบอก ⛔ ไม่เคลมว่าหักแล้ว",
    sb.money.returns_deducted === false, JSON.stringify(sb.money));
  /* 🔻 **กองที่สาม** — เจอตอนวัดไฟล์ยอดขายจริงใบแรก 12 ธ.ค. 69 ว่ารอบแรกทำผิดข้อนี้:
     ตัวอ่านบวกทุกแถวโดยไม่ดูประเภทเอกสาร ⇒ ใบคืนของ (ทุกช่องติดลบ) ถูกหักเข้ายอดเงียบ ๆ
     **ทั้งที่ช่องข้างบนประกาศว่า returns_deducted:false** ⇒ สัญญาบอกตรงข้ามกับของจริง
     ⇒ ด่านนี้บังคับว่าช่องแยกต้องมีอยู่จริง ไม่ใช่มีแต่คำประกาศ */
  t("④ 🔻 ใบคืนของเป็นกองที่สาม มีช่องของตัวเอง ⛔ ห้ามหักเข้ายอดขายเงียบ ๆ",
    sb.returns.status === "required" && sb.returns.separate_from_qty === true &&
    (sb.returns.fields || []).join(",") === "return_pieces,return_baht" &&
    sb.returns.unknown_is_null === true, JSON.stringify(sb.returns));
  t("④ 🔻 บอกวิธีแยก (ประเภทเอกสาร) และผลวัดที่ทานกับ BDD04 แล้ว 91/91",
    /Document Type/.test(sb.returns.detect || "") && /91/.test(sb.returns.detect || ""),
    sb.returns.detect);
  t("④ 🔻 เครื่องหมายตามที่ไฟล์ระบุ ⛔ ห้ามแปลงเป็นค่าสัมบูรณ์ (19 แถวเป็นบวกจริง)",
    /ห้ามแปลงเครื่องหมาย/.test(sb.returns.sign || "") && /19/.test(sb.returns.sign || ""),
    sb.returns.sign);
  t("④ 🔻 ประเภทเอกสารที่ไม่รู้จัก ⇒ นับเป็นยอดขายไว้ก่อนและรายงาน ⛔ ไม่เดาว่าเป็นใบคืนของ",
    /ไม่เดา/.test(sb.returns.unknown_doc_type || "") &&
    /รายงาน/.test(sb.returns.unknown_doc_type || ""), sb.returns.unknown_doc_type);
  t("④ 🔻 null = ไม่รู้ และชี้ไปที่ health.returns_unsplit ⛔ ไม่ใช่ 'ไม่มีการคืนของ'",
    /health\.returns_unsplit/.test(sb.returns.unknown_why || "") &&
    /ไม่ใช่/.test(sb.returns.unknown_why || ""), sb.returns.unknown_why);
  t("④ 🔻 และ returns_note ของบล็อกเงินชี้มาที่บล็อก returns ⛔ ไม่เคลมว่า 'นับแต่ไม่หัก'",
    /return_baht/.test(sb.money.returns_note || "") &&
    !/นับและรายงานไว้ แต่ไม่หัก/.test(sb.money.returns_note || ""), sb.money.returns_note);
  t("④ 💰 ค่าธรรมเนียมแพลตฟอร์มเป็น null + เหตุผล ⛔ ไม่ใช่ 0 (ไม่รู้ ≠ ศูนย์ · ไม่มี ≠ ศูนย์)",
    sb.money.platform_fee_deducted === null && /แพลตฟอร์ม/.test(sb.money.platform_fee_why || ""),
    JSON.stringify(sb.money));
  t("④ 💰 ประกาศว่าเทียบเงินสองฝั่งต่อรหัสตรง ๆ ไม่ได้ และบอกว่าใช้จำนวนชิ้นเป็นตัวเทียบ",
    /VAT/.test(sb.money.not_comparable_note || "") &&
    /ชิ้น/.test(sb.money.not_comparable_note || ""), sb.money.not_comparable_note);
  /* ⚠️ ด่านที่ต้องไม่หายไป แม้ตอนนี้จะเปิดแล้ว: **ใบอนุญาตต้องบันทึกว่าใครให้ และให้กับใคร**
     เพราะจดหมายของคู่ค้าที่อ้างคำอนุญาตของเจ้าของ ไม่ใช่คำของเจ้าของ (11 ธ.ค. 69 เรื่องไฟล์ BUM
     เดินลำดับนี้มาแล้ว: จดหมายอ้าง → เราไม่เปลี่ยน → เจ้าของพูดกับฝั่งเราเอง → เราจึงเปลี่ยน)
     ⇒ ด่านนี้จึงเช็ก `by` ว่าระบุ "ยืนยันกับฝั่งบีดีเอง" แบบเดียวกับ `COST_OK.by`
     ⛔ ถอดด่านนี้ออกไม่ได้ ไม่ว่าสถานะจะเป็นอะไร */
  t("④ 🔑 ยอดเงินเปิดแล้ว และบันทึกว่าเจ้าของยืนยันกับฝั่งบีดีเอง ⛔ ไม่ใช่ตามจดหมายคู่ค้า",
    sb.money.status === "approved" && sb.money.since === "2026-12-12" &&
    /ฝั่งบีดีเอง/.test(sb.money.by || "") && /เจ้าของ/.test(sb.money.status_why || ""),
    JSON.stringify(sb.money.status) + " " + sb.money.by);
  /* ⚠️ สองสวิตช์ คนละเรื่อง ห้ามยุบรวม: ช่องเงินเปิดแล้ว ≠ เส้นเปิดแล้ว */
  t("④ 🔑 ช่องเงินเปิด แต่เส้น sales ยังปิดจนตั้ง HC_OUTLETS (สองสวิตช์ ห้ามยุบรวม)",
    sb.money.status === "approved" &&
    b.feeds.some(f => f.r === "sales" && f.open === false), "");
  t("④ 🎁 ของแถมเป็นช่องแยก และบังคับ ⛔ ห้ามบวกเข้ากับจำนวนขายหรือยอดเงิน",
    sb.gift.status === "required" && sb.gift.field === "gift_pieces" &&
    sb.gift.separate_from_qty === true && sb.gift.unknown_is_null === true,
    JSON.stringify(sb.gift));
  t("④ 🎁 เหตุผลของช่องแยกอ้างการวัดของบีดีเอง (ของแถมล้วน 713 แถว)",
    /713/.test(sb.gift.separate_why || ""), sb.gift.separate_why);
  t("④ 💰 ขอบเขตเป็นยอดรวมต่อวันต่อรหัส ⛔ ไม่ส่งชื่อหรือรหัสร้านข้ามฝั่ง",
    /ต่อวันต่อรหัส/.test(sb.scope || "") && /ร้าน/.test(sb.scope || ""), sb.scope);
  /* ⛔⛔ กับดักเดียวกับ §⑨: วันที่เปิดช่องเงินขาออก คือวันที่คนเผลอเปิดช่องที่หน้าตาคล้ายกัน
     ไปด้วย — ยอดขาย (เงินที่ลูกค้าจ่าย) กับต้นทุน/มาร์จิ้น เป็นคนละเรื่องคนละชั้น
     ฝั่งเขาก็ล็อกด้านเดียวกันไว้ในเทสของเขาเอง (ไม่มีชื่อช่องไหนมีคำว่า cost/markup/margin) */
  t("④ ⛔ sales_basis ไม่มีช่องต้นทุน/มาร์จิ้น/ราคาทุนปน (เงินขายกับต้นทุนคนละเรื่อง)",
    !/cost|markup|margin|purchase_price|ทุน|มาร์จิ้น/i.test(JSON.stringify(sb)),
    JSON.stringify(sb).slice(0, 200));
  /* ⚠️ `needs` ต้องบอกเฉพาะสิ่งที่ยังค้างจริง — เคยเขียนว่า "ยอดเงินรอเจ้าของเคาะ" ซึ่ง
     **ผิดทันทีที่เจ้าของเคาะ** (กับดักเดียวกับ `complete_through_why` ที่อ้างสถานะชั่วคราว)
     ⇒ ด่านนี้บังคับทั้งสองทาง: ต้องมี HC_OUTLETS และต้อง **ไม่** พูดว่ายอดเงินยังรออยู่ */
  t("④ 💰 เส้น sales ยังปิด · needs บอกแค่ HC_OUTLETS ⛔ ไม่อ้างสถานะเงินที่เคาะไปแล้ว",
    b.feeds.some(f => f.r === "sales" && f.open === false &&
      /HC_OUTLETS/.test(f.needs || "") &&
      !/money\.status|รอเจ้าของ.*เงิน|เงิน.*รอเจ้าของ/.test(f.needs || "")),
    JSON.stringify(b.feeds.find(f => f.r === "sales")));
  /* 🔻 12 ธ.ค. 69 — กับดักเดิมซ้ำรอบสอง: `needs` เขียนว่า "รอเจ้าของตั้ง HC_OUTLETS" เฉย ๆ
     ซึ่งอ่านได้ว่านั่นคือสิ่งเดียวที่ยังขาด ⇒ **ผิดทันทีที่เจ้าของตั้งเสร็จ** ทั้งที่ของจริงคือ
     เส้นนี้ยังไม่ได้เขียนฝั่งบีดี ⇒ ด่านนี้บังคับให้ `needs` พูดถึงเหตุผลเชิงโครงสร้าง
     และชี้ให้ไปอ่านสถานะ env จาก `configured` ที่เครื่องอ่านได้เอง
     🔻 **และกับดักเดิมก็ดักซ้ำทันทีในวันเดียวกัน**: พอเขียนเส้นเสร็จ (12 ธ.ค. 69 ตามคำสั่ง
        เจ้าของ *"เริ่มขั้น sales"*) ข้อความ "ยังไม่ได้สร้างเส้นนี้" ก็ผิดเองอีกรอบ และ
        **ด่านนี้คือสิ่งที่จับได้** ⇒ ตอนนี้บังคับสองทาง: ⛔ ห้ามอ้างว่ายังไม่ได้สร้าง และ
        ต้องบอกเหตุผลจริงที่ยังปิด (ชื่อช่องรอเคาะ — กฎข้อ 21) พร้อมชี้ไปที่ `configured` */
  t("④ 🔧 needs ของ sales บอกเหตุผลที่ยังปิด (ชื่อช่องรอเคาะ) และชี้ให้อ่าน env จาก configured",
    b.feeds.some(f => f.r === "sales" &&
      /ชื่อช่อง/.test(f.needs || "") &&
      /configured\.HC_OUTLETS/.test(f.needs || "")),
    JSON.stringify((b.feeds.find(f => f.r === "sales") || {}).needs));
  t("④ 🔧 ⛔ และห้ามอ้างว่า 'ยังไม่ได้สร้างเส้นนี้' อีก — เส้นสร้างแล้ว (กฎข้อ 30)",
    b.feeds.some(f => f.r === "sales" && !/ยังไม่ได้สร้าง/.test(f.needs || "")),
    JSON.stringify((b.feeds.find(f => f.r === "sales") || {}).needs));
}
/* HC_OUTLETS ตั้งแล้วต้องขึ้น true แต่ยังห้ามคืนค่า */
{
  process.env.HC_OUTLETS = "ไม่ใช่รหัสจริง";
  const b = metaBody();
  t("④ ตั้ง HC_OUTLETS แล้ว ⇒ true แต่ค่าต้องไม่หลุดมาใน meta",
    b.configured.HC_OUTLETS === true && JSON.stringify(b).indexOf("ไม่ใช่รหัสจริง") < 0,
    JSON.stringify(b.configured));
  delete process.env.HC_OUTLETS;
}

/* ───────── ⑤ เส้นที่ยังไม่เปิด ⇒ 503 ⛔ ห้าม 200 พร้อม rows ว่าง ─────────
   ⚠️ มีสองทรง และทั้งคู่ห้ามตอบ 200 พร้อมลิสต์ว่าง:
   · เส้นที่ประตูนี้เสิร์ฟเองแต่ยังไม่เปิด ⇒ **503 feed_not_open** พร้อมเหตุผล
   · เส้นที่มี path ของตัวเอง (`at`, เสิร์ฟด้วยไฟล์อื่นเพราะไฟล์นั้นอ่าน blob ได้ — กฎข้อ ①)
     ⇒ **404 wrong_path พร้อมบอก path** ⛔ ไม่ใช่ "ยังไม่เปิด" ซึ่งจะกลายเป็นคำตอบที่ผิด
     ทันทีที่เส้นนั้นเปิดแล้ว (ไม่รู้ ≠ ไม่มี) */
{
  for (const r of ["stock", "promo", "sales"]) {
    const res = await call(auth({ query: { r } }));
    const f = FEEDS.filter(x => x.r === r)[0];
    t("⑤ " + r + (f.at ? " มี path ของตัวเอง ⇒ 404 wrong_path พร้อมบอก path"
                       : " ยังไม่เปิด ⇒ 503 พร้อมเหตุผล"),
      f.at ? (res.code === 404 && res.body.error === "wrong_path" && res.body.path === f.at)
           : (res.code === 503 && res.body && res.body.error === "feed_not_open" && !!res.body.why),
      res.code + " " + JSON.stringify(res.body));
    t("⑤ " + r + " ⛔ ไม่ตอบ rows ว่าง (ลิสต์ว่างอ่านว่า 'ไม่มีของ')",
      !res.body.rows && !res.body.ok, JSON.stringify(res.body));
  }
  const un = await call(auth({ query: { r: "ไม่มีเส้นนี้" } }));
  t("⑤ เส้นที่ไม่มีในสัญญา ⇒ 404 พร้อมบอกว่ามีเส้นอะไร",
    un.code === 404 && Array.isArray(un.body.routes), JSON.stringify(un.body));
}

/* ───────── ⑥ GET เท่านั้น · ไม่มี CORS · ไม่ cache ───────── */
{
  for (const m of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
    const res = await call(auth({ method: m, query: { r: "ping" } }));
    t("⑥ " + m + " ⇒ 405", res.code === 405 && res.hdr.allow === "GET", res.code);
  }
  const res = await call(auth({ query: { r: "meta" } }));
  t("⑥ ⛔ ไม่ส่ง header CORS (server-to-server เท่านั้น)",
    !Object.keys(res.hdr).some(k => k.indexOf("access-control") === 0), JSON.stringify(res.hdr));
  t("⑥ ตั้ง Cache-Control: no-store", res.hdr["cache-control"] === "no-store", res.hdr["cache-control"]);
}

/* ───────── ⑦ ⛔ ไฟล์นี้ต้องไม่แตะก้อนข้อมูลหลักเลย (อ่านซอร์สของตัวเอง) ───────── */
{
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../api/partner.js", import.meta.url), "utf8");
  /* ⚠️ ต้องตรวจ "โค้ด" ไม่ใช่คอมเมนต์ — คอมเมนต์ในไฟล์พูดถึง bd-data-* อยู่แล้วเพื่ออธิบาย
     ว่าห้ามแตะ ถ้าตรวจรวมคอมเมนต์ ด่านนี้จะพังเพราะคำอธิบายของตัวมันเอง (เจอจากการรันจริง) */
  const code = src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  t("⑦ ไม่ import lib/snapshot.js", !/from\s+["'][^"']*lib\/snapshot/.test(code), "");
  t("⑦ ไม่ import @vercel/blob", !/@vercel\/blob/.test(code), "");
  t("⑦ ไม่มีคำว่า bd-data- ในโค้ด (ในคอมเมนต์มีได้ เพื่ออธิบายว่าห้ามแตะ)",
    code.indexOf("bd-data-") < 0, "");
  t("⑦ ไม่มี put/del/list ของ blob", !/\b(put|del|head)\s*\(/.test(code), "");
  t("⑦ ไม่มี token จริงหรือค่า env ฝังในไฟล์",
    !/PARTNER_TOKEN_IN\s*=\s*["']/.test(code) && !/re_[A-Za-z0-9]{10}/.test(src), "");
  /* เส้นทางที่ Vercel ใช้ ต้องมีใน vercel.json และห้ามมี builds/routes */
  const vj = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  t("⑦ vercel.json มี rewrite ของ /api/partner/v1/:r",
    (vj.rewrites || []).some(x => x.source === "/api/partner/v1/:r" &&
      x.destination === "/api/partner?r=:r"), JSON.stringify(vj.rewrites));
  t("⑦ ⛔ vercel.json ยังไม่มี builds/routes (จะทำให้ api/* พัง)",
    !vj.builds && !vj.routes, Object.keys(vj).join(","));
}

/* ───────── ⑧ as_of เป็นเวลาของศูนย์ (UTC+7) ไม่ใช่ UTC ───────── */
{
  const s = nowBkk(new Date(Date.UTC(2026, 11, 11, 18, 30, 0)));
  t("⑧ as_of ต่อท้าย +07:00 และเลื่อนวันให้ถูก (18:30Z ของ 11 ธ.ค. = 01:30 ของ 12 ธ.ค.)",
    s === "2026-12-12T01:30:00+07:00", s);
  const r = await call(auth({ query: { r: "ping" } }));
  t("⑧ ping ส่ง as_of รูปเดียวกัน", /\+07:00$/.test(r.body.as_of || ""), r.body.as_of);
}

/* ───────── ⑨ ปลดกฎให้คู่ค้า ≠ ปลดกฎให้ลูกค้า — หน้าแคตตาล็อกสาธารณะต้องยังล็อกอยู่ ─────────
   เจ้าของปลดเรื่องส่งต้นทุนให้ **คู่ค้า** เมื่อ 11 ธ.ค. 69 ⛔ คำสั่งเดิม *"ชีท Bum จะไม่ให้
   ลูกค้าเห็นเด็ดขาด"* พูดถึงลูกค้าร้านค้าทั่วไป และยังอยู่ครบ — ด่านนี้มีอยู่เพราะ "วันที่ปลดกฎ
   ข้อหนึ่ง" คือวันที่คนเผลอปลดกฎข้ออื่นที่หน้าตาคล้ายกันไปด้วย */
{
  const fs = await import("node:fs");
  const pl = fs.readFileSync(new URL("../api/pricelist.js", import.meta.url), "utf8");
  const plCode = pl.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  t("⑨ api/pricelist.js ยังไม่แตะ PRICEBUM_PREFIX (ในคอมเมนต์มีได้ เพื่ออธิบายว่าห้ามแตะ)",
    plCode.indexOf("PRICEBUM") < 0, "");
  t("⑨ api/pricelist.js ยังลิสต์แค่ PRICEHS_PREFIX", /PRICEHS_PREFIX/.test(plCode) &&
    plCode.indexOf("bd-data-") < 0, "");
  t("⑨ api/pricelist.js ยังไม่รับพารามิเตอร์ kind", !/\bkind\b/.test(plCode), "");
  const html = fs.readFileSync(new URL("../public/pricelist.html", import.meta.url), "utf8");
  const fetches = html.match(/fetch\s*\(/g) || [];
  t("⑨ public/pricelist.html ยังเรียก fetch แค่ครั้งเดียว และเรียก /api/pricelist เท่านั้น",
    fetches.length === 1 && /fetch\s*\(\s*["']\/api\/pricelist["']/.test(html), fetches.length);
  t("⑨ public/pricelist.html ไม่มีคำว่า bum เลย", !/bum/i.test(html), "");
}

/* ───────── ⑩ feed `stock` ของบีดี — `api/ptnstock.js` ─────────────────────────
   ⚠️ ชื่อเส้นต้องระบุฝั่งทุกครั้ง (กฎข้อ 16): นี่คือสต็อกในคลัง **ของบีดี** ⛔ ไม่ใช่ของ Choice
   เหตุผลที่แยกไฟล์: กฎข้อ ① ของ `api/partner.js` ห้ามไฟล์นั้น import `@vercel/blob` หรือ
   `lib/snapshot.js` และ §③ ข้างบน **อ่านซอร์สเพื่อยืนยัน** ⇒ การอ่าน blob ต้องอยู่ไฟล์นี้ */
{
  const fs = await import("node:fs");
  const ps = await import("../api/ptnstock.js");
  const { OUT, pickRow, run } = ps;
  const src = fs.readFileSync(new URL("../api/ptnstock.js", import.meta.url), "utf8");
  const code = src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

  /* ⑩a เอื้อมไม่ถึง ไม่ใช่การกรอง — ไฟล์นี้ลิสต์ prefix เดียว และไม่รู้จัก bd-data-* เลย */
  t("⑩ api/ptnstock.js ไม่แตะ bd-data-* เลย แม้แค่อ่าน", code.indexOf("bd-data-") < 0, "");
  t("⑩ api/ptnstock.js ไม่ import newestReal / snapPut / jrnPut",
    !/newestReal|snapPut|jrnPut/.test(code), "");
  t("⑩ api/ptnstock.js ลิสต์ FORPTN_PREFIX เส้นเดียว (ไม่มี prefix อื่นในไฟล์)",
    /FORPTN_PREFIX/.test(code) &&
    (code.match(/[A-Z]+_PREFIX/g) || []).every(x => x === "FORPTN_PREFIX"),
    (code.match(/[A-Z]+_PREFIX/g) || []).join(","));
  t("⑩ ⛔ ไม่ส่ง header CORS (server-to-server เท่านั้น)",
    !/access-control-allow/i.test(code), "");
  t("⑩ การตรวจ token import มาจาก api/partner.js ไม่เขียนซ้ำ (one rulebook)",
    /from\s+["']\.\/partner\.js["']/.test(code) &&
    /tokenOk/.test(code) && !/timingSafeEqual/.test(code), "");
  /* และกฎข้อ ① ของไฟล์เดิมต้องไม่ถูกปลดไปพร้อมกัน — นี่คือจุดที่คนเผลอปลด */
  const pSrc = fs.readFileSync(new URL("../api/partner.js", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  t("⑩ และ api/partner.js ยังไม่ import @vercel/blob / lib/snapshot.js (กฎข้อ ① ไม่ถูกปลด)",
    pSrc.indexOf("@vercel/blob") < 0 && pSrc.indexOf("snapshot.js") < 0, "");

  /* ⑩b ประกอบคำตอบทีละ field — field ที่หลุดเข้าก้อนวันหลังต้องไม่ข้ามไปถึงคู่ค้า */
  t("⑩ OUT มี 11 ช่องตรงกับ FIELDS-STOCK.md", OUT.length === 11 &&
    OUT[0] === "uni_code" && OUT.indexOf("as_of_order_round") === 10, OUT.join(","));
  /* 🔒 **ล็อกแล้ว 12 ธ.ค. 69 (รอบที่ 10)** — ฝั่ง Choice ยืนยันสามชื่อนี้เป็นตัวหนังสือ และเขียน
     ตัวอ่านของเขาตามนี้แล้ว ⇒ ⛔ **ห้ามเปลี่ยนชื่อหรือความหมายอีก** (สัญญา `/v1/`: เพิ่มได้ ·
     ลบหรือเปลี่ยนความหมายไม่ได้) · ด่านนี้มีไว้เพื่อให้การเปลี่ยนชื่อเงียบ ๆ เป็นไปไม่ได้ */
  t("⑩ 🔒 สามชื่อช่องที่คู่ค้าล็อกแล้วยังอยู่ครบ ⛔ ห้ามเปลี่ยนชื่ออีก (สัญญา /v1/)",
    OUT.indexOf("available_plus_transit_pieces") >= 0 &&
    OUT.indexOf("bd_can_restock") >= 0 &&
    OUT.indexOf("bd_can_restock_reason") >= 0 &&
    OUT.indexOf("on_hand_pieces") < 0 && OUT.indexOf("orderable") < 0, OUT.join(","));
  const leak = pickRow({ uni_code: "X1", cost_per_piece: 9.5, shop_code: "777", margin: 3 });
  t("⑩ pickRow ไม่ปล่อย field นอก allow-list ออกไป (ต้นทุน/รหัสร้านหลุดไม่ได้)",
    Object.keys(leak).join(",") === OUT.join(","), Object.keys(leak).join(","));
  t("⑩ pickRow เติม null ให้ช่องที่ก้อนเก่าไม่มี (ไม่ใช่ undefined ที่หายไปจาก JSON)",
    leak.pack_size === null && leak.bd_can_restock === null, JSON.stringify(leak));

  /* ⑩c ของปลอมแทนที่เก็บข้อมูล — ขับได้ทุกกิ่ง */
  const ROW = {
    uni_code: "99990001", name: "สินค้าทดสอบ", pack_size: 12, in_warehouse: true,
    available_pieces: 36, in_transit_pieces: 0, available_plus_transit_pieces: 36,
    qty_unknown_reason: null, bd_can_restock: true, bd_can_restock_reason: null,
    as_of_order_round: "2026-12-11",
  };
  const store = (rec, opt) => {
    const o = opt || {};
    const listFn = async () => o.empty ? { blobs: [] }
      : { blobs: [{ url: "https://x/1.json", uploadedAt: "2026-12-12T01:00:00Z" }] };
    const fetchFn = async () => o.unreadable ? { ok: false }
      : { ok: true, json: async () => rec };
    return [listFn, fetchFn];
  };
  /* ⚠️ ครอบ try ไว้ เพราะด่านที่ถอดออกแล้ว **ต้องรายงาน ไม่ใช่ทำให้ชุดทดสอบตาย** —
     ถอดทั้งด่าน `cur.fail` และ try/catch พร้อมกัน โค้ดจะอ่าน `d.rows` ของ undefined
     แล้วชุดทดสอบจะหยุดกลางทาง ทำให้ด่านที่เหลือดูเหมือน "ไม่มีใครตรวจ" (บทเรียน borrow/butgt) */
  const hit = async (req, rec, opt) => {
    const res = mkRes(); const [l, g] = store(rec, opt);
    try { await run(req, res, l, g); }
    catch (e) { res.code = 500; res.body = { error: "crashed", why: String(e && e.message) }; }
    return res;
  };
  const REC = { feed: "stock", rows: [ROW], n: 1, stock_file_date: "2026-12-12",
    order_round: "2026-12-11", up: 1765000000000 };
  const keepBlob = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token-not-real";

  const m405 = await hit(auth({ method: "POST", query: {} }), REC);
  t("⑩ POST ⇒ 405 (ไม่มีเส้นไหนให้เขียนเข้ามา — กฎข้อ 19)", m405.code === 405, m405.code);
  {
    const k = process.env.PARTNER_TOKEN_IN; delete process.env.PARTNER_TOKEN_IN;
    const r = await hit(auth({}), REC);
    t("⑩ ไม่ตั้ง PARTNER_TOKEN_IN ⇒ 501 (ไม่ใช่ 401 — ไม่ใช่ความผิดคนเรียก)",
      r.code === 501 && r.body.error === "not_configured", r.code);
    process.env.PARTNER_TOKEN_IN = k;
  }
  const noTok = await hit(mkReq({}), REC);
  const badTok = await hit(mkReq({ headers: { authorization: "Bearer wrong" } }), REC);
  t("⑩ ไม่มี token / token ผิด ⇒ 401 ข้อความเดียวกัน",
    noTok.code === 401 && badTok.code === 401 &&
    JSON.stringify(noTok.body) === JSON.stringify(badTok.body), noTok.code + "/" + badTok.code);

  /* ⑩d สวิตช์เดียวคือ FEEDS — และตอนนี้ยังปิดอยู่ รอ Choice ยืนยันชื่อช่อง (กฎข้อ 21) */
  const fd = FEEDS.filter(x => x.r === "stock")[0];
  t("⑩ FEEDS มีเส้น stock และคำอธิบายระบุว่าเป็นของบีดี (กฎข้อ 16)",
    !!fd && /บีดี/.test(fd.what || ""), fd && fd.what);
  /* ⚠️ ปิดชั่วคราวเพื่อขับกิ่ง "ยังไม่เปิด" **ไม่ว่าสวิตช์จริงจะเปิดอยู่หรือไม่** — ก่อนหน้านี้
     ด่านนี้ผูกกับสวิตช์จริง ⇒ วันที่เปิดเส้นนี้ กิ่ง 503 จะไม่มีใครตรวจอีกเลย */
  {
    const wasO = fd.open; fd.open = false;
    const shut = await hit(auth({}), REC);
    t("⑩ ยังไม่เปิด ⇒ 503 พร้อมเหตุผล ⛔ ไม่ใช่ 200 พร้อม rows ว่าง",
      shut.code === 503 && shut.body.error === "feed_not_open" &&
      !("rows" in shut.body) && !!shut.body.why,
      shut.code + " " + JSON.stringify(shut.body && shut.body.error));
    fd.open = wasO;
  }
  t("⑩ ✅ สวิตช์จริงของ stock เปิดแล้ว (12 ธ.ค. 69 — Choice เคาะชื่อช่องแล้ว)",
    fd.open === true, String(fd.open));

  /* เปิดชั่วคราวเพื่อขับกิ่งข้อมูล — คืนค่าเดิมท้ายบล็อก (ห้ามให้บล็อกถัดไปเจอค่าค้าง) */
  const wasOpen = fd.open; fd.open = true;

  const first = await hit(auth({}), REC, { empty: true });
  t("⑩ ยังไม่เคยเผยแพร่ ⇒ 503 not_published_yet ⛔ ไม่ใช่ 200 rows:[]",
    first.code === 503 && first.body.error === "not_published_yet" && !("rows" in first.body),
    first.code + " " + first.body.error);
  const dead = await hit(auth({}), REC, { unreadable: true });
  t("⑩ อ่านก้อนไม่ได้ ⇒ 503 read_failed และบอกว่าข้อมูลไม่ได้หาย",
    dead.code === 503 && dead.body.error === "read_failed" && /ไม่ได้หาย/.test(dead.body.why || ""),
    dead.code + " " + dead.body.error);
  const mt = await hit(auth({}), { ...REC, rows: [] });
  t("⑩ ก้อนอ่านได้แต่ไม่มีแถว ⇒ 503 published_empty และบอกว่าไม่ได้หมายความว่าสต็อกเป็นศูนย์",
    mt.code === 503 && mt.body.error === "published_empty" && /ไม่ได้หมายความว่า/.test(mt.body.why || ""),
    mt.code + " " + mt.body.error);

  const ok = await hit(auth({}), REC);
  t("⑩ เปิดแล้วและมีข้อมูล ⇒ 200", ok.code === 200 && ok.body.ok === true, ok.code);
  t("⑩ 200 ส่ง rows ครบและผ่าน allow-list",
    ok.body.row_count === 1 && ok.body.rows.length === 1 &&
    Object.keys(ok.body.rows[0]).join(",") === OUT.join(","), JSON.stringify(ok.body.rows));
  t("⑩ บอกหน่วยว่าเป็นชิ้น และบอกว่า pack_size อยู่ต่อแถว ⛔ null ไม่ใช่ 1",
    ok.body.unit === "piece" && ok.body.unit_rules &&
    /pack_size/.test((ok.body.unit_rules||{}).note || "") && /ไม่ใช่ 1/.test((ok.body.unit_rules||{}).note || ""),
    JSON.stringify(ok.body.unit_rules));
  /* 📏 รอบ 11 — ฝั่ง Choice ทักมาตอนเขียนตัวอ่าน และเขาถูก (กฎข้อ 54) */
  t("⑩ unit เป็นข้อความค่าเดียว ⛔ ไม่ใช่ object · กฎย้ายไป unit_rules ครบ",
    typeof ok.body.unit === "string" && typeof ok.body.unit_rules === "object" &&
    ok.body.unit_rules !== null, JSON.stringify(ok.body.unit));
  t("⑩ ⛔ หน่วยไม่ซ้ำสองที่ — unit_rules ไม่มีช่อง quantity ซ้ำกับ unit",
    (ok.body.unit_rules||{}).quantity === undefined, JSON.stringify((ok.body.unit_rules||{}).quantity));
  envShape("⑩", ok.body);
  t("⑩ บอกว่าเป็นคลังขายเท่านั้น (01-Sound) ⛔ ไม่รวมคลังของแถม/ของเสีย",
    ok.body.warehouse === "01-Sound" && /Free/.test(ok.body.warehouse_note || "") &&
    /Damaged|ของเสีย/.test(ok.body.warehouse_note || ""), ok.body.warehouse_note);
  /* 🔑 ซองของ feed ต้องมีรูปเดียวทั้งสองฝั่ง — **ข้อความวันที่หรือ null ⛔ ไม่ใช่ object**
     (ฝั่ง Choice ทักมา 12 ธ.ค. 69 ว่าตัวอ่านเขาจะพังถ้าเป็น object และเขาถูก) */
  t("⑩ complete_through เป็นข้อความวันที่ค่าเดียว = วันของไฟล์สต็อก",
    ok.body.complete_through === "2026-12-12", JSON.stringify(ok.body.complete_through));
  t("⑩ ⛔ complete_through ห้ามเป็น object (ตัวอ่านของคู่ค้าจะพัง)",
    typeof ok.body.complete_through === "string", typeof ok.body.complete_through);
  t("⑩ รอบใบสั่งซื้ออยู่ในช่องชื่อตรงตัวของตัวเอง ไม่หายไป",
    ok.body.order_round_date === "2026-12-11", JSON.stringify(ok.body.order_round_date));
  t("⑩ complete_through_note เตือนว่าสองวันมาจากคนละไฟล์ และชี้ไปที่ order_round_date",
    /คนละไฟล์/.test(ok.body.complete_through_note || "") &&
    /order_round_date/.test(ok.body.complete_through_note || ""), ok.body.complete_through_note);
  /* 🔑 สามข้อที่ฝั่ง Choice ขอให้ยืนยัน และต้องอยู่ในคำตอบให้ **เครื่อง** อ่าน ไม่ใช่แค่ในเอกสาร */
  t("⑩ ประกาศว่า 'ซื้อได้ตอนนี้ไหม' = available_pieces > 0 ⛔ ไม่ใช่ bd_can_restock",
    /available_pieces > 0/.test((ok.body.unit_rules||{}).buy_now_rule || "") &&
    /bd_can_restock/.test((ok.body.unit_rules||{}).buy_now_rule || ""), (ok.body.unit_rules||{}).buy_now_rule);
  t("⑩ ประกาศกฎผลบวกของ available_plus_transit_pieces",
    /available_pieces \+ in_transit_pieces/.test((ok.body.unit_rules||{}).sum_rule || ""),
    (ok.body.unit_rules||{}).sum_rule);
  t("⑩ ประกาศขอบเขต: รหัสที่ไม่อยู่ใน feed = บีดีไม่ได้ขาย ⛔ ไม่ใช่ของหมด/ตกหล่น",
    !!ok.body.scope && /ไม่ใช่ของหมด/.test(ok.body.scope_note || "") &&
    /ตกหล่น/.test(ok.body.scope_note || ""), ok.body.scope_note);
  /* 🔤 ก้อนที่เผยแพร่ไว้ **ก่อน** เปลี่ยนชื่อ (12 ธ.ค. 69) ยังต้องอ่านออกครบ —
     ไม่งั้นวันที่เปิดเส้นนี้ คู่ค้าจะได้ null ทุกแถวและอ่านว่า "บีดีไม่รู้อะไรเลย" */
  {
    const oldRec = { feed: "stock", n: 1, stock_file_date: "2026-12-12",
      order_round: "2026-12-11", up: 1765000000000,
      rows: [{ uni_code: "99990001", name: "สินค้าทดสอบ", pack_size: 12, in_warehouse: true,
        available_pieces: 36, in_transit_pieces: 24, on_hand_pieces: 60,
        orderable: false, orderable_reason: "not_open_this_round",
        as_of_order_round: "2026-12-11" }] };
    const o = await hit(auth({}), oldRec);
    const r = (o.body.rows || [])[0] || {};
    t("⑩ 🔤 ก้อนเก่าที่ใช้ชื่อช่องเดิม ⇒ อ่านออกครบและส่งออกด้วยชื่อใหม่",
      r.bd_can_restock === false && r.bd_can_restock_reason === "not_open_this_round" &&
      r.available_plus_transit_pieces === 60, JSON.stringify(r));
    t("⑩ 🔤 และชื่อเก่าไม่หลุดออกไปในคำตอบ (allow-list มีแต่ชื่อใหม่)",
      !("orderable" in r) && !("on_hand_pieces" in r), Object.keys(r).join(","));
  }
  t("⑩ as_of เป็นเวลาศูนย์ (+07:00) ไม่ใช่ UTC", /\+07:00$/.test(ok.body.as_of || ""), ok.body.as_of);
  t("⑩ ตอบ Cache-Control: no-store", /no-store/.test(ok.hdr["cache-control"] || ""),
    ok.hdr["cache-control"]);
  t("⑩ ⛔ ไม่มีช่องต้องห้ามของลูกค้ารายอื่นหรือพนักงานหลุดไปในคำตอบ",
    NEVER_SEND.every(k => JSON.stringify(ok.body).indexOf('"' + k + '"') < 0), "");
  /* listFn ที่โยน error (CDN สะดุด) ต้องเป็น 503 ไม่ใช่ 500 เปล่า ๆ */
  {
    const res = mkRes();
    try {
      await run(auth({}), res, async () => { throw new Error("cdn down"); }, async () => ({ ok: true }));
    } catch (e) { res.code = 500; res.body = { error: "crashed" }; }   /* รายงาน ไม่ใช่ตาย */
    t("⑩ listFn โยน error ⇒ 503 read_failed (ไม่ใช่ 500 หรือ 200)",
      res.code === 503 && res.body.error === "read_failed", res.code + " " + res.body.error);
  }

  fd.open = wasOpen;
  if (keepBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
  else process.env.BLOB_READ_WRITE_TOKEN = keepBlob;

  /* ⑩e vercel.json — เส้น stock ต้องอยู่ **ก่อน** เส้นรวม เพราะ match ตัวแรกชนะ */
  const vj = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const rw = vj.rewrites || [];
  const iS = rw.findIndex(x => x.source === "/api/partner/v1/stock");
  const iG = rw.findIndex(x => x.source === "/api/partner/v1/:r");
  t("⑩ vercel.json มี rewrite /api/partner/v1/stock → /api/ptnstock",
    iS >= 0 && rw[iS].destination === "/api/ptnstock", JSON.stringify(rw[iS]));
  t("⑩ และอยู่ก่อนเส้นรวม /api/partner/v1/:r (match ตัวแรกชนะ)", iS >= 0 && iG >= 0 && iS < iG,
    iS + "<" + iG);
  t("⑩ ⛔ vercel.json ยังไม่มี builds/routes", !vj.builds && !vj.routes, Object.keys(vj).join(","));
  /* เรียก ?r=stock ตรง ๆ (ข้าม rewrite) ต้องไม่ตอบ "ยังไม่เปิด" ผิด ๆ */
  const wp = await call(auth({ query: { r: "stock" } }));
  t("⑩ เรียก api/partner?r=stock ตรง ๆ ⇒ บอกว่าเรียกผิดเส้นทาง ไม่ใช่ตอบแทนกันเอง",
    wp.body && wp.body.error === "wrong_path" && /v1\/stock/.test(JSON.stringify(wp.body)),
    wp.code + " " + JSON.stringify(wp.body && wp.body.error));
  /* ⚠️ อ่านจาก `feeds` **ไม่ใช่ `rows`** — เขียน `rows` ผิดครั้งแรก แล้ว `[].every()` คืน true
     ⇒ ด่านผ่านโดยไม่ได้ตรวจอะไรเลย (บทเรียนเดิม: ด่านที่ "ผ่านตอนถอดกฎออก" คือด่านที่พัง) */
  const feeds = metaBody().feeds || [];
  t("⑩ meta ประกาศ path ของทุกเส้น เพื่อให้คู่ค้าไม่ต้องเดา URL",
    feeds.length === FEEDS.length &&
    feeds.every(r => typeof r.path === "string" && r.path.indexOf("/v1/") > 0),
    JSON.stringify(feeds.map(r => r.path)));
  t("⑩ และ path ของ stock ชี้ไปไฟล์ของมันเอง ไม่ใช่ประตูรวม",
    (feeds.filter(r => r.r === "stock")[0] || {}).path === "/api/partner/v1/stock",
    JSON.stringify(feeds.filter(r => r.r === "stock")));
}

/* ───────── ⑪ ตัวเผยแพร่ `api/ptnpub.js` — แอดมินเท่านั้น และว่าง = ปฏิเสธ ───────── */
{
  const fs = await import("node:fs");
  process.env.AUTH_SECRET = "test-secret-for-partner-only";
  const { sign, expiry } = await import("../lib/auth.js");
  const pub = await import("../api/ptnpub.js");
  const { cleanRow, REASONS, KEEP, ROWMAX, run } = pub;
  const code = fs.readFileSync(new URL("../api/ptnpub.js", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  t("⑪ api/ptnpub.js ไม่แตะ bd-data-* เลย", code.indexOf("bd-data-") < 0 &&
    !/newestReal|snapPut/.test(code), "");

  const tk = (role, name) => sign({ u: name || role, role, name: name || role, exp: expiry() });
  const io = () => {
    const st = { puts: [], dels: [], blobs: [] };
    return [st, {
      put: async (k) => { st.puts.push(k); return { url: "https://x/" + st.puts.length }; },
      list: async () => ({ blobs: st.blobs }),
      del: async (u) => { st.dels.push(u); },
    }];
  };
  const post = async (body, token) => {
    const res = mkRes(); const [st, i] = io();
    await run(mkReq({ method: "POST", body,
      headers: token ? { authorization: "Bearer " + token } : {} }), res, i);
    return [res, st];
  };
  const ROW = { uni_code: "99990001", name: "สินค้าทดสอบ", pack_size: 12, in_warehouse: true,
    available_pieces: 36, in_transit_pieces: 0, available_plus_transit_pieces: 36, bd_can_restock: true,
    as_of_order_round: "2026-12-11" };
  const keepBlob = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token-not-real";

  {
    const res = mkRes(); const [, i] = io();
    await run(mkReq({ method: "GET", headers: { authorization: "Bearer " + tk("manager") } }), res, i);
    t("⑪ GET ⇒ 405 (เส้นนี้เขียนเท่านั้น)", res.code === 405, res.code);
  }
  const [anon] = await post({ rows: [ROW] });
  t("⑪ ไม่มี token ⇒ 401", anon.code === 401, anon.code);
  const [rep] = await post({ rows: [ROW] }, sign({ u: "209611", role: "sales", name: "CT11", exp: expiry() }));
  t("⑪ บัญชีเซลล์ ⇒ 403 และข้อความไม่เล่าโครงสร้างสิทธิ์ (กฎ 'ดูอย่างเดียว')",
    rep.code === 403 && /บัญชีนี้/.test(rep.body.error || "") &&
    !/manager|ผู้จัดการ/.test(rep.body.error || ""), rep.code + " " + rep.body.error);
  const [sup] = await post({ rows: [ROW] }, sign({ u: "sup", role: "sup", name: "ซุป", exp: expiry() }));
  t("⑪ บัญชีซุป ⇒ 403 (ไม่ใช่ role manager)", sup.code === 403, sup.code);
  const [adm, admSt] = await post({ rows: [ROW] }, tk("manager", "แอดมิน 2"));
  t("⑪ แอดมิน (role manager) เผยแพร่ได้ — ไม่ใช่เจ้าของคนเดียว (กฎ 🧑)",
    adm.code === 0 && adm.body.ok === true && adm.body.n === 1, adm.code + " " + JSON.stringify(adm.body));
  t("⑪ เขียนลง prefix ของตัวเองเท่านั้น (bd-forptn-)",
    admSt.puts.length === 1 && admSt.puts[0].indexOf("bd-forptn-") === 0, admSt.puts.join(","));

  const [bad400] = await post({ nope: 1 }, tk("manager"));
  t("⑪ ไม่มี rows ⇒ 400", bad400.code === 400, bad400.code);
  const [big] = await post({ rows: new Array(ROWMAX + 1).fill(ROW) }, tk("manager"));
  t("⑪ แถวเกิน ROWMAX ⇒ 413 (กันตัวสร้าง payload เพี้ยน)", big.code === 413, big.code);
  const [empt, emptSt] = await post({ rows: [] }, tk("manager"));
  t("⑪ rows ว่าง ⇒ 409 และ ⛔ ไม่เขียนทับของเดิม",
    empt.code === 409 && /ไม่เขียนทับ/.test(empt.body.error || "") && emptSt.puts.length === 0,
    empt.code + " puts=" + emptSt.puts.length);
  const [junk, junkSt] = await post({ rows: [{ name: "ไม่มีรหัส" }, { uni_code: "" }] }, tk("manager"));
  t("⑪ แถวที่ไม่มีรหัสสินค้าถูกตัด และถ้าเหลือ 0 แถว ⇒ 409 ไม่เขียน",
    junk.code === 409 && junkSt.puts.length === 0, junk.code + " puts=" + junkSt.puts.length);

  /* ⑪ หมุนสำเนาเหลือ KEEP ใบ */
  {
    const res = mkRes(); const [st, i] = io();
    st.blobs = [1, 2, 3, 4, 5, 6].map(n => ({ url: "https://x/old" + n,
      uploadedAt: "2026-12-0" + n + "T00:00:00Z" }));
    await run(mkReq({ method: "POST", body: { rows: [ROW] },
      headers: { authorization: "Bearer " + tk("manager") } }), res, i);
    t("⑪ หมุนสำเนาเหลือ KEEP (" + KEEP + ") ใบ — ลบใบเก่าสุดก่อน",
      st.dels.length === 6 - KEEP && st.dels[0] === "https://x/old2", st.dels.join(","));
  }

  /* ⑪ cleanRow — allow-list, null ≠ 0, ติดลบผ่านได้, bd_can_restock สามสถานะ */
  const c = cleanRow({ uni_code: "99990002", name: "ทดสอบ", pack_size: 12,
    cost_per_piece: 9.5, margin: 3, shop_code: "777", available_pieces: 24,
    bd_can_restock: false, bd_can_restock_reason: "out_of_stock_this_round" });
  t("⑪ cleanRow ไม่ปล่อยช่องนอก allow-list (ต้นทุน/มาร์จิ้น/รหัสร้าน)",
    !("cost_per_piece" in c) && !("margin" in c) && !("shop_code" in c), Object.keys(c).join(","));
  t("⑪ cleanRow: ไม่มีรหัสสินค้า ⇒ null (แถวไร้ความหมาย)",
    cleanRow({ name: "x" }) === null && cleanRow(null) === null, "");
  const noPs = cleanRow({ uni_code: "A", pack_size: null, available_pieces: 36,
    in_transit_pieces: 12, available_plus_transit_pieces: 48 });
  t("⑪ ④ ขนาดบรรจุไม่รู้ ⇒ จำนวนเป็น null ทั้งสามช่อง + บอกเหตุผล ⛔ ไม่ใช่ 0",
    noPs.pack_size === null && noPs.available_pieces === null &&
    noPs.in_transit_pieces === null && noPs.available_plus_transit_pieces === null &&
    noPs.qty_unknown_reason === "pack_size_unknown", JSON.stringify(noPs));
  const zeroPs = cleanRow({ uni_code: "A", pack_size: 0, available_pieces: 36 });
  t("⑪ pack_size 0 อ่านเป็น 'ไม่รู้' ไม่ใช่ลังละ 0 ชิ้น",
    zeroPs.pack_size === null && zeroPs.available_pieces === null, JSON.stringify(zeroPs));
  const neg = cleanRow({ uni_code: "A", pack_size: 12, available_pieces: -46,
    in_transit_pieces: 0, available_plus_transit_pieces: -46 });
  t("⑪ ⑤ ⛔ ห้าม clamp ยอดติดลบเป็น 0 (ไฟล์สต็อกเขียน '- 46/12' จริง)",
    neg.available_pieces === -46 && neg.available_plus_transit_pieces === -46, JSON.stringify(neg));
  const z = cleanRow({ uni_code: "A", pack_size: 12, available_pieces: 0,
    in_transit_pieces: 0, available_plus_transit_pieces: 0, in_warehouse: true });
  t("⑪ 0 จริง ๆ ยังเป็น 0 (ไม่ถูกเปลี่ยนเป็น null) — 0 กับ null คนละข้อเท็จจริง",
    z.available_pieces === 0 && z.in_warehouse === true, JSON.stringify(z));
  t("⑪ bd_can_restock เก็บสามสถานะ true/false/null ไม่ยุบเป็นสอง",
    cleanRow({ uni_code: "A", pack_size: 1, bd_can_restock: true }).bd_can_restock === true &&
    cleanRow({ uni_code: "A", pack_size: 1, bd_can_restock: false }).bd_can_restock === false &&
    cleanRow({ uni_code: "A", pack_size: 1 }).bd_can_restock === null &&
    cleanRow({ uni_code: "A", pack_size: 1, bd_can_restock: "yes" }).bd_can_restock === null, "");
  t("⑪ in_warehouse ไม่ใช่ true ⇒ false (มีแถวในคลังไหม เป็นคำถามสองทาง)",
    cleanRow({ uni_code: "A", pack_size: 1 }).in_warehouse === false, "");
  t("⑪ REASONS แยก not_in_order_round กับ no_order_round_uploaded เป็นสองค่า ⛔ ห้ามยุบ",
    REASONS.indexOf("not_in_order_round") >= 0 && REASONS.indexOf("no_order_round_uploaded") >= 0 &&
    REASONS.length === 5, REASONS.join(","));
  const un = cleanRow({ uni_code: "A", pack_size: 1, bd_can_restock: false,
    bd_can_restock_reason: "something_new_from_poWhy" });
  t("⑪ เหตุผลที่ยังไม่รู้จัก **เก็บไว้ตามเดิม** ไม่ยัดเข้าค่าที่ใกล้เคียง (กฎ poClosedKind)",
    un.bd_can_restock_reason === "something_new_from_poWhy", un.bd_can_restock_reason);
  const [uk] = await post({ rows: [{ uni_code: "A", pack_size: 1, bd_can_restock_reason: "weird_one" }] },
    tk("manager"));
  t("⑪ และนับไว้รายงาน ไม่ทิ้งเงียบ ๆ", uk.body.unknown_reasons === 1,
    JSON.stringify(uk.body));

  /* ⑪ 🔤 เปลี่ยนชื่อช่อง 3 ชื่อ 12 ธ.ค. 69 — ด่านที่สำคัญที่สุดคือ **แท็บแอดมินที่เปิดค้างไว้
     ก่อน deploy ยังส่งชื่อเก่าขึ้นมา** ถ้าไม่รับ payload ทั้งก้อนจะเป็น null ทุกแถวเงียบ ๆ
     (เคส "แท็บเก่าที่ไม่รู้จักช่องใหม่ ต้องไม่ลบของที่มีอยู่" ที่โปรเจกต์นี้ย้ำที่สุด) */
  const oldTab = cleanRow({ uni_code: "A", pack_size: 12, in_warehouse: true,
    available_pieces: 36, in_transit_pieces: 24,
    on_hand_pieces: 60, orderable: false, orderable_reason: "not_open_this_round" });
  t("⑪ 🔤 แท็บเก่าส่งชื่อเดิมมา ⇒ ยังอ่านได้ครบ ⛔ ไม่กลายเป็น null ทั้งก้อน",
    oldTab.bd_can_restock === false &&
    oldTab.bd_can_restock_reason === "not_open_this_round" &&
    oldTab.available_plus_transit_pieces === 60, JSON.stringify(oldTab));
  t("⑪ 🔤 ชื่อใหม่ชนะชื่อเก่าเมื่อส่งมาทั้งคู่ (แท็บครึ่ง ๆ กลาง ๆ)",
    cleanRow({ uni_code: "A", pack_size: 1, bd_can_restock: true, orderable: false })
      .bd_can_restock === true, "");
  t("⑪ 🔤 ส่ง bd_can_restock: null มาอย่างถูกต้อง ต้องไม่ถอยไปอ่านชื่อเก่า",
    cleanRow({ uni_code: "A", pack_size: 1, bd_can_restock: null, orderable: true })
      .bd_can_restock === null, "");
  t("⑪ 🔤 ชื่อเก่าไม่หลุดออกไปในก้อนที่เขียน (allow-list มีแต่ชื่อใหม่)",
    !("orderable" in oldTab) && !("on_hand_pieces" in oldTab) &&
    !("orderable_reason" in oldTab), Object.keys(oldTab).join(","));
  /* 🔢 ข้อที่ฝั่ง Choice ขอให้ยืนยัน: ผลบวกต้องตรงเสมอ — บังคับที่เซิร์ฟเวอร์ ไม่เชื่อไคลเอนต์ */
  const sumBad = cleanRow({ uni_code: "A", pack_size: 12, available_pieces: 36,
    in_transit_pieces: 24, available_plus_transit_pieces: 999 });
  t("⑪ 🔢 ไคลเอนต์ส่งผลบวกเพี้ยนมา ⇒ เซิร์ฟเวอร์แก้ให้ตรงผลบวก (ชื่อช่องประกาศไว้เอง)",
    sumBad.available_plus_transit_pieces === 60, JSON.stringify(sumBad));
  const sumNeg = cleanRow({ uni_code: "A", pack_size: 12, available_pieces: -564,
    in_transit_pieces: 12 });
  t("⑪ 🔢 ผลบวกติดลบได้ ⛔ ไม่ clamp (−564 + 12 = −552)",
    sumNeg.available_plus_transit_pieces === -552, JSON.stringify(sumNeg));
  const sumNull = cleanRow({ uni_code: "A", pack_size: 12, available_pieces: 36,
    in_transit_pieces: null });
  t("⑪ 🔢 ข้างใดข้างหนึ่งไม่รู้ ⇒ ผลบวกเป็น null ⛔ ไม่ใช่ 36 (ไม่รู้ ≠ ศูนย์)",
    sumNull.available_plus_transit_pieces === null, JSON.stringify(sumNull));

  if (keepBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
  else process.env.BLOB_READ_WRITE_TOKEN = keepBlob;
}

/* ───────── ⑫ ตัวเผยแพร่ feed `sales` — การกรองด้วย HC_OUTLETS คือด่านความปลอดภัย ─────
   เจ้าของสั่ง 12 ธ.ค. 69: *"ไฟล์สต็อค เริ่มขั้น sales"*
   ⚠️ ด่านที่สำคัญที่สุดของบล็อกนี้คือ **ยอดของร้านอื่นต้องไม่เคยถูกเขียนลงก้อนเลย** — ถ้าให้
      ไคลเอนต์กรอง ไคลเอนต์ที่ถูกแก้ไขจะเผยแพร่ยอดของลูกค้ารายอื่นได้ทันที (กฎ NEVER_SEND) */
{
  const fs = await import("node:fs");
  process.env.AUTH_SECRET = "test-secret-for-partner-only";
  const { sign, expiry } = await import("../lib/auth.js");
  const pub = await import("../api/ptnpub.js");
  const { run, salesGroup, salesMerge, salesOldMonths, hcSet, hcCount, SROWMAX, SKEEP } = pub;

  const tk = (role, name) => sign({ u: name || role, role, name: name || role, exp: expiry() });
  /* ของปลอมแทนที่เก็บข้อมูล — **ต้องรู้จัก prefix** เพราะกิ่ง sales อ่านก้อนเดือนด้วย
     `newestUnder(FORSAL_PREFIX + ym + "-")` ⇒ ลิสต์ที่ไม่กรอง prefix จะหยิบเดือนอื่นมาตอบ */
  const io = (recs, opt) => {
    const o = opt || {};
    const st = { puts: [], dels: [], bodies: [] };
    const blobs = Object.keys(recs || {}).map(ym => ({
      pathname: "bd-forsal-" + ym + "-1765000000000-aa.json",
      url: "https://x/" + ym + ".json", uploadedAt: "2026-12-1" + (1 + (+ym.slice(5) % 8)) + "T00:00:00Z",
    })).concat(o.extra || []);
    return [st, {
      put: async (k, b) => { st.puts.push(k); st.bodies.push(JSON.parse(b)); return { url: "https://x/new" + st.puts.length }; },
      list: async (q) => ({ blobs: blobs.filter(b => b.pathname.indexOf((q && q.prefix) || "") === 0) }),
      del: async (u) => { st.dels.push(u); },
      fetch: async (u) => {
        if (o.unreadable) return { ok: false };
        const ym = String(u).replace("https://x/", "").replace(".json", "");
        /* ก้อนที่มีอยู่จริงแต่ไม่ได้ตั้งเนื้อหาไว้ ⇒ คืนเรคอร์ดว่างที่ "อ่านได้"
           ⚠️ ถ้าคืน undefined `newestUnder` จะตอบ `{fail:true}` แล้วกิ่งหมุนสำเนาจะไม่ถูกขับเลย */
        return { ok: true, json: async () => (recs || {})[ym] ||
          { feed: "sales", ym: "2026-12", days: {}, prod: {} } };
      },
    }];
  };
  const post = async (body, token, recs, opt) => {
    const res = mkRes(); const [st, i] = io(recs, opt);
    try {
      await run(mkReq({ method: "POST", body,
        headers: token ? { authorization: "Bearer " + token } : {} }), res, i);
    } catch (e) { res.code = 500; res.body = { error: "crashed", why: String(e && e.message) }; }
    return [res, st];
  };

  const keepBlob = process.env.BLOB_READ_WRITE_TOKEN;
  const keepHc = process.env.HC_OUTLETS;
  process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token-not-real";
  /* ⛔ รหัสสมมติทั้งหมด — รีโปนี้เป็น public และรหัสร้านจริงคือข้อมูลลูกค้า */
  process.env.HC_OUTLETS = "9000001,9000002";

  const BODY = () => ({
    feed: "sales", file: "Sales_01-02122026.xlsx",
    days: ["2026-12-01", "2026-12-02"], gift_known: true, ret_split: true,
    /* แถว = [วัน, ร้าน, รหัส, ชิ้น, แถม, บาท, คืน(ชิ้น), คืน(บาท)] */
    rows: [
      ["2026-12-01", "9000001", "99990001", 24, 2, 1200, 0, 0],
      ["2026-12-01", "9000002", "99990001", 12, 0, 600, 0, 0],
      ["2026-12-01", "9000001", "99990002", 6, 0, 300, 0, 0],
      /* 🔻 ใบคืนของล้วน — ไม่มีแถวขายของรหัสนี้เลย (90 จาก 91 แถวในไฟล์จริงเป็นแบบนี้) */
      ["2026-12-01", "9000001", "99990004", 0, 0, 0, -6, -53.84],
      /* ⛔ ร้านของลูกค้ารายอื่น — ต้องไม่เคยถูกเขียนลงก้อน */
      ["2026-12-01", "8888888", "99990001", 999, 99, 99999, 0, 0],
      ["2026-12-02", "8888888", "99990003", 500, 0, 5000, 0, 0],
    ],
    prod: { "99990001": ["สินค้าทดสอบ ก", 12, "master"], "99990002": ["สินค้าทดสอบ ข", 6, "file"],
      "99990003": ["ของร้านอื่น", 24, "master"], "99990004": ["สินค้าทดสอบ ค", 6, "master"] },
  });

  const [anon] = await post(BODY());
  t("⑫ ไม่มี token ⇒ 401", anon.code === 401, anon.code);
  const [rep] = await post(BODY(), sign({ u: "209611", role: "sales", name: "CT11", exp: expiry() }));
  t("⑫ บัญชีเซลล์ ⇒ 403 และข้อความไม่เล่าโครงสร้างสิทธิ์", rep.code === 403 &&
    !/manager|ผู้จัดการ/.test(rep.body.error || ""), rep.code + " " + rep.body.error);

  const [ok1, st1] = await post(BODY(), tk("manager", "แอดมิน 2"));
  t("⑫ แอดมิน (role manager) เผยแพร่ได้", ok1.code === 0 && ok1.body.ok === true,
    ok1.code + " " + JSON.stringify(ok1.body && ok1.body.error));
  t("⑫ เขียนลง prefix ของตัวเอง (bd-forsal-) ⛔ ไม่ใช่ bd-forptn- ของเส้นสต็อก",
    st1.puts.length === 1 && st1.puts[0].indexOf("bd-forsal-2026-12-") === 0, st1.puts.join(","));
  /* ⚠️ ใส่ก้อนเปล่าแทนเมื่อไม่มี — ด่านที่ถอดออกต้อง **รายงาน** ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง
     (บทเรียน borrow/butgt: ถอด dispatch ของ feed:sales ออก payload จะไปเข้ากิ่งสต็อกแล้วได้ 409
     ⇒ `bodies[0]` เป็น undefined ⇒ ถ้าไม่กัน ด่านที่เหลือจะดูเหมือน "ไม่มีใครตรวจ") */
  const REC1 = st1.bodies[0] || { days: {}, prod: {} };
  const D1 = REC1.days["2026-12-01"] || { p: {}, sh: -1 };
  const P1 = D1.p["99990001"] || [];
  /* 🔒 ด่านสำคัญที่สุด */
  t("⑫ 🔒 ยอดของร้านที่ไม่ใช่ของ H&C **ไม่เคยถูกเขียนลงก้อนเลย**",
    JSON.stringify(REC1).indexOf("8888888") < 0 && JSON.stringify(REC1).indexOf("99990003") < 0,
    JSON.stringify(REC1).slice(0, 200));
  t("⑫ 🔒 และ **ไม่มีรหัสร้านของ H&C อยู่ในก้อนด้วย** (ก้อนเป็น access:public)",
    JSON.stringify(REC1).indexOf("9000001") < 0 && JSON.stringify(REC1).indexOf("9000002") < 0, "");
  t("⑫ รวมยอดต่อ (วัน·รหัส) — 24+12 = 36 ชิ้น · เงิน 1,200+600 = 1,800",
    P1[0] === 36 && P1[2] === 1800, JSON.stringify(P1));
  t("⑫ ของแถมอยู่ช่องของตัวเอง ⛔ ไม่บวกเข้ากับจำนวนขายหรือยอดเงิน",
    P1[1] === 2, JSON.stringify(P1));
  t("⑫ นับจำนวนร้านของ H&C ที่ซื้อในวันนั้น (เป็นจำนวน ไม่ใช่รายชื่อ)",
    D1.sh === 2, JSON.stringify(D1.sh));
  /* ④ กฎข้อ 23 ที่บีดีขอจากฝั่ง Choice เอง — ใช้กับตัวเองด้วย */
  t("⑫ ④ วันที่ H&C ไม่ได้ซื้ออะไรเลย ⇒ **มีเรคอร์ด p ว่าง** = 0 จริง ⛔ ไม่ใช่ 'ไม่มีข้อมูล'",
    !!REC1.days["2026-12-02"] && Object.keys(REC1.days["2026-12-02"].p || {}).length === 0,
    JSON.stringify(REC1.days["2026-12-02"]));
  t("⑫ และวันที่ไฟล์ไม่ได้ครอบ ไม่มีเรคอร์ดเลย (ไม่ได้เสกวันขึ้นมา)",
    !REC1.days["2026-12-03"], Object.keys(REC1.days).join(","));
  const Q1 = (REC1.prod || {})["99990001"] || [], Q2 = (REC1.prod || {})["99990002"] || [];
  t("⑫ ⑤ ชื่อ/ขนาดบรรจุต่อรหัส ประกอบใหม่จาก allow-list และเก็บที่มาของขนาดบรรจุ",
    Q1[1] === 12 && Q1[2] === "master" && Q2[2] === "file", JSON.stringify(REC1.prod));
  t("⑫ ⑤ และรหัสของร้านอื่นไม่ติดเข้ามาใน prod ด้วย",
    !(REC1.prod || {})["99990003"] && Object.keys(REC1.prod || {}).length > 0,
    Object.keys(REC1.prod || {}).join(","));
  t("⑫ รายงานว่าตัดยอดของร้านอื่นออกไปกี่แถว (ไม่ทิ้งเงียบ ๆ)",
    ok1.body.skipped === 2 && ok1.body.shops_configured === 2,
    JSON.stringify({ skipped: ok1.body.skipped, cfg: ok1.body.shops_configured }));
  /* 🔻 ใบคืนของ — กองที่สาม (เจอตอนวัดไฟล์ยอดขายจริงใบแรก 12 ธ.ค. 69) */
  const R1 = D1.p["99990004"] || [];
  t("⑫ 🔻 ใบคืนของอยู่สองช่องท้าย ⛔ ไม่หักออกจากจำนวนขายหรือยอดเงิน",
    R1[0] === 0 && R1[2] === 0 && R1[4] === -6 && R1[5] === -53.84, JSON.stringify(R1));
  t("⑫ 🔻 แถวที่เป็นใบคืนของล้วน **ไม่ถูกตัดหาย** (90 จาก 91 แถวในไฟล์จริงเป็นแบบนี้)",
    !!D1.p["99990004"], Object.keys(D1.p || {}).join(","));
  t("⑫ 🔻 เครื่องหมายส่งตามที่ไฟล์ระบุ ⛔ ไม่แปลงเป็นค่าสัมบูรณ์ (19 แถวในไฟล์จริงเป็นบวก)",
    R1[4] < 0 && R1[5] < 0, JSON.stringify(R1));
  t("⑫ 🔻 แถวที่ขายปกติ ⇒ ยอดคืนเป็น 0 ไม่ใช่ null (ก้อนนี้แยกใบคืนของแล้ว)",
    P1[4] === 0 && P1[5] === 0, JSON.stringify(P1));
  t("⑫ 🔻 เรคอร์ดวันพกธงว่าแยกใบคืนของแล้ว (ประตูคู่ค้าอ่านธงนี้)", D1.rs === true, D1.rs);
  {
    /* 🔻 แท็บเก่าก่อน deploy ส่งแถว 6 ช่องและไม่มีธง ⇒ **ไม่รู้** ⛔ ไม่ใช่ 0
       (ไม่ใช่แค่ "ไม่รู้ว่าคืนเท่าไหร่" แต่ตัวเลขนั้นรวมใบคืนของอยู่ ⇒ ต้องรายงานต่างกัน) */
    const b = BODY(); delete b.ret_split;
    b.rows = [["2026-12-01", "9000001", "99990001", 24, 2, 1200]];
    const [r, st] = await post(b, tk("manager"));
    const rec = st.bodies[0] || { days: {} }, dd = rec.days["2026-12-01"] || { p: {} };
    const a = dd.p["99990001"] || [];
    t("⑫ 🔻 แท็บเก่า (แถว 6 ช่อง ไม่มีธง) ⇒ ยังรับได้ และยอดขายยังถูก",
      r.code === 0 && a[0] === 24 && a[2] === 1200, r.code + " " + JSON.stringify(a));
    t("⑫ 🔻 และยอดคืนเป็น null ⛔ ไม่ใช่ 0 (ไม่รู้ ≠ ศูนย์) · ธงของวันเป็นเท็จ",
      a[4] === null && a[5] === null && dd.rs === false,
      JSON.stringify({ a4: a[4], a5: a[5], rs: dd.rs }));
  }

  /* ⛔ ไม่มี env = ปฏิเสธ และ **ไม่เขียนอะไรเลย** — ถ้าปล่อยผ่าน ก้อนจะเป็นยอดของทุกร้าน */
  {
    delete process.env.HC_OUTLETS;
    const [r, st] = await post(BODY(), tk("manager"));
    t("⑫ ⛔ ไม่ตั้ง HC_OUTLETS ⇒ 501 และ **ไม่เขียนอะไรลงที่เก็บข้อมูลเลย**",
      r.code === 501 && r.body.error === "not_configured" && st.puts.length === 0,
      r.code + " puts=" + st.puts.length);
    process.env.HC_OUTLETS = "9000001,9000002";
  }
  {
    const b = BODY(); delete b.days;
    const [r, st] = await post(b, tk("manager"));
    t("⑫ ไม่ส่ง days ⇒ 400 (ไม่มี days วันที่ซื้อ 0 จะอ่านว่าไม่มีข้อมูล) และไม่เขียน",
      r.code === 400 && st.puts.length === 0, r.code + " puts=" + st.puts.length);
  }
  {
    const b = BODY(); b.rows = new Array(SROWMAX + 1).fill(["2026-12-01", "9000001", "A", 1, 0, 1]);
    const [r, st] = await post(b, tk("manager"));
    t("⑫ แถวเกิน SROWMAX ⇒ 413 และไม่เขียน", r.code === 413 && st.puts.length === 0, r.code);
  }
  /* ③ ไฟล์ไม่มีช่องของแถม ⇒ null ⛔ ไม่ใช่ 0 */
  {
    const b = BODY(); b.gift_known = false;
    const [, st] = await post(b, tk("manager"));
    const r = st.bodies[0] || { days: {}, prod: {} };
    const d = r.days["2026-12-01"] || { p: {}, gk: null };
    t("⑫ ③ ไฟล์ไม่มีช่องของแถม ⇒ เก็บเป็น null ⛔ ไม่ใช่ 0 (ไม่รู้ ≠ ศูนย์)",
      (d.p["99990001"] || [])[1] === null && d.gk === false,
      JSON.stringify(d.p["99990001"]));
  }
  /* ขนาดบรรจุต้องเป็นจำนวนเต็มบวก — 0 / เศษ / ลบ อ่านว่า "ไม่รู้" ⛔ ไม่ใช่ 1 */
  {
    const b = BODY();
    b.prod = { "99990001": ["ก", 0, "master"], "99990002": ["ข", 6.5, "file"] };
    const [, st] = await post(b, tk("manager"));
    const r = st.bodies[0] || { days: {}, prod: {} };
    const q1 = (r.prod || {})["99990001"] || [], q2 = (r.prod || {})["99990002"] || [];
    t("⑫ ขนาดบรรจุ 0 / เศษ ⇒ null ⛔ ไม่ใช่ 0 และไม่ใช่ 1 (จำนวนชิ้นยังถูกเสมอ)",
      q1[1] === null && q2[1] === null, JSON.stringify(r.prod));
    t("⑫ และที่มาของขนาดบรรจุก็เป็น null ไปด้วย (ไม่อ้างว่ารู้ที่มาของค่าที่ไม่มี)",
      q1[2] === null, JSON.stringify(q1));
  }
  /* ⚠️ ทับเฉพาะวันที่ไฟล์ครอบ — วันอื่นในเดือนเดียวกันต้องอยู่ครบ (กฎ parseDailyDcode) */
  {
    const old = { "2026-12": { feed: "sales", ym: "2026-12",
      days: { "2026-11-30": { gk: true, sh: 1, p: { "99990009": [5, 0, 50, 1] } },
        "2026-12-01": { gk: true, sh: 1, p: { "99990009": [9, 0, 90, 1] } },
        "2026-12-09": { gk: true, sh: 1, p: { "99990009": [7, 0, 70, 1] } } },
      prod: { "99990009": ["ของเดิม", 24, "master"] }, up: 1 } };
    const [r, st] = await post(BODY(), tk("manager"), old);
    const rec = st.bodies[0] || { days: {}, prod: {} };
    const d9 = rec.days["2026-12-09"], d1 = rec.days["2026-12-01"] || { p: {} };
    t("⑫ ทับเฉพาะวันที่ไฟล์ครอบ — วันอื่นของเดือนเดียวกันยังอยู่ครบ",
      !!d9 && ((d9.p || {})["99990009"] || [])[0] === 7, Object.keys(rec.days).join(","));
    t("⑫ และวันที่ไฟล์ครอบถูกเขียนใหม่จริง (1 ธ.ค. เปลี่ยนจาก 9 เป็น 36 ชิ้น)",
      (d1.p["99990001"] || [])[0] === 36 && !d1.p["99990009"], JSON.stringify(d1.p));
    t("⑫ `prod` โตได้ ไม่หายไป — รหัสที่ไฟล์ใหม่ไม่ได้พูดถึงยังมีชื่อและขนาดบรรจุอยู่",
      ((rec.prod || {})["99990009"] || [])[1] === 24 &&
      ((rec.prod || {})["99990001"] || [])[1] === 12, Object.keys(rec.prod || {}).join(","));
    /* n = 3 แถวที่เก็บไว้จริง (รหัส ก สองร้านรวมเป็นหนึ่ง · ข · และแถวใบคืนของล้วน) */
    t("⑫ ตอบจำนวนแถวและจำนวนวันที่เขียนไป", r.body.n === 3 && r.body.days === 2,
      JSON.stringify({ n: r.body.n, days: r.body.days }));
  }
  /* ⛔ อ่านก้อนเดิมไม่ได้ ⇒ 503 และ **ไม่เขียนทับ** — เขียนทับจะลบวันเก่าทิ้ง */
  {
    const [r, st] = await post(BODY(), tk("manager"),
      { "2026-12": { feed: "sales", ym: "2026-12", days: {}, prod: {} } }, { unreadable: true });
    t("⑫ ⛔ อ่านก้อนเดิมของเดือนนั้นไม่ได้ ⇒ 503 และ **ไม่เขียนอะไรทับ** (กฎ อ่านไม่ได้ ≠ ข้อมูลหาย)",
      r.code === 503 && r.body.error === "read_failed" && st.puts.length === 0,
      r.code + " " + r.body.error + " puts=" + st.puts.length);
  }
  /* แบ่งก้อนรายเดือน — ไฟล์ที่คร่อมเดือนต้องเขียนสองใบ ใบละเดือน */
  {
    const b = BODY();
    b.days = ["2026-11-30", "2026-12-01"];
    b.rows = [["2026-11-30", "9000001", "99990001", 10, 0, 100],
      ["2026-12-01", "9000001", "99990001", 20, 0, 200]];
    const [r, st] = await post(b, tk("manager"));
    t("⑫ ไฟล์ที่คร่อมเดือน ⇒ เขียนสองก้อน ใบละเดือน (แบ่งก้อนแบบ ordtrk/alloc)",
      st.puts.length === 2 && st.puts.some(k => k.indexOf("bd-forsal-2026-11-") === 0) &&
      st.puts.some(k => k.indexOf("bd-forsal-2026-12-") === 0), st.puts.join(","));
    t("⑫ และตอบว่าเขียนเดือนไหนไปบ้าง",
      (r.body.months || []).join(",") === "2026-11,2026-12", JSON.stringify(r.body.months));
  }
  /* หมุนสำเนา **ต่อเดือน** — ลิสต์ด้วย prefix ของเดือนนั้น ⇒ เดือนอื่นไม่ถูกแตะ */
  {
    const extra = [1, 2, 3, 4, 5].map(n => ({ pathname: "bd-forsal-2026-12-" + n + ".json",
      url: "https://x/old" + n, uploadedAt: "2026-12-0" + n + "T00:00:00Z" }))
      .concat([{ pathname: "bd-forsal-2026-11-9.json", url: "https://x/nov",
        uploadedAt: "2026-11-01T00:00:00Z" }]);
    const [, st] = await post(BODY(), tk("manager"), null, { extra });
    t("⑫ หมุนสำเนาเหลือ SKEEP (" + SKEEP + ") ใบ **ต่อเดือน** และไม่แตะก้อนของเดือนอื่น",
      st.dels.length > 0 && st.dels.indexOf("https://x/nov") < 0 &&
      st.dels.indexOf("https://x/old1") >= 0, st.dels.join(","));
  }
  /* 🔀 payload ที่ไม่บอกชื่อ feed = ของเส้นสต็อก — พฤติกรรมเดิมทุกตัวอักษร
     (แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังเผยแพร่สต็อกได้เหมือนเดิม) */
  {
    const [r, st] = await post({ rows: [{ uni_code: "99990001", pack_size: 12,
      available_pieces: 36, in_transit_pieces: 0 }] }, tk("manager"));
    t("⑫ 🔀 payload ที่ไม่มี feed ⇒ ยังเป็นเส้นสต็อกเหมือนเดิม (แท็บเก่าไม่พัง)",
      r.body.ok === true && st.puts[0].indexOf("bd-forptn-") === 0, st.puts.join(","));
  }

  /* hcSet / hcCount — คั่นด้วย comma, ช่องว่าง, semicolon, | ก็ได้ */
  t("⑫ hcSet อ่านรหัสที่คั่นด้วย comma/ช่องว่าง/semicolon ได้ และตัดช่องว่างท้ายให้",
    hcSet({ HC_OUTLETS: " 9000001, 9000002 ;9000003|9000004 " }).size === 4, "");
  t("⑫ hcCount ตอบ 0 เมื่อไม่ได้ตั้งค่า (⇒ กิ่ง 501 ทำงาน)",
    hcCount({ HC_OUTLETS: "" }) === 0 && hcCount({}) === 0, "");

  /* salesGroup — แถวที่วันที่อ่านไม่ออกถูกนับไว้ ไม่ทิ้งเงียบ ๆ */
  {
    const g = salesGroup({ days: ["2026-12-01"], gift_known: true, prod: {},
      rows: [["ไม่ใช่วันที่", "9000001", "A", 1, 0, 1], ["2026-12-01", "9000001", "A", 2, 0, 2]] },
      new Set(["9000001"]));
    t("⑫ salesGroup นับแถวที่วันที่อ่านไม่ออกไว้รายงาน (no_date) ไม่ทิ้งเงียบ ๆ",
      g.nodate === 1 && g.kept === 1, JSON.stringify({ nodate: g.nodate, kept: g.kept }));
  }
  /* salesMerge — ชื่อว่างของไฟล์ใหม่ห้ามลบชื่อเดิมที่รู้แล้ว */
  {
    const m = salesMerge({ days: {}, prod: { A: ["ชื่อเดิม", 12, "master"] } },
      { days: {}, prod: { A: ["", null, null] } }, "2026-12");
    t("⑫ salesMerge: ไฟล์ใหม่ไม่รู้ชื่อ/ขนาดบรรจุ ⇒ คงของเดิมไว้ (ไม่รู้ ≠ ไม่มี)",
      m.prod.A[0] === "ชื่อเดิม" && m.prod.A[1] === 12, JSON.stringify(m.prod.A));
  }
  /* salesOldMonths — นับถอยจากเดือนใหม่สุดที่มีอยู่จริง ⛔ ไม่ใช่นาฬิกา · ใหม่สุดไม่ลบ */
  {
    /* ⚠️⚠️ **เดือนใหม่สุดของ fixture ต้องไม่ใช่เดือนปัจจุบัน** — ถ้าใช้เดือนนี้ กฎ "นับถอยจาก
       เดือนใหม่สุดที่มีอยู่" กับ "นับถอยจากนาฬิกา" จะให้คำตอบเดียวกัน ⇒ ด่านนี้ผ่านทั้งสองแบบ
       แล้วจะไม่มีใครตรวจกฎข้อ ③ ของ `lib/archive.js` เลย (บทเรียน spord: ชุดทดสอบที่ผูกกับ
       นาฬิกาคือชุดทดสอบที่พิสูจน์อะไรไม่ได้) */
    const names = ["2023-05-1.json", "2024-02-1.json", "2025-02-1.json", "2025-03-1.json", "weird.json"];
    const r = salesOldMonths(names, 14);
    t("⑫ salesOldMonths นับถอยจากเดือนใหม่สุดที่มีอยู่ (2025-03) ⛔ ไม่ใช่นาฬิกาวันนี้",
      r.newest === "2025-03" && r.cut === "2024-02", JSON.stringify({ n: r.newest, c: r.cut }));
    t("⑫ ตัดเฉพาะเดือนที่เก่ากว่าจุดตัด (2023-05) เดือนที่เหลืออยู่ครบ",
      r.drop.join(",") === "2023-05", r.drop.join(","));
    t("⑫ ชื่อก้อนที่อ่านไม่ออก ⇒ **เก็บไว้และนับ** ⛔ ไม่ลบ (ไม่รู้ ≠ ทิ้งได้)",
      r.bad.join(",") === "weird.json" && r.drop.indexOf("weird.json") < 0, r.bad.join(","));
    /* ② "ใบใหม่สุดไม่ลบ **ไม่ว่ากฎจะว่าอะไร**" (กฎข้อ ② ของ lib/archive.js) — ขับด้วยค่า keep
       ที่เพี้ยน ซึ่งเป็นกรณีเดียวที่จุดตัดเลยเดือนใหม่สุดไปได้ ⇒ ถ้าไม่มีด่านนี้ ก้อนล่าสุดหาย */
    const bad0 = salesOldMonths(names, 0);
    t("⑫ ② ค่า keep เพี้ยน (0) ⇒ ยังห้ามลบเดือนใหม่สุดเด็ดขาด",
      bad0.drop.indexOf("2025-03") < 0, bad0.drop.join(","));
    const one = salesOldMonths(["2020-01-1.json"], 14);
    t("⑫ มีเดือนเดียว ⇒ ไม่ลบอะไรเลย ถึงจะเก่ามาก (ใบใหม่สุดคือใบนั้นเอง)",
      one.drop.length === 0, one.drop.join(","));
  }

  if (keepBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
  else process.env.BLOB_READ_WRITE_TOKEN = keepBlob;
  if (keepHc === undefined) delete process.env.HC_OUTLETS;
  else process.env.HC_OUTLETS = keepHc;
}

/* ───────── ⑬ feed `sales` ของบีดี — ประตู `api/ptnsal.js` ────────────────────
   ⚠️ ชื่อเส้นต้องระบุฝั่งทุกครั้ง (กฎข้อ 16): นี่คือ **sell-in ของบีดี** (บีดีออกบิลให้ร้าน
      ของ H&C) ⛔ ไม่ใช่ sell-out ของ Choice — คู่ `sales`/`sales` คือหัวใจของโปรเจกต์ */
{
  const fs = await import("node:fs");
  const sal = await import("../api/ptnsal.js");
  const { run, MAXDAYS, QROWMAX, DAYLIST, monthsBetween, daysBetween, newestYm } = sal;
  const mod2 = await import("../api/partner.js");
  const { SALES_BASIS } = mod2;
  const code = fs.readFileSync(new URL("../api/ptnsal.js", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");

  t("⑬ api/ptnsal.js ไม่แตะ bd-data-* เลย แม้แค่อ่าน", code.indexOf("bd-data-") < 0, "");
  t("⑬ api/ptnsal.js ไม่ import newestReal / snapPut / jrnPut",
    !/newestReal|snapPut|jrnPut/.test(code), "");
  t("⑬ ลิสต์ FORSAL_PREFIX เส้นเดียว (ไม่มี prefix อื่นในไฟล์)",
    /FORSAL_PREFIX/.test(code) &&
    (code.match(/[A-Z]+_PREFIX/g) || []).every(x => x === "FORSAL_PREFIX"),
    (code.match(/[A-Z]+_PREFIX/g) || []).join(","));
  t("⑬ ⛔ ไม่ส่ง header CORS (server-to-server เท่านั้น)",
    !/access-control-allow/i.test(code), "");
  t("⑬ การตรวจ token import มาจาก api/partner.js ไม่เขียนซ้ำ (one rulebook)",
    /from\s+["']\.\/partner\.js["']/.test(code) && /tokenOk/.test(code) &&
    !/timingSafeEqual/.test(code), "");

  const MREC = {
    "2026-12": { feed: "sales", ym: "2026-12",
      days: {
        /* 🔻 `rs:true` = วันนี้แยกใบคืนของแล้ว · `99990004` เป็นแถวใบคืนของล้วน
           ⚠️ 4 ธ.ค. จงใจเป็นเรคอร์ดรุ่นก่อน (ไม่มี `rs` · แถวมี 4 ช่อง) เพื่อขับกิ่ง "ไม่รู้" */
        "2026-12-01": { gk: true, rs: true, sh: 2, p: { "99990001": [36, 2, 1800, 2, 0, 0],
          "99990002": [6, 0, 300, 1, 0, 0], "99990004": [0, 0, 0, 1, -6, -53.84] } },
        "2026-12-02": { gk: true, rs: true, sh: 0, p: {} },
        "2026-12-04": { gk: false, sh: 1, p: { "99990001": [12, null, 600, 1] } },
      },
      prod: { "99990001": ["สินค้าทดสอบ ก", 12, "master"], "99990002": ["สินค้าทดสอบ ข", null, null],
        "99990004": ["สินค้าทดสอบ ค", 6, "master"] },
      up: 1765000000000, by: "แอดมิน 2", file: "Sales_x.xlsx" },
  };
  const store = (recs, opt) => {
    const o = opt || {};
    const blobs = Object.keys(recs || {}).map(ym => ({
      pathname: "bd-forsal-" + ym + "-1765000000000-aa.json",
      url: "https://x/" + ym + ".json", uploadedAt: "2026-12-12T01:00:00Z" }));
    const listFn = async (q) => {
      if (o.listThrows) throw new Error("cdn down");
      return { blobs: blobs.filter(b => b.pathname.indexOf((q && q.prefix) || "") === 0) };
    };
    const fetchFn = async (u) => {
      if (o.unreadable) return { ok: false };
      const ym = String(u).replace("https://x/", "").replace(".json", "");
      return { ok: true, json: async () => (recs || {})[ym] };
    };
    return [listFn, fetchFn];
  };
  /* ⚠️ ครอบ try ไว้ — ด่านที่ถอดออกแล้วต้อง **รายงาน** ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง
     (บทเรียน borrow/butgt: ถ้าตาย ด่านที่เหลือจะดูเหมือน "ไม่มีใครตรวจ") */
  const hit = async (req, recs, opt) => {
    const res = mkRes(); const [l, g] = store(recs === undefined ? MREC : recs, opt);
    try { await run(req, res, l, g); }
    catch (e) { res.code = 500; res.body = { error: "crashed", why: String(e && e.message) }; }
    return res;
  };
  const rng = (from, to, extra) => auth({ query: { from, to, ...(extra || {}) } });

  const keepBlob = process.env.BLOB_READ_WRITE_TOKEN;
  const keepHc = process.env.HC_OUTLETS;
  process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token-not-real";
  process.env.HC_OUTLETS = "9000001,9000002";

  const fd = FEEDS.filter(x => x.r === "sales")[0];
  t("⑬ FEEDS มีเส้น sales และคำอธิบายระบุว่าเป็น sell-in ของบีดี (กฎข้อ 16)",
    !!fd && /sell-in/.test(fd.what || "") && /ไม่ใช่ sell-out/.test(fd.what || ""), fd && fd.what);
  t("⑬ ✅ ยังปิดอยู่ รอฝั่ง Choice เคาะชื่อช่องหนึ่งรอบ (กฎข้อ 21) และ `needs` บอกเหตุผลนั้น",
    fd.open === false && /ชื่อช่อง/.test(fd.needs || "") &&
    /ความเงียบไม่ใช่การยืนยัน/.test(fd.needs || ""), String(fd.open) + " " + (fd.needs || ""));
  t("⑬ ⛔ `needs` ห้ามเขียนว่า 'ยังไม่ได้สร้างเส้นนี้' อีก — เส้นสร้างแล้ว (กฎข้อ 30)",
    !/ยังไม่ได้สร้างเส้นนี้/.test(fd.needs || ""), fd.needs);
  t("⑬ `note` แยกสองสวิตช์: เปิดเส้น vs มีข้อมูลเผยแพร่แล้ว (กฎข้อ 45)",
    /not_published_yet/.test(fd.note || "") && /ไม่ใช่ 'เส้นปิด'/.test(fd.note || ""), fd.note);
  t("⑬ `needs` ชี้ให้อ่าน env จาก configured.HC_OUTLETS ⛔ ไม่อ้างในข้อความว่าตั้งแล้วหรือยัง",
    /configured\.HC_OUTLETS/.test(fd.needs || ""), "");

  {
    const m405 = await hit(auth({ method: "POST", query: { from: "2026-12-01", to: "2026-12-04" } }));
    t("⑬ POST ⇒ 405 (ไม่มีเส้นไหนให้เขียนเข้ามา)", m405.code === 405, m405.code);
  }
  {
    const k = process.env.PARTNER_TOKEN_IN; delete process.env.PARTNER_TOKEN_IN;
    const r = await hit(rng("2026-12-01", "2026-12-04"));
    t("⑬ ไม่ตั้ง PARTNER_TOKEN_IN ⇒ 501 (ไม่ใช่ 401 — ไม่ใช่ความผิดคนเรียก)",
      r.code === 501 && r.body.error === "not_configured", r.code);
    process.env.PARTNER_TOKEN_IN = k;
  }
  {
    const a = await hit(mkReq({ query: { from: "2026-12-01", to: "2026-12-04" } }));
    const b = await hit(mkReq({ query: { from: "2026-12-01", to: "2026-12-04" },
      headers: { authorization: "Bearer wrong" } }));
    t("⑬ ไม่มี token / token ผิด ⇒ 401 ข้อความเดียวกัน",
      a.code === 401 && b.code === 401 && JSON.stringify(a.body) === JSON.stringify(b.body),
      a.code + "/" + b.code);
  }
  /* ⚠️ ปิดชั่วคราวเพื่อขับกิ่ง "ยังไม่เปิด" **ไม่ว่าสวิตช์จริงจะเปิดอยู่หรือไม่** — ด่านที่ผูกกับ
     สวิตช์จริงจะเงียบไปเองในวันที่เปิดเส้น (บทเรียนของ §⑩) */
  {
    const was = fd.open; fd.open = false;
    const shut = await hit(rng("2026-12-01", "2026-12-04"));
    t("⑬ ยังไม่เปิด ⇒ 503 พร้อมเหตุผล ⛔ ไม่ใช่ 200 พร้อม rows ว่าง",
      shut.code === 503 && shut.body.error === "feed_not_open" && !("rows" in shut.body) &&
      !!shut.body.why, shut.code + " " + (shut.body && shut.body.error));
    fd.open = was;
  }

  const was = fd.open; fd.open = true;   /* เปิดชั่วคราวเพื่อขับกิ่งข้อมูล */

  /* ④ from/to บังคับ — กฎข้อ 22 ซึ่งบีดีขอจากฝั่ง Choice เอง ⇒ ใช้กับตัวเองด้วย */
  {
    const none = await hit(auth({ query: {} }));
    t("⑬ ④ ไม่ส่ง from/to ⇒ 400 range_required ⛔ ไม่เดาช่วงให้",
      none.code === 400 && none.body.error === "range_required" && !("rows" in none.body),
      none.code + " " + none.body.error);
    t("⑬ ④ และบอกเหตุผลว่าทำไมไม่เดา + ยกตัวอย่างการเรียกให้",
      /แยกไม่ออกจากคำตอบที่ถูก/.test(none.body.why || "") && /from=/.test(none.body.example || ""),
      none.body.example);
    const half = await hit(auth({ query: { from: "2026-12-01" } }));
    t("⑬ ④ ส่งมาข้างเดียว ⇒ 400 เหมือนกัน (ไม่เติม to ให้เอง)",
      half.code === 400 && half.body.error === "range_required", half.code);
    const shape = await hit(auth({ query: { from: "1/12/2026", to: "2026-12-04" } }));
    t("⑬ ④ รูปวันที่ไม่ใช่ YYYY-MM-DD ⇒ 400", shape.code === 400, shape.code);
    const rev = await hit(rng("2026-12-04", "2026-12-01"));
    t("⑬ ④ from หลัง to ⇒ 400 range_reversed",
      rev.code === 400 && rev.body.error === "range_reversed", rev.code);
    const long = await hit(rng("2024-01-01", "2026-12-31"));
    t("⑬ ④ ช่วงยาวเกิน MAXDAYS (" + MAXDAYS + ") ⇒ 400 บอกให้ย่อช่วง",
      long.code === 400 && long.body.error === "range_too_long" && long.body.max_days === MAXDAYS,
      long.code + " " + long.body.error);
  }
  {
    const first = await hit(rng("2026-12-01", "2026-12-04"), {});
    t("⑬ ยังไม่เคยเผยแพร่ ⇒ 503 not_published_yet ⛔ ไม่ใช่ 200 rows:[]",
      first.code === 503 && first.body.error === "not_published_yet" && !("rows" in first.body),
      first.code + " " + first.body.error);
    const dead = await hit(rng("2026-12-01", "2026-12-04"), undefined, { unreadable: true });
    t("⑬ อ่านก้อนไม่ได้ ⇒ 503 read_failed และบอกว่าข้อมูลไม่ได้หาย",
      dead.code === 503 && dead.body.error === "read_failed" &&
      /ไม่ได้หาย/.test(dead.body.why || ""), dead.code + " " + dead.body.error);
    const thr = await hit(rng("2026-12-01", "2026-12-04"), undefined, { listThrows: true });
    t("⑬ listFn โยน error ⇒ 503 not_published_yet/read_failed ⛔ ไม่ใช่ 500 หรือ 200",
      thr.code === 503, thr.code + " " + (thr.body && thr.body.error));
  }

  const ok = await hit(rng("2026-12-01", "2026-12-05"));
  t("⑬ เปิดแล้วและมีข้อมูล ⇒ 200", ok.code === 200 && ok.body.ok === true,
    ok.code + " " + JSON.stringify(ok.body && ok.body.error));
  t("⑬ ส่งแถวครบตามช่วง (1 ธ.ค. 3 รหัส + 4 ธ.ค. 1 รหัส = 4 แถว)",
    ok.body.row_count === 4 && ok.body.rows.length === 4, JSON.stringify(ok.body.row_count));
  t("⑬ echo from/to กลับมา (คู่ค้าตรวจได้ว่าถามช่วงไหนไป)",
    ok.body.from === "2026-12-01" && ok.body.to === "2026-12-05", "");
  {
    const r0 = ok.body.rows[0] || {};
    t("⑬ ⑧ หนึ่งแถว = หนึ่งวัน × หนึ่งรหัส และมีช่องครบตามตาราง",
      Object.keys(r0).join(",") === "date,uni_code,name,pack_size,pack_size_src,qty_pieces,gift_pieces,amount_baht,return_pieces,return_baht",
      Object.keys(r0).join(","));
    /* ⚠️ ด่านนี้ต้องวัดที่ **คีย์ของแถว** ⛔ ไม่ใช่ค้นคำว่า qty_cases ในคำตอบทั้งก้อน —
       `unit.pack_size_rule` พูดถึงคำนั้นอยู่แล้วโดยเจตนา (บอกสูตรให้คู่ค้าหารเอง)
       ⇒ การค้นทั้งก้อนจะพังทั้งที่ไม่มีแถวไหนส่ง qty_cases เลย */
    t("⑬ ⑧ ⛔ ไม่มีแถวไหนส่ง qty_cases (กฎข้ามฝั่ง: หน่วยเป็นชิ้นเสมอ ห้ามส่งเศษลัง)",
      ok.body.rows.every(r => !("qty_cases" in r)) &&
      /ตัวหาร/.test((ok.body.unit_rules||{}).pack_size_rule || "") &&
      /ห้ามคูณ/.test((ok.body.unit_rules||{}).pack_size_rule || "") &&
      /ห้ามส่งเศษลัง/.test((ok.body.unit_rules||{}).no_cases_why || ""), (ok.body.unit_rules||{}).pack_size_rule);
    /* 📏 รอบ 11 — ซองของเส้นนี้ต้องผ่านด่านรูปเหมือนกัน (กฎข้อ 54) */
    t("⑬ unit เป็นข้อความค่าเดียว ⛔ ไม่ใช่ object · กฎอยู่ใน unit_rules",
      ok.body.unit === "piece" && !!ok.body.unit_rules &&
      (ok.body.unit_rules||{}).quantity === undefined, JSON.stringify(ok.body.unit));
    envShape("⑬", ok.body);
    t("⑬ จำนวนและเงินตรงกับที่เก็บไว้ (36 ชิ้น · แถม 2 · 1,800 บาท)",
      r0.qty_pieces === 36 && r0.gift_pieces === 2 && r0.amount_baht === 1800, JSON.stringify(r0));
    t("⑬ ⑦ ⛔ ไม่มีรหัสหรือชื่อร้านใด ๆ ในคำตอบ (รหัสร้านคือข้อมูลลูกค้า)",
      JSON.stringify(ok.body).indexOf("9000001") < 0 &&
      JSON.stringify(ok.body).indexOf("9000002") < 0, "");
    t("⑬ ⑦ แต่ส่ง **จำนวน** ร้านได้ — ตอบคำถาม 'บีดีนับร้านของฉันครบไหม'",
      ok.body.shops_configured === 2 && ok.body.shops_max_in_a_day === 2 &&
      /ไม่ส่งรหัสหรือชื่อร้าน/.test(ok.body.shops_note || ""), JSON.stringify(ok.body.shops_configured));
    const r1 = ok.body.rows.filter(r => r.uni_code === "99990002")[0] || {};
    t("⑬ ⑤ ขนาดบรรจุไม่รู้ ⇒ pack_size null + src null ⛔ ไม่ใช่ 1 (จำนวนชิ้นยังถูก)",
      r1.pack_size === null && r1.pack_size_src === null && r1.qty_pieces === 6,
      JSON.stringify(r1));
    const r4 = ok.body.rows.filter(r => r.date === "2026-12-04")[0] || {};
    t("⑬ ③ วันที่ไฟล์ไม่มีช่องของแถม ⇒ gift_pieces null ⛔ ไม่ใช่ 0",
      r4.gift_pieces === null && r4.qty_pieces === 12, JSON.stringify(r4));
    /* 🔻 ใบคืนของ — กองที่สาม (เจอตอนวัดไฟล์ยอดขายจริงใบแรก 12 ธ.ค. 69) */
    const rr = ok.body.rows.filter(r => r.uni_code === "99990004")[0] || {};
    t("⑬ 🔻 แถวใบคืนของล้วนยังส่งออกไป ⛔ ไม่หายจาก feed",
      !!rr.date && rr.qty_pieces === 0 && rr.amount_baht === 0, JSON.stringify(rr));
    t("⑬ 🔻 ใบคืนของอยู่สองช่องของตัวเอง และ **ไม่ถูกหักออกจากยอดขาย**",
      rr.return_pieces === -6 && rr.return_baht === -53.84 &&
      r0.return_pieces === 0 && r0.return_baht === 0, JSON.stringify(rr));
    t("⑬ 🔻 วันที่เรคอร์ดยังไม่ได้แยกใบคืนของ ⇒ return_* เป็น null ⛔ ไม่ใช่ 0",
      r4.return_pieces === null && r4.return_baht === null, JSON.stringify(r4));
    const d1 = (ok.body.days || []).filter(d => d.date === "2026-12-01")[0] || {};
    const d4 = (ok.body.days || []).filter(d => d.date === "2026-12-04")[0] || {};
    t("⑬ 🔻 สรุปรายวันก็มียอดคืนแยกไว้ และวันที่ยังไม่แยก ⇒ null",
      d1.return_pieces === -6 && d1.return_baht === -53.84 &&
      d4.return_pieces === null && d4.return_baht === null,
      JSON.stringify({ d1: d1.return_pieces, d4: d4.return_pieces }));
    t("⑬ 🔻 และยอดขายรายวันไม่ถูกใบคืนของกวน (36+6+0 = 42 ชิ้น · 2,100 บาท)",
      d1.qty_pieces === 42 && d1.amount_baht === 2100, JSON.stringify(d1));
  }
  /* ⑤ สามสถานะ ห้ามยุบเป็นสอง — กฎข้อ 23 ที่บีดีขอจากฝั่ง Choice เอง */
  t("⑬ ⑤ วันที่บีดียังไม่ได้อัพไฟล์ ⇒ health.missing ⛔ ไม่ใช่ 'ขายได้ 0'",
    (ok.body.health.missing || []).join(",") === "2026-12-03,2026-12-05" &&
    ok.body.health.missing_count === 2, JSON.stringify(ok.body.health.missing));
  t("⑬ ⑤ วันที่มีไฟล์แล้วแต่ H&C ไม่ได้ซื้อ ⇒ health.zero (0 จริง) — คนละก้อนกับ missing",
    (ok.body.health.zero || []).join(",") === "2026-12-02" && ok.body.health.zero_count === 1,
    JSON.stringify(ok.body.health.zero));
  t("⑬ ⑤ และบอกความต่างเป็นคำ ⛔ ห้ามยุบสองอย่างเป็นอันเดียว",
    /ไม่ใช่/.test(ok.body.health.missing_means || "") &&
    /0 จริง/.test(ok.body.health.zero_means || ""), ok.body.health.missing_means);
  t("⑬ ⑤ วันที่ไม่รู้ของแถม นับแยกไว้อีกก้อน",
    (ok.body.health.gift_unknown || []).join(",") === "2026-12-04", JSON.stringify(ok.body.health.gift_unknown));
  t("⑬ health.ok บอกแค่ 'ทุกวันในช่วงนี้อัพไฟล์แล้วหรือยัง' ⛔ ไม่ใช่ 'ยอดถูก'",
    ok.body.health.ok === false && /ไม่ได้แปลว่ายอดถูก/.test(ok.body.health.ok_means || ""),
    ok.body.health.ok_means);
  t("⑬ นับแถวที่ไม่รู้ขนาดบรรจุไว้ ไม่ทิ้งเงียบ ๆ",
    ok.body.health.pack_size_unknown_rows === 1, JSON.stringify(ok.body.health.pack_size_unknown_rows));
  t("⑬ 🔻 วันที่ยอดยังรวมใบคืนของอยู่ ⇒ health.returns_unsplit ⛔ ไม่ใช่ 'วันนั้นไม่มีการคืนของ'",
    (ok.body.health.returns_unsplit || []).join(",") === "2026-12-04" &&
    ok.body.health.returns_unsplit_count === 1 &&
    /ไม่ใช่/.test(ok.body.health.returns_unsplit_means || ""),
    JSON.stringify(ok.body.health.returns_unsplit));
  /* ⑥ ซองของ feed ต้องมีรูปเดียวทั้งสองฝั่ง — ข้อความวันที่หรือ null ⛔ ไม่ใช่ object */
  t("⑬ ⑥ complete_through เป็นข้อความวันที่ค่าเดียว ⛔ ไม่ใช่ object (กฎข้อ 30)",
    typeof ok.body.complete_through === "string", typeof ok.body.complete_through);
  t("⑬ ⑥ และเป็น **วันใหม่สุดที่มีเรคอร์ดจริง** ⛔ ไม่ใช่ `to` ที่ถามมา และไม่ใช่วันนี้",
    ok.body.complete_through === "2026-12-04", ok.body.complete_through);
  t("⑬ ⑥ complete_through_note บอกว่าไม่ใช่วันนี้และไม่ใช่ to · ชี้ไปที่ health.missing",
    /ไม่ใช่วันนี้/.test(ok.body.complete_through_note || "") &&
    /health\.missing/.test(ok.body.complete_through_note || ""), ok.body.complete_through_note);
  /* complete_through ต้องมาจากเดือนใหม่สุดในที่เก็บ ถึงจะอยู่นอกช่วงที่ถาม (กฎข้อ 41) */
  {
    const two = { ...MREC, "2027-01": { feed: "sales", ym: "2027-01",
      days: { "2027-01-05": { gk: true, sh: 1, p: { "99990001": [1, 0, 10, 1] } } },
      prod: { "99990001": ["ก", 12, "master"] }, up: 2 } };
    const r = await hit(rng("2026-12-01", "2026-12-05"), two);
    t("⑬ ⑥ มีเดือนใหม่กว่าในที่เก็บ ⇒ complete_through เป็นวันของเดือนนั้น (ไม่ใช่ปลายช่วง)",
      r.body.complete_through === "2027-01-05", r.body.complete_through);
    t("⑬ ⑥ แต่ **แถวยังอยู่ในช่วงที่ถามเท่านั้น** ⛔ ไม่แถมวันนอกช่วงมาให้",
      (r.body.rows || []).every(x => x.date >= "2026-12-01" && x.date <= "2026-12-05"),
      JSON.stringify((r.body.rows || []).map(x => x.date)));
  }
  /* 🔑 นิยามยอดเงิน/ของแถมมาจาก SALES_BASIS ที่เดียว ⇒ ประตูกับ meta เถียงกันเองไม่ได้ */
  t("⑬ ส่ง basis มาจาก SALES_BASIS ตัวเดียวกับที่ meta ใช้ (one rulebook)",
    ok.body.basis && ok.body.basis.money && ok.body.basis.money.column === SALES_BASIS.money.column &&
    ok.body.basis.money.vat_included === false, JSON.stringify(ok.body.basis && ok.body.basis.money && ok.body.basis.money.column));
  t("⑬ ประกาศว่าของแถมห้ามบวกเข้ากับจำนวนขายและยอดเงิน",
    /ห้ามบวกเข้ากับ qty_pieces/.test((ok.body.unit_rules||{}).gift_rule || "") &&
    /ห้ามบวกเข้ากับ amount_baht/.test((ok.body.unit_rules||{}).gift_rule || ""),
    (ok.body.unit_rules||{}).gift_rule);
  t("⑬ ประกาศว่าเส้นนี้เป็น sell-in ของบีดี ⛔ ไม่ใช่ sell-out (กฎข้อ 16 ให้เครื่องอ่าน)",
    ok.body.side === "bd_sell_in" && /ไม่ใช่ sell-out/.test(ok.body.side_note || ""), ok.body.side);
  t("⑬ as_of เป็นเวลาศูนย์ (+07:00) ไม่ใช่ UTC", /\+07:00$/.test(ok.body.as_of || ""), ok.body.as_of);
  t("⑬ ตอบ Cache-Control: no-store", /no-store/.test(ok.hdr["cache-control"] || ""),
    ok.hdr["cache-control"]);
  t("⑬ ⛔ ไม่มีช่องต้องห้ามของลูกค้ารายอื่นหรือพนักงานหลุดไปในคำตอบ",
    NEVER_SEND.every(k => JSON.stringify(ok.body).indexOf('"' + k + '"') < 0), "");
  /* ⚠️ ลิสต์วันตัดที่ DAYLIST แต่ `days_count` **จริงเสมอ** — กับดักเดียวกับ PSI_QMAX/PM_SHOPMAX */
  {
    const big = { "2026-12": { feed: "sales", ym: "2026-12", days: {}, prod: { A: ["ก", 1, "file"] }, up: 1 } };
    for (let i = 1; i <= 31; i++) {
      const d = "2026-12-" + String(i).padStart(2, "0");
      big["2026-12"].days[d] = { gk: true, sh: 1, p: { A: [1, 0, 1, 1] } };
    }
    const r = await hit(rng("2026-12-01", "2026-12-31"), big);
    t("⑬ days_count เป็นจำนวนจริงเสมอ (31) แม้ลิสต์จะถูกตัดที่ DAYLIST",
      r.body.days_count === 31 && r.body.days.length === Math.min(31, DAYLIST), r.body.days_count);
  }
  /* ⑨ เกินเพดานแถว ⇒ 413 บอกให้ย่อช่วง ⛔ ไม่ตัดแถวทิ้งแล้วตอบ 200 */
  {
    const huge = { "2026-12": { feed: "sales", ym: "2026-12", days: {}, prod: {}, up: 1 } };
    const pmap = {};
    for (let c = 0; c < QROWMAX + 10; c++) pmap["C" + c] = [1, 0, 1, 1];
    huge["2026-12"].days["2026-12-01"] = { gk: true, sh: 1, p: pmap };
    const r = await hit(rng("2026-12-01", "2026-12-01"), huge);
    t("⑬ ⑨ แถวเกิน QROWMAX ⇒ 413 บอกให้ย่อช่วง ⛔ ไม่ตัดทิ้งแล้วตอบ 200",
      r.code === 413 && r.body.error === "too_many_rows" && !("rows" in r.body) &&
      /ไม่ตัดแถวทิ้ง/.test(r.body.why || ""), r.code + " " + r.body.error);
  }

  fd.open = was;
  if (keepBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
  else process.env.BLOB_READ_WRITE_TOKEN = keepBlob;
  if (keepHc === undefined) delete process.env.HC_OUTLETS;
  else process.env.HC_OUTLETS = keepHc;

  /* ⑬ ฟังก์ชันช่วย */
  t("⑬ monthsBetween คร่อมปลายทั้งสองข้างและข้ามปีได้",
    monthsBetween("2026-11", "2027-01").join(",") === "2026-11,2026-12,2027-01",
    monthsBetween("2026-11", "2027-01").join(","));
  t("⑬ daysBetween ไล่ทุกวัน (ต้องไล่ทุกวัน ไม่ใช่เฉพาะวันที่มีแถว จึงรู้ว่าวันไหนไม่มีข้อมูล)",
    daysBetween("2026-11-29", "2026-12-02").join(",") === "2026-11-29,2026-11-30,2026-12-01,2026-12-02",
    daysBetween("2026-11-29", "2026-12-02").join(","));
  t("⑬ newestYm อ่านจากชื่อก้อน (ไม่ต้องดาวน์โหลด) และคืน null เมื่อไม่มีเลย",
    newestYm(["bd-forsal-2026-11-1.json", "bd-forsal-2027-02-1.json"]) === "2027-02" &&
    newestYm([]) === null, "");

  /* ⑬ vercel.json — เส้น sales ต้องอยู่ **ก่อน** เส้นรวม เพราะ match ตัวแรกชนะ */
  const vj = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const rw = vj.rewrites || [];
  const iS = rw.findIndex(x => x.source === "/api/partner/v1/sales");
  const iG = rw.findIndex(x => x.source === "/api/partner/v1/:r");
  t("⑬ vercel.json มี rewrite /api/partner/v1/sales → /api/ptnsal",
    iS >= 0 && rw[iS].destination === "/api/ptnsal", JSON.stringify(rw[iS]));
  t("⑬ และอยู่ก่อนเส้นรวม /api/partner/v1/:r (match ตัวแรกชนะ)", iS >= 0 && iG >= 0 && iS < iG,
    iS + "<" + iG);
  /* เรียก ?r=sales ตรง ๆ ต้องบอกว่าเรียกผิดที่ ⛔ ไม่ใช่ "ยังไม่เปิด" ซึ่งจะผิดวันที่เปิดเส้น */
  const wp = await call(auth({ query: { r: "sales" } }));
  t("⑬ เรียก api/partner?r=sales ตรง ๆ ⇒ บอกว่าเรียกผิดเส้นทาง พร้อมบอก path",
    wp.body && wp.body.error === "wrong_path" && /v1\/sales/.test(JSON.stringify(wp.body)),
    wp.code + " " + JSON.stringify(wp.body && wp.body.error));
  const feeds2 = metaBody().feeds || [];
  t("⑬ และ path ของ sales ใน meta ชี้ไปไฟล์ของมันเอง ไม่ใช่ประตูรวม",
    (feeds2.filter(r => r.r === "sales")[0] || {}).path === "/api/partner/v1/sales",
    JSON.stringify(feeds2.filter(r => r.r === "sales")));
}

let p = 0, f = 0;
A.forEach(([ok, n, x]) => { if (ok) { p++; console.log("  ✓ " + n); } else { f++; console.log("  ✗ " + n + (x ? "  → " + x : "")); } });
console.log("\n" + (f === 0 ? "ALL PASS (" + p + " checks)" : f + " FAILED of " + (p + f)));
process.exit(f === 0 ? 0 : 1);
