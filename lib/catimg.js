/* 🖼 รูปสินค้าในหน้าราคาลูกค้า — ของกลางที่ api/catimg.js · api/price.js · api/pricelist.js ใช้ร่วมกัน
 *
 * ที่มา: เจ้าของสั่ง (22 ธ.ค. 69) ให้บีดีใช้รูปสินค้าจากเว็บ Choice แต่เปลี่ยนกรอบ/แถบ/ป้ายแดงเป็นน้ำเงิน
 *   ⛔ เซิร์ฟเวอร์ไม่ดึงรูปจาก Shopee/TikTok เอง — เซิร์ฟเวอร์ดึงแค่ "รายการลิงก์" จากเว็บ Choice
 *      เบราว์เซอร์ของผู้จัดการเป็นคนโหลดรูป แปลงสี แล้วส่งไฟล์ที่แปลงแล้วมาเก็บ
 *   ⛔ หน้าราคาลูกค้ายังอ่านแค่ใบหัวเสือ — แผนที่รูปถูกฝังในใบหัวเสือ (field `img`) และกรองซ้ำก่อนส่งออก
 */
import { CATIMG_PREFIX } from "./snapshot.js";

export const CODE_RE = /^[0-9A-Za-z]{4,20}$/;
export const HASH_RE = /^[0-9a-z]{6,16}$/;
const NAME_RE = /^bd-catimg-([0-9A-Za-z]{4,20})-([0-9a-z]{6,16})(?:-[^/\s]+)?\.jpg$/;
/* ลิงก์รูปที่ยอมส่งให้ลูกค้า: ต้องเป็นไฟล์ของเราเองใน Vercel Blob ใต้ prefix รูปสินค้าเท่านั้น
   ⚠️ ไม่ผูกตัวพิมพ์เล็ก/ใหญ่ของชื่อที่เก็บ (store id) และรูปแบบส่วนสุ่มท้ายชื่อ — ตรวจแค่ https + โดเมน Blob + path */
function okImgUrl(u) {
  if (typeof u !== "string" || u.length > 400) return false;
  let x;
  try { x = new URL(u); } catch { return false; }
  return x.protocol === "https:" && !x.search && !x.hash && !x.username &&
    /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/.test(x.hostname.toLowerCase()) &&
    /^\/bd-catimg-[^/\s]+\.jpg$/.test(x.pathname);
}

export function parseCatName(pathname) {
  const m = NAME_RE.exec(String(pathname || ""));
  return m ? { code: m[1], h: m[2] } : null;
}

/* รูปล่าสุดของแต่ละรหัส {code:{h,url,at}} — โยน error ถ้า list ไม่สำเร็จ (ให้คนเรียกตัดสินเอง ห้ามเดาว่าไม่มีรูป) */
export async function listCatImgs(listFn) {
  const out = {};
  let cursor;
  for (let page = 0; page < 50; page++) {
    const r = await listFn({ prefix: CATIMG_PREFIX, cursor, limit: 1000 });
    for (const b of r.blobs || []) {
      const p = parseCatName(b.pathname);
      if (!p || !okImgUrl(b.url)) continue;
      const at = new Date(b.uploadedAt).getTime() || 0;
      if (!out[p.code] || at > out[p.code].at) out[p.code] = { h: p.h, url: b.url, at };
    }
    if (!r.hasMore || !r.cursor) return out;
    cursor = r.cursor;
  }
  return out;
}

/* แผนที่ที่ฝังในใบหัวเสือ / ส่งให้ลูกค้า: เฉพาะรหัสที่มีในรายการราคา และลิงก์ที่เป็นไฟล์ของเราเอง */
export function cleanImgMap(img, items) {
  const out = {};
  if (!img || typeof img !== "object" || !items || typeof items !== "object") return out;
  for (const k of Object.keys(img)) {
    const u = img[k];
    if (CODE_RE.test(k) && Object.prototype.hasOwnProperty.call(items, k) && okImgUrl(u)) out[k] = u;
  }
  return out;
}

export function imgMapOf(done, items) {
  const m = {};
  for (const k of Object.keys(done || {})) m[k] = done[k].url;
  return cleanImgMap(m, items);
}

export function sameMap(a, b) {
  const ka = Object.keys(a || {}), kb = Object.keys(b || {});
  if (ka.length !== kb.length) return false;
  for (const k of ka) if ((a || {})[k] !== (b || {})[k]) return false;
  return true;
}

/* รายการลิงก์จากเว็บ Choice — รับเฉพาะรหัสหน้าตาปกติ + ลิงก์ https ที่ไม่ยาวผิดปกติ */
export function cleanSrcMap(images) {
  const out = {};
  if (!images || typeof images !== "object") return out;
  for (const k of Object.keys(images)) {
    const u = images[k];
    if (CODE_RE.test(k) && typeof u === "string" && /^https:\/\/[^\s"'<>]{8,500}$/.test(u)) out[k] = u;
  }
  return out;
}
