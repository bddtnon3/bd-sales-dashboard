/* 📋 แอดมินสั่งให้คีย์ — ใบเดียวของเดือน แล้วสรุปสี่ขั้นเทียบกับคำสั่งนั้น
   เจ้าของวางระบบเดือนธันวาใหม่ 1 ธ.ค. 69 หลังจบเดือนพฤศจิกายน:
     *"ผมขอปรับในส่วนที่แอดมินต้องสร้างออเดอร์จากรายวัน ให้เป็นรายการสินค้าโปรโมชั่นตัวกระจาย
       นั้น ๆ แล้วกำหนดว่ามีคำสั่งให้เซลล์คีย์ตัวนี้ ณ วันนั้นกี่ลัง แล้วถ้ามีคำสั่งเพิ่มก็ให้ทำจาก
       ใบเดิมได้เลย แล้วให้ประวัติการสั่งให้คีย์เพิ่ม หรือการบันทึกว่าสินค้าได้ถูกส่งออกไปไหน
       (รูปแบบเดิมจากสต็อคกลาง) ทำจากใบเดียวของเดือนได้เลย … ไม่ต้องทำเป็นรายวันแบบเดิมมันงง"*
     *"ส่วนฝั่งของซุปและเซลล์ สามารถทำเป็นรายวันเหมือนเดิมได้"*
     *"…ออกมาเป็นเลขรวมสรุปตั้งแต่ ซุปจด เซลล์คีย์ แอดมินตรวจ ทั้งสามขั้นตอนนี้ออกมาเป็นจำนวน
       ลัง ชิ้นเท่าไหร่ และทั้งหมดเทียบกับเป้าที่แอดมินตั้งตอนสร้างออเดอร์ตัวกระจาย ขาดหรือเกิน
       เป็นจำนวนทั้งหมดเท่าไหร่ ต้องให้เซลล์คีย์เป็นจำนวนเท่าไหร่"*

   สิ่งที่ต้องพิสูจน์:
     • คำสั่งเก็บเป็น CSTOCK.ask["sid|id"] — "สั่งเพิ่ม" คือ id ใหม่ **ต่อท้ายเสมอ** ประวัติอยู่ครบ
     • ยกเลิกเขียน del:1 ทับ ไม่ใช่ลบคีย์ · ยกเลิกแล้วเป้ารวมลดลงตามนั้น
     • เป้ารวมคิด **ชิ้นต่อรหัส ด้วยขนาดลังของรหัสนั้น** แล้วแตกกลับเป็นลัง/ชิ้นตอนแสดง
     • ขาด/เกิน คิดต่อรหัส **ไม่หักลบข้ามรหัส** · รหัสที่ไม่ได้สั่งแต่เซลล์คีย์มา แยกกองบอกต่างหาก
     • ซุปจด/เซลล์คีย์ยังเป็นรายวันเหมือนเดิม — spSupSum รวมทุกวันทุกสายให้เอง
     • ใบที่ยังไม่มีคำสั่ง (ใบเดือน พ.ย. ทุกใบ) ต้องอ่านได้เหมือนเดิมเป๊ะ ไม่มีตัวเลขไหนขยับ
     • 🛟 วาดหน้าเป็นอ่านอย่างเดียว — ไม่โพสต์ ไม่สั่งบันทึก ข้อมูลเหมือนเดิมทุกไบต์
   ⛔ รหัส/ชื่อ/ตัวเลขสมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 1000 }, timezoneId: 'Asia/Bangkok' });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => { console.log('PAGEERROR', e.message); });
  await pg.setContent(fs.readFileSync(PAGE, 'utf8'), { waitUntil: 'domcontentloaded' });

  const A = []; const t = (n, c, x) => A.push([!!c, n, x === undefined ? '' : String(x)]);
  const ev = (f, a) => pg.evaluate(f, a);

  await pg.evaluate(`
    document.getElementById('login').classList.add('hidden');
    document.getElementById('app').classList.remove('hidden');
    window.Chart=function(){return{destroy(){}}};
    window.__posts=[];window.__sync=0;window.__alert='';window.__toast='';
    window.syncToServer=()=>{window.__sync++};
    window.toast=m=>{window.__toast=String(m)};
    window.alert=m=>{window.__alert=String(m)};
    window.confirm=()=>true;
    window.fetch=()=>Promise.resolve({ok:true,json:()=>Promise.resolve({})});
    TOKEN='t';
    window.__fail=0;
    window.bdPost=(u,bd)=>{window.__posts.push({u:u,b:JSON.parse(JSON.stringify(bd))});
      return window.__fail
        ? Promise.resolve({ok:false,error:'เน็ตหลุด'})
        : Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true})});};
    /* วาดหน้าจริงไม่ต้อง — เรียกฟังก์ชันตรง ๆ เหมือนชุด promolink */
    window.renderSpord=()=>{window.__rend=(window.__rend||0)+1;};
    window.spRenderKeep=()=>{window.__keep=(window.__keep||0)+1;};
    window.renderCStock=()=>{};
    window.__as=(role,code,name)=>{S.user={id:role,role:role,code:code||'',name:name||role};};
    /* วันทำงานทั้งหมดสร้างจาก ymdOf เสมอ ห้าม toISOString (บทเรียน UTC+7 ของโปรเจกต์นี้) */
    window.__day=(n)=>{const d=new Date(todayISO()+'T00:00:00');d.setDate(d.getDate()+(n||0));return ymdOf(d);};
    window.__reset=()=>{
      window.__posts=[];window.__sync=0;window.__alert='';window.__toast='';window.__fail=0;
      CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},sub:{},subdel:{},
        key:{},gin:{},rep:{},whq:{},ask:{},up:0};
      MASTER={items:{},det:{'FO01':{ps:12},'FO02':{ps:8}},up:0};
      STOREDAILY={data:{},ord:{}};
      if(typeof OT!=='undefined'&&OT)OT.cache={};
      SP.sid='';SP.sec='';SP.ask=null;SP.view='slip';SP.day='';
      PROMO={items:{},res:{},del:{},sales:{},ord:{}};
      try{localStorage.clear();}catch(e){}
    };
    /* ใบตัวกระจายหนึ่งใบของเดือน — สินค้าสองตัว ลังละ 12 และ 8 ชิ้น */
    window.__slip=(sid,g)=>{
      const d=__day(0);
      CSTOCK.slips[sid]={id:sid,d:d,own:'ซุป',g:g||'D',at:Date.now()-3600000,up:1,
        by:'admin1',byName:'แอดมิน 1'};
      [['FO01','สินค้าทดสอบ เอ 12X1X100มล',5],['FO02','สินค้าทดสอบ บี 8X1X450มล',3]]
        .forEach((r,i)=>{CSTOCK.lots[sid+'-r'+(i+1)]={id:sid+'-r'+(i+1),sl:sid,sq:i+1,d:d,
          code:r[0],nm:r[1],cs:r[2],pc:0,ln:'CT11',own:'ซุป',clr:[],up:1};});
      return d;
    };
    /* คำสั่งของแอดมิน ใส่ตรง ๆ (ใช้ตอนที่ไม่ได้ทดสอบตัวปุ่มบันทึก) */
    window.__ask=(sid,id,d,it,nt)=>{CSTOCK.ask[sid+'|'+id]=
      {sid:sid,id:id,d:d,it:it,nt:nt||'',del:0,by:'admin1',byName:'แอดมิน 1',
       at:Date.now(),cat:Date.now()};};
    /* เป้าที่ซุปจดไว้ของวันนั้น สายนั้น (ฝั่งซุปยังเป็นรายวันเหมือนเดิม) */
    window.__sup=(sid,d,ln,it)=>{CSTOCK.key[sid+'|'+d+'|'+ln]=
      {it:it,by:'sup',byName:'หัวหน้าเซลล์',at:Date.now()};};
    /* เซลล์คีย์ = เลขออเดอร์ + ดัชนีที่ทำให้ระบบหาจำนวนได้เอง */
    window.__keyed=(sid,d,ln,no,tail,code,cs,ps)=>{
      CSTOCK.rep[sid+'|'+d+'|'+ln]={it:{},no:[no],by:'209611',byName:'เซลล์',
        at:Date.now(),n:1,h:[]};
      STOREDAILY.ord['BDD01'+tail]={s:'9000001',l:'209611',k:d,d:d,cs:cs,pc:0,c:1,rf:no};
      const ym=d.slice(0,7);
      OT.cache[ym]=OT.cache[ym]||{ord:{},det:{},meta:null,none:0};
      OT.cache[ym].det[tail]={[code]:[cs,0,ps]};
      OT.cache[ym].ord[tail]={l:'209611',d:+d.slice(8,10),s:'9000001',rf:no,w:cs,p:0,c:cs,n:1};
      if(typeof spRfBust==='function')spRfBust();
    };
  `);

  /* ───────────────── §1 คำสั่งให้คีย์ — ต่อท้ายเสมอ ───────────────── */
  {
    const S = await ev(`(async()=>{__reset();__as('manager','','ผู้จัดการ');
      const d=__slip('B1','D');
      /* คำสั่งแรก: วันนี้ FO01 10 ลัง */
      SP.sid='B1';SP.ask={id:'',d:d,nt:'รอบแรก',it:{FO01:{cs:10,pc:''}}};
      await spAskSave('B1');
      const p1=window.__posts[window.__posts.length-1];
      const n1=spAskRecs('B1').length;
      /* สั่งเพิ่มจากใบเดิม: วันนี้ FO01 4 ลัง + FO02 2 ลัง 6 ชิ้น */
      SP.ask={id:'',d:d,nt:'สั่งเพิ่ม',it:{FO01:{cs:4,pc:''},FO02:{cs:2,pc:6}}};
      await spAskSave('B1');
      const recs=spAskRecs('B1');
      const sum=spAskSum('B1',d.slice(0,7));
      return {p1:p1,n1:n1,n2:recs.length,
        keys:Object.keys(CSTOCK.ask),
        pcs:sum.pcs,cs:sum.cs,nt:recs.map(r=>r.nt),
        posts:window.__posts.length,toast:window.__toast};
    })()`);
    t('บันทึกคำสั่งแล้วยิงไปที่ api/spord act:"ask"',
      S.p1 && S.p1.u === '/api/spord' && S.p1.b.act === 'ask' && S.p1.b.it.FO01.cs === 10, JSON.stringify(S.p1 && S.p1.b));
    t('คำสั่งแรกเข้าเป็น 1 รายการ', S.n1 === 1, S.n1);
    t('สั่งเพิ่มจากใบเดิม = คำสั่งใหม่ ต่อท้าย ไม่ทับของเดิม', S.n2 === 2 && S.keys.length === 2, S.n2);
    t('…ประวัติเก็บหมายเหตุของแต่ละครั้งแยกกัน', S.nt.join('|') === 'รอบแรก|สั่งเพิ่ม', S.nt.join('|'));
    t('เป้ารวม FO01 = (10+4) ลัง × 12 = 168 ชิ้น', S.pcs.FO01 === 168, S.pcs.FO01);
    t('เป้ารวม FO02 = 2 ลัง × 8 + 6 = 22 ชิ้น', S.pcs.FO02 === 22, S.pcs.FO02);
    t('…และเก็บจำนวนลังที่สั่งไว้ด้วย', S.cs.FO01 === 14 && S.cs.FO02 === 2, JSON.stringify(S.cs));
  }
  {
    const S = await ev(`(async()=>{
      const recs=spAskRecs('B1');
      const first=recs[0];
      /* แก้คำสั่งแรกเป็น 12 ลัง — ต้องทับเฉพาะใบเดียว */
      spAskEdit(first.key);
      const form=JSON.parse(JSON.stringify(SP.ask));
      SP.ask.it.FO01.cs=12;
      await spAskSave('B1');
      const sum=spAskSum('B1',first.d.slice(0,7));
      return {form:form,n:spAskRecs('B1').length,pcs:sum.pcs.FO01,
        id:window.__posts[window.__posts.length-1].b.id,firstId:first.id};
    })()`);
    t('กด ✏️ แก้ ดึงคำสั่งเดิมขึ้นมาในฟอร์ม', S.form.id && S.form.it.FO01.cs === 10, JSON.stringify(S.form.it));
    t('แก้แล้วทับเฉพาะคำสั่งนั้น ไม่งอกคำสั่งใหม่', S.n === 2 && S.id === S.firstId, S.n + '/' + S.id);
    t('เป้ารวมขยับตามการแก้ (12+4)×12 = 192', S.pcs === 192, S.pcs);
  }
  {
    const S = await ev(`(async()=>{
      const recs=spAskRecs('B1'),k=recs[0].key;
      await spAskDel(k);
      const left=spAskRecs('B1');
      const rec=CSTOCK.ask[k];
      const sum=spAskSum('B1',recs[0].d.slice(0,7));
      const p=window.__posts[window.__posts.length-1];
      return {n:left.length,still:!!rec,del:rec&&rec.del,pcs:sum.pcs,
        act:p.b.act,delFlag:p.b.del};
    })()`);
    t('ยกเลิกคำสั่งเขียน del:1 ทับ ไม่ใช่ลบคีย์', S.still === true && S.del === 1 && S.n === 1, S.n);
    t('…ยิง act:"ask" พร้อม del:1', S.act === 'ask' && S.delFlag === 1);
    t('ยกเลิกแล้วเป้ารวมลดเหลือเฉพาะคำสั่งที่เหลือ (4×12 = 48)',
      S.pcs.FO01 === 48 && S.pcs.FO02 === 22, JSON.stringify(S.pcs));
  }
  {
    const S = await ev(`(async()=>{__reset();__as('sales','209611','เซลล์ CT11');
      const d=__slip('B2','D');SP.sid='B2';
      SP.ask={id:'',d:d,nt:'',it:{FO01:{cs:3,pc:''}}};
      const r=await spAskSave('B2');
      const a1=window.__alert;
      __as('manager','','ผู้จัดการ');
      SP.ask={id:'',d:d,nt:'',it:{}};
      await spAskSave('B2');
      const a2=window.__alert;
      return {r:r,a1:a1,a2:a2,n:spAskRecs('B2').length,posts:window.__posts.length};
    })()`);
    t('บัญชีที่ไม่ใช่แอดมินสั่งไม่ได้ และไม่มีอะไรถูกส่ง',
      S.r === false && /บัญชีนี้แก้ส่วนนี้ไม่ได้/.test(S.a1) && S.posts === 0, S.a1);
    t('สั่งโดยไม่ใส่จำนวนเลย — บอกเป็นคำ ไม่บันทึก',
      /ยังไม่ได้ใส่จำนวน/.test(S.a2) && S.n === 0, S.a2);
  }
  {
    const S = await ev(`(async()=>{__reset();__as('manager','','ผู้จัดการ');
      const d=__slip('B3','D');SP.sid='B3';
      window.__fail=1;
      SP.ask={id:'',d:d,nt:'',it:{FO01:{cs:5,pc:''}}};
      const r=await spAskSave('B3');
      return {r:r,n:spAskRecs('B3').length,a:window.__alert,keep:!!SP.ask.it.FO01};
    })()`);
    t('บันทึกไม่สำเร็จ → ถอยคืน ไม่มีคำสั่งค้างในเครื่อง และบอกว่าของเดิมยังอยู่',
      S.r === false && S.n === 0 && /บันทึกไม่สำเร็จ/.test(S.a), S.a);
    t('…และตัวเลขที่พิมพ์ไว้ยังอยู่ในฟอร์มให้กดใหม่ได้', S.keep === true);
  }

  /* ───────────────── §2 สรุปสี่ขั้น เทียบกับคำสั่งของแอดมิน ───────────────── */
  {
    const S = await ev(`(()=>{__reset();__as('manager','','ผู้จัดการ');
      const d=__slip('C1','D');
      /* แอดมินสั่ง: FO01 14 ลัง (168 ชิ้น) · FO02 2 ลัง 6 ชิ้น (22 ชิ้น) */
      __ask('C1','a1',d,{FO01:{cs:10,pc:0}});
      __ask('C1','a2',d,{FO01:{cs:4,pc:0},FO02:{cs:2,pc:6}});
      /* ซุปตั้งเป้ารายวัน สองสาย — รวมกันต้องได้ 9 ลัง = 108 ชิ้น */
      __sup('C1',d,'CT11',{FO01:{sc:6,sp:0,fc:0,fp:0}});
      __sup('C1',d,'CT13',{FO01:{sc:3,sp:0,fc:0,fp:0}});
      /* เซลล์คีย์จริง 8 ลัง = 96 ชิ้น */
      __keyed('C1',d,'CT11','1034800001','00008801','FO01',8,12);
      const B=spBal('C1');
      return {nAsk:B.nAsk,askTot:B.askTot,ask:B.askPcs,
        supTot:B.supTot,sup:B.supPcs,
        keyed:B.rows.reduce((a,r)=>a+r.k,0),
        need:B.need,needTot:B.needTot,over:B.overA,extra:B.extraA,st:B.askSt,
        d0:B.askD0,d1:B.askD1};
    })()`);
    t('📋 แอดมินสั่งรวม 2 ครั้ง = 190 ชิ้น', S.nAsk === 2 && S.askTot === 190, S.nAsk + '/' + S.askTot);
    t('✍️ ซุปตั้งเป้ารวมทุกวันทุกสาย = 9 ลัง (108 ชิ้น)', S.supTot === 108, S.supTot);
    t('📲 เซลล์คีย์อ่านได้จากเลขออเดอร์ = 8 ลัง (96 ชิ้น)', S.keyed === 96, S.keyed);
    t('ยังต้องคีย์อีก FO01 = 168 − 96 = 72 ชิ้น', S.need.FO01 === 72, S.need.FO01);
    t('…และ FO02 ที่ยังไม่ได้คีย์เลย = 22 ชิ้น', S.need.FO02 === 22, S.need.FO02);
    t('รวมที่ยังต้องคีย์ = 94 ชิ้น และสถานะเป็น "ขาด"', S.needTot === 94 && S.st === 'short', S.needTot);
    t('ไม่มีรหัสไหนขึ้นว่าเกิน', !Object.keys(S.over).length, JSON.stringify(S.over));
  }
  {
    const S = await ev(`(()=>{
      /* คีย์เกินของ FO01 (20 ลัง = 240) แต่ FO02 ยังไม่ได้คีย์ — ห้ามหักลบข้ามรหัส */
      const d=__day(0);
      __keyed('C1',d,'CT11','1034800001','00008801','FO01',20,12);
      const B=spBal('C1');
      return {need:B.need,needTot:B.needTot,over:B.overA,overTot:B.overATot,st:B.askSt};
    })()`);
    t('คีย์เกินรหัสหนึ่ง ขาดอีกรหัสหนึ่ง — รายงานทั้งสองกอง ไม่หักลบกัน',
      S.over.FO01 === 72 && S.need.FO02 === 22, JSON.stringify([S.over, S.need]));
    t('…และสถานะทั้งใบอ่านว่า "ขาด" เพราะยังมีรหัสที่ขาดอยู่', S.st === 'short', S.st);
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','','ผู้จัดการ');
      const d=__slip('C2','D');
      __ask('C2','a1',d,{FO01:{cs:5,pc:0}});
      /* เซลล์คีย์รหัสที่ใบนี้ไม่ได้สั่ง */
      __keyed('C2',d,'CT11','1034800002','00008802','FO02',4,8);
      const B=spBal('C2');
      const H=spAskBandHtml('C2');
      return {extra:B.extraA,extraTot:B.extraTot,need:B.need,html:H};
    })()`);
    t('รหัสที่ไม่ได้สั่งแต่เซลล์คีย์มา แยกเป็นอีกกอง ไม่ใช่ "เกิน"',
      S.extra.FO02 === 32 && S.extraTot === 32 && S.need.FO01 === 60, JSON.stringify(S.extra));
    t('…และขึ้นเตือนบนจอให้ตรวจว่าเป็นของใบนี้จริงไหม', /ไม่ได้สั่ง/.test(S.html));
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','','ผู้จัดการ');
      const d=__slip('C3','D');
      delete MASTER.det['FO01'];                 /* ไม่รู้ขนาดลังของ FO01 */
      __ask('C3','a1',d,{FO01:{cs:5,pc:0},FO02:{cs:1,pc:0}});
      const sum=spAskSum('C3',d.slice(0,7)),B=spBal('C3'),H=spAskBandHtml('C3');
      return {unk:sum.unk,pcsA:sum.pcs.FO01,pcsB:sum.pcs.FO02,askUnk:B.askUnk,html:H};
    })()`);
    t('รหัสที่ไม่รู้ขนาดลัง — ไม่เดาแปลงลังเป็นชิ้น', S.unk.join(',') === 'FO01' && S.pcsA === 0, S.pcsA);
    t('…รหัสอื่นยังแปลงถูกต้อง (1 ลัง × 8 = 8)', S.pcsB === 8, S.pcsB);
    t('…และบอกบนจอว่ารหัสไหนยังไม่รู้ขนาดลัง',
      S.askUnk.join(',') === 'FO01' && /ยังไม่รู้ขนาดลัง/.test(S.html) && /FO01/.test(S.html));
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','','ผู้จัดการ');
      const d=__slip('C4','D');
      __keyed('C4',d,'CT11','1034800003','00008803','FO01',2,12);
      const B=spBal('C4'),H=spAskBandHtml('C4');
      return {nAsk:B.nAsk,st:B.askSt,tgt:B.tgt,keyed:B.keyed,toKey:B.toKey,html:H};
    })()`);
    t('ใบที่ยังไม่มีคำสั่ง — nAsk 0 และสถานะคือ "ยังไม่มีคำสั่ง"', S.nAsk === 0 && S.st === 'none', S.st);
    t('…ตัวเลขเดิมของใบ (ตั้งต้นในใบ / เซลล์คีย์ / ต้องคีย์อีก) ไม่ขยับเลย',
      S.tgt === 5 * 12 + 3 * 8 && S.keyed === 24 && S.toKey === S.tgt - 24,
      [S.tgt, S.keyed, S.toKey].join('/'));
    t('…และหน้าบอกว่ายังเทียบกับยอดตัดบิลอยู่', /ยังไม่มีคำสั่งให้คีย์/.test(S.html) && /ตัดบิล/.test(S.html));
  }

  /* ───────────────── §3 หน้าจอ ───────────────── */
  {
    const S = await ev(`(()=>{__reset();__as('manager','','ผู้จัดการ');
      const d=__slip('D1','D');__slip('D2','A');
      __ask('D1','a1',d,{FO01:{cs:10,pc:0}},'รอบแรก');
      __ask('D1','a2',d,{FO01:{cs:4,pc:0}},'สั่งเพิ่ม');
      __ask('D1','a3',__day(2),{FO02:{cs:1,pc:0}});
      const tabsD=spTabsOn(CSTOCK.slips['D1']).map(x=>x.k);
      const tabsA=spTabsOn(CSTOCK.slips['D2']).map(x=>x.k);
      SP.sid='D1';SP.sec='ask';
      const H=spAskHtml('D1');
      return {tabsD:tabsD,tabsA:tabsA,dayTabs:SP_DAYTABS.indexOf('ask'),html:H,
        lab:spTabsOn(CSTOCK.slips['D1'])[0].lb};
    })()`);
    t('ใบ 🎯 ตัวกระจาย มีขั้น 📋 แอดมินสั่ง เป็นขั้นแรก',
      S.tabsD[0] === 'ask' && /① 📋 แอดมินสั่ง/.test(S.lab), S.tabsD.join(','));
    t('ใบ 🧾/🚚 ไม่มีขั้นนี้', S.tabsA.indexOf('ask') < 0, S.tabsA.join(','));
    t('เป็นหน้าทั้งใบ ไม่ใช่รายวัน', S.dayTabs < 0);
    t('หน้ามีครบสี่ส่วน: สรุป · ฟอร์มสั่ง · ประวัติ · ส่งออกไปไหน',
      /ใบนี้ไปถึงไหนแล้ว/.test(S.html) && /สั่งให้เซลล์คีย์/.test(S.html) &&
      /ประวัติคำสั่ง/.test(S.html) && /ส่งออกไปไหนแล้วบ้าง/.test(S.html));
    t('ประวัติบอกว่าคำสั่งที่สองของวันเดียวกันคือ "สั่งเพิ่ม"', /สั่งเพิ่ม/.test(S.html));
    t('สรุปขึ้นครบทั้งสี่ขั้น',
      /แอดมินสั่งให้คีย์/.test(S.html) && /ซุปตั้งเป้า/.test(S.html) &&
      /เซลล์คีย์ไปแล้ว/.test(S.html) && /คลังจัดออกไป/.test(S.html));
    t('ไม่มีเศษทศนิยมของลังโผล่บนจอ', !/\\d+\\.\\d+\\s*(<small>)?ลัง/.test(S.html),
      (S.html.match(/\d+\.\d+[^<]{0,8}ลัง/) || [''])[0]);
  }
  {
    const S = await ev(`(()=>{
      __as('sales','209611','เซลล์ CT11');
      const rep=spAskHtml('D1');
      __as('manager','','ผู้จัดการ');
      const mgr=spAskHtml('D1');
      return {repForm:/สั่งให้เซลล์คีย์/.test(rep),repSum:/ใบนี้ไปถึงไหนแล้ว/.test(rep),
        repHist:/ประวัติคำสั่ง/.test(rep),repBtn:/spAskDel/.test(rep),
        mgrForm:/spAskSave/.test(mgr)};
    })()`);
    t('เซลล์ไม่เห็นฟอร์มสั่ง แต่ยังอ่านสรุปและประวัติได้',
      !S.repForm && S.repSum && S.repHist, [S.repForm, S.repSum, S.repHist].join('/'));
    t('…และไม่มีปุ่มยกเลิกคำสั่งให้กด', !S.repBtn);
    t('แอดมินมีปุ่มบันทึกคำสั่ง', S.mgrForm);
  }
  {
    const S = await ev(`(()=>{
      const a=JSON.stringify(CSTOCK)+'|'+JSON.stringify(STOREDAILY);
      window.__posts=[];window.__sync=0;
      spAskHtml('D1');spAskBandHtml('D1');spAskListHtml('D1');spAskSum('D1');spSupSum('D1');
      spBal('D1');spAskHtml('D1');
      const b=JSON.stringify(CSTOCK)+'|'+JSON.stringify(STOREDAILY);
      return {same:a===b,posts:window.__posts.length,sync:window.__sync};
    })()`);
    t('🛟 วาดหน้าเป็นอ่านอย่างเดียว — ข้อมูลเหมือนเดิมทุกไบต์', S.same);
    t('…ไม่มีการโพสต์และไม่สั่งบันทึก', S.posts === 0 && S.sync === 0, S.posts + '/' + S.sync);
  }

  /* ───────────────── §4 มือถือ 390px ───────────────── */
  {
    const p2 = await (await b.newContext({ viewport: { width: 390, height: 900 }, timezoneId: 'Asia/Bangkok' })).newPage();
    await p2.setContent(fs.readFileSync(PAGE, 'utf8'), { waitUntil: 'domcontentloaded' });
    await p2.evaluate(`
      document.getElementById('login').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      window.Chart=function(){return{destroy(){}}};
      S.user={id:'manager',role:'manager',code:'',name:'ผู้จัดการ'};
      const d=ymdOf(new Date(todayISO()+'T00:00:00'));
      CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},sub:{},subdel:{},
        key:{},gin:{},rep:{},whq:{},ask:{},up:0};
      MASTER={items:{},det:{'FO01':{ps:12},'FO02':{ps:8}},up:0};
      STOREDAILY={data:{},ord:{}};
      CSTOCK.slips['M1']={id:'M1',d:d,own:'ซุป',g:'D',at:Date.now()-3600000,up:1};
      CSTOCK.lots['M1-r1']={id:'M1-r1',sl:'M1',sq:1,d:d,code:'FO01',
        nm:'สินค้าทดสอบ เอ 12X1X100มล',cs:5,pc:0,ln:'CT11',own:'ซุป',clr:[],up:1};
      CSTOCK.ask['M1|a1']={sid:'M1',id:'a1',d:d,it:{FO01:{cs:10,pc:0}},nt:'รอบแรก',
        del:0,by:'admin1',byName:'แอดมิน 1',at:Date.now(),cat:Date.now()};
      const host=document.createElement('div');host.id='__m';document.body.appendChild(host);
      host.innerHTML=spAskBandHtml('M1')+spAskListHtml('M1');
    `);
    const M = await p2.evaluate(`(()=>{
      const el=document.getElementById('__m');
      const r=el.getBoundingClientRect();
      const btns=[].slice.call(el.querySelectorAll('button'))
        .map(x=>Math.round(x.getBoundingClientRect().height));
      return {right:Math.round(r.right),doc:document.documentElement.scrollWidth,
        vw:window.innerWidth,btns:btns,
        wide:[].slice.call(el.querySelectorAll('table'))
          .map(x=>Math.round(x.getBoundingClientRect().width))};
    })()`);
    t('มือถือ 390px: หน้าไม่เลื่อนซ้ายขวา', M.doc <= M.vw + 1, M.doc + '/' + M.vw);
    t('มือถือ 390px: กล่องสรุปไม่ล้นขอบจอ', M.right <= M.vw + 1, M.right + '/' + M.vw);
    t('มือถือ 390px: ตารางพับเป็นการ์ด ไม่กว้างเกินจอ',
      M.wide.every(w => w <= M.vw + 1), M.wide.join(','));
    await p2.close();
  }

  await b.close();
  const bad = A.filter(x => !x[0]);
  A.forEach(x => console.log((x[0] ? '  ok  ' : '  FAIL') + ' ' + x[1] + (x[2] ? '   [' + x[2] + ']' : '')));
  console.log('\n' + (bad.length ? 'FAILED ' + bad.length + ' / ' + A.length : 'ALL PASS (' + A.length + ' checks)'));
  process.exit(bad.length ? 1 : 0);
})();
