import { list } from "@vercel/blob";
import { FORSAL_PREFIX, newestUnder } from "../lib/snapshot.js";
import { CONTRACT, FEEDS, SALES_BASIS, UNIT_QTY, ROW_CAPS, YEAR_MIN, YEAR_MAX, bearerOf, tokenOk, nowBkk } from "./partner.js";
import { hcCount } from "./ptnpub.js";

/* ============================================================================
 * 💰 feed `sales` **ของบีดี** — ประตูข้อมูลของคู่ค้า (GET เท่านั้น อ่านเท่านั้น)
 *
 * เจ้าของสั่ง 12 ธ.ค. 69: *"ไฟล์สต็อค เริ่มขั้น sales"*
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-SALES.md` — อ่านก่อนแก้
 * นิยามของยอดเงินและของแถมอยู่ใน `SALES_BASIS` ของ `api/partner.js` และ **ส่งไปในคำตอบด้วย**
 * (`basis`) ⇒ ประตูกับ `meta` เถียงกันเองไม่ได้ (one rulebook, never two)
 *
 * ⚠️⚠️ **ชื่อ `sales` มีทั้งสองฝั่ง คนละความหมาย** (กฎข้อ 16): นี่คือ **sell-in ของบีดี** —
 *    ยอดที่บีดีออกบิลขายให้ร้านของ H&C ⛔ ไม่ใช่ sell-out ของ Choice (ยอดที่ร้านเขาขายต่อ)
 *    คู่ `sales`/`sales` นี้คือหัวใจของโปรเจกต์ ⇒ ทุกคำอธิบายเขียนคำว่า "ของบีดี" กำกับไว้
 *
 * ── ทำไมแยกไฟล์ออกจาก `api/partner.js` ─────────────────────────────────────
 * เหตุผลเดียวกับ `api/ptnstock.js` เป๊ะ ๆ: กฎข้อ ① ของไฟล์นั้นคือ **ไม่ import
 * `lib/snapshot.js` และไม่ import `@vercel/blob` เลย** และชุดทดสอบ **อ่านซอร์สเพื่อยืนยัน**
 * ⇒ เอาการอ่าน blob ไปใส่ที่นั่นเท่ากับปลดกฎทั้งข้อ · ไฟล์นี้ลิสต์ **`FORSAL_PREFIX` เส้นเดียว**
 * ⇒ ⛔ **ไม่แตะ `bd-data-*` เลย แม้แค่อ่าน** · 🔑 **เอื้อมไม่ถึง ไม่ใช่การกรอง**
 *
 * ── กฎของไฟล์นี้ ────────────────────────────────────────────────────────────
 * ① **GET เท่านั้น** 405 ทุก method อื่น · ⛔ ไม่ส่ง header CORS · `Cache-Control: no-store`
 * ② **ไม่มี `PARTNER_TOKEN_IN` = 501** ⛔ ไม่ปล่อยผ่าน · ผิดอย่างไรก็ **401 เหมือนกันหมด**
 * ③ **`FEEDS` เป็นสวิตช์เดียว** — ยังไม่เปิด ⇒ 503 พร้อมเหตุผล ⛔ ห้ามตอบ 200 พร้อม rows ว่าง
 * ④ ⛔⛔ **`from`/`to` บังคับ ไม่มีค่าเริ่มต้น** — กฎข้อ 22 ซึ่ง **บีดีขอจากฝั่ง Choice เอง**:
 *    เดาช่วงแล้วตอบ = ให้ตัวเลขของช่วงที่ไม่มีใครถาม **ซึ่งแยกไม่ออกจากคำตอบที่ถูก**
 *    ⇒ ใช้กับตัวเองด้วย (เพดาน `MAXDAYS` 400 วัน เท่าฝั่งเขา)
 * ⑤ ⛔⛔ **"ไม่มีข้อมูลของวันนั้น" ≠ "ขายได้ 0"** — กฎข้อ 23 ซึ่งบีดีขอจากเขาเองอีกข้อ
 *    • วันที่ **ไม่มีเรคอร์ดเลย** = บีดียังไม่ได้อัพไฟล์ยอดขายของวันนั้น ⇒ `health.missing`
 *      และ **ตัด `complete_through`** ให้สั้นลง
 *    • วันที่ **มีเรคอร์ดแต่ไม่มีสินค้า** = H&C ไม่ได้ซื้ออะไรจริง ๆ ⇒ `health.zero`
 *    ⇒ หน้าจอฝั่งไหนก็ต้องแยกสามอย่าง: ไม่มีข้อมูล / 0 จริง / ตัวเลข
 * ⑥ **`complete_through` เป็นข้อความวันที่หรือ `null` เท่านั้น ⛔ ไม่ใช่ object** (กฎข้อ 30)
 * ⑦ ⛔⛔ **ไม่มีรหัสหรือชื่อร้านใด ๆ ข้ามฝั่ง** — ก้อนที่เก็บไว้ก็ไม่มี (ดู `api/ptnpub.js`)
 *    ที่ส่งได้คือ **จำนวนร้าน** ซึ่งตอบคำถาม "บีดีนับร้านของฉันครบไหม" ได้โดยไม่บอกว่าร้านไหน
 * ⑧ **หน่วยเป็นชิ้นเสมอ + `pack_size`** ⛔ ไม่ส่ง `qty_cases` — กฎข้ามฝั่งของบีดีเองคือ
 *    *"หน่วยเป็นชิ้นเสมอ + pack_size ห้ามส่งเศษลัง"* · `pack_size` คือ **ตัวหาร**
 *    ⇒ `qty_cases = qty_pieces ÷ pack_size` ⛔ **ห้ามคูณ** (กฎข้อ 24 ที่ฝั่ง Choice จับตัวเองพลาด)
 * ⑨ **เกินเพดานแถว ⇒ 413 บอกให้ย่อช่วง** ⛔ ห้ามตัดแถวทิ้งเงียบ ๆ แล้วตอบ 200
 *    (ลิสต์ที่ขาดอ่านว่า "บีดีขายให้เท่านี้" ซึ่งเป็นคำตอบที่ผิดโดยแยกไม่ออกจากคำตอบที่ถูก)
 * ==========================================================================*/

export const MAXDAYS = 400;      /* เพดานช่วงวันที่ — เท่ากับ feed `sales` ฝั่ง Choice */
export const QROWMAX = ROW_CAPS.sales_answer; /* เพดานแถวต่อคำตอบ — เกินแล้วบอกให้ย่อช่วง ⛔ ไม่ตัดทิ้ง
                                                 ตัวเลขอยู่ที่ api/partner.js ที่เดียว และประกาศใน meta */
export const DAYLIST = 60;       /* ลิสต์วันสูงสุดใน meta — ⚠️ แต่ `*_count` จริงเสมอ */

const DRE = /^\d{4}-\d{2}-\d{2}$/;
const ymOf = d => String(d).slice(0, 7);

/* 📅 **กำแพงปี เพิ่ม 15 ธ.ค. 69** — ค่าอยู่ที่ `api/partner.js` ที่เดียว (เดิมมีสองที่แล้ว:
   `ymd` ของ `api/ptnpub.js` และ `realYmd` ของ `api/ptnpromo.js` — ส่วน `dateOk` ตรงนี้ไม่มีเลย)
   ⚠️ ไม่ใช่ของซ้ำกับการตรวจย้อนกลับข้างล่าง: อันนั้นจับวันที่ **ไม่มีอยู่จริง** (`2026-02-30`)
      อันนี้จับวันที่ **มีอยู่จริงแต่เป็น พ.ศ.** (`2569-11-25`) ⇒ เหตุผลเต็มอยู่ที่ `YEAR_MIN`
   ⛔ ห้ามตั้งชื่อย่อซ้ำไว้ที่นี่ (`YMIN`) — ชื่อสองชื่อของค่าเดียวคือจุดเริ่มของการเพี้ยน */

/* ⚠️⚠️ **วันต้องเป็นวันที่มีอยู่จริง ⛔ ไม่ใช่แค่รูปร่างถูก** (เพิ่ม 15 ธ.ค. 69)
   `2026-13-40` ผ่าน `DRE` ได้สบาย แล้ว `Date.UTC(2026,12,40)` **ม้วนไปเป็น 2027-02-09 เงียบ ๆ**
   ⇒ คำตอบจะเป็นตัวเลขของช่วงที่ **ไม่มีใครถาม** ซึ่งเป็นสิ่งเดียวกับที่กฎข้อ 22 มีไว้กัน
     (*"แยกไม่ออกจากคำตอบที่ถูก"*) และเป็นบั๊กตัวเดียวกับที่ `parseDrop` เคยเจอและแก้ด้วย `ymdReal`
   🔑 เขียนไว้ที่นี่ที่เดียว เพราะมี **ผู้เรียกสองฝั่ง** แล้ว (ประตูคู่ค้า + เส้นของบีดีเอง)
      ⇒ ตรวจคนละชุดเมื่อไหร่ หน้าจอกับประตูจะรับช่วงวันไม่เท่ากัน */
export function dateOk(s) {
  if (!DRE.test(String(s || ""))) return false;
  const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
  if (y < YEAR_MIN || y > YEAR_MAX) return false;
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/* เดือนทั้งหมดที่ช่วงวันที่คร่อม (รวมปลายทั้งสองข้าง) */
export function monthsBetween(from, to) {
  const out = [];
  let y = +from.slice(0, 4), m = +from.slice(5, 7);
  const ey = +to.slice(0, 4), em = +to.slice(5, 7);
  while (y < ey || (y === ey && m <= em)) {
    out.push(y + "-" + String(m).padStart(2, "0"));
    m++; if (m > 12) { m = 1; y++; }
    if (out.length > 600) break;              /* กันลูปไม่จบ ไม่ใช่กฎธุรกิจ */
  }
  return out;
}

/* ทุกวันในช่วง — ใช้ตัดสินว่า "วันไหนไม่มีข้อมูล" ⇒ ต้องไล่ทุกวัน ไม่ใช่เฉพาะวันที่มีแถว */
export function daysBetween(from, to) {
  const out = [];
  let t = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const e = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  while (t <= e) {
    const d = new Date(t);
    out.push(d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") +
      "-" + String(d.getUTCDate()).padStart(2, "0"));
    t += 86400000;
    if (out.length > MAXDAYS + 2) break;
  }
  return out;
}

/* เดือนใหม่สุดที่มีอยู่จริงในที่เก็บ — อ่านจาก **ชื่อก้อน** ไม่ต้องดาวน์โหลดอะไร
   ⚠️ `complete_through` ต้องนับจาก "วันที่มีข้อมูลจริง" ⛔ ไม่ใช่จากนาฬิกาวันนี้ และ
      ⛔ ไม่ใช่จากปลายช่วงที่คู่ค้าถามมา (กฎข้อ 41: วันที่ครอบคลุมต้องมาจากระเบียนที่มีข้อมูล) */
export function newestYm(names) {
  const ms = [];
  names.forEach(n => { const m = String(n).match(/(\d{4}-\d{2})-\d+/); if (m) ms.push(m[1]); });
  return ms.length ? ms.sort().slice(-1)[0] : null;
}

/* ประกอบหนึ่งแถวของคำตอบ — ทีละ field จาก allow-list ⛔ ไม่ spread ของที่เก็บไว้ */
function rowOf(date, code, a, prod) {
  const p = (prod && prod[code]) || [];
  const ps = Number.isInteger(p[1]) && p[1] > 0 ? p[1] : null;
  return {
    date,
    uni_code: code,
    name: String(p[0] == null ? "" : p[0]),
    pack_size: ps,
    pack_size_src: p[2] === "master" || p[2] === "file" ? p[2] : null,
    qty_pieces: a[0] == null ? null : a[0],
    gift_pieces: a[1] == null ? null : a[1],
    amount_baht: a[2] == null ? null : a[2],
    /* 🔻 ใบคืนของ — **กองที่สาม ⛔ ไม่ได้หักออกจากสองช่องบน** (`SALES_BASIS.returns`)
       เครื่องหมายตามที่ไฟล์ของบีดีระบุ: ปกติติดลบ (เงินคืนออก) และบางแถวเป็นบวกจริง
       ⇒ ⛔ ห้ามแปลงเครื่องหมาย และ `null` = **ไม่รู้** (ไฟล์วันนั้นไม่มีช่องประเภทเอกสาร) */
    return_pieces: a[4] == null ? null : a[4],
    return_baht: a[5] == null ? null : a[5],
  };
}

export default function handler(req, res) { return run(req, res, list, fetch); }

export async function run(req, res, listFn, fetchFn) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed",
      why: "เส้นของคู่ค้าเป็น GET เท่านั้น — ไม่มีเส้นไหนให้เขียนข้อมูลเข้ามา" });
  }

  const want = process.env.PARTNER_TOKEN_IN;
  if (!want) {
    return res.status(501).json({ ok: false, error: "not_configured",
      why: "ยังไม่ได้ตั้ง PARTNER_TOKEN_IN ในระบบของบีดี — เจ้าของต้องตั้งก่อน เส้นนี้จึงจะทำงาน",
      contract: CONTRACT });
  }
  if (!tokenOk(bearerOf(req), want))
    return res.status(401).json({ ok: false, error: "unauthorized" });

  /* ③ สวิตช์เดียวอยู่ที่ตาราง FEEDS ของ api/partner.js — เปิดเส้นนี้คือแก้ open ที่นั่นที่เดียว */
  const f = FEEDS.filter(x => x.r === "sales")[0];
  if (!f || !f.open) {
    return res.status(503).json({ ok: false, error: "feed_not_open", route: "sales",
      why: (f && f.needs) || "ยังไม่เปิดเส้นนี้", contract: CONTRACT, as_of: nowBkk() });
  }

  /* ④ from/to บังคับ — ⛔ ไม่มีค่าเริ่มต้นเด็ดขาด */
  const q = (req.query && typeof req.query === "object") ? req.query : {};
  const one = v => Array.isArray(v) ? String(v[0] || "") : String(v == null ? "" : v);
  const from = one(q.from).trim(), to = one(q.to).trim();
  if (!from || !to || !dateOk(from) || !dateOk(to)) {
    return res.status(400).json({ ok: false, error: "range_required", route: "sales",
      why: "ต้องส่ง from และ to เป็นวันที่แบบ YYYY-MM-DD ทั้งคู่ และต้องเป็น **วันที่มีอยู่จริง** (2026-13-40 ไม่ผ่าน) ปี ค.ศ. ระหว่าง " + YEAR_MIN + "–" + YEAR_MAX + " (พ.ศ. เช่น 2569-11-25 ไม่ผ่าน — ปีไทยคลาดไป 543 ปี) — เส้นนี้ไม่มีช่วงเริ่มต้นให้ เพราะการเดาช่วงแล้วตอบ จะได้ตัวเลขของช่วงที่ไม่มีใครถาม ซึ่งแยกไม่ออกจากคำตอบที่ถูก",
      example: "/api/partner/v1/sales?from=2026-12-01&to=2026-12-12",
      max_days: MAXDAYS, year_min: YEAR_MIN, year_max: YEAR_MAX, contract: CONTRACT, as_of: nowBkk() });
  }
  if (from > to) {
    return res.status(400).json({ ok: false, error: "range_reversed", route: "sales",
      why: "from ต้องไม่หลัง to", contract: CONTRACT });
  }
  const days = daysBetween(from, to);
  if (days.length > MAXDAYS) {
    return res.status(400).json({ ok: false, error: "range_too_long", route: "sales",
      why: "ช่วงยาวเกิน " + MAXDAYS + " วัน — แบ่งถามเป็นช่วงสั้นลง",
      max_days: MAXDAYS, asked_days: days.length, contract: CONTRACT });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ ok: false, error: "store_unavailable", route: "sales",
      why: "ระบบของบีดียังอ่านที่เก็บข้อมูลไม่ได้ — ลองใหม่อีกครั้ง", contract: CONTRACT });
  }

  const out = await salesBody(from, to, listFn, fetchFn);
  return res.status(out.status).json(out.body);
}

/* ----------------------------------------------------------------------------
 * 📖 **ตัวอ่านก้อนที่เผยแพร่ไว้ — แยกออกมาเป็นฟังก์ชันของตัวเอง (15 ธ.ค. 69)**
 *
 * เจ้าของสั่ง: *"ทำหน้าเทียบ sell-in กับ sell-out ต่อเลย"* ⇒ **หน้าจอของบีดีเองต้องอ่านยอด
 * sell-in ก้อนเดียวกันนี้ได้** แต่คนที่เรียกคือ **บัญชีบีดีที่ล็อกอินอยู่** ไม่ใช่คู่ค้า
 * ⇒ ⛔ จะเอา `PARTNER_TOKEN_IN` ไปวางหน้าเว็บไม่ได้เด็ดขาด (repo นี้เป็นสาธารณะ และ
 *   เบราว์เซอร์ไม่แนบ `Authorization` ให้เอง) ⇒ ต้องมีเส้นของบีดีเองที่อ่านก้อนเดียวกัน
 *
 * 🔑 **และด้วยเหตุนั้นมันต้องเป็นฟังก์ชันเดียวกัน ⛔ ไม่ใช่โค้ดอ่านชุดที่สอง** — ก้อนที่เก็บไว้
 *   มีโครงของตัวเอง (`days[d].p[code] = [ขาย, แถม, เงิน, ?, คืนชิ้น, คืนเงิน]` + `prod[code]`)
 *   ซึ่ง **ไม่มีใครนอกจากไฟล์นี้รู้** ⇒ เขียนตัวอ่านที่สองเมื่อไหร่ วันหนึ่งหน้าจอกับประตู
 *   จะตอบตัวเลขไม่ตรงกันเงียบ ๆ (กฎ one rulebook, never two — เหตุผลเดียวกับที่
 *   `api/ptnstock.js`/`api/ptnsal.js`/`api/ptnpromo.js` import `tokenOk` จาก `api/partner.js`)
 *
 * ⚠️ ด่านทั้งหมด (method · token · สวิตช์ `FEEDS` · ช่วงวันที่ · blob token) อยู่ที่ `run()`
 *    **ข้างบน ไม่ใช่ในนี้** — เพราะผู้เรียกสองฝั่งมีด่านคนละชุด: ประตูคู่ค้าตรวจ token ของคู่ค้า
 *    ส่วนเส้นของบีดีตรวจว่าล็อกอินบีดีอยู่ ⇒ ฟังก์ชันนี้รับผิดชอบ **เนื้อคำตอบอย่างเดียว**
 *    ⛔ ห้ามย้ายด่านลงมาในนี้ และ ⛔ ห้ามเอาสวิตช์ `FEEDS.sales.open` มาใส่: สวิตช์นั้นคุมว่า
 *    **คู่ค้าดึงได้หรือยัง** ไม่ได้คุมว่าบีดีดูข้อมูลของตัวเองได้หรือไม่
 * -------------------------------------------------------------------------- */
export async function salesBody(from, to, listFn, fetchFn) {
  const R = (status, body) => ({ status, body });
  const days = daysBetween(from, to);
  try {
    /* หนึ่งลิสต์ ได้ทั้ง "มีเดือนไหนบ้าง" และ "เดือนใหม่สุด" โดยไม่ดาวน์โหลดอะไร */
    let names = [];
    try {
      const { blobs } = await listFn({ prefix: FORSAL_PREFIX });
      names = (blobs || []).map(b => String(b.pathname || b.url || ""));
    } catch (e) { names = []; }
    if (!names.length) {
      /* ⑤ ยังไม่เคยเผยแพร่ — ⛔ ไม่ใช่ "ไม่มียอดขาย" */
      return R(503, { ok: false, error: "not_published_yet", route: "sales",
        why: "ฝั่งบีดียังไม่ได้เผยแพร่ยอดขายรอบแรก — แอดมินต้องอัพไฟล์ยอดขายรายวันผ่านหน้าเว็บหนึ่งครั้ง",
        contract: CONTRACT, as_of: nowBkk() });
    }

    const have = new Set();
    names.forEach(n => { const m = String(n).match(/(\d{4}-\d{2})-\d+/); if (m) have.add(m[1]); });
    const nYm = newestYm(names);
    const need = monthsBetween(ymOf(from), ymOf(to)).filter(ym => have.has(ym));
    if (nYm && !need.includes(nYm)) need.push(nYm);   /* อ่านเดือนใหม่สุดด้วย เพื่อตอบ complete_through */

    const recs = {};
    for (const ym of need) {
      const cur = await newestUnder(FORSAL_PREFIX + ym + "-", listFn, fetchFn);
      /* ⛔ อ่านไม่ได้ ⇒ 503 ทั้งคำขอ ห้ามตอบบางส่วน — ลิสต์ที่ขาดอ่านว่า "ขายได้เท่านี้" */
      if (cur.fail) {
        return R(503, { ok: false, error: "read_failed", route: "sales", month: ym,
          why: "อ่านยอดขายของเดือน " + ym + " ไม่ได้ — ข้อมูลไม่ได้หาย ลองใหม่อีกครั้ง",
          contract: CONTRACT, as_of: nowBkk() });
      }
      if (cur.data) recs[ym] = cur.data;
    }

    /* complete_through = วันใหม่สุดที่ **มีเรคอร์ดจริง** ของเดือนใหม่สุดที่เก็บไว้
       ⛔ ไม่ใช่ `to` ที่ถามมา และ ⛔ ไม่ใช่วันนี้ */
    let through = null;
    if (nYm && recs[nYm]) {
      const dd = Object.keys((recs[nYm] && recs[nYm].days) || {}).sort();
      if (dd.length) through = dd[dd.length - 1];
    }

    const rows = [];
    const dayOut = [], missing = [], zero = [], giftUnknown = [], retMixed = [];
    let nRows = 0, psUnknown = 0, maxShops = 0;
    for (const d of days) {
      const r = recs[ymOf(d)];
      const rec = r && r.days && r.days[d];
      if (!rec) { missing.push(d); continue; }          /* ⑤ ไม่มีข้อมูล ⛔ ไม่ใช่ 0 */
      const codes = Object.keys(rec.p || {}).sort();
      if (!codes.length) zero.push(d);                   /* ⑤ 0 จริง — คนละเรื่องกับข้างบน */
      if (rec.gk === false) giftUnknown.push(d);
      /* 🔻 วันที่ก้อนยังไม่ได้แยกใบคืนของ (เผยแพร่จากแท็บเก่า หรือไฟล์ไม่มีช่องประเภทเอกสาร)
         ⇒ ตัวเลขของวันนั้น **รวมใบคืนของอยู่** และ `return_*` เป็น `null` ⛔ ไม่ใช่ 0
            คนละเรื่องกับ "วันนั้นไม่มีการคืนของ" (สามสถานะห้ามยุบเป็นสอง) */
      if (rec.rs !== true) retMixed.push(d);
      if ((rec.sh || 0) > maxShops) maxShops = rec.sh || 0;
      let qp = 0, gp = 0, ab = 0, rp = 0, rb = 0;
      for (const c of codes) {
        const a = rec.p[c] || [];
        const row = rowOf(d, c, a, r.prod);
        if (row.pack_size === null) psUnknown++;
        rows.push(row);
        qp += row.qty_pieces || 0; gp += row.gift_pieces || 0; ab += row.amount_baht || 0;
        rp += row.return_pieces || 0; rb += row.return_baht || 0;
        nRows++;
      }
      dayOut.push({ date: d, rows: codes.length, shops: rec.sh || 0,
        qty_pieces: Math.round(qp * 100) / 100,
        gift_pieces: rec.gk === false ? null : Math.round(gp * 100) / 100,
        amount_baht: Math.round(ab * 100) / 100,
        /* 🔻 ยอดคืนของวันนั้น — `null` ทั้งคู่เมื่อก้อนยังไม่ได้แยก (ไม่รู้ ≠ ศูนย์) */
        return_pieces: rec.rs === true ? Math.round(rp * 100) / 100 : null,
        return_baht: rec.rs === true ? Math.round(rb * 100) / 100 : null });
    }

    /* ⑨ เกินเพดาน ⇒ บอกให้ย่อช่วง ⛔ ไม่ตัดแถวทิ้งแล้วตอบ 200 */
    if (nRows > QROWMAX) {
      return R(413, { ok: false, error: "too_many_rows", route: "sales",
        why: "ช่วงนี้มี " + nRows + " แถว เกินเพดาน " + QROWMAX + " — แบ่งถามเป็นช่วงสั้นลง ระบบไม่ตัดแถวทิ้งให้ เพราะลิสต์ที่ขาดจะอ่านว่าบีดีขายให้เท่านั้น",
        row_count: nRows, max_rows: QROWMAX, contract: CONTRACT, as_of: nowBkk() });
    }

    return R(200, {
      ok: true,
      as_of: nowBkk(),
      contract: CONTRACT,
      route: "sales",
      service: "bd-distribution",
      side: "bd_sell_in",
      side_note: "ยอดที่ **บีดีออกบิลขายให้ร้านของ H&C** (sell-in ของบีดี) ⛔ ไม่ใช่ sell-out ของ Choice — ชื่อเส้น sales มีทั้งสองฝั่ง คนละความหมาย",
      from, to,
      /* 🔑 นิยามของยอดเงินและของแถม — มาจาก `SALES_BASIS` ที่เดียว ซึ่ง `meta` ก็ส่งตัวเดียวกัน
         ⇒ ประตูกับใบสัญญาเถียงกันเองไม่ได้ (บทเรียนรอบที่ 4: กฎต้องอยู่ในเอกสารที่เครื่องอ่าน) */
      basis: SALES_BASIS,
      /* ⚠️⚠️ `unit` เป็น **ข้อความค่าเดียว ⛔ ไม่ใช่ object** (แก้ 13 ธ.ค. 69) และมาจาก `UNIT_QTY`
         ที่ `api/partner.js` ที่เดียว — เหตุผลทั้งหมดอยู่ที่คอมเมนต์ของค่านั้น (กฎข้อ 30/54)
         ⛔ หน่วยไม่ซ้ำอยู่สองที่: `unit` คือคำตอบเดียวของ "หน่วยคืออะไร" ส่วน `unit_rules` มีแต่ *กฎ* */
      unit: UNIT_QTY,
      unit_rules: { primary: "qty_pieces",
        note: "ทุกจำนวนเป็นชิ้น · ทุกแถวมี pack_size ของตัวเอง · pack_size null = บีดียังไม่รู้ขนาดบรรจุ ⛔ ไม่ใช่ 1 (จำนวนชิ้นยังถูกเสมอ ขาดแต่ตัวหาร)",
        pack_size_rule: "pack_size = ชิ้นต่อลัง = **ตัวหาร** ⇒ qty_cases = qty_pieces ÷ pack_size ⛔ ห้ามคูณกับ qty_pieces",
        no_cases_why: "เส้นนี้ไม่ส่ง qty_cases เพราะข้อตกลงข้ามฝั่งของบีดีคือ 'หน่วยเป็นชิ้นเสมอ + pack_size ห้ามส่งเศษลัง' ⇒ ใครต้องการลังให้หารเอง",
        gift_rule: "gift_pieces เป็นของแถม **คนละช่องกับยอดขาย และไม่มีมูลค่า** ⛔ ห้ามบวกเข้ากับ qty_pieces และ ⛔ ห้ามบวกเข้ากับ amount_baht · null = ไฟล์วันนั้นไม่มีช่องของแถม ⛔ ไม่ใช่ 0" },
      /* ⑦ จำนวนร้านส่งได้ ตัวรหัสส่งไม่ได้ — และก้อนที่เก็บไว้ก็ไม่มีรหัสร้านอยู่เลย */
      shops_configured: hcCount(),
      shops_max_in_a_day: maxShops,
      shops_note: "ส่งได้แค่ **จำนวน** ร้าน ⛔ ไม่ส่งรหัสหรือชื่อร้านของ H&C ข้ามฝั่ง (เป็นข้อมูลลูกค้า) · shops_configured = จำนวนรหัสร้านที่บีดีตั้งไว้ว่าเป็นของ H&C · shops_max_in_a_day = วันที่มีร้านซื้อมากสุดในช่วงนี้มีกี่ร้าน",
      scope: SALES_BASIS.scope,
      /* ⑥ ค่าเดียว เป็นข้อความวันที่หรือ null ⛔ ไม่ใช่ object (กฎข้อ 30) */
      complete_through: through,
      complete_through_note: "วันใหม่สุดที่บีดี **มีไฟล์ยอดขายแล้วจริง** (ค่าเดียว เป็นข้อความวันที่หรือ null) ⛔ ไม่ใช่วันนี้ และ ⛔ ไม่ใช่ to ที่ถามมา · วันในช่วงที่ยังไม่มีไฟล์อยู่ใน health.missing",
      row_count: nRows,
      days_count: dayOut.length,
      /* ⚠️ ลิสต์วันตัดที่ DAYLIST แต่ `*_count` **จริงเสมอ** ⛔ ห้ามอ่านความยาวลิสต์เป็นจำนวน
         (กับดักเดียวกับ PSI_QMAX 300 และ PM_SHOPMAX 60 ของบีดีเอง) */
      days: dayOut.slice(0, DAYLIST),
      days_truncated: dayOut.length > DAYLIST,
      health: {
        ok: !missing.length,
        ok_means: "ok = ทุกวันในช่วงนี้บีดีอัพไฟล์ยอดขายแล้ว ⛔ ไม่ได้แปลว่ายอดถูกหรือครบตามบิล",
        missing_count: missing.length,
        missing: missing.slice(0, DAYLIST),
        missing_means: "วันที่บีดี **ยังไม่ได้อัพไฟล์ยอดขาย** ⛔ ไม่ใช่ 'H&C ไม่ได้ซื้อ' — สองอย่างนี้ห้ามยุบเป็นอันเดียว",
        zero_count: zero.length,
        zero: zero.slice(0, DAYLIST),
        zero_means: "วันที่บีดีมีไฟล์แล้ว และ **H&C ไม่ได้ซื้ออะไรจริง ๆ** (0 จริง)",
        gift_unknown_count: giftUnknown.length,
        gift_unknown: giftUnknown.slice(0, DAYLIST),
        gift_unknown_means: "วันที่ไฟล์ของบีดีไม่มีคอลัมน์ของแถม ⇒ gift_pieces เป็น null ⛔ ไม่ใช่ 0",
        /* 🔻 วันที่ยอดยังรวมใบคืนของอยู่ — ถ้าลิสต์นี้ว่าง แปลว่าทุกวันในช่วงแยกแล้ว */
        returns_unsplit_count: retMixed.length,
        returns_unsplit: retMixed.slice(0, DAYLIST),
        returns_unsplit_means: "วันที่ยอดของบีดี **ยังรวมใบคืนของอยู่** และ return_pieces/return_baht เป็น null ⛔ ไม่ใช่ 'วันนั้นไม่มีการคืนของ' — เกิดจากไฟล์วันนั้นไม่มีคอลัมน์ประเภทเอกสาร หรือเผยแพร่จากแท็บรุ่นก่อน · แอดมินอัพไฟล์วันนั้นซ้ำหนึ่งครั้งแล้วค่าจะแยกเอง",
        pack_size_unknown_rows: psUnknown,
        pack_size_unknown_means: "แถวที่บีดียังไม่รู้ขนาดบรรจุ ⇒ pack_size null · qty_pieces ยังถูกเสมอ",
      },
      rows,
    });
  } catch (e) {
    return R(503, { ok: false, error: "read_failed", route: "sales",
      why: "อ่านยอดขายที่เผยแพร่ไว้ไม่ได้ — ข้อมูลไม่ได้หาย ลองใหม่อีกครั้ง",
      contract: CONTRACT, as_of: nowBkk() });
  }
}
