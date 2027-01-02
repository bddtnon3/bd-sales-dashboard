/* ============================================================================
 * 🤖 AI ตอบแชทของบีดี — จัดข้อมูลสินค้า/ราคา/ของมีไหม ให้ AI ตอบ 1 ข้อความ (ฝั่ง server เท่านั้น)
 *
 * แบบระบบอยู่ฝั่ง Choice (docs/ai-chat/DESIGN.md) · แกนกลาง (ตัวตรวจคำตอบ เวลาทำการ กติกา) = lib/aichat-core.js
 * ไฟล์นี้คือส่วนที่เป็นของบีดีเอง:
 *   - ราคา = ราคาที่ลูกค้าเห็นบนหน้า /pricelist เท่านั้น (ไฟล์หัวเสือ) ⛔ ไม่อ่านไฟล์ BUM / ต้นทุน / ช่อง Remark
 *   - สต็อก = คลังขายของบีดี (ก้อนที่เตรียมให้คู่ค้า) + ร้าน Choice (ก้อนที่ดึงมาแล้ว) จับคู่ด้วยกติกาเดียวกับหน้าสต็อกรวม
 *   - ⛔ ไม่บอกจำนวนสต็อกเป็นตัวเลข · ไม่รู้ ≠ หมด
 *
 * ⚠️ สูตรราคาด้านล่าง **คัดลอกจาก src/pricelist.html คำต่อคำ** (ซึ่งคัดลอกจาก dashboard_template.html อีกที)
 *    test/aichat.test.mjs เทียบข้อความทุกตัวอักษร — แก้สูตรที่หน้า pricelist เมื่อไหร่ ต้องคัดลอกมาที่นี่ด้วย
 * ==========================================================================*/
import { findProducts, fmtNum, stockLine, wantCasesOf, finishTurnData, joinStockBoth } from "./aichat-core.js";

/* >>> สูตรราคา — คัดลอกจาก src/pricelist.html (ห้ามแก้ที่นี่ที่เดียว) */
var PR_MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
function prRoundOf(lab){
  var m=String(lab||"").match(/([A-Za-z]{3})[A-Za-z]*'?\s*(\d{2,4})/);
  if(!m)return null;
  var mo=PR_MON[m[1].toLowerCase()];if(!mo)return null;
  var y=+m[2];if(y<100)y+=2000;
  return {y:y,m:mo};
}
/* ช่วงวันที่จริงของรอบ: วันที่ 25 ของเดือนก่อน → วันที่ 24 ของเดือนที่ตั้งชื่อ
   (โปรโมชั่น on-invoice ของยูนิลีเวอร์ตัดรอบวันที่ 25 ไม่ใช่วันที่ 1) */
function prWindow(lab){
  var r=prRoundOf(lab);if(!r)return null;
  var p=function(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");};
  return {from:p(new Date(r.y,r.m-2,25)),to:p(new Date(r.y,r.m-1,24)),lab:lab};
}
/* ชื่อสินค้าที่โชว์ — ต้องเป็นชื่อเดียวกับที่ใช้ในระบบสั่งของ ไม่ใช่แค่ช่อง "สูตร/สี"
   ไฟล์หัวเสือแยกชื่อเป็น 4 ช่อง ถ้าโชว์แค่ช่องสูตรจะได้คำว่า "สีเขียว" ลอยๆ อ่านไม่รู้เรื่อง
   it.o = ชื่อจากระบบสั่งของ เก็บติดมากับไฟล์ตอนผู้จัดการอัพ (90.6% ของรายการมี)
   ที่เหลือประกอบเอง: แบรนด์ + สูตร + ขนาด
   ⚠️ ต้องเหมือนกับ prCompose/prName ใน dashboard_template.html — เทสต์เทียบสองที่อยู่ */
function prCompose(it){
  if(!it)return "";
  var p=[it.b,it.v||it.n,it.s].filter(Boolean);
  var s=p.join(" ").replace(/\s+/g," ").trim();
  return s||it.n||it.v||"";
}
function prName(code,it){
  var o=(it&&it.o)||"";
  return o?{nm:o,src:"ord"}:{nm:prCompose(it),src:"file"};
}
var PR_F=["ws","rt","tpr","w","ntt","fl","rspN","rspP","rem"];
function prM(it,i){
  var a=(it&&it.m&&it.m[i])||null;if(!a)return null;
  var o={};PR_F.forEach(function(k,j){o[k]=a[j];});
  o.tot=Math.round((o.tpr+o.w)*100)/100;
  return o;
}
/* RSP บางรายการเป็น "ราคายกแพ็ค" ไม่ใช่ราคาชิ้น — โชว์ RSP ตามไฟล์ แต่คูณทุนด้วย Inner Pack
   และต้องดูทีละราคา: มี 31 รายการที่ RSP ปกติเป็นราคาชิ้น แต่ RSP ช่วงโปรเป็นแพ็ค 3 ชิ้น */
function prPackBuy(it,m,promo){
  if(!it||!m||!m.ntt)return 1;
  var rsp=promo?m.rspP:m.rspN;
  if(!rsp)return 1;
  return (it.ip>1&&rsp/m.ntt>2.5)?it.ip:1;
}
function prMargin(it,m,promo){
  if(!it||!m)return null;
  var rsp=promo?m.rspP:m.rspN;
  if(!rsp||!m.ntt)return null;
  var k=prPackBuy(it,m,promo);
  var cost=m.ntt*k;
  var o={rsp:rsp,cost:cost,k:k,baht:rsp-cost,pct:(rsp-cost)/rsp*100};
  /* คูณ Inner Pack แล้วยังสูงกว่าทุนเกิน 2.5 เท่า = เทียบหน่วยไม่ลง ไม่ใช่กำไรจริง
     → ไม่ประกาศตัวเลขกำไรให้ลูกค้า ดีกว่าประกาศผิด */
  if(cost>0&&rsp/cost>2.5)o.unsure=true;
  return o;
}
function prHide(it,m){
  if(!it||!m)return "no-data";
  if(!m.ws||!m.ntt)return "no-price";
  if(/เลิกขาย/.test(it.nt||""))return "stopped";
  var g=prMargin(it,m,false);
  if(g&&g.pct<0)return "loss";
  return "";
}
/* <<< จบสูตรราคาที่คัดลอก */

/* รอบราคาของวันนี้ — ตรรกะเดียวกับ nowIdx() ใน src/pricelist.html แต่รับรอบ/วันที่เข้ามาแทนตัวแปรของหน้า */
export function nowIdxAt(rounds, today) {
  var R = Array.isArray(rounds) ? rounds : [], t = String(today || ""), i;
  for (i = 0; i < R.length; i++) { var w = prWindow(R[i]); if (w && t >= w.from && t <= w.to) return i; }
  var best = -1;
  R.forEach(function (l, k) { var w = prWindow(l); if (w && w.to < t) best = k; });
  return best >= 0 ? best : 0;
}

/* วันที่วันนี้ตามเวลาไทย (YYYY-MM-DD) */
export function todayBkk(nowMs) {
  return new Date((nowMs == null ? Date.now() : nowMs) + 7 * 3600e3).toISOString().slice(0, 10);
}

/* รายการสินค้าที่ลูกค้าเห็นได้ จากก้อนหัวเสือ — ตัวที่หน้า pricelist ซ่อน (prHide) AI ก็ไม่พูดถึง */
export function bdCatalog(hs, today) {
  const items = (hs && hs.items) || {};
  const i = nowIdxAt(hs && hs.rounds, today);
  const out = [];
  for (const code of Object.keys(items)) {
    const it = items[code];
    const m = prM(it, i);
    if (prHide(it, m)) continue;
    out.push({ code: String(code), name: prName(code, it).nm, brand: String(it.b || ""), packSize: it.p > 1 ? +it.p : 0, it, m });
  }
  return out;
}

/* สต็อกต่อรหัสบีดี: own = คลังขายบีดี (ชิ้น) · other = ร้าน Choice (ชิ้น) · null = ไม่รู้
   bdRows = แถวก้อนคู่ค้า (uni_code · pack_size · available_pieces · in_warehouse)
   chRows = แถวสต็อก Choice ที่ดึงมา (code · pack_size · available_pieces · in_zort · bd_code) */
export function bdStockMap(bdRows, chRows) {
  const bdIn = (Array.isArray(bdRows) ? bdRows : []).map((r) => ({
    code: String((r && r.uni_code) || ""), name: String((r && r.name) || ""), pack_size: r && r.pack_size,
    available_pieces: r && r.available_pieces, in_warehouse: r && r.in_warehouse,
  }));
  const chIn = (Array.isArray(chRows) ? chRows : []).map((r) => ({
    code: String((r && r.code) || ""), name: String((r && r.name) || ""), brand: String((r && r.brand) || ""),
    pack_size: r && r.pack_size, available_pieces: r && r.available_pieces, in_zort: r && r.in_zort, bd_code: (r && r.bd_code) || null,
  }));
  const map = new Map();
  for (const row of joinStockBoth(chIn, bdIn, "bd")) {
    if (!row.bd) continue;
    map.set(row.bd.code, { own: row.bd.pcs, other: row.ch ? row.ch.pcs : null });
  }
  return map;
}

const r2 = (n) => Math.round(n * 100) / 100;

/* ข้อมูลรอบนี้ให้ AI — ตัวเลขทุกตัวที่ AI พูดได้มาจากตรงนี้ (ตัวตรวจใน aichat-core กันตัวอื่น) */
export function buildBdTurnData(message, products, stock) {
  const hits = findProducts(message, products);
  const want = Math.max(0, ...wantCasesOf(message));
  const prices = [];
  const lines = [];
  if (hits.length > 1) lines.push(`เจอสินค้าที่อาจหมายถึง ${hits.length} ตัว — ถ้าลูกค้าไม่ได้ระบุชัด ให้ถามว่าตัวไหน`);
  for (const { p } of hits) {
    const it = p.it, m = p.m;
    const l = [`• ${p.name}${p.brand && p.name.indexOf(p.brand) < 0 ? ` (แบรนด์ ${p.brand})` : ""}`];
    const sz = [];
    if (p.packSize > 1) sz.push(`หีบละ ${fmtNum(p.packSize)} ชิ้น`);
    if (it.ip > 1) sz.push(`แพ็คละ ${fmtNum(+it.ip)} ชิ้น`);
    if (sz.length) l.push(`  ขนาดบรรจุ: ${sz.join(" · ")}`);
    l.push(`  ราคาที่ศูนย์เสนอขาย (ราคาเดือนนี้): ชิ้นละ ${fmtNum(m.ntt)} บาท`);
    prices.push(m.ntt);
    const g = prMargin(it, m, false);
    if (m.rspN) {
      l.push(`  ราคาแนะนำขายหน้าร้าน: ${fmtNum(m.rspN)} บาท${g && g.k > 1 ? ` (ราคายกแพ็ค ${g.k} ชิ้น)` : " ต่อชิ้น"}`);
      prices.push(m.rspN);
      if (g && !g.unsure) {
        const pct = +g.pct.toFixed(0);
        l.push(`  ร้านได้กำไร: ${pct}%${g.k === 1 ? ` (${fmtNum(r2(g.baht))} บาทต่อชิ้น)` : ""}`);
        prices.push(pct, r2(g.baht));
      }
    }
    if (m.rspP) {
      const gp = prMargin(it, m, true);
      l.push(`  ราคาแนะนำขายช่วงโปร: ${fmtNum(m.rspP)} บาท${gp && gp.k > 1 ? ` (ราคายกแพ็ค ${gp.k} ชิ้น)` : " ต่อชิ้น"}`);
      prices.push(m.rspP);
    }
    if (/special\s*pack/i.test(it.nt || "")) l.push("  หมายเหตุ: สินค้าแพ็คพิเศษของบริษัท");
    l.push("  ราคาต่อหีบ/ราคารวม: ยังไม่มีในระบบ — ถ้าลูกค้าถาม ให้แอดมินสรุปให้ ห้ามคูณเอง");
    const s = stock && stock.get(p.code);
    l.push(`  ของ: ${stockLine(s ? s.own : null, s ? s.other : null, p.packSize, want)}`);
    lines.push(l.join("\n"));
  }
  return finishTurnData(message, lines, prices, hits.map((h) => h.p.code));
}
