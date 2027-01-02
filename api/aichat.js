import { list } from "@vercel/blob";
import { PRICEHS_PREFIX, FORPTN_PREFIX, newestUnder } from "../lib/snapshot.js";
import { pullRead } from "./ptnpull.js";
import { verify, bearer } from "../lib/auth.js";
import { answerTurn, claudeModel, AI_CHAT_MODEL, bkk } from "../lib/aichat-core.js";
import { bdCatalog, bdStockMap, buildBdTurnData, todayBkk } from "../lib/aichat-bd.js";

/* ============================================================================
 * 🤖 หน้าทดลอง AI ตอบแชทของบีดี — POST เท่านั้น · เฉพาะเจ้าของ (role manager + id manager)
 *
 * เจ้าของพิมพ์แบบลูกค้า → เห็นคำตอบที่ AI จะส่ง + ข้อมูลที่ระบบหาให้ + ร่างที่ถูกกันไว้
 * ⛔ ไม่ส่งข้อความหาลูกค้าจริง · ไม่เขียน blob ใด ๆ (ไม่มี put/del ในไฟล์นี้)
 * ⛔ อ่านได้ 3 ก้อนเท่านั้น:
 *    - ราคาหัวเสือ `PRICEHS_PREFIX` (ก้อนเดียวกับหน้า /pricelist ที่ลูกค้าเห็น) ⛔ ไม่อ่านไฟล์ BUM
 *    - สต็อกคลังขายบีดี `FORPTN_PREFIX` (หยิบแค่แถว rows ⛔ ไม่อ่าน display_rows ที่มีต้นทุน)
 *    - สต็อกร้าน Choice ที่ดึงมาแล้ว (`pullRead(io, "stock")`)
 *    ⛔ ไม่แตะก้อนข้อมูลหลัก bd-data-* เลย
 * ⛔ กุญแจ AI ของบีดีเอง (ANTHROPIC_API_KEY ใน Vercel ของบีดี) คนละตัวกับของ Choice — แชทลูกค้าไม่ข้ามบริษัท
 *    ไม่มีกุญแจ = ยังทดลองส่วนหาข้อมูลได้ (คำตอบเป็นข้อความรับเรื่อง)
 * แกนกลาง (ตัวตรวจคำตอบ เวลาทำการ กติกา) = lib/aichat-core.js (สร้างจากโค้ดฝั่ง Choice ห้ามแก้มือ)
 * ==========================================================================*/

/* น้ำเสียงร้านบีดี (ค่าเริ่มต้น จนกว่าจะได้ตัวอย่างแชทจริงจาก Cowork) */
export const BD_VOICE = { shopName: "บีดี ดิสทริบิวชั่น", polite: "ค่ะ", emoji: false };

export function isOwner(req) {
  const claims = verify(String(bearer(req) || ""));
  const uid = String((claims && (claims.u || claims.user || claims.sub || claims.code)) || "").trim().toLowerCase();
  return !!(claims && claims.role === "manager" && uid === "manager");
}

export default function handler(req, res) {
  return run(req, res, { list, fetch, model: () => claudeModel(), now: () => Date.now() });
}

export async function run(req, res, io) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "method not allowed" });
  if (!isOwner(req)) return res.status(401).json({ ok: false, error: "บัญชีนี้เปิดส่วนนี้ไม่ได้" });
  if (!process.env.BLOB_READ_WRITE_TOKEN && !io.test) return res.status(501).json({ ok: false, error: "not_configured", need: "BLOB_READ_WRITE_TOKEN" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const message = String((body && body.message) || "").slice(0, 1000).trim();
  if (!message) return res.status(400).json({ ok: false, error: "พิมพ์ข้อความก่อน" });

  /* จำลองนอกเวลา = 2 ทุ่มของวันนี้ (เวลาไทย) */
  let nowMs = io.now();
  const simulated = !!(body && body.at === "after");
  if (simulated) {
    const d = bkk(nowMs).ymd;
    nowMs = Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), 20 - 7, 0);
  }

  /* ⛔ โหลดไม่ได้ = บอกเจ้าของ และ AI ถือว่า "ไม่ทราบ" (ไม่ใช่ไม่มีของ / ไม่มีสินค้า) */
  let products = [], catalogOk = false;
  try {
    const hs = await newestUnder(PRICEHS_PREFIX, io.list, io.fetch);
    if (!hs.fail && hs.data) { products = bdCatalog(hs.data, todayBkk(nowMs)); catalogOk = products.length > 0; }
  } catch { catalogOk = false; }
  let bdRows = [], bdOk = false, chRows = [], chOk = false, chAt = null;
  try {
    const cur = await newestUnder(FORPTN_PREFIX, io.list, io.fetch);
    if (!cur.fail && cur.data && Array.isArray(cur.data.rows)) { bdRows = cur.data.rows; bdOk = bdRows.length > 0; }
  } catch { bdOk = false; }
  try {
    const ch = await pullRead(io, "stock");
    const rows = ch && !ch.fail && ch.data && ch.data.body && ch.data.body.rows;
    if (Array.isArray(rows)) { chRows = rows; chOk = rows.length > 0; chAt = ch.data.at || null; }
  } catch { chOk = false; }
  /* สต็อกบีดีโหลดไม่ได้ = ไม่ทำแผนที่เลย ⇒ ทุกตัว "ไม่ทราบ" */
  const stock = bdOk ? bdStockMap(bdRows, chOk ? chRows : []) : new Map();

  const m = io.model();
  const t0 = Date.now();
  const data = buildBdTurnData(message, products, stock);
  const r = await answerTurn({ message, nowMs, voice: BD_VOICE, data, model: m.fn });
  const byCode = new Map(products.map((p) => [p.code, p]));
  return res.status(200).json({
    ok: true,
    reply: r.reply, bubbles: r.bubbles, handoff: r.handoff, reason: r.reason, source: r.source,
    problems: r.problems, draft: r.draft,
    office: { open: r.office.open, nextOpenText: r.office.nextOpenText, text: r.officeText, simulated },
    matched: r.codes.map((c) => ({ code: c, name: (byCode.get(c) || {}).name || c })),
    dataText: r.dataText,
    health: {
      catalog: catalogOk ? products.length : 0, stockBd: bdOk, stockChoice: chOk, stockChoiceAt: chAt,
      model: m.fn ? AI_CHAT_MODEL : "", modelError: m.last.error, usage: m.last.usage, ms: Date.now() - t0,
    },
  });
}
