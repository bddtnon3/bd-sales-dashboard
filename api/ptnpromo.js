import { list } from "@vercel/blob";
import { FORPRO_PREFIX, newestUnder } from "../lib/snapshot.js";
import { CONTRACT, FEEDS, UNIT_TERMS, PROMO_BASIS, ROW_CAPS, YEAR_MIN, YEAR_MAX, bearerOf, tokenOk, nowBkk } from "./partner.js";

/* ============================================================================
 * 🎁 feed `promo` **ของบีดี** — ประตูข้อมูลของคู่ค้า (GET เท่านั้น อ่านเท่านั้น)
 *
 * ⚠️ ชื่อเส้นต้องระบุฝั่งทุกครั้ง (กฎข้อ 16): นี่คือ **โปรที่บีดีซื้อจากยูนิลีเวอร์**
 *    ⛔ ไม่ใช่ `promo` ของ Choice ซึ่งเป็นทะเบียนที่ทีมงานเขากรอกเอง
 *    ⛔ และ **ไม่ใช่โปรที่บีดีให้ Choice** ⇒ เอาไปคิดทุนต่อชิ้นของ Choice ตรง ๆ ไม่ได้
 * ชื่อช่องและผลวัดทั้งหมดอยู่ใน `tools/partner-choice/FIELDS-PROMO.md` — อ่านก่อนแก้
 *
 * ── ทำไมแยกไฟล์ออกจาก `api/partner.js` ─────────────────────────────────────
 * กฎข้อ ① ของไฟล์นั้นคือ **ไม่ import `lib/snapshot.js` และไม่ import `@vercel/blob` เลย**
 * และชุดทดสอบ **อ่านซอร์สไฟล์นั้นเพื่อยืนยัน** ⇒ เอาการอ่าน blob ไปใส่ที่นั่นเท่ากับปลดกฎ
 * ทั้งข้อ · ไฟล์นี้จึงเป็นไฟล์ที่สามในเส้นทางคู่ค้าที่อ่าน blob ได้ และมันลิสต์
 * **`FORPRO_PREFIX` เส้นเดียว** — แบบเดียวกับที่ `api/pricelist.js` ลิสต์ `PRICEHS_PREFIX`
 * ⇒ ⛔ **ยังไม่แตะ `bd-data-*` เลย แม้แค่อ่าน** · 🔑 **เอื้อมไม่ถึง ไม่ใช่การกรอง**
 *
 * ⚠️ **การตรวจ token/วิธี/เวอร์ชันสัญญา import มาจาก `api/partner.js` ทั้งหมด**
 *    ⛔ ห้ามเขียนซ้ำที่นี่ — สามประตูที่ตรวจ token ด้วยโค้ดคนละชุดจะเพี้ยนจากกันวันหนึ่ง
 *
 * ── กฎของไฟล์นี้ ────────────────────────────────────────────────────────────
 * ① **GET เท่านั้น** 405 ทุก method อื่น (กฎข้อ 19: ไม่มีเส้นไหนให้เขียน)
 * ② ⛔ **ไม่ส่ง header CORS** · `Cache-Control: no-store` (server-to-server เท่านั้น)
 * ③ **ไม่มี `PARTNER_TOKEN_IN` = 501** ⛔ ไม่ปล่อยผ่าน · ผิดอย่างไรก็ **401 เหมือนกันหมด**
 * ④ **`FEEDS` เป็นสวิตช์เดียว** — ยังไม่เปิด ⇒ 503 พร้อมเหตุผล ⛔ ห้ามตอบ 200 พร้อม rows ว่าง
 * ⑤ **ไม่รับ `from`/`to`** — เส้นนี้ไม่ใช่อนุกรมเวลา มันคือ *ทะเบียนเงื่อนไขของรอบหนึ่ง*
 *    รับ `?round=YYYY-MM-DD` ได้ · **รอบที่ไม่มี ⇒ 404 พร้อมลิสต์รอบที่มี**
 *    ⛔ ห้ามหยิบรอบที่ใกล้ที่สุดมาตอบ — เงื่อนไขของรอบที่ไม่มีใครถาม **แยกไม่ออกจากคำตอบที่ถูก**
 *    (กฎข้อ 22 ที่บีดีขอจากฝั่ง Choice เอง ใช้กับเส้นของบีดีด้วย)
 * ⑥ **อ่านก้อนไม่ได้ ⇒ 503** · **ยังไม่เคยเผยแพร่ ⇒ 503 พร้อมบอกว่าต้องทำอะไร**
 *    ⚠️ **ด่าน `cur.fail` กับ try/catch รอบนอกกันกันเอง** — ถอดอันใดอันหนึ่งออก เส้นนี้ยังตอบ
 *    503 เหมือนเดิม (ชุดทดสอบยังผ่าน) แต่ **ถอดทั้งคู่แล้วอ่าน `d.rows` ของ undefined**
 *    ⇒ ห้ามถอดอันไหนโดยคิดว่า "อีกอันก็มีอยู่" (กับดักเดียวกับ `tokenOk`)
 * ⑦ ⛔ **ประกอบคำตอบทีละ field จาก allow-list** ไม่ spread ของที่เก็บไว้ — field ที่หลุดเข้า
 *    ก้อนวันหลังจะข้ามไปถึงคู่ค้าเองโดยไม่มีใครตั้งใจ (กฎของ `api/pricelist.js`)
 * ==========================================================================*/

/* ช่องที่ส่งออกได้ — ตรงกับตารางใน FIELDS-PROMO.md ข้อ 1 เป๊ะ ๆ
   ⚠️ เพิ่มช่องได้ ⛔ ห้ามลบหรือเปลี่ยนความหมายของช่องที่มีอยู่ (สัญญา /v1/) */
export const OUT = ["uni_code", "name", "pack_size", "pack_size_src", "has_promo",
  "on_invoice_free_buy", "on_invoice_free_get", "on_invoice_discount_baht_per_case",
  "off_invoice_rebate_baht_per_case", "off_invoice_free_buy", "off_invoice_free_get",
  "has_rebate", "has_free_price", "is_fighting_rate",
  /* 🔤 14 ธ.ค. 69: `is_twin_pack` → `promo_is_twin_pack` (ก่อนเปิดสวิตช์) — ชื่อเดิมอ่านได้ว่า
     "สินค้าตัวนี้เป็นแพ็คคู่" ทั้งที่ตอบว่า **เงื่อนไขโปรรอบนี้เขียนคำว่า Twin Pack ไว้**
     ⚠️ ⛔ สิ่งที่อธิบาย "ลังละกี่ชิ้นต่างกัน 2 เท่า" คือ `pack_size` + ชื่อสินค้า ⛔ ไม่ใช่ช่องนี้ */
  "promo_is_twin_pack",
  "promo_window_text", "promo_window_start", "promo_window_end", "extra_terms",
  /* 🔴 `terms_text` มาจาก `pm` **หรือ** `pmu` (ข้อความที่ตัวแปลอ่านไม่ออกแต่ใบเขียนไว้)
     ⇒ `has_promo:false` + `terms_unreadable:true` = *ใบเขียนไว้ แต่บีดีแปลไม่ออก*
     ⛔ ไม่ใช่ "ยูนิลีเวอร์ไม่ให้โปร" — สามสถานะ ห้ามยุบเป็นสอง */
  "terms_text", "terms_unreadable",
  "bbf_buy_cases", "bbf_free_cases", "bbf_free_code", "bbf_free_code_source",
  "as_of_order_round"];

export function pickRow(r) {
  const o = {};
  for (const k of OUT) { const v = r ? r[k] : undefined; o[k] = v === undefined ? null : v; }
  return o;
}

/* ⚠️ **วันที่จริง ไม่ใช่แค่รูปร่างถูก** — `2026-13-40` ผ่านการเช็กรูปแบบได้ แล้วจะกลายเป็น
   prefix ที่ไม่มีทางตรงกับอะไร (กฎ `ymdReal` ของ `parseDrop` · ด่านเดียวกันอยู่ที่ `api/ptnpub.js`) */
export function realYmd(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < YEAR_MIN || y > YEAR_MAX || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/* รอบทั้งหมดที่เก็บไว้ อ่านจาก **ชื่อก้อน** ⇒ ไม่ต้องดาวน์โหลดอะไรเลย (ลิสต์ให้ขนาดมาฟรี)
   ⚠️ ชื่อที่อ่านไม่ออกถูกข้ามไป **ไม่ใช่ถูกลบ** — การลบเป็นเรื่องของตัวเผยแพร่เท่านั้น */
export function roundsOf(blobs, prefix) {
  const s = new Set();
  (blobs || []).forEach(b => {
    const n = String(b.pathname || b.url || "");
    const i = n.lastIndexOf(prefix);
    if (i < 0) return;
    const m = n.slice(i + prefix.length).match(/^(\d{4}-\d{2}-\d{2})-/);
    if (m) s.add(m[1]);
  });
  return [...s].sort();
}

/* ⚠️ `run` รับ listFn/fetchFn เข้ามา **เพื่อให้ชุดทดสอบขับได้ทุกกิ่ง** แบบเดียวกับ
   `api/ptnstock.js` ⛔ ห้ามเปลี่ยนให้เรียก `list` ตรง ๆ */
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

  const f = FEEDS.filter(x => x.r === "promo")[0];
  if (!f || !f.open) {
    return res.status(503).json({ ok: false, error: "feed_not_open", route: "promo",
      why: (f && f.needs) || "ยังไม่เปิดเส้นนี้", contract: CONTRACT, as_of: nowBkk() });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ ok: false, error: "store_unavailable", route: "promo",
      why: "ระบบของบีดียังอ่านที่เก็บข้อมูลไม่ได้ — ลองใหม่อีกครั้ง", contract: CONTRACT });
  }

  /* ⑤ รับได้แค่ `round` และต้องเป็น YYYY-MM-DD เป๊ะ ๆ — รูปแบบเพี้ยนจะกลายเป็น prefix
     ที่กลืนรอบอื่น (กับดัก `LEADIMG_PREFIX`) ⇒ ปฏิเสธไปเลย ⛔ ไม่ซ่อมให้ */
  const qRaw = String((req.query && req.query.round) || "").trim();
  if (qRaw && !realYmd(qRaw)) {
    return res.status(400).json({ ok: false, error: "bad_round", route: "promo",
      why: "round ต้องเป็น YYYY-MM-DD เช่น 2026-12-08 — ไม่ใส่เลย = รอบล่าสุด",
      contract: CONTRACT, as_of: nowBkk() });
  }

  try {
    const { blobs } = await listFn({ prefix: FORPRO_PREFIX });
    const rounds = roundsOf(blobs, FORPRO_PREFIX);
    /* ⑥ ยังไม่เคยเผยแพร่ — **ไม่ใช่ "ยูนิลีเวอร์ไม่ให้โปร"** */
    if (!rounds.length) {
      return res.status(503).json({ ok: false, error: "not_published_yet", route: "promo",
        why: "ฝั่งบีดียังไม่ได้เผยแพร่เงื่อนไขโปรรอบแรก — แอดมินต้องอัพใบสั่งซื้อ (ใบเปล่า) หนึ่งครั้งหลังเส้นนี้เปิด",
        contract: CONTRACT, as_of: nowBkk() });
    }
    /* ⑤ รอบที่ขอมาแต่ไม่มี ⇒ 404 พร้อมลิสต์รอบที่มี ⛔ ไม่หยิบรอบใกล้เคียงมาตอบ */
    if (qRaw && rounds.indexOf(qRaw) < 0) {
      return res.status(404).json({ ok: false, error: "round_not_found", route: "promo",
        why: "บีดีไม่มีเงื่อนไขโปรของรอบนี้ — ⛔ ระบบไม่หยิบรอบที่ใกล้ที่สุดมาตอบแทน เพราะเงื่อนไขของอีกรอบแยกไม่ออกจากคำตอบที่ถูก",
        round: qRaw, rounds_available: rounds, contract: CONTRACT, as_of: nowBkk() });
    }
    const round = qRaw || rounds[rounds.length - 1];

    const cur = await newestUnder(FORPRO_PREFIX + round + "-", listFn, fetchFn);
    if (cur.first || cur.fail || !cur.data) {
      return res.status(503).json({ ok: false, error: "read_failed", route: "promo",
        why: "อ่านเงื่อนไขโปรของรอบ " + round + " ที่เผยแพร่ไว้ไม่ได้ — ข้อมูลไม่ได้หาย ลองใหม่อีกครั้ง",
        round, rounds_available: rounds, contract: CONTRACT, as_of: nowBkk() });
    }

    const d = cur.data;
    const rows = Array.isArray(d.rows) ? d.rows.map(pickRow) : [];
    if (!rows.length) {
      return res.status(503).json({ ok: false, error: "published_empty", route: "promo",
        why: "ก้อนที่เผยแพร่ไว้ของรอบนี้ไม่มีแถว — ⛔ ไม่ได้หมายความว่ายูนิลีเวอร์ไม่ให้โปร แจ้งฝั่งบีดี",
        round, contract: CONTRACT, as_of: nowBkk() });
    }
    const hd = (d.health && typeof d.health === "object") ? d.health : {};
    const kd = (d.kinds && typeof d.kinds === "object") ? d.kinds : {};
    const nPm = typeof d.promo_rows === "number" ? d.promo_rows : rows.filter(r => r.has_promo).length;

    return res.status(200).json({
      ok: true,
      as_of: nowBkk(),
      contract: CONTRACT,
      route: "promo",
      service: "bd-distribution",
      /* ⚠️ ประกาศฝั่งให้ **เครื่องอ่าน** ไม่ใช่เขียนไว้แต่ในเอกสาร (บทเรียนรอบที่ 4) */
      side: PROMO_BASIS.side,
      side_note: PROMO_BASIS.side_note,
      /* ⚠️⚠️ `unit` เป็น **`null` ด้วยเหตุผลของเส้นนี้เอง** — เส้นนี้ไม่ขนจำนวนสินค้าเลย
         หน่วยอยู่ในชื่อช่องของแต่ละช่อง (ดู `UNIT_TERMS` ที่ `api/partner.js`)
         ⛔ ห้ามยุบกับเหตุผลของ `choice.promo` ซึ่งเป็น null เพราะหน่วยอยู่ต่อแถว
         ⛔ และหน่วยไม่ซ้ำอยู่สองที่: `unit` คือคำตอบของ "หน่วยคืออะไร" · `unit_rules` มีแต่ *กฎ* */
      unit: UNIT_TERMS,
      unit_rules: {
        unit_why: "feed นี้ไม่มีจำนวนสินค้าเลย มีแต่เงื่อนไขโปร ⇒ หน่วยอยู่ในชื่อช่องของแต่ละช่องเอง (..._buy/..._get เป็นลัง · ..._baht_per_case เป็นบาทต่อลัง) ⛔ เหตุผลคนละข้อกับ unit:null ของ choice.promo (ของเขาหน่วยอยู่ต่อแถวที่ qty_unit) ⛔ ห้ามยุบสองเหตุผล",
        ratio_rule: "on_invoice_free_buy/get เป็น **อัตราส่วน** ยูนิลีเวอร์เขียนเป็นลัง · อัตราส่วนเท่ากันไม่ว่านับเป็นลังหรือชิ้น **ตราบใดที่รหัสที่ซื้อกับรหัสที่แถมเป็นรหัสเดียวกัน** ⚠️ ถ้าคนละรหัสและขนาดบรรจุต่างกัน ต้องแปลงด้วย pack_size ของทั้งสองรหัส",
        money_rule: "ทุกช่องเงินเป็น **บาทต่อลัง** ตามที่ใบสั่งซื้อเขียน ⇒ ต่อชิ้น = ÷ pack_size ⛔ ห้ามอ่านเป็นต่อชิ้น · pack_size null ⇒ แปลงไม่ได้ ⛔ ไม่ใช่เท่าเดิม",
        on_vs_off_rule: "on-invoice ลดบนบิลเลย · off-invoice ได้คืนทีหลัง ⇒ ⛔ ห้ามบวกกัน · off-invoice ไม่เปลี่ยนราคาหน้าบิล แต่เปลี่ยนทุนจริง",
      },
      /* 🔑 สถานะที่ต้องแยกให้ครบ — ประกาศให้เครื่องอ่าน ⛔ ไม่ใช่เขียนแต่ในเอกสาร
         (เดิมเขียนว่า "สามสถานะ" ⇒ สี่ตั้งแต่ 14 ธ.ค. 69 และข้อควรระวังที่ห้าอยู่ที่
          `health.form_marked_unexplained_rows` — ดู `PROMO_BASIS.states`) */
      scope: "order_form_codes_of_that_round",
      scope_note: "ขอบเขต = **ทุกรหัสในใบสั่งซื้อของบีดีรอบนั้น รวมรหัสที่ไม่มีโปร** · has_promo:false **+ terms_unreadable:false** = ยูนิลีเวอร์ไม่ให้โปรรหัสนี้รอบนี้ **จริง ๆ** ⛔ ไม่ใช่ข้อมูลขาด ⚠️ **ยกเว้นเมื่อ health.form_marked_unexplained_rows > 0** (ใบระบายสีเองว่าแถมในบิล แต่บีดีอ่านเงื่อนไขไม่ออก) ⇒ รอบนั้นห้ามอ่านว่าไม่มีโปรแบบเหมารวม · has_promo:false **+ terms_unreadable:true** = ใบเขียนเงื่อนไขไว้ แต่บีดีแปลข้อความนั้นไม่ออก ⇒ อ่าน terms_text เอาเอง ⛔ ห้ามอ่านว่าไม่มีโปร · **ไม่มีแถวเลย** = รหัสนั้นไม่อยู่ในใบรอบนั้น ⇒ บีดีสั่งไม่ได้รอบนี้ ⛔ ไม่ใช่ 'ไม่มีโปร' ⛔ ไม่ใช่ข้อมูลตกหล่น · ⚠️ ไม่ใช่คำพูดถาวร รหัสกลับมาอยู่ในรอบหน้าได้ · feed นี้ไม่มีการแบ่งหน้า row_count คือทั้งหมด",
      /* 📦 เพดานแถวต่อรอบ — ประกาศไว้ให้เครื่องอ่าน ⛔ ไม่ใช่ให้ไปโดน 413 ก่อนถึงจะรู้
         (ฝั่ง Choice ขอหลักข้อนี้กับเส้น `sales` ของเราเอง ⇒ ใช้กับทุกเส้นของบีดี) */
      row_cap: ROW_CAPS.promo_publish,
      row_cap_note: "เกินเพดานนี้ ตัวเผยแพร่จะ **ไม่ส่งรอบนั้นเลย** ⛔ ไม่ส่งครึ่งเดียว ⇒ รอบนั้นจะหายไปจาก rounds_available · วัดจริง 1,254 แถว/รอบ",
      order_round_date: round,
      /* complete_through มาคู่กับคำตอบของ feed นี้เอง ⛔ ไม่ใช่จาก meta (กฎข้อ 17)
         ⚠️ **เป็นข้อความวันที่หรือ null เท่านั้น ⛔ ไม่ใช่ object** (กฎข้อ 30) */
      complete_through: round,
      complete_through_note: "รอบใบสั่งซื้อที่คำตอบนี้เป็นของมัน (ค่าเดียว เป็นข้อความวันที่หรือ null) · เงื่อนไขของรอบอื่นขอได้ที่ ?round= และรอบที่บีดีมีอยู่ใน rounds_available",
      rounds_available: rounds,
      /* ⚠️ สามสถานะ: true = เงื่อนไขทั้งรอบเหมือนรอบก่อน · false = เปลี่ยน ·
         **null = อ่านรอบก่อนไม่ได้ หรือยังไม่มีรอบก่อน** ⛔ ไม่ใช่ "เหมือนเดิม"
         🔑 เทียบเฉพาะ *เงื่อนไข* ⛔ ไม่นับชื่อสินค้า/ขนาดบรรจุ/ตัวทานจาก BUM ซึ่งมาจากไฟล์อื่น
            และเปลี่ยนเองได้โดยที่ยูนิลีเวอร์ไม่ได้เปลี่ยนอะไรเลย */
      same_as_previous_round: (typeof d.same_as_previous_round === "boolean") ? d.same_as_previous_round : null,
      previous_round: d.previous_round || null,
      row_count: rows.length,
      promo_row_count: nPm,
      /* ⚠️ `cross_check_from_bum:false` = ตอนสร้างก้อนนี้ยังไม่ได้โหลดไฟล์ต้นทุน BUM
         ⇒ ช่อง `bbf_*` เป็น **"ไม่รู้" ⛔ ไม่ใช่ "ไม่มีโปรแถมนอกบิล"** (ไม่รู้ ≠ ไม่มี) */
      cross_check_from_bum: d.bum_loaded === true,
      health: {
        /* ⚠️ `ok` ตอบแค่ "ใช้เป็นตัวตั้งได้ไหม" ⛔ ไม่ใช่ "เงื่อนไขครบถ้วน" — ธงที่เป็น false
           ตลอดกาลคือธงที่ไม่มีใครอ่าน (บทเรียนจาก `health.ok` ของฝั่ง Choice เอง) */
        ok: nPm > 0,
        ok_note: "true = รอบนี้มีรหัสที่ยูนิลีเวอร์ให้โปรอย่างน้อยหนึ่งรหัส ⇒ ใช้เป็นตัวตั้งได้ · ⛔ ไม่ได้แปลว่าเงื่อนไขครบทุกรหัส",
        multi_term_rows: Number(hd.multi_term_rows) || 0,
        no_name_rows: Number(hd.no_name_rows) || 0,
        no_pack_size_rows: Number(hd.no_pack_size_rows) || 0,
        bbf_rows: Number(hd.bbf_rows) || 0,
        bbf_assumed_rows: Number(hd.bbf_assumed_rows) || 0,
        /* 🔴 **รหัสที่ใบเขียนเงื่อนไขไว้ แต่บีดีแปลข้อความนั้นไม่ออก** (`terms_unreadable:true`)
           ⇒ อ่าน `terms_text` ของแถวนั้นเอง ⛔ ห้ามอ่านว่า "ยูนิลีเวอร์ไม่ให้โปร" */
        terms_unreadable_rows: Number(hd.terms_unreadable_rows) || 0,
        /* ⚠️⚠️ **ธงนี้สำคัญกว่าตัวเลขข้างบน** — `false` แปลว่า *รอบนี้อ่านด้วยกฎเก่าที่ยังไม่
           เก็บข้อความที่แปลไม่ออก* ⇒ `terms_unreadable_rows: 0` ของรอบนั้น = **ไม่รู้**
           ⛔ ไม่ใช่ "ใบสะอาดทั้งใบ" · `true` ⇒ เลขนั้นเชื่อถือได้
           🔑 กฎเดียวกับ `peHasPm` ของบีดีเอง: รอบที่อัพก่อนตัวอ่านจะมีอยู่ **ต้องบอกว่าไม่รู้**
              และวิธีแก้คือ **แอดมินอัพใบสั่งซื้อรอบนั้นซ้ำหนึ่งครั้ง** ⛔ ไม่ใช่แก้โค้ด */
        terms_unreadable_known: d.terms_kept === true,
        /* 🟨 **รหัสที่ใบระบายสีเองว่าแถมในบิล แต่บีดีอ่านเงื่อนไขไม่ออกเลย** (14 ธ.ค. 69)
           ⇒ แถวพวกนี้ออกไปว่า `has_promo:false` + `terms_unreadable:false` ซึ่งตามตาราง
              `basis.states` อ่านว่า *ไม่มีโปรจริง ๆ* ⛔ แต่ใบบอกเองว่ามี
           ⇒ **เลขนี้ > 0 ⇒ ห้ามอ่านรอบนี้ว่า "ไม่มีโปร" แบบเหมารวม** · รายชื่อรหัสอยู่ที่
              ล็อกการอัพไฟล์ฝั่งบีดี (ฝั่งที่ดูใบได้) ⛔ ไม่ส่งรายรหัสข้ามฝั่ง เพราะใบไม่ได้
              ระบายสีทุกแถวที่มีของแถม ⇒ ธงรายแถวจะโกหกในทางกลับกัน
           📏 วัดบนใบ 25 พ.ย. 69 ได้ **0 รหัส** (ระบายสี 34 เขียนครบ 34) ⇒ ตาข่าย ไม่ใช่การซ่อม */
        form_marked_unexplained_rows: Number(hd.form_marked_unexplained_rows) || 0,
        promo_kinds: {
          on_free: Number(kd.on_free) || 0, on_discount: Number(kd.on_discount) || 0,
          off_rebate: Number(kd.off_rebate) || 0, off_free: Number(kd.off_free) || 0,
          rebate_flag: Number(kd.rebate_flag) || 0, free_price: Number(kd.free_price) || 0,
          fighting_rate: Number(kd.fighting_rate) || 0, twin_pack: Number(kd.twin_pack) || 0,
        },
      },
      /* นิยามทุกข้อ ส่งมากับคำตอบ **และ** อยู่ใน meta ⇒ ประตูกับ meta เถียงกันเองไม่ได้ */
      basis: PROMO_BASIS,
      published_at: d.up || null,
      rows,
    });
  } catch (e) {
    return res.status(503).json({ ok: false, error: "read_failed", route: "promo",
      why: "อ่านเงื่อนไขโปรที่เผยแพร่ไว้ไม่ได้ — ข้อมูลไม่ได้หาย ลองใหม่อีกครั้ง",
      contract: CONTRACT, as_of: nowBkk() });
  }
}
