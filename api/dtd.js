import { put, list, del } from "@vercel/blob";
import { verify, bearer } from "../lib/auth.js";
import { newestReal, looksEmpty, jrnSnap, jrnDiff, jrnWrite, jrnPrune } from "../lib/snapshot.js";

/* ============================================================================
 * 💸 DT Discount — โปรโมชั่นที่ "ศูนย์ตั้งเอง" ตอนสิ้นเดือน
 * หัวหน้าเซลล์ (role "sup") และผู้จัดการ/แอดมิน เขียนได้ "ทีละใบเดียว"
 *
 * เจ้าของสั่ง 30 พ.ย. 69: *"ต่อจากนี้เวลาสินค้าหมดโปรโมชั่นเดือนนั้น ๆ แล้วสินค้าที่เป็น
 * ของแถมอยู่ในคลัง free จะไม่สามารถแถมไปตามระบบได้ จึงเป็นหน้าที่ของศูนย์ทุกสิ้นเดือน
 * ต้องมานั่งใส่โปรโมชั่น … sup ค่อนข้างจะงงและ low tech ผมเลยจะให้ลองทำเป็นระบบในเวป
 * ให้กรอกง่าย ๆ แล้วให้คุณคำนวณเป็นไฟล์ไปอัพ"*
 *
 *   act:"save" -> DTD.items[id]    เขียนทับใบเดียว + ล้าง tombstone ของใบนั้น
 *   act:"del"  -> DTD.del[id]      tombstone (ลบเฉพาะผู้จัดการ)
 *
 * ⚠️ sup ไม่ใช่ manager จึงส่ง state ทั้งก้อนไม่ได้เลย (api/save.js รับแต่ manager)
 *    ทุกการเขียนของเขาต้องผ่านที่นี่ และแตะได้แค่ DTD.items[id] คีย์เดียวต่อครั้ง
 * ⚠️ ใบที่ส่งมาถูก "ประกอบใหม่ทั้งใบ" จากช่องที่ระบบรู้จักเท่านั้น (เหมือน api/promo.js)
 *    ของแปลกปลอมที่แอบใส่มาจึงเข้าไปอยู่ใน state ไม่ได้
 * ⚠️ **ไฟล์ที่ส่ง dcode ไม่ได้เก็บที่นี่** — หนึ่งใบกาง (ร้าน × ขั้น) ได้เป็นหมื่นแถว
 *    หน้าเว็บสร้างไฟล์สด ๆ จากสต็อกและรายชื่อร้านล่าสุดทุกครั้ง
 * ⚠️ `by`/`byName` เอาจาก claims ที่ตรวจแล้ว ไม่ใช่จาก body (หลักเดียวกับ api/renew.js)
 * ⚠️ เดินตาม lib/snapshot.js เหมือน save/request/plan/promo/spord:
 *    อ่าน snapshot จริงล่าสุด อ่านไม่ได้เลย = ตอบ 503 แล้ว **ไม่เขียนอะไรทั้งนั้น**
 *    ห้ามมี branch "ถอยไปใช้ seed" บนทางเขียน
 * ⚠️ รายละเอียดกฎทั้งหมดที่วัดจากมาโคร/คู่มือจริง → tools/dtdiscount/NOTES.md
 * ==========================================================================*/

const S = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, max);
const ID = (v) => (/^[A-Za-z0-9_-]{1,40}$/.test(String(v || "")) ? String(v) : "");
const YM = (v) => (/^\d{4}-\d{2}$/.test(String(v || "")) ? String(v) : "");
const YMD = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : "");
const N = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(/[, %฿]/g, "")); return isFinite(n) ? n : 0; };
const CODE = (v) => (/^[A-Za-z0-9][A-Za-z0-9._-]{0,29}$/.test(String(v || "")) ? String(v) : "");
const STEPMAX = 30;             // เท่ากับ DT_STEPMAX ในหน้าเว็บ — ต้องเท่ากันทั้งสองฝั่ง
const LIST = (v, n, max) => (Array.isArray(v) ? v : []).slice(0, n).map((x) => S(x, max)).filter(Boolean);

function clean(src, old, who, uid) {
  const o = src && typeof src === "object" ? src : {};
  const now = Date.now();
  const sel = (o.sel && typeof o.sel === "object") ? o.sel : {};
  const gt = String(o.gt) === "P" ? "P" : "F";
  return {
    nm: S(o.nm, 120),
    m: YM(o.m),
    buy: CODE(o.buy),
    bt: String(o.bt) === "Q" ? "Q" : "A",
    min: Math.max(0, Math.min(99999999, N(o.min))),
    minU: String(o.minU) === "cs" ? "cs" : "pc",
    gt,
    gv: Math.max(0, Math.min(99999, N(o.gv))),
    gvU: String(o.gvU) === "cs" ? "cs" : "pc",
    gc: CODE(o.gc),
    // ส่วนลด % ไม่กางขั้นบันได (เปอร์เซ็นต์คูณกันไม่ได้) — มาโครเขียนกฎนี้ไว้เอง
    steps: gt === "F" ? Math.max(1, Math.min(STEPMAX, Math.round(N(o.steps) || 1))) : 1,
    fe: String(o.fe) === "Y" ? "Y" : "N",
    d1: YMD(o.d1), d2: YMD(o.d2),
    dc: S(o.dc, 40),
    ver: String(o.ver) === "V1" ? "V1" : "V2",
    sel: {
      ty: LIST(sel.ty, 40, 80),
      // 🏷 ประเภทย่อย (Outlet Subtype Name) — ชั้นที่ประเภทใหญ่รวมไว้ (M&P เล็ก/กลาง/ใหญ่)
      //    เจ้าของขอเมื่อ 4 ธ.ค. 69 · เป็นฟิลด์ที่ "เติมเข้ามา" เท่านั้น: ใบเก่าที่ไม่มีช่องนี้
      //    อ่านกลับได้เป็น [] = ไม่กรองชั้นย่อย = พฤติกรรมเดิมเป๊ะ ไม่มีใบไหนเปลี่ยนความหมาย
      sub: LIST(sel.sub, 40, 80),
      ln: LIST(sel.ln, 40, 20),
      man: LIST(sel.man, 5000, 20),
      ex: LIST(sel.ex, 5000, 20),
    },
    by: (old && old.by) || uid, byName: who,
    at: (old && old.at) || now, up: now,
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method not allowed" });
  const claims = verify(bearer(req));
  if (!claims) return res.status(401).json({ error: "unauthorized" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(500).json({ error: "ยังไม่ได้ตั้งค่า Blob storage" });

  const role = claims.role || "";
  if (role !== "manager" && role !== "sup")
    return res.status(403).json({ error: "บัญชีนี้แก้ส่วนนี้ไม่ได้" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body) return res.status(400).json({ error: "ไม่มีข้อมูลที่จะบันทึก" });

  const act = String(body.act || "");
  if (["save", "del"].indexOf(act) < 0) return res.status(400).json({ error: "คำสั่งไม่ถูกต้อง" });
  const id = ID(body.id);
  if (!id) return res.status(400).json({ error: "ไม่ได้ระบุรหัสโปร" });
  // ลบทิ้งทั้งใบเป็นงานของผู้จัดการ — หัวหน้าเซลล์กรอก/แก้ได้ (กฎเดียวกับ api/promo.js)
  if (act === "del" && role !== "manager")
    return res.status(403).json({ error: "ลบได้เฉพาะผู้จัดการ" });

  const who = S(claims.name, 60);
  const uid = S(claims.u || claims.user || claims.sub || claims.code || role, 40);

  try {
    const cur = await newestReal(list, fetch);
    if (cur.fail) return res.status(503).json({ error: "อ่านข้อมูลล่าสุดจากเซิร์ฟเวอร์ไม่ได้ ยังไม่ได้บันทึก — กรุณาลองใหม่อีกครั้ง" });
    if (cur.first || !cur.data) return res.status(409).json({ error: "ยังไม่มีข้อมูลในระบบ" });
    const data = cur.data;

    const D = data.DTD || (data.DTD = {});
    /* 📒 ถ่ายรูปไว้ก่อนแก้ — ตอนท้ายเทียบว่าคีย์ไหนเปลี่ยน แล้วลงสมุดก่อนเขียน snapshot
       เหตุผล: lib/snapshot.js หมวด JOURNAL (เขียนทับทั้งก้อนโดยไม่ merge = ข้อมูลหาย) */
    const JF = ["items", "del"];
    const jb = jrnSnap(D, JF);
    if (!D.items) D.items = {};
    if (!D.del) D.del = {};

    if (act === "save") {
      const it = clean(body.item, D.items[id] || null, who, uid);
      if (!it.nm) return res.status(400).json({ error: "ยังไม่ได้ใส่ชื่อโปร" });
      if (!it.m) return res.status(400).json({ error: "ยังไม่ได้เลือกเดือนของโปร" });
      if ((it.d1 && !it.d2) || (it.d2 && !it.d1) || (it.d1 && it.d2 && it.d1 > it.d2))
        return res.status(400).json({ error: "ช่วงวันที่ไม่ถูกต้อง" });
      if (it.gt === "F" && !it.gc) return res.status(400).json({ error: "ยังไม่ได้เลือกรหัสของแถม" });
      // dcode ไม่รองรับ "ครบ xx ชิ้น + รวมยอดทั้งบิล" — กันไว้ที่เซิร์ฟเวอร์ด้วย ไม่ใช่แค่หน้าจอ
      if (it.bt === "Q" && !it.buy)
        return res.status(400).json({ error: "dcode ไม่รองรับเงื่อนไข “ครบ xx ชิ้น + รวมยอดทั้งบิล”" });
      D.items[id] = it;
      delete D.del[id];
    } else {
      delete D.items[id];
      D.del[id] = Date.now();
    }
    D.up = Date.now();

    if (looksEmpty(data)) return res.status(409).json({ error: "ข้อมูลว่างเปล่า — ยกเลิกการบันทึกเพื่อป้องกันข้อมูลเดิมหาย" });

    /* 📒 ลงสมุดก่อน แล้วค่อยเขียน snapshot — สมุดคือของจริงที่ทับกันไม่ได้
       ⚠️ สมุดเขียนไม่สำเร็จ = ตอบ error แล้วไม่เขียนอะไรต่อ ห้ามเงียบ */
    const jrn = jrnDiff("DTD", D, JF, jb);
    try { await jrnWrite(put, jrn, who); }
    catch (e) { return res.status(500).json({ error: "บันทึกไม่สำเร็จ ยังไม่ได้เขียนอะไรเลย — ลองกดใหม่อีกครั้ง" }); }

    const blob = await put("bd-data-" + Date.now() + ".json", JSON.stringify(data), {
      access: "public", contentType: "application/json", addRandomSuffix: true,
    });
    try {
      const KEEP = 8;
      const { blobs } = await list({ prefix: "bd-data-" });
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      for (const b of blobs.slice(KEEP)) await del(b.url);
    } catch { /* best-effort cleanup */ }
    /* ลบสมุดได้เฉพาะรายการที่ snapshot นี้ดูดเข้าไปแล้ว — ที่มาทีหลังต้องอยู่ต่อ */
    try { await jrnPrune(list, del, cur.jrnAt || 0); } catch { /* ไว้คราวหน้า */ }

    return res.status(200).json({ ok: true, url: blob.url, id });
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
}
