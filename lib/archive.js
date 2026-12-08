/* ============================================================================
 * 🗄 ตู้เซฟตามวัน — bd-arch-*
 *
 * เจ้าของ 8 ธ.ค. 69: *"ตอนนี้มีผูกใช้งานมากกว่า 5 คนแล้ว ใช้งานทั่วไปรายวันจนเป็น
 *   สิ่งสำคัญ ช่วยวางระบบให้ข้อมูลไม่หาย / ข้อมูลไม่ผิดเพี้ยน เวปไม่ล่ม … และให้มั่นใจว่า
 *   ถึงแม้จะโดนแฮคระบบล่ม หรืออะไรก็ตามข้อมูลทั้งหมด จะสามารถกู้คืนเพื่อให้งาน
 *   ดำเนินการต่อไปได้"*
 *
 * 🔴 ปัญหาที่วัดได้ก่อนเขียนไฟล์นี้ — **สำรอง 8 ชุดของ bd-data-* คือ 8 "ครั้งที่เขียน"
 *    ไม่ใช่ 8 วัน** และมีถึง **8 จุด**ที่เขียน (`save` · `plan` · `spord` · `request` ·
 *    `promo` · `dtd` · `pjpvisit` · `leadstatus`) โดยทุกจุดหมุนทิ้งเหลือ `KEEP` เหมือนกัน
 *    วันที่ 7 ธ.ค. 69 ซุปกด 💾 ไล่สายทีละสาย **9 ครั้งติด** — แค่นั้นสำรองทั้งชุดก็หมดอายุ
 *    ⇒ ความลึกในการกู้ของระบบวันนี้คือ "ประมาณ 8 การกระทำ" ซึ่งระบบกู้อัตโนมัติ
 *      (`lib/heal.js`) ใช้ได้เพราะมันกวาดภายในไม่กี่นาที แต่ถ้ารู้ว่าข้อมูลเพี้ยน
 *      "พรุ่งนี้" ของดีไม่เหลือให้กู้แล้ว
 *
 * ✅ ไฟล์นี้จึงเป็น **ชุดสำรองคนละชุด คนละ prefix** ที่การบันทึกรายวันเอื้อมไปลบไม่ได้
 *    โดยนิยาม (หมุนด้วยกฎของตัวเอง ไม่ใช่ตามจำนวนครั้งที่เขียน):
 *      รายวัน `ARCH_DAILY` วัน · รายสัปดาห์ `ARCH_WEEKLY` สัปดาห์ · รายเดือน `ARCH_MONTHLY` เดือน
 *    ⇒ ความลึกในการกู้ ≈ 1 ปี ด้วยไฟล์ประมาณ 34 ใบ
 *
 * กฎที่ห้ามแตะ (แต่ละข้อย้อนออกแล้วเทสต์ล้มจริง — ดู test/archive.test.mjs):
 *  ① **เขียนของวันนี้ก่อน แล้วค่อยหมุนทิ้ง** — ถ้าหมุนก่อนแล้วการเขียนล้ม ตู้จะบางลง
 *     ทั้งที่ยังไม่ได้ของใหม่มาแทน
 *  ② **ห้ามลบใบใหม่สุดเด็ดขาด** ไม่ว่ากฎจะว่าอย่างไร — นาฬิกาเพี้ยน/ชื่อไฟล์แปลก
 *     ต้องไม่ทำให้ตู้ว่าง
 *  ③ **นับย้อนจากใบที่ใหม่สุด ไม่ใช่จากนาฬิกาวันนี้** — ถ้าไม่มีใครใช้งานไปหนึ่งเดือน
 *     กฎ "เก็บ 14 วันล่าสุด" แบบนับจากนาฬิกาจะลบทิ้งทั้งตู้ ซึ่งตรงข้ามกับหน้าที่ของมัน
 *  ④ **ชื่อไฟล์ที่อ่านไม่ออก = เก็บไว้ ไม่ลบ** (ไม่รู้ ≠ ทิ้งได้) และรายงานจำนวน
 *  ⑤ **วันที่ในชื่อไฟล์เป็นวันตามปฏิทินไทย (UTC+7)** — ศูนย์อยู่ UTC+7 ส่วนเซิร์ฟเวอร์
 *     Vercel อยู่ UTC ถ้าอ่านตรง ๆ ของที่บันทึกตอน 6 โมงเช้าจะไปอยู่ในวันก่อนหน้า
 *     (กฎ `ymdOf` ของโปรเจกต์นี้ — เลื่อนก่อนแล้วอ่าน UTC ทั้งสองฝั่งจึงไม่เหลื่อม)
 *  ⑥ **เขียนตู้ล้มเหลว ห้ามทำให้การบันทึกล้ม** — ของที่คนกดบันทึกเข้า snapshot แล้ว
 *     แต่ **ต้องรายงาน** ไม่ใช่เงียบ (กฎ "บันทึกไม่สำเร็จต้องไม่เงียบ")
 *  ⑦ **เขียนซ้ำวันเดียวกันไม่เป็นไร** — `list()` ของ Vercel Blob อ่านผ่าน CDN จึงเห็น
 *     ไฟล์ที่เพิ่งเขียนช้า (ต้นเหตุเดิมของบั๊กข้อมูลหาย) สองคนบันทึกพร้อมกันอาจเขียน
 *     ของวันนี้สองใบ กฎหมุนเก็บ "ใบใหม่สุดของวันนั้น" ใบเกินจึงถูกเก็บกวาดเอง
 * ==========================================================================*/

export const ARCH_PREFIX = "bd-arch-";

/* เก็บกี่ชั้น — ปรับได้ แต่ห้ามให้ชั้นใดเป็น 0 พร้อมกันหมด (กฎ ②) */
export const ARCH_DAILY = 14;    /* รายวัน 14 วันล่าสุด */
export const ARCH_WEEKLY = 8;    /* รายสัปดาห์ 8 สัปดาห์ (ใบใหม่สุดของแต่ละสัปดาห์) */
export const ARCH_MONTHLY = 12;  /* รายเดือน 12 เดือน (ใบใหม่สุดของแต่ละเดือน) */

/* วันตามปฏิทินของศูนย์ (UTC+7) — เลื่อนเวลาก่อน แล้วอ่านฝั่ง UTC ทั้งคู่ (กฎ ⑤) */
export function archDay(ms) {
  return new Date((+ms || 0) + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

/* คีย์สัปดาห์ = วันจันทร์ของสัปดาห์นั้น (คิดบนวันไทยที่ส่งเข้ามาแล้ว) */
export function archWeek(day) {
  const d = new Date(String(day) + "T00:00:00Z");
  if (isNaN(+d)) return String(day);
  const dow = (d.getUTCDay() + 6) % 7;          /* จันทร์ = 0 */
  d.setUTCDate(d.getUTCDate() - dow);
  return d.toISOString().slice(0, 10);
}
export function archMonth(day) { return String(day).slice(0, 7); }

export function archName(day, at) { return ARCH_PREFIX + day + "-" + at + ".json"; }

/* อ่านชื่อไฟล์กลับเป็น {วัน, เวลา} — อ่านไม่ออกคืน null แล้วผู้เรียก "เก็บไว้" (กฎ ④) */
export function archParse(b) {
  const m = /bd-arch-(\d{4}-\d{2}-\d{2})-(\d+)/.exec(String((b && (b.pathname || b.url)) || ""));
  if (!m) return null;
  return { url: b.url, day: m[1], at: +m[2], size: +(b && b.size) || 0, up: (b && b.uploadedAt) || "" };
}

/* เรียงใบในตู้ ใหม่→เก่า (ข้ามใบที่ชื่ออ่านไม่ออก) */
export function archList(blobs) {
  return (blobs || []).map(archParse).filter(Boolean).sort((a, b) => b.at - a.at);
}

/* -----------------------------------------------------------------------------
 * ตัดสินว่าใบไหน "เก็บ" ใบไหน "ทิ้ง"
 *   ไม่รับนาฬิกาเข้ามาเลย — นับย้อนจากใบที่ใหม่สุดในตู้ (กฎ ③)
 * -------------------------------------------------------------------------- */
export function archKeep(blobs) {
  const parsed = (blobs || []).map(archParse);
  const bad = parsed.filter((r) => !r).length;            /* ชื่ออ่านไม่ออก = เก็บ (กฎ ④) */
  const all = parsed.filter(Boolean).sort((a, b) => b.at - a.at);
  const keep = new Set(), why = {};
  if (all.length) { keep.add(all[0].url); why[all[0].url] = "ใบล่าสุด"; }   /* กฎ ② */
  const pick = (keyOf, limit, tag) => {
    if (!(limit > 0)) return;
    const seen = new Map();
    for (const r of all) { const k = keyOf(r.day); if (!seen.has(k)) seen.set(k, r); }
    [...seen.keys()].sort().reverse().slice(0, limit).forEach((k) => {
      const r = seen.get(k);
      if (!keep.has(r.url)) why[r.url] = tag;
      keep.add(r.url);
    });
  };
  pick((d) => d, ARCH_DAILY, "รายวัน");
  pick(archWeek, ARCH_WEEKLY, "รายสัปดาห์");
  pick(archMonth, ARCH_MONTHLY, "รายเดือน");
  return { keep: [...keep], drop: all.filter((r) => !keep.has(r.url)), why, bad, all };
}

/* ลบใบที่กฎบอกว่าไม่ต้องเก็บ — best-effort, ล้มเหลวไม่กระทบการบันทึก */
export async function archPrune(io) {
  let blobs;
  try { const r = await io.list({ prefix: ARCH_PREFIX }); blobs = (r && r.blobs) || []; }
  catch { return { n: 0, skip: "list" }; }
  const k = archKeep(blobs);
  let n = 0;
  for (const r of k.drop) { try { await io.del(r.url); n++; } catch { /* ไว้คราวหน้า */ } }
  return { n, kept: k.keep.length, bad: k.bad };
}

/* -----------------------------------------------------------------------------
 * เรียกจาก snapPut ทุกครั้งที่มีการเขียน snapshot — เขียนเฉพาะวันที่ยังไม่มีใบ
 * `json` คือไบต์ชุดเดียวกับที่เพิ่งเขียนลง bd-data-* (ไม่อ่านใหม่ จึงเหมือนกันแน่นอน)
 * -------------------------------------------------------------------------- */
export async function archRun(io, json, when) {
  const now = when || Date.now();
  const day = archDay(now);
  let blobs;
  try { const r = await io.list({ prefix: ARCH_PREFIX }); blobs = (r && r.blobs) || []; }
  catch (e) { return { skip: "list", why: String((e && e.message) || e) }; }
  if (archList(blobs).some((r) => r.day === day)) return { day, skip: "มีของวันนี้แล้ว" };
  await io.put(archName(day, now), json, {                /* ล้มที่นี่ = ผู้เรียกจับแล้วรายงาน (กฎ ⑥) */
    access: "public", contentType: "application/json", addRandomSuffix: true,
  });
  const p = await archPrune(io);                          /* หลังเขียนเสมอ (กฎ ①) */
  return { day, wrote: true, pruned: p.n, kept: p.kept, bad: p.bad };
}
