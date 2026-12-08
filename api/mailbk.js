import { gzipSync } from "zlib";
import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { newestReal, MAIL_PREFIX } from "../lib/snapshot.js";

/* ============================================================================
 * 📧 ส่งสำเนาข้อมูลทั้งหมดเข้าอีเมลของเจ้าของ สัปดาห์ละครั้ง
 *
 * เจ้าของ 8 ธ.ค. 69 เลือกวิธีนี้เอง หลังผมบอกว่าสำเนาทุกชุด (ตู้เซฟ · สำรอง 8 ชุด · สมุดบันทึก)
 * อยู่ในที่เก็บเดียวกันบัญชีเดียวกันทั้งหมด: *"ส่งเข้าอีเมลคุณทุกสัปดาห์"*
 *
 * 🎯 ทำไมอีเมลคือคำตอบของ "ถึงแม้จะโดนแฮค" — ไฟล์ **ออกไปอยู่นอกระบบจริง ๆ**
 *    คนที่ยึดบัญชี Vercel ได้ จะเข้าไปลบของในกล่องจดหมายของเจ้าของไม่ได้ และ key ของบริการ
 *    ส่งอีเมลที่เก็บไว้ที่นี่ "ส่งอีเมลได้อย่างเดียว" — อ่านหรือลบฉบับที่ส่งไปแล้วไม่ได้
 *    (ต่างจาก "ถังเก็บที่สอง" ซึ่ง token ทั้งสองใบอยู่ที่เดียวกัน คนที่เข้าถึงได้จะเข้าถึงทั้งคู่)
 *
 * ⚙️ ต้องตั้งค่า 3 อย่างใน Vercel → Settings → Environment Variables (หน้า 🛡 บอกไว้ให้แล้ว):
 *    · `RESEND_API_KEY`  — key จาก resend.com (แพ็คฟรี 3,000 ฉบับ/เดือน)
 *    · `BACKUP_EMAIL`    — อีเมลที่จะรับ **ต้องเป็นอีเมลเดียวกับที่สมัคร Resend**
 *      เพราะถ้ายังไม่ได้ยืนยันโดเมน Resend จะให้ส่งจาก onboarding@resend.dev ไปที่
 *      อีเมลของเจ้าของบัญชีเท่านั้น (วัดจากเอกสารของ Resend ก่อนเขียนไฟล์นี้)
 *    · `CRON_SECRET`     — ความลับที่ Vercel ใส่มาในหัวคำขอตอนยิงตามเวลา
 * 🚫 **ห้ามเขียนอีเมลหรือ key ลงในโค้ด** — repo นี้เป็นสาธารณะ ทั้งสองอย่างอยู่ใน env var เท่านั้น
 *
 * กฎของไฟล์นี้ (ย้อนออกแล้วเทสต์ล้มจริง — ดู test/mailbk.test.mjs):
 *  ① **อ่านอย่างเดียว** กับข้อมูลธุรกิจ เขียนแค่ใบบันทึกของตัวเองใบเดียว
 *  ② **ยิงได้เฉพาะ Vercel Cron (CRON_SECRET ตรง) หรือเจ้าของกดเอง** — ไม่มี secret = ปฏิเสธ
 *     ไม่ใช่ปล่อยผ่าน ไม่งั้นใครก็สั่งให้ส่งข้อมูลทั้งบริษัทออกไปได้
 *  ③ **อ่านข้อมูลไม่ได้ = ไม่ส่ง และไม่ประทับใบบันทึก** เพื่อให้รอบถัดไปลองใหม่ได้ทันที
 *     (กฎเดียวกับ api/heal.js) — และห้ามส่งข้อมูลตั้งต้นของโปรแกรม (เดือน ก.ค.) ออกไปเด็ดขาด
 *  ④ **กันส่งซ้ำด้วย `MAIL_EVERY`** เผื่อ cron ยิงซ้ำ · เจ้าของกดเองข้ามเพดานนี้ได้
 *  ⑤ **ใบบันทึกเก็บอีเมลแบบปิดบางส่วน** (บล็อบเป็น access:"public")
 *  ⑥ **ไฟล์แนบบีบอัด .json.gz** — 9 MB เหลือ ~1.3 MB · เพดานไฟล์แนบของ Resend คือ 40 MB
 *     หลังเข้ารหัส base64 จึงเหลือที่ให้โตอีกมาก และปุ่มนำเข้าในเว็บอ่าน .gz ได้เอง
 *  ⑦ **ส่งไม่สำเร็จต้องไม่เงียบ** — คืนเหตุผลจริงจาก Resend ให้หน้า 🛡 แสดง
 * ==========================================================================*/

export const MAIL_EVERY = 6 * 24 * 3600 * 1000;   /* กันซ้ำ 6 วัน (ตั้ง cron ไว้ทุก 7 วัน) */
const RESEND_URL = "https://api.resend.com/emails";
const FROM = "BD Backup <onboarding@resend.dev>";

/* อีเมลแบบปิดบางส่วน: somebody.name@example.com -> som***@example.com
   🔒 ตัวอย่างต้องเป็นอีเมลสมมติเสมอ — repo นี้เป็นสาธารณะ อีเมลจริงอยู่ใน env var เท่านั้น */
export function maskMail(s) {
  const x = String(s || "").trim();
  const i = x.indexOf("@");
  if (i < 1) return x ? "***" : "";
  return x.slice(0, Math.min(3, i)) + "***" + x.slice(i);
}

export async function mailMark(listFn, fetchFn) {
  try {
    const r = await listFn({ prefix: MAIL_PREFIX });
    const b = (r && r.blobs) || [];
    if (!b.length) return null;
    b.sort((x, y) => new Date(y.uploadedAt) - new Date(x.uploadedAt));
    const g = await fetchFn(b[0].url, { cache: "no-store" });
    if (!g.ok) return null;
    return await g.json();
  } catch { return null; }
}
export async function mailMarkPut(putFn, rec) {
  return putFn(MAIL_PREFIX + Date.now() + ".json", JSON.stringify(rec),
    { access: "public", contentType: "application/json", addRandomSuffix: true });
}
export async function mailMarkPrune(listFn, delFn, keep) {
  try {
    const r = await listFn({ prefix: MAIL_PREFIX });
    const b = ((r && r.blobs) || []).sort((x, y) => new Date(y.uploadedAt) - new Date(x.uploadedAt));
    for (const x of b.slice(keep == null ? 6 : keep)) { try { await delFn(x.url); } catch { /* ไว้คราวหน้า */ } }
  } catch { /* ไว้คราวหน้า */ }
}

function fname(ms) {
  const d = new Date((+ms || 0) + 7 * 3600 * 1000);     /* วันไทย — กฎ archDay */
  const p = (n) => String(n).padStart(2, "0");
  return "BD-backup-" + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) +
         "-" + p(d.getUTCHours()) + p(d.getUTCMinutes()) + ".json.gz";
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  /* ② ใครยิงได้: Vercel Cron (ต้องตั้ง CRON_SECRET) หรือเจ้าของ (role manager + id manager) */
  const secret = process.env.CRON_SECRET || "";
  const tok = String(bearer(req) || "");
  const byCron = !!(secret && tok === secret);
  let byOwner = false;
  if (!byCron) {
    const claims = verify(tok);
    /* เทียบกับ bdOwner() ฝั่งเว็บ: role manager **และ** id คือ manager (ไม่ใช่ admin1-4)
       ชื่อช่องใน token คือ `u` — ไล่เผื่อไว้แบบเดียวกับ api/dtd.js / api/promo.js */
    const uid = String((claims && (claims.u || claims.user || claims.sub || claims.code)) || "").trim().toLowerCase();
    byOwner = !!(claims && claims.role === "manager" && uid === "manager");
  }
  if (!byCron && !byOwner) return res.status(401).json({ ok: false, why: "unauthorized" });

  const key = process.env.RESEND_API_KEY || "";
  const to = process.env.BACKUP_EMAIL || "";
  if (!key || !to) {
    return res.status(200).json({ ok: false, setup: 1,
      why: "ยังไม่ได้ตั้งค่า " + (!key ? "RESEND_API_KEY" : "") + (!key && !to ? " และ " : "") + (!to ? "BACKUP_EMAIL" : ""),
      hasKey: !!key, hasTo: !!to, hasCron: !!secret });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(200).json({ ok: false, why: "ยังไม่ได้ต่อที่เก็บข้อมูล" });

  const now = Date.now();
  try {
    const mark = await mailMark(list, fetch);
    const force = byOwner;                                       /* ④ เจ้าของกดเอง ข้ามเพดานได้ */
    if (!force && mark && +mark.at && (now - +mark.at) < MAIL_EVERY) {
      return res.status(200).json({ ok: true, skipped: "recent", last: +mark.at });
    }

    /* ③ อ่านข้อมูลไม่ได้ = ไม่ส่ง ไม่ประทับใบบันทึก · ห้ามส่งข้อมูลตั้งต้นของโปรแกรมออกไป */
    const cur = await newestReal(list, fetch);
    if (!cur || !cur.data) {
      return res.status(200).json({ ok: false, sent: 0,
        why: cur && cur.first ? "ยังไม่มีข้อมูลในระบบ" : "อ่านข้อมูลเดิมไม่ได้ ยังไม่ส่ง — รอบถัดไปจะลองใหม่" });
    }
    const raw = JSON.stringify(cur.data);
    const gz = gzipSync(Buffer.from(raw, "utf8"), { level: 9 });
    const nm = fname(now);
    const mb = (n) => (n / 1048576).toFixed(2) + " MB";

    const d = new Date(now + 7 * 3600 * 1000);
    const th = d.getUTCDate() + " " + ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
      "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."][d.getUTCMonth()] + " " + (d.getUTCFullYear() + 543);

    const body = {
      from: FROM, to: [to],
      subject: "สำรองข้อมูล BD — " + th + " (" + mb(gz.length) + ")",
      text: [
        "สำรองข้อมูลทั้งหมดของระบบ BD ประจำวันที่ " + th,
        "",
        "ไฟล์แนบ: " + nm,
        "ขนาดไฟล์ " + mb(gz.length) + " (ข้อมูลจริง " + mb(raw.length) + ")",
        "",
        "— เก็บอีเมลฉบับนี้ไว้ ไม่ต้องทำอะไร",
        "— ถ้าวันหนึ่งข้อมูลในเว็บหายหรือเพี้ยน:",
        "   1. ให้ทุกคนหยุดบันทึกงานก่อน",
        "   2. เข้าเว็บ ไปที่  อื่น ๆ > ความปลอดภัยข้อมูล",
        "   3. กด  นำเข้าไฟล์สำรอง  แล้วเลือกไฟล์แนบจากอีเมลฉบับที่ต้องการ",
        "   (การนำเข้าจะเติมและอัปเดตเท่านั้น ของที่ใหม่กว่าในระบบจะไม่ถูกย้อนกลับ)",
        "",
        "อีเมลนี้ส่งอัตโนมัติสัปดาห์ละครั้ง",
      ].join("\n"),
      attachments: [{ filename: nm, content: gz.toString("base64") }],
    };

    const r = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) {
      /* ⑦ ส่งไม่สำเร็จต้องไม่เงียบ — และไม่ประทับใบบันทึก เพื่อให้รอบถัดไปลองใหม่ */
      return res.status(200).json({ ok: false, sent: 0, http: r.status,
        why: (out && (out.message || out.name)) || ("HTTP " + r.status) });
    }
    /* ⑤ ใบบันทึก: ไม่มีข้อมูลธุรกิจ และอีเมลปิดบางส่วน */
    const rec = { at: now, bytes: gz.length, raw: raw.length, file: nm,
                  to: maskMail(to), by: byCron ? "cron" : "owner" };
    try { await mailMarkPut(put, rec); await mailMarkPrune(list, del, 6); } catch { /* ไว้คราวหน้า */ }
    return res.status(200).json({ ok: true, sent: 1, at: now, bytes: gz.length, file: nm, to: maskMail(to) });
  } catch (e) {
    return res.status(200).json({ ok: false, sent: 0, why: String((e && e.message) || e) });
  }
}
