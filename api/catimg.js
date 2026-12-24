import { put, list } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { CATIMG_PREFIX, PRICEHS_PREFIX, newestUnder } from "../lib/snapshot.js";
import { CODE_RE, HASH_RE, listCatImgs, imgMapOf, sameMap, cleanSrcMap } from "../lib/catimg.js";

/* ============================================================================
 * 🖼 รูปสินค้าจากเว็บ Choice สำหรับหน้าราคาลูกค้า — ผู้จัดการเท่านั้น
 *
 *   GET  ?src=choice       รายการลิงก์รูปจากเว็บ Choice (หน้า wholesale สาธารณะ) {รหัส: ลิงก์}
 *                          ⛔ เซิร์ฟเวอร์ดึงแค่รายการลิงก์จากเว็บ Choice — ไม่โหลดตัวรูป ไม่แตะ Shopee/TikTok
 *   GET                    รูปที่แปลงแล้วที่เก็บไว้ {รหัส: {h}} (h = แฮชของลิงก์ต้นทาง + รุ่นตัวแปลง)
 *   POST {code,h,jpg}      เก็บรูปที่เบราว์เซอร์แปลงสีแล้ว (JPEG base64) เป็นไฟล์ใหม่ — ไม่ลบของเดิม
 *   POST {action:"stamp"}  ฝังแผนที่รูปล่าสุดลงใบหัวเสือล่าสุด (สำเนาใหม่ เนื้อราคาเหมือนเดิมทุกตัว)
 *                          อ่านใบหัวเสือไม่สำเร็จ = ไม่เขียนอะไร · แผนที่ไม่เปลี่ยน = ไม่เขียน
 * ==========================================================================*/

const MAX_BODY = 1_500_000;
const MAX_JPG = 600_000;

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let n = 0;
    req.on("data", (c) => {
      n += c.length;
      if (n > MAX_BODY) { reject(new Error("payload too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  if (claims.role !== "manager") return res.status(403).json({ error: "เฉพาะผู้จัดการเท่านั้น" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).json({ error: "ยังไม่ได้ตั้งค่า Blob storage" });

  if (req.method === "GET") {
    const q = req.query || {};
    if (String(q.src || "") === "choice") {
      const base = process.env.PARTNER_BASE_CHOICE;
      if (!base) return res.status(501).json({ ok: false, error: "not_configured" });
      const root = String(base).replace(/\/+$/, "");
      /* ① เส้นคู่ค้า images — คีย์ด้วยรหัสบีดีแล้ว (คู่ที่ยืนยันในหน้าจับคู่ของ Choice ชนะ เช่นรหัสใหม่แทนโฉมเก่า)
         token ไปใน header เท่านั้น · ใช้ไม่ได้ (ยังไม่เปิด/ล่ม) ⇒ ② หน้า wholesale สาธารณะ (จับด้วยรหัสเดียวกัน) */
      const tok = process.env.PARTNER_TOKEN_OUT;
      const t0 = Date.now();   /* ฟังก์ชันนี้มีเวลา 60 วิ (vercel.json) — สองทางรวมกันต้องไม่เกิน */
      if (tok) {
        try {
          const r = await fetch(root + "/api/partner/v1/images", {
            cache: "no-store", signal: AbortSignal.timeout(38_000),
            headers: { authorization: "Bearer " + tok, accept: "application/json" },
          });
          const d = r.ok ? await r.json() : null;
          if (d && d.ok && Array.isArray(d.rows)) {
            const m = {};
            for (const x of d.rows) if (x && x.code && !m[x.code]) m[x.code] = x.img;
            const images = cleanSrcMap(m);
            return res.json({ ok: true, via: "partner", images, n: Object.keys(images).length });
          }
        } catch { /* ตกไปใช้ทางสาธารณะ */ }
      }
      const left = 56_000 - (Date.now() - t0);
      if (left < 15_000) return res.status(504).json({ ok: false, error: "เว็บ Choice ตอบช้า ลองใหม่อีกครั้ง" });
      try {
        const r = await fetch(root + "/api/wholesale/catalog?img=1", {
          cache: "no-store", signal: AbortSignal.timeout(left),
        });
        if (!r.ok) return res.status(502).json({ ok: false, error: "เว็บ Choice ตอบ " + r.status });
        const d = await r.json();
        const images = cleanSrcMap(d && d.images);
        return res.json({ ok: true, via: "public", images, n: Object.keys(images).length });
      } catch (e) {
        return res.status(502).json({ ok: false, error: "ติดต่อเว็บ Choice ไม่ได้" });
      }
    }
    try {
      const done = await listCatImgs(list);
      const out = {};
      for (const k of Object.keys(done)) out[k] = { h: done[k].h };
      return res.json({ ok: true, done: out });
    } catch (e) {
      return res.status(503).json({ ok: false, error: "อ่านรายการรูปไม่ได้ — ลองใหม่อีกครั้ง" });
    }
  }

  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });

  let body;
  try { body = JSON.parse((await readBody(req)).toString("utf8")); }
  catch (e) {
    const m = String((e && e.message) || e);
    return res.status(m.includes("too large") ? 413 : 400).json({ error: m.includes("too large") ? "รูปใหญ่เกินไป" : "อ่านข้อมูลที่ส่งมาไม่ได้" });
  }
  if (!body || typeof body !== "object") return res.status(400).json({ error: "ไม่มีข้อมูล" });

  if (body.action === "stamp") {
    try {
      const hs = await newestUnder(PRICEHS_PREFIX, list, fetch);
      if (hs.fail) return res.status(503).json({ ok: false, error: "อ่านใบหัวเสือไม่ได้ จึงยังไม่บันทึกอะไร" });
      if (hs.first || !hs.data || !hs.data.items) return res.json({ ok: true, skipped: "nohs" });
      const img = imgMapOf(await listCatImgs(list), hs.data.items);
      if (sameMap(img, hs.data.img)) return res.json({ ok: true, same: true, n: Object.keys(img).length });
      const rec = { ...hs.data, img, imgUp: Date.now() };
      await put(PRICEHS_PREFIX + Date.now() + ".json", JSON.stringify(rec), {
        access: "public", contentType: "application/json", addRandomSuffix: true,
      });
      return res.json({ ok: true, n: Object.keys(img).length });
    } catch (e) {
      return res.status(503).json({ ok: false, error: "บันทึกแผนที่รูปไม่สำเร็จ" });
    }
  }

  const code = String(body.code || ""), h = String(body.h || "");
  if (!CODE_RE.test(code) || !HASH_RE.test(h)) return res.status(400).json({ error: "รหัสหรือแฮชไม่ถูกต้อง" });
  const buf = Buffer.from(String(body.jpg || ""), "base64");
  if (buf.length < 1000 || buf.length > MAX_JPG || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
    return res.status(400).json({ error: "ไม่ใช่ไฟล์รูป JPEG ที่ใช้ได้" });
  }
  try {
    const b = await put(CATIMG_PREFIX + code + "-" + h + ".jpg", buf, {
      access: "public", contentType: "image/jpeg", addRandomSuffix: true,
    });
    return res.json({ ok: true, url: b.url });
  } catch (e) {
    return res.status(500).json({ error: "เก็บรูปไม่สำเร็จ" });
  }
}
