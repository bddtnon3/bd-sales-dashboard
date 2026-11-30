#!/usr/bin/env node
/* ==========================================================================
 * รายงานออเดอร์พิเศษ "ตัวกระจาย" — ตั้งแต่วันแรกที่มีข้อมูล ถึงวันล่าสุดในไฟล์
 *
 *   node tools/distrib/report.cjs <ไฟล์...> [-o ที่เก็บผล.xlsx]
 *
 * โยนไฟล์เข้ามาเท่าไหร่ก็ได้ ไม่ต้องเรียงลำดับ ระบบแยกชนิดเอง:
 *   Order_Allocation_Report*.xlsx       ใบจัดของ (ใส่ได้หลายไฟล์ ระบบรวมให้)
 *   Transaction_Inquiry*.xlsx           รายการสั่งซื้อ (ใช้ตัดใบที่ยกเลิก)
 *   Sales_Analysis_report_Invoice*.xlsx รายงานยอดขาย (ออกบิลจริง)
 *
 * เป้า · กลุ่มสินค้า · เกณฑ์ อยู่ใน config.cjs · เลข GIN อยู่ใน gin-list.txt
 * ==========================================================================*/
const fs=require('fs'),path=require('path');
const L=require('./lib.cjs');
const CFG=require('./config.cjs');
const {PRODUCTS,TARGETS,RULES,GROUPS,ALLC,GRP,TH}=CFG;
const E=L.req('exceljs');

/* ---------- รับไฟล์ ---------- */
const args=process.argv.slice(2);let OUT='';const files=[];
for(let i=0;i<args.length;i++){if(args[i]==='-o'){OUT=args[++i];continue;}files.push(args[i]);}
if(!files.length){console.log('ใช้:  node tools/distrib/report.cjs <ไฟล์.xlsx ...> [-o ผลลัพธ์.xlsx]');
  process.exit(1);}
const kindOf=f=>{const b=path.basename(f);
  if(/Allocation/i.test(b))return 'alloc';
  if(/Transaction|DataExtract/i.test(b))return 'txn';
  if(/Sales.?Analysis/i.test(b))return 'sales';return '';};
const AF=[],TF=[],SF=[],UNK=[];
files.forEach(f=>{if(!fs.existsSync(f)){UNK.push(f+'  (ไม่พบไฟล์)');return;}
  const k=kindOf(f);if(k==='alloc')AF.push(f);else if(k==='txn')TF.push(f);
  else if(k==='sales')SF.push(f);else UNK.push(f+'  (แยกชนิดไม่ออกจากชื่อไฟล์)');});
if(!AF.length){console.error('❌ ต้องมีไฟล์ใบจัดของ (Order_Allocation_Report*.xlsx) อย่างน้อย 1 ไฟล์');
  process.exit(1);}
console.log('ใบจัดของ '+AF.length+' ไฟล์ · รายการสั่งซื้อ '+TF.length+' · รายงานยอดขาย '+SF.length);
UNK.forEach(u=>console.log('  ⚠️ ข้าม: '+u));

/* ---------- อ่านไฟล์ ---------- */
const inS={};ALLC.forEach(c=>inS[c]=1);
const AL=L.mergeAlloc(AF);
const GIN=L.readGinList(fs.readFileSync(path.join(__dirname,'gin-list.txt'),'utf8'));
console.log('เลข GIN ที่แอดมินยืนยัน '+Object.keys(GIN).length+' เลข');
const TX={};TF.forEach(f=>Object.assign(TX,L.readTxn(f)));
const BILL={};SF.forEach(f=>{const m=L.readSales(f,inS);
  Object.keys(m).forEach(k=>BILL[k]=(BILL[k]||0)+m[k]);});
const ps={},nm={};
AL.rows.forEach(r=>{if(inS[r.code]&&r.ps&&!ps[r.code]){ps[r.code]=r.ps;nm[r.code]=r.nm;}});
const noPs=ALLC.filter(c=>!ps[c]);

/* ---------- กรองให้เหลือเฉพาะรอบตัวกระจาย ---------- */
const pcsOf=(r,w)=>{const sr=L.shrink(r.nm,r.ps);
  const a=w==='k'?L.pcs(r.sc,r.ss,r.sp,r.ps,sr):L.pcs(r.xc,r.xs,r.xp,r.ps,sr);
  const b=w==='k'?L.pcs(r.fc,r.fs,r.fp,r.ps,sr):L.pcs(r.yc,r.ys,r.yp,r.ps,sr);
  return (a===null||b===null)?null:a+b;};
const O={},GW={};
AL.rows.forEach(r=>{const g=String(r.g||'');
  if(g)(GW[g]=GW[g]||{})[r.code]=1;
  const o=O[r.no]=O[r.no]||{no:r.no,d:r.d,g:g,ln:L.lineTh(r.pj,r.pn),cs:{},rows:[]};
  if(g&&!o.g)o.g=g;o.cs[r.code]=1;o.rows.push(r);});
const ginW={};Object.keys(GW).forEach(g=>ginW[g]=Object.keys(GW[g]).length);
/* วันสุดท้ายที่แอดมินยืนยันเลข GIN ไว้ — วันหลังจากนี้คือ "รอแอดมินยืนยัน" ไม่ใช่ "ไม่ใช่ของเรา" */
const LASTG=Object.keys(GIN).map(g=>GIN[g]).sort().pop()||'';
const CUT={gOther:[],gNo:[],wide:[],mix:[],cx:[]},KEEP=[],NEWDAY=[];
Object.keys(O).forEach(no=>{const o=O[no];
  if(!Object.keys(o.cs).some(c=>inS[c]))return;
  const pureBill=Object.keys(o.cs).every(c=>inS[c]);
  if(LASTG&&o.d>LASTG&&pureBill){NEWDAY.push(o);return;}
  if(!o.g){CUT.gNo.push(o);return;}
  if(!GIN[o.g]){CUT.gOther.push(o);return;}
  if(ginW[o.g]>=RULES.WIDE){CUT.wide.push(o);return;}
  const t=TX[no];
  if(RULES.CUT_CANCEL&&t&&/ยกเลิก|cancel/i.test(t.st)){CUT.cx.push(o);return;}
  if(RULES.PURE&&Object.keys(o.cs).some(c=>!inS[c])){CUT.mix.push(o);return;}
  KEEP.push(o);});

/* ---------- รวมยอดทั้งช่วง ต่อรหัสสินค้า ---------- */
const K={},G={},B={},DAY={};let badUnit=0;const days={},ords={};
KEEP.forEach(o=>{days[o.d]=1;ords[o.no]=1;
  o.rows.forEach(r=>{if(!inS[r.code])return;
    const k=pcsOf(r,'k'),g=pcsOf(r,'g');
    if(k===null||g===null){badUnit++;return;}
    K[r.code]=(K[r.code]||0)+k;G[r.code]=(G[r.code]||0)+g;
    const dk=o.d+'|'+o.ln,D=DAY[dk]=DAY[dk]||{d:o.d,ln:o.ln,k:{},g:{},o:{},gin:{}};
    D.k[r.code]=(D.k[r.code]||0)+k;D.g[r.code]=(D.g[r.code]||0)+g;D.o[o.no]=1;D.gin[o.g]=1;});
  ALLC.forEach(c=>{const b=BILL[o.no+'|'+c];if(b)B[c]=(B[c]||0)+b;});});
const DS=Object.keys(days).sort();

/* ---------- หน่วย: ลัง + ชิ้น เสมอ ห้ามเศษลัง ---------- */
const one=(c,v)=>{const p=ps[c]||0,n=Math.round(v||0);if(!p)return n+' ชิ้น';
  const w=Math.floor(n/p),r=n-w*p;return (!w&&r)?r+' ชิ้น':w+' ลัง'+(r?' '+r+' ชิ้น':'');};
/* จำนวนของทั้งกลุ่ม: รับเป็น "ชิ้นต่อรหัส" เสมอ
   ทุกรหัสในกลุ่มลังละเท่ากัน -> พิมพ์ ลัง+ชิ้น ได้เป๊ะ · ไม่เท่ากัน -> ลัง +เศษ */
const gSum=(codes,m)=>{const p=ps[codes[0]]||0;
  if(p&&codes.every(c=>(ps[c]||0)===p)){
    const n=codes.reduce((a,c)=>a+Math.round(m[c]||0),0),w=Math.floor(n/p),r=n-w*p;
    return (!w&&r)?r+' ชิ้น':w+' ลัง'+(r?' '+r+' ชิ้น':'');}
  const mm={};codes.forEach(c=>mm[c]=m[c]||0);return sumTxt(mm);};
const sumTxt=m=>{const ks=Object.keys(m).filter(c=>Math.round(m[c]||0));
  if(ks.length===1)return one(ks[0],m[ks[0]]);
  let w=0,r=0;ks.forEach(c=>{const p=ps[c]||0,n=Math.round(m[c]||0);
    if(!p){r=1;return;}w+=Math.floor(n/p);if(n-Math.floor(n/p)*p)r=1;});
  return (!w&&r)?'ไม่ถึง 1 ลัง (มีเศษ)':w+' ลัง'+(r?' +เศษ':'');};
const sgn=(c,v)=>(v>0?'+':v<0?'−':'')+one(c,Math.abs(v));

/* ---------- เขียน Excel ---------- */
const wb=new E.Workbook();
wb.calcProperties={fullCalcOnLoad:true};  /* ให้ Excel คิดสูตรใหม่ทันทีที่เปิด */
const C={hd:'FF1F4E79',hd2:'FF2E75B6',ok:'FFD6F0DA',bad:'FFFBD5D5',over:'FFFDE8CC',
  grey:'FFF2F2F2',band:'FFDEEAF6',warn:'FFFFF2CC',tgt:'FFFFFF00'};
const B1={top:{style:'thin',color:{argb:'FFBFBFBF'}},left:{style:'thin',color:{argb:'FFBFBFBF'}},
  bottom:{style:'thin',color:{argb:'FFBFBFBF'}},right:{style:'thin',color:{argb:'FFBFBFBF'}}};
const A=n=>{const a=['left'];for(let i=1;i<n;i++)a.push('center');return a;};
function row(ws,vals,o){o=o||{};const r=ws.addRow(vals);r.height=o.h||(o.hd?26:20);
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
const THM=['','ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const dTh=d=>{const p=String(d).split('-');return (+p[2])+' '+THM[+p[1]];};
const DOW=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
const dow=d=>{const p=String(d).split('-');
  return DOW[new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay()];};
const SPAN=DS.length?dTh(DS[0])+' – '+dTh(DS[DS.length-1])+' '+(+DS[0].slice(0,4)+543):'';
const short=c=>String(nm[c]||c).replace(/\s*FO\d*\s*/g,' ').replace(/\s+/g,' ').trim();

/* ====================== ชีท 1 · สรุป ====================== */
{const ws=wb.addWorksheet('1·สรุป',{views:[{state:'frozen',ySplit:6}]});
 ws.columns=[{width:20},{width:34},{width:8},{width:14},{width:15},{width:15},{width:22},{width:15},
   {width:10,hidden:true},{width:10,hidden:true}];
 title(ws,'ออเดอร์ตัวกระจาย — ยอดสะสมทั้งช่วง '+SPAN,
  'นับเฉพาะเลข GIN ที่แอดมินยืนยัน '+Object.keys(GIN).length+' เลข · '+
  Object.keys(ords).length+' ใบออเดอร์ · ทุกตัวเลขอ่านจากไฟล์ · จำนวนถัวเฉลี่ยกันได้ในกลุ่มเดียวกัน');

 /* ---- สูตร Excel: (เป้า ลัง × ลังละ) − คลังจัด(ชิ้น) -> ขาด/เกิน เป็น ลัง+ชิ้น ----
    ช่อง I/J ซ่อนไว้ เก็บจำนวน "ชิ้น" ไว้ให้สูตรใช้ เพราะช่องที่โชว์เป็นข้อความ
    พิมพ์เป้าในช่อง D แล้วช่อง G คิดให้เองทันที */
 const fRes=r=>{const d='(D'+r+'*C'+r+'-I'+r+')';
  const w='INT(ABS'+d+'/C'+r+')',q='MOD(ABS'+d+',C'+r+')';
  const t='IF('+w+'=0,'+q+'&" ชิ้น",'+w+'&" ลัง"&IF('+q+'=0,""," "&'+q+'&" ชิ้น"))';
  return 'IF(D'+r+'="","— ใส่เป้าในช่องซ้าย",IF('+d+'=0,"🟢 ครบ",IF('+d+'>0,"🔴 ขาด "&'+t+
    ',"🟠 เกิน "&'+t+')))';};
 const cellTxt=(c,t,g)=>{if(t===undefined||t===null||t==='')return '— ใส่เป้าในช่องซ้าย';
   const d=t*(ps[c]||0)-g;return d===0?'🟢 ครบ':(d>0?'🔴 ขาด '+one(c,d):'🟠 เกิน '+one(c,-d));};
 const gTxt=(cs,tp,gp)=>{const d=tp-gp;if(tp===0)return '— ใส่เป้าในช่องซ้าย';
   const M={};cs.forEach(x=>M[x]=0);M[cs[0]]=Math.abs(d);
   return d===0?'🟢 ครบ':(d>0?'🔴 ขาด '+gSum(cs,M):'🟠 เกิน '+gSum(cs,M));};
 const fillOf=t=>/ขาด/.test(t)?C.bad:(/เกิน/.test(t)?C.over:(/ครบ/.test(t)?C.ok:C.warn));

 function table(head,note,groups){
  row(ws,[head],{hd:1,h:26});ws.mergeCells('A'+ws.rowCount+':H'+ws.rowCount);
  if(note){row(ws,[note],{allfill:C.warn,h:22});ws.mergeCells('A'+ws.rowCount+':H'+ws.rowCount);}
  row(ws,['กลุ่มสินค้า','สูตร','ลังละ','➡ เป้า (ลัง)','📲 เซลล์คีย์','🚚 คลังจัด',
    'ผล — ขาด / เกิน','🧾 ออกบิลจริง','ชิ้นจัด','ชิ้นคีย์'],{hd:1,al:A(10),wrap:1});
  groups.forEach(p=>{
   const T=TARGETS[p.g]||{},cs=p.items.map(i=>i.c),pk=ps[cs[0]]||0;
   const rn=[];let gp=0,tp=0;
   p.items.forEach(it=>{const c=it.c,g=G[c]||0,k=K[c]||0,t=T[c];
    gp+=g;tp+=(t||0);
    const txt=cellTxt(c,t,g);
    row(ws,['',it.th+'  ('+short(c)+')',ps[c],(t===undefined?null:t),
      one(c,k),one(c,g),'',one(c,B[c]),Math.round(g),Math.round(k)],
     {al:A(10),wrap:1,fill:[null,null,null,C.tgt,null,null,fillOf(txt),null,null,null]});
    const r=ws.rowCount;rn.push(r);
    ws.getCell('G'+r).value={formula:fRes(r),result:txt};});
   const txt=gTxt(cs,tp*pk,gp);
   row(ws,[p.g,'รวมกลุ่ม — ถัวเฉลี่ยทุกสูตรแล้ว',pk,null,gSum(cs,K),gSum(cs,G),'',gSum(cs,B),null,null],
    {b:1,sz:11,h:26,al:A(10),
     fill:[C.band,C.grey,C.grey,C.tgt,C.grey,C.grey,fillOf(txt),C.grey,null,null]});
   const tr=ws.rowCount,f=rn[0],l=rn[rn.length-1];
   ws.getCell('D'+tr).value={formula:'SUM(D'+f+':D'+l+')',result:tp||null};
   ws.getCell('I'+tr).value={formula:'SUM(I'+f+':I'+l+')',result:Math.round(gp)};
   ws.getCell('J'+tr).value={formula:'SUM(J'+f+':J'+l+')',result:0};
   ws.getCell('G'+tr).value={formula:fRes(tr),result:txt};
   blank(ws);});
 }

 /* ===== ตารางที่ 1 — มีเป้าจริงแล้ว ===== */
 const g1=PRODUCTS.filter(p=>TARGETS[p.g]),g2=PRODUCTS.filter(p=>!TARGETS[p.g]);
 table('🎯 ตารางที่ 1 — เทียบกับเป้าจริง (ซิตร้า 320มล · ซิตร้า 10มล)',
  'เป้าในช่องเหลืองแก้ได้ · แก้แล้วช่อง "ผล" คิดให้ใหม่เองทันที',g1);
 ws.addRow([]).height=16;
 /* ===== ตารางที่ 2 — ยังไม่มีเป้า กรอกเองได้ ===== */
 table('📦 ตารางที่ 2 — กลุ่มที่เหลือ (ยังไม่มีเป้า)',
  '✏️ พิมพ์เป้าลงช่องเหลือง "เป้า (ลัง)" ได้เลย แล้วช่อง "ผล" จะบอกเองว่าขาดหรือเกินกี่ลังกี่ชิ้น',g2);

 /* สีตามคำในช่องผล — เผื่อพิมพ์เป้าใหม่แล้วสีเปลี่ยนตาม */
 const last=ws.rowCount;
 ws.addConditionalFormatting({ref:'G7:G'+last,rules:[
  {type:'containsText',operator:'containsText',text:'ขาด',priority:1,
   style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:C.bad}}}},
  {type:'containsText',operator:'containsText',text:'เกิน',priority:2,
   style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:C.over}}}},
  {type:'containsText',operator:'containsText',text:'ครบ',priority:3,
   style:{fill:{type:'pattern',pattern:'solid',bgColor:{argb:C.ok}}}}]});

 /* ---- คีย์แล้ว คลังยังไม่จัด ---- */
 const pure=CUT.gNo.filter(o=>Object.keys(o.cs).every(c=>inS[c]));
 if(pure.length){const m={},ds={},ln={};
  pure.forEach(o=>{ds[o.d]=1;ln[o.ln]=1;o.rows.forEach(r=>{if(!inS[r.code])return;
    const v=pcsOf(r,'k');if(v!==null)m[r.code]=(m[r.code]||0)+v;});});
  blank(ws);
  row(ws,['⏳ คีย์แล้ว แต่คลังยังไม่จัด (ยังไม่นับเป็นออเดอร์)'],{hd:1,h:24});
  ws.mergeCells('A'+ws.rowCount+':H'+ws.rowCount);
  row(ws,[pure.length+' ใบ','วัน '+Object.keys(ds).sort().map(dTh).join(', ')+
    ' · สาย '+Object.keys(ln).sort().join(', '),'','','','','','ถ้าคลังจัดไม่ได้ ต้องคีย์ใหม่'],
   {b:1,al:A(8),wrap:1,h:26,fill:[C.warn,C.warn,null,null,null,null,null,C.warn]});
  Object.keys(m).sort((a,b)=>ALLC.indexOf(a)-ALLC.indexOf(b)).forEach(c=>
   row(ws,['',(TH[c]||'')+'  ('+short(c)+')','','','','',one(c,m[c]),''],
    {al:A(8),wrap:1,fill:[null,null,null,null,null,null,C.warn,null]}));}
 /* ---- วันที่ยังไม่มีเลข GIN ยืนยัน ---- */
 if(NEWDAY.length){const m={},ds={},ln={};
  NEWDAY.forEach(o=>{ds[o.d]=1;ln[o.ln]=1;o.rows.forEach(r=>{if(!inS[r.code])return;
    const v=pcsOf(r,'k');if(v!==null)m[r.code]=(m[r.code]||0)+v;});});
  blank(ws);
  row(ws,['📅 วันใหม่ที่ยังไม่มีเลข GIN ยืนยันจากแอดมิน — ยังไม่นับเข้ายอด'],{hd:1,h:24});
  ws.mergeCells('A'+ws.rowCount+':H'+ws.rowCount);
  row(ws,[NEWDAY.length+' ใบ','วัน '+Object.keys(ds).sort().map(dTh).join(', ')+
    ' · สาย '+Object.keys(ln).sort().join(', '),'','','','','',
    'ส่งเลข GIN ของวันนี้มา แล้วจะนับเข้ายอดให้ทันที'],
   {b:1,al:A(8),wrap:1,h:26,fill:[C.band,C.band,null,null,null,null,null,C.band]});
  Object.keys(m).sort((a,b)=>ALLC.indexOf(a)-ALLC.indexOf(b)).forEach(c=>
   row(ws,['',(TH[c]||'')+'  ('+short(c)+')','','','','',one(c,m[c]),''],
    {al:A(8),wrap:1,fill:[null,null,null,null,null,null,C.band,null]}));}
 if(noPs.length||badUnit){blank(ws);
  row(ws,['⚠️ อ่านหน่วยไม่ได้ '+badUnit+' แถว'+
   (noPs.length?' · ไม่รู้ขนาดลัง '+noPs.length+' รหัส':'')+' — ไม่ได้เดาให้ และไม่ได้นับรวม'],
   {allfill:C.warn,h:24});ws.mergeCells('A'+ws.rowCount+':H'+ws.rowCount);}
}

/* ====================== ชีท 2 · เฉพาะที่ไม่ตรง ====================== */
{const ws=wb.addWorksheet('2·เฉพาะที่ไม่ตรง รายสาย',{views:[{state:'frozen',ySplit:6}]});
 ws.columns=[{width:13},{width:9},{width:13},{width:30},{width:14},{width:14},{width:14},{width:13}];
 title(ws,'เฉพาะที่เซลล์คีย์ไม่ตรงกับคลังจัด — มาจากสายไหน',
  'แถวที่คีย์ตรงและครบไม่ขึ้นแสดง · ขาด = คีย์ไว้แต่คลังจัดออกไม่ครบ ต้องคีย์ใหม่วันหลัง');
 const FL=[];
 Object.keys(DAY).forEach(k=>{const D=DAY[k];
  ALLC.forEach(c=>{const v=(D.g[c]||0)-(D.k[c]||0);if(!v)return;
   FL.push({d:D.d,ln:D.ln,c:c,k:D.k[c]||0,g:D.g[c]||0,v:v,
     gin:Object.keys(D.gin).filter(x=>x).sort((a,b)=>a-b).join(',')});});});
 FL.sort((a,b)=>a.d!==b.d?(a.d<b.d?-1:1):(a.ln<b.ln?-1:1));
 const byLn={};FL.forEach(x=>{const y=byLn[x.ln]=byLn[x.ln]||{sh:{},ov:{},n:0};
  if(x.v<0)y.sh[x.c]=(y.sh[x.c]||0)+-x.v;else y.ov[x.c]=(y.ov[x.c]||0)+x.v;y.n++;});
 const lns=Object.keys(byLn).sort();
 if(lns.length){row(ws,['สรุปว่ามาจากสายไหน'],{hd:1,h:24});
  ws.mergeCells('A'+ws.rowCount+':H'+ws.rowCount);
  row(ws,['สาย','รายการ','','','','ขาดรวม','เกินรวม',''],{hd:1,al:A(8),wrap:1});
  lns.forEach(ln=>{const x=byLn[ln],hs=Object.keys(x.sh).length,ho=Object.keys(x.ov).length;
   row(ws,[ln,x.n+' รายการ','','','',hs?sumTxt(x.sh):'—',ho?sumTxt(x.ov):'—',''],
    {al:A(8),fill:[null,null,null,null,null,hs?C.bad:null,ho?C.over:null,null]});});
  blank(ws);}
 row(ws,['รายละเอียด'],{hd:1,h:24});ws.mergeCells('A'+ws.rowCount+':H'+ws.rowCount);
 row(ws,['วันที่คีย์','สาย','รหัสสินค้า','ชื่อสินค้า','📲 เซลล์คีย์','🚚 คลังจัด','ต่าง','เลข GIN'],
  {hd:1,al:A(8),wrap:1});
 FL.forEach(x=>row(ws,[dow(x.d)+' '+dTh(x.d),x.ln,x.c,(TH[x.c]||'')+' · '+short(x.c),
   one(x.c,x.k),one(x.c,x.g),sgn(x.c,x.v),x.gin],
  {al:A(8),wrap:1,fill:[null,null,null,null,null,null,x.v<0?C.bad:C.over,null]}));
 if(!FL.length)row(ws,['🟢 ไม่มีรายการไหนที่คีย์ไม่ตรงกับคลังจัด','','','','','','',''],
   {allfill:C.ok,b:1,h:24});
}

/* ====================== ชีท 3 · วิธีการดู ====================== */
{const ws=wb.addWorksheet('3·วิธีการดู',{views:[{state:'frozen',ySplit:4}]});
 ws.columns=[{width:26},{width:92}];
 title(ws,'วิธีการดู','อ่านหน้านี้ครั้งเดียว');
 [['ชีท 1 · ตารางที่ 1','ซิตร้า 320มล และ ซิตร้า 10มล — มีเป้าจริงแล้ว ช่อง "ผล" บอกว่ายังขาดอีกเท่าไหร่'],
  ['ชีท 1 · ตารางที่ 2','กลุ่มที่เหลือ — ยังไม่มีเป้า'],
  ['✏️ ช่องเหลือง "เป้า (ลัง)"','พิมพ์ตัวเลขลงไปได้เลย ช่อง "ผล" จะคิดให้เองทันทีว่าขาดหรือเกินกี่ลังกี่ชิ้น และสีจะเปลี่ยนตาม (แดง=ขาด · ส้ม=เกิน · เขียว=ครบ) · แถวรวมกลุ่มบวกให้เองจากแถวรายสูตร'],
  ['ชีท 2 ที่ไม่ตรง','เฉพาะรายการที่เซลล์คีย์ไม่ตรงกับคลังจัด — มาจากสายไหน วันไหน'],
  ['',''],
  ['ช่วงข้อมูล',SPAN+' · ยอดเป็นยอดสะสมทั้งช่วง ไม่ได้แยกตามใบออเดอร์'],
  ['ยังขาดอีก','เป้า − คลังจัดออกจริง (ไม่ใช่ เป้า − เซลล์คีย์) เพราะออเดอร์นับเมื่อคลังจัดของออกไปจริงเท่านั้น'],
  ['ถัวเฉลี่ยกันได้','ในกลุ่มเดียวกัน คีย์สูตรไหนก็ได้ ขาดสูตรหนึ่งเกินอีกสูตร = ครบ · ข้ามกลุ่มไม่ถัวกัน · แถวรายสูตรมีไว้ให้เห็นว่าสูตรไหนยังห่างเป้ามากสุด'],
  ['เลข GIN','ใช้รายการเลข GIN รายวันที่แอดมินยืนยันเป็นตัวตัดสินว่าใบไหนเป็นรอบตัวกระจาย เลขอื่นไม่นับ'],
  ['ออกบิลจริง','ยอดจากรายงานยอดขาย จับคู่ด้วยเลขออเดอร์ชุดเดียวกับใบจัดของ ไม่ใช่ยอดขายรวมทั้งเดือน'],
  ['หน่วย','ลัง + ชิ้น เสมอ · ตัวเลขที่รวมหลายสินค้าจะขึ้น "ลัง +เศษ" เพราะแต่ละรหัสลังละไม่เท่ากัน'],
  ['',''],
  ['ไฟล์ที่ใช้','ใบจัดของ '+AF.length+' ไฟล์ · รายการสั่งซื้อ '+TF.length+' · รายงานยอดขาย '+SF.length]
 ].forEach(x=>{if(!x[0]&&!x[1]){blank(ws);return;}
  row(ws,x,{wrap:1,h:x[1].length>78?40:24,b:!x[1],fill:[C.band,null]});});
}

/* ---------- บันทึก ---------- */
const out=OUT||path.join(process.cwd(),'BD-distrib-report.xlsx');
console.log('\nช่วง '+SPAN+' · ออเดอร์ตัวกระจาย '+KEEP.length+' ใบ');
if(NEWDAY.length)console.log('📅 วันใหม่ที่ยังไม่มี GIN ยืนยัน: '+NEWDAY.length+' ใบ (หลัง '+LASTG+')');
console.log('ตัดออก: GIN อื่น '+CUT.gOther.length+' · ยังไม่มี GIN '+CUT.gNo.length+
  ' · GIN ถือสินค้าทั้งวัน '+CUT.wide.length+' · บิลคละสินค้า '+CUT.mix.length+
  ' · ยกเลิก '+CUT.cx.length+' ใบ');
PRODUCTS.forEach(p=>{const cs=p.items.map(i=>i.c),pk=ps[cs[0]]||1;
  const kp=cs.reduce((a,c)=>a+(K[c]||0),0),gp=cs.reduce((a,c)=>a+(G[c]||0),0);
  const T=TARGETS[p.g];
  const tp=T?cs.reduce((a,c)=>a+(T[c]||0)*(ps[c]||0),0):0;
  console.log('  '+p.g.padEnd(16)+' คีย์ '+(Math.round(kp/pk*10)/10+'').padStart(7)+' ลัง · จัด '+
    (Math.round(gp/pk*10)/10+'').padStart(7)+' ลัง'+
    (T?'  · เป้า '+Math.round(tp/pk)+' ลัง · ขาด '+(Math.max(0,Math.round((tp-gp)/pk*10)/10))+' ลัง':''));});
wb.xlsx.writeFile(out).then(()=>console.log('\n✅ '+out));
