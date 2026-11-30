#!/usr/bin/env node
/* ทดสอบเครื่องมือด้วยไฟล์ปลอมที่สร้างเอง — ไม่ต้องใช้ไฟล์จริง (repo นี้เป็น public)
 *   node tools/distrib/selftest.cjs      ต้องขึ้น ALL PASS
 * มีไว้กันเครื่องมือพังเงียบ ๆ เวลาแก้อะไรแล้วไม่รู้ตัว */
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process');
const L=require('./lib.cjs');const XLSX=L.XLSX;
const {PRODUCTS,TARGETS,GROUPS,ALLC}=require('./config.cjs');
let pass=0,fail=0;
const ok=(c,m)=>{if(c){pass++;}else{fail++;console.log('  ❌ '+m);}};

/* ---------- ① หน่วย ---------- */
ok(L.shrink('ซิตร้า 24X12X30มล',288)===12,'shrink 24X12X30 + 288 ควรได้ 12');
ok(L.shrink('คนอร์ P18X4X45ก',72)===4,'shrink 18X4 + 72 ควรได้ 4');
ok(L.shrink('ของมั่ว 7X5X1',288)===0,'shrink ที่คูณไม่ลงตัว ต้องได้ 0 ไม่ใช่เดา');
ok(L.pcs(2,0,3,12,0)===27,'2 ลัง 3 ชิ้น ที่ลังละ 12 = 27 ชิ้น');
ok(L.pcs(1,2,0,288,12)===312,'1 ลัง 2 แพ็ค ลังละ 288 แพ็คละ 12 = 312 ชิ้น');
ok(L.pcs(0,1,0,288,0)===null,'มีแพ็คแต่อ่านขนาดแพ็คไม่ได้ ต้องคืน null ไม่ใช่เดา');

/* ---------- ② รายการเลข GIN ---------- */
const G=L.readGinList('# คำอธิบาย\n19/11 - 51,55\n20/11 - 68-71\n21/11/2026 - 83\nมั่ว');
ok(Object.keys(G).length===7,'อ่าน GIN ได้ 7 เลข (ได้ '+Object.keys(G).length+')');
ok(G['51']==='2026-11-19'&&G['70']==='2026-11-20'&&G['83']==='2026-11-21','วันที่ของแต่ละเลขถูก');

/* ---------- ③ วันที่ ---------- */
ok(L.ymd('27-11-2026')==='2026-11-27','dd-mm-yyyy');
ok(L.ymd('2026-11-27')==='2026-11-27','yyyy-mm-dd');
ok(L.ymd('27/11/2569')==='2026-11-27','ปี พ.ศ. ต้องแปลงเป็น ค.ศ.');

/* ---------- ④ สร้างไฟล์ปลอม แล้วรันทั้งระบบ ---------- */
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'distrib-'));
const CODES=PRODUCTS[0].items.slice(0,2).map(i=>i.c);   /* 2 สูตรแรกของกลุ่มแรก */
ok(Object.keys(TARGETS).length===2,'config ต้องมีเป้า 2 กลุ่ม');
ok(Object.keys(TARGETS['ซิตร้า 320มล']).reduce((a,c)=>a+TARGETS['ซิตร้า 320มล'][c],0)===431,
   'เป้าซิตร้า 320มล รวมต้องได้ 431 ลัง');
ok(Object.keys(TARGETS['ซิตร้า 10มล']).reduce((a,c)=>a+TARGETS['ซิตร้า 10มล'][c],0)===50,
   'เป้าซิตร้า 10มล รวมต้องได้ 50 ลัง');
ok(L.lineTh('209611','CT_HPC_211')==='CT11','แปลงรหัสสายเป็น CT11');
ok(L.lineTh('209697','')==='KA97','209697 ต้องเป็น KA97');
const PK=12;
const AH=['Order Creation Date','PJP Code','PJP Name','GIN No.','Product Code','Product Description',
 'Pack Size','Order Number','Invoice No.','Outlet Code','Outlet Name',
 'Sale Order (CS)','Sale Order (SHR)','Sale Order (PC)','Free Order (CS)','Free Order (SHR)','Free Order (PC)',
 'Sale Allocated (CS)','Sale Allocated (SHR)','Sale Allocated (PC)',
 'Free Allocated (CS)','Free Allocated (SHR)','Free Allocated (PC)'];
const arow=(d,gin,code,no,sc,xc)=>[d,'209611','CT_HPC_211',gin,code,'สินค้าทดสอบ '+code,PK,no,'INV'+no,
 'SHOP1','ร้านทดสอบ',sc,0,0,0,0,0,xc,0,0,0,0,0];
const rows=[AH];
/* GIN 51 อยู่ในรายการแอดมิน · คีย์ 5 ลัง จัดได้ 4 ลัง -> ขาด 1 ลัง */
rows.push(arow('2026-11-19','51',CODES[0],'BDD0100000001',5,4));
rows.push(arow('2026-11-19','51',CODES[1],'BDD0100000002',3,3));
/* GIN 999 ไม่อยู่ในรายการแอดมิน -> ต้องถูกตัด */
rows.push(arow('2026-11-19','999',CODES[0],'BDD0100000003',100,100));
/* ไม่มี GIN -> คีย์แล้วคลังยังไม่จัด */
rows.push(arow('2026-11-20','',CODES[0],'BDD0100000004',2,0));
const wb=XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Export');
const fAl=path.join(dir,'Order_Allocation_ReportHistorical_test.xlsx');XLSX.writeFile(wb,fAl);

const wb2=XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb2,XLSX.utils.aoa_to_sheet([
 ['เลขที่เอกสาร','เวลาสั่งซื้อ','สถานะเอกสาร'],
 ['BDD0100000001','09:15','ปกติ'],['BDD0100000002','10:20','ปกติ']]),'DataExtract');
const fTx=path.join(dir,'Transaction_Inquiry_test.xlsx');XLSX.writeFile(wb2,fTx);

const wb3=XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb3,XLSX.utils.aoa_to_sheet([
 ['รหัสสินค้า (Product Code)','ประเภทเอกสาร (Document Type)','เลขที่ (Order Number)',
  'ขาย (Sale Quantity in Aggr(Pcs))','แถม (Free Quantity in Aggr.PC)'],
 [CODES[0],'Sales','BDD0100000001',48,0],
 [CODES[1],'Sales','BDD0100000002',36,0]]),'Export');
const fSa=path.join(dir,'Sales_Analysis_report_Invoice_Level_test.xlsx');XLSX.writeFile(wb3,fSa);

/* อ่านกลับ */
const A=L.mergeAlloc([fAl]);
ok(A.rows.length===4,'mergeAlloc ต้องเก็บแถวที่ไม่มี GIN ไว้ด้วย (ได้ '+A.rows.length+' จาก 4)');
ok(A.rows.filter(r=>!r.g).length===1,'ต้องมีแถวที่ไม่มี GIN เหลืออยู่ 1 แถว');
const T=L.readTxn(fTx);ok(Object.keys(T).length===2,'readTxn ได้ 2 ใบ');
const inS={};CODES.forEach(c=>inS[c]=1);
const B=L.readSales(fSa,inS);
ok(B['BDD0100000001|'+CODES[0]]===48,'readSales ใช้ช่อง (Pcs) ช่องเดียว = 48 ชิ้น');

/* รันทั้งระบบ */
const out=path.join(dir,'out.xlsx');
const r=cp.spawnSync(process.execPath,[path.join(__dirname,'report.cjs'),fAl,fTx,fSa,'-o',out],
 {encoding:'utf8'});
ok(r.status===0,'report.cjs รันผ่าน'+(r.status?'\n'+r.stderr:''));
ok(fs.existsSync(out),'สร้างไฟล์ Excel ออกมาได้');
if(fs.existsSync(out)){
  const o=XLSX.readFile(out);
  ok(o.SheetNames.length===3,'ได้ 3 ชีท (ได้ '+o.SheetNames.length+')');
  let txt='';o.SheetNames.forEach(n=>XLSX.utils.sheet_to_json(o.Sheets[n],{header:1,raw:false})
    .forEach(rr=>(rr||[]).forEach(v=>txt+=String(v==null?'':v)+'\n')));
  ok(!/\d+\.\d+\s*ลัง/.test(txt),'ห้ามมีเศษลังโผล่ที่ไหนเลย');
  ok(!/[−+]?0 ลัง \d/.test(txt),'ห้ามมี "0 ลัง N ชิ้น" — ต้องพิมพ์เป็นชิ้นอย่างเดียว');
  ok(/คลังยังไม่จัด/.test(txt),'ต้องโชว์บล็อก "คีย์แล้ว แต่คลังยังไม่จัด"');
  ok(/ขาด|ไม่ตรง|−/.test(txt),'ต้องรายงานส่วนที่ไม่ตรง (คีย์ 5 ลัง จัด 4 ลัง)');
  ok(/CT11/.test(txt),'สายต้องขึ้นเป็น CT11 ไม่ใช่ 209611');
}
fs.rmSync(dir,{recursive:true,force:true});
console.log((fail?'❌ FAIL ':'✅ ALL PASS ')+pass+' ผ่าน · '+fail+' ไม่ผ่าน');
process.exit(fail?1:0);
