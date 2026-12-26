/* 🖼 ตัวแปลงรูปสินค้าจาก Choice (กรอบ/แถบ/ป้ายแดง → น้ำเงิน · ปิดโลโก้ C) — ciProcess ใน dashboard_template.html
 *
 * ใช้รูปสังเคราะห์ทั้งหมด ⛔ ห้ามใส่รูปสินค้าจริงใน repo นี้ (repo สาธารณะ)
 * รัน:  node test/browser/catimg.test.cjs
 */
const fs=require('fs');const path=require('path');
const {chromium}=require('playwright-core');
const BROWSER=require('./_chrome.cjs').chromePath();
const tpl=fs.readFileSync(path.join(__dirname,'..','..','dashboard_template.html'),'utf8');
const a=tpl.indexOf('/*CI-CORE-START*/'),b=tpl.indexOf('/*CI-CORE-END*/');
let pass=0,fail=0;
const t=(name,ok,got)=>{if(ok)pass++;else{fail++;console.log('✗ '+name+'  → '+JSON.stringify(got));}};
(async()=>{
  t('พบโค้ดตัวแปลงในเทมเพลต',a>0&&b>a,[a,b]);
  const br=await chromium.launch({executablePath:BROWSER});
  const pg=await br.newPage();
  await pg.setContent('<html><body></body></html>');
  await pg.addScriptTag({content:tpl.slice(a,b)});
  const r=await pg.evaluate(()=>{
    const W=1024,H=1024;
    const mk=(withTpl)=>{const px=new Uint8ClampedArray(W*H*4).fill(255);
      const put=(x,y,c)=>{const i=(y*W+x)*4;px[i]=c[0];px[i+1]=c[1];px[i+2]=c[2];};
      const rect=(x0,y0,x1,y1,c)=>{for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)put(x,y,c);};
      const RED=[226,20,42],WH=[255,255,255];
      rect(350,300,650,500,[200,30,30]);                       // กล่องสินค้าสีแดง (ห้ามแตะ)
      if(withTpl){
        for(let x=0;x<W;x++)for(let y=Math.ceil(ciTop(x));y<H;y++)put(x,y,RED);   // แถบโค้งล่าง
        rect(300,900,700,930,WH);                              // ตัวหนังสือขาวในแถบ
        rect(40,40,200,70,RED);                                // ชื่อแบรนด์มุมซ้ายบน
        const raw=atob(CI_LOGO.b64);                           // โลโก้ C มุมขวาบน
        for(let k=0;k<CI_LOGO.h*CI_LOGO.w;k++)if((raw.charCodeAt(k>>3)>>(7-(k&7)))&1)put(CI_LOGO.x0+(k%CI_LOGO.w),CI_LOGO.y0+Math.floor(k/CI_LOGO.w),RED);
        rect(100,200,300,290,RED);rect(120,215,280,235,WH);rect(120,250,280,270,WH);   // ป้าย "ใหม่!" แดง ตัวหนังสือขาว
      }
      return px;};
    const at=(o,x,y)=>{const i=(y*W+x)*4;return [o[i],o[i+1],o[i+2]];};
    const plain=ciProcess(mk(false),W,H);
    const src=mk(true),o=ciProcess(src,W,H);
    let lx=-1,ly=-1;const raw=atob(CI_LOGO.b64);
    for(let k=0;k<CI_LOGO.h*CI_LOGO.w;k++)if((raw.charCodeAt(k>>3)>>(7-(k&7)))&1){lx=CI_LOGO.x0+(k%CI_LOGO.w);ly=CI_LOGO.y0+Math.floor(k/CI_LOGO.w);break;}
    return {plain:plain===null,wrong:ciProcess(new Uint8ClampedArray(16),2,2)===null,ok:!!o,
      band:o&&at(o,512,1000),bandTxt:o&&at(o,500,915),brand:o&&at(o,100,55),logo:o&&at(o,lx,ly),
      box:o&&at(o,500,400),stk:o&&at(o,105,205),stkTxt:o&&at(o,200,225),bg:o&&at(o,800,600),
      srcSame:at(src,512,1000).join()==='226,20,42'};
  });
  const blue=c=>c&&c[2]>c[0]+60&&c[2]>c[1];
  const white=c=>c&&c[0]>235&&c[1]>235&&c[2]>235;
  t('รูปที่ไม่มีกรอบแดงของ Choice → ไม่แตะ (null)',r.plain,r.plain);
  t('รูปไม่ใช่ 1024×1024 → null',r.wrong,r.wrong);
  t('รูปกรอบ Choice → แปลงได้',r.ok,r.ok);
  t('แถบโค้งล่างเป็นน้ำเงิน',blue(r.band),r.band);
  t('ตัวหนังสือขาวในแถบยังขาว',white(r.bandTxt),r.bandTxt);
  t('ชื่อแบรนด์มุมซ้ายบนเป็นน้ำเงิน',blue(r.brand),r.brand);
  t('โลโก้ C ถูกลบ เหลือพื้นหลังขาว',white(r.logo),r.logo);
  t('⛔ กล่องสินค้าสีแดงไม่โดนเปลี่ยน',r.box&&r.box[0]===200&&r.box[1]===30&&r.box[2]===30,r.box);
  t('ป้ายแดงตัวหนังสือขาวเป็นน้ำเงิน',blue(r.stk),r.stk);
  t('ตัวหนังสือขาวในป้ายยังขาว',white(r.stkTxt),r.stkTxt);
  t('พื้นหลังส่วนอื่นไม่เปลี่ยน',white(r.bg),r.bg);
  t('ไม่แก้รูปต้นฉบับที่ส่งเข้าไป (คืนรูปใหม่)',r.srcSame,r.srcSame);

  /* ── หน้าราคาลูกค้า: รายการที่มีรูปโชว์รูป · ไม่มีรูปหน้าตาเดิม · ยังยิงแค่ /api/pricelist ── */
  const http=require('http');
  const EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],pad=n=>String(n).padStart(2,'0');
  const d0=new Date();let ry=d0.getFullYear(),rm=d0.getMonth()+1;if(d0.getDate()>=25){rm++;if(rm>12){rm=1;ry++;}}
  const ROUND=EN[rm-1]+"'"+pad(ry%100);
  const it=(v,s)=>({n:v,v:v,b:'แบรนด์เอ',c:'FAB SEN',s:s,p:12,ip:0,nt:'',o:'แบรนด์เอ '+v+' '+s,m:[[900,0,10,2,16.4,0,20.5,0,'']]});
  const DATA={items:{'99000011':it('ไลท์ ชมพู','12X420มล'),'99000012':it('อัลตรา ฟ้า','12X580มล')},rounds:[ROUND],up:1760000000000,n:2,
    img:{'99000011':'/img/a.jpg'}};
  const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
  const hits=[];
  const srv=http.createServer((q,res)=>{const u=q.url.split('?')[0];hits.push(u);
    if(u==='/api/pricelist'){res.setHeader('content-type','application/json');return res.end(JSON.stringify(DATA));}
    if(u==='/img/a.jpg'){res.setHeader('content-type','image/png');return res.end(PNG);}
    try{res.end(fs.readFileSync(path.join(__dirname,'..','..','public','pricelist.html')));}catch(e){res.statusCode=404;res.end('');}});
  await new Promise(r=>srv.listen(8771,r));
  for(const w of [390,1280]){
    const ctx=await br.newContext({viewport:{width:w,height:900}});const p2=await ctx.newPage();const errs=[];p2.on('pageerror',e=>errs.push(String(e)));
    await p2.goto('http://127.0.0.1:8771/pricelist.html?t='+Date.now());
    await p2.waitForFunction(()=>document.querySelectorAll('tr.prow').length>0,null,{timeout:15000});
    const q=await p2.evaluate(()=>{const rows=[...document.querySelectorAll('tr.prow')];
      const withImg=rows.filter(r=>r.querySelector('td.nmcell img.th'));const im=withImg[0]&&withImg[0].querySelector('img.th');
      return {n:rows.length,img:withImg.length,src:im&&im.getAttribute('src'),txt:withImg[0]&&withImg[0].textContent.indexOf('99000011')>=0,
        iw:im&&Math.round(im.getBoundingClientRect().width),over:document.documentElement.scrollWidth>window.innerWidth+1};});
    t(w+'px: รายการที่มีรูปโชว์รูป 1 แถว อีกแถวไม่มีรูป',q.n===2&&q.img===1&&q.src==='/img/a.jpg'&&q.txt,q);
    t(w+'px: รูปขนาดย่อพอดีช่อง',q.iw>=40&&q.iw<=80,q.iw);
    t(w+'px: ไม่ล้นจอ · ไม่มี error',!q.over&&!errs.length,{over:q.over,errs});
    await ctx.close();
  }
  srv.close();
  t('หน้าราคาลูกค้ายิง API แค่ /api/pricelist',hits.filter(u=>u.startsWith('/api/')).every(u=>u==='/api/pricelist'),hits);
  await br.close();
  console.log(fail?('FAIL '+fail+' / '+(pass+fail)):('ALL PASS ('+pass+')'));
  process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
