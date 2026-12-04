import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { newestReal, jrnPut } from "../lib/snapshot.js";
import {
  HEAL_MAX, healScan, healMark, healDue, healMarkPut, healMarkPrune, healBackups,
} from "../lib/heal.js";

/* ============================================================================
 * 🛟 กู้ข้อมูลที่หายกลับมาเอง — ไม่มีปุ่ม ไม่มีใครต้องกด
 *
 * เจ้าของ 4 ธ.ค. 69: *"คุณดึงให้เองเลย ไม่ต้องทำปุ่ม เอาปุ่มออกไปคนยิ่งงงกันไปใหญ่"*
 * กฎการกู้ทุกข้อและเหตุผลอยู่ใน **lib/heal.js** — อ่านที่นั่นก่อนแก้ไฟล์นี้
 *
 * ใครเรียกก็ได้ที่ล็อกอินอยู่ (หน้าเว็บเรียกให้เองหลังโหลดข้อมูลเสร็จ) เพราะ
 *   · ไม่มีข้อมูลใหม่รั่ว — /api/data ส่ง state ทั้งก้อนให้ทุกคนที่ล็อกอินอยู่แล้ว
 *   · คนแรกที่เปิดเว็บจะกู้ให้ทุกคน ไม่ต้องรอผู้จัดการมาเปิด
 * สิ่งที่มันทำได้มีอย่างเดียวคือ "เติมคีย์ที่หายไป" — ทับของที่มีอยู่ไม่ได้ตามนิยาม
 *
 * ⏱ กวาดถี่สุดตาม HEAL_EVERY (ปกติ 6 ชม. / 20 นาทีถ้ารอบก่อนเจอของ) โดยดูจาก
 *    ใบบันทึก bd-heal-* ซึ่งอ่านถูกกว่าการอ่านสำรอง 8 ชุดมาก — ยี่สิบแท็บที่เปิด
 *    พร้อมกันจึงกวาดครั้งเดียว และหน้าเว็บไม่ช้าลงเลยเพราะเรียกหลังวาดจอเสร็จแล้ว
 *    กวาดซ้ำซ้อนไม่เป็นไร: รอบที่สองอ่าน state ที่เล่นสมุดแล้ว คีย์ที่เพิ่งกู้จึง
 *    "มีอยู่" และถูกข้าม
 *
 * ⚠️ ห้ามให้ไฟล์นี้เขียน snapshot — เขียนผ่านสมุดเท่านั้น (คีย์ละใบ) ไม่งั้นมันจะกลาย
 *    เป็นทางเขียนทับทั้งก้อนแบบเดียวกับบั๊กที่มันมีไว้ตามเก็บ
 * ==========================================================================*/

export default async function handler(req, res) {
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(200).json({ ok: true, added: 0, skipped: "no-blob" });

  /* บังคับกวาดทันทีได้เฉพาะผู้จัดการ (ไม่มีปุ่มบนหน้าเว็บ — เผื่อตรวจสอบเท่านั้น) */
  const q = (req.method === "POST" ? (req.body && typeof req.body === "object" ? req.body : {}) : (req.query || {}));
  const force = String(q.force || "") === "1" && claims.role === "manager";

  try {
    const now = Date.now();
    const mark = await healMark(list, fetch);
    if (!force && !healDue(mark, now)) {
      return res.status(200).json({ ok: true, added: 0, skipped: "recent", last: (mark && +mark.at) || 0 });
    }

    /* state ปัจจุบัน = ชุดเดียวกับที่ทุกหน้าอ่าน (ผ่าน newestReal จึงรวมสมุดแล้ว) */
    const cur = await newestReal(list, fetch);
    if (!cur || !cur.data) {
      /* อ่านไม่ได้ / ยังไม่มีข้อมูลเลย = ไม่ทำอะไร และ **ไม่ประทับใบบันทึก**
         เพื่อให้รอบถัดไปลองใหม่ได้เลย ไม่ใช่ติดคูลดาวน์ไปอีก 6 ชม. */
      return res.status(200).json({ ok: true, added: 0, skipped: cur && cur.first ? "first" : "unreadable" });
    }

    const backs = await healBackups(list, fetch, 0);
    const sc = healScan(cur.data, backs, HEAL_MAX);

    /* 🛟 เขียนผ่านสมุด: คีย์ละใบ ใครเขียนพร้อมกันก็ทับกันไม่ได้ และเรคอร์ดถือ `at` เดิม
       ของมัน ⇒ ถ้ามีใครบันทึกทับไปแล้ว ของใหม่ชนะ (กฎข้อ ③ ใน lib/heal.js) */
    const done = [], fail = [];
    for (const e of sc.add) {
      try {
        await jrnPut(put, { s: e.s, k: e.k, v: e.v, at: now, by: "ระบบกู้อัตโนมัติ" });
        done.push(e);
      } catch (ex) { fail.push(e.k); }
    }
    const by = {};
    for (const e of done) by[e.th] = (by[e.th] || 0) + 1;

    const rec = { at: now, added: done.length, want: sc.add.length, by,
                  skip: sc.skip, cut: sc.cut, kept: sc.kept, fail: fail.length };
    try { await healMarkPut(put, rec); await healMarkPrune(list, del, 1); } catch { /* ไว้คราวหน้า */ }

    /* ส่งรายการที่กู้กลับไปให้หน้าเว็บทาบลงบน state ในหน่วยความจำได้ทันที —
       ไม่ต้องยิง /api/data รอบสอง ซึ่งเป็นส่วนที่หนักที่สุดของการโหลดหน้า
       ⚠️ ผลตรวจของแอดมิน (gin.rows) ใบใหญ่ได้ ⇒ ถ้าชุดนี้โตเกิน ENT_MAX ก็ไม่ส่งกลับ
          ของยังถูกกู้ครบในสมุดแล้ว หน้าเว็บจะเห็นตอนโหลดรอบถัดไป (ไม่ใช่การสูญหาย) */
    const ENT_MAX = 1.5e6;
    let ent = done.map((e) => ({ s: e.s, k: e.k, v: e.v }));
    try { if (JSON.stringify(ent).length > ENT_MAX) ent = []; } catch { ent = []; }
    return res.status(200).json({
      ok: true, at: now, added: done.length, want: sc.add.length, by,
      skip: sc.skip, cut: sc.cut, fail: fail.length, ent,
    });
  } catch (e) {
    return res.status(200).json({ ok: false, added: 0, why: String((e && e.message) || e) });
  }
}
