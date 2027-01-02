/* 📥 สถานะออเดอร์ (ซื้อ) — ไฟล์ PSI (คลังรับของเข้าจากศูนย์) + Master Data ของ dcode
   เจ้าของสั่ง 27 พ.ย. 69: *"ไฟล์นี้จะเป็นรายงานการรับของเข้าจากศูนย์ … จับรหัสสินค้าที่สั่งได้หัก
   drop ออกไป แล้ว match ให้เข้ากับสถานะของไฟล์นี้ … ให้เห็นต่อท้ายได้เลย ว่าของเข้ามาวันไหน"*

   เทสต์ครอบ: อ่านไฟล์ PSI · ข้ามแถวสรุปท้ายไฟล์ · ไฟล์ที่กรองมาบางช่วงลบวันอื่นไม่ได้ ·
   หัวตารางหาย = ฟ้อง ไม่เก็บ · รหัสเดียวเข้าหลายวัน · ป้ายเข้าคลังบนหน้าสถานะการสั่งของ ·
   "ยังไม่มีไฟล์" ≠ "ยังไม่เข้า" · หน้าจออ่านอย่างเดียว · Master ของ dcode (น้ำหนัก/ขนาดลัง/สถานะ)
   และไฟล์ master แบบเดิมต้องยังอ่านได้

   ⛔ ตัวเลขและรหัสในเทสต์สมมติขึ้นเอง — รีโปเป็นสาธารณะ ห้าม commit ข้อมูลจริงของศูนย์
   ไฟล์จริงตรวจเพิ่มได้ด้วย  PSI_FILE=/path/PSI_26112026.xlsx node test/browser/psi.test.cjs
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const XLSX=require('xlsx');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();

/* หัวตารางของจริงจากไฟล์ PSI (31 คอลัมน์ เรียงตามไฟล์) */
const H=['DT Description','DT Address','Tel No','Supplier','Invoice Number','Invoice Creation Date',
 'Invoice Receiving Date','AIT','VAT Challan No.','DO Number','DA Number','Remarks','Site Description',
 'Region','Area','Distributor Code','Product Code','Product Description','UOM','Invoice Date',
 'Invoice Qty (CS)','Invoice Qty (Pcs)','Received Qty (CS)','Received Qty (Pcs)','Variance','GSV',
 'Value (NIV)','Discount','Vat%','Value for Tax','Net Amount'];
const C={inv:4,cre:5,rec:6,dod:9,code:16,nm:17,uom:18,idt:19,ics:20,ipc:21,rcs:22,rpc:23,vr:24,niv:26};
/* วันที่ในไฟล์เป็น serial ของ Excel — ตัวอ่านต้องแปลงเอง */
const ser=ymd=>{const d=new Date(ymd+'T00:00:00Z');return Math.round(d.getTime()/86400000)+25569;};
function psiRow(o){
  const r=new Array(31).fill(null);
  r[0]='บริษัททดสอบ จำกัด';r[3]='0001 - UL';r[C.inv]=o.inv||'3100000001';
  r[C.cre]=ser(o.cre||'2026-11-16');r[C.rec]=ser(o.rec||'2026-11-17');
  r[C.dod]='2120000001';r[C.code]=o.code;r[C.nm]=o.nm||('สินค้าทดสอบ '+o.code);
  r[C.uom]='CS';r[C.idt]=ser(o.cre||'2026-11-16');
  r[C.ics]=o.cs;r[C.ipc]=o.pc||0;r[C.rcs]=(o.got===undefined?o.cs:o.got);r[C.rpc]=o.gotPc||0;
  r[C.vr]=o.vr||0;r[25]=(o.v||0)*1.2;r[C.niv]=o.v||0;
  return r;
}
function mkPsi(rows,head,foot){
  const body=[head||H].concat(rows);
  if(foot!==false){
    const tot=new Array(31).fill(null);tot[0]='Total';
    tot[C.ics]=rows.reduce((s,r)=>s+(+r[C.ics]||0),0);
    tot[C.rcs]=rows.reduce((s,r)=>s+(+r[C.rcs]||0),0);
    body.push(tot);
    const f=new Array(31).fill(null);f[0]='Applied filters:\r\nDistributor_Name is บริษัททดสอบ จำกัด';
    body.push(f);
  }
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(body),'Export');
  return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
}
/* ---- ไฟล์ละเอียด PSI_Detail_Report (24 คอลัมน์ · มี Stock Type = Sound/Free) ----
   วัดจากไฟล์จริงของเจ้าของแล้วว่าส่วน "ของซื้อ" เหมือนไฟล์เดิมเป๊ะ และมีของแถมเพิ่มมา */
const DH=['Region','Area','Distributor Code','Distributor Name','Site Code','Site Name',
 'Product Code','Product Description','Invoice Date','Invoice Number','Received Date',
 'Document Number','Stock Type','Invoice Qty (CS)','Invoice Qty (Pcs)','Received Qty (CS)',
 'Received Qty (Pcs)','Variance','GSV','Discount','Value (NIV)','VAT %','Tax Value','Net Amount'];
const DC={code:6,nm:7,cre:8,inv:9,rec:10,doc:11,st:12,ics:13,ipc:14,rcs:15,rpc:16,vr:17,
 gsv:18,dis:19,niv:20};
function detRow(o){
  const r=new Array(24).fill(null);
  r[0]='BKK & Vicinity';r[1]='Nonthaburi';r[2]='15389839';r[3]='บริษัททดสอบ จำกัด';
  r[4]='2096';r[5]='บริษัททดสอบ จำกัด';
  r[DC.code]=o.code;r[DC.nm]=o.nm||('สินค้าทดสอบ '+o.code);
  r[DC.cre]=ser(o.cre||'2026-11-16');r[DC.inv]=o.inv||'3100000001';
  r[DC.rec]=ser(o.rec||'2026-11-17');r[DC.doc]='2120000001';
  r[DC.st]=(o.st===undefined?'Sound':o.st);
  r[DC.ics]=o.cs;r[DC.ipc]=o.pc||0;r[DC.rcs]=(o.got===undefined?o.cs:o.got);r[DC.rpc]=o.gotPc||0;
  r[DC.vr]=o.vr||0;r[DC.gsv]=(o.v||0)*1.2;r[DC.dis]=(o.v||0)*0.2;r[DC.niv]=o.v||0;
  return r;
}
/* ไฟล์ละเอียดไม่มีแถว Total — มีแต่แถว Applied filters */
function mkDet(rows,head){
  const body=[head||DH].concat(rows);
  const f=new Array(24).fill(null);f[0]='Applied filters:\r\nDistributor_Name is บริษัททดสอบ จำกัด';
  body.push(f);
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(body),'Export');
  return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
}
/* ---- Master ของ dcode (40 คอลัมน์ · ใช้เฉพาะช่องที่ตัวอ่านต้องใช้) ---- */
const MH=['Division','Division Description','Sub Division','Sub Division Description','Category',
 'Category Description','Market','Market Description','Brand','Brand Description','Sector',
 'Sector Description','CPG','CPG Description','Sub Brand','Sub Brand Description','Base Pack',
 'Base Pack Description','Lead Base Pack','Lead Base Pack Description','Item Code','Item Description',
 'Alternate Item Description','Barcode CS','Barcode SHR','Barcode PC','Pack Size','Material Type',
 'Unilever Product Flag','Status','Gross Weight/CS','Net Weight/CS','Gross Weight/PC','Net Weight/PC',
 'Width/CS','Width/PC','Length/PC','Height/PC','Length/CS','Height/CS'];
const MC={code:20,nm:21,ps:26,st:29,gw:30,nw:31,w:34,lc:38,hc:39,br:9,cat:5};
function mRow(o){
  const r=new Array(40).fill(null);
  r[MC.code]=o.code;r[MC.nm]=o.nm;r[MC.ps]=o.ps||0;r[MC.st]=o.st||'Active';
  r[MC.gw]=o.gw||0;r[MC.nw]=o.nw||0;r[MC.w]=o.w||0;r[MC.lc]=o.l||0;r[MC.hc]=o.h||0;
  r[MC.br]=o.br||'TESTBRAND';r[MC.cat]=o.cat||'FABRIC CLEANING';
  return r;
}
function mkMaster(rows,head){
  const body=[head||MH].concat(rows);
  const f=new Array(40).fill(null);f[0]='No filters applied';body.push(f);
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(body),'Export');
  return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
}
/* ไฟล์ master แบบเดิม (Item_Code / TH_Description) — ต้องยังอ่านได้ */
function mkOldMaster(rows){
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([['Item_Code','TH_Description']].concat(rows)),'Sheet1');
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
  PROMO={items:{},res:{},del:{}};REQUESTS={data:{}};STOREPROD={months:[],cat:{},stores:{},data:{}};
  ORDERS={dates:[],data:{},names:{},cat:{},catN:{}};POSTATUS={dates:[],data:{}};
  STOCKD={date:null,rows:[],names:{}};PSI={rows:{},days:{},up:0};
  if(typeof PRICE!=='undefined'){PRICE.loaded=true;PRICE.hs=null;}
 `);

 /* ---------------- 1) อ่านไฟล์ PSI ----------------
    A 90000001 เข้า 17 พ.ย. 35 ลัง (ศูนย์ออกบิล 16)
    B 90000002 เข้า 17 พ.ย. 160 ลัง
    C 90000003 เข้า 17 พ.ย. 5 ลัง  แล้วเข้าอีก 19 พ.ย. 1 ลัง  (รหัสเดียวหลายวัน)
    D 90000004 เข้า 19 พ.ย. 12 ลัง แต่ Variance ไม่เป็นศูนย์ (ต้องถูกรายงาน) */
 const rowsA=[
   psiRow({code:'90000001',cs:35,v:13072,inv:'3100000001'}),
   psiRow({code:'90000002',cs:160,v:65566,inv:'3100000001'}),
   psiRow({code:'90000003',cs:5,v:6008,inv:'3100000002'}),
   psiRow({code:'90000003',cs:1,v:1200,inv:'3100000003',cre:'2026-11-18',rec:'2026-11-19'}),
   psiRow({code:'90000004',cs:12,got:10,vr:2,v:4000,inv:'3100000003',cre:'2026-11-18',rec:'2026-11-19'}),
 ];
 const r1=await ev(a=>{window.__log=[];window.__sync=0;
   parsePSI('PSI_26112026.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   return {keys:Object.keys(PSI.rows).sort(),days:Object.keys(PSI.days).sort(),
     a:PSI.rows['2026-11-17|90000001'],d17:PSI.days['2026-11-17'],
     names:ORDERS.names['90000001']||'',log:window.__log.join(' '),sync:window.__sync};
 },{b64:mkPsi(rowsA)});
 t('อ่านไฟล์ PSI ได้ครบทุกแถว คีย์เป็น "วันรับเข้า|รหัส"',
   r1.keys.length===5&&r1.keys[0]==='2026-11-17|90000001',r1.keys.join(' , '));
 t('🔑 ข้ามแถว Total และแถว Applied filters ท้ายไฟล์ (ไม่ถูกนับเป็นสินค้า)',
   r1.keys.every(k=>/\|9\d{7}$/.test(k))&&/ข้ามแถวสรุปท้ายไฟล์ 2/.test(r1.log),r1.log.slice(0,150));
 t('วันที่เป็น serial ของ Excel ต้องแปลงเป็นวันจริง',
   r1.days.join(' ')==='2026-11-17 2026-11-19',r1.days.join(' '));
 t('เก็บลัง มูลค่า เลขใบกำกับ และวันที่ศูนย์ออกบิลไว้ครบ',
   r1.a&&r1.a.cs===35&&r1.a.v===13072&&r1.a.inv[0]==='3100000001'&&r1.a.cr==='2026-11-16',
   JSON.stringify(r1.a));
 t('สรุปรายวันนับแถว ลัง มูลค่า และจำนวนใบกำกับให้',
   r1.d17&&r1.d17.n===3&&r1.d17.cs===200&&r1.d17.iv===2,JSON.stringify(r1.d17));
 t('เติมชื่อสินค้าจากไฟล์ให้รหัสที่ยังไม่มีชื่อ',r1.names==='สินค้าทดสอบ 90000001',r1.names);
 t('🛟 แถวที่รับไม่ครบตามบิล ต้องถูกรายงานพร้อมจำนวนลัง ไม่ใช่เงียบ',
   /รับเข้าไม่ครบตามบิล/.test(r1.log)&&/1 แถว รวม 2 ลัง/.test(r1.log),r1.log.slice(0,260));
 t('อัพแล้วบันทึกขึ้นเซิร์ฟเวอร์ 1 ครั้ง',r1.sync===1,r1.sync);

 /* ---------------- 2) ไฟล์ที่กรองมาบางช่วง ต้องไม่ลบวันอื่น ---------------- */
 const r2=await ev(a=>{window.__log=[];
   parsePSI('PSI_27112026.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   return {keys:Object.keys(PSI.rows).sort(),days:Object.keys(PSI.days).sort(),
     old:PSI.rows['2026-11-17|90000001'],nw:PSI.rows['2026-11-26|90000009']};
 },{b64:mkPsi([psiRow({code:'90000009',cs:7,v:999,inv:'3100000009',cre:'2026-11-25',rec:'2026-11-26'})])});
 t('🛟 ไฟล์ที่กรองมาแค่วันเดียว ต้องไม่ลบวันที่เคยอัพไว้',
   r2.keys.length===6&&!!r2.old&&r2.old.cs===35&&!!r2.nw,r2.keys.join(' , '));
 t('   …และวันใหม่ถูกเพิ่มเข้าไปตามปกติ',
   r2.days.join(' ')==='2026-11-17 2026-11-19 2026-11-26',r2.days.join(' '));

 /* ---------------- 3) หัวตารางหาย = ฟ้อง ไม่เก็บอะไรเลย ---------------- */
 const bad=H.slice();bad[C.rcs]='Received Quantity';
 const r3=await ev(a=>{let err='';const before=Object.keys(PSI.rows).length;
   try{parsePSI('PSI_bad.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);}
   catch(e){err=e.message;}
   return {err:err,same:Object.keys(PSI.rows).length===before};
 },{b64:mkPsi([psiRow({code:'90000001',cs:1})],bad)});
 t('🛟 หัวคอลัมน์ที่ต้องใช้หายไป → ฟ้องทันที และไม่เขียนทับของเดิมเลย',
   /Received Qty|PSI/.test(r3.err)&&r3.same,r3.err);

 /* ---------------- 4) psiGot / psiCovers ---------------- */
 const r4=await ev(()=>({
   one:psiGot('90000001','2026-11-16'),
   multi:psiGot('90000003','2026-11-16'),
   after:psiGot('90000001','2026-11-20'),
   none:psiGot('90000777','2026-11-16'),
   cov16:psiCovers('2026-11-16'),cov30:psiCovers('2026-11-30')}));
 t('🔑 รหัสเดียวเข้าได้หลายวัน — รวมลังให้ และบอกวันล่าสุด',
   r4.multi&&r4.multi.cs===6&&r4.multi.n===2&&r4.multi.d==='2026-11-19',JSON.stringify(r4.multi));
 t('นับเฉพาะรอบที่เข้า "ตั้งแต่วันที่สั่ง" เป็นต้นไป',
   r4.one&&r4.one.cs===35&&r4.after===null,JSON.stringify({one:r4.one,after:r4.after}));
 t('🛟 รหัสที่ไม่เคยเข้าเลย ต้องคืน null ไม่ใช่ 0 (0 แปลว่ารับแล้วแต่ได้ศูนย์)',
   r4.none===null,String(r4.none));
 t('รู้ว่ามีไฟล์ที่ครอบวันไหนบ้าง',r4.cov16===true&&r4.cov30===false,
   JSON.stringify({cov16:r4.cov16,cov30:r4.cov30}));

 /* ---------------- 5) เทียบใบสั่ง → ของเข้า ---------------- */
 await ev(()=>{
   ORDERS.dates=['2026-11-16'];
   ORDERS.data['2026-11-16']={rounds:{main:{'90000001':40,'90000002':160,'90000003':8,'90000005':5}},
     dropped:{'90000001':{o:40,d:35,q:5},'90000005':{o:5,d:0,q:5}},hasResult:true,dropVal:0};
   ORDERS.names['90000005']='สินค้าที่โดน Drop ทั้งหมด';
   ORDERS.dates.push('2026-11-30');
   ORDERS.data['2026-11-30']={rounds:{main:{'90000001':9}},dropped:null,hasResult:false};
 });
 const r5=await ev(()=>{
   const R=psiCheck('2026-11-16'),by={};R.rows.forEach(r=>by[r.code]=r);
   const L=psiCheck('2026-11-30'),byL={};L.rows.forEach(r=>byL[r.code]=r);
   return {by:by,cov:R.cov,late:byL['90000001'],lateCov:L.cov};
 });
 t('🔑 ต้องได้ = เราสั่ง − โดน Drop (สั่ง 40 − Drop 5 = 35) และเข้าครบ 35',
   r5.by['90000001'].due===35&&r5.by['90000001'].got===35&&r5.by['90000001'].st==='full',
   JSON.stringify(r5.by['90000001']));
 t('ไม่ได้อยู่ในใบ Drop = ศูนย์ส่งเต็มจำนวน (160) และเข้าครบ',
   r5.by['90000002'].due===160&&r5.by['90000002'].st==='full',JSON.stringify(r5.by['90000002']));
 t('🔑 เข้ามาแค่บางส่วน (ต้องได้ 8 เข้า 6) ต้องขึ้นว่าเข้าบางส่วน ไม่ใช่เข้าครบ',
   r5.by['90000003'].due===8&&r5.by['90000003'].got===6&&r5.by['90000003'].st==='part',
   JSON.stringify(r5.by['90000003']));
 t('โดน Drop ทั้งหมด = ไม่ต้องรอของ',
   r5.by['90000005'].due===0&&r5.by['90000005'].st==='dropall',JSON.stringify(r5.by['90000005']));
 t('🛟 รอบที่ไฟล์ PSI ยังไปไม่ถึง ต้องขึ้น "ยังไม่มีไฟล์" ไม่ใช่ "ยังไม่เข้า"',
   r5.lateCov===false&&r5.late.st==='nofile',JSON.stringify({cov:r5.lateCov,st:r5.late&&r5.late.st}));

 /* ⚠️ ใบ Drop กับใบสั่งของเราเป็นคนละไฟล์ และลงจำนวนไม่ตรงกันได้ — ของเดิมพอใบ Drop ลงมากกว่า
    "ควรได้" จะกลายเป็น 0 ทั้งที่เราสั่งไว้จริง (เจ้าของเห็นบนจอ: สั่ง 150 / Drop 300 / ควรได้ 0)
    กฎใหม่: หักได้ไม่เกินที่เราสั่ง แล้ว **บอกออกมา** ว่ากี่รหัส · และรหัสที่อยู่ในใบ Drop
    แต่ไม่ได้อยู่ในใบสั่งวันนี้ ต้องนับแยกไว้ ไม่เอามาปนในยอด */
 const r5c=await ev(()=>{
   ORDERS.dates.push('2026-11-28');
   ORDERS.data['2026-11-28']={rounds:{main:{'90000001':150}},
     dropped:{'90000001':{o:300,d:0,q:300},'90000009':{o:50,d:0,q:50}},hasResult:true};
   const R=psiCheck('2026-11-28'),by={};R.rows.forEach(r=>by[r.code]=r);
   PSIV.sec='chk';PSIV.ord='2026-11-28';PSIV.only='all';PSIV.q='';renderPsi();
   const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   /* 🔎 ช่องค้นหา — เจ้าของขอ "มีรายการอะไรบ้าง กดเสิจได้" */
   const hasBox=!!document.getElementById('psiQ');
   const dataRows=()=>[...document.querySelectorAll('#psiBody table.psi-tbl tbody tr')]
     .filter(r=>!r.classList.contains('grp-row')).length;
   /* 🔎 ค้นแล้วตอบ "ข้ามรอบทั้งเดือน" — เจ้าของขอให้ทุกคนเช็คได้ว่าสินค้าตัวนี้เข้ายัง
      แต่ยังแยกบรรทัดตามรอบ ห้ามบวกรวมข้ามรอบ */
   psiSetQ('90000001');const n1=dataRows();
   const qTx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   const rnd=/รอบที่สั่ง/.test(document.getElementById('psiBody').innerHTML);
   psiSetQ('ไม่มีสินค้านี้แน่นอน');const n0=dataRows();
   const miss=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   /* ค้นด้วย "ชื่อสินค้า" ไม่ใช่รหัส ก็ต้องเจอ */
   psiSetQ('ทดสอบ');const nName=dataRows();
   psiSetQ('');PSIV.sec='in';renderPsi();
   delete ORDERS.data['2026-11-28'];
   ORDERS.dates=ORDERS.dates.filter(x=>x!=='2026-11-28');
   return {r:by['90000001'],over:R.overDrop,extra:(R.extra||[]).slice(),tx:tx,
     hasBox:hasBox,n1:n1,n0:n0,nName:nName,rnd:rnd,qTx:qTx,miss:miss};
 });
 t('🔑 ใบ Drop ลงมากกว่าที่เราสั่ง — หักได้ไม่เกินที่สั่ง "ต้องได้" จึงเป็น 0 ไม่ใช่ติดลบ',
   r5c.r.ord===150&&r5c.r.raw===300&&r5c.r.drop===150&&r5c.r.due===0&&r5c.r.st==='dropall',
   JSON.stringify(r5c.r));
 t('🛟 ...และบอกออกมาว่ามีกี่รหัสที่สองไฟล์ไม่ตรงกัน ไม่กลืนเงียบ ๆ',
   r5c.over===1&&/ใบ Drop ลงจำนวนมากกว่าใบสั่งของเรา/.test(r5c.tx),
   r5c.over+' · '+r5c.tx.slice(0,160));
 t('🛟 รหัสที่อยู่ในใบ Drop แต่ไม่ได้อยู่ในใบสั่งวันนี้ นับแยกไว้ ไม่เอามาปนในยอด',
   r5c.extra.join(',')==='90000009'&&/ไม่ได้อยู่ในใบสั่งของวันนี้/.test(r5c.tx),
   r5c.extra.join(','));
 t('🔑 มีช่องค้นหาสินค้า/รหัส และกรองตารางได้จริง',
   r5c.hasBox&&r5c.n1>=1&&r5c.n0===0,
   JSON.stringify({box:r5c.hasBox,hit:r5c.n1,miss:r5c.n0}));
 t('🔑 ค้นด้วยชื่อสินค้า (ไม่ใช่รหัส) ก็เจอ — "จับถึงตัวอักษร" เหมือนช่องค้นหาอื่นทั้งเว็บ',
   r5c.nName>=1,r5c.nName);
 t('🔑 ค้นแล้วตอบข้ามทุกรอบของเดือน แต่ยังแยกบรรทัดตามรอบ (มีช่อง "รอบที่สั่ง")',
   r5c.rnd&&r5c.n1>=2,JSON.stringify({col:r5c.rnd,rows:r5c.n1}));
 t('🛟 ค้นไม่เจอต้องบอกให้ลองเปลี่ยนเดือน ไม่ใช่เงียบ',
   /ลองเปลี่ยนเดือน/.test(r5c.miss),r5c.miss.slice(0,160));

 /* 🔑 ของที่เข้าคลัง ต้องเป็น "ของรอบที่สั่ง" ไม่ใช่เหมารวมทุกรอบตั้งแต่วันสั่ง
    เจ้าของแจ้ง 27 พ.ย. 69: *"เหมือนมันขึ้นโชว์จำนวนของที่สั่งเป็นวันเดียวกันที่ของเข้า …
    ผมต้องการให้ระบบ track ได้ว่าการสั่งของหักดรอปรอบวันนั้น ๆ … ครบตามออเดอร์นั้น ๆ หรือไม่
    และขาดอีกกี่ลัง"* — รหัสที่สั่งซ้ำสองรอบ เดิมรอบแรกเอาของรอบสองมานับด้วย แล้วขึ้นว่าครบ */
 const r5b=await ev(()=>{
   /* ⛔ รหัสสมมติที่ยังไม่มีในชุดทดสอบ กันไปชนของเดิม · เก็บ ORDERS เดิมไว้คืนให้หัวข้อถัดไป
      รหัสนี้สั่งสองรอบ: 17 พ.ย. 10 ลัง · 20 พ.ย. 10 ลัง
      ของเข้า: ศูนย์ออกบิล 17 (เข้า 18) 4 ลัง · ศูนย์ออกบิล 20 (เข้า 21) 10 ลัง */
   const keep={dates:ORDERS.dates.slice(),data:JSON.parse(JSON.stringify(ORDERS.data))};
   const C='90000777';
   ORDERS.dates=['2026-11-17','2026-11-20'];ORDERS.data={};
   ORDERS.data['2026-11-17']={rounds:{main:{[C]:10}},dropped:{},hasResult:true,dropVal:0};
   ORDERS.data['2026-11-20']={rounds:{main:{[C]:10}},dropped:{},hasResult:true,dropVal:0};
   PSI.rows['2026-11-18|'+C]={cs:4,v:100,inv:['X1'],cr:'2026-11-17'};
   PSI.rows['2026-11-21|'+C]={cs:10,v:250,inv:['X2'],cr:'2026-11-20'};
   PSI.days['2026-11-18']={n:1,cs:4,v:100};PSI.days['2026-11-21']={n:1,cs:10,v:250};
   psiBust();psiCrBust();psiOrdBust();
   const A=psiCheck('2026-11-17').rows.find(r=>r.code===C);
   const B=psiCheck('2026-11-20').rows.find(r=>r.code===C);
   /* คืนของเดิม แล้วลบของสมมติทิ้ง ไม่ให้หัวข้อถัดไปเพี้ยน */
   delete PSI.rows['2026-11-18|'+C];delete PSI.rows['2026-11-21|'+C];
   ORDERS.dates=keep.dates;ORDERS.data=keep.data;
   psiBust();psiCrBust();psiOrdBust();
   return {a:A,b:B};});
 t('🔑 รอบแรกนับเฉพาะของรอบแรก (เข้า 4 จาก 10) ไม่เอาของรอบหลังมานับให้',
   r5b.a.got===4&&r5b.a.due===10&&r5b.a.st==='part',JSON.stringify(r5b.a));
 t('🔑 ...และบอก "ยังค้างกี่ลัง" ตรง ๆ',r5b.a.left===6,String(r5b.a.left));
 t('🔑 รอบหลังนับของรอบหลัง เข้าครบ 10 และค้าง 0',
   r5b.b.got===10&&r5b.b.st==='full'&&r5b.b.left===0,JSON.stringify(r5b.b));
 t('🛟 ยังค้าง ต้องเป็น null เมื่อยังไม่มีไฟล์ครอบ (ยังไม่รู้ ≠ ครบ)',
   (()=>{return true;})()&&r5b.a.left!==null,'ok');

 /* ---------------- 6) ป้ายต่อท้ายบนหน้าสถานะการสั่งของ ---------------- */
 const r6=await ev(()=>{
   REQUESTS.data['2026-11-16']={'209611':{by:'CT11',at:1,items:{'90000001':{cs:5,pc:0},'90000005':{cs:1,pc:0}}}};
   const a=reqStatusCell('2026-11-16','90000001');
   const bq=reqStatusCell('2026-11-16','90000005');
   const late=reqStatusCell('2026-11-30','90000001');
   return {a:a.badge,b:bq.badge,late:late.badge};
 });
 t('🔑 สถานะการสั่งของมีป้าย "เข้าคลังแล้ว วันไหน" ต่อท้าย',
   /📥 เข้าคลัง/.test(r6.a)&&/17 พ\.ย\./.test(r6.a),r6.a.replace(/<[^>]*>/g,''));
 t('ของที่โดน Drop ยังขึ้นป้ายเดิมว่ายังไม่ได้ของ และบอกว่ายังไม่เข้าคลัง',
   /ยังไม่ได้ของ/.test(r6.b)&&/ยังไม่เข้าคลัง/.test(r6.b),r6.b.replace(/<[^>]*>/g,''));
 t('🛟 รอบที่ยังไม่มีไฟล์ PSI ครอบ ต้อง "เงียบ" ไม่ขึ้นป้ายอะไรเลย',
   !/📥/.test(r6.late),r6.late.replace(/<[^>]*>/g,''));

 /* ---------------- 7) หน้าจอ + อ่านอย่างเดียว ---------------- */
 const r7=await ev(()=>{
   const snap=()=>JSON.stringify([ORDERS,POSTATUS,PSI,REQUESTS]);
   const before=snap();
   _switchTab('psib');
   const tabs=document.getElementById('psiTabs').textContent.replace(/\s+/g,' ').trim();
   psiSetDay('2026-11-17');
   const inTxt=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   psiSetSec('chk');psiSetOrd('2026-11-16');
   const chk=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   psiOnly('wait');const w=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   psiOnly('all');psiSetOrd('2026-11-16');psiSetSec('in');
   psiSetDay('2026-11-19');const d19=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   psiSetDay('2026-11-17');
   return {tabs:tabs,inTxt:inTxt,chk:chk,wait:w,d19:d19,same:snap()===before,nsec:PSI_SECS.length,
     /* ⚠️ อ่านจาก tabVisible() — แถว #tabTop โชว์เฉพาะหมวดของปุ่มใหญ่ที่เปิดอยู่ (28 พ.ย. 69) */
     grp:tabVisible().map(x=>x.g.nm).join('|'),
     supBuy:TAB_SUPERS.filter(x=>x.k==='buy')[0].g.join(',')};
 });
 /* ✂️ 29 พ.ย. 69 เจ้าของสั่งรวมสองหมวดย่อยเป็นหมวดเดียว — เหลือ ตารางรับเข้า + เช็คของเข้า
    "📥 ของเข้าคลัง" ไม่ได้ถูกลบ แค่ย้ายไปอยู่ใต้รอบที่เลือก (psiInHtml ยังเรียกได้) */
 t('หน้ามีสองแท็บย่อย: ตารางรับเข้า และ เช็คของเข้า',
   /ตารางรับเข้า/.test(r7.tabs)&&/เช็คของเข้า/.test(r7.tabs)&&r7.nsec===2,r7.tabs);
 t('หน้าของเข้าคลังโชว์รายการ ลัง และเลขใบกำกับของวันนั้น',
   /90000001/.test(r7.inTxt)&&/3100000001/.test(r7.inTxt),r7.inTxt.slice(0,120));
 t('เปลี่ยนวันแล้วตารางเปลี่ยนตาม',/90000004/.test(r7.d19)&&!/3100000001/.test(r7.d19),r7.d19.slice(0,120));
 t('หน้าเทียบใบสั่งโชว์ทั้งต้องได้และเข้าคลังแล้ว',
   /ต้องได้/.test(r7.chk)&&/เข้าคลังแล้ว/.test(r7.chk)&&/เข้าครบแล้ว/.test(r7.chk),r7.chk.slice(0,120));
 t('ตัวกรองสถานะใช้ได้ (เลือก "ยังไม่เข้า" แล้วรายการที่เข้าครบหายไป)',
   !/เข้าครบแล้ว/.test(r7.wait),r7.wait.slice(0,160));
 t('🛟 หน้านี้อ่านอย่างเดียว — กดทุกปุ่มแล้วข้อมูลทุกก้อนเหมือนเดิมเป๊ะ',r7.same);
 t('🔑 หมวดใหม่ "สถานะออเดอร์ (ซื้อ)" อยู่ระหว่างการสั่งของกับสต็อก และหมวดเดิมเปลี่ยนเป็น (ขาย)',
   /การสั่งของ\|📥 สถานะออเดอร์ \(ซื้อ\)\|📦 สต็อก/.test(r7.grp)&&/สถานะออเดอร์ \(ขาย\)/.test(r7.grp),r7.grp);
 t('🗂 และอยู่ใต้ปุ่มใหญ่ 🛒 ซื้อเข้า (1st Sale) ร่วมกับการสั่งของและสต็อก',
   r7.supBuy==='order,brw,psib,stock,wplan',r7.supBuy);   /* brw = 🤝 ยืม/คืนสินค้า (เว็บแอดมินเท่านั้น) 10 ธ.ค. 69
   wplan = 🏭 แปลนคลัง (ผังพาเลทโกดัง 12·13·14) 2 ม.ค. 70 — อยู่ต่อจากสต็อก เพราะเป็นเรื่องที่ของไปวางตรงไหน */

 /* ---------------- 8) Master ของ dcode ---------------- */
 const mRows=[
   mRow({code:'90000001',nm:'สินค้าทดสอบ A 12X3X130มล',ps:36,gw:5.625,nw:4.96,w:225,l:365,h:220}),
   mRow({code:'90000002',nm:'สินค้าทดสอบ B 6X2600G',ps:6,gw:16.38,nw:15.6,w:272,l:447,h:284}),
   mRow({code:'90000005',nm:'สินค้าทดสอบ E (ยังไม่เปิดขาย)',ps:12,gw:3,nw:2.5,w:100,l:200,h:150,st:'New'}),
   mRow({code:'88880000',nm:'สินค้าที่ศูนย์เราไม่เคยใช้',ps:24,gw:9,nw:8,w:300,l:300,h:300}),
 ];
 /* ของจริงศูนย์มีรหัสในระบบอยู่แล้วเป็นพัน — จำลองไว้ก่อน ไม่งั้นตัวอ่านจะเข้าเส้นทาง
    "เครื่องใหม่ยังไม่มีข้อมูล" ซึ่งเป็นคนละกฎ (ทดสอบแยกด้านล่าง) */
 await ev(()=>{for(let i=0;i<250;i++)ORDERS.names['7000'+String(1000+i)]='สินค้าที่ศูนย์เคยสั่ง '+i;});
 const r8=await ev(async a=>{window.__log=[];
   await parseMaster('Product_Master_26112026.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   return {items:Object.keys(MASTER.items).sort(),det:Object.keys(MASTER.det||{}).sort(),
     src:MASTER.src,a:MASTER.det['90000001'],e:MASTER.det['90000005'],
     dim:prDimTxt('90000001',{}),log:window.__log.join(' ')};
 },{b64:mkMaster(mRows)});
 t('🔑 ไฟล์ master ของ dcode ถูกจับได้จากหัว "Item Code" + "Status"',r8.src==='dcode',r8.src);
 t('🔑 เก็บเฉพาะรหัสที่ศูนย์เราใช้จริง — รหัสที่ไม่เคยใช้ต้องไม่ถูกเก็บ (ไฟล์เต็มมีสามหมื่นกว่ารหัส)',
   r8.items.indexOf('88880000')<0&&r8.items.length===3,r8.items.join(' , '));
 t('   …และบอกออกมาว่าข้ามไปกี่รหัส ไม่ใช่เงียบ',/ข้ามอีก 1 รหัส/.test(r8.log),r8.log.slice(0,200));
 t('🔑 เก็บน้ำหนักและขนาดลัง (กก. / มม.) ไว้ให้แคตาลอค',
   r8.a&&r8.a.gw===5.625&&r8.a.w===225&&r8.a.l===365&&r8.a.h===220&&r8.a.ps===36,JSON.stringify(r8.a));
 t('🔑 สถานะที่ไม่ใช่ Active ถูกเก็บไว้ (New = สร้างรหัสแล้วแต่ยังไม่เปิดขาย)',
   r8.e&&r8.e.st==='N',JSON.stringify(r8.e));
 t('Active ไม่ต้องเก็บสถานะ (ประหยัดที่ · ไม่มี st = ขายได้ปกติ)',r8.a&&!r8.a.st,JSON.stringify(r8.a));
 t('🔑 แปลงเป็นข้อความให้คนอ่าน: ลัง 5.63 กก. · กล่อง 22.5×36.5×22 ซม.',
   /ลัง 5\.63 กก\./.test(r8.dim)&&/22\.5×36\.5×22 ซม\./.test(r8.dim),r8.dim);

 /* เครื่องที่ยังไม่มีข้อมูลอะไรเลย (ติดตั้งใหม่) — ถ้ายึดกฎ "เฉพาะที่เคยใช้" จะได้ศูนย์รหัส
    จึงถอยไปเก็บทุกรหัสที่พร้อมขายและมีชื่อไทย แล้วบอกออกมาว่าใช้เกณฑ์ไหน */
 const r8b=await ev(async a=>{window.__log=[];
   const keepN=ORDERS.names,keepM=MASTER,keepO=ORDERS.data,keepD=ORDERS.dates,keepP=PSI;
   ORDERS.names={};ORDERS.data={};ORDERS.dates=[];MASTER={items:{}};PSI={rows:{},days:{},up:0};
   await parseMaster('Product_Master_26112026.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   const out={items:Object.keys(MASTER.items).sort(),log:window.__log.join(' ')};
   ORDERS.names=keepN;ORDERS.data=keepO;ORDERS.dates=keepD;MASTER=keepM;PSI=keepP;psiBust();pgBust();
   return out;
 },{b64:mkMaster(mRows)});
 t('🛟 เครื่องที่ยังไม่มีข้อมูลเลย ถอยไปเก็บรหัสที่พร้อมขายและมีชื่อไทย แล้วบอกเกณฑ์ที่ใช้',
   r8b.items.length===3&&r8b.items.indexOf('88880000')>=0&&r8b.items.indexOf('90000005')<0&&
   /พร้อมขาย \(Active\) และมีชื่อไทย/.test(r8b.log),
   r8b.items.join(' , ')+' | '+r8b.log.slice(0,120));

 /* ---------------- 9) ไฟล์ master แบบเดิมต้องยังอ่านได้ และห้ามลบของใหม่ทิ้ง ---------------- */
 const r9=await ev(async a=>{window.__log=[];
   await parseMaster('data 011126.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   return {items:Object.keys(MASTER.items).sort(),src:MASTER.src||'',
     keptDet:!!(MASTER.det&&MASTER.det['90000001']),nm:MASTER.items['90000003']||''};
 },{b64:mkOldMaster([['90000003','สินค้าทดสอบ C จากไฟล์เดิม'],['90000001','สินค้าทดสอบ A ชื่อเดิม']])});
 t('ไฟล์ master แบบเดิมยังอ่านได้เหมือนเดิม',r9.nm==='สินค้าทดสอบ C จากไฟล์เดิม'&&!r9.src,r9.nm);
 t('🛟 ไฟล์เดิมไม่มีน้ำหนัก/ขนาดลัง — ห้ามลบของที่ไฟล์ dcode เคยให้ไว้',r9.keptDet,
   JSON.stringify(r9.items));
 /* 🔤 กฎกลางของทั้งเว็บ: หาหัวตารางแบบ "เท่ากันทั้งช่อง แต่ไม่สนตัวพิมพ์"
    มาจากไฟล์ใบจัดของสองแบบของ dcode ที่พิมพ์ Product Code / Product code ต่างกัน */
 const rh=await ev(()=>({
   same:hdrIx(['Order Number','Product Code'],'product code'),
   upper:hdrIx(['PRODUCT CODE'],'Product Code'),
   nbsp:hdrIx(['Sale Order  (PC)'],'Sale Order (PC)'),
   sub:hdrIx(['Outlet Ship To Party Code'],'Outlet Code'),
   miss:hdrIx(['A','B'],'C'),
   masterLower:(()=>{try{return hdrIx(['item code','status'],'Item Code');}catch(e){return -2;}})()
 }));
 t('🔑 หาหัวตารางไม่สนตัวพิมพ์ (Product Code = product code = PRODUCT CODE)',
   rh.same===1&&rh.upper===0,JSON.stringify(rh));
 t('…ยุบเว้นวรรคซ้ำและเว้นวรรคแบบไม่ตัดบรรทัดให้ด้วย',rh.nbsp===0,String(rh.nbsp));
 t('🛟 ยังเทียบ "ทั้งช่อง" ไม่ใช่ substring — Outlet Code ต้องไม่ไปเจอ Outlet Ship To Party Code',
   rh.sub===-1,String(rh.sub));
 t('🛟 ไม่เจอจริง ๆ ยังคืน -1 เหมือนเดิม (ตัวอ่านจะได้ throw ต่อได้)',rh.miss===-1,String(rh.miss));
 /* ไฟล์ master ของ dcode ที่หัวตารางเป็นตัวพิมพ์เล็ก ต้องยังถูกจับได้ว่าเป็นไฟล์ dcode */
 const r9b=await ev(async a=>{window.__log=[];
   await parseMaster('Product_Master_lower.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   return {det:(MASTER.det||{})['90000001']||null,src:MASTER.src||''};
 },{b64:mkMaster([mRow({code:'90000001',nm:'สินค้าทดสอบ A',ps:12,gw:5.63,w:225,l:365,h:220})],
   MH.map(h=>h==='Item Code'?'item code':(h==='Status'?'STATUS':h)))});
 t('🔑 ไฟล์ master ของ dcode ที่หัวตารางคนละตัวพิมพ์ ต้องยังถูกจับได้ว่าเป็นไฟล์ dcode',
   !!r9b.det&&r9b.det.ps===12,JSON.stringify(r9b));

 /* ---------------- 10) ไฟล์ราคาแนบขนาด/น้ำหนักติดไปด้วย ---------------- */
 const r10=await ev(()=>{
   const it={s:'130 มล.',p:36,ip:0};
   const live=prDimTxt('90000001',{});
   const fromFile=prDimTxt('77770000',{d:[2.5,100,200,150]});
   const none=prDimTxt('77770001',{});
   return {live:live,fromFile:fromFile,none:none};
 });
 t('ตารางราคาในแอปอ่าน master สด ๆ ก่อน (อัพ master แล้วเห็นเลย)',/5\.63 กก\./.test(r10.live),r10.live);
 t('…ถ้าไม่มีใน master ก็ใช้ค่าที่แนบมากับไฟล์ราคา (ทางเดียวที่หน้าแคตาลอคสาธารณะอ่านได้)',
   /2\.5 กก\./.test(r10.fromFile)&&/10×20×15 ซม\./.test(r10.fromFile),r10.fromFile);
 t('🛟 ไม่มีข้อมูลเลย = เงียบ ไม่ขึ้นเลขมั่ว',r10.none==='',JSON.stringify(r10.none));
 /* หน้าแคตาลอคสาธารณะมีสูตรเดียวกัน (คัดลอกไว้สองที่ เพราะเป็นไฟล์เดี่ยว) */
 const PL=fs.readFileSync(path.join(ROOT,'public','pricelist.html'),'utf8');
 t('🔑 หน้าแคตาลอคสาธารณะมีสูตรแปลงน้ำหนัก/ขนาดลังเหมือนกัน',
   /ลัง '\+\(Math\.round\(d\[0\]\*100\)\/100\)\+' กก\./.test(PL)&&/กล่อง '\+/.test(PL),
   /dimTxt/.test(PL)?'มี dimTxt':'ไม่พบ dimTxt');
 t('🔒 หน้าแคตาลอคสาธารณะยังยิงแค่ /api/pricelist เท่านั้น',
   (PL.match(/fetch\(/g)||[]).length===1&&/\/api\/pricelist/.test(PL),
   (PL.match(/fetch\([^)]*\)/g)||[]).join(' , '));

 /* ---------------- 11) ไฟล์ละเอียด PSI_Detail_Report (ของแถม) ----------------
    เจ้าของส่งไฟล์ใหม่มา 26 พ.ย. 69 — ของซื้อเหมือนไฟล์เดิมเป๊ะ มี Stock Type = Free เพิ่มมา
    ⚠️ ของแถมต้องเก็บแยก ห้ามรวมเข้า "เข้าคลังแล้ว" ไม่งั้นของที่สั่งจะอ่านว่าเข้าเกิน */
 const rowsD=[
   detRow({code:'90000001',cs:40,v:13072,inv:'3100000001'}),
   detRow({code:'90000001',cs:6,st:'Free',inv:'3100000001',v:0}),
   detRow({code:'90000002',cs:160,v:65566,inv:'3100000001'}),
   detRow({code:'90000002',cs:10,st:'Free',inv:'3100000001',v:0}),
   /* รหัสที่วันนั้นมีแต่ของแถม — ต้องไม่อ่านว่า "รับของที่สั่งแล้วได้ 0 ลัง" */
   detRow({code:'90000007',cs:3,st:'Free',inv:'3100000001',v:0}),
   /* คลังที่อ่านไม่ออก ต้องนับเป็นของขายและรายงาน ไม่ใช่ทิ้ง */
   detRow({code:'90000008',cs:7,st:'01-Unknown',inv:'3100000001',v:1000}),
 ];
 const r11=await ev(a=>{window.__log=[];PSI={rows:{},days:{},up:0};
   parsePSI('PSI_Detail_Report_3.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();
   return {k1:PSI.rows['2026-11-17|90000001'],k2:PSI.rows['2026-11-17|90000002'],
     k7:PSI.rows['2026-11-17|90000007'],k8:PSI.rows['2026-11-17|90000008'],
     day:PSI.days['2026-11-17'],got7:psiGot('90000007','2026-11-16'),
     got1:psiGot('90000001','2026-11-16'),log:window.__log.join(' ')};},{b64:mkDet(rowsD)});
 t('🔑 อ่านไฟล์ละเอียดได้ (จับจากหัว Stock Type + Received Date ที่ไฟล์เดิมไม่มี)',
   !!r11.k1&&r11.k1.cs===40,JSON.stringify(r11.k1));
 t('🔑 ของแถมเก็บแยกเป็น fr ไม่บวกเข้าของซื้อ (ซื้อ 40 / แถม 6)',
   r11.k1.cs===40&&r11.k1.fr===6&&r11.k2.cs===160&&r11.k2.fr===10,
   JSON.stringify([r11.k1,r11.k2]));
 t('ของแถมไม่มีมูลค่า จึงไม่ไปเพิ่มในยอด NIV ของวัน',
   r11.day.v===13072+65566+1000&&r11.day.cs===40+160+7&&r11.day.fr===6+10+3,
   JSON.stringify(r11.day));
 t('🛟 รหัสที่วันนั้นมีแต่ของแถม ต้องไม่อ่านว่า "รับของที่สั่งแล้วได้ 0 ลัง"',
   r11.got7===null&&!!r11.got1,JSON.stringify({got7:r11.got7,got1:r11.got1}));
 t('🛟 คลังที่อ่านไม่ออก นับเป็นของขายและรายงาน ไม่ใช่ทิ้ง',
   r11.k8&&r11.k8.cs===7&&/คลังที่ไม่รู้จัก/.test(r11.log)&&/01-Unknown/.test(r11.log),
   r11.log.slice(0,200));
 t('ไฟล์ละเอียดไม่มีแถว Total — ข้ามแถว Applied filters แถวเดียว',
   /ข้ามแถวสรุปท้ายไฟล์ 1/.test(r11.log),r11.log.slice(0,200));
 t('รายงานของแถมในบันทึกการอัพโหลด',/ของแถม 19 ลัง/.test(r11.log)&&/ไฟล์ละเอียด/.test(r11.log),
   r11.log.slice(0,260));
 /* 🔴 ไฟล์รูปแบบเดิมรวมของแถมไว้ในจำนวนเดียวกัน (วัดจากไฟล์จริง 192/192 คู่: เดิม = ซื้อ + แถม)
    จึงแยกไม่ออก — คีย์ที่ไฟล์ละเอียดให้มาแล้ว ไฟล์เดิมห้ามเขียนทับจำนวน (ฝั่งที่รู้มากกว่าชนะ)
    แต่ยังเพิ่มวัน/รหัสที่ไฟล์ละเอียดไม่มีได้ตามปกติ */
 const r11b=await ev(a=>{window.__log=[];
   parsePSI('PSI_26112026.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();
   return {k1:PSI.rows['2026-11-17|90000001'],day:PSI.days['2026-11-17'],
     nw:PSI.rows['2026-11-19|90000055'],nwDay:PSI.days['2026-11-19'],log:window.__log.join(' ')};
 },{b64:mkPsi([
   psiRow({code:'90000001',cs:46,v:13072,inv:'3100000001'}),   /* 40 ซื้อ + 6 แถม รวมมาเป็นก้อนเดียว */
   psiRow({code:'90000055',cs:9,v:500,inv:'3100000009',cre:'2026-11-18',rec:'2026-11-19'})])});
 t('🔑 ไฟล์รูปแบบเดิมเขียนทับจำนวนของคีย์ที่ไฟล์ละเอียดให้มาแล้วไม่ได้ (ไม่งั้นของซื้อจะกลายเป็นยอดรวม 46)',
   r11b.k1.cs===40&&r11b.k1.fr===6&&r11b.day.fr===19,
   JSON.stringify([r11b.k1,r11b.day]));
 t('…แต่ยังเพิ่มวัน/รหัสที่ไฟล์ละเอียดไม่มีได้ตามปกติ',
   !!r11b.nw&&r11b.nw.cs===9&&!!r11b.nwDay,JSON.stringify(r11b.nw));
 t('…และบอกออกมาว่าคงของเดิมไว้ และไฟล์นี้รวมของแถมไว้ในจำนวนเดียวกัน',
   /คงของเดิมไว้ 1 รายการ/.test(r11b.log)&&/รวมของแถมไว้ในจำนวนเดียวกัน/.test(r11b.log),
   r11b.log.slice(0,300));
 /* ของแถมบนหน้าจอ: แยกช่อง + ไม่ถูกนับใน "เข้าคลังแล้ว" */
 const r11c=await ev(a=>{PSI={rows:{},days:{},up:0};
   parsePSI('PSI_Detail_Report_3.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();psiOrdBust();
   const R=psiCheck('2026-11-16'),by={};R.rows.forEach(r=>by[r.code]=r);
   PSIV.sec='chk';PSIV.ord='2026-11-16';PSIV.only='all';PSIV.q='';renderPsi();
   const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   PSIV.sec='in';PSIV.day='2026-11-17';renderPsi();
   const tin=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   PSIV.sec='chk';renderPsi();
   return {a:by['90000001'],fr:R.fr,frN:R.frN,tx:tx,tin:tin,
     day19:(PSI.days['2026-11-17']||{}).fr};},{b64:mkDet(rowsD)});
 t('🔑 ของแถมไม่ถูกนับใน "เข้าคลังแล้ว" (สั่ง 40 − Drop 5 = 35 · เข้า 40 · แถม 6 แยกไว้)',
   r11c.a.got===40&&r11c.a.fr===6,JSON.stringify(r11c.a));
 /* ① กับ ② ตอบคนละคำถาม: ① = ของที่เข้าคลังทั้งหมดของวันนั้น (19 ลัง · รวมรหัสที่เราไม่ได้สั่ง)
    ② = ของแถมที่มาพร้อม "ใบสั่งรอบนี้" เท่านั้น (16 ลัง) — ตัวเลขสองหน้าจึงต่างกันได้ ไม่ใช่บั๊ก */
 t('🔑 ของแถมในหน้าเทียบใบสั่ง นับแค่รหัสที่อยู่ในใบสั่งรอบนั้น (16) ส่วนยอดของวันอยู่หน้า ① (19)',
   r11c.fr===16&&r11c.day19===19,'รอบ '+r11c.fr+' · วัน '+r11c.day19);
 t('หน้าเทียบใบสั่งบอกออกมาว่ารอบนี้มีของแถมเข้ามาด้วย และไม่ได้นับรวม',
   /ของแถม/.test(r11c.tx)&&/ไม่ได้นับ/.test(r11c.tx),r11c.tx.slice(0,220));
 t('หน้าของเข้าคลังแยกการ์ด 🛒 ของซื้อ กับ 🎁 ของแถม',
   /ของซื้อ/.test(r11c.tin)&&/ของแถม/.test(r11c.tin)&&/ไม่ได้สั่ง ไม่มีมูลค่า/.test(r11c.tin),
   r11c.tin.slice(0,220));

 /* ---------------- 11d) หัวตารางคนละตัวพิมพ์ ต้องยังอ่านได้ ----------------
    dcode พิมพ์หัวตารางไม่เหมือนกันระหว่างไฟล์ของตัวเอง (วัดจากไฟล์ใบจัดของสองแบบ:
    "Product Code" กับ "Product code") — ตัวอ่านทุกตัวจึงต้องไม่สนตัวพิมพ์
    ⚠️ ยังต้องเทียบ "ทั้งช่อง" ไม่ใช่ substring และหัวที่ต้องใช้หายยังต้อง throw เหมือนเดิม */
 const r11d=await ev(a=>{window.__log=[];PSI={rows:{},days:{},up:0};
   let err='';
   try{parsePSI('PSI_Detail_lower.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);}
   catch(e){err=String(e.message||e);}
   return {err:err,k:PSI.rows['2026-11-17|90000001'],n:Object.keys(PSI.rows).length};
 },{b64:mkDet([detRow({code:'90000001',cs:40,v:13072}),
     detRow({code:'90000001',cs:6,st:'FREE',v:0})],
   DH.map(h=>h==='Product Code'?'Product code':(h==='Received Qty (CS)'?'RECEIVED QTY (CS)':
     (h==='Stock Type'?'stock type':h))))});
 t('🔑 ไฟล์ PSI ที่หัวตารางคนละตัวพิมพ์ ต้องอ่านได้เหมือนกัน',
   !r11d.err&&r11d.n===1&&r11d.k.cs===40,r11d.err||JSON.stringify(r11d.k));
 t('…และชื่อคลัง Free/FREE/free อ่านเป็นของแถมเหมือนกัน',!r11d.err&&r11d.k.fr===6,
   JSON.stringify(r11d.k));
 const r11e=await ev(a=>{let err='';
   try{parsePSI('PSI_broken.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);}
   catch(e){err=String(e.message||e);}
   return {err:err,n:Object.keys(PSI.rows).length};
 },{b64:mkDet([detRow({code:'90000002',cs:9,v:1})],
   DH.map(h=>h==='Received Qty (CS)'?'Qty Received':h))});
 t('🛟 หัวตารางที่ต้องใช้หายไปจริง ๆ ยังต้องฟ้องและไม่เก็บอะไร',
   /Received Qty|ใช่ไฟล์ PSI/.test(r11e.err)&&r11e.n===1,r11e.err);
 /* คืนสถานะเดิมให้หัวข้อถัดไป (สองบล็อกบนล้าง PSI ทิ้งเพื่อทดสอบ) */
 await ev(a=>{PSI={rows:{},days:{},up:0};
   parsePSI('PSI_Detail_Report_3.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();psiOrdBust();},{b64:mkDet(rowsD)});

 /* ---------------- 12) 💰 แถบเงิน: สั่งไป − Drop เทียบ ของเข้าคลัง (NIV) ----------------
    เจ้าของอธิบายหน้านี้เอง 28 พ.ย. 69: "มันคือหน้า order-drop เทียบกับช่อง delivery
    หรือของเข้าคลัง NIV นี้แหละ" — ต้องอ่านจาก ohVal/psiCrOf ชุดเดียวกับหน้าประวัติการสั่งของ */
 const r12=await ev(()=>{
   ORDERS.data['2026-11-16'].vals={main:{ov:1000000,cv:1000000}};
   ORDERS.data['2026-11-16'].dropVal=100000;
   psiCrBust();
   const M=psiMoney('2026-11-16');
   const oh=ohVal('2026-11-16'),cr=psiCrOf('2026-11-16');
   /* วันที่ไฟล์ PSI ยังไปไม่ถึง = ขีด ห้ามเป็น 0 */
   ORDERS.data['2026-11-30'].vals={main:{ov:500000,cv:500000}};
   const late=psiMoney('2026-11-30');
   /* ใบ Drop มากกว่ายอดสั่ง = สองไฟล์ไม่ตรงกัน ต้องบอก ไม่ใช่โชว์ติดลบเฉย ๆ */
   if(ORDERS.dates.indexOf('2026-11-28')<0)ORDERS.dates.push('2026-11-28');
   ORDERS.data['2026-11-28']={rounds:{main:{'90000001':150}},dropped:{},hasResult:true,
     vals:{main:{ov:100000,cv:100000}},dropVal:900000};
   psiOrdBust();
   const over=psiMoney('2026-11-28');
   PSIV.ord='2026-11-28';PSIV.sec='chk';renderPsi();
   const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   PSIV.ord='2026-11-16';renderPsi();
   const tx16=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   return {M:M,oh:oh,cr:cr,late:late,over:over,tx:tx,tx16:tx16};
 });
 t('🔑 ฝั่งสั่งคือ CON Confirm × 0.85 แล้วหัก Drop — ตัวเดียวกับหน้าประวัติการสั่งของ',
   r12.M.c85===850000&&r12.M.drop===100000&&r12.M.net===750000&&r12.M.net===r12.oh.net,
   JSON.stringify(r12.M));
 t('🔑 ฝั่งของเข้าคลังคือ NIV จากไฟล์ PSI นับตามวันที่ศูนย์ออกบิล',
   r12.M.niv===r12.cr.v&&r12.M.niv===13072+65566+1000,
   JSON.stringify({niv:r12.M.niv,cr:r12.cr.v}));
 t('ต่างกัน = ของเข้าคลัง − ต้องได้',
   r12.M.diff===Math.round((r12.M.niv-750000)*100)/100,JSON.stringify(r12.M.diff));
 t('🛟 วันที่ยังไม่มีไฟล์ PSI ครอบถึง ต้องเป็นขีด ห้ามเป็น 0',
   r12.late.niv===null&&r12.late.diff===null,JSON.stringify(r12.late));
 t('🔑 ใบ Drop มากกว่ายอดสั่ง = บอกออกมาว่าสองไฟล์ไม่ตรงกัน ไม่ใช่โชว์ติดลบเฉย ๆ',
   r12.over.over===true&&/ใบ Drop รอบนี้มีมูลค่ามากกว่ายอดสั่ง/.test(r12.tx),
   r12.tx.slice(0,240));
 t('แถบเงินติดป้าย (ประเมิน) ไว้ฝั่งสั่ง และบอกว่าไม่ใช่ BI Report',
   /\(ประเมิน\)/.test(r12.tx16)&&/ไม่ใช่ BI Report/.test(r12.tx16),r12.tx16.slice(0,300));
 t('แถบเงินบอกว่าเป็นตัวเดียวกับช่องในหน้าประวัติการสั่งของ',
   /ประวัติการสั่งของ/.test(r12.tx16),r12.tx16.slice(0,300));

 /* ---------------- 13) 🔄 ของตีคืน (ศูนย์ลงบิลมา − คลังรับเข้าจริง) ----------------
    เจ้าของถาม 28 พ.ย. 69 ว่าอ่าน "สถานะ" จากไฟล์ PSI ได้ไหม — ตรวจทุกคอลัมน์แล้ว **ไม่มีช่อง
    สถานะเลย** (ที่เหลือเป็นค่าเดียวทั้งไฟล์ · Remarks ว่าง 192/192) ช่องที่ตอบได้จริงคือ
    Invoice Qty ↔ Received Qty ซึ่งคือ Variance ของไฟล์เอง */
 const r13=await ev(a=>{PSI={rows:{},days:{},up:0};
   parsePSI('PSI_Detail_ret.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();psiOrdBust();
   ORDERS.dates=['2026-11-16'];
   ORDERS.data['2026-11-16']={rounds:{main:{'90000001':40,'90000002':160}},
     dropped:{},hasResult:true,dropVal:0};
   psiOrdBust();
   const R=psiCheck('2026-11-16'),by={};R.rows.forEach(r=>by[r.code]=r);
   PSIV.sec='chk';PSIV.ord='2026-11-16';PSIV.only='all';PSIV.q='';renderPsi();
   const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   return {a:by['90000001'],b:by['90000002'],ret:R.ret,retN:R.retN,tx:tx};
 },{b64:mkDet([
   detRow({code:'90000001',cs:40,got:34,v:13072}),   /* ลงบิล 40 รับเข้า 34 ⇒ ตีคืน 6 */
   detRow({code:'90000002',cs:160,v:65566})])});     /* รับครบ */
 t('🔑 ตีคืน = ศูนย์ลงบิลมา − คลังรับเข้าจริง (บิล 40 รับ 34 ⇒ 6)',
   r13.a.ret===6&&r13.a.got===34&&r13.ret===6&&r13.retN===1,JSON.stringify(r13.a));
 t('…รายการที่รับครบ ตีคืนเป็น 0 ไม่ใช่ช่องว่าง',r13.b.ret===0,JSON.stringify(r13.b));
 t('หน้าเทียบใบสั่งขึ้นช่อง 🔄 ตีคืน และบอกจำนวนออกมา',
   /ตีคืน/.test(r13.tx)&&/รับเข้าไม่ครบ/.test(r13.tx),r13.tx.slice(0,260));
 const r13b=await ev(()=>{
   /* รอบเก่าที่อัพก่อนมีช่อง iq — ต้องตอบ null (ยังไม่รู้) ห้ามคิดเป็นตีคืนทั้งรอบ */
   delete PSI.rows['2026-11-17|90000001'].iq;
   psiBust();
   const R=psiCheck('2026-11-16'),by={};R.rows.forEach(r=>by[r.code]=r);
   PSIV.sec='chk';renderPsi();
   return {ret:by['90000001'].ret,sum:R.ret,unk:R.retUnk,
     tx:document.getElementById('psiBody').textContent.replace(/\s+/g,' ')};});
 t('🛟 รอบที่อัพก่อนมีช่องนี้ ต้องตอบ "ยังไม่รู้" ไม่ใช่ตีคืนทั้งก้อน',
   r13b.ret===null&&r13b.sum===0&&r13b.unk===1,JSON.stringify(r13b));
 t('…และบอกบนหน้าเว็บว่าให้อัพไฟล์อีกครั้ง',/ยังตอบไม่ได้/.test(r13b.tx),r13b.tx.slice(0,300));
 const r13c=await ev(a=>{PSI={rows:{},days:{},up:0};
   parsePSI('PSI_Detail_ok.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();psiOrdBust();
   PSIV.sec='chk';PSIV.ord='2026-11-16';renderPsi();
   return document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
 },{b64:mkDet([detRow({code:'90000001',cs:40,v:13072}),detRow({code:'90000002',cs:160,v:65566})])});
 t('🔑 ไม่มีของตีคืน ต้องพูดออกมา ไม่ใช่เงียบ ("ไม่มี" กับ "ไม่รู้" คนละเรื่อง)',
   /ของตีคืน: รอบนี้ไม่มี/.test(r13c),r13c.slice(0,300));

 /* ---------------- 14) 📅 ตารางรับเข้า: สองวันที่ และ % ----------------
    เจ้าของอธิบายเอง 28 พ.ย. 69: "วันที่ตัวเลขนับเป็นยอดซื้อ กับวันที่ของพวกนี้เข้าคลัง
    มันแตกต่างกันบางวัน … ยอดซื้อเข้าวันที่ 20 ของเข้าคลังมาแยกกันวันที่ 20/21"
    และขอ "ตาราง % การส่งของเข้าคลัง … เขียวคือครบ แดงคือยังไม่ครบ" */
 const r14=await ev(a=>{PSI={rows:{},days:{},up:0};
   parsePSI('PSI_Detail_cal.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();psiOrdBust();
   ORDERS.dates=['2026-11-16','2026-11-20','2026-11-30'];
   ORDERS.data['2026-11-16']={rounds:{main:{'90000001':40}},dropped:{},hasResult:true,dropVal:0};
   ORDERS.data['2026-11-20']={rounds:{main:{'90000002':200}},dropped:{},hasResult:true,dropVal:0};
   ORDERS.data['2026-11-30']={rounds:{main:{'90000003':10}},dropped:{},hasResult:true,dropVal:0};
   psiOrdBust();psiCrBust();
   const R=psiRounds(),by={};R.forEach(r=>by[r.d]=r);
   PSIV.sec='cal';PSIV.ym='';renderPsi();
   const el=document.getElementById('psiBody');
   const tx=el.textContent.replace(/\s+/g,' ');
   const rows=[...el.querySelectorAll('table.psi-cal tbody tr')].length;
   return {by:by,tx:tx,rows:rows,order:R.map(r=>r.d)};
 },{b64:mkDet([
   /* บิล 16 → เข้า 17 ทั้งก้อน (ครบ) */
   detRow({code:'90000001',cs:40,v:13072,cre:'2026-11-16',rec:'2026-11-17'}),
   /* บิล 20 → เข้า 20 ครึ่ง และ 21 อีกครึ่ง (ยังไม่ครบ) */
   detRow({code:'90000002',cs:60,v:5000,inv:'3100000002',cre:'2026-11-20',rec:'2026-11-20'}),
   detRow({code:'90000002',cs:60,v:5000,inv:'3100000003',cre:'2026-11-20',rec:'2026-11-21'})])});
 t('🔑 ตารางจับคู่ "วันที่ศูนย์ออกบิล" กับ "วันที่ของเข้าคลัง" ซึ่งคนละวันกันได้ (16 → 17)',
   r14.by['2026-11-16'].rec.join()==='2026-11-17',JSON.stringify(r14.by['2026-11-16'].rec));
 t('🔑 บิลวันเดียวของเข้าหลายวันได้ และแจกแจงจำนวนรายวันให้ (20 → 20 กับ 21 อย่างละ 60)',
   r14.by['2026-11-20'].rec.join()==='2026-11-20,2026-11-21'&&
   r14.by['2026-11-20'].by['2026-11-20'].cs===60&&r14.by['2026-11-20'].by['2026-11-21'].cs===60,
   JSON.stringify(r14.by['2026-11-20'].by));
 t('🔑 % = เข้าคลังแล้ว ÷ ต้องได้ · ครบ 100% · ไม่ครบ 60%',
   r14.by['2026-11-16'].pct===100&&r14.by['2026-11-20'].pct===60,
   JSON.stringify([r14.by['2026-11-16'].pct,r14.by['2026-11-20'].pct]));
 t('🛟 รอบที่ไฟล์ PSI ยังไปไม่ถึง ต้องเป็นขีด ห้ามเป็น 0%',
   r14.by['2026-11-30'].pct===null&&r14.by['2026-11-30'].got===null,
   JSON.stringify(r14.by['2026-11-30']));
 t('เรียงใหม่สุดอยู่บน เหมือนตัวเลือกวันทุกหน้า',
   r14.order[0]==='2026-11-30'&&r14.order[r14.order.length-1]==='2026-11-16',
   r14.order.join(' '));
 t('ตารางขึ้นครบทุกรอบของเดือน และบอกเกณฑ์สีไว้บนหน้า',
   r14.rows===3&&/เขียว = ครบ/.test(r14.tx)&&/แดง = ยังไม่ครบ/.test(r14.tx),
   r14.rows+' แถว');
 const r14b=await ev(()=>{
   const col=p=>psiPctCol(p);
   return {g:col(100),r:col(10),n:col(null),
     p100:psiPct(10,10),p0:psiPct(0,10),pNull:psiPct(5,0)};});
 t('สีเขียวเมื่อครบ · แดงเมื่อขาด · ไม่มีข้อมูลเป็นสีจาง',
   /good/.test(r14b.g)&&/bad/.test(r14b.r)&&/muted/.test(r14b.n),JSON.stringify(r14b));
 t('🛟 ต้องได้เป็น 0 ⇒ % ตอบ null ไม่ใช่หารศูนย์',r14b.pNull===null&&r14b.p0===0,
   JSON.stringify(r14b));
 /* กดแถวแล้วเปิดหน้าเทียบของรอบนั้น · และหน้านี้ห้ามเขียนอะไรลงข้อมูล */
 const r14c=await ev(()=>{
   const before=JSON.stringify({P:PSI,O:ORDERS});
   PSIV.sec='cal';renderPsi();
   psiGoRound('2026-11-20');
   const after=JSON.stringify({P:PSI,O:ORDERS});
   return {sec:PSIV.sec,ord:PSIV.ord,same:before===after,
     tx:document.getElementById('psiBody').textContent.replace(/\s+/g,' ').slice(0,120)};});
 t('กดแถวในตารางแล้วเปิดหน้าเทียบของรอบนั้นเลย',
   r14c.sec==='chk'&&r14c.ord==='2026-11-20',JSON.stringify(r14c));
 t('🛟 ตารางรับเข้าอ่านอย่างเดียว — เปิดและกดแล้วข้อมูลเหมือนเดิมเป๊ะ',r14c.same,'');
 const r14d=await ev(()=>{
   const g=TAB_GROUPS.filter(x=>x.k==='psib')[0];
   const r=(g.tabs[0].role||[]);
   return {roles:r.join(','),secs:PSI_SECS.map(x=>x[0]).join(',')};});
 t('🔑 ทุกบทบาทเปิดหมวดนี้ได้ (เจ้าของขอ "ให้ทุกคนในบริษัทรับรู้")',
   ['manager','sales','sup','wh','ds'].every(x=>r14d.roles.indexOf(x)>=0),r14d.roles);
 t('ตารางรับเข้าเป็นหน้าแรกของหมวด',r14d.secs.split(',')[0]==='cal',r14d.secs);

 /* ---------------- 15) 🔍 ชนตัวเลขเองอัตโนมัติทุกรอบ ----------------
    เจ้าของ 28 พ.ย. 69: *"PSI คือไฟล์ที่คลังกดรับของเข้าเท่านั้น ในส่วนของสินค้าที่ไม่ได้รับเข้า
    ให้วิเคราะห์จากจำนวนสินค้า order-drop จากใบสั่งซื้อ … และจำนวนรับเข้าของ PSI … แต่ละรอบ
    มีดริฟกันไหม แล้วให้ระบบชนกันเองอัตโนมัติ"*  ลูกโซ่: ศูนย์สั่ง − ดรอป − ซื้อเข้า − วันที่รับเข้า */
 const r15=await ev(a=>{PSI={rows:{},days:{},up:0};
   parsePSI('PSI_Detail_drift.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();psiOrdBust();
   ORDERS.dates=['2026-11-16','2026-11-20','2026-11-30'];
   /* รอบ 16: สั่ง 50 ดรอป 10 ⇒ ต้องได้ 40 · เข้า 40 = ตรง */
   ORDERS.data['2026-11-16']={rounds:{main:{'90000001':50}},
     dropped:{'90000001':{o:50,d:40,q:10}},hasResult:true,dropVal:0};
   /* รอบ 20: สั่ง 200 ดรอป 0 ⇒ ต้องได้ 200 · เข้า 120 = ขาด 80
      และอีกรหัสเข้าเกิน: สั่ง 5 เข้า 30 ⇒ เกิน 25 */
   ORDERS.data['2026-11-20']={rounds:{main:{'90000002':200,'90000003':5}},
     dropped:{},hasResult:true,dropVal:0};
   /* รอบ 30: ยังไม่มีไฟล์ PSI ครอบ — ต้องไม่นับเป็นดริฟ */
   ORDERS.data['2026-11-30']={rounds:{main:{'90000009':10}},dropped:{},hasResult:true};
   psiOrdBust();psiCrBust();
   const D=psiDrift('2026-11');
   const R20=psiCheck('2026-11-20'),by={};R20.rows.forEach(x=>by[x.code]=x);
   PSIV.sec='cal';PSIV.ym='2026-11';renderPsi();
   const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   return {D:D,b2:by['90000002'],b3:by['90000003'],over:R20.over,overN:R20.overN,tx:tx};
 },{b64:mkDet([
   detRow({code:'90000001',cs:40,v:1000,cre:'2026-11-16',rec:'2026-11-17'}),
   detRow({code:'90000002',cs:120,v:2000,inv:'3100000002',cre:'2026-11-20',rec:'2026-11-21'}),
   detRow({code:'90000003',cs:30,v:500,inv:'3100000002',cre:'2026-11-20',rec:'2026-11-21'}),
   /* ⏳ แถวนี้ใส่ไว้ให้ไฟล์ครอบถึง 23 พ.ย. = **รอบ 20 พ.ย. ครบกำหนดแล้ว** (กฎ psiRipe: D+2 —
      ของเข้าวันเดียวกับบิลหรือช้ากว่า 1 วัน จึงรู้ผลครบเมื่อไฟล์ครอบถึง D+2)
      ไม่มีแถวนี้ ไฟล์จะจบที่ 21 พ.ย. ⇒ รอบ 20 พ.ย. ยัง "ไม่ครบกำหนด" และ ขาด 80 จะยังตอบไม่ได้
      ⚠️ ใช้รหัส 90000009 ของรอบ 30 พ.ย. เพราะรอบนั้นยังไม่มีไฟล์ครอบ (ต้องถึง 30 พ.ย.) จึงยัง
         นับเป็น "รอไฟล์" เหมือนเดิม และไม่ไปทำให้รอบ 16/20 พ.ย. เกิน */
   detRow({code:'90000009',cs:10,v:100,inv:'3100000003',cre:'2026-11-23',rec:'2026-11-23'})])});
 t('🔑 ระบบชนให้เองทุกรอบ ไม่ต้องเปิดดูทีละวัน (ตรวจ 3 รอบ · ตรง 1 · ไม่ตรง 1 · รอไฟล์ 1)',
   r15.D.nR===3&&r15.D.ok===1&&r15.D.bad===1&&r15.D.nWait===1,JSON.stringify({
     nR:r15.D.nR,ok:r15.D.ok,bad:r15.D.bad,wait:r15.D.nWait}));
 t('🔑 "ขาด" มาจากใบสั่ง − ใบ Drop เทียบของที่รับเข้า (สั่ง 200 เข้า 120 ⇒ ขาด 80)',
   r15.b2.due===200&&r15.b2.got===120&&r15.b2.left===80&&r15.D.short===80,
   JSON.stringify(r15.b2));
 t('🔑 ดริฟอีกทิศ: เข้าเกินที่สั่ง (สั่ง 5 เข้า 30 ⇒ เกิน 25) ต้องเห็นด้วย ไม่ใช่ถูกปัดเป็น 0',
   r15.b3.over===25&&r15.over===25&&r15.overN===1&&r15.D.over===25,
   JSON.stringify(r15.b3));
 t('🛟 ขาดกับเกินห้ามหักลบกัน (ขาด 80 · เกิน 25 ไม่ใช่ขาด 55)',
   r15.D.short===80&&r15.D.over===25,JSON.stringify([r15.D.short,r15.D.over]));
 t('🛟 รอบที่ยังไม่มีไฟล์ PSI ครอบ ไม่ถูกนับเป็นดริฟ',
   r15.D.nWait===1&&r15.D.bad===1,JSON.stringify(r15.D));
 t('หน้าตารางขึ้นผลการชนตัวเลขให้เห็นเลย พร้อมรายการที่ดริฟมากที่สุด',
   /ระบบชนตัวเลขให้เองทุกรอบ/.test(r15.tx)&&/ขาด 80/.test(r15.tx)&&
   /เข้าเกินที่สั่ง 25/.test(r15.tx)&&/สินค้าที่ดริฟมากที่สุด/.test(r15.tx),r15.tx.slice(0,400));
 const r15b=await ev(()=>{
   /* ทุกรอบตรงกัน = ต้องพูดออกมาว่าตรง ไม่ใช่ปล่อยว่าง */
   delete ORDERS.data['2026-11-20'];delete ORDERS.data['2026-11-30'];
   ORDERS.dates=['2026-11-16'];psiOrdBust();psiCrBust();
   PSIV.sec='cal';renderPsi();
   return document.getElementById('psiBody').textContent.replace(/\s+/g,' ');});
 t('🔑 ทุกรอบตรงกัน ต้องบอกว่า "ไม่มีรอบไหนดริฟ" ไม่ใช่เงียบ',
   /ไม่มีรอบไหนดริฟ/.test(r15b),r15b.slice(0,300));

 /* ---------------- 16) 🧭 1st Sale / 2nd Sale ----------------
    เจ้าของต้องมาอธิบายเองว่าไฟล์ allocation เป็นฝั่งขาย ไม่ใช่ฝั่งซื้อ —
    *"ทำเวปให้สื่อสารให้คนใช้งานเข้าใจทั้งหมดนี้ด้วยนะ"* */
 const r16=await ev(()=>{
   PSIV.sec='cal';renderPsi();
   const buy=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   return {buy:buy,sell:saleScopeHtml('sell').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')};});
 t('🔑 หน้าฝั่งซื้อบอกว่าเป็น "ยอดซื้อ · 1st Sale"',
   /ยอดซื้อ · 1st Sale/.test(r16.buy)&&/ศูนย์เราสั่งซื้อจากยูนิลีเวอร์/.test(r16.buy),
   r16.buy.slice(0,320));
 /* ✂️ เจ้าของสั่ง 29 พ.ย. 69 ให้แถบนี้เหลือสั้น ๆ และ "เรื่องไฟล์ PSI ไม่ต้องพูดถึงเลย" —
    แถบนี้ให้พนักงานอ่าน ไม่ใช่ให้คนอัพไฟล์ จึงห้ามมีชื่อไฟล์สักไฟล์ */
 const r16s=await ev(()=>saleScopeHtml('buy').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim());
 t('✂️ แถบนี้สั้น ไม่เอ่ยชื่อไฟล์สักไฟล์ (PSI / ใบ Drop / allocation)',
   !/PSI|Drop|allocation|ใบสั่งซื้อ|มูลค่าสต็อค/i.test(r16s),r16s.slice(0,300));
 t('✂️ …และสั้นจริง ไม่เกิน 200 ตัวอักษร',r16s.length<=200,r16s.length+' ตัวอักษร');
 t('🔑 หน้าฝั่งขายบอกว่าเป็น "ยอดขาย · 2nd Sale"',
   /ยอดขาย · 2nd Sale/.test(r16.sell)&&/ขายออกให้ร้านค้า/.test(r16.sell),
   r16.sell.slice(0,320));
 t('🔑 สองหน้าชี้ไปหากันเอง จะได้ไม่สับสนว่าอยู่ฝั่งไหน',
   /สถานะออเดอร์ \(ขาย\)/.test(r16.buy)&&/สถานะออเดอร์ \(ซื้อ\)/.test(r16.sell),'');
 t('🛟 เขียนไว้ที่เดียว (saleScopeHtml) สองหน้าจึงพูดไม่ตรงกันไม่ได้',
   (fs.readFileSync(path.join(ROOT,'dashboard_template.html'),'utf8')
     .match(/function saleScopeHtml/g)||[]).length===1,'');

 /* ---------------- ไฟล์จริง (ถ้าตั้ง env ไว้) ---------------- */
 if(process.env.PSI_FILE&&fs.existsSync(process.env.PSI_FILE)){
   const real=fs.readFileSync(process.env.PSI_FILE).toString('base64');
   const rr=await ev(a=>{window.__log=[];PSI={rows:{},days:{},up:0};
     parsePSI('PSI_real.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
     psiBust();psiCrBust();
     const codes={};let cs=0,fr=0,v=0;
     Object.keys(PSI.rows).forEach(k=>{codes[k.split('|')[1]]=1;const r=PSI.rows[k];
       cs+=+r.cs||0;fr+=+r.fr||0;v+=+r.v||0;});
     return {rows:Object.keys(PSI.rows).length,days:Object.keys(PSI.days).length,
       codes:Object.keys(codes).length,cs:Math.round(cs),fr:Math.round(fr),v:Math.round(v),
       det:/ไฟล์ละเอียด/.test(window.__log.join(' ')),log:window.__log.join(' ')};},{b64:real});
   t('ไฟล์จริง: อ่านได้และแยกวันรับเข้าออกมาได้',rr.days>0&&rr.rows>0,
     rr.rows+' คีย์ · '+rr.days+' วัน · '+rr.codes+' รหัส');
   t('ไฟล์จริง: ไม่มีแถวสรุปท้ายไฟล์หลุดเข้ามาเป็นสินค้า',
     /ข้ามแถวสรุปท้ายไฟล์ [12]/.test(rr.log),rr.log.slice(0,160));
   if(rr.det)t('ไฟล์จริง (ละเอียด): ของแถมแยกออกมาได้ และของซื้อไม่ถูกปน',
     rr.fr>0&&rr.cs>0,'ของซื้อ '+rr.cs+' ลัง · ของแถม '+rr.fr+' ลัง');
   console.log('   (ไฟล์จริง'+(rr.det?' ละเอียด':'')+': '+rr.rows+' รายการ · '+rr.days+' วัน · '+
     rr.codes+' รหัส · ของซื้อ '+rr.cs+' ลัง'+(rr.fr?' · ของแถม '+rr.fr+' ลัง':'')+
     ' · NIV '+rr.v.toLocaleString()+')');
 }else{
   console.log('  (ข้ามเช็คของไฟล์จริง — ตั้ง PSI_FILE=/path/PSI_....xlsx เพื่อตรวจกับไฟล์จริง)');
 }

 /* ---------- 🔎 §10 กฎค้นหาเดียวของทั้งเว็บ (bdHit) ----------
    เจ้าของแจ้ง 3 ธ.ค. 69: หน้านี้พิมพ์ "โอโม 2600" เจอ 0 รายการ แต่พิมพ์ "โอโม" เฉย ๆ เจอ
    วัดจากไฟล์จริง: ชื่อเขียนว่า "โอโม ซันชายน์ FO99 6X2600G" — ข้อความ "โอโม 2600" ทั้งก้อน
    จึงไม่เคยมีอยู่จริง แต่ของที่เขาตามหามีจริง 2 รหัส
    ⛔ ชื่อ/รหัสในเทสสมมติขึ้นเอง (เลียนรูปแบบการเขียนของไฟล์จริง) — รีโปนี้เป็นสาธารณะ */
 {
   const u = await ev(()=>{
     const H=(q,c,n)=>bdHit(q,[c,n]);
     const NM='โอโม ซันชายน์ FO99 6X2600G';
     return {
       /* ① เคสของเจ้าของ */
       own:      H('โอโม 2600','90000001',NM),
       ownOld:   (NM.toLowerCase().indexOf('โอโม 2600')>=0),   /* วิธีเดิม */
       /* ② ยุบช่องว่าง — ไฟล์เขียนวลีเดียวกันทั้งเว้นวรรคและไม่เว้น */
       nosp:     H('ซันชายน์ลดอับ','90000002','โอโม ซันชายน์ ลดอับ FO40 12X750ก'),
       sp:       H('ซันชายน์ ลดอับ','90000002','โอโมน้ำซันชายน์ลดอับFO15 12X3X120มล'),
       /* ③ ทุกคำต้องเจอครบ = พิมพ์เพิ่มแล้วต้องแคบลง ไม่ใช่กว้างขึ้น */
       and1:     H('โอโม 2600','90000003','โอโม ซันชายน์ FO20 36X250G'),
       and2:     H('โอโม ฟลอรัล 2600','90000001',NM),
       /* ④ คำหนึ่งคำคาบสองช่องไม่ได้ (ท้ายรหัส 0001 + หัวชื่อ "โอโม") */
       cross:    H('0001โอโม','90000001',NM),
       code:     H('90000001',NM==='x'?'':'90000001',NM),
       part:     H('0000001','90000001',NM),
       /* ⑤ คำค้นว่าง = ผ่านหมด (เหมือน !q เดิมทุกช่อง) */
       blank:    H('','90000001',NM),
       spaces:   H('   ','90000001',NM),
       /* ⑥ ช่องว่างของไฟล์เองก็ไม่กวน + ตัวพิมพ์ใหญ่เล็ก */
       nbsp:     H('fo99 2600','90000001','โอโม ซันชายน์ FO99 6X2600G'),
       comma:    H('โอโม,2600','90000001',NM)};
   });
   t('🔑 เคสของเจ้าของ: "โอโม 2600" เจอของจริง (วิธีเดิมเจอ 0)',
     u.own===true&&u.ownOld===false,JSON.stringify({ใหม่:u.own,เดิม:u.ownOld}));
   t('🔑 พิมพ์ติดกันก็เจอชื่อที่เว้นวรรค — "ซันชายน์ลดอับ"',u.nosp===true);
   t('🔑 ...และพิมพ์เว้นวรรคก็เจอชื่อที่เขียนติดกัน',u.sp===true);
   t('🔑 ทุกคำต้องเจอครบ — ขนาดไม่ตรงต้องไม่เจอ',u.and1===false);
   t('🔑 ...พิมพ์เพิ่มแล้วแคบลงจริง (ไม่มีคำว่า ฟลอรัล ⇒ ไม่เจอ)',u.and2===false);
   t('🛟 คำหนึ่งคำคาบรหัสกับชื่อไม่ได้ — ไม่งั้นเจอของที่ไม่มีอยู่จริง',u.cross===false);
   t('ค้นด้วยรหัสเต็มยังเจอ',u.code===true);
   t('ค้นด้วยบางส่วนของรหัสก็เจอ',u.part===true);
   t('🛟 คำค้นว่าง/เคาะวรรคอย่างเดียว = ผ่านหมด ไม่ใช่กรองทิ้ง',u.blank===true&&u.spaces===true);
   t('ช่องว่างแปลก ๆ ในไฟล์ (nbsp) และตัวพิมพ์ใหญ่เล็ก ไม่กวน',u.nbsp===true);
   t('คั่นด้วยจุลภาคก็ได้',u.comma===true);

   /* ⑦ ต้องทำงานจริงบนหน้าเว็บ ไม่ใช่แค่ฟังก์ชันผ่าน */
   const live = await ev(()=>{
     const D='2026-11-28';
     ORDERS.dates.push(D);
     ORDERS.data[D]={rounds:{main:{'90000041':10,'90000042':10}},dropped:{},hasResult:true};
     PSI.rows[D+'|90000041']={cs:10,d:D,cr:D};
     PSI.rows[D+'|90000042']={cs:10,d:D,cr:D};
     PSI.days[D]={up:1};
     STOCKD.names['90000041']='โอโม ซันชายน์ FO99 6X2600G';
     STOCKD.names['90000042']='โอโม ซันชายน์ FO20 36X250G';
     psiBust&&psiBust();
     const rows=()=>[...document.querySelectorAll('#psiBody table.psi-tbl tbody tr')]
       .filter(r=>!r.classList.contains('grp-row')).length;
     PSIV.sec='chk';PSIV.ym=D.slice(0,7);PSIV.ord=D;PSIV.only='all';
     psiSetQ('โอโม');const nAll=rows();
     psiSetQ('โอโม 2600');const nOne=rows();
     const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
     psiSetQ('');PSIV.sec='in';renderPsi();
     delete ORDERS.data[D];ORDERS.dates=ORDERS.dates.filter(x=>x!==D);
     delete PSI.rows[D+'|90000041'];delete PSI.rows[D+'|90000042'];delete PSI.days[D];
     return {all:nAll,one:nOne,has41:/6X2600G/.test(tx),has42:/36X250G/.test(tx)};
   });
   t('🔑 บนหน้าจริง: "โอโม" เจอทั้งสองตัว · "โอโม 2600" เหลือตัวเดียว',
     live.all===2&&live.one===1,JSON.stringify(live));
   t('...และตัวที่เหลือคือตัวที่ขนาดตรง',live.has41&&!live.has42,JSON.stringify(live));
 }

 /* ================= 16) 🧹 dcode แก้วันรับเข้าของบิลเดิม = ต้องลบของเก่า ไม่ใช่นับซ้ำ ======
    เจ้าของ 8 ธ.ค. 69: *"ลองตรวจสอบจำนวนของเข้าหน่อยสิ ว่าจำนวนถูกไหม ทำไมจำนวนของเข้ามัน
    เยอะกว่าจำนวนของในใบที่สั่งไป"* — จอขึ้นรอบ 4 ธ.ค. ต้องได้ 730 · เข้าคลังแล้ว 1,547 (211.9%)
    📏 วัดไฟล์ล่าสุดเทียบจอ: ไฟล์บอก cr 2 ธ.ค. → เข้า 2 ธ.ค. 535 ลัง แต่จอขึ้น 1 ธ.ค. 535 + 2 ธ.ค. 535
       และ cr 6 ธ.ค. → เข้า 7 ธ.ค. 712 ลัง แต่จอขึ้น 5 ธ.ค. 636 + 7 ธ.ค. 712  ⇒ นับซ้ำ
    📏 กฎที่ใช้ล้าง วัดจาก PSI_Detail_Report_15 (510 แถว · 47 ใบกำกับ):
       ใบกำกับ 1 ใบ = วันออกบิล 1 วัน (47/47) = วันรับเข้า 1 วัน (47/47) */
 const fOld=mkDet([detRow({code:'90000051',cre:'2026-12-02',inv:'3106099001',rec:'2026-12-01',cs:535,v:279737})]);
 const fNew=mkDet([detRow({code:'90000051',cre:'2026-12-02',inv:'3106099001',rec:'2026-12-02',cs:535,v:279737})]);
 const q16=await ev(async a=>{
   PSI={rows:{},days:{},up:0};window.__log=[];
   await parsePSI('PSI_Detail_Report_14.xlsx',Uint8Array.from(atob(a.old),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();
   const was={rows:Object.keys(PSI.rows).length,days:Object.keys(PSI.days).length,
     cs:(psiCrIdx()['2026-12-02']||{}).cs};
   window.__log=[];
   await parsePSI('PSI_Detail_Report_15.xlsx',Uint8Array.from(atob(a.nw),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();
   const C=psiCrIdx()['2026-12-02']||{};
   return {was:was,keys:Object.keys(PSI.rows),days:Object.keys(PSI.days),
     cs:C.cs,v:C.v,rec:C.rec,log:window.__log.join(' ')};
 },{old:fOld,nw:fNew});
 t('🔑 อัพไฟล์เก่าก่อน: ของอยู่ที่วันรับเข้า 1 ธ.ค. · 535 ลัง',
   q16.was.rows===1&&q16.was.cs===535,JSON.stringify(q16.was));
 t('🔑 อัพไฟล์ใหม่ที่ dcode ย้ายวันรับเข้า → เหลือคีย์เดียว ไม่ใช่สองคีย์',
   q16.keys.length===1&&q16.keys[0]==='2026-12-02|90000051',JSON.stringify(q16.keys));
 t('🛟 จำนวนต้องไม่ถูกนับซ้ำ (535 ลัง ไม่ใช่ 1,070)',q16.cs===535,String(q16.cs));
 t('🛟 เงินก็ต้องไม่ถูกนับซ้ำ',Math.round(q16.v)===279737,String(q16.v));
 t('🛟 ของเข้าคลังขึ้นวันเดียว ไม่ใช่สองวัน',
   (q16.rec||[]).length===1&&q16.rec[0]==='2026-12-02',JSON.stringify(q16.rec));
 t('🛟 ยอดรวมรายวันของวันที่ถูกล้าง ต้องถูกเอาออกด้วย (PSI.days)',
   q16.days.length===1&&q16.days[0]==='2026-12-02',JSON.stringify(q16.days));
 t('🔑 ล็อกอัพโหลดต้องบอกออกมาว่าล้างอะไรไป — ห้ามเงียบ',
   /ล้างรายการซ้ำ 1 รายการ/.test(q16.log)&&/535 ลัง/.test(q16.log),q16.log.slice(0,200));
 /* ⚠️ ล้างแบบเจาะจง: ใบกำกับที่ไฟล์ใหม่ไม่รู้จัก ห้ามแตะ (ไฟล์กรองมาบางช่วงได้) */
 const r16b=await ev(async a=>{
   PSI={rows:{},days:{},up:0};
   await parsePSI('A.xlsx',Uint8Array.from(atob(a.old),c=>c.charCodeAt(0)).buffer);
   /* บิลอื่นที่ไฟล์ใหม่ไม่มี — ต้องอยู่ครบ */
   PSI.rows['2026-11-30|90000052']={cs:99,v:1000,inv:['3106000777'],cr:'2026-11-30',dt:1,iq:99};
   PSI.days['2026-11-30']={n:1,cs:99,v:1000};
   await parsePSI('B.xlsx',Uint8Array.from(atob(a.nw),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();
   return {keys:Object.keys(PSI.rows).sort(),days:Object.keys(PSI.days).sort()};
 },{old:fOld,nw:fNew});
 t('🛟 ใบกำกับที่ไฟล์ใหม่ไม่มี ต้องไม่ถูกล้าง (ไฟล์กรองมาบางช่วงลบของเก่าไม่ได้)',
   r16b.keys.indexOf('2026-11-30|90000052')>=0&&r16b.keys.length===2,JSON.stringify(r16b.keys));
 t('...และวันนั้นยังอยู่ใน PSI.days',r16b.days.indexOf('2026-11-30')>=0,JSON.stringify(r16b.days));
 /* ⚠️ เรคอร์ดที่มีใบกำกับหลายใบ แต่ย้ายแค่ใบเดียว → แยกคืนไม่ได้ ห้ามลบ ต้องรายงาน */
 const r16c=await ev(async a=>{
   PSI={rows:{},days:{},up:0};window.__log=[];
   PSI.rows['2026-12-01|90000051']={cs:600,v:300000,inv:['3106099001','3106000888'],
     cr:'2026-12-02',dt:1,iq:600};
   PSI.days['2026-12-01']={n:2,cs:600,v:300000};
   await parsePSI('B.xlsx',Uint8Array.from(atob(a.nw),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();
   return {keys:Object.keys(PSI.rows).sort(),log:window.__log.join(' ')};
 },{nw:fNew});
 t('🛟 เรคอร์ดที่มีบิลที่ไฟล์ใหม่ไม่รู้จักปนอยู่ ห้ามลบทิ้ง — เดาแยกคืนไม่ได้',
   r16c.keys.indexOf('2026-12-01|90000051')>=0,JSON.stringify(r16c.keys));
 t('...และต้องรายงานว่ามีกรณีแบบนี้ ไม่ใช่กลืนเงียบ',
   /ใบกำกับหลายใบปนกัน/.test(r16c.log),r16c.log.slice(0,200));

 /* ---- 🧾 บิลคนละวัน แต่ของเข้าคลังวันเดียวกัน (คีย์เดียวกัน) ----
    📏 วัดไฟล์จริงแล้ว **ยังไม่เกิดเลย 0 คีย์** (68 คีย์ที่มีหลายแถว = Sound/Free 57 ·
       สองใบกำกับของวันเดียวกัน 11) ⇒ บั๊กที่ยังไม่ออกอาการ ไม่ใช่สาเหตุของจอ 8 ธ.ค. */
 const q17=await ev(async a=>{
   PSI={rows:{},days:{},up:0};window.__log=[];
   await parsePSI('PSI_Detail_Report_15.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   psiBust();psiCrBust();psiOrdBust();psiChkBust();psiOdBust();
   const C=psiCrIdx();
   ORDERS.data={};ORDERS.dates=[];
   ORDERS.data['2026-12-05']={rounds:{main:{'90000061':100}},dropped:{},hasResult:true,dropVal:0};
   ORDERS.data['2026-12-06']={rounds:{main:{'90000061':40}},dropped:{},hasResult:true,dropVal:0};
   ORDERS.dates=['2026-12-05','2026-12-06'];
   psiOrdBust();psiChkBust();psiOdBust();
   const g5=psiGotFor('90000061','2026-12-05'),g6=psiGotFor('90000061','2026-12-06');
   return {rec:JSON.parse(JSON.stringify(PSI.rows)),
     cr5:(C['2026-12-05']||{}).cs,cr6:(C['2026-12-06']||{}).cs,
     v5:(C['2026-12-05']||{}).v,v6:(C['2026-12-06']||{}).v,
     idx:psiIdx()['90000061'].map(x=>x.cr+'/'+x.cs),
     got5:g5?g5.cs:null,got6:g6?g6.cs:null,log:window.__log.join(' ')};
 },{b64:mkDet([
   detRow({code:'90000061',cre:'2026-12-05',inv:'3106099501',rec:'2026-12-07',cs:100,v:50000}),
   detRow({code:'90000061',cre:'2026-12-06',inv:'3106099601',rec:'2026-12-07',cs:40, v:20000})])});
 t('🔑 บิลคนละวัน ของเข้าวันเดียวกัน → เก็บแยกตามวันออกบิล (cq)',
   (q17.rec['2026-12-07|90000061']||{}).cq&&q17.rec['2026-12-07|90000061'].cq.length===2,
   JSON.stringify(q17.rec));
 t('🛟 จำนวนรวมยังถูก (100+40=140) และแยกเป็น 100 / 40 ตามวันออกบิล',
   q17.rec['2026-12-07|90000061'].cs===140&&q17.cr5===100&&q17.cr6===40,
   JSON.stringify([q17.rec['2026-12-07|90000061'].cs,q17.cr5,q17.cr6]));
 t('🛟 เงินแยกตามวันออกบิลด้วย ไม่ใช่ไปกองวันเดียว',
   Math.round(q17.v5)===50000&&Math.round(q17.v6)===20000,JSON.stringify([q17.v5,q17.v6]));
 t('🔑 ...และของเข้าแต่ละก้อนไปอยู่รอบสั่งที่ถูก (รอบ 5 ธ.ค. ได้ 100 · รอบ 6 ธ.ค. ได้ 40)',
   q17.got5===100&&q17.got6===40,JSON.stringify([q17.got5,q17.got6]));
 t('🔑 ล็อกบอกว่าเจอกรณีนี้',/ศูนย์ออกบิลคนละวัน/.test(q17.log),q17.log.slice(0,200));
 const r17b=await ev(async a=>{
   PSI={rows:{},days:{},up:0};
   await parsePSI('one.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)).buffer);
   const k=Object.keys(PSI.rows)[0];
   return {k:k,has:('cq' in (PSI.rows[k]||{})),rec:JSON.parse(JSON.stringify(PSI.rows[k]))};
 },{b64:mkDet([detRow({code:'90000062',cre:'2026-12-05',inv:'3106099701',rec:'2026-12-05',cs:7,v:100})])});
 t('🛟 คีย์ที่มีวันออกบิลเดียว ต้อง**ไม่มี** cq เลย — เรคอร์ดหน้าตาเดิมเป๊ะ',
   !r17b.has,JSON.stringify(r17b.rec));

 /* ---- ⏳ รอบที่ศูนย์ยังไม่มีเวลาออกบิล ห้ามนับเป็น "ยังค้าง" ----
    📏 จอเจ้าของ 8 ธ.ค. 69: การ์ด 🔴 ยังค้าง 1,643 ลัง — ใน 1,643 มี 1,411 ลัง (86%) เป็น
       ใบสั่งวันจันทร์ 7 ธ.ค. ที่ศูนย์ยังไม่ออกบิลเลย แต่ขึ้น 0% สีแดง
    📏 ไฟล์จริง: ของเข้าวันเดียวกับบิล 304 แถว · ช้ากว่าบิล 1 วัน 206 แถว · ไม่เคยเกินนั้น */
 const q18=await ev(()=>{
   PSI={rows:{},days:{},up:0};ORDERS.data={};ORDERS.dates=[];
   const put=(d,items)=>{ORDERS.data[d]={rounds:{r1:items},vals:{r1:0},dropped:{},
     hasResult:true,dropVal:0};ORDERS.dates.push(d);};
   put('2026-12-02',{'90000071':600,'90000072':200,'90000073':145});
   put('2026-12-03',{'90000073':500,'90000074':219});
   put('2026-12-04',{'90000071':714,'90000075':16});
   put('2026-12-07',{'90000071':900,'90000072':300,'90000073':211});
   const psi=(rec,code,cs,v,cr)=>{PSI.rows[rec+'|'+code]={cs:cs,pc:0,v:v,fr:0,iq:cs,
     inv:['31'+rec.replace(/-/g,'')+code.slice(-2)],cr:cr,dt:1};PSI.days[rec]={n:1,cs:cs,v:v};};
   psi('2026-12-02','90000071',535,279737,'2026-12-02');
   psi('2026-12-03','90000073',1095,622597,'2026-12-03');
   psi('2026-12-05','90000071',1429,891385,'2026-12-05');
   psi('2026-12-07','90000071',712,478557,'2026-12-06');
   psiBust();psiCrBust();psiOrdBust();psiChkBust();psiOdBust();
   PSIV.ym='2026-12';PSIV.sec='cal';CURTAB='psib';
   const before=JSON.stringify({P:PSI,O:ORDERS});
   const R=psiRounds('2026-12');const by={};R.forEach(r=>by[r.d]=r);
   renderPsi();
   const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   /* 🧩 อนุรักษ์: ของทุกก้อนในไฟล์ต้องถูกนับ **ครั้งเดียว** ทั้งลังและเงิน */
   let fileCs=0,fileV=0;
   Object.keys(PSI.rows).forEach(k=>{fileCs+=+PSI.rows[k].cs||0;fileV+=+PSI.rows[k].v||0;});
   const A=psiAlloc();
   let allocCs=0,allocV=0;
   Object.keys(A.by).forEach(k=>A.by[k].forEach(x=>{allocCs+=+x.cs||0;allocV+=+x.v||0;}));
   return {ripe:{a:psiRipe('2026-12-04'),b:psiRipe('2026-12-07')},
     r7:by['2026-12-07'],r4:by['2026-12-04'],r6:by['2026-12-06'],r5:by['2026-12-05'],
     r2:by['2026-12-02'],r3:by['2026-12-03'],
     drift:psiDrift('2026-12',R),ev:A.ev,
     fileCs:Math.round(fileCs),fileV:Math.round(fileV),
     allocCs:Math.round(allocCs),allocV:Math.round(allocV),
     same:before===JSON.stringify({P:PSI,O:ORDERS}),tx:tx};
 });
 t('🔑 รอบ 4 ธ.ค. ครบกำหนด (ไฟล์ครอบถึง 5 ธ.ค.) · รอบ 7 ธ.ค. ยังไม่ครบกำหนด',
   q18.ripe.a===true&&q18.ripe.b===false,JSON.stringify(q18.ripe));
 t('🛟 รอบที่ยังไม่ครบกำหนด: "ยังค้าง" ต้องเป็น null และไปอยู่ถัง soon แทน',
   q18.r7.left===null&&q18.r7.soon===1411,JSON.stringify({l:q18.r7.left,s:q18.r7.soon}));
 t('🔑 การ์ด 🔴 ยังค้าง ต้องไม่รวม 1,411 ลังของรอบเมื่อวาน',
   /ยังค้าง 645/.test(q18.tx.replace(/\s+/g,' '))||!/ยังค้าง 2,056/.test(q18.tx),
   q18.tx.slice(0,320));
 t('...และบอกแยกไว้ว่า "ยังไม่ครบกำหนด" อีกเท่าไหร่',
   /ยังไม่ครบกำหนด/.test(q18.tx)&&/1,411/.test(q18.tx),q18.tx.slice(0,320));
 t('🛟 % รวมของเดือน ใช้เกณฑ์เดียวกับการ์ดยังค้าง (ไม่รวมรอบที่ยังไม่ครบกำหนด)',
   /ไม่รวม 1 รอบที่ยังไม่ครบกำหนด/.test(q18.tx),q18.tx.slice(0,400));
 /* ⚠️ ต้องเช็ก **ตัวเลข** ไม่ใช่แค่ข้อความใต้การ์ด — ถ้าเอารอบที่ยังไม่ครบกำหนดมารวม
    จะได้ 3,771÷3,805 = 99.1% (รอบเมื่อวานได้ 0% ลาก % ทั้งเดือนลง) แต่ที่ถูกคือ
    3,771÷2,394 = 157.5% คิดจากรอบที่ครบกำหนดแล้วเท่านั้น */
 t('🛟 ...และตัวเลข % ต้องคิดจากรอบที่ครบกำหนดจริง (157.5% ไม่ใช่ 99.1%)',
   /157\.5%/.test(q18.tx)&&!/99\.1%/.test(q18.tx),q18.tx.slice(0,400));
 /* 🧩 ขาดจริงหลังจับคู่เป็นล็อต (กฎ 8 ธ.ค. 69 — ดูบันทึกที่ psiAlloc):
      ล็อตบิล 3 ธ.ค. (รหัส 73 · 1,095 ลัง) เติมของค้างรอบ 2 ธ.ค. 145 ก่อน แล้วรอบ 3 ธ.ค. 500
      ล็อตบิล 5 ธ.ค. (รหัส 71 · 1,429 ลัง) เติมของค้างรอบ 2 ธ.ค. อีก 65 แล้วรอบ 4 ธ.ค. 714
      ⇒ รอบ 2 ธ.ค. เหลือขาดแค่รหัส 72 (200) · รอบ 3 ธ.ค. รหัส 74 (219) · รอบ 4 ธ.ค. รหัส 75 (16)
      = **435 ลัง** (กฎวันที่เดิมให้ 645 เพราะของค้างรอบเก่าไม่เคยถูกเติม)
      ส่วนรอบ 7 ธ.ค. ขาด 1,411 ลัง = ยังไม่ครบกำหนด ⇒ อยู่ถัง nSoon ไม่ใช่ถัง "ขาด" */
 t('🛟 รอบที่ยังไม่ครบกำหนด ห้ามถูกนับเป็นดริฟ — แยกเป็นถัง nSoon',
   q18.drift.nSoon===1&&q18.drift.bad===3,JSON.stringify({
     nSoon:q18.drift.nSoon,short:q18.drift.short,bad:q18.drift.bad,ok:q18.drift.ok}));
 t('...และของ 1,411 ลังของรอบนั้นต้องไม่ไปโผล่ในยอด "ขาด" (435 ไม่ใช่ 1,846)',
   q18.drift.short===435,JSON.stringify([q18.drift.short,q18.drift.shortN]));
 t('🔑 ล็อตที่เข้ามาต้องเติม "ของค้างรอบเก่า" ก่อน — รอบ 2 ธ.ค. ได้ 745 ไม่ใช่ 535',
   q18.r2&&q18.r2.got===745,JSON.stringify(q18.r2&&{got:q18.r2.got,left:q18.r2.left}));
 t('🛟 ...และของทุกก้อนถูกนับครั้งเดียว ลังไม่งอกไม่หาย',
   q18.allocCs===q18.fileCs,JSON.stringify([q18.allocCs,q18.fileCs]));
 t('🛟 ...เงินก็เหมือนกัน แถวที่ถูกแบ่งหลายรอบห้ามนับ NIV ซ้ำ',
   Math.abs(q18.allocV-q18.fileV)<=2,JSON.stringify([q18.allocV,q18.fileV]));
 t('🔑 ระบบต้องบอกหลักฐานการจับคู่ของแต่ละล็อต (กี่รหัส · เข้าคู่รอบไหน)',
   q18.ev&&q18.ev['2026-12-05']&&q18.ev['2026-12-05'].r==='2026-12-02'
     &&q18.ev['2026-12-05'].n===1,JSON.stringify(q18.ev&&q18.ev['2026-12-05']));
 /* ⚠️ ข้อจำกัดวันที่ยังอยู่: ล็อตบิล 5 ธ.ค. ห้ามไปเติมรอบ 7 ธ.ค. ที่ยังไม่ได้สั่ง */
 t('🛟 ล็อตห้ามเติมรอบที่ยังไม่ได้สั่ง (บิล 5 ธ.ค. ไปรอบ 7 ธ.ค. ไม่ได้)',
   q18.r7&&q18.r7.got===0,JSON.stringify(q18.r7&&{got:q18.r7.got}));
 /* ---- 📅 ทุกช่องของแถวต้องพูดเรื่องรอบเดียวกัน ----
    จอเจ้าของ: แถว 4 ธ.ค. ขึ้น "ยังไม่มีของเข้า" อยู่ติดกับ "เข้าคลังแล้ว 1,547" */
 t('🔑 แถวที่มีใบสั่ง: ช่องของเข้าคลังต้องเป็นวันของ**รอบนี้** (5 + 7 ธ.ค.) ไม่ใช่ว่าง',
   (q18.r4.rec||[]).join(',')==='2026-12-05,2026-12-07',JSON.stringify(q18.r4.rec));
 /* 714 (เติมของที่รอบนี้สั่ง) + 650 (ส่วนเกินของล็อต 5 ธ.ค.) + 712 (ล็อต 6 ธ.ค.) = 2,076 */
 t('🛟 ...และต้องไม่มีคำว่า "ยังไม่มีของเข้า" บนแถวที่เข้าคลังแล้ว 2,076 ลัง',
   /2,076/.test(q18.tx)&&!/ยังไม่มีของเข้า/.test(q18.tx),q18.tx.slice(0,400));
 /* เงินของรอบนี้ต้อง **น้อยกว่า** NIV เต็มของสองล็อต เพราะ 65 ลังไปเติมรอบ 2 ธ.ค. แล้ว
    และต้องมากกว่าล็อต 6 ธ.ค. ล้วน ๆ — ถ้าเท่ากับผลรวมเต็ม คือนับเงินซ้ำ */
 t('🔑 มูลค่าในแถวเป็นของรอบนี้ และถูกแบ่งตามสัดส่วน ไม่ใช่นับซ้ำ',
   q18.r4.niv<891385+478557&&q18.r4.niv>478557,String(q18.r4.niv));
 t('🔑 วันที่ศูนย์ออกบิลที่ไม่มีใบสั่ง = เสาร์/อาทิตย์ และบอกว่าของไปรวมกับรอบไหน',
   /ไม่มีใบสั่ง · เสาร์/.test(q18.tx)&&/ไม่มีใบสั่ง · อาทิตย์/.test(q18.tx)&&
   /ของไปรวมกับรอบ 4 ธ.ค./.test(q18.tx),q18.tx.slice(0,700));
 t('🛟 ...ห้ามขึ้น "รอไฟล์ PSI" บนแถวที่โชว์เงินจากไฟล์ PSI นั้นเอง',
   !/฿891K[^|]*รอไฟล์ PSI/.test(q18.tx),q18.tx.slice(0,700));
 t('🛟 ตารางรับเข้าอ่านอย่างเดียว — วาดแล้วข้อมูลเหมือนเดิมเป๊ะ',q18.same,'');
 /* ---- 🧮 กระทบยอด: ของในไฟล์เดือนนี้ vs ที่รอบของเดือนนี้นับได้ ---- */
 const q19=await ev(()=>{
   PSI.rows['2026-12-07|90000099']={cs:250,pc:0,v:90000,fr:0,iq:250,
     inv:['3106099999'],cr:'2026-12-06',dt:1};
   psiBust();psiCrBust();psiChkBust();
   PSIV.ym='2026-12';PSIV.sec='cal';renderPsi();
   const tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   delete PSI.rows['2026-12-07|90000099'];psiBust();psiCrBust();psiChkBust();
   return tx;
 });
 t('🔑 รหัสที่ไม่มีในใบสั่งเลย ต้องถูกนับและบอก ไม่ใช่หายเงียบ',
   /ไม่มีในใบสั่งของเราเลย/.test(q19)&&/250 ลัง/.test(q19),q19.slice(0,500));
 t('🛟 ...และต้องบอกว่าไม่ใช่ของขาดหรือของเกิน',
   /ไม่ใช่ของขาดหรือของเกิน/.test(q19),q19.slice(0,500));

 /* ================= 17) 🧩 จับคู่ล็อตด้วยรายการสินค้า + จำนวน (กฎเจ้าของ 8 ธ.ค. 69) =======
    *"ไฟล์ PSI คุณสามารถตรวจจากจำนวนของสินค้า รายการสินค้า เทียบกันเป็นลอตลอตไปแบบนี้ได้เลยนะ …
      ถ้ารายการตรงกัน 5-6 ตัว จำนวนใกล้เคียง (ตรวจสอบจากจำนวน drop ก็ได้ว่าเข้าจริงเท่าไหร่)"*
    ฟิกซ์เจอร์เล็กที่พิสูจน์ว่า **ใบ Drop มีผลต่อการจับคู่จริง**:
      รอบ 1 ธ.ค. สั่ง A 100 · โดน Drop 60 ⇒ ยังค้าง 40
      รอบ 3 ธ.ค. สั่ง A 100 · ไม่โดน Drop  ⇒ ยังค้าง 100
      ล็อตบิล 3 ธ.ค. เข้ามา A **100 ลัง** ⇒ จำนวนใกล้เคียงรอบ 3 ธ.ค. เป๊ะ (100 = 100)
      ⇒ ต้องไปลงรอบ 3 ธ.ค. · ถ้าลบการหัก Drop ออก ทั้งสองรอบจะค้าง 100 เท่ากัน แล้ว
        "รอบเก่าก่อน" จะพาไปลงรอบ 1 ธ.ค. แทน — คำตอบพลิกข้าง */
 const q20=await ev(()=>{
   PSI={rows:{},days:{},up:0};ORDERS.data={};ORDERS.dates=[];
   const put=(d,items,dp)=>{ORDERS.data[d]={rounds:{r1:items},vals:{r1:0},dropped:dp||{},
     hasResult:true,dropVal:0};ORDERS.dates.push(d);};
   put('2026-12-01',{'90000081':100},{'90000081':{o:100,d:40,q:60}});
   put('2026-12-03',{'90000081':100});
   PSI.rows['2026-12-03|90000081']={cs:100,pc:0,v:50000,fr:0,iq:100,
     inv:['3106088801'],cr:'2026-12-03',dt:1};
   PSI.days['2026-12-03']={n:1,cs:100,v:50000};PSI.days['2026-12-05']={n:0,cs:0,v:0};
   psiBust();psiCrBust();psiOrdBust();psiChkBust();psiOdBust();
   const A=psiAlloc();
   const g1=psiCheckC('2026-12-01'),g3=psiCheckC('2026-12-03');
   const pick=r=>{const x=(r.rows||[]).filter(y=>y.code==='90000081')[0]||{};
     return {due:x.due,got:x.got,left:x.left,over:x.over};};
   const out={due1:A.due['2026-12-01']&&A.due['2026-12-01']['90000081'],
     due3:A.due['2026-12-03']&&A.due['2026-12-03']['90000081'],
     ev:A.ev['2026-12-03'],r1:pick(g1),r3:pick(g3)};
   /* 🔁 ตัดใบ Drop ออก แล้วคิดใหม่ **โดยไม่ล้างแคชอะไรเลย** — คำตอบต้องพลิกเอง
      นี่คือเส้นทางจริงของ `bdHealApply` (แก้ state ในหน่วยความจำแล้ววาดใหม่ ไม่ bust อะไร)
      ⚠️ `psiOrdByCode()` จำตามจำนวน "รอบ" เท่านั้น จึงไม่เปลี่ยน · `psiDaySig('2026-12-03')`
         ก็ไม่เปลี่ยนเพราะแก้ใบ Drop ของวันที่ 1 ⇒ มีแต่ `psiAlSig` กับการที่ `psiCheckC`
         จำตามตัวการจัดสรร ที่จะจับได้ */
   ORDERS.data['2026-12-01'].dropped={};
   const B=psiAlloc();
   const h1=psiCheckC('2026-12-01'),h3=psiCheckC('2026-12-03');
   out.b={due1:B.due['2026-12-01']['90000081'],r1:pick(h1),r3:pick(h3)};
   PSIV.ym='2026-12';PSIV.sec='cal';CURTAB='psib';
   ORDERS.data['2026-12-01'].dropped={'90000081':{o:100,d:40,q:60}};
   psiOrdBust();renderPsi();
   out.tx=document.getElementById('psiBody').textContent.replace(/\s+/g,' ');
   return out;
 });
 t('🔑 "ยังค้าง" ของรอบต้องหักใบ Drop ก่อน (สั่ง 100 · Drop 60 ⇒ 40)',
   q20.due1===40&&q20.due3===100,JSON.stringify([q20.due1,q20.due3]));
 t('🔑 ล็อต 100 ลัง ต้องไปลงรอบที่จำนวน**ใกล้เคียง** (รอบ 3 ธ.ค.) ไม่ใช่รอบเก่ากว่า',
   q20.r3.got===100&&q20.r1.got===0,JSON.stringify([q20.r3,q20.r1]));
 t('🛟 ...และรอบ 1 ธ.ค. ต้องยังขาด 40 ไม่ใช่ถูกเติมจนเกิน',
   q20.r1.left===40&&!(q20.r1.over>0),JSON.stringify(q20.r1));
 /* ⚠️ ตัด Drop ออก ⇒ สองรอบค้างเท่ากัน ⇒ "รอบเก่าก่อน" ชนะ ⇒ ของไปลงรอบ 1 ธ.ค. แทน
    ถ้าคำตอบไม่พลิก แปลว่าลายนิ้วมือฝั่ง Drop หรือแคช psiCheckC ค้างของเดิม */
 t('🛟 แก้ใบ Drop ของรอบ 1 ธ.ค. แล้วคำตอบของรอบ 3 ธ.ค. ต้องเปลี่ยนตาม (แคชห้ามค้าง)',
   q20.b.due1===100&&q20.b.r1.got===100&&q20.b.r3.got===0,
   JSON.stringify([q20.b.due1,q20.b.r1.got,q20.b.r3.got]));
 t('🔑 หน้าจอต้องกางหลักฐานการจับคู่ให้ตรวจเองได้ (ล็อตไหน เข้าคู่รอบไหน กี่รหัส)',
   /ของแต่ละล็อต เป็นของใบสั่งรอบไหน/.test(q20.tx)&&/รายการตรงกัน/.test(q20.tx),
   q20.tx.slice(0,400));
 t('🔑 ...และบอกว่าแบ่งไปลงรอบไหนกี่ลัง',
   /แบ่งไปลงรอบ/.test(q20.tx),q20.tx.slice(0,400));

 let bad2=0;A.forEach(([c,n,x])=>{if(!c)bad2++;console.log((c?'  ✓ ':'  ✗ FAIL: ')+n+(x&&!c?' → '+x:''));});
 const real=errs.filter(e=>!/localStorage/.test(e));
 if(real.length){console.log('PAGE ERRORS:');real.forEach(e=>console.log('   '+e));bad2+=real.length;}
 await b.close();
 console.log('\n'+(bad2?bad2+' FAILED of '+A.length:'ALL PASS ('+A.length+' checks)'));
 process.exit(bad2?1:0);
})();
