#!/usr/bin/env node
/* ==========================================================================
 * รายงานออเดอร์พิเศษ "ตัวกระจาย" — สร้างจากไฟล์ดิบ ด้วยกฎที่ตกลงกันไว้ทั้งหมด
 *
 *   node tools/distrib/report.cjs <ไฟล์...> [-o ที่เก็บผล.xlsx]
 *
 * โยนไฟล์เข้ามาเท่าไหร่ก็ได้ ไม่ต้องเรียงลำดับ ระบบแยกชนิดเอง:
 *   Order_Allocation_Report*.xlsx       ใบจัดของ (ใส่ได้หลายไฟล์ ระบบรวมให้)
 *   Transaction_Inquiry*.xlsx           รายการสั่งซื้อ
 *   Sales_Analysis_report_Invoice*.xlsx รายงานยอดขาย
 *
 * ค่าคงที่ทั้งหมด (เป้าแต่ละใบ · กลุ่มสินค้า · เกณฑ์) อยู่ใน config.cjs
 * เลข GIN ที่แอดมินยืนยัน อยู่ใน gin-list.txt
 * ==========================================================================*/
const fs=require('fs'),path=require('path');
const L=require('./lib.cjs');
const {SLIPS,GROUPS,RULES}=require('./config.cjs');
const E=L.req('exceljs');

/* ---------- รับไฟล์ ---------- */
const args=process.argv.slice(2);let OUT='';
const files=[];
for(let i=0;i<args.length;i++){
  if(args[i]==='-o'){OUT=args[++i];continue;}
  files.push(args[i]);}
if(!files.length){
  console.log('ใช้:  node tools/distrib/report.cjs <ไฟล์.xlsx ...> [-o ผลลัพธ์.xlsx]');
  process.exit(1);}
const kind=f=>{const b=path.basename(f);
  if(/Allocation/i.test(b))return 'alloc';
  if(/Transaction|DataExtract/i.test(b))return 'txn';
  if(/Sales_Analysis|Sales.?Analysis/i.test(b))return 'sales';
  return '';};
const AF=[],TF=[],SF=[],UNK=[];
files.forEach(f=>{if(!fs.existsSync(f)){UNK.push(f+'  (ไม่พบไฟล์)');return;}
  const k=kind(f);
  if(k==='alloc')AF.push(f);else if(k==='txn')TF.push(f);else if(k==='sales')SF.push(f);
  else UNK.push(f+'  (แยกชนิดไม่ออกจากชื่อไฟล์)');});
if(!AF.length){console.error('❌ ต้องมีไฟล์ใบจัดของ (Order_Allocation_Report*.xlsx) อย่างน้อย 1 ไฟล์');
  process.exit(1);}
console.log('ใบจัดของ '+AF.length+' ไฟล์ · รายการสั่งซื้อ '+TF.length+' · รายงานยอดขาย '+SF.length);
UNK.forEach(u=>console.log('  ⚠️ ข้าม: '+u));

/* ---------- รหัสสินค้าของทุกใบ + กลุ่ม ---------- */
const ALLC=[];SLIPS.forEach(s=>Object.keys(s.tgt).forEach(c=>{if(ALLC.indexOf(c)<0)ALLC.push(c);}));

const inS={};ALLC.forEach(c=>inS[c]=1);
const GRP={};Object.keys(GROUPS).forEach(g=>GROUPS[g].forEach(c=>GRP[c]=g));

/* ---------- อ่านไฟล์ ---------- */
const AL=L.mergeAlloc(AF);
const GIN=L.readGinList(fs.readFileSync(path.join(__dirname,'gin-list.txt'),'utf8'));
console.log('เลข GIN ที่แอดมินยืนยัน '+Object.keys(GIN).length+' เลข');
const TX={};TF.forEach(f=>Object.assign(TX,L.readTxn(f)));
const BILL={};SF.forEach(f=>{const m=L.readSales(f,inS);
  Object.keys(m).forEach(k=>BILL[k]=(BILL[k]||0)+m[k]);});

const ps={},nm={};
AL.rows.forEach(r=>{if(inS[r.code]&&r.ps&&!ps[r.code]){ps[r.code]=r.ps;nm[r.code]=r.nm;}});
const noPs=ALLC.filter(c=>!ps[c]);

/* ---------- จัดกลุ่มเป็นใบออเดอร์ + กรอง ---------- */
const pcsOf=(r,which)=>{const sr=L.shrink(r.nm,r.ps);
  const a=which==='k'?[r.sc,r.ss,r.sp]:[r.xc,r.xs,r.xp];
  const b=which==='k'?[r.fc,r.fs,r.fp]:[r.yc,r.ys,r.yp];
  const x=L.pcs(a[0],a[1],a[2],r.ps,sr),y=L.pcs(b[0],b[1],b[2],r.ps,sr);
  return (x===null||y===null)?null:x+y;};
const O={},GW={};
AL.rows.forEach(r=>{const g=String(r.g||'');
  if(g)(GW[g]=GW[g]||{})[r.code]=1;
  const o=O[r.no]=O[r.no]||{no:r.no,d:r.d,g:g,oc:r.oc,ln:r.pj,cs:{},rows:[]};
  if(g&&!o.g)o.g=g;
  o.cs[r.code]=1;o.rows.push(r);});
const ginW={};Object.keys(GW).forEach(g=>ginW[g]=Object.keys(GW[g]).length);
const CUT={gOther:[],gNo:[],wide:[],mix:[],cx:[]},KEEP=[];
Object.keys(O).forEach(no=>{const o=O[no];
  if(!Object.keys(o.cs).some(c=>inS[c]))return;
  const t=TX[no];
  if(!o.g){CUT.gNo.push(o);return;}
  if(!GIN[o.g]){CUT.gOther.push(o);return;}
  if(ginW[o.g]>=RULES.WIDE){CUT.wide.push(o);return;}
  if(RULES.CUT_CANCEL&&t&&/ยกเลิก|cancel/i.test(t.st)){CUT.cx.push(o);return;}
  if(RULES.PURE&&Object.keys(o.cs).some(c=>!inS[c])){CUT.mix.push(o);return;}
  KEEP.push(o);});

/* ---------- ลงยอดเข้าแต่ละใบ ---------- */
SLIPS.forEach(s=>{s.k={};s.g={};s.bill={};s.ord={};s.gin={};s.day={};});
let badUnit=0;
KEEP.forEach(o=>{
  const hit=SLIPS.filter(s=>o.d>=s.a&&o.d<=s.b&&o.rows.some(r=>s.codes.indexOf(r.code)>=0));
  hit.forEach(s=>{let any=0;
    o.rows.forEach(r=>{if(s.codes.indexOf(r.code)<0)return;any=1;
      const k=pcsOf(r,'k'),g=pcsOf(r,'g');
      if(k===null||g===null){badUnit++;return;}
      s.k[r.code]=(s.k[r.code]||0)+k;s.g[r.code]=(s.g[r.code]||0)+g;
      const dk=o.d+'|'+o.ln,D=s.day[dk]=s.day[dk]||{d:o.d,ln:o.ln,k:{},g:{},o:{},gin:{}};
      D.k[r.code]=(D.k[r.code]||0)+k;D.g[r.code]=(D.g[r.code]||0)+g;D.o[o.no]=1;D.gin[o.g]=1;});
    if(!any)return;
    s.ord[o.no]=1;s.gin[o.g]=1;
    s.codes.forEach(c=>{const b=BILL[o.no+'|'+c];if(b)s.bill[c]=(s.bill[c]||0)+b;});});});

/* ---------- หน่วย: ลัง + ชิ้น เสมอ ห้ามเศษลัง ---------- */
const one=(c,v)=>{const p=ps[c]||0,n=Math.round(v||0);if(!p)return n+' ชิ้น';
  const w=Math.floor(n/p),r=n-w*p;return (!w&&r)?r+' ชิ้น':w+' ลัง'+(r?' '+r+' ชิ้น':'');};
const sum=m=>{const ks=Object.keys(m).filter(c=>Math.round(m[c]||0));
  if(ks.length===1)return one(ks[0],m[ks[0]]);
  let w=0,r=0;ks.forEach(c=>{const p=ps[c]||0,n=Math.round(m[c]||0);
    if(!p){r=1;return;}w+=Math.floor(n/p);if(n-Math.floor(n/p)*p)r=1;});
  return (!w&&r)?'ไม่ถึง 1 ลัง (มีเศษ)':w+' ลัง'+(r?' +เศษ':'');};
const gOne=(codes,v)=>{const p=ps[codes[0]]||0;
  if(p&&codes.every(c=>(ps[c]||0)===p)){const n=Math.round(v||0),w=Math.floor(n/p),r=n-w*p;
    return (!w&&r)?r+' ชิ้น':w+' ลัง'+(r?' '+r+' ชิ้น':'');}
  const m={};codes.forEach(c=>m[c]=0);m[codes[0]]=v;return sum(m);};
const sgn=(c,v)=>(v>0?'+':v<0?'−':'')+one(c,Math.abs(v));

/* ---------- ถัวเฉลี่ยในกลุ่ม + แยกกลุ่มที่ใช้ร่วมหลายใบ ---------- */
const shareOf=(s,c)=>SLIPS.filter(o=>o.n!==s.n&&o.codes.indexOf(c)>=0&&o.a<=s.b&&s.a<=o.b)
  .map(o=>o.n).sort((a,b)=>a-b);
SLIPS.forEach(s=>{const G={},ord=[];
  s.codes.forEach(c=>{const g=GRP[c]||'อื่น ๆ';
    if(!G[g]){G[g]={g:g,codes:[],tp:0,tgt:{},k:{},gg:{},bl:{},sh:[]};ord.push(g);}
    const x=G[g];x.codes.push(c);
    const t=(s.tgt[c]||0)*(ps[c]||0);x.tgt[c]=t;x.tp+=t;
    x.k[c]=s.k[c]||0;x.gg[c]=s.g[c]||0;x.bl[c]=s.bill[c]||0;
    const sh=shareOf(s,c);x['sh_'+c]=sh;sh.forEach(n=>{if(x.sh.indexOf(n)<0)x.sh.push(n);});});
  let shP=0,ovP=0;
  ord.forEach(g=>{const x=G[g];
    x.kp=x.codes.reduce((a,c)=>a+x.k[c],0);x.gp=x.codes.reduce((a,c)=>a+x.gg[c],0);
    x.bp=x.codes.reduce((a,c)=>a+x.bl[c],0);x.d=x.gp-x.tp;x.ps=ps[x.codes[0]]||0;
    x.pool=x.codes.every(c=>x['sh_'+c].length>0);
    if(x.pool)return;if(x.d<0)shP+=-x.d;else ovP+=x.d;});
  const own=ord.filter(g=>!G[g].pool);
  s.R={G:G,order:ord,own:own,pool:ord.filter(g=>G[g].pool),sh:shP,ov:ovP,
    st:(!own.length?'pool':(shP>0?'short':(ovP>0?'over':'ok')))};});

/* กลุ่มที่หลายใบใช้ร่วมกัน -> รวมเป้าทุกใบ ตัดสินครั้งเดียว */
const POOLS=[];
Object.keys(GROUPS).forEach(g=>{
  const users=SLIPS.filter(s=>s.R.pool.indexOf(g)>=0);
  if(users.length<2)return;
  const codes=GROUPS[g].filter(c=>users.some(s=>s.codes.indexOf(c)>=0));
  const wide=users.slice().sort((a,b)=>a.a<b.a?-1:1)[0];
  const P={g:g,codes:codes,users:users.map(s=>s.n),tgt:{},k:{},gg:{},bl:{},tp:0,kp:0,gp:0,bp:0};
  codes.forEach(c=>{P.tgt[c]=SLIPS.reduce((a,s)=>a+(s.codes.indexOf(c)>=0?(s.tgt[c]||0):0),0);
    P.k[c]=wide.k[c]||0;P.gg[c]=wide.g[c]||0;P.bl[c]=wide.bill[c]||0;
    P.tp+=P.tgt[c]*(ps[c]||0);P.kp+=P.k[c];P.gp+=P.gg[c];P.bp+=P.bl[c];});
  P.d=P.gp-P.tp;POOLS.push(P);});

/* ---------- ชื่อใบ = วันที่สร้าง ---------- */
const TH=['','ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const dTh=d=>{const p=String(d).split('-');return (+p[2])+' '+TH[+p[1]];};
const DOW=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
const dow=d=>{const p=String(d).split('-');return DOW[new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay()];};
{const seen={},cnt={};SLIPS.forEach(s=>{const d=dTh(s.made);seen[d]=(seen[d]||0)+1;});
 SLIPS.forEach(s=>{const d=dTh(s.made);cnt[d]=(cnt[d]||0)+1;
   s.lbl='ใบ '+d+(seen[d]>1?' #'+cnt[d]:'');});}
const short=c=>String(nm[c]||c).replace(/\s*FO\d*\s*/g,' ').replace(/\s+/g,' ').trim().slice(0,26);

/* ---------- เขียน Excel ---------- */
const wb=new E.Workbook();
const C={hd:'FF1F4E79',hd2:'FF2E75B6',ok:'FFD6F0DA',bad:'FFFBD5D5',over:'FFFDE8CC',
  grey:'FFF2F2F2',band:'FFDEEAF6',warn:'FFFFF2CC'};
const B1={top:{style:'thin',color:{argb:'FFBFBFBF'}},left:{style:'thin',color:{argb:'FFBFBFBF'}},
  bottom:{style:'thin',color:{argb:'FFBFBFBF'}},right:{style:'thin',color:{argb:'FFBFBFBF'}}};
const AL_=n=>{const a=['left'];for(let i=1;i<n;i++)a.push('center');return a;};
function row(ws,vals,o){o=o||{};const r=ws.addRow(vals);r.height=o.h||(o.hd?26:19);
  r.eachCell({includeEmpty:true},(c,i)=>{c.border=B1;
    c.font={name:'Tahoma',size:o.sz||(o.hd?11:10),bold:!!o.b||!!o.hd,
      color:{argb:o.hd?'FFFFFFFF':'FF000000'}};
    c.alignment={vertical:'middle',horizontal:(o.al&&o.al[i-1])||'left',wrapText:!!o.wrap};
    const f=(o.fill&&o.fill[i-1])||o.allfill||(o.hd?C.hd:null);
    if(f)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:f}};});return r;}
const blank=ws=>{ws.addRow([]).height=7;};
function title(ws,t,sub){const r=ws.addRow([t]);r.height=30;
  r.getCell(1).font={name:'Tahoma',size:15,bold:true,color:{argb:C.hd}};
  if(sub){const q=ws.addRow([sub]);q.height=20;
    q.getCell(1).font={name:'Tahoma',size:10,color:{argb:'FF595959'}};}blank(ws);}
const days=AL.rows.map(r=>r.d).filter(Boolean).sort();
const SPAN=days.length?dTh(days[0])+'–'+dTh(days[days.length-1])+' '+(+days[0].slice(0,4)+543):'';

/* ===== 1 สรุป ===== */
{const ws=wb.addWorksheet('1·สรุป',{views:[{state:'frozen',ySplit:6}]});
 ws.columns=[{width:16},{width:19},{width:12},{width:14},{width:14},{width:20},{width:34}];
 title(ws,'ออเดอร์ตัวกระจาย '+SLIPS.length+' ใบ — ครบหรือขาด/เกินกี่ลัง',
  'ข้อมูล '+SPAN+' · อ่านจากไฟล์ทั้งหมด · นับเฉพาะเลข GIN ที่แอดมินยืนยัน · จำนวนถัวเฉลี่ยกันได้ในกลุ่มสินค้าเดียวกัน');
 row(ws,['ใบออเดอร์','เลขที่ใบ','เป้า (ลัง)','เซลล์คีย์','คลังจัด','ผล','ต้องคีย์เพิ่ม'],{hd:1,al:AL_(7),wrap:1});
 SLIPS.forEach(s=>{const r=s.R;const aK={},aG={};
  r.order.forEach(g=>r.G[g].codes.forEach(c=>{aK[c]=r.G[g].k[c];aG[c]=r.G[g].gg[c];}));
  let res,need,f;
  if(!r.own.length){res='รวมอยู่ในกลุ่มที่ใช้ร่วมกัน';need='ดูแถวล่าง';f=C.band;}
  else{const Ls=[];r.own.forEach(g=>{const x=r.G[g];if(x.d<0)Ls.push(g+' '+gOne(x.codes,-x.d));});
    if(Ls.length){res='🔴 ขาด';need=Ls.join(' · ');f=C.bad;}
    else{res='🟠 เกิน — ไม่ต้องคีย์เพิ่ม';need='ไม่ต้อง';f=C.over;}}
  const mk=r.pool.length?'*':'';
  row(ws,[s.lbl,s.id,s.tot,sum(aK)+mk,sum(aG)+mk,res,need],
   {al:AL_(7),wrap:1,h:30,fill:[null,null,C.warn,null,null,f,f===C.bad?C.bad:null]});});
 POOLS.forEach(P=>{blank(ws);const f=P.d<0?C.bad:C.over;
  row(ws,[P.g,P.users.length+' ใบรวมกัน',Math.round(P.tp/(ps[P.codes[0]]||1)),sum(P.k),sum(P.gg),
    (P.d<0?'🔴 ขาด ':'🟠 เกิน ')+gOne(P.codes,Math.abs(P.d))+(P.d<0?'':' — ไม่ต้องคีย์เพิ่ม'),
    P.d<0?gOne(P.codes,-P.d):'ไม่ต้อง'],
   {b:1,al:AL_(7),wrap:1,h:30,fill:[C.band,C.band,C.warn,null,null,f,P.d<0?C.bad:null]});
  row(ws,['* '+P.users.map(n=>SLIPS.find(s=>s.n===n).lbl).join(' · ')+
    ' สั่ง '+P.g+' สูตรเดียวกันช่วงวันเดียวกัน ไฟล์คลังจัดไม่ได้บอกว่าของใบไหน จึงรวมเป้าทุกใบตัดสินครั้งเดียว'],
   {allfill:C.grey,h:24});ws.mergeCells('A'+ws.rowCount+':G'+ws.rowCount);});
 blank(ws);
 row(ws,['📋 ต้องคีย์เพิ่ม'],{hd:1,h:24});ws.mergeCells('A'+ws.rowCount+':G'+ws.rowCount);
 let any=0;
 SLIPS.forEach(s=>s.R.own.forEach(g=>{const x=s.R.G[g];if(x.d>=0)return;any=1;
  row(ws,[s.lbl,g,'','','',gOne(x.codes,-x.d),'คีย์สูตรไหนก็ได้ในกลุ่มนี้: '+x.codes.map(short).join(' / ')],
   {al:AL_(7),wrap:1,h:30,fill:[null,null,null,null,null,C.bad,null]});}));
 POOLS.forEach(P=>{if(P.d>=0)return;any=1;
  row(ws,[P.g,P.users.length+' ใบรวม','','','',gOne(P.codes,-P.d),
    'คีย์สูตรไหนก็ได้: '+P.codes.map(short).join(' / ')],
   {al:AL_(7),wrap:1,h:30,fill:[null,null,null,null,null,C.bad,null]});});
 if(!any)row(ws,['🟢 ครบทุกใบ ไม่มีอะไรต้องคีย์เพิ่ม','','','','','',''],{allfill:C.ok,b:1,h:24});
 /* คีย์แล้ว คลังยังไม่จัด */
 const pure=CUT.gNo.filter(o=>Object.keys(o.cs).every(c=>inS[c]));
 if(pure.length){const m={},ds={},ln={};
  pure.forEach(o=>{ds[o.d]=1;ln[o.ln]=1;o.rows.forEach(r=>{if(!inS[r.code])return;
    const v=pcsOf(r,'k');if(v!==null)m[r.code]=(m[r.code]||0)+v;});});
  blank(ws);
  row(ws,['⏳ คีย์แล้ว แต่คลังยังไม่จัด (ยังไม่นับเป็นออเดอร์)'],{hd:1,h:24});
  ws.mergeCells('A'+ws.rowCount+':G'+ws.rowCount);
  row(ws,[pure.length+' ใบ','วัน '+Object.keys(ds).sort().map(dTh).join(', ')+
    ' · สาย '+Object.keys(ln).sort().join(', '),'','','','','ถ้าคลังจัดไม่ได้ ต้องคีย์ใหม่วันหลัง'],
   {b:1,al:AL_(7),wrap:1,h:26,fill:[C.warn,C.warn,null,null,null,null,C.warn]});
  Object.keys(m).forEach(c=>row(ws,['',short(c),'','','',one(c,m[c]),''],
   {al:AL_(7),wrap:1,fill:[null,null,null,null,null,C.warn,null]}));}
 if(noPs.length||badUnit){blank(ws);
  row(ws,['⚠️ อ่านหน่วยไม่ได้ '+badUnit+' แถว'+(noPs.length?' · ไม่รู้ขนาดลัง '+noPs.length+' รหัส: '+noPs.join(', '):'')+
   ' — ไม่ได้เดาให้ แต่ไม่ได้นับรวมด้วย'],{allfill:C.warn,h:24});
  ws.mergeCells('A'+ws.rowCount+':G'+ws.rowCount);}
}

/* ===== 2 รายกลุ่มสินค้า ===== */
{const ws=wb.addWorksheet('2·สรุปรายกลุ่มสินค้า',{views:[{state:'frozen',ySplit:6}]});
 ws.columns=[{width:16},{width:20},{width:11},{width:14},{width:14},{width:22},{width:42}];
 title(ws,'สรุปรายกลุ่มสินค้า — แต่ละใบ แต่ละกลุ่ม จัดได้ครบไหม',
  'ในกลุ่มเดียวกัน (แบรนด์+ขนาดเท่ากัน) จำนวนถัวเฉลี่ยกันได้ ขาดสูตรหนึ่งเกินอีกสูตร = ครบ · ข้ามกลุ่มไม่ถัวกัน');
 row(ws,['ใบออเดอร์','กลุ่มสินค้า','เป้า (ลัง)','เซลล์คีย์','คลังจัด','ผล (ถัวเฉลี่ยแล้ว)',
   'สูตรในกลุ่ม (คีย์สูตรไหนก็ได้)'],{hd:1,al:AL_(7),wrap:1});
 SLIPS.forEach(s=>{const r=s.R;let first=1;
  r.own.forEach(g=>{const x=r.G[g],f=x.d<0?C.bad:(x.d>0?C.over:C.ok);
   row(ws,[first?s.lbl:'',g,Math.round(x.tp/x.ps),gOne(x.codes,x.kp),gOne(x.codes,x.gp),
     (x.d<0?'🔴 ขาด ':(x.d>0?'🟠 เกิน ':'🟢 ครบ'))+(x.d?gOne(x.codes,Math.abs(x.d)):''),
     x.codes.map(short).join(' / ')],
    {al:AL_(7),wrap:1,h:28,fill:[null,null,C.warn,null,null,f,null]});first=0;});
  r.pool.forEach(g=>{row(ws,[first?s.lbl:'',g,'('+Math.round(r.G[g].tp/(r.G[g].ps||1))+')','↓','↓',
    'รวมกับใบอื่น — ดูแถวล่างสุด',''],{al:AL_(7),wrap:1,h:26,allfill:C.band});first=0;});
  blank(ws);});
 POOLS.forEach(P=>{const f=P.d<0?C.bad:(P.d>0?C.over:C.ok);
  row(ws,[P.users.length+' ใบรวมกัน',P.g,Math.round(P.tp/(ps[P.codes[0]]||1)),
    gOne(P.codes,P.kp),gOne(P.codes,P.gp),
    (P.d<0?'🔴 ขาด ':(P.d>0?'🟠 เกิน ':'🟢 ครบ'))+(P.d?gOne(P.codes,Math.abs(P.d)):''),
    P.codes.map(short).join(' / ')],
   {b:1,al:AL_(7),wrap:1,h:30,fill:[C.band,C.band,C.warn,null,null,f,null]});
  row(ws,['เป้ารวม = '+P.users.map(n=>{const s=SLIPS.find(x=>x.n===n);
    return s.lbl+' '+P.codes.reduce((a,c)=>a+(s.tgt[c]||0),0)+' ลัง';}).join(' + ')],
   {allfill:C.grey,h:22});ws.mergeCells('A'+ws.rowCount+':G'+ws.rowCount);});
}

/* ===== 3 เฉพาะที่ไม่ตรง ===== */
{const ws=wb.addWorksheet('3·เฉพาะที่ไม่ตรง รายสาย',{views:[{state:'frozen',ySplit:6}]});
 ws.columns=[{width:17},{width:13},{width:9},{width:13},{width:26},{width:14},{width:14},{width:15},{width:11}];
 title(ws,'เฉพาะที่เซลล์คีย์ไม่ตรงกับคลังจัด — ขาดหรือเกินมาจากใคร',
  'แถวที่คีย์ตรงและครบไม่ขึ้นแสดง · ขาด = คีย์ไว้แต่คลังจัดออกไม่ครบ ต้องคีย์ใหม่วันหลัง · เกิน = คลังจัดออกมากกว่าที่คีย์');
 const POOLC={};POOLS.forEach(P=>P.codes.forEach(c=>POOLC[c]=P));
 const seenK={},FL=[];
 SLIPS.forEach(s=>Object.keys(s.day).forEach(k=>{const D=s.day[k];
   s.codes.forEach(c=>{const v=(D.g[c]||0)-(D.k[c]||0);if(!v)return;
     const key=D.d+'|'+D.ln+'|'+c;if(seenK[key])return;seenK[key]=1;
     FL.push({lbl:POOLC[c]?POOLC[c].g+' (รวม)':s.lbl,d:D.d,ln:D.ln,c:c,
       k:D.k[c]||0,g:D.g[c]||0,v:v,gin:Object.keys(D.gin).filter(x=>x).sort((a,b)=>a-b).join(',')});});}));
 FL.sort((a,b)=>a.d!==b.d?(a.d<b.d?-1:1):(a.ln<b.ln?-1:1));
 const byLn={};FL.forEach(x=>{const y=byLn[x.ln]=byLn[x.ln]||{sh:{},ov:{},n:0};
   if(x.v<0)y.sh[x.c]=(y.sh[x.c]||0)+-x.v;else y.ov[x.c]=(y.ov[x.c]||0)+x.v;y.n++;});
 const lns=Object.keys(byLn).sort();
 if(lns.length){row(ws,['สรุปว่ามาจากสายไหน'],{hd:1,h:24});ws.mergeCells('A'+ws.rowCount+':I'+ws.rowCount);
  row(ws,['สาย','จำนวนรายการ','','','','ขาดรวม','เกินรวม','',''],{hd:1,al:AL_(9),wrap:1});
  lns.forEach(ln=>{const x=byLn[ln],hs=Object.keys(x.sh).length,ho=Object.keys(x.ov).length;
   row(ws,[ln,x.n+' รายการ','','','',hs?sum(x.sh):'—',ho?sum(x.ov):'—','',''],
    {al:AL_(9),fill:[null,null,null,null,null,hs?C.bad:null,ho?C.over:null,null,null]});});
  blank(ws);}
 row(ws,['รายละเอียด'],{hd:1,h:24});ws.mergeCells('A'+ws.rowCount+':I'+ws.rowCount);
 row(ws,['ใบออเดอร์','วันที่คีย์','สาย','รหัสสินค้า','ชื่อสินค้า','เซลล์คีย์','คลังจัด','ต่าง','เลข GIN'],
  {hd:1,al:AL_(9),wrap:1});
 FL.forEach(x=>row(ws,[x.lbl,dow(x.d)+' '+dTh(x.d),x.ln,x.c,short(x.c),one(x.c,x.k),one(x.c,x.g),
   sgn(x.c,x.v),x.gin],
  {al:AL_(9),wrap:1,fill:[null,null,null,null,null,null,null,x.v<0?C.bad:C.over,null]}));
 if(!FL.length)row(ws,['🟢 ไม่มีรายการไหนที่คีย์ไม่ตรงกับคลังจัด','','','','','','','',''],
   {allfill:C.ok,b:1,h:24});
}

/* ===== 4 วิธีการดู ===== */
{const ws=wb.addWorksheet('4·วิธีการดู',{views:[{state:'frozen',ySplit:4}]});
 ws.columns=[{width:26},{width:92}];
 title(ws,'วิธีการดู','อ่านหน้านี้ครั้งเดียว');
 [['ชีท 1 สรุป','เปิดหน้านี้ก่อน — ทุกใบบรรทัดเดียว ครบ/ขาด/เกิน และต้องคีย์เพิ่มอะไรกี่ลัง'],
  ['ชีท 2 รายกลุ่มสินค้า','แต่ละใบ แต่ละกลุ่มสินค้า จัดได้ครบไหม ขาดหรือเกินกี่ลัง'],
  ['ชีท 3 ที่ไม่ตรง','เฉพาะรายการที่เซลล์คีย์ไม่ตรงกับคลังจัด — มาจากสายไหน วันไหน'],
  ['',''],
  ['🟢 ครบ','คลังจัดออกไปเท่ากับเป้า'],
  ['🔴 ขาด','คลังจัดออกไปน้อยกว่าเป้า — ต้องคีย์เพิ่มวันหลังให้ครบ'],
  ['🟠 เกิน','คลังจัดออกไปมากกว่าเป้า — ไม่ต้องคีย์เพิ่ม'],
  ['',''],
  ['ถัวเฉลี่ยกันได้','ในกลุ่มแบรนด์+ขนาดเดียวกัน ขาดสูตรหนึ่ง 10 ลัง เกินอีกสูตร 10 ลัง = ครบ เพราะลูกค้าเลือกสูตรไหนก็ได้ · ข้ามกลุ่มไม่ถัวกัน'],
  ['นับออเดอร์เมื่อไหร่','นับเมื่อคลังจัดของออกไปจริงเท่านั้น คีย์แล้วแต่คลังจัดไม่ครบ (ของไม่พอ / เสียหาย / ยกเลิก) ยังไม่นับ ต้องคีย์ใหม่วันหลัง'],
  ['เลข GIN','ใช้รายการเลข GIN รายวันที่แอดมินยืนยันเป็นตัวตัดสินว่าใบไหนเป็นรอบตัวกระจาย เลขอื่นไม่นับ'],
  ['หน่วย','ลัง + ชิ้น เสมอ · ตัวเลขที่รวมหลายสินค้าจะขึ้น "ลัง +เศษ" เพราะแต่ละรหัสลังละไม่เท่ากัน'],
  ['',''],
  ['ช่วงข้อมูล',SPAN],
  ['ไฟล์ที่ใช้','ใบจัดของ '+AF.length+' ไฟล์ · รายการสั่งซื้อ '+TF.length+' · รายงานยอดขาย '+SF.length]
 ].forEach(x=>{if(!x[0]&&!x[1]){blank(ws);return;}
  row(ws,x,{wrap:1,h:x[1].length>78?36:24,b:!x[1],fill:[C.band,null]});});
}

/* ---------- บันทึก ---------- */
const out=OUT||path.join(process.cwd(),'BD-distrib-report.xlsx');
const CS=m=>{let w=0;Object.keys(m).forEach(c=>{const p=ps[c]||0;if(p)w+=Math.floor(Math.round(m[c])/p);});return w;};
const totOf=l=>{const m={};l.forEach(o=>o.rows.forEach(r=>{if(!inS[r.code])return;
  const v=pcsOf(r,'g');if(v!==null)m[r.code]=(m[r.code]||0)+v;}));return CS(m);};
console.log('\nออเดอร์ตัวกระจายจริง '+KEEP.length+' ใบ · '+totOf(KEEP)+' ลัง');
console.log('ตัดออก: GIN อื่น '+CUT.gOther.length+' · บิลคละสินค้า '+CUT.mix.length+
  ' · GIN ถือสินค้าทั้งวัน '+CUT.wide.length+' · ยังไม่มี GIN '+CUT.gNo.length+
  ' · ยกเลิก '+CUT.cx.length+' ใบ');
SLIPS.forEach(s=>console.log('  '+s.lbl+' '+s.id+' เป้า '+s.tot+' ลัง · '+
  Object.keys(s.ord).length+' ใบ · '+s.R.st));
wb.xlsx.writeFile(out).then(()=>console.log('\n✅ '+out));
