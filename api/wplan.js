import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { newestReal, looksEmpty, jrnSnap, jrnDiff, jrnWrite, snapPut } from "../lib/snapshot.js";
import { parseSlot, caseNum, BRAND_COLORS } from "../lib/wplan.js";

/* ============================================================================
 * 🏭 แปลนคลังพาเลท — ประตูเขียนของ "ทีมคลัง" (role wh) โกดัง 12 · 13 · 14
 *
 * ⚠️ ทำไมต้องมีประตูนี้: role `wh` ส่ง state ทั้งก้อนไม่ได้เลย — `api/save.js` รับแต่ `manager`
 *    (ของเดิมทีมคลังแตะได้แค่ขั้นตอนของตัวเองในออเดอร์พิเศษผ่าน `api/spord.js`)
 *    ใบโจทย์ของเจ้าของ 2 ม.ค. 70 ให้ทีมคลังทำได้ 3 อย่าง ⇒ ต้องมีประตูแคบ ๆ ของตัวเอง
 *    ⛔ ห้ามแก้ api/save.js ให้รับ role wh เด็ดขาด — นั่นคือเปิดทั้งเว็บให้ทีมคลังเขียนทับ
 *
 *   act:"pallet" -> WPLAN.pallets[code]   วาง/แก้พาเลทหนึ่งช่อง (ใส่แบรนด์ ขนาด จำนวนลัง)
 *   act:"clear"  -> WPLAN.del[code]       ล้างช่อง = tombstone ไม่ใช่ลบจริง
 *   act:"move"   -> ย้ายพาเลทจากช่องหนึ่งไปอีกช่อง (จำนวนพาเลทรวมต้องเท่าเดิม)
 *   act:"brand"  -> WPLAN.brands[name]    สร้าง/แก้ชื่อ+สีป้ายแบรนด์
 *   act:"cfg"    -> WPLAN.cfg             ขนาดโกดัง/แถว/ชั้น — **ผู้จัดการเท่านั้น**
 *
 * ⚠️ แตะได้ทีละคีย์เดียวต่อครั้ง และแตะได้เฉพาะใน WPLAN — หมวดอื่นทั้งเว็บห้ามโดน
 * ⚠️ `by`/`byName` เอาจาก claims ที่ตรวจแล้ว ไม่ใช่จาก body (หลักเดียวกับ api/promo.js)
 * ⚠️ เดินตาม lib/snapshot.js เหมือน save/promo/plan/spord:
 *    อ่าน snapshot จริงล่าสุด อ่านไม่ได้เลย = ตอบ 503 แล้ว **ไม่เขียนอะไรทั้งนั้น**
 *    ห้ามมี branch "ถอยไปใช้ค่าตั้งต้น" บนทางเขียน (ใบโจทย์ข้อ 10.2)
 * ⛔ repo นี้เป็น public — ห้ามมีรหัสผ่านของ wh1–wh4 ในไฟล์นี้ (อยู่ใน env ของ hosting เท่านั้น)
 * ⛔ ห้ามมีต้นทุน ราคา มาร์จิ้น หรือข้อมูลลูกค้าปลายทางในหมวดนี้เด็ดขาด
 * ==========================================================================*/

const S = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
const HEX = (v, d) => (/^#[0-9A-Fa-f]{6}$/.test(String(v || "")) ? String(v).toUpperCase() : d);
const NUM = (v, lo, hi, d) => { const n = parseFloat(String(v == null ? "" : v).replace(/[, ]/g, "")); return isFinite(n) && n >= lo && n <= hi ? n : d; };
const ACTS = ["pallet", "clear", "move", "brand", "cfg"];

/* รหัสช่องที่ "มีอยู่จริงในผัง" เท่านั้น — กันคนยิง API ตรง ๆ ใส่ช่องมั่ว ๆ เข้ามา
   ตรวจจากค่าที่บันทึกไว้ใน cfg ถ้ามี ไม่งั้นใช้ค่าตั้งต้น (แถว A–D · ล็อก 1–6 · ชั้น 3–4)
   ⚠️ รหัสช่องคือ <โกดัง>-<แถว><ล็อก>-<ชั้น> เช่น 13-A3-4 — `lock` คือเลขล็อกในแถวนั้น */
function slotOk(code, cfg) {
  const s = parseSlot(code);
  if (!s) return false;
  const c = cfg || {};
  const cols = Array.isArray(c.cols) && c.cols.length ? c.cols : ["A", "B", "C", "D"];
  const locks = parseInt(c.locks, 10) > 0 ? parseInt(c.locks, 10) : 6;
  const levels = Array.isArray(c.levels) && c.levels.length ? c.levels : [3, 4];
  if (["12", "13", "14"].indexOf(s.wh) < 0) return false;
  return cols.indexOf(s.col) >= 0 && s.lock >= 1 && s.lock <= locks && levels.indexOf(s.level) >= 0;
}

/* ประกอบเรคอร์ดพาเลทขึ้นใหม่ทั้งใบจากค่าที่รู้จัก — ของแปลกปลอมที่แอบใส่มาจึงเข้า state ไม่ได้
   ⚠️ cases = null แปลว่า "ยังไม่ได้นับ" ไม่ใช่ 0 (กฎ ไม่รู้ ≠ ศูนย์ ของทั้งเว็บ)
   ⛔ เก็บได้แค่ รหัสสินค้า / ปริมาตร / จำนวนลัง — ราคาหรือต้นทุนที่แอบยัดมาจะตกหล่นตรงนี้ */
function cleanPallet(src, old, who, uid) {
  const o = src && typeof src === "object" ? src : {};
  const now = Date.now();
  return {
    brand: S(o.brand, 40),
    pcode: S(o.pcode, 40),        /* รหัสสินค้าจากไฟล์ของ dcode — ไม่ได้เลือกก็ว่างได้ */
    size: S(o.size, 40),          /* ปริมาตรที่ขึ้นในช่อง เช่น 3000G */
    cases: caseNum(o.cases),
    note: S(o.note, 200),
    by: (old && old.by) || uid, byName: who,
    at: (old && old.at) || now, up: now,
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).json({ error: "ยังไม่ได้ตั้งค่า Blob storage" });

  const role = claims.role || "";
  if (role !== "manager" && role !== "wh")
    return res.status(403).json({ error: "บัญชีนี้แก้แปลนคลังไม่ได้" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body) return res.status(400).json({ error: "ไม่มีข้อมูลที่จะบันทึก" });

  const act = String(body.act || "");
  if (ACTS.indexOf(act) < 0) return res.status(400).json({ error: "คำสั่งไม่ถูกต้อง" });
  /* ขนาดโกดังกับจำนวนแถว/ชั้น เป็นโครงของทั้งผัง — ทีมคลังแก้ไม่ได้ ไม่งั้นช่องที่มีของอยู่หลุดผัง */
  if (act === "cfg" && role !== "manager")
    return res.status(403).json({ error: "แก้ขนาดและโครงผังได้เฉพาะผู้จัดการ" });

  const who = S(claims.name, 60);
  const uid = S(claims.u || claims.user || claims.sub || claims.code || role, 40);

  try {
    const cur = await newestReal(list, fetch);
    if (cur.fail) return res.status(503).json({ error: "อ่านข้อมูลล่าสุดจากเซิร์ฟเวอร์ไม่ได้ ยังไม่ได้บันทึก — กรุณาลองใหม่อีกครั้ง" });
    if (cur.first || !cur.data) return res.status(409).json({ error: "ยังไม่มีข้อมูลในระบบ" });
    const data = cur.data;

    const W = data.WPLAN || (data.WPLAN = {});
    /* 📒 ถ่ายรูปไว้ก่อนแก้ — ตอนท้ายเทียบว่าคีย์ไหนเปลี่ยน แล้วลงสมุดก่อนเขียน snapshot */
    /* วัดแล้ว 2 ม.ค. 70: รูปของ 4 ช่องนี้เข้าสมุดได้ถูกต้องทั้งหมด — ช่องที่ล้างลงเป็น null (tombstone)
       · cases:null ("ยังไม่ได้นับ") รอดข้ามสมุดมาเป็น null ไม่กลายเป็น 0 · cfg ลงเป็นรายฟิลด์
       ⚠️ `moves` (ประวัติการย้าย) ไม่ได้เข้าสมุด เพราะสมุดเก็บเป็น "แมปคีย์" ไม่ใช่อาร์เรย์
          ตำแหน่งของจริงทุกช่องเข้าสมุดครบ ⇒ ของไม่หาย แต่ถ้าต้องกู้จากสมุด
          จะเหลือแต่ตำแหน่งล่าสุด ไม่มีบรรทัดประวัติว่าย้ายมาจากไหน */
    const JF = ["pallets", "del", "brands", "cfg"];
    const jb = jrnSnap(W, JF);
    if (!W.pallets) W.pallets = {};
    if (!W.del) W.del = {};
    if (!W.brands) W.brands = {};
    if (!W.cfg) W.cfg = {};
    if (!Array.isArray(W.moves)) W.moves = [];

    const now = Date.now();

    if (act === "pallet") {
      const code = S(body.code, 20);
      if (!slotOk(code, W.cfg)) return res.status(400).json({ error: "ไม่มีช่องนี้ในผัง" });
      const it = cleanPallet(body.item, W.pallets[code] || null, who, uid);
      if (!it.brand) return res.status(400).json({ error: "ยังไม่ได้เลือกแบรนด์" });
      W.pallets[code] = it;
      delete W.del[code];                     /* ของกลับมาแล้ว — ล้าง tombstone ของช่องนั้น */

    } else if (act === "clear") {
      const code = S(body.code, 20);
      if (!slotOk(code, W.cfg)) return res.status(400).json({ error: "ไม่มีช่องนี้ในผัง" });
      if (!W.pallets[code]) return res.status(409).json({ error: "ช่องนี้ว่างอยู่แล้ว" });
      delete W.pallets[code];
      W.del[code] = now;                      /* tombstone — ไม่ใช่ลบจริง */

    } else if (act === "move") {
      const from = S(body.from, 20), to = S(body.to, 20);
      if (!slotOk(from, W.cfg) || !slotOk(to, W.cfg)) return res.status(400).json({ error: "ไม่มีช่องนี้ในผัง" });
      if (from === to) return res.status(400).json({ error: "ช่องต้นทางกับปลายทางเป็นช่องเดียวกัน" });
      const it = W.pallets[from];
      if (!it) return res.status(409).json({ error: "ช่องต้นทางไม่มีพาเลท" });
      /* ⛔ ปลายทางมีของอยู่แล้วห้ามทับ ไม่งั้นพาเลทของปลายทางหายไปเงียบ ๆ */
      if (W.pallets[to]) return res.status(409).json({ error: "ช่องปลายทางมีพาเลทอยู่แล้ว — ย้ายตัวนั้นออกก่อน" });
      W.pallets[to] = Object.assign({}, it, { by: it.by || uid, byName: who, up: now });
      delete W.pallets[from];
      W.del[from] = now;
      delete W.del[to];
      W.moves.push({ f: from, t: to, at: now, by: uid });
      if (W.moves.length > 2000) W.moves = W.moves.slice(-2000);

    } else if (act === "brand") {
      const nm = S(body.name, 40);
      if (!nm) return res.status(400).json({ error: "ยังไม่ได้ใส่ชื่อแบรนด์" });
      const src = (body.color && typeof body.color === "object") ? body.color : {};
      const def = BRAND_COLORS[nm] || { bg: "#6B7686", fg: "#FFFFFF" };
      const old = W.brands[nm] || null;
      W.brands[nm] = {
        bg: HEX(src.bg, (old && old.bg) || def.bg),
        fg: HEX(src.fg, (old && old.fg) || def.fg),
        by: (old && old.by) || uid, byName: who,
        at: (old && old.at) || now, up: now,
      };

    } else {  /* cfg — ผู้จัดการเท่านั้น (เช็คไปแล้วข้างบน) */
      const c = (body.cfg && typeof body.cfg === "object") ? body.cfg : {};
      const old = W.cfg || {};
      /* ⚠️ ขนาดที่ใส่เองถือว่า "รู้จริงแล้ว" — ค่าตั้งต้น 14.00×18.67 ยืมของโกดัง 15 มาก่อน
         (ใบโจทย์ข้อ 12.1 สั่งห้ามเดาขนาดของ 12·13·14 ให้ทำให้แก้ได้จากหน้าตั้งค่าแทน) */
      const w = NUM(c.w, 1, 200, old.w);
      const d = NUM(c.d, 1, 400, old.d);
      W.cfg = Object.assign({}, old, {
        w: w, d: d,
        dimKnown: (w !== undefined && d !== undefined) ? !!c.dimKnown : false,
        note: S(c.note, 300),
        by: uid, byName: who, up: now,
      });
    }

    if (looksEmpty(data)) return res.status(409).json({ error: "ข้อมูลว่างเปล่า — ยกเลิกการบันทึกเพื่อป้องกันข้อมูลเดิมหาย" });

    /* 📒 ลงสมุดก่อน แล้วค่อยเขียน snapshot — สมุดคือของจริงที่ทับกันไม่ได้
       ⚠️ สมุดเขียนไม่สำเร็จ = ตอบ error แล้วไม่เขียนอะไรต่อ ห้ามเงียบ */
    const jrn = jrnDiff("WPLAN", W, JF, jb);
    try { await jrnWrite(put, jrn, who); }
    catch (e) { return res.status(500).json({ error: "บันทึกไม่สำเร็จ ยังไม่ได้เขียนอะไรเลย — ลองกดใหม่อีกครั้ง" }); }

    /* 💾 เขียน snapshot + เข้าตู้เซฟตามวัน + หมุนสำรอง + ลบสมุด — ทางเดียวใน lib/snapshot.js */
    const io = { put, list, del };
    const blob = await snapPut(io, JSON.stringify(data), cur);

    return res.status(200).json({ ok: true, url: blob.url, act: act });
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
}
