/* 💸 DT Discount — ตั้งโปรของศูนย์เอง แล้วสร้างไฟล์ไปอัพ dcode
 *
 * เจ้าของสั่ง 30 พ.ย. 69: *"อยู่ในส่วน 2nd sale ขึ้นว่า DT Discount สร้างเวปเทสเลย
 * ทำปุ่มให้กดง่ายขึ้นตัวเลือกให้จับ จับตัดอักษรละเอียด ศึกษาปุ่มเสิจในเวปดูแล้ว
 * ดันขึ้นเวปจริงได้เลย"*
 *
 * 🔑 สิ่งที่เทสต์นี้กันไว้ เป็นกฎที่วัดจากมาโคร V2.3.1 + คู่มือจริง (tools/dtdiscount/NOTES.md):
 *    ① หัวตารางไฟล์ต้องตรงตัวอักษรกับชีท V1/V2 ของมาโคร
 *    ② dcode ไม่รองรับ "ครบ xx ชิ้น + รวมยอดทั้งบิล" — ต้องกันไว้ ไม่ใช่ปล่อยไปเด้งทีหลัง
 *    ③ ไฟล์กรอกเป็น "ชิ้น" ล้วน — ลังต้องแปลงด้วยขนาดลังของรหัสนั้น · ไม่รู้ = หยุด ห้ามเดา
 *    ④ ขั้นบันไดคูณเฉพาะของแถม · ส่วนลด % ไม่กางขั้น
 *    ⑤ "อาจแถมสูงสุดกี่ชิ้น" ต้องคิดให้ (มาโครไม่คิด) และไม่จำกัดโควต้า = ไม่รู้ ไม่ใช่ 0
 *    ⑥ หน้านี้อ่านอย่างเดียว — ข้อมูลเดิมทุกก้อนต้องเหมือนเดิมเป๊ะหลังกดทุกปุ่ม
 * ⛔ ข้อมูลตัวอย่างสร้างขึ้นเองทั้งหมด (รหัสสมมติ ชื่อร้านสมมติ) — รีโปเป็นสาธารณะ
 * ต้องติดตั้งก่อน: npm i --no-save playwright-core
 */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const XLSX=require('xlsx');
const ROOT=path.resolve(__dirname,'..','..');
const PAGE=path.join(ROOT,'public','index.html');
const BROWSER=require('./_chrome.cjs').chromePath();
const ORIGIN='https://bd-dtd.test/';

(async()=>{
 const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
 const ctx=await b.newContext({viewport:{width:1280,height:900},timezoneId:'Asia/Bangkok'});
 const pg=await ctx.newPage();
 const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
 const html=fs.readFileSync(PAGE,'utf8');
 await pg.route(ORIGIN+'**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}));
 await pg.goto(ORIGIN,{waitUntil:'domcontentloaded'});
 /* ไลบรารี XLSX ตัวจริงจาก node_modules — ใช้ "อ่าน" ไฟล์ผลอัพจาก dcode (§⑪)
    ส่วนขา "เขียนไฟล์" ยังใช้ตัวปลอมด้านล่าง เพื่อจับหัวตาราง/เนื้อแถวที่เว็บเจนออกมา */
 await pg.addScriptTag({path:require.resolve('xlsx/dist/xlsx.full.min.js')});
 const A=[];const t=(n,c,x)=>A.push([!!c,n,x===undefined?'':String(x)]);
 const ev=(f,a)=>pg.evaluate(f,a);

 /* ---------- ข้อมูลตั้งต้น (สมมติทั้งหมด) ----------
    คลังขาย Sound: 60100012 (ลังละ 12) · 60200072 (ลังละ 72) · 60300000 (ไม่รู้ขนาดลัง)
    คลังแถม Free : 60900012 (ลังละ 12, 5 ลัง = 60 ชิ้น) · 60910008 (ลังละ 8) · 60920000 (เหลือ 0 ไม่ต้องขึ้น)
    ของแถมที่ไม่ใช่ Unilever: G0000009 อยู่คลังขาย (กฎของ dcode)
    ร้าน 6 ร้าน 2 ประเภท 2 สาย + 1 ร้าน Inactive                                         */
 await ev(()=>{
   document.getElementById('login').classList.add('hidden');
   document.getElementById('app').classList.remove('hidden');
   window.Chart=function(){return{destroy(){}}};
   window.alert=m=>{window.__alert=String(m);};
   window.confirm=()=>true;
   window.__posts=[];
   /* XLSX ตัวจริงโหลดจาก CDN ซึ่งในเทสต์ไปไม่ถึง — ใส่ตัวปลอมที่จดว่าเขียนอะไรลงไฟล์
      จะได้ตรวจหัวตาราง/เนื้อแถว/ชื่อไฟล์ได้ โดยไม่ต้องพึ่งไลบรารีภายนอก */
   window.__xl=null;
   /* ⚠️ ขา "อ่าน" ใช้ไลบรารีตัวจริงที่เพิ่งใส่เข้าไป (read / sheet_to_json)
      ขา "เขียน" เป็นตัวปลอม เพื่อจับว่าเว็บเจนหัวตาราง/แถว/ชื่อไฟล์อะไรออกมา */
   window.__XR=window.XLSX;
   window.XLSX={utils:{
     book_new:()=>({SheetNames:[],Sheets:{}}),
     aoa_to_sheet:a=>({__aoa:a}),
     book_append_sheet:(wb,ws,nm)=>{wb.SheetNames.push(nm);wb.Sheets[nm]=ws;},
     sheet_to_json:(ws,o)=>window.__XR.utils.sheet_to_json(ws,o)},
     read:(b,o)=>window.__XR.read(b,o),
     writeFile:(wb,fn)=>{window.__xl={fn:fn,sheet:wb.SheetNames[0],
       aoa:wb.Sheets[wb.SheetNames[0]].__aoa};}};
   window.bdPost=async(u,b)=>{window.__posts.push({u:u,b:b});
     return {ok:true,status:200,json:async()=>({ok:true})};};
   S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
   MASTER={items:{60100012:'สินค้าทดสอบ 60100012',60200072:'สินค้าทดสอบ 60200072'},
     det:{60100012:{ps:12},60200072:{ps:72},60900012:{ps:12},60910008:{ps:8},G0000009:{ps:1}}};
   STOCKD={date:'2026-11-30',src:'dcode',up:Date.now(),names:{},rows:[
     {c:'60100012',n:'โอโมน้ำ ทดสอบ 6X1300มล',wh:'sale',d:'',e:'',h:'',i:'40/0',lo:0,v:0,j:0,po:'',cat:'HOME',br:'OMO'},
     {c:'60200072',n:'ซิตร้าทดสอบเซรั่ม 12X6X10ML',wh:'sale',d:'',e:'',h:'',i:'10/0',lo:0,v:0,j:0,cat:'SKIN',br:'CITRA'},
     {c:'60300000',n:'สินค้าที่ไม่รู้ขนาดลัง 1X1',wh:'sale',d:'',e:'',h:'',i:'7/0',lo:0,v:0,j:0,cat:'',br:''},
     {c:'G0000009',n:'พัดลมพรีเมียมทดสอบ',wh:'sale',d:'',e:'',h:'',i:'3/0',lo:0,v:0,j:0,cat:'',br:''},
     {c:'60900012',n:'โอโมน้ำ ทดสอบแถม 6X1300มล',wh:'gift',d:'',e:'',h:'',i:'5/0',lo:0,v:0,j:0,cat:'HOME',br:'OMO'},
     {c:'60910008',n:'บรีสน้ำ ทดสอบแถม 8X450มล',wh:'gift',d:'',e:'',h:'',i:'2/3',lo:0,v:0,j:0,cat:'HOME',br:'BREEZE'},
     {c:'60920000',n:'ของแถมที่หมดแล้ว',wh:'gift',d:'',e:'',h:'',i:'0/0',lo:1,v:0,j:0,cat:'',br:''}]};
   if(typeof stkBust==='function')stkBust();
   PJP={out:{
     T001:{n:'ร้านทดสอบ หนึ่ง',t:'TEST - SMALL',rt:'209611',st:'Active'},
     T002:{n:'ร้านทดสอบ สอง',t:'TEST - SMALL',rt:'209611',st:'Active'},
     T003:{n:'ร้านทดสอบ สาม',t:'TEST - SMALL',rt:'209612',st:'Active'},
     T004:{n:'ร้านทดสอบ สี่',t:'TEST - BIG',rt:'209612',st:'Active'},
     T005:{n:'ร้านทดสอบ ห้า',t:'TEST - BIG',rt:'209612',st:'Active'},
     T006:{n:'ร้านทดสอบ หก',t:'TEST - BIG',rt:'209611',st:'Active'},
     T099:{n:'ร้านปิดไปแล้ว',t:'TEST - SMALL',rt:'209611',st:'Inactive'}},
     plan:{},done:{},cfg:{}};
   DTD={items:{},del:{},up:0};
   switchTab('dtd');
 });

 /* ================= ① แท็บอยู่ที่ถูกที่ และใครเห็น ================= */
 const tab=await ev(()=>({sup:tabSupOf('dtd'),cur:CURTAB,
   onSell:(TAB_SUPERS.filter(s=>s.k==='sell')[0]||{g:[]}).g.indexOf('dtd')>=0,
   adminSite:ADMIN_SITE_GROUPS.indexOf('dtd')>=0,
   lit:!!document.querySelector('#tabSup button.sup.on[data-sup="sell"]'),
   grpBtn:!!document.querySelector('#tabTop button[data-grp="dtd"]')}));
 t('แท็บ DT Discount อยู่ในปุ่มใหญ่ 🚚 ขายออก (2nd Sale)',tab.sup==='sell'&&tab.onSell,tab.sup);
 t('เปิดแท็บแล้ว CURTAB เป็น dtd',tab.cur==='dtd',tab.cur);
 t('ปุ่มใหญ่ ขายออก ติดไฟอยู่ และมีปุ่มหมวด DT Discount ในแถวถัดมา',tab.lit&&tab.grpBtn);
 t('มีบนเว็บแอดมินด้วย (แอดมิน 1-4 ทำงานนี้เหมือนกัน)',tab.adminSite);
 const roles=await ev(()=>{
   const was=S.user;const out={};
   [['manager','manager'],['sup','sup'],['sales','209611'],['wh','wh1'],['ds','ds1']].forEach(r=>{
     S.user={id:r[1],role:r[0],name:'x'};
     out[r[0]]=tabVisible().some(x=>x.g.k==='dtd');});
   S.user=was;return out;});
 t('ผู้จัดการ/แอดมิน เห็นแท็บนี้',roles.manager===true);
 t('หัวหน้าเซลล์ (sup) เห็นแท็บนี้ — เป็นงานประจำของเขา',roles.sup===true);
 t('เซลล์ไม่เห็น',roles.sales===false);
 t('ทีมคลัง / ทีมสายส่ง ไม่เห็น',roles.wh===false&&roles.ds===false);

 /* ================= ② ของค้างคลังแถม (Free) = หน้าแรกของงาน ================= */
 const free=await ev(()=>{
   const L=dtFree();
   return {n:L.length,first:L[0]&&L[0].c,pcs:L[0]&&L[0].pcs,
     codes:L.map(x=>x.c).join(','),
     html:document.getElementById('dtFreeList')?document.getElementById('dtFreeList').innerHTML:''};});
 t('รายการของค้างคลังแถม ขึ้นเฉพาะที่ยังมีของ (60920000 เหลือ 0 ไม่ขึ้น)',
   free.n===2&&free.codes==='60900012,60910008',free.codes);
 t('เรียงของมากไปน้อย — ก้อนใหญ่ต้องอยู่บนสุด',free.first==='60900012',free.first);
 t('แปลงเป็นชิ้นด้วยขนาดลังของรหัสนั้นเอง (5 ลัง × 12 = 60 ชิ้น)',free.pcs===60,free.pcs);
 t('รายการขึ้นบนหน้าจอจริง พร้อมปุ่มเลือก',
   /60900012/.test(free.html)&&/เลือกตัวนี้/.test(free.html));
 t('บอกขนาดลังที่ใช้คิดไว้บนแถว (ตรวจเองได้)',/ลังละ 12 ชิ้น/.test(free.html));

 /* ================= ③ ค้นหา "จับตัดอักษรละเอียด" ================= */
 const srch=await ev(()=>({
   byCode:dtHit('60900012','โอโมน้ำ ทดสอบแถม 6X1300มล','6090'),
   byName:dtHit('60900012','โอโมน้ำ ทดสอบแถม 6X1300มล','โอโม'),
   partial:dtHit('60900012','โอโมน้ำ ทดสอบแถม 6X1300มล','ทดส'),
   twoWords:dtHit('60900012','โอโมน้ำ ทดสอบแถม 6X1300มล','โอโม 1300'),
   spaceless:dtHit('60200072','ซิตร้าทดสอบเซรั่ม 12X6X10ML','ซิตร้า เซรั่ม'),
   caseless:dtHit('60200072','ซิตร้าทดสอบเซรั่ม 12X6X10ML','10ml'),
   miss:dtHit('60900012','โอโมน้ำ ทดสอบแถม 6X1300มล','บรีส'),
   andMiss:dtHit('60900012','โอโมน้ำ ทดสอบแถม 6X1300มล','โอโม บรีส'),
   blank:dtHit('60900012','x',''),
   noSpan:dtHit('60900012','0012abc','600120012')}));
 t('ค้นด้วยรหัสได้ (บางส่วนก็เจอ)',srch.byCode===true);
 t('ค้นด้วยชื่อสินค้าได้',srch.byName===true);
 t('ตัดอักษรละเอียด — พิมพ์ครึ่งคำก็เจอ',srch.partial===true);
 t('พิมพ์หลายคำ = ต้องเจอครบทุกคำ',srch.twoWords===true&&srch.andMiss===false);
 t('ยุบช่องว่าง — ชื่อ dcode เขียนติดกัน พิมพ์เว้นวรรคก็ยังเจอ',srch.spaceless===true);
 t('ไม่สนตัวพิมพ์ใหญ่เล็ก',srch.caseless===true);
 t('คำที่ไม่มีอยู่ ต้องไม่เจอ',srch.miss===false);
 t('ช่องค้นว่าง = เอาทั้งหมด',srch.blank===true);
 t('คำหนึ่งคำคาบระหว่างรหัสกับชื่อไม่ได้ (กันผลลัพธ์ปลอม)',srch.noSpan===false);
 const sr=await ev(()=>{DT.fq='บรีส';dtFreeLive();
   const h=document.getElementById('dtFreeList').innerHTML;
   DT.fq='';dtFreeLive();
   return {h:h,back:document.getElementById('dtFreeList').innerHTML};});
 t('พิมพ์ในช่องค้นแล้วรายการกรองให้จริง',/60910008/.test(sr.h)&&!/60900012/.test(sr.h));
 t('ล้างช่องค้นแล้วกลับมาครบ',/60900012/.test(sr.back)&&/60910008/.test(sr.back));
 const miss=await ev(()=>{DT.fq='ไม่มีของนี้';dtFreeLive();
   const h=document.getElementById('dtFreeList').innerHTML;DT.fq='';dtFreeLive();return h;});
 t('หาไม่เจอต้องบอกเป็นคำ ไม่ใช่ปล่อยว่าง',/ไม่เจอ/.test(miss)&&/พิมพ์ได้ทั้งรหัสและชื่อ/.test(miss));

 /* ================= ④ กดเลือกของแถมจากรายการ ================= */
 const picked=await ev(()=>{dtPickGo('gc','60900012','โอโมน้ำ ทดสอบแถม 6X1300มล');
   return {gc:DT.f.gc,gn:DT.f.gn,sel:!!document.querySelector('.dt-sel')};});
 t('กดแถวแล้วรหัสของแถมเข้าฟอร์มให้เลย',picked.gc==='60900012'&&/โอโม/.test(picked.gn));
 t('หน้าจอโชว์ของที่เลือกไว้ชัด ๆ',picked.sel===true);

 /* ================= ⑤ หน่วย: ลัง → ชิ้น ด้วยขนาดลังของรหัสนั้น ================= */
 const unit=await ev(()=>{
   const out={};
   DT.f.buy='60200072';DT.f.bn='ซิตร้า';DT.f.bt='Q';DT.f.min=2;DT.f.minU='cs';
   out.cs=dtMinVal();                      /* 2 ลัง × 72 = 144 ชิ้น */
   DT.f.minU='pc';DT.f.min=8;out.pc=dtMinVal();
   DT.f.buy='60300000';DT.f.min=2;DT.f.minU='cs';out.unknown=dtMinVal();
   out.errUnknown=dtCheck().err.join(' | ');
   DT.f.buy='60100012';DT.f.bn='โอโม';DT.f.minU='pc';DT.f.min=8;
   DT.f.gvU='cs';DT.f.gv=1;out.gvCs=dtGvVal();      /* 60900012 ลังละ 12 */
   DT.f.gvU='pc';DT.f.gv=1;out.gvPc=dtGvVal();
   DT.f.bt='A';DT.f.min=200;out.baht=dtMinVal();
   return out;});
 t('2 ลัง ของรหัสลังละ 72 = 144 ชิ้น',unit.cs===144,unit.cs);
 t('หน่วยชิ้น ใส่ตรง ๆ',unit.pc===8,unit.pc);
 t('รหัสที่ไม่รู้ขนาดลัง แปลงไม่ได้ ต้องคืน null ไม่ใช่เดาเป็น 1',unit.unknown===null,String(unit.unknown));
 t('…และต้องบอกบนจอว่าทำไม พร้อมชื่อรหัส',/ขนาดลัง/.test(unit.errUnknown)&&/60300000/.test(unit.errUnknown),
   unit.errUnknown.slice(0,120));
 t('ของแถม 1 ลัง = 12 ชิ้น (ขนาดลังของรหัสของแถมเอง)',unit.gvCs===12,unit.gvCs);
 t('ของแถม 1 ชิ้น = 1 ชิ้น',unit.gvPc===1,unit.gvPc);
 t('ยอดเงินไม่ต้องแปลงหน่วย',unit.baht===200,unit.baht);

 /* ================= ⑥ ขั้นบันได — คูณเฉพาะของแถม ================= */
 const lad=await ev(()=>{
   DT.f.bt='Q';DT.f.min=8;DT.f.minU='pc';DT.f.gt='F';DT.f.gv=1;DT.f.gvU='pc';DT.f.steps=10;
   const F=dtLadder();
   DT.f.gt='P';DT.f.gv=2.21;DT.f.steps=10;
   const P=dtLadder(),ps=dtSteps();
   DT.f.gt='F';DT.f.gv=1;DT.f.steps=10;
   return {n:F.length,first:F[0],last:F[F.length-1],pn:P.length,psteps:ps};});
 t('ของแถม: โควต้า 10 = 10 ขั้น',lad.n===10,lad.n);
 t('ขั้นที่ 1 = ซื้อ 8 แถม 1',lad.first.min===8&&lad.first.gv===1,JSON.stringify(lad.first));
 t('ขั้นที่ 10 = ซื้อ 80 แถม 10 (คูณขั้นที่ 1 ตามที่มาโครกำหนด)',
   lad.last.min===80&&lad.last.gv===10,JSON.stringify(lad.last));
 t('ส่วนลด % ไม่กางขั้น — เปอร์เซ็นต์คูณกันไม่ได้',lad.pn===1&&lad.psteps===1,lad.pn+'/'+lad.psteps);

 /* ================= ⑦ เงื่อนไขที่ dcode ไม่รองรับ ต้องกันไว้ ================= */
 const nope=await ev(()=>{
   const was=DT.f.buy;
   DT.f.buy='';DT.f.bt='Q';DT.f.min=8;
   const e1=dtCheck().err.join(' | ');
   DT.f.bt='A';DT.f.min=200;
   const e2=dtCheck().err.join(' | ');
   DT.f.buy=was;DT.f.bt='Q';DT.f.min=8;DT.f.minU='pc';
   return {q:e1,a:e2};});
 t('“ครบ xx ชิ้น + รวมยอดทั้งบิล” ถูกกันไว้ พร้อมบอกทางออก',
   /ไม่รองรับ/.test(nope.q)&&/ยอดเงิน/.test(nope.q),nope.q.slice(0,140));
 t('“ครบ xxx บาท + รวมยอดทั้งบิล” ทำได้ ไม่ถูกกัน',!/ไม่รองรับ/.test(nope.a),nope.a.slice(0,100));

 /* ================= ⑧ เลือกร้าน ================= */
 const shop=await ev(()=>{
   const X=dtShopIdx();
   DT.ty={};DT.ln={};DT.man='';DT.ex='';
   const none=dtCodes().codes.length;
   DT.ty={'TEST - SMALL':1};
   const bySmall=dtCodes().codes.join(',');
   DT.ln={'209611':1};
   const both=dtCodes().codes.join(',');
   DT.ty={};DT.ln={'209612':1};
   const byLine=dtCodes().codes.join(',');
   DT.ty={};DT.ln={};DT.man='T001 T004 ZZZZ';
   const man=dtCodes();
   DT.man='';DT.ty={'TEST - SMALL':1,'TEST - BIG':1};DT.ex='T001,T002';
   const ex=dtCodes();
   DT.ex='';DT.ty={'TEST - SMALL':1,'TEST - BIG':1};DT.ln={};
   return {ty:X.ty,ln:X.ln,off:X.off,big:X.big,none:none,bySmall:bySmall,both:both,
     byLine:byLine,man:man.codes.join(','),unk:man.unk.join(','),
     ex:ex.codes.join(','),cut:ex.cut,all:dtCodes().codes.length};});
 t('นับร้านตามประเภท (Active เท่านั้น)',shop.ty['TEST - SMALL']===3&&shop.ty['TEST - BIG']===3,
   JSON.stringify(shop.ty));
 t('ร้านที่ไม่ Active ถูกข้าม และนับไว้บอก',shop.off===1,shop.off);
 t('ยังไม่ติ๊กอะไร = 0 ร้าน (ไม่ใช่เหมาทั้งศูนย์)',shop.none===0,shop.none);
 t('ติ๊กประเภทเดียว ได้ร้านของประเภทนั้น',shop.bySmall==='T001,T002,T003',shop.bySmall);
 t('ติ๊กทั้งประเภทและสาย = เอาร้านที่ตรงทั้งคู่',shop.both==='T001,T002',shop.both);
 t('ติ๊กสายเดียว ได้ร้านของสายนั้น',shop.byLine==='T003,T004,T005',shop.byLine);
 t('วางรหัสร้านเอง ชนะการติ๊ก',shop.man==='T001,T004',shop.man);
 t('รหัสร้านที่ไม่อยู่ในระบบ ต้องนับและบอก ไม่ตัดเงียบ',shop.unk==='ZZZZ',shop.unk);
 t('ยกเว้นร้านได้ และบอกว่ายกเว้นไปกี่ร้าน',shop.ex==='T003,T004,T005,T006'&&shop.cut===2,
   shop.ex+' cut='+shop.cut);
 t('ติ๊กทุกประเภท = ร้าน Active ทั้งหมด',shop.all===6,shop.all);

 /* ================= ⑧.5 🏷 ประเภทย่อย — M&P ต้องแยก เล็ก/กลาง/ใหญ่ ได้ =================
    เจ้าของ 4 ธ.ค. 69: *"M&P ช่วงแยกให้เลือกได้ตามกำหนดหน่อย ตอนนี้มันรวม MPS M L เข้าด้วยกัน"*
    รูปข้อมูลเหมือนไฟล์จริง: Outlet Type Name รวม MP เป็นก้อนเดียว ส่วน Outlet Subtype Name
    (ที่เว็บเก็บไว้ที่ o.t มานานแล้ว) แยก MPS/MPM/MPL ตามชีท ข. ของมาโครเอง */
 const sub=await ev(()=>{
   const keep={};Object.keys(PJP.out).forEach(k=>{keep[k]=PJP.out[k];});
   const MP='SS HPC - MP_MOM & POP';
   PJP.out={
     S1:{n:'ร้านเล็ก 1',ty:MP,t:'SS HPC - MPS_Mom & Pop Small', rt:'209611',st:'Active'},
     S2:{n:'ร้านเล็ก 2',ty:MP,t:'SS HPC - MPS_Mom & Pop Small', rt:'209612',st:'Active'},
     M1:{n:'ร้านกลาง 1',ty:MP,t:'SS HPC - MPM_Mom & Pop Medium',rt:'209611',st:'Active'},
     L1:{n:'ร้านใหญ่ 1',ty:MP,t:'SS HPC - MPL_Mom & Pop Large', rt:'209612',st:'Active'},
     W1:{n:'ยี่ปั๊ว 1',  ty:'SS HPC WS - Wholesales',t:'SS HPC - WS_Wholesale',rt:'209611',st:'Active'},
     Z9:{n:'ร้านปิด',    ty:MP,t:'SS HPC - MPS_Mom & Pop Small', rt:'209611',st:'Inactive'}};
   const X=dtShopIdx();
   DT.ty={};DT.sub={};DT.ln={};DT.man='';DT.ex='';
   DT.ty={[MP]:1};               const whole=dtCodes().codes.join(',');
   DT.ty={};DT.sub={'SS HPC - MPS_Mom & Pop Small':1}; const small=dtCodes().codes.join(',');
   DT.sub={'SS HPC - MPS_Mom & Pop Small':1,'SS HPC - MPL_Mom & Pop Large':1};
   const sl=dtCodes().codes.join(',');
   DT.ty={[MP]:1};DT.sub={'SS HPC - MPS_Mom & Pop Small':1};DT.ln={'209611':1};
   const all3=dtCodes().codes.join(',');
   DT.ty={'SS HPC WS - Wholesales':1};DT.sub={'SS HPC - MPS_Mom & Pop Small':1};DT.ln={};
   const clash=dtCodes();
   const clashHtml=dtShopHtml(),clashErr=dtCheck().err.join(' | ');
   DT.ty={};DT.sub={};DT.ln={};
   const html=dtShopHtml();
   /* ปุ่ม "เลือกทุกประเภทย่อย" ต้องติ๊กของชั้นย่อย ไม่ใช่ไปติ๊กชั้นใหญ่ */
   dtTogAll('sub',1);
   const allSub={n:Object.keys(DT.sub).length,ty:Object.keys(DT.ty).length,
     codes:dtCodes().codes.length};
   DT.sub={};
   /* ไฟล์เก่าที่ยังไม่มี ty เลย — สองชั้นเหมือนกัน แถวที่สองต้องไม่ขึ้น */
   PJP.out={A1:{n:'a',t:'TEST - SMALL',rt:'209611',st:'Active'},
            A2:{n:'b',t:'TEST - BIG',  rt:'209611',st:'Active'}};
   const one=dtShopIdx(),oneHtml=dtShopHtml();
   /* ⚠️ คืนสภาพให้เหมือนตอนจบ §⑧ เป๊ะ — §⑨ นับแถวจากการติ๊กที่ §⑧ ทิ้งไว้
      (เคลียร์ทิ้งเฉย ๆ แล้ว §⑨ จะได้ 0 ร้าน · เทสที่พังเพราะเทสอื่น คือบั๊กของเทส) */
   PJP.out=keep;DT.sub={};DT.ln={};DT.man='';DT.ex='';
   DT.ty={'TEST - SMALL':1,'TEST - BIG':1};
   return {ty:X.ty,sub:X.sub,two:X.two,whole:whole,small:small,sl:sl,all3:all3,
     clash:clash.codes.length,clashHtml:clashHtml,clashErr:clashErr,html:html,
     allSub:allSub,oneTwo:one.two,oneHtml:oneHtml};});
 t('ชั้นใหญ่ยังรวม M&P ไว้ก้อนเดียวเหมือนเดิม',sub.ty['SS HPC - MP_MOM & POP']===4,
   JSON.stringify(sub.ty));
 t('ชั้นย่อยแยก MPS / MPM / MPL ออกจากกันได้',
   sub.sub['SS HPC - MPS_Mom & Pop Small']===2&&sub.sub['SS HPC - MPM_Mom & Pop Medium']===1&&
   sub.sub['SS HPC - MPL_Mom & Pop Large']===1,JSON.stringify(sub.sub));
 t('ร้านที่ไม่ Active ไม่ถูกนับในชั้นย่อยด้วย',sub.sub['SS HPC - MPS_Mom & Pop Small']===2);
 t('ติ๊กชั้นใหญ่ M&P ได้ร้าน M&P ทั้งก้อน (ของเดิมไม่เปลี่ยน)',sub.whole==='L1,M1,S1,S2',sub.whole);
 t('ติ๊กชั้นย่อย "เล็ก" ได้เฉพาะร้านเล็ก',sub.small==='S1,S2',sub.small);
 t('ติ๊กชั้นย่อยหลายอัน = รวมกัน (เล็ก+ใหญ่ ไม่เอากลาง)',sub.sl==='L1,S1,S2',sub.sl);
 t('ติ๊กครบสามชั้น = เอาร้านที่ตรงทุกชั้น',sub.all3==='S1',sub.all3);
 t('ติ๊กข้ามก้อนกันได้ 0 ร้าน และต้องบอกเหตุผล ไม่ปล่อยให้เดา',
   sub.clash===0&&/ไม่มีร้านไหนตรง/.test(sub.clashHtml)&&/ตรงทุกชั้น/.test(sub.clashErr),
   sub.clash+' | '+sub.clashErr.slice(0,90));
 t('มีสองชั้นจริง → แถวชิป "ประเภทย่อย" ขึ้นให้เลือก',
   sub.two===true&&/ประเภทย่อย/.test(sub.html)&&/MPS_Mom &amp; Pop Small/.test(sub.html),sub.two);
 t('ปุ่มเลือกทุกประเภทย่อย ติ๊กชั้นย่อยอย่างเดียว ไม่ไปยุ่งชั้นใหญ่',
   sub.allSub.n===4&&sub.allSub.ty===0&&sub.allSub.codes===5,JSON.stringify(sub.allSub));
 t('ไฟล์เก่าที่ยังไม่มีชั้นใหญ่ — ไม่ขึ้นแถวซ้ำให้รกจอ',
   sub.oneTwo===false&&!/เลือกทุกประเภทย่อย/.test(sub.oneHtml),sub.oneTwo);

 /* ================= ⑨ จำนวนแถว + เพดาน 50,000 ================= */
 const rows=await ev(()=>{
   DT.f.gt='F';DT.f.gc='60900012';DT.f.gv=1;DT.f.gvU='pc';DT.f.steps=3;
   const K=dtCheck();
   DT.f.steps=30;
   const many={};
   const keep={};Object.keys(PJP.out).forEach(k=>{keep[k]=PJP.out[k];});
   for(let i=0;i<2000;i++)PJP.out['X'+i]={n:'ร้าน '+i,t:'TEST - BIG',rt:'209611',st:'Active'};
   const K2=dtCheck();
   PJP.out=keep;
   DT.f.steps=3;
   return {rows:K.rows,steps:K.steps,big:K2.rows,bigErr:K2.err.join(' | ')};});
 t('จำนวนแถว = ร้าน × ขั้น (6 × 3 = 18)',rows.rows===18&&rows.steps===3,rows.rows);
 t('เกินเพดาน 50,000 แถว ต้องกันไว้ พร้อมบอกตัวเลขจริง',
   rows.big>50000&&/50,000/.test(rows.bigErr)&&new RegExp(rows.big.toLocaleString()).test(rows.bigErr),
   rows.big+' | '+rows.bigErr.slice(0,120));

 /* ================= ⑩ หัวตารางและเนื้อไฟล์ ต้องตรงกับมาโครเป๊ะ ================= */
 const out=await ev(()=>{
   DT.ty={'TEST - SMALL':1};DT.ln={};DT.man='';DT.ex='';
   DT.f.buy='60100012';DT.f.bt='Q';DT.f.min=8;DT.f.minU='pc';
   DT.f.gt='F';DT.f.gc='60900012';DT.f.gv=1;DT.f.gvU='pc';DT.f.steps=2;DT.f.fe='N';
   DT.f.d1='2026-12-26';DT.f.d2='2026-12-31';DT.f.dc='';
   DT.ver='V2';const R2=dtRows();
   DT.ver='V1';DT.f.bt='A';DT.f.min=200;const R1=dtRows();
   DT.ver='V2';DT.f.bt='Q';DT.f.min=8;
   DT.f.gt='P';DT.f.gv=2.21;const RP=dtRows();
   DT.f.gt='F';DT.f.gv=1;DT.f.steps=2;
   DT.f.buy='';DT.f.bt='A';DT.f.min=200;const RW=dtRows();
   DT.f.buy='60100012';DT.f.bt='Q';DT.f.min=8;
   return {h2:R2.head.join('|'),h1:R1.head.join('|'),
     n2:R2.body.length,r0:R2.body[0],r1:R2.body[1],
     types:R2.body[0].map(v=>typeof v).join(','),
     p0:RP.body[0],w0:RW.body[0],n1:R1.body[0].length};});
 t('หัวตาราง V2 ตรงตัวอักษรกับชีท V2 ของมาโคร (13 คอลัมน์)',
   out.h2==='Discount Code|Outlet Code*|Product Hierarchy level|Product Hierarchy value|Min Buy*|Buy Type*|Get Type*|Get Value*|Product Code|UOM|For Every|Start Date*|End Date*',
   out.h2);
 t('หัวตาราง V1 ตรงตัวอักษรกับชีท V1 ของมาโคร (11 คอลัมน์)',
   out.h1==='Discount Code|Outlet Code*|Product Hierarchy level|Product Hierarchy value|Min Buy*|Get Type*|Get Value*|Product Code|UOM|Start Date*|End Date*',
   out.h1);
 t('1 บรรทัด = 1 ร้าน × 1 ขั้น (3 ร้าน × 2 ขั้น = 6 แถว)',out.n2===6,out.n2);
 t('แถวแรกถูกทุกช่อง',
   out.r0[1]==='T001'&&out.r0[2]==='P'&&out.r0[3]==='60100012'&&out.r0[4]===8&&
   out.r0[5]==='Q'&&out.r0[6]==='F'&&out.r0[7]===1&&out.r0[8]==='60900012'&&
   out.r0[9]==='PCS'&&out.r0[10]==='N'&&out.r0[11]==='2026-12-26'&&out.r0[12]==='2026-12-31',
   JSON.stringify(out.r0));
 t('ขั้นที่ 2 คูณทั้ง Min Buy และ Get Value',out.r1[4]===16&&out.r1[7]===2,JSON.stringify(out.r1));
 t('รหัสทุกช่องเป็นข้อความ จำนวนเป็นตัวเลข (รหัสร้านนำหน้าด้วย 0 จะไม่หาย)',
   out.types==='string,string,string,string,number,string,string,number,string,string,string,string,string',
   out.types);
 t('แถวส่วนลด: ไม่มี Product Code และไม่ใส่ UOM',
   out.p0[6]==='P'&&out.p0[7]===2.21&&out.p0[8]===''&&out.p0[9]==='',JSON.stringify(out.p0));
 t('รวมยอดทั้งบิล: ช่อง Hierarchy ว่างทั้งสองช่อง',
   out.w0[2]===''&&out.w0[3]==='',JSON.stringify(out.w0));
 t('V1 มี 11 ช่องต่อแถวจริง',out.n1===11,out.n1);
 const v1q=await ev(()=>{DT.ver='V1';DT.f.bt='Q';const e=dtCheck().err.join(' | ');
   DT.ver='V2';return e;});
 t('V1 ไม่มีช่อง Buy Type จึงบอก "เป็นชิ้น" ไม่ได้ — ต้องกันไว้',
   /V1/.test(v1q)&&/Buy Type/.test(v1q),v1q.slice(0,140));

 /* 📄 ไฟล์ที่เขียนออกไปจริง ต้องเป็นแบบที่ "Excel เขียนเอง"
    วัดจากไฟล์ที่ระบบเจนจริง (4 ธ.ค. 69) เทียบกับตารางผลลัพธ์หน้าสุดท้ายของคู่มือมาโคร
    V.2.3 ซึ่งเป็นไฟล์จริงที่อัปผ่าน: โครงสร้างตรงกันทุกคอลัมน์อยู่แล้ว เหลือสองจุดที่เป็น
    วิธีเก็บข้อความใน xlsx — ช่องที่ปล่อยว่างต้อง "ไม่มีเซลล์" และข้อความต้องอยู่ใน
    sharedStrings (t="s") ไม่ใช่ t="str" ซึ่งสเปกหมายถึงผลลัพธ์สูตรที่แคชไว้
    ⚠️ XLSX ตัวจริงมาจาก CDN ซึ่งเทสต์ไปไม่ถึง จึงตรวจสองอย่างที่เป็นของเราเอง:
       ส่ง bookSST ไปที่ writeFile จริงไหม · และส่ง null (ไม่ใช่ "") มาที่ aoa_to_sheet จริงไหม
       (ว่า null แล้ว SheetJS ไม่สร้างเซลล์ · bookSST แล้วได้ t="s" เป็นพฤติกรรมของไลบรารี
        วัดกับ xlsx 0.18.5 ตัวเดียวกับที่หน้าเว็บโหลด: 24,401 ช่อง ค่าไม่ต่างกันเลย) */
 const wrote=await ev(()=>{
   const old=XLSX.writeFile;let cap=null;window.__alert='';
   XLSX.writeFile=(wb,fn,opt)=>{cap={wb:wb,fn:fn,opt:opt||null};};
   try{dtXlsx('V2');}finally{XLSX.writeFile=old;}
   if(!cap)return {none:1,alert:window.__alert};
   const aoa=cap.wb.Sheets[cap.wb.SheetNames[0]].__aoa||[];
   return {fn:cap.fn,sst:!!(cap.opt&&cap.opt.bookSST===true),
     sheets:cap.wb.SheetNames.length,sn:cap.wb.SheetNames[0],
     head:(aoa[0]||[]).join('|'),rows:aoa.length,
     r0:aoa[1],wide:aoa.every(r=>r&&r.length===13),
     blank:aoa.slice(1).reduce((n,r)=>n+r.filter(v=>v==='').length,0)};});
 t('ไฟล์ที่เขียนออกไปมีชีทเดียว ชื่อตามรูปแบบที่เลือก',
   wrote.sheets===1&&wrote.sn==='V2',wrote.sn+' x'+wrote.sheets+
   (wrote.none?' (ไม่ได้เขียนไฟล์เลย: '+wrote.alert+')':''));
 t('ชื่อไฟล์เป็น ASCII ล้วนและลงท้าย .xlsx',
   /^DT-Discount-V2-\d{8}-\d{4}\.xlsx$/.test(wrote.fn||''),wrote.fn);
 t('เก็บข้อความใน sharedStrings แบบที่ Excel ทำ (bookSST)',wrote.sst===true,String(wrote.sst));
 t('ช่องที่ปล่อยว่างส่งเป็น null ไม่ใช่ข้อความว่าง (Excel ไม่เขียนเซลล์ว่าง)',
   wrote.blank===0&&wrote.r0&&wrote.r0[0]===null,
   'ข้อความว่าง '+wrote.blank+' ช่อง · A2='+JSON.stringify(wrote.r0&&wrote.r0[0]));
 t('หัวตารางและ 13 คอลัมน์ยังครบทุกแถว (ไม่ได้หายไปพร้อมช่องว่าง)',
   wrote.head==='Discount Code|Outlet Code*|Product Hierarchy level|Product Hierarchy value|Min Buy*|Buy Type*|Get Type*|Get Value*|Product Code|UOM|For Every|Start Date*|End Date*'&&
   wrote.wide===true&&wrote.rows===7,wrote.rows+' แถว · 13 ช่อง '+wrote.wide);
 t('ช่องที่มีค่าไม่ถูกกลายเป็น null ไปด้วย',
   !!wrote.r0&&wrote.r0[1]==='T001'&&wrote.r0[4]===8&&wrote.r0[8]==='60900012'&&
   wrote.r0[9]==='PCS'&&wrote.r0[11]==='2026-12-26',JSON.stringify(wrote.r0));

 /* ================= ⑪ ของแถมพอไหม — ตัวเลขที่มาโครไม่คิดให้ ================= */
 const need=await ev(()=>{
   DT.ty={'TEST - SMALL':1,'TEST - BIG':1};DT.ln={};DT.man='';DT.ex='';
   DT.f.gt='F';DT.f.gc='60900012';DT.f.gv=1;DT.f.gvU='pc';DT.f.steps=3;DT.f.fe='N';
   const a=dtFreeNeed(),ka=dtCheck();
   DT.f.steps=20;const bq=dtFreeNeed(),kb=dtCheck();
   DT.f.steps=3;DT.f.fe='Y';const c=dtFreeNeed(),kc=dtCheck();
   DT.f.fe='N';
   return {per:a.per,shops:a.shops,max:a.max,have:a.have,okWarn:ka.warn.join(' | '),
     bigMax:bq.max,bigWarn:kb.warn.join(' | '),unlim:c.max,unlimWarn:kc.warn.join(' | ')};});
 t('เพดานต่อร้าน = ขั้นสูงสุด (slab ไม่ใช่สะสม) 1 × 3 = 3 ชิ้น',need.per===3,need.per);
 t('อาจแถมสูงสุด = ร้าน × เพดานต่อร้าน (6 × 3 = 18 ชิ้น)',need.max===18&&need.shops===6,need.max);
 t('เทียบกับของในคลังแถมจริง (5 ลัง × 12 = 60 ชิ้น)',need.have===60,need.have);
 t('ของพอ ก็ไม่ต้องเตือนเรื่องของแถม',!/ของแถมอาจไม่พอ/.test(need.okWarn),need.okWarn.slice(0,100));
 t('ของไม่พอ ต้องเตือน พร้อมบอกว่าขาดกี่ชิ้น',
   need.bigMax===120&&/ของแถมอาจไม่พอ/.test(need.bigWarn)&&/60 ชิ้น/.test(need.bigWarn),
   need.bigMax+' | '+need.bigWarn.slice(0,160));
 t('ไม่จำกัดโควต้า = คิดเพดานไม่ได้ ต้องบอกว่าไม่รู้ ไม่ใช่ตอบ 0',
   need.unlim===null&&/ไม่จำกัดโควต้า/.test(need.unlimWarn),
   String(need.unlim)+' | '+need.unlimWarn.slice(0,120));
 const nops=await ev(()=>{DT.f.gc='60300000';DT.f.gvU='pc';DT.f.gv=1;
   const w=dtCheck().warn.join(' | ');DT.f.gc='60900012';return w;});
 t('ของแถมที่ไม่รู้ขนาดลัง ต้องบอกว่าเทียบไม่ได้ ไม่เดาให้',
   /ไม่รู้ขนาดลัง/.test(nops)||/ไม่เดา/.test(nops),nops.slice(0,140));

 /* ================= ⑫ กฎคลังของแถม (ผิดบ่อยที่สุดในมาโคร) ================= */
 const wh=await ev(()=>{
   const o={};
   DT.f.buy='60900012';const w1=dtCheck().warn.join(' | ');o.buyInFree=w1;
   DT.f.buy='60100012';DT.f.gt='F';DT.f.gc='60200072';o.uttNotFree=dtCheck().warn.join(' | ');
   DT.f.gc='G0000009';o.premium=dtCheck().warn.join(' | ');
   DT.f.gc='60900012';o.clean=dtCheck().warn.join(' | ');
   DT.f.buy='NOPE';o.noSuch=dtCheck().warn.join(' | ');
   DT.f.buy='60100012';
   return o;});
 t('สินค้าที่ต้องซื้อ อยู่คลังแถม = เตือนว่าต้องอยู่คลังขาย (Sound)',
   /Sound/.test(wh.buyInFree),wh.buyInFree.slice(0,140));
 t('ของแถมที่เป็นสินค้า Unilever แต่ไม่อยู่คลัง Free = เตือน',
   /Free/.test(wh.uttNotFree)&&/60200072/.test(wh.uttNotFree),wh.uttNotFree.slice(0,150));
 t('ของแถมพรีเมียม (รหัสขึ้นต้นตัวอักษร) อยู่คลังขายได้ ไม่ต้องเตือน',
   !/G0000009/.test(wh.premium),wh.premium.slice(0,120));
 t('ตั้งถูกตามกฎ ไม่มีคำเตือนเรื่องคลัง',!/คลัง/.test(wh.clean),wh.clean.slice(0,120));
 t('รหัสที่ไม่มีในไฟล์สต็อก ต้องบอก ไม่ใช่เงียบ',/ไม่พบรหัส/.test(wh.noSuch),wh.noSuch.slice(0,120));

 /* ================= ⑬ วันที่ — โปรมีผลวันรุ่งขึ้น ================= */
 const dates=await ev(()=>{
   const o={tm:dtTomorrow(),me:dtMonthEnd('2026-02')};
   const keep=DT.f.d1;
   DT.f.d1=todayISO();o.today=dtCheck().warn.join(' | ');
   DT.f.d1=o.tm;o.ok=dtCheck().warn.join(' | ');
   DT.f.d1='2026-12-31';DT.f.d2='2026-12-01';o.rev=dtCheck().err.join(' | ');
   DT.f.d1=keep;DT.f.d2='2026-12-31';
   return o;});
 t('วันพรุ่งนี้คิดจากปฏิทินเครื่อง (ไม่ใช่ UTC — ศูนย์อยู่ UTC+7)',
   /^\d{4}-\d{2}-\d{2}$/.test(dates.tm),dates.tm);
 t('สิ้นเดือนคิดถูก (ก.พ. 2026 = 28)',dates.me==='2026-02-28',dates.me);
 t('ตั้งวันเริ่มเป็นวันนี้ ต้องเตือนว่าโปรมีผลวันรุ่งขึ้น',/วันรุ่งขึ้น/.test(dates.today),
   dates.today.slice(0,140));
 t('ตั้งวันเริ่มพรุ่งนี้ ไม่ต้องเตือน',!/วันรุ่งขึ้น/.test(dates.ok),dates.ok.slice(0,100));
 t('วันเริ่มอยู่หลังวันสิ้นสุด = กันไว้',/วันเริ่มอยู่หลัง/.test(dates.rev),dates.rev.slice(0,100));

 /* ================= ⑭ หน้าจอ: สรุป · กล่องตรวจ · ไม่มีเศษลัง ================= */
 const scr=await ev(()=>{
   DT.ty={'TEST - SMALL':1};DT.ln={};DT.man='';DT.ex='';
   DT.f.buy='60100012';DT.f.bn='โอโมน้ำ ทดสอบ';DT.f.bt='Q';DT.f.min=8;DT.f.minU='pc';
   DT.f.gt='F';DT.f.gc='60900012';DT.f.gn='โอโมน้ำ ทดสอบแถม';DT.f.gv=1;DT.f.gvU='pc';
   DT.f.steps=3;DT.f.fe='N';DT.f.d1=dtTomorrow();DT.f.d2='2026-12-31';DT.f.nm='เทส';
   renderDtd();
   const body=document.getElementById('dtdBody').innerHTML;
   return {body:body,live:document.getElementById('dtLive').innerHTML,
     chk:document.getElementById('dtChk').innerHTML,
     steps:document.querySelectorAll('#dtdBody .dt-step').length,
     nos:document.querySelectorAll('#dtdBody .dt-h .no').length,
     dl:!!document.querySelector('#dtdBody .dt-big')};});
 /* 4 ขั้นที่มีหมายเลข + กล่อง 📋 รายการในไฟล์ ที่เพิ่มมา 4 ธ.ค. 69 (ไฟล์เดียวหลายรายการ) */
 t('หน้าแบ่งเป็น 4 ขั้นที่มีหมายเลข + กล่องรายการในไฟล์',
   scr.steps===5&&scr.nos===4&&/📋 รายการในไฟล์นี้/.test(scr.body),scr.steps+' กล่อง · '+scr.nos+' หมายเลข');
 t('กล่องสรุปบอกเป็นประโยคที่คนอ่านได้',
   /ซื้อ/.test(scr.live)&&/8 ชิ้น/.test(scr.live)&&/แถม/.test(scr.live),scr.live.slice(0,200));
 t('โชว์ตารางขั้นบันไดให้ตรวจเอง',/ขั้นบันได/.test(scr.live)&&/<table/.test(scr.live));
 t('กล่องตรวจโชว์ ร้าน · ขั้น · แถว · อาจแถมสูงสุด',
   /ร้านที่เลือก/.test(scr.chk)&&/ขั้นบันได/.test(scr.chk)&&/แถวในไฟล์/.test(scr.chk)&&
   /อาจแถมสูงสุด/.test(scr.chk));
 t('ตั้งครบแล้วบอกว่าออกไฟล์ได้',/ตรวจแล้วเรียบร้อย/.test(scr.chk),scr.chk.slice(-160));
 t('มีปุ่มดาวน์โหลดใหญ่ ๆ',scr.dl===true);
 t('ไม่มีเศษลังโผล่ที่ไหนเลยในหน้านี้',!/\d+\.\d+\s*ลัง/.test(scr.body),
   (scr.body.match(/\d+\.\d+\s*ลัง/)||[''])[0]);
 t('ไม่มี "0 ลัง N ชิ้น" (ต้องพิมพ์เป็นชิ้นอย่างเดียว)',!/[−+]?0 ลัง \d/.test(scr.body));
 t('หน้าจอไม่เล่าวิธีทำงานของระบบ (ไม่มีชื่อไฟล์ PSI/allocation/BUM)',
   !/PSI|allocation|BUM|bd-data/i.test(scr.body));

 /* ================= ⑭.5 🔁 "โควต้าต่อบิล" ต้องพูดออกมาว่าจะเกิดอะไรจริง =================
    เจ้าของเจอเองกับตัว 7 ธ.ค. 69 หลังโปรบรีสขึ้น dcode ไปแล้ว: ตั้ง "จำกัดตามขั้น" ไว้
    1 ขั้น ⇒ แถมครั้งเดียวต่อบิล ร้านซื้อยกลังก็ได้เท่าเดิม
    วัดจากคู่มือมาโครหน้า Main (2/12) ข้อ 6 + ข้อ 10 · ถ้อยคำ "N ชุด/บิล" คือของมาโครเอง
    ⚠️ N + หลายขั้น ไม่ใช่ของเสีย (ไฟล์ตัวอย่างของมาโครใช้แบบนั้น) ⇒ เตือน ไม่ใช่ error */
 const fe=await ev(()=>{
   const nw=s=>String(s||'').replace(/\s+/g,' ');
   const L=()=>nw(document.getElementById('dtLive').innerHTML);
   const W=()=>nw(dtCheck().warn.join(' | '));
   const o={};
   DT.f.bt='Q';DT.f.min=11;DT.f.minU='pc';DT.f.gt='F';DT.f.gv=3;DT.f.gvU='pc';
   DT.f.steps=1;DT.f.fe='N';dtLive();o.trap=L();o.trapW=W();o.trapE=dtCheck().err.length;
   DT.f.fe='Y';dtLive();o.unlim=L();o.unlimW=W();
   DT.f.fe='N';DT.f.steps=4;dtLive();o.many=L();o.manyW=W();
   /* คืนสภาพให้เหมือนตอนจบ §⑭ เป๊ะ — §⑮ อ่านกล่องสรุปต่อจากนี้
      (เทสที่พังเพราะเทสอื่น คือบั๊กของเทส) */
   DT.f.min=8;DT.f.gv=1;DT.f.steps=3;DT.f.fe='N';renderDtd();
   return o;});
 t('จำกัดตามขั้น 1 ขั้น → บอกเป็นคำว่า "แถมครั้งเดียวต่อ 1 บิล"',
   /แถมครั้งเดียวต่อ 1 บิล/.test(fe.trap),fe.trap.slice(0,220));
 t('…พร้อมตัวอย่างว่าซื้อเพิ่มก็ได้เท่าเดิม (11 ชิ้น ได้ 3 · 110 ชิ้น ก็ยังได้ 3)',
   /ซื้อ 11 ชิ้น ได้ 3 ชิ้น/.test(fe.trap)&&/ซื้อ 110 ชิ้น ก็ยังได้ 3 ชิ้นเท่าเดิม/.test(fe.trap),
   fe.trap.slice(0,220));
 t('…บอกทางแก้ไว้ด้วย (กดไม่จำกัด หรือเพิ่มช่องกี่ขั้น)',
   /ไม่จำกัด/.test(fe.trap)&&/กี่ขั้น/.test(fe.trap));
 t('…ขึ้นเป็นกล่องเตือน ไม่ใช่ตัวหนังสือจาง ๆ',/dt-warn/.test(fe.trap));
 t('…กล่องตรวจก็เตือนด้วย ไม่ใช่เห็นที่เดียว',
   /แถมครั้งเดียวต่อ 1 บิล/.test(fe.trapW)&&/ไม่จำกัด/.test(fe.trapW),fe.trapW.slice(0,220));
 t('…แต่เป็นคำเตือน ไม่ใช่ error — ยังออกไฟล์ได้ (รูปแบบนี้ dcode รับ)',
   fe.trapE===0,'err='+fe.trapE);
 t('ไม่จำกัด → "ทุก ๆ 11 ชิ้น" และซื้อยกลังแถมเพิ่มตามจำนวน',
   /ทุก ๆ 11 ชิ้น/.test(fe.unlim)&&/ซื้อยกลังแถมเพิ่มตามจำนวน/.test(fe.unlim),
   fe.unlim.slice(0,220));
 t('…ยกตัวอย่างให้เห็นว่าทวีขึ้นจริง (22 → 6 · 44 → 12)',
   /ซื้อ 22 ชิ้น ได้ 6 ชิ้น/.test(fe.unlim)&&/ซื้อ 44 ชิ้น ได้ 12 ชิ้น/.test(fe.unlim),
   fe.unlim.slice(0,220));
 t('…ไม่ขึ้นคำเตือน "แถมครั้งเดียว" ให้ผิดฝั่ง',!/แถมครั้งเดียว/.test(fe.unlim+' '+fe.unlimW));
 t('จำกัดตามขั้น 4 ขั้น → "แถมได้มากสุด 4 ชุดต่อ 1 บิล" (ถ้อยคำเดียวกับมาโคร)',
   /แถมได้มากสุด <b>4 ชุดต่อ 1 บิล/.test(fe.many),fe.many.slice(0,220));
 t('…และบอกว่าเกินจากนั้นไม่แถมเพิ่ม (ซื้อครบ 44 ชิ้น ได้ 12 ชิ้น)',
   /ซื้อครบ 44 ชิ้น ได้ 12 ชิ้น/.test(fe.many)&&/ซื้อเกินจากนี้ไม่แถมเพิ่ม/.test(fe.many),
   fe.many.slice(0,220));
 t('…หลายขั้นไม่ใช่กับดัก จึงไม่เตือน',
   !/แถมครั้งเดียวต่อ 1 บิล/.test(fe.manyW),fe.manyW.slice(0,160));

 /* ================= ⑮ พิมพ์แล้วหน้าต้องไม่วาดใหม่ (caret ไม่เด้ง) ================= */
 const typing=await ev(()=>{
   const el=document.getElementById('dtMin');if(!el)return {no:1};
   el.focus();el.value='12';el.dispatchEvent(new Event('input',{bubbles:true}));
   const same=document.getElementById('dtMin')===el;
   return {same:same,act:document.activeElement===el,val:DT.f.min,
     live:/12 ชิ้น/.test(document.getElementById('dtLive').innerHTML)};});
 t('พิมพ์ในช่องจำนวน ช่องเดิมไม่ถูกวาดใหม่',typing.same===true);
 t('…โฟกัสยังอยู่ที่ช่องเดิม',typing.act===true);
 t('…ค่าเข้าฟอร์มแล้ว',String(typing.val)==='12',typing.val);
 t('…และกล่องสรุปอัพเดตให้ทันที',typing.live===true);

 /* ================= ⑯ หน้านี้อ่านอย่างเดียว — ข้อมูลเดิมต้องไม่ขยับ ================= */
 const ro=await ev(()=>{
   const snap=s=>JSON.stringify(s);
   const before={st:snap(STOCKD),pj:snap(PJP),ms:snap(MASTER),dt:snap(DTD),
     ord:snap(typeof ORDERS!=='undefined'?ORDERS:{}),cs:snap(typeof CSTOCK!=='undefined'?CSTOCK:{})};
   const keepDT=snap(DT);
   const n0=window.__posts.length;
   /* กดทุกปุ่มที่กดได้ในหน้า ยกเว้นปุ่มบันทึก (ปุ่มนั้นมีหน้าที่เขียนอยู่แล้ว) */
   document.querySelectorAll('#dtdBody button').forEach(btn=>{
     if(btn.id==='dtSaveBtn')return;
     try{btn.click();}catch(e){}});
   renderDtd();
   dtCheck();dtRows('V1');dtRows('V2');dtFree();dtShopIdx();dtCodes();dtFreeNeed();
   const after={st:snap(STOCKD),pj:snap(PJP),ms:snap(MASTER),dt:snap(DTD),
     ord:snap(typeof ORDERS!=='undefined'?ORDERS:{}),cs:snap(typeof CSTOCK!=='undefined'?CSTOCK:{})};
   const out={same:Object.keys(before).filter(k=>before[k]!==after[k]).join(','),
     posts:window.__posts.length-n0};
   DT=JSON.parse(keepDT);renderDtd();        /* คืนสถานะฟอร์มให้บล็อกถัดไป */
   return out;});
 t('กดทุกปุ่มในหน้า แล้วข้อมูลทุกก้อนยังเหมือนเดิมเป๊ะ (สต็อก · ร้าน · master · ออเดอร์ · สต็อคกลาง)',
   ro.same==='',ro.same);
 t('กดปุ่มดู/เลือก/ออกไฟล์ ไม่ยิงอะไรขึ้นเซิร์ฟเวอร์เลย',ro.posts===0,ro.posts);

 /* ================= ⑰ บันทึก / คัดลอก ================= */
 const save=await ev(async()=>{
   DT.sec='new';DT.id='';DT.f.nm='';renderDtd();
   window.__alert='';
   const n0=window.__posts.length;
   await dtSave();                               /* ไม่มีชื่อ = ต้องเตือน ไม่ส่งอะไร */
   const noName={alert:window.__alert,posts:window.__posts.length-n0};
   DT.f.nm='โอโมน้ำ ซื้อ 8 แถม 1';
   DT.ty={'TEST - SMALL':1};DT.sub={'TEST - SMALL':1};DT.ln={};DT.man='';DT.ex='';
   DT.f.buy='60100012';DT.f.bt='Q';DT.f.min=8;DT.f.minU='pc';
   DT.f.gt='F';DT.f.gc='60900012';DT.f.gv=1;DT.f.gvU='pc';DT.f.steps=3;
   await dtSave();
   const p=window.__posts[window.__posts.length-1];
   const ids=Object.keys(DTD.items);
   return {noName:noName,url:p.u,act:p.b.act,item:p.b.item,ids:ids.length,id:ids[0]};});
 t('ไม่ใส่ชื่อโปร = เตือนและไม่ส่งอะไรขึ้นเซิร์ฟเวอร์',
   /ชื่อโปร/.test(save.noName.alert)&&save.noName.posts===0,save.noName.alert);
 t('บันทึกยิงไปที่ api/dtd ทีละใบเดียว',save.url==='/api/dtd'&&save.act==='save',save.url);
 t('ส่งเฉพาะนิยามของใบ ไม่ได้ส่งแถวที่กางแล้วขึ้นไป',
   !('rows' in save.item)&&JSON.stringify(save.item).length<1500,JSON.stringify(save.item).length);
 t('ใบที่บันทึกเก็บทั้งเงื่อนไข หน่วย และร้านที่เลือก',
   save.item.buy==='60100012'&&save.item.gc==='60900012'&&save.item.steps===3&&
   save.item.sel.ty.join(',')==='TEST - SMALL',JSON.stringify(save.item.sel));
 /* 🏷 ชั้นย่อยต้องเดินทางไปกับใบด้วย ไม่งั้นเปิดใบเดือนหน้ามาได้ร้านคนละชุด */
 t('ใบที่บันทึกเก็บ "ชั้นย่อย" ที่ติ๊กไว้ด้วย',
   (save.item.sel.sub||[]).join(',')==='TEST - SMALL',JSON.stringify(save.item.sel.sub));
 {const src=fs.readFileSync(path.join(ROOT,'api','dtd.js'),'utf8');
  t('เซิร์ฟเวอร์ (api/dtd.js) เก็บ sel.sub ไว้ให้ ไม่ตัดทิ้ง',/sub:\s*LIST\(sel\.sub/.test(src));}
 const copy=await ev(()=>{
   const id=Object.keys(DTD.items)[0];
   DT.f.nm='';DT.f.gc='';DT.ty={};DT.sub={};DT.f.steps=1;
   dtLoad(id,1);
   const c={nm:DT.f.nm,gc:DT.f.gc,steps:DT.f.steps,ty:Object.keys(DT.ty).join(','),
     sub:Object.keys(DT.sub).join(','),
     m:DT.f.m,d1:DT.f.d1,d2:DT.f.d2,id:DT.id};
   dtLoad(id,0);
   return {copy:c,open:{id:DT.id,nm:DT.f.nm},ym:todayISO().slice(0,7),today:todayISO()};});
 t('คัดลอกมาใช้: ได้เงื่อนไขเดิมครบ',
   copy.copy.gc==='60900012'&&copy.copy.steps===3&&copy.copy.ty==='TEST - SMALL'&&
   copy.copy.sub==='TEST - SMALL',JSON.stringify(copy.copy));
 t('คัดลอกแล้วเป็นใบใหม่ ไม่ทับใบเดิม (id ว่าง) และเดือนของโปรตรงกับเดือนที่เริ่ม',
   copy.copy.id===''&&copy.copy.m===copy.copy.d1.slice(0,7),copy.copy.id+' '+copy.copy.m+' '+copy.copy.d1);
 t('คัดลอกแล้ววันเริ่มเป็นพรุ่งนี้',copy.copy.d1>copy.today,copy.copy.d1);
 t('วันสิ้นสุดไม่ย้อนก่อนวันเริ่ม (วันสุดท้ายของเดือนก็ต้องถูก)',
   copy.copy.d2>=copy.copy.d1,copy.copy.d1+' → '+copy.copy.d2);
 t('เปิดมาแก้: ผูกกับใบเดิม (id เดิม)',copy.open.id!==''&&/โอโม/.test(copy.open.nm),copy.open.id);
 const saved=await ev(()=>{DT.sec='saved';renderDtd();
   const h=document.getElementById('dtdBody').innerHTML;DT.sec='new';renderDtd();return h;});
 t('หน้า "โปรที่บันทึกไว้" โชว์ใบที่เก็บไว้ พร้อมปุ่มคัดลอก',
   /โอโม/.test(saved)&&/คัดลอกมาใช้/.test(saved));
 t('…และบอกว่าไฟล์ไม่ได้เก็บไว้ ระบบสร้างใหม่ทุกครั้ง',/สร้างใหม่ทุกครั้ง/.test(saved));

 /* ================= ⑱ สิทธิ์ตรวจในฟังก์ชัน ไม่ใช่แค่ซ่อนปุ่ม ================= */
 const perm=await ev(async()=>{
   const was=S.user;
   S.user={id:'209611',role:'sales',name:'เซลล์'};
   const can=dtCanEdit();
   renderDtd();const h=document.getElementById('dtdBody').innerHTML;
   window.__alert='';const n0=window.__posts.length;
   await dtSave();dtXlsx();
   const out={can:can,h:h,alert:window.__alert,sent:window.__posts.length-n0};
   S.user=was;renderDtd();
   return out;});
 t('บัญชีที่ไม่มีสิทธิ์ เรียกฟังก์ชันตรง ๆ ก็เขียนไม่ได้',perm.can===false&&perm.sent===0);
 t('…และขึ้นข้อความตามบ้าน ไม่เล่าว่าใครมีสิทธิ์',
   /บัญชีนี้เปิดส่วนนี้ไม่ได้/.test(perm.h)&&!/ผู้จัดการเท่านั้น/.test(perm.h));
 t('…กดออกไฟล์ก็ถูกปฏิเสธเป็นคำพูด',/แก้ส่วนนี้ไม่ได้/.test(perm.alert),perm.alert);

 /* ================= ⑲ ไม่มีไฟล์ = "รอไฟล์" ไม่ใช่ของหมด ================= */
 const nofile=await ev(()=>{
   const keepS=STOCKD,keepP=PJP;
   STOCKD={date:null,rows:[],names:{}};if(typeof stkBust==='function')stkBust();
   PJP={out:{},plan:{},done:{},cfg:{}};
   renderDtd();
   const h=document.getElementById('dtdBody').innerHTML;
   const e=dtCheck().err.join(' | ');
   STOCKD=keepS;PJP=keepP;if(typeof stkBust==='function')stkBust();
   renderDtd();
   return {h:h,e:e,gt:DT.f.gt};});
 t('ยังไม่มีไฟล์สต็อก ต้องบอก "อัพไฟล์สักครั้ง" และย้ำว่าไม่ใช่ของหมด',
   /ยังไม่มีไฟล์สต็อก/.test(nofile.h)&&/รอไฟล์/.test(nofile.h),
   (nofile.h.match(/ยังไม่มีไฟล์สต็อก[^<]*/)||['(ไม่เจอข้อความ) gt='+nofile.gt])[0].slice(0,120));
 t('ยังไม่มีรายชื่อร้าน ต้องบอกว่าต้องอัพไฟล์ร้านค้า',/ร้านค้า/.test(nofile.e)&&/PJP/.test(nofile.e),
   nofile.e.slice(0,140));

 /* ================= ⑪ 🚫 ไฟล์ผลอัพจาก dcode — ร้านที่ dcode ไม่รับ =================
    เจ้าของอัพไฟล์โปรเข้า dcode จริง 4 ธ.ค. 69 แล้วได้ไฟล์ error กลับมา: 2,898 แถว
    ผ่าน 2,814 · ติด 84 = 14 ร้าน × 6 สินค้า · ข้อความแบบเดียว
    ",Outlet Code should be active and valid" ⇒ ฟอร์แมตไฟล์ถูกหมด ติดที่ตัว **ร้าน**
    และวัดแล้วว่าแยกร้านกลุ่มนี้จากรหัสไม่ได้ (ทั้ง 14 เป็นเลข 7 หลักปกติ และ 326 ร้าน
    ที่ผ่านมีรหัสอยู่ในช่วงเดียวกัน) ⇒ **มีแต่ dcode รู้** ไฟล์ที่ dcode ตอบกลับจึงเป็นทางเดียว
    ⛔ รหัสร้าน/รหัสสินค้าในชุดนี้สมมติทั้งหมด — รีโปเป็นสาธารณะ */
 const DTH2=['Discount Code','Outlet Code*','Product Hierarchy level','Product Hierarchy value',
   'Min Buy*','Buy Type*','Get Type*','Get Value*','Product Code','UOM','For Every',
   'Start Date*','End Date*'];
 const ERRMSG=',Outlet Code should be active and valid';
 /* ⚠️ ไฟล์จริงเก็บทุกช่องเป็น "ข้อความ" รวมช่องตัวเลข — fixture จึงเป็นสตริงทั้งแถว */
 const eRow=(code,msg,prod)=>['',code,'P',prod||'60100012','11','Q','F','3','60900012',
   'PCS','N','2026-12-05','2026-12-31',msg||''];
 function mkErr(rows,sheet,head){
   const w=XLSX.utils.book_new();
   const aoa=[head||DTH2.concat(['Error Message'])].concat(rows);
   XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(aoa),
     sheet||'promotion.cdp.metadata-Error');
   return Buffer.from(XLSX.write(w,{bookType:'xlsx',type:'array'})).toString('base64');
 }
 const errFile=mkErr([
   eRow('T001',ERRMSG,'60100012'),eRow('T001',ERRMSG,'60200072'),   /* ติดครบทุกรหัส = เรื่องของร้าน */
   eRow('T002',ERRMSG,'60100012'),
   eRow('T003','','60100012'),eRow('T003','','60200072'),           /* ผ่าน */
   eRow('T005','','60100012'),                                      /* ผ่าน */
   eRow('T777',ERRMSG,'60100012'),                                  /* ไม่มีในไฟล์ร้านค้า */
   eRow('T004','Product Code should be valid','60300000')]);        /* ข้อความที่ไม่รู้จัก */

 /* ยังไม่มีไฟล์ error = พฤติกรรมเดิมเป๊ะทุกประการ */
 const dx0=await ev(()=>{
   window.__ul=[];window.ulog=m=>window.__ul.push(String(m).replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' '));
   DT.man='';DT.ex='';DT.sub={};DT.ln={};
   dtTogAll('ty',1);
   const C=dtCodes();
   return {n:C.codes.length,cutDx:C.cutDx,band:dtDxHtml(),src:dtSrcHtml()};});
 t('🚫 ยังไม่มีไฟล์ผลอัพเลย → จำนวนร้านเท่าเดิมเป๊ะ และไม่มีอะไรขึ้นจอ',
   dx0.n===6&&dx0.cutDx===0&&dx0.band===''&&!/ไฟล์ผลอัพ/.test(dx0.src),
   dx0.n+' ร้าน · cutDx='+dx0.cutDx);

 const dxRead=await ev(a=>{
   window.__ul=[];
   const before=JSON.stringify({d:DTD,s:STOCKD});
   /* ⚠️ `up` ของแต่ละเรคอร์ดต้องถูกเลื่อนตอนแก้ `dx` — api/save.js ตัดสิน PJP.out ด้วย
      newestByUp ซึ่งใช้ `>=` ⇒ ถ้าไม่เลื่อน แท็บที่เปิดค้างไว้และยังไม่รู้จักฟิลด์นี้
      จะชนะตอนเสมอกัน แล้วลบ `dx` ทิ้ง */
   ['T001','T002','T003','T004'].forEach(c=>{PJP.out[c].up=1000;});
   let n=0,err='';
   try{n=parseDtErr('Customer_discount_Error.xlsx',
     Uint8Array.from(atob(a),c=>c.charCodeAt(0)));}catch(e){err=String(e.message||e);}
   const C=dtCodes();
   renderDtd();                                  /* กล่องต้องอยู่ "ในหน้าจริง" ไม่ใช่แค่ฟังก์ชันคืนค่า */
   const el=document.getElementById('dtDx');
   return {n:n,err:err,log:window.__ul.join('\n'),
     t1:PJP.out.T001.dx,t2:PJP.out.T002.dx,t3:PJP.out.T003.dx,t4:PJP.out.T004.dx,
     up1:PJP.out.T001.up,up3:PJP.out.T003.up,
     t777:!!PJP.out.T777,codes:C.codes.slice(),cutDx:C.cutDx,dxList:C.dxList.slice(),
     band:el?el.textContent.replace(/\s+/g,' '):'(ไม่มีกล่องนี้ในหน้า)',
     page:document.getElementById('dtdBody').textContent.replace(/\s+/g,' '),
     src:dtSrcHtml(),chk:dtChkHtml(),
     same:JSON.stringify({d:DTD,s:STOCKD})===before};},errFile);
 t('🚫 อ่านไฟล์แล้วตัดร้านถูกตัว (T001 ติด 2 แถว · T002 ติด 1 แถว)',
   !dxRead.err&&dxRead.n===3&&dxRead.t1&&dxRead.t1.n===2&&dxRead.t2&&dxRead.t2.n===1,
   dxRead.err||JSON.stringify([dxRead.t1,dxRead.t2]));
 t('🚫 ...เก็บข้อความดิบของ dcode ไว้ (ไม่แปล ไม่ตีความ)',
   !!(dxRead.t1&&dxRead.t1.msg===ERRMSG),dxRead.t1&&dxRead.t1.msg);
 t('🚫 ร้านที่แถวผ่าน ไม่ถูกตัด',!dxRead.t3,JSON.stringify(dxRead.t3));
 t('🛟 ข้อความที่ไม่รู้จัก **ห้ามตัดร้าน** (error ระดับสินค้าต้องไม่แบนร้านทั้งร้าน)',
   !dxRead.t4,JSON.stringify(dxRead.t4));
 t('🛟 ...แต่ต้องรายงานข้อความนั้นออกมา พร้อมบอกว่าไม่ได้ตัดร้านให้',
   /Product Code should be valid/.test(dxRead.log)&&/ไม่ตัดร้าน/.test(dxRead.log),
   (dxRead.log.split('\n').filter(x=>/Product Code/.test(x))[0]||'').slice(0,160));
 t('🛟 รหัสที่ไม่มีในไฟล์ร้านค้า ถูกนับและบอกรหัส และ **ไม่** ถูกเพิ่มเป็นร้านใหม่',
   !dxRead.t777&&/T777/.test(dxRead.log),
   (dxRead.log.split('\n').filter(x=>/T777/.test(x))[0]||'').slice(0,160));
 t('🚫 รายงานจำนวนแถวทั้งหมด / ผ่าน / ติด ครบ',
   /8 แถว/.test(dxRead.log)&&/ผ่าน 3 แถว/.test(dxRead.log)&&/ติด 5 แถว/.test(dxRead.log),
   (dxRead.log.split('\n')[0]||'').slice(0,180));
 t('🚫 รายชื่อร้านที่ลงไฟล์หายไป 2 ร้าน และนับแยกเป็น cutDx (ไม่ปนกับ "ยกเว้นร้าน")',
   dxRead.codes.length===4&&dxRead.cutDx===2&&dxRead.dxList.join(',')==='T001,T002',
   dxRead.codes.join(',')+' · cutDx='+dxRead.cutDx);
 t('🔑 ...และเลื่อน `up` ของเรคอร์ดที่แก้ (ไม่งั้นแท็บเก่าชนะตอนเสมอกันแล้วลบ dx ทิ้ง)',
   dxRead.up1>1000&&dxRead.up3===1000,'T001 up='+dxRead.up1+' · T003 up='+dxRead.up3);
 t('🚫 กล่องบอกเหตุผลอยู่ "ในหน้าจริง" และบอกว่าตัดกี่ร้าน อ่านจากไฟล์ผลอัพวันไหน',
   /ตัดร้านที่ dcode ไม่รับ 2 ร้าน/.test(dxRead.band)&&/อ่านจากไฟล์ผลอัพเมื่อ/.test(dxRead.band),
   dxRead.band.slice(0,220));
 t('🚫 ...และกล่องนั้นถูกวาดลงหน้า DT Discount จริง ไม่ใช่มีแค่ฟังก์ชัน',
   /ตัดร้านที่ dcode ไม่รับ/.test(dxRead.page),dxRead.page.slice(0,120));
 t('⚠️ ไม่รู้ ≠ ร้านปิด — ข้อความต้องเป็น "dcode ไม่รับร้านนี้" ห้ามเขียนว่าร้านปิดแล้ว',
   /dcode ไม่รับร้าน/.test(dxRead.band)&&!/ร้านปิด|ปิดแล้ว|เลิกกิจการ/.test(dxRead.band),
   dxRead.band.slice(0,260));
 t('🚫 การ์ดสรุปบอก "dcode ไม่รับ 2" แยกจากช่อง "ยกเว้น"',
   /dcode ไม่รับ 2/.test(dxRead.chk),
   (dxRead.chk.replace(/<[^>]*>/g,' ').match(/ร้าน[^|]{0,60}/)||[''])[0].slice(0,120));
 t('🚫 แถบแหล่งข้อมูลขึ้นวันที่ของไฟล์ผลอัพเป็นใบที่สาม',
   /ไฟล์ผลอัพจาก dcode/.test(dxRead.src),'');
 t('🔒 อ่านไฟล์นี้ไม่แตะข้อมูลอื่น (โปรที่บันทึกไว้ · ไฟล์สต็อก เท่าเดิมทุกไบต์)',
   dxRead.same===true,String(dxRead.same));

 /* หัวตารางขาด = throw แล้วไม่เก็บอะไรเลย (กฎเดียวกับทุกตัวอ่านในเว็บนี้) */
 const dxNoHdr=await ev(a=>{
   const before=JSON.stringify(PJP);
   const r={};
   try{parseDtErr('x.xlsx',Uint8Array.from(atob(a.v12),c=>c.charCodeAt(0)));}
   catch(e){r.v12=String(e.message||e);}
   try{parseDtErr('y.xlsx',Uint8Array.from(atob(a.noOut),c=>c.charCodeAt(0)));}
   catch(e){r.noOut=String(e.message||e);}
   r.same=JSON.stringify(PJP)===before;
   return r;},
   {v12:mkErr([eRow('T006','')],'V2',DTH2),
    noOut:mkErr([['x','y']],'Sheet1',['Something','Error Message'])});
 t('🛟 ไฟล์ V1/V2 ที่เว็บเจนเอง (ไม่มีคอลัมน์ Error Message) → ฟ้องว่าใช่ไฟล์ไหน ไม่เก็บอะไร',
   /Error Message/.test(dxNoHdr.v12||'')&&/V1\/V2|dcode/.test(dxNoHdr.v12||''),
   (dxNoHdr.v12||'').slice(0,160));
 t('🛟 หัวตาราง "Outlet Code*" หาย → ฟ้องชื่อคอลัมน์ ไม่เก็บอะไร',
   /Outlet Code\*/.test(dxNoHdr.noOut||''),(dxNoHdr.noOut||'').slice(0,160));
 t('🛟 ...และข้อมูลร้านเดิมไม่ถูกแตะเลยทั้งสองกรณี',dxNoHdr.same===true,String(dxNoHdr.same));

 /* ปุ่ม "เอากลับมา" — เขียน dx:0 ทับ ห้ามลบคีย์ */
 const dxBack=await ev(()=>{
   dtDxBack('T001');
   const C=dtCodes();
   return {has:('dx' in PJP.out.T001),v:PJP.out.T001.dx,n:C.codes.length,cutDx:C.cutDx};});
 t('🚫 ปุ่ม "เอากลับมา" → ร้านกลับมาลงไฟล์ได้อีก',
   dxBack.n===5&&dxBack.cutDx===1,dxBack.n+' ร้าน · cutDx='+dxBack.cutDx);
 t('🛟 ...เขียน dx:0 ทับ ไม่ได้ลบคีย์ (แท็บเก่าจะ union ของเก่ากลับมา)',
   dxBack.has===true&&dxBack.v===0,JSON.stringify(dxBack.v));

 /* สิทธิ์ตรวจในฟังก์ชัน ไม่ใช่แค่ซ่อนปุ่ม */
 const dxRole=await ev(()=>{
   const keep=S.user;S.user={id:'sup',role:'sup',name:'หัวหน้าเซลล์'};
   window.__alert='';
   const before=JSON.stringify(PJP.out.T002);
   dtDxBack('T002');
   const after=JSON.stringify(PJP.out.T002);
   const btn=/เอากลับมา/.test(dtDxHtml());
   S.user=keep;
   return {alert:window.__alert,same:before===after,btn:btn};});
 t('🔒 บัญชีที่บันทึกส่วนนี้ไม่ได้ → ปฏิเสธในฟังก์ชัน และข้อมูลไม่ขยับ',
   /แก้ส่วนนี้ไม่ได้/.test(dxRole.alert)&&dxRole.same===true,dxRole.alert);
 t('🔒 ...และไม่โชว์ปุ่มที่กดไม่ได้ให้เห็น',dxRole.btn===false,String(dxRole.btn));

 /* อัพไฟล์ผลอัพรอบใหม่ที่ร้านนั้นผ่านแล้ว → ระบบเอากลับมาให้เอง
    ⚠️ ตั้งชื่อร้าน T006 ให้ยาวจริงด้วย เพราะชิปร้านที่โดนตัดต้องพับในตัวเองที่ 390px
       (วัดใน §⑳) — ชื่อสั้นวัดไม่เจอกฎนี้ */
 const dxAgain=await ev(a=>{
   window.__ul=[];
   PJP.out.T006.n='ร้านทดสอบ หก ชื่อยาวมากเพื่อวัดการพับบรรทัดที่ 390 พิกเซล สาขาถนนทดสอบ';
   parseDtErr('Customer_discount_Error.xlsx',Uint8Array.from(atob(a),c=>c.charCodeAt(0)));
   const C=dtCodes();
   return {t2:PJP.out.T002.dx,t6:PJP.out.T006.dx,n:C.codes.length,
     log:window.__ul.join('\n')};},
   mkErr([eRow('T002','','60100012'),eRow('T006',ERRMSG,'60100012')]));
 t('🚫 รอบใหม่ร้านผ่านแล้ว → ระบบเอากลับมาให้เอง (dx:0) ไม่ต้องกดเอง',
   dxAgain.t2===0&&/เอากลับมาให้/.test(dxAgain.log),JSON.stringify(dxAgain.t2));
 t('🚫 ...และร้านที่ติดรอบนี้ ถูกตัดเพิ่ม',
   !!(dxAgain.t6&&dxAgain.t6.n===1)&&dxAgain.n===5,
   JSON.stringify(dxAgain.t6)+' · '+dxAgain.n+' ร้าน');

 /* ---------- ⑪.2 ไฟล์จริงที่ dcode ตอบกลับ (ไม่อยู่ในรีโป) ----------
    ไฟล์นี้ถือรหัสร้านลูกค้าจริง ⛔ ห้ามเข้ารีโป — รีโปเป็นสาธารณะ · เจ้าของแนบใหม่ทุกครั้ง
    DTD_ERR=/path/Customer_discount_Error.xlsx node test/browser/dtd.test.cjs */
 const REAL=process.env.DTD_ERR;
 if(!REAL)console.log('  — ข้ามไฟล์จริง (ตั้ง DTD_ERR=/path/Customer_discount_Error.xlsx เพื่อตรวจเพิ่ม)');
 else{
   const R=await ev(a=>{
     window.__ul=[];
     const keep=JSON.parse(JSON.stringify(PJP));
     let n=0,err='';
     try{n=parseDtErr('Customer_discount_Error.xlsx',
       Uint8Array.from(atob(a),c=>c.charCodeAt(0)));}catch(e){err=String(e.message||e);}
     const log=window.__ul.join('\n'),dx=dtDxAll().list.length;
     PJP=keep;                /* คืนสภาพทันที ไม่ให้รหัสร้านจริงค้างไปถึงเทสถัดไป */
     return {n:n,err:err,log:log,dx:dx};},
     fs.readFileSync(REAL).toString('base64'));
   const num=s=>+String(s||'').replace(/,/g,'');
   const m=R.log.match(/(\d[\d,]*) แถว · ผ่าน (\d[\d,]*) แถว · ติด (\d[\d,]*) แถว/);
   t('📏 ไฟล์จริงจาก dcode อ่านได้ และตัวเลขสอดคล้องกัน (แถวทั้งหมด = ผ่าน + ติด)',
     !R.err&&!!m&&num(m[1])===num(m[2])+num(m[3]),R.err||(m?m[0]:'(อ่านบรรทัดสรุปไม่ได้)'));
   t('📏 ...และรายงานข้อความ error ทุกแบบที่เจอในไฟล์ (เก็บข้อความดิบ ไม่ตีความ)',
     /ข้อความจาก dcode:/.test(R.log)||num(m&&m[3])===0,
     (R.log.split('\n').filter(x=>/ข้อความจาก dcode/.test(x))[0]||'(ไม่มีแถวที่ติด)').slice(0,160));
   t('📏 ...และบอกจำนวนร้านที่ dcode ไม่รับ ตรงกับที่ตัดจริง',
     /ร้านที่ dcode ไม่รับ/.test(R.log)&&R.dx<=R.n,
     (R.log.split('\n').filter(x=>/ร้านที่ dcode ไม่รับ/.test(x))[0]||'')
       .replace(/\d{5,}/g,'…').slice(0,160));
 }

 /* ================= ⑲.5 🔀 ลำดับหน้า + สิทธิ์ของซุป (เจ้าของสั่ง 7 ธ.ค. 69) =================
    *"ปรับการเรียงหน้าใหม่ ให้ขึ้นให้กดเลือกสายที่จะตั้งโปร หรือใส่รหัสร้านไว้ก่อนเลย
      เพราะว่าตอนนี้เราเลือกสินค้าแล้ว แต่กดแอดไม่ได้ ต้องมาเลือกรหัสร้านค้าก่อน"*
    + *"ขอปรับในส่วนให้แอคเค้า sup ใช้งานได้"* */
 const ord=await ev(()=>{
   S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};
   DT.ty={};DT.sub={};DT.ln={};DT.man='';DT.ex='';DT.list=[];
   DT.f.gt='F';DT.f.gc='60900012';DT.f.gn='ของแถม';DT.f.gv=1;DT.f.gvU='pc';
   DT.f.buy='60100012';DT.f.bn='ของขาย';DT.f.bt='Q';DT.f.min=8;DT.f.minU='pc';
   DT.f.steps=1;DT.f.fe='N';DT.f.d1=dtTomorrow();DT.f.d2='2026-12-31';
   renderDtd();
   const b=document.getElementById('dtdBody');
   const steps=[...b.querySelectorAll('.dt-h .no')].map(e=>
     e.textContent.trim()+(e.parentElement.textContent||'').replace(/\s+/g,' ').trim().slice(1,12));
   /* ยังไม่เลือกร้าน → dtCheck ต้องฟ้อง (นี่คือเหตุผลที่ร้านต้องขึ้นก่อน) */
   const noShop=dtCheck(DT.f).err.join(' | ');
   return {steps:steps,noShop:noShop,
     shopTop:b.innerHTML.indexOf('โปรนี้ให้ร้านไหน'),
     formTop:b.innerHTML.indexOf('ลูกค้าจะได้อะไร'),
     outTop:b.innerHTML.indexOf('ช่วงวันที่ แล้วออกไฟล์')};});
 t('ขั้นที่ 1 คือ "เลือกร้าน" — ขึ้นก่อนทุกอย่าง',
   /^1\s*🏪/.test(ord.steps[0]||''),JSON.stringify(ord.steps));
 t('…แล้วค่อยสินค้า (2,3) และวันที่/ออกไฟล์ (4)',
   /^2\s*🎁/.test(ord.steps[1]||'')&&/^3\s*🛒/.test(ord.steps[2]||'')&&/^4\s*📅/.test(ord.steps[3]||''),
   JSON.stringify(ord.steps));
 t('…ลำดับบนหน้าจอจริงก็เรียงแบบนั้น (ร้าน → สินค้า → ออกไฟล์)',
   ord.shopTop>0&&ord.shopTop<ord.formTop&&ord.formTop<ord.outTop,
   ord.shopTop+' < '+ord.formTop+' < '+ord.outTop);
 t('เหตุผลที่ต้องสลับ: ยังไม่เลือกร้าน = กด ➕ ไม่ได้ (เป็น error จริง)',
   /ร้าน/.test(ord.noShop),ord.noShop.slice(0,90));

 const sup=await ev(()=>{
   /* ⚠️ ล้าง dx ก่อน — ปุ่ม "เอากลับมา" เป็นของผู้จัดการคนเดียวโดยตั้งใจ (PJP.out บันทึกผ่าน
      /api/save ซึ่งรับแต่ role manager) §⑪ ตรวจข้อนั้นไว้แล้ว ตรงนี้วัด "หน้าทำงานปกติ" */
   Object.keys((PJP&&PJP.out)||{}).forEach(k=>{delete PJP.out[k].dx;});
   const grab=(who)=>{S.user=who;renderDtd();
     const b=document.getElementById('dtdBody');
     return {html:b.innerHTML.length,
       btn:[...b.querySelectorAll('button')].length,
       dl:/ดาวน์โหลดไฟล์/.test(b.textContent||''),
       save:/บันทึกทั้ง|บันทึกโปร/.test(b.textContent||''),
       edit:dtCanEdit()};};
   const m=grab({id:'manager',role:'manager',name:'ผู้จัดการ'});
   const s=grab({id:'sup',role:'sup',name:'หัวหน้าเซลล์'});
   /* ไม่มีไฟล์สต็อก → ข้อความต้องบอก "สิ่งที่คนคนนั้นทำได้จริง" */
   const was=STOCKD;STOCKD={rows:[],up:0,date:''};if(typeof stkBust==='function')stkBust();
   S.user={id:'manager',role:'manager'};renderDtd();
   const mTxt=(document.getElementById('dtdBody').textContent||'').replace(/\s+/g,' ');
   S.user={id:'sup',role:'sup'};renderDtd();
   const sTxt=(document.getElementById('dtdBody').textContent||'').replace(/\s+/g,' ');
   STOCKD=was;if(typeof stkBust==='function')stkBust();
   S.user={id:'manager',role:'manager',name:'ผู้จัดการ'};renderDtd();
   return {m:m,s:s,mTxt:mTxt,sTxt:sTxt};});
 t('ซุปเขียนได้ (dtCanEdit)',sup.s.edit===true);
 t('ซุปเห็นหน้าเดียวกับผู้จัดการเป๊ะ — ขนาดเท่ากัน ปุ่มเท่ากัน',
   sup.s.html===sup.m.html&&sup.s.btn===sup.m.btn,
   sup.s.html+'/'+sup.m.html+' · '+sup.s.btn+'/'+sup.m.btn+' ปุ่ม');
 t('…ปุ่มดาวน์โหลดไฟล์และปุ่มบันทึก ซุปมีครบ',sup.s.dl===true&&sup.s.save===true);
 t('ไม่มีไฟล์สต็อก: ผู้จัดการได้ข้อความ "อัพไฟล์เอง"',/อัพไฟล์สต็อก/.test(sup.mTxt),sup.mTxt.slice(0,120));
 t('…แต่ซุปอัพไฟล์ไม่ได้ จึงต้องบอกว่า "ขอให้แอดมินอัพให้" ไม่ใช่สั่งสิ่งที่กดไม่ได้',
   /ขอให้แอดมินอัพไฟล์สต็อก/.test(sup.sTxt)&&!/^.*ควรอัพไฟล์สต็อกของวันนี้ก่อน/.test(sup.sTxt),
   sup.sTxt.slice(0,140));

 /* ================= ⑳ มือถือ 390px — แถวตัวเลือกต้องไม่เลื่อนซ้ายขวา ================= */
 await pg.setViewportSize({width:390,height:844});
 const m=await ev(()=>{
   renderDtd();
   const doc=document.documentElement;
   const rows=[...document.querySelectorAll('#dtdBody .dt-pick')];
   let overflow=0,outside=0;
   rows.forEach(r=>{
     if(r.scrollWidth>r.clientWidth+1)overflow++;
     const rb=r.getBoundingClientRect();
     [...r.children].forEach(c=>{const cb=c.getBoundingClientRect();
       if(cb.right>rb.right+1||cb.left<rb.left-1)outside++;});
   });
   const small=[...document.querySelectorAll('#dtdBody .dt-opt,#dtdBody .dt-big')]
     .filter(x=>x.getBoundingClientRect().height<40).length;
   const ovx=[...document.querySelectorAll('#dtdBody .dt-pick')]
     .map(x=>getComputedStyle(x).overflowX).filter(v=>v==='auto').length;
   return {scroll:doc.scrollWidth>doc.clientWidth+1,rows:rows.length,
     overflow:overflow,outside:outside,small:small,ovx:ovx};});
 t('ที่ 390px หน้าไม่เลื่อนแนวนอน',m.scroll===false);
 t('แถวตัวเลือกทุกแถวพับลงบรรทัดใหม่ ไม่เลื่อนซ้ายขวา',m.overflow===0&&m.ovx===0,
   m.overflow+'/'+m.ovx);
 t('ทุกตัวเลือกอยู่ในกรอบแถวของตัวเอง (กดโดนจริง)',m.outside===0&&m.rows>0,
   m.outside+' of '+m.rows+' rows');
 t('ปุ่มทุกปุ่มสูงอย่างน้อย 40px (ขนาดนิ้ว)',m.small===0,m.small);
 /* 📱 แถวสินค้าบนมือถือ — ชื่อเต็มบรรทัด จำนวน+ปุ่มบรรทัดถัดไป ➕ อยู่ขวา ไม่ตกบรรทัด
    (เจ้าของ 7 ธ.ค. 69: *"ฝากปรับการจัดหน้าให้ดูง่ายขึ้น สบายตากว่านี้นิดนึง"*) */
 const prow=await ev(()=>{
   DT.f.gt='F';DT.f.gc='';DT.pick='';DT.fq='';renderDtd();
   const row=document.querySelector('#dtFreeList .dt-row');if(!row)return {no:1};
   const g=e=>{const r=e.getBoundingClientRect();
     return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),
       h:Math.round(r.height),r:Math.round(r.right)};};
   const R=g(row),add=row.querySelector('.dt-add'),nm=row.querySelector('.nm'),
     q=row.querySelector('.q'),rb=row.querySelector('.dt-rowb');
   return {row:R,add:add?g(add):null,nm:nm?g(nm):null,q:q?g(q):null,rb:rb?g(rb):null,
     rowWrap:getComputedStyle(row).flexWrap};});
 t('ชื่อสินค้าได้เต็มบรรทัดของตัวเอง (จำนวนลงไปอยู่บรรทัดถัดไป)',
   prow.nm&&prow.q&&prow.q.y>prow.nm.y+10,
   'ชื่อ y='+(prow.nm?prow.nm.y:0)+' · จำนวน y='+(prow.q?prow.q.y:0));
 t('…กว้างเต็มช่องที่มี ไม่ถูกบีบเป็นคอลัมน์แคบ',
   prow.nm&&prow.rb&&prow.nm.w>=prow.rb.w-30,(prow.nm?prow.nm.w:0)+' จาก '+(prow.rb?prow.rb.w:0));
 t('ปุ่ม ➕ อยู่บรรทัดเดียวกับแถว ไม่ตกลงไปลอยอยู่ข้างล่าง',
   prow.add&&prow.add.y>=prow.row.y&&prow.add.y+prow.add.h<=prow.row.y+prow.row.h+1&&
   prow.rowWrap==='nowrap',JSON.stringify([prow.row.y,prow.add.y,prow.rowWrap]));
 t('…และชิดขวาของแถว',prow.add&&prow.row.r-prow.add.r<=12,
   (prow.add?prow.row.r-prow.add.r:0)+'px จากขอบขวา');
 t('แถวไม่สูงเกินไป (เดิม 147px → ต้องต่ำกว่า 120px)',prow.row.h<120,prow.row.h+'px');
 await pg.setViewportSize({width:1280,height:900});

 /* ==========================================================================
  * ㉑ 📒 โปรที่บันทึกไว้ — จัดกลุ่มรายแบรนด์ / รายเดือน / รายวัน
  * เจ้าของ 9 ธ.ค. 69 ตอนใบสะสมถึง 18 ใบในเดือนเดียว: *"โปรที่บันทึก ปรับเป็นรายเดือน
  *   รายวัน รายแบรนด์ ให้กดเข้าไปเลือกดูง่ายๆหน่อย เป็นดูตามเวลาสร้างโปร หรือตามแบรนด์
  *   ในโปรก็ได้"*
  * ⛔ รหัส/ชื่อร้านสมมติทั้งหมด — รีโปเป็นสาธารณะ
  * ======================================================================== */
 const SV=await ev(()=>{
   /* ชื่อสินค้าทรงเดียวกับหน้าจอจริง (แบรนด์เดียวหลายสูตร + ใบที่ตั้งชื่อเอง) */
   const P={"90000001":"โอโม ซันชายน์ FO69 6X1700G","90000002":"โอโม ซันชายน์ ฟลอรัล FO69 6X1700G",
     "90000003":"โอโม ซันชายน์ ลดอับ FO69 6X1700ก",
     "90000011":"บรีสเอกเซล แป้งเด็ก ฟ้า 6X1150ก","90000012":"บรีสเอกเซล ลิลลี่แดง 6X1150ก",
     "90000013":"บรีสเอกเซล แอคทีฟเฟรช 6X1250 กรัม","90000016":"บรีสเอกเซล 6X1250 กรัม",
     "90000021":"คอมฟอร์ท เพียวแฮปปี้ 3X2000ML"};
   MASTER={items:Object.assign({},P)};
   const D1=Date.UTC(2026,11,8,3),D2=Date.UTC(2026,11,9,4),D3=Date.UTC(2026,10,28,5);
   const mk=(c,at,m)=>({nm:P[c]+" · แถม "+P[c],m:m,buy:c,bt:"Q",min:11,minU:"pc",gt:"F",gv:3,
     gvU:"pc",gc:c,steps:1,fe:"N",d1:"2026-12-10",d2:"2026-12-31",ver:"V2",
     sel:{ty:[],sub:[],ln:[],man:["7001"],ex:[]},by:"manager",byName:"ผู้จัดการฝ่ายขาย",at:at,up:at+9});
   const it={};
   Object.keys(P).forEach((c,i)=>{it["s"+i]=mk(c,i<3?D1:(i<7?D2:D3),i<7?"2026-12":"2026-11");});
   /* ใบที่ "คนตั้งชื่อเอง" — แบรนด์ต้องมาจากสินค้า ไม่ใช่ชื่อใบ (กฎ ①) */
   it.sx=Object.assign(mk("90000016",D2,"2026-12"),{nm:"บรีส 1250 11FREE3"});
   /* ใบที่ "สร้างวันหนึ่ง แล้วมาแก้อีกวันหนึ่ง" — วันที่ต้องยึด at ไม่ใช่ up (กฎ ②) */
   it.sold=Object.assign(mk("90000021",D3,"2026-11"),{nm:"ใบเก่าที่เพิ่งมาแก้",up:D2+5000});
   /* ชื่อแบรนด์ยาวมาก — หัวกลุ่มต้องไม่ดันเลยขอบการ์ดที่ 390px */
   P["90000099"]="คอมฟอร์ทอัลตร้าเพียวแฮปปี้สดชื่นนานพิเศษ 3X2000ML";
   MASTER.items["90000099"]=P["90000099"];
   it.slong=mk("90000099",D2,"2026-12");
   /* ใบที่อ่านแบรนด์/เดือนไม่ออก — ต้องมีกลุ่มของตัวเองและถูกนับ (กฎ ⑥) */
   it.sz={nm:"โปรไม่ระบุสินค้า",m:"",buy:"",bt:"A",min:150,minU:"pc",gt:"P",gv:5,gvU:"pc",gc:"",
     steps:1,fe:"N",d1:"",d2:"",ver:"V2",sel:{ty:[],sub:[],ln:[],man:[],ex:[]},
     by:"manager",byName:"ผู้จัดการฝ่ายขาย",at:0,up:D1};
   DTD={items:it,del:{},up:Date.now()};
   try{localStorage.removeItem('bddtgv');}catch(e){}
   DT.gv="";DT.go={};DT.sq="";
   const before=JSON.stringify(DTD);
   dtSec('saved');
   const el=document.getElementById('dtdBody');
   const heads=()=>[...el.querySelectorAll('.dt-gh')].map(h=>h.innerText.replace(/\s+/g,' ').trim());
   const openN=()=>[...el.querySelectorAll('.dt-grp.on .dt-saved>div')].length;
   const R={def:heads(),cards:el.querySelectorAll('.dt-saved>div').length,open0:openN()};
   dtGoTog(0);R.open1=openN();R.head0=el.querySelector('.dt-gh').innerText.replace(/\s+/g,' ').trim();
   /* ใบ "บรีส 1250 11FREE3" ต้องอยู่ในกลุ่มบรีสเอกเซล */
   R.inBreeze=[...el.querySelectorAll('.dt-grp.on .dt-saved>div b')].map(b=>b.textContent)
     .indexOf('บรีส 1250 11FREE3')>=0;
   dtSetGv('m');R.byM=heads();
   dtSetGv('day');R.byD=heads();
   dtSetGv('brand');
   /* ⑤ กางกลุ่มต้องไม่วาดกล่องรายการใหม่ — ทำเครื่องหมายไว้ที่โหนดแล้วดูว่ายังอยู่ไหม */
   const mark=el.querySelector('.dt-grp');if(mark)mark.dataset.mark='1';
   const qi=document.getElementById('dtSavedQ');
   if(qi){qi.focus();qi.setSelectionRange(0,0);}
   dtGoTog(1);
   R.keepNode=!!(el.querySelector('.dt-grp')&&el.querySelector('.dt-grp').dataset.mark==='1');
   R.keepFocus=(document.activeElement&&document.activeElement.id==='dtSavedQ');
   /* ④ พิมพ์แล้วช่องค้นหาต้องไม่ถูกสร้างใหม่ (เคอร์เซอร์ไม่กระโดด) */
   qi.value='บ';qi.dispatchEvent(new Event('input',{bubbles:true}));
   R.typeFocus=(document.activeElement&&document.activeElement.id==='dtSavedQ');
   R.sameInput=(document.getElementById('dtSavedQ')===qi);
   R.typeSq=String(DT.sq||'');
   DT.go={};                                   /* กลุ่มพับหมด — ให้ "ค้นแล้วกาง" พิสูจน์ตัวเอง */
   DT.sq='บรีส';dtSavedPaint();R.q1=heads();R.q1n=openN();
   DT.sq='โอโม 1700';dtSavedPaint();R.q2=heads();      /* สองคำ ต้องเจอทั้งคู่ (bdHit) */
   DT.sq='1700 โอโม';dtSavedPaint();R.q3=heads();      /* สลับลำดับคำต้องได้เท่ากัน */
   DT.go={};DT.sq='900000';dtSavedPaint();           /* ตรงหลายกลุ่ม — one=false */
   R.mg=heads();R.mgOpen=[...el.querySelectorAll('.dt-grp')].every(g=>g.classList.contains('on'));
   DT.sq='zzzz';dtSavedPaint();
   const none=el.querySelector('.dt-gnone');R.miss=none?none.innerText:'';
   DT.sq='';dtSavedPaint();
   R.same=(JSON.stringify(DTD)===before);                /* อ่านอย่างเดียว */
   R.pref='';try{R.pref=localStorage.getItem('bddtgv')||'';}catch(e){}
   return R;});
 t('㉑ จัดกลุ่มรายแบรนด์ — แบรนด์เดียวรวมเป็นกลุ่มเดียว เรียงใบเยอะก่อน',
   SV.def[0]==='▸ 🏷 บรีสเอกเซล 5 โปร'&&SV.def[1]==='▸ 🏷 โอโม 3 โปร',SV.def.join(' | '));
 t('㉑ กลุ่ม "ไม่ระบุแบรนด์" มีจริงและจมท้ายเสมอ',
   SV.def[SV.def.length-1]==='▸ 🏷 ไม่ระบุแบรนด์ 1 โปร',SV.def[SV.def.length-1]);
 t('㉑ ทุกใบยังอยู่ครบ ไม่มีใบไหนหายไปจากการจัดกลุ่ม',SV.cards===12,SV.cards+' ใบ');
 t('㉑ เปิดมาแล้วพับไว้ทุกกลุ่ม (กดเข้าไปดูทีละกลุ่ม)',SV.open0===0,SV.open0);
 t('㉑ กดหัวกลุ่มแล้วกางเฉพาะกลุ่มนั้น',SV.open1===5&&SV.head0.indexOf('▾')===0,
   SV.open1+' ใบ · '+SV.head0);
 t('㉑ แบรนด์อ่านจากสินค้า ไม่ใช่ชื่อใบ (ใบที่ตั้งชื่อเอง "บรีส 1250 11FREE3" อยู่กลุ่มบรีสเอกเซล)',
   SV.inBreeze===true);
 t('㉑ จัดกลุ่มรายเดือนของโปร — เดือนใหม่ก่อน · ไม่ระบุเดือนอยู่ท้าย',
   SV.byM[0]==='▸ 📅 ธ.ค. 2569 9 โปร'&&SV.byM[1]==='▸ 📅 พ.ย. 2569 2 โปร'&&
   SV.byM[2]==='▸ 📅 ไม่ระบุเดือน 1 โปร',SV.byM.join(' | '));
 t('㉑ จัดกลุ่มรายวันที่สร้าง (at) — วันใหม่ก่อน',
   SV.byD[0].indexOf('🗓 9 ธ.ค. 2569')>0&&SV.byD[1].indexOf('🗓 8 ธ.ค. 2569')>0,SV.byD.join(' | '));
 t('㉑ …ใบที่สร้างไว้นานแล้วแต่เพิ่งมาแก้ ต้องอยู่วันที่สร้าง ไม่ใช่วันที่แก้ (at ไม่ใช่ up)',
   SV.byD[SV.byD.length-1]==='▸ 🗓 28 พ.ย. 2569 2 โปร',SV.byD.join(' | '));
 t('㉑ กางกลุ่มแล้วไม่วาดกล่องรายการใหม่ (โหนดเดิมยังอยู่)',SV.keepNode===true);
 t('㉑ …และช่องค้นหาไม่หลุดโฟกัส',SV.keepFocus===true);
 t('㉑ พิมพ์ค้นหาแล้วช่องค้นหาต้องเป็นตัวเดิม เคอร์เซอร์ไม่กระโดด',
   SV.sameInput===true&&SV.typeFocus===true&&SV.typeSq==='บ',
   SV.sameInput+'/'+SV.typeFocus+'/'+SV.typeSq);
 t('㉑ ค้นหาแล้วเหลือเฉพาะกลุ่มที่ตรง และกางให้เลย',
   SV.q1.length===1&&SV.q1[0].indexOf('บรีสเอกเซล')>0&&SV.q1n===5,SV.q1.join(' | ')+' · '+SV.q1n);
 t('㉑ ค้นสองคำ "โอโม 1700" ต้องเจอ (คำอยู่คนละที่ในชื่อ — กฎ bdHit)',
   SV.q2.length===1&&SV.q2[0].indexOf('โอโม')>0,SV.q2.join(' | '));
 t('㉑ …สลับลำดับคำแล้วได้เท่ากัน',JSON.stringify(SV.q2)===JSON.stringify(SV.q3),SV.q3.join(' | '));
 t('㉑ ค้นเจอหลายกลุ่ม ต้องกางให้ทุกกลุ่มที่ตรง ไม่ต้องให้กดเปิดเอง',
   SV.mg.length>=3&&SV.mgOpen===true,SV.mg.length+' กลุ่ม · กางหมด '+SV.mgOpen);
 t('㉑ ค้นไม่เจอต้องบอกเป็นคำพูด ไม่ใช่หน้าว่าง',
   SV.miss.indexOf('ไม่เจอ')>=0&&SV.miss.indexOf('12')>0,SV.miss.slice(0,60));
 t('㉑ หน้านี้อ่านอย่างเดียว — ข้อมูลโปรเหมือนเดิมเป๊ะหลังกดทุกปุ่ม',SV.same===true);
 t('㉑ จำว่าเลือกจัดกลุ่มแบบไหนไว้ในเครื่อง (ไม่ sync)',SV.pref==='brand',SV.pref);
 /* 📱 390px — หัวกลุ่มต้องกดโดน และไม่มีอะไรเลยขอบ */
 await pg.setViewportSize({width:390,height:844});
 const SVm=await ev(()=>{
   dtSetGv('brand');dtGoTog(0);
   const el=document.getElementById('dtdBody'),r=el.getBoundingClientRect();
   const vis=e=>e.offsetParent!==null;
   const over=[...el.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>r.right+1).length;
   const small=[...el.querySelectorAll('.dt-gh,.dt-opt,.dt-saved button')].filter(vis)
     .filter(e=>e.getBoundingClientRect().height<40).length;
   /* หัวกลุ่มที่ชื่อยาวสุด — ตัวเลขจำนวนต้องยังอยู่ในกรอบ */
   let worst=0;
   [...el.querySelectorAll('.dt-gh')].forEach(h=>{
     const n=h.querySelector('.dt-gn');if(!n)return;
     worst=Math.max(worst,Math.round(n.getBoundingClientRect().right-h.getBoundingClientRect().right));});
   return {doc:document.documentElement.scrollWidth,win:innerWidth,over,small,worst,
     gh:Math.round(el.querySelector('.dt-gh').getBoundingClientRect().height)};});
 t('㉑ 390px: ไม่มีอะไรเลยขอบการ์ด และหน้าไม่เลื่อนแนวนอน',
   SVm.over===0&&SVm.doc<=SVm.win,SVm.over+' · '+SVm.doc+'/'+SVm.win);
 t('㉑ 390px: หัวกลุ่มและปุ่มทุกปุ่มสูงอย่างน้อย 40px',SVm.small===0&&SVm.gh>=44,
   SVm.small+' · หัวกลุ่ม '+SVm.gh+'px');
 t('㉑ 390px: ชื่อแบรนด์ยาว ๆ ต้องไม่ดันจำนวนโปรเลยขอบหัวกลุ่ม',SVm.worst<=0,
   'เลยขอบ '+SVm.worst+'px');
 await pg.setViewportSize({width:1280,height:900});

 t('ไม่มี error ในหน้าเว็บตลอดการเทส',errs.length===0,errs.join(' | '));

 await b.close();
 let bad=0;A.forEach(([okk,n,x])=>{if(!okk)bad++;console.log((okk?'  ✓ ':'  ✗ FAIL: ')+n+(x?' → '+x:''));});
 console.log(bad?('\n'+bad+' FAILED of '+A.length):('\nALL PASS ('+A.length+' checks)'));
 process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
