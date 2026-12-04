import { put, list, del } from "@vercel/blob";
import { readFileSync } from "fs";
import { verify, bearer } from "../lib/auth.js";
import { newestReal, looksEmpty, jrnWrite, jrnPrune } from "../lib/snapshot.js";

let SEED = null;
function seed() {
  if (SEED === null) {
    try { SEED = JSON.parse(readFileSync(new URL("./seed-data.json", import.meta.url), "utf8")); }
    catch { SEED = {}; }
  }
  return JSON.parse(JSON.stringify(SEED));
}

// Any logged-in salesperson may submit their OWN product request.
// This merges only into REQUESTS[date][theirLineCode] — it cannot touch other data.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).json({ error: "ยังไม่ได้ตั้งค่า Blob storage" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || !body.date || !body.items) return res.status(400).json({ error: "ไม่มีข้อมูลคำขอ" });

  const code = claims.code || body.code;
  if (!code) return res.status(400).json({ error: "บัญชีนี้ไม่มีรหัสสาย (ต้องเป็นบัญชีเซลล์)" });

  // sanitise items -> {code:{cs,pc}}
  const items = {};
  for (const k of Object.keys(body.items || {})) {
    const it = body.items[k] || {};
    const cs = Math.max(0, parseInt(it.cs) || 0), pc = Math.max(0, parseInt(it.pc) || 0);
    if (cs || pc) items[String(k)] = { cs, pc };
  }

  try {
    // SAFETY: read the newest snapshot that is actually readable and non-empty
    // (same walk as api/save.js and api/data.js). If the store holds blobs but
    // none of them could be read, refuse — writing here would publish a
    // seed-derived state on top of live data and, after 8 more writes, evict
    // every good backup. Better a visible error than silent data loss.
    const cur = await newestReal(list, fetch);
    if (cur.fail) return res.status(503).json({ error: "อ่านข้อมูลล่าสุดจากเซิร์ฟเวอร์ไม่ได้ ยังไม่ได้บันทึกคำขอ — กรุณาลองใหม่อีกครั้ง" });
    const data = cur.first ? seed() : cur.data;   // seed only on a genuinely first-ever run

    if (!data.REQUESTS) data.REQUESTS = { data: {} };
    if (!data.REQUESTS.data) data.REQUESTS.data = {};
    if (!data.REQUESTS.data[body.date]) data.REQUESTS.data[body.date] = {};
    /* 📒 คำขอของเซลล์หนึ่งคนในวันหนึ่ง = หนึ่งคีย์ · ลงสมุดด้วยเสมอ
       รูปคีย์คือ REQUESTS.data.<วันที่> → <รหัสสาย> ซึ่ง jrnApply เดินได้สามชั้นพอดี
       เหตุผลทั้งหมด: lib/snapshot.js หมวด JOURNAL */
    let jrnOne;
    if (Object.keys(items).length === 0) {
      // empty request = salesperson cleared all items -> remove their entry
      delete data.REQUESTS.data[body.date][code];
      jrnOne = { s: "REQUESTS.data." + body.date, k: code, v: null };
      if (Object.keys(data.REQUESTS.data[body.date]).length === 0) delete data.REQUESTS.data[body.date];
    } else {
      const rec = { items, at: Date.now(), by: claims.name || code };
      data.REQUESTS.data[body.date][code] = rec;
      jrnOne = { s: "REQUESTS.data." + body.date, k: code, v: rec };
    }

    // Belt and braces: never publish a blank state over a live store (mirrors api/save.js).
    if (!cur.first && looksEmpty(data)) {
      return res.status(409).json({ error: "ข้อมูลว่างเปล่า — ยกเลิกการบันทึกเพื่อป้องกันข้อมูลเดิมหาย" });
    }

    /* ลงสมุดก่อน แล้วค่อยเขียน snapshot — สมุดทับกันไม่ได้ snapshot เป็นแค่การยุบรวม */
    try { await jrnWrite(put, [jrnOne], String(claims.name || code)); }
    catch (e) { return res.status(500).json({ error: "ส่งคำขอไม่สำเร็จ ยังไม่ได้บันทึกอะไร — ลองกดใหม่อีกครั้ง" }); }

    const json = JSON.stringify(data);
    const blob = await put("bd-data-" + Date.now() + ".json", json, {
      access: "public", contentType: "application/json", addRandomSuffix: true,
    });
    // Prune only AFTER a write that was based on a real snapshot.
    try {
      const KEEP = 8;
      const { blobs } = await list({ prefix: "bd-data-" });
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      for (const b of blobs.slice(KEEP)) await del(b.url);
    } catch { /* best-effort cleanup */ }
    /* ลบสมุดได้เฉพาะรายการที่ snapshot นี้ดูดเข้าไปแล้ว — ที่มาทีหลังต้องอยู่ต่อ */
    try { await jrnPrune(list, del, cur.jrnAt || 0); } catch { /* ไว้คราวหน้า */ }

    res.json({ ok: true, url: blob.url });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message ? e.message : e) });
  }
}
