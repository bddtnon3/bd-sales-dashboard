/* 💸 DT Discount — ไฟล์เดียวถือได้หลายรายการ + เพดานของแถมรวม + ความสดของข้อมูล
 *
 * เจ้าของแจ้ง 4 ธ.ค. 69 พร้อมรูปหน้าตั้งโปร (บรีสเอกเซล 6X1250 ทั้ง 4 สูตร):
 *   "ในส่วนของโปรแถมมันเลือกได้แค่รายการเดียวทั้งของแถมของขาย ลองตรวจสอบว่ามันทำหลายรายการได้ไหม
 *    เพราะเวลาตั้งทีนึงเราตั้งหลายตัวมากในรายการแถมและขาย
 *    และตอนอ่านคู่มือมันน่าจะบอกให้เราอัพ outlet pjp master และ stock inquiry II ด้วยทุกครั้ง
 *    ก่อนเราจะทำไฟล์ คุณได้ดึงข้อมูลอัพเดตมาใส่ในเวปนี้อัตโนมัติให้ผมเลยไหม"
 *
 * วัดจากรูปแบบไฟล์จริงของ dcode (tools/dtdiscount/NOTES.md ข้อ 4-5) ก่อนเขียนโค้ด:
 *   · 1 แถว = 1 รหัสร้าน × 1 ขั้น × 1 รายการ · เพดาน 50,000 แถว/ไฟล์
 *   · จำนวนแถว = ร้าน × ขั้น × **จำนวนโปรที่ติ๊ก** ⇒ มาโครเองก็ใส่หลายโปรในไฟล์เดียวได้
 *   · ช่อง Product Hierarchy value ถือ **รหัสเดียว** ⇒ "ซื้อคละสูตรรวมยอด" ทำไม่ได้
 *     ต้องแยกรายการ แล้วลูกค้าซื้อครบในแต่ละรหัสเอง — หน้าเว็บต้องพูดออกมา ไม่ใช่ออกไฟล์เงียบ ๆ
 *   · ของแถมทุกชิ้นเป็นเงินของศูนย์เอง (บริษัทไม่คืนให้) ⇒ หลายรายการที่แถมรหัสเดียวกัน
 *     กินของจากคลังก้อนเดียวกัน ต้องรวมข้ามรายการก่อนเทียบ
 *   · ข้อ 7: มาโครต้องวาง Outlet & PJP Master + Stock Inquiry II ใหม่ทุกครั้ง · เว็บไม่ต้อง
 *     เพราะอ่านของที่อัปไว้แล้ว — แต่ "ของที่อัปไว้แล้ว" เก่าได้ จึงต้องบอกวันที่ออกมา
 *
 * ⛔ รหัสสินค้า/ชื่อร้านสมมติทั้งหมด — รีโปเป็นสาธารณะ
 * ต้องติดตั้งก่อน: npm i --no-save playwright-core
 */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();
const ORIGIN='https://bd-dtm.test/';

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

 /* ---------- ข้อมูลตั้งต้น ----------
    เลียนรูปที่เจ้าของส่งมา: แบรนด์เดียว 4 สูตร อยู่ทั้งคลังขายและคลังแถม
      B0001 ลังละ 6 · B0002 ลังละ 6 · B0003 ลังละ 6 · B0004 ลังละ 6
    ของแถมอีกตัวที่ "ของน้อย" ไว้ทดสอบเพดานรวม: F0009 ลังละ 6 เหลือ 2 ลัง = 12 ชิ้น
    ร้าน 4 ร้าน Active ทั้งหมด                                                      */
 await ev(()=>{
   document.getElementById('login').classList.add('hidden');
   document.getElementById('app').classList.remove('hidden');
   window.Chart=function(){return{destroy(){}}};
   window.alert=m=>{window.__alert=String(m);};
   window.confirm=()=>true;
   window.__posts=[];
   window.__xl=null;
   window.XLSX={utils:{
     book_new:()=>({SheetNames:[],Sheets:{}}),
     aoa_to_sheet:a=>({__aoa:a}),
     book_append_sheet:(wb,ws,nm)=>{wb.SheetNames.push(nm);wb.Sheets[nm]=ws;}},
     writeFile:(wb,fn)=>{window.__xl={fn:fn,sheet:wb.SheetNames[0],
       aoa:wb.Sheets[wb.SheetNames[0]].__aoa};}};
   window.bdPost=async(u,bb)=>{window.__posts.push({u:u,b:bb});
     return {ok:true,status:200,json:async()=>({ok:true})};};
   S.user={id:'sup',role:'sup',name:'หัวหน้าเซลล์'};
   MASTER={items:{},det:{B0001:{ps:6},B0002:{ps:6},B0003:{ps:6},B0004:{ps:6},F0009:{ps:6}}};
   const sale=(c,n,i)=>({c:c,n:n,wh:'sale',d:'',e:'',h:'',i:i,lo:0,v:0,j:0,cat:'HOME',br:'BREEZE'});
   const gift=(c,n,i)=>({c:c,n:n,wh:'gift',d:'',e:'',h:'',i:i,lo:0,v:0,j:0,cat:'HOME',br:'BREEZE'});
   STOCKD={date:'2026-12-04',src:'dcode',up:Date.now(),names:{},rows:[
     sale('B0001','บรีสทดสอบ ขาว 6X1250 กรัม','244/1'),
     sale('B0002','บรีสทดสอบ ชมพู 6X1250 กรัม','200/0'),
     sale('B0003','บรีสทดสอบ ม่วง 6X1250 กรัม','180/0'),
     sale('B0004','บรีสทดสอบ ฟ้า 6X1250 กรัม','150/0'),
     gift('B0001','บรีสทดสอบ ขาว 6X1250 กรัม','67/1'),
     gift('B0002','บรีสทดสอบ ชมพู 6X1250 กรัม','63/1'),
     gift('B0003','บรีสทดสอบ ม่วง 6X1250 กรัม','32/0'),
     gift('B0004','บรีสทดสอบ ฟ้า 6X1250 กรัม','20/0'),
     gift('F0009','ของแถมที่มีน้อย 6X1','2/0')]};
   if(typeof stkBust==='function')stkBust();
   PJP={out:{
     T001:{n:'ร้านทดสอบ หนึ่ง',t:'TEST - SMALL',rt:'209611',st:'Active',up:Date.now()},
     T002:{n:'ร้านทดสอบ สอง',t:'TEST - SMALL',rt:'209611',st:'Active',up:Date.now()},
     T003:{n:'ร้านทดสอบ สาม',t:'TEST - SMALL',rt:'209611',st:'Active',up:Date.now()},
     T004:{n:'ร้านทดสอบ สี่',t:'TEST - SMALL',rt:'209611',st:'Active',up:Date.now()}},
     plan:{},done:{},cfg:{}};
   DTD={items:{},del:{},up:0};
   switchTab('dtd');
 });

 /* ตั้งโปรหนึ่งตัวให้ครบ: ซื้อ B0001 ครบ 11 ชิ้น แถม B0001 3 ชิ้น 1 ขั้น · ร้านทั้ง 4 */
 const setup=async()=>ev(()=>{
   DT.list=[];DT.id="";DT.ty={};DT.ln={};DT.man="";DT.ex="";
   DT.f.gt='F';DT.f.gc='B0001';DT.f.gn='บรีสทดสอบ ขาว 6X1250 กรัม';
   DT.f.gv=3;DT.f.gvU='pc';DT.f.steps=1;DT.f.fe='N';
   DT.f.bt='Q';DT.f.buy='B0001';DT.f.bn='บรีสทดสอบ ขาว 6X1250 กรัม';
   DT.f.min=11;DT.f.minU='pc';DT.f.nm='';
   DT.ty['TEST - SMALL']=1;
   DT.ver='V2';
   renderDtd();
   return {shops:dtCodes().codes.length};});
 const st0=await setup();
 t('ตั้งต้น: ร้านที่เลือก 4 ร้าน',st0.shops===4,st0.shops);

 /* ================= ① ตะกร้าว่าง = พฤติกรรมเดิมทุกประการ ================= */
 const one=await ev(()=>{const R=dtRows('V2'),K=dtCheckAll();
   return {rows:R.body.length,n:K.n,many:K.many,err:K.err.length,
     head:R.head.join('|'),first:R.body[0]};});
 t('ตะกร้าว่าง → ไฟล์คือฟอร์มที่กรอกอยู่ (1 รายการ)',one.n===1&&one.many===false,one.n+' รายการ');
 t('ตะกร้าว่าง → จำนวนแถวเท่าเดิม (4 ร้าน × 1 ขั้น)',one.rows===4,one.rows+' แถว');
 t('หัวตาราง V2 ยังเป็นของมาโครเป๊ะ',
   one.head==='Discount Code|Outlet Code*|Product Hierarchy level|Product Hierarchy value|Min Buy*|Buy Type*|Get Type*|Get Value*|Product Code|UOM|For Every|Start Date*|End Date*');
 t('แถวแรกถือรหัสที่ต้องซื้อและรหัสของแถมถูกช่อง',
   one.first[3]==='B0001'&&one.first[8]==='B0001'&&one.first[4]===11&&one.first[7]===3,
   JSON.stringify(one.first));

 /* ================= ② เพิ่มหลายรายการเข้าไฟล์เดียว ================= */
 const add=await ev(()=>{
   /* กด ➕ จากในลิสต์ค้นหา — เอากฎของฟอร์มไปใช้กับอีก 3 สูตร (งานจริงของซุป) */
   dtAddCode('gc','B0002','บรีสทดสอบ ชมพู 6X1250 กรัม');
   dtAddCode('gc','B0003','บรีสทดสอบ ม่วง 6X1250 กรัม');
   dtAddCode('gc','B0004','บรีสทดสอบ ฟ้า 6X1250 กรัม');
   const R=dtRows('V2'),K=dtCheckAll();
   return {n:K.n,many:K.many,rows:R.body.length,
     gcs:R.body.map(r=>r[8]).filter((v,i,a)=>a.indexOf(v)===i).join(','),
     list:(DT.list||[]).map(f=>f.gc).join(','),
     nm:(DT.list||[]).map(f=>f.nm).join(' | ')};});
 t('กด ➕ ในลิสต์ → เข้าตะกร้าเป็นอีกรายการ',add.n===3&&add.many===true,add.n+' รายการ');
 t('ไฟล์เดียวถือของแถมหลายรหัสได้',add.gcs==='B0002,B0003,B0004',add.gcs);
 t('จำนวนแถว = ร้าน × ขั้น × รายการ (4 × 1 × 3)',add.rows===12,add.rows+' แถว');
 t('ตั้งชื่อรายการให้เองถ้าไม่ได้ตั้ง',/แถม/.test(add.nm),add.nm.slice(0,70));

 /* ➕ จากปุ่มใหญ่ใต้ฟอร์ม — เพิ่มตัวที่กรอกค้างอยู่ แล้ว **คงทุกอย่างไว้ยกเว้นรหัสสินค้า**
    เจ้าของสั่ง 7 ธ.ค. 69: *"พอกด add ไปรายการนึง มันจะล้างค่าที่ใส่ไว้หมด ผมยังอยากให้คงไว้
    พวกสินค้าที่ขึ้นให้กดเลือก จำนวนของแถม ของขายหลัก"* — งานจริงคือแบรนด์เดียวหลายสูตร
    เงื่อนไขเหมือนกันทุกสูตร ต่างแค่รหัส ⇒ ล้างจำนวนทิ้งคือทำให้พิมพ์ซ้ำทุกรอบ */
 const add2=await ev(()=>{
   DT.f.gc='B0001';DT.f.gn='บรีสทดสอบ ขาว 6X1250 กรัม';DT.f.gv=3;
   DT.f.buy='B0001';DT.f.bn='บรีสทดสอบ ขาว';DT.f.min=11;
   DT.f.steps=1;DT.f.fe='N';DT.fq='บรีส';DT.pq='บรีส';
   dtAdd();
   return {n:(DT.list||[]).length,buy:DT.f.buy,gc:DT.f.gc,bn:DT.f.bn,gn:DT.f.gn,
     min:DT.f.min,gv:DT.f.gv,steps:DT.f.steps,fe:DT.f.fe,fq:DT.fq,pq:DT.pq,
     shops:Object.keys(DT.ty||{}).filter(k=>DT.ty[k]).join(','),d1:DT.f.d1,
     list:!!document.getElementById('dtFreeList')};});
 t('➕ ปุ่มใหญ่ เพิ่มตัวที่กรอกค้างเข้าไฟล์',add2.n===4,add2.n+' รายการ');
 t('…ล้างเฉพาะรหัสสินค้า (ซื้อ/แถม) เพื่อเลือกสูตรถัดไป',
   !add2.buy&&!add2.gc&&!add2.bn&&!add2.gn,JSON.stringify([add2.buy,add2.gc]));
 t('…แต่ "จำนวนของขายหลัก" กับ "จำนวนของแถม" ต้องคงอยู่ ไม่ต้องพิมพ์ซ้ำ',
   String(add2.min)==='11'&&String(add2.gv)==='3',add2.min+' / '+add2.gv);
 t('…ขั้นบันไดและโควต้าต่อบิล ก็คงอยู่',String(add2.steps)==='1'&&add2.fe==='N',add2.steps+' / '+add2.fe);
 t('…คำที่พิมพ์ค้นหาไว้ไม่ถูกล้าง ลิสต์จึงไม่กลับไปเริ่มใหม่',
   add2.fq==='บรีส'&&add2.pq==='บรีส',add2.fq+' / '+add2.pq);
 t('…และลิสต์สินค้ายังอยู่บนหน้าจอ กดสูตรถัดไปได้ทันที',add2.list===true);
 t('…ร้านและวันที่ใช้ร่วมกันทั้งไฟล์ จึงไม่ถูกล้าง',
   add2.shops==='TEST - SMALL'&&!!add2.d1,add2.shops+' · '+add2.d1);

 /* ================= ③ เพดานของแถม "รวมข้ามรายการ" ================= */
 /* 4 รายการ แถมคนละรหัส ของเยอะ → พอ · เปลี่ยนให้ 3 รายการแถม F0009 ตัวเดียวกัน (มี 12 ชิ้น)
    3 รายการ × 3 ชิ้น × 1 ขั้น × 4 ร้าน = 36 ชิ้น > 12 ⇒ ต้องเตือน และต้องบอกว่า "รวมกัน" */
 const sum=await ev(()=>{
   DT.list.forEach((f,i)=>{if(i<3){f.gc='F0009';f.gn='ของแถมที่มีน้อย 6X1';}});
   const S=dtFreeSum(),K=dtCheckAll();
   const r=S.rows.filter(x=>x.c==='F0009')[0]||null;
   return {need:r?r.need:null,have:r?r.have:null,short:r?r.short:null,n:r?r.n:null,
     warn:K.warn.join(' || '),rows:S.rows.length};});
 t('รวมของแถมรหัสเดียวกันข้ามรายการ (3 รายการ × 3 ชิ้น × 4 ร้าน = 36)',sum.need===36,sum.need);
 t('เทียบกับของในคลังจริง (2 ลัง × 6 = 12 ชิ้น)',sum.have===12,sum.have);
 t('บอกว่าขาดเท่าไหร่ ไม่ใช่แค่บอกว่าไม่พอ',sum.short===24,sum.short);
 t('คำเตือนบอกว่าเป็นของหลายรายการรวมกัน',
   /อาจไม่พอ/.test(sum.warn)&&/3 รายการ/.test(sum.warn),sum.warn.slice(0,150));

 /* ไม่จำกัดโควต้า = คิดเพดานไม่ได้ → ต้องนับแยก ไม่ใช่ 0 (ไม่รู้ ≠ ศูนย์) */
 const open=await ev(()=>{
   DT.list[3].fe='Y';
   const S=dtFreeSum();
   return {open:S.open.length,inRows:S.rows.filter(r=>r.c===DT.list[3].gc).length,
     html:dtFreeSumHtml()};});
 t('รายการที่ไม่จำกัดโควต้า ถูกนับแยก ไม่เอาไปรวมเป็นตัวเลข',open.open===1,open.open);
 t('…และพูดออกมาว่าคิดเพดานไม่ได้ (ไม่ใช่ศูนย์)',
   /ไม่จำกัดโควต้า/.test(open.html)&&/ไม่ใช่ศูนย์/.test(open.html));

 /* ================= ④ กับดัก: กรอกค้างไว้แล้วลืมกด ➕ ================= */
 const left=await ev(()=>{
   DT.list[3].fe='N';
   DT.f.buy='B0002';DT.f.bn='บรีสทดสอบ ชมพู';DT.f.gc='B0002';DT.f.gv=3;DT.f.min=11;
   const K=dtCheckAll();
   return {warn:K.warn.join(' || '),n:K.n};});
 t('กรอกฟอร์มค้างไว้แล้วยังไม่กด ➕ → เตือนว่าตัวนี้จะไม่ลงไฟล์',
   /ยังไม่ได้กด ➕/.test(left.warn),left.warn.slice(0,120));
 t('…และไม่แอบเอาไปรวมในไฟล์ให้เอง',left.n===4,left.n+' รายการ');

 /* ================= ⑤ แก้ / ลบ รายการในตะกร้า ================= */
 const edit=await ev(()=>{
   DT.f.buy='';DT.f.gc='';DT.f.min=0;DT.f.gv=0;
   const before=DT.list.length;
   dtEditRow(0);
   const afterEdit={n:DT.list.length,buy:DT.f.buy,gc:DT.f.gc};
   dtAdd();
   const back=DT.list.length;
   dtDrop(0);
   return {before:before,afterEdit:afterEdit,back:back,after:DT.list.length};});
 t('✏️ เอารายการกลับขึ้นมาแก้ในฟอร์ม (ถอดออกจากตะกร้า)',
   edit.afterEdit.n===3&&!!edit.afterEdit.buy,edit.afterEdit.n+' รายการ · ซื้อ '+edit.afterEdit.buy);
 t('…แก้เสร็จกด ➕ ใส่กลับได้',edit.back===4,edit.back);
 t('🗑 ลบรายการเดียวออกได้ ไม่กระทบตัวอื่น',edit.after===3,edit.after);

 /* ================= ⑥ ข้อจำกัดจริงของ dcode ต้องพูดออกมา ================= */
 const say=await ev(()=>({html:dtListHtml()}));
 t('บอกว่า dcode นับทีละรหัส — ซื้อคละสูตรรวมยอดกันไม่ได้',
   /ทีละรหัสสินค้า/.test(say.html)&&/คละสูตร/.test(say.html));
 t('ตารางรายการโชว์ทุกตัวก่อนกดดาวน์โหลด',
   (say.html.match(/<tr/g)||[]).length>=4,(say.html.match(/<tr/g)||[]).length+' แถว');

 /* ================= ⑦ ออกไฟล์จริง — ทุกรายการต้องลงไฟล์ ================= */
 const xl=await ev(()=>{
   DT.f.buy='';DT.f.bn='';DT.f.gc='';DT.f.gn='';DT.f.min=0;DT.f.gv=0;   /* เคลียร์ฟอร์มค้าง */
   DT.list.forEach((f,i)=>{f.gc='B000'+(i+1);f.gn='บรีสทดสอบ';f.gv=3;f.fe='N';});
   window.__xl=null;dtXlsx('V2');
   const a=window.__xl;
   return a?{rows:a.aoa.length-1,sheet:a.sheet,fn:a.fn,
     gcs:a.aoa.slice(1).map(r=>r[8]).filter((v,i,x)=>x.indexOf(v)===i).join(','),
     outs:a.aoa.slice(1).map(r=>r[1]).filter((v,i,x)=>x.indexOf(v)===i).length}
     :{rows:0,err:window.__alert};});
 t('ดาวน์โหลดแล้วได้ทุกรายการในไฟล์เดียว (3 รายการ × 4 ร้าน = 12 แถว)',xl.rows===12,
   xl.rows+' แถว · '+(xl.err||''));
 t('ของแถมครบทุกรหัสในไฟล์เดียว',xl.gcs==='B0001,B0002,B0003',xl.gcs);
 t('ร้านครบทั้ง 4 ร้าน',xl.outs===4,xl.outs);
 t('ชื่อไฟล์เป็น ASCII (Chromium ตัดชื่อไทยทิ้งทั้งนามสกุล)',
   /^[\x20-\x7E]+\.xlsx$/.test(xl.fn||'')&&/DT.Discount.V2/.test(xl.fn||''),xl.fn);

 /* ================= ⑧ บันทึก — ยิงทีละใบ ไม่เปลี่ยนรูปร่างที่เก็บ ================= */
 const save=await ev(async()=>{
   window.__posts=[];
   await dtSave();
   const p=window.__posts;
   return {n:p.length,urls:p.map(x=>x.u).filter((v,i,a)=>a.indexOf(v)===i).join(','),
     acts:p.map(x=>x.b.act).filter((v,i,a)=>a.indexOf(v)===i).join(','),
     ids:p.map(x=>x.b.id).filter((v,i,a)=>a.indexOf(v)===i).length,
     keys:p.length?Object.keys(p[0].b.item).sort().join(','):'',
     stored:Object.keys(dtOk().items||{}).length};});
 t('บันทึกทั้งชุด → ยิงทีละรายการผ่าน /api/dtd',
   save.n===3&&save.urls==='/api/dtd'&&save.acts==='save',save.n+' ครั้ง · '+save.urls);
 t('แต่ละรายการได้ id ของตัวเอง ไม่ทับกัน',save.ids===3,save.ids);
 t('รูปร่างที่เก็บไม่เปลี่ยน (ของเดิมยังอ่านได้ ไม่ต้องย้ายข้อมูล)',
   save.keys==='bt,buy,d1,d2,dc,fe,gc,gt,gv,gvU,m,min,minU,nm,sel,steps,ver',save.keys);
 t('เก็บเข้าระบบครบ 3 ใบ',save.stored===3,save.stored);

 /* ================= ⑨ ความสดของข้อมูล — ตอบคำถามข้อสองของเจ้าของ ================= */
 const src=await ev(()=>{
   const fresh=dtSrcHtml();
   const old=(()=>{const was=STOCKD.up;
     STOCKD.up=Date.now()-5*86400000;const h=dtSrcHtml();STOCKD.up=was;return h;})();
   const none=(()=>{const was=STOCKD;STOCKD={rows:[],up:0};const h=dtSrcHtml();STOCKD=was;return h;})();
   return {fresh:fresh,old:old,none:none};});
 t('บอกวันที่ไฟล์สต็อก และจำนวนรายการ',
   /ไฟล์สต็อก/.test(src.fresh)&&/วันนี้/.test(src.fresh),src.fresh.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,90));
 t('บอกวันที่ไฟล์ร้าน + จำนวนร้าน',
   /ไฟล์ร้าน/.test(src.fresh)&&/4 ร้าน/.test(src.fresh));
 t('บอกว่าไม่ต้องวางไฟล์ใหม่เหมือนมาโคร',/ไม่ต้องวางใหม่เหมือนตอนใช้มาโคร/.test(src.fresh));
 t('…และบอกตรง ๆ ว่าระบบไม่ได้ไปดึงเองจาก dcode (ไม่เคลมเกินจริง)',
   /ไม่ได้ไปดึงเองจาก dcode/.test(src.fresh));
 t('ไฟล์สต็อกเก่าเกิน 2 วัน → เตือน เพราะเลขของแถมยืนอยู่บนไฟล์นี้',
   /เก่ากว่า/.test(src.old)&&/dt-src warn/.test(src.old),
   src.old.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,110));
 t('ยังไม่มีไฟล์สต็อกเลย → บอกให้อัพ ไม่ใช่ขึ้นศูนย์เฉย ๆ',
   /ยังไม่มี/.test(src.none)&&/อัพไฟล์สต็อก/.test(src.none));

 /* ================= ⑩ อ่านอย่างเดียว / สิทธิ์ ================= */
 const ro=await ev(()=>{
   const before=JSON.stringify({DTD:DTD,STOCKD:STOCKD,PJP:PJP,MASTER:MASTER});
   window.__posts=[];
   dtCheckAll();dtFreeSum();dtListHtml();dtFreeSumHtml();dtSrcHtml();dtRows('V1');dtRows('V2');
   return {same:before===JSON.stringify({DTD:DTD,STOCKD:STOCKD,PJP:PJP,MASTER:MASTER}),
     posts:window.__posts.length};});
 t('วาดและคำนวณทุกอย่าง ข้อมูลเดิมไม่ขยับแม้แต่ไบต์เดียว',ro.same);
 t('…และไม่ยิงอะไรขึ้นเซิร์ฟเวอร์',ro.posts===0,ro.posts);
 const perm=await ev(()=>{
   const was=S.user;S.user={id:'209611',role:'sales',code:'209611',name:'CT11'};
   window.__alert='';const n0=(DT.list||[]).length;
   dtAdd();dtAddCode('gc','B0002','x');dtDrop(0);dtEditRow(0);
   const out={alert:window.__alert,n:(DT.list||[]).length};
   S.user=was;return out;});
 t('บัญชีที่ไม่มีสิทธิ์ เรียกฟังก์ชันตรง ๆ ก็เพิ่ม/ลบไม่ได้',perm.n===3,perm.n);
 t('…และขึ้นข้อความตามบ้าน ไม่เล่าว่าใครมีสิทธิ์',
   perm.alert==='บัญชีนี้แก้ส่วนนี้ไม่ได้',perm.alert);

 /* ================= ⑪ มือถือ 390px ================= */
 await pg.setViewportSize({width:390,height:844});
 await ev(()=>renderDtd());
 const m=await ev(()=>{
   const sc=document.documentElement.scrollWidth-document.documentElement.clientWidth;
   const small=[...document.querySelectorAll('#dtdBody button')]
     .filter(b=>b.offsetParent&&b.getBoundingClientRect().height<40).length;
   const card=document.querySelector('#dtdBody .panel');
   const cr=card?card.getBoundingClientRect():null;
   const over=[...document.querySelectorAll('#dtdBody .dt-step,#dtdBody .dt-src')]
     .filter(e=>cr&&e.getBoundingClientRect().right>cr.right+1).length;
   return {sc:sc,small:small,over:over};});
 t('ที่ 390px หน้าไม่เลื่อนแนวนอน',m.sc<=0,m.sc);
 t('ทุกกล่องอยู่ในกรอบการ์ด ไม่ล้นขอบ',m.over===0,m.over);
 t('ปุ่มทุกปุ่มสูงอย่างน้อย 40px (ขนาดนิ้ว)',m.small===0,m.small);

 t('ไม่มี error ในหน้าเว็บตลอดการเทส',errs.length===0,errs.join(' | '));

 await b.close();
 let bad=0;A.forEach(([okk,n,x])=>{if(!okk)bad++;console.log((okk?'  ✓ ':'  ✗ FAIL: ')+n+(x?' → '+x:''));});
 console.log(bad?('\n'+bad+' FAILED of '+A.length):('\nALL PASS ('+A.length+' checks)'));
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
