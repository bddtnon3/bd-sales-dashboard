/* 🎯 ตัวกระจาย — โปรเดือนธันวาคม · ตัวแนบสไลด์ · และการผูกโปรเข้ากับใบออเดอร์พิเศษ
   เจ้าของสั่ง 1 ธ.ค. 69 มาพร้อมกันสี่เรื่อง:
     *"โปรโมชั่น & เงินรางวัล เดือนธันวามาแล้ว ช่วยอัพขึ้นระบบหน่อย"*
     *"เปลี่ยนชื่อโปรโมชั่นเงินรางวัลเป็น ตัวกระจาย"*
     *"ตรวจสอบในส่วนของระบบที่อ่านรูปช่วยแก้หน่อยนะมันอ่านไม่เจอ"*  (แนบสไลด์แล้ว 0 รูป · จับคู่ไม่ได้ 7 ไฟล์)
     *"ตัวกระจาย และออเดอร์พิเศษคือเรื่องเดียวกัน … ให้แอดมินกดสร้างแล้วเลือกได้ว่าจะตั้งเป้าของ
       โปรโมชั่นตัวกระจายไหน แล้วฝังเงื่อนไขการซื้อและรายละเอียดไว้ได้ อัตโนมัติไปเลย"*
     *"ตัวกระจายเดือนที่แล้วกับโปรโมชั่นเดือน 11 จะสอดคล้องไปในทิศทางเดียวกัน รหัสสินค้า และจำนวนเซตการขาย"*

   สิ่งที่ต้องพิสูจน์:
     • ชุดเริ่มต้นเดือนธันวาคมครบ 5 โปร / 7 ไฟล์สไลด์ และโปรที่สไลด์ไม่ได้ให้รหัสต้อง "บอก" ไม่ใช่เดา
     • ตัวจับคู่ชื่อไฟล์: ตรงเป๊ะ / ไม่มีนามสกุล / มี " (1)" ต่อท้าย ต้องเจอ · กำกวมต้องไม่เดา
     • 🛟 ไฟล์ที่จับคู่ไม่ได้ **ห้ามถูกทิ้ง** — ต้องค้างไว้ให้คนเลือกเอง และยังไม่อัพจนกว่าจะกดปุ่ม
     • ชื่อหมวดเปลี่ยนเป็น 🎯 ตัวกระจาย แต่ "คีย์หน้า" (promo/promores) ต้องไม่ขยับ
     • ผูกโปรกับใบ: เฉพาะใบ 🎯 ตัวกระจาย · เซฟแล้วอ่านกลับได้ · ใส่รหัสให้ได้โดยไม่ทับของเดิม
     • เทียบรหัส/จำนวนชุด: ตรงกี่รหัส · เกินกี่รหัส · ขาดกี่รหัส · กี่ชุด · ไม่รู้ขนาดลังต้องไม่เดา
     • 🛟 ทุกอย่างบนหน้าใบเป็นอ่านอย่างเดียว — CSTOCK/PROMO ต้องเหมือนเดิมเป๊ะ และไม่มีการโพสต์
   ⛔ รหัส/ชื่อ/ตัวเลขของ "ใบทดสอบ" สมมติขึ้นเองทั้งหมด — รีโปเป็นสาธารณะ
      (รหัสที่อยู่ใน PROMO_SEED เป็นข้อมูลโปรโมชั่นของ Unilever ที่อยู่ในรีโปอยู่แล้ว)
   ต้องติดตั้งก่อน:  npm i --no-save playwright-core */
const fs = require('fs'); const path = require('path');
const { chromium } = require('playwright-core');
const ROOT = path.resolve(__dirname, '..', '..');
const PAGE = path.join(ROOT, 'public', 'index.html');
const BROWSER = require('./_chrome.cjs').chromePath();

(async () => {
  const b = await chromium.launch({ executablePath: BROWSER, args: ['--no-sandbox'] });
  const pg = await (await b.newContext({ viewport: { width: 1280, height: 1000 }, timezoneId: 'Asia/Bangkok' })).newPage();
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
    window.bdPost=(u,bd)=>{window.__posts.push({u:u,b:bd});
      return Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true})});};
    /* อัพรูปปลอม — คืน URL ทันที ไม่แตะเน็ตเวิร์กจริง */
    window.__ups=[];
    window.pmUpOne=f=>{window.__ups.push(f&&f.name);return Promise.resolve('https://x/'+window.__ups.length+'.jpg');};
    window.__as=(role,name,code)=>{S.user={id:role,role:role,code:code||'',name:name};};
    window.__reset=()=>{
      window.__posts=[];window.__sync=0;window.__alert='';window.__toast='';window.__ups=[];
      PROMO={items:{},res:{},del:{},sales:{},ord:{}};
      CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},sub:{},subdel:{},key:{},gin:{},rep:{},whq:{},ask:{}};
      MASTER={items:{},det:{},up:0};
      PM={m:null,scope:'all',open:null,edit:null,form:null,busy:false,step:0,rep:'',att:[]};
      CST.f=null;CST.fRest=0;
      try{localStorage.clear();}catch(e){}
    };
    /* ใบตัวกระจายจำลอง — รหัสสมมติ ยกเว้นเคสที่ต้องเทียบกับ PROMO_SEED จริง */
    window.__slip=(sid,g,rows,pm,d)=>{
      CSTOCK.slips[sid]={id:sid,d:d||'2026-11-19',own:'ซุป',g:g,pm:pm||'',at:1,up:1,by:'manager',byName:'ผู้จัดการ'};
      rows.forEach((r,i)=>{CSTOCK.lots[sid+'-r'+(i+1)]={id:sid+'-r'+(i+1),sl:sid,sq:i+1,d:d||'2026-11-19',
        code:r[0],nm:r[1]||('สินค้า '+r[0]),cs:+r[2]||0,pc:+r[3]||0,ln:'CT11',own:'ซุป',clr:[],up:1};});
    };
    window.__promo=(o)=>{PROMO.items[o.id]=Object.assign({name:'โปรทดสอบ',type:'flash',m:'2026-11',
      ch:'both',grp:'',prod:[],lines:[],pay:[],cond:[],detail:[],imgs:[],imgFile:[],up:1,at:1},o);return o.id;};
    window.__ps=(map)=>{Object.keys(map).forEach(c=>{MASTER.det[c]={ps:map[c]};});};
    /* ไฟล์ปลอมสำหรับตัวแนบสไลด์ */
    window.__file=(nm)=>new File([new Uint8Array([1,2,3])],nm,{type:'image/jpeg'});
    window.__inp=(names)=>({files:names.map(window.__file),value:'x'});
  `);

  /* ───────────────── §1 ชุดเริ่มต้นเดือนธันวาคม ───────────────── */
  {
    const S = await ev(`(()=>{
      const d=PROMO_SEED.filter(x=>x.m==='2026-12');
      const files=[];d.forEach(x=>(x.imgFile||[]).forEach(f=>files.push(f)));
      const bw=d.filter(x=>/ซันซิล/.test(x.name))[0]||null;
      const hc=d.filter(x=>/^HC : EXTRA/.test(x.name))[0]||null;
      const eco=d.filter(x=>x.type==='eco')[0]||null;
      const nov=PROMO_SEED.filter(x=>x.m==='2026-11');
      return {n:d.length,files:files,uniq:Object.keys(files.reduce((a,f)=>(a[f]=1,a),{})).length,
        types:d.map(x=>x.type),
        bwProd:bw?bw.prod.length:-1, bwCond:bw?bw.cond.join(' '):'',
        hcProd:hc?hc.prod.map(p=>p.c):[], hcCond:hc?hc.cond.join(' '):'',
        novHcCond:(nov.filter(x=>/^HC : EXTRA/.test(x.name))[0]||{cond:[]}).cond.join(' '),
        eco:eco?{min:eco.min,p:eco.tgtPct,s:eco.tgtStores,n:eco.prod.length}:null,
        combo:d.filter(x=>x.type==='combo').map(x=>({f:x.imgFile.length,l:(x.lines||[]).length})),
        hpc:d.filter(x=>/HPC —/.test(x.name)).map(x=>({f:x.imgFile.length,l:(x.lines||[]).length,
          min:x.min,p:x.tgtPct})),
        hpcFree:d.filter(x=>/HPC —/.test(x.name)).map(x=>x.prod.map(p=>p.c).join(',')),
        hpcNoCode:d.filter(x=>/HPC —/.test(x.name))
          .filter(x=>x.cond.some(c=>/ไม่ได้ให้รหัส/.test(c))).length,
        hpcMain:d.filter(x=>/HPC —/.test(x.name))
          .reduce((n,x)=>n+x.prod.filter(p=>(p.k||'m')==='m').length,0)};
    })()`);
    /* 🔢 7 สไลด์ ≠ 7 โปร และ ≠ 5 โปร — ของจริงคือ 8 ชุด
       เจ้าของถาม 1 ธ.ค. 69 ว่า "ทำไมขึ้นแค่ 5 ทั้ง ๆ ที่มี 7 ตัว" · วัดจากสไลด์จริงทั้ง 7 ใบ:
         ใบ 1 = HC1 + BWPC1 · ใบ 2 = HC1(ซ้ำ) + HC2 · ใบ 3 = BWPC1(ซ้ำ) + BWPC2
         ใบ 4 = FOODS · ใบ 5 = BW Extra · ใบ 6 = HC Extra · ใบ 7 = Eco Trophy
       ⇒ ชุดที่ไม่ซ้ำ = HC1 HC2 BWPC1 BWPC2 FOODS BWExtra HCExtra Eco = 8 */
    t('ชุดเริ่มต้นมีโปรเดือนธันวาคม 8 โปร (7 สไลด์ แต่ใบ 1-3 ซ้ำชุดกัน)', S.n === 8, S.n);
    t('สไลด์ธันวาคมเป็นไฟล์ไม่ซ้ำ 7 ไฟล์ (บางไฟล์ผูกสองโปร)', S.uniq === 7, S.files.length + '/' + S.uniq);
    t('ชื่อไฟล์เป็นของอัลบั้มธันวาคมครบ _1..7',
      [1, 2, 3, 4, 5, 6, 7].every(i => S.files.indexOf('LINE_ALBUM_รายการเดือนธันวาคม_261201_' + i + '.jpg') >= 0));
    /* ⚠️ เหตุผลที่ต้องแยก ไม่ใช่แค่เรื่องการนับ: pmTrack ใช้ min (ชิ้นต่อร้าน) ใบละค่าเดียว
       สี่ชุดนี้ใช้ 18/9/18/9 ชิ้น และเป้า 35/30/35/30% — รวบไว้ใบเดียวแล้วรายงานไม่มีความหมาย */
    t('HPC แยกเป็น 4 ใบ ชุดละ 1 เซ็ต', S.hpc.length === 4 && S.hpc.every(x => x.l === 1), JSON.stringify(S.hpc));
    t('…แต่ละชุดมี "ขั้นต่ำต่อร้าน" ของตัวเอง 18 / 9 / 18 / 9 ชิ้น',
      S.hpc.map(x => x.min).join(',') === '18,9,18,9', S.hpc.map(x => x.min).join(','));
    t('…และเป้าของตัวเอง 35 / 30 / 35 / 30 %',
      S.hpc.map(x => x.p).join(',') === '35,30,35,30', S.hpc.map(x => x.p).join(','));
    t('…ของแถมคนละตัว ไม่ปนกัน', S.hpcFree.join('|') === '69735628|65545207|65769637|65216391,65692014',
      S.hpcFree.join('|'));
    t('HC1 อยู่สองสไลด์ (ใบ 1,2) · BWPC1 อยู่สองสไลด์ (ใบ 1,3)',
      S.hpc[0].f === 2 && S.hpc[2].f === 2 && S.hpc[1].f === 1 && S.hpc[3].f === 1,
      S.hpc.map(x => x.f).join(','));
    t('ทุกชุด HPC บอกไว้เป็นคำว่าสไลด์ไม่ได้ให้รหัสสินค้าหลัก',
      S.hpcNoCode === 4, S.hpcNoCode);
    t('มีทั้ง combo / extra / eco', ['combo', 'extra', 'eco'].every(k => S.types.indexOf(k) >= 0), S.types.join(','));
    t('โปรซันซิลไม่มีรหัสสินค้า (สไลด์ไม่ได้ให้มา)', S.bwProd === 0, S.bwProd);
    t('…และบอกไว้เป็นคำว่าต้องใส่รหัสเองก่อน', /ไม่ได้พิมพ์รหัสสินค้า/.test(S.bwCond));
    t('HC Extra ธันวามี 7 รหัส', S.hcProd.length === 7, S.hcProd.length);
    t('เงื่อนไขสีเดือนธันวาเป็น "เฮฟเว่น" ไม่ใช่สีแดงแบบเดือน พ.ย.',
      /เฮฟเว่น/.test(S.hcCond) && !/สีแดง \+/.test(S.hcCond) && /สีแดง \+/.test(S.novHcCond));
    t('Eco Trophy ธันวา: นับ 2 ชิ้น · 33% · 50,000 ร้าน · 3 รหัส',
      S.eco && S.eco.min === 2 && S.eco.p === 33 && S.eco.s === 50000 && S.eco.n === 3, JSON.stringify(S.eco));
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      const before=pmSeedLeft('2026-12').length;
      const hasM=pmMonths().indexOf('2026-12')>=0;
      PM.m='2026-12';pmSeedLoad('2026-12');
      const after=pmSeedLeft('2026-12').length;
      const inSys=pmAll().filter(x=>x.m==='2026-12').length;
      return {before:before,after:after,inSys:inSys,hasM:hasM,sync:window.__sync};
    })()`);
    t('ก่อนใส่ มีโปรธันวาคมรออยู่ 8', S.before === 8, S.before);
    t('เดือนธันวาคมเลือกได้ทั้งที่ยังไม่ได้ใส่', S.hasM);
    t('กด 📥 ใส่ให้เลย แล้วเข้าระบบครบ 8', S.inSys === 8 && S.after === 0, S.inSys + '/' + S.after);
    t('…และสั่งบันทึกขึ้นเซิร์ฟเวอร์', S.sync === 1, S.sync);
  }

  /* ───────────────── §2 จับคู่ชื่อไฟล์สไลด์ ───────────────── */
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      PM.m='2026-12';pmSeedLoad('2026-12');
      __promo({id:'nov1',m:'2026-11',name:'โปรพฤศจิกา',imgFile:['LINE_ALBUM_รายการเดือน พย_261126_1.jpg']});
      /* สองโปรที่ "ชื่อหลวม" ชนกัน — ต้องไม่เดา */
      __promo({id:'amb1',m:'2026-12',name:'กำกวม A',imgFile:['slide-9.jpg']});
      __promo({id:'amb2',m:'2026-12',name:'กำกวม B',imgFile:['slide_9.jpg']});
      const ix=pmFileIx();
      const hit=n=>{const r=pmFileHit(ix,n);return r?r.join(','):null;};
      const F='LINE_ALBUM_รายการเดือนธันวาคม_261201_';
      return {exact:hit(F+'4.jpg'), noext:hit(F+'4'), dup:hit(F+'4 (1).jpg'),
        two:hit(F+'1.jpg'), twoB:hit(F+'2.jpg'),
        upper:hit(F+'4.JPG'), pathy:hit('/Users/x/Downloads/'+F+'4.jpg'),
        nov:hit('LINE_ALBUM_รายการเดือน พย_261126_1.jpg'),
        junk:hit('IMG_8888.jpg'), amb:hit('slide 9.jpeg'),
        keys:pmFnKeys('A B.JPG')};
    })()`);
    t('ชื่อไฟล์ตรงเป๊ะ → เจอโปร', !!S.exact, S.exact);
    t('ชื่อไม่มีนามสกุล → ยังเจอ', !!S.noext, S.noext);
    t('ชื่อที่เครื่องเติม " (1)" ให้ → ยังเจอ', !!S.dup, S.dup);
    t('ตัวพิมพ์ใหญ่/เล็กไม่เกี่ยว', !!S.upper, S.upper);
    t('ชื่อที่ติด path มาด้วย → ยังเจอ', !!S.pathy, S.pathy);
    t('ไฟล์ของเดือนอื่นก็ยังจับได้', S.nov === 'nov1', S.nov);
    t('ชื่อที่ไม่ตรงอะไรเลย → ไม่เดา', S.junk === null, S.junk);
    t('ชื่อหลวมที่ชี้สองโปร → ไม่เดา', S.amb === null, S.amb);
    /* ใบ 1 แสดงทั้ง HC1 และ BWPC1 — สไลด์ใบเดียวต้องแนบได้สองโปร ไม่ใช่เลือกมาใบเดียว
       (ชั้นหลวมเท่านั้นที่ห้ามกำกวม ชั้นชื่อตรงเป๊ะคืนได้หลายใบ) */
    t('สไลด์ใบ 1 ชี้ไปสองโปร (HC1 + BWPC1)', !!S.two && S.two.split(',').length === 2, S.two);
    t('สไลด์ใบ 2 ก็ชี้สองโปร (HC1 + HC2)', !!S.twoB && S.twoB.split(',').length === 2, S.twoB);
    t('pmFnKeys คืนสามชั้น', S.keys.length === 3 && S.keys[0] === 'a b.jpg' && S.keys[1] === 'a b' && S.keys[2] === 'ab',
      JSON.stringify(S.keys));
  }

  /* ───────────────── §3 ไฟล์ที่จับคู่ไม่ได้ต้องไม่ถูกทิ้ง ───────────────── */
  {
    const S = await ev(`(async()=>{__reset();__as('manager','ผู้จัดการ');
      PM.m='2026-12';pmSeedLoad('2026-12');
      const F='LINE_ALBUM_รายการเดือนธันวาคม_261201_';
      await pmAttach(__inp([F+'1.jpg',F+'4.jpg','สไลด์ที่ตั้งชื่อใหม่.jpg','อีกใบ.jpg']));
      const box=document.getElementById('pmAttBox').innerHTML;
      return {ups:window.__ups.length, att:PM.att.length, box:box,
        rows:(box.match(/class="pm-attrow"/g)||[]).length,
        toast:window.__toast,
        hpcImgs:((pmAll().filter(x=>/HC1/.test(x.name))[0]||{}).imgs||[]).length,
        bwpc1Imgs:((pmAll().filter(x=>/BWPC1/.test(x.name))[0]||{}).imgs||[]).length,
        hc2Imgs:((pmAll().filter(x=>/HC2/.test(x.name))[0]||{}).imgs||[]).length,
        foodImgs:((pmAll().filter(x=>/FOODS/.test(x.name))[0]||{}).imgs||[]).length};
    })()`);
    t('ไฟล์ที่ชื่อตรง 2 ไฟล์ถูกอัพ', S.ups === 2, S.ups);
    t('…เข้าโปรที่ถูกใบ (HC1 1 รูป · FOODS 1 รูป)', S.hpcImgs === 1 && S.foodImgs === 1, S.hpcImgs + '/' + S.foodImgs);
    t('…สไลด์ใบ 1 เข้าทั้ง HC1 และ BWPC1 (ใบเดียวสองโปร)', S.bwpc1Imgs === 1, S.bwpc1Imgs);
    t('…แต่ไม่เข้า HC2 ซึ่งไม่ได้อยู่ในสไลด์ใบนั้น', S.hc2Imgs === 0, S.hc2Imgs);
    t('ไฟล์ที่จับคู่ไม่ได้ 2 ไฟล์ยังอยู่ ไม่ถูกทิ้ง', S.att === 2, S.att);
    t('…และขึ้นกล่องให้เลือกเอง 2 แถว', S.rows === 2, S.rows);
    t('กล่องบอกชื่อไฟล์ที่ค้างไว้', /สไลด์ที่ตั้งชื่อใหม่\.jpg/.test(S.box) && /อีกใบ\.jpg/.test(S.box));
    t('ข้อความสรุปบอกทั้งที่แนบได้และที่ค้าง', /2 รูป/.test(S.toast) && /2 ไฟล์/.test(S.toast), S.toast);
    t('ยังไม่อัพไฟล์ที่ค้าง จนกว่าจะกดปุ่ม', S.ups === 2, S.ups);
  }
  {
    const S = await ev(`(async()=>{
      const ids=pmAll().filter(x=>x.m==='2026-12').map(x=>x.id);
      const before=window.__ups.length;
      await pmAttGo();                       /* ยังไม่ได้เลือกโปร */
      const a1=window.__alert,u1=window.__ups.length;
      pmAttSet(0,ids[0]);
      const lab=(document.getElementById('pmAttGo')||{}).textContent||'';
      await pmAttGo();
      const it=pmAll().filter(x=>x.id===ids[0])[0];
      return {a1:a1,u1:u1-before,lab:lab,left:PM.att.length,imgs:it.imgs.length,ups:window.__ups.length-before};
    })()`);
    t('กดแนบโดยไม่เลือกโปร → บอกเป็นคำ ไม่อัพอะไร', /ยังไม่ได้เลือก/.test(S.a1) && S.u1 === 0, S.a1);
    t('ปุ่มบอกจำนวนที่เลือกไว้', /\(1\)/.test(S.lab), S.lab);
    t('แนบตามที่เลือกแล้ว รูปเข้าโปรนั้น', S.imgs >= 1 && S.ups === 1, S.imgs + '/' + S.ups);
    t('ไฟล์ที่แนบแล้วออกจากคิว เหลือที่ยังไม่ได้เลือก 1', S.left === 1, S.left);
  }
  {
    const S = await ev(`(()=>{const n=PM.att.length;pmAttDrop();
      return {n:n,after:PM.att.length,box:document.getElementById('pmAttBox').innerHTML};})()`);
    t('กดทิ้ง แล้วคิวว่าง กล่องหาย', S.n === 1 && S.after === 0 && S.box === '', S.after);
  }
  {
    const S = await ev(`(async()=>{__reset();__as('sales','เซลล์ CT11','209611');
      await pmAttach(__inp(['x.jpg']));
      return {a:window.__alert,att:(PM.att||[]).length,ups:window.__ups.length};})()`);
    t('บัญชีที่ไม่มีสิทธิ์แนบไม่ได้ และไม่มีอะไรถูกอัพ',
      /บัญชีนี้แก้ส่วนนี้ไม่ได้/.test(S.a) && S.att === 0 && S.ups === 0, S.a);
  }

  /* ───────────────── §3b ใบรวมเก่าที่ถูกแยกแล้ว ต้องบอกให้ลบ ─────────────────
     เจ้าของกด 📥 ใส่ให้เลย ไปแล้วตอนที่ HPC ยังรวบเป็นใบเดียว · pmSeedLeft จับคู่ด้วยชื่อ
     ใบเก่าจึงยังค้างอยู่ ถ้าไม่บอก เขาจะเห็น 9 ใบโดยมีใบหนึ่งที่ตามแทรคไม่ได้
     ⚠️ รายงานอย่างเดียว ห้ามลบให้เอง — pmSeedLoad สัญญาไว้ว่าของเดิมไม่ถูกแตะต้อง */
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      __promo({id:'oldhpc',m:'2026-12',name:"CT COMBO DRIVE ธันวาคม'26 : HPC",type:'combo'});
      const found=pmSupOld('2026-12');
      PM.m='2026-12';renderPromo();
      const bar=document.getElementById('pmSeedBar');
      const html=bar?bar.innerHTML:'';
      PM.m='2026-11';renderPromo();
      const nov=document.getElementById('pmSeedBar').innerHTML;
      /* เซลล์ต้องไม่เห็นคำเตือนนี้ */
      __as('209611','เซลล์ CT11','209611');PM.m='2026-12';renderPromo();
      const asSales=document.getElementById('pmSeedBar').innerHTML;
      return {n:found.length,name:(found[0]||{}).name,html:html,nov:nov,asSales:asSales,
        items:Object.keys(PROMO.items).length,del:Object.keys(PROMO.del||{}).length};
    })()`);
    t('รู้ว่าใบรวมเก่ายังค้างอยู่ในระบบ', S.n === 1 && /HPC$/.test(S.name || ''), S.n + ' ' + S.name);
    t('หน้าเวปบอกให้ลบใบเก่า พร้อมชื่อใบ', /ลบใบเก่า/.test(S.html) && /HPC/.test(S.html), S.html.slice(0, 130));
    t('…บอกเหตุผลว่าแยกเป็น 4 ใบแล้ว', /แยกเป็น 4 ใบ/.test(S.html), S.html.slice(0, 130));
    t('…ไม่ลบให้เอง คนกดลบเอง', S.items === 1 && S.del === 0, S.items + '/' + S.del);
    t('เดือนอื่นไม่ขึ้นคำเตือนนี้', !/ลบใบเก่า/.test(S.nov), S.nov.slice(0, 80));
    t('เซลล์ไม่เห็นคำเตือนนี้ (เป็นงานของผู้จัดการ)', !/ลบใบเก่า/.test(S.asSales), S.asSales.slice(0, 80));
  }

  /* ───────────────── §4 ชื่อหมวด 🎯 ตัวกระจาย ───────────────── */
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      const g=TAB_GROUPS.filter(x=>x.k==='promo')[0];
      PM.m='2026-11';renderPromo();
      return {nm:g?g.nm:'', keys:g?g.tabs.map(x=>x.t):[],
        sup:tabSupOf('promo'), bar:document.getElementById('pmBar').textContent};
    })()`);
    t('หมวดชื่อ 🎯 ตัวกระจาย', S.nm === '🎯 ตัวกระจาย', S.nm);
    t('คีย์หน้ายังเป็น promo / promores (ห้ามเปลี่ยน)',
      S.keys.join(',') === 'promo,promores', S.keys.join(','));
    t('ยังอยู่ปุ่มใหญ่ 🎯 งานเซลล์ เหมือนเดิม', S.sup === 'field', S.sup);
    t('แถบหัวหน้าขึ้นชื่อใหม่', /🎯 ตัวกระจาย/.test(S.bar), S.bar.slice(0, 40));
  }

  /* ───────────────── §5 ผูกโปรเข้ากับใบออเดอร์พิเศษ ───────────────── */
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      __promo({id:'p1',m:'2026-11',name:'FLASH DEAL พ.ย. ลักส์',type:'flash',min:2,
        prod:[{c:'70000001',n:'ลักส์โรส',k:'m'},{c:'70000002',n:'ลักส์ซากุระ',k:'f'}],
        lines:[{k:'',mech:'ซื้อ 2 ชิ้น',free:'ฟรี 2 ชิ้น',cap:'2 เซ็ต/ร้าน'}]});
      cstNew();CST.f.d='2026-11-19';
      const a=cstPmHtml(CST.f);              /* หมวด A */
      cstSetGrp('D');
      const d=cstPmHtml(CST.f);
      cstSetPm('p1');
      const d2=cstPmHtml(CST.f);
      return {a:a,hasSel:/cst-pmsel/.test(d),hasOpt:/FLASH DEAL/.test(d),
        fill:/cstPmFill\\(\\)/.test(d2), lab:(d2.match(/📥[^<]*/)||[''])[0],
        mech:/ซื้อ 2 ชิ้น/.test(d2)};
    })()`);
    t('ใบหมวด A ไม่มีช่องเลือกโปร', S.a === '', S.a.slice(0, 30));
    t('ใบหมวด D มีช่องเลือกโปร', S.hasSel && S.hasOpt);
    t('เลือกแล้วมีปุ่มใส่รหัสสินค้า พร้อมจำนวนรหัสตัวซื้อ',
      S.fill && /1 รหัส/.test(S.lab), S.lab);
    t('…และขึ้นกติกาซื้อ–แถมให้เห็น', S.mech);
  }
  {
    const S = await ev(`(()=>{
      CST.f.rows=[{k:'r1',code:'70000001',nm:'ลักส์โรส',cs:3,pc:0,ln:'',own:'',d:''},
                  {k:'r2',code:'',nm:'',cs:'',pc:'',ln:'',own:'',d:''}];
      CST.f.seq=2;
      __promo({id:'p1',m:'2026-11',name:'FLASH DEAL พ.ย. ลักส์',type:'flash',min:2,
        prod:[{c:'70000001',n:'ลักส์โรส',k:'m'},{c:'70000003',n:'ลักส์เพิ่ม',k:'m'},
              {c:'70000002',n:'ลักส์ซากุระ',k:'f'}],
        lines:[{k:'',mech:'ซื้อ 2 ชิ้น',free:'ฟรี 2 ชิ้น',cap:'2 เซ็ต/ร้าน'}]});
      cstPmFill();
      const r=CST.f.rows.map(x=>[x.code,+x.cs||0]);
      const again=(()=>{window.__alert='';cstPmFill();return window.__alert;})();
      return {rows:r,n:CST.f.rows.length,again:again,toast:window.__toast};
    })()`);
    t('ใส่รหัสที่ขาดให้ โดยไม่แตะแถวที่กรอกจำนวนไว้แล้ว',
      S.rows[0][0] === '70000001' && S.rows[0][1] === 3, JSON.stringify(S.rows));
    t('…ใช้แถวว่างที่มีอยู่ก่อน ไม่งอกแถวเกิน', S.n === 2 && S.rows[1][0] === '70000003', S.n);
    t('ไม่ใส่รหัสของแถม (k:"f") ลงในใบ', S.rows.every(r => r[0] !== '70000002'));
    t('กดซ้ำแล้วบอกว่าครบแล้ว ไม่ใส่ซ้ำ', /ครบแล้ว/.test(S.again), S.again);
  }
  {
    const S = await ev(`(()=>{
      CST.f.rows=[{k:'r1',code:'70000001',nm:'ลักส์โรส',cs:3,pc:0,ln:'',own:'',d:''}];
      const sid=cstSlipSave();
      const saved=CSTOCK.slips[sid].pm;
      cstSlipEdit(sid);
      const back=CST.f.pm;
      /* ใบหมวด A ต้องไม่เก็บ pm */
      cstSetGrp('A');const sid2=cstSlipSave();
      return {sid:sid,saved:saved,back:back,a:CSTOCK.slips[sid2].pm};
    })()`);
    t('บันทึกใบแล้วโปรที่ผูกไว้ถูกเก็บ', S.saved === 'p1', S.saved);
    t('กดแก้ไขใบแล้วอ่านโปรกลับมาได้ (บทเรียนเดียวกับช่อง g)', S.back === 'p1', S.back);
    t('ใบที่ไม่ใช่ตัวกระจายไม่เก็บโปร', S.a === '', S.a);
  }

  /* ───────────────── §6 เทียบรหัสสินค้า และจำนวนชุด ───────────────── */
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      __ps({'70000001':12,'70000003':12,'70000009':12});
      __promo({id:'p1',m:'2026-11',name:'FLASH DEAL พ.ย. ลักส์',type:'flash',min:2,
        prod:[{c:'70000001',n:'ลักส์โรส',k:'m'},{c:'70000003',n:'ลักส์เพิ่ม',k:'m'},
              {c:'70000002',n:'ลักส์ซากุระ',k:'f'}],
        lines:[{k:'',mech:'ซื้อ 2 ชิ้น',free:'ฟรี 2 ชิ้น',cap:'2 เซ็ต/ร้าน'}],
        cond:['CAP โควต้า 2 เซ็ต/ร้าน'],imgs:['https://x/a.jpg']});
      /* ใบ: ตัวซื้อสองรหัส (3 ลัง + 1 ลัง = 48 ชิ้น) + ของแถม + รหัสนอกโปร */
      __slip('B1','D',[['70000001','ลักส์โรส',3,0],['70000003','ลักส์เพิ่ม',1,0],
                       ['70000002','ลักส์ซากุระ',1,0],['70000009','ของอื่น',2,0]],'p1');
      const K=spPmChk('B1');
      const H=spPmBandHtml('B1');
      return {hit:K.hit.sort(),extra:K.extra,free:K.extraFree,miss:K.missing,
        tot:K.tot,sets:K.sets,set:K.set,html:H};
    })()`);
    t('รหัสตัวซื้อที่ตรงกับโปร = 2', S.hit.join(',') === '70000001,70000003', S.hit.join(','));
    t('รหัสที่ไม่อยู่ในโปรถูกแยกออกมาบอก', S.extra.join(',') === '70000009', S.extra.join(','));
    t('รหัสของแถมของโปรถูกแยกเป็นอีกกอง ไม่นับเป็น "เกิน"', S.free.join(',') === '70000002', S.free.join(','));
    t('ไม่มีรหัสในโปรที่ใบนี้ขาด', S.miss.length === 0, S.miss.join(','));
    t('รวมชิ้นของรหัสที่ตรงกัน = 48', S.tot === 48, S.tot);
    t('จำนวนชุด = 48 ÷ 2 = 24 ชุด', S.sets === 24, S.sets);
    t('ชุดละกี่ชิ้นอ่านจากขั้นต่ำที่ตั้งไว้', S.set.n === 2 && S.set.src === 'min', JSON.stringify(S.set));
    t('แถบขึ้นผลเทียบและจำนวนชุด', /รหัสตรงกับโปร/.test(S.html) && /24<\/b> ชุด/.test(S.html));
    t('แถบเตือนรหัสที่ไม่อยู่ในโปร', /ไม่อยู่ในโปร/.test(S.html));
    t('แถบขึ้นกติกาซื้อ–แถม เงื่อนไข และสไลด์',
      /ซื้อ 2 ชิ้น/.test(S.html) && /CAP โควต้า/.test(S.html) && /pm-slide/.test(S.html));
    t('ไม่มีเศษทศนิยมของลังโผล่บนจอ', !/\d+\.\d+\s*(<small>)?ลัง/.test(S.html),
      (S.html.match(/\d+\.\d+[^<]{0,8}ลัง/) || [''])[0]);
  }
  {
    const S = await ev(`(()=>{
      /* ไม่รู้ขนาดลังของรหัสหนึ่ง → บอกเป็นคำ ไม่เดา */
      delete MASTER.det['70000003'];
      const K=spPmChk('B1'),H=spPmBandHtml('B1');
      return {sets:K.sets,bad:K.bad,html:H};
    })()`);
    t('รหัสที่ไม่รู้ขนาดลัง → ยังนับชุดไม่ได้ (ไม่เดา)', S.sets === null && S.bad === 1, S.sets + '/' + S.bad);
    t('…และบอกเหตุผลเป็นคำบนจอ', /ยังไม่รู้ขนาดลัง/.test(S.html));
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      __ps({'70000001':12});
      __promo({id:'p2',m:'2026-11',name:'โปรที่สไลด์ไม่ได้บอกจำนวนชุด',type:'eco',
        prod:[{c:'70000001',n:'ของ',k:'m'}],lines:[{k:'',mech:'ซื้อตามเงื่อนไข',free:''}]});
      __slip('B2','D',[['70000001','ของ',1,0]],'p2');
      const K=spPmChk('B2'),H=spPmBandHtml('B2');
      /* และกติกาที่เป็นข้อความมีตัวเลข → อ่านได้ แต่ต้องบอกว่าอ่านมาจากสไลด์ */
      __promo({id:'p3',m:'2026-11',name:'โปรที่อ่านเลขจากกติกาได้',type:'eco',
        prod:[{c:'70000001',n:'ของ',k:'m'}],lines:[{k:'',mech:'ซื้อครบ 6 ชิ้น',free:''}]});
      CSTOCK.slips['B2'].pm='p3';
      const K3=spPmChk('B2'),H3=spPmBandHtml('B2');
      return {n:K.set.n,sets:K.sets,html:H,n3:K3.set.n,src3:K3.set.src,sets3:K3.sets,html3:H3};
    })()`);
    t('สไลด์ไม่ได้ระบุจำนวนชิ้นต่อชุด → set.n = 0 และไม่นับชุด', S.n === 0 && S.sets === null, S.n + '/' + S.sets);
    t('…บอกเป็นคำว่าทำไมยังนับไม่ได้', /ไม่ได้ระบุจำนวนชิ้นต่อชุด/.test(S.html));
    t('กติกาที่เขียนเป็นข้อความ "ซื้อครบ 6 ชิ้น" อ่านเป็น 6 ได้', S.n3 === 6 && S.sets3 === 2, S.n3 + '/' + S.sets3);
    t('…และติดป้ายว่าอ่านมาจากสไลด์', S.src3 === 'mech' && /อ่านจากกติกาในสไลด์/.test(S.html3));
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      __promo({id:'p1',m:'2026-11',name:'BW EXTRA ซิตร้า FO79',type:'extra',min:2,
        prod:[{c:'70000011',k:'m'},{c:'70000012',k:'m'},{c:'70000013',k:'m'},{c:'70000014',k:'m'}]});
      __slip('B3','D',[['70000011','',2,0],['70000012','',2,0]]);          /* ยังไม่ผูก */
      __slip('B4','A',[['70000011','',2,0]]);                               /* ไม่ใช่ตัวกระจาย */
      const g=spPmGuess('B3');
      const mgr=spPmBandHtml('B3');
      __as('sales','เซลล์','209611');
      const rep=spPmBandHtml('B3');
      __as('manager','ผู้จัดการ');
      return {guess:g?{n:g.it.name,hit:g.hit,all:g.n}:null,mgr:mgr,rep:rep,ab:spPmBandHtml('B4')};
    })()`);
    t('ใบที่ยังไม่ผูก — ระบบหาโปรที่รหัสตรงให้ได้จาก "รหัสสินค้า"',
      S.guess && S.guess.hit === 2 && S.guess.all === 2, JSON.stringify(S.guess));
    t('…และบอกชื่อโปรนั้นให้แอดมินกดผูกเอง (ไม่บันทึกให้เอง)',
      /ยังไม่ได้ผูก/.test(S.mgr) && /BW EXTRA ซิตร้า FO79/.test(S.mgr) && /แก้ไขใบ/.test(S.mgr));
    t('เซลล์ไม่เห็นข้อความของแอดมิน', S.rep === '', S.rep.slice(0, 30));
    t('ใบหมวด A/B ไม่มีแถบโปร', S.ab === '', S.ab.slice(0, 30));
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      __promo({id:'p9',m:'2026-11',name:'โปรที่จะถูกลบ',prod:[{c:'70000021',k:'m'}]});
      __slip('B5','D',[['70000021','',1,0]],'p9');
      const ok=!!spPmChk('B5');
      PROMO.del['p9']=Date.now();delete PROMO.items['p9'];
      const after=spPmChk('B5'),H=spPmBandHtml('B5');
      return {ok:ok,after:after,html:H};
    })()`);
    t('โปรที่ถูกลบไปแล้ว → อ่านเป็น "ยังไม่ได้ผูก" ไม่ใช่หน้าพัง',
      S.ok === true && S.after === null && /ยังไม่ได้ผูก/.test(S.html));
  }
  {
    const S = await ev(`(()=>{__reset();__as('manager','ผู้จัดการ');
      __ps({'70000001':12});
      __promo({id:'p1',m:'2026-11',name:'โปร',min:2,prod:[{c:'70000001',k:'m'}],
        lines:[{k:'',mech:'ซื้อ 2 ชิ้น',free:'ฟรี 2'}],cond:['เงื่อนไข']});
      __slip('B6','D',[['70000001','ของ',5,3]],'p1');
      const a=JSON.stringify(CSTOCK)+'|'+JSON.stringify(PROMO);
      window.__posts=[];window.__sync=0;
      spPmChk('B6');spPmBandHtml('B6');spPmGuess('B6');spPmChk('B6');spPmBandHtml('B6');
      const b=JSON.stringify(CSTOCK)+'|'+JSON.stringify(PROMO);
      return {same:a===b,posts:window.__posts.length,sync:window.__sync};
    })()`);
    t('🛟 วาดแถบโปรเป็นอ่านอย่างเดียว — ข้อมูลเหมือนเดิมเป๊ะ', S.same);
    t('…ไม่มีการโพสต์และไม่สั่งบันทึก', S.posts === 0 && S.sync === 0, S.posts + '/' + S.sync);
  }

  /* ───────────────── §7 มือถือ 390px ───────────────── */
  {
    const p2 = await (await b.newContext({ viewport: { width: 390, height: 860 }, timezoneId: 'Asia/Bangkok' })).newPage();
    await p2.setContent(fs.readFileSync(PAGE, 'utf8'), { waitUntil: 'domcontentloaded' });
    await p2.evaluate(`
      document.getElementById('login').classList.add('hidden');
      document.getElementById('app').classList.remove('hidden');
      window.Chart=function(){return{destroy(){}}};
      S.user={id:'manager',role:'manager',code:'',name:'ผู้จัดการ'};
      PROMO={items:{},res:{},del:{},sales:{},ord:{}};
      CSTOCK={lots:{},del:{},slips:{},sdel:{},ex:{},sub:{},subdel:{},key:{},gin:{},rep:{},whq:{},ask:{}};
      MASTER={items:{},det:{'70000001':{ps:12}},up:0};
      PROMO.items['p1']={name:'FLASH DEAL พฤศจิกายน ลักส์ซอฟโรส 2 ฟรี ลักส์ซากุระ 2',type:'flash',m:'2026-11',
        ch:'CT',grp:'BW',min:2,prod:[{c:'70000001',n:'ลักส์โรส',k:'m'}],
        lines:[{k:'',mech:'ซื้อ 2 ชิ้น',free:'ฟรี 2 ชิ้น',cap:'CAP โควต้า 2 เซ็ต/ร้าน'}],
        pay:[],cond:['CAP โควต้า 2 เซ็ต/ร้าน'],detail:[],imgs:[],imgFile:[],up:1,at:1};
      CSTOCK.slips['B1']={id:'B1',d:'2026-11-19',own:'ซุป',g:'D',pm:'p1',at:1,up:1};
      CSTOCK.lots['B1-r1']={id:'B1-r1',sl:'B1',sq:1,d:'2026-11-19',code:'70000001',
        nm:'ลักส์โรส',cs:3,pc:0,ln:'CT11',own:'ซุป',clr:[],up:1};
      document.getElementById('pmAttBox').innerHTML='';
      const host=document.createElement('div');host.id='__m';document.body.appendChild(host);
      host.innerHTML=spPmBandHtml('B1');
    `);
    const M = await p2.evaluate(`(()=>{
      const el=document.querySelector('#__m .sp-pmband');
      const r=el.getBoundingClientRect();
      const sum=el.querySelector('summary').getBoundingClientRect();
      return {w:Math.round(r.width),right:Math.round(r.right),
        doc:document.documentElement.scrollWidth,vw:window.innerWidth,sum:Math.round(sum.height)};
    })()`);
    t('มือถือ 390px: แถบโปรไม่ล้นขอบจอ', M.right <= M.vw + 1, M.right + '/' + M.vw);
    t('มือถือ 390px: หน้าไม่เลื่อนซ้ายขวา', M.doc <= M.vw + 1, M.doc + '/' + M.vw);
    t('ปุ่มกางรายละเอียดสูงพอให้นิ้วกด (≥32px)', M.sum >= 32, M.sum);
    await p2.close();
  }

  await b.close();
  const bad = A.filter(x => !x[0]);
  A.forEach(x => console.log((x[0] ? '  ok  ' : '  FAIL') + ' ' + x[1] + (x[2] ? '   [' + x[2] + ']' : '')));
  console.log('\n' + (bad.length ? 'FAILED ' + bad.length + ' / ' + A.length : 'ALL PASS (' + A.length + ' checks)'));
  process.exit(bad.length ? 1 : 0);
})();
