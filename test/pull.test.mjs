/* ============================================================================
 * 🤝 ตรวจตัวดึงขาเข้า — `api/ptnpull.js` (บีดีไปดึง feed ของ Choice มาเก็บเป็นกระจก)
 * รัน: node test/pull.test.mjs   ต้องขึ้น ALL PASS
 *
 * ทุกด่านในไฟล์นี้พิสูจน์ได้ด้วยการถอดกฎออกทีละอันแล้วดูว่าพัง (ลิสต์อยู่ท้ายไฟล์)
 * ⛔ ห้ามใส่ token จริง โฮสต์จริง รหัสร้านจริง หรือรหัสสินค้าจริง — รีโปนี้เป็นสาธารณะ
 *   (โฮสต์ปลายทางจริงอยู่ใน env `PARTNER_BASE_CHOICE` เท่านั้น — กฎเดียวกับ `HC_OUTLETS`)
 *
 * ⚠️ ด่านที่ถูกถอดต้อง **รายงาน** ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง (บทเรียน `borrow`/`butgt`
 *   ซึ่งซ้ำมาสามรอบแล้ว) ⇒ ทุกการอ่านค่าที่อาจหายไปต้องผ่าน `(x||{})` ตั้งแต่ตอนเขียนเทส
 * ==========================================================================*/
const A = [];
const t = (n, c, x) => A.push([!!c, n, x === undefined ? "" : String(x)]);

const BLOB = "https://blob.example/";
const HOST = "https://partner.example";          /* โฮสต์สมมติ — ของจริงอยู่ใน env เท่านั้น */
const TOK_OUT = "out-token-not-real-00000000";   /* ค่าสมมติ */

process.env.PARTNER_BASE_CHOICE = HOST;
process.env.PARTNER_TOKEN_OUT = TOK_OUT;
process.env.BLOB_READ_WRITE_TOKEN = "blob-token-not-real";

const auth = await import("../lib/auth.js");
const P = await import("../api/ptnpull.js");
const snap = await import("../lib/snapshot.js");

const TOKEN_MGR = auth.sign({ u: "manager", role: "manager", name: "ผู้จัดการฝ่ายขาย", exp: Date.now() + 9e8 });
const TOKEN_REP = auth.sign({ u: "209611", role: "sales", name: "เซลล์ทดสอบ", exp: Date.now() + 9e8 });
/* 👤 หัวหน้าเซลล์ — เจ้าของเปิดให้เห็นข้อมูลฝั่ง Choice 21 ธ.ค. 69 (เซลล์ยังห้ามเห็น) */
const TOKEN_SUP = auth.sign({ u: "sup", role: "sup", name: "หัวหน้าเซลล์", exp: Date.now() + 9e8 });

/* ---- ของปลอมแทน req/res ของ Vercel ---- */
function mkRes() {
  const r = { code: 0, body: null, hdr: {}, ended: false };
  r.setHeader = (k, v) => { r.hdr[String(k).toLowerCase()] = v; };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; r.ended = true; return r; };
  return r;
}
const mkReq = (o) => ({
  method: "GET", query: {},
  headers: { authorization: "Bearer " + ((o || {}).token || TOKEN_MGR) },
  ...(o || {}),
});

/* ---- ที่เก็บ blob ปลอม + ปลายทางคู่ค้าปลอม (ฉีดผ่าน io ทั้งคู่) ---- */
function mkIo(routes) {
  const S = {
    blobs: new Map(), seq: 0,
    lists: [],        /* prefix ทุกอันที่ถูกลิสต์ — ใช้พิสูจน์ว่าไม่แตะ bd-data-* */
    net: [],          /* คำขอขาออกทุกครั้ง — ใช้พิสูจน์ rate limit / header / URL */
    routes: routes || {},
  };
  S.put = async (name, body, opts) => {
    const url = BLOB + name + ((opts && opts.addRandomSuffix) ? "-r" + (++S.seq) : "");
    S.blobs.set(url, { url, uploadedAt: new Date(1700000000000 + (++S.seq) * 1000).toISOString(), body });
    return { url };
  };
  S.list = async (o) => {
    const prefix = String((o || {}).prefix || "");
    S.lists.push(prefix);
    const blobs = [];
    for (const b of S.blobs.values()) if (b.url.slice(BLOB.length).indexOf(prefix) === 0) blobs.push(b);
    return { blobs };
  };
  S.del = async (url) => { S.blobs.delete(url); };
  S.fetch = async (url, opts) => {
    const u = String(url);
    if (u.indexOf(BLOB) === 0) {                     /* อ่านก้อนของเราเอง */
      const b = S.blobs.get(u);
      if (!b) return { ok: false, status: 404, json: async () => null, text: async () => "" };
      return { ok: true, status: 200, json: async () => JSON.parse(b.body), text: async () => b.body };
    }
    S.net.push({ url: u, opts: opts || {} });        /* ยิงออกไปหาคู่ค้า */
    const r = S.routes[u.split("/api/partner/v1/")[1]?.split("?")[0] || ""] || { status: 404, body: "<!DOCTYPE html><html>404</html>" };
    if (r.throw) throw new Error(r.throw);
    return {
      ok: r.status >= 200 && r.status < 300, status: r.status,
      headers: { get: (k) => { const h = r.headers || {}; const v = h[String(k).toLowerCase()]; return v === undefined ? null : v; } },
      text: async () => (typeof r.body === "string" ? r.body : JSON.stringify(r.body)),
      json: async () => (typeof r.body === "string" ? JSON.parse(r.body) : r.body),
    };
  };
  return S;
}

/* meta ปลอมของฝั่ง Choice — รูปเดียวกับที่เขาประกาศไว้ (`rows` + `status`) */
const META_OK = (st) => ({
  ok: true, as_of: "2026-12-15T09:00:00+07:00", service: "choice", contract: "v1",
  rows: [
    { r: "ping", party: "choice", status: "open" },
    { r: "meta", party: "choice", status: "open" },
    { r: "sales", party: "choice", status: (st && st.sales) || "open" },
    { r: "stock", party: "choice", status: (st && st.stock) || "planned" },
    { r: "promo", party: "choice", status: (st && st.promo) || "planned" },
  ],
  sell_out_scope: "ทุกร้านในบัญชี รวมร้านตัวแทน",
  complete_through: null, unit: null,
});

/* คำตอบ `sales` ปลอม — ⚠️ มีค่าติดลบ, `null` และชื่อสินค้า เพื่อพิสูจน์ว่าไม่มีใครไปยุ่งกับมัน */
const SALES_OK = () => ({
  ok: true, route: "sales", as_of: "2026-12-15T08:00:00+07:00",
  complete_through: "2026-12-14", unit: null,
  rows: [
    { code: "AAA111", name: "สินค้าทดสอบ ก", qty_pieces: 12, qty_cases: null, pack_size: null, amount_baht: 240, gift_pieces: null, order_lines: 1 },
    { code: "BBB222", name: "สินค้าทดสอบ ข", qty_pieces: -3, qty_cases: null, pack_size: 12, amount_baht: 0, gift_pieces: 2, order_lines: 1 },
  ],
  days: [{ d: "2026-12-14", scanned_at: "2026-12-15T08:00:00+07:00", n: 2 }],
  row_count: 2,
  totals: { order_lines: 2, amount_baht: 240, gift_pieces: 2 },
  /* ⚠️ `list` ถูกตัดที่เพดาน ส่วน `codes`/`order_lines` เป็นจำนวนจริง — fixture จงใจให้ขัดกัน
     เพื่อพิสูจน์ว่าเรา ⛔ ไม่เคยอ่านความยาว `list` เป็นจำนวน (กับดักเดียวกับ DAYLIST) */
  unjoinable: { codes: 3, skus: 3, order_lines: 7, amount_baht: 55, list: [{ codes: ["ZZZ999"], order_lines: 1 }] },
  /* ⚠️⚠️ ฟิกซ์เจอร์จงใจให้ **ความยาวลิสต์ ≠ จำนวนจริง** ทั้งสองทรง (ลิสต์+`_count` และ `{n,list}`)
     ไม่งั้นกฎเก่า (อ่านความยาว) กับกฎใหม่ (อ่านจำนวนจริง) ตอบเหมือนกัน แล้วด่านพิสูจน์อะไรไม่ได้
     — บทเรียนเดียวกับ `ptnMissOf` และ `salesOldMonths` · `{n,list}` คือทรงที่ `meta.health` ของ
     feed `stock` ฝั่งเขาใช้ทั้ง 11 ช่อง */
  health: { missing: ["2026-12-13", "2026-12-12"], missing_count: 7,
    zero: ["2026-12-11"], gift: { days_missing: 4 },
    negative: { n: 512, list: ["AAA111", "BBB222", "CCC333"] } },
  meta: { products: { ok: true, columns_locked: true }, sell_out_scope: "ทุกร้าน" },
});

const call = async (io, q, token, now) => {
  const res = mkRes();
  await P.run(mkReq({ query: q || {}, token }), res, io, now);
  return res;
};
const NOW = Date.parse("2026-12-15T10:00:00+07:00");

/* ───────── ① ด่านทางเข้า ───────── */
{
  const io = mkIo({ meta: { status: 200, body: META_OK() } });
  const res = mkRes();
  await P.run(mkReq({ method: "POST" }), res, io, NOW);
  t("① POST ⇒ 405 (เส้นนี้ไม่มีอะไรให้เขียนเข้ามา)", res.code === 405, res.code);
  t("① และบอก Allow: GET", String(res.hdr.allow) === "GET", res.hdr.allow);
  t("① ไม่ยิงออกไปเลยเมื่อ method ผิด", io.net.length === 0, io.net.length);

  const res2 = mkRes();
  await P.run({ method: "GET", query: {}, headers: {} }, res2, io, NOW);
  t("① ไม่ได้ล็อกอิน ⇒ 401", res2.code === 401, res2.code);
  t("① และไม่ยิงออกไปเลย", io.net.length === 0, io.net.length);

  const res3 = await call(io, {}, TOKEN_MGR, NOW);
  t("① ทุกคำตอบต้องเป็น no-store", String(res3.hdr["cache-control"]) === "no-store", res3.hdr["cache-control"]);
}

/* ───────── ② ไม่มี env ขาออก = 501 ห้ามปล่อยผ่าน และห้ามบอกค่า ───────── */
{
  const keepB = process.env.PARTNER_BASE_CHOICE, keepT = process.env.PARTNER_TOKEN_OUT;
  delete process.env.PARTNER_BASE_CHOICE;
  const io = mkIo({ meta: { status: 200, body: META_OK() } });
  const res = await call(io, {}, TOKEN_MGR, NOW);
  t("② ไม่ตั้ง PARTNER_BASE_CHOICE ⇒ 501 ไม่ใช่ 200", res.code === 501, res.code);
  t("② error = not_configured", (res.body || {}).error === "not_configured", (res.body || {}).error);
  t("② บอกชื่อตัวแปรที่ขาด", ((res.body || {}).missing || []).join(",") === "PARTNER_BASE_CHOICE",
    ((res.body || {}).missing || []).join(","));
  t("② ⛔ ไม่ยิงออกไปเมื่อยังไม่ได้ตั้งค่า", io.net.length === 0, io.net.length);
  const txt = JSON.stringify(res.body || {});
  t("② ⛔ คำตอบต้องไม่มีค่า token และไม่มีโฮสต์ปลายทาง",
    txt.indexOf(TOK_OUT) < 0 && txt.indexOf("partner.example") < 0);

  process.env.PARTNER_BASE_CHOICE = keepB;
  delete process.env.PARTNER_TOKEN_OUT;
  const io2 = mkIo({ meta: { status: 200, body: META_OK() } });
  const r2 = await call(io2, {}, TOKEN_MGR, NOW);
  t("② ไม่ตั้ง PARTNER_TOKEN_OUT ⇒ 501 เหมือนกัน และบอกชื่อ",
    r2.code === 501 && ((r2.body || {}).missing || []).join(",") === "PARTNER_TOKEN_OUT",
    r2.code + " " + ((r2.body || {}).missing || []).join(","));
  process.env.PARTNER_TOKEN_OUT = keepT;
}

/* ───────── ③ token อยู่ใน header เท่านั้น ⛔ ห้ามอยู่ใน URL ───────── */
{
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  await call(io, {}, TOKEN_MGR, NOW);
  const bad = io.net.filter((c) => c.url.indexOf(TOK_OUT) >= 0 || /[?&]token=/.test(c.url));
  t("③ ⛔ ไม่มี token ใน URL เลยสักคำขอ (URL ค้างใน log)", bad.length === 0, bad.map((b) => b.url).join(" "));
  const hdr = io.net.map((c) => String(((c.opts || {}).headers || {}).authorization || ""));
  t("③ ทุกคำขอส่ง Authorization: Bearer <OUT>", hdr.length > 0 && hdr.every((h) => h === "Bearer " + TOK_OUT), hdr.join("|"));
  t("③ ทุกคำขอเป็น GET", io.net.every((c) => String((c.opts || {}).method || "GET") === "GET"));
}

/* ───────── ④ อ่าน meta ก่อน แล้วไม่เรียกเส้นที่ยังไม่เปิด (กฎข้อ 18) ───────── */
{
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  const res = await call(io, {}, TOKEN_MGR, NOW);
  const hit = io.net.map((c) => c.url.split("/api/partner/v1/")[1].split("?")[0]);
  t("④ เรียก meta ก่อนเป็นอันแรกเสมอ", hit[0] === "meta", hit.join(","));
  t("④ เรียกเฉพาะเส้นที่ meta บอกว่า open", hit.join(",") === "meta,sales", hit.join(","));
  const f = (res.body || {}).feeds || {};
  t("④ เส้นที่เขายัง planned ⇒ ข้าม พร้อมเหตุผล ⛔ ไม่ใช่ error",
    (f.stock || {}).skipped === "planned" && /ยังไม่เปิด/.test((f.stock || {}).why || ""),
    JSON.stringify(f.stock || {}));
  t("④ และไม่ใช่ความผิดพลาด (บอกไว้เป็นคำพูด)", /ไม่ใช่ความผิดพลาด/.test((f.stock || {}).why || ""));

  /* เส้นที่ไม่อยู่ในลิสต์ของเขาเลย ⇒ ไม่เรียก (ไม่รู้ ≠ เปิด) */
  const m2 = META_OK(); m2.rows = m2.rows.filter((x) => x.r !== "promo");
  const io2 = mkIo({ meta: { status: 200, body: m2 }, sales: { status: 200, body: SALES_OK() }, promo: { status: 200, body: { ok: true, rows: [] } } });
  const r2 = await call(io2, {}, TOKEN_MGR, NOW);
  const hit2 = io2.net.map((c) => c.url.split("/api/partner/v1/")[1].split("?")[0]);
  t("④ เส้นที่ไม่อยู่ในสัญญาของเขา ⇒ ไม่เรียก", hit2.indexOf("promo") < 0, hit2.join(","));
  t("④ และรายงานว่า not_listed", (((r2.body || {}).feeds || {}).promo || {}).skipped === "not_listed",
    JSON.stringify(((r2.body || {}).feeds || {}).promo || {}));

  /* อ่าน meta ไม่ได้เลย ⇒ ไม่เดาแล้วยิงทุกเส้น */
  const io3 = mkIo({ sales: { status: 200, body: SALES_OK() } });   /* meta ⇒ 404 html */
  const r3 = await call(io3, {}, TOKEN_MGR, NOW);
  const hit3 = io3.net.map((c) => c.url.split("/api/partner/v1/")[1].split("?")[0]);
  t("④ อ่าน meta ไม่ได้ ⇒ ไม่เรียก feed ไหนเลย", hit3.join(",") === "meta", hit3.join(","));
  t("④ และบอกว่าไม่รู้สถานะ ⛔ ไม่ใช่ 'ปิด'",
    (((r3.body || {}).feeds || {}).sales || {}).skipped === "meta_unknown",
    JSON.stringify(((r3.body || {}).feeds || {}).sales || {}));
  t("④ meta ที่ตอบ HTML ⇒ รายงานว่าไม่ใช่ JSON (กับดักรอบ 3: หน้า 404 ของ Next.js)",
    ((r3.body || {}).meta || {}).not_json === true, JSON.stringify((r3.body || {}).meta || {}));
}

/* ───────── ⑤ rate limit — ดึงสองครั้งซ้อน = ยิงจริงครั้งเดียว (เคสของ PLAN.md เอง) ───────── */
{
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  await call(io, {}, TOKEN_MGR, NOW);
  const n1 = io.net.length;
  const r2 = await call(io, {}, TOKEN_MGR, NOW + 60000);
  t("⑤ ดึงครั้งที่สองภายใน 10 นาที ⇒ ไม่ยิงออกเลย", io.net.length === n1, io.net.length + " vs " + n1);
  t("⑤ และบอกว่า not_due พร้อมเวลาถัดไป",
    (r2.body || {}).skipped === "not_due" && +(r2.body || {}).next_at === NOW + P.PULL_EVERY,
    JSON.stringify(r2.body || {}));
  const r3 = await call(io, {}, TOKEN_MGR, NOW + P.PULL_EVERY + 1000);
  t("⑤ พ้น 10 นาทีแล้วดึงจริงอีกครั้ง", io.net.length > n1 && !(r3.body || {}).skipped, io.net.length);

  /* force=1 ได้เฉพาะผู้จัดการ */
  const io2 = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  await call(io2, {}, TOKEN_MGR, NOW);
  const m1 = io2.net.length;
  await call(io2, { force: "1" }, TOKEN_REP, NOW + 1000);
  t("⑤ เซลล์กด force ไม่ได้ (ยังติดคูลดาวน์)", io2.net.length === m1, io2.net.length);
  await call(io2, { force: "1" }, TOKEN_MGR, NOW + 1000);
  t("⑤ ผู้จัดการ force ได้", io2.net.length > m1, io2.net.length);
  /* 👤 เจ้าของสั่งเปิดให้ sup เอง 21 ธ.ค. 69 — ⚠️ คนละลิสต์กับ `SEE_ROLES` ⛔ ห้ามยุบรวม */
  const m2 = io2.net.length;
  await call(io2, { force: "1" }, TOKEN_SUP, NOW + 2000);
  t("⑤ หัวหน้าเซลล์ force ได้ด้วย (ยังติดคูลดาวน์อยู่)", io2.net.length > m2, io2.net.length);
  const m3 = io2.net.length;
  await call(io2, { force: "1" }, TOKEN_REP, NOW + 3000);
  t("⑤ …แต่เซลล์ยังกดไม่ได้เหมือนเดิม", io2.net.length === m3, io2.net.length);
}

/* ───────── ⑥ เก็บเนื้อตามตัวอักษร — ⛔ ไม่คำนวณ ไม่เติม ไม่ clamp ───────── */
{
  const sent = SALES_OK();
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: sent } });
  await call(io, {}, TOKEN_MGR, NOW);
  const cur = await P.pullRead(io, "sales");
  const got = ((cur || {}).data || {}).body || {};
  t("⑥ เก็บ `rows` ไว้ตัวอักษรต่อตัวอักษร (⛔ ไม่มีใครคำนวณค่าใหม่ให้)",
    JSON.stringify(got.rows || null) === JSON.stringify(sent.rows), JSON.stringify(got.rows || null));
  const row1 = (got.rows || [])[1] || {};
  t("⑥ ค่าติดลบยังติดลบ ⛔ ไม่ clamp เป็น 0 (กฎข้อ 11)", row1.qty_pieces === -3, row1.qty_pieces);
  t("⑥ `qty_cases: null` ยังเป็น null ทั้งที่มี pack_size (⛔ pack_size เป็นตัวหาร กฎข้อ 24)",
    row1.qty_cases === null && row1.pack_size === 12, JSON.stringify(row1));
  const row0 = (got.rows || [])[0] || {};
  t("⑥ `gift_pieces: null` ไม่กลายเป็น 0 (ไม่เคยเก็บ ≠ แถม 0)", row0.gift_pieces === null, row0.gift_pieces);
  t("⑥ ไม่มีช่องใหม่โผล่ในแถว", Object.keys(row0).join(",") === Object.keys(sent.rows[0]).join(","),
    Object.keys(row0).join(","));
  t("⑥ เก็บซองทั้งใบ (health/days/totals ครบ)",
    !!got.health && !!got.days && !!got.totals && got.complete_through === "2026-12-14");
}

/* ───────── ⑦ ตัดข้อมูลส่วนบุคคลทิ้งทุกชั้น และรายงาน ───────── */
{
  const s = SALES_OK();
  s.rows[0].customer_name = "คุณสมมติ ทดสอบ";
  s.rows[0].phone = "000-000-0000";
  s.rows[1].shipping_address = "123 ถนนสมมติ";
  s.days[0].order_no = "SO-0001";
  s.meta.contact_email = "someone@example.com";
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: s } });
  const res = await call(io, {}, TOKEN_MGR, NOW);
  const cur = await P.pullRead(io, "sales");
  const rec = (cur || {}).data || {};
  const txt = JSON.stringify(rec);
  t("⑦ ⛔ ไม่มีชื่อลูกค้า/เบอร์/ที่อยู่/อีเมลหลงเหลือในก้อนที่เก็บ",
    txt.indexOf("สมมติ ทดสอบ") < 0 && txt.indexOf("000-000-0000") < 0 &&
    txt.indexOf("ถนนสมมติ") < 0 && txt.indexOf("someone@example.com") < 0);
  const pii = (((res.body || {}).feeds || {}).sales || {}).pii || [];
  t("⑦ รายงานทุกชื่อที่ตัดไป ⛔ ไม่ตัดเงียบ",
    ["customer_name", "phone", "shipping_address", "contact_email"].every((k) => pii.indexOf(k) >= 0),
    pii.join(","));
  t("⑦ ตัดลึกถึงใน meta ด้วย ไม่ใช่แค่ระดับบนสุด", pii.indexOf("contact_email") >= 0, pii.join(","));
  /* ⚠️ ชื่อสินค้าและชื่อโปรต้องรอด — ด่านที่ทำลายข้อมูลดี แย่กว่าไม่มีด่าน */
  const got = rec.body || {};
  t("⑦ ชื่อสินค้า (`name`) ต้องไม่ถูกตัด", ((got.rows || [])[0] || {}).name === "สินค้าทดสอบ ก",
    JSON.stringify((got.rows || [])[0] || {}));
  const odd = (((res.body || {}).feeds || {}).sales || {}).odd || [];
  t("⑦ เลขออเดอร์ = รายงานอย่างเดียว ⛔ ไม่ตัด (ระบบรายงาน คนตัดสิน)",
    odd.indexOf("order_no") >= 0 && ((got.days || [])[0] || {}).order_no === "SO-0001", odd.join(","));
}

/* ───────── ⑧ รหัสสถานะของเขาแยกกันคนละเรื่อง และ ⛔ ไม่ทับกระจกบานเดิม ───────── */
{
  /* เก็บของดีไว้ก่อนหนึ่งรอบ */
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  await call(io, {}, TOKEN_MGR, NOW);
  const good = JSON.stringify((((await P.pullRead(io, "sales")) || {}).data || {}).body || null);
  t("⑧ (ตั้งต้น) มีกระจกของดีอยู่", good.length > 50);

  const cases = [
    [401, /สลับ/, "token ไม่ตรง"],
    [404, /ยังไม่ได้สร้างเส้นนี้/, "เขายังไม่สร้าง"],
    [503, /ยังไม่ได้ตั้งค่า env ของเขา/, "env ของเขา"],
    [500, /ขัดข้องชั่วคราว/, "เซิร์ฟเวอร์เขา"],
  ];
  let at = NOW;
  for (const [code, rx, lab] of cases) {
    at += P.PULL_EVERY + 1000;
    io.routes.sales = { status: code, body: { ok: false, error: "x" } };
    const res = await call(io, {}, TOKEN_MGR, at);
    const f = ((res.body || {}).feeds || {}).sales || {};
    t("⑧ " + code + " (" + lab + ") ⇒ มีเหตุผลเฉพาะของตัวเอง", rx.test(f.why || ""), f.why || "");
    t("⑧ " + code + " ⇒ ⛔ ไม่ทับกระจกบานเดิม",
      JSON.stringify((((await P.pullRead(io, "sales")) || {}).data || {}).body || null) === good && f.kept_old === true,
      JSON.stringify(f));
  }
  /* เน็ตล่ม/หมดเวลา = http 0 ⛔ ไม่ใช่ 404 และ ⛔ ไม่ใช่ 503 */
  at += P.PULL_EVERY + 1000;
  io.routes.sales = { throw: "boom" };
  const r0 = await call(io, {}, TOKEN_MGR, at);
  const f0 = ((r0.body || {}).feeds || {}).sales || {};
  t("⑧ ยิงไม่ถึงปลายทาง ⇒ http 0 พร้อมเหตุผลของตัวเอง",
    f0.http === 0 && /ยิงไม่ถึงปลายทาง/.test(f0.why || ""), JSON.stringify(f0));
  t("⑧ และยังไม่ทับกระจกบานเดิม",
    JSON.stringify((((await P.pullRead(io, "sales")) || {}).data || {}).body || null) === good);
  /* 200 แต่ซองไม่ใช่ ok:true ⇒ ไม่เก็บ */
  at += P.PULL_EVERY + 1000;
  io.routes.sales = { status: 200, body: { rows: [] } };
  const rx = await call(io, {}, TOKEN_MGR, at);
  t("⑧ 200 แต่ไม่มี ok:true ⇒ ไม่เก็บ และบอกเหตุผล",
    /ซองไม่ใช่ ok:true/.test((((rx.body || {}).feeds || {}).sales || {}).why || "") &&
    JSON.stringify((((await P.pullRead(io, "sales")) || {}).data || {}).body || null) === good,
    JSON.stringify(((rx.body || {}).feeds || {}).sales || {}));
}

/* ───────── ⑨ 429 ⇒ เคารพ Retry-After ───────── */
{
  const io = mkIo({
    meta: { status: 200, body: META_OK() },
    sales: { status: 429, body: { ok: false, error: "rate_limited" }, headers: { "retry-after": "900" } },
  });
  const res = await call(io, {}, TOKEN_MGR, NOW);
  const f = ((res.body || {}).feeds || {}).sales || {};
  t("⑨ 429 ⇒ จำเวลาที่เขาบอกให้รอ (900 วิ)", +f.retry_at === NOW + 900000, JSON.stringify(f));
  io.routes.sales = { status: 200, body: SALES_OK() };
  const at = NOW + P.PULL_EVERY + 1000;      /* ถึงรอบถัดไปแล้ว แต่ยังไม่ถึงเวลาที่เขาบอก */
  const r2 = await call(io, {}, TOKEN_MGR, at);
  const hit = io.net.map((c) => c.url.split("/api/partner/v1/")[1].split("?")[0]);
  t("⑨ รอบถัดไปยังไม่ยิง `sales` ซ้ำ เพราะยังไม่ถึงเวลาที่เขาบอก",
    hit.filter((x) => x === "sales").length === 1, hit.join(","));
  t("⑨ และบอกว่ารออยู่ พร้อมเวลา",
    (((r2.body || {}).feeds || {}).sales || {}).skipped === "retry_after",
    JSON.stringify(((r2.body || {}).feeds || {}).sales || {}));
  /* ⚠️ ต้องพ้น **ทั้งสองนาฬิกา**: เวลาที่เขาบอกให้รอ (900 วิ) และรอบ 10 นาทีของเราเอง
     — ถ้าทดสอบที่ `retry_at + 1 วิ` จะยังติดคูลดาวน์ของเราอยู่ ซึ่งก็ถูกแล้ว ไม่ใช่บั๊ก */
  const r3 = await call(io, {}, TOKEN_MGR, NOW + 900000 + P.PULL_EVERY);
  t("⑨ พ้นทั้งเวลาที่เขาบอกและรอบของเราแล้ว ⇒ ยิงได้", io.net.filter((c) => /\/sales/.test(c.url)).length === 2 && (((r3.body || {}).feeds || {}).sales || {}).saved === true,
    JSON.stringify(((r3.body || {}).feeds || {}).sales || {}));
}

/* ───────── ⑩ ช่วงวันของ `sales` — บังคับ from/to และถึงเมื่อวาน (กฎข้อ 22) ───────── */
{
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  const res = await call(io, {}, TOKEN_MGR, NOW);
  const u = (io.net.filter((c) => /\/sales/.test(c.url))[0] || {}).url || "";
  t("⑩ ส่ง from และ to ทุกครั้ง ⛔ ไม่มีค่าเริ่มต้นฝั่งเขา", /\?from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}$/.test(u), u);
  const rng = (res.body || {}).range || {};
  t("⑩ `to` คือเมื่อวานตามปฏิทินไทย ⛔ ไม่ใช่วันนี้", rng.to === "2026-12-14", rng.to);
  t("⑩ `from` ย้อนไป PULL_DAYS วัน", rng.from === "2026-11-10", rng.from);
  /* กฎ ymdOf: ตี 3 ของวันที่ 15 ตามเวลาไทย ยังต้องเป็นวันที่ 15 ⛔ ไม่ใช่ 14 */
  t("⑩ วันคิดตามเวลาไทย (UTC+7) ⛔ ไม่ใช่ toISOString ของ UTC",
    P.ymdBkk(Date.parse("2026-12-15T03:00:00+07:00")) === "2026-12-15",
    P.ymdBkk(Date.parse("2026-12-15T03:00:00+07:00")));
  t("⑩ ⛔ ไม่ขอเกินเพดาน 400 วันของเขา",
    (() => { const r = P.pullRange(NOW, 9999); return (Date.parse(r.to) - Date.parse(r.from)) / 86400000 <= P.PULL_MAXDAYS; })());
}

/* ───────── ⑪ กระจกเก็บทีละเส้น หมุนเหลือ KEEP ใบ ⛔ ไม่ลบของเส้นอื่น ───────── */
{
  const io = mkIo({
    meta: { status: 200, body: META_OK({ promo: "open" }) },
    sales: { status: 200, body: SALES_OK() },
    promo: { status: 200, body: { ok: true, route: "promo", rows: [{ code: "AAA111", promo_id: "p1", free_codes: [] }], unit: null, complete_through: null } },
  });
  let at = NOW;
  for (let i = 0; i < 4; i++) { await call(io, {}, TOKEN_MGR, at); at += P.PULL_EVERY + 1000; }
  const names = [...io.blobs.keys()].map((u) => u.slice(BLOB.length));
  const nSales = names.filter((n) => n.indexOf("bd-ptn-sales-") === 0).length;
  const nPromo = names.filter((n) => n.indexOf("bd-ptn-promo-") === 0).length;
  t("⑪ เก็บ `sales` เหลือ KEEP ใบ", nSales === P.KEEP, nSales);
  t("⑪ การเก็บ `sales` ⛔ ไม่ลบก้อนของ `promo` (กับดัก LEADIMG_PREFIX)", nPromo === P.KEEP, nPromo);
  t("⑪ ใบบันทึกรอบดึงเหลือใบเดียว", names.filter((n) => n.indexOf("bd-ptnmk-") === 0).length === 1,
    names.filter((n) => n.indexOf("bd-ptnmk-") === 0).length);
  t("⑪ `list({prefix:'bd-ptn-'})` ⛔ ไม่กวาดใบบันทึก (ตัวที่ 7 ต่างกัน)",
    !"bd-ptnmk-".startsWith("bd-ptn-"));
  t("⑪ ⛔ ไม่เคยลิสต์ bd-data-* เลยสักครั้ง", io.lists.every((p) => p.indexOf("bd-data") < 0), io.lists.join(" "));
}

/* ───────── ⑫ โหมดอ่าน — ไม่ยิงออกไปไหน และแยกสามสถานะ ───────── */
{
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  await call(io, {}, TOKEN_MGR, NOW);
  const n = io.net.length;
  const res = await call(io, { act: "read" }, TOKEN_SUP, NOW);
  t("⑫ อ่านกระจก ⛔ ไม่ยิงออกไปหาคู่ค้าเลย", io.net.length === n, io.net.length);
  const fs = (res.body || {}).feeds || {};
  t("⑫ เส้นที่ดึงได้แล้ว ⇒ state ok พร้อมเนื้อ", (fs.sales || {}).state === "ok" && !!((fs.sales || {}).rec || {}).body,
    JSON.stringify((fs.sales || {}).state));
  t("⑫ เส้นที่ยังไม่เคยดึงสำเร็จ ⇒ `never` ⛔ ไม่ใช่ลิสต์ว่าง", (fs.stock || {}).state === "never",
    JSON.stringify(fs.stock || {}));
  t("⑫ บอกเวลารอบดึงล่าสุดด้วย", +((res.body || {}).last || {}).at === NOW, JSON.stringify((res.body || {}).last || {}));
  const one = await call(io, { act: "read", feed: "sales" }, TOKEN_MGR, NOW);
  t("⑫ ขอทีละเส้นได้", Object.keys((one.body || {}).feeds || {}).join(",") === "sales",
    Object.keys((one.body || {}).feeds || {}).join(","));
  /* ⚠️ **หน้าจอต้องอ่าน `meta` ได้** — กติกาการอ่านของแต่ละ feed อยู่ใน `meta.*_basis` ของ
     *เจ้าของตัวเลข* (กฎข้อ 52) และตารางชื่อเส้นที่ชนกันอยู่ที่ `meta.same_name_both_sides`
     (กฎข้อ 16) ⇒ ถ้าโหมดอ่านไม่คืน `meta` หน้าจอจะต้องพิมพ์กติกาซ้ำเอง ซึ่งเป็นสองรูลบุ๊ก */
  t("⑫ โหมดอ่านคืน `meta` ด้วย (หน้าจออ่านกติกาจากของเขา ⛔ ไม่พิมพ์ซ้ำเอง)",
    (fs.meta || {}).state === "ok" && !!((fs.meta || {}).rec || {}).body, JSON.stringify((fs.meta || {}).state));
  t("⑫ `meta` อยู่ใน READ_FEEDS แต่ ⛔ ไม่อยู่ใน PULL_FEEDS (ตัวดึงหยิบเองทุกรอบอยู่แล้ว)",
    P.READ_FEEDS.indexOf("meta") === 0 && P.PULL_FEEDS.indexOf("meta") < 0, P.READ_FEEDS.join(","));
  /* 🔒 หน้าจอต้องตอบได้ว่า "ตัวดึงยิงออกได้หรือยัง" ⇒ คืนสถานะ env มาด้วย
     ⛔ แต่ต้องเป็น **boolean ล้วน** — ค่าจริงห้ามออกมาจากเซิร์ฟเวอร์ (กฎเดียวกับ `configured`) */
  const E = (res.body || {}).env || {};
  t("⑫ คืนสถานะ env ขาออกมาด้วย (ไม่งั้นหน้าจอต้องเดาแทน)",
    typeof E.PARTNER_BASE_CHOICE === "boolean" && typeof E.PARTNER_TOKEN_OUT === "boolean", JSON.stringify(E));
  t("⑫ 🔒 env เป็น boolean ล้วน ⛔ ไม่มีค่าไหนโผล่มาในคำตอบ",
    JSON.stringify(res.body).indexOf(TOK_OUT) < 0 && JSON.stringify(res.body).indexOf(HOST) < 0);
  /* ⚠️ ใบบันทึกต้องพก **เหตุผล** ไม่ใช่แค่รหัส ไม่งั้นหน้าจอจะต้องเขียนตัวแปลรหัสของตัวเอง
     ขึ้นมาอีกชุด แล้ววันหนึ่งสองที่จะพูดไม่ตรงกัน (one rulebook, never two) */
  const lf = ((res.body || {}).last || {}).feeds || {};
  t("⑫ ใบบันทึกพกเหตุผลที่คนอ่านรู้ว่าต้องทำอะไรต่อ ⛔ ไม่ใช่แค่รหัสสถานะ",
    Object.keys(lf).length > 0 && Object.keys(lf).every((k) => typeof lf[k].why === "string"),
    JSON.stringify(lf));
}

/* ───────── ⑬ ตรวจซอง — รายงานอย่างเดียว ไม่ซ่อม ───────── */
{
  const c = P.pullChecks("sales", SALES_OK());
  t("⑬ นับแถวและเก็บ complete_through", c.rows === 2 && c.complete_through === "2026-12-14", JSON.stringify(c));
  t("⑬ `unit` เป็น null ⇒ รายงานรูปว่า null (กฎข้อ 54)", c.unit_shape === "null", c.unit_shape);
  /* ⑬ **ตัวตรวจสองตัวที่เขายืนยันรอบที่ 17** — ⛔ ไม่ใช่สมการเดิมที่ช่อง "ทุกรายการ" ไม่มีอยู่จริง */
  t("⑬ Σ rows[].order_lines ตรงกับ totals.order_lines ⇒ ok",
    c.line_sum_check === "ok" && c.lines === 2 && c.lines_rows === 2, JSON.stringify(c));
  t("⑬ meta.row_count ตรงกับจำนวนแถวจริง ⇒ ok",
    c.row_count_check === "ok" && c.row_count_said === 2, JSON.stringify(c));
  const s2 = SALES_OK(); s2.totals.order_lines = 9;
  t("⑬ ผลบวกไม่ตรงกับที่เขาประกาศ ⇒ mismatch ⛔ ไม่เงียบ (ลิสต์ถูกตัดระหว่างทาง)",
    P.pullChecks("sales", s2).line_sum_check === "mismatch");
  const s3 = SALES_OK(); s3.row_count = 99;
  t("⑬ row_count ไม่ตรงกับจำนวนแถว ⇒ mismatch", P.pullChecks("sales", s3).row_count_check === "mismatch");
  const s3b = SALES_OK(); delete s3b.row_count; delete s3b.totals;
  const c3b = P.pullChecks("sales", s3b);
  t("⑬ ไม่มีช่องให้ตรวจ ⇒ `cannot_check` ทั้งคู่ ⛔ ไม่ใช่ ok (ไม่รู้ ≠ ผ่าน)",
    c3b.line_sum_check === "cannot_check" && c3b.row_count_check === "cannot_check", JSON.stringify(c3b));
  /* ⚠️ `unjoinable.list` ถูกตัดที่เพดาน ⇒ ⛔ ห้ามอ่านความยาวลิสต์เป็นจำนวน */
  t("⑬ จำนวนที่จับคู่ไม่ได้อ่านจากตัวเลขจริง ⛔ ไม่ใช่ความยาว unjoinable.list",
    c.lines_unjoinable === 7 && c.skus_unjoinable === 3, JSON.stringify(c));
  const s4 = SALES_OK(); s4.meta.products = { ok: false, columns_locked: false };
  const c4 = P.pullChecks("sales", s4);
  t("⑬ `products.ok:false` ⇒ รายงานว่าอ่านชีทของเขาไม่ได้ (กฎข้อ 26)",
    c4.products_ok === false && c4.columns_locked === false, JSON.stringify(c4));
  const s5 = SALES_OK(); s5.unit = { qty: "piece" };
  t("⑬ `unit` เป็น object ⇒ รายงานว่า object (ตัวอ่านที่เดาจะได้ [object Object])",
    P.pullChecks("sales", s5).unit_shape === "object");
  /* 🔻 **แก้ 15 ธ.ค. 69** — ด่านนี้เคย "ผ่าน" ทั้งที่โค้ดอ่านความยาวลิสต์ เพราะฟิกซ์เจอร์เดิมมีลิสต์
     ยาว 1 และไม่มีช่องจำนวนคู่เลย ⇒ สองกฎตอบเหมือนกัน (ฟิกซ์เจอร์ที่ให้คำตอบเดียวกันทั้งสองกฎ
     พิสูจน์อะไรไม่ได้) · ตอนนี้ฟิกซ์เจอร์แยกสองกฎออกจากกันแล้ว */
  t("⑬ ธงสุขภาพที่ไม่ว่างถูกยกมา ⛔ ไม่สรุปแทน",
    JSON.stringify((c.health || {})) === JSON.stringify({ missing: 7, zero: 1, gift: 1, negative: 512 }),
    JSON.stringify(c.health || {}));
  t("⑬ อ่านจำนวนจริงจากช่องคู่ `<k>_count` ⛔ ไม่ใช่ความยาวลิสต์ที่ถูกตัดที่เพดาน (2 ≠ 7)",
    (c.health || {}).missing === 7, JSON.stringify(c.health || {}));
  t("⑬ ธงทรง `{n,list}` อ่าน `n` ⛔ ไม่ใช่จำนวนคีย์ ซึ่งเป็น 2 เสมอไม่ว่ามีกี่รายการ",
    (c.health || {}).negative === 512, JSON.stringify(c.health || {}));
  t("⑬ ช่องคู่ `<k>_count` ⛔ ไม่ขึ้นเป็นธงของตัวเอง (เลขเดียวกันขึ้นสองที่ = คนอ่านนับซ้ำ)",
    !("missing_count" in (c.health || {})), JSON.stringify(c.health || {}));
  const s6 = SALES_OK();
  s6.health = { missing: [], missing_count: 0, negative: { n: 0, list: [] }, ok: true, note: "ข้อความ" };
  const h6 = P.pullChecks("sales", s6).health || {};
  t("⑬ ธงที่เป็นศูนย์/ว่างจริง ⛔ ไม่ติดธง และข้อความไม่ใช่ธง", JSON.stringify(h6) === "{}", JSON.stringify(h6));
  const s7 = SALES_OK(); s7.health = { ok: false };
  t("⑬ `health.ok:false` ยังติดธงเหมือนเดิม ⛔ การแก้ไม่ได้กลืนธงบูลีน",
    (P.pullChecks("sales", s7).health || {}).ok === false, JSON.stringify(P.pullChecks("sales", s7).health || {}));
}

/* ───────── ⑭ ไม่มี prefix ไหนเป็นคำนำหน้าของอันไหน ───────── */
{
  /* ⚠️ ต้องกวาด **ทุกโมดูลที่ประกาศ prefix** ไม่ใช่แค่ `lib/snapshot.js` — `bd-heal-` อยู่ใน
     `lib/heal.js` และ `bd-arch-` อยู่ใน `lib/archive.js` ⇒ ตรวจแค่ไฟล์เดียวจะพลาดคู่ที่ชนกันจริง */
  const heal = await import("../lib/heal.js");
  const arch = await import("../lib/archive.js");
  const all = {};
  for (const m of [snap, heal, arch])
    for (const k of Object.keys(m)) if (/_PREFIX$/.test(k) && typeof m[k] === "string") all[k] = m[k];
  const names = Object.keys(all);
  t("⑭ อ่าน prefix ได้ครบทุกโมดูล (snapshot + heal + archive)", names.length >= 16, names.length);
  const bad = [];
  for (const a of names) for (const b of names) {
    if (a === b || all[a] === all[b]) continue;
    if (all[b].indexOf(all[a]) === 0) bad.push(all[a] + " ⊂ " + all[b]);
  }
  t("⑭ ⛔ ไม่มี prefix ไหนเป็นคำนำหน้าของอันไหน (กับดัก LEADIMG_PREFIX)", bad.length === 0, bad.join(" · "));
  t("⑭ cache ขาเข้าใช้ bd-ptn- และใบบันทึกใช้ bd-ptnmk-",
    snap.PTN_PREFIX === "bd-ptn-" && snap.PTNMK_PREFIX === "bd-ptnmk-",
    snap.PTN_PREFIX + " " + snap.PTNMK_PREFIX);
}

/* ───────── ⑮ ซอร์ส — ไฟล์นี้ต้องไม่แตะ bd-data-* และไม่ merge ───────── */
{
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../api/ptnpull.js", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");   /* ตัดคอมเมนต์ก่อน */
  t("⑮ ⛔ ไม่ import mergeState / newestReal / PREFIX ของก้อนหลัก",
    !/mergeState|newestReal|\bPREFIX\b|snapPut|jrnPut/.test(src), (src.match(/mergeState|newestReal|\bPREFIX\b|snapPut|jrnPut/) || [])[0] || "");
  t("⑮ ⛔ ไม่มีสตริง bd-data- ในซอร์ส", src.indexOf("bd-data") < 0);
  t("⑮ ⛔ ไม่มี ?token= ในซอร์ส (กฎข้อ 19)", !/[?&]token=/.test(src));
  t("⑮ ⛔ ไม่ส่ง header CORS (server-to-server เท่านั้น)", !/access-control-allow/i.test(src));
  t("⑮ ⛔ ไม่มี PULL_SOON / ping-นัดจ์ กลับมา (กฎข้อ 19)", !/PULL_SOON|PARTNER_SOON/.test(src));
  t("⑮ ชื่อสินค้า (`name`) ต้องไม่อยู่ในลิสต์ตัดข้อมูลส่วนบุคคล",
    P.PII_KEYS.indexOf("name") < 0 && P.PII_KEYS.indexOf("promo_name") < 0 && P.PII_KEYS.indexOf("brand") < 0);
}

/* ───────── ⑯ เวลาหมด ⇒ ยกยอดไปรอบหน้า ⛔ ไม่ปล่อยให้เส้นเดิมอดตลอดกาล ───────── */
{
  t("⑯ `stock` อยู่ท้ายคิว เพราะช้าที่สุด (ไล่แคตตาล็อกทั้งร้าน ~10–20 วิ)",
    P.PULL_FEEDS[P.PULL_FEEDS.length - 1] === "stock", P.PULL_FEEDS.join(","));
  t("⑯ รอบดึงตั้งจากกฎ 10 นาที ⛔ ไม่ใช่จากเพดาน 60 ครั้ง/ชม.", P.PULL_EVERY === 600000, P.PULL_EVERY);
  t("⑯ งบเวลาทั้งรอบมากกว่าหนึ่งเส้น แต่ไม่ถึงสามเส้นเต็ม ⇒ มีโอกาสยกยอดจริง",
    P.PULL_BUDGET > P.PULL_TIMEOUT && P.PULL_BUDGET < P.PULL_TIMEOUT * 3, P.PULL_BUDGET);

  /* ขับกิ่ง "เวลาหมด" ของจริงด้วยนาฬิกาปลอม — ⚠️ กิ่งที่ไม่มีเคสขับ คือกิ่งที่ไม่มีอยู่ */
  const io = mkIo({
    meta: { status: 200, body: META_OK({ promo: "open", stock: "open" }) },
    sales: { status: 200, body: SALES_OK() },
    promo: { status: 200, body: { ok: true, route: "promo", rows: [{ code: "AAA111", promo_id: "p1" }], unit: null } },
    stock: { status: 200, body: { ok: true, route: "stock", rows: [{ code: "AAA111", stock: 5 }], unit: null } },
  });
  let tick = 0;
  io.now = () => 1000 + (tick++) * 20000;        /* ทุกครั้งที่ถาม เวลาเดินไป 20 วิ */
  const res = await call(io, {}, TOKEN_MGR, NOW);
  const f = (res.body || {}).feeds || {};
  t("⑯ เส้นท้ายคิวที่เวลาหมดก่อน ⇒ out_of_time ⛔ ไม่ใช่ error",
    (f.stock || {}).skipped === "out_of_time", JSON.stringify(f.stock || {}));
  t("⑯ และยกยอดไปเป็นคิวแรกของรอบหน้า",
    ((res.body || {}).pending || []).join(",") === "stock", JSON.stringify((res.body || {}).pending || []));
  const io2 = mkIo({
    meta: { status: 200, body: META_OK({ promo: "open", stock: "open" }) },
    sales: { status: 200, body: SALES_OK() },
    promo: { status: 200, body: { ok: true, rows: [] } },
    stock: { status: 200, body: { ok: true, route: "stock", rows: [{ code: "AAA111", stock: 5 }], unit: null } },
  });
  io2.blobs = io.blobs;                           /* ใช้ใบบันทึกของรอบก่อน */
  const r2 = await call(io2, {}, TOKEN_MGR, NOW + P.PULL_EVERY + 1000);
  const hit = io2.net.map((c) => c.url.split("/api/partner/v1/")[1].split("?")[0]);
  t("⑯ รอบถัดไปยิงเส้นที่ยกยอดมาก่อนเส้นอื่น ⇒ ⛔ ไม่มีเส้นไหนอดตลอดกาล",
    hit[1] === "stock", hit.join(","));
  t("⑯ และเส้นนั้นได้ข้อมูลจริง", (((r2.body || {}).feeds || {}).stock || {}).saved === true,
    JSON.stringify(((r2.body || {}).feeds || {}).stock || {}));
}

/* ───────── ⑰ `act=sellin` — บีดีอ่าน **ยอด sell-in ของตัวเอง** ที่เผยแพร่ไว้ ─────────
 * อีกครึ่งของหน้า ⚖️ เทียบ sell-in / sell-out · ⛔ ไม่ยิงออกไปหาคู่ค้าเลย
 * 🔑 เนื้อมาจาก `salesBody` ของ `api/ptnsal.js` ตัวเดียวกับประตูคู่ค้า (one rulebook)
 * ------------------------------------------------------------------------- */
{
  /* ก้อนที่เผยแพร่ไว้จริง — โครงเดียวกับที่ `api/ptnpub.js` เขียน:
     days[d] = {gk, rs, sh, p:{code:[ขาย, แถม, เงิน, ร้าน, คืนชิ้น, คืนเงิน]}} · prod[code]=[ชื่อ, ลังละ, ที่มา] */
  const SI = {
    days: {
      "2026-12-13": { gk: true, rs: true, sh: 2, p: { AAA111: [120, 6, 2400, 2, -5, -100] } },
      "2026-12-14": { gk: false, rs: false, sh: 1, p: { AAA111: [30, null, 600, 1, null, null], CCC333: [9, null, 180, 1, null, null] } },
    },
    prod: { AAA111: ["สินค้าทดสอบ ก", 12, "master"], CCC333: ["สินค้าทดสอบ ค", null, null] },
  };
  /* ⚠️ ชื่อก้อนต้องลงท้ายด้วย `<เดือน>-<ตัวเลข>` — `newestYm` อ่านเดือนจาก **ชื่อก้อน** */
  const seed = (io) => io.put("bd-forsal-2026-12-1", JSON.stringify(SI), {});

  const io = mkIo({}); await seed(io);
  const r = await call(io, { act: "sellin", from: "2026-12-13", to: "2026-12-14" }, TOKEN_MGR, NOW);
  const b = r.body || {};
  t("⑰ อ่านยอด sell-in ของบีดีเองได้ 200", r.code === 200 && b.ok === true, r.code + " " + JSON.stringify(b).slice(0, 160));
  t("⑰ และ ⛔ ไม่ยิงออกไปหาคู่ค้าเลยสักครั้ง", io.net.length === 0, io.net.length);
  t("⑰ ⛔ ไม่แตะ bd-data-* แม้แค่ลิสต์",
    io.lists.every((p) => p.indexOf("bd-data-") !== 0), io.lists.join(","));
  t("⑰ ระบุฝั่งไว้ในคำตอบว่าเป็น sell-in ของบีดี (ชื่อ sales มีสองฝั่ง — กฎข้อ 16)",
    b.side === "bd_sell_in", b.side);
  const rows = Array.isArray(b.rows) ? b.rows : [];
  t("⑰ ได้ทุกแถวของช่วงที่ถาม", rows.length === 3, rows.length);
  const a13 = rows.filter((x) => x.date === "2026-12-13" && x.uni_code === "AAA111")[0] || {};
  t("⑰ จำนวนเป็นชิ้น + ขนาดบรรจุมาด้วย", a13.qty_pieces === 120 && a13.pack_size === 12, JSON.stringify(a13));
  t("⑰ ใบคืนของเป็นกองที่สาม ⛔ ไม่ถูกหักออกจากยอดขาย",
    a13.qty_pieces === 120 && a13.return_pieces === -5 && a13.return_baht === -100, JSON.stringify(a13));
  const a14 = rows.filter((x) => x.date === "2026-12-14" && x.uni_code === "AAA111")[0] || {};
  t("⑰ วันที่ไฟล์ไม่มีช่องของแถม ⇒ `null` ⛔ ไม่ใช่ 0 (ไม่รู้ ≠ ศูนย์)",
    a14.gift_pieces === null, JSON.stringify(a14));
  const c33 = rows.filter((x) => x.uni_code === "CCC333")[0] || {};
  t("⑰ รหัสที่ไม่รู้ขนาดบรรจุ ⇒ pack_size null ⛔ ไม่ใช่ 1 (จำนวนชิ้นยังถูก)",
    c33.pack_size === null && c33.qty_pieces === 9, JSON.stringify(c33));

  /* ⛔ from/to บังคับ — กฎข้อ 22 ที่บีดีขอจากฝั่ง Choice เอง ใช้กับหน้าจอของบีดีด้วย */
  const rb = await call(io, { act: "sellin" }, TOKEN_MGR, NOW);
  t("⑰ ไม่ส่งช่วงวัน ⇒ 400 ⛔ ไม่เดาช่วงให้ (กฎข้อ 22)",
    rb.code === 400 && (rb.body || {}).error === "range_required", rb.code);
  /* ⚠️ วันต้องมีอยู่จริง ⛔ ไม่ใช่แค่รูปร่างถูก — `2026-13-40` จะม้วนเป็น 2027-02-09 เงียบ ๆ */
  const rc = await call(io, { act: "sellin", from: "2026-13-40", to: "2026-13-41" }, TOKEN_MGR, NOW);
  t("⑰ วันที่ไม่มีอยู่จริง ⇒ 400 ⛔ ไม่ม้วนไปเป็นช่วงอื่นเงียบ ๆ (กฎ ymdReal)",
    rc.code === 400 && (rc.body || {}).error === "range_required", rc.code + " " + JSON.stringify(rc.body || {}).slice(0, 120));
  /* 🆕 **กำแพงปี** (รับมาจากฝั่งเขา รอบที่ 19) — `2569-11-25` เป็นวันที่ **มีอยู่จริง** จึงผ่าน
     การตรวจย้อนกลับ แต่เป็น พ.ศ. ⇒ เดิมตอบ 200 แล้วไปจบที่ "ไม่มีข้อมูล 31 วัน" ซึ่งอ่านว่า
     บีดีไม่ได้อัพไฟล์ ⛔ คนละเรื่องกับ "พิมพ์ปีผิด" · และหน้าเว็บบีดีโชว์ พ.ศ. ทั้งเว็บ */
  const rpb = await call(io, { act: "sellin", from: "2569-11-25", to: "2569-12-15" }, TOKEN_MGR, NOW);
  t("⑰ ปี พ.ศ. ⇒ 400 พร้อมบอกช่วงปีที่รับ ⛔ ไม่ตอบว่า 'ไม่มีข้อมูล N วัน'",
    rpb.code === 400 && (rpb.body || {}).error === "range_required" && (rpb.body || {}).year_min === 2000,
    rpb.code + " " + JSON.stringify(rpb.body || {}).slice(0, 140));
  const rd = await call(io, { act: "sellin", from: "2026-12-14", to: "2026-12-13" }, TOKEN_MGR, NOW);
  t("⑰ from หลัง to ⇒ 400", rd.code === 400, rd.code);
  const re = await call(io, { act: "sellin", from: "2020-01-01", to: "2026-12-14" }, TOKEN_MGR, NOW);
  t("⑰ ช่วงยาวเกินเพดาน ⇒ 400 บอกให้ย่อช่วง ⛔ ไม่ตัดแถวทิ้ง",
    re.code === 400 && (re.body || {}).error === "range_too_long", re.code);

  /* ⑤ ยังไม่เคยเผยแพร่ ⇒ 503 ⛔ ไม่ใช่ "ไม่ได้ขายให้ H&C" */
  const io3 = mkIo({});
  const rf = await call(io3, { act: "sellin", from: "2026-12-13", to: "2026-12-14" }, TOKEN_MGR, NOW);
  t("⑰ ยังไม่เคยเผยแพร่ ⇒ 503 not_published_yet ⛔ ไม่ใช่ 200 พร้อมลิสต์ว่าง",
    rf.code === 503 && (rf.body || {}).error === "not_published_yet", rf.code);

  /* ⚠️ ไม่ได้ล็อกอินบีดี ⇒ 401 — ผู้เรียกคือบัญชีบีดี ⛔ ไม่ใช่ token ของคู่ค้า */
  const res401 = mkRes();
  await P.run({ method: "GET", query: { act: "sellin", from: "2026-12-13", to: "2026-12-14" }, headers: {} }, res401, io, NOW);
  t("⑰ ไม่ได้ล็อกอินบีดี ⇒ 401", res401.code === 401, res401.code);

  /* ⚠️⚠️ **สวิตช์ `FEEDS.sales.open` ⛔ ไม่คุมเส้นนี้** — สวิตช์คุมว่า *คู่ค้าดึงได้หรือยัง*
     ส่วนนี่คือบีดีดูข้อมูลของตัวเอง ⇒ หน้าเทียบต้องใช้งานได้แม้เส้นคู่ค้าจะยังปิดอยู่
     🔑 ปิดสวิตช์ชั่วคราวแล้วคืนค่าเดิมเสมอ (กฎข้อ 64 — ด่านที่ผูกกับสวิตช์ต้องขับกิ่งได้จริง) */
  {
    const F = (await import("../api/partner.js")).FEEDS.filter((x) => x.r === "sales")[0];
    const keep = F.open; F.open = false;
    const io4 = mkIo({}); await seed(io4);
    const rg = await call(io4, { act: "sellin", from: "2026-12-13", to: "2026-12-14" }, TOKEN_MGR, NOW);
    F.open = keep;
    t("⑰ เส้นคู่ค้าปิดอยู่ ⇒ หน้าเทียบของบีดียังอ่านได้ตามเดิม (คนละสวิตช์)",
      rg.code === 200 && (rg.body || {}).ok === true, rg.code);
  }
}

/* ⑱ base ที่ลงท้าย /api/partner/v1 ต้องไม่ทำให้ที่อยู่ซ้อนสองชั้น (404 จริง 16 ธ.ค. 69) */
{
  const seen = [];
  const io = { fetch: async (u) => { seen.push(u); return { status: 200, headers: { get: () => null }, text: async () => "{}" }; } };
  await P.fetchFeed(io, "https://x.example/api/partner/v1/", "tok", "/api/partner/v1/meta", 1000);
  await P.fetchFeed(io, "https://x.example", "tok", "/api/partner/v1/meta", 1000);
  t("⑱ base ลงท้าย /api/partner/v1 ⇒ ไม่ซ้อนสองชั้น", seen[0] === "https://x.example/api/partner/v1/meta", seen[0]);
  t("⑱ base เป็นแค่โดเมน ⇒ เหมือนเดิม", seen[1] === "https://x.example/api/partner/v1/meta", seen[1]);
}

/* ───────── ⑲ 👤 ใครอ่านข้อมูลฝั่ง Choice ได้ — เจ้าของสั่ง 21 ธ.ค. 69 ─────────
   *"ข้อมูลในฝั่ง Choice ทั้งหมด ให้ขึ้นในเวป manger , sup , admin ให้เข้าดูได้ทุกแอคเค้า
     แต่เซลล์ ไม่ให้เห็น"*
   ⛔⛔ ด่านต้องอยู่ที่ **เซิร์ฟเวอร์** ไม่ใช่แค่ซ่อนแท็บ — ไม่งั้นบัญชีเซลล์ยิงเส้นนี้ตรง ๆ
      ก็ได้ข้อมูลคู่ค้าไปครบ (กฎของโปรเจกต์เอง: ซ่อนหน้าแต่ยังส่งข้อมูล = ละคร)
   ⚠️ **คุมเฉพาะโหมดที่พกข้อมูลจริง** — โหมดดึง (`act=pull`) ยังเปิดให้ทุกบัญชีโดยตั้งใจ
      เพราะคำตอบมีแต่รหัสสถานะ/จำนวนแถว และ "คนแรกที่เปิดเว็บดึงให้ทุกคน" แบบ api/heal.js */
{
  const io = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  await call(io, {}, TOKEN_MGR, NOW);

  const rdRep = await call(io, { act: "read" }, TOKEN_REP, NOW);
  t("⑲ เซลล์อ่านกระจกไม่ได้ ⇒ 403", rdRep.code === 403, rdRep.code);
  t("⑲ …และไม่มีเนื้อข้อมูลติดกลับไปเลย",
    !(rdRep.body || {}).feeds && !(rdRep.body || {}).last && (rdRep.body || {}).ok === false,
    JSON.stringify(rdRep.body).slice(0, 120));
  const slRep = await call(io, { act: "sellin", from: "2026-12-13", to: "2026-12-14" }, TOKEN_REP, NOW);
  t("⑲ เซลล์อ่านยอด sell-in ไม่ได้ ⇒ 403", slRep.code === 403, slRep.code);
  t("⑲ …และไม่มีแถวติดกลับไป", !(slRep.body || {}).rows && !(slRep.body || {}).days,
    JSON.stringify(slRep.body).slice(0, 120));
  /* ⛔ ข้อความปฏิเสธห้ามบรรยายว่าใครเปิดได้บ้าง (กฎ UI ไม่เล่าสิทธิ์) */
  t("⑲ ข้อความปฏิเสธสั้น ไม่บอกว่าใครเปิดได้",
    /บัญชีนี้เปิดส่วนนี้ไม่ได้/.test(String((rdRep.body || {}).why || "")) &&
    !/manager|sup|แอดมิน/.test(String((rdRep.body || {}).why || "")),
    String((rdRep.body || {}).why || ""));

  const rdSup = await call(io, { act: "read" }, TOKEN_SUP, NOW);
  t("⑲ หัวหน้าเซลล์ (sup) อ่านกระจกได้", rdSup.code === 200 && !!(rdSup.body || {}).feeds, rdSup.code);
  /* ⚠️ io ก้อนนี้ยังไม่มีใครเผยแพร่ sell-in ⇒ ได้ **503 "ยังไม่เผยแพร่"** ซึ่งถูกต้อง
     สิ่งที่ด่านนี้พิสูจน์คือ **ผ่านด่าน role มาถึงชั้นข้อมูลแล้ว** ⛔ ไม่ได้โดน 403 เหมือนเซลล์
     (§⑰ เป็นคนพิสูจน์ว่า 200 พร้อมเนื้อ โดยใช้ io ที่มีก้อนเผยแพร่ไว้จริง) */
  const slSup = await call(io, { act: "sellin", from: "2026-12-13", to: "2026-12-14" }, TOKEN_SUP, NOW);
  t("⑲ …และยอด sell-in ก็ผ่านด่าน role (ไม่โดน 403 — ที่ได้ 503 เพราะยังไม่มีก้อนเผยแพร่)",
    slSup.code !== 403 && slSup.code !== 401, slSup.code);

  /* ⚠️ โหมดดึงยังเปิดให้เซลล์ — ⛔ แต่คำตอบต้องไม่มีเนื้อข้อมูลของคู่ค้าติดไป */
  const io2 = mkIo({ meta: { status: 200, body: META_OK() }, sales: { status: 200, body: SALES_OK() } });
  const pl = await call(io2, {}, TOKEN_REP, NOW);
  const blob = JSON.stringify(pl.body || {});
  t("⑲ โหมดดึงยังเปิดให้ทุกบัญชี (คนแรกที่เปิดเว็บดึงให้ทุกคน)", pl.code === 200, pl.code);
  t("⑲ …และคำตอบของโหมดดึงไม่มีเนื้อข้อมูลของคู่ค้าเลย",
    blob.indexOf('"body"') < 0 && blob.indexOf('"rows":[') < 0, blob.slice(0, 160));
}

/* ---- สรุป ---- */
let bad = 0;
for (const [ok, n, x] of A) { if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + n + (ok ? "" : "   → " + x)); }
console.log("\n" + A.length + " checks · " + (A.length - bad) + " pass · " + bad + " fail");
console.log(bad ? "SOME FAILED" : "ALL PASS");
if (bad) process.exit(1);
