/* ☁️ บันทึกขึ้นเซิร์ฟเวอร์ต้องไม่ "เงียบ" เวลาข้อมูลใหญ่หรือเน็ตสะดุด
 *
 * เจ้าของสั่ง 27 พ.ย. 69: *"ช่วงนี้ผมใช้เวปกดันเข้มข้นมาก จนถึงสิ้นเดือน ฝากดูเรื่องความต่อเนื่อง
 * ของข้อมูลหน่อย อย่าให้ข้อมูลเต็มแล้วส่งไม่ได้อีก"*
 *
 * ของเดิมบอกแค่ `⚠️ บันทึกไม่สำเร็จ: HTTP 413` — ไม่รู้ว่าใหญ่เท่าไหร่ ใหญ่ตรงไหน และต้องทำอะไรต่อ
 * ตอนนี้: บอกขนาดทุกครั้งที่บันทึกสำเร็จ · เตือนก่อนถึงเพดาน · ระบุส่วนที่ใหญ่สุด ·
 * และเน็ตสะดุด/เซิร์ฟเวอร์พัง ลองใหม่ให้เองหนึ่งครั้ง
 *
 * ⚠️ ส่งซ้ำได้เพราะ `api/save.js` รวมข้อมูล "ทีละคีย์" (mergeState) ส่งซ้ำจึงไม่ทำให้อะไรซ้อน
 *    — เทสต์นี้เช็กด้วยว่าทั้งสองครั้งส่ง payload เดียวกันจริง
 * ⛔ ตัวเลขในไฟล์นี้สมมติขึ้นเอง — รีโปเป็นสาธารณะ
 * ต้องติดตั้งก่อน: npm i --no-save playwright-core
 */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();
const ORIGIN='https://bd-save.test/';

(async()=>{
 const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1280,height:900},timezoneId:'Asia/Bangkok'});
 const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 const html=fs.readFileSync(PAGE,'utf8');
 await pg.route(ORIGIN+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}));
 await pg.goto(ORIGIN,{waitUntil:'domcontentloaded'});
 const A=[];const t=(n,c,x)=>A.push([!!c,n,x===undefined?'':String(x)]);
 const ev=(f,a)=>pg.evaluate(f,a);

 await pg.evaluate(`
   document.getElementById('login').classList.add('hidden');
   document.getElementById('app').classList.remove('hidden');
   window.Chart=function(){return{destroy(){}}};
   TOKEN='t';
   /* เก็บข้อความใน log ไว้อ่าน แทนที่จะเขียนลงหน้าจอ */
   window.__log=[];window.ulog=m=>{window.__log.push(String(m));};
   /* ดักการส่งจริง — คุมคำตอบได้ และนับจำนวนครั้ง */
   window.__posts=[];window.__reply=()=>({ok:true,status:200});
   window.fetch=async(u,o)=>{
     window.__posts.push({u:u,bytes:(o&&o.body&&(o.body.byteLength||o.body.length))||0,
       gz:!!(o&&o.headers&&o.headers['x-body-gzip'])});
     const r=window.__reply();
     return {ok:r.ok,status:r.status,json:async()=>r.body||{}};
   };
   window.__run=async()=>{window.__posts=[];window.__log=[];await _doSync(0);
     await new Promise(r=>setTimeout(r,3500));   /* เผื่อรอบลองใหม่ */
     return {posts:window.__posts,log:window.__log};};
 `);

 /* ---------- 1) บันทึกสำเร็จ ต้องบอกขนาดด้วย ---------- */
 const ok=await ev(()=>window.__run());
 t('☁️ บันทึกสำเร็จแล้วบอกขนาดข้อมูลด้วย ไม่ใช่แค่ว่าสำเร็จ',
   ok.log.some(x=>/บันทึกขึ้นเซิร์ฟเวอร์กลางแล้ว/.test(x)&&/MB/.test(x)),ok.log.join(' | '));
 t('...ส่งครั้งเดียว และบีบอัดก่อนส่ง',
   ok.posts.length===1&&ok.posts[0].gz===true,JSON.stringify(ok.posts));
 t('...ยังไม่ใกล้เพดาน จึงไม่ต้องเตือนอะไร',
   !ok.log.some(x=>/ข้อมูลเริ่มใหญ่/.test(x)),ok.log.join(' | '));

 /* ---------- 2) ข้อมูลใหญ่เกิน → ต้องบอกขนาด · ส่วนที่ใหญ่สุด · และสิ่งที่ต้องทำ ---------- */
 const big=await ev(async()=>{
   /* ยัดข้อมูลสมมติให้ส่วนหนึ่งใหญ่จนทะลุเพดาน (ข้อความสุ่ม บีบอัดแล้วยังใหญ่) */
   /* ⚠️ ANALYTICS ประกาศด้วย let ที่ระดับบนสุด จึงไม่ได้อยู่บน window —
      ต้องเขียนทับแบบไม่มี window. ไม่งั้นได้ตัวแปรคนละตัว แล้ว payload ไม่โตจริง */
   const keep=ANALYTICS;
   let s='';for(let i=0;i<9e5;i++)s+=String.fromCharCode(33+((i*7919)%90));
   ANALYTICS={big:[s,s,s,s,s,s]};
   window.__reply=()=>({ok:false,status:413,body:{error:'too large'}});
   const r=await window.__run();
   ANALYTICS=keep;window.__reply=()=>({ok:true,status:200});
   return r;});
 const bigMsg=big.log.filter(x=>/⛔/.test(x))[0]||'';
 t('⛔ ข้อมูลใหญ่เกิน → บอกชัดว่าเกิน ไม่ใช่ HTTP 413 เฉย ๆ',/ใหญ่เกินกว่าที่ส่งได้/.test(bigMsg),bigMsg.slice(0,80));
 t('...บอกขนาดจริงและเพดานเป็น MB',/MB.*เพดาน.*MB/.test(bigMsg),bigMsg.slice(0,120));
 t('...ระบุส่วนที่ใหญ่ที่สุดให้ไปตามแก้ได้',/ANALYTICS/.test(bigMsg),bigMsg.slice(-90));
 t('...บอกสิ่งที่ต้องทำทันที (อย่าเพิ่งปิดหน้า เพราะไฟล์ที่เพิ่งอ่านยังไม่ถูกบันทึก)',
   /อย่าเพิ่งปิดหน้านี้/.test(bigMsg),bigMsg.slice(-70));
 t('...ของใหญ่เกินแล้วไม่ต้องลองใหม่ให้เสียเวลา (ส่งครั้งเดียว)',big.posts.length===1,big.posts.length);

 /* ---------- 3) ใกล้เต็ม → เตือนล่วงหน้าตั้งแต่ยังบันทึกผ่าน ----------
    ⚠️ ต้องใช้ข้อมูล "สุ่มจริง" (base64 ของไบต์สุ่ม) ไม่ใช่ข้อความวนซ้ำ —
       เพราะเกณฑ์เตือนวัดจากขนาด "หลังบีบอัด" ข้อความวนซ้ำ 3.6 MB บีบแล้วเหลือ 0.01 MB
       ทดสอบไม่ได้เลย ส่วนของสุ่มบีบแล้วยังใหญ่ ใกล้เคียงของจริงมากกว่า */
 const warn=await ev(async()=>{
   const keep=ANALYTICS;
   const mk=mb=>{const n=Math.floor(mb*1048576*3/4),a=new Uint8Array(n);
     for(let i=0;i<n;i+=65536)crypto.getRandomValues(a.subarray(i,Math.min(n,i+65536)));
     let out='';const CH=1<<15;
     for(let i=0;i<n;i+=CH)out+=btoa(String.fromCharCode.apply(null,a.subarray(i,Math.min(n,i+CH))));
     return out;};
   ANALYTICS={big:mk(5.2)};                   /* ใหญ่พอให้เตือน แต่ยังส่งผ่าน */
   const r=await window.__run();
   ANALYTICS=keep;return r;});
 const wMsg=warn.log.filter(x=>/ข้อมูลเริ่มใหญ่/.test(x))[0]||'';
 t('⚠️ ใกล้เพดานแล้วเตือนล่วงหน้า ตั้งแต่ยังบันทึกผ่านอยู่',!!wMsg,wMsg.slice(0,90));
 t('...และยังบันทึกสำเร็จตามปกติ ไม่ได้บล็อกการทำงาน',
   warn.log.some(x=>/บันทึกขึ้นเซิร์ฟเวอร์กลางแล้ว/.test(x)),warn.log.join(' | ').slice(0,120));

 /* ---------- 4) เน็ตสะดุด / เซิร์ฟเวอร์พัง → ลองใหม่ให้เองหนึ่งครั้ง ---------- */
 const net=await ev(async()=>{
   let n=0;
   window.fetch=async(u,o)=>{n++;window.__posts.push({u:u,
     bytes:(o&&o.body&&(o.body.byteLength||o.body.length))||0});
     if(n===1)throw new Error('network down');
     return {ok:true,status:200,json:async()=>({})};};
   const r=await window.__run();
   return r;});
 t('↻ เน็ตสะดุด → ลองใหม่ให้เองหนึ่งครั้ง แล้วสำเร็จ',
   net.posts.length===2&&net.log.some(x=>/บันทึกขึ้นเซิร์ฟเวอร์กลางแล้ว/.test(x)),
   net.posts.length+' · '+net.log.join(' | ').slice(0,100));
 t('...ส่งซ้ำเป็นข้อมูลชุดเดิมเป๊ะ (เซิร์ฟเวอร์รวมทีละคีย์ จึงไม่ซ้อนกัน)',
   net.posts.length===2&&net.posts[0].bytes===net.posts[1].bytes,
   JSON.stringify(net.posts.map(x=>x.bytes)));

 const srv=await ev(async()=>{
   let n=0;
   window.fetch=async(u,o)=>{n++;window.__posts.push({u:u});
     return {ok:n>1,status:n>1?200:500,json:async()=>({error:'boom'})};};
   return await window.__run();});
 t('↻ เซิร์ฟเวอร์ตอบ 5xx → ลองใหม่หนึ่งครั้งเหมือนกัน',
   srv.posts.length===2&&srv.log.some(x=>/บันทึกขึ้นเซิร์ฟเวอร์กลางแล้ว/.test(x)),
   srv.posts.length+' · '+srv.log.join(' | ').slice(0,100));

 /* ---------- 5) คำตอบที่ชัดแล้ว ห้ามส่งซ้ำ ---------- */
 const no=await ev(async()=>{
   window.fetch=async(u,o)=>{window.__posts.push({u:u});
     return {ok:false,status:403,json:async()=>({error:'forbidden'})};};
   return await window.__run();});
 t('🚫 403 คือคำตอบที่ชัดแล้ว — ไม่ต้องส่งซ้ำ แต่ต้องบอกสิ่งที่ต้องทำ',
   no.posts.length===1&&no.log.some(x=>/อย่าเพิ่งปิดหน้านี้/.test(x)),
   no.posts.length+' · '+no.log.join(' | ').slice(0,110));

 /* ---------- 6) 📦 ส่งเฉพาะก้อนใหญ่ที่แท็บนี้เพิ่งอ่านไฟล์เข้ามา (SYNCBIG) ----------
    เจ้าของเจอ 1 ธ.ค. 69: "⚠️ ข้อมูลเริ่มใหญ่ 4.26 MB จากที่รับได้ 4.29 MB" แล้วถามว่า
    "แก้ยังไงได้บ้าง" · วัดจาก fixture ที่ปรับให้ขนาดดิบตรงของจริง: STOREPROD.data ดิบ
    10.63 MB → gzip 2.31 MB = ครึ่งหนึ่งของทั้งก้อน และโตเดือนละ ~2 MB ไปเรื่อย ๆ
    ⚠️ "ไม่ส่ง" ≠ "ให้ลบ" — api/save.js รวมทีละคีย์ ของเดิมบนเซิร์ฟเวอร์อยู่ครบ
       (พิสูจน์ที่ test/merge-safety.test.mjs TEST 26-28) */
 await pg.evaluate(`
   /* ดักการส่ง แล้วคลายซิปอ่านว่าส่งฟิลด์อะไรไปจริง */
   window.__sent=null;
   window.fetch=async(u,o)=>{
     let txt='';
     try{
       if(o&&o.headers&&o.headers['x-body-gzip']){
         const ds=new Blob([o.body]).stream().pipeThrough(new DecompressionStream('gzip'));
         txt=await new Response(ds).text();
       }else txt=String((o&&o.body)||'');
     }catch(e){txt='';}
     window.__posts.push({u:u,bytes:(o&&o.body&&(o.body.byteLength||o.body.length))||0,txt:txt});
     const r=window.__reply();
     return {ok:r.ok,status:r.status,json:async()=>r.body||{}};
   };
   window.__reply=()=>({ok:true,status:200});
   /* ใส่ข้อมูลสมมติไว้ในทุกก้อนใหญ่ ให้มีอะไรให้ตัดจริง */
   STOREPROD.stores={"2096001":{n:"XSHOP",l:"CT11"}};
   STOREPROD.data={CT11:{"2096001":{"999001":{niv:{"2026-10":1.5},pc:{"2026-10":2}}}}};
   ANALYTICS.data={CT11:{G1:{brands:{}}}};
   PSTORE.rounds={"2026-10-30":{asof:"2026-10-30",bm:10,up:1,rows:[[1,2,3]]}};
   PSTORE.del={};
   STOREDAILY.data={"2026-10-01":{"2096001":{niv:5}}};STOREDAILY.ord={BDD01:{s:"2096001"}};
   PJP.out={"2096001":{n:"XSHOP"}};PJP.plan={"2026-10-01":{CT11:["2096001"]}};
   PJP.done={"2096001|2026-10-01":{v:1}};PJP.cfg={planMon:"2026-10"};
   /* ⚠️ ไม่เรียก __run() เพราะมันรอรอบ "ลองใหม่" 3.5 วินาทีทุกครั้ง · ส่วนนี้เทสแต่
      คำตอบ ok/403 ที่ไม่มีการลองใหม่ จึงไม่ต้องรอ (ประหยัดเวลาเทสไป ~30 วินาที) */
   window.__fields=async()=>{window.__posts=[];window.__log=[];await _doSync(0);
     const r={posts:window.__posts,log:window.__log};
     let o={};try{o=JSON.parse(r.posts[r.posts.length-1].txt||"{}");}catch(e){}
     return {bytes:r.posts[r.posts.length-1].bytes,log:r.log,
       anaD:o.ANALYTICS?("data" in o.ANALYTICS):null, spD:o.STOREPROD?("data" in o.STOREPROD):null,
       spStores:o.STOREPROD?("stores" in o.STOREPROD):null,
       psR:o.PSTORE?("rounds" in o.PSTORE):null, psDel:o.PSTORE?("del" in o.PSTORE):null,
       sdD:o.STOREDAILY?("data" in o.STOREDAILY):null, sdO:o.STOREDAILY?("ord" in o.STOREDAILY):null,
       pjO:o.PJP?("out" in o.PJP):null, pjP:o.PJP?("plan" in o.PJP):null,
       pjDn:o.PJP?("done" in o.PJP):null, pjCfg:o.PJP?("cfg" in o.PJP):null,
       secs:Object.keys(o).length, hasOrders:!!o.ORDERS, hasCstock:!!o.CSTOCK};};
 `);

 const cut=await ev(()=>{SYNCBIG={ana:0,ps:0,sd:0,pj:0};return window.__fields();});
 t('📦 แท็บที่ไม่ได้อ่านไฟล์ก้อนใหญ่ → ไม่ส่ง STOREPROD.data ขึ้นไป',cut.spD===false,String(cut.spD));
 t('...ไม่ส่ง ANALYTICS.data',cut.anaD===false,String(cut.anaD));
 t('...ไม่ส่ง PSTORE.rounds',cut.psR===false,String(cut.psR));
 t('...ไม่ส่ง STOREDAILY.data และ .ord',cut.sdD===false&&cut.sdO===false,cut.sdD+'/'+cut.sdO);
 t('...ไม่ส่ง PJP.out / plan / done',cut.pjO===false&&cut.pjP===false&&cut.pjDn===false,
   cut.pjO+'/'+cut.pjP+'/'+cut.pjDn);
 t('🔒 แต่ฟิลด์เล็กยังส่งทุกครั้ง: STOREPROD.stores (ชื่อร้านที่หน้าอื่นอ่าน)',cut.spStores===true);
 t('🔒 ...PSTORE.del (tombstone ลบรอบ) ยังส่ง',cut.psDel===true);
 t('🔒 ...PJP.cfg (ตั้งค่า) ยังส่ง',cut.pjCfg===true);
 /* 25 ส่วน: + SMTGT (9 ธ.ค. 69) และ + BORROW (ใบยืม H&C, 10 ธ.ค. 69) — ทั้งคู่เล็กระดับ KB จึงส่งทุกครั้ง */
 t('🔒 ...ส่วนอื่นครบทุกส่วน ไม่ได้ตัดอะไรเกิน',cut.secs===25&&cut.hasOrders&&cut.hasCstock,
   cut.secs+' ส่วน');

 /* ธงแต่ละตัวต้องเปิดเฉพาะก้อนของตัวเอง */
 const ana=await ev(()=>{SYNCBIG={ana:0,ps:0,sd:0,pj:0};syncBig("ana");return window.__fields();});
 t('✍️ อัพไฟล์วิเคราะห์ (ธง ana) → ส่ง ANALYTICS.data + STOREPROD.data เต็มก้อน',
   ana.anaD===true&&ana.spD===true,ana.anaD+'/'+ana.spD);
 t('...แต่ยังตัด PSTORE / STOREDAILY / PJP (จึงไม่ชนเพดานตอนอัพไฟล์วิเคราะห์)',
   ana.psR===false&&ana.sdD===false&&ana.pjO===false,ana.psR+'/'+ana.sdD+'/'+ana.pjO);
 const ps=await ev(()=>{SYNCBIG={ana:0,ps:0,sd:0,pj:0};syncBig("ps");return window.__fields();});
 t('✍️ อัพไฟล์ Perfect Store (ธง ps) → ส่ง rounds แต่ตัด STOREPROD.data',
   ps.psR===true&&ps.spD===false,ps.psR+'/'+ps.spD);
 const sd=await ev(()=>{SYNCBIG={ana:0,ps:0,sd:0,pj:0};syncBig("sd");return window.__fields();});
 t('✍️ อัพไฟล์ยอดขายรายวัน (ธง sd) → ส่ง STOREDAILY ทั้ง data และ ord',
   sd.sdD===true&&sd.sdO===true&&sd.spD===false,sd.sdD+'/'+sd.sdO+'/'+sd.spD);
 const pj=await ev(()=>{SYNCBIG={ana:0,ps:0,sd:0,pj:0};syncBig("pj");return window.__fields();});
 t('✍️ อัพไฟล์ PJP/Outlet (ธง pj) → ส่ง out/plan/done ครบ',
   pj.pjO===true&&pj.pjP===true&&pj.pjDn===true,pj.pjO+'/'+pj.pjP+'/'+pj.pjDn);

 /* ตัดแล้วต้องเล็กลงจริง และต้องไม่ไปแก้ของจริงในหน้า */
 const sz=await ev(async()=>{
   /* ยัด STOREPROD.data ให้ใหญ่พอวัดได้ (สุ่มจริง ไม่งั้นบีบแล้วหาย) */
   const D={};for(let i=0;i<4000;i++)D["s"+i]={["c"+i]:{niv:{"2026-10":Math.random()*9999},pc:{"2026-10":(i*7)%97}}};
   STOREPROD.data={CT11:D};
   SYNCBIG={ana:0,ps:0,sd:0,pj:0};const small=(await window.__fields()).bytes;
   SYNCBIG={ana:1,ps:0,sd:0,pj:0};const full=(await window.__fields()).bytes;
   return {small,full,alive:!!(STOREPROD.data&&STOREPROD.data.CT11&&Object.keys(STOREPROD.data.CT11).length===4000),
     anaAlive:!!(ANALYTICS.data&&ANALYTICS.data.CT11),psAlive:!!(PSTORE.rounds&&PSTORE.rounds["2026-10-30"])};});
 t('📉 ตัดแล้วเล็กลงจริง (วัดจากไบต์ที่ส่งออกไป)',sz.small<sz.full*0.6,
   'ตัด '+sz.small+' ไบต์ · ไม่ตัด '+sz.full+' ไบต์');
 t('⚠️ syncBigCut ห้ามแก้ของจริงในหน้า — STOREPROD.data ยังอยู่ครบ 4,000 ร้าน',sz.alive,String(sz.alive));
 t('⚠️ ...ANALYTICS.data และ PSTORE.rounds ในหน้าก็ยังอยู่',sz.anaAlive&&sz.psAlive);

 /* ธงต้องล้างเฉพาะเมื่อเซิร์ฟเวอร์รับแล้ว */
 const flagFail=await ev(async()=>{
   STOREPROD.data={CT11:{s1:{c1:{niv:{"2026-10":1}}}}};
   SYNCBIG={ana:0,ps:0,sd:0,pj:0};syncBig("ana");
   window.__reply=()=>({ok:false,status:403,body:{error:'forbidden'}});
   await window.__run();
   const still=SYNCBIG.ana;
   window.__reply=()=>({ok:true,status:200});
   const second=await window.__fields();           /* ลองอีกครั้ง ต้องยังส่งก้อนใหญ่ไป */
   const cleared=SYNCBIG.ana;
   const third=await window.__fields();            /* ครั้งที่สาม ไม่มีใครแก้ จึงตัดได้ */
   return {still,sent:second.spD,cleared,third:third.spD};});
 t('🛟 ส่งไม่ผ่าน (403) → ธงยังอยู่ ไฟล์ที่เพิ่งอ่านไม่ถูกทิ้ง',flagFail.still===1,String(flagFail.still));
 t('🛟 ...ลองอีกครั้งจึงยังส่งก้อนใหญ่ขึ้นไปครบ',flagFail.sent===true,String(flagFail.sent));
 t('✅ บันทึกผ่านแล้วธงถูกล้าง',flagFail.cleared===0,String(flagFail.cleared));
 t('✅ ...ครั้งถัดไปที่ไม่มีใครแก้ จึงไม่ต้องส่งก้อนใหญ่อีก',flagFail.third===false,String(flagFail.third));

 /* ตาข่ายกันลืม: ตัวอ่านไฟล์ทุกตัวที่เขียนก้อนใหญ่ ต้องเรียก syncBig() */
 const wr=await ev(()=>{
   const F=['parseAnalytics','parsePS','psDeleteRound','parseTxn','parseDailyDcode','parseDaily',
            'parsePjpDcode','parseOutlet','parsePJP','pjSaveVisit',
            /* 🚫 ไฟล์ผลอัพ DT Discount เขียน PJP.out[].dx (4 ธ.ค. 69) */
            'parseDtErr','dtDxBack'];
   const miss=[];F.forEach(n=>{const f=window[n];
     if(typeof f!=='function'){miss.push(n+'(ไม่พบ)');return;}
     if(!/syncBig\(/.test(String(f)))miss.push(n);});
   return miss;});
 t('🧷 ตัวอ่านไฟล์ทุกตัวที่เขียนก้อนใหญ่ เรียก syncBig() ครบ',wr.length===0,wr.join(', '));

 t('ไม่มี error ในหน้าเว็บตลอดการเทส',errs.length===0,errs.join(' | '));

 await b.close();
 let bad=0;A.forEach(([okk,n,x])=>{if(!okk)bad++;console.log((okk?'  ✓ ':'  ✗ FAIL: ')+n+(x?' → '+x:''));});
 console.log(bad?('\n'+bad+' FAILED of '+A.length):('\nALL PASS ('+A.length+' checks)'));
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
