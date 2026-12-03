/* 📋 ไฟล์ที่สองของสต็อก — Inventory Summary Listing (ที่ macro Convert Stock เคยเอามารวมให้)
   เจ้าของส่ง Macro Convert Stock V.8.1 มา 3 ธ.ค. 69:
   *"จริง ๆ สตอคเราต้องใช้ macro เพื่อรวมสองไฟล์ด้วย ช่วยลองอ่านวิธีการใช้งาน
     แล้วออกแบบการดูสต็อคในเวปใหม่หน่อย"*

   สิ่งที่ต้องพิสูจน์:
     • ✅ คงเหลือล่าสุด = คงเหลือปัจจุบัน + ของที่กำลังขนส่ง — นับเป็นชิ้นแล้วหารกลับด้วยขนาดลัง
       ของรหัสนั้นเอง · ขนาดลังไม่รู้ = บวกดิบ ๆ แล้วติดดาว ห้ามเดาเป็น 1
     • 🔑 ตัวเลขนี้ **ทำได้จากไฟล์สต็อกไฟล์เดียว** — ศูนย์ไม่ต้องรัน macro เพื่อดูมันอีกแล้ว
     • 📏 ขนาดบรรจุมาจากไฟล์นี้ (ไฟล์สต็อก dcode ไม่มีช่องนี้เลย)
     • 🏷 ขึ้นบนแอป / 🪧 สื่อหน้าร้าน (POSM) — สองอย่างที่มีเฉพาะไฟล์นี้
     • 🛟 ไฟล์นี้ **ไม่แตะจำนวนหรือมูลค่าเลย** และอัพไฟล์สต็อกทับต้องไม่ลบไฟล์นี้ทิ้ง
     • 🛟 หัวตารางหาย = ฟ้องแล้วไม่เก็บอะไร · ไฟล์ผิดประเภท = บอกเหตุที่ถูก
     • 🛟 ปุ่มอัพรวมแยกสองไฟล์นี้ออกจากกันได้ และไม่ชนกับไฟล์ PSI (ซึ่งมี Stock Type เหมือนกัน)
   ⛔ รหัส/ชื่อ/ตัวเลขในเทสต์สมมติขึ้นเอง — รีโปเป็นสาธารณะ ห้าม commit สต็อกจริงของศูนย์
   ไฟล์จริงตรวจเพิ่มได้ด้วย  ISL_FILE=/path/Inventory_Summary_Listing.xlsx node test/browser/stockisl.test.cjs
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core xlsx */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const XLSX=require('xlsx');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();

/* ---- หัวตารางของจริงจากไฟล์ Inventory Summary Listing (34 คอลัมน์ · เรียงตามไฟล์) ---- */
const IH=['Region','Area','Distributor Code','Distributor Name','Site Code','Site Name',
 'Warehouse Code','Warehouse Description','BU','Category','Market','Brand','Base Pack',
 'Product Code','Product Description','Conversion Factor',
 'Quantity On Hand (CS)','Quantity On Hand (SH)','Quantity On Hand (Pcs)',
 'Quantity Available (CS)','Quantity Available (SH)','Quantity Available (Pcs)',
 'Quantity Allocated (CS)','Quantity Allocated (SH)','Quantity Allocated (Pcs)',
 'QTY PSI In Transit (CS)','QTY PSI In Transit (SH)','QTY PSI In Transit (Pcs)',
 'MAP Price/CS','Stock Value on Qty Available','Product Type','Stock Type',
 'Product Status','Mapp / Un-mapp'];
const IC={bu:8,cat:9,br:11,bp:12,code:13,nm:14,cf:15,oh:16,av:19,al:22,it:25,map:28,val:29,
          pty:30,sty:31,pst:32,mp:33};
function iRow(o){
  const r=new Array(34).fill(0);
  r[0]='BKK & Vicinity';r[1]='Nonthaburi';r[2]='15389839';r[3]='บริษัททดสอบ จำกัด';
  r[4]='2096';r[5]='บริษัททดสอบ จำกัด';r[6]=null;r[7]=null;
  r[IC.bu]=o.bu||'HOME CARE';r[IC.cat]=o.cat||'FABRIC CLEANING';r[10]='WASH';
  r[IC.br]=o.br||'BREEZE';r[IC.bp]=o.bp||'TEST BASE PACK';
  r[IC.code]=o.code;r[IC.nm]=o.nm;r[IC.cf]=o.cf==null?12:o.cf;
  r[IC.oh]=o.oh||0;r[IC.av]=o.av||0;r[IC.al]=o.al||0;r[IC.it]=o.it||0;
  r[IC.map]=o.map||0;r[IC.val]=o.val||0;
  r[IC.pty]=o.pty||'FERT';r[IC.sty]=o.sty||'Sound';r[IC.pst]='Active';
  r[IC.mp]=o.mp||'MAPP';
  return r;
}
function mkIsl(rows,head){
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([head||IH].concat(rows)),'Export');
  return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
}
/* ---- ไฟล์สต็อก dcode (Stock Inquiry II) — ไฟล์ที่เวปอ่านอยู่แล้ว ---- */
const SH=['หมวดหมู่','แบรนด์','รหัสสินค้า','ชื่อสินค้า','คลังสินค้า','Batch','ประเภทสต็อก','ราคาถัวเฉลี่ย',
 'DYP.......OpeningStockValue','มูลค่าสต็อกคงเหลือปิดวัน','จำนวนลัง เริ่มต้น','DYP.......@Session(OrgaCode)~OpeningDZ',
 'จำนวนชิ้น เริ่มต้น','จำนวนลังขาเข้า (CS)','DYP.......@Session(OrgaCode)~InDZ','จำนวนชิ้นขาเข้า (PC)',
 'ออก CS','DYP.......@Session(OrgaCode)~OutDZ','ออก PC','จำนวนลังที่จัดสรรแล้ว','Allocated SU',
 'จำนวนชิ้นที่จัดสรรแล้ว','จำนวนลังคงเหลือปิดวัน','DYP.......@Session(OrgaCode)~ClosingBalanceDZ',
 'จำนวนชิ้นคงเหลือปิดวัน','จำนวนสต๊อกคงเหลือปัจจุบัน (ลัง)','DYP.......@Session(OrgaCode)~ATPDZ',
 'จำนวนสต๊อกคงเหลือปัจจุบัน (ชิ้น)','อยู่ระหว่างการขนส่ง (ลัง)','DYP.......@Session(OrgaCode)~InTransitDZ',
 'อยู่ระหว่างการขนส่ง (ชิ้น)','DYP.......reattemptCS','DYP.......@Session(OrgaCode)~reattemptDZ','DYP.......reattemptPC'];
const SC={code:2,nm:3,ty:6,avg:7,val:9,clCs:22,clPc:24,alCs:19,alPc:21,atCs:25,atPc:27,trCs:28,trPc:30};
function sRow(o){
  const r=new Array(34).fill(0);
  r[0]='HOME CARE';r[1]=o.br||'BREEZE';r[SC.code]=o.code;
  r[SC.nm]=o.code+'-'+o.nm+'-'+(o.unit||'12.34567890');
  r[4]='Sound Stock W/H_BDD_2096';r[5]='1-1';r[SC.ty]=o.ty||'01-Sound';
  r[SC.avg]=o.avg||0;r[SC.val]=o.val||0;
  r[SC.clCs]=o.clCs||0;r[SC.clPc]=o.clPc||0;r[SC.alCs]=o.alCs||0;r[SC.alPc]=o.alPc||0;
  r[SC.atCs]=o.atCs||0;r[SC.atPc]=o.atPc||0;r[SC.trCs]=o.trCs||0;r[SC.trPc]=o.trPc||0;
  return r;
}
function mkSt(rows){
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([SH].concat(rows)),'DataExtract');
  return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
}

(async()=>{
 const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
 const pg=await (await b.newContext({viewport:{width:1280,height:1000}})).newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 await pg.setContent(fs.readFileSync(PAGE,'utf8'),{waitUntil:'domcontentloaded'});
 await pg.addScriptTag({path:require.resolve('xlsx/dist/xlsx.full.min.js')});
 const A=[];const t=(n,c,x)=>A.push([!!c,n,x===undefined?'':String(x)]);
 const ev=(f,a)=>pg.evaluate(f,a);

 await pg.evaluate(`
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};
  window.__log=[];window.ulog=m=>window.__log.push(String(m).replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' '));
  window.__sync=0;window.syncToServer=()=>{window.__sync++};
  window.fetch=()=>Promise.resolve({ok:true,json:()=>Promise.resolve({})});
  S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
  DATA.lines={};DATA.focus_order=[];DATA.daily={};DATA.monthly={};DATA.targets={};
  STORE={months:[],stores:[]};KPI={};ANALYTICS={months:[],lines:{},data:{}};
  MASTER={items:{}};MINSTOCK={man:{}};PLAN={items:{},done:{},del:{}};
  PROMO={items:{},res:{},del:{}};REQUESTS={data:{}};PRICE={};
  ORDERS={dates:[],data:{},names:{},cat:{},catN:{}};POSTATUS={dates:[],data:{}};
  STOCKD={date:null,rows:[],names:{}};ISL={rows:{},up:0};
  _switchTab('stock');
 `);
 const up=(k,b64,nm)=>ev(async([kk,s,n])=>{
   const bin=atob(s),u=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
   window.__log=[];
   try{const r=await UP_KIND[kk].f(n,u.buffer);return {ok:1,r:r,log:window.__log.join(' | ')};}
   catch(e){return {ok:0,err:String(e.message||e),log:window.__log.join(' | ')};}
 },[k,b64,nm]);

 /* ============ ข้อมูลจำลอง — ตัวเลขคิดมาให้ตรวจการหารลังได้ด้วยมือ ============
    P1 70000001 ขนาดลัง 12 · ปัจจุบัน 9 ลัง 7 ชิ้น · ขนส่ง 30 ลัง 0 ชิ้น
       ⇒ (9+30)*12 + 7 = 475 ชิ้น = 39 ลัง 7 ชิ้น
    P2 70000002 ขนาดลัง 24 · ปัจจุบัน 1 ลัง 20 ชิ้น · ขนส่ง 0 ลัง 8 ชิ้น
       ⇒ 1*24+20+8 = 52 ชิ้น = 2 ลัง 4 ชิ้น   (เศษต้องทบขึ้นลัง ไม่ใช่ 1 ลัง 28 ชิ้น)
    P3 70000003 ของหมด 0/0 · ไม่ขึ้นบนแอป (UN-MAPP) · แต่มีของในคลัง 0 ⇒ อยู่ในลิสต์ไม่ขึ้นแอป
    P4 70000004 POSM สื่อหน้าร้าน · มีของ 11 ลัง — วันนี้ถูกนับเป็นของขายได้
    P5 70000005 มีเฉพาะในไฟล์สต็อก (ไฟล์ ISL ไม่มี) ⇒ ไม่รู้ขนาดลัง ต้องบวกดิบ ๆ + ติดดาว
    P6 70000006 มีเฉพาะในไฟล์ ISL (ของเป็น 0 จาก Include Zero Stock = Yes)
    P7 70000007 คลังแถม (Free)
 */
 const stRows=[
   sRow({code:'70000001',nm:'สินค้าทดสอบ ก 12X500มล',avg:40,val:1900,clCs:9,clPc:7,atCs:9,atPc:7,trCs:30}),
   sRow({code:'70000002',nm:'สินค้าทดสอบ ข 24X200มล',avg:20,val:880,clCs:2,clPc:0,alPc:4,atCs:1,atPc:20,trPc:8}),
   sRow({code:'70000003',nm:'สินค้าทดสอบ ค 6X1000มล',avg:55,val:0}),
   sRow({code:'70000004',nm:'ป้ายชั้นวางทดสอบ',avg:0,val:0,clCs:11,atCs:11}),
   sRow({code:'70000005',nm:'สินค้าทดสอบ จ ไม่มีในไฟล์ที่สอง',avg:30,val:300,clCs:5,atCs:5,atPc:9,trCs:2}),
   sRow({code:'70000007',nm:'สินค้าทดสอบ ช ของแถม',ty:'99-Free',clCs:3,atCs:3})];
 const islRows=[
   iRow({code:'70000001',nm:'สินค้าทดสอบ ก 12X500มล',cf:12}),
   iRow({code:'70000002',nm:'สินค้าทดสอบ ข 24X200มล',cf:24}),
   iRow({code:'70000003',nm:'สินค้าทดสอบ ค 6X1000มล',cf:6,mp:'UN-MAPP'}),
   iRow({code:'70000004',nm:'ป้ายชั้นวางทดสอบ',cf:1,pty:'POSM',mp:'UN-MAPP'}),
   iRow({code:'70000006',nm:'สินค้าทดสอบ ฉ ของหมดเกลี้ยง',cf:36}),
   iRow({code:'70000007',nm:'สินค้าทดสอบ ช ของแถม',cf:8,sty:'Free'})];

 /* ---------- ① ไฟล์สต็อกไฟล์เดียว: คงเหลือล่าสุดต้องทำงานแล้ว ---------- */
 const u1=await up('stockd',mkSt(stRows),'DataExtract_031226.xlsx');
 t('อ่านไฟล์สต็อก (Stock Inquiry II) ได้ตามปกติ',u1.ok&&/6 รายการ/.test(u1.log),u1.err||u1.log);
 const only1=await ev(()=>{renderStock();
   const by={};(STOCKD.rows||[]).forEach(r=>{by[r.c+'|'+r.wh]=stkBal(r);});
   return {bal:by,
     tbl:document.getElementById('stockTable').textContent.replace(/\s+/g,' '),
     head:[...document.querySelectorAll('#stockTable thead th')].map(x=>x.textContent.trim()),
     chips:document.getElementById('stockChips').textContent.replace(/\s+/g,' ')};});
 t('🔑 คงเหลือล่าสุด = คงเหลือปัจจุบัน + กำลังขนส่ง (ไฟล์สต็อกไฟล์เดียวก็ทำได้)',
   !!only1.bal['70000001|sale'],JSON.stringify(only1.bal['70000001|sale']));
 t('🔑 ...ยังไม่รู้ขนาดลัง จึงบวกดิบ ๆ แล้วติดธงไว้ ไม่เดาเป็น 1',
   only1.bal['70000001|sale'].raw===1&&only1.bal['70000001|sale'].cs===39&&only1.bal['70000001|sale'].pc===7,
   JSON.stringify(only1.bal['70000001|sale']));
 t('🛟 ยังไม่มีไฟล์ที่สอง → บอกว่าขาดอะไร และไปเอามาจากไหน ไม่ใช่เงียบ',
   /ยังขาดไฟล์ Inventory Summary Listing/.test(only1.tbl)&&/Power BI Reports/.test(only1.tbl),
   only1.tbl.slice(0,120));
 t('🛟 ...และบอกด้วยว่าตัวเลขที่มีอยู่ครบและถูกต้องแล้ว',/ครบและถูกต้องอยู่แล้ว/.test(only1.tbl));
 t('🛟 ...นับรายการที่ยังไม่รู้ขนาดลังออกมาเป็นตัวเลข',/รายการยังไม่รู้ขนาดลัง/.test(only1.tbl),only1.tbl.slice(0,200));
 t('ยังไม่มีไฟล์ที่สอง → ไม่มีชิปตัวกรองให้กดมั่ว',only1.chips==='',only1.chips);
 t('🔑 หัวตารางเป็นชุดเดียวกับไฟล์ที่ macro เคยทำให้',
   only1.head.join('|').indexOf('ขนาดบรรจุ')>=0&&only1.head.join('|').indexOf('🚚 กำลังขนส่ง')>=0&&
   only1.head.join('|').indexOf('📦 จัดสรรแล้ว')>=0&&only1.head.join('|').indexOf('✅ คงเหลือล่าสุด')>=0,
   only1.head.join(' | '));
 t('🔑 "ขายได้ตอนนี้" กับ "คงเหลือล่าสุด" เป็นคนละช่อง ไม่รวมกัน',
   only1.head.filter(h=>/ขายได้ตอนนี้|คงเหลือล่าสุด/.test(h)).length===2,only1.head.join(' | '));

 /* ---------- ② อัพไฟล์ที่สอง ---------- */
 const u2=await up('isl',mkIsl(islRows),'Inventory Summary Listing_031226.xlsx');
 t('🔑 อ่านไฟล์ Inventory Summary Listing ได้',u2.ok&&u2.r===6,u2.err||u2.r);
 t('...บันทึกการอัพบอกจำนวน คลัง และสรุปขึ้นแอป/POSM',
   /6 รายการ/.test(u2.log)&&/คลังขาย 5/.test(u2.log)&&/คลังแถม 1/.test(u2.log)&&
   /ไม่ขึ้นบนแอป 2/.test(u2.log)&&/POSM\) 1/.test(u2.log),u2.log);
 t('...และบอกว่าขนาดบรรจุมาจากไฟล์นี้ เพราะไฟล์สต็อกไม่มีช่องนี้',
   /ขนาดบรรจุ: ได้จากไฟล์นี้ 6/.test(u2.log)&&/ไม่มีช่องนี้/.test(u2.log),u2.log);
 t('🛟 ...และบอกชัดว่าไม่ได้เอาจำนวน/มูลค่าจากไฟล์นี้มาใช้',
   /ไม่ได้เอาจำนวนหรือมูลค่ามาใช้/.test(u2.log),u2.log);

 const two=await ev(()=>{renderStock();
   const by={};(STOCKD.rows||[]).forEach(r=>{by[r.c+'|'+r.wh]=stkBal(r);});
   const rows={};[...document.querySelectorAll('#stockTable tbody tr')].forEach(tr=>{
     const td=[...tr.querySelectorAll('td')].map(x=>x.textContent.trim());
     rows[td[0]]=td;});
   return {bal:by,rows:rows,ps:{a:stkPs('70000001','sale'),b:stkPs('70000002','sale'),
     e:stkPs('70000005','sale'),f:stkPs('70000006','sale'),g:stkPs('70000007','gift')},
     tbl:document.getElementById('stockTable').textContent.replace(/\s+/g,' '),
     chips:document.getElementById('stockChips').textContent.replace(/\s+/g,' '),
     cards:document.getElementById('stockCards').textContent.replace(/\s+/g,' '),
     head:[...document.querySelectorAll('#stockTable thead th')].map(x=>x.textContent.trim())};});

 t('🔑 ขนาดบรรจุมาจากไฟล์ที่สองจริง (ไฟล์สต็อกไม่มีช่องนี้)',
   two.ps.a===12&&two.ps.b===24&&two.ps.f===36&&two.ps.g===8,JSON.stringify(two.ps));
 t('🔑 คงเหลือล่าสุด P1: (9+30)×12+7 = 475 ชิ้น = 39 ลัง 7 ชิ้น',
   two.bal['70000001|sale'].cs===39&&two.bal['70000001|sale'].pc===7&&two.bal['70000001|sale'].raw===0,
   JSON.stringify(two.bal['70000001|sale']));
 t('🔑 คงเหลือล่าสุด P2: 1×24+20+8 = 52 ชิ้น = 2 ลัง 4 ชิ้น (เศษทบขึ้นลัง ไม่ใช่ 1 ลัง 28 ชิ้น)',
   two.bal['70000002|sale'].cs===2&&two.bal['70000002|sale'].pc===4,
   JSON.stringify(two.bal['70000002|sale']));
 t('🛟 รหัสที่ไฟล์ที่สองไม่มี ยังบวกดิบ ๆ และติดธงไว้เหมือนเดิม',
   two.bal['70000005|sale'].raw===1&&two.ps.e===0,JSON.stringify(two.bal['70000005|sale']));
 t('🛟 ...และบนตารางมี * กำกับไว้',(two.rows['70000005']||[]).join(' ').indexOf('*')>=0,
   JSON.stringify(two.rows['70000005']));
 t('🔑 ป้ายบอกว่าสินค้าตัวไหนขึ้นบนแอปลูกค้า',
   (two.rows['70000001']||[]).join('|').indexOf('บนแอป')>=0&&
   (two.rows['70000003']||[]).join('|').indexOf('ไม่ขึ้นบนแอป')>=0,
   JSON.stringify([two.rows['70000001'],two.rows['70000003']]));
 t('🔑 ...และตัวไหนเป็นสื่อหน้าร้าน (POSM) ที่ไม่ใช่ของขาย',
   (two.rows['70000004']||[]).join('|').indexOf('สื่อหน้าร้าน')>=0,JSON.stringify(two.rows['70000004']));
 t('🔑 ชิปตัวกรองโผล่มาพร้อมจำนวนจริง (ทั้งหมด 5 · ขาย 4 · ไม่ขึ้นแอป 2 · POSM 1)',
   /ทั้งหมด 5/.test(two.chips)&&/สินค้าขาย 4/.test(two.chips)&&
   /ไม่ขึ้นบนแอป 2/.test(two.chips)&&/สื่อหน้าร้าน 1/.test(two.chips),two.chips);
 t('🔑 รหัสที่ไฟล์ที่สองไม่ครอบ ต้องนับแล้วบอก ไม่ใช่หายไปเงียบ ๆ ระหว่างชิป',
   /อีก 1 รายการ ไม่มีในไฟล์ Inventory Summary Listing/.test(two.chips),two.chips);
 t('🔑 แถบบอกว่าครบสองไฟล์แล้ว และไม่ต้องรัน macro อีก',
   /ครบสองไฟล์แล้ว/.test(two.tbl)&&/ไม่ต้องรัน macro/.test(two.tbl),two.tbl.slice(0,160));
 t('🚚 การ์ดนับรายการที่ของกำลังขนส่งเข้าคลัง (P1 กับ P2 กับ P5 = 3)',
   /กำลังขนส่งเข้าคลัง3รายการ/.test(two.cards.replace(/\s/g,''))||/กำลังขนส่งเข้าคลัง 3 /.test(two.cards),
   two.cards);
 t('หัวตารางเพิ่มช่อง "บนแอป" เมื่อมีไฟล์ที่สอง',two.head.indexOf('บนแอป')>=0,two.head.join(' | '));

 /* ---------- ③ ชิปกรองทำงานจริง และไม่แตะข้อมูล ---------- */
 const before=await ev(()=>JSON.stringify({s:STOCKD,i:ISL}));
 const syncBefore=await ev(()=>window.__sync);
 const filt=await ev(()=>{const o={};
   ['all','sell','unmapp','posm'].forEach(k=>{stkSetOnly(k);
     o[k]=[...document.querySelectorAll('#stockTable tbody tr')].map(tr=>tr.querySelector('td').textContent.trim());});
   stkSetOnly('all');return o;});
 t('🔑 กด 🪧 สื่อหน้าร้าน → เหลือเฉพาะ P4',filt.posm.join(',')==='70000004',filt.posm.join(','));
 t('🔑 กด 🏷 ไม่ขึ้นบนแอป → เหลือ P3 กับ P4',filt.unmapp.join(',')==='70000003,70000004',filt.unmapp.join(','));
 t('🔑 กด 🛒 สินค้าขาย → ตัด POSM ออก',filt.sell.indexOf('70000004')<0&&filt.sell.length===4,filt.sell.join(','));
 t('🔑 รหัสที่ไฟล์ที่สองไม่ครอบ (P5) ไม่ถูกนับเป็น POSM หรือเป็นตัวที่ไม่ขึ้นแอป — ไม่รู้ ≠ ใช่',
   filt.posm.indexOf('70000005')<0&&filt.unmapp.indexOf('70000005')<0,
   'posm='+filt.posm.join(',')+' unmapp='+filt.unmapp.join(','));
 t('🛟 ...แต่ยังอยู่ในลิสต์ "สินค้าขาย" เพราะไฟล์สต็อกบอกว่าขายได้',
   filt.sell.indexOf('70000005')>=0,filt.sell.join(','));
 t('🛟 กดชิปทุกปุ่มแล้วข้อมูลเหมือนเดิมทุกไบต์',(await ev(()=>JSON.stringify({s:STOCKD,i:ISL})))===before);
 t('🛟 ...และการกดดูไม่ได้บันทึกอะไรขึ้นระบบเลย',
   (await ev(()=>window.__sync))===syncBefore,'ก่อน '+syncBefore);

 /* ---------- ④ อัพไฟล์สต็อกทับ ต้องไม่ลบไฟล์ที่สองทิ้ง ---------- */
 const islBefore=await ev(()=>JSON.stringify(ISL));
 const u3=await up('stockd',mkSt(stRows),'DataExtract_041226.xlsx');
 t('อัพไฟล์สต็อกรอบใหม่ได้',u3.ok,u3.err);
 t('🔑 อัพไฟล์สต็อกทับ → ไฟล์ Inventory Summary Listing ต้องอยู่ครบทุกไบต์',
   (await ev(()=>JSON.stringify(ISL)))===islBefore);
 t('🛟 ...และขนาดบรรจุยังอ่านได้เหมือนเดิม',(await ev(()=>stkPs('70000001','sale')))===12);

 /* ---------- ⑤ ไฟล์ที่สองต้องไม่แตะจำนวน/มูลค่าเลย ---------- */
 const stBefore=await ev(()=>JSON.stringify(STOCKD));
 const u4=await up('isl',mkIsl(islRows.map(r=>{const x=r.slice();x[IC.av]=999;x[IC.oh]=999;x[IC.map]=999;return x;})),
   'Inventory Summary Listing_051226.xlsx');
 t('อัพไฟล์ที่สองรอบใหม่ (จำนวนในไฟล์เปลี่ยนไปหมด)',u4.ok,u4.err);
 t('🔑 ไฟล์ที่สองไม่แตะ STOCKD เลยแม้แต่ไบต์เดียว — จำนวนทุกช่องยังมาจากไฟล์สต็อก',
   (await ev(()=>JSON.stringify(STOCKD)))===stBefore);

 /* ---------- ⑥ ไฟล์ผิด / หัวตารางหาย ---------- */
 const bad1=await up('isl',mkIsl(islRows,IH.map(h=>h==='QTY PSI In Transit (CS)'?'XXX':h)),'isl.xlsx');
 t('🛟 หัวตารางที่ต้องใช้หายไป → ฟ้องว่าไฟล์นี้ใช่ ISL หรือเปล่า',
   !bad1.ok&&/Inventory Summary Listing/.test(bad1.err),bad1.err);
 const keep=await ev(()=>JSON.stringify(ISL));
 const bad2=await up('isl',mkSt(stRows),'DataExtract.xlsx');
 t('🛟 อัพไฟล์สต็อกเข้าช่องของไฟล์ที่สอง → บอกเหตุที่ถูก ไม่ใช่ "ไฟล์เสีย"',
   !bad2.ok&&/Product Code|Quantity On Hand/.test(bad2.err),bad2.err);
 t('🛟 ...และไฟล์เดิมที่อ่านไว้แล้วต้องไม่ถูกลบ',(await ev(()=>JSON.stringify(ISL)))===keep);
 const bad3=await up('isl',mkIsl([]),'isl.xlsx');
 t('🛟 ไฟล์ที่ไม่มีสักแถว → บอกให้เช็กรหัสศูนย์ ไม่ใช่เก็บของว่าง',
   !bad3.ok&&/ไม่พบรหัสสินค้า/.test(bad3.err),bad3.err);

 /* ---------- ⑦ ปุ่มอัพรวม แยกสองไฟล์นี้ออกจากกันได้ ---------- */
 const sn=await ev(async([a,c])=>{
   const dec=s=>{const bin=atob(s),u=new Uint8Array(bin.length);
     for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer;};
   const one=async(buf,nm)=>{const p=await upSniff(nm,buf);return p&&p.k;};
   return {isl:await one(dec(a),'Inventory Summary Listing.xlsx'),
     st:await one(dec(c),'DataExtract_031226.xlsx')};
 },[mkIsl(islRows),mkSt(stRows)]);
 t('🔑 ปุ่มอัพรวมแยกออกว่าใบไหนเป็นไฟล์ที่สอง',sn.isl==='isl',sn.isl);
 t('🔑 ...และไฟล์สต็อกยังไปช่องเดิม ไม่สลับกัน',sn.st==='stockd',sn.st);

 /* ---------- ⑧ ของเสียแยกถังเหมือนไฟล์สต็อก ---------- */
 const u5=await up('isl',mkIsl(islRows.concat([
   iRow({code:'70000008',nm:'สินค้าทดสอบ ซ ของเสีย',cf:6,sty:'02-Damaged'}),
   iRow({code:'70000009',nm:'สินค้าทดสอบ ฌ ประเภทแปลก',cf:6,sty:'77-Quarantine'})])),'isl_031226.xlsx');
 const whs=await ev(()=>({d:islOf('70000008','damage'),s:islOf('70000009','sale'),
   g:islOf('70000007','gift')}));
 t('🔑 ของเสียเข้าถังของเสีย ไม่ใช่คลังขาย',!!whs.d&&whs.d.f===6,JSON.stringify(whs.d));
 t('🔑 คลังแถมเข้าถังคลังแถม',!!whs.g&&whs.g.f===8,JSON.stringify(whs.g));
 t('🛟 ประเภทที่ไม่รู้จักจริง ๆ → เก็บไว้คลังขายแล้วฟ้อง ไม่ทิ้งเงียบ',
   !!whs.s&&/ยังไม่รู้จัก/.test(u5.log),u5.log);

 /* ---------- ⑨ 390px ---------- */
 await pg.setViewportSize({width:390,height:900});
 const m=await ev(()=>{renderStock();
   return {doc:document.documentElement.scrollWidth,vw:window.innerWidth,
     wrap:!!document.querySelector('#stockTable .tblwrap')};});
 t('📱 390px: หน้าไม่ล้นออกนอกจอ',m.doc<=m.vw+1,m.doc+' / '+m.vw);
 t('📱 ...ตารางอยู่ใน .tblwrap (เลื่อนด้วยเมาส์ได้ — ข้อยกเว้นที่บันทึกไว้)',m.wrap);
 await pg.setViewportSize({width:1280,height:1000});

 /* ---------- ⑩ ไฟล์จริง (ถ้ามี) ---------- */
 const RF=process.env.ISL_FILE;
 if(RF&&fs.existsSync(RF)){
   const r=await up('isl',fs.readFileSync(RF).toString('base64'),path.basename(RF));
   t('📄 ไฟล์จริง: อ่านได้',r.ok&&r.r>0,r.err||r.r);
   const st=await ev(()=>{const R=ISL.rows||{};const k=Object.keys(R);
     return {n:k.length,cf:k.filter(x=>R[x].f>0).length,
       unm:k.filter(x=>!R[x].m).length,posm:k.filter(x=>/posm/i.test(R[x].t||'')).length};});
   t('📄 ไฟล์จริง: ขนาดบรรจุมาครบทุกแถว',st.cf===st.n,st.cf+'/'+st.n);
   console.log('   (ไฟล์จริง: '+st.n+' รายการ · ไม่ขึ้นบนแอป '+st.unm+' · POSM '+st.posm+')');
 }else{
   console.log('  (ข้าม 2 เช็คของไฟล์จริง — ตั้ง ISL_FILE=/path/Inventory_Summary_Listing.xlsx)');
 }

 let bad=0;A.forEach(([c,n,x])=>{if(!c)bad++;console.log((c?'  ✓ ':'  ✗ FAIL: ')+n+(x&&!c?' → '+x:''));});
 const real=errs.filter(e=>!/localStorage/.test(e));
 if(real.length){console.log('PAGE ERRORS:');real.forEach(e=>console.log('   '+e));bad+=real.length;}
 await b.close();
 console.log('\n'+(bad?bad+' FAILED of '+A.length:'ALL PASS ('+A.length+' checks)'));
 process.exit(bad?1:0);
})();
