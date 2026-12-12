import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { FORPTN_PREFIX, FORSAL_PREFIX, newestUnder } from "../lib/snapshot.js";
/* ⚠️ ตารางชื่อช่องเดิม/ใหม่ของ feed `stock` อยู่ใน `api/partner.js` ที่เดียว (one rulebook) */
import { stockField } from "./partner.js";

/* ============================================================================
 * 📤 เผยแพร่ข้อมูลให้คู่ค้า (ขาออก) — สองก้อน: feed `stock` และ feed `sales` ของบีดี
 *
 * เจ้าของสั่ง 12 ธ.ค. 69: *"เริ่มขั้น stock ของบีดีได้เลย"*
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-STOCK.md` — อ่านก่อนแก้
 *
 * ── ทำไมต้องมีไฟล์นี้ แทนที่จะให้เส้นคู่ค้าอ่านข้อมูลหลักเอง ──────────────────
 * กฎข้อ ① ของ `api/partner.js` คือ **เส้นที่คนนอกเรียกได้ห้ามแตะ `bd-data-*` แม้แค่อ่าน**
 * (`api/apply.js` เคยเกือบทำ seed เดือน ก.ค. ทับข้อมูลจริง) แต่สต็อกอยู่ในก้อนนั้น ⇒ ทำแบบ
 * **`api/pricelist.js`**: ก้อนข้อมูลที่คู่ค้าอ่านได้เป็น **blob แยกของตัวเอง** (`FORPTN_PREFIX`)
 * ⇒ **เอื้อมไม่ถึง ไม่ใช่การกรอง** — ถึงโค้ดเส้นคู่ค้าจะพลาด มันก็เห็นได้แค่สต็อก
 *
 * ── ทำไม payload มาจากเบราว์เซอร์ ไม่ใช่คำนวณในเซิร์ฟเวอร์ ─────────────────
 * จำนวน "ขายได้ตอนนี้" / "คงเหลือล่าสุด" / ขนาดบรรจุ / สั่งได้ไหมรอบนี้ คำนวณด้วย
 * `stkOf`/`stkBal`/`stkPs`/`poWhy` ซึ่งอยู่ในเทมเพลต — เขียนสูตรซ้ำฝั่งนี้ = **สองรูลบุ๊ก**
 * แล้ววันหนึ่งหน้าสต็อกกับ feed จะบอกเลขไม่ตรงกันเงียบ ๆ (กฎ *one rulebook, never two*)
 * ⇒ เบราว์เซอร์ของแอดมินสร้าง แล้วไฟล์นี้ **ประกอบ record ใหม่ทีละ field จาก allow-list**
 *   แบบเดียวกับ `api/promo.js`/`api/dtd.js` ⇒ ไคลเอนต์ที่ถูกแก้ไขส่งอะไรแปลกเข้ามาไม่ได้
 *
 * ── กฎของไฟล์นี้ ────────────────────────────────────────────────────────────
 * ① ⛔ **ไม่อ่านและไม่เขียน `bd-data-*`** — ไม่ import `newestReal`/`snapPut` เลย
 * ② **แอดมิน/ผู้จัดการเท่านั้น** (role `manager`) ตรวจจาก token ที่ verify แล้ว
 * ③ ⛔ **ประกอบทีละ field จาก allow-list** ห้าม spread ของที่ส่งมา — field ที่หลุดเข้ามา
 *    วันหนึ่งจะข้ามไปถึงคู่ค้าโดยไม่มีใครตั้งใจ
 * ④ **`null` ไม่ใช่ `0`** — ขนาดบรรจุไม่รู้ ⇒ จำนวนเป็น `null` + เหตุผล (วัดแล้ว 5.0% ของรหัส)
 *    ⛔ ห้ามแปลง `null` เป็น 0 ที่ชั้นไหนก็ตาม
 * ⑤ ⛔ **ห้าม clamp ยอดติดลบเป็น 0** — ไฟล์สต็อกเขียน `- 46/12` และเคยเจอจริง 24 แถว
 *    ติดลบคือสัญญาณว่าสต็อกคลาดเคลื่อน ต้องเห็น (กฎที่ฝั่ง Choice ขอมาเอง และใช้สองทิศ)
 * ⑥ **payload ว่างเปล่าถูกปฏิเสธ (409)** — เขียนทับของดีด้วยลิสต์ว่างคือการทำข้อมูลหาย
 *    (กฎเดียวกับ `api/save.js` ที่ปฏิเสธ save เปล่า)
 * ==========================================================================*/

export const KEEP = 4;                 /* สำเนาหมุนเวียน — ก้อนละ ~50 KB gzip เท่านั้น */
export const ROWMAX = 20000;           /* วัดจริง 2,141 แถว — เพดานกันไคลเอนต์เพี้ยน */
export const MIN_ROWS = 1;             /* ว่าง = ปฏิเสธ ไม่ใช่เขียนทับ */

/* ค่าที่ยอมรับใน bd_can_restock_reason — คำศัพท์มาจาก `poWhy` ของเทมเพลตเอง (one rulebook)
   ⚠️ ค่าที่ไม่รู้จัก **เก็บไว้แล้วนับ** ไม่ยัดเข้าค่าที่ใกล้เคียงที่สุด (กฎ `poClosedKind`) */
export const REASONS = ["out_of_stock_this_round", "not_open_this_round",
  "discontinued", "not_in_order_round", "no_order_round_uploaded"];
/* ⚠️ `not_in_order_round` (ใบสั่งซื้อรอบนี้ไม่ได้ลิสต์รหัสนี้) กับ `no_order_round_uploaded`
   (ยังไม่เคยอัพใบสั่งซื้อเลย) เป็นสองข้อเท็จจริงคนละเรื่อง ⛔ ห้ามยุบเป็นค่าเดียว —
   ข้อแรกคือใบมีอยู่แล้วไม่มีรหัสนี้ · ข้อสองคือยังไม่มีใบให้ตัดสิน (ไม่รู้ ≠ ไม่ใช่) */

const S = (v, n) => String(v == null ? "" : v).slice(0, n);
/* จำนวนชิ้น: null = ไม่รู้ · ตัวเลขติดลบผ่านได้ · ไม่ใช่ตัวเลข = ไม่รู้ (ไม่ใช่ 0) */
const N = v => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
};
const B3 = v => (v === true ? true : v === false ? false : null);   /* true/false/null สามสถานะ */

/* ประกอบหนึ่งแถวใหม่จาก allow-list — คืน null ถ้าไม่มีรหัสสินค้า (แถวนั้นไร้ความหมาย) */
export function cleanRow(src) {
  const r = src && typeof src === "object" ? src : {};
  const code = S(r.uni_code, 40).trim();
  if (!code) return null;
  const ps = N(r.pack_size);
  /* ⚠️ สามช่องนี้เปลี่ยนชื่อ 12 ธ.ค. 69 ⇒ อ่านผ่าน `stockField` ซึ่งรับชื่อเก่าด้วย
     **แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังส่งชื่อเก่าขึ้นมา** และถ้าไม่รับ payload ทั้งก้อน
     จะกลายเป็น null ทุกแถวเงียบ ๆ (เคส "แท็บเก่าที่ไม่รู้จักช่องใหม่ ต้องไม่ลบของที่มีอยู่")
     ⛔ ห้ามเขียนลิสต์ชื่อเก่าซ้ำที่นี่ — ตารางอยู่ใน `api/partner.js` ที่เดียว */
  const reason = S(stockField(r, "bd_can_restock_reason"), 60).trim();
  const out = {
    uni_code: code,
    name: S(r.name, 120),
    pack_size: ps !== null && ps > 0 ? ps : null,
    in_warehouse: r.in_warehouse === true,
    available_pieces: N(r.available_pieces),
    in_transit_pieces: N(r.in_transit_pieces),
    available_plus_transit_pieces: N(stockField(r, "available_plus_transit_pieces")),
    qty_unknown_reason: S(r.qty_unknown_reason, 60).trim() || null,
    bd_can_restock: B3(stockField(r, "bd_can_restock")),
    bd_can_restock_reason: reason || null,
    as_of_order_round: S(r.as_of_order_round, 10).trim() || null,
  };
  /* ④ ขนาดบรรจุไม่รู้ ⇒ จำนวนต้องเป็น null พร้อมเหตุผล — บังคับที่ฝั่งเซิร์ฟเวอร์ด้วย
     เพื่อให้ไคลเอนต์เก่าหรือเพี้ยนส่ง 0 มาแทน null ไม่ได้ */
  if (out.pack_size === null) {
    out.available_pieces = null; out.in_transit_pieces = null;
    out.available_plus_transit_pieces = null;
    if (!out.qty_unknown_reason) out.qty_unknown_reason = "pack_size_unknown";
  }
  /* 🔢 **ต้องเท่ากับผลบวกเสมอ** (ข้อที่ฝั่ง Choice ขอให้ยืนยัน 12 ธ.ค. 69) — บังคับที่นี่ด้วย
     ไม่ใช่เชื่อไคลเอนต์: ชื่อช่องประกาศส่วนประกอบของตัวเองไว้แล้ว ถ้าค่าที่ส่งมาไม่ตรงผลบวก
     มันคือบั๊ก และ **คำตอบที่ถูกคือผลบวก** ⛔ ไม่ใช่ปล่อยค่าที่ขัดกับชื่อตัวเองออกไป
     ⚠️ ติดลบผ่านได้ (วัดแล้วสต็อกติดลบมีจริง) · null ข้างใดข้างหนึ่ง ⇒ null (ไม่รู้ ≠ ศูนย์) */
  if (out.available_pieces === null || out.in_transit_pieces === null)
    out.available_plus_transit_pieces = null;
  else out.available_plus_transit_pieces = out.available_pieces + out.in_transit_pieces;
  return out;
}

/* ============================================================================
 * 💰 feed `sales` ของบีดี — ยอดที่บีดีออกบิลให้ร้านของ H&C (sell-in)
 *
 * เจ้าของสั่ง 12 ธ.ค. 69: *"ไฟล์สต็อค เริ่มขั้น sales"*
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-SALES.md` — อ่านก่อนแก้
 * นิยามของยอดเงิน/ของแถมอยู่ใน `SALES_BASIS` ของ `api/partner.js` (ที่เดียว เครื่องอ่านได้)
 *
 * ⚠️⚠️ **การกรองด้วย `HC_OUTLETS` คือด่านความปลอดภัย และต้องอยู่ที่นี่** — เบราว์เซอร์ส่ง
 *   ยอด "ทุกร้าน" ของวันที่ไฟล์ครอบขึ้นมา แล้วไฟล์นี้เก็บเฉพาะร้านของ H&C ⇒ สองผลพร้อมกัน:
 *   ① ค่า env ไม่ต้องลงไปในเบราว์เซอร์เลย (รหัสร้านคือข้อมูลลูกค้า · รีโปนี้เป็น public)
 *   ② **ไคลเอนต์ที่ถูกแก้ไขเผยแพร่ยอดของร้านอื่นไม่ได้** — ถ้าให้ไคลเอนต์กรอง มันทำได้ทันที
 *   ⛔ ห้ามย้ายการกรองไปฝั่งเบราว์เซอร์ และ ⛔ ห้ามเขียนก้อนที่ยังไม่ได้กรองลงที่เก็บข้อมูล
 *   ⛔ **ไม่มี `HC_OUTLETS` = ปฏิเสธ (501) เขียนอะไรไม่ได้เลย** (กฎ `CRON_SECRET`: ไม่ปล่อยผ่าน)
 *
 * ⚠️ **แบ่งก้อนเป็นรายเดือน** แบบ `api/ordtrk.js`/`api/alloc.js` — เส้นนี้ตอบเป็นช่วงวันที่
 *   (`from`/`to`) และสะสมไปเรื่อย ๆ ก้อนเดียวจะโตเกินอ่านไหวในหนึ่งปี
 * ⚠️ **ทับเฉพาะวันที่ไฟล์ครอบ วันอื่นคงไว้** — กฎเดียวกับ `parseDailyDcode`: ไฟล์ dcode กรองมา
 *   ได้ ⇒ ล้างทั้งเดือนจะทำให้วันที่อัพไว้แล้วหายเงียบ ๆ
 * ⚠️ **อายุข้อมูลนับถอยจาก "วันที่ใหม่สุดที่เก็บไว้" ⛔ ไม่ใช่นาฬิกาวันนี้** — กฎข้อ ③ ของ
 *   `lib/archive.js`: ถ้านับจากนาฬิกา เดือนที่ไม่มีใครอัพจะถูกล้างทิ้งทั้งก้อน ซึ่งตรงข้ามกับงาน
 * ==========================================================================*/
export const SROWMAX = 60000;   /* วัดจริง ~976 ชุด (วัน·ร้าน·รหัส) ต่อวัน ⇒ ~61 วันในไฟล์เดียว */
export const SKEEP = 3;         /* สำเนาหมุนเวียน **ต่อเดือน** */
export const SMONTHS = 14;      /* เก็บกี่เดือน นับถอยจากเดือนใหม่สุดที่มีอยู่จริงในที่เก็บ */

/* รหัสร้านของ H&C — อยู่ใน env เท่านั้น ⛔ ห้ามคืนค่านี้ออกไปที่ไหนเลย (ดู `hcCount` ข้างล่าง) */
export function hcSet(env) {
  const raw = String(((env || process.env).HC_OUTLETS) || "");
  const s = new Set();
  raw.split(/[\s,;|]+/).forEach(x => { const t = x.trim(); if (t) s.add(t); });
  return s;
}
/* ⚠️ **จำนวนร้านส่งออกได้ ตัวรหัสส่งออกไม่ได้** — สองเรื่องนี้ต่างกันจริง: คำถามของคู่ค้าคือ
   "บีดีนับร้านของฉันครบไหม" ซึ่งตอบด้วยจำนวนได้ · ส่วนที่เป็นข้อมูลลูกค้าคือ **ตัวรหัส**
   ⛔ `meta.configured.HC_OUTLETS` ยังต้องเป็น boolean ล้วนเหมือนเดิม ห้ามเปลี่ยนเป็นจำนวน */
export function hcCount(env) { return hcSet(env).size; }

const ymOfDay = d => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || "")) ? String(d).slice(0, 7) : null);
const R2 = n => Math.round(n * 100) / 100;

/* ประกอบก้อนรายเดือนจาก payload ที่กรองแล้ว — คืน {ym: {days, prod}} */
export function salesGroup(body, hc) {
  const days = Array.isArray(body.days) ? body.days.filter(d => ymOfDay(d)) : [];
  const gk = body.gift_known === true;
  /* 🔻 ก้อนนี้แยกใบคืนของออกจากยอดขายแล้วหรือยัง
     ⚠️ **อ่านจากธงที่ไคลเอนต์ส่งมา ⛔ ไม่เดาจากความยาวแถว** — แท็บแอดมินที่เปิดค้างไว้ก่อน
        deploy ส่งแถว 6 ช่องแบบเก่า ซึ่งไม่ใช่แค่ "ไม่รู้ว่าคืนเท่าไหร่" แต่คือ **ตัวเลขนั้น
        รวมใบคืนของอยู่** ⇒ ประตูคู่ค้าต้องรายงานวันเหล่านั้นแยก (สามสถานะห้ามยุบเป็นสอง) */
  const rs = body.ret_split === true;
  const out = {};
  /* ④ วันที่ไฟล์ครอบทุกวัน ต้องมีเรคอร์ด **แม้ H&C ไม่ได้ซื้ออะไรเลย** — "ซื้อ 0 จริง"
     คนละเรื่องกับ "ไม่มีข้อมูล" (กฎข้อ 23 ที่บีดีขอจากฝั่ง Choice เอง ใช้กับตัวเองด้วย) */
  days.forEach(d => {
    const ym = ymOfDay(d), o = out[ym] || (out[ym] = { days: {}, prod: {} });
    o.days[d] = { gk, rs, sh: 0, p: {} };
  });
  const shops = {}, used = {};
  let kept = 0, skipped = 0, nodate = 0;
  const src = Array.isArray(body.rows) ? body.rows : [];
  for (const r of src) {
    if (!Array.isArray(r) || r.length < 6) continue;
    const d = String(r[0] || ""), ym = ymOfDay(d);
    if (!ym) { nodate++; continue; }
    const shop = String(r[1] || "").trim(), code = String(r[2] || "").trim();
    if (!code) continue;
    /* 🔒 นี่คือการกรอง — ร้านที่ไม่ใช่ของ H&C ไม่เคยถูกเขียนลงก้อนนี้เลย */
    if (!shop || !hc.has(shop)) { skipped++; continue; }
    const o = out[ym] || (out[ym] = { days: {}, prod: {} });
    const day = o.days[d] || (o.days[d] = { gk, rs, sh: 0, p: {} });
    const a = day.p[code] || (day.p[code] = [0, gk ? 0 : null, 0, 0, rs ? 0 : null, rs ? 0 : null]);
    a[0] = R2(a[0] + (Number(r[3]) || 0));
    /* ③ ไฟล์ไม่มีช่องของแถม ⇒ `null` ค้างไว้ ⛔ ห้ามกลายเป็น 0 (ไม่รู้ ≠ ศูนย์) */
    if (gk) a[1] = R2((a[1] || 0) + (Number(r[4]) || 0));
    a[2] = R2(a[2] + (Number(r[5]) || 0));
    /* 🔻 `a[4]`/`a[5]` = ใบคืนของ (ชิ้น / บาท) **แยกกอง ⛔ ไม่หักออกจาก a[0]/a[2] ที่นี่**
       — คู่ค้าหักเองได้ และกฎของเราเองคือ *สามสถานะห้ามยุบเป็นสอง* (ขาย / แถม / คืน)
       ⛔ แท็บเก่าที่ไม่ส่งธง `ret_split` ⇒ ค้างเป็น `null` = **ไม่รู้** ห้ามเป็น 0
          (ไม่รู้ ≠ ศูนย์ · และยอดของวันนั้นยังรวมใบคืนของอยู่ ซึ่งประตูคู่ค้ารายงานไว้) */
    if (rs) {
      a[4] = R2((a[4] || 0) + (Number(r[6]) || 0));
      a[5] = R2((a[5] || 0) + (Number(r[7]) || 0));
    }
    /* `a[3]` = จำนวนร้านของ H&C ที่ซื้อรหัสนี้ในวันนั้น — **เก็บไว้แต่ยังไม่ส่งออก**
       เพราะเป็น *จำนวน* (ส่งได้ ไม่ใช่ข้อมูลลูกค้า) และถ้าวันหนึ่งคู่ค้าขอ จะส่งได้ทันที
       โดยไม่ต้องให้แอดมินอัพไฟล์ย้อนหลังใหม่ทั้งหมด (เพิ่ม field ได้ ลบไม่ได้ — สัญญา /v1/) */
    const sk = d + "\u0001" + code + "\u0001" + shop;
    if (!used[sk]) { used[sk] = 1; a[3]++; }
    (shops[d] = shops[d] || {})[shop] = 1;
    o.prod[code] = 1;
    kept++;
  }
  Object.keys(out).forEach(ym => {
    const o = out[ym];
    Object.keys(o.days).forEach(d => { o.days[d].sh = Object.keys(shops[d] || {}).length; });
    /* ⑤ ชื่อ/ขนาดบรรจุต่อรหัส — ประกอบใหม่จาก allow-list · ขนาดบรรจุต้องเป็นจำนวนเต็มบวก
       ⛔ ไม่รู้ ⇒ `null` ห้ามเป็น 0 หรือ 1 (จำนวนชิ้นยังถูกเสมอ ขาดแต่ตัวหาร) */
    const p = {};
    Object.keys(o.prod).forEach(c => {
      const q = (body.prod && body.prod[c]) || [];
      const ps = Number(q[1]);
      const src2 = String(q[2] || "");
      p[c] = [String(q[0] == null ? "" : q[0]).slice(0, 120),
        Number.isInteger(ps) && ps > 0 ? ps : null,
        (src2 === "master" || src2 === "file") ? src2 : null];
    });
    o.prod = p;
  });
  return { months: out, kept, skipped, nodate, days: days.length };
}

/* รวมเดือนใหม่เข้ากับก้อนเดิมของเดือนนั้น — ทับเฉพาะวันที่มี ส่วน `prod` **โตได้ ไม่หายไป**
   (ไฟล์ที่ไม่ได้พูดถึงรหัสหนึ่ง ต้องลบชื่อ/ขนาดบรรจุที่อีกไฟล์ให้มาไม่ได้ — กฎของ `api/alloc.js`) */
export function salesMerge(old, add, ym) {
  const o = (old && typeof old === "object") ? old : {};
  const days = Object.assign({}, o.days || {});
  Object.keys(add.days).forEach(d => { days[d] = add.days[d]; });
  const prod = Object.assign({}, o.prod || {});
  Object.keys(add.prod).forEach(c => {
    const n = add.prod[c], p = prod[c];
    /* ชื่อว่าง/ขนาดบรรจุ null ของไฟล์ใหม่ ห้ามลบของเดิมที่รู้แล้ว (ไม่รู้ ≠ ไม่มี) */
    prod[c] = [n[0] || (p && p[0]) || "", (n[1] != null ? n[1] : (p ? p[1] : null)),
      (n[1] != null ? n[2] : (p ? p[2] : null))];
  });
  return { feed: "sales", ym, days, prod };
}

/* ตัดวันที่เก่ากว่า `SMONTHS` เดือน **นับถอยจากเดือนใหม่สุดที่มีอยู่จริง** ⛔ ไม่ใช่จากนาฬิกา */
export function salesOldMonths(names, keep) {
  const ms = [];
  const bad = [];
  names.forEach(n => {
    const m = String(n).match(/(\d{4}-\d{2})-/);
    if (m) ms.push(m[1]); else bad.push(n);        /* ④ อ่านชื่อไม่ออก = เก็บไว้ ⛔ ไม่ลบ */
  });
  if (!ms.length) return { drop: [], bad };
  const newest = ms.sort().slice(-1)[0];
  const [y, mo] = newest.split("-").map(Number);
  const cut = new Date(Date.UTC(y, mo - 1 - (keep - 1), 1));
  const cutYm = cut.getUTCFullYear() + "-" + String(cut.getUTCMonth() + 1).padStart(2, "0");
  const drop = [...new Set(ms)].filter(x => x < cutYm && x !== newest);  /* ② ใหม่สุดไม่ลบเด็ดขาด */
  return { drop, bad, newest, cut: cutYm };
}

async function runSales(req, res, io, claims, body) {
  /* ⛔ ไม่มี env = ปฏิเสธ ไม่เขียนอะไรเลย — ถ้าปล่อยผ่าน ก้อนที่ได้จะเป็นยอดของทุกร้าน */
  const hc = hcSet();
  if (!hc.size) {
    return res.status(501).json({ ok: false, error: "not_configured",
      why: "ยังไม่ได้ตั้ง env HC_OUTLETS (รหัสร้านของ H&C) — ยังเผยแพร่ยอดขายให้คู่ค้าไม่ได้ และระบบไม่เขียนอะไรลงไปเลย" });
  }
  const src = Array.isArray(body.rows) ? body.rows : null;
  if (!src) return res.status(400).json({ ok: false, error: "ต้องมี rows เป็น array" });
  if (src.length > SROWMAX)
    return res.status(413).json({ ok: false, error: "แถวเกิน " + SROWMAX + " — แบ่งไฟล์เป็นช่วงสั้นลง" });
  if (!Array.isArray(body.days) || !body.days.length)
    return res.status(400).json({ ok: false, error: "ต้องมี days (วันที่ไฟล์ครอบ) — ถ้าไม่มี วันที่ H&C ไม่ได้ซื้อจะอ่านว่าไม่มีข้อมูล" });

  const g = salesGroup(body, hc);
  const yms = Object.keys(g.months);
  if (!yms.length)
    return res.status(409).json({ ok: false, error: "ไม่มีวันที่อ่านได้ — ไม่เขียนทับข้อมูลเดิม" });

  const fetchFn = io.fetch || fetch;
  const wrote = [];
  for (const ym of yms.sort()) {
    const pre = FORSAL_PREFIX + ym + "-";
    let old = null;
    try {
      const cur = await newestUnder(pre, io.list, fetchFn);
      /* ⛔ **อ่านก้อนเดิมไม่ได้ = ไม่เขียน** — เขียนทับด้วยเดือนที่มีแต่วันใหม่ จะลบวันเก่าทิ้ง
         (กฎ "อ่านข้อมูลไม่ได้ ไม่ใช่ข้อมูลหาย" ⇒ ตอบ 503 แล้วไม่เขียนอะไร) */
      if (cur.fail) {
        return res.status(503).json({ ok: false, error: "read_failed", ym,
          why: "อ่านยอดที่เผยแพร่ไว้ของเดือน " + ym + " ไม่ได้ — ยังไม่เขียนอะไรทับ ลองอัพไฟล์นี้ซ้ำอีกครั้ง" });
      }
      if (cur.data) old = cur.data;
    } catch (e) {
      return res.status(503).json({ ok: false, error: "read_failed", ym,
        why: "อ่านยอดที่เผยแพร่ไว้ของเดือน " + ym + " ไม่ได้ — ยังไม่เขียนอะไรทับ ลองอัพไฟล์นี้ซ้ำอีกครั้ง" });
    }
    const rec = salesMerge(old, g.months[ym], ym);
    rec.up = Date.now();
    rec.by = String((claims && claims.name) || "").slice(0, 60);
    rec.file = String(body.file || "").slice(0, 120);
    try {
      await io.put(pre + Date.now() + ".json", JSON.stringify(rec),
        { access: "public", contentType: "application/json", addRandomSuffix: true });
      wrote.push(ym);
    } catch (e) {
      return res.status(500).json({ ok: false, error: String((e && e.message) || e), ym });
    }
    try {
      const { blobs } = await io.list({ prefix: pre });
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      for (const b of blobs.slice(SKEEP)) await io.del(b.url);
    } catch { /* เก็บกวาด best-effort — ห้ามทำให้การเผยแพร่ล้มเพราะเรื่องนี้ */ }
  }
  /* ตัดเดือนที่เก่าเกิน — best-effort และ **ไม่แตะ `bd-forptn-*`** เพราะลิสต์ด้วย prefix ของตัวเอง */
  let dropped = 0;
  try {
    const { blobs } = await io.list({ prefix: FORSAL_PREFIX });
    const names = blobs.map(b => String(b.pathname || b.url || ""));
    const { drop } = salesOldMonths(names.map(n => n.slice(n.lastIndexOf(FORSAL_PREFIX) + FORSAL_PREFIX.length)), SMONTHS);
    const dset = new Set(drop);
    for (const b of blobs) {
      const n = String(b.pathname || b.url || "");
      const m = n.match(/(\d{4}-\d{2})-\d+/);
      if (m && dset.has(m[1])) { await io.del(b.url); dropped++; }
    }
  } catch { /* best-effort */ }

  let nRows = 0, maxSh = 0;
  yms.forEach(ym => Object.keys(g.months[ym].days).forEach(d => {
    const dd = g.months[ym].days[d];
    nRows += Object.keys(dd.p).length;
    if (dd.sh > maxSh) maxSh = dd.sh;
  }));
  /* ⚠️ `shops` ที่ตอบกลับคือ **จำนวนร้านของ H&C ที่ซื้อในวันที่มากสุด** ไม่ใช่รายชื่อ
     ⛔ ไม่มีรหัสหรือชื่อร้านใดอยู่ในคำตอบนี้ และไม่มีอยู่ในก้อนที่เขียนลงที่เก็บข้อมูลด้วย */
  return res.json({ ok: true, feed: "sales", n: nRows, days: g.days, months: wrote,
    shops: maxSh, shops_configured: hc.size, skipped: g.skipped, dropped_months: dropped,
    no_date: g.nodate, kept_rows: g.kept });
}

/* ⚠️ `run` รับ put/list/del เข้ามาเพื่อให้ชุดทดสอบขับได้ทุกกิ่ง รวมทั้งการหมุนสำเนา
   ⛔ ห้ามเปลี่ยนให้เรียกของจริงตรง ๆ — กิ่ง "ว่าง = ปฏิเสธ" และการหมุนเหลือ KEEP ใบ
   จะไม่มีด่านไหนพิสูจน์ได้ (แบบเดียวกับ `api/ptnstock.js`) */
export default function handler(req, res) { return run(req, res, { put, list, del, fetch }); }

export async function run(req, res, io) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });

  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  /* ② แอดมิน/ผู้จัดการเท่านั้น — role `manager` ครอบ manager + admin1..4 (กฎ 🧑 ของโปรเจกต์)
        ⚠️ ไม่ใช้ bdOwner ที่นี่: การอัพไฟล์สต็อกเป็นงานประจำของแอดมิน ไม่ใช่งานของเจ้าของคนเดียว */
  if ((claims.role || "") !== "manager")
    return res.status(403).json({ error: "บัญชีนี้แก้ส่วนนี้ไม่ได้" });

  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return res.status(500).json({ error: "ยังไม่ได้ตั้งค่าที่เก็บข้อมูล" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== "object") return res.status(400).json({ error: "bad body" });

  /* 💰 เส้นที่สอง — ต้องระบุ `feed:"sales"` มาตรง ๆ ⛔ ไม่เดาจากรูปของ payload
     (payload ที่ไม่บอกชื่อ feed = ของเส้นสต็อก ซึ่งเป็นพฤติกรรมเดิมทุกตัวอักษร
     ⇒ แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังเผยแพร่สต็อกได้เหมือนเดิม) */
  if (String(body.feed || "") === "sales") return runSales(req, res, io, claims, body);

  const src = Array.isArray(body.rows) ? body.rows : null;
  if (!src) return res.status(400).json({ error: "ต้องมี rows เป็น array" });
  if (src.length > ROWMAX)
    return res.status(413).json({ error: "แถวเกิน " + ROWMAX + " — ตรวจตัวสร้าง payload" });

  const rows = [];
  for (const r of src) { const c = cleanRow(r); if (c) rows.push(c); }
  /* ⑥ ว่าง = ปฏิเสธ ห้ามเขียนทับของดี */
  if (rows.length < MIN_ROWS)
    return res.status(409).json({ error: "ไม่มีแถวที่อ่านได้ — ไม่เขียนทับข้อมูลเดิม" });

  const bad = rows.filter(r => r.bd_can_restock_reason && REASONS.indexOf(r.bd_can_restock_reason) < 0).length;

  const rec = {
    feed: "stock",
    rows,
    n: rows.length,
    /* วันของไฟล์สต็อกที่ payload นี้สร้างจาก — คู่ค้าอ่านเป็น complete_through.stock
       ⚠️ คนละวันกับ as_of_order_round ของแต่ละแถว (ไฟล์สองใบ) */
    stock_file_date: S(body.stock_file_date, 10).trim() || null,
    order_round: S(body.order_round, 10).trim() || null,
    unknown_reasons: bad,          /* นับค่าที่ยังไม่รู้จัก ไม่ทิ้งเงียบ ๆ */
    by: S(claims.name, 60),
    up: Date.now(),
  };

  try {
    const blob = await io.put(FORPTN_PREFIX + "stock-" + Date.now() + ".json",
      JSON.stringify(rec), { access: "public", contentType: "application/json", addRandomSuffix: true });
    try {
      const { blobs } = await io.list({ prefix: FORPTN_PREFIX });
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      for (const b of blobs.slice(KEEP)) await io.del(b.url);
    } catch { /* เก็บกวาดแบบ best-effort — ห้ามทำให้การเผยแพร่ล้มเพราะเรื่องนี้ */ }
    res.json({ ok: true, n: rows.length, unknown_reasons: bad, url: blob.url });
  } catch (e) {
    res.status(500).json({ error: String((e && e.message) || e) });
  }
}
