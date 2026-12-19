/* ⭐ ตัวอ่าน Perfect Store — ต้องอ่าน "ไฟล์ดิบที่ยูนิลีเวอร์ส่งมา" ได้เลย
 *
 * เจ้าของสั่ง 19 ธ.ค. 69: *"ทุกครั้งผมต้องทำไฟล์เองโดยการเข้าไปที่หน้า outlet detail
 * กดเลขศูนย์ 2096 นั่นคือศูนย์บีดี แล้วกอปข้อมูลดิบไปวางบนชีทใหม่ แล้วลบชีทอื่นออกทั้งหมด
 * ไฟล์ถึงจะอ่านข้อมูล perfect store ได้ ช่วยปรับให้อ่านจากไฟล์นี้ได้เลย ไม่ต้องให้ผมแก้เองแล้ว"*
 *
 * 📏 วัดจากไฟล์จริงก่อนเขียนเทสต์ (`Perfect_Store_Weekly_Report_for_ASM_Dec-2026_
 *    as_of_15.12.2026_SENT_VERSION.xlsb` · 11.99 MB · 8 ชีท):
 *      • `Outlet Detailed` 158,806 แถว = 48 ศูนย์ · บีดี (DT 2096) 2,333 แถว = 1.5%
 *      • หัวตารางอยู่แถวที่ 13 ของชีท · มีชีทหนึ่งที่ `wb.Sheets[ชื่อ]` เป็น undefined
 *      • **ตัวอ่านเดิมไม่ได้ throw** — มันอ่านสำเร็จแล้วเก็บ 142,334 แถว = 12.4 MB
 *        ลง `PSTORE.rounds` ซึ่ง sync ขึ้นเซิร์ฟเวอร์ ⇒ ชน request cap แน่นอน
 *        (วัดกับ `public/index.html` ของคอมมิตก่อนหน้า ไม่ได้เดาจากการอ่านโค้ด)
 *
 * ⛔ รหัสร้าน/ชื่อร้าน/ชื่อศูนย์ในไฟล์นี้สมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
 *    ไฟล์จริงมีชื่อร้านของลูกค้า จึงเข้ารีโปไม่ได้ ใส่ผ่าน env แทน:
 *      PS_FILE=/path/Perfect_Store_Weekly_Report_....xlsb node test/browser/ps.test.cjs
 * ต้องติดตั้งก่อน: npm i --no-save playwright-core
 */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const XLSX=require('xlsx');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();
const ORIGIN='https://bd-ps.test/';
const REAL=process.env.PS_FILE||'';

/* หัวตารางชุดเดียวกับไฟล์จริง (26 คอลัมน์) — ค่าในแถวสมมติทั้งหมด */
const HDR=['Region','Route Description','Outlet Code','Outlet Name','DT Code','DT Name',
  'Outlet Channel','PS Type','Is Perfect Store','Availability','Visibility','Digitization',
  'No of PS Months (L12M)','Gap to A Perfect (LBP)','Call to Action','GSV_H12026',
  'GSV Contribution to DT','Top 45K (Y/N)','Is Visited','Flag_PS','Flag_A','Flag_Vis_PSFull',
  'Flag_D','Flag_PSFull','Cnt','Outlet_Subtype'];
function row(dt,route,code,type,yes,a,v,d,mo,gap,cta,gsv){
  const r=new Array(26).fill('');
  r[0]='R1';r[1]=route;r[2]=code;r[3]='ร้านตัวอย่าง '+code;r[4]=dt;r[5]='ศูนย์สมมติ '+dt;
  r[6]='SS HPC - MP_MOM & POP';r[7]=type;r[8]=yes;r[9]=a;r[10]=v;r[11]=d;
  r[12]=mo;r[13]=gap;r[14]=cta;r[15]=1000;r[16]=gsv;r[17]='NO';r[18]='YES';r[24]=1;
  return r;
}
/* ตารางเริ่มที่แถว 13 เหมือนไฟล์จริง · at13=true คือบังคับให้ !ref เริ่มที่ A13 ด้วย
   (ไฟล์จริงเป็นแบบนั้น ส่วนการวางทับชีทเปล่าได้ !ref ที่เริ่ม A1 แล้วมี 12 แถวว่างนำ —
    ต้องอ่านได้ทั้งสองแบบ) */
function sheetAt(rows,origin,at13){
  const ws={};XLSX.utils.sheet_add_aoa(ws,rows,{origin:origin||'A13'});
  if(at13){const R=XLSX.utils.decode_range(ws['!ref']);
    ws['!ref']=XLSX.utils.encode_range({s:{r:12,c:0},e:R.e});}
  return ws;
}
function wbB64(sheets){
  const wb=XLSX.utils.book_new();
  sheets.forEach(s=>XLSX.utils.book_append_sheet(wb,s.ws||XLSX.utils.aoa_to_sheet(s.rows),s.name));
  return Buffer.from(XLSX.write(wb,{bookType:'xlsx',type:'array'})).toString('base64');
}

(async()=>{
 const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1280,height:900},timezoneId:'Asia/Bangkok'});
 const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 const html=fs.readFileSync(PAGE,'utf8');
 await pg.route(ORIGIN+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}));
 await pg.goto(ORIGIN,{waitUntil:'domcontentloaded'});
 await pg.addScriptTag({path:require.resolve('xlsx/dist/xlsx.full.min.js')});
 const A=[];const t=(n,c,x)=>A.push([!!c,n,x===undefined?'':String(x)]);
 const ev=(f,a)=>pg.evaluate(f,a);

 await ev(()=>{
   document.getElementById('login').classList.add('hidden');
   document.getElementById('app').classList.remove('hidden');
   window.Chart=function(){return{destroy(){}}};
   window.__log=[];window.ulog=m=>{window.__log.push(String(m));};
   window.syncToServer=()=>{};window.syncBig=()=>{};
   S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
   window.__b2a=b64=>Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer;
   /* แยกประเภทไฟล์ · phantom = แทรก "ชื่อชีทที่ไม่มี object" แบบเดียวกับไฟล์จริง
      เป็นการ **ปักพฤติกรรม** ไม่ใช่การตรวจด่าน: 0.18.5 คืน `[]` ให้ชีทที่ไม่มี object อยู่แล้ว
      แต่ถ้าวันไหนอัปเกรดแล้วมัน throw เคสนี้จะฟ้องทันที แทนที่จะเงียบไปเป็น "รู้จากชื่อไฟล์" */
   window.__sniffP=(name,b64,phantom)=>{
     const buf=window.__b2a(b64),orig=XLSX.read;
     if(phantom)XLSX.read=(bf,op)=>{const wb=orig(bf,op);
       wb.SheetNames=wb.SheetNames.slice();wb.SheetNames.splice(1,0,phantom);return wb;};
     try{return upSniff(name,buf,buf.byteLength);}finally{XLSX.read=orig;}
   };
   /* เรียกตัวอ่านจริง · phantom = แทรก "ชื่อชีทที่ไม่มี object" แบบที่ไฟล์จริงเป็น */
   window.__ps=(name,b64,phantom)=>{
     window.__log=[];PSTORE={rounds:{}};
     const orig=XLSX.read;
     if(phantom)XLSX.read=(bf,op)=>{const wb=orig(bf,op);
       wb.SheetNames=wb.SheetNames.slice();wb.SheetNames.splice(1,0,phantom);return wb;};
     try{parsePS(name,window.__b2a(b64));
       const rk=Object.keys(PSTORE.rounds)[0];
       return {ok:true,rk:rk,r:PSTORE.rounds[rk],log:window.__log.join('\n')};
     }catch(err){return {ok:false,err:String(err.message||err),log:window.__log.join('\n')};}
     finally{XLSX.read=orig;}
   };
 });

 /* ---------- ① ไฟล์ดิบ: หลายศูนย์ หัวอยู่แถว 13 และมีชีทที่เปิดไม่ได้ ---------- */
 const rawRows=[HDR,
   row(2096,'CT_HPC_211','9000001','PS Lite (A,D)','Yes','Green','NA','Green',3,0,'Drive IQ',0.001),
   row(2022,'CT_HPC_260','9000002','PS Nano','No','Red','NA','NA',0,4,'Drive IQ',0.002),
   row(2096,'CT_HPC_212','9000003','PS Full','No','Red','Amber','Red',1,6,'Drive AO & SO',0.003),
   row(2004,'CT_HPC_101','9000004','PS Nano','No','Red','NA','NA',0,2,'Drive IQ',0.004),
   row(2096,'KA_HPC_297','9000005','PS Lite (A,V)','Yes','Green','Green','NA',5,0,'',0.005),
   row(2004,'CT_HPC_102','9000006','PS Nano','No','Red','NA','NA',0,1,'Drive IQ',0.006),
   row(2022,'CT_HPC_261','9000007','PS Nano','No','Red','NA','NA',0,1,'Drive IQ',0.007)];
 const rawB64=wbB64([
   {name:'Perfect Store Overview',rows:[['Perfect Store Overview'],[''],['','','','','','as of 15.12.2026']]},
   {name:'Region & DT View (%VW)',rows:[['Perfect Store_DT View'],['','','','','','as of 15.12.2026']]},
   {name:'Outlet Detailed',ws:sheetAt(rawRows)},
   {name:'KPI_Calc',rows:[['Region','DT Code','DT Name','% VW Perfect Stores']]}]);
 const R1=await ev(a=>window.__ps(
   'Perfect_Store_Weekly_Report_for_ASM_Dec-2026_as_of_15.12.2026_SENT_VERSION.xlsb',
   a,'Sale Route View (%NUM)'),rawB64);

 t('① อ่านไฟล์ดิบได้ ไม่ตายที่ชีทที่ไม่มี object',R1.ok,R1.err||'');
 t('① เก็บเฉพาะร้านของศูนย์บีดี (2096) — 3 จาก 7 แถว',R1.ok&&R1.r.rows.length===3,
   R1.ok?R1.r.rows.length:'-');
 t('① รหัสร้านที่เก็บเป็นของบีดีล้วน',R1.ok&&R1.r.rows.map(r=>r[1]).join(',')==='9000001,9000003,9000005',
   R1.ok?R1.r.rows.map(r=>r[1]).join(','):'-');
 t('① สายที่เก็บเป็นของบีดีล้วน',R1.ok&&R1.r.rows.map(r=>r[0]).join(',')==='CT_HPC_211,CT_HPC_212,KA_HPC_297',
   R1.ok?R1.r.rows.map(r=>r[0]).join(','):'-');
 t('① บอกในล็อกว่ากรองศูนย์บีดีแล้วเหลือกี่ร้าน',R1.ok&&/กรองเฉพาะศูนย์บีดี \(DT 2096\)/.test(R1.log),
   (R1.log||'').split('\n').slice(-1)[0]);
 t('① บอกว่าข้ามแถวของศูนย์อื่นไปกี่แถว กี่ศูนย์',R1.ok&&/ข้ามศูนย์อื่น 4 แถว \(2 ศูนย์\)/.test(R1.log));
 t('① บอกว่าอ่านจากชีทไหน',R1.ok&&/ชีท “Outlet Detailed”/.test(R1.log));
 t('① บอกว่าข้ามชีทที่เปิดไม่ได้ตัวไหน ไม่ใช่เงียบ',
   R1.ok&&/ชีทที่เปิดไม่ได้ ข้ามไป: Sale Route View \(%NUM\)/.test(R1.log));
 t('① วันที่รอบอ่านจากชื่อไฟล์ .xlsb ได้ถูก',R1.ok&&R1.rk==='2026-12-15',R1.rk);
 t('① BM อ่านจากเดือนในชื่อไฟล์ (Dec-2026 → 12)',R1.ok&&R1.r.bm===12,R1.ok?R1.r.bm:'-');
 t('① ค่าที่เก็บต่อแถวยังเป็นรูปเดิม (ผ่าน/ไฟเขียว/เดือน/ช่องว่าง)',
   R1.ok&&JSON.stringify(R1.r.rows[0].slice(3,12))===JSON.stringify(['AD',1,'G','','G',3,0,'Drive IQ',0.001]),
   R1.ok?JSON.stringify(R1.r.rows[0]):'-');

 /* ---------- ①b !ref เริ่มที่ A13 จริง ๆ แบบไฟล์ของยูนิลีเวอร์ ---------- */
 const at13=await ev(a=>window.__ps('ps_15.12.2026.xlsb',a),
   wbB64([{name:'Outlet Detailed',ws:sheetAt(rawRows,'A13',true)}]));
 t('①b ชีทที่ !ref เริ่มที่ A13 (แบบไฟล์จริง) อ่านได้เท่ากัน',
   at13.ok&&at13.r.rows.length===3,at13.ok?at13.r.rows.length:at13.err);

 /* ---------- ② ไฟล์แบบเดิมที่เจ้าของทำเอง (ไม่มีคอลัมน์ DT Code) ---------- */
 const oldHdr=['Route Description','Outlet Code','Outlet Name','PS Type','Is Perfect Store',
   'Availability','Visibility','Digitization','No of PS Months (L12M)','Gap to A Perfect',
   'Call to Action','GSV Contribution to DT'];
 const oldRows=[oldHdr,
   ['CT_HPC_211','9000001','ร้านสมมติ ก','PS Lite (A,D)','Yes','Green','NA','Green',3,0,'Drive IQ',0.001],
   ['CT_HPC_212','9000003','ร้านสมมติ ข','PS Full','No','Red','Amber','Red',1,6,'Drive AO & SO',0.003]];
 const R2=await ev(a=>window.__ps('perfect_store_AVD_BM7_BD_30.07.xlsx',a),
   wbB64([{name:'Sheet1',rows:oldRows}]));
 t('② ไฟล์เดิมที่ไม่มีคอลัมน์ DT Code ยังอ่านได้ครบทุกแถว',R2.ok&&R2.r.rows.length===2,
   R2.ok?R2.r.rows.length:R2.err);
 t('② และบอกตรง ๆ ว่าไฟล์นี้ไม่มีคอลัมน์ศูนย์ จึงอ่านทุกแถว',
   R2.ok&&/ไม่มีคอลัมน์ DT Code/.test(R2.log));
 t('② วันที่รอบ + BM ของไฟล์แบบเดิมไม่เปลี่ยน',R2.ok&&R2.rk==='2026-07-30'&&R2.r.bm===7,
   R2.ok?R2.rk+' BM'+R2.r.bm:'-');

 /* ---------- ③ มีคอลัมน์ศูนย์ แต่ไม่มีแถวของบีดีเลย ---------- */
 const R3=await ev(a=>window.__ps('ps_15.12.2026.xlsb',a),
   wbB64([{name:'Outlet Detailed',ws:sheetAt([HDR,
     row(2022,'CT_HPC_260','9000002','PS Nano','No','Red','NA','NA',0,4,'Drive IQ',0.002),
     row(2004,'CT_HPC_101','9000004','PS Nano','No','Red','NA','NA',0,2,'Drive IQ',0.004)])}]));
 t('③ ไม่มีแถวของบีดี ต้องบอกว่า "ไฟล์อ่านได้ปกติ แต่ไม่มีศูนย์ 2096"',
   !R3.ok&&/อ่านได้ปกติ แต่ไม่มีแถวของศูนย์บีดี/.test(R3.err),R3.err);
 t('③ …และบอกด้วยว่าในไฟล์มีศูนย์อะไรบ้าง (ไม่ใช่เงียบ)',
   !R3.ok&&/2 ศูนย์ เช่น/.test(R3.err)&&/2022/.test(R3.err),R3.err);
 t('③ ข้อความนี้ต้องไม่ใช่ข้อความ "ไม่ใช่ไฟล์ Perfect Store"',
   !R3.ok&&!/ไม่พบหัวตาราง/.test(R3.err));

 /* ---------- ④ ไม่ใช่ไฟล์ Perfect Store ---------- */
 const R4=await ev(a=>window.__ps('อะไรสักอย่าง.xlsx',a),
   wbB64([{name:'Sheet1',rows:[['ก','ข','ค'],[1,2,3]]}]));
 t('④ ไฟล์ที่ไม่ใช่ Perfect Store ยังขึ้นข้อความเดิม',
   !R4.ok&&/ไม่พบหัวตาราง Perfect Store/.test(R4.err),R4.err);

 /* ---------- ⑤ ชื่อไฟล์ไม่ได้บอกวัน → ถอยไปอ่าน "as of" ในไฟล์ ไม่ใช่วันนี้ ---------- */
 const R5=await ev(a=>window.__ps('PerfectStoreReport.xlsb',a),
   wbB64([{name:'Perfect Store Overview',rows:[['Perfect Store Overview'],['','as of 15.12.2026']]},
          {name:'Outlet Detailed',ws:sheetAt(rawRows)}]));
 t('⑤ ชื่อไฟล์ไม่มีวันที่ → ใช้บรรทัด as of ในไฟล์',R5.ok&&R5.rk==='2026-12-15',R5.ok?R5.rk:R5.err);
 t('⑤ …และบอกในล็อกว่าวันที่รอบมาจากไหน',R5.ok&&/วันที่รอบอ่านจาก บรรทัด as of ในไฟล์/.test(R5.log));

 /* ---------- ⑥ ถ้ามีหลายชีทที่เข้าเกณฑ์ ต้องเลือก Outlet Detailed ---------- */
 const R6=await ev(a=>window.__ps('ps_15.12.2026.xlsb',a),
   wbB64([{name:'Sale Route View (%NUM)',rows:[['Route Description','PS Type','GSV Contribution to DT','Outlet Code','Is Perfect Store'],
            ['CT_HPC_999','PS Nano','0.9','8888888','Yes']]},
          {name:'Outlet Detailed',ws:sheetAt(rawRows)}]));
 t('⑥ มีหลายชีทเข้าเกณฑ์ → เลือกชีท Outlet Detailed',
   R6.ok&&R6.r.rows.length===3&&/ชีท “Outlet Detailed”/.test(R6.log),
   R6.ok?R6.r.rows.length+' '+R6.r.rows.map(r=>r[1]).join(','):R6.err);

 /* ---------- ⑦ ช่องเลือกไฟล์ต้องรับ .xlsb ---------- */
 const acc=await ev(()=>({ps:document.getElementById('filePS').getAttribute('accept'),
   all:document.getElementById('fileAll').getAttribute('accept')}));
 t('⑦ ช่อง ⭐ Perfect Store รับ .xlsb',/\.xlsb/.test(acc.ps),acc.ps);
 t('⑦ ช่องอัพรวมทีเดียวรับ .xlsb',/\.xlsb/.test(acc.all),acc.all);

 /* ---------- ⑧ ตัวแยกประเภทต้องได้ ps ไม่ใช่ kpi ---------- */
 const sn=await ev(a=>{const buf=window.__b2a(a);return upSniff('ชื่อที่ไม่บอกอะไรเลย.xlsb',buf,buf.byteLength);},
   wbB64([{name:'Perfect Store Overview',rows:[['Perfect Store Overview']]},
          {name:'Sale Route View (%NUM)',rows:[['']]},
          {name:'Outlet Detailed',ws:sheetAt(rawRows)}]));
 t('⑧ ชื่อไฟล์ไม่ได้ช่วยเลย ก็ยังแยกออกว่าเป็น Perfect Store (ไม่ใช่ KPI)',
   sn.k==='ps'&&sn.how==='หัวตารางในไฟล์',JSON.stringify(sn));
 /* ⑧b ชีทที่ไม่มี object ต้องไม่ทำให้ตัวแยกประเภทตาบอด (ดูหมายเหตุที่ `__sniffP`) */
 const snP=await ev(a=>window.__sniffP('ชื่อที่ไม่บอกอะไรเลย.xlsb',a,'Sale Route View (%NUM)'),
   wbB64([{name:'Perfect Store Overview',rows:[['Perfect Store Overview']]},
          {name:'Outlet Detailed',ws:sheetAt(rawRows)}]));
 t('⑧b ชีทที่เปิดไม่ได้ ต้องไม่ทำให้แยกประเภทจากหัวตารางไม่ได้',
   snP.k==='ps'&&snP.how==='หัวตารางในไฟล์',JSON.stringify(snP));

 /* ---------- ⑨ อ่านแล้วต้องไม่ไปแตะส่วนอื่นของระบบ ---------- */
 const safe=await ev(a=>{
   const before=JSON.stringify({o:typeof ORDERS==='undefined'?null:ORDERS,
     s:typeof STOCKD==='undefined'?null:STOCKD,k:typeof KPI==='undefined'?null:KPI});
   window.__ps('ps_15.12.2026.xlsb',a);
   const after=JSON.stringify({o:typeof ORDERS==='undefined'?null:ORDERS,
     s:typeof STOCKD==='undefined'?null:STOCKD,k:typeof KPI==='undefined'?null:KPI});
   return before===after;},rawB64);
 t('⑨ อ่านไฟล์ Perfect Store แล้ว ORDERS / STOCKD / KPI ไม่ขยับสักไบต์',safe);

 /* ---------- ⑪ ตาข่าย: ไฟล์ที่ไม่มีคอลัมน์ศูนย์ และใหญ่เกินกว่าที่บีดีมีจริง ----------
    เคสจริงของเจ้าของ 19 ธ.ค. 69: หน้า Perfect Store ขึ้นสายของศูนย์อื่น และ PSTORE บวม 9.84 MB
    ⇒ ต้อง "ปฏิเสธแล้วบอกเหตุผล" ไม่ใช่เก็บเข้าระบบเงียบ ๆ */
 const manyRows=[oldHdr];
 for(let i=0;i<20050;i++)manyRows.push(['CT_HPC_'+(100+(i%300)),String(8000000+i),'ร้าน '+i,
   'PS Nano','No','Red','NA','NA',0,1,'Drive IQ',0.0001]);
 const R11=await ev(a=>window.__ps('ps_15.12.2026.xlsx',a),wbB64([{name:'Sheet1',rows:manyRows}]));
 t('⑪ ไฟล์ที่ใหญ่เกินกว่าศูนย์เดียวจะมีได้ ต้องไม่ถูกเก็บเข้าระบบ',!R11.ok,R11.ok?('เก็บไป '+R11.r.rows.length+' ร้าน'):'');
 t('⑪ …และต้องบอกเหตุผล + บอกให้รีเฟรชหน้าเว็บ',
   !R11.ok&&/หลายศูนย์รวมกัน/.test(R11.err)&&/รีเฟรช/.test(R11.err),R11.err);
 t('⑪ …และบอกว่ายังไม่บันทึกอะไรทั้งนั้น',!R11.ok&&/ยังไม่บันทึกอะไรทั้งนั้น/.test(R11.err));

 /* ---------- ⑩ ไฟล์จริง (ต้องใส่ผ่าน env — มีชื่อร้านลูกค้า) ---------- */
 if(REAL&&fs.existsSync(REAL)){
   const nm=path.basename(REAL);
   const t0=Date.now();
   const big=fs.readFileSync(REAL).toString('base64');
   const RR=await ev(a=>{const t=performance.now();const r=window.__ps(a.n,a.b);
     r.ms=Math.round(performance.now()-t);return r;},{n:nm,b:big});
   t('⑩ ไฟล์จริง: อ่านได้ ไม่ throw',RR.ok,RR.err||'');
   if(RR.ok){
     t('⑩ ไฟล์จริง: ได้ร้านของบีดี 2,333 ร้าน',RR.r.rows.length===2333,RR.r.rows.length);
     t('⑩ ไฟล์จริง: วันที่รอบ = 2026-12-15',RR.rk==='2026-12-15',RR.rk);
     t('⑩ ไฟล์จริง: ไม่มีร้านของศูนย์อื่นหลุดเข้ามา (สายขึ้นต้นด้วย CT_/KA_/TL_ เท่านั้น)',
       RR.r.rows.every(r=>/^(CT|KA|TL)_HPC_(21[1-7]|222|29[79]|219)$/.test(r[0])),
       [...new Set(RR.r.rows.map(r=>r[0]))].sort().join(' '));
     t('⑩ ไฟล์จริง: ใช้เวลาอ่านในเบราว์เซอร์เท่าไร (บอกไว้ ไม่ได้ตัดสินผ่าน/ตก)',true,RR.ms+' ms');
   }
   t('⑩ ไฟล์จริง: ใช้เวลาทั้งรอบ (รวมส่งไฟล์เข้าเบราว์เซอร์)',true,(Date.now()-t0)+' ms');
 }else t('⑩ ไฟล์จริง — ข้าม (ตั้ง PS_FILE=/path/....xlsb เพื่อทดสอบกับไฟล์จริง)',true);

 t('ไม่มี error ในหน้าเว็บตลอดการเทส',errs.length===0,errs.join(' | '));

 await b.close();
 let bad=0;A.forEach(([ok,n,x])=>{if(!ok)bad++;console.log((ok?'  ✓ ':'  ✗ ')+n+(x?' → '+x:''));});
 console.log(bad?('\nFAIL '+bad+' / '+A.length):('\nALL PASS ('+A.length+' checks)'));
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
