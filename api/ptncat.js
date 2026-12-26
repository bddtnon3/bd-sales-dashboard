/* 📚 ประตูคู่ค้า — feed `catalog` ของบีดี: รายชื่อสินค้าจากไฟล์ Product Master (ขาออก)
   เพิ่ม 21 ธ.ค. 69 ให้หน้าจับคู่สินค้าฝั่ง Choice ดึงเองแทนการอัพไฟล์
   ⛔ GET เท่านั้น · ลิสต์ FORCAT_PREFIX เส้นเดียว · ไม่แตะ bd-data-* · ไม่มีราคา/ทุนสักช่อง
   ⛔ การตรวจ token/วิธี import จาก api/partner.js ห้ามเขียนซ้ำ (one rulebook) */
import { list } from "@vercel/blob";
import { FORCAT_PREFIX, newestUnder } from "../lib/snapshot.js";
import { CONTRACT, FEEDS, bearerOf, tokenOk, nowBkk } from "./partner.js";
import { CAT_COLS } from "./ptnpub.js";

const S = (v, n) => String(v == null ? "" : v).slice(0, n);
const strs = a => Array.isArray(a) ? a.map(x => S(x, 60)) : [];

/* แถวแบบย่อ [code,name,brandIdx,catIdx,pack_size,status] — ส่งต่อตามตัวอักษร
   ⛔ ตัดเหลือ 7 ช่องเสมอ (ช่องที่ 7 = Lead Base Pack · ก้อนเก่า 6 ช่องได้ "") */
export function pickRow(r, nb, nc) {
  if (!Array.isArray(r)) return null;
  const code = S(r[0], 20).trim();
  if (!code) return null;
  const bi = Number.isInteger(r[2]) && r[2] >= 0 && r[2] < nb ? r[2] : -1;
  const ci = Number.isInteger(r[3]) && r[3] >= 0 && r[3] < nc ? r[3] : -1;
  const ps = Number.isInteger(r[4]) && r[4] > 1 ? r[4] : null;
  const lb = S(r[6], 20).trim();
  return [code, S(r[1], 160), bi, ci, ps, S(r[5], 12), /^[A-Za-z0-9]{4,20}$/.test(lb) && /[A-Za-z]/.test(lb) ? lb : ""];
}

export default function handler(req, res) { return run(req, res, list, fetch); }

export async function run(req, res, listFn, fetchFn) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "method_not_allowed",
      why: "เส้นของคู่ค้าเป็น GET เท่านั้น" });
  }
  const want = process.env.PARTNER_TOKEN_IN;
  if (!want) {
    return res.status(501).json({ ok: false, error: "not_configured",
      why: "ยังไม่ได้ตั้ง PARTNER_TOKEN_IN ในระบบของบีดี", contract: CONTRACT });
  }
  if (!tokenOk(bearerOf(req), want))
    return res.status(401).json({ ok: false, error: "unauthorized" });
  const f = FEEDS.filter(x => x.r === "catalog")[0];
  if (!f || !f.open) {
    return res.status(503).json({ ok: false, error: "feed_not_open", route: "catalog",
      why: (f && f.needs) || "ยังไม่เปิดเส้นนี้", contract: CONTRACT, as_of: nowBkk() });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ ok: false, error: "store_unavailable", route: "catalog",
      why: "ระบบของบีดียังอ่านที่เก็บข้อมูลไม่ได้ — ลองใหม่อีกครั้ง", contract: CONTRACT });
  }
  try {
    const cur = await newestUnder(FORCAT_PREFIX, listFn, fetchFn);
    if (cur.first) {
      return res.status(503).json({ ok: false, error: "not_published_yet", route: "catalog",
        why: "ฝั่งบีดียังไม่ได้เผยแพร่รายชื่อสินค้า — แอดมินบีดีต้องอัพไฟล์ Product Master หนึ่งครั้ง",
        contract: CONTRACT, as_of: nowBkk() });
    }
    if (cur.fail || !cur.data) {
      return res.status(503).json({ ok: false, error: "read_failed", route: "catalog",
        why: "อ่านรายชื่อสินค้าที่เผยแพร่ไว้ไม่ได้ — ข้อมูลไม่ได้หาย ลองใหม่อีกครั้ง",
        contract: CONTRACT, as_of: nowBkk() });
    }
    const d = cur.data;
    const brands = strs(d.brands), categories = strs(d.categories);
    const rows = (Array.isArray(d.rows) ? d.rows : [])
      .map(r => pickRow(r, brands.length, categories.length)).filter(Boolean);
    if (!rows.length) {
      return res.status(503).json({ ok: false, error: "published_empty", route: "catalog",
        why: "ก้อนที่เผยแพร่ไว้ไม่มีแถว — แจ้งฝั่งบีดี", contract: CONTRACT, as_of: nowBkk() });
    }
    return res.status(200).json({
      ok: true, as_of: nowBkk(), contract: CONTRACT, route: "catalog", service: "bd-distribution",
      cols: CAT_COLS, brands, categories, rows, row_count: rows.length,
      unit: null,
      unit_note: "feed นี้ไม่มีจำนวนสินค้า · pack_size = ชิ้นต่อลังตามไฟล์ Product Master · null = ไม่รู้ ⛔ ไม่ใช่ 1",
      scope_note: "รายชื่อสินค้าที่บีดีรู้จัก (รหัสที่ระบบบีดีใช้งาน ∪ รหัส Active ที่มีชื่อไทย) · brand/category ในแถวเป็นเลขลำดับใน brands[]/categories[] · -1 = ไฟล์ไม่ได้ระบุ · feed นี้ไม่มีราคาหรือทุน",
      complete_through: (d.file_date && /^\d{4}-\d{2}-\d{2}$/.test(d.file_date)) ? d.file_date : null,
      published_at: Number.isFinite(d.up) ? new Date(d.up + 7 * 3600e3).toISOString().slice(0, 19) + "+07:00" : null,
      master_total: Number.isFinite(d.master_total) ? d.master_total : null,
    });
  } catch {
    return res.status(503).json({ ok: false, error: "read_failed", route: "catalog",
      why: "อ่านรายชื่อสินค้าไม่สำเร็จ — ลองใหม่อีกครั้ง", contract: CONTRACT, as_of: nowBkk() });
  }
}
