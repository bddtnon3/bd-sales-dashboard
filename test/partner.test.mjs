/* ============================================================================
 * 🤝 ตรวจประตูของคู่ค้า — `api/partner.js` รอบที่เปิดแค่ ping + meta
 * รัน: node test/partner.test.mjs   ต้องขึ้น ALL PASS
 *
 * ทุกด่านในไฟล์นี้พิสูจน์ได้ด้วยการถอดกฎออกทีละอันแล้วดูว่าพัง (ดูท้ายไฟล์)
 * ⛔ ห้ามใส่ token จริง รหัสร้านจริง หรือรหัสสินค้าจริง — รีโปนี้เป็นสาธารณะ
 * ==========================================================================*/
const A = [];
const t = (n, c, x) => A.push([!!c, n, x === undefined ? "" : String(x)]);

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
delete process.env.HC_OUTLET;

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
  t("④ meta บอกว่าเส้นข้อมูลยังไม่เปิด พร้อมเหตุผล",
    b.feeds.filter(f => !f.open).length === 3 && b.feeds.filter(f => !f.open).every(f => !!f.needs),
    JSON.stringify(b.feeds));
  t("④ complete_through เป็นหลายค่า และยังเป็น null ทุกตัว + มีเหตุผล",
    b.complete_through && Object.keys(b.complete_through).length >= 3 &&
    Object.values(b.complete_through).every(v => v === null) && !!b.complete_through_why,
    JSON.stringify(b.complete_through));
  t("④ ⛔ complete_through ห้ามเป็น 0 (ไม่รู้ ≠ ศูนย์)",
    !Object.values(b.complete_through).some(v => v === 0), "");
  t("④ หน่วยอยู่ต่อแถว ไม่ใช่หน่วยรวมระดับไฟล์",
    b.unit && b.unit.primary === "qty_pieces" && /ต่อแถว|ไม่มีหน่วยรวม/.test(b.unit.note || ""),
    JSON.stringify(b.unit));
  t("④ configured บอกแค่ true/false ⛔ ห้ามคืนค่า env",
    b.configured && b.configured.PARTNER_TOKEN_IN === true &&
    b.configured.HC_OUTLET === false &&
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
}
/* HC_OUTLET ตั้งแล้วต้องขึ้น true แต่ยังห้ามคืนค่า */
{
  process.env.HC_OUTLET = "ไม่ใช่รหัสจริง";
  const b = metaBody();
  t("④ ตั้ง HC_OUTLET แล้ว ⇒ true แต่ค่าต้องไม่หลุดมาใน meta",
    b.configured.HC_OUTLET === true && JSON.stringify(b).indexOf("ไม่ใช่รหัสจริง") < 0,
    JSON.stringify(b.configured));
  delete process.env.HC_OUTLET;
}

/* ───────── ⑤ เส้นที่ยังไม่เปิด ⇒ 503 ⛔ ห้าม 200 พร้อม rows ว่าง ───────── */
{
  for (const r of ["stock", "promo", "sales"]) {
    const res = await call(auth({ query: { r } }));
    t("⑤ " + r + " ยังไม่เปิด ⇒ 503 พร้อมเหตุผล",
      res.code === 503 && res.body && res.body.error === "feed_not_open" && !!res.body.why,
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

let p = 0, f = 0;
A.forEach(([ok, n, x]) => { if (ok) { p++; console.log("  ✓ " + n); } else { f++; console.log("  ✗ " + n + (x ? "  → " + x : "")); } });
console.log("\n" + (f === 0 ? "ALL PASS (" + p + " checks)" : f + " FAILED of " + (p + f)));
process.exit(f === 0 ? 0 : 1);
