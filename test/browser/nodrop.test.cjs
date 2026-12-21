/* ✅ "รอบนี้ไม่มีของ Drop เลย" — เจ้าของสั่ง 23 พ.ย. 69
   *"บางรอบก็ไม่มีสินค้า drop เลย เค้าจะไม่ส่งไฟล์มาให้ แต่สถานะในเวปเราก็จะไม่ขึ้น
     ช่วยทำปุ่มให้ติ๊กหน่อย ว่ารอบนั้นๆ ไม่มีของ drop เลย ใกล้ๆปุ่มอัพใบดรอปของวันนั้นๆนะ"*

   สิ่งที่ต้องพิสูจน์:
     • ไม่มีไฟล์ = "ยังไม่รู้ผล" · ติ๊กแล้ว = "รู้แล้วว่าไม่มีของ drop" — สองอย่างนี้ต้องต่างกัน
     • ติ๊กแล้วทุกหน้าที่อ่าน drop อ่านว่า "ได้ของครบ" (dropped={}) โดยไม่ต้องรู้จักช่อง noDrop
     • 🛟 วันที่มีใบ Drop อยู่แล้ว ติ๊กไม่ได้ และข้อมูลเดิมต้องไม่ถูกแตะแม้แต่ไบต์เดียว
     • 🛟 อัพใบ Drop จริงทีหลัง ต้องล้างการยืนยันทิ้ง ไม่ขึ้นพร้อมกันสองอย่าง
     • 🛟 เซลล์กดไม่ได้ (เช็กที่ฟังก์ชัน ไม่ใช่แค่ซ่อนปุ่ม) และวันอื่นต้องไม่ถูกแตะ
   ⛔ รหัส/ตัวเลขในเทสต์สมมติขึ้นเอง — รีโปนี้เป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core   แล้วรัน:  node test/browser/nodrop.test.cjs */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();

const D0='2026-11-20';   /* สั่งแล้ว ยังไม่รู้ผล — วันที่จะเอามาติ๊ก */
const D1='2026-11-19';   /* มีใบ Drop จริงอยู่แล้ว — ห้ามติ๊กทับ */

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
  window.ulog=()=>{};window.__sync=0;window.syncToServer=()=>{window.__sync++};
  window.__alert='';window.alert=m=>{window.__alert=String(m)};
  window.__ok=true;window.confirm=()=>window.__ok;
  window.fetch=()=>Promise.resolve({ok:true,json:()=>Promise.resolve({})});
  TOKEN='t';
  window.__as=(role,name,code)=>{S.user={id:code||role,role:role,code:code||'',name:name};};
  __as('manager','แอดมิน 1');
  DATA.lines={'209611':{display:'CT11'}};DATA.focus_order=['209611'];
  DATA.targets={};DATA.monthly={};DATA.daily={};
  STORE={months:[],stores:[]};KPI={};ANALYTICS={months:[],lines:{},data:{}};
  STOREPROD={months:[],cat:{},stores:{},data:{}};STOREDAILY={data:{},ord:{}};
  MASTER={items:{}};MINSTOCK={man:{}};PLAN={items:{},done:{},del:{}};
  PROMO={items:{},res:{},del:{}};REQUESTS={data:{}};
  STOCKD={date:null,up:1,names:{'1001':'สินค้า ก','1002':'สินค้า ข'},rows:[]};
  POSTATUS={dates:[],data:{}};
  ORDERS={dates:['${D1}','${D0}'],names:{'1001':'สินค้า ก','1002':'สินค้า ข'},cat:{},catN:{},data:{
    '${D0}':{rounds:{main:{'1001':10,'1002':5}},dropped:null,hasResult:false,vals:{main:{ov:0,cv:200000}}},
    '${D1}':{rounds:{main:{'1001':4}},dropped:{'1001':{o:4,d:1,q:3}},hasResult:true,
             dropVal:1234.5,dropLines:[{code:'1001',o:4,d:1,q:3,dv:1234.5,name:'สินค้า ก'}],
             vals:{main:{ov:0,cv:100000}}}}};
  initOrder();ORD.date='${D0}';
  _switchTab('order');ordSetSec('drop');renderOrder();
 `);

 const el=id=>ev(i=>{const e=document.getElementById(i);return e?e.textContent.replace(/\\s+/g,' '):'(ไม่มี)';},id);
 const snap=d=>ev(x=>JSON.stringify(ORDERS.data[x]||null),d);
 const d1Before=await snap(D1);

 /* ---------- 1) ก่อนติ๊ก: ไม่มีไฟล์ = ยังไม่รู้ผล ---------- */
 const b4=await ev(()=>({
   status:document.getElementById('orderStatus').textContent.replace(/\s+/g,' '),
   drop:document.getElementById('orderDrop').textContent.replace(/\s+/g,' '),
   mg:document.getElementById('orderManageDrop').innerHTML,
   nd:ordNoDropOf(ORD.date)}));
 t('ก่อนติ๊ก สถานะยังเป็น "รอผล Unilever"',/รอผล Unilever/.test(b4.status),b4.status.slice(0,70));
 t('...หน้าใบ Drop บอกว่ายังไม่ได้อัพไฟล์',/ยังไม่ได้อัพไฟล์ Drop/.test(b4.drop));
 t('🔑 มีปุ่มติ๊กอยู่ในกล่องไฟล์ของแอดมิน (ใกล้ที่อัพใบ Drop ของวันนั้น)',
   /ordNoDrop\('2026-11-20',1\)/.test(b4.mg)&&/รอบนี้ไม่มีของ Drop เลย/.test(b4.mg));
 t('...ยังไม่ได้ยืนยันอะไร',b4.nd===null);

 /* ---------- 2) ติ๊ก ---------- */
 const on=await ev(()=>{const s0=window.__sync;ordNoDrop(ORD.date,1);
   const d=ORDERS.data[ORD.date];
   return {hasResult:d.hasResult,drop:JSON.stringify(d.dropped),dv:d.dropVal,
     lines:JSON.stringify(d.dropLines),nd:d.noDrop,synced:window.__sync-s0,
     status:document.getElementById('orderStatus').textContent.replace(/\s+/g,' '),
     panel:document.getElementById('orderDrop').textContent.replace(/\s+/g,' '),
     mg:document.getElementById('orderManageDrop').innerHTML,
     cards:document.getElementById('orderCards').textContent.replace(/\s+/g,' ')};});
 t('🔑 ติ๊กแล้วเก็บเป็น "รู้ผลแล้ว + ไม่มีรายการ drop"',
   on.hasResult===true&&on.drop==='{}'&&on.dv===0&&on.lines==='[]',
   on.hasResult+' · dropped='+on.drop+' · dropVal='+on.dv);
 t('...บันทึกว่าใครยืนยันและเมื่อไหร่',
   !!on.nd&&on.nd.byName==='แอดมิน 1'&&on.nd.at>0,JSON.stringify(on.nd));
 t('...และสั่งบันทึกขึ้นเซิร์ฟเวอร์ให้เลย',on.synced===1,on.synced);
 t('🔑 สถานะบนหัวเปลี่ยนเป็น "ได้ผลแล้ว · ไม่มีของ Drop"',
   /ได้ผลแล้ว · ไม่มีของ Drop/.test(on.status)&&!/รอผล Unilever/.test(on.status),on.status.slice(0,80));
 t('🔑 หน้าใบ Drop ขึ้นข้อความชัด ไม่ใช่ตารางเปล่า ๆ',
   /รอบนี้ไม่มีของ Drop เลย/.test(on.panel)&&/ได้ของครบทุกรายการ/.test(on.panel)&&
   !/รวมยอดตามรหัสสินค้า/.test(on.panel),on.panel.slice(0,90));
 t('...และบอกชื่อคนที่ยืนยัน',/แอดมิน 1/.test(on.panel));
 t('...กล่องแอดมินเปลี่ยนเป็นชิปยืนยัน + ปุ่มยกเลิก ไม่มีปุ่มติ๊กซ้ำแล้ว',
   /ordNoDrop\('2026-11-20',0\)/.test(on.mg)&&!/ordNoDrop\('2026-11-20',1\)/.test(on.mg));
 t('🔑 การ์ดอ่านว่าได้ของครบ 2 รายการ และ Drop 0 รายการ',
   /ได้ของ \(confirm\)\s*2 รายการ/.test(on.cards)&&/Drop \(สั่งไม่ได้\)\s*0 รายการ/.test(on.cards),
   on.cards.slice(0,140));

 /* ---------- 3) หน้าอื่น ๆ ต้องอ่านว่า "ได้ของ" โดยไม่ต้องรู้จัก noDrop ---------- */
 const rd=await ev(()=>{
   const f=reqStatusFn('2026-11-20');
   document.getElementById('orderSearch').value='1001';renderOrderSearch();
   const s=document.getElementById('orderSearchResult').textContent.replace(/\s+/g,' ');
   document.getElementById('orderSearch').value='';renderOrderSearch();
   return {got:f?f('1001'):null,got2:f?f('1002'):null,search:s,
     oh:ohVal('2026-11-20'),
     db1:dbScan('2026-11-20',1).rows.length,      /* เฉพาะวันที่ติ๊ก */
     db7:dbScan('2026-11-20',7).rows.length};});  /* รวมวันก่อนหน้าที่มี drop จริง */
 t('🔑 คำขอสินค้าอ่านว่า "ได้ของ" ทุกรหัสที่สั่ง',rd.got==='got'&&rd.got2==='got',rd.got+'/'+rd.got2);
 t('🔑 ค้นหาสถานะสินค้าขึ้น ✅ ได้ของ ไม่ใช่ 🕓 รอผล',
   /✅ ได้ของ/.test(rd.search)&&!/🕓 รอผล/.test(rd.search),rd.search.slice(0,120));
 t('🔑 ประวัติการสั่งของ: Drop เป็น 0 จริง ไม่ใช่ "ไม่มีข้อมูล"',
   !!rd.oh&&rd.oh.drop===0&&rd.oh.c85===170000&&rd.oh.net===170000,JSON.stringify(rd.oh));
 t('Drop ค้าง ไม่มีอะไรค้างจากวันที่ติ๊กว่าไม่มีของ Drop',rd.db1===0,rd.db1);
 t('🛟 ...แต่ของที่ drop จริงเมื่อวันก่อนยังค้างอยู่เหมือนเดิม ไม่ได้ถูกกลบ',rd.db7===1,rd.db7);

 /* ---------- 4) 🛟 วันที่มีใบ Drop อยู่แล้ว ห้ามติ๊กทับ ---------- */
 const blocked=await ev(d=>{window.__alert='';const s0=window.__sync;
   ORD.date=d;renderOrder();ordNoDrop(d,1);
   return {alert:window.__alert,synced:window.__sync-s0};},D1);
 t('🛟 วันที่อัพใบ Drop ไว้แล้ว ติ๊กไม่ได้ — บอกให้ลบไฟล์ก่อน',
   /อัพใบ Drop ไว้แล้ว/.test(blocked.alert)&&/ลบไฟล์/.test(blocked.alert),blocked.alert);
 t('🛟 ...และไม่ได้บันทึกอะไรเลย',blocked.synced===0,blocked.synced);
 t('🛟 ...ข้อมูลใบ Drop วันนั้นเหมือนเดิมทุกไบต์',(await snap(D1))===d1Before);

 /* ---------- 5) 🛟 เซลล์กดไม่ได้ (เช็กที่ฟังก์ชัน ไม่ใช่แค่ซ่อนปุ่ม) ---------- */
 const sales=await ev(d=>{__as('sales','เซลล์ CT11','209611');
   ORD.date=d;renderOrder();
   const hid=document.getElementById('orderManageDrop').style.display;
   window.__alert='';const s0=window.__sync;ordNoDrop('2026-11-18',1);
   const r={alert:window.__alert,synced:window.__sync-s0,
     made:!!ORDERS.data['2026-11-18'],hidden:hid,
     panel:document.getElementById('orderDrop').textContent.replace(/\s+/g,' ')};
   __as('manager','แอดมิน 1');return r;},D0);
 t('🛟 เซลล์เรียกฟังก์ชันตรง ๆ ก็ยังติ๊กไม่ได้',
   /เฉพาะผู้จัดการ/.test(sales.alert)&&sales.synced===0&&!sales.made,sales.alert);
 t('...กล่องปุ่มของแอดมินถูกซ่อนจากเซลล์',sales.hidden==='none',sales.hidden);
 t('🔑 แต่เซลล์เห็นสถานะ "รอบนี้ไม่มีของ Drop เลย" ด้วย',
   /รอบนี้ไม่มีของ Drop เลย/.test(sales.panel),sales.panel.slice(0,70));

 /* ---------- 6) 🔑 อัพใบ Drop จริงทีหลัง ต้องล้างการยืนยันทิ้ง ---------- */
 const up=await ev(d=>{
   const ws=XLSX.utils.aoa_to_sheet([
     ['Material','Material Description','Order Quantity','Delivery quantity','Drop Quantity','Drop Value'],
     ['1001','สินค้า ก',10,7,3,555.5]]);
   const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Sheet1');
   parseDrop('Drop 20112026.xlsx',XLSX.write(wb,{type:'array',bookType:'xlsx'}));
   const day=ORDERS.data[d];
   ORD.date=d;renderOrder();
   return {nd:day.noDrop===undefined?'ล้างแล้ว':JSON.stringify(day.noDrop),
     q:(day.dropped['1001']||{}).q,dv:day.dropVal,
     panel:document.getElementById('orderDrop').textContent.replace(/\s+/g,' '),
     mg:document.getElementById('orderManageDrop').innerHTML};},D0);
 t('🔑 อัพใบ Drop จริงทีหลัง → การยืนยัน "ไม่มีของ Drop" ถูกล้างทิ้ง',up.nd==='ล้างแล้ว',up.nd);
 t('...รายการ drop จากไฟล์ขึ้นแทน (ดรอป 3 ลัง · มูลค่า 555.5)',up.q===3&&up.dv===555.5,up.q+' / '+up.dv);
 t('🛟 ไม่ขึ้นพร้อมกันสองอย่าง',!/รอบนี้ไม่มีของ Drop เลย/.test(up.panel));
 t('...กล่องแอดมินกลับเป็นชิปไฟล์ + ปุ่มลบ',
   /deleteDrop\('2026-11-20'\)/.test(up.mg)&&!/ordNoDrop/.test(up.mg));

 /* ---------- 7) ยกเลิกการยืนยัน กลับไปเป็น "รอผล" ---------- */
 const off=await ev(d=>{
   deleteDrop(d);                                   /* ลบไฟล์ที่เพิ่งอัพออกก่อน */
   ordNoDrop(d,1);                                  /* ติ๊กใหม่ */
   const mid=!!ORDERS.data[d].noDrop;
   ordNoDrop(d,0);                                  /* แล้วยกเลิก */
   const day=ORDERS.data[d]||{};
   ORD.date=d;renderOrder();
   return {mid:mid,nd:day.noDrop===undefined,hasResult:day.hasResult,
     dropped:day.dropped,dv:day.dropVal,
     status:document.getElementById('orderStatus').textContent.replace(/\s+/g,' '),
     panel:document.getElementById('orderDrop').textContent.replace(/\s+/g,' '),
     mg:document.getElementById('orderManageDrop').innerHTML};},D0);
 t('ติ๊กใหม่ได้หลังลบไฟล์ออก',off.mid);
 t('🔑 กดยกเลิกแล้วกลับไปเป็น "รอผล Unilever"',
   off.nd&&off.hasResult===false&&off.dropped===null&&off.dv===0&&
   /รอผล Unilever/.test(off.status),off.status.slice(0,70));
 t('...หน้าใบ Drop กลับไปบอกว่ายังไม่ได้อัพไฟล์',/ยังไม่ได้อัพไฟล์ Drop/.test(off.panel));
 t('...และปุ่มติ๊กกลับมาให้กดใหม่ได้',/ordNoDrop\('2026-11-20',1\)/.test(off.mg));

 /* ---------- 8) 🛟 วันอื่นต้องไม่ถูกแตะตลอดทั้งเทสต์ ---------- */
 t('🛟 ใบ Drop ของวันอื่นยังเหมือนเดิมทุกไบต์ หลังจากกดมาทุกปุ่ม',(await snap(D1))===d1Before);
 const left=await ev(()=>({dates:(ORDERS.dates||[]).join(','),n:Object.keys(ORDERS.data).length}));
 t('🛟 ไม่มีวันแปลกปลอมโผล่เข้ามาใน ORDERS',
   left.dates==='2026-11-19,2026-11-20'&&left.n===2,left.dates+' · '+left.n);

 /* ---------- 9) 🔑 อ่านไฟล์ Drop ไม่ได้ ต้องบอกเหตุที่ถูกต้อง และไม่เก็บอะไรเลย ----------
    เจ้าของถาม 3 ธ.ค. 69: *"ทำไมอัพไฟล์ drop กันแล้ว สถานะเมื่อวานไม่อัพเดต"*
    สามเหตุที่ให้ผลหน้าจอเหมือนกันเปี๊ยบ (🕓 สั่งแล้ว รอผล) แต่แก้คนละทาง — ต้องแยกให้ออก */
 {
   const mk=`(rows)=>{const ws=XLSX.utils.aoa_to_sheet(rows);const wb=XLSX.utils.book_new();
     XLSX.utils.book_append_sheet(wb,ws,'Sheet1');
     return XLSX.write(wb,{type:'array',bookType:'xlsx'});}`;
   const HDR=['Material','Material Description','Order Quantity','Delivery quantity','Drop Quantity','Drop Value'];
   const before=await ev(()=>JSON.stringify(ORDERS));
   const r=await ev(([src,HDR])=>{
     const mk=eval(src);
     const run=(nm,rows)=>{const s0=window.__sync;
       try{parseDrop(nm,mk(rows));return{err:'',synced:window.__sync-s0};}
       catch(e){return{err:String(e.message||e),synced:window.__sync-s0};}};
     return {
       /* ① ชื่อไฟล์เป็นปีเดือนวัน — fnameDate อ่านเป็นวันเดือนปีเสมอ จึงได้คีย์มั่ว */
       ymd:run('Drop 20261202.xlsx',[HDR,['1001','สินค้า ก',10,7,3,555.5]]),
       /* ② วันที่ 32 (พิมพ์ผิด) */
       d32:run('Drop 32112026.xlsx',[HDR,['1001','สินค้า ก',10,7,3,555.5]]),
       /* ③ ไฟล์ผิดประเภท — ไม่มีคอลัมน์ Material */
       wrong:run('Drop 02122026.xlsx',[['รหัสร้าน','ชื่อร้าน','ยอด'],['T001','ร้าน ก',100]]),
       /* ④ เป็นไฟล์ Drop จริง อ่านได้ปกติ แต่ไม่มีของโดนดรอปเลย */
       empty:run('Drop 02122026.xlsx',[HDR,['1001','สินค้า ก',10,10,0,0]]),
       /* ⑤ ของจริง ชื่อถูก มีของดรอป — ต้องผ่าน */
       ok:run('Drop 02122026.xlsx',[HDR,['1001','สินค้า ก',10,7,3,555.5]])};
   },[mk,HDR]);

   t('🔑 ชื่อไฟล์ปีเดือนวัน → ฟ้องว่าอ่านวันที่ไม่ได้ และบอกรูปแบบที่ถูก',
     /ไม่ใช่วันที่จริง/.test(r.ymd.err)&&/02122026/.test(r.ymd.err),r.ymd.err.slice(0,120));
   t('...และไม่เก็บอะไรลงใต้วันที่มั่ว ๆ เลย',r.ymd.synced===0,r.ymd.synced);
   t('🔑 วันที่ 32 ก็ถูกปฏิเสธ ไม่เก็บเงียบ ๆ',
     /ไม่ใช่วันที่จริง/.test(r.d32.err)&&r.d32.synced===0,r.d32.err.slice(0,80));
   t('🔑 ไฟล์ผิดประเภท → บอกว่าไม่ใช่ไฟล์ Daily Drop Report',
     /ไม่พบคอลัมน์ Material/.test(r.wrong.err)&&/ไม่ใช่ไฟล์/.test(r.wrong.err),r.wrong.err.slice(0,100));
   t('🔑 ไฟล์ Drop ที่ไม่มีของโดนดรอป → ชี้ไปที่ปุ่มติ๊ก ไม่ใช่โทษว่าไฟล์ผิด',
     /ไม่มีรายการที่ถูก Drop/.test(r.empty.err)&&/รอบนี้ไม่มีของ Drop เลย/.test(r.empty.err)&&
     !/ไม่ใช่ไฟล์/.test(r.empty.err),r.empty.err.slice(0,160));
   t('...และบอกวันที่ของรอบนั้นไว้ด้วย',/2 ธ.ค./.test(r.empty.err),r.empty.err.slice(0,80));
   t('🔑 ไฟล์ที่ถูกต้องยังอ่านได้ปกติ',r.ok.err==='',r.ok.err);

   const after=await ev(()=>JSON.stringify(ORDERS.data['2026-11-20'])+'|'+JSON.stringify(ORDERS.data['2026-11-19']));
   const had=await ev(b=>{const o=JSON.parse(b);
     return JSON.stringify(o.data['2026-11-20'])+'|'+JSON.stringify(o.data['2026-11-19']);},before);
   t('🛟 สี่ไฟล์ที่อ่านไม่ได้ ไม่แตะวันที่เดิมแม้แต่ไบต์เดียว',after===had,after.slice(0,120));
   const keys=await ev(()=>Object.keys(ORDERS.data).sort().join(','));
   t('🛟 ไม่มีวันที่มั่ว ๆ (1202-26-20 / 2026-11-32) โผล่เข้ามา',
     keys==='2026-11-19,2026-11-20,2026-12-02',keys);
 }

 /* ---------- 10) 📅 วันที่ของใบ Drop อ่านจาก "ในไฟล์" ก่อนชื่อไฟล์ ----------
    เจ้าของสั่ง 21 ธ.ค. 69 พร้อมภาพหัวกระดาษของใบจริง (`Daily Drop Report | 19-Dec-26`):
    *"ให้ระบบอ่านจากวันที่ในไฟล์เลยได้ไหม ไม่ต้องเปลี่ยนชื่อไฟล์แล้ว … ชื่อไฟล์เป็นเลขมั่ว ๆ"*
    ⚠️ ชื่อไฟล์ที่เป็นเลขรันนิ่งอันตรายกว่าที่เห็น — บางเลขอ่านเป็น "วันที่จริง" ได้ด้วย
       (`report_12052026` → 2026-05-12) แล้วผลจะถูกเก็บใต้วันที่ผิดแบบเงียบ ๆ */
 {
   const HDR=['Material','Material Description','Order Quantity','Delivery quantity','Drop Quantity','Drop Value'];
   const ROW=['1001','สินค้า ก',10,7,3,555.5];
   const r=await ev(([HDR,ROW])=>{
     const mk=rows=>{const ws=XLSX.utils.aoa_to_sheet(rows,{cellDates:true});
       const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Sheet1');
       return XLSX.write(wb,{type:'array',bookType:'xlsx',cellDates:true});};
     const run=(nm,rows)=>{const s0=window.__sync,lg=[],old=window.ulog;
       window.ulog=m=>lg.push(String(m));
       try{parseDrop(nm,mk(rows));return{err:'',log:lg.join('\n'),synced:window.__sync-s0};}
       catch(e){return{err:String(e.message||e),log:lg.join('\n'),synced:window.__sync-s0};}
       finally{window.ulog=old;}};
     /* หัวกระดาษทรงเดียวกับใบจริง: ชื่อรายงาน + วันที่ แล้วแถว CUSTOMER ที่มีรหัส 8 หลัก */
     const head=d=>[['Daily Drop Report',null,null,d],
                    ['CUSTOMER',null,null,15389839,'บริษัท สมมติ จำกัด'],[],HDR,ROW];
     return {
       txt :run('20251219000913.xlsx',head('19-Dec-26')),
       dat :run('20251219000913.xlsx',head(new Date(2026,11,19))),
       warn:run('report_12052026.xlsx',head('19-Dec-26')),
       /* ตัวเลขเปล่าที่ตกในช่วง serial ของปี 2025 พอดี (46012 = 21 ธ.ค. 2025) — ห้ามกลายเป็นวันที่ */
       num :run('report_30042026.xlsx',[['Daily Drop Report',null,null,46012],
                                        ['CUSTOMER',null,null,15389839],[],HDR,ROW]),
       amb :run('xx_15389839.xlsx',head('05/12/2026')),
       dmy :run('xx_15389839.xlsx',head('19/12/2026')),
       iso :run('xx_15389839.xlsx',head('2026-12-19')),
       eng :run('xx_15389839.xlsx',head('Dec 19, 2026')),
       /* ไฟล์ที่ไม่มีหัวกระดาษเลย ต้องกลับไปใช้ชื่อไฟล์เหมือนเดิมทุกไบต์ */
       old :run('Drop 02122026.xlsx',[HDR,ROW]),
       /* 🔑 แถวข้อมูลมีช่องวันที่จริงของ Excel (เช่นคอลัมน์วันส่งของ) และหัวกระดาษไม่มีวันที่
          ⇒ ต้อง **ไม่** หยิบวันของแถวข้อมูลมาเป็นวันของรอบ — ไม่รู้ ดีกว่ารู้ผิด */
       deep:run('xx_15389839.xlsx',[['Daily Drop Report',null,null,''],
                 ['CUSTOMER',null,null,15389839],[],HDR.concat(['Delivery Date']),
                 ROW.concat([new Date(2027,0,5)])])};
   },[HDR,ROW]);
   const dayOf=d=>ev(x=>{const o=(ORDERS.data||{})[x];return o&&o.hasResult?Object.keys(o.dropped||{}).join(','):'(ไม่มี)';},d);

   t('🔑 ชื่อไฟล์เป็นเลขมั่ว แต่ใบบอกวันเอง → อ่านได้ปกติ',r.txt.err===''&&r.txt.synced===1,r.txt.err);
   t('...เก็บไว้ใต้วันที่ในใบ (19 ธ.ค. 2026)',(await dayOf('2026-12-19'))==='1001');
   t('...และล็อกบอกว่าวันที่มาจากไหน',
     /วันที่ของรอบนี้อ่านจาก/.test(r.txt.log)&&/Daily Drop Report/.test(r.txt.log),r.txt.log.slice(-160));
   t('🔑 ช่องวันที่เป็นวันที่จริงของ Excel (ไม่ใช่ข้อความ) ก็อ่านได้',
     r.dat.err===''&&/19 ธ\.ค\./.test(r.dat.log),r.dat.err||r.dat.log.slice(0,120));
   t('🔑 ชื่อไฟล์อ่านเป็นวันที่จริงได้แต่คนละวันกับในใบ → <b>ใบชนะ</b>',
     r.warn.err===''&&/19 ธ\.ค\./.test(r.warn.log)&&!/12 พ\.ค\./.test(r.warn.log.split('\n')[0]),r.warn.log.slice(0,140));
   t('...และฟ้องว่าชื่อไฟล์ไม่ตรงกับในใบ ไม่เงียบ',
     /ชื่อไฟล์บอกวันที่ไม่ตรงกับในใบ/.test(r.warn.log),r.warn.log.slice(-160));
   t('🛟 ไม่มีอะไรไปโผล่ใต้วันที่ของชื่อไฟล์ (2026-05-12)',(await dayOf('2026-05-12'))==='(ไม่มี)');
   t('🛟 ตัวเลขเปล่าในหัวกระดาษไม่กลายเป็นวันที่ — ตกไปใช้ชื่อไฟล์แทน',
     r.num.err===''&&/ชื่อไฟล์/.test(r.num.log)&&(await dayOf('2026-04-30'))==='1001',r.num.log.slice(-120));
   t('🛟 รหัสลูกค้า 8 หลักก็ไม่กลายเป็นวันที่',
     !/9839|4400|ไม่ใช่วันที่จริง/.test(r.txt.log)&&r.txt.err==='',r.txt.log.slice(0,80));
   t('🔑 รูปแบบกำกวม 05/12/2026 → ไม่เดา และฟ้องพร้อมบอกค่าที่เจอ',
     r.amb.err!==''&&/05\/12\/2026/.test(r.amb.err)&&r.amb.synced===0,r.amb.err.slice(0,140));
   t('🔑 19/12/2026 (ตัวแรก > 12 จึงไม่กำกวม) อ่านได้',r.dmy.err===''&&/19 ธ\.ค\./.test(r.dmy.log),r.dmy.err);
   t('🔑 2026-12-19 (ISO) อ่านได้',r.iso.err===''&&/19 ธ\.ค\./.test(r.iso.log),r.iso.err);
   t('🔑 Dec 19, 2026 อ่านได้',r.eng.err===''&&/19 ธ\.ค\./.test(r.eng.log),r.eng.err);
   t('🛟 ไฟล์ทรงเดิมที่ไม่มีหัวกระดาษ ยังอ่านจากชื่อไฟล์ได้เหมือนเดิม',
     r.old.err===''&&/ชื่อไฟล์/.test(r.old.log),r.old.err||r.old.log.slice(-100));
   t('🛟 วันที่ในแถวข้อมูล (เช่นวันส่งของ) ไม่ถูกหยิบมาเป็นวันของรอบ — ฟ้องแทน',
     r.deep.err!==''&&r.deep.synced===0,r.deep.err.slice(0,120));
   t('...และไม่มีอะไรไปโผล่ใต้วันนั้น (2027-01-05)',(await dayOf('2027-01-05'))==='(ไม่มี)');
   const keys=await ev(()=>Object.keys(ORDERS.data).sort().join(','));
   t('🛟 ไม่มีวันที่แปลกปลอมโผล่เข้ามาเลย',
     keys==='2026-04-30,2026-11-19,2026-11-20,2026-12-02,2026-12-19',keys);
 }

 let bad=0;A.forEach(([c,n,x])=>{if(!c)bad++;console.log((c?'  ✓ ':'  ✗ FAIL: ')+n+(x&&!c?' → '+x:''));});
 const real=errs.filter(e=>!/localStorage/.test(e));
 if(real.length){console.log('PAGE ERRORS:');real.forEach(e=>console.log('   '+e));bad+=real.length;}
 await b.close();
 console.log('\n'+(bad?bad+' FAILED of '+A.length:'ALL PASS ('+A.length+' checks)'));
 process.exit(bad?1:0);
})();
