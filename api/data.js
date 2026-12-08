import { readFileSync } from "fs";
import { list } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { newestReal } from "../lib/snapshot.js";

// Bundled starting data (used until the admin uploads for the first time)
let SEED = null;
function seed() {
  if (SEED === null) {
    try { SEED = JSON.parse(readFileSync(new URL("./seed-data.json", import.meta.url), "utf8")); }
    catch { SEED = { DATA: { lines: {}, monthly: {}, daily: {}, focus_order: [] }, STORE: { months: [], stores: [] } }; }
  }
  return SEED;
}

export default async function handler(req, res) {
  if (!verify(bearer(req))) return res.status(401).json({ error: "unauthorized" });
  res.setHeader("Cache-Control", "no-store");

  // No blob configured yet -> serve seed
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.json(seed());

  try {
    // Newest snapshot that actually has data (shared walk — lib/snapshot.js).
    // This automatically recovers real data if a blank/partial snapshot is newest.
    // Everyone who can log in sees the whole state, DCI included — the sales team read the
    // depot's score on their own 📈 tab; only the upload buttons are manager-only.
    const cur = await newestReal(list, fetch);
    if (cur.data) return res.json(cur.data);
    /* 🔴 ร้านมีไฟล์อยู่ แต่อ่านไม่ได้เลยสักใบ (CDN สะดุด / ชั่วคราว) — **ห้ามส่ง seed**
       seed คือข้อมูลเดือน ก.ค. ที่ติดมากับโปรแกรม ถ้าส่งไป ทั้งทีมจะเห็นยอดเดือน
       กรกฎาคมโดยไม่มีคำเตือนอะไรเลย ซึ่งอ่านได้เป็น "ข้อมูลหายทั้งระบบ" — และยังมี
       โอกาสที่ใครจะทำงานทับลงไปบนภาพที่ผิดนั้นอีก
       ไม่รู้ ≠ ว่าง: ตอบ 503 ให้หน้าเว็บบอกว่าอ่านไม่ได้และให้ลองใหม่ ของไม่ได้หายไปไหน */
    if (cur.fail) return res.status(503).json({ error: "อ่านข้อมูลจากเซิร์ฟเวอร์ไม่ได้ชั่วคราว — ข้อมูลไม่ได้หาย กดลองใหม่อีกครั้ง", retry: 1 });
    return res.json(seed());          // ร้านว่างจริง (ยังไม่เคยอัพ) -> seed (อ่านอย่างเดียว ไม่เคยเขียนกลับ)
  } catch (e) {
    /* อ่านร้านไม่ได้เลย (list ล้ม) = เรื่องเดียวกับข้างบน ไม่ใช่ "ยังไม่มีข้อมูล" */
    res.status(503).json({ error: "ต่อเซิร์ฟเวอร์ข้อมูลไม่ได้ชั่วคราว — ข้อมูลไม่ได้หาย กดลองใหม่อีกครั้ง", retry: 1 });
  }
}
