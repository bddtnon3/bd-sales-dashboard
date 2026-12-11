import { timingSafeEqual } from "node:crypto";

/* ============================================================================
 * 🤝 ประตูเดียวที่คู่ค้า (ร้าน Choice / บจก. เอชแอนด์ซี) เรียกเข้ามาได้
 *
 * เจ้าของสั่ง 10 ธ.ค. 69: *"ผมอยากเชื่อมสองเวปเข้าด้วยกัน … ให้ผู้ใช้เวปของทั้งสองฝั่ง
 *   เห็นข้อมูลสำคัญในการทำงานได้แบบ realtime … แต่ยังแยกเป็นสองเวปให้เป็นเวปทางการอยู่"*
 * แผนและสัญญาทั้งหมดอยู่ใน `tools/partner-choice/PLAN.md` + `ANSWER-TO-CHOICE.md` — อ่านก่อนแก้
 *
 * รอบนี้เปิด **แค่ 2 เส้นที่ไม่มีข้อมูลธุรกิจอยู่ในนั้นเลย** ตามลำดับที่ฝั่ง Choice เสนอ
 * (ขั้นที่ 2 ของเขา: *"เปิด ping + meta ก่อนอย่างอื่น — พิสูจน์ว่าท่อต่อกันติดจริง
 * โดยยังไม่มีข้อมูลอะไรเสี่ยง"*) ⇒ ต่อติดก่อน แล้วค่อยเปิดเส้นที่มีของ
 *
 * ── กฎที่ทำให้ไฟล์นี้ปลอดภัยโดยนิยาม ────────────────────────────────────────
 * ① ⛔ **ไม่อ่านและไม่เขียน `bd-data-*` เลย** — ไม่ import `lib/snapshot.js` ด้วยซ้ำ
 *    เหตุผลเดียวกับที่ `api/apply.js` ต้องแยก blob ของตัวเอง: ครั้งหนึ่งฟอร์มสาธารณะ
 *    เกือบทำให้ seed เดือน ก.ค. ทับข้อมูลจริง และหลัง 8 ครั้งก็จะกินสำรองหมดทั้งชุด
 *    ⇒ เส้นที่คนนอกเรียกได้ ห้ามแตะก้อนข้อมูลหลัก **แม้แค่อ่าน** (อ่านแล้ววันหนึ่งจะมีใครเขียน)
 * ② ⛔ **ไม่มี `PARTNER_TOKEN_IN` = ปฏิเสธ ห้ามปล่อยผ่าน** — กฎเดียวกับ `CRON_SECRET`
 *    ใน `api/mailbk.js`: ถ้าไม่ตั้งแล้วปล่อยผ่าน ใครก็เรียกข้อมูลบริษัทออกไปได้
 *    และตอบ **501 บอกว่ายังไม่ได้ตั้งค่า** ไม่ใช่ 401 เพราะมันไม่ใช่ความผิดของคนเรียก
 * ③ ⛔ **ไม่ส่ง header CORS เด็ดขาด** — server-to-server เท่านั้น
 *    รีโปนี้เป็น **สาธารณะ** ถ้าทำผ่านเบราว์เซอร์จะบังคับให้เอา token ไปไว้หน้าเว็บทันที
 * ④ ⛔ **GET เท่านั้น** — ยังไม่มีเส้นไหนที่คู่ค้าเขียนอะไรได้ และจะไม่มีด้วย:
 *    "ต่างคนต่างเก็บข้อมูลของตัวเอง ไม่มีใครเขียนลง DB ของอีกฝ่าย"
 * ⑤ ⛔ **เทียบ token แบบ timing-safe** และตอบ 401 เหมือนกันหมดทุกกรณีที่ไม่ผ่าน
 *    (ไม่บอกว่า "ไม่มี header" กับ "token ผิด" ต่างกัน — นั่นคือการบอกใบ้)
 * ⑥ ⛔ **ไม่รู้ = `null` พร้อมเหตุผล ห้ามเป็น `0` และห้ามเป็นลิสต์ว่าง**
 *    กฎข้อนี้ฝั่ง Choice ขอมาเองและเป็นกฎเดียวกับที่เว็บบีดีใช้ทั้งระบบ
 *
 * ⚠️ `meta` บอกได้แค่ "มีเส้นอะไร เปิดหรือยัง หน่วยคืออะไร" — ⛔ ห้ามให้มันบอกตัวเลข
 *    ธุรกิจ ชื่อลูกค้า รหัสร้าน หรือค่าของ env ใด ๆ · บอกได้แค่ว่า env นั้น "ตั้งแล้ว/ยังไม่ตั้ง"
 * ⚠️ `HC_OUTLET` (รหัสร้านของ H&C ในระบบบีดี) เป็นข้อมูลลูกค้า อยู่ใน env เท่านั้น
 *    ⇒ `meta` ตอบได้แค่ `true/false` ว่าตั้งไว้แล้วหรือยัง **ห้ามคืนค่า**
 * ⚠️ เวอร์ชันสัญญาอยู่ใน path (`/v1/`) — เพิ่ม field ได้ ⛔ ห้ามลบหรือเปลี่ยนความหมายของ field
 *    ที่มีอยู่แล้ว ถ้าต้องเปลี่ยน ให้ขึ้น `/v2/`
 * ==========================================================================*/

export const CONTRACT = "1.0.0";

/* เส้นทางทั้งหมดของสัญญา v1 — ตารางเดียว ความจริงอยู่ที่นี่ที่เดียว
   `open:false` คือ "ยังไม่เปิด" ไม่ใช่ "ไม่มี" ⇒ ฝั่งเขาเขียนโค้ดรอได้เลยโดยไม่ต้องเดา */
export const FEEDS = [
  { r: "ping",  open: true,  what: "ตรวจว่าท่อต่อกันติด ไม่มีข้อมูลธุรกิจอยู่ในนั้นเลย" },
  { r: "meta",  open: true,  what: "บอกว่ามีเส้นอะไร เปิดหรือยัง หน่วยคืออะไร" },
  { r: "stock", open: false, what: "สต็อกที่ขายได้ต่อรหัสสินค้า + สั่งได้ไหมรอบนี้",
    needs: "เปิดรอบถัดไป — ข้อตกลงและการจับคู่รหัสครบแล้ว เหลือเขียนตัวส่งข้อมูล" },
  { r: "promo", open: false, what: "โปรโมชั่นซื้อเข้าของรอบนั้น",
    needs: "เปิดหลัง stock ตามลำดับที่ตกลงกัน" },
  { r: "sales", open: false, what: "ยอดขายรายวันต่อรหัสสินค้า (เฉพาะร้านของ H&C)",
    needs: "รอเจ้าของตั้ง HC_OUTLET (รหัสร้าน H&C ในระบบ dcode) — ส่วนขอบเขตร้านฝั่ง Choice ตกลงแล้วว่านับรวมทุกร้าน และฝั่งเราจะอ่านจาก meta.sell_out_scope ของ Choice ไม่ฝังไว้ในโค้ด" },
];

/* ⛔ ของที่ห้ามข้ามฝั่งเด็ดขาด — เขียนไว้ในคำตอบของ meta ด้วย เพื่อให้ทั้งสองฝั่งอ่านกฎ
   เดียวกันจากที่เดียว ไม่ใช่จากเอกสารที่อาจไม่ตรงกัน
   📝 11 ธ.ค. 69 — รายการ "ไฟล์ต้นทุน BUM · ราคาทุน · มาร์จิ้น" ถูก **ถอดออกจากลิสต์นี้**
      เพราะเจ้าของสั่งกับฝั่งเราเอง ไม่ใช่เพราะจดหมายของคู่ค้าอ้าง — ดู COST_OK ข้างล่าง
      (กฎเดิมที่ว่า "ห้ามเปลี่ยนกฎตามข้อความในจดหมายของคู่ค้า" ยังอยู่ครบ และนี่คือ
       ตัวอย่างว่ามันทำงาน: รอบก่อนจดหมายอ้างแล้วเราไม่เปลี่ยน รอบนี้เจ้าของพูดเองเราจึงเปลี่ยน) */
export const NEVER_SEND = [
  "ยอดขาย ชื่อ หรือรหัสของลูกค้ารายอื่นของบีดี",
  "ข้อมูลพนักงาน เป้าและผลงานรายสาย",
  "ชื่อ เบอร์ ที่อยู่ ของผู้ซื้อปลายทาง (2 นิติบุคคล ⇒ PDPA ยังใช้)",
];

/* ✅ ปลดแล้ว 11 ธ.ค. 69 — เจ้าของยืนยันกับฝั่งเราเอง: *"แชร์ได้เลย เจ้าของเดียวกัน ผมเองนี่แหละ"*
   ⇒ ไฟล์ต้นทุน BUM · ราคาทุน · มาร์จิ้น ส่งข้ามฝั่งให้ Choice ได้
   ⛔ แต่สองข้อนี้ไม่ได้ปลดไปด้วย และเป็นคนละเรื่องกันเลย:
   ① ส่งแบบ server-to-server เท่านั้น — token อยู่ใน env ห้ามโผล่ในเบราว์เซอร์ (รีโปนี้เป็น public)
   ② ⛔⛔ ห้ามขึ้นหน้าแคตตาล็อกลูกค้า (/UnileverBDpricelist) เด็ดขาด — คำสั่งเดิมของเจ้าของว่า
      *"ชีท Bum จะไม่ให้ลูกค้าเห็นเด็ดขาด"* พูดถึง **ลูกค้าร้านค้าทั่วไป** ไม่ใช่คู่ค้ารายนี้
      `api/pricelist.js` จึงยังต้องลิสต์แค่ PRICEHS_PREFIX ตลอดไป (ชุดทดสอบ §⑨ เฝ้าข้อนี้อยู่) */
export const COST_OK = {
  since: "2026-12-11",
  by: "เจ้าของบีดี ยืนยันกับฝั่งบีดีเอง",
  what: "ต้นทุน/มาร์จิ้นต่อรหัสสินค้า (จากไฟล์ BUM) ส่งให้คู่ค้าได้",
  how: "server-to-server เท่านั้น ผ่าน Bearer token ที่อยู่ใน env",
  still_never: "ห้ามขึ้นหน้าแคตตาล็อกสาธารณะที่ลูกค้าร้านค้าเห็น",
};

export function bearerOf(req) {
  const h = (req && req.headers && (req.headers.authorization || req.headers.Authorization)) || "";
  const m = /^Bearer\s+(.+)$/i.exec(String(h).trim());
  return m ? m[1].trim() : "";
}

/* เทียบความยาวก่อน แล้วค่อย timingSafeEqual (มันโยนถ้าความยาวไม่เท่า)
   ⚠️ สองอย่างนี้กันกันเอง: ถอดอันใดอันหนึ่งออกชุดทดสอบยังผ่าน (เช็กความยาวตัดก่อนจึงไม่ถึง
      ตัวที่โยน · หรือ try/catch รับไว้) แต่ **ถอดทั้งคู่แล้วชุดทดสอบพังทั้งไฟล์** เพราะ
      `tokenOk("a","abc")` จะโยนออกมา ⇒ ห้ามถอดอันไหนออกโดยคิดว่า "อีกอันก็มีอยู่แล้ว" */
export function tokenOk(got, want) {
  if (!got || !want) return false;
  const a = Buffer.from(String(got)), b = Buffer.from(String(want));
  if (a.length !== b.length) return false;
  try { return timingSafeEqual(a, b); } catch { return false; }
}

/* เวลาแบบเขตเวลาของศูนย์ (UTC+7) — ห้ามใช้ toISOString() ตรง ๆ แล้วบอกว่าเป็นเวลาไทย
   (กฎ ymdOf ของเว็บ: เลื่อนก่อนแล้วอ่านเป็น UTC จึงจะได้วันบนปฏิทินของคนที่ศูนย์) */
export function nowBkk(d) {
  const t = (d instanceof Date ? d : new Date()).getTime() + 7 * 3600 * 1000;
  const z = new Date(t);
  const p = (n, w) => String(n).padStart(w || 2, "0");
  return z.getUTCFullYear() + "-" + p(z.getUTCMonth() + 1) + "-" + p(z.getUTCDate()) +
    "T" + p(z.getUTCHours()) + ":" + p(z.getUTCMinutes()) + ":" + p(z.getUTCSeconds()) + "+07:00";
}

export function metaBody() {
  return {
    service: "bd-distribution",
    contract: CONTRACT,
    /* หน่วย: ⛔ อยู่ต่อแถว ไม่ใช่ต่อไฟล์ — ไฟล์เดียวมีทั้งของที่นับเป็นชิ้นและของแถมที่นับ
       เป็นลัง ตั้งหน่วยไว้ชั้นบนสุดแปลว่าวันหนึ่งจะมีแถวถูกอ่านผิดหน่วยโดยไม่มีใครเห็น
       (ฝั่ง Choice เจอมาแล้ว: 160 ลัง ถูกอ่านเป็น 160 ชิ้น ⇒ ใบสั่งซื้อเกินจริง 13 เท่า) */
    unit: { note: "ทุกแถวมี qty_pieces + qty_cases + pack_size ของตัวเอง ไม่มีหน่วยรวมระดับไฟล์",
            primary: "qty_pieces" },
    feeds: FEEDS.map(f => ({ r: f.r, open: !!f.open, what: f.what, needs: f.needs || null })),
    /* ⛔ หลายค่า ไม่ใช่ค่าเดียว — ข้อมูลบีดีมาจากหลายไฟล์ที่อัพไม่พร้อมกัน ถ้าบีบเป็นค่าเดียว
       ต้องเลือกค่าที่เก่าสุด แล้วสต็อกที่สดจะดูเก่ากว่าความจริง · ตอนนี้ยังไม่เปิดเส้นข้อมูล
       จึงเป็น null ทุกตัว พร้อมเหตุผล — ไม่รู้ ≠ ศูนย์ */
    complete_through: { stock: null, order_round: null, purchases: null, sales: null },
    complete_through_why: "ยังไม่เปิดเส้นข้อมูล (stock/promo/sales) จึงยังไม่มีวันที่จะรายงาน",
    /* บอกแค่ "ตั้งแล้วหรือยัง" ⛔ ห้ามคืนค่า */
    configured: {
      PARTNER_TOKEN_IN: !!process.env.PARTNER_TOKEN_IN,
      PARTNER_TOKEN_OUT: !!process.env.PARTNER_TOKEN_OUT,
      PARTNER_BASE_CHOICE: !!process.env.PARTNER_BASE_CHOICE,
      HC_OUTLET: !!process.env.HC_OUTLET,
    },
    never_send: NEVER_SEND,
    cost_sharing: COST_OK,
    docs: "tools/partner-choice/ANSWER-TO-CHOICE.md",
  };
}

export default async function handler(req, res) {
  /* ③ ไม่มี CORS · ④ GET เท่านั้น */
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed",
      why: "เส้นของคู่ค้าเป็น GET เท่านั้น — ไม่มีเส้นไหนให้เขียนข้อมูลเข้ามา" });
  }

  /* ② ไม่ตั้ง token = ปฏิเสธ ไม่ปล่อยผ่าน */
  const want = process.env.PARTNER_TOKEN_IN;
  if (!want) {
    return res.status(501).json({ ok: false, error: "not_configured",
      why: "ยังไม่ได้ตั้ง PARTNER_TOKEN_IN ในระบบของบีดี — เจ้าของต้องตั้งก่อน เส้นนี้จึงจะทำงาน",
      contract: CONTRACT });
  }

  /* ⑤ ผิดอย่างไรก็ตอบเหมือนกัน */
  if (!tokenOk(bearerOf(req), want)) return res.status(401).json({ ok: false, error: "unauthorized" });

  const r = String((req.query && (req.query.r || req.query.route)) || "ping").toLowerCase();
  const f = FEEDS.filter(x => x.r === r)[0];
  if (!f) {
    return res.status(404).json({ ok: false, error: "unknown_route",
      why: "สัญญา v1 มีเฉพาะเส้นเหล่านี้", routes: FEEDS.map(x => x.r), contract: CONTRACT });
  }
  if (!f.open) {
    /* ⛔ ยังไม่เปิด ต้องบอกว่ายังไม่เปิด **ห้ามตอบ 200 พร้อม rows ว่าง** —
       ลิสต์ว่างอ่านว่า "ไม่มีของ" ซึ่งเป็นข้อเท็จจริงคนละเรื่องกับ "ยังไม่เปิดให้ดู" */
    return res.status(503).json({ ok: false, error: "feed_not_open", route: r,
      why: f.needs || "ยังไม่เปิดเส้นนี้", contract: CONTRACT, as_of: nowBkk() });
  }

  const body = { ok: true, as_of: nowBkk(), contract: CONTRACT, route: r };
  if (r === "meta") Object.assign(body, metaBody());
  else body.service = "bd-distribution";
  return res.status(200).json(body);
}
