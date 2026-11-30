/* ==========================================================================
 * ตัวอ่านไฟล์ 3 ชนิด สำหรับรายงานออเดอร์ตัวกระจาย
 *   1. ใบจัดของ   Order_Allocation_Report*.xlsx   (ทั้ง Historical และ Real Time)
 *   2. รายการสั่งซื้อ Transaction_Inquiry*.xlsx / DataExtract*.xlsx
 *   3. รายงานยอดขาย Sales_Analysis_report_Invoice_Level*.xlsx
 *
 * 🔑 ชื่อคอลัมน์ "ลอกมาจาก dashboard_template.html ตรง ๆ" (AL_H / AL_O)
 *    เพื่อให้เครื่องมือนี้กับเว็บอ่านไฟล์ด้วยกฎเดียวกัน ไม่มีสองคัมภีร์
 * 🔑 หาคอลัมน์ด้วย "ข้อความหัวตารางทั้งช่อง" ไม่ใช่ตำแหน่ง และไม่ใช่ substring
 *    (dcode สะกดหัวตารางไม่เหมือนกันสองไฟล์: Product Code vs Product code
 *     จึงไม่สนตัวพิมพ์ใหญ่เล็ก แต่สนที่เหลือทุกตัว)
 * 🔑 หัวตารางที่ "ต้องมี" แล้วหาย = throw ทิ้ง ไม่เก็บอะไรเลย ดีกว่าเขียนศูนย์ทับของดี
 * ==========================================================================*/
const path=require('path');
function req(n){
  try{return require(n);}catch(e){
    try{return require(path.join(__dirname,'..','..','node_modules',n));}catch(e2){
      throw new Error('ไม่พบโมดูล '+n+' — รัน:  npm i --no-save xlsx exceljs');}}
}
const XLSX=req('xlsx');

const hdrNorm=x=>String(x==null?'':x).replace(/[ \s]+/g,' ').trim().toLowerCase();
function hdrIx(H,name){const t=hdrNorm(name);
  for(let i=0;i<H.length;i++)if(hdrNorm(H[i])===t)return i;return -1;}
function need(H,map,what){
  const c={},miss=[];
  Object.keys(map).forEach(k=>{const i=hdrIx(H,map[k]);if(i<0)miss.push(map[k]);c[k]=i;});
  if(miss.length)throw new Error(what+': ไม่พบหัวตาราง '+miss.join(' / ')+
    '\n   หัวตารางที่เจอในไฟล์: '+H.slice(0,40).map(x=>String(x)).join(' | '));
  return c;
}
function opt(H,map){const c={};Object.keys(map).forEach(k=>c[k]=hdrIx(H,map[k]));return c;}
const N=v=>{const x=parseFloat(String(v==null?'':v).replace(/,/g,''));return isFinite(x)?x:0;};
const S=v=>String(v==null?'':v).trim();

/* วันที่: รับได้ทั้ง serial ของ Excel, dd-mm-yyyy, dd/mm/yyyy และ yyyy-mm-dd */
function ymd(v){
  if(v==null||v==='')return '';
  if(typeof v==='number'&&v>20000&&v<80000){
    const d=new Date(Date.UTC(1899,11,30+Math.floor(v)));
    return d.toISOString().slice(0,10);}
  const s=String(v).trim();
  let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[1]+'-'+m[2]+'-'+m[3];
  m=s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);
  if(m){let y=+m[3];if(y>2400)y-=543;                /* เผื่อไฟล์ให้ปี พ.ศ. */
    return y+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);}
  return s.slice(0,10);
}

/* ---- ขนาดแพ็ค (SHR) ------------------------------------------------------
   ไฟล์ให้ Pack Size (ชิ้นต่อลัง) แต่ไม่ได้ให้ว่า 1 แพ็คกี่ชิ้น และ 51.5% ของแถว
   ใช้หน่วยแพ็ค จึงต้องอ่านจากชื่อสินค้า และ **รับเฉพาะคู่ที่คูณกันได้ Pack Size เป๊ะ**
   เช่น 24X12X30มล + Pack 288 -> 12 · 6X6X160 กรัม + Pack 36 -> 6
   วัดกับไฟล์จริง: แถวที่ใช้หน่วยแพ็ค 5,369 แถว อ่านออกครบ 100% */
function shrink(nm,pk){
  const p=+pk||0;if(!p)return 0;
  const ns=String(nm||'').toUpperCase().replace(/[Xx×]/g,'X');
  const m=ns.match(/(\d+)\s*X\s*(\d+)\s*X\s*\d+/);
  if(m){const a=+m[1],b=+m[2];if(a*b===p)return b;if(b*a===p)return a;}
  const m2=ns.match(/(\d+)\s*X\s*(\d+)(?!\s*X)/);
  if(m2){const a=+m2[1],b=+m2[2];if(a*b===p)return b;}
  return 0;
}
/* ลัง/แพ็ค/ชิ้น -> ชิ้น · แปลงไม่ได้คืน null ให้ผู้เรียก "นับและรายงาน" ห้ามเดาเป็น 1 */
function pcs(cs,sh,pc,pk,shr){
  const p=+pk||0,c=N(cs),s=N(sh),q=N(pc);
  if(!p)return null;
  if(s&&!shr)return null;
  return c*p+s*(shr||0)+q;
}

/* ชื่อสายจากรหัส PJP — KA97 ถูกเก็บเป็น 2096_97 ทั้งระบบ จึงต้องแปลงเสมอ */
const LINES={'11':'CT11','12':'CT12','13':'CT13','14':'CT14','15':'CT15','16':'CT16',
 '17':'CT17','19':'CT19','22':'CT22','97':'KA97','98':'KA98','99':'KA99'};
function lineTh(pj,pn){
  const a=String(pj||'').match(/(\d{2})\s*$/);
  if(a&&LINES[a[1]])return LINES[a[1]];
  const b=String(pn||'').match(/(\d{2})\s*$/);
  if(b&&LINES[b[1]])return LINES[b[1]];
  return String(pj||pn||'').trim();
}

/* ===================== ① ใบจัดของ ===================== */
const AL_H={d:'Order Creation Date',pj:'PJP Code',pn:'PJP Name',gin:'GIN No.',
  code:'Product Code',nm:'Product Description',pk:'Pack Size',no:'Order Number',inv:'Invoice No.',
  sc:'Sale Order (CS)',ss:'Sale Order (SHR)',sp:'Sale Order (PC)',
  fc:'Free Order (CS)',fs:'Free Order (SHR)',fp:'Free Order (PC)',
  xc:'Sale Allocated (CS)',xs:'Sale Allocated (SHR)',xp:'Sale Allocated (PC)',
  yc:'Free Allocated (CS)',ys:'Free Allocated (SHR)',yp:'Free Allocated (PC)'};
const AL_O={out:'Outlet Code',on:'Outlet Name',os:'Order Status'};
function readAlloc(file){
  const wb=XLSX.readFile(file);
  const sh=wb.Sheets[wb.SheetNames.indexOf('Export')>=0?'Export':wb.SheetNames[0]];
  const R=XLSX.utils.sheet_to_json(sh,{header:1,raw:true});
  if(!R.length)throw new Error('ใบจัดของ: ไฟล์ว่าง '+file);
  const H=R[0],c=need(H,AL_H,'ใบจัดของ'),o=opt(H,AL_O);
  const out=[];
  for(let i=1;i<R.length;i++){const r=R[i];if(!r)continue;
    const code=S(r[c.code]);if(!code)continue;
    out.push({d:ymd(r[c.d]),pj:S(r[c.pj]),pn:S(r[c.pn]),g:S(r[c.gin]),
      code:code,nm:S(r[c.nm]),ps:N(r[c.pk]),no:S(r[c.no]).toUpperCase(),inv:S(r[c.inv]),
      oc:o.out>=0?S(r[o.out]):'',on:o.on>=0?S(r[o.on]):'',os:o.os>=0?S(r[o.os]):'',
      sc:N(r[c.sc]),ss:N(r[c.ss]),sp:N(r[c.sp]),fc:N(r[c.fc]),fs:N(r[c.fs]),fp:N(r[c.fp]),
      xc:N(r[c.xc]),xs:N(r[c.xs]),xp:N(r[c.xp]),yc:N(r[c.yc]),ys:N(r[c.ys]),yp:N(r[c.yp])});}
  return out;
}
/* รวมหลายไฟล์:
   · ในหนึ่งเลข GIN -> **ฝั่งที่ครอบวันมากกว่าชนะ** ไม่ใช่ไฟล์ใหม่ชนะ
     (GIN หนึ่งคร่อมหลายวัน ไฟล์ที่กรองมาวันเดียวถือไม่ครบ)
   · แถวที่ **ยังไม่มีเลข GIN** = เซลล์คีย์แล้วคลังยังไม่จัด -> ต้องเก็บไว้ ไม่ใช่ทิ้ง
     (เคยทิ้ง ทำให้ "คลังยังไม่จัด" ไม่เคยขึ้นรายงานเลย — เจอ 30 พ.ย. 69) */
function mergeAlloc(files){
  const byFile=files.map(f=>({f:f,rows:readAlloc(f)}));
  const stat={};
  byFile.forEach(F=>{const m={};
    F.rows.forEach(r=>{if(!r.g)return;(m[r.g]=m[r.g]||{days:{},n:0}).days[r.d]=1;m[r.g].n++;});
    Object.keys(m).forEach(g=>{const cand={f:F.f,days:Object.keys(m[g].days).length,n:m[g].n};
      const cur=stat[g];
      if(!cur||cand.days>cur.days||(cand.days===cur.days&&cand.n>cur.n))stat[g]=cand;});});
  const out=[];
  byFile.forEach(F=>F.rows.forEach(r=>{if(r.g&&stat[r.g]&&stat[r.g].f===F.f)out.push(r);}));
  const hasG={};out.forEach(r=>hasG[r.no]=1);
  const seen={};
  byFile.forEach(F=>F.rows.forEach(r=>{if(r.g||hasG[r.no])return;
    const k=r.no+'|'+r.code;if(seen[k])return;seen[k]=1;out.push(r);}));
  return {rows:out,pick:stat,files:files.length};
}

/* ===================== ② รายการสั่งซื้อ ===================== */
function readTxn(file){
  const wb=XLSX.readFile(file);
  const sh=wb.Sheets[wb.SheetNames.indexOf('DataExtract')>=0?'DataExtract':wb.SheetNames[0]];
  const R=XLSX.utils.sheet_to_json(sh,{header:1,raw:true});
  if(!R.length)throw new Error('รายการสั่งซื้อ: ไฟล์ว่าง '+file);
  const H=R[0],c=need(H,{no:'เลขที่เอกสาร'},'รายการสั่งซื้อ');
  const o=opt(H,{tm:'เวลาสั่งซื้อ',st:'สถานะเอกสาร'});
  const m={};
  for(let i=1;i<R.length;i++){const r=R[i];if(!r)continue;const no=S(r[c.no]).toUpperCase();
    if(!no)continue;
    m[no]={tm:o.tm>=0?S(r[o.tm]).slice(0,5):'',st:o.st>=0?S(r[o.st]):''};}
  return m;
}

/* ===================== ③ รายงานยอดขาย ===================== */
/* ⚠️ ช่อง (CS) x Pack Size **เท่ากับ** ช่อง (Pcs) เป๊ะ 12,322/12,322 แถว (100%)
      สองช่องนี้คือจำนวนเดียวกันคนละหน่วย — บวกกันคือนับซ้ำสองเท่า
      ใช้ช่อง (Pcs) ช่องเดียว แล้วจับคู่ด้วย "เลขออเดอร์" ชุดเดียวกับใบจัดของ */
function readSales(file,codeSet){
  const wb=XLSX.readFile(file);
  const sh=wb.Sheets[wb.SheetNames.indexOf('Export')>=0?'Export':wb.SheetNames[0]];
  const R=XLSX.utils.sheet_to_json(sh,{header:1,raw:true});
  if(!R.length)throw new Error('รายงานยอดขาย: ไฟล์ว่าง '+file);
  const H=R[0].map(h=>hdrNorm(h));
  /* หัวตารางภาษาไทยยาว ลงท้ายด้วยชื่ออังกฤษในวงเล็บ — จับที่ "ท้ายช่อง" */
  const end=lbl=>{const t=hdrNorm('('+lbl+')');
    for(let j=0;j<H.length;j++)if(H[j].length>=t.length&&H[j].slice(-t.length)===t)return j;return -1;};
  const c={code:end('Product Code'),pc:end('Sale Quantity in Aggr(Pcs)'),
    fpc:end('Free Quantity in Aggr.PC'),no:end('Order Number'),dt:end('Document Type')};
  const miss=['code','pc','no'].filter(k=>c[k]<0);
  if(miss.length)throw new Error('รายงานยอดขาย: ไม่พบหัวตาราง '+miss.join('/'));
  const m={};
  for(let i=1;i<R.length;i++){const r=R[i];if(!r)continue;
    const code=S(r[c.code]);if(!code||(codeSet&&!codeSet[code]))continue;
    if(c.dt>=0&&!/sales/i.test(S(r[c.dt])))continue;
    const no=S(r[c.no]).toUpperCase();if(!no)continue;
    const v=N(r[c.pc])+(c.fpc>=0?N(r[c.fpc]):0);
    if(v)m[no+'|'+code]=(m[no+'|'+code]||0)+v;}
  return m;
}

/* ===================== รายการเลข GIN ของแอดมิน ===================== */
function readGinList(txt){
  const out={};
  String(txt).split(/\r?\n/).forEach(line=>{
    const s=line.replace(/#.*$/,'').trim();if(!s)return;
    const m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\s*[-–:]\s*(.+)$/);
    if(!m)return;
    let y=m[3]?+m[3]:2026;if(y<100)y+=2500;if(y>2400)y-=543;
    const d=y+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);
    m[4].split(/[,\s]+/).forEach(tok=>{
      const rg=tok.match(/^(\d+)\s*-\s*(\d+)$/);
      if(rg){for(let g=+rg[1];g<=+rg[2];g++)out[String(g)]=d;return;}
      if(/^\d+$/.test(tok))out[tok]=d;});});
  return out;
}

module.exports={XLSX,req,hdrNorm,hdrIx,ymd,shrink,pcs,lineTh,LINES,
  readAlloc,mergeAlloc,readTxn,readSales,readGinList,AL_H};
