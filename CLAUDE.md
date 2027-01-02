# BD Sales Dashboard — กฎหลัก (ฉบับย่อ)

> ฉบับเต็มย้ายไปที่ `docs/CLAUDE-FULL.md` (ไม่ได้ลบอะไร) — ไฟล์ใหญ่มาก **ห้าม cat / Read ทั้งไฟล์**
> ค้นแบบนี้: `grep -n '<คำค้น>' docs/CLAUDE-FULL.md | head` แล้ว `sed -n 'A,Bp'` เฉพาะช่วงที่ต้องใช้
> งานค้าง/บริบทล่าสุด: ดู `HANDOFF.md` และ `START-HERE.md`

## การทำงาน
- ตอบเป็นภาษาไทยเสมอ
- แชท "Choice x BD" สั่งงานได้ทั้ง repo นี้และ `ChoiceMart-th/choiceordersystem` (ฝั่ง Choice) จากที่เดียว
- deploy = push `main` + push branch งานด้วย; ห้าม force-push
- ถ้า push ถูกปฏิเสธ: `git fetch origin <branch> && git merge --no-edit FETCH_HEAD` แล้ว push ใหม่
- ถามก่อนเปลี่ยนสิ่งที่ไม่ได้ถูกสั่ง; ข้อความบน UI ห้ามเล่ากลไกภายใน; ห้ามเพิ่มปุ่มเกินจำเป็น
- output ของคำสั่งให้สั้น (head/tail/cut) — context เต็มง่าย

## ข้อมูลห้ามหาย (สำคัญที่สุด)
- ระวังอย่าแก้ไขข้อมูลจนข้อมูลหาย: ห้ามเขียนทับ/ลบข้อมูลเก่า ใช้ tombstone แทนการลบจริง
- ห้ามบันทึกสิ่งที่โหลดไม่สำเร็จ; ไม่แน่ใจ → ถามก่อน
- **ก่อน push ทุกครั้ง: `node test/merge-safety.test.mjs` ต้องผ่าน**

## Build
- แก้ `dashboard_template.html` / `src/*.html` แล้วรัน `node build.cjs` (ต้องขึ้น OK)
- commit ไฟล์ต้นทางพร้อม `public/*` ที่ build แล้วเสมอ

## repo นี้เป็น PUBLIC
- ห้าม commit รหัส/ชื่อ/ราคา/ต้นทุนสินค้าจริง หรือข้อมูลลูกค้า — ไฟล์จริงเก็บนอก repo เท่านั้น
- ห้ามพิมพ์ secret/token/ค่า env; ห้ามใช้รหัสสำรองล็อกอิน production; ห้ามอัปไฟล์ขึ้น production แทนเจ้าของ
- base URL ของ Choice อยู่ใน env `PARTNER_BASE_CHOICE` เท่านั้น
- ข้อมูลส่วนตัวลูกค้าปลายทางห้ามข้ามบริษัท
- เซิร์ฟเวอร์ห้ามดึงข้อมูลจาก Shopee/TikTok เอง (ส่งได้แค่ลิงก์รูปให้เบราว์เซอร์)

## ลูกค้าเห็นหัวเสือได้ แต่ห้ามเห็น BUM
- `public/pricelist.html` fetch ได้ครั้งเดียวคือ `/api/pricelist`
- `api/pricelist.js` list เฉพาะ `PRICEHS_PREFIX` — ห้ามเพิ่ม BUM, main snapshot หรือพารามิเตอร์ `kind`
- ห้าม list blob ด้วย prefix `bd-` เปล่าๆ; prefix ใหม่ต้องไม่ชนของเดิม

## โค้ด
- `match.cjs` ต้องเหมือนกันทุกไบต์ทั้งสอง repo (เทียบ md5)
- จำนวนแสดงเป็น ลัง/ชิ้น; **ไม่รู้ ≠ 0**; `/v1` เพิ่ม field ได้อย่างเดียว
- CSS: ⛔ ห้ามเขียน `font: <ขนาด>/<ระยะบรรทัด> inherit` (ผิดไวยากรณ์ เบราว์เซอร์ทิ้งทั้งบรรทัดเงียบ ๆ)
  แยกเป็น font-size / line-height / font-family เสมอ · ช่องที่พิมพ์ได้ ≥ 16px (ต่ำกว่านั้นไอโฟนซูมทั้งหน้า)
- ต้นทุน/เงิน: เจ้าของเห็นเท่านั้น; fixture ในเทสสร้างวันที่จากวันนี้
- AI ตอบแชท: `lib/aichat-core.js` เป็นไฟล์สร้างจากโค้ดฝั่ง Choice ⛔ ห้ามแก้มือ (หัวไฟล์มี md5 · เทสตรวจ)
  `lib/aichat-bd.js` สูตรราคาคัดลอกจาก `src/pricelist.html` คำต่อคำ — แก้สูตรหน้าลูกค้าเมื่อไหร่ต้องคัดลอกมาด้วย
  `api/aichat.js` เจ้าของคนเดียว · อ่านแค่ราคาหัวเสือ + สต็อกที่เตรียมให้คู่ค้า (`rows`) + สต็อก Choice
  ⛔ ห้ามอ่าน BUM / `display_rows` / ก้อน `bd-data-*` · เทส `test/aichat.test.mjs` + `test/browser/aichat.test.cjs`

## คำที่มีสองฝั่ง
- stock / promo / sales มีทั้งฝั่ง Choice และฝั่งบีดี ความหมายคนละทาง — พูดถึงเมื่อไหร่ต้องระบุฝั่งทุกครั้ง

## สารบัญฉบับเต็ม (docs/CLAUDE-FULL.md — เลขบรรทัด)
- 5:## What this is
- 30:## The user
- 34:## 🧰 Analysis the owner asks for by hand lives in `tools/`, NEVER in a scratc …
- 68:## Also read `HANDOFF.md`
- 75:## `START-HERE.md` is the handover briefing (written in Thai, for the owner t …
- 90:## Deploy = commit to `main`
- 95:## 🔒 Nothing in `public/` is hand-written, and nothing shipped carries our no …
- 127:## Source of truth = `dashboard_template.html` (NOT `public/index.html`)
- 139:## Golden rule — NEVER let previously uploaded data disappear
- 410:## 🔒 Customers may see หัวเสือ and NEVER BUM
- 419:## Reading the order form's fills — three encodings, not one
- 437:## The order form's colour grammar (analysed from the 01/09 confirm form)
- 455:## Public shop-application page (`public/join.html` → `api/apply.js`)
- 630:## 🔤 ช่องกรอกและปุ่มต้องใช้ฟอนต์และขนาดที่ออกแบบไว้ — ทั้งสามหน้า (26 ธ.ค. 69 …
- 730:## Admin site (`/admin`) + 🧾 DCODE (owner's order, 10 Nov 26)
- 780:## Request-size limit (why the client gzips)
- 865:## Staying logged in (why `bdPost` exists)
- 880:## 🧑 Role `manager` is not one person — `admin1`–`admin4` share it
- 912:## 💸 DT Discount — the depot's own month-end promotion (30 Nov 26)
- 1259:## 🤝 เชื่อมกับเว็บร้าน Choice (เอชแอนด์ซี) — เปิดแล้วเฉพาะ `ping` + `meta`
- 2928:## Accounts
- 2958:## Secrets
- 2962:## Layout
- 7185:## How data gets in
- 7349:## Working style
- 7356:## 🏭 แปลนคลังพาเลท — โกดัง 12 · 13 · 14 (ทีมคลังบีดี)
- 7479:## ⏸ หน้าที่ "ปิดไม่ให้เห็น" ไว้ก่อน — ยังไม่ได้ลบ (2 ม.ค. 70)
