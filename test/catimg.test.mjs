/* 🖼 รูปสินค้าหน้าราคาลูกค้า — lib/catimg.js + ด่านใน api/catimg.js · api/price.js · api/pricelist.js
 * ข้อมูลในเทสเป็นของสมมุติทั้งหมด · รัน: node test/catimg.test.mjs */
import fs from "node:fs";
import { parseCatName, cleanImgMap, cleanSrcMap, listCatImgs, imgMapOf, sameMap } from "../lib/catimg.js";
import * as snap from "../lib/snapshot.js";
let pass = 0, fail = 0;
const t = (name, ok, got) => { if (ok) pass++; else { fail++; console.log("✗ " + name + "  → " + JSON.stringify(got)); } };
const U = (p) => "https://abc123store.public.blob.vercel-storage.com/" + p;

// ① ชื่อไฟล์
t("① อ่านชื่อไฟล์ที่มีส่วนสุ่มต่อท้าย", JSON.stringify(parseCatName("bd-catimg-90000001-1a2b3c4d-Ab12Cd34.jpg")) === '{"code":"90000001","h":"1a2b3c4d"}', parseCatName("bd-catimg-90000001-1a2b3c4d-Ab12Cd34.jpg"));
t("① ชื่อไม่ใช่ของเรา → null", parseCatName("bd-pricehs-1.json") === null && parseCatName("bd-catimg-x-1a2b3c4d.jpg") === null, "");

// ② แผนที่ที่ส่งให้ลูกค้า
const items = { "90000001": {}, "90000002": {} };
const img = cleanImgMap({
  "90000001": U("bd-catimg-90000001-1a2b3c4d-Ab12.jpg"),
  "90000002": "https://evil.example.com/bd-catimg-90000002-1a2b3c4d.jpg",
  "90000003": U("bd-catimg-90000003-1a2b3c4d-Ab12.jpg"),
}, items);
t("② เก็บเฉพาะลิงก์ไฟล์ของเราเอง", img["90000001"] && !img["90000002"], img);
t("② ⛔ รหัสที่ไม่มีในรายการราคา ไม่ถูกส่งออก", !("90000003" in img), img);
t("② ⛔ ลิงก์ไปไฟล์ราคา (ไม่ใช่รูป) ไม่ผ่าน", Object.keys(cleanImgMap({ "90000001": U("bd-pricebum-1.json") }, items)).length === 0, "");
t("② ชื่อที่เก็บตัวพิมพ์ใหญ่/ส่วนสุ่มแปลก ๆ ยังผ่าน (ของเราเอง)", Object.keys(cleanImgMap({ "90000001": "https://AbC123.public.blob.vercel-storage.com/bd-catimg-90000001-1a2b3c4d-x_Y.9.jpg" }, items)).length === 1, "");
t("② ⛔ ลิงก์มี ?query / โดเมนปลอมที่ลงท้ายคล้ายกัน ไม่ผ่าน", Object.keys(cleanImgMap({ "90000001": U("bd-catimg-90000001-1a2b3c4d.jpg?x=1"), "90000002": "https://x.public.blob.vercel-storage.com.evil.com/bd-catimg-90000002-1a2b3c4d.jpg" }, items)).length === 0, "");
t("② ⛔ ลิงก์ไฟล์ข้อมูลหลัก ไม่ผ่าน", Object.keys(cleanImgMap({ "90000001": U("bd-data-1.json") }, items)).length === 0, "");
t("② ของเสีย/ว่าง → {}", JSON.stringify(cleanImgMap(null, items)) === "{}" && JSON.stringify(cleanImgMap({ a: 1 }, null)) === "{}", "");

// ③ รายการลิงก์จาก Choice
const src = cleanSrcMap({ "90000001": "https://cf.example.com/x.jpg", "90000002": "http://x.com/a.jpg", "90000003": "javascript:alert(1)", "<b>": "https://x.com/a.jpg", "90000004": "https://x.com/" + "a".repeat(600) });
t("③ รับเฉพาะ https + รหัสปกติ + ไม่ยาวผิดปกติ", JSON.stringify(Object.keys(src)) === '["90000001"]', src);

// ④ list หลายหน้า + เอารูปล่าสุดของแต่ละรหัส
const pages = [
  { blobs: [{ pathname: "bd-catimg-90000001-aaaaaaaa-x1.jpg", url: U("bd-catimg-90000001-aaaaaaaa-x1.jpg"), uploadedAt: "2026-12-01T00:00:00Z" }], hasMore: true, cursor: "c1" },
  { blobs: [{ pathname: "bd-catimg-90000001-bbbbbbbb-x2.jpg", url: U("bd-catimg-90000001-bbbbbbbb-x2.jpg"), uploadedAt: "2026-12-02T00:00:00Z" },
            { pathname: "bd-catimg-junk.txt", url: U("bd-catimg-junk.txt"), uploadedAt: "2026-12-03T00:00:00Z" }], hasMore: false },
];
let calls = [];
const done = await listCatImgs(async (o) => { calls.push(o); return pages[calls.length - 1]; });
t("④ ใช้ prefix รูปสินค้าเท่านั้น", calls.every((c) => c.prefix === snap.CATIMG_PREFIX) && calls[1].cursor === "c1", calls);
t("④ รูปล่าสุดชนะ", done["90000001"] && done["90000001"].h === "bbbbbbbb" && Object.keys(done).length === 1, done);
let threw = false;
try { await listCatImgs(async () => { throw new Error("down"); }); } catch { threw = true; }
t("④ list พัง → โยน error (ห้ามเดาว่าไม่มีรูป)", threw, threw);
t("④ imgMapOf กรองตามรายการราคา", JSON.stringify(imgMapOf(done, { "90000001": {} })) === JSON.stringify({ "90000001": done["90000001"].url }), "");
t("④ sameMap", sameMap({ a: "1" }, { a: "1" }) && !sameMap({ a: "1" }, { a: "2" }) && !sameMap({}, { a: "1" }) && sameMap({}, undefined), "");
t("④ prefix รูปสินค้า = bd-catimg-", snap.CATIMG_PREFIX === "bd-catimg-", snap.CATIMG_PREFIX);

// ⑤ ด่านในไฟล์ API (อ่านโค้ด ตัดคอมเมนต์ออกก่อน)
const code = (f) => fs.readFileSync(new URL("../api/" + f, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
const ci = code("catimg.js");
const iRole = ci.indexOf('claims.role !== "manager"'), iGet = ci.indexOf('req.method === "GET"');
t("⑤ api/catimg.js ผู้จัดการเท่านั้น (ตรวจก่อนทำอะไร)", iRole > 0 && iRole < iGet, [iRole, iGet]);
const fetches = ci.match(/fetch\s*\(/g) || [];
t("⑤ ⛔ api/catimg.js ยิงออกไปแค่เว็บ Choice (ไม่โหลดตัวรูป)", fetches.length === 2 && (ci.match(/fetch\(root \+ "\/api\//g) || []).length === 2 && /const root = String\(base\)/.test(ci) && /PARTNER_BASE_CHOICE/.test(ci), fetches.length);
t("⑤ ⛔ token ไปใน header เท่านั้น ไม่อยู่ใน URL", /authorization: "Bearer " \+ tok/.test(ci) && !/[?&]token=/.test(ci), "");
t("⑤ เส้นคู่ค้าใช้ไม่ได้ ⇒ ตกไปทางสาธารณะ (ไม่ใช่ตอบว่าไม่มีรูป)", ci.indexOf('"/api/partner/v1/images"') > 0 && ci.indexOf('"/api/partner/v1/images"') < ci.indexOf('"/api/wholesale/catalog?img=1"'), "");
t("⑤ ⛔ api/catimg.js ไม่ลบอะไรเลย", !/\bdel\s*\(/.test(ci) && !/import \{[^}]*\bdel\b/.test(ci), "");
t("⑤ stamp: อ่านใบหัวเสือพลาด = ไม่เขียน", /if \(hs\.fail\) return res\.status\(503\)/.test(ci) && ci.indexOf("hs.fail") < ci.indexOf("PRICEHS_PREFIX + Date.now()"), "");
t("⑤ ⛔ api/catimg.js ไม่แตะ BUM", ci.indexOf("PRICEBUM") < 0, "");
const pr = code("price.js");
t("⑤ api/price.js ฝังรูปเฉพาะใบหัวเสือ", /if \(kind === "hs"\) \{\s*try \{ rec\.img = /.test(pr), "");
const pl = code("pricelist.js");
t("⑤ api/pricelist.js ส่งรูปผ่านตัวกรองเท่านั้น", /img: cleanImgMap\(d\.img, d\.items\)/.test(pl) && pl.indexOf("CATIMG_PREFIX") < 0 && pl.indexOf("listCatImgs") < 0, "");
const html = fs.readFileSync(new URL("../public/pricelist.html", import.meta.url), "utf8");
t("⑤ หน้าราคาลูกค้ายัง fetch ครั้งเดียว", (html.match(/fetch\s*\(/g) || []).length === 1, "");

console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
