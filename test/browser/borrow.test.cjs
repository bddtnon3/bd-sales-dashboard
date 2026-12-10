/* 🤝 ใบยืมสินค้า H&C + ประวัติการยืม/คืน

   เจ้าของสั่ง 10 ธ.ค. 69: *"ตัวที่ศูนย์ไม่ได้สั่งบางตัว ผมจะให้ไปยืมลูกค้าบริษัท เอชแอนด์ซี
   เอ็กพีเรียนซ์ … ผมสามารถกดคลิ๊กรายการที่ศูนย์ไม่ได้สั่ง แล้วรวมออกมาเป็นไฟล์ pdf เป็นใบยืม
   สินค้าชั่วคราว ให้ทำไฟล์ออกมาหน้าตาตามรูปตัวอย่างนี้ได้เลย และเพิ่ม tab ประวัติการยืม/คืน
   ไปในหมวดการสั่งของ เพื่อให้แอดมินเข้ามาอัพเดตจำนวนในเวปได้ ว่าของพวกนี้บีดียืมเอชแอนด์ซี
   เป็นการ cn ส่วนลดให้ หรือคืนของ หรือสลับเป็นของตัวอื่นอย่างไร … ออกแบบระบบนี้มาเพื่อไม่ให้มัน
   ตกหล่น และย้อนดูสถานะประวัติการยืมได้ตลอด และเอาส่วนนี้ขึ้นเวปแอดมินให้ครบ 4 แอคเค้าเลยนะ
   โดยในเวปแอดมินให้ขึ้นเป็นหมวดใหญ่ … ส่วนเวป manager ก็เอาไว้ใต้การสั่งของเหมือนเดิม"*

   สิ่งที่ต้องพิสูจน์:
     • ติ๊กบนหน้าคำขอสินค้าจากเซลล์ได้ทุกแถว (ไม่ต้องรออัพใบสั่ง) และปุ่มติ๊กเฉพาะ
       "ศูนย์ไม่ได้สั่ง" ใช้กฎเดียวกับป้ายบนจอ
     • ใบที่ออกมาหน้าตาตรงกับไฟล์จริงของเจ้าของ (สองฝั่ง / หัวสองชั้น / ราคาซ้าย ลัง|แพ็ค
       ขวา ลัง|ชิ้น / ราคาว่าง / หมายเหตุสองบรรทัด / ลายเซ็นสองช่อง)
     • คงเหลือคำนวณเสมอ · 3 สถานะไม่ยุบเหลือสอง · ขนาดลังไม่รู้ต้องติดธง ไม่ใช่เดาเป็น 1
     • ยกเลิกใบ/บรรทัด = tombstone ไม่ใช่ลบคีย์
     • ประวัติการเคลียร์ไม่เคยถูกทับ — บันทึกเพิ่มได้เรื่อย ๆ
     • ติ๊ก/ค้นหา/เปิด-ปิดใบ = อ่านอย่างเดียว ข้อมูลต้องเหมือนเดิมเป๊ะ ไม่ยิงอะไรออก
     • เว็บหลักอยู่ใต้ 🛒 การสั่งของ · เว็บแอดมินเป็นหมวดใหญ่ของตัวเอง · แอดมิน 1-4 เข้าได้
     • 390px: ไม่มีอะไรเลยขอบการ์ด
   ⛔ รหัส/ชื่อสินค้าในเทสต์สมมติขึ้นเอง — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const ADMIN=path.join(ROOT,'public','admin.html');
const BROWSER=require('./_chrome.cjs').chromePath();
/* ต้องเปิดผ่าน origin จริง ไม่ใช่ setContent (กฎเดียวกับ cstock/spord/butgt) */
const ORIGIN='https://bd-borrow.test/';

(async()=>{
 const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1280,height:1000},timezoneId:'Asia/Bangkok'});
 const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 const HTML=fs.readFileSync(PAGE,'utf8');
 await pg.route(ORIGIN+'**',rq=>rq.fulfill({status:200,contentType:'text/html; charset=utf-8',body:HTML}));
 await pg.goto(ORIGIN);
 const A=[];const t=(n,c,x)=>A.push([!!c,n,x===undefined?'':String(x)]);
 const ev=(f,a)=>pg.evaluate(f,a);
 /* กฎของโปรเจกต์: "ชุดทดสอบที่ตายกลางทางซ่อนทุกเช็คที่เหลือ" — ผลเก็บไว้ใน A แล้วพิมพ์ทีเดียวตอนจบ
    ถ้าระหว่างทางมีอะไรระเบิด (เช่นตอนถอนกฎออกเพื่อพิสูจน์ แล้วใบไม่ถูกสร้าง) เมื่อก่อนจะเงียบทั้งไฟล์
    ⇒ ครอบ try ไว้ แล้วนับเป็นเช็คที่ไม่ผ่านพร้อมบอกสาเหตุ ของที่ตรวจไปแล้วจะได้ยังพิมพ์ออกมา */
 try{

 /* ยอดขอของเซลล์หนึ่งวัน: 3 รหัส · 2 สาย — ตัวเลขคิดมาให้บวกด้วยมือได้ */
 const reset=`
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};
  window.__log=[];window.ulog=m=>window.__log.push(String(m));
  window.__sync=0;window.syncToServer=()=>{window.__sync++};
  window.__posts=[];
  window.fetch=(u,o)=>{window.__posts.push(String(u));return Promise.resolve({ok:true,json:()=>Promise.resolve({})});};
  if(window.bdPost)window.bdPost=(u,o)=>{window.__posts.push(String(u));return Promise.resolve({ok:true,json:()=>Promise.resolve({})});};
  window.__alerts=[];window.alert=m=>{window.__alerts.push(String(m));};
  window.confirm=()=>true;
  S.user={id:'manager',role:'manager',name:'ผู้จัดการ',code:''};
  DATA.lines={"209611":{display:"CT11",name:"เซลล์หนึ่ง"},"209612":{display:"CT12",name:"เซลล์สอง"}};
  DATA.focus_order=["209611","209612"];DATA.daily={};DATA.monthly={};
  STORE={months:[],stores:[]};ANALYTICS={months:[],lines:{},data:{}};
  MASTER={items:{"90000001":"โอโมทดสอบ 12X100ก","90000002":"บรีสทดสอบ 6X500มล","90000003":"ซันไลต์ทดสอบ 24X90ก"},
          det:{"90000001":{ps:12},"90000002":{ps:6}}};
  MINSTOCK={man:{}};PLAN={items:{},done:{},del:{}};
  PROMO={items:{},res:{},del:{},sales:{}};
  ORDERS={dates:[],data:{},names:{},cat:{},catN:{}};POSTATUS={dates:[],data:{}};
  STOCKD={date:null,rows:[],names:{}};ISL={rows:{},up:0};PSI={rows:{},days:{},up:0};
  REQUESTS={data:{"2026-12-10":{
    "209611":{by:"เซลล์หนึ่ง",items:{"90000001":{cs:5,pc:0},"90000002":{cs:2,pc:3}}},
    "209612":{by:"เซลล์สอง",items:{"90000001":{cs:1,pc:0},"90000003":{cs:4,pc:0}}}}}};
  BORROW={items:{},rows:{},del:{},rdel:{},up:0};
  BW={ym:"",q:"",only:"open",f:null,clr:null,open:{}};
  ORD.date="2026-12-10";ORD.rqOff={};ORD.rqDay="2026-12-10";ORD.bwSel={};ORD.bwOpen=false;
 `;
 await pg.evaluate(reset);

 /* ════════════ ① ปิดไว้ก่อน = มีปุ่มเดียว · กดแล้วค่อยกางทั้งแถบและช่องติ๊ก ════════════ */
 await ev(()=>{renderSalesRequests();});
 let v=await ev(()=>({cks:document.querySelectorAll('#salesRequests .bw-ck').length,
   bar:!!document.querySelector('#salesRequests .bw-bar'),
   btn:(document.querySelector('#salesRequests .bw-open button')||{}).textContent||"",
   ord:JSON.stringify(ORDERS),req:JSON.stringify(REQUESTS)}));
 t('① ยังไม่กด: ไม่มีช่องติ๊กเลย (คอลัมน์ว่างกดไม่ได้คือสิ่งที่เจ้าของเรียกว่ารกตา)',v.cks===0,v.cks);
 t('① ยังไม่กด: ไม่มีแถบข้อความเรื่องของยืม',!v.bar,v.bar);
 t('① ยังไม่กด: มีปุ่มหลักปุ่มเดียว "ยืมของจาก H&C"',v.btn.indexOf('ยืมของจาก H&C')>=0,v.btn.slice(0,60));
 const snap0=v;

 /* ════════════ ① กดปุ่มหลัก → ขึ้นทั้งช่องติ๊กและข้อความ ════════════ */
 await ev(()=>{bwModeTog();});
 v=await ev(()=>({cks:document.querySelectorAll('#salesRequests .bw-ck').length,
   bar:!!document.querySelector('#salesRequests .bw-bar'),
   txt:(document.querySelector('#salesRequests .bw-bar')||{}).textContent||"",
   ord:JSON.stringify(ORDERS),req:JSON.stringify(REQUESTS)}));
 t('① กดแล้ว: มีช่องติ๊กครบทุกรหัส (3 รหัส) แม้ยังไม่ได้อัพใบสั่ง',v.cks===3,v.cks);
 t('① กดแล้ว: มีแถบ "สร้างใบยืม" อยู่เหนือตาราง',v.bar,v.bar);
 t('① กดแล้ว: แถบบอกวิธีใช้ + มีปุ่มติ๊กเฉพาะ "ศูนย์ไม่ได้สั่ง" และปุ่มปิด',
   v.txt.indexOf('ติ๊กรายการที่จะไปยืม')>=0&&v.txt.indexOf('ศูนย์ไม่ได้สั่ง')>=0&&v.txt.indexOf('✕')>=0,
   v.txt.replace(/\s+/g,' ').slice(0,120));
 t('① กด/ปิดแถบไม่แตะข้อมูลเลย',v.ord===snap0.ord&&v.req===snap0.req,'changed');

 await ev(()=>{bwSelTog('90000001');bwSelTog('90000003');});
 v=await ev(()=>({n:Object.keys(ORD.bwSel).length,
   ck:document.querySelectorAll('#salesRequests .bw-ck:checked').length,
   ord:JSON.stringify(ORDERS),req:JSON.stringify(REQUESTS),posts:window.__posts.length,sync:window.__sync}));
 t('① ติ๊กสองรายการ → ORD.bwSel มีสองตัว และช่องติ๊กบนจอถูกติ๊กจริง',v.n===2&&v.ck===2,v.n+'/'+v.ck);
 t('① ติ๊กแล้วไม่แตะข้อมูลเลย (ORDERS/REQUESTS เหมือนเดิม ไม่ยิงอะไรออก)',
   v.ord===snap0.ord&&v.req===snap0.req&&v.posts===0&&v.sync===0,
   v.posts+' posts / '+v.sync+' sync');

 /* ปิดแล้วทุกอย่างหายไป แต่ติ๊กที่เลือกไว้ยังอยู่ — ซ่อน ไม่ใช่ลบ (กฎเดียวกับตัวกรองสาย) */
 await ev(()=>{bwModeTog();});
 v=await ev(()=>({cks:document.querySelectorAll('#salesRequests .bw-ck').length,
   bar:!!document.querySelector('#salesRequests .bw-bar'),
   btn:!!document.querySelector('#salesRequests .bw-open button'),
   n:Object.keys(ORD.bwSel).length}));
 t('① กดปิด: ช่องติ๊กและแถบหายไปหมด เหลือปุ่มหลักปุ่มเดียว',v.cks===0&&!v.bar&&v.btn,
   v.cks+' / '+v.bar+' / '+v.btn);
 t('① กดปิด: ติ๊กที่เลือกไว้ยังอยู่ (ซ่อน ไม่ใช่ลบ)',v.n===2,v.n);
 await ev(()=>{bwModeTog();});
 v=await ev(()=>({ck:document.querySelectorAll('#salesRequests .bw-ck:checked').length}));
 t('① เปิดใหม่: ติ๊กเดิมกลับมาครบ',v.ck===2,v.ck);

 /* ════════════ ② สร้างใบยืมจากรายการที่ติ๊ก ════════════ */
 await ev(()=>{bwNewFromSel();});
 v=await ev(()=>({tab:CURTAB,f:BW.f?{n:BW.f.rows.length,d:BW.f.d,co:BW.f.co,
     rows:BW.f.rows.map(r=>[r.c,r.n,r.cs,r.pc,r.ps])}:null,
   sel:Object.keys(ORD.bwSel).length,
   items:Object.keys(BORROW.items).length}));
 t('② กดสร้างใบยืม → เด้งไปหน้า borrow',v.tab==='borrow',v.tab);
 t('② แบบร่างมีสองบรรทัดตามที่ติ๊ก',v.f&&v.f.n===2,v.f&&v.f.n);
 t('② จำนวนตั้งต้น = ที่เซลล์ขอรวมทุกสาย (90000001 = 5+1 = 6 ลัง)',
   v.f&&v.f.rows.some(r=>r[0]==='90000001'&&r[2]===6),JSON.stringify(v.f&&v.f.rows));
 t('② ดึงชื่อสินค้ากับขนาดลังมาให้เอง (90000001 ลังละ 12)',
   v.f&&v.f.rows.some(r=>r[0]==='90000001'&&r[4]===12),JSON.stringify(v.f&&v.f.rows));
 t('② ขนาดลังที่ไม่รู้ต้องเป็น 0 ไม่ใช่เดาเป็น 1 (90000003)',
   v.f&&v.f.rows.some(r=>r[0]==='90000003'&&r[4]===0),JSON.stringify(v.f&&v.f.rows));
 t('② ยังไม่ได้เขียนอะไรลง BORROW จนกว่าจะกดบันทึก',v.items===0,v.items);
 t('② ติ๊กถูกล้างหลังสร้างแบบร่าง',v.sel===0,v.sel);

 /* ════════════ ③ บันทึกใบ ════════════ */
 await ev(()=>{if(!BW.f||!BW.f.rows||BW.f.rows.length<2)return;
   BW.f.d="2026-12-10";BW.f.nt="เพื่อส่งไทวัสดุ (รอ PO เข้า)";
   BW.f.rows[0].cs=5;BW.f.rows[0].pc=0;BW.f.rows[1].cs=4;BW.f.rows[1].pc=0;
   bwFormSave(0);});
 v=await ev(()=>{const id=Object.keys(BORROW.items)[0];
   return {id:id,it:BORROW.items[id],rows:Object.keys(BORROW.rows).length,
     sync:window.__sync,form:!!BW.f,
     rowKeys:Object.keys(BORROW.rows)};});
 const SID=v.id;
 t('③ บันทึกแล้วได้หัวใบหนึ่งใบ',!!v.it&&v.it.d==='2026-12-10',JSON.stringify(v.it));
 t('③ หมายเหตุเก็บไว้ตามที่พิมพ์',v.it&&v.it.nt==='เพื่อส่งไทวัสดุ (รอ PO เข้า)',v.it&&v.it.nt);
 t('③ ได้บรรทัดสินค้าสองคีย์ คีย์เป็น "<id>|<rid>"',
   v.rows===2&&v.rowKeys.every(k=>k.split('|')[0]===SID),JSON.stringify(v.rowKeys));
 t('③ บันทึกแล้วเรียก syncToServer',v.sync>=1,v.sync);
 t('③ ฟอร์มปิดหลังบันทึก',!v.form,v.form);

 /* ════════════ ④ หน้าตาใบยืม — A4 แนวตั้ง ข้อมูลครบ อ่านง่าย ════════════
    เจ้าของ 10 ธ.ค. 69 หลังลองเซฟ PDF จริง: *"จำนวนมันไม่ขึ้น และจัดเรียงหน้ากระดาษไม่ดี
    ฝากจัดหน้ากระดาษใหม่ได้เลย ไม่ต้องเหมือนตัวอย่างเดิมเป๊ะ แต่ข้อมูลครบ และจัดให้เป็นแนวตั้ง
    ดูเรียบร้อยอ่านง่าย ไม่ลายตา"* ⇒ ปลดกฎ "ลอกไฟล์จริงเป๊ะ" ที่เคยบังคับหัว 14 คอลัมน์ */
 const slip=await ev(id=>{const h=bwSlipHtml(id);
   const d=document.createElement('div');d.innerHTML=h;
   const tb=d.querySelectorAll('table.bw-t');
   const grab=t=>({ths:[].map.call(t.querySelectorAll('thead th'),x=>x.textContent.trim()),
     cols:t.querySelectorAll('colgroup col').length,
     rows:[].map.call(t.querySelectorAll('tbody tr'),r=>[].map.call(r.children,c=>c.textContent.trim())),
     foot:[].map.call(t.querySelectorAll('tfoot td'),c=>c.textContent.trim())});
   return {html:h,nTbl:tb.length,a:tb[0]?grab(tb[0]):null,b:tb[1]?grab(tb[1]):null,
     secs:[].map.call(d.querySelectorAll('.bw-sec-h'),x=>x.textContent.trim()),
     meta:(d.querySelector('table.bw-meta')||{textContent:''}).textContent.replace(/\s+/g,' '),
     metaCols:d.querySelectorAll('table.bw-meta colgroup col').length,
     txt:d.textContent.replace(/\s+/g,' ')};},SID);
 const EMPTY8=new Array(8).fill('');
 const srow=i=>((slip.a&&slip.a.rows[i])||EMPTY8);
 t('④ แยกเป็นสองตารางเรียงลงมา (เข้าคลัง / ออกจากคลัง) ไม่ใช่ซ้าย-ขวา',
   slip.nTbl===2&&slip.secs.length===2,slip.nTbl+' / '+JSON.stringify(slip.secs));
 t('④ หัวข้อบอกชัดว่าส่วนไหนคืออะไร',
   (slip.secs[0]||'').indexOf('เข้าคลัง')>=0&&(slip.secs[1]||'').indexOf('ออกจากคลัง')>=0,
   JSON.stringify(slip.secs));
 t('④ 🔑 ตารางมี <colgroup> จริง (ไม่งั้นชื่อยาวจะล้นไปทับช่องจำนวน)',
   slip.a&&slip.a.cols===8&&slip.b&&slip.b.cols===8&&slip.metaCols===4,
   JSON.stringify([slip.a&&slip.a.cols,slip.b&&slip.b.cols,slip.metaCols]));
 t('④ คอลัมน์ครบ 8: # · รหัส · ชื่อสินค้า · ลัง · ชิ้น · ขนาดบรรจุ · ราคา/ลัง · รวมราคา',
   slip.a&&JSON.stringify(slip.a.ths)===JSON.stringify(['#','รหัส','ชื่อสินค้า','ลัง','ชิ้น','ขนาดบรรจุ','ราคา/ลัง','รวมราคา']),
   JSON.stringify(slip.a&&slip.a.ths));
 t('④ ทั้งสองส่วนใช้คอลัมน์ชุดเดียวกัน (เลิกใช้หัวไม่สมมาตรของใบเดิม)',
   slip.b&&JSON.stringify(slip.a.ths)===JSON.stringify(slip.b.ths),JSON.stringify(slip.b&&slip.b.ths));
 t('④ 🔑 จำนวนที่กรอกไว้ต้องพิมพ์ออกมาจริง (ช่อง "ลัง" ของแถวแรก = 5)',
   srow(0)[3]==='5',JSON.stringify(srow(0)));
 t('④ พิมพ์ขนาดบรรจุที่ใช้ ให้คนตรวจเองได้',
   srow(0)[5].indexOf('ลังละ')>=0,srow(0)[5]);
 t('④ รหัสที่ไม่รู้ขนาดลัง ขึ้น "-" ไม่ใช่เดาเป็น 1',
   slip.a.rows.some(r=>r[5]==='-'),JSON.stringify(slip.a.rows.map(r=>r[5])));
 t('④ รหัสที่ไม่รู้ขนาดลัง รวมแยกพร้อมบอกเหตุผล ไม่เอาไปหารรวมกับตัวอื่น',
   slip.html.indexOf('ยังไม่รู้ขนาดลัง')>=0&&(slip.a.foot[1]||'').indexOf('*')>=0,
   JSON.stringify(slip.a.foot));
 t('④ มีแถวรวม บอกจำนวนรายการและยอดรวมเป็น ลัง/ชิ้น',
   (slip.a.foot[0]||'').indexOf('รวม')>=0&&/ลัง/.test(slip.a.foot[1]||''),JSON.stringify(slip.a.foot));
 t('④ ส่วนที่ไม่มีของ ไม่ต้องขึ้นแถวรวมให้รกตา',
   slip.b&&slip.b.foot.length===0,JSON.stringify(slip.b&&slip.b.foot));
 t('④ หัวใบเป็นตารางข้อมูล: ร้านค้า · เลขที่ใบ · วันที่ยืม · ออกใบโดย',
   ['ร้านค้า','เลขที่ใบ','วันที่ยืม','ออกใบโดย'].every(x=>slip.meta.indexOf(x)>=0),slip.meta.slice(0,160));
 t('④ หัวใบมีชื่อร้านและวันที่แบบ พ.ศ. (10/12/2569)',
   slip.txt.indexOf('ใบยืมสินค้า')>=0&&slip.txt.indexOf('เอชแอนด์ซี')>=0&&slip.txt.indexOf('10/12/2569')>=0,
   slip.txt.slice(0,140));
 t('④ หมายเหตุบรรทัดแรกคงที่ + บรรทัดที่สองคือเหตุผล',
   slip.txt.indexOf('บีดียืมสินค้าจาก H&C')>=0&&slip.txt.indexOf('เพื่อส่งไทวัสดุ (รอ PO เข้า)')>=0,
   slip.txt.slice(-320));
 t('④ มีลายเซ็นสองช่อง (ผู้ยืม/ผู้รับ + ผู้ให้ยืม)',
   slip.txt.indexOf('ผู้ยืม/ผู้รับสินค้า')>=0&&slip.txt.indexOf('ผู้ให้ยืมสินค้า')>=0,slip.txt.slice(-200));
 t('④ ราคาต้องว่าง (ไฟล์จริงไม่เคยกรอก — ไม่รู้ ≠ ศูนย์)',
   srow(0)[6]===''&&srow(0)[7]==='',JSON.stringify(srow(0)));
 t('④ เว้นบรรทัดว่างไว้เขียนมืออย่างน้อย 4 บรรทัด',
   slip.a&&slip.a.rows.length>=4,slip.a&&slip.a.rows.length);
 /* ⚠️ ต้องวัดของที่เรนเดอร์จริง ไม่ใช่ค้นสตริงในโค้ด — สองเช็คนี้เคยผ่านทั้งที่ถอดกฎออกแล้ว
    (ชื่อยาวที่ไม่ตัดบรรทัดจะล้น "ข้อความ" ออกนอกเซลล์ แต่ตัว <td> ยังอยู่ในกรอบ จึงจับด้วย
     scrollWidth · และคำว่า bwland อยู่แต่ใน CSS ไม่เคยโผล่ใน HTML ที่ bwSlipHtml คืนมา) */
 v=await ev(id=>{const el=document.getElementById('prArea');
   /* #prArea ถูกซ่อนไว้บนจอ (โชว์เฉพาะตอนพิมพ์) ⇒ ถ้าไม่เปิดให้เห็นก่อน ทุกกล่องจะกว้าง 0
      แล้วเช็คทั้งหมดจะผ่านแบบไม่ได้วัดอะไรเลย · 703px = ความกว้างพิมพ์จริงของ A4 แนวตั้ง
      ขอบ 12mm (186mm @96dpi) */
   const keep=el.getAttribute('style')||"";
   el.style.cssText='display:block;position:absolute;left:0;top:0;width:703px';
   /* ⚠️ ชื่อในฟิกซ์เจอร์สั้นเกินกว่าจะล้นช่อง ⇒ ใส่ชื่อยาวแบบของจริงชั่วคราว ไม่งั้นเช็ค
      "ต้องตัดบรรทัด" ผ่านโดยไม่ได้ทดสอบอะไรเลย (ของจริงคือ บรีสน้ำฟลอรัล ชมพู คู่ 6X(2X560)มล) */
   const k0=Object.keys(BORROW.rows).filter(k=>k.indexOf(id+"|")===0)[0];
   const keepN=k0?BORROW.rows[k0].n:null;
   if(k0)BORROW.rows[k0].n="บรีสทดสอบน้ำฟลอรัล ชมพู คู่ 6X(2X560)มล สูตรเข้มข้นพิเศษ";
   el.innerHTML=bwSlipHtml(id);
   const box=el.getBoundingClientRect(),over=[],spill=[];
   el.querySelectorAll('.bw-doc *').forEach(x=>{const r=x.getBoundingClientRect();
     if(r.width>0&&(r.right>box.right+1||r.left<box.left-1))over.push((x.className||x.tagName)+' '+Math.round(r.right-box.right));});
   /* ⚠️ scrollWidth ใช้ไม่ได้: ช่องตารางเป็น overflow:visible ข้อความล้นออกไปเฉย ๆ โดยที่
      scrollWidth ยังเท่า clientWidth ⇒ ต้องวัดความกว้างของ "ตัวอักษร" ด้วย Range */
   const rg=document.createRange();
   el.querySelectorAll('.bw-t td,.bw-t th,.bw-meta td,.bw-meta th').forEach(x=>{
     if(!x.textContent.trim())return;
     rg.selectNodeContents(x);
     const tw=rg.getBoundingClientRect().width,cw=x.getBoundingClientRect().width;
     if(tw>cw+1)spill.push(x.textContent.trim().slice(0,24)+' '+Math.round(tw)+'>'+Math.round(cw));});
   const doc=el.querySelector('.bw-doc');
   const W=t=>Math.round((el.querySelector(t)||{getBoundingClientRect:()=>({width:0})}).getBoundingClientRect().width);
   const out={over:over.slice(0,4),spill:spill.slice(0,4),h:Math.round(el.scrollHeight),
     page:doc?(getComputedStyle(doc).page||""):"",
     nmW:W('.bw-t tbody td:nth-child(3)'),qW:W('.bw-t tbody td:nth-child(4)')};
   el.innerHTML="";el.setAttribute('style',keep);
   if(k0&&keepN!==null)BORROW.rows[k0].n=keepN;
   return out;},SID);
 t('④ กระดาษเป็นแนวตั้ง — .bw-doc ใช้ @page bwport',v.page==='bwport',v.page||'(ว่าง)');
 t('④ 🔑 ไม่มีอะไรล้นขอบกระดาษ',v.over.length===0,JSON.stringify(v.over));
 t('④ 🔑 ชื่อสินค้ายาวต้องตัดบรรทัดในช่องตัวเอง ไม่ล้นไปทับช่องจำนวน',
   v.spill.length===0,JSON.stringify(v.spill));
 t('④ ช่องชื่อสินค้ากว้างกว่าช่องจำนวนชัดเจน (colgroup ทำงานจริง)',
   v.nmW>v.qW*2.5,v.nmW+' vs '+v.qW);
 t('④ ความสูงอยู่ในหน้าเดียว (ไม่เกินความสูง A4 ที่พิมพ์ได้ ~1050px)',v.h<=1050,v.h);

 /* ════════════ ⑤ คงเหลือ / สถานะ 3 ระดับ ════════════ */
 const K1=await ev(id=>Object.keys(BORROW.rows).filter(k=>BORROW.rows[k].c==='90000001')[0],SID);
 const K3=await ev(id=>Object.keys(BORROW.rows).filter(k=>BORROW.rows[k].c==='90000003')[0],SID);
 v=await ev(k=>({st:bwRowSt(BORROW.rows[k]),L:bwLeft(BORROW.rows[k])}),K1);
 t('⑤ ยังไม่เคลียร์ = open และคงเหลือเท่าที่ยืมมา',
   v.st==='open'&&v.L.cs===5&&v.L.pc===0,v.st+' '+JSON.stringify(v.L));
 v=await ev(k=>({L:bwLeft(BORROW.rows[k])}),K3);
 t('⑤ รหัสที่ไม่รู้ขนาดลัง → ติดธง raw ไม่ใช่เดาเป็น 1',v.L.raw===1&&v.L.ps===0,JSON.stringify(v.L));

 /* เคลียร์บางส่วน: CN 2 ลัง จาก 5 ลัง (ลังละ 12 ⇒ 60 ชิ้น, เคลียร์ 24 เหลือ 36 = 3 ลัง) */
 await ev(k=>{bwClrOpen(k);BW.clr.how='cn';BW.clr.cs=2;BW.clr.pc=0;BW.clr.d='2026-12-12';
   BW.clr.nt='CN เลขที่ 1234';bwClrSave();},K1);
 v=await ev(k=>({st:bwRowSt(BORROW.rows[k]),L:bwLeft(BORROW.rows[k]),
   clr:(BORROW.rows[k].clr||[]).length,sync:window.__sync}),K1);
 t('⑤ เคลียร์ 2 ลัง จาก 5 → สถานะ part',v.st==='part',v.st);
 t('⑤ คงเหลือ 3 ลัง (คำนวณเป็นชิ้นแล้วหารกลับ)',v.L.cs===3&&v.L.pc===0,JSON.stringify(v.L));
 t('⑤ ประวัติการเคลียร์มีหนึ่งรายการ',v.clr===1,v.clr);

 /* เคลียร์ส่วนที่เหลือด้วยการสลับของ */
 await ev(k=>{bwClrOpen(k);BW.clr.how='swap';BW.clr.cs=3;BW.clr.pc=0;BW.clr.d='2026-12-15';
   BW.clr.code='90000002';BW.clr.name='บรีสทดสอบ 6X500มล';bwClrSave();},K1);
 v=await ev(k=>({st:bwRowSt(BORROW.rows[k]),L:bwLeft(BORROW.rows[k]),
   clr:(BORROW.rows[k].clr||[]).map(x=>[x.how,x.cs,x.code])}),K1);
 t('⑤ เคลียร์ครบ → สถานะ done และคงเหลือ 0',v.st==='done'&&v.L.cs===0&&v.L.pc===0,
   v.st+' '+JSON.stringify(v.L));
 /* ⚠️ อ่านแบบกันพัง — ถ้ากฎ "ต่อท้าย ห้ามทับ" ถูกถอดออก อาเรย์จะสั้นลง
    เทสต์ต้อง **รายงาน** ไม่ใช่ตายกลางทางแล้วซ่อนเช็คที่เหลือทั้งหมด */
 t('⑤ ประวัติเดิมไม่ถูกทับ — มีครบสองรายการ เรียงตามที่บันทึก',
   v.clr.length===2&&(v.clr[0]||[])[0]==='cn'&&(v.clr[1]||[])[0]==='swap',JSON.stringify(v.clr));
 t('⑤ การสลับเก็บรหัสที่เอาไปคืนแทนไว้ด้วย',
   v.clr.some(x=>(x||[])[2]==='90000002'),JSON.stringify(v.clr));

 v=await ev(id=>({slip:bwSlipSt(id)}),SID);
 t('⑤ ใบยังไม่ครบ เพราะอีกบรรทัดยังไม่ได้เคลียร์เลย',v.slip==='open',v.slip);

 /* ════════════ ⑥ หน้าประวัติ — วาดได้ · 3 สถานะต่างกัน · อ่านอย่างเดียว ════════════ */
 await ev(()=>{BW.only='all';BW.ym='2026-12';renderBorrow();});
 v=await ev(()=>({slips:document.querySelectorAll('#bwList .bw-slip').length,
   txt:document.getElementById('borrowBody').textContent.replace(/\s+/g,' '),
   pills:[].map.call(document.querySelectorAll('#bwList .bw-r .pill'),x=>x.textContent.trim())}));
 t('⑥ หน้าประวัติวาดใบที่บันทึกไว้',v.slips===1,v.slips);
 t('⑥ มีสถานะทั้ง "ยังไม่เคลียร์" และ "เคลียร์ครบแล้ว" ในใบเดียวกัน',
   v.pills.some(x=>x.indexOf('ยังไม่เคลียร์')>=0)&&v.pills.some(x=>x.indexOf('เคลียร์ครบแล้ว')>=0),
   JSON.stringify(v.pills));
 t('⑥ หน้าบอกสามทางที่เจ้าของสั่งไว้ (CN / คืนของ / สลับ)',
   v.txt.indexOf('ทำ CN')>=0&&v.txt.indexOf('คืนของ')>=0&&v.txt.indexOf('สลับเป็นตัวอื่น')>=0,
   v.txt.slice(0,260));

 const before=await ev(()=>JSON.stringify(BORROW));
 await ev(()=>{const n0=window.__posts.length,s0=window.__sync;
   bwTog(Object.keys(BORROW.items)[0]);bwSetOnly('open');bwSetOnly('all');
   bwSetQ('โอโม');bwSetQ('');bwStepYm(-1);bwStepYm(1);
   window.__ro={p:window.__posts.length-n0,s:window.__sync-s0};});
 v=await ev(()=>({after:JSON.stringify(BORROW),ro:window.__ro}));
 t('⑥ กดดู/ค้นหา/เปิด-ปิดใบ = อ่านอย่างเดียว ข้อมูลเหมือนเดิมเป๊ะ',v.after===before,
   v.after.length+' vs '+before.length);
 t('⑥ และไม่ยิงอะไรออกเลย',v.ro.p===0&&v.ro.s===0,JSON.stringify(v.ro));

 /* ค้นหาเจอ/ไม่เจอ ต้องบอกเป็นคำ ไม่ใช่กล่องเปล่า */
 await ev(()=>{bwSetQ('โอโม');});
 v=await ev(()=>({n:document.querySelectorAll('#bwList .bw-slip').length}));
 t('⑥ ค้น "โอโม" แล้วเจอใบนี้',v.n===1,v.n);
 await ev(()=>{bwSetQ('ไม่มีสินค้านี้แน่นอน');});
 v=await ev(()=>({n:document.querySelectorAll('#bwList .bw-slip').length,
   txt:document.getElementById('bwList').textContent}));
 t('⑥ ค้นไม่เจอ → บอกเป็นคำ ไม่ใช่กล่องเปล่า',v.n===0&&v.txt.indexOf('ไม่เจอ')>=0,v.txt.trim().slice(0,120));
 await ev(()=>{bwSetQ('');});

 /* ════════════ ⑦ ลบ = tombstone ไม่ใช่ลบคีย์ ════════════ */
 await ev(k=>{const B=bwOk();const id=Object.keys(B.items)[0];
   /* ลบบรรทัดเดียวผ่านฟอร์ม: เอาบรรทัดที่สองออก */
   bwEditSlip(id);if(!BW.f)return;BW.f.rows=BW.f.rows.filter(r=>r.c==='90000001');bwFormSave(0);},null);
 v=await ev(()=>({rows:Object.keys(BORROW.rows).length,rdel:Object.keys(BORROW.rdel).length}));
 t('⑦ ลบบรรทัดผ่านฟอร์ม → เหลือหนึ่งบรรทัด และมี tombstone',v.rows===1&&v.rdel===1,
   v.rows+' rows / '+v.rdel+' rdel');
 v=await ev(k=>({clr:(BORROW.rows[k].clr||[]).length}),K1);
 t('⑦ แก้ใบแล้วประวัติการเคลียร์ของบรรทัดที่เหลือต้องไม่หาย',v.clr===2,v.clr);

 await ev(id=>{bwDelSlip(id);},SID);
 v=await ev(()=>({items:Object.keys(BORROW.items).length,del:Object.keys(BORROW.del).length,
   rows:Object.keys(BORROW.rows).length,rdel:Object.keys(BORROW.rdel).length}));
 t('⑦ ยกเลิกใบ → หัวใบหาย แต่มี tombstone ไม่ใช่ลบคีย์เงียบ ๆ',v.items===0&&v.del===1,
   v.items+' items / '+v.del+' del');
 t('⑦ บรรทัดของใบที่ถูกยกเลิกถูกกวาดออกพร้อม tombstone',v.rows===0&&v.rdel===2,
   v.rows+' rows / '+v.rdel+' rdel');

 /* ════════════ ⑧ ติ๊กเฉพาะ "ศูนย์ไม่ได้สั่ง" ใช้กฎเดียวกับป้ายบนจอ ════════════ */
 await ev(()=>{
   BORROW={items:{},rows:{},del:{},rdel:{},up:0};ORD.bwSel={};window.__alerts=[];
   /* ใบสั่งเปล่าของวันนั้น: ทั้งสามรหัสเปิดให้สั่งปกติ (ไม่มีธงอะไร) */
   POSTATUS={dates:["2026-12-10"],data:{"2026-12-10":{
     items:{"90000001":{},"90000002":{},"90000003":{}},
     all:["90000001","90000002","90000003"]}}};
   /* ใบสั่งจริง: ศูนย์สั่งแค่ 90000002 ⇒ อีกสองตัวคือ "ศูนย์ไม่ได้สั่ง" */
   ORDERS={dates:["2026-12-10"],data:{"2026-12-10":{rounds:{main:{"90000002":3}},
     dropped:{},hasResult:false}},names:{},cat:{},catN:{}};
   renderSalesRequests();
 });
 v=await ev(()=>{const codes=["90000001","90000002","90000003"];
   return {skip:codes.filter(c=>bwIsSkip("2026-12-10",c))};});
 t('⑧ ระบบอ่านได้ว่าสองรหัสคือ "ศูนย์ไม่ได้สั่ง"',
   v.skip.length===2&&v.skip.indexOf('90000002')<0,JSON.stringify(v.skip));
 await ev(()=>{bwSelSkip(["90000001","90000002","90000003"]);});
 v=await ev(()=>({sel:Object.keys(ORD.bwSel).sort(),alerts:window.__alerts.length}));
 t('⑧ กดปุ่มแล้วติ๊กให้เฉพาะสองตัวนั้น ไม่ติ๊กตัวที่ศูนย์สั่งแล้ว',
   v.sel.length===2&&v.sel.indexOf('90000002')<0,JSON.stringify(v.sel));
 t('⑧ ไม่ขึ้นข้อความเตือนเมื่อหาเจอ',v.alerts===0,JSON.stringify(v.alerts));
 /* ยังไม่ได้อัพใบสั่ง = บอกเป็นคำว่าทำไมยังติ๊กให้ไม่ได้ ไม่ใช่เงียบ */
 await ev(()=>{ORD.bwSel={};window.__alerts=[];
   ORDERS={dates:[],data:{},names:{},cat:{},catN:{}};POSTATUS={dates:[],data:{}};
   bwSelSkip(["90000001","90000002","90000003"]);});
 v=await ev(()=>({sel:Object.keys(ORD.bwSel).length,a:window.__alerts.join(' ')}));
 t('⑧ ยังไม่อัพใบสั่ง → บอกเป็นคำว่าต้องอัพก่อน และติ๊กเองได้',
   v.sel===0&&v.a.indexOf('อัพใบสั่ง')>=0,v.a.slice(0,140));

 /* ════════════ ⑨ แท็บอยู่ถูกที่ทั้งสองเว็บ ════════════ */
 v=await ev(()=>{
   const og=TAB_GROUPS.filter(g=>g.k==='order')[0]||{tabs:[]};
   const bg=TAB_GROUPS.filter(g=>g.k==='brw')[0];
   return {inOrder:og.tabs.some(x=>x.t==='borrow'&&x.site==='main'),
     grp:!!bg&&bg.site==='admin'&&bg.tabs.some(x=>x.t==='borrow'),
     admList:ADMIN_SITE_GROUPS.indexOf('brw')>=0,
     sup:tabSupOf('brw'),
     site:BD_SITE};});
 t('⑨ เว็บหลัก: อยู่ใต้ 🛒 การสั่งของ (ติด site:"main")',v.inOrder,JSON.stringify(v));
 t('⑨ เว็บแอดมิน: เป็นหมวดใหญ่ของตัวเอง (กลุ่ม brw · site:"admin")',v.grp,v.grp);
 t('⑨ กลุ่ม brw อยู่ใน ADMIN_SITE_GROUPS',v.admList,v.admList);
 t('⑨ อยู่ในปุ่มใหญ่ 🛒 ซื้อเข้า',v.sup==='buy',v.sup);
 /* เว็บหลักต้องไม่มีหมวดใหญ่ brw โผล่มา */
 v=await ev(()=>({grpOn:TAB_GROUPS.filter(tabGrpOnSite).map(g=>g.k),
   tabsOn:(TAB_GROUPS.filter(g=>g.k==='order')[0].tabs||[]).filter(tabOk).map(x=>x.t)}));
 t('⑨ เว็บหลักไม่มีหมวดใหญ่ brw (จะได้ไม่ขึ้นสองที่)',v.grpOn.indexOf('brw')<0,JSON.stringify(v.grpOn));
 t('⑨ เว็บหลักมีหน้า borrow อยู่ในหมวดการสั่งของ',v.tabsOn.indexOf('borrow')>=0,JSON.stringify(v.tabsOn));

 /* เซลล์เปิดไม่ได้ */
 v=await ev(()=>{const old=S.user;S.user={id:'209611',role:'sales',name:'เซลล์',code:'209611'};
   const og=TAB_GROUPS.filter(g=>g.k==='order')[0];
   const can=(og.tabs||[]).filter(tabOk).map(x=>x.t);
   const edit=bwCanEdit();S.user=old;return {can:can,edit:edit};});
 t('⑨ บัญชีเซลล์ไม่เห็นหน้านี้ และแก้ไม่ได้',v.can.indexOf('borrow')<0&&!v.edit,JSON.stringify(v));

 /* ════════════ ⑩ 390px — ไม่มีอะไรเลยขอบ ════════════ */
 await ev(()=>{
   BORROW={items:{},rows:{},del:{},rdel:{},up:0};
   BW={ym:"2026-12",q:"",only:"all",f:null,clr:null,open:{}};
   const now=Date.now();
   BORROW.items.bwTEST={d:"2026-12-10",co:"บริษัท เอชแอนด์ซี เอ็กซ์พีเรียนซ์ จำกัด",
     nt:"เพื่อส่งไทวัสดุ (รอ PO เข้า) — ยาวพอให้ขึ้นบรรทัดใหม่บนมือถือ",at:now,up:now,byName:"ผู้จัดการ"};
   BORROW.rows["bwTEST|r1"]={sl:"bwTEST",side:"in",c:"90000001",n:"โอโมทดสอบ 12X100ก ชื่อยาวมากเพื่อทดสอบการตัดบรรทัด",
     cs:5,pc:0,ps:12,clr:[{id:"c1",at:now,d:"2026-12-12",how:"cn",cs:2,pc:0,nt:"CN เลขที่ 1234",byName:"ผู้จัดการ"}],at:now,up:now};
   BW.open.bwTEST=1;renderBorrow();});
 await pg.setViewportSize({width:390,height:900});
 await pg.waitForTimeout(120);
 v=await ev(()=>{
   const over=[];const W=document.documentElement.clientWidth;
   document.querySelectorAll('#borrowBody *').forEach(el=>{
     const r=el.getBoundingClientRect();
     if(r.width>0&&(r.right>W+1||r.left<-1))over.push((el.className||el.tagName)+' '+Math.round(r.left)+'→'+Math.round(r.right));});
   const small=[];
   document.querySelectorAll('#borrowBody button').forEach(el=>{
     const r=el.getBoundingClientRect();if(r.height>0&&r.height<30)small.push(el.textContent.trim()+' '+Math.round(r.height));});
   return {doc:document.documentElement.scrollWidth,W:W,over:over.slice(0,4),small:small.slice(0,4)};});
 t('⑩ 390px: หน้าไม่กว้างเกินจอ',v.doc<=v.W+1,v.doc+' vs '+v.W);
 t('⑩ 390px: ไม่มี element ไหนเลยขอบ',v.over.length===0,JSON.stringify(v.over));
 t('⑩ 390px: ไม่มีปุ่มเตี้ยกว่า 30px',v.small.length===0,JSON.stringify(v.small));
 /* ฟอร์มกรอกใบ + กล่องเคลียร์ ก็ต้องอยู่ในจอเหมือนกัน (ตารางฟอร์มมี 6 คอลัมน์) */
 await ev(()=>{BW.f={id:"",d:"2026-12-10",co:BW_CO,nt:"",
   rows:[{rid:"r1",c:"90000001",n:"โอโมทดสอบ 12X100ก",cs:5,pc:0,ps:12}]};
   BW.clr={k:"bwTEST|r1",d:"2026-12-12",how:"swap",cs:1,pc:0,code:"90000002",name:"บรีสทดสอบ",nt:""};
   renderBorrow();});
 await pg.waitForTimeout(120);
 v=await ev(()=>{const over=[];const W=document.documentElement.clientWidth;
   document.querySelectorAll('#borrowBody *').forEach(el=>{const r=el.getBoundingClientRect();
     if(r.width>0&&(r.right>W+1||r.left<-1))over.push((el.className||el.tagName)+' '+Math.round(r.left)+'→'+Math.round(r.right));});
   return {doc:document.documentElement.scrollWidth,W:W,over:over.slice(0,4),
     form:!!document.querySelector('.bw-form'),clr:!!document.querySelector('.bw-clrbox')};});
 t('⑩ 390px: ฟอร์มกรอกใบและกล่องเคลียร์วาดได้',v.form&&v.clr,JSON.stringify([v.form,v.clr]));
 t('⑩ 390px: ฟอร์ม/กล่องเคลียร์ไม่มีอะไรเลยขอบ',v.over.length===0&&v.doc<=v.W+1,
   JSON.stringify(v.over)+' doc '+v.doc+'/'+v.W);
 await ev(()=>{BW.f=null;BW.clr=null;});
 await pg.setViewportSize({width:1280,height:1000});

 /* ════════════ ⑪ เว็บแอดมิน: แอดมิน 1-4 เข้าได้ และเห็นเป็นหมวดใหญ่ ════════════ */
 {
  const pg2=await ctx.newPage();
  const e2=[];pg2.on('pageerror',x=>e2.push(String(x)));
  const H2=fs.readFileSync(ADMIN,'utf8');
  await pg2.route('https://bd-borrow-admin.test/**',rq=>rq.fulfill({status:200,contentType:'text/html; charset=utf-8',body:H2}));
  await pg2.goto('https://bd-borrow-admin.test/');
  const r2=await pg2.evaluate(()=>{
    S.user={id:'admin3',role:'manager',name:'แอดมิน 3',code:''};
    const grps=TAB_GROUPS.filter(tabGrpOnSite).map(g=>g.k);
    const brw=TAB_GROUPS.filter(g=>g.k==='brw')[0];
    const tabs=(brw&&brw.tabs||[]).filter(tabOk).map(x=>x.t);
    const ordTabs=(TAB_GROUPS.filter(g=>g.k==='order')[0].tabs||[]).filter(tabOk).map(x=>x.t);
    return {site:BD_SITE,grps:grps,tabs:tabs,ordTabs:ordTabs,
      ok4:['manager','admin1','admin2','admin3','admin4'].every(u=>{
        S.user={id:u,role:'manager',name:u,code:''};
        return siteRoleOk('manager',u)&&bwCanEdit();})};});
  t('⑪ เว็บแอดมินมีหมวดใหญ่ 🤝 ยืม/คืนสินค้า',r2.grps.indexOf('brw')>=0,JSON.stringify(r2.grps));
  t('⑪ แอดมิน 3 เปิดหน้า borrow ในหมวดนั้นได้',r2.tabs.indexOf('borrow')>=0,JSON.stringify(r2.tabs));
  t('⑪ เว็บแอดมินไม่มีหน้า borrow ซ้ำในหมวดการสั่งของ',r2.ordTabs.indexOf('borrow')<0,JSON.stringify(r2.ordTabs));
  t('⑪ ครบทั้ง 4 แอดมิน + manager เข้าเว็บแอดมินและแก้ได้',r2.ok4,r2.ok4);
  t('⑪ ไม่มี error บนเว็บแอดมิน',e2.length===0,e2.slice(0,2).join(' | '));
  await pg2.close();
 }

 /* ════════════ ⑬ 📅 ติ๊กวันนึง สลับไปอีกวัน แล้วค่อยกดสร้างใบ — จำนวนต้องไม่หาย ════════════
    เจ้าของ 10 ธ.ค. 69: *"พอกดเลือกสินค้าที่จะสร้างใบยืม พอเป็นสินค้าวันนั้น ๆ จำนวนมันจะติดมาด้วย
    แต่พอสลับไปอีกวันนึง แล้วกดสร้างใบยืม จำนวนของรายการนั้น ๆ จะหายไป"* */
 await ev(()=>{
   REQUESTS={data:{
     "2026-12-08":{"209611":{by:"เซลล์หนึ่ง",items:{"90000001":{cs:20,pc:0}}},
                   "209612":{by:"เซลล์สอง",items:{"90000001":{cs:5,pc:3}}}},
     "2026-12-10":{"209611":{by:"เซลล์หนึ่ง",items:{"90000002":{cs:7,pc:0}}}}}};
   BW.f=null;ORD.bwSel={};ORD.bwOpen=true;
   ORD.date="2026-12-08";renderSalesRequests();
   bwSelTog('90000001');                 /* ติ๊กตอนอยู่วันที่ 8 — รวมสองสาย = 25 ลัง 3 ชิ้น */
   ORD.date="2026-12-10";renderSalesRequests();   /* แล้วสลับไปวันที่ 10 ก่อนกดสร้าง */
   bwSelTog('90000002');                 /* ติ๊กของวันที่ 10 ด้วย = 7 ลัง */
   bwNewFromSel();});
 v=await ev(()=>({rows:(BW.f&&BW.f.rows||[]).map(r=>[r.c,r.cs,r.pc]),tab:CURTAB}));
 const bwq=c=>(v.rows.filter(r=>r[0]===c)[0]||['',null,null]);
 t('⑬ 🔑 รหัสที่ติ๊กไว้ตั้งแต่วันที่ 8 ยังได้จำนวนของวันนั้นมาเต็ม (25 ลัง 3 ชิ้น)',
   bwq('90000001')[1]===25&&bwq('90000001')[2]===3,JSON.stringify(v.rows));
 t('⑬ รหัสที่ติ๊กในวันที่ 10 ก็ได้จำนวนของวันที่ 10 (7 ลัง)',
   bwq('90000002')[1]===7,JSON.stringify(v.rows));
 t('⑬ ไปหน้าใบยืมพร้อมแบบร่างสองบรรทัด',v.tab==='borrow'&&v.rows.length===2,v.tab+' / '+v.rows.length);
 /* ติ๊กเก่าที่เก็บเป็น 1 (ก่อนมีกฎนี้) ต้องยังอ่านได้ ไม่ใช่กลายเป็น 0 เงียบ ๆ */
 await ev(()=>{BW.f=null;ORD.bwSel={"90000001":1};ORD.date="2026-12-08";bwNewFromSel();});
 v=await ev(()=>({rows:(BW.f&&BW.f.rows||[]).map(r=>[r.c,r.cs,r.pc])}));
 t('⑬ ติ๊กรูปแบบเก่า (เก็บเป็น 1) ยังถอยไปหาจำนวนของวันที่เลือกอยู่ได้',
   (v.rows[0]||[])[1]===25,JSON.stringify(v.rows));
 /* ติ๊กแล้วยังไม่เคยแตะข้อมูลจริง */
 v=await ev(()=>({req:JSON.stringify(REQUESTS),posts:window.__posts.length}));
 const reqSnap=v.req;
 await ev(()=>{ORD.bwSel={};ORD.date="2026-12-08";renderSalesRequests();bwSelTog('90000001');});
 v=await ev(()=>({req:JSON.stringify(REQUESTS),sel:JSON.stringify(ORD.bwSel)}));
 t('⑬ ติ๊กแล้วคำขอของเซลล์ไม่ถูกแตะเลย และเก็บวันที่ติ๊กไว้ด้วย',
   v.req===reqSnap&&v.sel.indexOf('2026-12-08')>=0,v.sel.slice(0,90));

 t('⑫ ไม่มี JS error ตลอดการทดสอบ',errs.length===0,errs.slice(0,3).join(' | '));

 }catch(E){t('⚠️ ชุดทดสอบหยุดกลางทาง — ต้องรายงาน ไม่ใช่เงียบ',false,String((E&&E.message)||E).slice(0,160));}

 await b.close();
 let p=0,f=0;
 A.forEach(([ok,n,x])=>{if(ok){p++;console.log('  ✓ '+n);}else{f++;console.log('  ✗ '+n+(x?'  → '+x:''));}});
 console.log('\n'+(f===0?'ALL PASS ('+p+' checks)':f+' FAILED of '+(p+f)));
 process.exit(f===0?0:1);
})().catch(e=>{console.error(e);process.exit(1);});
