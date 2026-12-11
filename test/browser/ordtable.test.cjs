/* 📋 หน้าใบสั่งของ (แอดมินอัพ) — ตาราง "รายการที่สั่งรอบนี้"

   เจ้าของสั่ง 10 ธ.ค. 69: *"หน้าใบสั่งของ (แอดมินอัพ) อยากให้หน้าตาคล้ายกับคำขอสินค้าจากเซลล์
   โดยมีรหัสเซลล์ที่ขอของออเดอร์นั้นๆขึ้นโชว์ด้วย ว่าขอมาจำนวนเท่าไหร่ ถ้าหากไม่มีเซลล์ขอก็ไม่ต้อง
   ขึ้น นั่นหมายความว่าศูนย์สั่งมาสต็อคเอง ให้ระบุจำนวนที่ได้ / drop และระบุวันที่ของเข้า และเอา
   สต้อคคงเหลือออกไป ในส่วนทั้งหมดนี้ไว้สำหรับดูย้อนหลังการสั่งของได้"*

   สิ่งที่ต้องพิสูจน์:
     • ตารางครอบ **ทุกรหัสที่ศูนย์สั่งรอบนี้** ไม่ใช่เฉพาะตัวที่ได้ของ (เป็นหน้าไว้ย้อนดู)
     • ช่อง 🙋 เซลล์ที่ขอ: สาย + จำนวน · ไม่มีคนขอ ⇒ บอกเป็นคำว่าศูนย์สั่งเข้าสต็อกเอง
     • คำขอของ **รอบก่อนหน้า** ต้องไม่หลุดมาอยู่ในรอบนี้
     • มีช่อง ได้ / Drop / 📥 ของเข้าคลัง และ **ไม่มีช่องสต็อกคงเหลือ**
     • ยังไม่มีไฟล์ Drop = "รอผล" ไม่ใช่ 0 · ยังไม่มีไฟล์ PSI = "รอไฟล์ PSI" ไม่ใช่ "ยังไม่เข้าคลัง"
     • อ่านอย่างเดียว — วาดหน้าแล้วข้อมูลเหมือนเดิมเป๊ะ
     • 390px: พับเป็นการ์ด ไม่มีอะไรเลยขอบ
   ⛔ รหัส/ชื่อสินค้าในเทสต์สมมติขึ้นเอง — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();
const ORIGIN='https://bd-ordtable.test/';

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

 /* สองรอบสั่ง: 8 ธ.ค. (รอบก่อน) และ 10 ธ.ค. (รอบที่ดู)
    รอบ 10 ธ.ค. สั่ง 4 รหัส · ใบ Drop: 90000002 ได้ 3 จาก 5 (บางส่วน) · 90000003 ดรอปหมด
    คำขอเซลล์: 9 ธ.ค. CT11 ขอ 90000001 5 ลัง · CT12 ขอ 90000001 1 ลัง, 90000002 2 ลัง
                7 ธ.ค. CT11 ขอ 90000004 9 ลัง  ⇒ เป็นของรอบ 8 ธ.ค. ห้ามหลุดมารอบนี้ */
 await pg.evaluate(`
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};
  window.__sync=0;window.syncToServer=()=>{window.__sync++};
  window.__posts=[];
  window.fetch=(u,o)=>{window.__posts.push(String(u));return Promise.resolve({ok:true,json:()=>Promise.resolve({})});};
  S.user={id:'manager',role:'manager',name:'ผู้จัดการ',code:''};
  DATA.lines={"209611":{display:"CT11",name:"เซลล์หนึ่ง"},"209612":{display:"CT12",name:"เซลล์สอง"}};
  DATA.focus_order=["209611","209612"];DATA.daily={};DATA.monthly={};
  MASTER={items:{"90000001":"โอโมทดสอบ 12X100ก","90000002":"บรีสทดสอบ 6X500มล",
    "90000003":"ซันไลต์ทดสอบ 24X90ก","90000004":"คอมฟอร์ททดสอบ 12X450มล"},det:{}};
  STOCKD={date:null,rows:[],names:{}};ISL={rows:{},up:0};PSI={rows:{},days:{},up:0};
  POSTATUS={dates:[],data:{}};
  ORDERS={dates:["2026-12-08","2026-12-10"],names:{},cat:{},catN:{},data:{
    "2026-12-08":{rounds:{main:{"90000004":9}},dropped:{},hasResult:false},
    "2026-12-10":{rounds:{main:{"90000001":6,"90000002":5,"90000003":4,"90000004":2}},
      dropped:{"90000002":{o:5,d:3,q:2},"90000003":{o:4,d:0,q:4}},hasResult:true,dropVal:0}}};
  REQUESTS={data:{
    "2026-12-07":{"209611":{by:"เซลล์หนึ่ง",items:{"90000004":{cs:9,pc:0}}}},
    "2026-12-09":{"209611":{by:"เซลล์หนึ่ง",items:{"90000001":{cs:5,pc:0}}},
                  "209612":{by:"เซลล์สอง",items:{"90000001":{cs:1,pc:0},"90000002":{cs:2,pc:0}}}}}};
  ORD.date="2026-12-10";
 `);
 await ev(()=>{renderOrder();});

 let v=await ev(()=>{
   const tb=document.querySelector('#orderRecv table');
   const ths=[].map.call(tb.querySelectorAll('thead th'),x=>x.textContent.trim());
   const rows=[].map.call(tb.querySelectorAll('tbody tr:not(.grp-row)'),
     r=>[].map.call(r.children,c=>c.textContent.replace(/\s+/g,' ').trim()));
   return {ths:ths,rows:rows,txt:document.getElementById('orderRecv').textContent.replace(/\s+/g,' ')};});

 /* ① คอลัมน์ */
 t('① มีช่อง 🙋 เซลล์ที่ขอ',v.ths.some(x=>x.indexOf('เซลล์ที่ขอ')>=0),JSON.stringify(v.ths));
 t('① มีช่อง ได้ และ Drop แยกกัน',v.ths.indexOf('ได้')>=0&&v.ths.indexOf('Drop')>=0,JSON.stringify(v.ths));
 t('① มีช่อง 📥 ของเข้าคลัง',v.ths.some(x=>x.indexOf('ของเข้าคลัง')>=0),JSON.stringify(v.ths));
 t('① ไม่มีช่องสต็อกคงเหลือ (เจ้าของสั่งให้เอาออก)',
   !v.ths.some(x=>x.indexOf('สต็อกคงเหลือ')>=0||x.indexOf('สต้อค')>=0),JSON.stringify(v.ths));
 t('① มีช่องศูนย์สั่ง',v.ths.indexOf('ศูนย์สั่ง')>=0,JSON.stringify(v.ths));

 /* ② ครอบทุกรหัสที่สั่ง ไม่ใช่เฉพาะตัวที่ได้ของ */
 t('② ตารางมีครบ 4 รหัสที่สั่งรอบนี้ (รวมตัวที่ดรอปหมด)',v.rows.length===4,v.rows.length);
 t('② รหัสที่ดรอปทั้งหมดก็ยังอยู่ในตาราง',v.rows.some(r=>r[0]==='90000003'),
   JSON.stringify(v.rows.map(r=>r[0])));

 /* ⚠️ คืนอาเรย์ว่างที่อ่านช่องไหนก็ได้เป็น '' — ถ้ากฎ "ครอบทุกรหัสที่สั่ง" ถูกถอดออก
    แถวจะหายไป เทสต์ต้อง **รายงาน** ไม่ใช่ตายกลางทางแล้วซ่อนเช็คที่เหลือ */
 const EMPTY=new Array(8).fill('');
 const byCode=c=>v.rows.filter(r=>r[0]===c)[0]||EMPTY;
 /* ③ เซลล์ที่ขอ */
 t('③ 90000001 โชว์ทั้งสองสายพร้อมจำนวน (CT11 5/0 · CT12 1/0)',
   byCode('90000001')[2].indexOf('CT11')>=0&&byCode('90000001')[2].indexOf('5/0')>=0&&
   byCode('90000001')[2].indexOf('CT12')>=0&&byCode('90000001')[2].indexOf('1/0')>=0,
   byCode('90000001')[2]);
 t('③ 90000002 โชว์เฉพาะ CT12',
   byCode('90000002')[2].indexOf('CT12')>=0&&byCode('90000002')[2].indexOf('CT11')<0,
   byCode('90000002')[2]);
 t('③ ไม่มีเซลล์ขอ → บอกเป็นคำว่าศูนย์สั่งเข้าสต็อกเอง',
   byCode('90000003')[2].indexOf('ศูนย์สั่งเข้าสต็อกเอง')>=0,byCode('90000003')[2]);
 t('③ 🔑 คำขอของรอบก่อน (7 ธ.ค.) ต้องไม่หลุดมาอยู่รอบนี้ (90000004)',
   byCode('90000004')[2].indexOf('ศูนย์สั่งเข้าสต็อกเอง')>=0,byCode('90000004')[2]);
 const ask=await ev(()=>({a:ordAsk("2026-12-08"),b:ordAsk("2026-12-10")}));
 t('③ รอบ 8 ธ.ค. ถึงจะเป็นเจ้าของคำขอ 7 ธ.ค.',
   !!ask.a['90000004']&&!ask.b['90000004'],JSON.stringify(Object.keys(ask.a))+' | '+JSON.stringify(Object.keys(ask.b)));

 /* ④ ได้ / Drop */
 t('④ 90000001 ไม่อยู่ในใบ Drop ⇒ ได้เต็ม 6 ลัง · Drop ว่าง',
   byCode('90000001')[3]==='6'&&byCode('90000001')[4]==='6'&&byCode('90000001')[5]==='-',
   JSON.stringify(byCode('90000001')));
 t('④ 90000002 ได้บางส่วน 3 · Drop 2',
   byCode('90000002')[4]==='3'&&byCode('90000002')[5]==='2',JSON.stringify(byCode('90000002')));
 t('④ 90000003 ดรอปหมด ได้ 0 · Drop 4',
   byCode('90000003')[4]==='0'&&byCode('90000003')[5]==='4',JSON.stringify(byCode('90000003')));
 t('④ สถานะอ่านออกทั้งสามแบบ',
   byCode('90000001')[7].indexOf('ได้ของ')>=0&&byCode('90000002')[7].indexOf('บางส่วน')>=0&&
   byCode('90000003')[7].indexOf('Drop ทั้งหมด')>=0,
   [byCode('90000001')[7],byCode('90000002')[7],byCode('90000003')[7]].join(' | '));

 /* ⑤ ของเข้าคลัง — ยังไม่มีไฟล์ PSI ⇒ "รอไฟล์ PSI" ไม่ใช่ "ยังไม่เข้าคลัง" */
 t('⑤ ยังไม่มีไฟล์ PSI → บอกว่ารอไฟล์ ไม่ใช่กล่าวหาว่ายังไม่เข้าคลัง',
   byCode('90000001')[6].indexOf('รอไฟล์ PSI')>=0&&byCode('90000001')[6].indexOf('ยังไม่เข้าคลัง')<0,
   byCode('90000001')[6]);
 await ev(()=>{
   PSI={rows:{"2026-12-11|90000001":{cs:6,cr:"2026-12-10",niv:0}},days:{"2026-12-11":{}},up:Date.now()};
   if(window.psiIdxC)window.psiIdxC=null;
   renderOrder();});
 v=await ev(()=>{const tb=document.querySelector('#orderRecv table');
   return {rows:[].map.call(tb.querySelectorAll('tbody tr:not(.grp-row)'),
     r=>[].map.call(r.children,c=>c.textContent.replace(/\s+/g,' ').trim()))};});
 const g1=v.rows.filter(r=>r[0]==='90000001')[0]||EMPTY;
 t('⑤ มีไฟล์ PSI แล้ว → ขึ้นวันที่ของเข้าคลัง',g1[6].indexOf('เข้าคลัง')>=0,g1[6]);

 /* ⑥ ยังไม่มีไฟล์ Drop = รอผล ไม่ใช่ 0 */
 await ev(()=>{ORDERS.data["2026-12-10"].hasResult=false;ORDERS.data["2026-12-10"].dropped={};
   PSI={rows:{},days:{},up:0};renderOrder();});
 v=await ev(()=>{const tb=document.querySelector('#orderRecv table');
   return {rows:[].map.call(tb.querySelectorAll('tbody tr:not(.grp-row)'),
     r=>[].map.call(r.children,c=>c.textContent.replace(/\s+/g,' ').trim()))};});
 const w1=v.rows.filter(r=>r[0]==='90000001')[0]||EMPTY;
 t('⑥ ยังไม่มีผล → ช่องได้/Drop เป็น "รอผล" ไม่ใช่ 0',
   w1[4]==='รอผล'&&w1[5]==='รอผล',JSON.stringify(w1));
 t('⑥ และสถานะเป็น "รอผล Unilever"',w1[7].indexOf('รอผล Unilever')>=0,w1[7]);
 t('⑥ ยังไม่มีผล → ช่องของเข้าคลังไม่กล่าวหาอะไร',w1[6]==='—',w1[6]);
 await ev(()=>{ORDERS.data["2026-12-10"].hasResult=true;
   ORDERS.data["2026-12-10"].dropped={"90000002":{o:5,d:3,q:2},"90000003":{o:4,d:0,q:4}};});

 /* ⑦ อ่านอย่างเดียว */
 const before=await ev(()=>JSON.stringify({o:ORDERS,r:REQUESTS,p:POSTATUS,s:STOCKD}));
 await ev(()=>{const n0=window.__posts.length,s0=window.__sync;
   renderOrder();renderOrder();window.__ro={p:window.__posts.length-n0,s:window.__sync-s0};});
 v=await ev(()=>({after:JSON.stringify({o:ORDERS,r:REQUESTS,p:POSTATUS,s:STOCKD}),ro:window.__ro}));
 t('⑦ วาดหน้าแล้วข้อมูลเหมือนเดิมเป๊ะ และไม่ยิงอะไรออก',
   v.after===before&&v.ro.p===0&&v.ro.s===0,JSON.stringify(v.ro));

 /* ⑧ 390px — พับเป็นการ์ด */
 await pg.setViewportSize({width:390,height:900});
 await ev(()=>{renderOrder();});
 await pg.waitForTimeout(120);
 v=await ev(()=>{
   const over=[];const W=document.documentElement.clientWidth;
   document.querySelectorAll('#orderRecv *').forEach(el=>{const r=el.getBoundingClientRect();
     if(r.width>0&&(r.right>W+1||r.left<-1))over.push((el.className||el.tagName)+' '+Math.round(r.left)+'→'+Math.round(r.right));});
   const tb=document.querySelector('#orderRecv table');
   const td=tb.querySelector('tbody tr:not(.grp-row) td:nth-child(3)');
   return {over:over.slice(0,4),fold:getComputedStyle(tb.querySelector('thead')).display,
     lab:td?getComputedStyle(td,'::before').content:''};});
 t('⑧ 390px: ตารางพับเป็นการ์ด (ซ่อนหัวตาราง)',v.fold==='none',v.fold);
 t('⑧ 390px: ทุกช่องมีป้ายกำกับ',String(v.lab).indexOf('เซลล์ที่ขอ')>=0,v.lab);
 t('⑧ 390px: ไม่มีอะไรเลยขอบ',v.over.length===0,JSON.stringify(v.over));
 await pg.setViewportSize({width:1280,height:1000});

 /* ════════════ ⑩ 🔢 ของเข้าคลัง = "ของรอบนี้" เท่านั้น ห้ามรวมรอบหลังมาด้วย ════════════
    เจ้าของ 10 ธ.ค. 69 พร้อมภาพหน้าจอ: *"ทำไมสถานะของเข้า จำนวนมันเบิ้ล คูณสองจากที่สั่ง
    แทบทุกรายการเลย"* — ฟิกซ์เจอร์นี้คือรูปเดียวกับหน้าจอเขาเป๊ะ: สั่งรหัสเดิมสองรอบ
    (5 ธ.ค. และ 8 ธ.ค.) · ของเข้าสองครั้ง ครั้งละรอบ (6 ธ.ค. และ 9 ธ.ค.)
    ก่อนแก้: รอบ 5 ธ.ค. สั่ง 50 ขึ้น "เข้าคลัง 9 ธ.ค. · 100 ลัง" · สั่ง 100 ขึ้น "220 ลัง" */
 await ev(()=>{
   MASTER.items["90000009"]="สินค้าทดสอบ ข";
   ORDERS={dates:["2026-12-05","2026-12-08"],names:{},cat:{},catN:{},data:{
     "2026-12-05":{rounds:{main:{"90000001":50,"90000009":100}},dropped:{},hasResult:true,dropVal:0},
     "2026-12-08":{rounds:{main:{"90000001":50,"90000009":120}},dropped:{},hasResult:true,dropVal:0}}};
   PSI={up:1,days:{"2026-12-06":{n:2},"2026-12-09":{n:2}},rows:{
     "2026-12-06|90000001":{cs:50,pc:0,v:1000,fr:0,iq:50,inv:["A1"],cr:"2026-12-05"},
     "2026-12-06|90000009":{cs:100,pc:0,v:2000,fr:0,iq:100,inv:["A1"],cr:"2026-12-05"},
     "2026-12-09|90000001":{cs:50,pc:0,v:1000,fr:0,iq:50,inv:["B1"],cr:"2026-12-08"},
     "2026-12-09|90000009":{cs:120,pc:0,v:2400,fr:0,iq:120,inv:["B1"],cr:"2026-12-08"}}};
   psiBust();psiOrdBust();ORD.date="2026-12-05";renderOrder();});
 const recv=()=>ev(()=>{const o={};
   [].forEach.call(document.querySelectorAll('#orderRecv table tbody tr:not(.grp-row)'),r=>{
     const c=r.children;if(c.length<7)return;
     o[c[0].textContent.trim()]=c[6].textContent.replace(/\s+/g,' ').trim();});
   return o;});
 let g=await recv();
 t('⑩ รอบ 5 ธ.ค. สั่ง 50 → ของเข้าคลัง 50 ลัง (ไม่ใช่ 100)',
   (g['90000001']||'').indexOf('50 ลัง')>=0&&(g['90000001']||'').indexOf('100 ลัง')<0,g['90000001']);
 t('⑩ รอบ 5 ธ.ค. สั่ง 100 → ของเข้าคลัง 100 ลัง (ไม่ใช่ 220)',
   (g['90000009']||'').indexOf('100 ลัง')>=0&&(g['90000009']||'').indexOf('220')<0,g['90000009']);
 t('⑩ วันที่ก็ต้องเป็นวันที่ของรอบนี้เข้า (6 ธ.ค.) ไม่ใช่ 9 ธ.ค. ของรอบหลัง',
   (g['90000001']||'').indexOf('6 ธ.ค.')>=0&&(g['90000001']||'').indexOf('9 ธ.ค.')<0,g['90000001']);
 await ev(()=>{ORD.date="2026-12-08";renderOrder();});
 g=await recv();
 t('⑩ รอบ 8 ธ.ค. ยังอ่านของตัวเองได้ครบ (50 ลัง · 9 ธ.ค.)',
   (g['90000001']||'').indexOf('50 ลัง')>=0&&(g['90000001']||'').indexOf('9 ธ.ค.')>=0,g['90000001']);
 t('⑩ รอบ 8 ธ.ค. สั่ง 120 → 120 ลัง',
   (g['90000009']||'').indexOf('120 ลัง')>=0,g['90000009']);
 /* 🔁 ป้ายเดียวกันนี้ใช้ที่หน้าคำขอสินค้าจากเซลล์ด้วย — ต้องหายเบิ้ลพร้อมกัน */
 v=await ev(()=>({a:reqStatusCell("2026-12-05","90000001").badge,
                  b:reqStatusCell("2026-12-08","90000001").badge}));
 t('⑩ สถานะคำขอของเซลล์ก็ยึดรอบเดียวกัน ไม่เบิ้ล',
   v.a.indexOf('50 ลัง')>=0&&v.a.indexOf('100 ลัง')<0,String(v.a).replace(/<[^>]*>/g,' ').slice(0,120));
 /* ถามด้วยวันที่ "ก่อนรอบแรกสุด" (เช่นเซลล์ขอมาก่อนศูนย์จะสั่ง) → ต้องยึดรอบแรก
    ไม่ใช่ถอยไปใช้วิธีรวมทุกรอบ ซึ่งเป็นตัวที่ทำให้เลขเบิ้ลตั้งแต่แรก */
 v=await ev(()=>({r:psiRoundOf("90000001","2026-12-01"),
   p:String(psiPill("2026-12-01","90000001")).replace(/<[^>]*>/g,' ')}));
 t('⑩ ถามด้วยวันก่อนรอบแรกสุด → ยึดรอบแรก (5 ธ.ค.) ไม่กลับไปรวมทุกรอบ',
   v.r==='2026-12-05'&&v.p.indexOf('50 ลัง')>=0&&v.p.indexOf('100 ลัง')<0,v.r+' | '+v.p.trim());
 /* รหัสที่ไม่เคยมีใบสั่งรอบไหนเลย → จับคู่รายรอบไม่ได้ ต้องไม่พังและไม่โกหกว่า "ยังไม่เข้า" */
 v=await ev(()=>({p:psiPill("2026-12-05","90000777"),r:psiRoundOf("90000777","2026-12-05")}));
 t('⑩ รหัสที่ไม่เคยสั่ง → ไม่มีรอบให้ยึด และไม่พัง',v.r===''&&typeof v.p==='string',v.r+' | '+v.p);
 /* อ่านอย่างเดียว */
 v=await ev(()=>({posts:window.__posts.length,sync:window.__sync}));
 t('⑩ วาดตารางนี้ไม่ยิงอะไรออก ไม่เซฟอะไร',v.posts===0&&v.sync===0,v.posts+' / '+v.sync);

 /* ════════════ ⑪ 📥 หน้าค้นหาสถานะสินค้า ต้องบอก "ของเข้าคลังหรือยัง" ด้วย ════════════
    เจ้าของสั่ง 11 ธ.ค. 69 พร้อมภาพหน้าจอหน้า 🛒 การสั่งของ:
      *"เวลาไล่เสิจสินค้าที่เคยสั่ง ให้ขึ้นด้วยสถานะที่สั่งไปได้ของไหม ของเข้าคลังหรือยัง
        ให้เหมือนหน้าคำขอจากเซลล์สั่งของ/ และหน้าใบสั่งของ แอดมินอัพ"*
    📏 วัดก่อนแก้: หัวตาราง = วันสั่ง · ศูนย์สั่ง · ได้ · สถานะ — **ไม่มีคำว่า "เข้าคลัง" เลย**
       ทั้งที่ `psiPill` ตอบถูกอยู่แล้วทุกรอบ (6 ก.ย. 2 ลัง · 6 ธ.ค. 50 ลัง · 9 ธ.ค. 30 ลัง)
    ฟิกซ์เจอร์นี้คือรูปเดียวกับหน้าจอเขา: รหัสเดียวหลายรอบ และมีรอบ 4 ก.ย. ที่ **ใบ Drop
    ไม่เคยมา (🕓 รอผล) แต่ของเข้าคลังแล้วจริง** ซึ่งเป็นแถวที่พิสูจน์ว่าห้ามผูกกับใบ Drop
    ⚠️ ต้องเปิด #orderView ให้เห็นจริง ไม่งั้นทุกกล่องวัดได้ 0 แล้วบล็อก 390px ผ่านฟรี
       (บทเรียนเดียวกับ #prArea ในใบยืมสินค้า) */
 await ev(()=>{
   MASTER.items["90000001"]="คอมฟอร์ททดสอบ บูส 12X24X17มล";
   MASTER.items["90000005"]="สินค้าทดสอบ ค";
   ORDERS={dates:["2026-09-04","2026-12-05","2026-12-08"],names:{},cat:{},catN:{},data:{
     "2026-09-04":{rounds:{main:{"90000001":2}},dropped:{},hasResult:false},
     "2026-12-05":{rounds:{main:{"90000001":50}},dropped:{},hasResult:true,dropVal:0},
     /* 90000005 อยู่ในใบ Drop แต่ไม่อยู่ในใบสั่งของเรารอบนี้ */
     "2026-12-08":{rounds:{main:{"90000001":30}},
       dropped:{"90000005":{o:4,d:0,q:4}},hasResult:true,dropVal:0}}};
   PSI={up:1,days:{"2026-09-06":{n:1},"2026-12-06":{n:1},"2026-12-09":{n:1}},rows:{
     "2026-09-06|90000001":{cs:2,pc:0,v:40,fr:0,iq:2,inv:["S1"],cr:"2026-09-04"},
     "2026-12-06|90000001":{cs:50,pc:0,v:1000,fr:0,iq:50,inv:["A1"],cr:"2026-12-05"},
     "2026-12-09|90000001":{cs:30,pc:0,v:600,fr:0,iq:30,inv:["B1"],cr:"2026-12-08"}}};
   psiBust();psiOrdBust();
   CURTAB="order";document.getElementById('orderView').classList.remove('hidden');
   ORD.date="2026-12-08";renderOrder();});
 const srch=q=>ev(s=>{document.getElementById('orderSearch').value=s;renderOrderSearch();
   const el=document.getElementById('orderSearchResult'),tb=el.querySelector('table');
   return {ths:tb?[].map.call(tb.querySelectorAll('thead th'),x=>x.textContent.trim()):[],
     rows:tb?[].map.call(tb.querySelectorAll('tbody tr'),
       x=>[].map.call(x.children,c=>c.textContent.replace(/\s+/g,' ').trim())):[],
     txt:el.textContent.replace(/\s+/g,' ')};},q);
 let s=await srch('90000001');
 /* ⚠️ เติมช่องว่างให้ครบ 5 ช่องเสมอ — ถ้าถอดช่อง 📥 ออก แถวจะเหลือ 4 ช่อง แล้ว [4]
    เป็น undefined ทำให้เทสต์ **ตายกลางทาง** ซ่อนเช็คที่เหลือทั้งหมด
    (ด่านที่ถอดออกต้อง *รายงาน* ไม่ใช่ทำให้ชุดทดสอบล้ม — บทเรียนเดิมของ borrow/butgt) */
 const E5=new Array(6).fill('');
 const pad=r=>E5.map((_,i)=>(r&&r[i]!==undefined)?String(r[i]):'');
 const byDay=d=>pad(s.rows.filter(r=>String(r[0]).indexOf(d)===0)[0]);
 t('⑪ ตารางค้นหามีช่อง 📥 ของเข้าคลัง',s.ths.some(x=>x.indexOf('ของเข้าคลัง')>=0),JSON.stringify(s.ths));
 t('⑪ ช่องนี้อยู่ก่อนช่องสถานะ เหมือนหน้าใบสั่งของ',
   s.ths.length===6&&s.ths[4].indexOf('ของเข้าคลัง')>=0&&s.ths[5]==='สถานะ',JSON.stringify(s.ths));
 t('⑫ มีช่อง 🙋 ผู้สั่ง ต่อจากวันสั่ง',
   s.ths[1].indexOf('ผู้สั่ง')>=0,JSON.stringify(s.ths));
 t('⑪ รอบ 8 ธ.ค. → ของรอบตัวเอง 30 ลัง · 9 ธ.ค.',
   byDay('8 ธ.ค.')[4].indexOf('30 ลัง')>=0&&byDay('8 ธ.ค.')[4].indexOf('9 ธ.ค.')>=0,byDay('8 ธ.ค.')[4]);
 t('⑪ รอบ 5 ธ.ค. → 50 ลัง · 6 ธ.ค. (ไม่ใช่ 80 ลัง และไม่ใช่วันของรอบหลัง)',
   byDay('5 ธ.ค.')[4].indexOf('50 ลัง')>=0&&byDay('5 ธ.ค.')[4].indexOf('6 ธ.ค.')>=0&&
   byDay('5 ธ.ค.')[4].indexOf('80')<0&&byDay('5 ธ.ค.')[4].indexOf('9 ธ.ค.')<0,byDay('5 ธ.ค.')[4]);
 t('⑪ 🔑 แถวที่ใบ Drop ไม่เคยมา (🕓 รอผล) ก็ยังบอกว่าของเข้าคลังแล้ว 2 ลัง · 6 ก.ย.',
   byDay('4 ก.ย.')[5].indexOf('รอผล')>=0&&byDay('4 ก.ย.')[4].indexOf('2 ลัง')>=0&&
   byDay('4 ก.ย.')[4].indexOf('6 ก.ย.')>=0,byDay('4 ก.ย.').join(' | '));
 t('⑪ สถานะเดิมยังอยู่ครบ ไม่ได้ถูกแทนที่',
   byDay('8 ธ.ค.')[5].indexOf('ได้ของ')>=0&&byDay('8 ธ.ค.')[2]==='30'&&byDay('8 ธ.ค.')[3]==='30',
   byDay('8 ธ.ค.').join(' | '));
 /* แถวที่มาจากใบ Drop แต่ไม่มีในใบสั่งรอบนั้น — ห้ามยกของรอบอื่นมาโชว์ */
 s=await srch('90000005');
 t('⑪ รหัสที่มาจากใบ Drop แต่ไม่มีในใบสั่งรอบนั้น → "—" ไม่ยกของรอบอื่นมา',
   pad(s.rows[0])[4]==='—',JSON.stringify(s.rows[0]||[]));
 /* ยังไม่มีไฟล์ PSI ที่ครอบรอบนั้น → บอกว่ารอไฟล์ ห้ามกล่าวหาว่าของยังไม่เข้า */
 await ev(()=>{PSI={rows:{},days:{},up:0};psiBust();renderOrder();});
 s=await srch('90000001');
 t('⑪ ยังไม่มีไฟล์ PSI → "รอไฟล์ PSI" ไม่ใช่ "ยังไม่เข้าคลัง"',
   s.rows.length===3&&s.rows.every(r=>pad(r)[4].indexOf('รอไฟล์ PSI')>=0)&&
   s.txt.indexOf('ยังไม่เข้าคลัง')<0,JSON.stringify(s.rows.map(r=>pad(r)[4])));
 t('⑪ ...และคำอธิบายบอกว่าไม่ได้หมายความว่าของยังไม่เข้า',
   /ไม่ได้หมายความว่าของยังไม่เข้า/.test(s.txt),s.txt.slice(0,160));
 await ev(()=>{
   PSI={up:1,days:{"2026-09-06":{n:1},"2026-12-06":{n:1},"2026-12-09":{n:1}},rows:{
     "2026-09-06|90000001":{cs:2,pc:0,v:40,fr:0,iq:2,inv:["S1"],cr:"2026-09-04"},
     "2026-12-06|90000001":{cs:50,pc:0,v:1000,fr:0,iq:50,inv:["A1"],cr:"2026-12-05"},
     "2026-12-09|90000001":{cs:30,pc:0,v:600,fr:0,iq:30,inv:["B1"],cr:"2026-12-08"}}};
   psiBust();renderOrder();});
 /* อ่านอย่างเดียว — ค้นหาแล้วข้อมูลต้องเหมือนเดิมเป๊ะ ไม่ยิงอะไรออก */
 const b11=await ev(()=>JSON.stringify({o:ORDERS,p:PSI,r:REQUESTS}));
 await ev(()=>{window.__n11=window.__posts.length;window.__s11=window.__sync;});
 await srch('90000001');await srch('คอมฟอร์ท');
 v=await ev(()=>({after:JSON.stringify({o:ORDERS,p:PSI,r:REQUESTS}),
   p:window.__posts.length-window.__n11,s:window.__sync-window.__s11}));
 t('⑪ ค้นหาแล้วข้อมูลเหมือนเดิมทุกไบต์ ไม่ยิงอะไรออก ไม่เซฟอะไร',
   v.after===b11&&v.p===0&&v.s===0,v.p+' / '+v.s);
 t('⑪ ค้นด้วยชื่อสินค้าก็เจอ (bdHit)',(await srch('คอมฟอร์ท บูส')).rows.length===3);
 /* 📱 390px — 4 ช่องเดิมกว้าง 344px ในกรอบ 320px (เลื่อนข้างอยู่แล้ว) 5 ช่องต้องพับเป็นการ์ด */
 await pg.setViewportSize({width:390,height:900});
 await ev(()=>{renderOrder();document.getElementById('orderSearch').value='90000001';renderOrderSearch();});
 await pg.waitForTimeout(140);
 v=await ev(()=>{const el=document.getElementById('orderSearchResult'),tb=el.querySelector('table');
   const W=document.documentElement.clientWidth,over=[];
   el.querySelectorAll('*').forEach(x=>{const r=x.getBoundingClientRect();
     if(r.width>0&&(r.right>W+1||r.left<-1))over.push((x.className||x.tagName)+' '+Math.round(r.left)+'→'+Math.round(r.right));});
   const bx=tb?tb.parentElement:null;
   const td=tb?tb.querySelector('tbody tr td:nth-child(5)'):null;
   return {vis:tb?Math.round(tb.getBoundingClientRect().width):0,
     fold:tb?getComputedStyle(tb.querySelector('thead')).display:'',
     sc:bx?bx.scrollWidth-bx.clientWidth:-1,
     lab:td?String(getComputedStyle(td,'::before').content):'',over:over.slice(0,4)};});
 t('⑪ 390px: หน้านี้เห็นจริง (ไม่ได้วัดกล่องที่ซ่อนอยู่)',v.vis>200,v.vis);
 t('⑪ 390px: พับเป็นการ์ด (ซ่อนหัวตาราง)',v.fold==='none',v.fold);
 t('⑪ 390px: ไม่ต้องเลื่อนซ้ายขวาอีกแล้ว',v.sc===0,v.sc);
 t('⑪ 390px: ช่องของเข้าคลังมีป้ายกำกับ',v.lab.indexOf('ของเข้าคลัง')>=0,v.lab);
 t('⑪ 390px: ไม่มีอะไรเลยขอบ',v.over.length===0,JSON.stringify(v.over));
 await pg.setViewportSize({width:1280,height:1000});

 /* ════════════ ⑫ 📅 รอบที่เก่ากว่าไฟล์ PSI — ห้ามจับของให้ และห้ามบอกว่ายังไม่เข้า ════════════
    เจ้าของแจ้ง 11 ธ.ค. 69 พร้อมภาพหน้าค้นหาสถานะสินค้า: *"ทำไมรายการสั่งวันที่ 8 กค ถึงขึ้นว่ามา
    เข้าเดือนธันวา เพราะมันผ่านมานานมากแล้ว ไฟล์ PSI ก็จะเริ่มใช้ตั้งแต่ 16NOV เท่านั้น เพราะฉะนั้น
    ระบบเก่าจะต้องไม่มีข้อมูลของเข้า"*
    📏 วัดก่อนแก้ ด้วยฟิกซ์เจอร์นี้ (รหัสเดียว 11 รอบตั้งแต่ ก.ค. · ไฟล์ PSI เริ่ม 16 พ.ย.):
       ล็อต 3 ธ.ค. 30 ลัง → ไปลงรอบ **8 ก.ค.** · ล็อต 9 ธ.ค. 20 ลัง → ไปลงรอบ **4 ส.ค.**
       และรอบ 3 ธ.ค. ซึ่งเป็นเจ้าของจริง อ่านว่า **"ยังไม่เข้าคลัง"** — จับกลับหัวทั้งหน้า
    เหตุ: `psiAlloc` ไล่เคลียร์ของค้างรอบเก่าได้ไม่จำกัดย้อนหลัง รอบจากระบบเก่าจึงค้างตลอดกาล
    แล้วกลายเป็นหลุมรับของทุกล็อตที่เข้ามาทีหลัง */
 await ev(()=>{
   MASTER.items["90000001"]="คอมฟอร์ททดสอบ บูส 12X24X17มล";
   const R=(o,got)=>({rounds:{main:{"90000001":o}},dropped:{},hasResult:got,dropVal:0});
   ORDERS={dates:["2026-07-08","2026-08-04","2026-11-12","2026-12-03","2026-12-07","2026-12-11"],
     names:{},cat:{},catN:{},data:{
     "2026-07-08":R(30,true),"2026-08-04":R(25,true),"2026-11-12":R(10,true),
     "2026-12-03":R(30,true),"2026-12-07":R(20,true),"2026-12-11":R(15,false)}};
   REQUESTS={data:{"2026-12-07":{"209611":{by:"เซลล์หนึ่ง",items:{"90000001":{cs:12,pc:0}}}}}};
   /* ไฟล์ PSI เริ่มที่วันศูนย์ออกบิล 16 พ.ย. / คลังรับ 17 พ.ย. */
   PSI={up:1,days:{"2026-11-17":{n:1},"2026-12-05":{n:1},"2026-12-08":{n:1},"2026-12-09":{n:1}},rows:{
     "2026-11-17|90000001":{cs:10,pc:0,v:200,fr:0,iq:10,inv:["N1"],cr:"2026-11-16"},
     "2026-12-05|90000001":{cs:30,pc:0,v:600,fr:0,iq:30,inv:["D1"],cr:"2026-12-03"},
     "2026-12-08|90000001":{cs:20,pc:0,v:400,fr:0,iq:20,inv:["D2"],cr:"2026-12-07"},
     "2026-12-09|90000001":{cs:20,pc:0,v:400,fr:0,iq:20,inv:["D3"],cr:"2026-12-09"}}};
   psiBust();psiOrdBust();ORD.date="2026-12-11";renderOrder();});
 s=await srch('90000001');
 const E6=new Array(6).fill('');
 const pd=r=>E6.map((_,i)=>(r&&r[i]!==undefined)?String(r[i]):'');
 const row=d=>pd(s.rows.filter(r=>String(r[0]).indexOf(d)===0)[0]);
 const al=await ev(()=>{const A=psiAlloc(),by={};
   Object.keys(A.by).forEach(k=>{by[k]=A.by[k].reduce((t,x)=>t+(+x.cs||0),0);});
   return {from:psiFrom(),by:by,pre:psiPreEra('2026-07-08'),now:psiPreEra('2026-12-03')};});
 t('⑫ วันแรกที่ไฟล์ PSI รู้จัก อ่านจากไฟล์เอง (16 พ.ย. = วันศูนย์ออกบิล ไม่ใช่วันคลังรับ)',
   al.from==='2026-11-16',al.from);
 t('⑫ 🔑 รอบ 8 ก.ค. ต้องไม่มีของเข้าคลังของเดือน ธ.ค. มาลง',
   !/[0-9]+ ลัง/.test(row('8 ก.ค.')[4])&&!al.by['2026-07-08|90000001'],
   row('8 ก.ค.')[4]+' | '+JSON.stringify(al.by));
 t('⑫ 🔑 ...และต้องไม่กล่าวหาว่า "ยังไม่เข้าคลัง" แต่บอกว่าไฟล์ยังไม่เริ่มเก็บ',
   row('8 ก.ค.')[4].indexOf('ก่อนเริ่มใช้ไฟล์ PSI')>=0&&row('8 ก.ค.')[4].indexOf('ยังไม่เข้าคลัง')<0,
   row('8 ก.ค.')[4]);
 t('⑫ ทุกรอบก่อน 16 พ.ย. อ่านแบบเดียวกันหมด (ก.ค. · ส.ค. · 12 พ.ย.)',
   ['8 ก.ค.','4 ส.ค.','12 พ.ย.'].every(d=>row(d)[4].indexOf('ก่อนเริ่มใช้ไฟล์ PSI')>=0),
   ['8 ก.ค.','4 ส.ค.','12 พ.ย.'].map(d=>row(d)[4]).join(' | '));
 t('⑫ 🔑 แล้วรอบ 3 ธ.ค. ที่เป็นเจ้าของจริง ได้ของตัวเองคืน (30 ลัง · 5 ธ.ค.)',
   row('3 ธ.ค.')[4].indexOf('30 ลัง')>=0&&row('3 ธ.ค.')[4].indexOf('5 ธ.ค.')>=0,row('3 ธ.ค.')[4]);
 t('⑫ ไม่มีของเข้าก้อนไหนถูกจับลงรอบที่เก่ากว่าไฟล์เลย',
   Object.keys(al.by).every(k=>k.slice(0,10)>='2026-11-14'),JSON.stringify(al.by));
 t('⑫ รอบในช่วงที่ไฟล์ครอบ ยังทำงานเหมือนเดิม (psiPreEra เป็นจริงเฉพาะรอบเก่า)',
   al.pre===true&&al.now===false,al.pre+' / '+al.now);
 /* ⚠️ ป้ายตัวนี้ใช้ร่วมกับหน้า 📥 คำขอสินค้าจากเซลล์ ด้วย (`reqStatusCell`) — ถ้าปิดด่านไว้
    เฉพาะในหน้านี้ หน้าคำขอจะยังกล่าวหาว่า "ยังไม่เข้าคลัง" อยู่ จึงต้องคุมที่ `psiPill` เอง */
 v=await ev(()=>({pill:String(psiPill('2026-07-08','90000001')),
   req:String(reqStatusCell('2026-07-08','90000001').badge).replace(/<[^>]*>/g,' ')}));
 t('⑫ ป้ายของเข้าคลังของรอบเก่า เงียบ ไม่โผล่ที่หน้าอื่น',v.pill==='',v.pill.slice(0,80));
 t('⑫ ...หน้าคำขอสินค้าจากเซลล์จึงไม่กล่าวหาว่ายังไม่เข้าคลังเหมือนกัน',
   v.req.indexOf('ยังไม่เข้าคลัง')<0&&v.req.indexOf('เข้าคลัง 9 ธ.ค.')<0,v.req.trim().slice(0,120));
 /* 🙋 ผู้สั่ง — เจ้าของขอในข้อความเดียวกัน: *"ฝากเพิ่ม ผู้สั่งด้วย ว่าเป็นเซลล์สายไหนสั่งไว้
    หรือศูนย์สั่งเติมสต็อคเอง"* — ใช้ `ordAsk`/`ordAskCell` ตัวเดียวกับหน้าใบสั่งของ กฎเล่มเดียว */
 t('⑫ 🙋 รอบที่เซลล์ขอมา ขึ้นสายและจำนวน',
   row('7 ธ.ค.')[1].indexOf('CT11')>=0&&row('7 ธ.ค.')[1].indexOf('12/0')>=0,row('7 ธ.ค.')[1]);
 t('⑫ 🙋 รอบที่ไม่มีเซลล์ขอ บอกเป็นคำว่าศูนย์สั่งเอง ไม่ปล่อยว่าง',
   row('3 ธ.ค.')[1].indexOf('ศูนย์สั่งเข้าสต็อกเอง')>=0,row('3 ธ.ค.')[1]);
 /* ไม่มีไฟล์ PSI เลย = พฤติกรรมเดิมทุกประการ (ห้ามมีคำว่า "ก่อนเริ่มใช้ไฟล์ PSI" โผล่) */
 await ev(()=>{PSI={rows:{},days:{},up:0};psiBust();renderOrder();});
 s=await srch('90000001');
 t('⑫ ไม่มีไฟล์ PSI เลย → "รอไฟล์ PSI" เหมือนเดิม ไม่ใช่กฎใหม่',
   s.rows.every(r=>pd(r)[4].indexOf('รอไฟล์ PSI')>=0)&&s.txt.indexOf('ก่อนเริ่มใช้ไฟล์ PSI')<0,
   JSON.stringify(s.rows.map(r=>pd(r)[4])));

 t('⑨ ไม่มี JS error',errs.length===0,errs.slice(0,3).join(' | '));

 await b.close();
 let p=0,f=0;
 A.forEach(([ok,n,x])=>{if(ok){p++;console.log('  ✓ '+n);}else{f++;console.log('  ✗ '+n+(x?'  → '+x:''));}});
 console.log('\n'+(f===0?'ALL PASS ('+p+' checks)':f+' FAILED of '+(p+f)));
 process.exit(f===0?0:1);
})().catch(e=>{console.error(e);process.exit(1);});
