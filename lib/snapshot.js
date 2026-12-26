/* ============================================================================
 * SHARED SNAPSHOT READING — one implementation for api/data.js, api/save.js and
 * api/request.js, so the three read paths can never drift apart again.
 *
 * WHY THIS EXISTS
 * api/request.js used to read only the NEWEST blob and, on any non-OK fetch,
 * fall back to the bundled seed — and then WRITE that seed back as the newest
 * snapshot. One transient CDN hiccup while a salesperson pressed "ส่งคำขอ" was
 * enough to roll the whole app back to the seed (no POSTATUS / PSTORE / EB2B,
 * July-era sales), and the next 8 requests would have pruned every good backup.
 * The rule is now: walk newest -> oldest, skip anything unreadable or empty, and
 * if the store has blobs but NONE is readable, refuse to write. Never publish a
 * state that was not built on a real snapshot.
 * ==========================================================================*/

import { archRun } from "./archive.js";

export const PREFIX = "bd-data-";
/* Shop applications from the public /join.html form live under their OWN prefix so a public
   POST can never read, overwrite or evict the main snapshot. See api/apply.js. */
export const LEAD_PREFIX = "bd-lead-";
/* the shop-front photo that comes with an application — its own blob, again outside bd-data-* */
export const LEADIMG_PREFIX = "bd-shopimg-";   /* NOT "bd-lead…" — that prefix-matches the lead listing */
/* the monthly Unilever promotion slides the manager attaches to each promotion (api/promoimg.js).
   Again its own prefix outside bd-data-*: only the URL ever goes into the saved state. */
export const PROMOIMG_PREFIX = "bd-promoimg-";
/* ============================================================================
 * THE TWO MONTHLY PRICE FILES — DELIBERATELY IN SEPARATE BLOBS
 *
 * หัวเสือ (Huasuer) is the price the depot QUOTES CUSTOMERS. BUM is the depot's own
 * COST from Unilever. The owner's rule, stated twice and in capitals: *"ชีท Bum จะไม่ให้
 * ลูกค้าเห็นเด็ดขาด สำคัญมาก ห้ามลืม"* — if BUM leaked, every customer would know the
 * depot's margin on every SKU.
 *
 * So they are NOT two fields of one object and NOT two keys of the main snapshot.
 * They are two blobs behind two endpoints with different auth:
 *   bd-pricehs-*   <- api/price.js (manager write) · api/pricelist.js (PUBLIC read)
 *   bd-pricebum-*  <- api/price.js only (manager write AND manager read)
 * The public catalogue endpoint only ever lists PRICEHS_PREFIX, so the cost data is
 * not merely hidden from it — it is not reachable from it at all.
 *
 * Neither prefix may start with "bd-price" alone: that would prefix-match the other
 * listing, which is the bug LEADIMG_PREFIX already documents.
 * Both stay OUT of bd-data-*, so uploading prices can never roll the sales data back
 * nor push the 8 rolling snapshot backups out.
 * ==========================================================================*/
export const PRICEHS_PREFIX = "bd-pricehs-";
export const PRICEBUM_PREFIX = "bd-pricebum-";
/* 🖼 รูปสินค้าที่ดึงลิงก์มาจากเว็บ Choice แล้วเปลี่ยนกรอบแดงเป็นน้ำเงินในเบราว์เซอร์ผู้จัดการ (api/catimg.js)
 * ชื่อไฟล์ bd-catimg-<รหัส>-<แฮชของลิงก์+รุ่นตัวแปลง>-<สุ่ม>.jpg · เป็นรูปที่สร้างใหม่ได้เสมอ ไม่ใช่ข้อมูลเจ้าของ
 * หน้าราคาลูกค้าไม่ได้ list prefix นี้ — แผนที่รหัส→ลิงก์รูปถูกฝังไว้ในใบหัวเสือ (field `img`) แทน */
export const CATIMG_PREFIX = "bd-catimg-";

/* ============================================================================
 * ORDER TRACKING — ALSO ITS OWN BLOB, AND SHARDED BY MONTH
 *
 * The order index answers "where is order BDD01…?": when the rep keyed it, which
 * GIN the warehouse issued it on, what the status is. It is built from the
 * allocation file, which is ~10,400 rows a fortnight, so the index grows by
 * roughly half a megabyte a MONTH, for ever.
 *
 * That is why it is NOT a section of bd-data-*. Measured on the owner's real
 * file: 1,789 orders in 10 days ⇒ ~3,900 a month. Merged into the main snapshot
 * it would add ~6 MB a year to a document that is re-read, re-merged and copied
 * into 8 rolling backups on EVERY save — the quickest way to push a good backup
 * out and to run into Vercel's request cap. Same reasoning as the two price
 * files, and the same shape of fix: its own prefix, its own endpoint
 * (api/ordtrk.js), never a read or a write of bd-data-*.
 *
 * Sharded by month — `bd-ordtrk-2026-11-<ts>.json` — so a phone downloads one
 * month, not a year. The month is part of the blob NAME, so listing the prefix
 * tells you which months exist without reading a single blob.
 *
 * ⚠️ Any future second kind must NOT be "bd-ordtrk-<something>": it would
 * prefix-match this listing and the months would come back wrong. That is the
 * bug LEADIMG_PREFIX already documents.
 * ==========================================================================*/
export const ORDTRK_PREFIX = "bd-ordtrk-";

/* ============================================================================
 * THE WAREHOUSE'S PICKING FILE (Order Allocation Report) — its own blob
 *
 * WHY THIS EXISTS AT ALL
 * The file used to live in the browser's memory only, so it had to be picked
 * again after every refresh and on every device. The owner hit that twice and
 * said so plainly (26 Nov 26: "ผมอัพไฟล์ allocation ไปหลายรอบมาก ทำไมมันไม่เซฟให้",
 * and again 27 Nov 26 after the check asked for it on his phone: "ทำไมต้องอัป
 * เพราะผมอัพไฟล์ Allocation ไปแล้ว"). The admin check genuinely needs the file
 * for any day nobody has checked yet, so the answer is to keep it, not to
 * explain the prompt better.
 *
 * WHY NOT IN bd-data-*
 * Same reasoning as ORDTRK_PREFIX and the two price files. Measured on the
 * owner's real 1.7 MB export (9,465 rows · 144 GINs · 10 days): the aggregated
 * structure is 1,960 KB as the browser holds it, and 776 KB / 125 KB gzipped in
 * the compact form stored here (product names and pack sizes deduped to one map,
 * zero quantities dropped) ⇒ about 2.3 MB / 376 KB gzipped a month. Merged into
 * the main snapshot that would be re-read, re-merged and copied into 8 rolling
 * backups on every save. So: own prefix, own endpoint (api/alloc.js), and it
 * never reads, merges or writes bd-data-*.
 *
 * Sharded by month like ORDTRK, so a phone downloads one month. A GIN that
 * spans a month boundary is written into BOTH months — measured, 117 of 145
 * GINs cover more than one day, so this really happens — because a check made
 * on the 1st must still see a GIN that started on the 30th.
 *
 * ⚠️ Nothing else may be named "bd-alloc-<something>": it would prefix-match
 * this listing, the bug LEADIMG_PREFIX already documents.
 * ==========================================================================*/
export const ALLOC_PREFIX = "bd-alloc-";

/* 📧 ใบบันทึกว่า "ส่งสำรองเข้าอีเมลครั้งล่าสุดเมื่อไร" — ใบละไม่กี่ร้อยไบต์ ไม่มีข้อมูลธุรกิจ
 * และ **ห้ามเก็บอีเมลเต็ม** (บล็อบทุกใบเป็น access:"public") — เก็บแบบปิดบางส่วนเท่านั้น
 * ⚠️ `bd-mail-` ไม่เป็นคำนำหน้าของ prefix ใดเลย ตั้งใจเช่นเดียวกับ LEADIMG_PREFIX */
export const MAIL_PREFIX = "bd-mail-";

/* 📦 ข้อมูลที่บีดี **เผยแพร่ให้คู่ค้า** ดึง (ขาออก) — ก้อนของ feed `stock` ของบีดี
 * (ก้อนของ feed `sales` อยู่ใต้ `FORSAL_PREFIX` ข้างล่าง คนละ prefix โดยเจตนา)
 *
 * ⚠️⚠️ **เหตุผลที่ต้องเป็น blob แยก ไม่ใช่ให้ api/partner.js อ่าน bd-data-* เอง**
 * กฎข้อ ① ของ `api/partner.js` คือ "เส้นที่คนนอกเรียกได้ห้ามแตะ `bd-data-*` **แม้แค่อ่าน**"
 * (`api/apply.js` เคยเกือบทำ seed เดือน ก.ค. ทับข้อมูลจริง) แต่ข้อมูลสต็อกอยู่ในก้อนนั้น
 * ⇒ ใช้แบบเดียวกับ **`api/pricelist.js`** ซึ่งเป็นเส้นสาธารณะที่ลิสต์ `PRICEHS_PREFIX` เส้นเดียว:
 *   เบราว์เซอร์ของแอดมินสร้าง payload (ด้วย `stkOf`/`stkBal`/`stkPs`/`poWhy` — ฟังก์ชันเดียวกับ
 *   หน้าสต็อก จึงเป็น *one rulebook* ไม่เขียนสูตรซ้ำฝั่งเซิร์ฟเวอร์) → `api/ptnpub.js` ประกอบ
 *   record ใหม่ **ทีละ field จาก allow-list** แล้วเขียนลงที่นี่ → `api/partner.js` อ่าน**ที่นี่
 *   ที่เดียว**
 * 🔑 ผลคือ **เอื้อมไม่ถึง ไม่ใช่การกรอง**: ถึงโค้ดเส้นคู่ค้าจะพลาด มันก็เห็นได้แค่สต็อก
 *
 * ⛔⛔ **ห้ามตั้งชื่อว่า `bd-ptnout-`** — มันขึ้นต้นด้วย `bd-ptn-` ที่จองไว้ให้ **cache ขาเข้า**
 *   (ข้อมูลของ Choice ที่บีดีดึงมาเก็บ) ⇒ การลิสต์ `bd-ptn-` จะกวาดก้อนขาออกมาด้วย
 *   **กับดักเดียวกับ `LEADIMG_PREFIX` ที่ห้ามขึ้นต้นด้วย `bd-lead`** · `bd-forptn-` ไม่เป็น
 *   คำนำหน้าของ prefix ใดเลย และไม่มี prefix ใดเป็นคำนำหน้าของมัน (ตรวจแล้วทั้ง 13 ตัว) */
export const FORPTN_PREFIX = "bd-forptn-";

/* 💰 เส้น `sales` ของบีดี (sell-in ที่บีดีออกบิลให้ร้านของ H&C) — ก้อนขาออกใบที่สอง
 * ⛔⛔ **ต้องเป็น prefix ของตัวเอง ห้ามใช้ `bd-forptn-sales-`** — `api/ptnpub.js` หมุนสำเนา
 *   ด้วยการ `list({prefix: FORPTN_PREFIX})` แล้วลบทุกใบที่เกิน `KEEP` ⇒ ถ้าสองเส้นอยู่ prefix
 *   เดียวกัน การเผยแพร่สต็อกจะลบก้อนยอดขายทิ้ง และ `newestUnder(FORPTN_PREFIX)` ของเส้นสต็อก
 *   จะหยิบก้อนยอดขายมาตอบ **กับดักเดียวกับ `LEADIMG_PREFIX` ที่ห้ามขึ้นต้นด้วย `bd-lead`**
 * ⛔ และห้ามขึ้นต้นด้วย `bd-ptn-` ซึ่งจองไว้ให้ cache ขาเข้า
 * ✅ `bd-forsal-` ไม่เป็นคำนำหน้าของ prefix ใด และไม่มี prefix ใดเป็นคำนำหน้าของมัน
 * 🔒 **สิ่งที่อยู่ในก้อนนี้ถูกกรองด้วย `HC_OUTLETS` ที่เซิร์ฟเวอร์แล้ว** — ยอดของร้านอื่น
 *   ไม่เคยถูกเขียนลงที่นี่เลย แม้ไคลเอนต์จะส่งมา (ดู `api/ptnpub.js` §sales) */
export const FORSAL_PREFIX = "bd-forsal-";

/* 🎁 เส้น `promo` ของบีดี (โปรที่ **บีดีซื้อจากยูนิลีเวอร์** ต่อรอบใบสั่งซื้อ) — ก้อนขาออกใบที่สาม
 * ชื่อช่องและผลวัดทุกตัวอยู่ใน `tools/partner-choice/FIELDS-PROMO.md` — อ่านก่อนแก้
 * ⛔⛔ **ต้องเป็น prefix ของตัวเอง** ด้วยเหตุผลเดียวกับ `FORSAL_PREFIX` เป๊ะ ๆ: `api/ptnpub.js`
 *   หมุนสำเนาด้วยการลิสต์ทั้ง prefix ⇒ สอง feed ที่อยู่ prefix เดียวกันจะลบก้อนของกันเอง
 *   **กับดักเดียวกับ `LEADIMG_PREFIX`**
 * ✅ ตรวจกับทุก prefix ในไฟล์นี้แล้ว: `bd-forptn-` / `bd-forsal-` / `bd-ptn-` (cache ขาเข้า)
 *   — **ไม่มีอันไหนเป็นคำนำหน้าของ `bd-forpro-` และ `bd-forpro-` ก็ไม่เป็นคำนำหน้าของอันไหน**
 *   (⚠️ `bd-forptn-` กับ `bd-forpro-` ใช้ตัวอักษรร่วมกัน 7 ตัวแรก แต่แยกกันที่ตัวที่ 8
 *    `t` ≠ `r` ⇒ ไม่เป็นคำนำหน้าของกันและกัน ซึ่งเป็นเงื่อนไขที่กับดักนั้นสนใจจริง ๆ)
 * ⚠️ **แบ่งก้อนรายรอบ ⛔ ไม่ใช่รายเดือนแบบ `FORSAL_PREFIX`** — และนั่นเปลี่ยนกฎหนึ่งข้อ:
 *   ก้อนของ `sales` เก็บ *หลายวัน* ⇒ อ่านก้อนเดิมไม่ได้ **ต้องไม่เขียน** (ไม่งั้นวันเก่าหาย)
 *   ส่วนก้อนนี้เก็บ *รอบเดียว* ⇒ เขียนรอบใหม่ไม่ทับรอบเก่า **จึงเขียนต่อได้** และรายงาน
 *   ความไม่รู้ที่ `same_as_previous_round: null` ⇒ **กฎตระกูลเดียวกัน คำตอบตรงข้าม
 *   เพราะโครงก้อนไม่เหมือนกัน** ⛔ ห้ามลอกกฎข้ามมาเฉย ๆ */
export const FORPRO_PREFIX = "bd-forpro-";

/* 📚 **feed `catalog` ของบีดี (ขาออก) — รายชื่อสินค้าจากไฟล์ Product Master** (`api/ptncat.js`)
 * เจ้าของสั่ง 21 ธ.ค. 69: หน้าจับคู่สินค้าฝั่ง Choice ต้องดึงจากไฟล์ Product Master ที่บีดีอัพ
 * ทุกวันเอง ไม่ต้องอัพไฟล์ ⇒ ตัวอ่านไฟล์ในเบราว์เซอร์แอดมินส่งรายชื่อ (รหัส·ชื่อ·แบรนด์·หมวด·
 * ขนาดบรรจุ·สถานะ ⛔ ไม่มีราคา/ทุน) มาเก็บก้อนเดียวต่อรอบอัพ เขียนทับรอบเก่า เก็บ 3 สำเนา
 * ⛔ ไม่แตะ `bd-data-*` · ตรวจแล้วไม่มี prefix ไหนเป็นคำนำหน้าของ `bd-forcat-` และกลับกัน */
export const FORCAT_PREFIX = "bd-forcat-";

/* 🤝 **cache ขาเข้า — กระจกสะท้อน feed ของ Choice ที่บีดีดึงมาเก็บ** (`api/ptnpull.js`)
 * ก้อนละหนึ่ง feed: `bd-ptn-sales-…` · `bd-ptn-stock-…` · `bd-ptn-promo-…` · `bd-ptn-meta-…`
 *
 * ⛔⛔ **ห้ามปนกับ `bd-data-*` และห้ามเข้า `mergeState` เด็ดขาด** (กฎข้อ 1 ของ `PLAN.md`)
 *   — เหตุผลเดียวกับ `ORDTRK_PREFIX` / `ALLOC_PREFIX` / ไฟล์ราคา: ของคู่ค้าโตเรื่อย ๆ
 *   และ **ไม่ใช่ข้อมูลของเรา** · ถ้าปนเข้าสแนปช็อตหลักจะถูก merge ถูกสำรอง 8 ชุด
 *   ถูกเก็บลงวอลต์ และกิน request cap ฟรี ๆ ทุกครั้งที่ใครสักคนกดบันทึก
 * ⚠️ **เขียนทับทั้งก้อน (newest wins) ⛔ ไม่ merge รายคีย์** (กฎข้อ 2 ของ `PLAN.md`) —
 *   มันคือกระจกสะท้อนความจริงของอีกฝั่ง ไม่ใช่ของที่เราแก้ร่วมกัน (กฎเดียวกับ `pickNewerStock`)
 *   ⇒ ลบ cache ทิ้งทั้งหมดได้เสมอ รอบถัดไปดึงกลับมาครบเอง — นั่นคือเหตุผลที่เลือก pull+cache
 * ✅ ตรวจกับทุก prefix ในไฟล์นี้ด้วยโค้ดแล้ว (§⑥ ของ `test/pull.test.mjs` บังคับไว้):
 *   **ไม่มีอันไหนเป็นคำนำหน้าของอันไหน** · ⚠️ `bd-ptn-` กับ `bd-ptnmk-` ใช้ตัวอักษรร่วมกัน
 *   6 ตัวแรก แต่แยกกันที่ตัวที่ 7 (`-` ≠ `m`) ⇒ `list({prefix:"bd-ptn-"})` **ไม่กวาดใบบันทึก**
 *   ซึ่งเป็นเงื่อนไขที่กับดัก `LEADIMG_PREFIX` สนใจจริง ๆ */
export const PTN_PREFIX = "bd-ptn-";

/* ⏱ ใบบันทึกรอบดึง — ใบเดียว เก็บเวลาที่ดึงจริงครั้งล่าสุดและผลของแต่ละเส้น
 * แบบเดียวกับ `HEAL_PREFIX`: ยี่สิบแท็บที่เปิดพร้อมกัน = ดึงจริงครั้งเดียว
 * ⚠️ **ของอีกฝั่งมีเพดาน 60 ครั้ง/ชม. ต่อ 1 เส้น และ `stock` ขอไม่ถี่กว่า 1 ครั้ง/10 นาที**
 *   ⇒ ใบนี้ไม่ใช่การประหยัดของเรา มันคือ **มารยาทต่อเครื่องของคนอื่น** (กฎข้อ 10) */
export const PTNMK_PREFIX = "bd-ptnmk-";

/* Newest readable blob under any prefix, as parsed JSON. Used by the price endpoints,
 * which have no "is it empty" notion of their own — an upload either parsed or it did
 * not. Same newest->oldest walk as newestReal so a single CDN hiccup cannot serve
 * nothing while a good older copy exists.
 * Returns {first:true} (nothing ever uploaded) | {data} | {fail:true} (has blobs, none readable). */
export async function newestUnder(prefix, listFn, fetchFn, keep) {
  const { blobs } = await listFn({ prefix });
  if (!blobs || !blobs.length) return { first: true };
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  for (const b of blobs) {
    try {
      const r = await fetchFn(b.url, { cache: "no-store" });
      if (!r.ok) continue;
      const d = await r.json();
      if (d && typeof d === "object" && (!keep || keep(d))) return { data: d, url: b.url };
    } catch { /* unreadable -> try an older one */ }
  }
  return { fail: true };
}

// A snapshot is "empty" if it carries no real business data. We never let an
// empty snapshot shadow — or overwrite — a good one.
export function looksEmpty(d) {
  if (!d || !d.DATA) return true;
  const m = Object.keys(d.DATA.monthly || {}).length;
  const dd = Object.keys(d.DATA.daily || {}).length;
  const st = ((d.STOCKD && d.STOCKD.rows) || []).length;
  const od = ((d.ORDERS && d.ORDERS.dates) || []).length;
  const kp = ((d.KPI && d.KPI.months) || []).length;
  const ps = Object.keys((d.PSTORE && d.PSTORE.rounds) || {}).length;
  const eb = Object.keys((d.EB2B && d.EB2B.data) || {}).length;
  const po = Object.keys((d.POSTATUS && d.POSTATUS.data) || {}).length;
  return (m + dd + st + od + kp + ps + eb + po) === 0;
}

/* Walk the blob list newest -> oldest and return the first snapshot that really
 * holds data. Pure and injectable so the merge-safety test can drive it.
 *   listFn  : () => Promise<{blobs:[{url,uploadedAt}]}>
 *   fetchFn : (url, opts) => Promise<{ok, json()}>
 * Returns one of:
 *   {first:true}       the store is genuinely empty (first ever run)
 *   {data:<snapshot>}  a real snapshot was found
 *   {fail:true}        the store HAS blobs but none could be read -> do NOT write
 */
/* ============================================================================
 * 📒 JOURNAL — ทำไมต้องมี และมันกันอะไร
 *
 * เจ้าของ 4 ธ.ค. 69: ซุปตั้งเป้าวันที่ 7 ธ.ค. ไว้ 9 สาย 52 ลัง ตอนบ่ายเหลือ 6 สาย 27 ลัง
 *   *"ผมเห็นกับตาว่ามันขึ้น 52 ลังฝั่งซุปวันที่ 7 เอาข้อมูล 52 ลังเดิมกลับมาด้วย"*
 *   *"ต่อจากนี้คนทำงานผ่านเวปนี้มีหลายภาคส่วน … ให้แก้ไขให้ทุกคนทำงานแล้วเห็นข้อมูลตรงกัน
 *     แล้วข้อมูลไม่หายผิดเพี้ยนแบบนี้อีก"*
 *
 * 🔴 สาเหตุ: ปุ่มบันทึกย่อย **ทั้ง 7 เส้นทาง** (spord · plan · pjpvisit · request · promo ·
 *    dtd · leadstatus) ทำแบบเดียวกันหมด —
 *        อ่าน snapshot ล่าสุดทั้งก้อน → แก้ 1 คีย์ → **เขียนทับกลับไปทั้งก้อน**
 *    โดย **ไม่มี merge เลย** (ต่างจาก api/save.js ที่ merge ทีละคีย์)
 *    ⇒ อะไรก็ตามที่ถูกเขียนลงไป "ระหว่าง" ที่มันอ่านกับที่มันเขียน จะถูกลบทิ้งทั้งหมด
 *    ⇒ Vercel Blob อ่านผ่าน CDN ซึ่ง list() เห็นของที่เพิ่งเขียนช้าได้หลายวินาที
 *      ซุปกด 💾 ทีละสายรัว ๆ ครั้งถัดไปจึงอ่านไม่เห็นครั้งก่อน แล้วลบทิ้ง — 9 สายเหลือ 6
 *
 * ✅ วิธีแก้ที่ "ทับกันไม่ได้จริง" ไม่ใช่แค่ลดโอกาส:
 *    ทุกการเขียนคีย์เดียว เขียน **ไฟล์ของตัวเอง** ชื่อไม่ซ้ำใครลงใน bd-jrn-*
 *    ไฟล์หนึ่งใบ = หนึ่งคีย์ = เขียนครั้งเดียวแล้วไม่แก้อีก ⇒ ไม่มีใครทับใครได้ตามนิยาม
 *    แล้ว newestReal จะ "เล่นสมุดซ้ำ" ทับลงบน snapshot ทุกครั้งที่อ่าน
 *    ⇒ ทุกคนที่เปิดเว็บเห็นของครบเท่ากันทันที แม้ snapshot จะยังตามไม่ทัน
 *
 * กฎที่ห้ามแตะ:
 *  ① **เขียนสมุดก่อน เขียน snapshot ทีหลัง** — ถ้า snapshot ล้มเหลว ของยังอยู่ในสมุด
 *  ② **เล่นซ้ำต้องได้ผลเท่าเดิมเสมอ** (idempotent) — ใช้กฎ at ใหม่กว่าชนะ แบบเดียวกับ
 *     newestByAt ใน api/save.js รายการที่ถูกยุบเข้า snapshot แล้ว เล่นซ้ำได้ค่าเดิมเป๊ะ
 *  ③ **ลบสมุดได้เฉพาะรายการที่ snapshot ดูดเข้าไปแล้วจริง ๆ** (at <= jrnAt ที่ตอนนั้นอ่านได้)
 *     รายการที่มาถึงหลังจากนั้นห้ามลบ ไม่งั้นมันหายทั้งที่ยังไม่มีใครเก็บ
 *  ④ **ห้ามเก็บ "ทั้ง state" ลงสมุด** — สมุดคือคีย์เดียวต่อใบ ถ้าเก็บทั้งก้อนก็คือบั๊กเดิม
 * ==========================================================================*/
export const JRN_PREFIX = "bd-jrn-";
const JRN_MAX = 2000;                    /* กันกรณีผิดปกติ — ปกติจะเหลือหลักสิบ */

/* เขียนหนึ่งคีย์ลงสมุด · ชื่อไฟล์ไม่ซ้ำ (เวลา + สุ่ม + addRandomSuffix) จึงทับกันไม่ได้ */
export async function jrnPut(putFn, rec) {
  const at = (rec && +rec.at) || Date.now();
  const body = JSON.stringify({ s: rec.s, k: rec.k, v: rec.v, at, by: rec.by || "" });
  const name = JRN_PREFIX + at + "-" + Math.random().toString(36).slice(2, 8) + ".json";
  return putFn(name, body, { access: "public", contentType: "application/json", addRandomSuffix: true });
}

/* อ่านสมุดทั้งเล่ม — ดึงขนานกัน ใบละไม่กี่ร้อยไบต์ · อ่านไม่ได้บางใบ = ข้าม ไม่ล้มทั้งคำขอ */
export async function jrnRead(listFn, fetchFn) {
  let blobs;
  try { const r = await listFn({ prefix: JRN_PREFIX }); blobs = (r && r.blobs) || []; }
  catch { return []; }
  if (!blobs.length) return [];
  const take = blobs.slice(0, JRN_MAX);
  const got = await Promise.all(take.map(async (b) => {
    try {
      const r = await fetchFn(b.url, { cache: "no-store" });
      if (!r.ok) return null;
      const e = await r.json();
      return (e && e.s && e.k) ? { s: e.s, k: e.k, v: e.v, at: +e.at || 0, url: b.url } : null;
    } catch { return null; }
  }));
  return got.filter(Boolean).sort((a, b) => a.at - b.at);
}

/* เล่นสมุดทับลงบน state — คีย์ใหม่กว่าชนะ แบบเดียวกับ newestByAt ของ api/save.js
   v === null = คีย์นั้นถูกลบจริง ๆ (มีที่เดียวคือ CSTOCK.sub) — ลบได้ก็ต่อเมื่อรายการลบ
   ใหม่กว่าของที่อยู่ ไม่งั้นของที่สร้างใหม่ทีหลังจะโดนลบซ้ำทุกครั้งที่เล่นสมุด */
export function jrnApply(data, entries) {
  let top = 0;
  for (const e of entries || []) {
    /* เส้นทางลึกกี่ชั้นก็ได้ — CSTOCK.key (2 ชั้น) และ REQUESTS.data.<วันที่> (3 ชั้น) */
    const p = String(e.s || "").split(".").filter(Boolean);
    if (p.length < 2) continue;
    let map = data;
    for (const seg of p) map = map[seg] || (map[seg] = {});
    const cur = map[e.k];
    const ca = (cur && +cur.at) || 0;
    const na = (e.v && +e.v.at) || e.at || 0;
    if (e.v === null) { if (!cur || (e.at || 0) >= ca) delete map[e.k]; }
    else if (!cur || na >= ca) map[e.k] = e.v;
    if (e.at > top) top = e.at;
  }
  return top;
}

/* ----------------------------------------------------------------------------
 * จับว่า "คีย์ไหนเปลี่ยนไปบ้าง" โดยไม่ต้องไปแก้ทุกจุดที่เขียน
 *   jrnSnap  = ถ่ายรูปแมพไว้ก่อนแก้   ·   jrnDiff = เทียบหลังแก้ แล้วได้รายการลงสมุด
 * ทำแบบนี้เพราะโค้ดหนึ่งเส้นทางเขียนหลายจุด (spord มี 8 จุด) — เทียบทีเดียวจึงไม่มีทางตกหล่น
 * และจุดเขียนใหม่ที่เพิ่มทีหลังก็เข้าสมุดเองอัตโนมัติ
 * -------------------------------------------------------------------------- */
export function jrnSnap(obj, fields) {
  const o = {};
  for (const f of fields) o[f] = Object.assign({}, (obj && obj[f]) || {});
  return o;
}
export function jrnDiff(sec, obj, fields, before) {
  const out = [];
  for (const f of fields) {
    const now = (obj && obj[f]) || {}, was = (before && before[f]) || {};
    for (const k of Object.keys(now)) if (now[k] !== was[k]) out.push({ s: sec + "." + f, k, v: now[k] });
    for (const k of Object.keys(was)) if (!Object.prototype.hasOwnProperty.call(now, k)) out.push({ s: sec + "." + f, k, v: null });
  }
  return out;
}
/* เขียนรายการทั้งชุดลงสมุด — ล้มแม้ใบเดียวต้องบอก ไม่เขียน snapshot ต่อ และไม่เงียบ */
export async function jrnWrite(putFn, list, by, when) {
  const at = when || Date.now();          /* `when` มีไว้ให้เทสขับนาฬิกาจำลองได้ */
  for (const e of list) await jrnPut(putFn, { s: e.s, k: e.k, v: e.v, at, by });
  return list.length;
}

/* ลบเฉพาะรายการที่ snapshot ดูดเข้าไปแล้ว (กฎ ③) — best-effort, ล้มเหลวไม่กระทบการบันทึก */
export async function jrnPrune(listFn, delFn, upto) {
  if (!(upto > 0)) return 0;
  let blobs;
  try { const r = await listFn({ prefix: JRN_PREFIX }); blobs = (r && r.blobs) || []; }
  catch { return 0; }
  let n = 0;
  for (const b of blobs) {
    const m = /bd-jrn-(\d+)-/.exec(String(b.pathname || b.url || ""));
    if (!m) continue;
    if (+m[1] <= upto) { try { await delFn(b.url); n++; } catch { /* ไว้คราวหน้า */ } }
  }
  return n;
}

export async function newestReal(listFn, fetchFn) {
  const { blobs } = await listFn({ prefix: PREFIX });
  if (!blobs || !blobs.length) {
    /* ยังไม่มี snapshot เลย — แต่สมุดอาจมีของแล้ว ห้ามบอกว่าว่าง */
    const j0 = await jrnRead(listFn, fetchFn);
    if (j0.length) { const d = {}; const at = jrnApply(d, j0); return { data: d, jrnAt: at, fromJrn: true }; }
    return { first: true };
  }
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  for (const b of blobs) {
    try {
      const r = await fetchFn(b.url, { cache: "no-store" });
      if (!r.ok) continue;                       // transient CDN error -> try an older one
      const d = await r.json();
      if (d && d.DATA && !looksEmpty(d)) {
        /* 📒 เล่นสมุดทับทุกครั้งที่อ่าน — ของที่ snapshot ยังตามไม่ทันจึงไม่เคยหายจากสายตา */
        const ent = await jrnRead(listFn, fetchFn);
        const at = jrnApply(d, ent);
        return { data: d, jrnAt: at };
      }
    } catch { /* unreadable -> try an older one */ }
  }
  return { fail: true };
}

/* ============================================================================
 * 💾 snapPut — ทางเดียวที่เขียน bd-data-* ของทั้ง 8 จุด
 *
 * ก่อนหน้านี้โค้ดก้อนนี้ถูก **คัดลอกไว้ 8 ที่** (`save` · `plan` · `spord` · `request` ·
 * `promo` · `dtd` · `pjpvisit` · `leadstatus`) เหมือนกันทุกบรรทัดรวมถึง `KEEP = 8`
 * ⇒ กฎ "หนังสือเล่มเดียว ห้ามมีสองเล่ม" ของโปรเจกต์นี้ และเหตุผลที่จับต้องได้คือ
 *   **ตู้เซฟรายวันต้องทำงานทุกจุดที่เขียน ไม่ใช่แค่ตอนอัพไฟล์** — วันที่ 7 ธ.ค. 69
 *   คนที่เขียนคือ `api/spord.js` ไม่ใช่ `api/save.js` ถ้าใส่ตู้เซฟไว้ที่เดียว
 *   วันที่มีแต่คนติ๊กงาน (ไม่มีใครอัพไฟล์) จะไม่มีของเข้าตู้เลย
 *
 * ลำดับสำคัญ: ① เขียน snapshot → ② เข้าตู้เซฟของวันนี้ → ③ หมุนสำรอง 8 ชุด →
 * ④ ลบสมุดถึงจุดที่ snapshot นี้ดูดเข้าไปแล้ว
 * ②  มาก่อน ③ เพราะถ้าการหมุนล้มกลางทาง ของวันนี้ต้องอยู่ในตู้แล้ว
 * ④  ต้องอยู่ท้ายสุดและใช้ `cur.jrnAt` ของรอบนี้เท่านั้น (กฎ ③ ของสมุด)
 * ========================================================================== */
export const KEEP = 8;      /* สำรองหมุนเวียนของ bd-data-* — ตู้เซฟยาวอยู่ที่ lib/archive.js */

export async function snapPut(io, json, cur, when) {
  const now = when || Date.now();
  const blob = await io.put(PREFIX + now + ".json", json, {
    access: "public", contentType: "application/json", addRandomSuffix: true,
  });
  /* ② ตู้เซฟตามวัน — ล้มเหลวต้องไม่ทำให้การบันทึกล้ม แต่ต้องรายงาน ไม่ใช่เงียบ */
  let arch = null;
  try { arch = await archRun(io, json, now); }
  catch (e) { arch = { fail: true, why: String((e && e.message) || e) }; }
  /* ③ หมุนสำรอง — ของเก่าที่ยังดีอยู่รอดจากการบันทึกพลาดครั้งเดียว และ api/data.js
        จะหยิบชุดที่ "ไม่ว่าง" ชุดใหม่สุดมาให้เอง */
  let rot = 0;
  try {
    const { blobs } = await io.list({ prefix: PREFIX });
    blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    for (const b of blobs.slice(KEEP)) { await io.del(b.url); rot++; }
  } catch { /* best-effort cleanup */ }
  /* ④ ลบสมุดได้เฉพาะรายการที่ snapshot นี้ดูดเข้าไปแล้วจริง ๆ — ที่มาถึงระหว่าง
        อ่านกับเขียนต้องอยู่ต่อ ไม่งั้นของหายทั้งที่ยังไม่มีใครเก็บ */
  try { await jrnPrune(io.list, io.del, (cur && cur.jrnAt) || 0); } catch { /* ไว้คราวหน้า */ }
  return { url: blob.url, arch, rot };
}
