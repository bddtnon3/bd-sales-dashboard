/* 📦 สต็อคกลาง — ของที่ "ตัดบิลไว้ก่อน" แล้วยังค้างรอหาที่ขาย (เจ้าของสั่ง 31 ต.ค. 69)
 *
 * ธุรกิจ: ศูนย์ตัดบิลเอายอดขาย ณ ตอนนั้นไปก่อน แล้วค่อยหาที่ระบายทีหลัง
 *   *"มันมีปัญหาคือบางทีหลุดหรือลืมไว้ ว่ามีตัวนี้ที่ตัดทิ้งไว้อยู่"*
 *
 * ไฟล์เดิมของเจ้าของเป็นรายงานบิลดิบ 906 บิล ไม่มีช่องติดตามการเคลียร์เลย
 * สถานะคงเหลือถูกพิมพ์มือไว้ในหมายเหตุ และ **ไม่ตรงกับเลขของตัวเอง**:
 *   "โอโมน้ำ พิง ฟลอรัล 85 ลัง … คุณกราณรุ้ง 50 ลัง และ ลัดดาวัล 5 ลัง คงเหลือ 12 ลัง"
 *   85 − 50 − 5 = 30 ไม่ใช่ 12
 * นี่คือเหตุผลที่ "คงเหลือ" ต้องคำนวณเสมอ ห้ามให้ใครพิมพ์เอง
 *
 * สิ่งที่ต้องพิสูจน์:
 *  1) ไฟล์ฟอร์มที่สร้างให้แอดมิน มีครบ 3 ชีต หัวคอลัมน์ตรงกับที่ตัวอ่านต้องการ
 *     และช่อง "คงเหลือ" เป็น **สูตร** ไม่ใช่ตัวเลขที่พิมพ์ได้
 *  2) สร้าง → กรอก → อ่านกลับ ได้ข้อมูลเดิมครบ (round-trip)
 *  3) คงเหลือ = ตัดไว้ − รวมที่เคลียร์ เสมอ ไม่ว่าจะมีใครพิมพ์อะไรไว้
 *  4) ไฟล์ผิดรูปต้องฟ้องให้ชัด ไม่ใช่เงียบแล้วเก็บข้อมูลผิด
 *     (ไม่มีชีต · หัวตารางหาย · รหัสลอตซ้ำ · แถวเคลียร์อ้างลอตที่ไม่มี)
 *  5) 🛟 อัพไฟล์ที่มีไม่ครบทุกลอต ต้องไม่ลบลอตเดิมที่ระบบเก็บไว้
 *  6) 🛟 การดู/กรอง/กางดูรายละเอียด ไม่แตะข้อมูลสักไบต์
 *
 * ต้องติดตั้งก่อน:  npm i --no-save playwright-core xlsx
 * แล้วรัน:  node build.cjs && node test/browser/cstock.test.cjs
 */
const fs=require('fs');const path=require('path');const os=require('os');
const {chromium}=require('playwright-core');
const XLSX=require('xlsx');
const BROWSER=require('./_chrome.cjs').chromePath();
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
/* ต้องเสิร์ฟผ่าน origin จริง ไม่ใช่ setContent — ไม่งั้นเบราว์เซอร์ห้าม localStorage
   แล้วเทส "ฉบับร่างใบตัดบิลยังอยู่" จะวัดไม่ได้ (บทเรียนเดียวกับ sreq.test.cjs) */
const ORIGIN='https://bd-cstock.test/';

const BLOBS=`JSON.stringify({DATA,STORE,KPI,ORDERS,STOCKD,REQUESTS,MASTER,ANALYTICS,STOREPROD,
  STOREDAILY,PSTORE,EB2B,POSTATUS,LEADS,DCI,MINSTOCK,PLAN,PROMO,PJP})`;

/* 4 ลอตจริงที่อ่านได้จากไฟล์ Stock_2026.xlsx ของเจ้าของ (บล็อกที่ 3 มี 2 สินค้า จึงแยกเป็น 2 ลอต) */
const LOTS=[
 {id:'ST-01',d:'2026-10-22',own:'PT',tag:'Stock PT',code:'',nm:'คอมฟอร์ท อินโนเซนท์ บูส + คอมฟอร์ท ซากุระ',
  cs:10,pc:0,val:2228.40,bills:30,rt:'209619',note:'',clr:[]},
 {id:'ST-02',d:'2026-10-27',own:'พี่แอ๊ะ',tag:'Stock กลาง',code:'',nm:'โอโม ซอฟท์ ทัช',
  cs:11,pc:0,val:6549.84,bills:132,rt:'209611,209612,209614,209617,209622',note:'',clr:[]},
 {id:'ST-03',d:'2026-10-12',own:'สองเมือง',tag:'Stock สองเมือง',code:'',nm:'โอโม ซอฟท์ ทัช',
  cs:64,pc:0,val:0,bills:0,rt:'209611-209622',note:'ยอดเงิน/จำนวนบิลรวมกับ ST-04 ในไฟล์เดิม',
  clr:[{d:'',who:'คุณกรานรุ้ง',cs:64,pc:0,note:'ตัดบิลส่งหมดแล้ว'}]},
 {id:'ST-04',d:'2026-10-12',own:'สองเมือง',tag:'Stock สองเมือง',code:'',nm:'โอโมน้ำ พิง ฟลอรัล',
  cs:85,pc:0,val:35130.96,bills:708,rt:'209611-209622',note:'หมายเหตุเดิมเขียนว่าคงเหลือ 12 ลัง แต่ 85−50−5=30',
  clr:[{d:'',who:'คุณกราณรุ้ง',cs:50,pc:0,note:''},{d:'',who:'ลัดดาวัล',cs:5,pc:0,note:''}]},
 {id:'ST-05',d:'2026-10-29',own:'พี่แอ๊ะ',tag:'Stock พี่แอ๊ะ รับผิดชอบเอง',code:'',nm:'คนอร์',
  cs:4,pc:48,val:3515.04,bills:36,rt:'209615,209617,209622',note:'',clr:[]},
];

function seed(a){
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};window.__log=[];window.ulog=m=>window.__log.push(String(m));
  window.__alerts=[];window.alert=m=>window.__alerts.push(String(m));window.confirm=()=>true;
  window.__posts=[];window.fetch=u=>{window.__posts.push(String(u));
    return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({ok:true})});};
  window.__sync=0;window.syncToServer=()=>{window.__sync++;};
  TOKEN=null;S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
  DATA={lines:{},focus_order:[],targets:{},daily:{},monthly:{}};
  STORE={months:[],stores:[]};KPI={};ANALYTICS={months:[],data:{}};STOREPROD={months:[],cat:{},stores:{},data:{}};
  STOREDAILY={data:{}};PSTORE={rounds:{}};EB2B={asof:null,up:0,lines:{},data:{}};LEADS={meta:{},sales:{},del:{}};
  DCI={};MINSTOCK={};PLAN={items:{},done:{},del:{}};PROMO={items:{},res:{},del:{}};
  PJP={out:{},plan:{},done:{},cfg:{}};ORDERS={dates:[],data:{},names:{},cat:{},catN:{}};
  POSTATUS={dates:[],data:{}};STOCKD={date:null,rows:[],names:{}};MASTER={items:{}};REQUESTS={data:{}};
  CSTOCK={lots:{},del:{},up:0};
  (a.LOTS||[]).forEach(l=>{CSTOCK.lots[l.id]=JSON.parse(JSON.stringify(l));CSTOCK.lots[l.id].up=1000;});
  CSTOCK.up=1000;
  CST.q='';CST.only='open';CST.open={};
}

(async()=>{
 const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1100,height:1000},acceptDownloads:true});
 const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 const html=fs.readFileSync(PAGE,'utf8');
 await pg.route(ORIGIN+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}));
 await pg.goto(ORIGIN);
 await pg.addScriptTag({path:require.resolve('xlsx/dist/xlsx.full.min.js')});
 const A=[];const t=(n,c,x)=>A.push([!!c,n,x===undefined?'':String(x)]);
 const ev=(f,a)=>pg.evaluate(f,a);
 await ev(seed,{LOTS});

 /* ---------- 1) ไฟล์ฟอร์ม ---------- */
 const [dl]=await Promise.all([pg.waitForEvent('download'),ev(()=>cstTemplate())]);
 const out=path.join(os.tmpdir(),'bd-cstock-template.xlsx');
 await dl.saveAs(out);
 const keep=path.join(process.env.KEEP_DIR||os.tmpdir(),'BD-central-stock-template.xlsx');
 try{fs.copyFileSync(out,keep);}catch(e){}
 t('ชื่อไฟล์ที่โหลดเป็น ASCII ล้วน (Chromium ทิ้งชื่อไฟล์ไทยทั้งนามสกุล)',
   /^[A-Za-z0-9.\-]+\.xlsx$/.test(dl.suggestedFilename()),dl.suggestedFilename());
 const wb=XLSX.readFile(out);
 t('ไฟล์ฟอร์มมี 3 ชีต: ลอตตัดบิล · การเคลียร์ · วิธีกรอก',
   wb.SheetNames.join(' | ')==='ลอตตัดบิล | การเคลียร์ | วิธีกรอก',wb.SheetNames.join(' | '));
 const L=XLSX.utils.sheet_to_json(wb.Sheets['ลอตตัดบิล'],{header:1,raw:true,defval:null});
 const Cs=XLSX.utils.sheet_to_json(wb.Sheets['การเคลียร์'],{header:1,raw:true,defval:null});
 const head=L[0].map(x=>String(x==null?'':x).trim());
 t('หัวตารางชีตลอตครบและเรียงตามที่ตัวอ่านคาด',
   head.slice(0,12).join(',')==='รหัสลอต,วันที่ตัดบิล,ผู้รับผิดชอบ,ป้ายในบิล,รหัสสินค้า,ชื่อสินค้า,จำนวนลัง,จำนวนชิ้น,มูลค่า (บาท),จำนวนบิล,เส้นทางที่ตัด,หมายเหตุ',
   head.join(','));
 t('...และมี 3 คอลัมน์ที่ Excel คำนวณเอง (เคลียร์แล้ว / คงเหลือ / สถานะ)',
   head.slice(12).join(',')==='เคลียร์แล้ว (ลัง),คงเหลือ (ลัง),สถานะ',head.slice(12).join(','));
 t('ชีตลอตมีครบทุกลอตที่ระบบเก็บไว้',L.length-1===LOTS.length,(L.length-1)+' แถว');
 t('หัวตารางชีตการเคลียร์ครบ',
   Cs[0].map(x=>String(x).trim()).join(',')==='รหัสลอต,วันที่เคลียร์,เคลียร์ให้ใคร,จำนวนลัง,จำนวนชิ้น,หมายเหตุ',
   Cs[0].join(','));
 t('ชีตการเคลียร์มีครบทุกครั้งที่เคยเคลียร์',Cs.length-1===3,(Cs.length-1)+' แถว');
 /* 🔑 คงเหลือต้องเป็นสูตร ไม่ใช่ตัวเลขที่พิมพ์ทับได้ */
 const cellF=wb.Sheets['ลอตตัดบิล']['N2'],cellM=wb.Sheets['ลอตตัดบิล']['M2'],cellO=wb.Sheets['ลอตตัดบิล']['O2'];
 t('🔑 ช่อง "เคลียร์แล้ว" เป็นสูตรรวมจากชีตการเคลียร์',
   !!(cellM&&cellM.f)&&/SUMIF/.test(cellM.f),cellM&&cellM.f);
 t('🔑 ช่อง "คงเหลือ" เป็นสูตร (ตัดไว้ − เคลียร์แล้ว) ไม่ใช่เลขพิมพ์มือ',
   !!(cellF&&cellF.f)&&/G2-M2/.test(cellF.f.replace(/\s/g,'')),cellF&&cellF.f);
 t('🔑 ช่อง "สถานะ" เป็นสูตรเช่นกัน',!!(cellO&&cellO.f),cellO&&cellO.f);
 const help=XLSX.utils.sheet_to_json(wb.Sheets['วิธีกรอก'],{header:1,defval:null})
   .map(r=>(r||[]).join(' ')).join('\n');
 t('ชีตวิธีกรอกบอกกฎข้อสำคัญ: ห้ามพิมพ์คงเหลือเอง',/ห้ามพิมพ์ "คงเหลือ" เอง/.test(help),'ok');
 t('...และบอกว่าเคลียร์ของออกแล้วให้เพิ่มแถวในชีตการเคลียร์ ไม่ใช่ไปแก้จำนวนเดิม',
   /เพิ่ม 1 แถวในชีต/.test(help)&&/ไม่ต้องไปแก้จำนวนในชีตแรก/.test(help),'ok');

 /* ---------- 2) อ่านกลับ (round-trip) ---------- */
 const b64=fs.readFileSync(out).toString('base64');
 const back=await ev(a=>{
   CSTOCK={lots:{},del:{},up:0};window.__log=[];
   parseCStock('BD-central-stock.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)));
   const o={};Object.keys(CSTOCK.lots).forEach(k=>{const l=CSTOCK.lots[k];
     o[k]={d:l.d,own:l.own,tag:l.tag,nm:l.nm,cs:l.cs,pc:l.pc,val:l.val,bills:l.bills,rt:l.rt,note:l.note,
       clr:(l.clr||[]).map(c=>({who:c.who,cs:c.cs,note:c.note})),left:cstLeft(l),done:cstDone(l)};});
   return {lots:o,n:Object.keys(CSTOCK.lots).length,log:window.__log.join('\n')};
 },{b64});
 t('อ่านไฟล์กลับได้ครบทุกลอต',back.n===LOTS.length,back.n+' ลอต');
 const r1=back.lots['ST-01'];
 t('...ข้อมูลลอตตรงกับต้นฉบับทุกช่อง',
   r1&&r1.d==='2026-10-22'&&r1.own==='PT'&&r1.tag==='Stock PT'&&r1.cs===10&&
   r1.val===2228.4&&r1.bills===30&&r1.rt==='209619'&&r1.nm.indexOf('คอมฟอร์ท')===0,
   JSON.stringify(r1&&{d:r1.d,own:r1.own,cs:r1.cs,val:r1.val,bills:r1.bills}));
 t('...รายการเคลียร์ผูกกลับเข้าลอตถูกตัว',
   back.lots['ST-04'].clr.length===2&&back.lots['ST-04'].clr[0].who==='คุณกราณรุ้ง'&&
   back.lots['ST-03'].clr.length===1,
   'ST-03='+back.lots['ST-03'].clr.length+' ST-04='+back.lots['ST-04'].clr.length);
 t('...ชื่อไทยและจุดทศนิยมไม่เพี้ยน',back.lots['ST-04'].val===35130.96&&back.lots['ST-02'].nm==='โอโม ซอฟท์ ทัช',
   back.lots['ST-04'].val+' / '+back.lots['ST-02'].nm);

 /* ---------- 3) คงเหลือคำนวณเสมอ ---------- */
 t('🔧 ลอตที่เคลียร์หมดแล้ว คงเหลือ 0 และขึ้นว่าเคลียร์หมด (ST-03: 64−64)',
   back.lots['ST-03'].left===0&&back.lots['ST-03'].done===true,back.lots['ST-03'].left);
 t('🔧 ของจริงคือ 85−50−5 = 30 ไม่ใช่ 12 ตามที่หมายเหตุเดิมพิมพ์ไว้ (ST-04)',
   back.lots['ST-04'].left===30,back.lots['ST-04'].left);
 t('ลอตที่ยังไม่เคลียร์เลย คงเหลือเท่าที่ตัดไว้',
   back.lots['ST-02'].left===11&&back.lots['ST-05'].left===4,
   back.lots['ST-02'].left+' / '+back.lots['ST-05'].left);
 t('ต่อให้มีใครพิมพ์ "คงเหลือ" ทับในไฟล์ ระบบก็ไม่อ่าน — คิดจากรายการเคลียร์เท่านั้น',
   await ev(()=>{const l=JSON.parse(JSON.stringify(CSTOCK.lots['ST-04']));
     l.left=12;l.คงเหลือ=12;return cstLeft(l)===30;}),'ok');

 /* ---------- 4) ไฟล์ผิดรูปต้องฟ้อง ---------- */
 const mk=(lotRows,clrRows,names)=>{
   const w=XLSX.utils.book_new();
   XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(lotRows),(names||{}).l||'ลอตตัดบิล');
   if(clrRows)XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(clrRows),(names||{}).c||'การเคลียร์');
   return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
 };
 const HL=head.slice(0,12),HC=Cs[0].map(x=>String(x).trim());
 const bad=async b64=>await ev(a=>{
   const before=JSON.stringify(CSTOCK);
   try{parseCStock('x.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)));return {err:'',same:JSON.stringify(CSTOCK)===before};}
   catch(e){return {err:String(e.message||e),same:JSON.stringify(CSTOCK)===before};}
 },{b64});
 const e1=await bad(mk([['อะไรก็ไม่รู้']],null,{l:'ชีตมั่ว'}));
 t('ไฟล์ที่ไม่มีชีต "ลอตตัดบิล" → ฟ้องชัดและไม่เก็บอะไรเลย',
   /ไม่พบชีต/.test(e1.err)&&e1.same,e1.err);
 const e2=await bad(mk([['รหัสลอต','ชื่อสินค้า'],['ST-09','ของ']],null));
 t('หัวตารางไม่ครบ → ฟ้องว่าต้องมีช่องอะไรบ้าง',
   /ไม่มีหัวตาราง/.test(e2.err)&&e2.same,e2.err);
 const e3=await bad(mk([HL,['ST-01','2026-10-01','','','','ของ A',5,0,0,0,'',''],
                           ['ST-01','2026-10-02','','','','ของ B',3,0,0,0,'','']],[HC]));
 t('รหัสลอตซ้ำกันในไฟล์ → ฟ้อง ไม่ใช่ทับกันเงียบๆ',/ซ้ำกันในไฟล์/.test(e3.err)&&e3.same,e3.err);
 const e4=await bad(mk([HL,['ST-01','2026-10-01','','','','ของ A',5,0,0,0,'','']],
                       [HC,['ST-99','2026-10-05','ใครไม่รู้',2,0,'']]));
 t('🛟 แถวเคลียร์อ้างลอตที่ไม่มี → ฟ้อง ไม่ใช่ทิ้งเงียบ (ไม่งั้นคงเหลือจะสูงกว่าจริง)',
   /อ้างถึงรหัสลอตที่ไม่มี/.test(e4.err)&&/ST-99/.test(e4.err)&&e4.same,e4.err);
 const e5=await bad(mk([HL,['','2026-10-01','','','','ของไม่มีรหัส',5,0,0,0,'','']],[HC]));
 t('แถวที่กรอกสินค้าแต่ลืมใส่รหัสลอต → ฟ้องพร้อมบอกเลขแถว',
   /ไม่มีรหัสลอต/.test(e5.err)&&e5.same,e5.err);
 const e6=await bad(mk([HL],[HC]));
 t('ไฟล์เปล่า (มีแต่หัวตาราง) → ฟ้องว่ายังไม่ได้กรอก',/ไม่พบข้อมูลลอต/.test(e6.err)&&e6.same,e6.err);

 /* ---------- 5) 🛟 อัพไฟล์ไม่ครบ ต้องไม่ลบลอตเดิม ---------- */
 const partial=mk([HL,['ST-02','2026-10-27','พี่แอ๊ะ','Stock กลาง','','โอโม ซอฟท์ ทัช',11,0,6549.84,132,'209611','']],
                  [HC,['ST-02','2026-10-30','ร้านเจ๊หมู',3,0,'']]);
 const keepR=await ev(a=>{
   parseCStock('รอบใหม่.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)));
   return {n:Object.keys(CSTOCK.lots).length,
     st01:!!CSTOCK.lots['ST-01'],st04:!!CSTOCK.lots['ST-04'],
     st02left:cstLeft(CSTOCK.lots['ST-02']),log:window.__log.join('\n')};
 },{b64:partial});
 t('🛟 อัพไฟล์ที่มีลอตเดียว → ลอตเดิมอีก 4 ลอตยังอยู่ครบ',
   keepR.n===5&&keepR.st01&&keepR.st04,keepR.n+' ลอต');
 t('...ลอตที่อยู่ในไฟล์รับการเคลียร์ใหม่ (11−3 = 8)',keepR.st02left===8,keepR.st02left);
 t('...และบันทึกการอัพบอกชัดว่าลอตเดิมยังถูกเก็บไว้',/ยังเก็บไว้ครบ 4 ลอต/.test(keepR.log),
   (keepR.log.match(/.*ยังเก็บไว้.*/)||[''])[0].replace(/<[^>]*>/g,''));

 /* ---------- 6) หน้าจอรายการค้าง — ก้อนใหญ่ทีละใบ กดเข้าไปดูรายการ ----------
    เจ้าของสั่ง 5 พ.ย. 69 ให้รวมเป็นก้อน ไม่ใช่ลอยเป็นแถวยาว ๆ
    ลอตชุดนี้มาจากไฟล์ Excel (ไม่มีเลขใบ) จึงรวมอยู่ในก้อน "ลอตเก่า" ก้อนเดียว */
 await ev(a=>{CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};
   (a.LOTS||[]).forEach(l=>{CSTOCK.lots[l.id]=JSON.parse(JSON.stringify(l));CSTOCK.lots[l.id].up=1000;});
   CST.only='open';CST.q='';CST.open={};CST.sec='list';_switchTab('cstock');renderCStock();},{LOTS});
 const ui=await ev(()=>({
   cards:[...document.querySelectorAll('#cstCards .card')].map(c=>c.innerText.replace(/\s+/g,' ')),
   grps:[...document.querySelectorAll('#cstBody .cst-grp')].map(x=>x.innerText.replace(/\s+/g,' ')),
   rows:document.querySelectorAll('#cstBody .cst-rt tbody tr').length,
   body:document.getElementById('cstBody').innerText.replace(/\s+/g,' ')}));
 t('หน้าจอรวมเป็นก้อน ไม่ใช่รายการลอยยาว ๆ',ui.grps.length===1&&/ลอตเก่า/.test(ui.grps[0]),
   ui.grps.length+' ก้อน');
 t('...ก้อนบอกจำนวนรายการ ยอดลังรวม และค้างเท่าไหร่',
   /5 รายการ/.test(ui.grps[0])&&/ค้าง 55 \/ 174 ลัง/.test(ui.grps[0])&&/ส่งออกแล้ว 1\/5/.test(ui.grps[0]),
   ui.grps[0].slice(0,110));
 t('...ยังไม่กดเข้าไป จะยังไม่เห็นรายการข้างใน',ui.rows===0,ui.rows+' แถว');
 t('การ์ดสรุปบอกจำนวนลอตที่ยังค้าง',/ยังค้างอยู่ 4/.test(ui.cards.join(' ')),ui.cards[0]);
 t('...และบอกยอดลังที่ยังค้างรวม (10+11+30+4 = 55)',/55/.test(ui.cards[1]),ui.cards[1]);
 t('...และนับลอตที่เคลียร์หมดแล้วแยกไว้',/เคลียร์หมดแล้ว 1/.test(ui.cards.join(' ')),ui.cards[4]);
 const det=await ev(()=>{cstGrpTog('');
   const el=document.querySelector('#cstBody .cst-grp');
   const rows=[...el.querySelectorAll('.cst-rt tbody tr')].map(r=>r.innerText.replace(/\s+/g,' '));
   return {n:rows.length,rows:rows,st04:rows.find(x=>/โอโมน้ำ/.test(x))||'',
     boxes:el.querySelectorAll('.cst-rt tbody input[type=checkbox]').length,
     head:el.querySelectorAll('.cst-rt thead input[type=checkbox]').length};});
 t('กดที่ก้อนแล้วกางเห็นรายการข้างใน (ยังค้าง 4 รายการ)',det.n===4,det.n+' แถว');
 t('...ทุกแถวมีช่องติ๊ก และหัวตารางมีช่อง "เลือกทั้งใบ"',
   det.boxes===4&&det.head===1,det.boxes+' แถว + หัวตาราง '+det.head);
 /* ตั้งแต่ 10 พ.ย. 69 รายละเอียด "ส่งไปที่ไหน" ถูกซ่อนไว้หลังปุ่ม (เจ้าของบอกว่าลายตา)
    แถวจึงต้องบอกแค่สถานะ + ปุ่มกางดู ส่วนชื่อผู้รับอยู่ในกล่องที่กางออกมา */
 t('...แถวที่ส่งไปแล้วบางส่วน มีปุ่มกางดูว่าส่งไปที่ไหนบ้าง (ไม่เอามาโชว์ในแถว)',
   /เคลียร์ไปบางส่วน/.test(det.st04)&&/ดูรายละเอียด \(2\)/.test(det.st04)&&
   !/คุณกราณรุ้ง/.test(det.st04),det.st04.slice(0,120));
 const det2=await ev(()=>{const id=Object.keys(CSTOCK.lots).find(k=>/โอโมน้ำ/.test(CSTOCK.lots[k].nm||''));
   cstRowTog(id);const d=document.querySelector('#cstBody .cst-rt tr.det');
   const tx=d?d.textContent.replace(/\s+/g,' '):'';cstRowTog(id);return tx;});
 t('...กางแล้วเห็นชื่อผู้รับครบทุกครั้งที่ส่ง',
   /คุณกราณรุ้ง/.test(det2)&&/ลัดดาวัล/.test(det2),det2.slice(0,100));
 t('...แถวที่ยังไม่ได้ส่ง บอกตรง ๆ ว่ายังไม่ได้บันทึกว่าส่งไปไหน',
   det.rows.some(x=>/รอจัดส่ง/.test(x)&&/ยังไม่ได้บันทึกว่าส่งไปไหน/.test(x)),'ok');
 const filt=await ev(()=>{const o={};
   ['all','done','old','open'].forEach(k=>{cstSetOnly(k);
     o[k]=document.querySelectorAll('#cstBody .cst-rt tbody tr').length;
     o[k+'_on']=(document.querySelector('#cstOnly button.on')||{}).dataset.o;});
   cstSetOnly('open');CST.q='คนอร์';renderCStock();
   o.q=document.querySelectorAll('#cstBody .cst-rt tbody tr').length;CST.q='';renderCStock();return o;});
 t('ปุ่มกรอง ทั้งหมด / เคลียร์หมดแล้ว / ยังค้าง ทำงานถูก',
   filt.all===5&&filt.done===1&&filt.open===4,JSON.stringify(filt));
 t('...และปุ่มที่ไฮไลต์ขยับตามที่กดจริง',
   filt.all_on==='all'&&filt.done_on==='done'&&filt.open_on==='open',
   [filt.all_on,filt.done_on,filt.old_on,filt.open_on].join(' → '));
 t('ค้นหาด้วยชื่อสินค้าได้',filt.q===1,filt.q);

 /* ---------- 6ข) 🔑 "ใบ" กับ "รายการสินค้า" เป็นคนละหน่วย ต้องบอกให้ชัดทั้งคู่ ----------
    เจ้าของถามเอง 25 พ.ย. 69 ว่าทำไมเลขหน้านี้ไม่ตรงกับหน้า 📦 ออเดอร์พิเศษ
    คำตอบคือหน้านี้เคยนับ "บรรทัดสินค้าที่ยังค้าง" แต่เรียกว่า "รายการ"
    ส่วนออเดอร์พิเศษนับ "ใบ" — ไม่ใช่ข้อมูลหาย แต่คำมันชนกัน */
 const cnt=await ev(()=>{
   CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};
   const mk=(sid,d,rows)=>{CSTOCK.slips[sid]={d:d,own:'แอดมิน',up:1000};
     rows.forEach((cs,i)=>{const id=sid+'-'+i;
       CSTOCK.lots[id]={id:id,sl:sid,d:d,code:'9000000'+i,nm:'สินค้า '+i,cs:cs.cs,
         clr:cs.clr?[{d:d,cs:cs.cs,to:'ร้านทดสอบ'}]:[],up:1000};});};
   /* ใบ A: 2 รายการ ยังค้างทั้งคู่ · ใบ B: 3 รายการ ค้าง 1 · ใบ C: 2 รายการ เคลียร์หมด */
   mk('B20261119-01','2026-11-19',[{cs:10},{cs:20}]);
   mk('B20261112-01','2026-11-12',[{cs:5},{cs:6,clr:1},{cs:7,clr:1}]);
   mk('B20261102-01','2026-11-02',[{cs:8,clr:1},{cs:9,clr:1}]);
   CST.only='open';CST.q='';CST.open={};CST.sec='list';renderCStock();
   const head=()=>document.querySelector('#cstBody h3').textContent.replace(/\s+/g,' ');
   const body=()=>document.getElementById('cstBody').innerText.replace(/\s+/g,' ');
   const o={open:head(),openNote:body(),
     grps:document.querySelectorAll('#cstBody .cst-grp').length};
   cstSetOnly('all');
   o.all=head();o.allGrps=document.querySelectorAll('#cstBody .cst-grp').length;
   o.allNote=body();
   /* หน้าออเดอร์พิเศษนับใบของเดือนนั้น — ต้องได้ 3 ใบ ตรงกับตัวกรอง "ทั้งหมด" ของหน้านี้ */
   SP.yr='2026';
   const m=spMonths('2026').filter(x=>x.ym==='2026-11')[0];
   o.spSlips=m?m.slips:-1;
   cstSetOnly('open');return o;});
 t('🔑 ตัวกรอง "ยังค้าง" โชว์ 2 ใบ · 3 รายการสินค้า และบอกทั้งสองเลข',
   /🧾 2 ใบตัดบิล/.test(cnt.open)&&/📦 3 รายการสินค้า/.test(cnt.open),cnt.open);
 t('...และบอกว่าซ่อนอีก 1 ใบ (เคลียร์หมดแล้ว) ไม่ใช่หายไปเฉย ๆ',
   /ซ่อนอยู่อีก 1 ใบ/.test(cnt.openNote),cnt.openNote.slice(0,150));
 t('...พร้อมอธิบายว่าทำไมไม่เท่ากับหน้าออเดอร์พิเศษ',
   /ออเดอร์พิเศษ/.test(cnt.openNote)&&/ไม่เท่ากันเป็นปกติ/.test(cnt.openNote));
 t('🔑 กด "ทั้งหมด" แล้วได้ 3 ใบ · 7 รายการสินค้า',
   /🧾 3 ใบตัดบิล/.test(cnt.all)&&/📦 7 รายการสินค้า/.test(cnt.all),cnt.all);
 t('...และไม่มีคำว่าซ่อนอีกต่อไป',!/ซ่อนอยู่อีก/.test(cnt.allNote));
 t('🔑 จำนวนใบของหน้านี้ (ทั้งหมด) ต้องตรงกับที่หน้าออเดอร์พิเศษนับได้',
   cnt.spSlips===3&&cnt.allGrps===3,'สต็อคกลาง '+cnt.allGrps+' ใบ · ออเดอร์พิเศษ '+cnt.spSlips+' ใบ');

 /* กลับไปใช้ลอตชุดเดิมให้เทสข้อถัดไปทำงานต่อได้ */
 await ev(a=>{CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};
   (a.LOTS||[]).forEach(l=>{CSTOCK.lots[l.id]=JSON.parse(JSON.stringify(l));CSTOCK.lots[l.id].up=1000;});
   CST.only='open';CST.q='';CST.open={};renderCStock();},{LOTS});

 /* ---------- 6ค) 📦 สรุปสต็อคกลาง "รายสินค้า" (เจ้าของสั่ง 27 พ.ย. 69) ----------
    *"ให้สรุปออกมาเป็นสต็อคกลาง … ให้เวลาสั่งของแล้วเลื่อนไปดูสต็อคกลางที่ตัดบิลไว้แต่ยัง
      ไม่ส่งของ มีจำนวนทั้งหมดเท่าไหร่ สรุปมูลค่าออกมาเป็นเท่าไหร่"*
    หน้าเดิมเรียงตาม "ใบ" · หน้านี้ม้วนรวมเป็น "รหัสสินค้า" ข้ามทุกใบ */
 const sum=await ev(()=>{
   const s0=window.__sync,p0=window.__posts.length;
   cstSetSec('sum');CST.only='open';CST.q='';renderCStock();
   const box=document.getElementById('cstSum');
   const rows=[...box.querySelectorAll('.cst-sum tbody tr')].map(tr=>
     [...tr.children].map(td=>td.textContent.trim().replace(/\s+/g,' ')));
   const by={};cstSumRows().forEach(r=>{by[r.code]={cs:r.cs,out:r.out,left:r.left};});
   const o={rows:rows,by:by,
     foot:[...box.querySelectorAll('.cst-sum tfoot td')].map(x=>x.textContent.trim()),
     txt:box.textContent.replace(/\s+/g,' '),
     cardsHidden:document.getElementById('cstCards').style.display==='none',
     listHidden:document.getElementById('cstBody').classList.contains('hidden'),
     sync:window.__sync-s0,posts:window.__posts.length-p0};
   /* กรองด้วยคำค้น */
   CST.q='โอโม';renderCStock();
   o.qRows=document.querySelectorAll('#cstSum .cst-sum tbody tr').length;
   CST.q='';
   /* เปลี่ยนเป็น "ทั้งหมด" ต้องเห็นรหัสที่เคลียร์หมดแล้วด้วย */
   cstSetOnly('all');renderCStock();
   o.allRows=document.querySelectorAll('#cstSum .cst-sum tbody tr').length;
   cstSetOnly('open');cstSetSec('list');renderCStock();
   return o;});
 t('📦 หน้าสต็อคกลางมีหน้า "สรุปรายสินค้า" และเป็นหน้าแรกที่เปิดเจอ',
   sum.rows.length>0&&/สรุปสต็อคกลาง/.test(sum.txt)&&sum.listHidden,
   sum.rows.length+' รหัส');
 t('📦 คงค้าง = ตัดบิลไว้ − ส่งออกแล้ว ม้วนรวมข้ามทุกใบต่อรหัส',
   Object.keys(sum.by).every(c=>Math.abs(sum.by[c].cs-sum.by[c].out-sum.by[c].left)<0.011),
   JSON.stringify(sum.by).slice(0,200));
 t('📦 มีแถวรวมท้ายตาราง บอกทั้งจำนวนและมูลค่า',
   /รวม/.test(sum.foot[0]||'')&&sum.foot.length>=6&&/฿/.test(sum.foot[4]||''),
   sum.foot.join(' | '));
 t('🛟 ลอตเก่าที่ไม่มีรหัสสินค้า ต้องไม่หายไปจากสรุป (จัดกลุ่มด้วยชื่อแทน)',
   sum.rows.some(r=>/ไม่มีรหัส/.test(r[0])),sum.rows.map(r=>r[0]).join(' , '));
 t('📦 ค้นหาแล้วกรองรหัสให้',sum.qRows>0&&sum.qRows<sum.rows.length,
   sum.qRows+' จาก '+sum.rows.length);
 t('📦 เลือก "ทั้งหมด" เห็นรหัสที่เคลียร์หมดแล้วด้วย',sum.allRows>=sum.rows.length,
   sum.allRows+' ≥ '+sum.rows.length);
 t('🔑 ไม่โชว์การ์ดซ้ำสองชุดคนละหน่วย (ลอต vs รหัสสินค้า)',sum.cardsHidden,'ok');
 t('🛟 หน้าสรุปอ่านอย่างเดียว ไม่สั่งบันทึกอะไรเลย',
   sum.sync===0&&sum.posts===0,'sync +'+sum.sync+' · posts +'+sum.posts);

 /* ---------- 7) 🛟 อ่านอย่างเดียว ---------- */
 const syncBase=await ev(()=>window.__sync);   /* การอัพไฟล์ก่อนหน้านี้สั่ง sync ไปแล้วตามปกติ */
 const before=await ev(new Function('return '+BLOBS));
 const csBefore=await ev(()=>JSON.stringify(CSTOCK));
 await ev(()=>{
   ['all','done','old','open'].forEach(cstSetOnly);
   cstGrpTog('');Object.keys(CSTOCK.lots).forEach(k=>{cstLeft(CSTOCK.lots[k]);cstAge(CSTOCK.lots[k]);});
   cstGrpTog('');cstGrpTog('');
   CST.q='โอโม';renderCStock();CST.q='';renderCStock();
 });
 const after=await ev(new Function('return '+BLOBS));
 const csAfter=await ev(()=>JSON.stringify(CSTOCK));
 let moved='';
 if(after!==before){const x=JSON.parse(before),y=JSON.parse(after);
   moved=Object.keys(x).filter(k=>JSON.stringify(x[k])!==JSON.stringify(y[k])).join(', ');}
 t('🛟 กดดู/กรอง/กางทุกแถวแล้ว ข้อมูลทุกก้อนเหมือนเดิมเป๊ะทุกไบต์',after===before,moved||'(ไม่มี)');
 t('🛟 ...และสต็อคกลางเองก็ไม่ขยับ',csAfter===csBefore,'ok');
 t('🛟 การดูไม่สั่งบันทึกขึ้นเซิร์ฟเวอร์เพิ่มเลยสักครั้ง',
   await ev(a=>window.__sync===a.base&&window.__posts.length===0,{base:syncBase}),
   await ev(a=>'sync '+a.base+' → '+window.__sync,{base:syncBase}));
 t('🛟 สถานะกาง/กรองอยู่บน CST (ไม่ถูก sync) ไม่ได้อยู่ใน CSTOCK',
   await ev(()=>typeof CST==='object'&&!('q' in CSTOCK)&&!('only' in CSTOCK)),'ok');

 /* ---------- 8) ลบลอตที่คีย์ผิด ---------- */
 const del=await ev(()=>{const n0=Object.keys(CSTOCK.lots).length,s0=window.__sync;
   cstDel('ST-05');
   return {n0:n0,n1:Object.keys(CSTOCK.lots).length,tomb:!!CSTOCK.del['ST-05'],d:window.__sync-s0};});
 t('ลบลอตที่คีย์ผิดได้ และทิ้ง tombstone ไว้กันแท็บเก่าปลุกกลับ',
   del.n1===del.n0-1&&del.tomb,JSON.stringify(del));
 t('...การลบถึงจะสั่งบันทึกขึ้นเซิร์ฟเวอร์ (ต่างจากการแค่กดดู)',del.d===1,'sync +'+del.d);

 /* ---------- 9) ปุ่มอัพโหลด: ปุ่มเดียวทั้งเว็บ + เลือกหมวดเองได้ ----------
    31 ต.ค. 69 เจ้าของเจอเอง: กดอัพโหลดในแท็บสต็อคกลาง แล้วเด้งช่อง "ยอดขายรายวัน" มาแทน
    เพราะ openUpload แมปแท็บไม่ครบแล้วมี ||"sales" รับท้ายไว้ → แท็บใหม่ตกไปเป็นยอดขายเงียบ ๆ
    25 พ.ย. 69 เจ้าของสั่งรวมเป็นปุ่มเดียวทุกหน้า: *"สามารถอัพได้ของทุกไฟล์ได้เลย ไม่ต้องไป
    เปิดแทบนั้นๆ โดยปรับให้มันกดเลือกแต่ละหมวดได้เลย"* → ค่าเริ่มต้นยังเป็นหมวดของแท็บที่เปิดอยู่
    (ของเดิมไม่ช้าลง) แต่สลับไปหมวดไหนก็ได้ในกล่องเลย */
 const up=await ev(()=>{_switchTab('cstock');openUpload();
   /* ⚠️ แถว "📦 อัพรวมทีเดียว" (.up-all) โชว์ทุกหมวดโดยตั้งใจ ไม่นับในชุดนี้ —
      ชุดนี้ถามว่า "ช่องอัพรายหมวด" กรองถูกไหม */
   const V=()=>[...document.querySelectorAll('#modal .up-row')]
     .filter(r=>r.style.display!=='none'&&!r.classList.contains('up-all'));
   const o={title:document.getElementById('upTitle').textContent,
     sub:document.getElementById('upSub').textContent,
     vis:V().map(r=>r.dataset.group),
     /* บางหมวด (ราคา · PJP · DCODE) มีหลายช่องอัพอยู่ใน .up-row เดียวกัน ต้องอ่านทุก label */
     labels:V().map(r=>[...r.querySelectorAll('label b')].map(x=>x.textContent).join(' + ')),
     open:!document.getElementById('modal').classList.contains('hidden'),
     cats:[...document.querySelectorAll('#upCats .up-cat')].map(b=>b.textContent.trim()),
     onCat:[...document.querySelectorAll('#upCats .up-cat.on')].map(b=>b.textContent.trim()).join(''),
     here:[...document.querySelectorAll('#upCats .up-cat')].filter(b=>/หน้านี้/.test(b.textContent))
       .map(b=>b.textContent.replace(/\s+/g,' ').trim())};
   /* 🔑 สลับไปหมวดราคาได้ทั้งที่ยังอยู่แท็บสต็อคกลาง */
   upSetCat('price');
   o.priceVis=V().map(r=>r.dataset.group);
   o.priceLabels=V().map(r=>[...r.querySelectorAll('label b')].map(x=>x.textContent).join(' + '));
   /* 🔑 และดูทุกหมวดพร้อมกันได้ */
   upSetCat('');
   o.allVis=[...new Set(V().map(r=>r.dataset.group))];
   o.allLabels=V().map(r=>[...r.querySelectorAll('label b')].map(x=>x.textContent).join(' + '));
   o.allTitle=document.getElementById('upTitle').textContent;
   upSetCat('pjp');
   o.pjpLabels=V().map(r=>[...r.querySelectorAll('label b')].map(x=>x.textContent).join(' + '));
   o.inputsKept=['fileStore','fileEB','fileCStock','filePjpPlan'].every(id=>!!document.getElementById(id));
   closeUpload();return o;});
 t('🔧 กดอัพโหลดในแท็บสต็อคกลาง → เริ่มที่หมวดสต็อคกลาง ไม่ใช่ยอดขาย',
   up.vis.length>0&&up.vis.every(g=>g==='cstock'),up.vis.join(',')||'(ไม่มี)');
 /* 25 พ.ย. 69 ฟอร์ม Excel แบบเดิมถูกเอาออก เหลือช่องเดียวคือไฟล์ร้านที่ตัดบิลเข้า */
 t('...เห็นช่องอัพของสต็อคกลาง: ไฟล์ร้านที่ตัดบิลเข้า',
   up.labels.length===1&&/ร้านที่ตัดบิลเข้า/.test(up.labels[0]),up.labels.join(' | '));
 t('...และหัวกล่องบอกว่าเป็นไฟล์สต็อคกลาง',/สต็อคกลาง/.test(up.title),up.title);
 t('...บรรทัดรองไม่บอกว่ามาจาก Unilever (ไฟล์นี้แอดมินถือเอง)',
   !/Unilever/.test(up.sub)&&/ใบตัดบิล/.test(up.sub),up.sub);
 t('...ไม่มีช่อง "ยอดขายรายวัน" โผล่มาให้อัพผิดช่อง',
   !up.labels.some(x=>/ยอดขายรายวัน/.test(x)),up.labels.join(' | '));
 t('🔑 มีแถบหมวดให้กดเลือก ครบทุกหมวดที่ยังใช้อยู่ + ปุ่ม "ทุกหมวด"',
   up.cats.length>=12&&/ทุกหมวด/.test(up.cats[0])&&up.cats.some(x=>/ราคา/.test(x)),up.cats.join(' | '));
 /* 25 พ.ย. 69 เจ้าของสั่งเอาช่องที่เลิกใช้ออก — แต่ข้อมูลและตัวอ่านต้องยังอยู่ */
 t('🔑 ช่องอัพที่เลิกใช้แล้วไม่โผล่ให้กดอีก (ยอดรายร้าน · แข่งขันเปิด eB2B · ฟอร์ม Excel สต็อคกลาง)',
   up.allLabels.join('|').indexOf('ยอดรายร้าน')<0&&up.allLabels.join('|').indexOf('แข่งขันเปิด eB2B')<0&&
   up.allLabels.join('|').indexOf('ฟอร์ม Excel')<0,up.allLabels.join(' | ').slice(0,150));
 t('🛟 ...แต่ช่องกรอกไฟล์ยังอยู่ในหน้า (ตัวอ่านยังผูก event ไว้ ข้อมูลเดิมไม่หาย)',
   up.inputsKept,'fileStore/fileEB/fileCStock/filePjpPlan');
 t('🔑 PJP เหลือช่องเดียว — dcode รวมร้านค้ากับแผนเป็นไฟล์เดียวแล้ว',
   up.pjpLabels.length===1&&/ไฟล์เดียวจบ/.test(up.pjpLabels[0]),up.pjpLabels.join(' | '));
 t('...หมวดของแท็บที่เปิดอยู่ถูกเลือกไว้ให้ และติดป้าย "หน้านี้"',
   /สต็อคกลาง/.test(up.onCat)&&up.here.length===1&&/สต็อคกลาง/.test(up.here[0]),
   up.onCat+' · ป้าย: '+up.here.join(','));
 t('🔑 สลับไปหมวดราคาได้เลย ทั้งที่ยังอยู่แท็บสต็อคกลาง (ไม่ต้องไปเปิดแท็บราคาก่อน)',
   up.priceVis.length>0&&up.priceVis.every(g=>g==='price')&&
   up.priceLabels.some(x=>/หัวเสือ/.test(x))&&up.priceLabels.some(x=>/BUM/.test(x)),
   up.priceLabels.join(' | '));
 t('🔑 กด "ทุกหมวด" แล้วเห็นช่องอัพของทุกหมวดพร้อมกัน',
   up.allVis.length>=11&&/อัพโหลดไฟล์/.test(up.allTitle),up.allVis.join(','));
 /* กันพลาดแบบเดิมอีก: ทุกแท็บที่แมปหมวดไว้ ต้องเปิดมาตรงหมวดของตัวเอง ไม่ใช่หมวดมั่ว */
 const cover=await ev(()=>{
   const groups=[...new Set([...document.querySelectorAll('#modal .up-row:not(.up-all)')].map(r=>r.dataset.group))];
   const bad=[],wrong=[];
   TAB_GROUPS.forEach(G=>G.tabs.forEach(tb=>{
     _switchTab(tb.t);
     openUpload();
     const vis=[...document.querySelectorAll('#modal .up-row:not(.up-all)')]
       .filter(r=>r.style.display!=='none');
     const gs=[...new Set(vis.map(r=>r.dataset.group))];
     closeUpload();
     if(!vis.length){bad.push(tb.t+':ไม่เห็นช่องอะไรเลย');return;}
     const want=UP_TAB[tb.t];
     if(want&&(gs.length!==1||gs[0]!==want))wrong.push(tb.t+':เปิดมาเป็น '+gs.join(','));
   }));
   return {groups:groups,bad:bad,wrong:wrong};});
 t('🛟 ทุกแท็บกดอัพโหลดแล้วต้องเห็นช่องอัพเสมอ ไม่มีหน้าไหนเปิดมาโล่ง',
   cover.bad.length===0,cover.bad.join(' · ')||'ok');
 t('🛟 ...และแท็บที่แมปหมวดไว้ ต้องเปิดมาตรงหมวดของตัวเอง ไม่ใช่หมวดมั่ว',
   cover.wrong.length===0,cover.wrong.join(' · ')||'ok');
 /* 🔑 ปุ่มเดียวทั้งเว็บ อยู่บนหัว ไม่ใช่กระจายอยู่ในแต่ละหน้า */
 const btn=await ev(()=>{
   const inPages=[];
   TAB_GROUPS.forEach(G=>G.tabs.forEach(tb=>{
     const v=document.getElementById(tb.t+'View');
     if(v&&[...v.querySelectorAll('button')].some(b=>/อัพโหลดไฟล์/.test(b.textContent)))inPages.push(tb.t);
   }));
   const hd=document.getElementById('upBtn');
   /* ตอนล็อกอิน โค้ดจะเปิด .admin-upload ให้ผู้จัดการทั้งหมด — จำลองขั้นนั้นแล้ววัดว่าปุ่มโผล่จริง
      (เทสต์ชุดนี้เซ็ต S.user ตรง ๆ ไม่ได้เดินผ่านหน้าล็อกอิน) */
   document.querySelectorAll('.admin-upload').forEach(e=>e.style.display='');
   const shown=hd?getComputedStyle(hd).display!=='none':false;
   const inHeader=!!(hd&&hd.closest('header'));
   return {inPages:inPages,hdr:!!hd,hdrTxt:hd?hd.textContent.trim():'',
     hdrShown:shown,inHeader:inHeader,
     adminOnly:hd?hd.classList.contains('admin-upload'):false};});
 t('🔑 ปุ่มอัพโหลดอยู่บนหัวเว็บ เห็นได้ทุกหน้า',
   btn.hdr&&btn.inHeader&&/อัพโหลดไฟล์/.test(btn.hdrTxt)&&btn.hdrShown,
   btn.hdrTxt+' · ในหัวเว็บ='+btn.inHeader+' · โผล่='+btn.hdrShown);
 t('🔑 ...และไม่มีปุ่มอัพโหลดซ้ำซ้อนค้างอยู่ในหน้าไหนอีก',
   btn.inPages.length===0,btn.inPages.join(',')||'ok');
 t('🛟 ...ยังเป็นปุ่มของผู้จัดการ/แอดมินเท่านั้น (คลาส admin-upload)',btn.adminOnly);

 /* ==========================================================================
  * 10) 🧾 ใบตัดบิล — กรอกในเว็บ แทนการโหลด/กรอก/อัพ Excel
  *     เจ้าของสั่ง 4 พ.ย. 69: *"ต่อจากนี้ไม่ต้องทำผ่าน excel แล้ว ให้ทำผ่านเวปไปเลย
  *     โดยแอดมิน 1 คนจะเป็นคนลงข้อมูลไว้"* พร้อมรายการช่องที่ต้องกรอก
  * ======================================================================== */
 await ev(a=>{
   CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};
   MASTER={items:{"65660382":"โอโม ซอฟท์ ทัช FO20 36X250ก","64829046":"โอโมน้ำ พิงค์ ฟลอรัล 12X3X120มล",
     "65288800":"ซันไลต์ยูซุ 12x3x300ML (P36)"}};
   /* ร้านค้ามาจากไฟล์ insight (วิเคราะห์เชิงลึก) ตามที่เจ้าของระบุที่มาเอง */
   STOREPROD={months:['2026-10'],cat:{},data:{},stores:{
     "4862412":{n:"ประภัสสร",l:"CT11"},"4862371":{n:"เฟรนด์ลี่มาร์ท",l:"CT12"},
     "5196282":{n:"ร้าน เอ มาร์ท",l:"CT22"}}};
   DATA.lines={};DATA.focus_order=[];
   CST.q='';CST.only='open';CST.open={};CST.sec='list';CST.f=null;CST.sopen={};CST._auto=1;
   try{localStorage.removeItem(cstDraftKey());}catch(e){}
   _switchTab('cstock');
 },{});
 const f0=await ev(()=>{cstNew();const f=CST.f;
   return {sec:CST.sec,rows:f.rows.length,d:f.d,own:f.own,today:todayISO(),
     lines:cstLines().join(','),owners:cstOwners()[0],
     form:!!document.querySelector('#cstBill .cst-form'),
     hasDate:!!document.getElementById('cstFD'),
     billShown:!document.getElementById('cstBill').classList.contains('hidden'),
     listHidden:document.getElementById('cstBody').classList.contains('hidden')};});
 t('กด ➕ ตัดบิลใหม่ → เปิดฟอร์มในเว็บ (ไม่ต้องโหลด Excel)',
   f0.sec==='bill'&&f0.form&&f0.billShown&&f0.listHidden,JSON.stringify({sec:f0.sec,form:f0.form}));
 t('...เริ่มด้วยวันที่ตัดบิล = วันนี้ และผู้รับผิดชอบตั้งต้น Supervisor',
   f0.d===f0.today&&f0.own==='Supervisor'&&f0.owners==='Supervisor',f0.d+' / '+f0.own);
 t('...สายวิ่งให้เลือกครบ CT11-CT22 และ KA97-KA99 ตามที่เจ้าของเขียนไว้',
   f0.lines==='CT11,CT12,CT13,CT14,CT15,CT16,CT17,CT19,CT22,KA97,KA98,KA99',f0.lines);
 /* ช่องที่เจ้าของสั่งให้มี ต้องมีครบจริงในหน้าจอ */
 const fields=await ev(()=>{
   const th=[...document.querySelectorAll('#cstBill .cst-ft th')].map(x=>x.textContent.trim());
   const lb=[...document.querySelectorAll('#cstBill .cst-nb label')].map(x=>x.textContent.trim());
   return {th:th.join(' | '),lb:lb.join(' | ')};});
 t('ตารางมีช่องครบตามที่สั่ง: รหัสสินค้า · ชื่อสินค้า · ลัง · ชิ้น · สายวิ่ง · ผู้รับผิดชอบ',
   /รหัสสินค้า/.test(fields.th)&&/ชื่อสินค้า/.test(fields.th)&&/ลัง/.test(fields.th)&&
   /ชิ้น/.test(fields.th)&&/สายวิ่ง/.test(fields.th)&&/ผู้รับผิดชอบ/.test(fields.th),fields.th);
 t('...และด้านล่างมี Note ถึงคลัง + Note ที่ไปของสินค้า',
   /Note ถึงคลัง/.test(fields.lb)&&/Note ที่ไปของสินค้า/.test(fields.lb),fields.lb);
 /* 🔑 รหัส ⇄ ชื่อ ผูกกับ master data ทั้งสองทาง */
 const link=await ev(async()=>{
   cstRowCode(0,'65660382');
   const byCode={nm:CST.f.rows[0].nm,input:document.getElementById('cstNm0').value,
     mark:document.getElementById('cstLk0').innerHTML};
   cstRowCode(0,'99999999');
   const badMark=document.getElementById('cstLk0').innerHTML;
   /* ใส่ชื่อแล้วรหัสต้องขึ้นเอง */
   CST.f.rows[0].code='';CST.f.rows[0].nm='';
   document.getElementById('cstCd0').value='';document.getElementById('cstNm0').value='';
   cstRowNm(0,'พิงค์ ฟลอรัล');
   await new Promise(r=>setTimeout(r,320));
   return {byCode:byCode,badMark:badMark,
     byName:{code:CST.f.rows[0].code,input:document.getElementById('cstCd0').value},
     sug:[...document.querySelectorAll('#cstSug0 .cst-sg')].map(x=>x.textContent.replace(/\s+/g,' ')).join(' / ')};});
 t('🔑 ใส่รหัสสินค้า → ชื่อขึ้นเองจาก master data',
   link.byCode.nm==='โอโม ซอฟท์ ทัช FO20 36X250ก'&&link.byCode.input===link.byCode.nm&&
   /master/.test(link.byCode.mark),link.byCode.nm);
 t('...รหัสที่ไม่มีใน master ต้องบอกให้รู้ ไม่ใช่เงียบ',/ไม่มีรหัสนี้/.test(link.badMark),link.badMark);
 t('🔑 ใส่ชื่อสินค้า → รหัสขึ้นเองเมื่อตรงตัวเดียว',
   link.byName.code==='64829046'&&link.byName.input==='64829046',JSON.stringify(link.byName));
 t('...และมีรายการให้กดเลือกจาก master data',/พิงค์ ฟลอรัล/.test(link.sug),link.sug.slice(0,80));
 /* กระจายทุกสาย — ไฟล์สรุปตัวกระจายของเจ้าของตัดสินค้าตัวเดียวเข้าสาย 11-22 จำนวนเท่ากัน */
 const spread=await ev(()=>{
   CST.f.rows=[];CST.f.seq=0;cstRowAdd();
   cstRowCode(0,'65660382');CST.f.rows[0].cs=8;CST.f.rows[0].pc=0;
   cstRowSpread(0);
   return {n:CST.f.rows.length,lines:CST.f.rows.map(r=>r.ln).join(','),
     cs:CST.f.rows.map(r=>+r.cs||0).join(','),
     same:CST.f.rows.every(r=>r.nm===CST.f.rows[0].nm),
     keys:new Set(CST.f.rows.map(r=>r.k)).size};});
 t('⇉ กระจายสินค้าแถวหนึ่งให้ครบทุกสายในคลิกเดียว (12 สาย)',
   spread.n===12&&spread.lines==='CT11,CT12,CT13,CT14,CT15,CT16,CT17,CT19,CT22,KA97,KA98,KA99',
   spread.n+' แถว · '+spread.lines);
 t('...จำนวนและชื่อสินค้าตามแถวต้นแบบ และคีย์แถวไม่ซ้ำกันเลย',
   spread.same&&spread.cs==='8,8,8,8,8,8,8,8,8,8,8,8'&&spread.keys===12,spread.cs);
 const own=await ev(()=>{
   CST.f.rows[2].own='CT13';                 /* แถวนี้เลือกคนอื่นเอง */
   cstSetOwn('CT11');
   return {all:CST.f.rows.map(r=>r.own).join(','),head:CST.f.own};});
 t('เปลี่ยนผู้รับผิดชอบที่หัวใบ → ทุกแถวตามไปด้วย ยกเว้นแถวที่เลือกคนอื่นไว้เอง',
   own.head==='CT11'&&own.all.split(',').filter(x=>x==='CT11').length===11&&
   own.all.split(',')[2]==='CT13',own.all);
 /* ฟอร์มที่ยังกรอกไม่ครบ ต้องฟ้อง และห้ามเขียนอะไรลงข้อมูลจริง */
 const guard=await ev(()=>{
   const o={};const snap=()=>JSON.stringify(CSTOCK);
   const b=snap();window.__alerts=[];
   CST.f.d='';cstSlipSave();o.noDate=(window.__alerts.join('|'));o.sameDate=snap()===b;
   CST.f.d=todayISO();
   const save=CST.f.rows.slice();
   CST.f.rows=[{k:'r90',code:'',nm:'',cs:'',pc:'',ln:'',own:''}];
   window.__alerts=[];cstSlipSave();o.noRow=window.__alerts.join('|');o.sameRow=snap()===b;
   CST.f.rows=[{k:'r91',code:'',nm:'',cs:3,pc:0,ln:'CT11',own:''}];
   window.__alerts=[];cstSlipSave();o.noName=window.__alerts.join('|');o.sameName=snap()===b;
   CST.f.rows=[{k:'r92',code:'65660382',nm:'โอโม',cs:0,pc:0,ln:'CT11',own:''}];
   window.__alerts=[];cstSlipSave();o.noQty=window.__alerts.join('|');o.sameQty=snap()===b;
   CST.f.rows=save;return o;});
 t('🛟 ไม่ใส่วันที่ตัดบิล → ฟ้อง และไม่เขียนข้อมูลสักตัว',
   /วันที่ตัดบิล/.test(guard.noDate)&&guard.sameDate,guard.noDate);
 t('🛟 ไม่มีรายการสินค้าเลย → ฟ้อง และไม่เขียนข้อมูล',
   /ยังไม่ได้กรอกรายการ/.test(guard.noRow)&&guard.sameRow,guard.noRow);
 t('🛟 แถวที่ใส่จำนวนแต่ลืมชื่อสินค้า → ฟ้อง และไม่เขียนข้อมูล',
   /ชื่อสินค้า/.test(guard.noName)&&guard.sameName,guard.noName);
 t('🛟 ทุกแถวจำนวนเป็น 0 → ฟ้อง และไม่เขียนข้อมูล',
   /จำนวนลัง/.test(guard.noQty)&&guard.sameQty,guard.noQty);
 /* บันทึกจริง */
 const saved=await ev(()=>{
   CST.f.nw='จัดของแยกไว้ รอเรียกส่ง';CST.f.ng='รอขายเข้าร้าน / ตัวกระจาย';
   CST.f.rows[0].cs=8;CST.f.rows[1].cs=10;CST.f.rows[1].pc=24;
   const s0=window.__sync;cstSlipSave();
   const sid=Object.keys(CSTOCK.slips)[0];
   const rows=cstSlipRows(sid);
   let draft=1;try{draft=localStorage.getItem(cstDraftKey())?1:0;}catch(e){draft=-1;}
   return {sid:sid,n:rows.length,slip:CSTOCK.slips[sid],
     first:rows[0],ids:rows.map(l=>l.id).slice(0,3).join(','),
     sq:rows.map(l=>l.sq).join(','),sync:window.__sync-s0,draft:draft,
     formClosed:CST.f===null,
     noRowsInSlip:!('rows' in CSTOCK.slips[sid])&&!('items' in CSTOCK.slips[sid]),
     status:rows.map(l=>cstStatusTxt(l))[0],left:cstLeft(rows[0]),
     body:document.getElementById('cstBill').innerText.replace(/\s+/g,' ')};});
 t('💾 บันทึกใบตัดบิล → เก็บเป็นแถวสินค้าครบทุกสาย',saved.n===12,saved.n+' แถว');
 t('...เลขที่ใบตั้งจากวันที่ตัดบิล และแถวผูกกับใบด้วย sl',
   /^B\d{8}-01$/.test(saved.sid)&&saved.first.sl===saved.sid&&saved.sq==='1,2,3,4,5,6,7,8,9,10,11,12',
   saved.sid+' · '+saved.ids);
 t('...ใบเก็บแค่หัวใบ (วันที่ · ผู้รับผิดชอบ · Note 2 ช่อง) ไม่เก็บรายการซ้ำอีกชุด',
   saved.noRowsInSlip&&saved.slip.nw==='จัดของแยกไว้ รอเรียกส่ง'&&
   saved.slip.ng==='รอขายเข้าร้าน / ตัวกระจาย'&&!!saved.slip.d,JSON.stringify(saved.slip).slice(0,120));
 t('...แถวเก็บครบทุกช่อง: รหัส · ชื่อ · ลัง · ชิ้น · สายวิ่ง · ผู้รับผิดชอบ',
   saved.first.code==='65660382'&&/โอโม ซอฟท์ ทัช/.test(saved.first.nm)&&saved.first.cs===8&&
   saved.first.ln==='CT11'&&!!saved.first.own,JSON.stringify({c:saved.first.code,cs:saved.first.cs,ln:saved.first.ln}));
 t('🔑 บันทึกแล้วรายการขึ้นสถานะ "รอจัดส่ง / รอเคลียร์" ให้เซลล์ไปขาย',
   saved.status==='รอจัดส่ง / รอเคลียร์'&&saved.left===8,saved.status);
 t('...บันทึกขึ้นเซิร์ฟเวอร์ครั้งเดียว และฟอร์มปิดพร้อมล้างฉบับร่างในเครื่อง',
   saved.sync===1&&saved.formClosed&&saved.draft===0,'sync +'+saved.sync+' draft='+saved.draft);
 /* 8 + 10 + (8 × อีก 10 สาย) = 98 ลัง */
 t('...หน้าใบตัดบิลโชว์ใบที่บันทึกแล้วพร้อมยอดรวม',
   /ใบตัดบิลที่บันทึกไว้ \(1\)/.test(saved.body)&&/98 ลัง/.test(saved.body),
   (saved.body.match(/ค้าง[^·]{0,24}/)||[''])[0]);
 /* ฉบับร่าง: ปิดฟอร์มทิ้งแล้วกลับมาต้องยังอยู่ (หลักเดียวกับตะกร้าขอสินค้าของเซลล์) */
 const draft=await ev(()=>{
   cstNew();cstRowCode(0,'65288800');CST.f.rows[0].cs=5;CST.f.rows[0].ln='CT13';
   cstDraftSave();
   cstFormHide();
   const hidden=CST.f===null;
   let raw=0;try{raw=localStorage.getItem(cstDraftKey())?1:0;}catch(e){raw=-1;}
   cstSetSec('list');cstSetSec('bill');
   return {hidden:hidden,raw:raw,back:!!CST.f,cs:CST.f&&+CST.f.rows[0].cs,
     nm:CST.f&&CST.f.rows[0].nm,note:/กู้ใบที่กรอกค้างไว้/.test(document.getElementById('cstBill').innerText)};});
 t('📝 กดออกจากฟอร์มแล้วของที่กรอกไว้ยังอยู่ (ฉบับร่างในเครื่อง ไม่ใช่ข้อมูลที่ sync)',
   draft.hidden&&draft.raw===1&&draft.back&&draft.cs===5&&/ซันไลต์/.test(draft.nm||''),
   JSON.stringify({raw:draft.raw,cs:draft.cs}));
 t('...และบอกผู้ใช้ว่ากู้ใบที่กรอกค้างไว้กลับมาให้แล้ว',draft.note,'ok');
 /* แก้ไขใบที่บันทึกแล้ว */
 const edit=await ev(()=>{
   const sid=Object.keys(CSTOCK.slips)[0];
   cstFormClear();   /* ทิ้งฉบับร่างชุดทดสอบก่อน */
   cstSlipEdit(sid);
   const n0=CST.f.rows.length;
   CST.f.rows[0].cs=9;              /* แก้จำนวน */
   const killId=sid+'-'+CST.f.rows[11].k;
   CST.f.rows.splice(11,1);          /* เอาแถวสุดท้ายออก */
   cstSlipSave();
   const rows=cstSlipRows(sid);
   return {n0:n0,n1:rows.length,cs:rows[0].cs,tomb:!!CSTOCK.del[killId],
     gone:!CSTOCK.lots[killId],sameSid:Object.keys(CSTOCK.slips).length===1,
     note:CSTOCK.slips[sid].nw};});
 t('✏️ แก้ไขใบที่บันทึกแล้ว: แก้จำนวนได้ และเลขที่ใบไม่เปลี่ยน',
   edit.n0===12&&edit.cs===9&&edit.sameSid,'rows '+edit.n0+'→'+edit.n1+' cs='+edit.cs);
 t('🛟 เอาแถวออกจากใบ = tombstone ไม่ใช่ลบ key เงียบ ๆ (แท็บเก่าจึงปลุกกลับไม่ได้)',
   edit.n1===11&&edit.gone&&edit.tomb,'เหลือ '+edit.n1+' แถว · tombstone='+edit.tomb);
 t('...Note ของใบยังอยู่ครบหลังแก้ไข',edit.note==='จัดของแยกไว้ รอเรียกส่ง',edit.note);

 /* ==========================================================================
  * 11) ✅ "ส่งของออกไปแล้ว" — ติ๊กหลายรายการ แล้วบันทึกทีเดียว
  *     เจ้าของทัก 5 พ.ย. 69: *"ตอนนี้ติ๊กรายการแล้วมันขึ้นไล่ให้ปรับทีละตัว"*
  *     → ติ๊ก = แค่เลือก · ปุ่มเดียวบันทึกให้ทุกรายการที่เลือก (ปลายทางเดียว วันเดียว)
  *     ส่วนการส่งแค่บางส่วน ยังทำรายตัวได้จากปุ่ม 📝
  * ======================================================================== */
 const clr=await ev(async()=>{
   const sid=Object.keys(CSTOCK.slips)[0],rows=cstSlipRows(sid);
   const id=rows[0].id,id2=rows[1].id;
   CST.sec='list';CST.only='open';CST.open={};CST.sel={};renderCStock();cstGrpTog(sid);
   const boxes=document.querySelectorAll('#cstBody .cst-rt tbody input[type=checkbox]').length;
   const barOff=document.querySelector('#cstBody .cst-bulk').textContent.replace(/\s+/g,' ');
   cstSelRow(id);cstSelRow(id2);                 /* ติ๊ก 2 รายการ */
   const afterTick=document.getElementById('cstClrModal').classList.contains('hidden');
   const bar=document.querySelector('#cstBody .cst-bulk').textContent.replace(/\s+/g,' ');
   const hl=document.querySelectorAll('#cstBody .cst-rt tbody tr.on').length;
   cstBulkSent();                                /* ปุ่มเดียว → กล่องเดียว */
   const openM=!document.getElementById('cstClrModal').classList.contains('hidden');
   const sub=document.getElementById('cstClrSub').innerText.replace(/\s+/g,' ');
   const qtyHidden=document.getElementById('cstClrQ1').style.display==='none'&&
                   document.getElementById('cstClrQ2').style.display==='none'&&
                   document.getElementById('cstClrBulk').style.display!=='none';
   document.getElementById('cstClrWho').value='ประภัส';
   cstClrSug();
   const sug=[...document.querySelectorAll('#cstClrSug .cst-sg')].map(x=>x.textContent.replace(/\s+/g,' '));
   cstClrPick('4862412');
   const picked={who:document.getElementById('cstClrWho').value,
     pick:document.getElementById('cstClrPick').innerText.replace(/\s+/g,' ')};
   document.getElementById('cstClrD').value='2026-11-03';
   document.getElementById('cstClrNote').value='ส่งรอบเช้า';
   const s0=window.__sync;cstClrSave();
   const l=CSTOCK.lots[id],l2=CSTOCK.lots[id2];
   return {id:id,id2:id2,boxes:boxes,rows:rows.length,barOff:barOff,bar:bar,hl:hl,
     afterTick:afterTick,openM:openM,sub:sub,qtyHidden:qtyHidden,sug:sug.join(' / '),picked:picked,
     closed:document.getElementById('cstClrModal').classList.contains('hidden'),
     clr:l.clr,clr2:l2.clr,left:cstLeft(l),left2:cstLeft(l2),
     st:cstStatus(l),st2:cstStatus(l2),sel:Object.keys(CST.sel).length,sync:window.__sync-s0,
     gone:![...document.querySelectorAll('#cstBody .cst-rt tbody tr')]
       .some(r=>/เคลียร์หมดแล้ว/.test(r.innerText)),
     seen:[...document.querySelectorAll('#cstBody .cst-rt tbody tr')].length};});
 t('ทุกแถวมีช่องติ๊ก และหัวตารางมีช่อง "เลือกทั้งใบ"',
   clr.boxes===clr.rows,clr.boxes+' ช่อง / '+clr.rows+' แถว');
 t('ยังไม่ติ๊ก แถบด้านบนบอกวิธีใช้',/ติ๊กหน้ารายการที่ส่งของออกไปแล้ว/.test(clr.barOff),clr.barOff.slice(0,60));
 t('🔑 ติ๊กแล้ว "ไม่เด้งกล่องทีละตัว" — แค่เลือกไว้ แล้วแถบบอกจำนวน',
   clr.afterTick&&/ติ๊กไว้ 2 รายการ/.test(clr.bar)&&clr.hl===2,clr.bar.slice(0,70));
 t('🔑 กดปุ่มเดียว เปิดกล่องเดียวสำหรับทุกรายการที่ติ๊ก',
   clr.openM&&/2 รายการที่ติ๊กไว้/.test(clr.sub),clr.sub.slice(0,70));
 t('...โหมดหลายรายการซ่อนช่องจำนวน (แต่ละตัวเหลือไม่เท่ากัน ระบบใช้ที่เหลือของแต่ละตัว)',
   clr.qtyHidden,'ok');
 t('🏪 ค้นหาร้านจากไฟล์ insight (วิเคราะห์เชิงลึก) ได้ด้วยชื่อ',
   /ประภัสสร/.test(clr.sug)&&/4862412/.test(clr.sug),clr.sug.slice(0,70));
 t('...เลือกร้านแล้วเก็บทั้งชื่อและรหัสร้าน',
   clr.picked.who==='ประภัสสร'&&/4862412/.test(clr.picked.pick)&&
   clr.clr[0].sc==='4862412'&&clr.clr[0].sn==='ประภัสสร',JSON.stringify(clr.clr[0]).slice(0,110));
 t('🔑 บันทึกครั้งเดียว ลงให้ครบทุกรายการที่ติ๊ก เต็มจำนวนที่เหลือของแต่ละตัว',
   clr.clr.length===1&&clr.clr2.length===1&&clr.clr[0].cs===9&&clr.clr2[0].cs===10&&
   clr.st==='done'&&clr.st2==='done',
   'r1='+clr.clr[0].cs+' ลัง · r2='+clr.clr2[0].cs+' ลัง');
 t('...วันที่ ปลายทาง และหมายเหตุ เหมือนกันทุกรายการที่ติ๊ก',
   clr.clr[0].d==='2026-11-03'&&clr.clr2[0].d==='2026-11-03'&&
   clr.clr2[0].who==='ประภัสสร'&&clr.clr[0].note==='ส่งรอบเช้า',JSON.stringify(clr.clr2[0]).slice(0,100));
 t('...คงเหลือเป็น 0 ทั้งคู่ · ล้างที่ติ๊กให้เอง · บันทึกขึ้นเซิร์ฟเวอร์ครั้งเดียว',
   clr.left===0&&clr.left2===0&&clr.sel===0&&clr.closed&&clr.sync===1,
   'เหลือ '+clr.left+'/'+clr.left2+' · ติ๊กค้าง '+clr.sel+' · sync +'+clr.sync);
 t('...หน้าจอวาดใหม่ทันที: ตัวกรอง "ยังค้าง" ไม่โชว์รายการที่เพิ่งส่งออกไปแล้ว',
   clr.gone&&clr.seen===clr.rows-2,'เหลือบนจอ '+clr.seen+' จาก '+clr.rows);
 /* ↩️ ย้อนกลับเป็นยังค้าง ทีเดียวหลายรายการ */
 const unsent=await ev(a=>{
   CST.sel={};CST.sel[a.id]=1;CST.sel[a.id2]=1;
   const s0=window.__sync;cstBulkUnsent();
   return {n:(CSTOCK.lots[a.id].clr||[]).length+(CSTOCK.lots[a.id2].clr||[]).length,
     left:cstLeft(CSTOCK.lots[a.id]),st:cstStatus(CSTOCK.lots[a.id]),
     sel:Object.keys(CST.sel).length,sync:window.__sync-s0};},{id:clr.id,id2:clr.id2});
 t('↩️ ติ๊กแล้วกด "กลับเป็นยังค้าง" ได้ทีเดียวหลายรายการ',
   unsent.n===0&&unsent.left===9&&unsent.st==='wait'&&unsent.sel===0&&unsent.sync===1,
   JSON.stringify(unsent));
 /* 📝 ส่งบางส่วนรายตัว ยังทำได้เหมือนเดิม */
 const part=await ev(a=>{
   cstClrOpen(a.id,true);                       /* ปุ่ม 📝 — เติมจำนวนที่เหลือให้ก่อน */
   const pre=document.getElementById('cstClrCs').value;
   const shown=document.getElementById('cstClrQ1').style.display!=='none';
   document.getElementById('cstClrD').value='2026-11-04';
   document.getElementById('cstClrCs').value='5';
   document.getElementById('cstClrWho').value='ส่งตัวกระจายสองเมือง';
   cstClrSave();
   const l=CSTOCK.lots[a.id];
   return {pre:pre,shown:shown,n:l.clr.length,cs:l.clr[0].cs,left:cstLeft(l),st:cstStatus(l),
     freeText:l.clr[0].who==='ส่งตัวกระจายสองเมือง'&&!l.clr[0].sc};},{id:clr.id});
 t('📝 ส่งแค่บางส่วนรายตัว: กล่องโชว์ช่องจำนวน และเติมที่เหลือมาให้ (9 ลัง)',
   part.shown&&part.pre==='9',part.pre);
 t('...แก้เป็น 5 ลังแล้วบันทึก → เหลือ 4 ลัง สถานะเคลียร์บางส่วน',
   part.cs===5&&part.left===4&&part.st==='part',part.left+' / '+part.st);
 t('...ผู้รับที่ไม่ใช่ร้านในระบบ (เช่น ส่งตัวกระจาย) พิมพ์ชื่อเองได้',part.freeText,'ok');
 const clr2=await ev(a=>{
   const id=a.id,l=CSTOCK.lots[id],o={};
   /* เคลียร์เกินของที่เหลือ ต้องถามก่อน ไม่ใช่บันทึกเงียบ ๆ */
   window.confirm=()=>false;window.__alerts=[];
   cstClrOpen(id,true);
   document.getElementById('cstClrD').value='2026-11-05';
   document.getElementById('cstClrCs').value='99';
   document.getElementById('cstClrWho').value='ใครก็ไม่รู้';
   cstClrSave();
   o.blocked=l.clr.length===1;
   window.confirm=()=>true;
   /* ว่างเปล่า → ฟ้อง */
   cstClrOpen(id);document.getElementById('cstClrCs').value='';
   document.getElementById('cstClrPc').value='';
   document.getElementById('cstClrWho').value='x';window.__alerts=[];
   cstClrSave();o.noQty=window.__alerts.join('|');o.still=l.clr.length===1;
   cstClrClose();
   /* ลบรายการที่คีย์ผิดได้ แล้วยอดคงเหลือกลับมา */
   cstClrDel(id,0);
   o.afterDel=l.clr.length;o.leftBack=cstLeft(l);
   return o;},{id:clr.id});
 t('🛟 เคลียร์เกินจำนวนที่ตัดไว้ ต้องถามก่อน — กดยกเลิกแล้วไม่บันทึก',clr2.blocked,'ok');
 t('🛟 ไม่ใส่จำนวน → ฟ้อง และไม่บันทึก',/จำนวน/.test(clr2.noQty)&&clr2.still,clr2.noQty);
 t('ลบรายการที่คีย์ผิดได้ และคงเหลือกลับมาเอง (4 → 9)',
   clr2.afterDel===0&&clr2.leftBack===9,clr2.afterDel+' รายการ · เหลือ '+clr2.leftBack);

 /* ==========================================================================
  * 12) 🏪 ไฟล์ Ex.export — ร้านที่ยอดตัดบิลถูกส่งเข้าไป (แนบทีหลังได้)
  * ======================================================================== */
 const EXH=['เอกสารการวางบิล','ประเภทการวางบิล','ผู้สั่งซื้อ (ID)','ผู้สั่งซื้อ','มูลค่าสุทธิ','จำนวนภาษี',
   'สกุลเงินเอกสาร','สถานะการผ่านรายการ','ถูกยกเลิก','วันที่วางบิล','สร้างโดย'];
 const exRow=(doc,sc,sn,net,tax,d,cx)=>[doc,'ใบกำกับสินค้า',sc,sn,net,tax,'THB','ยังไม่หักล้าง',cx||'ไม่ใช่',d,'2096DO2'];
 const mkEx=(rows,head)=>{
   const w=XLSX.utils.book_new();
   XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([head||EXH].concat(rows)),'Data');
   return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
 };
 const today=await ev(()=>todayISO());
 const exRows=[exRow('MF80475729','4862412','ประภัสสร',46.37,3.25,today),
   exRow('MF80475730','4862371','เฟรนด์ลี่มาร์ท',46.37,3.25,today),
   exRow('MF80475743','5196282','ร้าน  เอ มาร์ท',46.37,3.25,today),
   exRow('MF80475799','4862999','บิลที่ถูกยกเลิก',99.99,7.00,today,'ใช่')];
 const exOut=await ev(a=>{
   const sid=Object.keys(CSTOCK.slips)[0];
   const before=JSON.stringify(CSTOCK.slips[sid]);
   CST.exFor=sid;window.__log=[];const s0=window.__sync;
   cstExTake('Ex.export.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)));
   const ex=CSTOCK.ex[sid];
   return {sid:sid,ex:ex,slipSame:JSON.stringify(CSTOCK.slips[sid])===before,
     inSlip:!!(CSTOCK.slips[sid].ex||CSTOCK.slips[sid].rows),
     log:window.__log.join('\n'),sync:window.__sync-s0,exFor:CST.exFor};
 },{b64:mkEx(exRows)});
 t('🏪 อ่านไฟล์ Ex.export ได้ และนับเฉพาะบิลที่ไม่ถูกยกเลิก (4 แถว → 3 บิล)',
   exOut.ex&&exOut.ex.n===3&&/ข้ามบิลที่ถูกยกเลิก 1 ใบ/.test(exOut.log),
   exOut.ex&&exOut.ex.n+' บิล');
 t('🔑 รหัสร้านอ่านจากคอลัมน์ "ผู้สั่งซื้อ (ID)" ไม่ใช่คอลัมน์ "ผู้สั่งซื้อ" ที่ชื่อคล้ายกัน',
   exOut.ex.rows[0].c==='4862412'&&exOut.ex.rows[0].n==='ประภัสสร',
   JSON.stringify(exOut.ex.rows[0]));
 t('...มูลค่ารวมภาษี (46.37+3.25) × 3 บิล = 148.86',
   Math.abs(exOut.ex.val-148.86)<0.01,exOut.ex.val);
 t('...แนบเข้าใบที่เลือก และเก็บคนละ map กับหัวใบ (อัพไฟล์ทีหลังจึงไม่ทับ Note)',
   exOut.ex&&exOut.slipSame&&!exOut.inSlip,'slip ไม่ขยับ='+exOut.slipSame);
 t('...บันทึกขึ้นเซิร์ฟเวอร์ครั้งเดียว และล้างใบที่เลือกไว้ทิ้ง',
   exOut.sync===1&&exOut.exFor==='','sync +'+exOut.sync);
 const exUi=await ev(()=>{
   const sid=Object.keys(CSTOCK.slips)[0];
   CST.sec='bill';CST.sopen={};CST.sopen[sid]=1;renderCStock();
   const txt=document.getElementById('cstBill').innerText.replace(/\s+/g,' ');
   const rowsBefore=document.querySelectorAll('#cstBill .cst-ex .cst-tbl tbody tr').length;
   cstSlipTog('ex|'+sid);
   const rowsAfter=document.querySelectorAll('#cstBill .cst-ex .cst-tbl tbody tr').length;
   const open=document.getElementById('cstBill').innerText.replace(/\s+/g,' ');
   return {txt:txt,rowsBefore:rowsBefore,rowsAfter:rowsAfter,open:open};});
 t('สรุปบนใบบอกว่าตัดบิลเข้าไปกี่ร้าน แต่ "ยังไม่ขึ้นโชว์รายร้าน" จนกดดู (ตามที่เจ้าของสั่ง)',
   /ร้านที่ตัดบิลเข้า 3 ร้าน/.test(exUi.txt)&&exUi.rowsBefore===0,
   (exUi.txt.match(/ร้านที่ตัดบิลเข้า[^·]*/)||[''])[0]);
 t('...กดดูรายชื่อแล้วขึ้นครบ พร้อมสายของร้านจากข้อมูลที่มีอยู่แล้ว',
   exUi.rowsAfter===3&&/เฟรนด์ลี่มาร์ท/.test(exUi.open)&&/CT12/.test(exUi.open),
   exUi.rowsAfter+' แถว');
 const exBad=await ev(a=>{
   const o={};const snap=()=>JSON.stringify(CSTOCK);
   const b=snap();
   const run=(b64,how)=>{CST.exFor=how||'';
     try{cstExTake('x.xlsx',Uint8Array.from(atob(b64),c=>c.charCodeAt(0)));return '';}
     catch(e){return String(e.message||e);}};
   o.noHead=run(a.noHead);o.sameHead=snap()===b;
   o.noSlip=run(a.otherDay);o.sameSlip=snap()===b;
   /* สองใบวันเดียวกัน → ต้องให้เลือกเอง ไม่ใช่เดา */
   const now=Date.now();
   CSTOCK.slips['B99999999-01']={id:'B99999999-01',d:a.today,up:now};
   CSTOCK.slips['B99999999-02']={id:'B99999999-02',d:a.today,up:now};
   o.many=run(a.sameDay);
   delete CSTOCK.slips['B99999999-01'];delete CSTOCK.slips['B99999999-02'];
   return o;
 },{noHead:mkEx([['x','y']],['ไม่ใช่ไฟล์นี้','เลย']),
    otherDay:mkEx([exRow('MF1','4862412','ประภัสสร',10,0.7,'2019-01-02')]),
    sameDay:mkEx([exRow('MF2','4862412','ประภัสสร',10,0.7,today)]),today:today});
 t('🛟 ไฟล์ที่ไม่ใช่ Ex.export → ฟ้องชัด และไม่เขียนข้อมูล',
   /ไม่พบหัวตาราง/.test(exBad.noHead)&&exBad.sameHead,exBad.noHead);
 t('🛟 ไม่มีใบตัดบิลของวันที่ในไฟล์ → ฟ้องว่าให้สร้างใบก่อน ไม่ใช่เดาใบให้',
   /ยังไม่มีใบตัดบิลของวันที่/.test(exBad.noSlip)&&exBad.sameSlip,exBad.noSlip);
 t('🛟 วันเดียวกันมีหลายใบ → ให้กดแนบในใบที่ต้องการ ไม่ใช่เดา',
   /มีใบตัดบิลอยู่ 3 ใบ|มีใบตัดบิลอยู่ 2 ใบ/.test(exBad.many)&&/📎/.test(exBad.many),exBad.many);

 /* ==========================================================================
  * 13) 🖨 ส่งต่องาน — ใบตัดบิลออกเป็น PDF (สั่งพิมพ์) หรือ Excel
  * ======================================================================== */
 const sid1=await ev(()=>Object.keys(CSTOCK.slips)[0]);
 const [dl2]=await Promise.all([pg.waitForEvent('download'),ev(a=>cstSlipXlsx(a.sid),{sid:sid1})]);
 const out2=path.join(os.tmpdir(),'bd-cutbill.xlsx');
 await dl2.saveAs(out2);
 try{fs.copyFileSync(out2,path.join(process.env.KEEP_DIR||os.tmpdir(),'BD-cutbill-sample.xlsx'));}catch(e){}
 t('ชื่อไฟล์ใบตัดบิลเป็น ASCII ล้วน (Chromium ทิ้งชื่อไฟล์ไทยทั้งนามสกุล)',
   /^[A-Za-z0-9.\-]+\.xlsx$/.test(dl2.suggestedFilename()),dl2.suggestedFilename());
 const wb2=XLSX.readFile(out2);
 t('ไฟล์ Excel มี 2 ชีต: ใบตัดบิล + ร้านที่ตัดบิลเข้า',
   wb2.SheetNames.join(' | ')==='ใบตัดบิล | ร้านที่ตัดบิลเข้า',wb2.SheetNames.join(' | '));
 const S1=XLSX.utils.sheet_to_json(wb2.Sheets['ใบตัดบิล'],{header:1,raw:true,defval:null});
 const flat=S1.map(r=>(r||[]).join('|')).join('\n');
 t('...หัวใบมีเลขที่ใบ วันที่ตัดบิล ผู้รับผิดชอบ',
   new RegExp(sid1).test(flat)&&/วันที่ตัดบิล/.test(flat)&&/ผู้รับผิดชอบ/.test(flat),S1[1].join(' '));
 t('...ตารางสินค้ามีครบ 11 แถว พร้อมสถานะของแต่ละแถว',
   S1.filter(r=>r&&/^\d+$/.test(String(r[0]))).length===11&&/รอจัดส่ง \/ รอเคลียร์/.test(flat),
   S1.filter(r=>r&&/^\d+$/.test(String(r[0]))).length+' แถว');
 t('...มี Note ถึงคลัง และ Note ที่ไปของสินค้า ติดไปในไฟล์ด้วย',
   /Note ถึงคลัง\|จัดของแยกไว้ รอเรียกส่ง/.test(flat)&&/Note ที่ไปของสินค้า/.test(flat),'ok');
 const S2=XLSX.utils.sheet_to_json(wb2.Sheets['ร้านที่ตัดบิลเข้า'],{header:1,raw:true,defval:null});
 t('...ชีตร้านมีรหัสร้าน ชื่อร้าน สาย และมูลค่า ครบทุกบิล',
   S2.length===4&&S2[1][1]==='4862412'&&S2[1][3]==='CT11',JSON.stringify(S2[1]));
 const prt=await ev(a=>{
   let printed=0;window.print=()=>{printed++;};
   cstSlipPrint(a.sid);
   const el=document.getElementById('prArea');
   return {printed:printed,txt:el.innerText.replace(/\s+/g,' '),
     rows:el.querySelectorAll('.pr-t tbody tr').length,
     child:el.parentElement===document.body};},{sid:sid1});
 t('🖨 กด PDF → เตรียมใบแล้วสั่งพิมพ์ (Save as PDF ของเบราว์เซอร์ ไม่ต้องลงไลบรารีเพิ่ม)',
   prt.printed===1&&prt.rows===12,'print×'+prt.printed+' · '+prt.rows+' แถว');
 t('...ใบที่พิมพ์มีหัวบริษัท เลขที่ใบ วันที่ Note และช่องเซ็นรับของ',
   /BD DISTRIBUTION/.test(prt.txt)&&new RegExp(sid1).test(prt.txt)&&
   /Note ถึงคลัง/.test(prt.txt)&&/ผู้รับของ/.test(prt.txt),prt.txt.slice(0,90));
 t('...พื้นที่พิมพ์เป็นลูกตรงของ body (กฎ @media print body>* จะซ่อนที่เหลือได้จริง)',prt.child,'ok');

 /* ==========================================================================
  * 14) 🛟 บันทึกใบตัดบิล/เคลียร์ ต้องแตะแค่ CSTOCK — ก้อนอื่นห้ามขยับสักไบต์
  * ======================================================================== */
 const bBefore=await ev(new Function('return '+BLOBS));
 await ev(()=>{
   cstNew();cstRowCode(0,'65288800');CST.f.rows[0].cs=3;CST.f.rows[0].ln='CT15';
   cstSlipSave();
   const sid=cstSlipList()[0].id,id=cstSlipRows(sid)[0].id;
   cstClrOpen(id);document.getElementById('cstClrD').value='2026-11-04';
   document.getElementById('cstClrCs').value='1';document.getElementById('cstClrWho').value='ทดสอบ';
   cstClrSave();
   CST.sec='bill';renderCStock();CST.sec='list';renderCStock();
 });
 const bAfter=await ev(new Function('return '+BLOBS));
 let moved2='';
 if(bAfter!==bBefore){const x=JSON.parse(bBefore),y=JSON.parse(bAfter);
   moved2=Object.keys(x).filter(k=>JSON.stringify(x[k])!==JSON.stringify(y[k])).join(', ');}
 t('🛟 กรอกใบใหม่ + บันทึกขายออก แล้วข้อมูลก้อนอื่นเหมือนเดิมเป๊ะทุกไบต์',
   bAfter===bBefore,moved2||'(ไม่มี)');

 /* ==========================================================================
  * 15) 👤 ฝั่งเซลล์: เห็นของที่ค้างเพื่อไปขาย แต่กรอก/แก้/ลบไม่ได้
  *     เจ้าของสั่ง: *"ให้รายการออเดอร์ขึ้นไปเป็นสถานะรอจัดส่ง รอเคลียร์
  *     เพื่อให้ทางเซลล์ไปขายกันมา"*
  * ======================================================================== */
 const sales=await ev(()=>{
   S.user={id:'ct11',role:'sales',code:'209611',name:'CT11'};
   renderTabs();_switchTab('cstock');
   const o={tab:[...document.querySelectorAll('#tabSub button')].map(b=>b.textContent).join(' | '),
     lots:document.querySelectorAll('#cstBody .cst-grp').length,
     secBox:(document.getElementById('cstSecBox')||{style:{}}).style.display,
     upBar:document.getElementById('cstUpBar')?'ยังมีอยู่':'ไม่มีแล้ว',
     billBtn:!document.querySelector('#cstSec button[data-s="bill"]').classList.contains('hidden'),
     repBtn:!document.querySelector('#cstSec button[data-s="rep"]').classList.contains('hidden'),
     sec:CST.sec};
   /* เซลล์กดไปหน้าใบตัดบิลเองไม่ได้ แต่ดูรายงานย้อนหลังได้ (เจ้าของให้ทีมขายดูสต็อคกลาง) */
   cstSetSec('bill');o.secBill=CST.sec;
   cstSetSec('rep');o.secRep=CST.sec;
   o.repHtml=/สรุปรายเดือน/.test(document.getElementById('cstRep').innerHTML);
   cstSetSec('list');
   /* กดดูรายละเอียดแล้วต้องไม่มีปุ่มบันทึก/ลบ */
   const id=Object.keys(CSTOCK.lots)[0];
   CST.open={};cstGrpTog(CSTOCK.lots[id].sl||'');
   const el=document.querySelector('#cstBody .cst-grp');
   o.btns=[...el.querySelectorAll('button')].map(b=>b.textContent.trim()).join(' | ');
   o.boxes=el.querySelectorAll('input[type=checkbox]').length;
   /* เรียกฟังก์ชันเขียนตรง ๆ ก็ต้องไม่เขียน */
   const snap=JSON.stringify(CSTOCK);const s0=window.__sync;window.__alerts=[];
   CST.f={sid:'',d:todayISO(),own:'x',nw:'',ng:'',seq:1,
     rows:[{k:'r1',code:'65660382',nm:'โอโม',cs:5,pc:0,ln:'CT11',own:''}]};
   cstSlipSave();
   cstClrOpen(id);cstSelRow(id);cstBulkSent();cstBulkUnsent();
   const openM=!document.getElementById('cstClrModal').classList.contains('hidden');
   cstDel(id);cstSlipDel(cstSlipList()[0].id);
   o.same=JSON.stringify(CSTOCK)===snap;o.sync=window.__sync-s0;o.openM=openM;
   o.alert=window.__alerts.join('|');
   CST.f=null;S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};renderTabs();
   return o;});
 t('👤 เซลล์เห็นแท็บ 🧊 สต็อคกลาง และเห็นลอตที่ยังค้างอยู่',
   /สต็อคกลาง/.test(sales.tab)&&sales.lots>0,sales.lots+' ลอต · '+sales.tab);
 t('🔧 ไม่มีปุ่มอัพโหลด/ตัดบิลใหม่บนแถบบนสุดเลย (เจ้าของสั่งเอาออก) และเซลล์สลับไปหน้าใบตัดบิลไม่ได้',
   sales.upBar==='ไม่มีแล้ว'&&!sales.billBtn&&sales.sec==='list'&&sales.secBill==='list',
   sales.upBar+' · ปุ่มใบตัดบิล='+sales.billBtn+' · sec='+sales.secBill);
 t('👤 เซลล์เปิดดู 📊 รายงานย้อนหลังได้ (ดูอย่างเดียว)',
   sales.repBtn&&sales.secRep==='rep'&&sales.repHtml,
   'ปุ่ม='+sales.repBtn+' · sec='+sales.secRep+' · มีตารางรายเดือน='+sales.repHtml);
 t('...และในรายการไม่มีช่องติ๊ก ไม่มีปุ่มบันทึก/ลบ',
   sales.boxes===0&&!/ขายออก/.test(sales.btns)&&!/ลบ/.test(sales.btns),
   sales.boxes+' ช่องติ๊ก · '+(sales.btns||'ไม่มีปุ่ม'));
 t('🛟 เซลล์เรียกฟังก์ชันบันทึก/ลบตรง ๆ ก็เขียนอะไรไม่ได้เลย',
   sales.same&&sales.sync===0&&!sales.openM,'sync +'+sales.sync+' · '+(sales.alert||'ไม่มีการเขียน'));

 /* ==========================================================================
  * 16) ไฟล์ Ex.export ตัวจริงของเจ้าของ (ถ้ามีในเครื่อง)
  *     ⛔ ไม่ commit เข้า repo — มีชื่อร้านลูกค้าจริง (ดู .gitignore)
  *     วางเองที่ test/browser/fixtures/ex-export.xlsx แล้วเทสต์นี้จะทำงาน
  * ======================================================================== */
 const F_EX=path.join(__dirname,'fixtures','ex-export.xlsx');
 if(fs.existsSync(F_EX)){
   const r=await ev(a=>{
     const now=Date.now();
     CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};
     let err='';let o=null;
     try{o=parseCStockEx('Ex.export.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)));}
     catch(e){err=String(e.message||e);}
     if(!o)return {err:err};
     /* จับคู่อัตโนมัติจากวันที่ในไฟล์ ต้องทำงานกับไฟล์จริงด้วย */
     const sid='B'+String(o.d).replace(/-/g,'')+'-01';
     CSTOCK.slips[sid]={id:sid,d:o.d,own:'Supervisor',up:now};
     CST.exFor='';window.__log=[];
     cstExTake('Ex.export.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)));
     const ex=CSTOCK.ex[sid];
     return {o:{d:o.d,n:o.n,val:o.val,stores:o.stores,skip:o.skip,first:o.rows[0]},
       attached:!!ex,sid:sid,log:window.__log.join('\n')};
   },{b64:fs.readFileSync(F_EX).toString('base64')});
   t('📄 ไฟล์ Ex.export ตัวจริง: อ่านได้ทุกบิล',!r.err&&r.o.n===60,r.err||(r.o&&r.o.n+' บิล'));
   t('...รหัสร้าน 7 หลักและชื่อร้านมาถูกคอลัมน์',
     !!r.o&&/^\d{7}$/.test(r.o.first.c)&&!!r.o.first.n&&!/^\d/.test(r.o.first.n),
     r.o&&JSON.stringify(r.o.first));
   t('...มูลค่ารวมภาษี = 2,977.20 บาท ตรงกับไฟล์',!!r.o&&Math.abs(r.o.val-2977.2)<0.01,r.o&&r.o.val);
   t('...นับร้านไม่ซ้ำได้ 60 ร้าน และวันที่วางบิลอ่านออก',
     !!r.o&&r.o.stores===60&&r.o.d==='2026-10-27',r.o&&(r.o.stores+' ร้าน · '+r.o.d));
   t('...จับคู่ใบตัดบิลจากวันที่ในไฟล์ได้เองโดยไม่ต้องเลือกใบ',!!r.attached,r.sid);
 }else{
   console.log('  (ข้าม 5 เช็ค: ไม่มี test/browser/fixtures/ex-export.xlsx ในเครื่องนี้)');
 }

 /* ==========================================================================
  * 17) ☑️ ติ๊กหลายแถว แล้วปรับทีเดียว
  *     เจ้าของขอเอง 4 พ.ย. 69: *"ต้องการกรอก KA97 ทั้งใบ สามารถกดให้ติ๊กรายการที่จะปรับ
  *     และมีปุ่มปรับทุกรายการให้เป็น KA97 ได้ในครั้งเดียว"*
  * ======================================================================== */
 const bulk=await ev(()=>{
   CST.sec='bill';cstNew();
   CST.f.rows=[];CST.f.seq=0;cstRowAdd(5);
   CST.f.rows.forEach((r,i)=>{r.code='65660382';r.nm='โอโม ซอฟท์ ทัช';r.cs=1;r.ln='CT11';r.own='Supervisor';});
   renderCStock();
   const o={rows:CST.f.rows.length,boxes:document.querySelectorAll('#cstBill .cst-ft tbody input[type=checkbox]').length,
     barOff:/ติ๊กหน้าแถวที่ต้องการ/.test(document.querySelector('#cstBill .cst-bulk').textContent)};
   /* ติ๊ก 3 แถว แล้วปรับเป็น KA97 */
   cstSelTog(0);cstSelTog(2);cstSelTog(4);
   o.n=cstSelN();
   o.bar=/ติ๊กไว้ 3 แถว/.test(document.querySelector('#cstBill .cst-bulk').textContent);
   o.hl=document.querySelectorAll('#cstBill .cst-ft tbody tr.on').length;
   cstBulk('ln','KA97');
   o.lines=CST.f.rows.map(r=>r.ln).join(',');
   cstBulk('own','KA97');
   o.owns=CST.f.rows.map(r=>r.own).join(',');
   cstBulk('cs','7');
   o.cs=CST.f.rows.map(r=>+r.cs||0).join(',');
   cstBulk('pc','12');
   o.pc=CST.f.rows.map(r=>+r.pc||0).join(',');
   return o;});
 t('ทุกแถวมีช่องติ๊ก และแถบปรับหลายแถวบอกวิธีใช้ตอนยังไม่ได้ติ๊ก',
   bulk.rows===5&&bulk.boxes===5&&bulk.barOff,bulk.boxes+' ช่อง');
 t('☑️ ติ๊ก 3 แถว → แถบบอกจำนวน และแถวที่ติ๊กไฮไลต์',
   bulk.n===3&&bulk.bar&&bulk.hl===3,bulk.n+' แถว · ไฮไลต์ '+bulk.hl);
 t('🔑 กด "ปรับสายวิ่ง" เป็น KA97 → เฉพาะ 3 แถวที่ติ๊กเปลี่ยน แถวอื่นอยู่เหมือนเดิม',
   bulk.lines==='KA97,CT11,KA97,CT11,KA97',bulk.lines);
 t('...ปรับผู้รับผิดชอบพร้อมกันได้เหมือนกัน',
   bulk.owns==='KA97,Supervisor,KA97,Supervisor,KA97',bulk.owns);
 t('...ปรับจำนวนลัง/ชิ้นพร้อมกันได้',
   bulk.cs==='7,1,7,1,7'&&bulk.pc==='12,0,12,0,12',bulk.cs+' / '+bulk.pc);
 const bulk2=await ev(()=>{
   const o={};
   /* ปรับสินค้าทั้งชุดจากรหัสเดียว */
   MASTER.items['64852733']='คนอร์โจ๊กซองรสไก่10บ. 8x12x28';
   cstBulk('code','64852733');
   o.codes=CST.f.rows.map(r=>r.code).join(',');
   o.names=CST.f.rows.map(r=>r.nm).filter(n=>/โจ๊ก/.test(n)).length;
   /* ติ๊กทั้งหมด / ล้างติ๊ก */
   cstSelAll(true);o.all=cstSelN();
   cstSelAll(false);o.none=cstSelN();
   /* ไม่ได้ติ๊กอะไรแล้วกดปุ่ม ต้องเตือน ไม่ใช่เงียบ หรือไปปรับทั้งใบ */
   window.__alerts=[];const before=CST.f.rows.map(r=>r.ln).join(',');
   cstBulk('ln','CT12');cstBulkDel();cstBulkSpread();
   o.warn=window.__alerts.length;o.same=CST.f.rows.map(r=>r.ln).join(',')===before;
   /* ลบเฉพาะแถวที่ติ๊ก */
   cstSelTog(1);cstSelTog(3);cstBulkDel();
   o.left=CST.f.rows.length;
   /* กระจายทุกสายจากแถวที่ติ๊ก */
   cstSelAll(false);cstSelTog(0);cstBulkSpread();
   o.spread=CST.f.rows.length;
   o.lines=[...new Set(CST.f.rows.map(r=>r.ln))].length;
   return o;});
 /* ยังติ๊กอยู่ 3 แถวเหมือนเดิม การปรับสินค้าจึงต้องลงเฉพาะ 3 แถวนั้น ไม่ใช่ทั้งใบ */
 t('...ปรับสินค้าทั้งชุดจากรหัสเดียว แล้วชื่อมาจาก master data ให้เอง (เฉพาะแถวที่ติ๊ก)',
   bulk2.codes==='64852733,65660382,64852733,65660382,64852733'&&bulk2.names===3,
   bulk2.codes+' · '+bulk2.names+' แถว');
 t('ติ๊กทั้งหมด / ล้างติ๊ก ทำงานถูก',bulk2.all===5&&bulk2.none===0,bulk2.all+' → '+bulk2.none);
 t('🛟 ยังไม่ได้ติ๊กแล้วกดปุ่มปรับ/ลบ/กระจาย → เตือนทั้ง 3 ปุ่ม และไม่แก้อะไรเลย',
   bulk2.warn===3&&bulk2.same,bulk2.warn+' คำเตือน');
 t('🗑 ลบเฉพาะแถวที่ติ๊ก (5 − 2 = 3)',bulk2.left===3,bulk2.left+' แถว');
 t('⇉ กระจายทุกสายจากแถวที่ติ๊กได้เหมือนกัน',
   bulk2.spread>=12&&bulk2.lines>=12,bulk2.spread+' แถว · '+bulk2.lines+' สาย');
 await ev(()=>{cstFormClear&&(CST.f=null);try{localStorage.removeItem(cstDraftKey());}catch(e){}});

 /* ==========================================================================
  * 18) 📥 นำเข้าลอตเก่า 4 ใบ (ไฟล์ 4-11_Stock ของแอดมิน 1 + Stock_2026 ของแอดมิน 2)
  *     ตัวเลขทุกตัวด้านล่างมาจากไฟล์จริงทั้งสองไฟล์ ถ้าแก้ตารางนำเข้าแล้วเลขเพี้ยน เทสจะฟ้อง
  *     ⚠️ ทุกแถวต้องเริ่มที่ "ยังไม่ได้เคลียร์" ตามที่เจ้าของสั่ง 5 พ.ย. 69
  *     ⚠️ โอโมน้ำ พิงค์ ฟลอรัล มีจริงแค่ใบ 19 ต.ค. — อีก 3 ชีตมันอยู่ใน "คอลัมน์ที่ซ่อนไว้"
  * ======================================================================== */
 const imp=await ev(()=>{
   CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};
   CST.f=null;CST.sopen={};CST.open={};
   const s0=window.__sync;
   const r1=cstImport(),r2=cstImport();          /* รอบสองต้องไม่เพิ่มอะไร */
   const sum=sid=>{const rows=cstSlipRows(sid);const by={};
     rows.forEach(l=>{const o=by[l.code]||(by[l.code]={cs:0,pc:0,clr:0,n:0});
       o.cs+=+l.cs||0;o.pc+=+l.pc||0;o.clr+=cstClrCs(l);o.n++;});
     return by;};
   const allRows=[];cstSlipList().forEach(s=>cstSlipRows(s.id).forEach(l=>allRows.push(l)));
   return {r1:r1,r2:r2,sync:window.__sync-s0,
     slips:cstSlipList().map(s=>s.id).join(','),
     a:sum('B20261019-01'),b:sum('B20261022-01'),c:sum('B20261027-01'),d:sum('B20261029-01'),
     dates:[...new Set(cstSlipRows('B20261027-01').map(l=>l.d))].sort().join(','),
     nw:CSTOCK.slips['B20261027-01'].nw,
     ng19:CSTOCK.slips['B20261019-01'].ng,
     pink:allRows.filter(l=>l.code==='64829046').map(l=>l.sl).join(','),
     anyClr:allRows.filter(l=>(l.clr||[]).length).length,
     allWait:allRows.every(l=>cstStatus(l)==='wait'),
     fx:cstSlipList().every(s=>+s.fx>=2)};});
 t('📥 นำเข้า 4 ใบ 36 แถว ในครั้งเดียว',
   imp.r1.slips===4&&imp.r1.rows===36,JSON.stringify(imp.r1));
 t('🛟 นำเข้าซ้ำไม่เพิ่มอะไรเลย (กันกดซ้ำ / เปิดหลายเครื่อง)',
   imp.r2.slips===0&&imp.r2.rows===0&&imp.r2.skip===4,JSON.stringify(imp.r2));
 t('...และสั่งบันทึกขึ้นเซิร์ฟเวอร์ครั้งเดียว',imp.sync===1,'sync +'+imp.sync);
 t('ใบครบ 4 ใบตามลอตจริง',
   imp.slips==='B20261029-01,B20261027-01,B20261022-01,B20261019-01',imp.slips);
 t('🔑 ทุกแถวเริ่มที่ "รอจัดส่ง · รอเคลียร์" — ไม่มีรายการเคลียร์ติดมาเลย',
   imp.anyClr===0&&imp.allWait,imp.anyClr+' แถวที่มีการเคลียร์');
 t('🔑 โอโมน้ำ พิงค์ ฟลอรัล อยู่เฉพาะใบ 19 ต.ค. (อีก 3 ชีตมันอยู่ในคอลัมน์ที่ซ่อนไว้)',
   imp.pink==='B20261019-01,B20261019-01,B20261019-01,B20261019-01,'+
              'B20261019-01,B20261019-01,B20261019-01,B20261019-01',imp.pink||'(ไม่มีเลย)');
 /* ใบ 19 ต.ค. — ชีต "ซอฟทัชชุด1" */
 t('ใบ 19 ต.ค.: โอโม ซอฟท์ ทัช 64 ลัง (8 สาย × 8)',
   imp.a['65660382']&&imp.a['65660382'].cs===64&&imp.a['65660382'].n===8,
   JSON.stringify(imp.a['65660382']));
 t('...โอโมน้ำ พิงค์ ฟลอรัล ตัดบิลจริง 80 ลัง 192 ชิ้น',
   imp.a['64829046']&&imp.a['64829046'].cs===80&&imp.a['64829046'].pc===192,
   JSON.stringify(imp.a['64829046']));
 t('...โน้ตของใบเก็บประวัติที่ไฟล์เขียนไว้ครบ ให้แอดมินเอาไปติ๊กเองได้',
   /ส่งคุณกรานต์รุ้ง 50 ลัง/.test(imp.ng19)&&/708 บิล/.test(imp.ng19)&&/36 ชิ้น\/ลัง/.test(imp.ng19),
   (imp.ng19.split('\n')[2]||'').slice(0,80));
 /* ใบ 22 ต.ค. — ชีต "สต็อคPT" (2 แถว ไม่มีพิงค์ ฟลอรัล) */
 t('ใบ 22 ต.ค. (PT): คอมฟอร์ท 2 ตัว ตัวละ 5 ลัง และไม่มีสินค้าอื่นแถมมา',
   imp.b['69724339'].cs===5&&imp.b['69593551'].cs===5&&Object.keys(imp.b).length===2,
   Object.keys(imp.b).join(','));
 /* ใบ 27 ต.ค. — ชีต "ซอฟทัชชุด2" */
 t('ใบ 27 ต.ค.: โอโม ซอฟท์ ทัช 39 ลัง (14 แถว 4 วัน) ตัวเดียวล้วน',
   imp.c['65660382'].cs===39&&imp.c['65660382'].n===14&&Object.keys(imp.c).length===1,
   JSON.stringify(imp.c['65660382']));
 t('🔑 ใบเดียวที่ตัดบิลหลายวัน เก็บวันของแต่ละแถวไว้ครบ ไม่ถูกวันของใบทับ',
   imp.dates==='2026-10-27,2026-10-29,2026-10-30,2026-10-31',imp.dates);
 t('Note ถึงคลังมาจากข้อความที่เขียนไว้ท้ายชีตจริง',
   /ของแถมเอาเข้าลอย/.test(imp.nw)&&/จัดของแต่ตัวขาย/.test(imp.nw),imp.nw);
 /* ใบ 29 ต.ค. — ชีต "สต็อคซุป" */
 t('ใบ 29 ต.ค.: คนอร์ซุปก้อน 4 ลัง 48 ชิ้น (4 แถว) ตัวเดียวล้วน',
   imp.d['65546800'].cs===4&&imp.d['65546800'].pc===48&&imp.d['65546800'].n===4&&
   Object.keys(imp.d).length===1,JSON.stringify(imp.d['65546800']));
 t('...ทุกใบติดเวอร์ชันการนำเข้าไว้ (fx) เพื่อกันซ่อมซ้ำ',imp.fx,'ok');
 /* 🔧 ซ่อมของที่นำเข้าไปรอบแรกแล้ว (ขึ้นเว็บจริงไปแล้ว) */
 const fix=await ev(()=>{
   /* จำลองสภาพรอบแรก: มีแถวพิงค์ ฟลอรัลที่ไม่ควรมี + มีรายการเคลียร์ที่ระบบใส่ให้ */
   const C=cstOk(),now=Date.now();
   delete C.slips['B20261022-01'].fx;
   C.lots['B20261022-01-r3']={id:'B20261022-01-r3',sl:'B20261022-01',sq:3,d:'2026-10-22',
     code:'64829046',nm:'โอโมน้ำ พิงค์ ฟลอรัล 12X3X120มล',cs:2,pc:24,ln:'CT19',own:'CT19',clr:[],up:now};
   C.lots['B20261022-01-r1'].clr=[{d:'2026-11-02',who:'เบิกส่ง PT',cs:3,pc:0,note:'ระบบใส่ให้'}];
   /* ...และของที่แอดมินคีย์เอง ต้องไม่โดนลบ */
   C.lots['B20261022-01-r2'].clr=[{d:'2026-11-05',who:'ร้านเจ๊หมู',cs:1,pc:0,note:'แอดมินคีย์เอง'}];
   const s0=window.__sync;
   const r=cstImport();
   return {r:r,gone:!C.lots['B20261022-01-r3'],tomb:!!C.del['B20261022-01-r3'],
     clr1:(C.lots['B20261022-01-r1'].clr||[]).length,
     clr2:(C.lots['B20261022-01-r2'].clr||[]).length,
     who2:((C.lots['B20261022-01-r2'].clr||[])[0]||{}).who,
     fx:+C.slips['B20261022-01'].fx,sync:window.__sync-s0};});
 t('🔧 ของที่นำเข้าผิดไปแล้ว ถูกซ่อมตอนเปิดเว็บครั้งถัดไป (ถอนแถวที่มาจากคอลัมน์ซ่อน)',
   fix.gone&&fix.tomb,'ลบแล้ว='+fix.gone+' tombstone='+fix.tomb);
 t('...รายการเคลียร์ที่ระบบใส่ให้ ถูกถอนออกให้หมด',fix.clr1===0,fix.clr1+' รายการ');
 t('🛟 ...แต่รายการที่แอดมินคีย์เอง ต้องไม่โดนลบด้วย',
   fix.clr2===1&&fix.who2==='ร้านเจ๊หมู',fix.who2||'(หาย!)');
 t('...ซ่อมแล้วติดเวอร์ชันไว้ ไม่ซ่อมซ้ำ และสั่งบันทึกขึ้นเซิร์ฟเวอร์',
   fix.fx===2&&fix.sync===1&&fix.r.fix>0,JSON.stringify(fix.r));
 /* 🛟 ลบทิ้งแล้วต้องไม่ถูกนำเข้ากลับมาอีก */
 const impDel=await ev(()=>{
   cstSlipDel('B20261029-01');
   const gone=!CSTOCK.slips['B20261029-01']&&!!CSTOCK.sdel['B20261029-01'];
   const r=cstImport();
   return {gone:gone,back:!!CSTOCK.slips['B20261029-01'],r:r};});
 t('🛟 ใบที่ลบทิ้งแล้ว นำเข้าอีกกี่รอบก็ไม่กลับมา (ใช้ tombstone เดิม)',
   impDel.gone&&!impDel.back&&impDel.r.slips===0,JSON.stringify(impDel.r));
 /* 🛟 นำเข้าแล้วต้องไม่ไปแตะก้อนข้อมูลอื่น */
 const impBefore=await ev(new Function('return '+BLOBS));
 await ev(()=>{CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};cstImport();});
 const impAfter=await ev(new Function('return '+BLOBS));
 t('🛟 การนำเข้าแตะแค่สต็อคกลาง ก้อนอื่นเหมือนเดิมทุกไบต์',impAfter===impBefore,'ok');
 /* เซลล์เรียกเองไม่ได้ */
 t('🛟 เซลล์สั่งนำเข้าเองไม่ได้',
   await ev(()=>{const u=S.user;S.user={id:'ct11',role:'sales',code:'209611',name:'CT11'};
     const n0=Object.keys(CSTOCK.slips).length;CSTOCK.slips={};
     const r=cstImport();const ok=r===null&&!Object.keys(CSTOCK.slips).length;
     S.user=u;cstImport();return ok;}),'ok');

 /* ==========================================================================
  * 18b) 🙈 คอลัมน์ที่ซ่อนไว้ใน Excel ไม่ใช่ข้อมูล
  *      ต้นเหตุจริงของ "ทำไมทุกใบมีโอโมพิงค์ฟลอรัลติดมา" — ไฟล์ของแอดมิน 1
  *      ก๊อปชีตต่อกันมา เหลือคอลัมน์สินค้าตัวที่สองซ่อนไว้ 3 ชีต
  * ======================================================================== */
 {
   /* หัวตารางที่ใช้ได้อยู่ "เฉพาะในคอลัมน์ที่ซ่อน" เท่านั้น:
      ถ้าซ่อน → ต้องอ่านไม่ออกและฟ้อง · ถ้าไม่ซ่อน → อ่านได้ตามปกติ
      (พิสูจน์ว่าต่างกันที่ธง hidden จริง ๆ ไม่ใช่เพราะอย่างอื่น) */
   const head=['รายการ','ชื่อสินค้า','ลัง','เศษ','ผู้สั่งซื้อ (ID)','ผู้สั่งซื้อ','มูลค่าสุทธิ','จำนวนภาษี','ถูกยกเลิก','วันที่วางบิล','เอกสารการวางบิล'];
   const row=['65660382','โอโม',8,0,'4862412','ประภัสสร',10,0.7,'ไม่ใช่','2026-10-27','MF1'];
   const mk=hidden=>{const w=XLSX.utils.book_new();
     const ws=XLSX.utils.aoa_to_sheet([head,row]);
     ws['!cols']=head.map((h,i)=>(hidden&&i>=4)?{hidden:true}:{});
     XLSX.utils.book_append_sheet(w,ws,'Data');
     return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');};
   const r=await ev(a=>{
     const out={};
     [['hid',a.hid],['vis',a.vis]].forEach(([k,b64])=>{
       try{const o=parseCStockEx('x.xlsx',Uint8Array.from(atob(b64),c=>c.charCodeAt(0)));
         out[k]={c:o.rows[0].c,d:o.d};}catch(e){out[k]={err:String(e.message||e)};}});
     return out;},{hid:mk(true),vis:mk(false)});
   t('🙈 ข้อมูลที่อยู่ในคอลัมน์ "ที่ซ่อนไว้ใน Excel" ต้องไม่ถูกอ่านเป็นของจริง',
     !!r.hid.err&&/ไม่พบหัวตาราง/.test(r.hid.err),r.hid.err||JSON.stringify(r.hid));
   t('...คอลัมน์เดียวกันแต่ไม่ได้ซ่อน อ่านได้ตามปกติ (ต่างกันที่ธง hidden จริง ๆ)',
     r.vis.c==='4862412'&&r.vis.d==='2026-10-27',JSON.stringify(r.vis));
 }

 /* ==========================================================================
  * 18b1) 🧾 หน้าตาแถวในหน้ารายการค้าง — ปุ่มต้องเหมือนกันทุกแถว + 4 ช่องที่เจ้าของขอ
  *       เจ้าของแจ้ง 10 พ.ย. 69: *"บางตัวมีปุ่มท้าย บางตัวไม่มี ช่วยปรับให้ตรงกันหน่อย
  *       และปรับให้เป็นข้อมูลตามนี้เลย วันที่ตัดบิล / จำนวนทั้งหมด / จำนวนที่เคลียร์แล้ว /
  *       จำนวนที่ยังค้างรอเคลียร์ ... และรายละเอียดที่มีการเคลียร์ออกไปแล้ว ขอให้ซ่อนไว้"*
  *       ต้นเหตุเดิม: ข้อความ "ส่งไปร้านไหน" ยาวมาก ดันตารางกว้างจนปุ่มหลุดนอกการ์ด
  *       (วัดบนบิลด์เก่าได้ขอบขวา 1409 ขณะที่การ์ดกว้างถึง 1216 เท่านั้น)
  * ======================================================================== */
 {
  const setup=await ev(()=>{
    CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:Date.now()};
    CSTOCK.slips['B20261102-01']={id:'B20261102-01',d:'2026-11-02',own:'KA97',nw:'',ng:'',up:1};
    CSTOCK.lots['L1']={id:'L1',sl:'B20261102-01',sq:1,d:'2026-11-02',code:'64838788',
      nm:'บรีสแดง เมติก 2X8000กรัม',cs:146,pc:0,ln:'KA97',own:'KA97',up:1,
      clr:[{d:'2026-11-06',who:'บ.ซีอาร์ซี ไทวัสดุ จำกัด',cs:15,pc:0,note:'PO.2610073081 ส่งของ 10/11/69'},
           {d:'2026-11-06',who:'บ.ซีอาร์ซี ไทวัสดุ จำกัด',cs:29,pc:0,note:'PO.2611006678 ส่งของ 10/11/69'}]};
    CSTOCK.lots['L2']={id:'L2',sl:'B20261102-01',sq:2,d:'2026-11-03',code:'65591917',
      nm:'บรีสเอกเซล ชมพู',cs:68,pc:24,ln:'KA97',own:'KA97',up:1,clr:[]};
    CST.sel={};CST.row={};CST.only='open';CST.q='';CST.sec='list';CST.f=null;
    CST.open={'B20261102-01':1};renderCStock();
    const head=[...document.querySelectorAll('#cstBody .cst-rt thead th')].map(h=>h.textContent.trim());
    const rows=[...document.querySelectorAll('#cstBody .cst-rt tbody tr:not(.det)')];
    const card=document.querySelector('#cstBody .cst-grp').getBoundingClientRect();
    return {head:head,
      act:rows.map(r=>{const a=r.querySelector('td.act');const b=a&&a.getBoundingClientRect();
        return {n:a?a.querySelectorAll('button').length:0,
                inCard:!!b&&b.right<=card.right+1};}),
      cells:rows.map(r=>[...r.querySelectorAll('td')].map(td=>td.textContent.replace(/\s+/g,' ').trim())),
      det:document.querySelectorAll('#cstBody .cst-rt tr.det').length,
      long:/PO\.2610073081/.test(document.querySelector('#cstBody .cst-rt').textContent)};});
  t('🔑 ปุ่มท้ายแถวเหมือนกันทุกแถว และอยู่ในการ์ดครบ (ไม่หลุดขอบเหมือนเดิม)',
    setup.act.length===2&&setup.act.every(a=>a.n===2&&a.inCard),JSON.stringify(setup.act));
  t('หัวตารางเป็น 4 ช่องที่เจ้าของขอ: วันที่ตัดบิล · ทั้งหมด · เคลียร์แล้ว · ยังค้างรอเคลียร์',
    ['วันที่ตัดบิล','ทั้งหมด','เคลียร์แล้ว','ยังค้างรอเคลียร์'].every(h=>setup.head.indexOf(h)>=0),
    setup.head.join(' | '));
  t('...ตัวเลขถูกต้อง (146 ตัดบิล · เคลียร์ 44 · ค้าง 102)',
    /146/.test(setup.cells[0][5])&&/44/.test(setup.cells[0][6])&&/102/.test(setup.cells[0][7]),
    setup.cells[0].slice(5,8).join(' / '));
  t('...แถวที่ยังไม่เคลียร์เลย ช่อง "เคลียร์แล้ว" ต้องว่าง ไม่ใช่ 0 ลวงตา และค้างเท่าของทั้งหมด',
    setup.cells[1][6]==='-'&&/68/.test(setup.cells[1][7]),setup.cells[1].slice(5,8).join(' / '));
  t('...วันที่ตัดบิลขึ้นทุกแถว แม้แถวในใบเดียวกันจะคนละวัน',
    /2 พ\.ย\./.test(setup.cells[0][3])&&/3 พ\.ย\./.test(setup.cells[1][3]),
    setup.cells[0][3]+' / '+setup.cells[1][3]);
  t('🔑 รายละเอียดการเคลียร์ถูกซ่อนไว้ ไม่โผล่มาในแถวให้ลายตา',
    setup.det===0&&!setup.long);

  const open=await ev(()=>{cstRowTog('L1');
    const d=document.querySelector('#cstBody .cst-rt tr.det');
    return {n:document.querySelectorAll('#cstBody .cst-rt tr.det').length,
      items:d?d.querySelectorAll('.cst-di').length:0,
      del:d?d.querySelectorAll('.cst-di button').length:0,
      txt:d?d.textContent.replace(/\s+/g,' '):''};});
  t('กด "ดูรายละเอียด" แล้วกางออกมาเป็นรายการส่งของทีละครั้ง',
    open.n===1&&open.items===2&&/ไทวัสดุ/.test(open.txt)&&/PO\.2610073081/.test(open.txt),
    open.items+' ครั้ง');
  t('...แต่ละครั้งมีปุ่มลบไว้แก้ตอนคีย์ผิด',open.del===2,open.del+' ปุ่ม');

  const del=await ev(()=>{cstClrDel('L1',0);
    const l=CSTOCK.lots['L1'];
    return {n:(l.clr||[]).length,left:cstLeft(l),
      cell:[...document.querySelectorAll('#cstBody .cst-rt tbody tr:not(.det)')][0]
        .querySelectorAll('td')[7].textContent.replace(/\s+/g,' ').trim()};});
  t('ลบรายการส่งของที่คีย์ผิดได้จากกล่องนี้ แล้วยอดค้างเพิ่มกลับเอง (102 → 117)',
    del.n===1&&del.left===117&&/117/.test(del.cell),JSON.stringify(del));

  const hide=await ev(()=>{cstRowTog('L1');
    return document.querySelectorAll('#cstBody .cst-rt tr.det').length;});
  t('...กดซ้ำเพื่อซ่อนกลับได้',hide===0);

  const sal=await ev(()=>{const u=S.user;
    S.user={id:'ct11',role:'sales',code:'209611',name:'CT11'};
    CST.row={L1:1};renderCStock();
    const o={act:document.querySelectorAll('#cstBody .cst-rt td.act').length,
      del:document.querySelectorAll('#cstBody .cst-rt .cst-di button').length,
      see:/ไทวัสดุ/.test(document.getElementById('cstBody').textContent)};
    S.user=u;CST.row={};renderCStock();return o;});
  t('เซลล์เปิดดูรายละเอียดได้ แต่ไม่มีปุ่มแก้/ลบสักปุ่ม',
    sal.see&&sal.act===0&&sal.del===0,JSON.stringify(sal));
 }

 /* ==========================================================================
  * 18b2) 📌 แถบ "ติ๊กไว้ N รายการ" ต้องติดจอตามลงมาด้วย
  *       เจ้าของเจอเอง 10 พ.ย. 69: กางใบที่มี 16 แถว เลื่อนลงไปติ๊กแถวล่าง ๆ แล้ว
  *       "ไม่มีปุ่มขึ้นมาให้" — ที่จริงติ๊กติดแล้ว แต่แถบปุ่มอยู่เหนือจอไป 289px
  * ======================================================================== */
 {
  const big=await ev(()=>{
    CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:Date.now()};
    const LN=['CT11','CT12','CT13','CT14','CT15','CT16','CT17','CT22'];
    [['2026-11-02',2],['2026-10-27',14],['2026-10-19',16]].forEach(([d,n])=>{
      const sid='B'+d.replace(/-/g,'')+'-01';
      CSTOCK.slips[sid]={id:sid,d:d,own:'Supervisor',nw:'',ng:'',up:1};
      for(let i=0;i<n;i++){const id=sid+'-r'+(i+1);
        CSTOCK.lots[id]={id:id,sl:sid,sq:i+1,d:d,code:'65660382',nm:'โอโม ซอฟท์ ทัช',
          cs:8,pc:0,ln:LN[i%8],own:'Supervisor',up:1,clr:[]};}
    });
    CST.sel={};CST.only='open';CST.q='';CST.sec='list';CST.f=null;
    CST.open={'B20261019-01':1};renderCStock();
    /* เลื่อนให้หัวใบล่างสุดอยู่บนสุดของจอ เหมือนรูปที่เจ้าของส่งมา */
    const g=[...document.querySelectorAll('#cstBody .cst-grp')].pop();
    window.scrollTo(0,g.getBoundingClientRect().top+window.scrollY-70);
    return {grp:document.querySelectorAll('#cstBody .cst-grp').length,y:Math.round(window.scrollY)};});
  t('เตรียมใบยาว ๆ แล้วเลื่อนจอลงไปที่ใบล่างสุด',big.grp===3&&big.y>300,JSON.stringify(big));
  const tick=await ev(()=>{
    const y0=Math.round(window.scrollY);
    const g=[...document.querySelectorAll('#cstBody .cst-grp')].pop();
    const cbs=[...g.querySelectorAll('tbody input[type=checkbox]')];
    cbs[5].click();                                   /* ติ๊กแถวที่ 6 ซึ่งอยู่ลึกลงไป */
    const bar=document.querySelector('#cstBody .cst-bulk');
    const r=bar.getBoundingClientRect();
    return {y0:y0,y1:Math.round(window.scrollY),n:cstSelIds().length,
      stick:bar.classList.contains('stick'),
      top:Math.round(r.top),vis:r.bottom>0&&r.top<window.innerHeight,
      btn:/บันทึกว่าส่งออกไปแล้ว/.test(bar.textContent),
      /* ต้องถามใหม่หลังคลิก — renderCStock วาด DOM ใหม่ทั้งก้อน ตัวอ้างอิงเก่าหลุดไปแล้ว */
      row:!!document.querySelector('#cstBody .cst-rt tbody tr.on')};});
  t('🔑 ติ๊กแถวที่อยู่ลึก ๆ แล้ว "แถบปุ่มบันทึกทีเดียว" ต้องยังอยู่ในจอ ไม่ใช่ลอยอยู่เหนือจอ',
    tick.vis&&tick.top>=0&&tick.top<200,'ขอบบนของแถบอยู่ที่ '+tick.top+'px');
  t('...และเป็นแถบแบบติดจอจริง ๆ พร้อมปุ่มบันทึก',tick.stick&&tick.btn&&tick.n===1,
    JSON.stringify({stick:tick.stick,btn:tick.btn,n:tick.n}));
  t('...ติ๊กแล้วหน้าจอไม่กระโดด (ยังอยู่ตำแหน่งเดิม)',Math.abs(tick.y1-tick.y0)<=2,
    tick.y0+' → '+tick.y1);
  t('...แถวที่ติ๊กไว้ไฮไลต์ให้เห็นทั้งแถว ไม่ใช่เห็นแค่ช่องติ๊ก',tick.row);
  const two=await ev(()=>{
    CST.open['B20261102-01']=1;renderCStock();      /* กางอีกใบ แล้วติ๊กข้ามใบ */
    const gs=[...document.querySelectorAll('#cstBody .cst-grp')];
    gs[0].querySelector('tbody input[type=checkbox]').click();
    const bar=document.querySelector('#cstBody .cst-bulk');
    return bar.textContent.replace(/\s+/g,' ');});
  t('ติ๊กข้ามใบ แถบต้องบอกว่ามาจากกี่ใบ (กันเผลอรวมใบอื่นไปด้วย)',
    /ติ๊กไว้ 2 รายการ/.test(two)&&/จาก 2 ใบ/.test(two),two.slice(0,70));
  await ev(()=>{CST.sel={};CST.open={};renderCStock();window.scrollTo(0,0);});
 }

 /* ==========================================================================
  * 18c) 🏪 คีย์ "ร้านที่ตัดบิลเข้า" เองทีละร้าน — ไม่ต้องทำไฟล์ Excel
  *      เจ้าของสั่ง 6 พ.ย. 69: *"บางออเดอร์เราคีย์เข้าไม่เยอะ แค่ 1 ร้านจะไม่ได้อัพไฟล์
  *      excel ช่วยเพิ่มช่องที่รวมรายชื่อร้านค้าทั้งหมด ให้กดเลือกร้านที่จะคีย์เข้าได้ ร้านเดียว
  *      (โดยปกติจะเข้าแค่ ปิโตรเลียมไทย และ ซีอาร์ซีไทวัสดุ ช่วยเอาสองรายชื่อนี้ขึ้นบนสุด)"*
  * ======================================================================== */
 {
  const set=await ev(()=>{
    /* ร้านจากไฟล์ insight — ใส่ร้านทั่วไปคั่นไว้ เพื่อพิสูจน์ว่า 2 ร้านนั้นถูกดันขึ้นบนจริง
       ไม่ใช่บังเอิญเรียงตามตัวอักษร */
    STOREPROD={months:['2026-10'],cat:{},data:{},stores:{
      "4862412":{n:"ประภัสสร",l:"CT11"},
      "4870001":{n:"บจก. ปิโตรเลียมไทย คอร์ปอเรชั่น (สาขา 1)",l:"KA97"},
      "4870002":{n:"ซีอาร์ซี ไทวัสดุ นนทบุรี",l:"KA98"},
      "4870003":{n:"ก.เจริญพาณิชย์",l:"CT12"},
      "4870004":{n:"บจก.ปิโตรเลียมไทย คอร์ปอเรชั่น (สาขา 2)",l:"KA97"}}};
    CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};
    CST.f=null;CST.sec='bill';CST.sopen={};CST.sel={};
    try{localStorage.removeItem(cstDraftKey());}catch(e){}
    cstNew();CST.f.d='2026-11-06';CST.f.own='KA97';
    CST.f.rows=[{sq:1,code:'65660382',nm:oname('65660382'),cs:5,pc:0,ln:'KA97',own:'KA97',d:''}];
    const sid=cstSlipSave();
    window.__posts.length=0;
    return {sid:sid,fav:cstExFavList().map(x=>x.c)};
  });
  /* จับภาพหลังตั้งร้าน/ใบเสร็จแล้ว — จากจุดนี้ไป "คีย์ร้านเอง" ต้องไม่แตะก้อนอื่นเลย */
  const manBefore=await ev(new Function('return '+BLOBS));
  t('⭐ ปิโตรเลียมไทย + ซีอาร์ซีไทวัสดุ ถูกจับเป็น "ร้านที่เข้าบ่อย" (ทุกสาขา)',
    set.fav.length===3&&set.fav[0]==='4870001'&&set.fav[1]==='4870004'&&set.fav[2]==='4870002',
    set.fav.join(','));

  const op=await ev(a=>{cstExManOpen(a.sid);
    const sel=document.getElementById('cstExSel');
    const gs=[].slice.call(sel.querySelectorAll('optgroup'));
    return {shown:!document.getElementById('cstExModal').classList.contains('hidden'),
      g1:gs[0]?gs[0].label:'',g2:gs[1]?gs[1].label:'',
      first:[].slice.call(gs[0]?gs[0].children:[]).map(o=>o.value),
      all:sel.options.length,
      chips:[].slice.call(document.querySelectorAll('#cstExFavBar button')).map(b=>b.textContent.trim()).length,
      sub:(document.getElementById('cstExSub').textContent||'')};},{sid:set.sid});
  t('กด 🏪 แล้วกล่องเลือกร้านเปิด และบอกว่าเป็นของใบไหน',
    op.shown&&op.sub.indexOf(set.sid)>=0,op.sub);
  t('...รายชื่อร้านทั้งหมดอยู่ในช่องเดียว และกลุ่มบนสุดคือร้านที่เข้าบ่อย',
    /ร้านที่เข้าบ่อย/.test(op.g1)&&/ร้านค้าทั้งหมด/.test(op.g2)&&op.all===5,
    op.g1+' | '+op.g2+' | '+op.all+' ตัวเลือก');
  t('...ร้านที่เข้าบ่อยอยู่บนสุดจริง (ไม่ได้เรียงตามตัวอักษรเฉย ๆ)',
    op.first.join(',')==='4870001,4870004,4870002',op.first.join(','));
  t('...มีปุ่มลัด ⭐ ให้กดทีเดียว',op.chips===3,op.chips+' ปุ่ม');

  const fl=await ev(()=>{const q=document.getElementById('cstExQ');
    q.value='ไทวัสดุ';cstExFill();
    const sel=document.getElementById('cstExSel');
    return {n:sel.options.length,v:sel.value};});
  t('พิมพ์ค้นหาแล้วกรองรายชื่อให้แคบลงได้',fl.n===1&&fl.v==='4870002',fl.n+' / '+fl.v);

  const sv=await ev(a=>{const s0=window.__sync;cstExFavPick('4870001');
    document.getElementById('cstExVal').value='1250.50';
    document.getElementById('cstExDoc').value='MF9001';
    const picked=document.getElementById('cstExSel').value;
    cstExManSave();
    const ex=CSTOCK.ex[a.sid]||{};
    const body=document.getElementById('cstBody').textContent.replace(/\s+/g,' ');
    return {picked:picked,man:(ex.man||[]).length,row:(ex.man||[])[0]||null,
      closed:document.getElementById('cstExModal').classList.contains('hidden'),
      n:ex.n,file:ex.file||'',d:ex.d||'',
      tag:/ร้านที่ตัดบิลเข้า 1 ร้าน/.test(body),
      sync:window.__sync-s0,posts:window.__posts.length};},{sid:set.sid});
  t('กดปุ่มลัด ⭐ แล้วเลือกร้านนั้นให้เลย',sv.picked==='4870001',sv.picked);
  t('🏪 บันทึกร้านเดียวได้โดยไม่ต้องอัพไฟล์ Excel',
    sv.man===1&&sv.row&&sv.row.c==='4870001'&&sv.row.v===1250.5&&sv.row.dn==='MF9001'&&sv.row.m===1,
    JSON.stringify(sv.row));
  t('...เก็บเป็นรายการ "คีย์เอง" ไม่ใช่แถวของไฟล์ (file ยังว่าง)',
    !sv.file&&!sv.n,JSON.stringify({file:sv.file,n:sv.n}));
  t('...ยืมวันที่ตัดบิลของใบมาให้เอง',sv.d==='2026-11-06',sv.d);
  t('...ปิดกล่อง + ขึ้นบนหน้าใบว่าตัดเข้า 1 ร้าน + บันทึกขึ้นเซิร์ฟเวอร์ 1 ครั้ง',
    sv.closed&&sv.tag&&sv.sync===1,'tag='+sv.tag+' sync='+sv.sync);

  /* ซ้ำร้านเดิมต้องถามก่อน (confirm ของเทสต์ตอบ true) แล้วได้ 2 แถว */
  const dup=await ev(a=>{cstExManOpen(a.sid);cstExFavPick('4870001');cstExManSave();
    return (CSTOCK.ex[a.sid].man||[]).length;},{sid:set.sid});
  t('เพิ่มร้านเดิมซ้ำได้ถ้ายืนยัน (คนละใบส่งของ)',dup===2,dup+' แถว');

  /* 🔑 อัพไฟล์ Ex.export ทับทีหลัง — ร้านที่คีย์มือต้องไม่หาย */
  const ex2=await ev(a=>{
    cstExSet(a.sid,{d:'2026-11-06',n:40,val:9000,rows:[{c:'4862412',n:'ประภัสสร',v:80}],stores:1},'Ex.export.xlsx');
    renderCStock();
    const ex=CSTOCK.ex[a.sid],st=cstExStat(a.sid);
    return {man:(ex.man||[]).length,file:ex.file,rows:st.rows.length,n:st.n,
      val:st.val,shops:st.shops,firstIsMan:!!st.rows[0].m};},{sid:set.sid});
  t('🛟 อัพไฟล์ Ex.export ทับทีหลัง → ร้านที่คีย์เองไม่หาย',
    ex2.man===2&&ex2.file==='Ex.export.xlsx',JSON.stringify(ex2));
  t('...ยอดรวมนับทั้งสองทาง (ไฟล์ 40 บิล + คีย์เอง 2 · 2 ร้าน · 9,000+1,250.50 บาท)',
    ex2.n===42&&ex2.shops===2&&Math.abs(ex2.val-10250.5)<0.01,
    ex2.n+' บิล / '+ex2.shops+' ร้าน / '+ex2.val);
  t('...แถวที่คีย์เองขึ้นก่อน จะได้เห็นทันทีในใบที่ตัดเข้าร้านเดียว',ex2.firstIsMan);

  const del=await ev(a=>{const id=CSTOCK.ex[a.sid].man[1].id;
    cstExManDel(a.sid,id);
    const ex=CSTOCK.ex[a.sid];
    return {len:(ex.man||[]).length,live:cstExManRows(ex).length,
      tomb:((ex.man||[]).filter(r=>r.id===id)[0]||{}).x};},{sid:set.sid});
  t('เอาร้านที่คีย์ผิดออกได้ และเก็บเป็น tombstone (แท็บเก่าจะได้ไม่เอากลับมา)',
    del.len===2&&del.live===1&&del.tomb===1,JSON.stringify(del));

  const rp=await ev(a=>{const h=cstSlipHtml(a.sid).replace(/\s+/g,' ');
    const aoa=cstSlipAoa(a.sid),last=aoa[aoa.length-1];
    return {pdf:/ร้านที่ตัดบิลเข้า/.test(h)&&/ปิโตรเลียมไทย/.test(h),
      xls:last.join('|')};},{sid:set.sid});
  t('ใบ PDF/Excel ที่ส่งต่อ บอกร้านที่ตัดบิลเข้าด้วย',
    rp.pdf&&/ร้านที่ตัดบิลเข้า/.test(rp.xls),rp.xls.slice(0,70));

  /* ฝั่งเซลล์: เห็นได้ แต่กดเพิ่ม/ลบไม่ได้ */
  const sales=await ev(a=>{const u=S.user;S.user={id:'ct11',role:'sales',code:'209611',name:'CT11'};
    CST.sec='bill';CST.sopen={};CST.sopen[a.sid]=1;renderCStock();
    const body=document.getElementById('cstBody').innerHTML;
    const before=JSON.stringify(CSTOCK.ex[a.sid]);
    cstExManOpen(a.sid);
    const opened=!document.getElementById('cstExModal').classList.contains('hidden');
    CST.exMan={sid:a.sid};cstExManSave();cstExManDel(a.sid,CSTOCK.ex[a.sid].man[0].id);
    const after=JSON.stringify(CSTOCK.ex[a.sid]);
    CST.exMan=null;S.user=u;renderCStock();
    return {btn:/cstExManOpen/.test(body),see:/ร้านที่ตัดบิลเข้า/.test(body),
      opened:opened,same:before===after};},{sid:set.sid});
  t('เซลล์เห็นว่าตัดบิลเข้าร้านไหน แต่ไม่มีปุ่มแก้',sales.see&&!sales.btn,
    'เห็น='+sales.see+' ปุ่ม='+sales.btn);
  t('🛟 เซลล์เรียกฟังก์ชันตรง ๆ ก็เขียนอะไรไม่ได้',!sales.opened&&sales.same);

  const fb=await ev(()=>{cstNew();const h=document.getElementById('cstBill').innerHTML;
    CST.f=null;try{localStorage.removeItem(cstDraftKey());}catch(e){}
    return {man:/cstFormExMan/.test(h),file:/cstFormEx\(\)/.test(h)};});
  t('ในฟอร์มใบตัดบิลมีทั้งปุ่ม 🏪 เลือกร้าน และ 📎 แนบไฟล์',fb.man&&fb.file,JSON.stringify(fb));

  const manAfter=await ev(new Function('return '+BLOBS));
  t('🛟 คีย์ร้านเองแล้วก้อนข้อมูลอื่นไม่ขยับสักไบต์',manBefore===manAfter);
 }

 /* ==========================================================================
  * 18d) 🎨 สีตาม % ที่ส่งออกไปแล้ว + 📊 รายงานย้อนหลังทั้งปี
  *      เจ้าของสั่ง 6 พ.ย. 69: *"รายการที่ค้างทั้งหมดให้เป็นสีแดง ถ้าเคลียร์ออกไปบางส่วน
  *      ให้เป็นสีส้ม ไล่สีไปเรื่อยๆจนหมด 100% ถึงเป็นสีเขียว นับจาก % ของออเดอร์ก็ได้"*
  *      และ *"ข้อมูลทั้งหมด ช่วยฝังลงเวปไว้เลย เก็บเป็นรีพอร์ทดึงออกมาดูย้อนหลัง
  *      สถานะการตัดบิลได้ เพื่อตาม track ของทั้งปีไปเลย อย่าเขียนทับข้อมูลหายอีกนะ"*
  * ======================================================================== */
 {
  const col=await ev(()=>({
    p0:cstPctCol(0),p1:cstPctCol(1),p50:cstPctCol(50),p99:cstPctCol(99),p100:cstPctCol(100),
    m0:cstPct(60,60),m25:cstPct(60,45),m100:cstPct(60,0),mNeg:cstPct(60,-5),mZero:cstPct(0,0),
    wait:CST_ST.wait.c,part:CST_ST.part.c,done:CST_ST.done.c}));
  t('🎨 ยังไม่ได้ส่งออกเลย = แดง · ครบ 100% = เขียว',
    col.p0==='#D64545'&&col.p100==='#1E9E5A',col.p0+' / '+col.p100);
  t('...ส่งออกบางส่วนไล่สีจริง (1% ส้ม → 50% เหลือง → 99% เขียวอ่อน ไม่ซ้ำกันสักตัว)',
    /^hsl\(/.test(col.p1)&&/^hsl\(/.test(col.p50)&&/^hsl\(/.test(col.p99)&&
    new Set([col.p0,col.p1,col.p50,col.p99,col.p100]).size===5,
    [col.p1,col.p50,col.p99].join(' / '));
  t('...99% ต้องไม่ใช่สีเขียวเดียวกับ 100% (ไม่งั้นนึกว่าจบแล้วทั้งที่ยังค้าง)',
    col.p99!==col.p100,col.p99+' vs '+col.p100);
  t('...% คิดจากสัดส่วนลังที่ส่งออกไปแล้ว และไม่มีทางหลุดช่วง 0-100',
    col.m0===0&&col.m25===25&&col.m100===100&&col.mNeg===100&&col.mZero===100,
    [col.m0,col.m25,col.m100,col.mNeg,col.mZero].join(','));
  t('...ป้ายสถานะรายแถว: รอเคลียร์ = แดง · บางส่วน = ส้ม · หมดแล้ว = เขียว',
    col.wait==='b'&&col.part==='w'&&col.done==='g',[col.wait,col.part,col.done].join(','));

  /* ใบ 3 ใบ 3 ปี เพื่อทดสอบรายงาน: 0% (ปีก่อน) · 50% · 100% */
  const rep=await ev(()=>{
    CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:Date.now()};
    const mk=(sid,d,own,pcs)=>{CSTOCK.slips[sid]={id:sid,d:d,own:own,nw:'',ng:'',up:1};
      pcs.forEach((pc,i)=>{const id=sid+'-r'+(i+1),cs=10,cl=Math.round(cs*pc/100);
        CSTOCK.lots[id]={id:id,sl:sid,sq:i+1,d:d,code:'6566038'+i,nm:'สินค้า '+(i+1),cs:cs,pc:0,
          ln:i?'CT12':'CT11',own:own,up:1,clr:cl?[{d:d,who:'ร้าน',cs:cl,pc:0,note:''}]:[]};});};
    mk('B20251210-01','2025-12-10','KA97',[0,0]);         /* ปีก่อน · ยังไม่ส่งเลย */
    mk('B20260315-01','2026-03-15','Supervisor',[100,0]); /* ครึ่งเดียว */
    mk('B20260920-01','2026-09-20','CT19',[100,100]);     /* ครบ */
    CST.sec='rep';CST.ry='';CST.rm='';renderCStock();
    const rows=cstRepRows();
    return {years:cstRepYears(rows),ry:CST.ry,n:rows.length,
      sum:cstRepSum(rows.filter(r=>r.d.slice(0,4)==='2026')),
      pcts:rows.map(r=>r.id+'='+r.pct).join(' '),
      html:document.getElementById('cstRep').innerHTML,
      hidden:document.getElementById('cstBody').classList.contains('hidden'),
      cards:document.getElementById('cstCards').innerHTML.length>50};
  });
  t('📊 รายงานเก็บทุกใบไว้ดูย้อนหลัง แยกตามปีที่มีข้อมูลจริง',
    rep.years.join(',')==='2026,2025'&&rep.ry==='2026'&&rep.n===3,
    rep.years.join(',')+' · ปีที่เปิด '+rep.ry+' · '+rep.n+' ใบ');
  t('...% ของแต่ละใบตรงกับของจริง (0 / 50 / 100)',
    rep.pcts==='B20260920-01=100 B20260315-01=50 B20251210-01=0',rep.pcts);
  t('...ยอดรวมของปีถูกต้อง (2 ใบ · 40 ลัง · ค้าง 10)',
    rep.sum.n===2&&rep.sum.cs===40&&rep.sum.left===10,JSON.stringify(rep.sum));
  t('...หน้ารายงานแสดงตารางรายเดือน รายใบ และสรุปตามสินค้า/สาย',
    /สรุปรายเดือน/.test(rep.html)&&/ใบตัดบิล/.test(rep.html)&&
    /สรุปตามสินค้า/.test(rep.html)&&/สรุปตามสายวิ่ง/.test(rep.html));
  t('...เดือนที่มีข้อมูลขึ้นครบ และซ่อนหน้ารายการค้างไว้ แต่การ์ดสรุปด้านบนยังอยู่',
    /ก\.ย\. 2569/.test(rep.html)&&/มี\.ค\. 2569/.test(rep.html)&&rep.hidden&&rep.cards,
    'ซ่อนรายการค้าง='+rep.hidden+' · การ์ด='+rep.cards);

  const mon=await ev(()=>{cstRepMon('2026-09');
    const h=document.getElementById('cstRep').innerHTML;
    const only=(h.match(/B2026\d{4}-01/g)||[]).filter((v,i,a)=>a.indexOf(v)===i);
    cstRepMon('2026-09');                       /* กดซ้ำ = เลิกกรอง */
    return {rm:CST.rm,only:only.join(','),back:CST.rm};},{});
  t('กดเดือนแล้วกรองเฉพาะเดือนนั้น และกดซ้ำเพื่อกลับไปทั้งปี',
    mon.only==='B20260920-01'&&mon.back==='',mon.only+' · หลังกดซ้ำ rm="'+mon.back+'"');

  const yr=await ev(()=>{selStep('cstRY',-1);          /* ◀ = ปีเก่ากว่า */
    const h=document.getElementById('cstRep').innerHTML;
    return {ry:CST.ry,has25:/B20251210-01/.test(h),has26:/B20260920-01/.test(h)};});
  t('◀ ▶ เดินปีได้ และ ◀ คือปีที่เก่ากว่าเสมอ (กฎเดียวกับทั้งเว็บ)',
    yr.ry==='2025'&&yr.has25&&!yr.has26,'ปี '+yr.ry);

  const repBefore=await ev(()=>JSON.stringify(CSTOCK));
  const ro=await ev(()=>{const s0=window.__sync;
    CST.ry='2026';CST.rm='';renderCStock();
    cstRepMon('2026-03');cstRepMon('');selStep('cstRY',1);selStep('cstRY',-1);
    cstRepHtml();cstRepRows();cstRepOut('2026');
    return {sync:window.__sync-s0,posts:window.__posts.length};});
  const repAfter=await ev(()=>JSON.stringify(CSTOCK));
  t('🛟 หน้ารายงานอ่านอย่างเดียว — กดทุกปุ่มแล้วข้อมูลไม่ขยับสักไบต์ และไม่บันทึกขึ้นเซิร์ฟเวอร์',
    repBefore===repAfter&&ro.sync===0,'sync +'+ro.sync);

  const [dl2]=await Promise.all([pg.waitForEvent('download'),ev(()=>{CST.ry='2026';cstRepXlsx();})]);
  const rp=path.join(os.tmpdir(),'bd-cstock-report.xlsx');
  await dl2.saveAs(rp);
  const rwb=XLSX.readFile(rp);
  const m1=XLSX.utils.sheet_to_json(rwb.Sheets['รายเดือน'],{header:1});
  const m3=XLSX.utils.sheet_to_json(rwb.Sheets['รายรายการ'],{header:1});
  t('⬇️ รายงานทั้งปีดึงออกเป็น Excel ได้ 3 ชีต',
    rwb.SheetNames.join(',')==='รายเดือน,รายใบ,รายรายการ',rwb.SheetNames.join(','));
  t('...ชีตรายเดือนมีบรรทัดรวมทั้งปี และตัวเลขตรงกับหน้าจอ',
    m1.some(r=>r[0]==='รวมทั้งปี'&&r[1]===2&&r[3]===40&&r[5]===10),
    JSON.stringify((m1.filter(r=>r[0]==='รวมทั้งปี')[0]||[]).slice(0,6)));
  t('...ชีตรายรายการเก็บทุกแถวพร้อมสถานะ และบอกว่าส่งไปที่ไหน',
    m3.length===5&&m3.some(r=>/เคลียร์หมดแล้ว/.test(String(r[10])))&&
    m3.some(r=>/ร้าน/.test(String(r[11]))),(m3.length-1)+' แถว');
 }

 /* ==========================================================================
  * 19) 📄 ไฟล์สรุป Stock ของแอดมิน 2 — หลายลอตในไฟล์เดียว (ถ้ามีไฟล์จริงในเครื่อง)
  *     ⛔ ไม่ commit — มีชื่อร้านลูกค้าจริง 906 บิล (ดู .gitignore)
  * ======================================================================== */
 const F_ST=path.join(__dirname,'fixtures','stock-2026.xlsx');
 if(fs.existsSync(F_ST)){
   const st=await ev(a=>{
     CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},up:0};cstImport();
     window.__log=[];CST.exFor='';
     const s0=window.__sync;let err='';
     try{cstExTake('Stock_2026.xlsx',Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0)));}
     catch(e){err=String(e.message||e);}
     const ex={};Object.keys(CSTOCK.ex).forEach(k=>{const e=CSTOCK.ex[k];
       ex[k]={n:e.n,val:e.val,stores:new Set(e.rows.map(r=>r.c)).size,first:e.rows[0]};});
     return {err:err,ex:ex,sync:window.__sync-s0,log:window.__log.join('\n'),
       slip:JSON.stringify(CSTOCK.slips['B20261019-01'].ng).length>100};
   },{b64:fs.readFileSync(F_ST).toString('base64')});
   t('📄 อ่านไฟล์สรุป Stock ของแอดมิน 2 ได้ทั้ง 4 บล็อกในครั้งเดียว',
     !st.err&&Object.keys(st.ex).length===4,st.err||Object.keys(st.ex).join(','));
   t('🔑 บล็อก "Stock PT" ไปเกาะใบ 22 ต.ค. (30 บิล · 2,228.40 บาท)',
     st.ex['B20261022-01']&&st.ex['B20261022-01'].n===30&&
     Math.abs(st.ex['B20261022-01'].val-2228.4)<0.01,JSON.stringify(st.ex['B20261022-01']||{}).slice(0,80));
   t('🔑 บล็อก "Stock สองเมือง" ไปเกาะใบ 19 ต.ค. (708 บิล · 35,130.96 บาท)',
     st.ex['B20261019-01']&&st.ex['B20261019-01'].n===708&&
     Math.abs(st.ex['B20261019-01'].val-35130.96)<0.01,JSON.stringify(st.ex['B20261019-01']||{}).slice(0,80));
   t('🔑 บล็อก "Stock พี่แอ๊ะ รับผิดชอบ" ไปเกาะใบ 27 ต.ค. (132 บิล · 6,549.84 บาท)',
     st.ex['B20261027-01']&&st.ex['B20261027-01'].n===132&&
     Math.abs(st.ex['B20261027-01'].val-6549.84)<0.01,JSON.stringify(st.ex['B20261027-01']||{}).slice(0,80));
   t('🔑 บล็อก "คนอร์" ไปเกาะใบ 29 ต.ค. (36 บิล · 3,515.04 บาท)',
     st.ex['B20261029-01']&&st.ex['B20261029-01'].n===36&&
     Math.abs(st.ex['B20261029-01'].val-3515.04)<0.01,JSON.stringify(st.ex['B20261029-01']||{}).slice(0,80));
   t('...รหัสร้าน/ชื่อร้าน/เลขที่ INV. อ่านมาถูกคอลัมน์',
     /^\d{7}$/.test(st.ex['B20261022-01'].first.c)&&!!st.ex['B20261022-01'].first.n&&
     /^MF\d+$/.test(st.ex['B20261022-01'].first.dn),JSON.stringify(st.ex['B20261022-01'].first));
   t('...บันทึกขึ้นเซิร์ฟเวอร์ครั้งเดียวสำหรับทั้งไฟล์',st.sync===1,'sync +'+st.sync);
   t('...บันทึกการอัพบอกชัดว่าบล็อกไหนไปใบไหน',
     (st.log.match(/→ ใบ B\d{8}-\d{2}/g)||[]).length===4,
     (st.log.split('\n')[0]||'').replace(/<[^>]*>/g,'').slice(0,90));
 }else{
   console.log('  (ข้าม 8 เช็ค: ไม่มี test/browser/fixtures/stock-2026.xlsx ในเครื่องนี้)');
 }

 /* ---------- 🫙 ของที่ส่งครบแล้วต้องกลับไปดูได้ (เจ้าของแจ้ง 3 ธ.ค. 69) ----------
    "ออเดอร์เก่าวันที่ 2พย. สินค้าที่ส่งออกไปแล้วไม่ขึ้นสถานะว่าส่งออกไปไหนบ้าง
     อยากจะทวนรายการที่ส่งของออกไปครบแล้ว ไม่สามารถกลับไปเช็ครายการนั้นได้"
    วัดแล้วก่อนแก้: ใบของเขามี 2 รายการ ตัวที่ส่งครบถูกตัวกรอง CST.only="open" กรองออก
    เหลือบนหัวใบแค่เลขเปล่า "· แสดง 1" และหน้า 📦 ออเดอร์พิเศษ ไม่มีแถบ #cstOnly
    ของตัวเองเลย จึงไม่มีทางสลับกลับมาดู · และถ้าส่งครบ "ทั้งใบ" จะหายทั้งก้อน 0 บล็อก */
 const hid=await ev(()=>{
   const sid='B20261102-01';
   CSTOCK.slips[sid]={id:sid,d:'2026-11-02',own:'KA97',g:'A',at:Date.now()-9e8,up:1};
   CSTOCK.lots[sid+'-r1']={id:sid+'-r1',sl:sid,sq:1,d:'2026-11-02',ln:'KA97',own:'KA97',
     code:'70000101',nm:'สินค้า ก',cs:146,pc:0,
     clr:[{d:'2026-11-11',who:'ร้าน ก',cs:146,pc:0,note:''}]};
   CSTOCK.lots[sid+'-r2']={id:sid+'-r2',sl:sid,sq:2,d:'2026-11-02',ln:'KA97',own:'KA97',
     code:'70000102',nm:'สินค้า ข',cs:68,pc:0,
     clr:[{d:'2026-11-11',who:'ร้าน ข',cs:62,pc:0,note:''}]};
   const snap=JSON.stringify(CSTOCK);const p0=window.__posts.length;
   const read=()=>{const d=document.createElement('div');
     d.innerHTML=cstListHtml(cstSlipRows(sid),true).html;return d;};
   const got={};
   ['open','done','all'].forEach(f=>{CST.only=f;CST.open={};CST.open[sid]=true;
     const d=read();
     got[f]={n:[...d.querySelectorAll('.cst-rt tbody tr')].length,
       btn:(d.querySelector('.cst-hid')||{textContent:''}).textContent.replace(/\s+/g,' ')};});
   /* หน้า 📦 ออเดอร์พิเศษ — ไม่มีแถบฟิลเตอร์ของตัวเอง จึงต้องมีปุ่มในตัวรายการ */
   CST.only='open';CST.open={};CST.open[sid]=true;
   const sp=document.createElement('div');sp.innerHTML=spOutHtml(sid);
   const spOwn=!!sp.querySelector('#cstOnly,[onclick*="cstSetOnly(\'open\'"]');
   const spBtn=sp.querySelectorAll('.cst-hid').length;
   /* ส่งครบทั้งใบ */
   CSTOCK.lots[sid+'-r2'].clr.push({d:'2026-12-03',who:'ร้าน ข',cs:6,pc:0,note:''});
   const g=cstListHtml(cstSlipRows(sid),true);
   const e=document.createElement('div');e.innerHTML=g.html;
   const sp2=document.createElement('div');sp2.innerHTML=spOutHtml(sid);
   return {got,spOwn,spBtn,
     emptyTxt:(e.textContent||'').replace(/\s+/g,' '),emptyBtn:e.querySelectorAll('.cst-hid').length,
     spEmptyBtn:sp2.querySelectorAll('.cst-hid').length,
     spEmptySay:/ไม่มีรายการที่ตรงกับที่เลือกดูอยู่/.test(sp2.textContent||''),
     same:JSON.stringify(CSTOCK)===snap.replace('"cs":62,"pc":0,"note":""}]',
       '"cs":62,"pc":0,"note":""}]'),posted:window.__posts.length-p0};});
 t('🔑 ตัวกรองซ่อนรายการที่ส่งครบแล้ว แต่ต้องบอกว่าซ่อนกี่รายการ พร้อมปุ่มกดดู',
   hid.got.open.n===1&&/ซ่อนที่ส่งครบแล้ว 1 รายการ/.test(hid.got.open.btn),
   hid.got.open.n+' แถว · '+hid.got.open.btn);
 t('🔑 ...ข้อความตามตัวกรองที่เลือกอยู่จริง ไม่เขียนตายตัว',
   /ซ่อนที่ยังค้าง 1 รายการ/.test(hid.got.done.btn),hid.got.done.btn);
 t('🔑 ...เลือก "ทั้งหมด" แล้วเห็นครบ 2 รายการ และไม่มีปุ่มค้างอยู่',
   hid.got.all.n===2&&!hid.got.all.btn,hid.got.all.n+' แถว · '+(hid.got.all.btn||'ไม่มีปุ่ม'));
 t('🔑 หน้า 📦 ออเดอร์พิเศษ ไม่มีแถบฟิลเตอร์ของตัวเอง จึงต้องมีปุ่มติดมากับรายการ',
   !hid.spOwn&&hid.spBtn===1,'แถบเอง:'+hid.spOwn+' · ปุ่ม:'+hid.spBtn);
 t('🔑 ส่งครบทั้งใบแล้ว ต้องไม่ใช่จอว่าง — บอกว่าซ่อนไว้กี่รายการ',
   hid.emptyBtn===1&&/ซ่อนที่ส่งครบแล้วไว้ 2 รายการ/.test(hid.emptyTxt),hid.emptyTxt.slice(0,110));
 t('🔑 ...และบนหน้าออเดอร์พิเศษก็พูดแบบเดียวกัน ไม่หายทั้งก้อน',
   hid.spEmptySay&&hid.spEmptyBtn===1,'พูด:'+hid.spEmptySay+' · ปุ่ม:'+hid.spEmptyBtn);
 t('🛟 ดูและสลับตัวกรองไม่เขียนข้อมูลสักไบต์ และไม่ยิงขึ้นเซิร์ฟเวอร์',
   hid.posted===0,'posted +'+hid.posted);
 /* 📱 ปุ่มอยู่ในหัวใบซึ่งแคบ — วัดแล้วถ้าอยู่บรรทัดเดียวกับข้อความ มันเลยขอบการ์ดไป 122px */
 for(const W of [390,1100]){
   await pg.setViewportSize({width:W,height:900});
   const m=await ev(()=>{
     const sid='B20261102-01';
     CSTOCK.lots[sid+'-r2'].clr=[{d:'2026-11-11',who:'ร้าน ข',cs:62,pc:0,note:''}];
     CST.only='open';CST.open={};CST.open[sid]=true;
     let h=document.getElementById('__hidbox');
     if(!h){h=document.createElement('div');h.id='__hidbox';h.style.cssText='padding:0 16px';
       document.getElementById('app').appendChild(h);}
     h.innerHTML=cstListHtml(cstSlipRows(sid),true).html;
     const bt=h.querySelector('.cst-hid'),gh=h.querySelector('.cst-gh');
     if(!bt)return {no:1};
     bt.scrollIntoView({block:'center'});
     const rb=bt.getBoundingClientRect(),rg=gh.getBoundingClientRect();
     const mid=document.elementFromPoint(rb.left+rb.width/2,rb.top+rb.height/2);
     return {inside:rb.right<=rg.right+1&&rb.left>=rg.left-1,h:Math.round(rb.height),
       hit:!!(mid&&mid.closest('.cst-hid')),
       over:document.documentElement.scrollWidth>window.innerWidth,
       right:Math.round(rb.right),edge:Math.round(rg.right)};});
   t('📱 '+W+'px — ปุ่มอยู่ในกรอบหัวใบ กดโดน และหน้าไม่ล้นข้าง',
     !m.no&&m.inside&&m.hit&&!m.over&&m.h>=28,
     m.no?'ไม่มีปุ่ม':('ขวาปุ่ม '+m.right+'/'+m.edge+' · สูง '+m.h+' · กดโดน '+m.hit+' · ล้น '+m.over));
 }
 await ev(()=>{const h=document.getElementById('__hidbox');if(h)h.remove();});
 await pg.setViewportSize({width:1100,height:1000});

 const real=errs.filter(e=>!/localStorage|SecurityError/.test(e));
 t('ไม่มี JavaScript error ตลอดเทสต์',real.length===0,real.join(' | '));

 await b.close();
 let fail=0;
 A.forEach(([ok,n,x])=>{if(!ok)fail++;console.log((ok?'  ok  ':'  FAIL')+'  '+n+(x?'   ['+x+']':''));});
 console.log('\n'+A.length+' checks · '+(A.length-fail)+' passed · '+fail+' failed');
 console.log(fail?'SOME FAILED':'ALL PASS ('+A.length+' checks)');
 process.exit(fail?1:0);
})();
