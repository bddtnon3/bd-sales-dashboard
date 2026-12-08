import { list } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { PREFIX, JRN_PREFIX, KEEP, MAIL_PREFIX, LEAD_PREFIX, LEADIMG_PREFIX, PROMOIMG_PREFIX,
         PRICEHS_PREFIX, PRICEBUM_PREFIX, ORDTRK_PREFIX, ALLOC_PREFIX } from "../lib/snapshot.js";
import { ARCH_PREFIX, archList, archKeep, ARCH_DAILY, ARCH_WEEKLY, ARCH_MONTHLY } from "../lib/archive.js";
import { HEAL_PREFIX } from "../lib/heal.js";
import { mailMark, MAIL_EVERY } from "./mailbk.js";

/* ============================================================================
 * 🩺 สุขภาพของที่เก็บข้อมูล — อ่านอย่างเดียว ไม่เขียนอะไรเลย
 *
 * ⚠️ ชื่อไฟล์เป็น `status` ไม่ใช่ `health` **โดยเจตนา**: `/api/heal` (ตัวกู้ข้อมูลอัตโนมัติ)
 *    เป็น "คำนำหน้า" ของ `/api/health` พอดี ⇒ การ์ดที่ตรวจว่า "ห้ามเรียก /api/heal ด้วย bdPost"
 *    จะไปจับผิดตัวทันที (บั๊กตระกูลเดียวกับ LEADIMG_PREFIX ที่ห้ามตั้งชื่อว่า bd-lead…)
 *    ชื่อที่ไม่เป็นคำนำหน้าของใคร = ปัญหานี้เกิดอีกไม่ได้โดยนิยาม
 *
 * เจ้าของ 8 ธ.ค. 69: *"ข้อมูลไม่เต็ม หรือถ้าใกล้เต็มต้องแจ้งเตือนก่อน … ที่เราต้องการคือ
 *   ความเสถียรในการทำงาน"*
 *
 * ก่อนมีไฟล์นี้ คำเตือน "ข้อมูลใกล้เต็ม" มีที่เดียวคือ log ตอนอัพไฟล์ (`SAVE_WARN`)
 * ⇒ เห็นได้เฉพาะคนที่กำลังอัพ เฉพาะวินาทีนั้น และไม่มีใครรู้แนวโน้มว่าโตเร็วแค่ไหน
 *
 * สองกฎที่ทำให้ไฟล์นี้ถูกและถูกเสมอ:
 *  ① **ทุกตัวเลขมาจากรายการไฟล์ (`list`) ซึ่งให้ขนาดมาฟรี — ไม่ดาวน์โหลด state เลย**
 *     ⇒ เปิดดูกี่ครั้งก็ไม่กินแบนด์วิดท์ และไม่ทำให้หน้าเว็บช้า
 *  ② **อัตราการโตวัดจาก "ตู้เซฟ" สองใบที่ต่างวันกันจริง ๆ** ไม่ใช่ประมาณจากสูตร
 *     ถ้าตู้ยังมีไม่ถึงสองวัน จะตอบ `null` แล้วบอกว่ายังวัดไม่ได้ — ไม่รู้ ≠ ศูนย์
 *
 * ⚠️ ห้ามเปลี่ยนให้ไฟล์นี้เขียนอะไรลงที่เก็บข้อมูล — มันคือหน้าปัดวัด ไม่ใช่สวิตช์
 * ⚠️ เพดานจริงที่ทำให้ "บันทึกไม่ได้" คือเพดาน **คำขอ** ของ Vercel (~4.5 MB หลังบีบอัด)
 *    ซึ่งวัดได้ที่ฝั่งเบราว์เซอร์ตอนบันทึกเท่านั้น (`_doSync`) ไฟล์นี้จึงรายงาน
 *    **ขนาดดิบ + อัตราการโต** และไม่เดาตัวเลขหลังบีบอัดจากขนาดดิบ (อัตราบีบต่างกัน
 *    ตามเนื้อข้อมูล วัดได้ 4.7–7.1 เท่า) — เดาแล้วบอกวันที่จะเต็มคือการพูดเกินที่วัดได้
 * ==========================================================================*/

const MB = 1048576;
const mb = (n) => Math.round(((+n || 0) / MB) * 100) / 100;

async function cnt(prefix) {
  try {
    const r = await list({ prefix });
    const b = (r && r.blobs) || [];
    return { n: b.length, bytes: b.reduce((s, x) => s + (+x.size || 0), 0), blobs: b };
  } catch (e) { return { n: null, bytes: null, blobs: [], why: String((e && e.message) || e) }; }
}

/* อ่านหัวไฟล์ไม่กี่ร้อยไบต์เพื่อตอบว่า "อ่านได้ไหม" — ไม่ดึงทั้งก้อน (กฎ ①)
   ถ้าเซิร์ฟเวอร์ไม่รองรับ Range จะได้ทั้งไฟล์ ซึ่งแพง จึงยอมแค่เมื่อมันตอบ 206 */
async function headOk(url) {
  try {
    const r = await fetch(url, { cache: "no-store", headers: { Range: "bytes=0-200" } });
    if (r.status === 206) { const t = await r.text(); return t.indexOf("{") === 0 ? true : null; }
    if (!r.ok) return false;
    return null;                     /* อ่านได้แต่ไม่ยอม Range — ไม่สรุป ไม่ดึงทั้งก้อน */
  } catch { return false; }
}

export default async function handler(req, res) {
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  if (claims.role !== "manager") return res.status(403).json({ error: "บัญชีนี้เปิดส่วนนี้ไม่ได้" });
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(200).json({ ok: true, noblob: true });

  try {
    const names = {
      snap: PREFIX, arch: ARCH_PREFIX, jrn: JRN_PREFIX, heal: HEAL_PREFIX,
      lead: LEAD_PREFIX, leadimg: LEADIMG_PREFIX, promoimg: PROMOIMG_PREFIX, mail: MAIL_PREFIX,
      pricehs: PRICEHS_PREFIX, pricebum: PRICEBUM_PREFIX, ordtrk: ORDTRK_PREFIX, alloc: ALLOC_PREFIX,
    };
    const keys = Object.keys(names);
    const got = await Promise.all(keys.map((k) => cnt(names[k])));
    const by = {};
    keys.forEach((k, i) => { by[k] = { n: got[i].n, mb: mb(got[i].bytes) }; });

    /* ---- snapshot ชุดหลัก + สำรองหมุนเวียน ---- */
    const sb = got[keys.indexOf("snap")].blobs.slice()
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    const snap = {
      n: sb.length, keep: KEEP,
      newest: sb[0] ? { at: +new Date(sb[0].uploadedAt), mb: mb(sb[0].size) } : null,
      oldest: sb.length ? { at: +new Date(sb[sb.length - 1].uploadedAt), mb: mb(sb[sb.length - 1].size) } : null,
      read: sb[0] ? await headOk(sb[0].url) : null,
    };

    /* ---- ตู้เซฟตามวัน + อัตราการโตที่วัดได้จริง (กฎ ②) ---- */
    const ab = got[keys.indexOf("arch")].blobs;
    const al = archList(ab);
    const kp = archKeep(ab);
    const days = al.map((r) => ({ day: r.day, mb: mb(r.size), why: kp.why[r.url] || "" }));
    let grow = null;
    if (al.length >= 2) {
      const a = al[0], z = al[al.length - 1];
      const dd = Math.round((a.at - z.at) / 86400000);
      if (dd >= 1 && z.size > 0) {
        grow = { days: dd, fromMb: mb(z.size), toMb: mb(a.size),
                 perMonthMb: Math.round(((a.size - z.size) / dd * 30 / MB) * 100) / 100 };
      }
    }
    const arch = { n: al.length, days, grow, bad: kp.bad,
                   rule: { daily: ARCH_DAILY, weekly: ARCH_WEEKLY, monthly: ARCH_MONTHLY },
                   first: al.length ? al[al.length - 1].day : "", last: al.length ? al[0].day : "" };

    /* ---- 📧 สำเนาที่ออกไปอยู่นอกระบบ: ตั้งค่าครบไหม · ส่งล่าสุดเมื่อไร ----
       **ไม่คืนอีเมลเต็มและไม่คืน key** — คืนแค่ว่า "ตั้งแล้วหรือยัง" กับอีเมลที่ปิดบางส่วน
       ซึ่งมาจากใบบันทึกของ api/mailbk.js เท่านั้น ไม่ได้อ่าน env var ออกไปให้ใคร */
    const mk = await mailMark(list, fetch);
    const mail = {
      on: !!(process.env.RESEND_API_KEY && process.env.BACKUP_EMAIL),
      hasKey: !!process.env.RESEND_API_KEY, hasTo: !!process.env.BACKUP_EMAIL,
      hasCron: !!process.env.CRON_SECRET, everyDays: Math.round(MAIL_EVERY / 86400000),
      at: (mk && +mk.at) || 0, mb: mb((mk && mk.bytes) || 0), to: (mk && mk.to) || "",
    };

    /* ---- คำเตือนที่ต้องลงมือทำ (ไม่ใช่คำอธิบายว่าระบบทำงานยังไง) ---- */
    const warn = [];
    if (!snap.n) warn.push("ยังไม่มีข้อมูลในเซิร์ฟเวอร์เลย");
    if (snap.read === false) warn.push("อ่านข้อมูลชุดล่าสุดไม่ได้ — ระบบจะใช้ชุดสำรองให้เอง แต่ควรแจ้งให้ตรวจ");
    if (!arch.n) warn.push("ตู้เซฟยังไม่มีของ — จะมีให้เองหลังมีการบันทึกครั้งถัดไป");
    else if (arch.n === 1) warn.push("ตู้เซฟมีแค่วันเดียว ยังวัดอัตราการโตไม่ได้");
    if (by.jrn.n > 500) warn.push("สมุดบันทึกค้างอยู่ " + by.jrn.n + " ใบ มากกว่าปกติ");
    if (arch.bad) warn.push("ในตู้เซฟมีไฟล์ชื่อแปลก " + arch.bad + " ใบ (เก็บไว้ ไม่ได้ลบ)");

    if (!mail.on) warn.push("ยังไม่ได้ตั้งค่าส่งสำรองเข้าอีเมล — สำเนาที่อยู่นอกระบบจึงมีแค่ไฟล์ที่กดดาวน์โหลดเอง");
    else if (mail.on && !mail.hasCron) warn.push("ตั้งอีเมลไว้แล้ว แต่ยังไม่ได้ตั้ง CRON_SECRET จึงยังไม่ส่งเองอัตโนมัติ");
    else if (mail.at && (Date.now() - mail.at) > (MAIL_EVERY + 2 * 86400000))
      warn.push("ส่งสำรองเข้าอีเมลครั้งล่าสุด " + Math.floor((Date.now() - mail.at) / 86400000) + " วันก่อน นานกว่าปกติ");

    return res.status(200).json({
      ok: true, now: Date.now(), snap, arch, mail, jrn: by.jrn, by,
      totalMb: mb(keys.reduce((s, k, i) => s + (+got[i].bytes || 0), 0)), warn,
    });
  } catch (e) {
    return res.status(200).json({ ok: false, why: String((e && e.message) || e) });
  }
}
