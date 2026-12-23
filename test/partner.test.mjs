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
/* ⚠️ ชื่อที่ "บอกรูปของค่า" ได้เองเท่านั้นที่เป็น object ได้ (กฎข้อ 54) — `row_caps` เป็นพหูพจน์
   และหมายถึงตารางเพดานต่อเส้น ⇒ อ่านจากชื่อได้ว่าเป็นก้อน ไม่ใช่เลขตัวเดียว */
const OBJ_OK = ["rows", "days", "health", "basis", "unit_rules", "promo_basis", "feeds", "configured",
  "never_send", "cost_sharing", "sales_basis", "row_caps", "display_rows"];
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
  /* ⚠️⚠️ กฎข้อ 30 ซ้ำอีกช่อง และ **ด่านนี้เองก็ค้างมาแล้วสองรอบ** — เคยบังคับว่า `needs` ของ
     promo ต้องเขียนว่า *"ยังไม่ได้สร้างเส้นนี้"* (ผิดทันทีที่เขียนเส้นเสร็จ 13 ธ.ค. 69) แล้วเคย
     บังคับว่าต้องเขียนว่า *"ชื่อช่องต้องเคาะ"* (ผิดทันทีที่ Choice เคาะมา 14 ธ.ค. 69)
     🔑 บทเรียนเดิมซ้ำสองรอบ: **ชุดทดสอบก็อ้างสถานะชั่วคราวได้เหมือนกัน** ⇒ ด่านต้องบังคับ
        *เหตุผลเชิงโครงสร้าง* ⛔ ไม่ใช่ข้อความที่จะผิดเองวันหนึ่ง ⇒ ตอนนี้บังคับสิ่งที่จริงตลอด:
        เปิดแล้ว `needs` ต้องว่าง (ด่านข้างบน) และ `note` ต้องแยก "สวิตช์เปิด" กับ "มีข้อมูลแล้ว" */
  /* ⚠️ เช็ก **ประโยคที่รับน้ำหนักจริง** (วิธีแก้) ⛔ ไม่ใช่แค่คำว่า "ใบสั่งซื้อ" ซึ่งโผล่ในประโยคอื่น
     ของ note อยู่แล้ว ⇒ ถอดวิธีแก้ออกแล้วด่านยังผ่าน (บทเรียนรอบ 12: ด่านต้องอ่านบรรทัดที่ขับมัน) */
  t("④ 🔑 note ของ promo แยกสองสวิตช์ + บอกวิธีแก้ (อัพใบ) ⛔ ไม่ใช่ 'เส้นปิด' ⛔ ไม่ใช่ 'ไม่มีโปร'",
    b.feeds.some(f => f.r === "promo" &&
      /not_published_yet/.test(f.note || "") && /ให้แอดมินอัพใบ/.test(f.note || "") &&
      /ไม่ใช่ 'เส้นปิด'/.test(f.note || "") && /ไม่ใช่ 'ยูนิลีเวอร์ไม่ให้โปร'/.test(f.note || "") &&
      !/ยังไม่ได้สร้าง/.test(f.note || "")),
    JSON.stringify((b.feeds.find(f => f.r === "promo") || {}).note));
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
  /* ⚠️ สองสวิตช์ คนละเรื่อง ห้ามยุบรวม: ช่องเงินเปิดแล้ว ≠ เส้นเปิดแล้ว ≠ ตั้ง env แล้ว
     🔻 ด่านนี้เคยบังคับว่า `FEEDS.sales.open === false` ซึ่ง **ผิดเองทันทีที่เปิดเส้น**
        (14 ธ.ค. 69 — กับดักเดียวกับที่ไฟล์นี้บันทึกไว้เองสองรอบ) ⇒ บังคับสิ่งที่จริงตลอดแทน:
        สามสถานะนี้ถูกรายงาน **คนละช่อง** และ `configured` ต้องเป็น boolean ล้วนเสมอ */
  t("④ 🔑 สามสวิตช์อยู่คนละช่อง ห้ามยุบรวม (ช่องเงิน · สวิตช์เส้น · env ของตัวกรองร้าน)",
    sb.money.status === "approved" &&
    typeof (b.feeds.find(f => f.r === "sales") || {}).open === "boolean" &&
    typeof b.configured.HC_OUTLETS === "boolean",
    JSON.stringify({ money: sb.money.status, open: (b.feeds.find(f => f.r === "sales") || {}).open,
      env: b.configured.HC_OUTLETS }));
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
  t("④ 💰 คำอธิบายของ sales ⛔ ไม่อ้างสถานะเงินที่เคาะไปแล้ว (ที่ไหนก็ตามในแถวนั้น)",
    b.feeds.some(f => f.r === "sales" &&
      !/money\.status|รอเจ้าของ.*เงิน|เงิน.*รอเจ้าของ/.test(JSON.stringify(f))),
    JSON.stringify(b.feeds.find(f => f.r === "sales")));
  /* 🔻 12 ธ.ค. 69 — กับดักเดิมซ้ำรอบสอง: `needs` เขียนว่า "รอเจ้าของตั้ง HC_OUTLETS" เฉย ๆ
     ซึ่งอ่านได้ว่านั่นคือสิ่งเดียวที่ยังขาด ⇒ **ผิดทันทีที่เจ้าของตั้งเสร็จ** ทั้งที่ของจริงคือ
     เส้นนี้ยังไม่ได้เขียนฝั่งบีดี ⇒ ด่านนี้บังคับให้ `needs` พูดถึงเหตุผลเชิงโครงสร้าง
     และชี้ให้ไปอ่านสถานะ env จาก `configured` ที่เครื่องอ่านได้เอง
     🔻 **และกับดักเดิมก็ดักซ้ำทันทีในวันเดียวกัน**: พอเขียนเส้นเสร็จ (12 ธ.ค. 69 ตามคำสั่ง
        เจ้าของ *"เริ่มขั้น sales"*) ข้อความ "ยังไม่ได้สร้างเส้นนี้" ก็ผิดเองอีกรอบ และ
        **ด่านนี้คือสิ่งที่จับได้** · 🔻 **รอบที่สาม 14 ธ.ค. 69** — พอเปิดเส้น ข้อความ
        "ชื่อช่องรอเคาะ" ก็ผิดเองอีก ⇒ ด่านย้ายไปบังคับสิ่งที่จริงตลอด: ไม่ว่าเปิดหรือปิด
        **ต้องชี้ให้อ่านสถานะ env จาก `configured.HC_OUTLETS` ที่เครื่องอ่านได้เอง**
        ⛔ ห้ามเขียนในข้อความว่าตั้งแล้วหรือยัง — ที่นั่นไม่มีทางรู้ */
  t("④ 🔧 คำอธิบายของ sales ชี้ให้อ่าน env จาก configured.HC_OUTLETS ⛔ ไม่เคลมเองว่าตั้งหรือยัง",
    b.feeds.some(f => f.r === "sales" &&
      /configured\.HC_OUTLETS/.test(JSON.stringify(f)) &&
      !/(ตั้งแล้ว|ยังไม่ได้ตั้ง)\s*(env\s*)?HC_OUTLETS/.test(JSON.stringify(f))),
    JSON.stringify(b.feeds.find(f => f.r === "sales")));
  t("④ 🔧 ⛔ และห้ามอ้างว่า 'ยังไม่ได้สร้างเส้นนี้' อีก — เส้นสร้างแล้ว (กฎข้อ 30)",
    b.feeds.some(f => f.r === "sales" && !/ยังไม่ได้สร้าง/.test(JSON.stringify(f))),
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
  t("⑩ ก้อนเก่าที่ยังไม่มีช่องใหม่ ⇒ display_rows [] · stock_uploaded_at null (ไม่ใช่ 0)",
    Array.isArray(ok.body.display_rows) && ok.body.display_rows.length === 0 && ok.body.stock_uploaded_at === null,
    JSON.stringify([ok.body.display_rows, ok.body.stock_uploaded_at]));
  {
    const r2 = await hit(auth({}), { ...REC, stock_uploaded_at: 1765853820000, stock_source: "dcode", isl_loaded: true,
      display_rows: [{ wh: "sale", code: "99990001", available_text: "3/0", junk: 9 }] });
    t("⑩ ส่งเวลาอัพไฟล์สต็อก + display_rows ผ่าน cleanView (ช่องแปลกถูกตัด)",
      r2.code === 200 && r2.body.stock_uploaded_at === 1765853820000 && r2.body.stock_source === "dcode" &&
      r2.body.display_rows.length === 1 && !("junk" in r2.body.display_rows[0]),
      r2.code + " " + JSON.stringify(r2.body.display_rows));
  }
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

  /* 🖥 ช่องเสริม 16 ธ.ค. 69 — หน้าจอฝั่ง Choice แสดงสต็อกแบบเดียวกับหน้าบีดี (เพิ่มช่อง ไม่แตะ 11 ช่องเดิม) */
  {
    const cv = pub.cleanView;
    const a = cv({ wh: "sale", seq: 3, code: "99990001", name: "x", pack_size: 12, closing_text: "3/0",
      available_text: "0/0", balance_text: "2/6", is_low: true, cost_per_case_baht: 0, on_app: false, junk: 1 });
    t("⑪ cleanView: allow-list (ช่องแปลกถูกตัด) · ต้นทุน 0 = null ไม่ใช่ 0 · บนแอป false ≠ null",
      a && !("junk" in a) && a.cost_per_case_baht === null && a.on_app === false && a.is_posm === null &&
      a.balance_text === "2/6" && a.is_low === true, JSON.stringify(a));
    t("⑪ cleanView: คลังที่ไม่รู้จัก/ไม่มีรหัส ⇒ ทิ้ง", cv({ wh: "x", code: "1" }) === null && cv({ wh: "sale" }) === null, "");
    let stored = null;
    const res = mkRes();
    await run(mkReq({ method: "POST", body: { rows: [ROW], stock_uploaded_at: 1765853820000, stock_source: "dcode",
      isl_loaded: true, display_rows: [{ wh: "gift", code: "99990001", available_text: "1/0" }] },
      headers: { authorization: "Bearer " + tk("manager") } }), res,
      { put: async (k, body) => { stored = JSON.parse(body); return { url: "u" }; }, list: async () => ({ blobs: [] }), del: async () => {} });
    t("⑪ เก็บเวลาอัพไฟล์สต็อก + display_rows + ไม่แตะ 11 ช่องเดิมของ rows",
      stored && stored.stock_uploaded_at === 1765853820000 && stored.stock_source === "dcode" && stored.isl_loaded === true &&
      stored.display_rows.length === 1 && stored.display_rows[0].wh === "gift" &&
      Object.keys(stored.rows[0]).length === Object.keys(pub.cleanRow ? pub.cleanRow(ROW) : stored.rows[0]).length,
      JSON.stringify(stored && stored.display_rows));
    const res2 = mkRes();
    await run(mkReq({ method: "POST", body: { rows: [ROW], stock_uploaded_at: "abc" },
      headers: { authorization: "Bearer " + tk("manager") } }), res2,
      { put: async (k, body) => { stored = JSON.parse(body); return { url: "u" }; }, list: async () => ({ blobs: [] }), del: async () => {} });
    t("⑪ แท็บเก่าที่ไม่ส่งช่องใหม่ ⇒ เวลาเป็น null (ไม่รู้ ≠ 0) และ display_rows = []",
      stored.stock_uploaded_at === null && Array.isArray(stored.display_rows) && stored.display_rows.length === 0, "");
  }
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
  /* 🔻 14 ธ.ค. 69 — ฝั่ง Choice ยืนยันชื่อช่องครบ 10 ช่องเป็นตัวหนังสือ **สองฉบับติดกัน**
     ⇒ เปิดเส้น ⇒ ด่านที่เคยบังคับ `open === false` + ข้อความ "ชื่อช่อง" ผิดเองทั้งคู่
     ⇒ บังคับสิ่งที่จริงตลอดแทน: **เปิดแล้วต้องไม่มี `needs` ค้าง** และ `note` ต้องแยกสองสวิตช์ */
  t("⑬ ✅ เปิดแล้ว และ `needs` ต้องว่าง ⛔ ไม่มีของค้างค้างอยู่ให้คู่ค้าอ่านว่ายังรออะไร",
    fd.open === true && !fd.needs, String(fd.open) + " " + (fd.needs || ""));
  t("⑬ ⛔ คำอธิบายห้ามเขียนว่า 'ยังไม่ได้สร้างเส้นนี้' อีก — เส้นสร้างแล้ว (กฎข้อ 30)",
    !/ยังไม่ได้สร้างเส้นนี้/.test(JSON.stringify(fd)), fd.needs);
  t("⑬ `note` แยกสองสวิตช์: เปิดเส้น vs มีข้อมูลเผยแพร่แล้ว (กฎข้อ 45)",
    /not_published_yet/.test(fd.note || "") && /ไม่ใช่ 'เส้นปิด'/.test(fd.note || ""), fd.note);
  /* ⚠️ `needs` ว่างแล้ว ⇒ ตัวชี้ไปที่ env ต้องย้ายมาอยู่ที่ `note` ⛔ ไม่ใช่หายไปเฉย ๆ —
     503 `not_published_yet` แยกสองสาเหตุด้วยตัวมันเองไม่ได้ (ยังไม่มีใครอัพไฟล์ / ยังไม่ตั้ง env) */
  t("⑬ `note` ชี้ให้อ่าน env จาก configured.HC_OUTLETS ⛔ ไม่อ้างในข้อความว่าตั้งแล้วหรือยัง",
    /configured\.HC_OUTLETS/.test(fd.note || "") && /HC_OUTLETS/.test(fd.note || ""), fd.note);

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
    /* ⚠️⚠️ **รูปร่างถูกยังไม่พอ — วันต้องมีอยู่จริง** (เพิ่ม 15 ธ.ค. 69) · `2026-13-40` ผ่าน regex
       ได้สบาย แล้ว `Date.UTC(2026,12,40)` ม้วนไปเป็น 2027-02-09 **เงียบ ๆ** ⇒ คำตอบกลายเป็น
       ตัวเลขของช่วงที่ไม่มีใครถาม ซึ่งเป็นสิ่งเดียวกับที่กฎข้อ 22 มีไว้กัน (บั๊กตระกูล `ymdReal`) */
    const fake = await hit(rng("2026-13-40", "2026-13-41"));
    t("⑬ ④ วันที่ไม่มีอยู่จริง (2026-13-40) ⇒ 400 ⛔ ไม่ม้วนไปเป็นช่วงอื่นเงียบ ๆ",
      fake.code === 400 && fake.body.error === "range_required", fake.code + " " + (fake.body.error || ""));
    const feb30 = await hit(rng("2026-02-30", "2026-03-02"));
    t("⑬ ④ 30 ก.พ. ก็ไม่ผ่าน (ปฏิทินจริง ⛔ ไม่ใช่แค่ 01–31)",
      feb30.code === 400 && feb30.body.error === "range_required", feb30.code + " " + (feb30.body.error || ""));
    /* 🆕 **กำแพงปี** (15 ธ.ค. 69) — `2569-11-25` เป็นวันที่ **มีอยู่จริง** จึงผ่านการตรวจย้อนกลับ
       แต่เป็น พ.ศ. ⇒ เดิมตอบ 200 แล้วไปจบที่ "ไม่มีข้อมูล N วัน" ซึ่ง **อ่านว่าบีดีไม่ได้อัพไฟล์**
       ⛔ คนละเรื่องกับ "พิมพ์ปีผิด" · ค่าอยู่ที่ `YEAR_MIN` ของ `api/partner.js` ที่เดียว */
    const be = await hit(rng("2569-11-25", "2569-12-15"));
    t("⑬ ④ ปี พ.ศ. (2569-11-25) ⇒ 400 พร้อมบอกช่วงปีที่รับ ⛔ ไม่ตอบเป็นช่วงที่ไม่มีข้อมูล",
      be.code === 400 && be.body.error === "range_required" && be.body.year_min === 2000 && be.body.year_max === 2100,
      be.code + " " + (be.body.error || "") + " " + be.body.year_min);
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

/* ───────── ⑭ ตัวเผยแพร่ feed `promo` — `api/ptnpub.js` กิ่ง feed:"promo" ──────────────
   เจ้าของสั่ง 13 ธ.ค. 69: *"เริ่มทำ promo ของบีดีต่อเลย"*
   ⚠️ ด่านสำคัญของบล็อกนี้คือ **"ไม่มีโปร" ต้องเป็นแถวจริง** และ **รอบต้องไม่ถูกเดา** */
{
  process.env.AUTH_SECRET = "test-secret-for-partner-only";
  const { sign, expiry } = await import("../lib/auth.js");
  const pub = await import("../api/ptnpub.js");
  const { run, cleanPromoRow, promoFp, promoOldRounds, PROWMAX, PKEEP, PROUNDS } = pub;
  const tk = (role, name) => sign({ u: name || role, role, name: name || role, exp: expiry() });

  /* รหัสและชื่อสมมติทั้งหมด — รีโปเป็นสาธารณะ */
  const PR = (o) => Object.assign({
    uni_code: "99990001", name: "สินค้าทดสอบ ก", pack_size: 12, pack_size_src: "master",
    has_promo: true, on_invoice_free_buy: 6, on_invoice_free_get: 1,
    on_invoice_discount_baht_per_case: null, off_invoice_rebate_baht_per_case: null,
    off_invoice_free_buy: null, off_invoice_free_get: null,
    has_rebate: false, has_free_price: false, is_fighting_rate: false, is_twin_pack: false,
    promo_window_text: null, promo_window_end: null, extra_terms: 0,
    terms_text: "สินค้าทดสอบ ก 12X500ML On-inv 6F1",
    bbf_buy_cases: null, bbf_free_cases: null, bbf_free_code: null, bbf_free_code_source: null,
  }, o || {});

  const io = (recs, opt) => {
    const o = opt || {};
    const st = { puts: [], dels: [], bodies: [] };
    const blobs = Object.keys(recs || {}).map(d => ({
      pathname: "bd-forpro-" + d + "-1765000000000-aa.json",
      url: "https://x/" + d + ".json", uploadedAt: "2026-12-12T00:00:00Z",
    })).concat(o.extra || []);
    return [st, {
      put: async (k, b) => { st.puts.push(k); st.bodies.push(JSON.parse(b)); return { url: "https://x/new" + st.puts.length }; },
      list: async (q) => ({ blobs: blobs.filter(b => b.pathname.indexOf((q && q.prefix) || "") === 0) }),
      del: async (u) => { st.dels.push(u); },
      fetch: async (u) => {
        if (o.unreadable) return { ok: false };
        const d = String(u).replace("https://x/", "").replace(".json", "");
        return { ok: true, json: async () => (recs || {})[d] || { feed: "promo", rows: [] } };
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
  process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token-not-real";
  const MGR = tk("manager", "ผู้จัดการ");

  /* ⑭a สิทธิ์ — แอดมิน/ผู้จัดการเท่านั้น (role manager ครอบ admin1-4 ตามกฎ 🧑) */
  {
    const [anon] = await post({ feed: "promo", order_round: "2026-12-08", rows: [PR()] }, null, {});
    t("⑭ ไม่มี token ⇒ 401", anon.code === 401, anon.code);
    const [rep] = await post({ feed: "promo", order_round: "2026-12-08", rows: [PR()] }, tk("sales", "CT11"), {});
    t("⑭ บัญชีเซลล์ ⇒ 403", rep.code === 403, rep.code);
  }

  /* ⑭b ต้องระบุ feed มาตรง ๆ — payload ที่ไม่บอกชื่อ = ของเส้นสต็อก (พฤติกรรมเดิม) */
  {
    const [r, st] = await post({ order_round: "2026-12-08", rows: [PR()] }, MGR, {});
    t("⑭ payload ที่ไม่ระบุ feed ⇒ ยังเป็นของเส้นสต็อก (แท็บเก่าทำงานได้เหมือนเดิม)",
      (st.puts[0] || "").indexOf("bd-forptn-") === 0 || r.code === 409,
      (st.puts[0] || "") + " " + r.code);
    const [r2, st2] = await post({ feed: "promo", order_round: "2026-12-08", rows: [PR()] }, MGR, {});
    t("⑭ feed:\"promo\" ⇒ เขียนลง prefix ของตัวเอง bd-forpro- ⛔ ไม่ใช่ของสองเส้นนั้น",
      r2.body.ok === true && (st2.puts[0] || "").indexOf("bd-forpro-2026-12-08-") === 0,
      (st2.puts[0] || "") + " " + JSON.stringify(r2.body && r2.body.error));
  }

  /* ⑭c ⛔ รอบต้องมาจริง ไม่เดาเป็นวันนี้ (กฎข้อ 22 ใช้กับเส้นของบีดีเอง) */
  /* ⚠️ `"2569-12-08"` อยู่ในลิสต์เพราะกำแพงปีอยู่ที่ `YEAR_MIN` ของ `api/partner.js` ที่เดียว
     แล้ว ⇒ ตัวเผยแพร่กับประตูต้องปฏิเสธปี พ.ศ. ด้วยกฎเดียวกัน ⛔ ไม่ใช่คนละชุด */
  for (const bad of [undefined, "", "2026-12-8", "08/12/2026", "2026-13-40", "2569-12-08"]) {
    const [r, st] = await post({ feed: "promo", order_round: bad, rows: [PR()] }, MGR, {});
    t("⑭ order_round ที่อ่านไม่ได้ (" + JSON.stringify(bad) + ") ⇒ 400 และไม่เขียนอะไรเลย",
      r.code === 400 && r.body.error === "bad_order_round" && st.puts.length === 0,
      r.code + " puts=" + st.puts.length);
  }

  /* ⑭d ว่าง = ปฏิเสธ ⛔ ห้ามเขียนทับของดีด้วยลิสต์ว่าง */
  {
    const [r, st] = await post({ feed: "promo", order_round: "2026-12-08", rows: [] }, MGR, {});
    t("⑭ rows ว่าง ⇒ 409 และไม่เขียนทับ", r.code === 409 && st.puts.length === 0, r.code);
    const [r2, st2] = await post({ feed: "promo", order_round: "2026-12-08", rows: [{ name: "ไม่มีรหัส" }] }, MGR, {});
    t("⑭ แถวที่ไม่มีรหัสสินค้าถูกตัด ⇒ เหลือศูนย์แถว ⇒ 409", r2.code === 409 && st2.puts.length === 0, r2.code);
    const [r3, st3] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: new Array(PROWMAX + 1).fill(PR()) }, MGR, {});
    t("⑭ เกินเพดานแถว ⇒ 413 และไม่เขียน", r3.code === 413 && st3.puts.length === 0, r3.code);
  }

  /* ⑭e allow-list — field แปลกปลอมต้องไม่ข้ามไปถึงคู่ค้า */
  {
    const [, st] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR({ cost_per_piece: 9.99, shop_code: "1234567", margin: 0.31 })] }, MGR, {});
    const j = JSON.stringify(st.bodies[0] || {});
    t("⑭ 🔒 field นอก allow-list (ต้นทุน/รหัสร้าน/มาร์จิ้น) ไม่เข้าก้อนเลย",
      j.indexOf("cost_per_piece") < 0 && j.indexOf("shop_code") < 0 && j.indexOf("1234567") < 0, "");
    t("⑭ as_of_order_round มาจากเซิร์ฟเวอร์ ⇒ ทุกแถวเป็นรอบเดียวกันเสมอ",
      (st.bodies[0].rows || []).every(r => r.as_of_order_round === "2026-12-08"), "");
  }
  {
    /* ไคลเอนต์เพี้ยนส่งรอบอื่นมาในแถว — เซิร์ฟเวอร์ต้องเขียนทับด้วยรอบของก้อน */
    const [, st] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR({ as_of_order_round: "2020-01-01" })] }, MGR, {});
    t("⑭ แถวที่พกรอบอื่นมา ถูกเขียนทับด้วยรอบของก้อน ⛔ ไม่ปนรอบ",
      st.bodies[0].rows[0].as_of_order_round === "2026-12-08", st.bodies[0].rows[0].as_of_order_round);
  }

  /* ⑭f ⛔ "ไม่มีโปร" ต้องว่างทุกช่อง **เงื่อนไขโปร** — สัญญาที่ขัดกับตัวเองคือสิ่งที่ห้ามส่ง
     🔻 **แต่ด่านนี้เคยกว้างเกินไป และนั่นคือตัวที่เข้ารหัสบั๊กเอาไว้** (แก้ 14 ธ.ค. 69):
        มันเคยบังคับให้ล้าง `terms_text` ด้วย ⇒ แถวที่ "ใบเขียนไว้แต่แปลไม่ออก" จะเงียบสนิท
        ทั้งที่ `terms_text` **มีอยู่เพื่อกรณีนี้โดยเฉพาะ** ⇒ ตอนนี้บังคับสองทาง:
        เลขเงื่อนไขต้องถูกล้าง **และ** ข้อความ/ธงที่เป็น "ใบเขียนอะไรไว้" ต้องรอด */
  {
    const [, st] = await post({ feed: "promo", order_round: "2026-12-08", rows: [
      PR({ uni_code: "99990009", has_promo: false, on_invoice_free_buy: 6, on_invoice_free_get: 1,
           is_fighting_rate: true, terms_text: "ไม่ควรมี", extra_terms: 3 }),
      PR(),
    ] }, MGR, {});
    const no = (st.bodies[0].rows || []).filter(r => r.uni_code === "99990009")[0] || {};
    t("⑭ has_promo:false ⇒ ช่องตัวเลขเงื่อนไขถูกล้างเป็นว่าง (ไม่ส่งตัวเลขที่ขัดกับตัวเอง)",
      no.on_invoice_free_buy === null && no.is_fighting_rate === false &&
      no.extra_terms === 0, JSON.stringify(no));
    t("⑭ 🔴 แต่ `terms_text` **ต้องรอด** — ตาข่ายนิรภัยที่มีไว้เพื่อกรณีนี้พอดี ห้ามล้าง",
      no.terms_text === "ไม่ควรมี", String(no.terms_text));
    t("⑭ แต่แถวนั้น **ยังอยู่ในก้อน** — 'ไม่มีโปร' เป็นข้อเท็จจริง ⛔ ไม่ใช่แถวที่หายไป",
      (st.bodies[0].rows || []).length === 2 && st.bodies[0].promo_rows === 1,
      (st.bodies[0].rows || []).length + " promo=" + st.bodies[0].promo_rows);
  }

  /* ⑭f2 🔴 **สามสถานะ ห้ามยุบเป็นสอง** — ฝั่ง Choice จับได้ 14 ธ.ค. 69 ว่า `has_promo:false`
     รวม "ไม่มีโปรจริง" เข้ากับ "แปลไม่ออก" · ตัวเขียนใช้ `poPromo` เป็นด่าน ⇒ ข้อความที่
     แปลไม่ออกไม่เคยถูกเก็บ ⇒ วัดแล้ว 8 แบบ และสองแบบคือโปรแถมจริง */
  {
    const [, st] = await post({ feed: "promo", order_round: "2026-12-08", rows: [
      PR({ uni_code: "99990011", has_promo: false, terms_unreadable: true,
           terms_text: "สินค้าทดสอบ ข (6+1)", promo_is_twin_pack: true,
           promo_window_start: "2026-11-25", promo_window_end: "2026-12-24" }),
      PR({ uni_code: "99990012", has_promo: false, terms_unreadable: false, terms_text: null }),
      PR(),
    ] }, MGR, {});
    const rs = st.bodies[0].rows || [];
    const u = rs.filter(r => r.uni_code === "99990011")[0] || {};
    const n = rs.filter(r => r.uni_code === "99990012")[0] || {};
    t("⑭ แปลไม่ออก ⇒ has_promo:false **+ terms_unreadable:true + terms_text มีค่า**",
      u.has_promo === false && u.terms_unreadable === true && !!u.terms_text, JSON.stringify(u));
    t("⑭ ไม่มีโปรจริง ⇒ has_promo:false + terms_unreadable:false ⇒ สองสถานะนี้แยกจากกันได้",
      n.has_promo === false && n.terms_unreadable === false, JSON.stringify(n));
    t("⑭ 🏷 แพ็คคู่ + ช่วงวัน **รอดบนแถวที่ไม่มีโปร** — ใบเขียนได้โดยไม่มีเงื่อนไขโปรเลย",
      u.promo_is_twin_pack === true && u.promo_window_start === "2026-11-25" &&
      u.promo_window_end === "2026-12-24", JSON.stringify(u));
    t("⑭ นับ terms_unreadable_rows **จากแถวที่เซิร์ฟเวอร์ประกอบเอง** ⛔ ไม่เชื่อไคลเอนต์",
      st.bodies[0].health.terms_unreadable_rows === 1, st.bodies[0].health.terms_unreadable_rows);
  }

  /* ⑭f3 🔤 แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังส่งชื่อเดิม `is_twin_pack` */
  {
    const [, st] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [{ uni_code: "99990013", has_promo: true, is_twin_pack: true }] }, MGR, {});
    t("⑭ 🔤 รับชื่อช่องเดิม `is_twin_pack` ด้วย ⛔ ไม่งั้นธงเป็น false ทุกแถวเงียบ ๆ",
      (st.bodies[0].rows || [])[0].promo_is_twin_pack === true,
      JSON.stringify((st.bodies[0].rows || [])[0]));
  }

  /* ⑭f4 ⛔ ช่วงวันกลับหัว ⇒ null ทั้งคู่ (ด่านชั้นที่สอง กันไคลเอนต์เพี้ยน/แท็บเก่า) */
  {
    const [, st] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR({ promo_window_start: "2026-12-25", promo_window_end: "2026-01-24" })] }, MGR, {});
    const r0 = (st.bodies[0].rows || [])[0] || {};
    t("⑭ ปลายช่วงอยู่ก่อนต้นช่วง ⇒ **null ทั้งคู่** ⛔ ไม่ส่งช่วงกลับหัว",
      r0.promo_window_start === null && r0.promo_window_end === null, JSON.stringify(r0));
  }

  /* ⑭f5 🏷 `terms_kept` — รอบที่อ่านด้วยกฎเก่าต้องอ่านว่า "ไม่รู้" ⛔ ไม่ใช่ "สะอาดทั้งใบ" */
  {
    const [, st1] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR()], terms_kept: true }, MGR, {});
    const [, st2] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR()] }, MGR, {});
    t("⑭ 🏷 terms_kept เดินทางมาถึงก้อนที่เก็บ · แท็บเก่าที่ไม่ส่งมา ⇒ false = ไม่รู้",
      st1.bodies[0].terms_kept === true && st2.bodies[0].terms_kept === false,
      st1.bodies[0].terms_kept + "/" + st2.bodies[0].terms_kept);
  }

  /* ⑭f6 🟨 **ใบระบายสีเองว่าแถมในบิล แต่บีดีอ่านเงื่อนไขไม่ออกเลย** (14 ธ.ค. 69)
     ⚠️ นับที่ไคลเอนต์ **โดยตั้งใจ** — แถบสีอยู่บน POSTATUS ของเบราว์เซอร์ ⛔ ไม่ได้อยู่ในแถว
        ที่ส่งขึ้นมา (ไม่มีช่องรายแถว เพราะใบไม่ได้ระบายทุกแถวที่มีของแถม ⇒ ธงรายแถวจะโกหก
        ในทางกลับกัน) ⇒ ด่านนี้บังคับว่า **ตัวเลขต้องเดินทางมาถึงก้อน และต้องเป็นจำนวนเต็มบวก** */
  {
    const [, s1] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR()], health: { form_marked_unexplained_rows: 3 } }, MGR, {});
    const [, s2] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR()], health: { form_marked_unexplained_rows: -9 } }, MGR, {});
    const [, s3] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR()] }, MGR, {});
    t("⑭ 🟨 form_marked_unexplained_rows เดินทางมาถึงก้อน · ค่าเพี้ยน ⇒ 0 · แท็บเก่าไม่ส่ง ⇒ 0",
      s1.bodies[0].health.form_marked_unexplained_rows === 3 &&
      s2.bodies[0].health.form_marked_unexplained_rows === 0 &&
      s3.bodies[0].health.form_marked_unexplained_rows === 0,
      [s1, s2, s3].map(s => s.bodies[0].health.form_marked_unexplained_rows).join("/"));
  }

  /* ⑭g อัตราส่วนต้องมาเป็นคู่ · เงิน/จำนวนที่ไม่รู้ ⇒ null ⛔ ไม่ใช่ 0 */
  {
    const a = cleanPromoRow(PR({ on_invoice_free_get: null }), "2026-12-08");
    t("⑭ ซื้อเท่าไหร่/แถมเท่าไหร่ ขาดข้างใดข้างหนึ่ง ⇒ null ทั้งคู่ (อัตราส่วนครึ่งเดียวอ่านไม่ได้)",
      a.on_invoice_free_buy === null && a.on_invoice_free_get === null, JSON.stringify([a.on_invoice_free_buy, a.on_invoice_free_get]));
    const b = cleanPromoRow(PR({ pack_size: 0, pack_size_src: "master" }), "2026-12-08");
    t("⑭ ไม่รู้ขนาดบรรจุ ⇒ pack_size null **และ** pack_size_src null (ที่มาของค่าที่ไม่มี ไม่มีความหมาย)",
      b.pack_size === null && b.pack_size_src === null, JSON.stringify([b.pack_size, b.pack_size_src]));
    const c = cleanPromoRow(PR({ pack_size: 12, pack_size_src: "เดามั่ว" }), "2026-12-08");
    t("⑭ pack_size_src ที่ไม่รู้จัก ⇒ null ⛔ ไม่ยัดเข้าค่าที่ใกล้เคียงที่สุด",
      c.pack_size_src === null, c.pack_size_src);
    const d = cleanPromoRow(PR({ on_invoice_discount_baht_per_case: 0 }), "2026-12-08");
    t("⑭ เงินเป็น 0 ⇒ null (ใบไม่ได้เขียนจำนวนมา ⛔ ไม่ใช่ 'ลด 0 บาท')",
      d.on_invoice_discount_baht_per_case === null, String(d.on_invoice_discount_baht_per_case));
  }

  /* ⑭h ตัวทานจาก BUM — การอนุมานต้องติดป้าย (กฎข้อ 42 กลับทิศ) */
  {
    const a = cleanPromoRow(PR({ bbf_buy_cases: 12, bbf_free_cases: 1, bbf_free_code: "",
      bbf_free_code_source: "assumed_self" }), "2026-12-08");
    t("⑭ BBF ที่ไฟล์ไม่ได้ระบุรหัสของแถม ⇒ ไม่มีรหัส ⇒ ที่มาเป็น null (ไม่ปล่อยป้ายลอย)",
      a.bbf_free_code === null && a.bbf_free_code_source === null,
      JSON.stringify([a.bbf_free_code, a.bbf_free_code_source]));
    const b = cleanPromoRow(PR({ bbf_buy_cases: 12, bbf_free_cases: 1, bbf_free_code: "99990001",
      bbf_free_code_source: "assumed_self" }), "2026-12-08");
    t("⑭ BBF ที่บีดีอนุมานว่าแถมตัวเอง ⇒ ติดป้าย assumed_self ⛔ ไม่ใช่ bum_file",
      b.bbf_free_code_source === "assumed_self", b.bbf_free_code_source);
    const c = cleanPromoRow(PR({ bbf_free_code: "99990002", bbf_free_code_source: "bum_file" }), "2026-12-08");
    t("⑭ ไม่มีบล็อก BBF เลย ⇒ รหัส/ที่มาเป็น null (ไม่รู้ ⛔ ไม่ใช่ 'ไม่มีของแถม')",
      c.bbf_free_code === null && c.bbf_free_code_source === null,
      JSON.stringify([c.bbf_free_code, c.bbf_free_code_source]));
  }

  /* ⑭i ลายนิ้วมือ — เทียบเฉพาะ *เงื่อนไข* ⛔ ไม่นับชื่อ/ขนาดบรรจุ/ตัวทาน */
  {
    const base = [cleanPromoRow(PR(), "2026-12-08")];
    const sameTerms = [cleanPromoRow(PR({ name: "ชื่อเปลี่ยน", pack_size: 24,
      terms_text: "ข้อความต่างออกไป", bbf_buy_cases: 12, bbf_free_cases: 1,
      bbf_free_code: "99990001", bbf_free_code_source: "bum_file" }), "2026-12-08")];
    const diff = [cleanPromoRow(PR({ on_invoice_free_get: 2 }), "2026-12-08")];
    t("⑭ ชื่อ/ขนาดบรรจุ/ตัวทานเปลี่ยน แต่เงื่อนไขเท่าเดิม ⇒ ลายนิ้วมือไม่เปลี่ยน",
      promoFp(base) === promoFp(sameTerms), promoFp(base) + " vs " + promoFp(sameTerms));
    t("⑭ เงื่อนไขเปลี่ยนจริง ⇒ ลายนิ้วมือเปลี่ยน", promoFp(base) !== promoFp(diff), "");
    const two = [cleanPromoRow(PR({ uni_code: "99990002" }), "2026-12-08"), base[0]];
    t("⑭ ลำดับแถวไม่ทำให้ลายนิ้วมือเปลี่ยน (เรียงก่อนเสมอ)",
      promoFp(two) === promoFp([two[1], two[0]]), "");
  }

  /* ⑭j เทียบกับ **รอบก่อนที่คนละวัน** ⛔ ไม่ใช่ก้อนใหม่สุด — ไม่งั้นเผยแพร่รอบเดิมซ้ำ
     จะกลายเป็น "เหมือนเดิม" เสมอ */
  {
    const prevRec = { feed: "promo", order_round: "2026-11-25",
      rows: [cleanPromoRow(PR(), "2026-11-25")], fp: promoFp([cleanPromoRow(PR(), "2026-11-25")]) };
    const [r1] = await post({ feed: "promo", order_round: "2026-12-08", rows: [PR()] }, MGR,
      { "2026-11-25": prevRec });
    t("⑭ เงื่อนไขเหมือนรอบก่อน ⇒ same_as_previous_round:true พร้อมบอกว่ารอบไหน",
      r1.body.same_as_previous_round === true && r1.body.previous_round === "2026-11-25",
      JSON.stringify([r1.body.same_as_previous_round, r1.body.previous_round]));
    const [r2] = await post({ feed: "promo", order_round: "2026-12-08",
      rows: [PR({ on_invoice_free_get: 3 })] }, MGR, { "2026-11-25": prevRec });
    t("⑭ เงื่อนไขเปลี่ยน ⇒ same_as_previous_round:false", r2.body.same_as_previous_round === false,
      String(r2.body.same_as_previous_round));
    /* เผยแพร่ **รอบเดิมซ้ำ** — ก้อนใหม่สุดคือรอบเดียวกัน ต้องไม่ถูกเอามาเทียบ */
    const selfRec = { feed: "promo", order_round: "2026-12-08",
      rows: [cleanPromoRow(PR({ on_invoice_free_get: 9 }), "2026-12-08")], fp: "ffffffffffffffff" };
    const [r3] = await post({ feed: "promo", order_round: "2026-12-08", rows: [PR()] }, MGR,
      { "2026-12-08": selfRec });
    t("⑭ เผยแพร่รอบเดิมซ้ำ ⇒ ไม่เอารอบตัวเองมาเทียบ ⇒ ไม่มีรอบก่อน ⇒ null",
      r3.body.same_as_previous_round === null && r3.body.previous_round === null,
      JSON.stringify([r3.body.same_as_previous_round, r3.body.previous_round]));
    /* อ่านรอบก่อนไม่ได้ ⇒ null **แต่ยังเขียน** (ก้อนนี้เป็นรอบเดียว ไม่มีอะไรเสี่ยง)
       ⚠️ สองทางที่ "อ่านไม่ได้" เกิดได้จริง และต้องขับทั้งคู่:
         ① ดาวน์โหลดก้อนไม่ได้ ⇒ `newestUnder` **กลืน exception เองแล้วคืน `{fail:true}`**
         ② ลิสต์ที่เก็บข้อมูลเองพัง ⇒ **โยน exception ออกมาจริง** ⇒ ต้องมี try/catch รับ
       🔑 ถ้าขับแต่ทาง ① ด่าน try/catch จะเป็นโค้ดที่ไม่มีใครตรวจ แล้ววันหนึ่งมีคนถอดทิ้ง
          (เจอจริงตอนถอดด่านทีละอัน: ถอด catch แล้วชุดทดสอบยังผ่านหมด) */
    const [r4, st4] = await post({ feed: "promo", order_round: "2026-12-08", rows: [PR()] }, MGR,
      { "2026-11-25": prevRec }, { unreadable: true });
    t("⑭ ① ดาวน์โหลดรอบก่อนไม่ได้ ⇒ same_as_previous_round:null **และยังเขียนรอบใหม่ต่อ**",
      r4.body.ok === true && r4.body.same_as_previous_round === null && st4.puts.length === 1,
      JSON.stringify([r4.body.ok, r4.body.same_as_previous_round, st4.puts.length]));
    {
      /* ② ลิสต์พังจริง — ต้อง **ยังเขียน** ⛔ ห้ามตอบ 503 แบบที่เส้น `sales` ทำ
         (กฎตระกูลเดียวกัน คำตอบตรงข้าม เพราะก้อนนี้เป็นรอบเดียว ไม่มีวันเก่าให้เสีย) */
      const res = mkRes();
      const st = { puts: [], dels: [], bodies: [] };
      let first = true;
      const i = {
        put: async (k, b) => { st.puts.push(k); st.bodies.push(JSON.parse(b)); return { url: "https://x/n" }; },
        list: async () => { if (first) { first = false; throw new Error("ลิสต์พัง"); } return { blobs: [] }; },
        del: async () => {}, fetch: async () => ({ ok: true, json: async () => ({}) }),
      };
      try {
        await run(mkReq({ method: "POST", body: { feed: "promo", order_round: "2026-12-08", rows: [PR()] },
          headers: { authorization: "Bearer " + MGR } }), res, i);
      } catch (e) { res.code = 500; res.body = { error: "crashed", why: String(e && e.message) }; }
      t("⑭ ② ลิสต์ที่เก็บข้อมูลพัง (โยน exception) ⇒ **ยังเขียนรอบใหม่** และตอบ null ⛔ ไม่ใช่ 503",
        res.body && res.body.ok === true && res.body.same_as_previous_round === null && st.puts.length === 1,
        (res.code || 0) + " " + JSON.stringify(res.body && (res.body.error || res.body.same_as_previous_round)) +
        " puts=" + st.puts.length);
    }
  }

  /* ⑭k หมุนสำเนาภายในรอบ และตัดรอบเก่า — นับถอยจากรอบใหม่สุดที่มีอยู่ ⛔ ไม่ใช่นาฬิกา */
  {
    const many = {}; for (let i = 1; i <= 6; i++) many["2026-10-0" + i] = { feed: "promo", rows: [], fp: "x" };
    const o = promoOldRounds(Object.keys(many).map(d => d + "-1765000000000-aa.json"), 3);
    t("⑭ promoOldRounds เก็บ 3 รอบใหม่สุด ⇒ ตัด 3 รอบเก่า",
      o.drop.join(",") === "2026-10-01,2026-10-02,2026-10-03", o.drop.join(","));
    t("⑭ ⛔ รอบใหม่สุดไม่ถูกตัดไม่ว่ากฎจะว่าอะไร (keep = 0)",
      promoOldRounds(Object.keys(many).map(d => d + "-1.json"), 0).drop.indexOf("2026-10-06") < 0, "");
    t("⑭ ชื่อก้อนที่อ่านไม่ออก ⇒ เก็บไว้และนับ ⛔ ไม่ลบ",
      promoOldRounds(["ขยะ.json", "2026-10-01-1.json", "2026-10-02-1.json"], 1).bad.join(",") === "ขยะ.json",
      JSON.stringify(promoOldRounds(["ขยะ.json", "2026-10-01-1.json"], 1).bad));
    /* ⚠️ fixture ต้องไม่ใช้เดือนปัจจุบัน ไม่งั้น "นับจากรอบใหม่สุด" กับ "นับจากนาฬิกา"
       ให้คำตอบเดียวกัน แล้วด่านจะผ่านทั้งสองแบบโดยไม่ได้ตรวจอะไร (บทเรียน spord) */
    t("⑭ และกฎนับถอยจากรอบใหม่สุด ไม่อ้างอิงนาฬิกา (fixture เป็นเดือน ต.ค. 69)",
      promoOldRounds(["2026-10-05-1.json", "2026-10-06-1.json"], 1).drop.join(",") === "2026-10-05", "");
    const extra = [];
    for (let i = 1; i <= PKEEP + 2; i++) extra.push({
      pathname: "bd-forpro-2026-12-08-" + i + "-aa.json", url: "https://x/c" + i + ".json",
      uploadedAt: "2026-12-0" + i + "T00:00:00Z" });
    const [, st] = await post({ feed: "promo", order_round: "2026-12-08", rows: [PR()] }, MGR, {}, { extra });
    t("⑭ หมุนสำเนาเหลือ PKEEP ใบ **ภายในรอบนี้เท่านั้น**",
      st.dels.length > 0 && st.dels.every(u => /c\d/.test(u)), st.dels.join(","));
  }
  if (keepBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
  else process.env.BLOB_READ_WRITE_TOKEN = keepBlob;
}

/* ───────── ⑮ ประตูคู่ค้าของ feed `promo` — `api/ptnpromo.js` ─────────────────────────── */
{
  const fs = await import("node:fs");
  const pm = await import("../api/ptnpromo.js");
  const { run, OUT, pickRow, roundsOf } = pm;

  /* ⑮a เอื้อมไม่ถึง ไม่ใช่การกรอง */
  const code = fs.readFileSync(new URL("../api/ptnpromo.js", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  t("⑮ api/ptnpromo.js ไม่แตะ bd-data-* เลย แม้แค่อ่าน", code.indexOf("bd-data-") < 0, "");
  t("⑮ api/ptnpromo.js ไม่ import newestReal / snapPut / jrnPut",
    !/newestReal|snapPut|jrnPut/.test(code), "");
  t("⑮ ลิสต์ FORPRO_PREFIX เส้นเดียว (ไม่มี prefix อื่นในไฟล์)",
    /FORPRO_PREFIX/.test(code) && !/FORPTN_PREFIX|FORSAL_PREFIX|PRICE(HS|BUM)_PREFIX|ORDTRK_PREFIX/.test(code), "");
  t("⑮ ⛔ ไม่ส่ง header CORS (server-to-server เท่านั้น)",
    !/access-control-allow/i.test(code) && /no-store/.test(code), "");
  t("⑮ การตรวจ token import มาจาก api/partner.js ไม่เขียนซ้ำ (one rulebook)",
    /from\s+"\.\/partner\.js"/.test(code) && !/timingSafeEqual/.test(code), "");
  t("⑮ และ api/partner.js ยังไม่ import @vercel/blob / lib/snapshot.js (กฎข้อ ① ไม่ถูกปลด)",
    !/@vercel\/blob|lib\/snapshot/.test(
      fs.readFileSync(new URL("../api/partner.js", import.meta.url), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")), "");

  /* ⑮b allow-list */
  /* ⚠️ 24 → **26** เมื่อ 14 ธ.ค. 69: เพิ่ม `promo_window_start` + `terms_unreadable`
     และเปลี่ยนชื่อ `is_twin_pack` → `promo_is_twin_pack` (ทำได้เพราะสวิตช์ยังไม่เปิด) */
  t("⑮ OUT มี 26 ช่องตรงกับ FIELDS-PROMO.md", OUT.length === 26 &&
    OUT[0] === "uni_code" && OUT.indexOf("as_of_order_round") === 25, OUT.length);
  t("⑮ 🔤 ไม่มีชื่อเดิม `is_twin_pack` ในคำตอบแล้ว · มี `promo_is_twin_pack` แทน",
    OUT.indexOf("is_twin_pack") < 0 && OUT.indexOf("promo_is_twin_pack") >= 0, OUT.join(","));
  t("⑮ มีช่องที่แยก 'แปลไม่ออก' ออกจาก 'ไม่มีโปร' และช่องต้นช่วงวัน",
    OUT.indexOf("terms_unreadable") >= 0 && OUT.indexOf("promo_window_start") >= 0, "");
  t("⑮ pickRow ไม่ปล่อย field นอก allow-list ออกไป",
    Object.keys(pickRow({ uni_code: "1", cost: 9, shop: "x" })).indexOf("cost") < 0, "");
  t("⑮ pickRow เติม null ให้ช่องที่ก้อนเก่าไม่มี (ไม่ใช่ undefined ที่หายไปจาก JSON)",
    pickRow({ uni_code: "1" }).bbf_free_code === null, "");
  t("⑮ roundsOf อ่านรอบจาก **ชื่อก้อน** ⇒ ไม่ต้องดาวน์โหลดอะไรเลย",
    roundsOf([{ pathname: "bd-forpro-2026-12-08-1.json" },
      { pathname: "bd-forpro-2026-11-25-1.json" },
      { pathname: "bd-forpro-2026-12-08-2.json" },
      { pathname: "ขยะ.json" }], "bd-forpro-").join(",") === "2026-11-25,2026-12-08",
    roundsOf([{ pathname: "bd-forpro-2026-12-08-1.json" }], "bd-forpro-").join(","));

  /* ⑮c ของปลอมแทนที่เก็บข้อมูล */
  const ROW = { uni_code: "99990001", name: "สินค้าทดสอบ ก", pack_size: 12,
    pack_size_src: "master", has_promo: true, on_invoice_free_buy: 6, on_invoice_free_get: 1,
    on_invoice_discount_baht_per_case: null, off_invoice_rebate_baht_per_case: null,
    off_invoice_free_buy: null, off_invoice_free_get: null, has_rebate: false,
    has_free_price: false, is_fighting_rate: false, is_twin_pack: false,
    promo_window_text: null, promo_window_end: null, extra_terms: 0,
    terms_text: "สินค้าทดสอบ ก 12X500ML On-inv 6F1", bbf_buy_cases: null, bbf_free_cases: null,
    bbf_free_code: null, bbf_free_code_source: null, as_of_order_round: "2026-12-08" };
  const REC = { feed: "promo", order_round: "2026-12-08", rows: [ROW], n: 1, promo_rows: 1,
    fp: "aaaa", same_as_previous_round: false, previous_round: "2026-11-25", bum_loaded: true,
    health: { multi_term_rows: 0, no_name_rows: 0, no_pack_size_rows: 0, bbf_rows: 0, bbf_assumed_rows: 0 },
    kinds: { on_free: 1, on_discount: 0, off_rebate: 0, off_free: 0, rebate_flag: 0,
      free_price: 0, fighting_rate: 0, twin_pack: 0 }, up: 1765000000000 };
  const store = (recs, opt) => {
    const o = opt || {};
    const blobs = Object.keys(recs || {}).map(d => ({
      pathname: "bd-forpro-" + d + "-1765000000000-aa.json",
      url: "https://x/" + d + ".json", uploadedAt: "2026-12-12T00:00:00Z" }));
    const listFn = async (q) => ({ blobs: blobs.filter(b => b.pathname.indexOf((q && q.prefix) || "") === 0) });
    const fetchFn = async (u) => o.unreadable ? { ok: false }
      : { ok: true, json: async () => (recs || {})[String(u).replace("https://x/", "").replace(".json", "")] };
    return [listFn, fetchFn];
  };
  /* ⚠️ ครอบ try ไว้ เพราะด่านที่ถอดออกแล้วต้อง **รายงาน** ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง */
  const hit = async (req, recs, opt) => {
    const res = mkRes(); const [l, g] = store(recs, opt);
    try { await run(req, res, l, g); }
    catch (e) { res.code = 500; res.body = { error: "crashed", why: String(e && e.message) }; }
    return res;
  };
  const keepBlob = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token-not-real";
  const RECS = { "2026-12-08": REC, "2026-11-25": Object.assign({}, REC, { order_round: "2026-11-25" }) };

  const m405 = await hit(auth({ method: "POST", query: {} }), RECS);
  t("⑮ POST ⇒ 405 (ไม่มีเส้นไหนให้เขียนเข้ามา)", m405.code === 405, m405.code);
  {
    const k = process.env.PARTNER_TOKEN_IN; delete process.env.PARTNER_TOKEN_IN;
    const r = await hit(auth({ query: {} }), RECS);
    process.env.PARTNER_TOKEN_IN = k;
    t("⑮ ไม่ตั้ง PARTNER_TOKEN_IN ⇒ 501 (ไม่ใช่ 401 — ไม่ใช่ความผิดคนเรียก)",
      r.code === 501 && r.body.error === "not_configured", r.code);
  }
  t("⑮ ไม่มี token / token ผิด ⇒ 401 ข้อความเดียวกัน",
    (await hit(mkReq({ query: {} }), RECS)).code === 401 &&
    (await hit(mkReq({ query: {}, headers: { authorization: "Bearer wrong" } }), RECS)).code === 401, "");

  /* ⑮d สวิตช์เดียวคือ FEEDS — **เปิดแล้ว 14 ธ.ค. 69** หลัง Choice เคาะชื่อช่อง 26 ช่อง (กฎข้อ 21)
     ⇒ ทุกด่านข้างล่างต้องไม่ผูกกับค่าของสวิตช์ แต่ผูกกับกฎที่จริงไม่ว่าสวิตช์จะอยู่สถานะไหน */
  const fp = FEEDS.filter(x => x.r === "promo")[0];
  t("⑮ FEEDS มีเส้น promo และคำอธิบายระบุฝั่งไว้เอง (กฎข้อ 16)",
    !!fp && /บีดีซื้อจากยูนิลีเวอร์/.test(fp.what) && /ไม่ใช่โปรที่บีดีให้ Choice/.test(fp.what),
    JSON.stringify(fp && fp.what));
  t("⑮ ✅ เปิดแล้ว (Choice ยืนยัน 26 ช่อง 14 ธ.ค. 69) และ `needs` ต้องว่าง ⛔ ไม่มีของค้าง",
    !!fp && fp.open === true && !fp.needs, JSON.stringify(fp && { o: fp.open, n: fp.needs }));
  t("⑮ คำอธิบาย ⛔ ห้ามอ้างว่า 'ยังไม่ได้สร้างเส้นนี้' (ผิดทันทีที่เขียนเส้นเสร็จ — กฎข้อ 30)",
    !!fp && !/ยังไม่ได้สร้าง/.test(JSON.stringify(fp)),
    JSON.stringify(fp && fp.needs));
  t("⑮ `note` บอกความต่างของสองสวิตช์ (เปิดแล้ว ≠ มีข้อมูลแล้ว — กฎข้อ 45)",
    !!fp && /not_published_yet/.test(fp.note || "") && /ใบสั่งซื้อ/.test(fp.note || ""),
    JSON.stringify(fp && fp.note));
  /* ⚠️⚠️ **ปิดชั่วคราวเพื่อขับกิ่ง "ยังไม่เปิด" ไม่ว่าสวิตช์จริงจะเปิดอยู่หรือไม่**
     🔻 ด่านนี้เคยเขียนว่า `!fp.open ? (...) : true` ⇒ **เงียบไปเองทันทีที่เปิดเส้น** ซึ่งเป็น
        บทเรียนที่ §⑩ และ §⑬ แก้ไปแล้วทั้งคู่ แต่ §⑮ ยังค้างอยู่ — เจอตอนตรวจก่อนพลิกสวิตช์
        14 ธ.ค. 69 ⇒ **ด่านที่ผูกกับสวิตช์จริงคือด่านที่ไม่มีใครตรวจในวันที่สถานะเปลี่ยน** */
  {
    const was = fp.open; fp.open = false;
    const r = await hit(auth({ query: {} }), RECS);
    t("⑮ ปิดสวิตช์ ⇒ 503 พร้อมเหตุผล ⛔ ไม่ใช่ 200 พร้อม rows ว่าง",
      r.code === 503 && r.body.error === "feed_not_open" && !r.body.rows && !!r.body.why,
      r.code + " " + JSON.stringify(r.body && r.body.error));
    fp.open = was;
  }

  /* ⑮e เปิดสวิตช์ชั่วคราวเพื่อขับกิ่งข้อมูล แล้วคืนค่าเดิม
     ⚠️ ด่านที่ผูกกับสวิตช์จริงจะกลายเป็นด่านที่ไม่มีใครตรวจในวันที่เปิดเส้น ⇒ ทำทั้งสองทาง */
  const wasOpen = fp.open;
  fp.open = true;
  try {
    const ok = await hit(auth({ query: {} }), RECS);
    t("⑮ เปิดแล้ว ⇒ 200 และตอบรอบล่าสุดเมื่อไม่ได้ระบุ ?round=",
      ok.code === 200 && ok.body.ok === true && ok.body.order_round_date === "2026-12-08",
      ok.code + " " + JSON.stringify(ok.body && ok.body.order_round_date));
    envShape("⑮", ok.body, ["rounds_available"]);
    t("⑮ unit เป็น **ข้อความ/ค่าเดียว ไม่ใช่ object** และเป็น null ของเส้นนี้ (กฎข้อ 54)",
      ok.body.unit === null && typeof ok.body.unit !== "object" || ok.body.unit === null,
      JSON.stringify(ok.body.unit));
    t("⑮ และบอกเหตุผลของ null ไว้ใน unit_rules ⛔ ห้ามยุบกับเหตุผลของ choice.promo",
      /ไม่มีจำนวนสินค้า/.test((ok.body.unit_rules || {}).unit_why || "") &&
      /ห้ามยุบสองเหตุผล/.test((ok.body.unit_rules || {}).unit_why || ""),
      JSON.stringify((ok.body.unit_rules || {}).unit_why || "").slice(0, 60));
    t("⑮ unit_rules บอกว่าเงินเป็นบาทต่อลัง และต่อชิ้นต้องหารด้วย pack_size",
      /บาทต่อลัง/.test((ok.body.unit_rules || {}).money_rule || "") &&
      /pack_size/.test((ok.body.unit_rules || {}).money_rule || ""), "");
    t("⑮ unit_rules ห้ามบวก on-invoice กับ off-invoice",
      /ห้ามบวก/.test((ok.body.unit_rules || {}).on_vs_off_rule || ""), "");
    t("⑮ complete_through เป็นค่าเดียว (ข้อความวันที่) ⛔ ไม่ใช่ object (กฎข้อ 30)",
      typeof ok.body.complete_through === "string" && ok.body.complete_through === "2026-12-08",
      JSON.stringify(ok.body.complete_through));
    t("⑮ rounds_available บอกทุกรอบที่บีดีมี ⇒ คู่ค้าไม่ต้องเดา",
      (ok.body.rounds_available || []).join(",") === "2026-11-25,2026-12-08",
      JSON.stringify(ok.body.rounds_available));
    t("⑮ scope_note แยกสามสถานะ: มีโปร / ไม่มีโปรจริง / ไม่อยู่ใน feed",
      /has_promo:false/.test(ok.body.scope_note || "") &&
      /ไม่มีแถวเลย/.test(ok.body.scope_note || "") &&
      /ไม่ใช่ข้อมูลตกหล่น/.test(ok.body.scope_note || ""), "");
    /* 🔴 14 ธ.ค. 69 — สามสถานะกลายเป็นสี่ และ `scope_note` ต้องพูดถึง `terms_unreadable` ด้วย
       ไม่งั้นคู่ค้าอ่าน `has_promo:false` เป็นข้อเท็จจริงทั้งที่บางแถวแปลว่า "แปลไม่ออก" */
    t("⑮ 🔴 scope_note แยก 'ไม่มีโปรจริง' ออกจาก 'ใบเขียนไว้แต่แปลไม่ออก' ด้วย",
      /terms_unreadable:true/.test(ok.body.scope_note || "") &&
      /terms_unreadable:false/.test(ok.body.scope_note || ""), "");
    t("⑮ 📦 ประกาศเพดานแถวไว้ให้เครื่องอ่าน ⛔ ไม่ใช่ให้ไปโดน 413 ก่อนถึงจะรู้",
      ok.body.row_cap === 5000 && /ไม่ส่งครึ่งเดียว/.test(ok.body.row_cap_note || ""),
      String(ok.body.row_cap));
    t("⑮ 🏷 health แยก 'แปลไม่ออกกี่รหัส' ออกจาก 'รู้ไหมว่ากี่รหัส' (กฎ peHasPm)",
      (ok.body.health || {}).terms_unreadable_rows === 0 &&
      typeof (ok.body.health || {}).terms_unreadable_known === "boolean",
      JSON.stringify((ok.body.health || {}).terms_unreadable_known));
    /* 🟨 14 ธ.ค. 69 — สถานะที่ห้า: ใบระบายสีเองว่าแถมในบิล แต่บีดีอ่านเงื่อนไขไม่ออกเลย
       ⇒ แถวพวกนั้นออกไปว่า has_promo:false + terms_unreadable:false ซึ่งอ่านว่า "ไม่มีโปรจริง"
       ⇒ ประตูต้องส่งตัวเลขนี้ **และ** `scope_note` ต้องยกเว้นไว้ ไม่งั้นตารางสถานะโกหก */
    t("⑮ 🟨 health ส่ง form_marked_unexplained_rows (ใบบอกเองว่ามีโปร แต่เราอ่านไม่ออก)",
      typeof (ok.body.health || {}).form_marked_unexplained_rows === "number",
      JSON.stringify((ok.body.health || {}).form_marked_unexplained_rows));
    t("⑮ 🟨 scope_note ยกเว้นไว้ว่าเลขนั้น > 0 ⇒ ห้ามอ่านรอบนั้นว่า 'ไม่มีโปร' แบบเหมารวม",
      /form_marked_unexplained_rows/.test(ok.body.scope_note || ""), "");
    t("⑮ side/side_note ประกาศฝั่งให้เครื่องอ่าน ⛔ ไม่ใช่เขียนแต่ในเอกสาร",
      ok.body.side === "bd_buys_from_unilever" && /ไม่ใช่โปรที่บีดีให้ Choice/.test(ok.body.side_note || ""),
      ok.body.side);
    t("⑮ ส่ง basis (PROMO_BASIS) มากับคำตอบ ⇒ ประตูกับ meta เถียงกันเองไม่ได้",
      !!ok.body.basis && ok.body.basis.side === "bd_buys_from_unilever" &&
      /ตัวทาน/.test((ok.body.basis.cross_check || {}).measured || ""), "");
    t("⑮ cross_check_from_bum บอกว่าตัวทานมาหรือไม่มา (ไม่รู้ ≠ ไม่มี)",
      ok.body.cross_check_from_bum === true, String(ok.body.cross_check_from_bum));
    t("⑮ health.ok ตอบแค่ 'ใช้เป็นตัวตั้งได้ไหม' และมี ok_note กำกับ",
      (ok.body.health || {}).ok === true && /ไม่ได้แปลว่าเงื่อนไขครบ/.test((ok.body.health || {}).ok_note || ""), "");
    t("⑮ same_as_previous_round สามสถานะ และบอกว่ารอบก่อนคือรอบไหน",
      ok.body.same_as_previous_round === false && ok.body.previous_round === "2026-11-25",
      JSON.stringify([ok.body.same_as_previous_round, ok.body.previous_round]));
    t("⑮ ⛔ ไม่มีรหัสหรือชื่อร้าน และไม่มีคำว่า cost/margin ในคำตอบ",
      !/shop|outlet|ร้าน|cost|margin|markup/i.test(JSON.stringify(ok.body.rows)), "");

    /* ⑮f ขอรอบที่มี / รอบที่ไม่มี / รูปแบบเพี้ยน */
    const r2 = await hit(auth({ query: { round: "2026-11-25" } }), RECS);
    t("⑮ ?round= รอบที่มี ⇒ ตอบรอบนั้นเป๊ะ ๆ",
      r2.code === 200 && r2.body.order_round_date === "2026-11-25", JSON.stringify(r2.body.order_round_date));
    const r3 = await hit(auth({ query: { round: "2026-10-01" } }), RECS);
    t("⑮ ?round= รอบที่ไม่มี ⇒ **404 พร้อมลิสต์รอบที่มี** ⛔ ไม่หยิบรอบใกล้เคียงมาตอบ",
      r3.code === 404 && r3.body.error === "round_not_found" &&
      (r3.body.rounds_available || []).length === 2 && !r3.body.rows,
      r3.code + " " + JSON.stringify(r3.body && r3.body.error));
    const r4 = await hit(auth({ query: { round: "2026-12-8" } }), RECS);
    t("⑮ ?round= รูปแบบเพี้ยน ⇒ 400 ⛔ ไม่ซ่อมให้ (prefix เพี้ยนจะกลืนรอบอื่น)",
      r4.code === 400 && r4.body.error === "bad_round", r4.code);
    t("⑮ ⛔ ไม่รับ from/to — เส้นนี้ไม่ใช่อนุกรมเวลา",
      (await hit(auth({ query: { from: "2026-12-01", to: "2026-12-31" } }), RECS)).code === 200, "");

    /* ⑮g ยังไม่เผยแพร่ / อ่านไม่ได้ / ก้อนว่าง — ทั้งสามห้ามตอบ 200 พร้อม rows ว่าง */
    const e1 = await hit(auth({ query: {} }), {});
    t("⑮ ยังไม่เคยเผยแพร่ ⇒ 503 not_published_yet และบอกว่าต้องอัพใบสั่งซื้อ",
      e1.code === 503 && e1.body.error === "not_published_yet" && /ใบสั่งซื้อ/.test(e1.body.why || "") && !e1.body.rows,
      e1.code + " " + JSON.stringify(e1.body && e1.body.error));
    const e2 = await hit(auth({ query: {} }), RECS, { unreadable: true });
    t("⑮ อ่านก้อนไม่ได้ ⇒ 503 read_failed และบอกว่าข้อมูลไม่ได้หาย",
      e2.code === 503 && e2.body.error === "read_failed" && /ไม่ได้หาย/.test(e2.body.why || "") && !e2.body.rows,
      e2.code + " " + JSON.stringify(e2.body && e2.body.error));
    const e3 = await hit(auth({ query: {} }), { "2026-12-08": { feed: "promo", rows: [] } });
    t("⑮ ก้อนอ่านได้แต่ไม่มีแถว ⇒ 503 published_empty ⛔ ไม่ใช่ 'ยูนิลีเวอร์ไม่ให้โปร'",
      e3.code === 503 && e3.body.error === "published_empty" && /ไม่ได้หมายความว่า/.test(e3.body.why || ""),
      e3.code + " " + JSON.stringify(e3.body && e3.body.error));
  } finally { fp.open = wasOpen; }
  if (keepBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
  else process.env.BLOB_READ_WRITE_TOKEN = keepBlob;

  /* ⑮h meta ต้องประกาศนิยามและที่อยู่ของเส้นนี้ */
  const mb = metaBody();
  t("⑮ meta ส่ง promo_basis (กฎอยู่ในเอกสารที่เครื่องอ่าน ⛔ ไม่ใช่ในจดหมาย)",
    !!mb.promo_basis && mb.promo_basis.side === "bd_buys_from_unilever", "");
  /* ---- 🔴 14 ธ.ค. 69: สี่ข้อที่ต้องประกาศไว้ให้ **เครื่องอ่าน** ไม่ใช่เขียนแต่ในจดหมาย ---- */
  {
    const pb = mb.promo_basis || {};
    const stt = pb.states || {};
    t("⑮ 🔴 basis ประกาศสี่สถานะ และแยก 'ไม่มีโปรจริง' ออกจาก 'แปลไม่ออก'",
      /terms_unreadable:false/.test(stt.has_promo_false_readable || "") &&
      /terms_unreadable:true/.test(stt.has_promo_false_unreadable || "") &&
      !!stt.no_row_at_all, JSON.stringify(Object.keys(stt)));
    t("⑮ 🔴 และเตือนว่า terms_unreadable_rows:0 ของรอบเก่า **แปลว่าไม่รู้**",
      /ไม่รู้/.test(stt.unreadable_count_caveat || "") &&
      /terms_unreadable_known/.test(stt.unreadable_count_caveat || ""), "");
    /* 🟨 สถานะที่ห้า — ด่านนี้บังคับสามอย่างที่คู่ค้าต้องอ่านได้เอง: เลขนี้ > 0 แปลว่าอะไร ·
       ทำไมถึง **ไม่มีธงรายแถว** · และผลการวัดวันนี้คือ 0 (ตาข่าย ⛔ ไม่ใช่การซ่อม) */
    t("⑮ 🟨 basis ประกาศสถานะที่ห้า: ใบระบายสีเองว่ามีโปร แต่บีดีอ่านเงื่อนไขไม่ออก",
      /form_marked_unexplained_rows/.test(stt.form_marked_unexplained || "") &&
      /ห้ามอ่านแบบนั้น/.test(stt.form_marked_unexplained || "") &&
      /ไม่มีธงรายแถว/.test(stt.form_marked_unexplained || ""),
      JSON.stringify(Object.keys(stt)));
    t("⑮ 🔤 basis บอกความหมายของ promo_is_twin_pack และว่า ⛔ ไม่ใช่เรื่องบรรจุภัณฑ์",
      /ไม่ใช่/.test(pb.twin_pack_meaning || "") && /pack_size/.test(pb.twin_pack_meaning || ""), "");
    t("⑮ 🙏 basis บอกตรง ๆ ว่า **ใบไม่เขียนรหัสของแถมฝั่ง on-invoice** ⛔ ไม่ให้เขาอนุมานเอง",
      /ไม่เคยเขียนรหัสของแถม/.test(pb.on_invoice_free_code || "") &&
      /ห้ามอนุมานว่าแถมตัวเอง/.test(pb.on_invoice_free_code || ""), "");
    t("⑮ 📅 basis บอกว่าเดาปีของช่วงวันจาก **รอบ** ⛔ ไม่ใช่จากนาฬิกา (กฎ lib/archive.js ③)",
      /as_of_order_round/.test((pb.promo_window || {}).year_rule || "") &&
      /ไม่ใช่จากวันที่ประกอบก้อน/.test((pb.promo_window || {}).year_rule || ""), "");
    t("⑮ 📅 และห้ามส่งช่วงกลับหัว — ส่ง null ทั้งคู่",
      /null ทั้งคู่/.test((pb.promo_window || {}).reversed_rule || ""), "");
  }
  t("⑮ 📦 meta ประกาศเพดานแถวของทุกเส้น (ฝั่ง Choice ขอหลักข้อนี้กับเส้น sales เอง)",
    (mb.row_caps || {}).values && mb.row_caps.values.promo_publish === 5000 &&
    mb.row_caps.values.sales_answer === 20000 &&
    /413/.test(mb.row_caps.answer_note || "") &&
    /หายไปจาก feed/.test(mb.row_caps.publish_note || ""), JSON.stringify(mb.row_caps));
  t("⑮ meta.complete_through มี promo ด้วย และยังเป็น null ทุกตัว (meta ไม่อ่านฐานข้อมูล)",
    Object.prototype.hasOwnProperty.call(mb.complete_through, "promo") &&
    mb.complete_through.promo === null, JSON.stringify(mb.complete_through));
  t("⑮ meta.feeds ชี้ path ของ promo ไปไฟล์ของมันเอง",
    ((mb.feeds || []).filter(r => r.r === "promo")[0] || {}).path === "/api/partner/v1/promo",
    JSON.stringify((mb.feeds || []).filter(r => r.r === "promo")));
  const wp2 = await call(auth({ query: { r: "promo" } }));
  t("⑮ เรียก api/partner?r=promo ตรง ๆ ⇒ บอกว่าเรียกผิดเส้นทาง พร้อมบอก path",
    wp2.body && wp2.body.error === "wrong_path" && /v1\/promo/.test(JSON.stringify(wp2.body)),
    wp2.code + " " + JSON.stringify(wp2.body && wp2.body.error));
  const vj2 = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const rw2 = vj2.rewrites || [];
  const iP = rw2.findIndex(x => x.source === "/api/partner/v1/promo");
  const iG2 = rw2.findIndex(x => x.source === "/api/partner/v1/:r");
  t("⑮ vercel.json มี rewrite /api/partner/v1/promo → /api/ptnpromo",
    iP >= 0 && rw2[iP].destination === "/api/ptnpromo", JSON.stringify(rw2[iP]));
  t("⑮ และอยู่ก่อนเส้นรวม /api/partner/v1/:r (match ตัวแรกชนะ)", iP >= 0 && iG2 >= 0 && iP < iG2,
    iP + "<" + iG2);
  /* ⚠️ จำนวนเส้นที่ปิดอยู่ **นับจาก FEEDS เอง ⛔ ไม่ฝังเลข** */
  t("⑮ เส้นที่ยังไม่เปิดทุกเส้นมี needs บอกเหตุผล (ไม่มีเส้นไหนปิดเงียบ ๆ)",
    FEEDS.filter(x => !x.open).every(x => (x.needs || "").length > 20),
    FEEDS.filter(x => !x.open).map(x => x.r).join(","));
}

/* ⑯ feed `catalog` ของบีดี — รายชื่อสินค้าจาก Product Master (เพิ่ม 21 ธ.ค. 69)
   ให้หน้าจับคู่สินค้าฝั่ง Choice ดึงเองแทนการอัพไฟล์ · ⛔ ไม่มีราคา/ทุน · ไม่แตะ bd-data-* */
{
  const fs = await import("node:fs");
  const snap = await import("../lib/snapshot.js");
  const cat = await import("../api/ptncat.js");
  const pub = await import("../api/ptnpub.js");
  process.env.AUTH_SECRET = "test-secret-for-partner-only";
  const { sign, expiry } = await import("../lib/auth.js");
  const tk = (role, name) => sign({ u: name || role, role, name: name || role, exp: expiry() });

  /* ⑯a เอื้อมไม่ถึง */
  const code = fs.readFileSync(new URL("../api/ptncat.js", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  t("⑯ api/ptncat.js ไม่แตะ bd-data-* และไม่ import newestReal/snapPut/jrnPut",
    code.indexOf("bd-data-") < 0 && !/newestReal|snapPut|jrnPut/.test(code), "");
  t("⑯ ลิสต์ FORCAT_PREFIX เส้นเดียว",
    /FORCAT_PREFIX/.test(code) && !/FORPTN_PREFIX|FORSAL_PREFIX|FORPRO_PREFIX|PRICE(HS|BUM)_PREFIX/.test(code), "");
  t("⑯ token import จาก api/partner.js · ไม่มี CORS", /from\s+"\.\/partner\.js"/.test(code) &&
    !/timingSafeEqual/.test(code) && !/access-control-allow/i.test(code), "");
  const P = Object.keys(snap).filter(k => /_PREFIX$/.test(k)).map(k => snap[k]).filter(v => typeof v === "string");
  t("⑯ bd-forcat- ไม่ชนกับ prefix อื่น (ไม่มีใครเป็นคำนำหน้าของใคร)",
    P.filter(p => p !== snap.FORCAT_PREFIX).every(p => p.indexOf(snap.FORCAT_PREFIX) !== 0 && snap.FORCAT_PREFIX.indexOf(p) !== 0),
    P.join(","));

  /* ⑯b allow-list ของแถว */
  t("⑯ pickRow ตัดเหลือ 7 ช่อง (ราคาที่หลงมาในช่องที่ 7 ไม่หลุด)",
    JSON.stringify(cat.pickRow(["99990001", "สินค้า ก", 0, 0, 12, "Active", 999.5], 1, 1)) ===
    JSON.stringify(["99990001", "สินค้า ก", 0, 0, 12, "Active", ""]), "");
  t("⑯ pickRow ขนาดบรรจุ 1/ไม่รู้ ⇒ null ⛔ ไม่ใช่ 1 · index นอกช่วง ⇒ -1",
    JSON.stringify(cat.pickRow(["99990001", "x", 5, -3, 1, ""], 1, 1)) === JSON.stringify(["99990001", "x", -1, -1, null, "", ""]), "");
  const cc = pub.cleanCatRows([["99990001", "ก", "บรีส", "HC", 12, "Active"], ["99990001", "ซ้ำ", "", "", 6, ""],
    ["bad code!", "x", "", "", 1, ""], ["99990002", "ข", "บรีส", "", "abc", "New"]]);
  t("⑯ cleanCatRows ตัดรหัสซ้ำ/รหัสผิดรูป · แบรนด์เป็นเลขลำดับ · ขนาดอ่านไม่ออก ⇒ null",
    cc.rows.length === 2 && cc.brands.length === 1 && cc.rows[1][2] === 0 && cc.rows[1][4] === null && cc.rows[1][3] === -1,
    JSON.stringify(cc));
  t("⑯ CAT_COLS มี 7 ช่อง · ช่องที่ 7 = lead_base_pack", pub.CAT_COLS.length === 7 && pub.CAT_COLS[6] === "lead_base_pack", JSON.stringify(pub.CAT_COLS));
  const lb = pub.cleanCatRows([["99990001", "ก", "บรีส", "HC", 12, "Active", "ABC123def456GHI78"],
    ["99990002", "ข", "บรีส", "HC", 12, "Active", "<script>"], ["99990003", "ค", "บรีส", "HC", 12, "Active"]]);
  t("⑯ cleanCatRows: ตระกูลสินค้าถูกรูปเก็บไว้ · ขยะ ⇒ \"\" · แถวเก่า 6 ช่อง ⇒ \"\" ⛔ ไม่ทิ้งแถว",
    lb.rows.length === 3 && lb.rows[0][6] === "ABC123def456GHI78" && lb.rows[1][6] === "" && lb.rows[2][6] === "", JSON.stringify(lb.rows));
  t("⑯ pickRow ก้อนเก่า 6 ช่อง ⇒ ช่องที่ 7 = \"\" · ถูกรูปเก็บไว้ · ขยะตัดทิ้ง",
    cat.pickRow(["99990001", "x", 0, 0, 12, ""], 1, 1)[6] === "" && cat.pickRow(["99990001", "x", 0, 0, 12, "", "LBP01"], 1, 1)[6] === "LBP01" &&
    cat.pickRow(["99990001", "x", 0, 0, 12, "", "a b"], 1, 1)[6] === "" &&
    cat.pickRow(["99990001", "x", 0, 0, 12, "", 999], 1, 1)[6] === "" && pub.lbpOf(1250) === "" && pub.lbpOf("ABC1") === "ABC1", "");

  /* ⑯c ตัวเผยแพร่ */
  const mk = n => Array.from({ length: n }, (_, i) => ["9999" + String(i).padStart(4, "0"), "สินค้า " + i, "บรีส", "HC", 12, "Active"]);
  const pio = (pre) => { const st = { puts: [], dels: [], recs: [] };
    const blobs = (pre || []).slice();
    return [st, { put: async (k, b) => { st.puts.push(k); st.recs.push(JSON.parse(b)); blobs.push({ pathname: k, url: "u" + blobs.length, uploadedAt: new Date(Date.now() + blobs.length).toISOString() }); return { url: "x" }; },
      list: async (q) => ({ blobs: blobs.filter(b => b.pathname.indexOf((q && q.prefix) || "") === 0) }),
      del: async (u) => { st.dels.push(u); }, fetch: async () => ({ ok: false }) }]; };
  const keepBlob = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "test-blob-token-not-real";
  const pubPost = async (body, token, pre) => { const res = mkRes(); const [st, io] = pio(pre);
    try { await pub.run(mkReq({ method: "POST", body, headers: token ? { authorization: "Bearer " + token } : {} }), res, io); }
    catch (e) { res.code = 500; res.body = { error: "crashed", why: String(e && e.message) }; }
    return [res, st]; };
  const MGR = tk("manager", "ผู้จัดการ");
  t("⑯ ไม่มี token ⇒ 401 · บัญชีเซลล์ ⇒ 403",
    (await pubPost({ feed: "catalog", rows: mk(200) }))[0].code === 401 &&
    (await pubPost({ feed: "catalog", rows: mk(200) }, tk("sales", "CT11")))[0].code === 403, "");
  t("⑯ ไม่มี rows ⇒ 400", (await pubPost({ feed: "catalog" }, MGR))[0].code === 400, "");
  {
    const [r, st] = await pubPost({ feed: "catalog", rows: mk(pub.CROWMAX + 1) }, MGR);
    t("⑯ แถวเกิน CROWMAX ⇒ 413 และไม่เขียนอะไร", r.code === 413 && st.puts.length === 0, r.code);
  }
  {
    const [r, st] = await pubPost({ feed: "catalog", rows: mk(pub.CMIN - 1) }, MGR);
    t("⑯ แถวน้อยกว่า CMIN ⇒ 409 ⛔ ไม่เขียนทับของดี", r.code === 409 && st.puts.length === 0, r.code);
  }
  {
    const pre = [1, 2, 3].map(i => ({ pathname: "bd-forcat-cat-" + i + ".json", url: "old" + i, uploadedAt: "2026-12-0" + i + "T00:00:00Z" }))
      .concat([{ pathname: "bd-forpro-2026-12-08-1.json", url: "pro", uploadedAt: "2026-12-01T00:00:00Z" }]);
    const [r, st] = await pubPost({ feed: "catalog", rows: mk(150), file: "Product_Master_21122026.xlsx",
      file_date: "2026-12-21", master_total: 34267, mode: "known" }, MGR, pre);
    const rec = st.recs[0] || {};
    t("⑯ เขียนก้อนใต้ bd-forcat- และตอบ n", r.code === 200 && st.puts.length === 1 &&
      st.puts[0].indexOf("bd-forcat-") === 0 && r.body.n === 150, r.code + " " + JSON.stringify(r.body));
    t("⑯ ก้อนเก็บแบบย่อ cols/brands/categories · ไม่มีช่องราคา/ทุน",
      JSON.stringify(rec.cols) === JSON.stringify(pub.CAT_COLS) && rec.brands.length === 1 &&
      !/price|cost|ราคา|ทุน/i.test(JSON.stringify(rec.cols)), "");
    t("⑯ หมุนสำเนาเหลือ CKEEP ใบ และ ⛔ ไม่ลบก้อนของเส้นอื่น",
      st.dels.length === 1 && st.dels.indexOf("pro") < 0, JSON.stringify(st.dels));
  }

  /* ⑯d ประตู */
  const REC = { feed: "catalog", cols: pub.CAT_COLS, brands: ["บรีส"], categories: ["HC"],
    rows: [["99990001", "สินค้า ก", 0, 0, 12, "Active", 55], ["99990002", "สินค้า ข", -1, -1, null, "New"]],
    n: 2, file_date: "2026-12-21", master_total: 34267, up: 1766000000000 };
  const doorStore = (rec, opt) => { const o = opt || {};
    const blobs = rec ? [{ pathname: "bd-forcat-cat-1.json", url: "https://x/c.json", uploadedAt: "2026-12-21T00:00:00Z" }] : [];
    return [async (q) => ({ blobs: blobs.filter(b => b.pathname.indexOf((q && q.prefix) || "") === 0) }),
      async () => o.unreadable ? { ok: false } : { ok: true, json: async () => rec }]; };
  const door = async (req, rec, opt) => { const res = mkRes(); const [l, g] = doorStore(rec, opt);
    try { await cat.run(req, res, l, g); } catch (e) { res.code = 500; res.body = { error: "crashed" }; }
    return res; };
  t("⑯ POST ⇒ 405", (await door(auth({ method: "POST", query: {} }), REC)).code === 405, "");
  { const k = process.env.PARTNER_TOKEN_IN; delete process.env.PARTNER_TOKEN_IN;
    const r = await door(auth({ query: {} }), REC); process.env.PARTNER_TOKEN_IN = k;
    t("⑯ ไม่ตั้ง PARTNER_TOKEN_IN ⇒ 501", r.code === 501, r.code); }
  t("⑯ ไม่มี token / token ผิด ⇒ 401", (await door(mkReq({ query: {} }), REC)).code === 401 &&
    (await door(mkReq({ query: {}, headers: { authorization: "Bearer wrong" } }), REC)).code === 401, "");
  { const fc = FEEDS.filter(x => x.r === "catalog")[0]; const was = fc.open; fc.open = false;
    const r = await door(auth({ query: {} }), REC); fc.open = was;
    t("⑯ ปิดสวิตช์ ⇒ 503 feed_not_open (ขับกิ่งนี้เสมอ ไม่ผูกกับค่าจริง)", r.code === 503 && r.body.error === "feed_not_open", r.code); }
  { const r = await door(auth({ query: {} }), null);
    t("⑯ ยังไม่เผยแพร่ ⇒ 503 not_published_yet ⛔ ไม่มี rows", r.code === 503 && r.body.error === "not_published_yet" && !("rows" in r.body), r.code); }
  { const r = await door(auth({ query: {} }), REC, { unreadable: true });
    t("⑯ อ่านไม่ได้ ⇒ 503 ⛔ ไม่มี rows", r.code === 503 && !("rows" in r.body), r.code + " " + JSON.stringify(r.body)); }
  { const r = await door(auth({ query: {} }), Object.assign({}, REC, { rows: [] }));
    t("⑯ ก้อนว่าง ⇒ 503 published_empty ⛔ ไม่ใช่ 200 rows:[]", r.code === 503 && r.body.error === "published_empty", r.code); }
  { const r = await door(auth({ query: {} }), REC); const b = r.body || {};
    t("⑯ 200 + rows ตัดเหลือ 6 ช่อง + complete_through เป็นข้อความวันที่",
      r.code === 200 && b.row_count === 2 && b.rows[0].length === 7 && b.complete_through === "2026-12-21" &&
      r.hdr["cache-control"] === "no-store", r.code + " " + JSON.stringify(b).slice(0, 200));
    envShape("⑯ catalog", b, ["cols", "brands", "categories"]);
    t("⑯ ไม่มีคำว่าราคา/ทุนในคำตอบ", !/"(price|cost)/i.test(JSON.stringify(b)), ""); }
  const fc = FEEDS.filter(x => x.r === "catalog")[0];
  t("⑯ FEEDS มีเส้น catalog เปิดแล้ว · needs ว่าง", !!fc && fc.open === true && !fc.needs, JSON.stringify(fc));
  const vj = JSON.parse(fs.readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const rw = vj.rewrites || [];
  const iC = rw.findIndex(x => x.source === "/api/partner/v1/catalog"), iG = rw.findIndex(x => x.source === "/api/partner/v1/:r");
  t("⑯ vercel.json rewrite catalog → /api/ptncat อยู่ก่อนเส้นรวม",
    iC >= 0 && rw[iC].destination === "/api/ptncat" && iC < iG, iC + "<" + iG);
  process.env.BLOB_READ_WRITE_TOKEN = keepBlob;
  if (keepBlob === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
}

let p = 0, f = 0;
A.forEach(([ok, n, x]) => { if (ok) { p++; console.log("  ✓ " + n); } else { f++; console.log("  ✗ " + n + (x ? "  → " + x : "")); } });
console.log("\n" + (f === 0 ? "ALL PASS (" + p + " checks)" : f + " FAILED of " + (p + f)));
process.exit(f === 0 ? 0 : 1);
