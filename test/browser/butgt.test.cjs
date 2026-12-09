/* 🎯 เป้า + ยอดขายรายเดือน "รายหมวดสินค้า รายสาย" — ไฟล์ dcode
   `Salesman_BU_Brand_Target_Achievement_N.xlsx`

   เจ้าของส่งมา 9 ธ.ค. 69: *"อีกหนึ่งไฟล์ที่ไม่ได้อัพเลยในระบบ dcode คือ target และยอดขายรายเดือน
   ตอนนี้จะถูกแบ่งเป็นตามหมวดสินค้าในแต่ละเซลล์รายสาย ช่วยปรับไฟล์ที่อัพโหลดใหม่เป็นไฟล์นี้ แล้ว
   ตรวจสอบยอดขายในเดือนนี้ว่าตรงกันกับยอดขายในรายเดือนไหม แล้วเอาขึ้นเวปได้เลยนะ"*

   สิ่งที่ต้องพิสูจน์:
     • ไฟล์ใหม่อ่านได้ และ **ไฟล์เป้าแบบเดิมต้องอ่านได้เหมือนเดิมทุกอย่าง** (กฎสองรูปแบบ)
     • คีย์คือ "เดือน|สาย|หมวด" — ไฟล์ที่กรองมาแค่สายเดียวทับได้แค่สายนั้น เป้าสายอื่นไม่หาย
     • 209697 → 2096_97 ผ่าน dsLineKey ไม่งั้น KA97 กลายเป็นสายใหม่
     • **ไฟล์ไม่มีเดือน** (Month = "Current Month") ⇒ ชื่อไฟล์ → Applied filters → เดือนนี้
       และต้องบอกบนจอว่าเอามาจากไหน (ไม่รู้ ≠ เดา)
     • หัวตารางหาย = ฟ้องแล้วไม่เก็บอะไรเลย
     • DATA.monthly ได้ target/niv รายสาย = ผลรวม 4 หมวด · สายที่ไฟล์ไม่มีต้องคงไว้
     • SMTGT **ไม่ใช่ฟิลด์บน DATA.monthly** (แท็บเก่าจะลบส่วนแยกหมวดทิ้ง)
     • หน้า 🎯 เป้ารายหมวด: **ไม่มีปุ่มกดกาง** — หมวดของแต่ละสายโชว์ต่อท้ายเลย
       (เจ้าของ 9 ธ.ค. 69: *"เอาปุ่มออก ผมไม่ต้องการปุ่มอะไรยุ่งยากในเวปแล้ว แค่ใส่ไฟล์ทุกเดือนก็พอ"*) ·
       แถบเทียบยอดต้องบอก **วันที่ยังไม่มีไฟล์ยอดขาย** ไม่ใช่ปล่อยให้เดาว่าส่วนต่างมาจากไหน ·
       แถบเทียบยอด "ทำได้ vs ยอดที่ระบบบวกได้เอง" · ไม่มีไฟล์ยอดขาย = บอกว่าเทียบไม่ได้ ไม่ใช่ 0
     • อ่านอย่างเดียว — กดทุกปุ่มแล้วข้อมูลต้องเหมือนเดิมเป๊ะ และไม่ยิงอะไรออก
     • 390px: ไม่มีอะไรเลยขอบการ์ด
   ⛔ รหัส/ชื่อ/ตัวเลขในเทสต์สมมติขึ้นเอง — รีโปเป็นสาธารณะ ห้าม commit ยอดขายจริงของศูนย์
   ไฟล์จริงตรวจเพิ่มได้ด้วย
     SMTGT_FILE=/path/Salesman_BU_Brand_Target_Achievement_1.xlsx node test/browser/butgt.test.cjs
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core xlsx */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const XLSX=require('xlsx');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();
/* ต้องเปิดผ่าน origin จริง ไม่ใช่ setContent — ไม่งั้น localStorage ถูกบล็อก (กฎเดียวกับ cstock/spord) */
const ORIGIN='https://bd-butgt.test/';

/* ---- หัวตารางของจริงจากไฟล์ (23 คอลัมน์ เรียงตามไฟล์) ---- */
const TH=['Region','Area','Distributor Code','Distributor Name','Site Code','Site Name',
 'Salesman Team Type','Salesman Team Type Description','Sales Group','Salesman Code',
 'Salesman Name','PJP Code','PJP Description','Quarter','Month','Business Group',
 'Salesman Sales Target','Salesman Sales Target Achieved','Achieved %','Achieved Status',
 'Outlet Count','Invoice Count','Product Count'];
const TC={sm:9,smn:10,pjp:11,pjpd:12,qtr:13,mon:14,bu:15,t:16,a:17,pc:18,st:19,oc:20,ic:21,pd:22};
const FILT='Applied filters:\nyear is Current Year\nmonth is Current Month\nquarter is Current Quarter';
function tRow(o){
  const r=new Array(23).fill('');
  r[0]='BKK & Vicinity';r[1]='Nonthaburi';r[2]='15389839';r[3]='บริษัททดสอบ จำกัด';
  r[4]='2096';r[5]='บริษัททดสอบ จำกัด';
  r[TC.sm]=o.sm||'00099001';r[TC.smn]=o.smn||('เซลล์ทดสอบ 09900'+String(o.pjp).slice(-2));
  r[TC.pjp]=o.pjp;r[TC.pjpd]='CT_HPC_2'+String(o.pjp).slice(-2);
  r[TC.qtr]=o.qtr||'Current Quarter';r[TC.mon]=o.mon||'Current Month';
  r[TC.bu]=o.bu;r[TC.t]=o.t;r[TC.a]=o.a;
  r[TC.pc]=o.t?o.a/o.t:0;r[TC.st]=o.st||(o.t&&o.a/o.t>=1?'g':'r');
  r[TC.oc]=o.oc==null?10:o.oc;r[TC.ic]=o.ic==null?11:o.ic;r[TC.pd]=o.pd==null?12:o.pd;
  return r;
}
function mkTgt(rows,opt){
  const o=opt||{};
  const body=[o.head||TH].concat(rows);
  if(!o.noFilt)body.push([o.filt===undefined?FILT:o.filt].concat(new Array(22).fill('')));
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(body),'Export');
  return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
}
/* ---- ไฟล์เป้าแบบ "เดิม" ที่ต้องอ่านได้เหมือนเดิม (คอลัมน์ตำแหน่งคงที่) ---- */
function mkOld(rows){
  const body=[['#','code','x','emp','name','target','niv']].concat(rows);
  const w=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(body),'Sheet1');
  return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
}

(async()=>{
 const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1280,height:1000},timezoneId:'Asia/Bangkok'});
 const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 const HTML=fs.readFileSync(PAGE,'utf8');
 await pg.route(ORIGIN+'**',rq=>rq.fulfill({status:200,contentType:'text/html; charset=utf-8',body:HTML}));
 await pg.goto(ORIGIN);
 await pg.addScriptTag({path:require.resolve('xlsx/dist/xlsx.full.min.js')});
 const A=[];const t=(n,c,x)=>A.push([!!c,n,x===undefined?'':String(x)]);
 const ev=(f,a)=>pg.evaluate(f,a);

 const reset=`
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};
  window.__log=[];window.ulog=m=>window.__log.push(String(m).replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' '));
  window.__sync=0;window.syncToServer=()=>{window.__sync++};
  window.__posts=[];
  window.fetch=(u,o)=>{window.__posts.push(String(u));return Promise.resolve({ok:true,json:()=>Promise.resolve({})});};
  if(window.bdPost)window.bdPost=(u,o)=>{window.__posts.push(String(u));return Promise.resolve({ok:true,json:()=>Promise.resolve({})});};
  S.user={id:'manager',role:'manager',name:'ผู้จัดการ',code:''};
  DATA.lines={};DATA.focus_order=[];DATA.daily={};DATA.monthly={};
  STORE={months:[],stores:[]};ANALYTICS={months:[],lines:{},data:{}};
  MASTER={items:{}};MINSTOCK={man:{}};PLAN={items:{},done:{},del:{}};
  PROMO={items:{},res:{},del:{},sales:{}};REQUESTS={data:{}};
  ORDERS={dates:[],data:{},names:{},cat:{},catN:{}};POSTATUS={dates:[],data:{}};
  STOCKD={date:null,rows:[],names:{}};ISL={rows:{},up:0};
  SMTGT={rows:{},meta:{},up:0};BT={ym:"",open:{}};
 `;
 await pg.evaluate(reset);
 const up=(k,b64,nm)=>ev(async([kk,s,n])=>{
   const bin=atob(s),u=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
   window.__log=[];
   try{const r=await UP_KIND[kk].f(n,u.buffer);return {ok:1,r:r,log:window.__log.join(' | ')};}
   catch(e){return {ok:0,err:String(e.message||e),log:window.__log.join(' | ')};}
 },[k,b64,nm]);

 /* ════════════ ① ไฟล์ใหม่: อ่านได้ · คีย์ถูก · เดือนมาจากชื่อไฟล์ ════════════
    3 สาย × 2 หมวด = 6 แถว · เลขคิดมาให้บวกด้วยมือได้
      209611 HOME CARE 100000/40000 · FOODS 50000/30000   ⇒ เป้า 150000 ทำได้ 70000
      209612 HOME CARE 200000/80000 · FOODS  40000/10000  ⇒ เป้า 240000 ทำได้ 90000
      209697 HOME CARE 300000/300000· FOODS  60000/66000  ⇒ เป้า 360000 ทำได้ 366000 (เกินเป้า)
      รวม เป้า 750000 · ทำได้ 526000 = 70.13% */
 const R6=[
   tRow({pjp:'209611',bu:'HOME CARE',t:100000,a:40000}),
   tRow({pjp:'209611',bu:'FOODS',t:50000,a:30000}),
   tRow({pjp:'209612',bu:'HOME CARE',t:200000,a:80000}),
   tRow({pjp:'209612',bu:'FOODS',t:40000,a:10000}),
   tRow({pjp:'209697',bu:'HOME CARE',t:300000,a:300000}),
   tRow({pjp:'209697',bu:'FOODS',t:60000,a:66000})];
 let r=await up('month',mkTgt(R6),'Salesman_BU_Brand_Target_Achievement_112026.xlsx');
 t('① อ่านไฟล์ใหม่ได้ (ชื่อไฟล์บอกเดือน)',r.ok===1,r.err||r.log);
 let st=await ev(()=>({keys:Object.keys(SMTGT.rows).sort(),meta:SMTGT.meta,
   mon:JSON.parse(JSON.stringify(DATA.monthly)),lines:Object.keys(DATA.lines).sort()}));
 t('① คีย์เป็น "เดือน|สาย|หมวด" ครบ 6 คีย์',st.keys.length===6,st.keys.length+' | '+st.keys[0]);
 t('① 209697 เก็บเป็น 2096_97 (ผ่าน dsLineKey) ไม่ใช่รหัสดิบ',
   st.keys.some(k=>k.indexOf('|2096_97|')>0)&&!st.keys.some(k=>k.indexOf('|209697|')>0),
   st.keys.filter(k=>/97/.test(k)).join(' '));
 t('① เดือนอ่านจากชื่อไฟล์ → 2026-11',st.keys.length>0&&st.keys.every(k=>k.slice(0,7)==='2026-11')&&!!st.meta['2026-11'],
   st.keys[0]);
 t('① meta บอกที่มาของเดือนว่า name',(st.meta['2026-11']||{}).src==='name',
   (st.meta['2026-11']||{}).src);
 t('① meta นับแถว/สาย/หมวดถูก',(st.meta['2026-11']||{}).n===6&&(st.meta['2026-11']||{}).lines===3&&
   ((st.meta['2026-11']||{}).bus||[]).length===2,JSON.stringify((st.meta['2026-11']||{}).bus));
 t('① DATA.monthly ได้เป้า/ยอดรายสาย = ผลรวมของหมวด',
   ((st.mon['2026-11']||{})['209611']||{}).target===150000&&
   ((st.mon['2026-11']||{})['209611']||{}).niv===70000&&((st.mon['2026-11']||{})['2096_97']||{}).target===360000,
   JSON.stringify(st.mon['2026-11']));
 t('① สายที่ไฟล์ให้มาใหม่ถูกเพิ่มเข้า DATA.lines',st.lines.length===3,st.lines.join(' '));
 t('① ข้ามแถวท้ายไฟล์ Applied filters แล้วรายงาน',/Applied filters/.test(r.log),r.log.slice(0,90));

 /* ════════════ ② ไฟล์ที่กรองมาแค่สายเดียว ต้องไม่ลบเป้าสายอื่น ════════════ */
 r=await up('month',mkTgt([tRow({pjp:'209611',bu:'HOME CARE',t:111000,a:41000})]),
   'Salesman_BU_Brand_Target_Achievement_112026.xlsx');
 st=await ev(()=>({keys:Object.keys(SMTGT.rows).sort(),rows:JSON.parse(JSON.stringify(SMTGT.rows)),
   mon:JSON.parse(JSON.stringify(DATA.monthly))}));
 t('② ไฟล์สายเดียวทับได้แค่คีย์ของตัวเอง — อีก 5 คีย์ยังอยู่',st.keys.length===6,st.keys.length);
 t('② คีย์ที่ไฟล์มี ถูกอัพเดตเป็นเลขใหม่',(st.rows['2026-11|209611|HOME CARE']||{}).t===111000,
   JSON.stringify(st.rows['2026-11|209611|HOME CARE']));
 t('② คีย์ที่ไฟล์ไม่มี ยังเป็นเลขเดิม',(st.rows['2026-11|209612|HOME CARE']||{}).t===200000,
   JSON.stringify(st.rows['2026-11|209612|HOME CARE']));
 t('② DATA.monthly คงเป้าของสายที่ไฟล์ไม่มีไว้ แล้วรายงาน',
   ((st.mon['2026-11']||{})['209612']||{}).target===240000&&/คงเป้าเดิม/.test(r.log),r.log.slice(0,120));

 /* ════════════ ③ ไฟล์ไม่มีเดือน — ต้องลงเดือนนี้ แล้วบอกบนจอ ════════════ */
 await pg.evaluate(reset);
 r=await up('month',mkTgt(R6),'Salesman_BU_Brand_Target_Achievement_1.xlsx');
 st=await ev(()=>({keys:Object.keys(SMTGT.rows).sort(),meta:SMTGT.meta,
   now:ymOf(new Date())}));
 t('③ ไฟล์ไม่บอกเดือน → ลงเป็นเดือนนี้ (ผ่าน ymOf ไม่ใช่ toISOString)',
   st.keys.length>0&&st.keys.every(k=>k.slice(0,7)===st.now),st.now+' vs '+st.keys[0]);
 t('③ meta บอกที่มาว่า today',(st.meta[st.now]||{}).src==='today',
   JSON.stringify(Object.keys(st.meta)));
 t('③ จอบอกว่าไฟล์ไม่ได้บอกเดือน + วิธีแก้ถ้าเป็นไฟล์ย้อนหลัง',
   /ไม่ได้บอกเดือน/.test(r.log)&&/ชื่อไฟล์/.test(r.log),r.log.slice(0,160));

 /* ════════════ ③.5 เดือน "วันนี้" ต้องอ่านผ่าน ymOf ไม่ใช่ toISOString ════════════
    คลังอยู่ UTC+7: 1 ธ.ค. 69 ตี 3 ที่กรุงเทพ = 30 พ.ย. 20:00 UTC
    toISOString จะได้ 2026-11 (ผิดไปทั้งเดือน) — ต้องได้ 2026-12 */
 await pg.clock.setFixedTime(new Date('2026-11-30T20:00:00Z'));
 const tz=await ev(()=>({ym:ymOf(new Date()),iso:new Date().toISOString().slice(0,7),
   got:smMonth('ไม่มีเดือนในชื่อไฟล์.xlsx',[]).m}));
 t('③.5 เวลา UTC+7 คาบเกี่ยวเดือน — smMonth ต้องได้เดือนตามปฏิทินคลัง ไม่ใช่ UTC',
   tz.ym==='2026-12'&&tz.iso==='2026-11'&&tz.got==='2026-12',
   'ymOf '+tz.ym+' · toISOString '+tz.iso+' · smMonth '+tz.got);
 await pg.clock.setFixedTime(new Date());

 /* ════════════ ④ แถว Applied filters ที่บอกเดือนจริง ต้องชนะเดือนนี้ ════════════ */
 await pg.evaluate(reset);
 r=await up('month',mkTgt(R6,{filt:'Applied filters:\nmonth is 09.2026'}),
   'Salesman_BU_Brand_Target_Achievement_1.xlsx');
 st=await ev(()=>({keys:Object.keys(SMTGT.rows).sort(),meta:SMTGT.meta}));
 t('④ เดือนอ่านจากแถว Applied filters → 2026-09',
   st.keys.length>0&&st.keys.every(k=>k.slice(0,7)==='2026-09')&&(st.meta['2026-09']||{}).src==='filter',st.keys[0]);
 t('④ จอบอกว่าเดือนมาจากแถวท้ายไฟล์',/Applied filters/.test(r.log),r.log.slice(0,140));

 /* ════════════ ⑤ กันพลาด: หัวตารางหาย / ไม่มีแถวอ่านได้ / ไม่มีหมวด ════════════ */
 await pg.evaluate(reset);
 const noT=TH.slice();noT[TC.a]='Something Else';
 r=await up('month',mkTgt(R6,{head:noT}),'Salesman_BU_Brand_Target_Achievement_112026.xlsx');
 let after=await ev(()=>({n:Object.keys(SMTGT.rows).length,m:Object.keys(DATA.monthly).length}));
 t('⑤ หัวตารางที่ต้องใช้หาย = ฟ้อง แล้วไม่เก็บอะไรเลย',
   r.ok===0&&/Salesman Sales Target Achieved/.test(r.err)&&after.n===0&&after.m===0,
   r.err||'(ไม่ฟ้อง)');
 r=await up('month',mkTgt([]),'Salesman_BU_Brand_Target_Achievement_112026.xlsx');
 after=await ev(()=>Object.keys(SMTGT.rows).length);
 t('⑤ ไฟล์ที่ไม่มีแถวอ่านได้ = ฟ้อง ไม่เก็บ',r.ok===0&&after===0,r.err||'(ไม่ฟ้อง)');
 r=await up('month',mkTgt([tRow({pjp:'209611',bu:'',t:1000,a:500}),
   tRow({pjp:'209612',bu:'HOME CARE',t:2000,a:900})]),
   'Salesman_BU_Brand_Target_Achievement_112026.xlsx');
 after=await ev(()=>Object.keys(SMTGT.rows).sort());
 t('⑤ แถวที่ไม่มีหมวดสินค้า = ไม่เก็บ แล้วรายงาน',
   after.length===1&&/ไม่มีหมวดสินค้า/.test(r.log),after.join(' ')+' | '+r.log.slice(0,90));

 /* ════════════ ⑥ ไฟล์เป้า "แบบเดิม" ต้องอ่านได้เหมือนเดิม ════════════ */
 await pg.evaluate(reset);
 r=await up('month',mkOld([[1,'209611','x','E1','ชื่อ ก',123456,65432],
                           [2,'209612','x','E2','ชื่อ ข',222222,111111]]),'Sales 102026.xlsx');
 st=await ev(()=>({mon:JSON.parse(JSON.stringify(DATA.monthly)),sm:Object.keys(SMTGT.rows).length}));
 t('⑥ ไฟล์เป้าแบบเดิมยังอ่านได้ครบ ไม่เปลี่ยนพฤติกรรม',
   r.ok===1&&((st.mon['2026-10']||{})['209611']||{}).target===123456&&
   ((st.mon['2026-10']||{})['209612']||{}).niv===111111,JSON.stringify(st.mon));
 t('⑥ …และไฟล์แบบเดิมไม่เขียน SMTGT เลย',st.sm===0,st.sm);

 /* ════════════ ⑦ หน้าเวป: รายหมวด · กางสาย · แถบเทียบยอด ════════════ */
 await pg.evaluate(reset);
 await up('month',mkTgt(R6),'Salesman_BU_Brand_Target_Achievement_112026.xlsx');
 /* ยอดในระบบของเดือนเดียวกัน: 3 วัน — 209611 ตรงเป๊ะ 70000 · 209612 ขาด · 2096_97 ไม่มีเลย */
 await ev(()=>{DATA.daily={'2026-11-03':{'209611':30000,'209612':50000},
   '2026-11-04':{'209611':30000,'209612':20000},'2026-11-05':{'209611':10000}};
   _switchTab('butgt');});
 let V=await ev(()=>{
   const el=document.getElementById('butgtBody');
   const heads=[...el.querySelectorAll('.bt-lh')].map(x=>x.innerText.replace(/\s+/g,' ').trim());
   return {html:el.innerHTML,txt:el.innerText.replace(/\s+/g,' '),
     nLine:el.querySelectorAll('.bt-lh').length,
     nBu:el.querySelectorAll('.bt-bu').length,
     clicky:el.querySelectorAll('tr[onclick],td[onclick],.bt-lh[onclick]').length,
     btns:[...el.querySelectorAll('button')].map(x=>x.innerText.trim()),
     heads:heads,
     chk:(el.querySelector('.sm-chk')||{}).innerText||''};
 });
 t('⑦ หน้าเป้ารายหมวดวาดได้ มี 3 แถวสาย',V.nLine===3,V.nLine);
 t('⑦ หมวดของแต่ละสายโชว์เลย ไม่ต้องกด (3 สาย × 2 หมวด = 6 แถว)',V.nBu===6,V.nBu);
 t('⑦ ไม่มีแถวไหนในตารางที่ต้องกด (เอาปุ่มกางออกตามที่สั่ง)',V.clicky===0,V.clicky);
 t('⑦ ปุ่มที่เหลือมีแค่ ◀ ▶ เลือกเดือน',V.btns.length===2&&V.btns.join('')==='◀▶',
   JSON.stringify(V.btns));
 t('⑦ การ์ดรวมถูก: เป้า 750,000 · ทำได้ 526,000 · 70.1%',
   V.txt.indexOf('฿750,000')>=0&&V.txt.indexOf('฿526,000')>=0&&V.txt.indexOf('70.1%')>=0,
   V.txt.slice(0,200));
 t('⑦ มีตารางแยกตามหมวดสินค้า และหมวดถูกรวมข้ามสาย (HOME CARE เป้า 600,000)',
   V.txt.indexOf('แยกตามหมวดสินค้า')>=0&&V.txt.indexOf('฿600,000')>=0,V.txt.slice(0,400));
 t('⑦ สายที่ทำเกินเป้าแสดงเกิน 100%',/101\.7%/.test(V.txt),V.txt.slice(0,500));
 /* 🔎 แถบเทียบยอด — คำถามของเจ้าของ */
 t('⑦ แถบเทียบยอดบอกทั้งสองฝั่งและผลต่าง',
   /เทียบกับยอดขายในระบบ/.test(V.chk)&&V.chk.indexOf('฿526,000')>=0&&
   V.chk.indexOf('฿140,000')>=0,V.chk.replace(/\s+/g,' ').slice(0,260));
 t('⑦ …และบอกว่ายอดของระบบบวกจากไฟล์ยอดขายกี่วัน',/3 วัน/.test(V.chk),V.chk.slice(0,260));
 t('⑦ สายที่ยอดสองฝั่งตรงกันเป๊ะ ต้องขึ้นว่า "ตรง"',/ตรง/.test(V.heads[0]||''),(V.heads[0]||''));

 /* หมวดของสายต้องอยู่ "ติดกับ" แถวสายนั้น ไม่ใช่กองรวมท้ายตาราง */
 V=await ev(()=>{
   const rows=[...document.querySelectorAll('#butgtBody .bt-lh,#butgtBody .bt-bu')]
     .map(x=>(x.className.indexOf('bt-lh')>=0?'L:':'  B:')+
       x.innerText.replace(/\s+/g,' ').trim().slice(0,40));
   return {rows:rows};});
 t('⑦ เรียงเป็น สาย → หมวดของสายนั้น → สายถัดไป',
   V.rows.length===9&&V.rows[0].slice(0,2)==='L:'&&V.rows[1].slice(0,4)==='  B:'&&
   V.rows[2].slice(0,4)==='  B:'&&V.rows[3].slice(0,2)==='L:',V.rows.join(' | ').slice(0,200));
 t('⑦ หมวดใต้สายแรกคือ FOODS กับ HOME CARE',
   /FOODS/.test(V.rows[1]+V.rows[2])&&/HOME CARE/.test(V.rows[1]+V.rows[2]),
   V.rows[1]+' / '+V.rows[2]);

 /* ════════════ ⑦.5 บอกวันที่ยังไม่มีไฟล์ยอดขาย — เคสจริงของเจ้าของ 9 ธ.ค. 69 ════════════
    ไฟล์ยอดขายที่เขาดึงมาติดตัวกรองของ dcode เอง (`on or after 03/12/2026`) จึงขาด 1-2 ธ.ค.
    และนั่นคือทั้งหมดของส่วนต่างที่เห็นบนจอ ⇒ หน้าต้องบอกว่าขาดวันไหน ไม่ใช่ปล่อยให้เดา
    ⚠️ 6 ธ.ค. 69 เป็นวันอาทิตย์ — ไม่มีการออกบิล จึงต้องไม่นับว่า "ขาด" */
 V=await ev(()=>{
   DATA.daily={'2026-11-03':{'209611':30000},'2026-11-04':{'209611':30000},
     '2026-11-05':{'209611':10000},'2026-11-07':{'209612':50000},'2026-11-08':{'209612':20000}};
   renderButgt();
   const el=document.getElementById('butgtBody');
   const d=new Date(Date.UTC(2026,10,1)).getUTCDay(),d6=new Date(Date.UTC(2026,10,6)).getUTCDay();
   return {miss:(el.querySelector('.sm-miss')||{}).innerText||'',
     dow1:d,dow6:d6,chk:(el.querySelector('.sm-chk')||{}).innerText||''};});
 t('⑦.5 1 พ.ย. 69 เป็นวันอาทิตย์ · 6 พ.ย. ไม่ใช่ (ยืนยันปฏิทินก่อนเช็คกฎ)',
   V.dow1===0&&V.dow6!==0,'1 พ.ย.='+V.dow1+' · 6 พ.ย.='+V.dow6);
 t('⑦.5 บอกวันที่ยังไม่มีไฟล์ยอดขาย และข้ามวันอาทิตย์ (ขาดแค่วันที่ 2 และ 6)',
   /ยังไม่มีไฟล์ยอดขายของวันที่/.test(V.miss)&&/\b2, 6\b/.test(V.miss)&&!/\b1,/.test(V.miss),
   V.miss.replace(/\s+/g,' ').slice(0,160));
 t('⑦.5 …และบอกว่าส่วนต่างข้างบนคือยอดของวันพวกนั้น',
   /ส่วนต่างข้างบนคือยอดของวันพวกนี้/.test(V.miss),V.miss.replace(/\s+/g,' ').slice(0,200));
 V=await ev(()=>{
   DATA.daily={'2026-11-02':{'209611':10},'2026-11-03':{'209611':10},
     '2026-11-04':{'209611':10},'2026-11-05':{'209611':10},'2026-11-06':{'209611':10}};
   renderButgt();
   const el=document.getElementById('butgtBody');
   return {miss:(el.querySelector('.sm-miss')||{}).innerText||'',
     chk:(el.querySelector('.sm-chk')||{}).innerText||''};});
 t('⑦.5 ไฟล์ครบทุกวันทำการ → ไม่ขึ้นแถบวันที่ขาด',V.miss==='',V.miss.slice(0,80));
 t('⑦.5 …แต่ยังบอกว่าส่วนต่างที่เหลือมาจากวันหลังจากนั้น',
   /วันหลังจากนั้น/.test(V.chk),V.chk.replace(/\s+/g,' ').slice(0,200));

 /* ════════════ ⑧ ไม่มีไฟล์ยอดขายของเดือนนั้น = เทียบไม่ได้ ไม่ใช่ 0 ════════════ */
 V=await ev(()=>{DATA.daily={};renderButgt();
   const el=document.getElementById('butgtBody');
   return {chk:(el.querySelector('.sm-chk')||{}).innerText||'',
     warn:!!(el.querySelector('.sm-chk')||{classList:{contains:()=>false}}).classList.contains('warn'),
     txt:el.innerText.replace(/\s+/g,' ')};});
 t('⑧ ไม่มีไฟล์ยอดขายรายวันของเดือนนี้ = บอกว่าเทียบไม่ได้',
   /เทียบไม่ได้/.test(V.chk)&&/ไม่ได้หมายความว่ายอดเป็น 0/.test(V.chk),V.chk.replace(/\s+/g,' ').slice(0,220));
 t('⑧ …และแถวสายขึ้นว่ารอไฟล์ยอดขาย ไม่ใช่เลข 0',/รอไฟล์ยอดขาย/.test(V.txt),V.txt.slice(0,400));

 /* ════════════ ⑨ อ่านอย่างเดียว — กดทุกอย่างแล้วข้อมูลเหมือนเดิม ════════════ */
 const ro=await ev(()=>{
   DATA.daily={'2026-11-03':{'209611':70000}};
   const before=JSON.stringify({s:SMTGT,m:DATA.monthly,d:DATA.daily});
   window.__posts=[];window.__sync=0;
   renderButgt();
   const ms=smMonths();if(ms.length)smSetYm(ms[0]);
   renderButgt();
   return {same:JSON.stringify({s:SMTGT,m:DATA.monthly,d:DATA.daily})===before,
     posts:window.__posts.length,sync:window.__sync};});
 t('⑨ หน้านี้อ่านอย่างเดียว — ข้อมูลเหมือนเดิมเป๊ะหลังกดทุกปุ่ม',ro.same===true);
 t('⑨ …และไม่ยิงอะไรออกเลย',ro.posts===0&&ro.sync===0,ro.posts+'/'+ro.sync);

 /* ════════════ ⑩ ปุ่มอัพรวมต้องแยกไฟล์นี้ออกได้ และไม่ชนไฟล์อื่น ════════════ */
 const sn=await ev(async([tgt,old])=>{
   const un=s=>{const bin=atob(s),u=new Uint8Array(bin.length);
     for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer;};
   const a=upSniff('Salesman_BU_Brand_Target_Achievement_1.xlsx',un(tgt),500);
   const b=upSniff('ชื่อที่ไม่ได้บอกอะไร.xlsx',un(tgt),500);
   const c=upSniff('Sales 102026.xlsx',un(old),500);
   return {a:a,b:b,c:c,tab:UP_TAB.butgt};
 },[mkTgt(R6),mkOld([[1,'209611','x','E1','ก',1,2],[2,'209612','x','E2','ข',3,4]])]);
 t('⑩ ปุ่มอัพรวมรู้จักไฟล์นี้จากชื่อไฟล์',sn.a.k==='month',JSON.stringify(sn.a));
 t('⑩ …และรู้จักจากหัวตารางในไฟล์แม้ชื่อไฟล์ไม่บอกอะไร',
   sn.b.k==='month'&&/หัวตาราง/.test(sn.b.how||''),JSON.stringify(sn.b));
 t('⑩ ไฟล์เป้าแบบเดิมยังเข้าช่องเดิม ไม่ชนกัน',sn.c.k==='month',JSON.stringify(sn.c));
 t('⑩ แท็บนี้เปิดปุ่มอัพที่หมวด 📊 ยอดขาย',sn.tab==='sales',sn.tab);

 /* ════════════ ⑪ 390px ════════════ */
 const pg2=await (await b.newContext({viewport:{width:390,height:844},
   timezoneId:'Asia/Bangkok'})).newPage();
 pg2.on('pageerror',e=>errs.push('mobile: '+String(e)));
 await pg2.route(ORIGIN+'**',rq=>rq.fulfill({status:200,contentType:'text/html; charset=utf-8',body:HTML}));
 await pg2.goto(ORIGIN);
 await pg2.addScriptTag({path:require.resolve('xlsx/dist/xlsx.full.min.js')});
 await pg2.evaluate(reset);
 await pg2.evaluate(async s=>{
   const bin=atob(s),u=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
   try{await UP_KIND.month.f('Salesman_BU_Brand_Target_Achievement_112026.xlsx',u.buffer);}
   catch(e){window.__upErr=String(e.message||e);}
   DATA.daily={'2026-11-03':{'209611':70000,'209612':40000}};
   _switchTab('butgt');
 },mkTgt(R6));
 const M=await pg2.evaluate(()=>{
   const el=document.getElementById('butgtBody');window.__ov=[];
   const box=el.getBoundingClientRect();let over=0,small=0;
   el.querySelectorAll('*').forEach(n=>{const r=n.getBoundingClientRect();
     if(r.width&&r.right>box.right+1){over++;if(window.__ov.length<6)
       window.__ov.push((n.tagName+'.'+(n.className||'')).slice(0,40)+' w'+Math.round(r.width)+' r'+Math.round(r.right));}});
   el.querySelectorAll('button').forEach(n=>{const r=n.getBoundingClientRect();
     if(n.offsetParent!==null&&r.height&&r.height<30)small++;});
   return {over:over,small:small,ov:window.__ov,upErr:window.__upErr||'',
     doc:document.documentElement.scrollWidth,win:innerWidth,
     nBu:el.querySelectorAll('.bt-bu').length};});
 t('⑪ 390px: ไม่มีอะไรเลยขอบการ์ด และหน้าไม่เลื่อนแนวนอน',
   M.over===0&&M.doc<=M.win,M.over+' · '+M.doc+'/'+M.win+' · '+(M.ov||[]).join(' ; '));
 t('⑪ 390px: ปุ่มไม่เล็กกว่า 30px',M.small===0,M.small);
 t('⑪ 390px: หมวดของทุกสายโชว์อยู่ ไม่ต้องกด',M.nBu===6,M.nBu);
 t('⑪ 390px: อ่านไฟล์ที่ฝั่งมือถือได้ (ไม่มี error ตอนอัพ)',!M.upErr,M.upErr||'');

 /* ════════════ ⑫ ไฟล์จริง (ถ้าส่ง path มา) ════════════ */
 if(process.env.SMTGT_FILE&&fs.existsSync(process.env.SMTGT_FILE)){
   await pg.evaluate(reset);
   const raw=fs.readFileSync(process.env.SMTGT_FILE).toString('base64');
   const rr=await up('month',raw,path.basename(process.env.SMTGT_FILE));
   const S2=await ev(()=>{const ms=smMonths(),m=ms[0],A=smAgg(m);
     return {m:m,n:Object.keys(SMTGT.rows).length,t:A.all.t,a:A.all.a,
       bus:A.bus,lines:Object.keys(A.ln).length,log:''};});
   t('⑫ ไฟล์จริง: อ่านได้',rr.ok===1,rr.err||'');
   t('⑫ ไฟล์จริง: 11 สาย × 4 หมวด = 44 แถว',S2.n===44&&S2.lines===11&&(S2.bus||[]).length===4,
     S2.n+' แถว · '+S2.lines+' สาย · '+(S2.bus||[]).join('/'));
   /* ⛔ ยอด/เป้าจริงของศูนย์ห้าม commit (รีโปสาธารณะ) — จึงบวกจากไฟล์เองใน node
      แล้วเทียบว่าเท่ากับที่เวปเก็บ พิสูจน์เรื่องเดียวกันโดยไม่ต้องเขียนตัวเลขลงไฟล์ */
   const wbR=XLSX.read(fs.readFileSync(process.env.SMTGT_FILE));
   const RR=XLSX.utils.sheet_to_json(wbR.Sheets[wbR.SheetNames[0]],{header:1,raw:true,defval:''});
   let eT=0,eA=0;
   RR.slice(1).forEach(x=>{if(String(x[0]||'').indexOf('Applied filters')===0)return;
     if(!x[TC.pjp]||!x[TC.bu])return;eT+=(+x[TC.t]||0);eA+=(+x[TC.a]||0);});
   t('⑫ ไฟล์จริง: เป้า/ยอดที่เวปเก็บ ตรงกับที่บวกจากไฟล์เองทุกบาท',
     Math.abs(S2.t-eT)<0.02&&Math.abs(S2.a-eA)<0.02,
     'ต่าง '+(S2.t-eT).toFixed(4)+' / '+(S2.a-eA).toFixed(4));
   t('⑫ ไฟล์จริง: ไม่มีสาย KA98 — ต้องรายงาน ไม่เติมให้เอง',/KA98/.test(rr.log),rr.log.slice(0,200));
 }

 /* ════════════ ⑬ 🛟 อ่านไฟล์เสร็จแล้ว ต้องบันทึกให้ได้ แม้วาดหน้าจอพลาด ════════════
    เจอจริง 9 ธ.ค. 69 ตอนเอาไฟล์ยอดขายรายวันของเจ้าของมาทดลองอัพเข้าเครื่องที่ยังไม่มีไฟล์
    รายเดือน: initKeys() ไม่มีเดือนให้เลือก → S.key=null → aggregate() เรียก fmtMonth(null)
    → render() โยน exception → **syncToServer() บรรทัดถัดไปไม่ได้ทำงาน** ไฟล์ที่อ่านครบทั้งไฟล์
    จึงไม่ถูกบันทึก โดยข้อความบนจอไม่ได้บอกเลยว่ายังไม่ได้บันทึก */
 await pg.evaluate(reset);
 t('⑬ fmtMonth ไม่ระเบิดเมื่อไม่มีเดือน (ถูกเรียกทุกครั้งที่วาดหน้า)',
   await ev(()=>{try{return fmtMonth(null)==='—'&&fmtMonth('')==='—'&&
     fmtMonth('2026-11')==='พ.ย. 2569';}catch(e){return false;}}));
 const dz=await ev(async s=>{
   const bin=atob(s),u=new Uint8Array(bin.length);
   for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
   const realRender=window.render;
   window.render=()=>{throw new Error('วาดหน้าจอพลาดตามที่จัดฉาก');};
   window.__log=[];window.__sync=0;
   let ok=1,err='';
   try{await UP_KIND.month.f('Salesman_BU_Brand_Target_Achievement_112026.xlsx',u.buffer);}
   catch(e){ok=0;err=String(e.message||e);}
   window.render=realRender;
   return {ok:ok,err:err,sync:window.__sync,rows:Object.keys(SMTGT.rows).length,
     log:window.__log.join(' | ')};
 },mkTgt(R6));
 t('⑬ วาดหน้าจอพลาด → ยังเรียกบันทึกขึ้นเซิร์ฟเวอร์',dz.sync===1,'sync '+dz.sync+' · ok '+dz.ok);
 t('⑬ …และข้อมูลที่อ่านมาอยู่ครบ',dz.rows===6,dz.rows);
 t('⑬ …และบอกบนจอว่าอ่านสำเร็จแต่วาดพลาด ไม่เงียบ',
   /วาดหน้าจอไม่สำเร็จ/.test(dz.log)&&/ยังบันทึกข้อมูลให้/.test(dz.log),dz.log.slice(-180));

 t('ไม่มี error ในหน้าเว็บตลอดการเทส',errs.length===0,errs.slice(0,2).join(' | '));
 await b.close();
 let bad=0;A.forEach(([ok,n,x])=>{if(!ok)bad++;
   console.log((ok?'  ✓ ':'  ✗ FAIL: ')+n+(x?' → '+x:''));});
 console.log(bad?('\n'+bad+' FAILED of '+A.length):('\nALL PASS ('+A.length+' checks)'));
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
