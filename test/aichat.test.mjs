/* 🤖 AI ตอบแชทของบีดี — lib/aichat-bd.js · lib/aichat-core.js · api/aichat.js
 * ข้อมูลในเทสเป็นของสมมุติทั้งหมด (รหัส/ชื่อ/ราคาไม่ใช่ของจริง) · วันที่สร้างจากวันนี้
 * รัน: node test/aichat.test.mjs */
import fs from "node:fs";
import crypto from "node:crypto";
import { nowIdxAt, todayBkk, bdCatalog, bdStockMap, buildBdTurnData } from "../lib/aichat-bd.js";
import { verifyReply, officeStatus } from "../lib/aichat-core.js";
import { sign, expiry } from "../lib/auth.js";
import { run } from "../api/aichat.js";
import { PRICEHS_PREFIX, FORPTN_PREFIX } from "../lib/snapshot.js";

let pass = 0, fail = 0;
const t = (name, ok, got) => { if (ok) pass++; else { fail++; console.log("✗ " + name + (got === undefined ? "" : "  → " + JSON.stringify(got).slice(0, 300))); } };
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

/* ① สูตรราคาต้องเป็นชุดเดียวกับหน้า /pricelist ทุกตัวอักษร */
{
  const page = fs.readFileSync("src/pricelist.html", "utf8");
  const a = page.indexOf("var PR_MON="), b = page.indexOf("/* ======================= จบส่วนที่คัดลอก");
  const lib = fs.readFileSync("lib/aichat-bd.js", "utf8");
  const la = lib.indexOf("var PR_MON="), lb = lib.indexOf("/* <<< จบสูตรราคาที่คัดลอก");
  t("① หาบล็อกสูตรราคาเจอทั้งสองไฟล์", a > 0 && b > a && la > 0 && lb > la);
  t("① ⛔ สูตรราคาใน lib/aichat-bd.js ต้องตรงกับ src/pricelist.html ทุกตัวอักษร", page.slice(a, b) === lib.slice(la, lb));
}

/* ② แกนกลางเป็นไฟล์สร้างจาก Choice — ห้ามแก้มือ · ไม่มีของที่ห้ามหลุด */
{
  const core = fs.readFileSync("lib/aichat-core.js", "utf8");
  const lines = core.split("\n");
  const md5 = (lines[1].match(/md5 ของเนื้อไฟล์: ([0-9a-f]{32})/) || [])[1];
  const body = lines.slice(3).join("\n");
  t("② lib/aichat-core.js ไม่ถูกแก้ด้วยมือ (md5 ตรงกับหัวไฟล์)", md5 && crypto.createHash("md5").update(body).digest("hex") === md5);
  t("② ⛔ แกนกลางไม่มีรหัส 8 หลัก / ต้นทุน / BUM", !/\b\d{8}\b/.test(body) && !/ต้นทุน|buyPrice|BUM/.test(body));
}

/* วันที่จากวันนี้: รอบราคา = วันที่ 25 เดือนก่อน → 24 ของเดือนที่ตั้งชื่อ */
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const today = todayBkk();
const lab = (y, m) => { while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return MON[m - 1] + "'" + String(y).slice(2); };
const [ty, tm, td] = today.split("-").map(Number);
const curM = td >= 25 ? tm + 1 : tm;
const ROUNDS = [lab(ty, curM - 1), lab(ty, curM), lab(ty, curM + 1)];

/* ③ รอบราคาวันนี้ */
t("③ วันนี้อยู่รอบกลาง", nowIdxAt(ROUNDS, today) === 1, nowIdxAt(ROUNDS, today));
t("③ ทุกรอบเป็นอนาคต → รอบแรก", nowIdxAt([lab(ty, curM + 2), lab(ty, curM + 3)], today) === 0);
t("③ ทุกรอบจบแล้ว → รอบล่าสุดที่จบ", nowIdxAt([lab(ty, curM - 3), lab(ty, curM - 2)], today) === 1);

/* ก้อนหัวเสือสมมุติ · m = [ws, rt, tpr, w, ntt, fl, rspN, rspP, rem] ต่อรอบ */
const M = (ntt, rspN, rspP) => [ntt * 1.2, 0, 0, 0, ntt, 0, rspN, rspP, "Rebate CCN TPR ภายใน"];
const HS = {
  rounds: ROUNDS,
  items: {
    "90000001": { o: "ผงซักฟอกทดสอบ สูตรเข้มข้น 900ก.", b: "ทดสอบ", p: 12, ip: 1, m: [M(80, 99, 0), M(85.5, 105, 95), M(90, 110, 0)] },
    "90000002": { n: "TEST SOAP", v: "สบู่ทดสอบ", b: "ทดสอบ", s: "65ก.", p: 48, ip: 4, m: [null, M(10, 50, 0), null] },
    "90000003": { o: "น้ำยาทดสอบ เลิกแล้ว", b: "ทดสอบ", p: 6, nt: "เลิกขาย", m: [null, M(50, 70, 0), null] },
    "90000004": { o: "แชมพูทดสอบ ขาดทุน", b: "ทดสอบ", p: 6, m: [null, M(120, 100, 0), null] },
    "90000005": { o: "ครีมทดสอบ ไม่มีราคา", b: "ทดสอบ", p: 6, m: [null, [0, 0, 0, 0, 0, 0, 0, 0, ""], null] },
  },
};

/* ④ รายการที่ AI พูดถึงได้ = รายการที่หน้า /pricelist โชว์ */
const P = bdCatalog(HS, today);
{
  const codes = P.map((p) => p.code).sort();
  t("④ ตัวที่หน้าราคาซ่อน (เลิกขาย · ขาดทุน · ไม่มีราคา) AI ไม่เห็น", JSON.stringify(codes) === JSON.stringify(["90000001", "90000002"]), codes);
  const a = P.find((p) => p.code === "90000001");
  t("④ ใช้ราคารอบของวันนี้", a.m.ntt === 85.5, a.m);
  t("④ ชื่อจากระบบสั่งของ (o) · หีบละ 12", a.name === "ผงซักฟอกทดสอบ สูตรเข้มข้น 900ก." && a.packSize === 12);
  const b = P.find((p) => p.code === "90000002");
  t("④ ไม่มี o = ประกอบจาก แบรนด์ + สูตร + ขนาด", b.name === "ทดสอบ สบู่ทดสอบ 65ก.", b.name);
  t("④ ก้อนว่าง/เสีย = ไม่มีรายการ (ไม่พัง)", bdCatalog(null, today).length === 0 && bdCatalog({ items: {} }, today).length === 0);
}

/* ⑤ สต็อกสองฝั่ง — กติกาเดียวกับหน้าสต็อกรวม */
{
  const bd = [
    { uni_code: "90000001", name: "x", pack_size: 12, available_pieces: 240, in_warehouse: true },
    { uni_code: "90000002", name: "y", pack_size: 48, available_pieces: 0, in_warehouse: true },
    { uni_code: "90000009", name: "z", pack_size: 6, available_pieces: null, in_warehouse: true },
  ];
  const ch = [
    { code: "C-77", name: "y", pack_size: 48, available_pieces: 96, in_zort: true, bd_code: "90000002" },
    { code: "90000001", name: "x", pack_size: 12, available_pieces: 5, in_zort: true, bd_code: null },
  ];
  const s = bdStockMap(bd, ch);
  t("⑤ รหัสเดียวกัน = คู่กัน", s.get("90000001").own === 240 && s.get("90000001").other === 5, s.get("90000001"));
  t("⑤ คู่ที่ยืนยันด้วย bd_code", s.get("90000002").own === 0 && s.get("90000002").other === 96, s.get("90000002"));
  t("⑤ ไม่รู้จำนวน = null (ไม่ใช่ 0)", s.get("90000009").own === null && s.get("90000009").other === null, s.get("90000009"));
}

/* ⑥ ข้อมูลรอบนี้ + ตัวตรวจคำตอบ */
{
  const stock = bdStockMap([{ uni_code: "90000001", pack_size: 12, available_pieces: 240, in_warehouse: true }], []);
  const d = buildBdTurnData("ผงซักฟอกทดสอบ 900 ราคาเท่าไร เอา 3 หีบ", P, stock);
  t("⑥ เจอสินค้าถูกตัว", JSON.stringify(d.codes) === JSON.stringify(["90000001"]), d.codes);
  t("⑥ ราคาชิ้นตามหน้า /pricelist", d.dataText.includes("ชิ้นละ 85.5 บาท") && d.allowedPrices.includes(85.5), d.dataText);
  t("⑥ ราคาแนะนำขาย + ช่วงโปร", d.dataText.includes("ราคาแนะนำขายหน้าร้าน: 105 บาท") && d.dataText.includes("ช่วงโปร: 95 บาท"));
  t("⑥ ⛔ ไม่มีช่อง Remark ภายใน", !/Rebate|CCN|TPR|ภายใน/.test(d.dataText));
  t("⑥ ⛔ ไม่บอกจำนวนสต็อกเป็นตัวเลข", !/240/.test(d.dataText) && d.dataText.includes("ของ: มีของ"));
  const v = (reply) => verifyReply({ reply, allowedPrices: d.allowedPrices, allowedNumbers: d.allowedNumbers, contextText: d.dataText });
  t("⑥ ตอบตามข้อมูล = ผ่าน", v("ชิ้นละ 85.5 บาทค่ะ หีบละ 12 ชิ้น ราคาแนะนำขาย 105 บาทค่ะ").ok);
  t("⑥ ⛔ AI คูณราคาต่อหีบเอง = ไม่ผ่าน", !v("หีบละ 1,026 บาทค่ะ").ok);
  t("⑥ ⛔ ลดราคาเอง = ไม่ผ่าน", !v("ลดเหลือชิ้นละ 80 บาทได้ค่ะ").ok);
  t("⑥ เจอหลายตัว = บอก AI ให้ถามลูกค้าว่าตัวไหน", buildBdTurnData("มีของทดสอบอะไรบ้าง", P, new Map()).dataText.startsWith("เจอสินค้าที่อาจหมายถึง 2 ตัว"));
  const none = buildBdTurnData("ผงซักฟอกทดสอบ 900", P, new Map());
  t("⑥ สต็อกโหลดไม่ได้ = ไม่ทราบ (ไม่ใช่หมด)", none.dataText.includes("ไม่ทราบ") && !none.dataText.includes("ของ: หมด"));
  const other = buildBdTurnData("สบู่ทดสอบ 65", P, bdStockMap([{ uni_code: "90000002", pack_size: 48, available_pieces: 0, in_warehouse: true }],
    [{ code: "C-77", pack_size: 48, available_pieces: 96, in_zort: true, bd_code: "90000002" }]));
  t("⑥ บีดีหมดแต่ Choice มี = ให้แอดมินเช็ควันส่ง", other.dataText.includes("ให้แอดมินเช็ควันส่ง"), other.dataText);
  t("⑥ ราคายกแพ็ค บอกว่าเป็นราคาแพ็ค", other.dataText.includes("ราคายกแพ็ค 4 ชิ้น"), other.dataText);
}

/* ⑦ เส้นทาง api/aichat.js */
{
  const res = () => { const r = { code: 0, body: null, h: {} }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; if (!r.code) r.code = 200; return r; }; r.setHeader = (k, v) => { r.h[k] = v; }; return r; };
  const tok = (u, role) => sign({ u, role, exp: expiry() });
  const asked = [];
  const blob = (prefix, data) => ({ prefix, url: "https://x.example/" + prefix + "1.json", data });
  const store = [blob(PRICEHS_PREFIX, HS), blob(FORPTN_PREFIX, { rows: [{ uni_code: "90000001", pack_size: 12, available_pieces: 240, in_warehouse: true }], display_rows: [{ cost_per_case_baht: 999 }] })];
  const io = {
    test: true,
    list: async ({ prefix }) => { asked.push(prefix); return { blobs: store.filter((b) => b.prefix === prefix).map((b) => ({ url: b.url, uploadedAt: new Date().toISOString() })) }; },
    fetch: async (url) => { const b = store.find((x) => x.url === url); return { ok: !!b, json: async () => b && b.data }; },
    model: () => ({ fn: null, last: { usage: null, error: "" } }),
    now: () => Date.now(),
  };
  const call = async (method, token, body) => { const r = res(); await run({ method, headers: token ? { authorization: "Bearer " + token } : {}, body }, r, io); return r; };
  t("⑦ GET = 405", (await call("GET", tok("manager", "manager"), {})).code === 405);
  t("⑦ ⛔ ไม่ล็อกอิน = 401", (await call("POST", "", { message: "x" })).code === 401);
  t("⑦ ⛔ แอดมิน (admin1) = 401 — เจ้าของเท่านั้น", (await call("POST", tok("admin1", "manager"), { message: "x" })).code === 401);
  t("⑦ ⛔ role อื่น = 401", (await call("POST", tok("manager", "sales"), { message: "x" })).code === 401);
  t("⑦ ข้อความว่าง = 400", (await call("POST", tok("manager", "manager"), { message: " " })).code === 400);
  const ok = await call("POST", tok("manager", "manager"), { message: "ผงซักฟอกทดสอบ 900 ลังละเท่าไร" });
  t("⑦ เจ้าของ = 200 · ไม่มีสมอง = ข้อความรับเรื่อง + ส่งต่อแอดมิน", ok.code === 200 && ok.body.source === "no-model" && ok.body.handoff, ok.body);
  t("⑦ เจอสินค้า · สต็อกบีดีโหลดได้ · Choice ไม่มีก้อน = แจ้ง", ok.body.matched.length === 1 && ok.body.health.stockBd && !ok.body.health.stockChoice, ok.body.health);
  t("⑦ ⛔ ไม่ส่งต้นทุนจาก display_rows ออกไป", !JSON.stringify(ok.body).includes("999"));
  t("⑦ ⛔ อ่านแค่ 3 ก้อนที่อนุญาต (ไม่แตะ BUM / bd-data)", asked.every((p) => p === PRICEHS_PREFIX || p === FORPTN_PREFIX || /^bd-ptn-stock-$/.test(p)), [...new Set(asked)]);
  const bad = { ...io, fetch: async () => ({ ok: false, json: async () => null }) };
  const rb = res(); await run({ method: "POST", headers: { authorization: "Bearer " + tok("manager", "manager") }, body: { message: "ผงซักฟอกทดสอบ" } }, rb, bad);
  t("⑦ ก้อนอ่านไม่ได้ = ยังตอบ (รับเรื่อง) + บอกเจ้าของว่าโหลดไม่ได้", rb.code === 200 && rb.body.health.catalog === 0 && !rb.body.health.stockBd && rb.body.handoff, rb.body.health);
  const night = await call("POST", tok("manager", "manager"), { message: "ขอคุยกับแอดมิน", at: "after" });
  t("⑦ จำลองนอกเวลา", night.body.office.simulated && !night.body.office.open && night.body.reply.includes(night.body.office.nextOpenText), night.body.office);
  t("⑦ เวลาทำการคิดจากแกนกลางเดียวกับ Choice", typeof officeStatus(Date.now()).open === "boolean");
}

/* ⑧ ซอร์ส api/aichat.js: อ่านอย่างเดียว · ไม่แตะก้อนต้องห้าม (ตัดคอมเมนต์ก่อนตรวจ) */
{
  const src = stripComments(fs.readFileSync("api/aichat.js", "utf8"));
  t("⑧ ⛔ ไม่มี put/del (ไม่เขียน blob)", !/\bput\s*\(|\bdel\s*\(|\bput\b\s*[,}]|\bdel\b\s*[,}]/.test(src));
  t("⑧ ⛔ ไม่ import ไฟล์ BUM / ก้อนหลัก / display_rows", !/PRICEBUM|DATA_PREFIX|bd-data|display_rows|newestReal/.test(src));
}

console.log(`\n${fail ? "❌" : "✅"} aichat: ผ่าน ${pass} · ไม่ผ่าน ${fail}`);
process.exit(fail ? 1 : 0);
