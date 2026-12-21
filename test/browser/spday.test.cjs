/* 📅 "สองเว็บขึ้นตัวเลขไม่ตรงกัน" — ชุดตรวจว่าทุกบทบาทอ่าน "วันเดียวกัน" และหน้าจอบอกวันชัด
 *
 * เจ้าของแจ้ง 4 ธ.ค. 69 พร้อมรูปสองจอ ถ่ายนาทีเดียวกัน (10:41) ของใบ B20261204-01:
 *   "ซุปเข้าไปตั้งเป้าไว้แล้ว บัคแรกที่เจอคือจำนวนที่ในเวปซุปใส่ มันขึ้นไม่ตรงเว็บ Manager
 *    ช่วยเจาะเข้าไปหาปัญหาหน่อยว่าทำไมเป็นแบบนี้ แล้วยึดจำนวนจากเว็บของซุป
 *    แล้วช่วยแก้ไขปัญหาส่วนอื่นด้วย แต่ละเว็บผู้ใช้งานข้อมูลไม่ตรงกัน"
 *
 * จอซุป    : เป้าวันนี้ทั้งใบ 52 ลัง · 0 จาก 9 สาย · CT11 "กรอกโดย Supervisor 10:37" 4 ลัง
 * จอผู้จัดการ: หัวข้อ "วันที่ 7 ธ.ค. 2569" · 20 ลัง · 0 จาก 5 สาย · CT11 ว่าง ไม่มีป้ายกรอกโดย
 *
 * วัดแล้ว: **ไม่มีข้อมูลหาย** — เลขทั้งสองจอถูกต้องแต่เป็นของคนละวัน
 *   52 ลัง 9 สาย = วันหนึ่ง · 20 ลัง 5 สาย (4×5) = อีกวันหนึ่ง และ CT11 ไม่มีเป้าในวันหลัง
 * ต้นเหตุคือ SP.day เป็นตัวแปรของทั้งหน้า ไม่ผูกกับใบ และ spDay คืนค่ามันทันทีโดยไม่ตรวจ
 * ส่วนหน้าจอบอกวันแค่เป็นหัวข้อเฉย ๆ ไม่มีป้าย วันนี้/ล่วงหน้า/ย้อนหลัง จึงเทียบข้ามวันได้โดยไม่รู้
 *
 * ชุดนี้สร้างสถานะเดียวกับสองจอนั้น แล้วตรวจสี่เรื่อง:
 *   ① เปิดสด ๆ ทุกบทบาทต้องลงวันเดียวกัน   ② วันที่ของใบอื่นต้องไม่ติดมา
 *   ③ ทุกขั้นที่ทำงานเป็นวัน ต้องมีป้ายบอกวัน  ④ สายที่ไม่มีเป้า ต้องเขียนว่า "ยังไม่ได้ตั้งเป้า"
 *
 * รัน: node build.cjs && node test/browser/spday.test.cjs
 * รหัสสินค้า/ชื่อร้านในไฟล์นี้สมมุติขึ้นทั้งหมด — repo เป็น public
 */
const path=require('path');const fs=require('fs');const {chromium}=require('playwright-core');
const BROWSER=require('./_chrome.cjs').chromePath();
const ROOT=path.resolve(__dirname,'..','..');
const OK=[],BAD=[];const t=(n,c,x)=>(c?OK:BAD).push(n+(x!==undefined?'   ['+x+']':''));
(async()=>{
const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:1100,height:1000},timezoneId:'Asia/Bangkok'});
const pg=await ctx.newPage();
await ctx.route('https://bd-day.test/**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',
  body:fs.readFileSync(path.join(ROOT,'public','index.html'),'utf8')}));
await pg.goto('https://bd-day.test/');
await pg.waitForFunction(()=>typeof window.spDay==='function');

const R=await pg.evaluate(()=>{
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};window.ulog=()=>{};window.alert=()=>{};window.confirm=()=>true;
  window.__posts=[];
  window.fetch=(u,o)=>{window.__posts.push(String(u));
    return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({ok:true})});};
  const out={};
  const A='B20261204-01',B='B20261130-09',CODE='65676239',NM='วาสลีน กลูต้าไฮยา PDRN 12X4X30มล';
  /* ⚠️ ตั้งใจ "ไม่" ใส่ sub/subdel ไว้ล่วงหน้า — แท็บที่รับ state มาจากเซิร์ฟเวอร์รุ่นเก่า
     ก็ไม่มีสองคีย์นี้ · ข้อ ⑦ ด้านล่างวัดว่า "การวาดจอ" ต้องไม่งอกคีย์เพิ่มเกินรูปร่างถาวร */
  CSTOCK={slips:{},lots:{},del:{},sdel:{},ex:{},key:{},gin:{},rep:{},whq:{},ask:{},alc:{}};
  [[A,'2026-12-04'],[B,'2026-11-30']].forEach(([s,d])=>{
    CSTOCK.slips[s]={id:s,d:d,own:'Supervisor',g:'D',pm:'',at:Date.now(),up:1,by:'admin1',byName:'แอดมิน 1'};
    CSTOCK.lots[s+'-r1']={id:s+'-r1',sl:s,sq:1,d:d,ln:'',own:'Supervisor',
      code:CODE,nm:NM,cs:55,pc:0,clr:[]};});
  MASTER={items:{},det:{},up:1};MASTER.det[CODE]={ps:48};MASTER.items[CODE]=NM;
  const set=(s,ymd,ln,cs,at)=>{CSTOCK.key[s+'|'+ymd+'|'+ln]={it:{[CODE]:{sc:cs,sp:0,fc:0,fp:0}},
    by:'sup',byName:'หัวหน้าเซลล์ (Supervisor)',at:at||Date.now(),n:1,h:[]};};
  /* 🖼 สร้างให้ตรงกับสองจอจริง: วันแรก 9 สาย รวม 52 ลัง · วันหลัง 5 สาย ละ 4 ลัง = 20 ลัง
     และ CT11 มีเป้า "เฉพาะวันแรก" ซึ่งเป็นเหตุที่จอผู้จัดการขึ้น CT11 ว่าง */
  /* วันที่ต้องนับจากวันนี้ ไม่ใช่วันตายตัว (บทเรียน §8) — ไม่งั้นพอเลยวันนั้นไป spDay จะลงคนละวัน */
  const dPlus=n=>{const x=new Date();x.setDate(x.getDate()+n);return ymdOf(x);};
  const D1=dPlus(2),D2=dPlus(4),DE=dPlus(12);out.D2=D2;out.labs=[fmtDayMon(D1),fmtDayMon(D2)];
  ['CT11','CT12','CT13','CT14','CT15'].forEach(l=>set(A,D1,l,4));
  ['CT16','CT17','CT19','CT22'].forEach(l=>set(A,D1,l,8));
  ['CT12','CT13','CT14','CT15','CT16'].forEach(l=>set(A,D2,l,4));
  set(B,'2026-11-30','CT11',9);                /* ใบอื่น วันอื่น — ต้องไม่ติดมา */
  const snap=()=>JSON.stringify(CSTOCK);
  /* 🔒 รูปร่างถาวรของ CSTOCK สร้างครั้งเดียวที่ "สัมผัสแรก" (cstOk) — ไม่ใช่งอกกลางการวาดจอ
     เทียบจาก "หลัง cstOk แต่ยังไม่วาดอะไร" จึงจับได้ว่ามีหน้าไหนไปสร้างแมพเองหรือไม่ */
  cstOk();
  const shape=Object.keys(CSTOCK).sort().join(',');
  const before=snap();

  const look=(role,id,nm)=>{
    S.user={id:id,role:role,code:'',name:nm};
    const ymd=spDay(SP.sid),tot=spKeySum(SP.sid,ymd);let cs=0;
    Object.keys(tot).forEach(c=>{cs+=tot[c].sc+tot[c].fc;});
    const tr=spTrack(SP.sid,ymd),h=spKeyHtml(SP.sid);
    return {ymd:ymd,cs:cs,nTgt:tr.filter(x=>x.has).length,html:h,
      head:(h.match(/<h3>([^<]*)<\/h3>/)||[])[1]||"",
      bar:/sp-wd-l/.test(h),pill:/sp-wd-p/.test(h),
      cardDay:/เป้าทั้งใบ · /.test(h),stray:/เป้าวันนี้ทั้งใบ/.test(h),
      ct11Set:/สาย CT11 <span class="psub">· กรอกโดย/.test(h),
      ct11None:/สาย CT11 <span class="psub">· ยังไม่ได้ตั้งเป้า/.test(h),
      noneBox:/ใบนี้ยังไม่มีเป้าของ/.test(h)};};

  /* ① เปิดสด ๆ — ซุป กับ ผู้จัดการ ต้องลงวันเดียวกัน เลขเดียวกัน */
  SP.sid=A;SP.day="";SP.daySid="";
  S.user={id:'manager',role:'manager',code:'',name:'ผู้จัดการ'};out.days=spDays(A);
  out.sup=look('sup','sup','หัวหน้าเซลล์');
  SP.sid=A;SP.day="";SP.daySid="";out.mgr=look('manager','manager','ผู้จัดการฝ่ายขาย');
  SP.sid=A;SP.day="";SP.daySid="";out.adm=look('manager','admin1','แอดมิน 1');

  /* ② ผู้จัดการกดเลือกวันที่ 7 ในใบนี้เอง → อยู่ที่วันนั้นได้ (กฎ: ทุกช่องปฏิทินกดได้)
        แต่หน้าจอต้องบอกให้รู้ว่าไม่ใช่วันตั้งต้น */
  SP.sid=A;spSetDay(D2);out.picked=look('manager','manager','ผู้จัดการฝ่ายขาย');

  /* ③ เลือกวันในใบ B แล้วเปิดใบ A → ห้ามเอาวันของใบ B มาใช้ */
  SP.sid=B;spSetDay('2026-11-30');SP.sid=A;out.cross=look('manager','manager','ผู้จัดการฝ่ายขาย');

  /* ④ เดินไปวันที่ใบนี้ไม่มีเป้าเลย — ต้องพูดออกมา ไม่ใช่โชว์ตาราง 0 เฉย ๆ */
  SP.sid=A;spSetDay(DE);out.empty=look('manager','manager','ผู้จัดการฝ่ายขาย');

  /* ⑤ ป้ายบอกวันบนขั้นอื่นที่ทำงานเป็นวัน */
  SP.sid=A;spSetDay(D1);
  S.user={id:'admin1',role:'manager',code:'',name:'แอดมิน 1'};
  const ah=spAdmHtml(A);
  out.adminBar=/sp-wd-l/.test(ah)&&/กำลังตรวจงานของวันที่/.test(ah);
  S.user={id:'2096_11',role:'sales',code:'209611',name:'CT11'};
  const mh=spKeyHtml(A);
  out.salesBar=/sp-wd-l/.test(mh);
  out.salesDay=spDay(A);

  out.after=snap();out.unchanged=(before===out.after);
  out.shape=shape;out.shape2=Object.keys(CSTOCK).sort().join(',');
  out.grew=out.shape2.split(',').filter(k=>shape.indexOf(k)<0);
  out.posts=(window.__posts||[]).slice();
  out.today=todayISO();

  /* ⑦ "ทำไมแก้แล้วจำนวนลดลง" — 4 ธ.ค. 69 รอบสอง
     เจ้าของเห็นวันที่ 7 ธ.ค. ขึ้น 27 ลัง แล้วถามว่า *"ทำไมคุณแก้แล้วจำนวนมันลดลง ดูข้อมูลที่ซุป
     กรอกตอนแรก มัน 50 กว่าลังแล้วนะ เอาข้อมูลเดิมกลับมา"*
     พิสูจน์จากรูปของเขาเอง: 10:41 วันที่ 7 = 20 ลัง 5 สาย · ตอนนี้ = 27 ลัง 6 สาย
     (CT11 7 ลัง บันทึก 10:43) ⇒ ยอด**เพิ่มขึ้น** · 52 ลัง 9 สาย เป็นของอีกวัน
     ที่ขาดคือ "ที่ทางให้เห็นว่ามันยังอยู่" จึงมีแถบ เป้าทั้งใบ แยกตามวัน */
  S.user={id:'manager',role:'manager',code:'',name:'ผู้จัดการ'};
  SP.sid=A;
  set(A,D2,'CT11',7);                       /* ซุปเพิ่ม CT11 ในวันที่ 7 ตอน 10:43 */
  const dsum=d=>{const t=spKeySum(A,d);let cs=0;
    Object.keys(t).forEach(c=>{cs+=t[c].sc+t[c].fc;});
    return {cs:cs,n:Object.keys(spKeyByLine(A,d)).length};};
  spSetDay(D2);
  const kh=spKeyHtml(A),kd=spKeyDays(A);
  out.keep={d1:dsum(D1),d2:dsum(D2),days:kd,tot:kd.reduce((s,x)=>s+x.cs,0),
    bar:/sp-dall/.test(kh),chips:(kh.match(/class="sp-dchip/g)||[]).length,
    on:/sp-dchip on/.test(kh),has52:/<b>52<\/b>/.test(kh)};
  return out;});

const d=x=>x.ymd+' · '+String(x.cs).padStart(3)+' ลัง · '+x.nTgt+' สาย';
console.log('\n📅 วันนี้',R.today,'· ใบนี้มีเป้าในวัน',R.days.join(' , '));
console.log('\n① เปิดสด ๆ ทุกบทบาท — ต้องตรงกัน');
console.log('   ซุป       ',d(R.sup));
console.log('   ผู้จัดการ  ',d(R.mgr));
console.log('   แอดมิน 1  ',d(R.adm));
console.log('\n② ผู้จัดการกดเลือกวันเองในใบนี้ (จอที่เจ้าของถ่ายมา)');
console.log('   ',d(R.picked),'·',R.picked.head);
console.log('    ป้ายบอกวัน',R.picked.bar?'มี':'** ไม่มี **','· ป้ายห่างจากวันนี้',R.picked.pill?'มี':'** ไม่มี **',
  '· CT11',R.picked.ct11None?'เขียนว่ายังไม่ได้ตั้งเป้า':'** ว่างเฉย ๆ **');
console.log('\n③ เลือกวันในใบอื่นมาก่อน แล้วเปิดใบนี้');
console.log('   ',d(R.cross),'·',R.cross.head);
console.log('\n④ เดินไปวันที่ใบนี้ไม่มีเป้าเลย (20 ธ.ค.)');
console.log('   ',d(R.empty),'· บอกว่าไม่มีเป้าของวันนี้',R.empty.noneBox?'บอก':'** ไม่บอก **');
console.log('\n⑤ ป้ายบอกวันบนขั้นอื่น · แอดมินตรวจ',R.adminBar?'มี':'** ไม่มี **',
  '· หน้าเป้าของเซลล์',R.salesBar?'มี':'** ไม่มี **');
console.log('\n⑥ อ่านหน้าจอทั้งหมดแล้ว CSTOCK เปลี่ยนไหม:',R.unchanged?'ไม่เปลี่ยน':'** เปลี่ยน **',
  '· ยิงอะไรออกไป:',R.posts.length?R.posts.join(','):'(ไม่ยิง)');
console.log('');

/* ① วันเดียวกันทุกบทบาท — หัวใจของเรื่องนี้ */
t('เปิดสด ๆ ซุปกับผู้จัดการลงวันเดียวกัน',R.sup.ymd===R.mgr.ymd,R.sup.ymd+' / '+R.mgr.ymd);
t('เปิดสด ๆ แอดมินลงวันเดียวกับซุปด้วย',R.sup.ymd===R.adm.ymd,R.adm.ymd);
t('วันเดียวกันแล้วยอดต้องเท่ากัน',R.sup.cs===R.mgr.cs&&R.sup.cs===R.adm.cs,
  R.sup.cs+' / '+R.mgr.cs+' / '+R.adm.cs+' ลัง');
t('วันเดียวกันแล้วจำนวนสายต้องเท่ากัน',R.sup.nTgt===R.mgr.nTgt&&R.sup.nTgt===R.adm.nTgt,
  R.sup.nTgt+' / '+R.mgr.nTgt+' / '+R.adm.nTgt+' สาย');
t('ยอดของวันตั้งต้นคือ 52 ลัง 9 สาย (ตรงกับจอซุป)',R.sup.cs===52&&R.sup.nTgt===9,
  R.sup.cs+' ลัง · '+R.sup.nTgt+' สาย');

/* ② วันที่กดเลือกเองในใบนี้ ยังเปิดได้ แต่ต้องบอกให้รู้ */
t('กดเลือกวันในใบนี้เอง ยังเปิดวันนั้นได้ (ปฏิทินทุกช่องกดได้)',R.picked.ymd===R.D2,R.picked.ymd);
t('วันนั้นคือ 20 ลัง 5 สาย (ตรงกับจอผู้จัดการ — เลขถูก แต่คนละวัน)',
  R.picked.cs===20&&R.picked.nTgt===5,R.picked.cs+' ลัง · '+R.picked.nTgt+' สาย');
t('หน้าซุปจดมีแถบบอกวัน',R.picked.bar);
t('แถบบอกด้วยว่าห่างจากวันนี้เท่าไหร่ (ล่วงหน้า/ย้อนหลัง)',R.picked.pill);
t('การ์ดยอดรวมมีวันกำกับ',R.picked.cardDay);
t('ห้ามเขียน "เป้าวันนี้ทั้งใบ" บนวันที่ไม่ใช่วันนี้',!R.picked.stray);

/* ③ วันของใบอื่นห้ามติดมา */
t('วันที่เลือกในใบอื่น ไม่ติดมาที่ใบนี้',R.cross.ymd===R.sup.ymd,R.cross.ymd);
t('ใบนี้จึงไม่ขึ้น 0 ลัง 0 สาย ทั้งที่มีเป้าอยู่',R.cross.cs===52&&R.cross.nTgt===9,
  R.cross.cs+' ลัง · '+R.cross.nTgt+' สาย');

/* ④ สายที่ไม่มีเป้า และวันที่ไม่มีเป้า — ไม่รู้ ≠ ศูนย์ */
t('สายที่มีเป้า เขียนว่าใครกรอก',R.sup.ct11Set);
t('สายที่ไม่มีเป้าในวันนั้น เขียนว่า "ยังไม่ได้ตั้งเป้า" ไม่ใช่ปล่อยว่าง',R.picked.ct11None);
t('วันที่ใบนี้ไม่มีเป้าเลย ต้องบอก พร้อมชี้วันที่มีเป้า',
  R.empty.noneBox&&R.labs.some(l=>R.empty.html.indexOf('>'+l+'<')>=0),R.empty.noneBox?'บอก':'ไม่บอก');
t('วันตั้งต้นต้องไม่ขึ้นกล่อง "ไม่มีเป้า"',!R.sup.noneBox);

/* ⑤ ขั้นอื่นที่ทำงานเป็นวัน */
t('แอดมินตรวจมีแถบบอกวัน',R.adminBar);
t('หน้าเป้าของเซลล์มีแถบบอกวัน',R.salesBar);

/* ⑦ ยอดไม่ได้ลดลง — และหน้าจอต้องพิสูจน์ได้เองว่าของอีกวันยังอยู่ */
console.log('\n⑦ ซุปเพิ่ม CT11 7 ลัง ในวันที่ 7 (เหมือน 10:43 ของจริง)');
console.log('    วันแรก',R.keep.d1.cs,'ลัง',R.keep.d1.n,'สาย · วันหลัง',R.keep.d2.cs,'ลัง',R.keep.d2.n,'สาย',
  '· รวมทั้งใบ',R.keep.tot,'ลัง');
t('วันที่เปิดอยู่ได้ 27 ลัง 6 สาย (ตรงกับจอล่าสุดของเจ้าของ)',
  R.keep.d2.cs===27&&R.keep.d2.n===6,R.keep.d2.cs+' ลัง · '+R.keep.d2.n+' สาย');
t('อีกวันยังเป็น 52 ลัง 9 สาย ครบเหมือนเดิม — ไม่มีอะไรหาย',
  R.keep.d1.cs===52&&R.keep.d1.n===9,R.keep.d1.cs+' ลัง · '+R.keep.d1.n+' สาย');
t('แถบใหม่บอกยอดรวมทั้งใบ (52+27=79)',R.keep.bar&&R.keep.tot===79,R.keep.tot+' ลัง');
t('…และแยกให้เห็นทุกวันที่ตั้งเป้าไว้',R.keep.chips>=2&&R.keep.days.length===2,
  R.keep.days.map(x=>x.d+'='+x.cs).join(' , '));
t('วันที่กำลังเปิดอยู่ถูกไฮไลต์ในแถบ',R.keep.on);
t('ยอดของอีกวันโผล่บนจอเดียวกัน กดไปดูได้',R.keep.has52);

/* ⑥⑧ อ่านอย่างเดียว — และห้ามงอกแมพใหม่ระหว่างวาดจอ */
t('วาดทุกหน้าแล้วข้อมูลไม่ขยับแม้แต่ไบต์เดียว',R.unchanged);
t('วาดหน้าแล้วไม่ยิงอะไรขึ้นเซิร์ฟเวอร์',R.posts.length===0,R.posts.join(',')||'(ไม่ยิง)');
t('การวาดจอไม่งอกแมพใหม่ใน CSTOCK (รูปร่างถาวรต้องครบตั้งแต่สัมผัสแรก)',
  R.grew.length===0,R.grew.length?'งอก '+R.grew.join(','):'ไม่งอก');

console.log(OK.map(x=>'  ok    '+x).join('\n'));
if(BAD.length)console.log(BAD.map(x=>'  FAIL  '+x).join('\n'));
console.log('\n'+(BAD.length?BAD.length+' ตก':'ผ่านหมด')+' จาก '+(OK.length+BAD.length));
await b.close();process.exit(BAD.length?1:0);
})();
