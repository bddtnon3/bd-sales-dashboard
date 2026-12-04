/* 🎯 ตัวกระจาย ธันวาคม 69 — ชุดตรวจ "flow ทั้งสายยังเดินได้ และข้อมูลไม่หาย"
 *
 * เจ้าของสั่ง 4 ธ.ค. 69 ตอนเปิดใบแรกของเดือน (B20261204-01 · 55 ลัง):
 *   "มาเริ่มตัวกระจาย ออเดอร์พิเศษเดือนนี้กัน งานเราต้องโฟลวได้ดีที่สุด และข้อมูลที่ทุกคน
 *    อัพมาจะต้องไม่หายออกไป … ช่วยกัน monitor project นี้เป็นพิเศษ"
 *
 * ชุดนี้ไม่ได้แทน merge-safety (ฝั่งเซิร์ฟเวอร์) — มันซ้อม "หน้าเว็บ" ตามลำดับงานจริง
 *   แอดมินสั่ง → ซุปตั้งเป้า → เซลล์คีย์ → ยกเลิกคำสั่ง
 * แล้วถามข้อเดียวหลังทุกก้าว: ของคนก่อนหน้ายังอยู่ครบไหม
 *
 * รันก่อนเริ่มงานทุกเช้าได้:  node build.cjs && node test/browser/decflow.test.cjs
 */
const path=require('path');const fs=require('fs');const {chromium}=require('playwright-core');
const BROWSER=require('./_chrome.cjs').chromePath();
const ROOT=path.resolve(__dirname,'..','..');
const OK=[],BAD=[];const t=(n,c,x)=>(c?OK:BAD).push(n+(x!==undefined?'   ['+x+']':''));
(async()=>{
const b=await chromium.launch({executablePath:BROWSER,args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:1100,height:1000},timezoneId:'Asia/Bangkok'});
const pg=await ctx.newPage();
await ctx.route('https://bd-dec.test/**',r=>r.fulfill({status:200,contentType:'text/html; charset=utf-8',
  body:fs.readFileSync(path.join(ROOT,'public','index.html'),'utf8')}));
await pg.goto('https://bd-dec.test/');
await pg.waitForFunction(()=>typeof window.spBal==='function');

const R=await pg.evaluate(async()=>{
  document.getElementById('login').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  window.Chart=function(){return{destroy(){}}};window.ulog=()=>{};window.alert=()=>{};window.confirm=()=>true;
  window.__posts=[];const F=window.fetch;
  window.fetch=(u,o)=>{window.__posts.push({u:String(u),b:(o&&o.body)?String(o.body):''});
    return Promise.resolve({ok:true,status:200,json:()=>Promise.resolve({ok:true})});};
  const out={};
  const sid='B20261204-01',D='2026-12-04',CODE='65427743';
  const blank=()=>({slips:{},lots:{},del:{},sdel:{},ex:{},key:{},gin:{},rep:{},whq:{},ask:{},alc:{},sub:{},subdel:{}});
  CSTOCK=blank();
  CSTOCK.slips[sid]={id:sid,d:D,own:'Supervisor',g:'D',pm:'',at:Date.now(),up:1,by:'admin1',byName:'แอดมิน 1'};
  CSTOCK.lots[sid+'-r1']={id:sid+'-r1',sl:sid,sq:1,d:D,ln:'',own:'Supervisor',
    code:CODE,nm:'วาสลีน กลูต้าไฮยา PDRN 12X4X30มล',cs:55,pc:0,clr:[]};
  MASTER={items:{},det:{},up:1};MASTER.det[CODE]={ps:48};MASTER.items[CODE]='วาสลีน กลูต้าไฮยา PDRN 12X4X30มล';
  S.user={id:'admin1',role:'manager',code:'',name:'แอดมิน 1'};

  /* ① ใบนี้จับคู่โปรฯ ได้ไหม */
  const g=spPmGuess(sid);
  out.guess=g?(g.it.name+' ('+g.hit+'/'+g.n+' รหัส)'):null;
  out.pmLinked=!!(CSTOCK.slips[sid].pm);

  /* ② ยังไม่มี "แอดมินสั่ง" → ต้องเทียบกับตั้งต้นในใบ 55 ลัง และห้ามพัง */
  const b0=spBal(sid);
  out.b0={base:b0.cutCs!==undefined?b0.cutCs:null,nAsk:(spAskRecs(sid)||[]).length,st:b0.st};

  /* ③ แอดมินสั่ง 40 ลัง ของวันที่ 5 */
  SP.sid=sid;SP.ask={id:'',d:'2026-12-05',nt:'รอบแรก',it:{}};SP.ask.it[CODE]={cs:40,pc:''};
  out.askSaved=!!spAskSave(sid);
  const A1=spAskSum(sid);
  out.ask1={n:(spAskRecs(sid)||[]).length,cs:A1&&A1.cs?A1.cs[CODE]:null};

  /* ④ สั่งเพิ่มอีก 15 ลัง — ต้องต่อท้าย ไม่ทับ */
  SP.ask={id:'',d:'2026-12-08',nt:'สั่งเพิ่ม',it:{}};SP.ask.it[CODE]={cs:15,pc:''};
  spAskSave(sid);
  const A2=spAskSum(sid);
  out.ask2={n:(spAskRecs(sid)||[]).length,cs:A2&&A2.cs?A2.cs[CODE]:null,
    nt:(spAskRecs(sid)||[]).map(r=>r.nt).join('|')};

  /* ⑤ ซุปตั้งเป้าให้ CT11 20 ลัง · CT15 20 ลัง (วันที่ 5) */
  S.user={id:'sup',role:'sup',code:'',name:'หัวหน้าเซลล์'};
  const key=(ln,cs)=>{CSTOCK.key[sid+'|2026-12-05|'+ln]={it:{[CODE]:{sc:cs,sp:0,fc:0,fp:0}},by:'sup',at:Date.now(),n:1,h:[]};};
  key('CT11',20);key('CT15',20);
  const sup=spSupSum(sid);
  out.sup={cs:sup?sup.cs:null,pcs:sup&&sup.pcs?sup.pcs[CODE]:null,unk:(sup&&sup.unk)||[]};

  /* ⑥ เซลล์ CT11 คีย์เลขออเดอร์ — แล้วเช็คว่าของซุปและของแอดมินยังอยู่ */
  S.user={id:'2096_11',role:'sales',code:'209611',name:'CT11'};
  CSTOCK.rep[sid+'|2026-12-05|CT11']={it:{},no:['1034700001','1034700002'],by:'2096_11',at:Date.now(),n:1,h:[]};
  out.after={ask:(spAskRecs(sid)||[]).length,
    key:Object.keys(CSTOCK.key).length,rep:Object.keys(CSTOCK.rep).length,
    lots:Object.keys(CSTOCK.lots).length,slip:!!CSTOCK.slips[sid]};

  /* ⑦ เป้าของใบ = ผลรวมคำสั่งแอดมิน (55) ไม่ใช่ตั้งต้นในใบ */
  S.user={id:'manager',role:'manager',code:'',name:'ผู้จัดการฝ่ายขาย'};
  const b1=spBal(sid);
  out.b1={st:b1.st,nAsk:(spAskRecs(sid)||[]).length};

  /* ⑧ ยกเลิกคำสั่งที่สอง → ต้องเป็น del:1 ไม่ใช่ลบคีย์ และเป้าลดเหลือ 40 */
  S.user={id:'admin1',role:'manager',code:'',name:'แอดมิน 1'};
  const recs=spAskRecs(sid);const second=recs[recs.length-1];
  await spAskDel(second.key);
  const A3=spAskSum(sid);
  out.cancel={keysStill:Object.keys(CSTOCK.ask).length,
    live:(spAskRecs(sid)||[]).length,cs:A3&&A3.cs?A3.cs[CODE]:null,
    tomb:Object.keys(CSTOCK.ask).some(k=>CSTOCK.ask[k].del===1)};

  /* ⑨ ทุกอย่างที่เขียน ต้องยิงผ่าน api/spord เท่านั้น */
  out.posts=window.__posts.map(p=>p.u.replace(/^https?:\/\/[^/]+/,''));
  window.fetch=F;
  return out;});

/* ---------- ผูกใบเข้ากับโปรโมชั่นของเดือน ---------- */
const L=await pg.evaluate(()=>{
  const sid='B20261204-01',D='2026-12-04';
  const mk=code=>{CSTOCK={slips:{},lots:{},del:{},sdel:{},ex:{},key:{},gin:{},rep:{},whq:{},ask:{},alc:{}};
    CSTOCK.slips[sid]={id:sid,d:D,own:'Supervisor',g:'D',pm:'',at:Date.now(),up:1};
    CSTOCK.lots[sid+'-r1']={id:sid+'-r1',sl:sid,sq:1,d:D,code:code,nm:'วาสลีน กลูต้าไฮยา',cs:55,pc:0,clr:[]};};
  S.user={id:'manager',role:'manager',code:'',name:'ผู้จัดการ'};
  const o={};
  PROMO={items:{},res:{},sales:{},ord:{},del:{},up:1};
  mk('65427743');o.noSeed=!!spPmGuess(sid);
  PM.m='2026-12';pmSeedLoad('2026-12');
  o.loaded=pmAll().filter(x=>x.m==='2026-12').length;
  mk('65427743');let g=spPmGuess(sid);o.eco=g?g.it.name:null;
  mk('69999999');g=spPmGuess(sid);o.other=g?g.it.name:null;
  o.codes=pmAll().filter(x=>x.m==='2026-12')
    .map(x=>({n:x.name.replace(/^CT /,'').replace(/ธันวาคม'26\s*:?\s*/,''),
      m:(x.prod||[]).filter(p=>(p.k||'m')==='m').length}));
  return o;});

console.log('ใบ B20261204-01 — ซ้อมทั้ง flow\n');
console.log('① จับคู่โปรโมชั่น:', R.guess||'** ไม่เจอโปรที่รหัสตรงกัน **','· ผูกไว้แล้ว:',R.pmLinked?'ใช่':'ยัง');
console.log('② ยังไม่มีคำสั่งแอดมิน → nAsk',R.b0.nAsk,'· สถานะ',R.b0.st);
console.log('③ แอดมินสั่ง 40 ลัง →',R.ask1.n,'คำสั่ง · รวม',R.ask1.cs,'ลัง');
console.log('④ สั่งเพิ่ม 15 →',R.ask2.n,'คำสั่ง · รวม',R.ask2.cs,'ลัง ·',R.ask2.nt);
console.log('⑤ ซุปตั้งเป้ารวม',R.sup.cs,'ลัง =',R.sup.pcs,'ชิ้น · รหัสที่ไม่รู้ขนาดลัง',R.sup.unk.length);
console.log('⑥ หลังเซลล์คีย์ — คำสั่งแอดมิน',R.after.ask,'· เป้าซุป',R.after.key,'· เซลล์',R.after.rep,'· ใบ',R.after.slip?'อยู่':'หาย');
console.log('⑦ เป้าของใบมาจากคำสั่งแอดมิน · สถานะ',R.b1.st);
console.log('⑧ ยกเลิกคำสั่งที่ 2 → เหลือ',R.cancel.live,'คำสั่ง · รวม',R.cancel.cs,'ลัง · คีย์ในระบบยัง',R.cancel.keysStill,'· มี tombstone',R.cancel.tomb?'ใช่':'** ไม่มี **');
console.log('⑨ ยิงไป:',[...new Set(R.posts)].join(' , ')||'(ไม่ได้ยิงอะไร)');

t('แอดมินสั่งแล้วบันทึกได้',R.askSaved!==false);
t('สั่งเพิ่มต่อท้าย ไม่ทับของเดิม',R.ask2.n===2&&R.ask2.cs===55,R.ask2.n+' คำสั่ง · '+R.ask2.cs+' ลัง');
t('ประวัติเก็บหมายเหตุแยกกัน',R.ask2.nt==='รอบแรก|สั่งเพิ่ม',R.ask2.nt);
t('ซุปตั้งเป้าแล้วรวมได้ และแปลงเป็นชิ้นด้วยขนาดลังจริง',R.sup.cs===40&&R.sup.pcs===40*48&&!R.sup.unk.length,R.sup.cs+' ลัง = '+R.sup.pcs+' ชิ้น');
t('เซลล์คีย์แล้วของแอดมิน/ซุปไม่หาย',R.after.ask===2&&R.after.key===2&&R.after.rep===1&&R.after.slip);
t('ยกเลิกใช้ tombstone ไม่ลบคีย์ (แท็บเก่าดึงกลับไม่ได้)',R.cancel.tomb&&R.cancel.keysStill===2&&R.cancel.live===1);
t('ยกเลิกแล้วเป้าลดถูกต้อง',R.cancel.cs===40,R.cancel.cs+' ลัง');
t('เขียนผ่าน /api/spord เท่านั้น',R.posts.length>0&&R.posts.every(u=>u.indexOf('/api/spord')===0),[...new Set(R.posts)].join(','));
console.log('\n— ผูกใบเข้ากับโปรของเดือน —');
console.log('  ยังไม่กด 📥 ใส่โปรของเดือน → จับคู่ได้ไหม:',L.noSeed?'ได้':'ไม่ได้ (ต้องกด 📥 ก่อน)');
console.log('  กด 📥 แล้ว มีโปร ธ.ค.',L.loaded,'ใบ · รหัส Eco Trophy →',L.eco||'ไม่เจอ');
console.log('  รหัสที่ไม่อยู่ในโปรไหนเลย →',L.other||'ไม่เจอ (ถูกต้อง — ไม่เดาให้)');
console.log('  โปรที่ยังไม่มีรหัสสินค้าหลัก:',L.codes.filter(x=>!x.m).map(x=>x.n.trim()).join(' · ')||'ไม่มี');
t('ยังไม่ใส่โปรของเดือน ระบบต้องไม่จับคู่มั่ว',L.noSeed===false);
t('ใส่โปรแล้ว + รหัสตรง → ชี้ถูกใบ',L.eco==="Eco Trophy ธันวาคม'26",L.eco);
t('รหัสไม่ตรงโปรไหนเลย → ไม่เดาให้',L.other===null);
t('โปร ธ.ค. เข้าระบบครบ 8 ใบ',L.loaded===8,L.loaded+' ใบ');
t('⚠️ ยังมีโปรที่ไม่มีรหัสหลัก — ซุปต้องใส่ก่อนจึงตามยอดได้',L.codes.filter(x=>!x.m).length===6,
  L.codes.filter(x=>!x.m).length+' ใบยังไม่มีรหัส');
console.log('\n'+OK.map(x=>'  ok    '+x).join('\n'));
if(BAD.length)console.log(BAD.map(x=>'  FAIL  '+x).join('\n'));
console.log('\n'+(BAD.length?BAD.length+' ตก':'ผ่านหมด')+' จาก '+(OK.length+BAD.length));
await b.close();process.exit(BAD.length?1:0);
})();
