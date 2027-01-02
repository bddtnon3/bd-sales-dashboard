import { put, list, del } from "@vercel/blob";
import { gunzipSync } from "zlib";
import { verify, bearer } from "../lib/auth.js";
import { newestReal, looksEmpty, snapPut } from "../lib/snapshot.js";

// Accept a gzipped raw body (sent when the state is large, to stay under the
// serverless request-size limit). Read the raw stream and inflate.
async function readGzipBody(req) {
  let buf = req.body;
  if (!Buffer.isBuffer(buf)) {
    const chunks = [];
    for await (const c of req) chunks.push(typeof c === "string" ? Buffer.from(c) : c);
    buf = Buffer.concat(chunks);
  }
  return JSON.parse(gunzipSync(buf).toString("utf8"));
}

// Read the newest real snapshot currently in Blob (used to preserve sales requests).
// Shared walk — see lib/snapshot.js. Returns {data} / {first:true} / {fail:true}.
async function currentBlobData() {
  try { return await newestReal(list, fetch); }
  catch { return { fail: true }; }
}

// Sales product requests are written by /api/request (sales) — a manager save must
// NOT clobber them. Merge both sides, keeping the newest entry per (date, line).
function mergeRequests(a, b) {
  const out = { data: {} };
  [a && a.data, b && b.data].forEach((dd) => {
    if (!dd) return;
    for (const date in dd) {
      out.data[date] = out.data[date] || {};
      for (const line in dd[date]) {
        const e = dd[date][line], ex = out.data[date][line];
        if (!ex || (e && (e.at || 0) > (ex.at || 0))) out.data[date][line] = e;
      }
    }
  });
  return out;
}

/* ============================================================================
 * SERVER-SIDE MERGE — the core data-safety guarantee.
 * We NEVER overwrite the server state with the client's whole state. Instead we
 * merge the incoming payload INTO the current server state, key by key:
 *   - keyed maps (by date / month / line / store): union, client wins its own keys,
 *     keys the client doesn't have are kept from the server (so nothing disappears).
 *   - snapshots (stock / by-store / master): keep the fresher/bigger one, so a stale
 *     client can never roll data back to an older version.
 * Result: uploading/editing one section can never erase another section, and an
 * out-of-date browser can never wipe newer data uploaded by someone else.
 * ==========================================================================*/
function newestByAt(server, client) {
  const out = Object.assign({}, server || {}), c = client || {};
  for (const k in c) { const a = out[k], b = c[k]; if (!a || ((b && b.at) || 0) >= ((a && a.at) || 0)) out[k] = b; }
  return out;
}
// ไฟล์ร้าน (file/rows/n/val) กับร้านที่คีย์เอง (man) ของใบเดียวกัน ถูกบันทึกคนละเวลาคนละแท็บ:
// แอดมินคีย์ร้านเองจากแท็บที่ยังไม่เห็นไฟล์ หรืออัพไฟล์จากแท็บที่ยังไม่เห็นร้านที่คีย์ไว้
// ทั้งสองกรณีห้ามให้อีกฝั่งหาย จึงเอาฝั่งที่ใหม่กว่าเป็นตัวตั้ง แล้วดึงส่วนที่ขาดจากอีกฝั่งมาเติม
// 📦 ออเดอร์พิเศษ — ออเดอร์ย่อยใบเดียวมี 4 ทีมเขียนคนละขั้นคนละเวลา จึงรวมทีละขั้น
// ฐานของเรคอร์ด (เลขออเดอร์ · สาย · คนกรอก) เอาฝั่งที่ใหม่กว่า ส่วนขั้น s3-s6 เทียบ at ของขั้นนั้นเอง
const SUB_STEPS = ["s3", "s4", "s5", "s6"];
function subStamp(r) {
  let t = (r && (r.up || r.at)) || 0;
  for (const k of SUB_STEPS) { const v = r && r[k]; if (v && v.at > t) t = v.at; }
  return t;
}
function mergeSubOne(a, b) {
  if (!a) return b;
  if (!b) return a;
  const base = ((b.up || b.at || 0) >= (a.up || a.at || 0)) ? b : a;
  const out = Object.assign({}, base);
  for (const k of SUB_STEPS) {
    const x = a[k], y = b[k];
    if (!x && !y) { delete out[k]; continue; }
    if (!x) { out[k] = y; continue; }
    if (!y) { out[k] = x; continue; }
    out[k] = ((y.at || 0) >= (x.at || 0)) ? y : x;
  }
  return out;
}
/* 👤 จำนวนที่เซลล์คีย์จริง (CSTOCK.rep) — รวมทีละช่อง ไม่ใช่ newest-wins ทั้งเรคอร์ด
   เพราะ n คือโควต้า "แก้ได้ครั้งเดียว" และ h คือประวัติที่ต้องไม่หาย
   เอาตัวเลขปัจจุบันจากฝั่งที่ใหม่กว่า · n เอาค่ามากกว่า · h รวมกันแล้วไล่ตามเวลา ไม่ซ้ำ */
function mergeRepOne(a, b) {
  if (!a) return b;
  if (!b) return a;
  const base = ((b.at || 0) >= (a.at || 0)) ? b : a;
  const seen = {}, h = [];
  for (const e of [].concat(Array.isArray(a.h) ? a.h : [], Array.isArray(b.h) ? b.h : [])) {
    if (!e || typeof e !== "object") continue;
    const k = String(e.at || 0) + "|" + String(e.by || "");
    if (seen[k]) continue;
    seen[k] = 1; h.push(e);
  }
  h.sort((x, y) => (x.at || 0) - (y.at || 0));
  return Object.assign({}, base, {
    n: Math.max(+a.n || 0, +b.n || 0),
    h: h.slice(-20),
  });
}
function mergeRep(server, client) {
  const s = server && typeof server === "object" ? server : {};
  const c = client && typeof client === "object" ? client : {};
  const out = {};
  for (const k of new Set([...Object.keys(s), ...Object.keys(c)])) out[k] = mergeRepOne(s[k], c[k]);
  return out;
}
/* The allocation-file note: one record, newest `up` wins, and an old tab that has never
   heard of it (undefined) can never blank the one the server holds. */
function pickNewerAlc(a, b) {
  const A = a && typeof a === "object" ? a : null;
  const B = b && typeof b === "object" ? b : null;
  if (!A) return B;
  if (!B) return A;
  return (+B.up || 0) >= (+A.up || 0) ? B : A;
}
function mergeExOne(a, b) {
  if (!a) return b;
  if (!b) return a;
  const bNewer = ((b && b.up) || 0) >= ((a && a.up) || 0);
  const newest = bNewer ? b : a, other = bNewer ? a : b;
  let out = Object.assign({}, newest);
  if (!out.file && other.file) {
    out = Object.assign({}, out, { file: other.file, n: other.n, val: other.val,
                                   rows: other.rows, d: out.d || other.d });
  }
  const man = mergeExMan(a, b);
  if (man.length) out.man = man;
  return out;
}
// รายชื่อร้านที่คีย์เองในใบตัดบิลหนึ่งใบ — รวมสองฝั่งแบบ union ต่อแถว (ใหม่กว่าชนะต่อ id)
function mergeExMan(a, b) {
  const rows = [].concat((a && a.man) || [], (b && b.man) || []);
  const out = {};
  for (const r of rows) {
    if (!r) continue;
    const id = r.id || r.c + "|" + (r.at || 0) + "|" + (r.v || 0);
    const prev = out[id];
    if (!prev || (r.at || 0) >= (prev.at || 0)) out[id] = r;
  }
  return Object.keys(out).map((k) => out[k]).sort((x, y) => (x.at || 0) - (y.at || 0));
}
function keyMerge(server, client) { const out = Object.assign({}, server || {}); const c = client || {}; for (const k in c) out[k] = c[k]; return out; }
function unionArr(a, b) { const o = [], seen = {}; [...(a || []), ...(b || [])].forEach((x) => { if (!seen[x]) { seen[x] = 1; o.push(x); } }); return o.sort(); }
// ORDERS.data[วันที่] — เรคอร์ด "วัน" หนึ่งวันถูกเขียนโดยคนละไฟล์ คนละเวลา คนละแท็บ:
//   ครึ่ง "ใบสั่ง"  = rounds        (อัพใบสั่งของ · ลบรอบ)
//   ครึ่ง "ผล Drop" = dropped · hasResult · dropVal · dropLines · noDrop
// เดิมทั้งวันถูก merge ด้วย keyMerge = ฝั่งเวปทับทั้งเรคอร์ด แท็บแอดมินที่เปิดค้างไว้
// "ตั้งแต่ก่อน" อัพใบ Drop จึงเขียน hasResult:false ทับผลที่อัพไปแล้ว → หน้าคำขอกลับไปขึ้น
// "🕓 สั่งแล้ว รอผล" ทั้งที่อัพใบ Drop ไปแล้ว (เจ้าของเจอเอง 3 ธ.ค. 69)
// นี่คือสถานการณ์เดียวกับ mergeExOne (ใบตัดบิลกับไฟล์ร้านถูกบันทึกคนละเวลาคนละแท็บ)
// จึง merge ทีละครึ่ง ไม่ใช่ทับทั้งก้อน:
//   • rounds   — ตราเวลา `ru`; ไม่มีตราทั้งสองฝั่ง = union รายรอบ ((add1) จึงไม่หาย)
//   • ครึ่ง Drop — ตราเวลา `du`; ไม่มีตราทั้งสองฝั่ง = **ฝั่งที่มีผลชนะฝั่งที่ไม่มีผล**
// ⚠️ กฎ "ไม่มีผล" ไม่ใช่ข้อมูล มันคือความว่างเปล่า การล้างผลต้องเป็นการกระทำที่ตั้งใจเท่านั้น
//    (ปุ่ม ✕ ของแอดมิน ซึ่งประทับ `du` ใหม่) — กฎเดียวกับ ok:0 / del:1 / it:{}
// ⚠️ ข้อมูลที่เก็บไว้ก่อนมีตราเวลาได้รับการปกป้องทันที ไม่ต้องอัพไฟล์ใหม่
function dayHasDrop(x) { return !!(x && (x.hasResult || x.dropped || x.noDrop)); }
const DAY_DROP_F = ["dropped", "hasResult", "dropVal", "dropLines", "noDrop", "du"];
function mergeOrderDay(a, b) {
  if (!a || typeof a !== "object") return b;
  if (!b || typeof b !== "object") return a;
  const out = Object.assign({}, a, b);        // ช่องที่ยังไม่รู้จัก/ของอนาคต: ฝั่งเวปชนะ เหมือนเดิม
  const ar = (a.rounds && typeof a.rounds === "object") ? a.rounds : null;
  const br = (b.rounds && typeof b.rounds === "object") ? b.rounds : null;
  const aru = +a.ru || 0, bru = +b.ru || 0;
  const rWin = (aru === bru) ? 0 : (bru > aru ? 1 : -1);
  // ไม่มี rounds ทั้งสองฝั่ง = อย่าไปสร้างให้ (เรคอร์ดต้องไม่งอกช่องใหม่ขึ้นมาเอง)
  if (ar || br) out.rounds = rWin === 0 ? Object.assign({}, ar || {}, br || {}) : ((rWin > 0 ? br : ar) || {});
  // `vals` (มูลค่าใบสั่ง/CON Confirm รายรอบ) เป็นครึ่งเดียวกับ rounds — ต้องไปด้วยกันเสมอ
  const av = (a.vals && typeof a.vals === "object") ? a.vals : null;
  const bv = (b.vals && typeof b.vals === "object") ? b.vals : null;
  if (av || bv) out.vals = rWin === 0 ? Object.assign({}, av || {}, bv || {}) : (rWin > 0 ? bv : av);
  if (!out.vals) delete out.vals;
  if (aru || bru) out.ru = Math.max(aru, bru); else delete out.ru;
  const adu = +a.du || 0, bdu = +b.du || 0;
  const win = (adu !== bdu) ? (bdu > adu ? b : a)
                            : (dayHasDrop(b) ? b : (dayHasDrop(a) ? a : b));
  for (const k of DAY_DROP_F) { if (k in win) out[k] = win[k]; else delete out[k]; }
  return out;
}
function mergeOrderDays(s, c) {
  const out = Object.assign({}, s || {}), cc = c || {};
  for (const d in cc) out[d] = mergeOrderDay(out[d], cc[d]);
  return out;
}
function stockScore(x) { if (!x) return -1; const up = x.up || 0; const d = x.date ? Number(String(x.date).replace(/-/g, "")) : 0; return up * 1e9 + d; }
function pickNewerStock(a, b) { const ra = ((a && a.rows) || []).length, rb = ((b && b.rows) || []).length; if (!rb) return a || { date: null, rows: [], names: {} }; if (!ra) return b; return stockScore(b) >= stockScore(a) ? b : a; }
// ISL — สแนปช็อตทั้งก้อน แบบเดียวกับ STOCKD แต่คนละไฟล์ จึงต้องมีตราเวลาของตัวเอง
// ฝั่งว่างไม่มีทางชนะ · ไม่มี `up` ทั้งคู่ = ฝั่งเวปชนะ (เหมือน pickNewerStock)
function pickNewerISL(a, b) {
  const na = Object.keys((a && a.rows) || {}).length, nb = Object.keys((b && b.rows) || {}).length;
  if (!nb) return a || { rows: {}, up: 0 };
  if (!na) return b;
  return (+(b.up) || 0) >= (+(a.up) || 0) ? b : a;
}
function pickBiggerStore(a, b) { const am = ((a && a.months) || []).length, bm = ((b && b.months) || []).length; if (bm > am) return b; if (am > bm) return a || { months: [], stores: [] }; const as = ((a && a.stores) || []).length, bs = ((b && b.stores) || []).length; return bs >= as ? (b || { months: [], stores: [] }) : a; }
// Product master (Item_Code → name). It used to be "pickBiggerMaster": keep whichever copy held MORE
// items. That silently refused a newer master file that had dropped a few delisted codes, and let a
// stale tab holding an older-but-bigger copy roll a fresh upload back. The owner asked (10 Nov 26,
// DCODE: the SKU list must update "every time a master file is uploaded"), so now:
//   - the copy with the newer `up` stamp wins the NAMES (an upload always takes effect),
//   - every code that only the other copy has is KEPT (a code never disappears — old orders, stock,
//     requests and Drop rows still need its name; product codes change and both coexist for months),
//   - an empty side never wins (crashed / old tab without MASTER cannot erase it).
// No `up` on either side (data from before parseMaster stamped it) = the client wins ties, exactly
// as pickBiggerMaster did, and the union still keeps every server-only code.
// `det` (27 Nov 26) holds what the dcode Product Master adds per code — pack size, case
// weight, case W/L/H and the file's own Status. It merges exactly like `items`, per code, for
// the same reason: a tab that has never heard of the field sends no `det` at all, and a newer
// master that happens to carry detail for fewer codes must not erase the rest. Newest-wins on
// the whole object (the old Object.assign) would have done both.
function mergeMaster(a, b) {
  const ai = (a && a.items) || {}, bi = (b && b.items) || {};
  const an = Object.keys(ai).length, bn = Object.keys(bi).length;
  if (!bn) return an ? a : (a || b || { items: {} });
  if (!an) return b;
  const bNewer = ((b && b.up) || 0) >= ((a && a.up) || 0);
  const newer = bNewer ? b : a, older = bNewer ? a : b;
  const det = Object.assign({}, older.det || {}, newer.det || {});
  const out = Object.assign({}, newer, { items: Object.assign({}, older.items, newer.items) });
  if (Object.keys(det).length) out.det = det; else delete out.det;
  return out;
}
// The eB2B contest table is a full snapshot of the whole window, re-uploaded each time a
// fresh Migration Report arrives, so "keep the fresher one" is right — but never let an
// empty payload (old tab, or a client that failed to load) replace a populated one. An
// explicit clear from the manager carries `cleared` and is allowed through.
function ebStamp(x) {
  if (!x) return null;
  const n = Object.keys((x && x.data) || {}).length;
  if (!n && !x.cleared) return null;
  return [x.asof ? Number(String(x.asof).replace(/-/g, "")) : 0, x.up || 0, x.cleared || 0];
}
function pickNewerEb(a, b) {
  const sa = ebStamp(a), sb = ebStamp(b);
  if (!sb) return a || { asof: null, up: 0, lines: {}, data: {} };
  if (!sa) return b;
  if (Math.max(sb[2], sb[1]) > Math.max(sa[2], sa[1]) && sb[2]) return b;   // explicit clear wins if newest
  if (sb[0] !== sa[0]) return sb[0] > sa[0] ? b : a;
  return sb[1] >= sa[1] ? b : a;
}
function mergeState(server, c) {
  const s = server || {};
  const sD = s.DATA || {}, cD = c.DATA || {};
  const DATA = {
    lines: keyMerge(sD.lines, cD.lines),
    monthly: keyMerge(sD.monthly, cD.monthly),
    daily: keyMerge(sD.daily, cD.daily),
    focus_order: (cD.focus_order && cD.focus_order.length) ? cD.focus_order : (sD.focus_order || []),
  };
  const sK = s.KPI || {}, cK = c.KPI || {};
  // KPI rounds used to be keyed by month only ("2026-09"); the file is uploaded weekly, so a
  // second upload in the same month overwrote the first. Rounds are now keyed by the file's
  // "as of" date ("2026-09-15") when one is known, and old month keys keep working — both live
  // in the same keyed maps, so union/keyMerge is still correct.
  // `meta` (upload stamp + filename + where the date came from) is keyed the same way and must
  // be carried through here, or every save would silently drop it.
  // Deleting a round whose date was read wrong needs an explicit tombstone (KPI.del), applied
  // AFTER the union so a stale tab cannot bring it back — same shape as PSTORE.del below.
  // A later re-upload of the same round wins, because its meta.up is newer than the tombstone.
  const kData = keyMerge(sK.data, cK.data);
  const kMeta = keyMerge(sK.meta, cK.meta);
  const kDel = keyMerge(sK.del, cK.del);
  for (const k of Object.keys(kDel)) {
    const up = (kMeta[k] && kMeta[k].up) || 0;
    if (up > kDel[k]) delete kDel[k];                     // re-uploaded after the delete
    else { delete kData[k]; delete kMeta[k]; }
  }
  const KPI = { months: unionArr(sK.months, cK.months).filter((m) => !kDel[m]), lines: keyMerge(sK.lines, cK.lines), data: kData, meta: kMeta, del: kDel, workdays: cK.workdays || sK.workdays || 26 };
  const sO = s.ORDERS || {}, cO = c.ORDERS || {};
  const ORDERS = { data: mergeOrderDays(sO.data, cO.data), dates: unionArr(sO.dates, cO.dates), names: keyMerge(sO.names, cO.names), cat: keyMerge(sO.cat, cO.cat), catN: keyMerge(sO.catN, cO.catN) };
  const sA = s.ANALYTICS || {}, cA = c.ANALYTICS || {};
  const ANALYTICS = { months: unionArr(sA.months, cA.months), lines: keyMerge(sA.lines, cA.lines), data: keyMerge(sA.data, cA.data) };
  const sP = s.STOREPROD || {}, cP = c.STOREPROD || {};
  const STOREPROD = { months: unionArr(sP.months, cP.months), cat: keyMerge(sP.cat, cP.cat), stores: keyMerge(sP.stores, cP.stores), data: keyMerge(sP.data, cP.data) };
  // ord = ดัชนี "เลขออเดอร์ของแอพ dcode → ร้าน/สาย/ยอด" ที่สร้างตอนอ่านไฟล์ยอดขายรายวัน
  // ใช้ให้ออเดอร์พิเศษดึงชื่อร้านกับยอดขึ้นมาเองจากเลขออเดอร์ที่เซลล์พิมพ์
  // ⚠️ ต้องอยู่ในลิสต์นี้ ไม่งั้น mergeState สร้าง STOREDAILY ใหม่แล้วดัชนีหายทั้งก้อน
  const STOREDAILY = { data: keyMerge((s.STOREDAILY && s.STOREDAILY.data), (c.STOREDAILY && c.STOREDAILY.data)),
                       ord: keyMerge((s.STOREDAILY && s.STOREDAILY.ord), (c.STOREDAILY && c.STOREDAILY.ord)) };
  // Perfect Store rounds are keyed by round date: union — a client without PSTORE
  // (old browser tab) or without some round can never erase rounds the server has.
  // Deleting a wrongly-uploaded round therefore needs an explicit tombstone (PSTORE.del),
  // applied AFTER the union so a stale tab cannot bring the round back. A later re-upload
  // of the same date wins, because its `up` stamp is newer than the tombstone.
  const psRounds = keyMerge((s.PSTORE && s.PSTORE.rounds), (c.PSTORE && c.PSTORE.rounds));
  const psDel = keyMerge((s.PSTORE && s.PSTORE.del), (c.PSTORE && c.PSTORE.del));
  for (const k of Object.keys(psDel)) {
    const r = psRounds[k];
    if (r && (r.up || 0) > psDel[k]) delete psDel[k];   // re-uploaded after the delete
    else delete psRounds[k];
  }
  const PSTORE = { rounds: psRounds, del: psDel };
  const EB2B = pickNewerEb(s.EB2B, c.EB2B);
  // Order-form product status is keyed by PO date, exactly like ORDERS: union the days so a
  // client that has not seen an older day can never drop it, and re-uploading one day only
  // refreshes that day.
  const sPS = s.POSTATUS || {}, cPS = c.POSTATUS || {};
  const posData = keyMerge(sPS.data, cPS.data);
  const POSTATUS = { data: posData, dates: Object.keys(posData).sort() };
  // Manager notes on shop applications, keyed by lead id: union, newest entry per id wins.
  // The applications themselves live in their own `bd-lead-*` blobs (api/apply.js) and are
  // never touched here — this is only the manager's status / assigned line / store code.
  // Hiding a junk application needs an explicit tombstone (LEADS.del), applied after the
  // union so a stale tab cannot bring it back.
  const sL = s.LEADS || {}, cL = c.LEADS || {};
  const newestById = (a, b) => {
    const out = Object.assign({}, a || {});
    for (const k in (b || {})) {
      const e = b[k], ex = out[k];
      if (!ex || (e && (e.at || 0) >= (ex.at || 0))) out[k] = e;
    }
    return out;
  };
  // `meta` is the manager's own note on an application; `sales` is the progress the
  // assigned salesperson reports back (api/leadstatus.js). Two separate maps on purpose:
  // neither side can overwrite the other's half, and each merges newest-wins per lead id.
  const LEADS = {
    meta: newestById(sL.meta, cL.meta),
    sales: newestById(sL.sales, cL.sales),
    del: keyMerge(sL.del, cL.del),
  };
  // DCI Score of the depot, keyed by period (BM1..BM12 / Q1..Q4): union the periods exactly
  // like POSTATUS, so a client that has not loaded DCI (old tab) can never erase it and a
  // re-upload only refreshes the periods that file actually contains.
  const sC = s.DCI || {}, cC = c.DCI || {};
  const dciData = keyMerge(sC.data, cC.data);
  const dciOrd = (p) => { const m = /^BM(\d+)$/.exec(String(p)); if (m) return (+m[1]) * 10; const q = /^Q([1-4])$/.exec(String(p)); return q ? (+q[1]) * 30 + 5 : 999; };
  const DCI = { data: dciData, periods: Object.keys(dciData).sort((a, b) => dciOrd(a) - dciOrd(b)), up: Math.max(sC.up || 0, cC.up || 0), file: (cC.up || 0) >= (sC.up || 0) ? (cC.file || sC.file || "") : (sC.file || "") };
  // Minimum stock per product, typed in by the manager a few codes at a time over many
  // sessions and from more than one browser. keyMerge would be wrong here: it lets EVERY
  // client key overwrite, so a tab opened this morning still holding v:5 would roll back the
  // v:9 someone typed at noon. newestById compares `at` and refuses that rollback — the same
  // rule already used for LEADS.meta. A cleared value arrives as {v:null} (an in-map
  // tombstone); deleting the key instead would simply be undone by this union.
  const sM = s.MINSTOCK || {}, cM = c.MINSTOCK || {};
  const MINSTOCK = { man: newestById(sM.man, cM.man) };
  // Shared company planner. Three maps on purpose, all merged key by key so the manager and
  // every salesperson can write at the same time without overwriting each other:
  //   items — one record per task, newest `up` wins (a tab opened this morning cannot roll
  //           back an edit someone made at noon; keyMerge WOULD allow that).
  //   done  — one record per task AND per occurrence date ("id|2026-10-15"), so a repeating
  //           task is ticked off round by round. Un-ticking writes {v:0}; deleting the key
  //           would simply be undone by this union.
  //   del   — tombstones, applied AFTER the union (same as PSTORE.del), so a stale tab cannot
  //           bring a deleted task back. Re-saving that task later wins, because its `up` is
  //           newer than the tombstone.
  const sPl = s.PLAN || {}, cPl = c.PLAN || {};
  const newestByUp = (a, b) => {
    const out = Object.assign({}, a || {});
    for (const k in (b || {})) {
      const e = b[k], ex = out[k];
      if (!ex || (e && (e.up || e.at || 0) >= (ex.up || ex.at || 0))) out[k] = e;
    }
    return out;
  };
  const plItems = newestByUp(sPl.items, cPl.items);
  const plDone = newestById(sPl.done, cPl.done);
  const plDel = keyMerge(sPl.del, cPl.del);
  for (const k of Object.keys(plDel)) {
    const it = plItems[k];
    if (it && (it.up || it.at || 0) > plDel[k]) delete plDel[k];   // re-saved after the delete
    else delete plItems[k];
  }
  const PLAN = { items: plItems, done: plDone, del: plDel };
  // Monthly Unilever promotions + the per-route results and prize money. Same three-map shape
  // as PLAN and for the same reason: the definition of a promotion, the results typed in for it,
  // and the tombstones are written at different times and must not overwrite one another.
  // `res` is keyed "promoId|routeCode|lineKey" so pasting one month's report for one promotion
  // only touches that promotion's rows. Slide images live in their own bd-promoimg-* blobs
  // (api/promoimg.js) — only the URL is kept here, never the image itself.
  const sPr = s.PROMO || {}, cPr = c.PROMO || {};
  const prItems = newestByUp(sPr.items, cPr.items);
  const prRes = newestByUp(sPr.res, cPr.res);
  const prDel = keyMerge(sPr.del, cPr.del);
  for (const k of Object.keys(prDel)) {
    const it = prItems[k];
    if (it && (it.up || it.at || 0) > prDel[k]) delete prDel[k];     // re-saved after the delete
    else {
      delete prItems[k];
      // a deleted promotion takes its own results with it, but nothing else's
      for (const rk of Object.keys(prRes)) if (rk.slice(0, k.length + 1) === k + "|") delete prRes[rk];
    }
  }
  // `sales` is the per-day, per-line product index the promotion tracker reads (owner 24 Nov 26:
  // the supervisor keys each promotion's product codes, the app tracks the sales and the shop
  // spread from the dcode daily file). Keyed "YYYY-MM-DD|lineKey", which is exactly the
  // granularity one upload writes, so a filtered export covering one line on one day replaces
  // only that record and never the other eleven lines' — the same rule parseDailyDcode follows
  // for DATA.daily. It is NOT touched by the `del` tombstones above: those are promotion ids,
  // and a deleted promotion must not take a day's sales reading with it.
  const prSales = newestByUp(sPr.sales, cPr.sales);
  // `ord` is the SAME shape and the same key, but read from the warehouse's allocation file
  // instead of the daily sales file (owner, 27 Nov 26: can the tracker also count what the reps
  // keyed out?). It is a SEPARATE map on purpose: the allocation file dates a row by the order's
  // creation day while the sales file dates it by the invoice day — measured, they agree on only
  // 46.7% of orders — so merging the two into one map would count an order twice. The page keeps
  // them in separate columns for the same reason.
  const prOrd = newestByUp(sPr.ord, cPr.ord);
  const PROMO = { items: prItems, res: prRes, del: prDel, sales: prSales, ord: prOrd };

  // 💸 DT Discount — โปรที่ศูนย์ตั้งเองตอนสิ้นเดือน (หัวหน้าเซลล์เป็นคนกรอก, api/dtd.js เป็นคนเขียน)
  // รูปเดียวกับ PLAN/PROMO และด้วยเหตุผลเดียวกัน: นิยามของใบหนึ่งใบ กับ tombstone ถูกเขียนคนละเวลา
  // ⚠️ ไฟล์ที่ส่ง dcode **ไม่ได้เก็บที่นี่** — หนึ่งใบกาง (ร้าน × ขั้น) ได้เป็นหมื่นแถว
  //    หน้าเว็บสร้างไฟล์สดจากสต็อก + รายชื่อร้านล่าสุดทุกครั้ง จึงไม่มีอะไรมาบวม state
  // ⚠️ แท็บเก่าที่ยังไม่รู้จัก DTD ส่ง undefined มา ⇒ ของเดิมบนเซิร์ฟเวอร์อยู่ครบ
  const sDt = s.DTD || {}, cDt = c.DTD || {};
  const dtItems = newestByUp(sDt.items, cDt.items);
  const dtDel = keyMerge(sDt.del, cDt.del);
  for (const k of Object.keys(dtDel)) {
    const it = dtItems[k];
    if (it && (it.up || it.at || 0) > dtDel[k]) delete dtDel[k];      // re-saved after the delete
    else delete dtItems[k];
  }
  const DTD = { items: dtItems, del: dtDel, up: Math.max(sDt.up || 0, cDt.up || 0) };

  // 🤝 BORROW — ใบยืมสินค้าจาก H&C + การเคลียร์ (CN / คืนของ / สลับของ)
  // รูปเดียวกับ CSTOCK.slips/lots: หัวใบหนึ่งคีย์ บรรทัดสินค้าอีกคีย์หนึ่ง
  // ⚠️ **บรรทัดสินค้าต้องเป็นคีย์ของตัวเอง** — แอดมินเคลียร์ทีละบรรทัดคนละเวลา ถ้ารวมไว้ใน
  //    เรคอร์ดหัวใบ สองคนเคลียร์คนละบรรทัดของใบเดียวกันจะทับกันทันที (บทเรียน mergeExOne)
  // ⚠️ ยกเลิก = tombstone ไม่ใช่ลบคีย์ · ใบที่ถูกลบต้องกวาดบรรทัดของมันออกด้วย
  //    (กฎเดียวกับ CSTOCK.sdel ที่กวาด key/gin/rep/whq/ask)
  // ⚠️ แท็บเก่าที่ยังไม่รู้จัก BORROW ส่ง undefined มา ⇒ ของเดิมบนเซิร์ฟเวอร์อยู่ครบ
  const sBw = s.BORROW || {}, cBw = c.BORROW || {};
  const bwItems = newestByUp(sBw.items, cBw.items);
  const bwRows = newestByUp(sBw.rows, cBw.rows);
  const bwDel = keyMerge(sBw.del, cBw.del);
  const bwRdel = keyMerge(sBw.rdel, cBw.rdel);
  for (const k of Object.keys(bwDel)) {
    const it = bwItems[k];
    if (it && (it.up || it.at || 0) > bwDel[k]) delete bwDel[k];       // re-saved after the delete
    else delete bwItems[k];
  }
  for (const k of Object.keys(bwRdel)) {
    const r = bwRows[k];
    if (r && (r.up || r.at || 0) > bwRdel[k]) delete bwRdel[k];
    else delete bwRows[k];
  }
  // ใบถูกลบ ⇒ บรรทัดของใบนั้นไปด้วย (คีย์คือ "<id>|<rid>")
  for (const k of Object.keys(bwRows)) {
    const sl = String(k).split("|")[0];
    if (bwDel[sl] && !bwItems[sl]) delete bwRows[k];
  }
  const BORROW = {
    items: bwItems, rows: bwRows, del: bwDel, rdel: bwRdel,
    up: Math.max(sBw.up || 0, cBw.up || 0),
  };

  /* 🏭 แปลนคลังพาเลท (โกดัง 12·13·14) — ทีมคลังเขียนผ่าน api/wplan.js ผู้จัดการบันทึกผ่านทางนี้
     ⚠️ ต้องอยู่ในลิสต์ return ข้างล่างด้วย ไม่งั้นทุกครั้งที่ผู้จัดการกดบันทึก mergeState จะสร้าง
        ก้อนใหม่ที่ไม่มี WPLAN แล้ว **แปลนทั้งคลังหายเงียบ ๆ** (กฎเดียวกับหมายเหตุของ STOREDAILY)
     pallets : หนึ่งเรคอร์ดต่อหนึ่งช่อง (รหัส 13-B4-3) — ของช่องไหนใหม่กว่าชนะเฉพาะช่องนั้น
               แท็บเก่าที่ยังไม่เห็นช่องใหม่จึงลบช่องนั้นไม่ได้
     del     : tombstone ของช่องที่ "ล้างแล้ว" — ใส่ทีหลัง union เสมอ แท็บค้างจะได้ไม่ปลุกของเก่ากลับมา
               ถ้าเอาพาเลทไปวางใหม่ทีหลัง (up ใหม่กว่า tombstone) ของใหม่ชนะ
     brands  : ชื่อ+สีป้ายที่ทีมคลังสร้างเอง · moves: ประวัติการย้าย (ต่อท้ายอย่างเดียว ไม่ทับ)
     cfg     : ขนาดโกดัง/แถว/ชั้น — ผู้จัดการแก้ได้ ใครบันทึกทีหลังชนะทั้งก้อน */
  const sWp = s.WPLAN || {}, cWp = c.WPLAN || {};
  const wpPal = newestByUp(sWp.pallets, cWp.pallets);
  const wpDel = keyMerge(sWp.del, cWp.del);
  for (const k of Object.keys(wpDel)) {
    const it = wpPal[k];
    if (it && (it.up || it.at || 0) > wpDel[k]) delete wpDel[k];   // วางของใหม่หลังล้าง
    else delete wpPal[k];
  }
  const wpMoves = unionArr(
    (Array.isArray(sWp.moves) ? sWp.moves : []).map((m) => JSON.stringify(m)),
    (Array.isArray(cWp.moves) ? cWp.moves : []).map((m) => JSON.stringify(m)),
  ).slice(-2000).map((j) => { try { return JSON.parse(j); } catch { return null; } }).filter(Boolean);
  const WPLAN = {
    pallets: wpPal,
    del: wpDel,
    brands: newestByUp(sWp.brands, cWp.brands),
    moves: wpMoves,
    cfg: ((cWp.cfg && cWp.cfg.up) || 0) >= ((sWp.cfg && sWp.cfg.up) || 0)
      ? Object.assign({}, sWp.cfg || {}, cWp.cfg || {})
      : Object.assign({}, cWp.cfg || {}, sWp.cfg || {}),
    up: Math.max(sWp.up || 0, cWp.up || 0),
  };

  // PJP — the monthly visit plan.
  //   out  : one record per outlet, newest upload of THAT outlet wins. A Master file that no
  //          longer lists a shop must not delete it (the shop may still be on an older plan).
  //   plan : keyed by the real visit DATE, so re-uploading October cannot touch September.
  //          A date the client has is replaced whole — it holds every route for that day.
  //   done : a visit tick, keyed "outlet|date", newest `at` wins. Unticking is stored as
  //          v:0, never a deleted key, so a stale tab cannot resurrect an old tick.
  //   cfg  : the Google Maps browser key + upload stamps, newest `up` wins.
  const sPj = s.PJP || {}, cPj = c.PJP || {};
  const PJP = {
    out: newestByUp(sPj.out, cPj.out),
    plan: keyMerge(sPj.plan, cPj.plan),
    done: newestByAt(sPj.done, cPj.done),
    cfg: ((cPj.cfg && cPj.cfg.up) || 0) >= ((sPj.cfg && sPj.cfg.up) || 0)
      ? Object.assign({}, sPj.cfg || {}, cPj.cfg || {})
      : Object.assign({}, cPj.cfg || {}, sPj.cfg || {}),
  };
  // สต็อคกลาง — ของที่ "ตัดบิลไว้ก่อน" แล้วยังค้างรอหาที่ขาย (เจ้าของแจ้ง 31 ต.ค. 69)
  //   lots : หนึ่งเรคอร์ดต่อหนึ่งลอต (สินค้าหนึ่งตัวที่ตัดบิลไว้รอบหนึ่ง) newest `up` ชนะ
  //          ⚠️ รายการเคลียร์เก็บ "อยู่ในเรคอร์ดลอตเดียวกัน" (clr[]) ไม่แยก map ต่างหาก
  //          เพราะแอดมินถือไฟล์ Excel ฉบับเดียวแล้วอัพทับทุกรอบ ถ้าแยก map เมื่อไหร่
  //          ที่แอดมินลบ/แก้แถวเคลียร์ จะเหลือเศษค้างเป็นผี แล้วยอดคงเหลือจะเพี้ยน
  //          ลอตที่อยู่บนเซิร์ฟเวอร์แต่ไม่มีในไฟล์รอบนี้ **ยังอยู่ครบ** (union) — ไฟล์ที่กรอกไม่ครบ
  //          จึงลบของเก่าไม่ได้ ต้องใช้ tombstone เท่านั้น
  //   del  : tombstone ใส่หลัง union (กฎเดียวกับ PLAN/PROMO) แท็บเก่าจึงปลุกลอตที่ลบแล้วไม่ได้
  //   slips: "ใบตัดบิล" ที่แอดมินกรอกในเว็บ (เจ้าของสั่ง 4 พ.ย. 69 ให้เลิกทำผ่าน Excel)
  //          newest `up` ชนะต่อใบ · รายการสินค้าในใบไม่ได้เก็บซ้ำที่นี่ (อ่านจาก lots.sl)
  //   sdel : tombstone ของใบ — ลบใบแล้วต้องลบ ex ของใบนั้นตามไปด้วย
  //   ex   : ไฟล์ Ex.export (ร้านที่บิลถูกตัดเข้า) ของแต่ละใบ — **คนละ map กับ slips**
  //          เพราะแอดมิน "ซับมิทใบก่อน แล้วมาอัพไฟล์ทีหลังก็ได้" สองฝั่งนี้จึงบันทึกคนละเวลา
  //          คนละแท็บได้ ถ้าอยู่เรคอร์ดเดียวกันแบบ newest-wins การอัพไฟล์จากแท็บที่เปิดค้าง
  //          จะลบ Note ที่พิมพ์ทีหลังทิ้ง (บทเรียนเดียวกับ LEADS.meta / LEADS.sales)
  const sCs = s.CSTOCK || {}, cCs = c.CSTOCK || {};
  const csLots = newestByUp(sCs.lots, cCs.lots);
  const csDel = keyMerge(sCs.del, cCs.del);
  for (const k of Object.keys(csDel)) {
    const it = csLots[k];
    if (it && (it.up || it.at || 0) > csDel[k]) delete csDel[k];   // อัพกลับมาใหม่หลังลบ
    else delete csLots[k];
  }
  const csSlips = newestByUp(sCs.slips, cCs.slips);
  const csEx = newestByUp(sCs.ex, cCs.ex);
  // ex ของใบหนึ่งมีสองส่วนที่เกิดคนละเวลา: แถวจากไฟล์ Ex.export กับร้านที่แอดมินคีย์เอง (man)
  // newest-wins ทั้งก้อนจะทำให้ฝั่งที่ส่งมาแบบไม่มีอีกส่วน กินอีกส่วนหายไปเลย — จึงรวมทีละส่วน
  for (const k of Object.keys(csEx)) csEx[k] = mergeExOne((sCs.ex || {})[k], (cCs.ex || {})[k]);
  const csSdel = keyMerge(sCs.sdel, cCs.sdel);
  // 📦 ออเดอร์พิเศษ (18 พ.ย. 69): ออเดอร์ย่อย 1 ใบ ถูกเขียนโดย 4 ทีม "คนละเวลาคนละเครื่อง"
  //   s2 เซลล์กรอกเลข · s3 แอดมินตรวจใบจัดของ · s4 คลังจัดของ · s5 สายส่งส่งของ · s6 แอดมินปิดงาน
  // ⚠️ ถ้า merge แบบ newest-wins ทั้งเรคอร์ด แท็บเซลล์ที่เปิดค้างไว้ตั้งแต่เช้าจะลบการติ๊ก
  //    ของคลัง/สายส่งทิ้งทันทีที่เซฟอะไรก็ตาม (บทเรียนเดียวกับ mergeExOne ของไฟล์ร้านปลายทาง)
  //    จึงรวม "ทีละขั้น" โดยดู at ของแต่ละขั้นเอง · การยกเลิกติ๊กเขียน ok:0 ไม่ใช่ลบคีย์
  const csSub = newestByUp(sCs.sub, cCs.sub);
  for (const k of Object.keys(csSub)) csSub[k] = mergeSubOne((sCs.sub || {})[k], (cCs.sub || {})[k]);
  const csSubDel = keyMerge(sCs.subdel, cCs.subdel);
  for (const k of Object.keys(csSubDel)) {
    const it = csSub[k];
    if (it && subStamp(it) > csSubDel[k]) delete csSubDel[k];      // กรอกเลขกลับเข้ามาใหม่หลังลบ
    else delete csSub[k];
  }
  for (const k of Object.keys(csSdel)) {
    const sl = csSlips[k], ex = csEx[k];
    const newer = Math.max((sl && (sl.up || sl.at)) || 0, (ex && (ex.up || ex.at)) || 0);
    if (newer > csSdel[k]) delete csSdel[k];                       // คีย์ใบกลับเข้ามาใหม่หลังลบ
    else { delete csSlips[k]; delete csEx[k]; }
  }
  // 📦 ออเดอร์พิเศษ 2 ขั้น (25 พ.ย. 69): ฝั่งเซลล์กับฝั่งแอดมินเขียน **คนละ map คนละคีย์**
  //   key["sid|วันที่|สาย"] = จำนวนที่หัวหน้าเซลล์กรอกของสายนั้นในวันนั้น
  //   gin["sid|วันที่"]      = ผลตรวจของแอดมินจากไฟล์ allocation ของวันนั้น
  // คีย์ไม่ชนกันเลย แท็บที่เปิดค้างของอีกฝั่งจึงลบงานอีกฝั่งไม่ได้ (หลักเดียวกับ mergeExOne)
  // ภายในคีย์เดียวกันมีคนเขียนคนเดียวต่อครั้ง จึง newest-wins ต่อคีย์พอ (หลักเดียวกับ PJP.done)
  const csKey = newestByAt(sCs.key, cCs.key);
  const csGin = newestByAt(sCs.gin, cCs.gin);
  //   rep["sid|วันที่|สาย"] = จำนวนที่ "เซลล์สายนั้น" คีย์จริง
  // ⚠️ อันนี้ newest-wins ทั้งเรคอร์ดไม่ได้: เซลล์แก้ได้ครั้งเดียว โควต้าอยู่ใน n และประวัติอยู่ใน h
  //    แท็บเก่าที่ถือ n=1 ทับของใหม่ที่ n=2 = เซลล์กลับมาแก้ได้อีก และประวัติหาย
  //    จึงรวมทีละช่อง: it เอาอันใหม่ · n เอาค่ามากกว่า · h รวมกันแล้วไล่ตามเวลา (หลักเดียวกับ mergeSubOne)
  const csRep = mergeRep(sCs.rep, cCs.rep);
  //   whq["sid|วันที่|เลขออเดอร์"] = แอดมินยืนยัน "คลังจัดออกไปจริง" ตรงกับที่ระบบแสดงไหม
  // ไม่มีไฟล์ไหนบอกเรื่องนี้ แอดมินกรอกเอง (เจ้าของสั่ง 29 พ.ย. 69) · หนึ่งคีย์ = หนึ่งใบ
  // แอดมินสองคนติ๊กคนละใบพร้อมกันจึงทับกันไม่ได้ · ยกเลิกยืนยันเขียน ok:0 ไม่ใช่ลบคีย์
  // ⚠️ ถ้าเก็บเป็น field บน gin แบบ newest-wins ทั้งเรคอร์ด แท็บที่เปิดค้างจะลบการติ๊กของอีกคนทิ้ง
  //    (บทเรียนเดียวกับ mergeExOne / mergeSubOne)
  const csWhq = newestByAt(sCs.whq, cCs.whq);
  //   ask["sid|id"] = คำสั่งของแอดมิน "วันที่นั้นให้เซลล์คีย์รหัสนี้กี่ลัง" (1 ธ.ค. 69)
  // หนึ่งคำสั่ง = หนึ่งคีย์ และ **สั่งเพิ่มคือ id ใหม่** จึงต่อท้ายเสมอ ไม่มีทางทับคำสั่งเดิม
  // ยกเลิกเขียน del:1 ทับ ไม่ใช่ลบคีย์ — แท็บที่เปิดค้างจะได้ไม่ union คำสั่งที่ยกเลิกแล้วกลับมา
  // ⚠️ แท็บเก่าที่ไม่รู้จักช่องนี้ส่ง undefined มา ⇒ newestByAt คืนของเดิมบนเซิร์ฟเวอร์ครบ
  const csAsk = newestByAt(sCs.ask, cCs.ask);
  for (const k of Object.keys(csSdel)) {                            // ใบถูกลบ = ทิ้งงานทุกฝั่งของใบนั้น
    for (const m of [csKey, csGin, csRep, csWhq, csAsk]) {
      for (const kk of Object.keys(m)) if (kk.slice(0, k.length + 1) === k + "|") delete m[kk];
    }
  }
  // WARNING: CSTOCK is rebuilt from an EXPLICIT field list, so a new field that is not
  // named here vanishes on the first save - the same trap STOREDAILY.ord documents.
  // `alc` is the small "which allocation file has been read, covering which days" record.
  // It is never the file's data, only a note of what was read, so newest-wins is right -
  // but a client that does not know the field must not blank it, hence the || fallback.
  const csAlc = pickNewerAlc(sCs.alc, cCs.alc);
  const CSTOCK = { lots: csLots, del: csDel, slips: csSlips, sdel: csSdel, ex: csEx,
                   sub: csSub, subdel: csSubDel, key: csKey, gin: csGin, rep: csRep,
                   whq: csWhq, ask: csAsk, alc: csAlc,
                   up: Math.max(sCs.up || 0, cCs.up || 0) };

  // PSI — คลังรับของเข้าจากศูนย์ (ไฟล์ PSI ชีต Export) เจ้าของสั่ง 27 พ.ย. 69
  //   rows["วันที่รับเข้า|รหัสสินค้า"] = {cs,pc,v,inv:[],cr} · days["วันที่รับเข้า"] = {n,cs,v,iv,up,...}
  // ทั้งสองเป็นแมปคีย์เดียว อัพไฟล์ใหม่ = เขียนทับเฉพาะคีย์ที่ไฟล์นั้นมี (keyMerge)
  //   - ไฟล์ที่กรองมาแค่บางวัน จึง **ลบวันอื่นไม่ได้** (กฎเดียวกับ parseDailyDcode)
  //   - แท็บเก่าที่ไม่เคยรู้จัก PSI ส่ง undefined มา ⇒ ของเดิมบนเซิร์ฟเวอร์อยู่ครบ
  //   - rows กับ days แยกกัน เพราะ days เป็นแค่สรุป/บันทึกว่าใครอัพ ไม่ใช่ข้อมูลสินค้า
  const sPsi = s.PSI || {}, cPsi = c.PSI || {};
  const PSI = {
    rows: keyMerge(sPsi.rows, cPsi.rows),
    days: newestByAt(sPsi.days, cPsi.days),
    up: Math.max(sPsi.up || 0, cPsi.up || 0),
  };

  // ISL — Inventory Summary Listing (ไฟล์ที่สองของสต็อก) เจ้าของส่ง macro มาเมื่อ 3 ธ.ค. 69
  //   rows["<รหัส>|<คลัง>"] = {n,f,m,t,b,c} — เก็บแต่คุณสมบัติของสินค้า ไม่มีจำนวนหรือมูลค่าเลย
  // เป็น **สแนปช็อตทั้งก้อน** เหมือน STOCKD: ไฟล์หนึ่งใบคือภาพรวมของทั้งศูนย์ ณ วันนั้น
  //   - ใบใหม่กว่า (`up`) ชนะทั้งก้อน — รายการที่เลิกขายแล้วจะได้หลุดออกไปจริง
  //   - ฝั่งที่ **ว่าง** ไม่มีทางชนะ: แท็บที่ไม่เคยรู้จัก ISL ส่ง undefined มา ของเดิมอยู่ครบ
  //     (เคสเดียวกับ "แท็บเก่าที่ไม่มีช่องใหม่" ที่ merge-safety ทดสอบมาตลอด)
  //   - ⚠️ **ห้ามเอาไปแปะไว้บน STOCKD** — `pickNewerStock` เปลี่ยน STOCKD ทั้งก้อน
  //     สองไฟล์นี้อัพคนละเวลาคนละแท็บได้ การอัพไฟล์สต็อกจะลบไฟล์นี้ทิ้งทันที
  //     (บทเรียนเดียวกับ `mergeOrderDay` ของเรคอร์ดวันใน ORDERS)
  const ISL = pickNewerISL(s.ISL, c.ISL);

  // SMTGT — เป้า + ยอดขายรายเดือน "รายหมวด รายสาย" จากไฟล์ dcode
  //   Salesman_BU_Brand_Target_Achievement (เจ้าของส่งมา 9 ธ.ค. 69)
  //   rows["<YYYY-MM>|<สาย>|<หมวด>"] = {t,a,pc,st,oc,ic,pd}  ·  meta["<YYYY-MM>"] = {up,file,…}
  // เป็น **แมปที่มีคีย์** จึง keyMerge ทั้งสองก้อน:
  //   - ไฟล์ dcode กรองได้ (ท้ายไฟล์บอกไว้) ไฟล์ที่ดึงมาแค่สายเดียวจึงทับได้แค่สายนั้น
  //     เป้าของอีก 10 สายในเดือนเดียวกันต้องไม่หาย (กฎเดียวกับ PSI.rows / DATA.daily)
  //   - แท็บที่เปิดค้างไว้ก่อนจะมีหมวดนี้ส่ง undefined มา ⇒ ของเดิมบนเซิร์ฟเวอร์อยู่ครบ
  //   - ⚠️ **ห้ามย้ายไปเป็นฟิลด์บน DATA.monthly** — ก้อนนั้น keyMerge "ระดับเดือน" คือทับ
  //     เรคอร์ดของเดือนทั้งก้อน แท็บเก่าจึงลบส่วนแยกหมวดทิ้งได้ (บทเรียน mergeOrderDay)
  const sSm = s.SMTGT || {}, cSm = c.SMTGT || {};
  const SMTGT = {
    rows: keyMerge(sSm.rows, cSm.rows),
    meta: keyMerge(sSm.meta, cSm.meta),
    up: Math.max(sSm.up || 0, cSm.up || 0),
  };

  return {
    DATA,
    STORE: pickBiggerStore(s.STORE, c.STORE),
    KPI,
    ORDERS,
    STOCKD: pickNewerStock(s.STOCKD, c.STOCKD),
    REQUESTS: mergeRequests(s.REQUESTS, c.REQUESTS),
    MASTER: mergeMaster(s.MASTER, c.MASTER),
    ANALYTICS,
    STOREPROD,
    STOREDAILY,
    PSTORE,
    EB2B,
    POSTATUS,
    LEADS,
    DCI,
    MINSTOCK,
    PLAN,
    PROMO,
    DTD,
    PJP,
    CSTOCK,
    PSI,
    ISL,
    SMTGT,
    BORROW,
    WPLAN,
    savedAt: Date.now(),
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });

  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  if (claims.role !== "manager") return res.status(403).json({ error: "เฉพาะแอดมิน/ผู้จัดการเท่านั้น" });

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(500).json({ error: "ยังไม่ได้ตั้งค่า Blob storage (ดู README ขั้นตอนสร้าง Blob store)" });
  }

  let body;
  if (req.headers["x-body-gzip"]) {
    try { body = await readGzipBody(req); } catch (e) { return res.status(400).json({ error: "อ่านข้อมูล (gzip) ไม่ได้: " + (e && e.message) }); }
  } else {
    body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  }
  if (!body || !body.DATA) return res.status(400).json({ error: "ไม่มีข้อมูลที่จะบันทึก" });

  // SAFETY: never let a blank/empty state overwrite good data. If the incoming payload
  // carries no business data at all, refuse — this is almost always a client that
  // failed to load before saving, and saving it would wipe everything.
  if (looksEmpty(body)) {
    return res.status(409).json({ error: "ข้อมูลว่างเปล่า — ยกเลิกการบันทึกเพื่อป้องกันข้อมูลเดิมหาย (ลองรีเฟรชแล้วโหลดข้อมูลใหม่ก่อนอัพโหลด)" });
  }

  try {
    // MERGE into the current server state instead of overwriting it — old data can't change.
    // If the store holds blobs but none could be read, refuse rather than publish a
    // snapshot that was not built on the real state.
    const cur = await currentBlobData();
    if (cur.fail) return res.status(503).json({ error: "อ่านข้อมูลเดิมจากเซิร์ฟเวอร์ไม่ได้ ยังไม่ได้บันทึก — กรุณาลองใหม่อีกครั้ง" });
    const json = JSON.stringify(mergeState(cur.data || null, body));
    /* 💾 เขียน snapshot + เข้าตู้เซฟตามวัน + หมุนสำรอง + ลบสมุด — ทางเดียวใน lib/snapshot.js
       (เคยคัดลอกไว้ 8 ที่ รวมถึง KEEP = 8 · ตู้เซฟจึงต้องอยู่ที่นี่ ไม่ใช่แค่ใน api/save.js) */
    const io = { put, list, del };
    const blob = await snapPut(io, json, cur);

    res.json({ ok: true, url: blob.url });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message ? e.message : e) });
  }
}
