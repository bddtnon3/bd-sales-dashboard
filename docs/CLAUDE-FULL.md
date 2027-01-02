# CLAUDE.md — BD Sales Dashboard

Guidance for Claude Code working in this repo. Read this fully before making changes.

## What this is
Internal web app for **BD Distribution** — a Unilever distributor in Thailand. It replaces the
old "post report images in a LINE group" workflow. The manager/admin uploads Excel files through
the app UI; the sales team sees everything live. Features (all are tabs in one page):
**ภาพรวมยอดขาย** (daily/monthly vs target, per salesperson + store drill-down), **KPI**,
**การสั่งของ** (order status + Drop tracking, purchase-order recommendations by category),
**สต็อก**, **คำขอสินค้า** (sales request → manager summary → got/dropped status), and
**วิเคราะห์เชิงลึก** (product-mix analytics by line/group/brand/product + per-store).
**ตัวกระจาย** (the monthly Unilever promotions and the prize money each sales line earns from
them — renamed from **โปรโมชั่น & เงินรางวัล** on 1 Dec 26, display name only).
**🤝 คู่ค้า Choice** (the read-only screen over the mirror `api/ptnpull.js` pulls from the partner —
the pipe's status, **BD's sell-in against Choice's sell-out**, plus Choice's stock, promos and
sell-out).
**ราคา & ทุน** (the two monthly Unilever price files: the หัวเสือ quote prices the depot sells at —
also published to shop customers as a public catalogue — and the BUM cost file, manager-only).
The pages sit in **15 top-level tab groups** on the main site, gathered since 28 Nov 26 under
**4 big buttons** — 🛒 ซื้อเข้า (1st Sale) · 🚚 ขายออก (2nd Sale) · 🎯 งานเซลล์ · 📎 อื่น ๆ
(`TAB_SUPERS`, see "The tab bar itself" below) — (among them **📥 สถานะออเดอร์ (ซื้อ)**
between 🛒 การสั่งของ and 📦 สต็อก, and **📋 สถานะออเดอร์ (ขาย)** and **📦 ออเดอร์พิเศษ**, in that
order right after 💰 ราคา & ทุน, and **💸 DT Discount** right after
📦 ออเดอร์พิเศษ) (`TAB_GROUPS`/`renderTabs`), several of
which open a row of sub-tabs. The per-page keys (`CURTAB`) did not change when the grouping was added —
see `HANDOFF.md` §5 before touching the tab bar. A 10th group, **🧾 DCODE**, carries `site:"admin"` and
exists only on the **admin site** (`/admin`, see "Admin site + DCODE" below).

## The user
Non-technical business owner. **Always respond in Thai**, keep it simple, avoid jargon.
Say what you're about to do before anything side-effectful (commit, push, deploy).

## 🧰 Analysis the owner asks for by hand lives in `tools/`, NEVER in a scratch directory
The owner, 30 Nov 26, after a container recycle wiped the uploaded files and every script built
from them: *"คุณช่วยปรับระบบการทำงานของเราใหม่หน่อย ห้ามรีเซตข้อมูลที่เราคุยกัน ไม่งั้นมันจะต่องานได้
ยังไง หลายรอบมากแล้ว ทำไมต้องข้อมูลหายหมด"*. The session's machine is ephemeral — the scratchpad
and `~/.claude/uploads` both vanish — so **anything agreed with the owner (targets, thresholds,
confirmed numbers, the reading rules) belongs in the repo, committed**, and only the raw data files
(which carry shop names, so they must never be committed) are re-attached each time.
**It is not the owner's devices.** He asked on 30 Nov 26 whether losing work was caused by
switching between his MacBook M1, his M3 and his iPhone — *"ผมใช้ macbook M1 M3 Iphone 17 promax
เพื่อสั่งการคุณโดยเฉพาะ"*. Measured on the machine that was running at the time: it had booted
**32 minutes earlier**, mid-conversation, and `~/.claude/uploads` had been created at the moment he
re-sent the files. The machine is replaced from time to time and takes the disk with it; his
devices are only screens. The one thing that really does depend on what he does is **starting a new
chat**: a new session has no memory of an earlier one, from any device, while reopening the same
chat shows the whole history from any device. Tell him that, with the evidence, rather than
guessing at the devices.
**`tools/distrib/LOG.md` is the answer to "remember what I told you"** — a dated log of every
instruction and the reason behind it, written for the owner to read. Read it before touching this
work, and append to it whenever he decides something; a rule that exists only in a chat is a rule
that will be lost.
**`tools/distrib/`** is the worked example and the pattern to follow:
`config.cjs` (the 4 ตัวกระจาย slips with their targets, the brand+size groups that net, the
thresholds) · `gin-list.txt` (the admin's confirmed GIN numbers, in his own wording) ·
`lib.cjs` (readers whose column names are copied from the template's `AL_H`, so the tool and the
web read a file by the same rules — one rulebook, never two) · `report.cjs` (one command, any
number of files in any order) · `README.md` (every measured rule and why) ·
`selftest.cjs` (22 checks on self-made fixtures — `node tools/distrib/selftest.cjs` must print
`ALL PASS`; the repo is public so no real file ever enters it).
Three rules that cost real rounds to learn and are written into that README:
the sales file's `(CS) × Pack Size` **equals** its `(Pcs)` on 100% of rows, so adding both
double-counts; `mergeAlloc` must **keep rows with no GIN** (they are "keyed, warehouse has not
picked yet" — dropping them hid that gap entirely); and **when a figure the owner has already seen
moves, say why it moved before showing the new one**.

## Also read `HANDOFF.md`
`HANDOFF.md` holds the project history and the *reasons* behind current behaviour: the data-loss
incident and the safeguards it produced, business rules that are easy to get wrong (Drop O/P/Q,
the −15% CON Confirm estimate, duplicate rows per product code, product codes changing over time,
the 6 order-form categories), file-naming conventions for uploads, known limitations, and Vercel
capacity notes. Read it before changing anything in the order/Drop flow or the merge logic.

## `START-HERE.md` is the handover briefing (written in Thai, for the owner to check)
Written 2 Dec 26 when the owner said he would continue the work from a Cowork session on his own
computer: *"ต่อไปผมจะสร้าง cowork เพื่อทำงาน remote จากคอมผมเข้าไป ช่วยสรุปข้อมูลทั้งหมดจากฝั่ง code
ทุก project และเงื่อนไขที่เราทำมา ให้ผมส่งต่อกับทาง cowork ให้ต่องานกันได้ทีสิ"*. It is the one-page
version of this file — the reading order, the build/deploy chain, the 15 hard rules, which real data
files must be re-attached each session and the env vars the tests take them through, how to run the
suites with the counts measured at `b389e8f`, the three open items (the `STOREPROD.data` ceiling
~Apr 27, `spord`'s 9 pre-existing failures, December's six promotions with no main codes) and the
owner's own 4-step December action list. **It summarises; it never replaces this file** — a session
that reads only `START-HERE.md` has not read the rules. Keep its test counts and open items in step
when they move, and note that `README.md` is the July-26 first-deploy guide: its two claims that
contradicted today's behaviour (no build step, "the blob is overwritten on every upload, only the
latest is kept") were corrected the same day, because a session reading it first would have learnt
the opposite of the golden rule.

## Deploy = commit to `main`
Production auto-deploys from GitHub `main` (repo `bddtnon3/bd-sales-dashboard`) via Vercel (~1 min).
There is NO separate deploy command. Live site: https://bd-sales-dashboard.vercel.app
After deploying, tell the user to refresh / test the live site in ~1 minute.

## 🔒 Nothing in `public/` is hand-written, and nothing shipped carries our notes
The owner's rule, 26 Nov 26: *"ข้อมูลที่ผมคุยกับคุณผมไม่ต้องการให้คนใช้เว็บรู้เลย ให้เค้ามีหน้าที่ใช้งาน
และอัปโหลดไฟล์ กดดู Report ของตัวเองเท่านั้นก็พอ ข้อมูลบริษัทภายในที่เกี่ยวกับการบริหารเบื้องลึกที่มีแค่
คุณกับผมเท่านั้นที่รู้ได้ … ลบมันทั้งหมดในเว็บนี้"*. Two halves:

**① `build.cjs` strips every comment from the files it writes** (`cleanDoc`/`stripJs`/`stripCss`).
The deployed `index.html` used to carry **186 KB of comments, including 54 verbatim quotes of the
owner**, every measured figure and the reasoning behind every rule — all readable with View Source,
on the customer-facing catalogue too. The comments stay in the **sources** (`dashboard_template.html`,
`src/*.html`), which is where this project's knowledge lives; they just never reach `public/`.
`stripJs` is a real scanner (strings, template literals with `${}`, regex-vs-division), it **re-parses
every script with `vm.Script` afterwards**, and the build **fails loudly** — like `ANCHOR NOT FOUND` —
if a script stops parsing, a quoted note survives, or an HTML comment survives. Never replace it with
a regex: a URL's `//` or a regex holding `/*` would be eaten. Because of this step
**`public/pricelist.html` no longer contains the `จบส่วนที่คัดลอก` marker**, so `price.test.cjs` slices
the copied price maths out of **`src/pricelist.html`** while still checking the served file for leaks.
**② `public/join.html` and `public/pricelist.html` are now generated too**, from `src/join.html` and
`src/pricelist.html`. Edit the files in `src/`, run `node build.cjs`, commit both sides.

**And the UI itself says nothing about how the system works.** No role maps (who may edit what), no
storage or sync notes ("อยู่ในเครื่องนี้เท่านั้น", "ไม่ได้เก็บขึ้นเซิร์ฟเวอร์"), no method or
reasoning, no "เจ้าของ". A refused action says **"ดูอย่างเดียว"** or **"บัญชีนี้แก้ส่วนนี้ไม่ได้"** and
stops there. What stays is what the user must act on: which file to upload, what is missing, what a
number counts, and a short **(ประเมิน)** tag where a figure is an estimate — publishing an estimate as
fact would be the worse error. Tests must assert **behaviour, not narration**: the spord suite used to
check that the page *said* the allocation file is not uploaded; it now checks that the file really is
not in any request and that only the slip's own codes are sent.

**This protects users of the site, not the repository** — `bddtnon3/bd-sales-dashboard` is **public**,
so anyone who finds it reads the sources. Tell the owner that plainly rather than implying the notes
are now secret.

## Source of truth = `dashboard_template.html` (NOT `public/index.html`)
`public/index.html` is a **generated file** — never hand-edit it. The real source is
**`dashboard_template.html`** (one big single-file HTML/CSS/JS app). To change the app:
1. Edit `dashboard_template.html`.
2. Run **`node build.cjs`** — this regenerates `public/index.html` (server API-mode) **and
   `public/admin.html`** (the admin site, same file with `BD_SITE="admin"`), and fails loudly with
   `ANCHOR NOT FOUND` if an edit broke a string the build depends on.
3. Commit `dashboard_template.html`, `public/index.html` **and** `public/admin.html`, then push `main`.
   (`build.cjs` also regenerates `public/pricelist.html` and `public/join.html` from `src/` — commit those too when they change.)
`build.cjs` swaps the embedded-data declarations for empty server defaults and injects the
server login/sync code (real data comes from the API, not the file).

## Golden rule — NEVER let previously uploaded data disappear
The owner was badly burned by data loss once; data safety is the #1 priority.

### 📒 EVERY SMALL WRITE GOES INTO A JOURNAL FIRST — the 4 Dec 26 data loss
The owner, with two photos of the same slip: the supervisor's targets for 7 Dec read
**9 lines / 52 cases** in the morning and **6 lines / 27 cases** in the afternoon:
*"ผมเห็นกับตาว่ามันขึ้น 52 ลังฝั่งซุปวันที่ 7 เอาข้อมูล 52 ลังเดิมกลับมาด้วย มันจะหายไปได้ยังไง"*,
then: *"ต่อจากนี้คนทำงานผ่านเวปนี้มีหลายภาคส่วน ปัญหานี้ผมเจอเยอะมาก ให้แก้ไขให้ทุกคนทำงานแล้วเห็น
ข้อมูลตรงกัน แล้วข้อมูลไม่หายผิดเพี้ยนแบบนี้อีก เจาะระบบอย่างละเอียด"*.
⚠️ **Two earlier replies claimed nothing was lost. Both were wrong**, and the evidence that
settled it was the app's own new box — *"วันที่ตั้งเป้าไว้แล้ว: 7 ธ.ค."*, one day only. When the
owner says a figure he saw has moved, **measure before answering, and never argue from a
reconstruction of his screens.**
**The cause was systemic and had nothing to do with that day's changes.** All **seven** small
write paths — `api/spord.js` · `plan` · `pjpvisit` · `request` · `promo` · `dtd` · `leadstatus` —
did the same thing: **read the whole snapshot, change one key, write the whole snapshot back,
with no merge at all** (only `api/save.js` ever merged). Anything written between that read and
that write is erased. Vercel Blob is read through a CDN, so `list()` can miss a blob written
seconds earlier — the supervisor pressing 💾 line after line therefore kept only a scattered
subset. Reproduced in `test/journal.test.mjs`: with a 3-tick listing lag, nine saves of 52 cases
come back as **28**.
**The fix is a journal, because it removes the race instead of narrowing it.** Every keyed change
is first written to **its own immutable blob** (`bd-jrn-<at>-<rand>.json`, `JRN_PREFIX`), and
`newestReal` **replays the journal over the snapshot on every read** — so the snapshot is only a
compaction and no writer can erase another's work by definition. Nine saves now come back as
**52**, and two people reading the same state and writing over each other both survive.
Six rules, each proved by reverting it (2 / 1 / 1 / 3 / 1 / 1 checks fail):
**journal first, snapshot second** — if the snapshot write fails the record is already safe, and a
failed journal write returns an error and writes nothing (the "a failed save must never be silent"
rule); **replay is idempotent and newest-`at` wins**, the same rule as `newestByAt`, so replaying
an entry already compacted is a no-op; **`v:null` is a real key delete** (only `CSTOCK.sub` has
one) and applies **only when the delete is newer than what is there**, or a key re-created later
would be deleted on every read; **pruning removes only entries the snapshot has actually absorbed**
(`at <= cur.jrnAt`), never the ones that arrived between the read and the write, and `upto 0`
prunes nothing; **a journal with entries but no snapshot yet must not read as empty**; and **an
unreadable journal must not fail the request** — the snapshot still answers.
⚠️ `jrnSnap`/`jrnDiff` capture the changed keys by **diffing the maps before and after**, not by
instrumenting each assignment — `api/spord.js` alone writes at 8 places, and a new write site
joins the journal by itself. ⚠️ Paths are any depth, so `REQUESTS.data.<date>` works beside
`CSTOCK.key`. ⚠️ **Never journal the whole state** — one key per entry is the whole point.
Prove it with **`node test/journal.test.mjs`** (14 checks, a fake blob store with a settable
listing lag) beside `node test/merge-safety.test.mjs` (415).

### 🛟 Recovering what was already lost — the system does it, there is NO BUTTON
The journal stops the next loss; the records already dropped are still in the 8 rolling
`bd-data-*` backups. That first shipped as a **🛟 กู้ข้อมูลจากสำรอง** box the owner pressed himself
(`api/restore.js` + `spRstHtml`/`spRstScan`/`spRstGo`), and he rejected the shape the same day:
*"คุณดึงให้เองเลย ไม่ต้องทำปุ่ม เอาปุ่มออกไปคนยิ่งงงกันไปใหญ่"*. So the sweep runs by itself in
**`lib/heal.js` + `api/heal.js`**, and the box is **unhooked from the screen, not deleted** — put
the `spRstHtml(sid,ymd)` call back in the admin-check block and the whole manual set returns with
`api/restore.js` behind it (the retired-tab rule).
**The rule that makes an unattended restore sound is this project's own tombstone discipline:**
nothing here ever deletes a key to cancel work — a cancel is written over the record (`del:1` ·
`it:{}` · `ok:0` · `v:0`), because a stale tab unions a deleted key straight back. Therefore
**a key that is in an older backup and absent from the current state was lost, not deleted**, and
no human has to judge it. Guards, each proved by reverting it (26 / 8 / 1 / 7 / 1 / 2 / 2 / 2 / 1 / 1
checks fail): **never overwrite an existing key** — one that is still there, with content or
cancelled, is not touched; **never resurrect a real delete** — every key under a tombstone is
skipped with its reason (`CSTOCK.sdel` for a whole slip — which `api/save.js` really does sweep
`key/gin/rep/whq/ask` for — `CSTOCK.del` for a lot, `CSTOCK.subdel`, `PLAN`/`PROMO`/`DTD`/`LEADS.del`,
and `delpfx` for the keys that carry the id before a `|`); **the newest backup that holds the key
decides**, so a cancel cannot be undone by reaching further back; **a newer figure always wins**,
because the restore goes **through the journal** and the record keeps its **own original `at`** —
if anyone has saved over it since, theirs wins by the same `newestByAt` rule; **never restore an
empty record**; **a section missing from the current state is not guessed at** (ไม่รู้ ≠ หาย); and
there is a **cap per run (`HEAL_MAX` 400) that is counted and reported**, never silent.
🚫 **`REQUESTS.data` is deliberately NOT in `HEAL_MAPS` and must never be added**: `api/request.js`
really does delete the key when a rep clears their own basket, and there is no tombstone, so an
auto-restore would resurrect requests the rep cancelled and the depot would order them. The
file-fed sections (`DATA` · `STOCKD` · `ISL` · `PSI` · `KPI` · `POSTATUS` · `ANALYTICS` ·
`STOREPROD` · `PSTORE` · `MASTER` · `ORDERS` · `PJP.out`/`plan` …) are out for the same class of
reason — they already merge key-by-key in `api/save.js` and some carry their own tombstones, so a
re-upload that drops a row would be rolled back. **`HEAL_MAPS` is hand-typed maps only.**
**It costs nothing visible.** The page calls `/api/heal` **after it has finished drawing**
(`bdHealGo` at the end of `loadData`, fire-and-forget, plain `fetch` **not `bdPost`** so a 401 can
never pop the password box mid-load), and the server rate-limits itself with one tiny `bd-heal-*`
marker blob — `HEAL_EVERY` 6 h, or `HEAL_SOON` 20 min when the last run found something — so twenty
open tabs cost one sweep of the 8 backups and nobody waits. A duplicate sweep is harmless: the
second one reads the state **through `newestReal`**, so the keys just restored read as present. An
unreadable store **writes no marker**, or a hiccup would mute the heal for six hours. The endpoint
takes **any logged-in account**, on purpose — the first person to open the site heals it for
everyone, and nothing leaks because `/api/data` already serves the whole state to every login; all
it can do is fill a missing key. `api/heal.js` **returns the entries** so the open page applies them
in memory (`bdHealApply`, same never-overwrite + newest-`at` rule) and redraws with `_switchTab(CURTAB)`
instead of paying for a second `/api/data`. The owner alone gets **one read-only line, no button**
(`bdHealNote`, `.sp-heal`), and only when something actually came back — because a figure he has
already seen must never move without saying why.
⚠️ `api/heal.js` must **only ever write through `jrnPut`**; a snapshot write there would be the
clobbering bug it exists to clean up. Prove all of it with **`node test/heal.test.mjs`**
(64 checks, a fake blob store with a settable listing lag), which reproduces 7 Dec exactly —
9 lines / 52 cases saved the old way come back as **28**, the sweep restores 4 keys, and the state
reads **9 lines / 52 cases** again. ⚠️ Backups are evicted after 8 writes, so tell the owner to
stop saving before a recovery, not after.
### 🗄 The 8 backups are 8 WRITES, not 8 days — `bd-arch-*` is the vault (8 Dec 26)
The owner, now that the site is a daily tool for more than five people: *"เราทำเวปทำอะไรมาเนิ่นนาน
จนตอนนี้มีผูกใช้งานมากกว่า 5 คนแล้ว ใช้งานทั่วไปรายวันจนเป็นสิ่งสำคัญ ช่วยวางระบบให้ข้อมูลไม่หาย /
ข้อมูลไม่ผิดเพี้ยน เวปไม่ล่ม ข้อมูลไม่เต็ม หรือถ้าใกล้เต็มต้องแจ้งเตือนก่อน … และให้มั่นใจว่าถึงแม้จะ
โดนแฮคระบบล่ม หรืออะไรก็ตามข้อมูลทั้งหมด จะสามารถกู้คืนเพื่อให้งานดำเนินการต่อไปได้"*.
🔴 **Measured before anything was written, and it is the worst hole in the project**: the `KEEP = 8`
rolling backups are evicted **after 8 writes**, and there are **8 write paths** (`save` · `plan` ·
`spord` · `request` · `promo` · `dtd` · `pjpvisit` · `leadstatus`), each of which rotated to 8 with
its own copy of the same code. On 7 Dec 26 the supervisor pressed 💾 **nine times in a row** — that
alone emptied the entire backup history. ⇒ **the recovery depth of the system was about eight user
actions.** `lib/heal.js` works only because it sweeps within minutes; a loss noticed *tomorrow* had
no good copy left to restore from. Reproduced in `test/archive.test.mjs` §1: 21 saves in one morning
and the morning's good state is gone from every `bd-data-*`.
✅ **`lib/archive.js` is a second set of copies under its own prefix that the daily saves cannot
reach, rotated by its own rule instead of by how often people press save**: newest per day for
`ARCH_DAILY` (14) days, per week for `ARCH_WEEKLY` (8), per month for `ARCH_MONTHLY` (12) ⇒ **≈1 year
of depth in ~29 files** (measured: 400 days of saves keep 29 files covering 308 days).
⚠️ **`snapPut` in `lib/snapshot.js` is now the ONE place that writes `bd-data-*`** — the block was
copied in all 8 endpoints, `KEEP = 8` included, and the archive has to run at **every** write site,
not just `api/save.js`: on 7 Dec the writer was `api/spord.js`, so a vault wired only into the
upload path would be empty on every day nobody uploads a file. Order inside it: **snapshot → vault →
rotate the 8 → prune the journal**. Seven rules, each proved by reverting it (10 / 1 / 7 / 1 / 1 /
1 / 3 checks fail), plus "the archive runs at all 8 write sites" (10) and "pruning the vault must
never touch `bd-data-*`" (1):
**① the day's copy is written BEFORE the rotation**, or a rotation that fails halfway thins the set
with nothing new in its place; **② the newest file is never deleted, whatever the rule says** — with
a skewed clock its date can sort below every other day and only this rule saves it; **③ retention
counts back from the newest file in the vault, never from today's clock** — "keep the last 14 days"
measured against the clock would empty the whole vault after an idle month, the exact opposite of
the job; **④ a filename it cannot read is kept and counted**, never deleted (ไม่รู้ ≠ ทิ้งได้);
**⑤ the day in the filename is the depot's calendar day (UTC+7)**, shifted then read as UTC — the
`ymdOf` rule, or a save at 18:30 UTC lands in the previous day; **⑥ a failed vault write must never
fail the save, but must be reported** (`snapPut` returns `arch.fail` + the reason); and **⑦ two
people saving inside the CDN listing lag may both write today's copy, and the duplicate is swept by
the same rule** — self-correcting, so no extra marker blob is needed.
🚫 **Never list with `prefix: "bd-"`** anywhere: it matches the snapshots, the vault, the journal,
the leads, the images and both price files at once.

### 🩺 "ใกล้เต็มหรือยัง" needed a dial, not a log line — `api/status.js` + 🛡 ความปลอดภัยข้อมูล
Before this, the only capacity warning was `SAVE_WARN` in the upload log: visible to **the one
person uploading, for that one second**, with no trend at all. `api/status.js` is read-only and
**every figure comes from the blob listing, which gives sizes for free — it downloads no state**, so
opening the page costs nothing. **The growth rate is measured from two real vault files on different
days** (`perMonthMb`), and with fewer than two it answers `null` and says so — ไม่รู้ ≠ ศูนย์. It
deliberately does **not** convert raw bytes into a gzipped-payload figure: the real ceiling is
Vercel's ~4.5 MB **request** cap, measurable only in the browser at save time (measured compression
ratios differ 4.7–7.1×), so the page shows the raw size and trend and keeps the client's own measured
gzip size (`bdsv:mb`, remembered per device by `_doSync`) as the authoritative near-the-cap signal.
⚠️ **The endpoint is `status`, not `health`, on purpose**: `/api/heal` is a *prefix* of `/api/health`,
so the guard "never call `/api/heal` through `bdPost`" matched the wrong endpoint and failed —
the same class of bug as `LEADIMG_PREFIX` not being allowed to start with `bd-lead`.
The page is tab group **`safe` (🛡 ความปลอดภัยข้อมูล)**, in the 📎 อื่น ๆ bucket and on the admin
site, gated `role:"manager"` so the admins can see the system is sick, while the two buttons are
**`bdOwner()`-gated inside their functions** (the whole company's database is the owner's, not
routine admin work — the 🧑 rule). Four rules: ⬇️ **downloads a fresh `/api/data`, not the tab's
memory**, so the file is what the server really holds and pressing it also proves the store is
readable; ⬆️ **imports section by section through `/api/save`**, so no request can hit the cap, a
failure names the section, and `mergeState` makes losing data **impossible by construction** —
keyed maps union and snapshots keep the fresher side, so importing an *old* backup rolls nothing
back and anything missing from the file is untouched; the filename is ASCII (`fnAscii`); and the
page nags when the last download from this device is older than `BK_NAG` (7) days, because a copy
outside the system is the only thing that survives losing the Vercel account.
### 📧 The one copy that leaves the system — `api/mailbk.js` (weekly, by email)
Told that the vault, the 8 backups and the journal all live in one blob store in one account, the
owner chose this himself on 8 Dec 26: **"ส่งเข้าอีเมลคุณทุกสัปดาห์"**. It is the right answer to
*"ถึงแม้จะโดนแฮค"* and the reason is worth keeping: the file **physically leaves the system**, so
whoever takes the Vercel account cannot reach what is already in his mailbox, and the key stored here
can only *send* mail — it cannot read or delete what was sent. A second blob store would not do that:
both tokens would sit in the same place, so anyone who reaches one reaches both. Say that distinction
plainly if it comes up again.
Measured before writing it: `onboarding@resend.dev` sends to **the Resend account's own address with
no domain to verify**, the attachment ceiling is **40 MB after base64**, and the free plan is
3,000/month — against **one email a week of 1.20 MB** (measured: the 8.98 MB state gzips to 1.20 MB,
asserted in the suite rather than quoted from a comment). Fired by `vercel.json` `crons`
(`0 1 * * 1` = Monday 08:00 Bangkok); **keep `vercel.json` free of `builds`/`routes`**, which is what
would break zero-config for `api/*` — `crons` does not.
Seven rules, each proved by reverting it (1 / 1 / 1 / 1 / 1 / 1 / 1 checks fail, plus 4 on the page):
**① read-only over business data** — the one thing it writes is its own marker; **② no `CRON_SECRET`
set means refuse, never fall through**, or anyone could make the system mail the whole company's data
out, and the manual 📤 button is `bdOwner` (role manager **and** id `manager`, read from the token's
own `u` field), not admin1–4; **③ an unreadable store sends nothing and writes no marker**, so the
next run retries — and the endpoint has no notion of `seed` at all, so it cannot mail July's data
out; **④ `MAIL_EVERY` (6 days) stops a double cron fire**, and a human press bypasses it;
**⑤ the marker stores the address masked** (`som***@example.com`) because every blob is
`access:"public"`; **⑥ the attachment is `.json.gz`**, and the 🛡 page's import reads `.gz` with
`DecompressionStream` and **tells the user what to do** when the browser has none; and **⑦ a failed
send returns Resend's own reason**, never a silent nothing.
🔒 **The owner's email address and the key live ONLY in Vercel env vars** (`BACKUP_EMAIL`,
`RESEND_API_KEY`, `CRON_SECRET`) — this repo is public. The suite greps the source for `@gmail` and
for a `re_…` key shape, which is how it caught his real address sitting in a code comment the first
time round. Any example address in this repo must be fictional.
⚠️ `api/status.js` imports `mailMark` from `api/mailbk.js` on purpose — one rulebook, so the dial and
the sender can never disagree about when the last email went. It reports **only** whether each
variable is set plus the masked address from the marker; it must never return the address or the key.
⚠️ Until the owner sets those three variables the weekly email does nothing, and the 🛡 page says so
with the three setup steps. **That is not an oversight to "fix" in code** — the credentials are his
to create.
📋 The owner's own step-by-step (Resend signup, the three variables, the redeploy, how to test, and
what each failure message means) is **`tools/SETUP-BACKUP-EMAIL.md`** — written for him to hand to a
Cowork session on his own machine, because those steps need his accounts, not a code change.

### 🔴 "อ่านข้อมูลไม่ได้" must never read as "ข้อมูลหาย"
`newestReal` answers `{fail:true}` when the store holds blobs but none can be read (a CDN hiccup).
`api/data.js` then served **`seed-data.json` — the July data bundled with the program** — so the
whole team would have seen July figures with no warning at all, and the page's own
`if(d&&d.DATA)` test meant an error payload fell through to `render()` and drew a **completely blank
dashboard**. Both read as "the system lost everything". Now: `cur.fail` and the `catch` both answer
**503**, seed is served only for a genuinely empty store (`first`), and the page calls **`bdLoadFail`**
— a full-screen notice saying *ข้อมูลไม่ได้หาย* with a 🔄 ลองใหม่ button — and **renders nothing**.
It does not log out: the token is fine. Proved by reverting each guard (1 / 2 / 1 / 1 checks fail).

### 🧪 The data-safety suites now run on every push
`.github/workflows/test.yml` runs **merge-safety (434) · journal (14) · heal (64) · archive (69) ·
auth-renew (74) · partner (382) · pull (119)** on every push to `main` and `claude/**` — pure Node, no browser,
so nothing flakes. **`partner` joined on 12 Dec 26** when the outbound `sales` feed shipped: it
guards the things that would cost money *across companies* if they broke — the `HC_OUTLETS` filter,
no shop code or cost crossing sides, a closed feed answering 503 rather than an empty list, and §⑨,
which has watched the customer catalogue since the BUM round.
It also fails the build when **`public/` does not match a fresh `node build.cjs`** (the gap that
could ship a template change the live site never receives), when a comment or a quote of the owner
survives into a served file, and — since 26 Dec 26 — when an **invalid `font:` shorthand** comes back
(`node test/browser/fonts.test.cjs --src`, the one browser suite with a pure-Node mode; see the
🔤 section). The ~40 browser suites stay manual: installing Chromium every run is
expensive and several need the owner's real files, which must never enter this public repo.

- Data persists in **Vercel Blob** as a single JSON snapshot (prefix `bd-data-`).
- `api/save.js` does a **server-side `mergeState`**: it merges the incoming payload INTO the
  current server state key-by-key (keyed maps union; snapshots keep the fresher/bigger one);
  it does **not** overwrite the whole state. It also **rejects empty saves** (409) and keeps
  **8 rolling backups**. `api/data.js` returns the newest **non-empty** snapshot (auto-recovery).
- `api/request.js` writes only a salesperson's own `REQUESTS[date][line]` — a manager save must
  never clobber sales requests (`mergeRequests`).
- **All three endpoints read the blob through `lib/snapshot.js` (`newestReal` + `looksEmpty`).**
  It walks newest→oldest, skips anything unreadable or empty, and reports `{fail:true}` when the
  store has blobs but none is readable — the caller must then answer **503 and write nothing**.
  Never re-add a "fall back to the seed" branch on a *write* path: `api/request.js` once did that
  and a single CDN hiccup would have republished the July seed and then evicted all 8 backups.
- **Do NOT change any merge logic in a way that could drop old keys/sections.** If you touch
  `mergeState` / `mergeRequests` / `lib/snapshot.js`, prove old data survives before pushing by
  running **`node test/merge-safety.test.mjs`** (415 checks against the real `api/save.js`, the real
  `api/ordtrk.js` and the
  real `lib/snapshot.js`: old browser tab without a new field, new upload vs existing keys,
  empty/crashed client, fresh blob store, manager-vs-sales requests, PS tombstones, eB2B, PO
  status, DCI periods, MINSTOCK tombstones, KPI date-keyed rounds + `KPI.meta` + `KPI.del`
  tombstones, goods receipts from the centre (`PSI.rows`/`days` — a PSI export filtered to one day
  must not delete the days already read, a tab from before the section existed must not blank it,
  and a tab that never heard of the free-goods fields must not drop another key's `fr`/`dt`),
  the product master's per-code detail (`MASTER.det` — an old-format master upload must not erase the
  weights and case sizes the dcode file gave), the shared planner (`PLAN.items`/`done`/`del`), the monthly promotions and their prize
  money (`PROMO.items`/`res`/`del`), the depot's own month-end promotions (`DTD.items`/`del` — a
  tab from before the section existed must not erase them, and a delete needs a tombstone),
  the admin's dated orders to key (`CSTOCK.ask` — "สั่งเพิ่ม" is a new id so orders only append,
  a cancel is `del:1` and a stale tab cannot resurrect it, and a tab from before the field existed
  must not blank what is stored),
  the PJP visit plan (`PJP.out`/`plan`/`done`/`cfg` — a new
  month must not erase the last one, a Master file must not delete a shop it stopped listing, an
  untick must not be undone by a stale tab, and a tab from before visit notes existed must not
  strip a rep's note off the record it shares with the tick), central stock (`CSTOCK.lots`/`del` and
  the in-app bill-cut slips `slips`/`sdel`/`ex` — a tab that submitted the slip before the shop file
  was attached must not delete that file, and uploading the file later must not wipe a note typed in
  between; and `alc`, the note saying which allocation file has already been read, which a tab from
  before that field existed must not blank and a stale tab must not roll back),
  the stock file's **second half** (`ISL` — the Inventory Summary Listing lives in its own section
  with `pickNewerISL`, so uploading the daily stock file can never delete it, and an empty side
  never wins), the order day's **two halves** (`mergeOrderDay` — a tab opened before the Drop file was uploaded
  must not roll `dropped`/`hasResult`/`dropVal` back, while a real ✕ with a newer `du` still clears
  them, and `vals` must move with `rounds`), the product master (`mergeMaster` — every upload takes effect, no code is ever lost), and
  the seed-republish path). It must print `ALL PASS`. Add a case for every new section.

- The **two monthly price files live OUTSIDE `bd-data-*`** and `PRICE` is deliberately **not** part
  of the synced state, so `mergeState` never sees them and uploading prices cannot roll the sales
  data back nor evict its 8 backups. They are two separate blobs behind two endpoints —
  `bd-pricehs-*` (หัวเสือ, public read) and `bd-pricebum-*` (BUM, manager only). A price list is a
  complete monthly document, so a new upload **replaces** that file rather than merging into it
  (a half-merged price list would quote a customer last month's price); 6 rolling copies are kept
  per kind and an upload parsing fewer than 50 items is refused (409). Prove it with
  **`node test/browser/price.test.cjs`** (88 checks against the owner's real files).

## 🔒 Customers may see หัวเสือ and NEVER BUM
The owner stated this twice, in capitals: *"ชีทที่ลูกค้าเห็นจะมีแค่หัวเสือเท่านั้น ชีท Bum จะไม่ให้ลูกค้า
เห็นเด็ดขาด สำคัญมาก ห้ามลืม"* — a BUM leak would show every customer the depot's margin on every SKU.
It is enforced by **unreachability, not by filtering**: `api/pricelist.js` is public, GET-only, and
lists **only `PRICEHS_PREFIX`**, so the cost blob is not reachable from the customer page at all.
**Never add `PRICEBUM_PREFIX`, the main snapshot, or a `kind` parameter to that file**, and never add
a second `fetch` to `public/pricelist.html`. `api/price.js` returns `bum` only when
`claims.role === "manager"` — not merely a hidden button. Rules: `HANDOFF.md` §5.

## Reading the order form's fills — three encodings, not one
Excel writes the same colour three ways and the parser must handle all three:
`rgb="FF00FFFF"`, `theme=N`+`tint`, and **`indexed="15"`**. **SheetJS 0.18.5 silently discards
`indexed`** (`fgColor` becomes `{}`) and it cannot be recovered afterwards, because every
indexed fill then looks identical — so a closed order cell read as *open* for weeks.
`poUnIndex()` therefore rewrites `xl/styles.xml` (indexed → rgb, honouring the file's own
`<indexedColors>` palette, never touching index 64/65 = automatic) **before** `XLSX.read`;
this is why `parseOrderForm` is **async** and its callers must `await`.
A fill is matched by **colour family, not an exact hex** (`poIsCyan`/`poIsMag`/`poIsYel`, which
require real saturation), because Unilever also paints pale decorative fills on the entry cells.
Never go back to "any fill on the order cell means closed": an unrecognised colour is stored as
`xu` and **reported** (upload log + `psAudit` on the status page), never guessed at. For the same
reason `poClosedKind()` returns **null** for a colour that is neither cyan nor magenta, which also
repairs rounds stored by the old parser **at read time without rewriting them** — all five callers
must accept null. Quota comes from two markers (a yellow order cell with a cap, or a pale-pink
code cell `k=2`) and a cap that could not be read is shown as "ไม่ระบุ", never 0. Prove it with
**`node test/browser/ordercolor.test.cjs`** (46 checks, self-contained). Rules: `HANDOFF.md` §5.

## The order form's colour grammar (analysed from the 01/09 confirm form)
The order cell is filled with **two different colours that mean two different things** — do not
merge them again. Evidence from that file (1,254 rows):
- **ฟ้า `00FFFF` (94 rows) = ปิดชั่วคราวรอบนี้**, the code-switch marker. 66% are ALSO a new code
  (yellow code cell), they carry a release note in the name (`สั่ง1กย`, `1st 20 กย`) 8x more often
  than an open row, and they never appear on a grey band.
- **ชมพู `FF00FF` (11 rows) = เลิกขายถาวร.** Never a new code, never grey, never on promo, and the
  SKU has no replacement anywhere in the form.
- **Pink code cell `FFCCFF` is the QUOTA marker, not a new code** — all 4 pink codes are exactly
  the 4 quota rows. Only a yellow code cell (`k===1`) means "new code".
- Grey band and a filled order cell are mutually exclusive: an out-of-stock item is left
  orderable, so it never needs the cell closed.
Of the 24 SKUs carrying two codes, the commonest state is **new = ฟ้า, old = open** — Unilever is
saying "keep buying the old code until the new one is released". So the answer to "which code do I
order?" is never "the new one": it is whichever code of that product the form leaves orderable
this round (`psSwap` / the `succ` search in `poWhy`). A fully open code carries NO colour, so
never test "has a flag" when looking for the orderable sibling.

## Public shop-application page (`public/join.html` → `api/apply.js`)
A link the manager sends to shop owners in Nonthaburi. **It is reachable without logging in**, so
`api/apply.js` writes each application as its own small blob under a SEPARATE prefix
(`bd-lead-*`, constant in `lib/snapshot.js`). It must **never** read, merge or write `bd-data-*` —
otherwise a public form could roll the sales data back and, after 8 submissions, evict every
backup. `api/leads.js` (manager only) reads those blobs; it never writes.
Only notes go into the saved state, never the applications themselves:
`LEADS = {meta:{id:…manager}, sales:{id:…salesperson}, del:{id:ts}}` — two separate maps so the
two sides cannot overwrite each other, each merged newest-wins per id, with tombstones for junk.
When the manager assigns a line, the shop appears in that salesperson's **🏪 ร้านใหม่ของฉัน** tab
(`.sales-only`, hidden from the manager). They report progress through **`api/leadstatus.js`**,
which writes ONLY `LEADS.sales[id]` and only for a lead whose `meta[id].line` is their own line —
same newest-real-snapshot walk, 503-and-write-nothing on an unreadable store. `api/leads.js` is
role-aware: the manager gets every application, a salesperson only the ones assigned to them. Bot protection is a hidden honeypot field plus a minimum
dwell time; the manager can hide anything that slips through.
The page has two views (hash routes `#/` and `#/apply`), so the form is its own screen.
The shop-front photo is shrunk in the browser to 1400px/JPEG before upload and stored as its own
blob under `bd-shopimg-*` (NOT `bd-lead…`, which would prefix-match the lead listing); the record
only keeps its URL. Fields: name, phone, shop name, address, district/subdistrict, shop type,
photo, map pin (lat/lng parsed from raw coordinates or a Maps link, plus a "use my location"
button), and two yes/no answers — tax invoice and the ⭐ star-shop programme.
`src/join.html` is hand-written and generated into `public/join.html` by `build.cjs`; `public/img/*` holds its
assets; `public/img/brand/*.png` are the individual brand logos shown grouped by category.
Keep the brands the owner excluded — Lipton, closeup, aviance, TONI&GUY, Unilever Food Solutions —
out of it. Opening hours are 08.00–17.00, Mon–Sat, closed Sunday.
**🏭 The warehouse photos — a faint background on BOTH views, plus a clear proof gallery**
(`body::before`/`::after` · `.proof`/`.pgrid`/`.pshot` · `.dcmini`, owner 22 Dec 26 with six photos
from the depot: *"ในหน้าเวปสมัครเป็นคู่ค้า และหน้าเราคืออะไร ช่วยใส่รูปคลังของร้านเพื่อเป็น background
จาง ๆ ให้เห็นว่าเรามีตัวตนจริง … รูปสินค้าใหญ่ ๆ เอาไว้ประกอบเป็นรูปชัด ๆ เลยก็ได้ ว่าเราขายจริง
มีออเดอร์จริง"*).
📏 **Measured before anything was written, and two of the three findings reversed the premise.**
**① Two of his six photos are already on the page** — `42.jpg` and `46.jpg` are byte-for-byte the
same shots as `warehouse-door.jpg` and `warehouse-inside.jpg`, so only **four** were new; say that
rather than claiming all six were added. **② The faint background was already in the code and was
invisible**: `opacity:.14` under a curtain of `.93 → .97 → 100%` leaves about 1% through, and
comparing the rendered screen with and without the image differs by **at most 3 levels out of 255**
(mean 0.1) at 390px and at 1280px alike ⇒ the job was *make it visible*, not *add it*. ⚠️ That
curtain was also **fully opaque at the bottom of the viewport**, so the lower half of every screen
had no photo in it at all.
⛔⛔ **And raising the opacity alone was impossible — `--muted` had no headroom.** `#666F85` on
`#F7F9FE` is **4.77:1**, barely over the 4.5:1 floor, so darkening the page by even ~5 levels puts
every grey line on the page under it. ⇒ `--muted` is now **`#5B6479` (5.62:1)**, which buys ~20
levels of room; **⛔ never put the paler value back** — reverting it alone fails a contrast check.
The background is `opacity:.30` + `brightness(1.18) contrast(.62)` (the filter is a **guard**, not
decoration: it lifts the photo's darks so it tints rather than darkens) under a curtain that now
ends at `.83`. Measured after: the screen moves by **14–17 levels**, ~5× the old reading, on both
views at both widths, **and every piece of text on both views still passes WCAG AA**, measured
against the real rendered pixel behind it rather than against the declared `--bg`.
⚠️ `background-position` is **`8% 26%`, not `center`**: on a phone `cover` scales the 4:3 photo by
height and leaves only a ~35% vertical slice visible, and `center` crops away both the company sign
and the Unilever logo — the only two things in the photo that prove anything.
**🖼 The clear half is `.proof`** — four new photos (บรีสเมติก pails · บรีส cases · ซันไลต์ · วาสลีน),
4-up on a desktop and 2-up on a phone, at **full opacity with no filter**. ⛔ Faint and clear are two
different jobs here and must never be collapsed: the suite asserts the gallery images are *not*
faded and the background *is*. **The apply page gets `.dcmini`**, a landscape crop of the shop front
(`dc-front.jpg`) above the form. ⚠️ It is deliberately **not** a `.dc` band: measured, `.dc` puts the
photo under `opacity .55` plus a white curtain of `.80–.90`, leaving 5–11%, which at 118px tall on a
phone is a grey box nobody can read — so the photo is clear and the caption sits **below** it, which
also takes the contrast question off the table entirely. ⚠️ `dc-front.jpg` exists because
`object-fit:cover` on the original 4:3 shot crops the company sign out of any short band.
🔒 **Two things were removed from the photos before they were committed, because this repo and this
page are both public.** The Vaseline carton carries a **Unilever factory label** (Material Code ·
Batch · Process Order · GTIN · QR · barcode) — that is Unilever's internal data, not BD's, so it is
blurred, and the suite proves it stayed blurred. ⚠️ The blur is measured by **high-frequency energy**
(the region's difference from a further-blurred copy of itself), ⛔ never by `standard_deviation`:
calibrated on the real file, high-frequency reads **98 blurred · 1202 for sharp print · 1198 for
plain cardboard** (a 12× gap), while stddev reads 21.8 / 55.6 / 54.3 — only 2.5×, and it cannot tell
printed text from cardboard texture at all, which is why the first version of that guard reported a
failure on a correctly blurred image. A paired check proves the measure still reports *sharp* for an
unblurred code, so it cannot silently become a guard that always passes. All EXIF is stripped
(**the photos carried no GPS**, checked, but `-strip` runs anyway). ⚠️ The one person in
`warehouse-inside.jpg` has their back to the camera and that photo was already live.
📦 Sizes were measured too: the four new photos are 137–154 KB at 720px wide (≥1.8× the largest size
they are ever displayed at), and the two legacy background photos were re-encoded **484 → 324 KB**
and **212 → 166 KB** with no visible change, since the page now carries five more images.
Prove it with **`node test/browser/joinimg.test.cjs`** (85 checks, no real file needed — the photos
are BD's own stock and the owner asked for them to be public).
⚠️ Verified by reverting each of the 12 guards: `--muted` back to the paler value fails 1 check,
the old `opacity:.14` 4, the opaque-bottomed curtain 4, removing the gallery 3, fading the gallery
images 2, dropping the phone grid 2, dropping `loading="lazy"` 2, dropping an `alt` 2, removing the
apply band 3, putting the apply band back under a white curtain 2, pointing it at the uncropped
4:3 photo 2 (+1 on the served-file check), and leaving the factory label unblurred 1.
⚠️⚠️ **The visibility guard's threshold is 12 and it was 8 on the first pass — reverting the
opacity alone still passed at 8.** That is the "0 พัง ⇒ check the revert, not the guard" rule
landing on a guard that was genuinely too loose, and the measurement behind it is the real finding:
**opacity ใหม่ + ม่านใหม่ = 14–16 · ถอด opacity อย่างเดียว = 9–10 · ถอดม่านอย่างเดียว = 4 ·
ของเดิมทั้งคู่ = 2–3** ⇒ **the curtain, not the opacity, was what made the photo invisible**, because
the old gradient ended at a fully opaque `#F7F9FE`. ⛔ The two must be changed together; fixing
either one alone does not make the photo visible.

### 🔺 รอบสอง 22 ธ.ค. 69 — "ยังจางไปหน่อย" · รูปคลังถูกครอปสองชั้น · ฟอร์มใช้ฟอนต์ผิดมาตลอด
The owner, with three desktop screenshots, in one message: *"background มันจางไปหน่อย ปรับให้ชัดขึ้น
หน่อย และรูปหน้าคลังตรงหัวที่ติดป้ายบริษัท ปรับให้เห็นชัดขึ้นหน่อยนะ ตอนนี้มันขาด ๆ เห็นไม่เต็มคลัง
ส่วนในมือถือปรับแก้ให้ขนาดเหมาะสม ส่วนของการบริการปรับส่วนนี้ให้ text มันดูคนเขียนกว่านี้หน่อย
อันนี้มันดูโรบอท เหมือน scammer แปลก ๆ"*.
**① The background went 5× and the lever was NOT `--muted`** (`--on-photo`). Measured across the
whole page: making `--muted` darker for the whole site only buys **opacity .52** before a `.sub`
falls under AA, while giving **just the text that sits directly on the photo** its own darker colour
buys **opacity .84** — and it leaves the captions inside white cards muted as the design intends.
So `--on-photo:#2E3547` is a second variable, used by exactly five styles (`.hero p` · `h2+.sub` ·
`.brands>.bsub` · `.dc .ov span` · `.dcstat em`), and ⛔ **it must never be collapsed into `--muted`**.
📏 `opacity .30 → .84`, curtain `.70–.83 → .44–.59`: the screen moves by **77 (390px) / 89 (1280px)**
against the old **15 / 17** — 5.1–5.2× — while the **worst-case contrast over the whole scrolled page
went 4.70 → 4.74**, i.e. it did not cost anything. ⛔ `.90` fails 4 checks and a lighter `#353C4E` at
the same opacity fails 3, so this is the ceiling, measured from both sides.
⛔ **And "lift the photo's darks with a stronger filter" measured WORSE on both axes** —
`brightness(1.30) contrast(.52)` at opacity .70 gives visibility 54 and contrast 4.10, against 61 and
4.44 for the existing filter at the same opacity ⇒ `saturate(.5) brightness(1.18) contrast(.62)` is
already the right filter; leave it alone.
**② The warehouse-front band was cropped twice** (`.dcmini img`). `dc-front.jpg` was itself a
1200×448 crop of the 1200×900 original, and the CSS then applied `height:152px` + `object-fit:cover`
on top ⇒ measured, a desktop visitor saw **45% of the file = ~22% of the original**; a phone saw 96%,
**so this was a desktop fault, not a mobile one**. Now the file is a **1200×640** crop (y 150–790 of
the original, keeping the Unilever logo and the company sign at y 222–395) and the band carries
`aspect-ratio:1200/640` ⇒ **100% of the file at both widths** (481px desktop · 188px phone).
⛔ Never put a pixel `height` back on that image, and when re-cropping, the logo and the sign must
survive — they are the only two things in the photo that prove whose warehouse it is.
**③ 🐞 Every form control had been rendering in the browser's own font at 13.33px, not the page's
Sarabun at 15px** — `font:15px/1.5 inherit` is **invalid CSS** (a CSS-wide keyword cannot be a
component of a shorthand), so the browser drops the whole declaration silently. Measured in a real
browser: **28 controls on the join page** (21 input · 2 textarea · 2 select · 3 button) in **Arial
13.33px**, the address textarea in **monospace**. That is the real cause of "ขนาดบนมือถือไม่เหมาะสม".
⇒ written as `font-size` / `line-height` / `font-family` separately, and the fields are **16px**,
below which **Safari on iPhone zooms the whole page on every tap**. ⛔ Never write a `font:` shorthand
ending in `inherit` again. ✅ **The same pattern was in the other two files too and was fixed on
26 Dec 26** — see the 🔤 section below; the counts quoted here at the time ("5 places" / "many") were
a grep estimate and the measured answer is **9 rules in `src/pricelist.html` and 6 in
`dashboard_template.html`**.
**④ The service copy was rewritten because it read like a scam ad, and the diagnosis is reusable**:
all four cards had the same shape (a claim plus three short clauses) and boasted things a reader
cannot check — *"ไม่ผ่านคนกลาง"*, *"ราคาสำหรับร้านค้าจริง"* — which is exactly the register Thai
scam ads use. The rule applied: **every sentence must carry a fact the reader can verify from this
same page** (the 6 districts, the warehouse at บางบัวทอง, จันทร์–เสาร์, the brand logos that open the
price catalogue, the rep per route), and **no two cards may share a sentence shape**. The gallery
caption now answers the real worry head on — *"รูปพวกนี้ถ่ายในคลังของเราเอง ไม่ใช่รูปจากอินเทอร์เน็ต"*.
⛔⛔ **And the new copy must never mention the price round** (*"รอบตัดราคา" / "วันที่ 25"*): the owner
took that off the customer catalogue on 21 ธ.ค. 69 because *"ลูกค้าไม่จำเป็นต้องรู้"*, and the apply
page is a customer page too — §⑬ guards it.
⚠️ Prove it with **`node test/browser/joinimg.test.cjs`** (85 checks), whose §⑥ was rebuilt this
round and is the part worth reading before touching any contrast measurement anywhere in this repo.
⚠️⚠️ **Five harness bugs, each of which made a correct page look broken** — this is the most
expensive lesson of the round and every one cost a measurement cycle:
**① hide the text with an inline style, ⛔ never `*{color:transparent!important}`** — a stylesheet
rule with higher specificity and `!important` wins, so the harness sampled the text's own colour and
reported 2.82 on a page that was fine; **② an emoji is a colour glyph and cannot be made transparent**
⇒ it is the darkest pixel in its box every time (measured 1.29 while the same text read 8.6–8.7) ⇒
skip the leading emoji run; **③ an element's box includes padding and borders** — the active tab's
3px blue underline sat inside its `<a>` box ⇒ use the **text's own box from a `Range`, measured per
line rect**; **④ the header is `position:sticky` and covers content scrolled under it** ⇒ clip every
rect to below the sticky bar — and `elementFromPoint` at the line's centre is **not enough**, because
the bar takes only the top 3–4px; **⑤ the background is `position:fixed`** ⇒ the same paragraph sits
over a different part of the photo at every scroll position, so **measuring the first viewport is not
measuring the page** — the worst case was mid-page both times.
🔑 **The test that catches all five: if the measurement says the page that is already live FAILS,
the harness is wrong, not the page.** Run the baseline first, every time.
⚠️ Verified by reverting each of the 16 guards: opacity back to `.30` fails 4 checks, the old curtain
4, an opaque-bottomed curtain 4, collapsing `--on-photo` into `--muted` 3, `.hero p` back to `--muted`
3, `h2+.sub` back 3, dragging the white-card captions dark too 1, a pixel `height` on the band 2,
the invalid `font:` shorthand 4, a correctly-written 15px 2, the old card copy 1, the old service
sub 1, the old gallery caption 1, the old warehouse-band sentence 1, mentioning the price round 1,
and re-cropping the photo back to 1200×448 1.
⚠️⚠️ **Two of those reverted to "0 พัง" on the first run, and both were real holes, not loose
guards** — the rule "0 พัง ⇒ check the revert first" led straight to them:
**① "the curtain must not be opaque at the bottom" was in the suite's HEADER COMMENT but had no
code.** It passed last round only because, at the old values, an opaque bottom also dropped the
whole-screen maximum below the threshold; with the curtain now starting at `.44` the maximum lives
in the top half and never moves. ⇒ §③ now measures **the bottom quarter of the viewport
separately** (measured: current **48–68** · opaque bottom **19–33** ⇒ threshold 40). That is the
owner's own complaint from the previous round, which had quietly become unguarded.
**② "the file itself must cover enough of the building" had no guard either** — §⑪ proves the
*frame* does not crop the file again, which still passes if the file is put back to a thin
1200×448 letterbox, because the frame simply gets shorter with it. ⇒ §⑪ now also compares
`dc-front.jpg` against **`warehouse-door.jpg`, the uncropped original** (old 50% · new 71% ⇒
threshold 65%). 🔑 "เห็นไม่เต็มคลัง" has two causes and one guard only ever covered one of them.

## 🔤 ช่องกรอกและปุ่มต้องใช้ฟอนต์และขนาดที่ออกแบบไว้ — ทั้งสามหน้า (26 ธ.ค. 69)
The owner, after being told the same bug was still in the other two files: *"แก้ฟอนต์ในหน้าแคตตาล็อก
กับเว็บหลักด้วยเลย"*. Guarded by **`node test/browser/fonts.test.cjs`** (34 checks, no real file
needed — so it runs every time), whose **`--src` mode is pure Node and now runs in CI** beside the
data-safety suites: the scanner lives in the suite, **not duplicated in the workflow**.
⛔⛔ **The rule, once: `font: <size>/<line-height> inherit` is INVALID CSS.** `inherit` is a CSS-wide
keyword and cannot be a *component* of a shorthand (only the whole value, `font:inherit`), so the
browser **drops the entire declaration silently** — no error anywhere — and the control falls back to
the browser's own font, because `input`/`select`/`button`/`textarea` **do not inherit the page font by
themselves**. ✅ Always write `font-weight` / `font-size` / `line-height` / `font-family` separately.
📏 **Measured in a real browser before anything was written, and the two pages were broken in two
different ways — say which, rather than "the app was broken":**
**① the catalogue has no global control rule at all** ⇒ **11 of its 11 controls rendered in
Arial 13.3333px** while the CSS asked for 14–16.5px — **both the font and the size were lost**
(the month chips, the search box, the category select, the sort select, the brand button, 5 brand
chips, เลือกทั้งหมด).
**② the staff app has had `button{font-family:inherit}` + `input,select{font-family:inherit}` since
line 20–21** ⇒ it lost **only the size**: `.copy-again` 14→13.33 · `.copy-btn` 13.5→13.33 ·
`.cal-status button` 12.5→13.33 · `.ms-b` 13→13.33 · `.ms-in` 15→13.33. ⚠️ **`textarea` was missing
from that list**, so `#copyBox` — the box an admin taps to copy a shop's details into LINE — rendered
Thai in a **monospace** font; `textarea` is in the rule now, which is a **font-only change that moves
no layout**, and ⛔ the two boxes that are *deliberately* monospace still are, because a class rule
beats an element rule (**`.pm-paste`** = the Excel paste box · **`.sp-fin`** = the order-number box —
🔑 a guard that destroys good design is worse than no guard, so the suite checks both are untouched).
⚠️ **Text-entry controls are 16px minimum, buttons keep their designed size.** Below 16px Safari on
iPhone zooms the whole page on every tap; a button never takes typed input, so it is exempt — which is
why every button here renders at exactly the size its rule always asked for and **no layout moved**.
Raised for that reason: the catalogue's `.sortsel select` 15.5→16, the staff app's `.ms-in` 15→16 and
`.copy-card textarea` 13→16 (that one is tapped, to select-all).
🔴 **The one thing that DID move, and I caused it: bigger month chips wrapped onto two lines.**
📏 Measured across all 12 month pairs at 390px — Thai month names differ in length, and `มี.ค.`/`เม.ย.`
are the long ones: old Arial 13.33px + `padding:10px 18px` wrapped **0/12** (worst right edge 349) ·
the correct 15.5px at the same padding wrapped **12/12** · at 14px **2/12** · **at 12px 0/12, worst
367/390** ⇒ `.rnd button` is `padding:10px 12px`, height unchanged at 41px.
⛔ **Never "fix" that by shrinking the font back** — the font size is the thing the owner asked for.
⚠️⚠️ **And `plrounds` §⑦ only ever measured TODAY's month, so it was green by luck of the calendar**
— at `padding:14px` it would have passed in December and failed in March. **§⑦.5 now pins the longest
pair** (faking the browser clock to 10 March) ⇒ 37 checks. 🔑 Same family as `salesOldMonths`: a
fixture built from today proves nothing about the other eleven months.
⚠️ **`Sarabun` is never actually loaded** — no `@font-face`, no Google Fonts link in any of the three
files — so `font-family:'Sarabun','Segoe UI',system-ui` resolves to whatever Thai font the device has
(Apple → system-ui · Windows → Leelawadee UI · Android → Noto Sans Thai). That is **not** this bug (the
browser honours the list; it just cannot find the first name) and the fix makes the controls match the
body text on every device. ⛔ Do not add a web-font link to the customer-facing catalogue without
measuring: it is a network dependency on a page elderly shop owners open on slow connections. ⚠️ It
also means the 23px of slack on the chip row is measured in *this* container's font, not the owner's.
⚠️ **15 more CSS rules in the staff app put a text-entry control under 16px with perfectly valid CSS**
(`.login-card input` 15px · `.sp-kt input` 13px · `.dt-srch input` 15px · `.cst-bulk` 12.5px ·
`.pm-map select` 12px …). They render at the size they were designed to, so they are **not** the
shorthand bug — they were reported, not fixed, and the owner then said *"แก้อีก 15 จุดให้ครบเลย"*.

### ✅ รอบสอง — ช่องกรอกทุกช่องในเว็บพนักงานเป็น 16px (29 ธ.ค. 69)
All fifteen raised, so **every text-entry control in the staff app is now ≥16px**: `.login-card input`
15→16 · `.ctl select` 14→16 · `.dt-fld input/select` 15→16 · `.dt-srch input` 15→16 ·
`.req-cart-item .qty input` 14→16 · `.sp-kt input` 13→16 · `.ptn-find input` 14→16 ·
`.cst-frow input/select` 14→16 · `.cst-bulk select/input` 12.5→16 · `.pm-map select` 12→16 ·
`select.ld-st` 12.5→16 · `.ps-toolbar input` 14→16 · `.bw-fh input` 14→16 ·
`.pl-f input/select/textarea` 14.5→16 · `.cst-nb textarea` 13.5→16. (`.stk-find input` was already
16px; only its `::placeholder` is 14px, which does not trigger the zoom — a placeholder is exempt.)
Guarded by **§①.5 of the same suite: a pure-Node scan that fails on any `font-size` under 16px in a
rule whose selector names `input`/`select`/`textarea`** (placeholder pseudo-elements excluded,
comments stripped, with two self-tests) — it runs in CI through `--src` — **plus 20 `.pb16` probes in
§④** that measure what the browser really renders, each injected in its real parent.
⚠️⚠️ **`.sp-kt input` was NOT small on a phone, and only reverting it showed why.** Line 1452 has
`@media(max-width:640px){.sp-kt input{font-size:16px;width:66px}}` — somebody had already fixed the
phone case years before. So 13px only ever reached screens **wider** than 640px, which still includes
**an iPad in portrait (820px), which is iOS and zooms exactly the same** ⇒ the raise is still the fix,
just not for the phone. 🔑 And because **§④ measured only at 390px, the browser-side guard for that one
selector was dead** — the media query rescued the probe and only the source scan bit. **§④ now measures
every `.pb16` a second time at 820px** ⇒ 34 checks. Same family as the month-chip lesson: *a fixture
built from one width proves nothing about the others.*
📏 **Measured every affected screen at both 390px and 1280px, old CSS re-injected against new:** no
sideways scroll and no control overflowing its box anywhere; rows grew +3 to +8px.
⚠️ **Two fixed widths had to grow, because a hard-coded width is not a measurement:**
`.req-cart-item .qty input` 52→58px (at 16px the text `4800` overflowed by 2px) and `select.ld-st`
max-width 170→200px. ✅ The frozen 4-column keying table `.sp-kt` is **unchanged — 390/390 wide, 86px
high**: its 62px boxes still hold `4800`, only each row is 4px taller.
🔴 **The one layout that really moved: the สต็อคกลาง sticky bulk bar** (`cstBulkHtml`, not the
clearing bar `cstSelBarHtml` — two different bars, easy to measure the wrong one). At 390px
**207 → 227px**, a seventh wrapped line; at 1280px 88 → 93px. ⛔ Not fixed by shrinking the font back —
by spacing only: `gap:10→7px`, `padding:8px 11px → 7px 9px` ⇒ **390px 213px (+6px against the
original) and 1280px back to 88px exactly**. ⛔ Narrowing the ลัง/ชิ้น boxes to 64px was measured and
**rejected**: `4800` overflows them.
⚠️ Verified by reverting each of the 20 guards: the catalogue's global rule fails 2 checks, `.rnd button`
4, `.filt input/select` 6, `.sortsel select` back to 15.5px 1, `.bbtn` 4, `.bchip` 4, `.bpan .act button`
4, `.bnote button` 2, `.sortnote button` 2, `.more` 2, the chip padding back to 18px 2 (in `plrounds`);
and in the staff app: `textarea` out of the global rule 1, `.copy-card textarea` 5, `.copy-again` 4,
`.copy-btn` 4, `.cal-status button` 4, `.ms-b` 4, `.ms-in` 5, a correctly-written 15px there 2, and
"fixing" `.pm-paste` away from monospace 1.
⚠️ **And each of the 15 raised rules was reverted one at a time** (`rev16.cjs`: patch → `--src` → build
→ full suite → restore): **every one fails 3 checks** — the source scan, the 390px probe and the 820px
probe — **except `.sp-kt input`, which fails 2**, because at 390px its own media query still gives it
16px, which is the whole reason the 820px pass exists. Restoring all 15 ⇒ 34/34 again.
⚠️⚠️ **The global rule reverted to "0 พัง" on the first run, and the rule "0 พัง ⇒ check the guard
first" said why: it is genuinely dead against everything that exists today**, since every per-rule
declaration now sets `font-family:inherit` itself. What it really protects is **a future control with
no rule of its own** — which is exactly the difference between the two pages above — so §② now injects
a bare `<button>`/`<input>/<select>/<textarea>` and measures those. ⛔ Without that case it would be
"dead code that looks like a guard", which this project rates worse than no guard at all.

## Admin site (`/admin`) + 🧾 DCODE (owner's order, 10 Nov 26)
*"สร้างเวปแยกใช้งานกันระหว่างเซลล์และแอดมิน แต่ข้อมูลยังส่งเชื่อมกันได้อยู่ … เวปแอดมินจะเอาแค่หัวข้อ
ยอดขาย การสั่งของ สต็อค ปฏิทิน … และเพิ่มหัวข้อนึง นั่นคือ DCODE"*. The old site is the sales team's.
- **One source, two outputs.** `build.cjs` writes `public/admin.html` from the freshly built
  `public/index.html`, changing only `const BD_SITE="main";` → `"admin"` and the `<title>` (each must
  occur exactly once). Never fork the code: same `/api`, same login, same `bd-data-*` snapshot, so an
  upload on either site is on both. `/admin` → `admin.html` via `vercel.json` `rewrites`.
- **Tabs:** `ADMIN_SITE_GROUPS` (`sales`,`order`,`stock`,`plan`,`dcode`) through `tabGrpOnSite`; every
  sub-tab inside those groups stays. The main site is unchanged except groups marked `site:"admin"`.
- **Gate:** the owner's rule is *"ใช้รหัสแอดมินเข้าได้เท่านั้น ที่ตั้งไว้ 4 คน รวมถึง manager ด้วย"* —
  `siteRoleOk(role,id)` admits role `manager` **and** a user id matching `ADMIN_SITE_USER`
  (`manager` or `admin<N>`, so admin1–admin4 today and a future admin5 by the naming rule, but not some
  other manager-role account added later), both on the login button (in `build.cjs` `LOGIN_API`, which
  passes the typed username) and on the remembered-token path (`bd_user.id`). `bd_token`/`bd_user`
  in localStorage are **shared by both sites** (same origin), so a refused rep must NOT be logged out
  and their token must NOT be overwritten — refuse in place. Server permissions are unchanged.
- **DCODE** generates `LmtOrderCreationExcel_YYYYMMDD_HHMM.xlsx` in dcode's own bulk-order template:
  one sheet `Sheet1`, header row `PO_NUMBER · OUTLET_CODE · PJP_CODE · SKU_CODE · CS · SH/SU · PC ·
  DT_CODE`. **Columns A–D and H are text-formatted (`@`, style 3) in the template — write them as
  shared strings, never numbers**; E–G are numbers (blank = 0); DT_CODE is always `15389839`
  (`DC_DT`). `dcXlsxParts` rebuilds every part from strings — styles.xml and the theme are
  byte-identical to the template (the test checks sha256) — minus the dcode staff names, the
  author's Windows path and the printer settings. The header's shared-string order is the
  template's (`SH/SU` is index 7). If dcode changes its template, re-read the new file; never guess.
- **Screen shows names, file gets codes:** outlet = Master Outlet col A (name shown), PJP = col AC
  (`/401842/` → `401842`) shown as the line `CT11 · ชลศิต`. `dcPjMap` matches a PJP number to a line
  by the **employee code (col Y = `DATA.lines[].emp`) first**, then the rep's first name (col Z):
  CT12 changed rep, so name-only matching loses it. Unmatched = "PJP <number> · <name>", never a guess.
  Picking an outlet fills its PJP (`pa:1`, follows later Master uploads); choosing a line by hand is
  `pa:0` and is never overwritten. SKUs come from stock (with balance) + the latest order form +
  Master Data.
- **`parseOutlet` stores `pj` + `emp` on the existing `PJP.out[code]` record** (no new section) using
  exact header matching (`pjColEq` — header Y is the truncated "พนักงานข", a substring of Z). It also
  fixed a real bug: a re-upload used to keep the OLD record unless the new row "scored" higher, so
  moved/renamed shops never updated (and a file with no new shop threw "ไม่พบรหัสร้านในไฟล์"). Rows are
  now compared only against duplicates **in the same file** (`old.up===now`); `rt` and coordinates the
  new file lacks are carried over; shops missing from the file are kept.
- **`MASTER` merges with `mergeMaster`** (was `pickBiggerMaster`, which refused a newer master with
  fewer items and let a stale tab roll an upload back): newer `up` wins the names, every code from
  either side is kept.
- **The DCODE rows are a device draft** (`localStorage bddc:<user>`, try/catch) — never synced, never
  in `bd-data-*`; the page is read-only over the shared state. Typing never re-renders the table
  (`dcRowSync`/`dcFootPaint`, so the caret stays); bulk edit/copy follow the bill-cut slip pattern
  (`.cst-bulk.stick`; a bulk button with nothing ticked warns; copying ticked rows moves the ticks to the
  copies). `dcCheck` blocks the file on a missing PO/outlet/line/SKU/quantity and asks first on
  inactive outlets, a line that differs from the outlet's, unknown codes and duplicates.
- Prove it with **`node test/browser/dcode.test.cjs`** (110 checks; 111 with the real outlet file via
  `DCODE_OUTLET=/path/Master_Outlet_Data.xlsx` — that file holds customer data and never enters the
  repo). Rules and the analysis of the real files: `HANDOFF.md` §5.

## Request-size limit (why the client gzips)
Vercel caps the request body (~4.5 MB) and the blob is several MB, so the client gzips the
payload (`CompressionStream`, header `x-body-gzip:1`, content-type `application/octet-stream`)
and `api/save.js` inflates it (`gunzipSync`). Do NOT set `Content-Encoding: gzip` (the edge would
auto-decompress and the server would double-read). Keep this scheme intact.

**🛟 …and the mirror of that rule: a DRAW error must never cancel the save** (`upDone`, 9 Dec 26).
Every file reader ended with `initKeys(); render(); syncToServer();` — so when `render()` threw, the
line that saves never ran and **a file that had been read in full was silently not saved**, with an
error message that said nothing about it. Found by putting the owner's own December sales file
through a machine that had no monthly file yet: `initKeys()` had no month to select, `S.key` went
null, `aggregate()` called `fmtMonth(null)` and the whole upload was lost. Two fixes: **`upDone()`
wraps `initKeys` and `render` in their own try/catch and always reaches `syncToServer()`**, saying on
screen *"อ่านไฟล์สำเร็จแล้ว แต่วาดหน้าจอไม่สำเร็จ … ระบบยังบันทึกข้อมูลให้"* — reported, never silent;
and **`fmtMonth`/`fmtMonthS` return `—` for a missing month instead of throwing**, because they are
called 63 times and on every render. ⚠️ All four readers that had that tail now call `upDone()`;
a new reader must too. Prove it with §⑬ of **`node test/browser/butgt.test.cjs`** (58 checks), which
stubs `render` to throw and asserts the data is stored, the save still fires and the log says so.

**A failed save must never be silent** (`_doSync` in `build.cjs`, owner 27 Nov 26: *"ช่วงนี้ผมใช้
เวปกดันเข้มข้นมาก จนถึงสิ้นเดือน ฝากดูเรื่องความต่อเนื่องของข้อมูลหน่อย อย่าให้ข้อมูลเต็มแล้วส่งไม่ได้
อีก"*). It used to print a bare `⚠️ บันทึกไม่สำเร็จ: HTTP 413` — no size, no cause, no next step,
and a `CompressionStream` failure was swallowed so an old browser posted 8 MB of raw JSON and
failed for ever without saying why. Now, in order: the **size is printed on every successful save**
(`_mb`), so the growth is visible before it is a problem; at **`SAVE_WARN` (3 MB gzipped)** the log
warns and **names the four biggest sections** (`_bigSecs`, which only stringifies again when it is
actually near the ceiling, so the normal path pays nothing); a **413 or a body over `SAVE_MAX`
(4.2 MB)** says it is over the cap, gives both figures and the biggest sections, and tells the user
not to close the page because the file just read is not saved yet; a **5xx or a network error
retries once** after 1.5 s, which is safe because `api/save.js` merges key-by-key so a repeat write
cannot double anything; and **401/403/409 are final answers and are never retried**. A browser with
no `CompressionStream` is told so instead of silently sending raw. Prove it with
**`node test/browser/savesize.test.cjs`** (15 checks). ⚠️ That test must build its oversized
fixture from **real random bytes** (base64 of `crypto.getRandomValues`), not a repeated string: the
thresholds are measured **after gzip**, and 3.6 MB of repeating text compresses to 0.01 MB, so a
lazy fixture tests nothing. ⚠️ `ANALYTICS` and the other sections are top-level `let`, so a test
that overrides one must assign **without `window.`** or it creates a second, unused variable.

**📦 …and on 1 Dec 26 it hit the ceiling anyway — 4.26 MB of 4.29 MB** (owner, with the warning on
screen: *"แก้ยังไงได้บ้าง"*). The payload is now **only the big sections this tab actually read a file
into** (`SYNCBIG`/`syncBig`/`SYNCBIGP`/`syncBigCut`/`syncBigDone`; the table lives in the template,
the cut is applied in `build.cjs`'s `_doSync`). **Measured before anything was written**, on a
fixture tuned until its RAW sizes matched what the app itself reported (STOREPROD 11.07 MB · PSTORE
4.11 MB · STOREDAILY 2.99 MB · PJP 1.94 MB, gzip 4.26 MB): **`STOREPROD.data` alone is 10.63 MB raw
/ 2.31 MB gzipped — over half the whole payload**, `PSTORE.rounds` another 1.13 MB gzipped, while
STOREDAILY and PJP are only 0.4–0.5 MB each. And the size today is not the real problem:
`STOREPROD.data` grows **~2 MB raw a month for ever**, because a new month adds a key to every
product of every shop. Calibrated against his real 4.26 MB, what each save now sends:
**ordinary save 0.17 MB** · วิเคราะห์เชิงลึก 2.17 · Perfect Store 1.15 · ยอดขายรายวัน 0.86 · PJP 0.59.
**"Not sent" is not "delete"**: `api/save.js` merges key by key, and
`keyMerge(server,client)` is `Object.assign({},server)` then the client's keys — so a field the
client omits keeps **every** key the server has, which is the same case as "an old tab without a
new field" that merge-safety has always tested. The browser still receives the whole state from
`/api/data`, so every page that READS this data is untouched; only the upload leg changed, and no
stored byte moved.
Six rules: the flag is set at the **END of each reader**, not at its first write, because
`anaPurgeMonths` deletes the covered months from the in-memory copy first and a reader that throws
halfway must not send that damaged copy over good server data (this is safer than the old
behaviour, not merely equal); the flag is cleared **only on `r.ok`** (`syncBigDone` inside the
`if(r.ok)`), or a failed save would silently lose the file just read; `syncBigCut` returns a
**copy** and must never mutate the live section — `sec[s]=Object.assign({},sec[s])` **before** the
`delete`, or the page's own data is destroyed and every later save reads it as already cut;
**small fields are always sent** — `STOREPROD.stores`/`cat`/`months` (the shop names PJP and
สต็อคกลาง read), every tombstone (`PSTORE.del`) and `PJP.cfg` — so deleting a Perfect Store round
still works from a tab that never set the flag; the cut set is a table whose **every writer was
found by grepping the whole file** (`ana` → `parseAnalytics`/`anaPurgeMonths` · `ps` →
`parsePS`/`psDeleteRound` · `sd` → `parseTxn`/`parseDailyDcode`/`parseDaily` · `pj` →
`parsePjpDcode`/`parseOutlet`/`parsePJP`/`pjSaveVisit`), so **adding a section means finding every
writer first, never guessing**; and if a future writer forgets `syncBig()` the symptom is "what I
just changed did not save", visible on the first try — never "old data vanished", because the
server keeps its own copy. Prove it with **`node test/browser/savesize.test.cjs`** (37 checks,
including one that reads **every known writer function's own source** for `syncBig(`) and TEST
26–28 of **`node test/merge-safety.test.mjs`** (415 checks). ⚠️ Verified by reverting each guard:
removing `syncBigCut` from `_doSync` fails 10 checks, clearing the flags before `r.ok` fails 2,
letting `syncBigCut` mutate the live object fails 7, and a reader that forgets its flag fails 1
and names it. ⚠️ A test that reads the built page must `node build.cjs` **after** restoring a
reverted guard — a stale `public/index.html` made the cut look broken for a whole round.
⚠️ **Still growing, and the horizon is known**: the analytics upload is the one save that must
carry `STOREPROD.data`, so at ~0.4 MB gzipped a month it would reach the 4.00 MB stop around
Apr 27. The permanent fix is to move that one section into its own blob behind its own endpoint —
the `api/ordtrk.js` / `api/alloc.js` / price-file pattern — and it is a small blast radius: its
only readers are the per-store sections of วิเคราะห์เชิงลึก (`spData`/`spStoreProds`) plus `pjSpNiv`,
which is only a fallback because `storeFromAnalytics` already keeps the per-store monthly totals
in `STORE`. Do not do it under time pressure; measure again first.

## Staying logged in (why `bdPost` exists)
A login used to last 7 days with nothing to renew it, and `loadData()`'s 401→logout only runs at
page load — so a rep who leaves the app open on a laptop kept a page that looked fine and only
found out at the first **write**, as a bare `unauthorized` after keying 17 products. Three layers
now: `TOKEN_TTL` is 30 days (`lib/auth.js`; `api/login.js` must call `expiry()`, never inline the
number); **`api/renew.js`** re-dates a *still-valid* token on load, every 6h, on tab focus and
before a write (`bdKeepAlive`/`bdRenew`), so an always-open tab never expires; and **every sales
write goes through `bdPost`**, which on 401 renews and **retries once**, and only then asks for the
password in place (`bdReauthOpen`) and retries again — no logout, no page change, nothing re-keyed.
`api/renew.js` copies role/code/name from the **verified claims, never the body**, and refuses an
already-expired token. Cancelling the password box must leave the basket and draft intact and write
nothing, and the failure message must say what to do, not `unauthorized`. Retry **once** per press,
or requests double. Prove it with **`node test/auth-renew.test.mjs`** (15 checks) and
**`node test/browser/reauth.test.cjs`** (25 checks). Rules: `HANDOFF.md` §5.

## 🧑 Role `manager` is not one person — `admin1`–`admin4` share it
The owner found this himself on 26 Nov 26: he opened `/admin`, the avatar read **M** and the
manager-only 📊 รายงาน tab was there. Both were right by the code and wrong by his intent — the four
admin accounts carry **role `manager`**, so every `role === "manager"` check admits them, and the
avatar/role label was keyed on the role alone, so an admin was indistinguishable from the owner on
screen. Two separate fixes, and the distinction now has a name:
- **`bdOwner()`** = role `manager` **and** id `manager` — the owner's own account. **`bdAvOf`/`bdRoleOf`**
  render `A1`–`A4` / `แอดมิน 1`–`4` for the admins and `M` for the owner (used in the template's
  standalone login and in both of `build.cjs`'s injected login paths — all three must stay in step).
- **📊 รายงาน is the only thing gated on `bdOwner`** (`spRptOk`), because he said *"เฉพาะ manager
  เท่านั้นนะ"* when he asked for it. **Never swap `bdOwner` in for role `manager` in the admins'
  routine work** — bill-cut slips (`cstMgr`), the GIN check (`spAdmOk`), creating or editing an
  order (`spMgr`), uploads (`.admin-upload`), PJP settings (`pjIsMgr`), promotions (`pmCanEdit`) and
  `api/save.js` all have to keep admitting admin1–4, or four people stop being able to work.
- **The UI no longer claims who may see what.** Messages that said *"เฉพาะผู้จัดการเท่านั้น"* while
  admins in fact had access now read **"บัญชีนี้แก้ส่วนนี้ไม่ได้" / "บัญชีนี้เปิดส่วนนี้ไม่ได้"**,
  which is both true and the house rule against role narration.
- **Still shared with the admins — the owner decided this, 26 Nov 26.** Asked whether the BUM cost
  file should be locked to his own account, he answered **"ปล่อยไว้ได้เลย"**: admin1–4 keep it.
  **⚠️ Updated 28 Nov 26 — the cost file moved SITE, not role**: *"ในเวปของเซลล์ให้เอาข้อมูล bum
  ออกไปนะ ใส่แค่หัวเสือก็พอ"*. 📉 ต้นทุน now carries `site:"admin"` (a new per-tab check in `tabOk`),
  the price group joined `ADMIN_SITE_GROUPS`, and `peBumOk` requires `bumSiteOk()` — so the BUM view,
  the 📕 chip on รายการสั่งก่อนหมดโปร and 🎁 ของแถมตามโปร all live on **/admin only**, while the main
  site keeps the หัวเสือ catalogue. The same four people still open it, just on the admin site, so
  this is a workspace split and **not** a permission change; `api/price.js` is untouched, and the
  page falls back to the หัวเสือ comparison rather than claiming the account cannot open it.
  So the BUM view (`peBumOk`, and `api/price.js` returning `bum` to any role `manager`),
  วิเคราะห์การสั่งของ, the auto-PO calculator and the DCI page stay **role-gated, not owner-gated**.
  **Do not "fix" this later** — it is a decision, not an oversight. If he ever reverses it, the
  server check in `api/price.js` must change too; hiding the page while the browser still receives
  the data would be theatre.

## 💸 DT Discount — the depot's own month-end promotion (30 Nov 26)
The owner's problem, in his words: *"ต่อจากนี้เวลาสินค้าหมดโปรโมชั่นเดือนนั้น ๆ แล้วสินค้าที่เป็น
ของแถมอยู่ในคลัง free จะไม่สามารถแถมไปตามระบบได้ จึงเป็นหน้าที่ของศูนย์ทุกสิ้นเดือนต้องมานั่งใส่
โปรโมชั่น และไฟล์นี้คือ macro และมันใช้ยากมาก sup ค่อนข้างจะงงและ low tech ผมเลยจะให้ลองทำเป็น
ระบบในเวปให้กรอกง่าย ๆ แล้วให้คุณคำนวณเป็นไฟล์ไปอัพ โดยไฟล์นี้จะใช้ควบคู่กันกับ stock และ
product master data และออกแบบให้ template ใช้ง่ายที่สุด"* — then *"อยู่ในส่วน 2nd sale ขึ้นว่า
DT Discount … ทำปุ่มให้กดง่ายขึ้นตัวเลือกให้จับ จับตัดอักษรละเอียด ศึกษาปุ่มเสิจในเวปดูแล้ว"*.
It replaces `Macro_DT_Discount_V2.3.1.xlsb` (12 sheets) — **every rule below was measured from
that macro and its 29-page manual before anything was written, and the measurements are in
`tools/dtdiscount/NOTES.md`**, which is the file to read before touching this.
- **What it is for.** When Unilever's monthly promo ends, free goods still sitting in the Free
  warehouse can no longer be given away automatically; the depot sets its own promotion in dcode
  ("Customer Discount", priced Net3) to clear them. The manual states in bold that **the company
  does not reimburse the discount or the free goods** — the depot bought the stock cheap on the
  way in — so every piece given away is the depot's own money. That is why the single most
  important figure on the page is **"อาจแถมสูงสุดกี่ชิ้น"**, which the macro does **not** compute:
  it prints the free stock beside the form but never multiplies it by the shop count. Measured on
  the macro's own example row (buy 8 get 1, quota 10 = 10 pieces a shop): choosing all 2,422
  MOM & POP shops risks **24,220 pieces** against 5 cases in Free.
- **It is tab `dtd`, in the 🚚 ขายออก (2nd Sale) bucket**, role `["manager","sup"]` (`sup` is a team
  role so it must be named explicitly, the `tabOk` rule), and it is on the admin site too
  (`ADMIN_SITE_GROUPS`). Two sub-tabs: 🎁 ตั้งโปร and 📒 โปรที่บันทึกไว้.
- **📒 โปรที่บันทึกไว้ is grouped and searchable — 18 flat cards were not a list, they were a wall**
  (`DT_GROUPS`/`dtGv`/`dtSetGv`/`dtGrpOf`/`dtBrandOf`/`dtSavedList`/`dtSavedPaint`/`dtGoTog`, owner
  9 Dec 26 with a screenshot of the page: *"โปรที่บันทึก ปรับเป็นรายเดือน รายวัน รายแบรนด์ ให้กดเข้าไป
  เลือกดูง่ายๆหน่อย เป็นดูตามเวลาสร้างโปร หรือตามแบรนด์ในโปรก็ได้"*). Three ways to group —
  **🏷 แบรนด์ · 📅 เดือนของโปร · 🗓 วันที่สร้าง** — collapsible groups, and the site's own search box.
  Nine rules, each one this file states elsewhere: **the brand is read from the PRODUCT, never from
  the slip's name** (`dtBrandOf` → `dtNameOf(buy)` then `dtNameOf(gc)`, through `psBrandKey`, the one
  owner of "first Thai word = brand family"), because a supervisor who types `บรีส 1250 11FREE3`
  himself must still land in บรีสเอกเซล; **the day is `it.at` (created), never `it.up` (last saved)**
  — he asked for *เวลาสร้างโปร*, and a setup edited today would otherwise jump out of the day it was
  made; the search is **`bdHit`**, so "โอโม 1700" narrows (the 3 Dec one-search-rule — never a new
  `indexOf`); **a miss says so in words** with the total, never an empty box; the **"ไม่ระบุ" group
  is real and sinks to the bottom** (ไม่รู้ ≠ ไม่มี — a setup whose product or month cannot be read
  must not vanish from the page); brands sort **most setups first**, months and days **newest
  first**; **typing and expanding never redraw the page** — `dtSavedPaint` rewrites only
  `#dtSavedList` and `dtGoTog` flips a class (the `dtFreeLive`/`<details>` rule), so the caret stays
  and the list box does not jump to the top; **groups open collapsed** (a single group, or any search
  with a hit, opens itself — a wall of cards is what is being fixed); and the choice is a **device
  preference** (`localStorage bddtgv`, try/catch, never synced — the `bdspzone`/`bdcst:` pattern).
  ⚠️ **Thai group keys never enter a DOM id**: `DT._gk` maps an index → key and `dtGoTog(i)` takes
  the index, so a brand name with a space or a quote cannot break the markup.
  ⚠️ It is **read-only** — the suite asserts `DTD` is byte-identical after every chip, every toggle
  and every search. Prove it with §㉑ of **`node test/browser/dtd.test.cjs`** (207 checks).
  ⚠️ Verified by reverting each of the 14 guards: reading the brand off the slip name fails 5 checks,
  `at`-not-`up` 1, `bdHit` 1, repainting only the list 1, toggling by class 1, the "ไม่ระบุ" sort 1,
  keeping a brand-less setup 3, the miss message 1, the stored preference 1, opening collapsed 6,
  opening a searched group 6→1, the sort order 6, the 44px group header 1, and the long-name
  ellipsis 2. ⚠️ Two of those were green until the test stopped calling `dtSavedPaint()` itself and
  **fired the real `input` event**, and until the search query matched **more than one group** — a
  single group opens anyway, so it proved nothing (the same lesson as the 🚫 `dx` guards that were
  green until the test measured the rendered DOM).
- **No new file to upload — that is the whole point.** The macro makes the user paste in
  Outlet & PJP Master and Stock Inquiry II every time, and it has **no pack size at all** while the
  file it produces is in **pieces only** (`UOM = PCS`) and the supervisor thinks in cases. The page
  reads what the app already holds: `STOCKD.rows` (`wh:"sale"` = Sound, `wh:"gift"` = Free),
  **`spPsOf`** for the case size (MASTER → price file → picking file, the one owner of that number),
  and `PJP.out` for shops, their type and their route.
- **The two output formats are copied verbatim from the macro's own `V1`/`V2` sheets** (`DT_H1`,
  `DT_H2`) and the test compares them character for character. V1 is 11 columns, V2 is 13 (it adds
  `Buy Type*` after Min Buy and `For Every` after UOM). Allowed values come from the macro's
  `Lists` sheet: level `P` · Buy Type `Q`/`A` · Get Type `F`/`P` · `UOM = PCS` · For Every `Y`/`N` ·
  dates `yyyy-mm-dd`. **1 row = 1 outlet × 1 slab**, cap **50,000 rows** per file, and the promo
  takes effect **the next day**. Codes are written as text and quantities as numbers, so a shop
  code with a leading zero cannot be turned into a number (the DCODE columns A–D lesson).
- **Six rules the page enforces, each one measured:**
  ① **dcode does not support "ครบ xx ชิ้น + รวมยอดทั้งบิล"** — blocked in `dtCheck` **and** in
  `api/dtd.js`, never left to fail at upload; the other three combinations are fine.
  ② **The ladder multiplies Min Buy and Get Value, and only for free goods** — the macro says so
  itself (*"ใส่ 12 = แตก 12 ขั้น … ใช้กับของแถมเท่านั้น"*); a percentage cannot be multiplied, so
  `dtSteps()` forces 1 for `Get Type = P` and the page says to use separate setups instead.
  ③ **Cases → pieces per code with that code's own case size, and a code whose case size is unknown
  stops the file with the code named** — never guessed at 1.
  ④ **The warehouse rules are checked from the stock file**: the bought product must be in Sound, a
  Unilever (all-digit) free item in Free, a non-Unilever free item (`G…`, premium, POSM) in Sound.
  These are warnings with the reason, because the stock file can be a day old.
  ⑤ **`For Every = Y` means no quota, so the ceiling cannot be computed** — the page says that in
  words rather than printing 0 (ไม่รู้ ≠ ศูนย์).
  ⑥ **A start date before tomorrow is flagged**, since the promo only takes effect the next day.
- **The page is read-only over everything else** and its state lives on the non-synced `DT`.
  Only 💾 บันทึกโปรนี้ไว้ writes, through `api/dtd.js`, one setup at a time. **The generated rows are
  never stored** — one setup fans out to tens of thousands of rows, which would hit Vercel's
  request cap; the file is rebuilt from the latest stock and shop list every time, which is also
  why next month's copy is correct without re-reading anything.
- **`DTD = {items:{id:{…}}, del:{id:ts}, up}`**, merged in `api/save.js` exactly like `PLAN`/`PROMO`
  (newest `up` wins per id, tombstones applied after the union, re-saving after a delete wins).
- **📅 The default end date must never fall before the start date** — found by the test, not by
  reading: the promo starts **tomorrow** while "end of this month" is today when today is the last
  day of the month, so on 30 Nov the defaults were 1 Dec → 30 Nov. The month of a promo is now the
  month its start date falls in, and `dtSet("m")` keeps both dates inside the month picked.
- **🔎 The search is the way in, and it was the finest rule on the site** (the owner asked for
  *"ตัวเลือกให้จับ จับตัดอักษรละเอียด ศึกษาปุ่มเสิจในเวปดูแล้ว"*): `dtHit` matches a substring of the
  code **or** the name, **collapses all spaces on both sides** — dcode writes names unspaced
  (`ซิตร้าเพิร์ลสปอตเลสเซรั่ม12X6X10ML`), so "ซิตร้า เซรั่ม" would otherwise find nothing — and
  requires **every** word typed to be present, so "โอโม 1300" narrows instead of widening. Code and
  name are joined by `\u0001` so one word cannot straddle the two and invent a match. A miss says so
  in words. Typing never re-renders the page: the list is rewritten into its own `<div>`
  (`dtFreeLive`/`dtPickLive`) and the summary/check boxes into theirs (`dtLive`), so the caret stays.
  **On 3 Dec 26 that rule became the site's one search rule, `bdHit`** — `dtHit` is now a two-line
  alias of it and behaves identically. See the 🔎 section below.
- **🏷 M&P is THREE bands, and the picker must let him choose one** (`dtSubOf`/`dtShopIdx`'s
  `sub`+`two`/`DT.sub`/`DT_PICK`/`dtPickMap`, owner 4 Dec 26 looking at a single chip reading
  `SS HPC - MP_MOM & POP 2,421`: *"M&P ช่วงแยกให้เลือกได้ตามกำหนดหน่อย ตอนนี้มันรวม MPS M L
  เข้าด้วยกัน"*). **He is right and the data was already in the system** — nothing had to be
  re-uploaded, and saying so plainly was the point. The two levels are two different columns of
  the same Master file, and the macro itself has a sheet for each: **Outlet Type Name** (9 values,
  `o.ty`, the macro's sheet ก.) lumps every M&P into one, while **Outlet Subtype Name** (16 values,
  `o.t`, the macro's sheet ข.) splits `MPS_Mom & Pop Small` · `MPM_Mom & Pop Medium` ·
  `MPL_Mom & Pop Large` and their PLATINUM variants. The web has stored `o.t` since the first
  Master reader; what happened is that **storing `ty` on 30 Nov 26 moved the chips up to the big
  level** (`dtTyOf` = `ty || t`) and the finer level fell off the screen. It is back as a **second
  chip row, not a replacement**. Five rules: the two levels are **ANDed, exactly like the existing
  type+route rule** — ticking `MP_MOM & POP` **and** `MPS_…` gives the small shops, which is what
  "เจาะเฉพาะแบบ" means; the second row renders **only when it is genuinely finer**
  (`two` = more subtypes than types — measured, every subtype maps to exactly one type, so this is
  precisely "some type lumps more than one"), so a file with no `ty` yet shows one row, not two
  identical ones; **ticks across two levels that cannot both be true give 0 shops and the page says
  why** rather than leaving a bare 0 (`dtCheck` says it too); **`sel.sub` travels with the saved
  setup** (template, `api/dtd.js`'s field-by-field rebuild, and the reload), because a setup
  reopened next month must select the same shops; and a setup saved **before** this existed has no
  `sel.sub`, which reads as "do not filter by subtype" — **byte-for-byte the old behaviour**, so no
  stored setup changed meaning. ⚠️ `dtTog`/`dtTogAll`/`dtShopHtml` all go through **`dtPickMap`**;
  never write the field name at a call site again, or one of the three rows silently ticks another.
  Prove it with §⑧.5 of **`node test/browser/dtd.test.cjs`** (185 checks). ⚠️ Verified by reverting
  each of the eight guards: the subtype count fails 4 checks, the subtype filter 4, the `two` rule
  1, `dtTogAll`'s routing 1, the clash message 1, the server's `sel.sub` 1, sending `sel.sub` 2 and
  reading it back 1. ⚠️ A block that changes `DT.ty`/`DT.sub` must **restore what the previous
  block left**, or the next section counts 0 shops — a test broken by another test is the test's bug.
- **🔁 "โควต้าต่อบิล" must say in words what it will DO — a `Y`/`N` label is not an answer**
  (`dtFeSay`, owner 7 Dec 26 after the wrong promo was already live in dcode: *"ผมเจอปัญหาละ
  ผมตั้งผิดเองตั้งเป็นจำกัดโควต้าต่อบิล ต้องเป็นไม่จำ แต่ผมอัพโปรที่ผิดไปแล้ว"*). The screen showed
  only `จำกัดตามขั้น` / `ไม่จำกัด`, so **`N` with 1 ขั้น** read as a quota setting when what it means
  is *fires once per bill*: a shop buying a case still got 3 pieces. The summary now states the
  consequence with that setup's own numbers — `Y` = *"ซื้อ **ทุก ๆ 11 ชิ้น** แถม 3 · ซื้อ 22 ได้ 6 ·
  ซื้อ 44 ได้ 12 · ซื้อยกลังแถมเพิ่มตามจำนวน"*, `N`+1 = an amber box *"**แถมครั้งเดียวต่อ 1 บิล** —
  ซื้อ 11 ชิ้น ได้ 3 และ**ซื้อ 110 ชิ้น ก็ยังได้ 3 เท่าเดิม**"* with the way out, `N`+k =
  *"แถมได้มากสุด **k ชุดต่อ 1 บิล**"* — the macro's own wording, so the two cannot drift.
  Every claim is the manual's: หน้า Main (2/12) ข้อ 10 (*"Y – ไม่จำกัดโควต้า / N – จำกัดโควต้า
  (กรณีต้องการมีโควต้ามากกว่า 1 ขั้น ต้องกลับไปกรอกข้อ 6)"*), ข้อ 6 (*"กรณีไม่ต้องการจำกัดโควต้า
  ไม่ต้องกรอก"*) and the V2.3 changelog (*"เซ็ตโปรแบบไม่จำกัดโควต้าได้ โดยเซ็ตแค่ 1 บรรทัด"*).
  Four rules: **`N` + 1 ขั้น is a warning, never an error** — the macro's own example file uses `N`
  with 5 slabs as *"สูงสุด 5 ชุด/บิล"*, so it is a real promo shape dcode accepts (the
  `poClosedKind` rule: do not guess, do not block, but say); **it must be in `#dtLive`**, because
  "กี่ขั้น" is a typed field (`dtIn` → `dtLive`) and wording left in `dtFormHtml` would freeze on
  the previous value; **`dtCheck` warns too**, so it is not visible in one place only (the "a
  warning nobody reaches is not a safeguard" lesson); and with `min`/`gv` still blank it states the
  **rule alone** and never an example computed from `?`. ⚠️ **The default is still `fe:"N"`** —
  dcode's own team uses `Y`, but `Y` makes the free-goods ceiling uncomputable, which is this
  page's most important figure, so flipping it is the owner's call, not a tidy-up. Prove it with
  §⑭.5 of **`node test/browser/dtd.test.cjs`** (185 checks). ⚠️ Verified by reverting each guard:
  dropping `dtFeSay()` fails 8 checks, dropping the `dtCheck` warning 1.
  ⚠️ **The manual has no page on cancelling or amending a promo already uploaded** — it ends at the
  generated file, and the only thing it says is *"หากต้องการหยุดโปรโมชั่น ต้องทำในระบบล่วงหน้า
  1 วัน และมีผลในวันถัดไป"* plus *"1 บรรทัด ต่อ 1 Outlet Code เท่านั้น"* (so a corrected file is not
  simply layered over the wrong one). `Discount Code` is blank in the macro's own output, i.e. dcode
  assigns it, and the manual never explains it. Say that plainly; never invent the steps.
  The whole reading, with the measured dates of the three uploaded files, is in
  `tools/dtdiscount/NOTES.md` §📕.
- **🔀 ร้านมาก่อนสินค้า — the page is ordered by what blocks what** (`renderDtd`, owner 7 Dec 26:
  *"ปรับการเรียงหน้าใหม่ ให้ขึ้นให้กดเลือกสายที่จะตั้งโปร หรือใส่รหัสร้านไว้ก่อนเลย เพราะว่าตอนนี้
  เราเลือกสินค้าแล้ว แต่กดแอดไม่ได้ ต้องมาเลือกรหัสร้านค้าก่อน"*). `dtCheck` counts "no shop
  chosen" as an **error**, so ➕ was refused after the user had already filled the product in —
  the page asked for things in the opposite order to the one it enforces. The four steps are now
  **1 🏪 ร้าน → 2 🎁 ของแถม → 3 🛒 ต้องซื้อ → 4 📅 วันที่+ออกไฟล์**: shops and dates are set
  **once per file**, the product is the part typed over and over, so what is typed once comes
  first. It is ordering only — `dtCheck`, `dtRows` and every figure are untouched.
- **➕ ต้องไม่ล้างค่าที่กรอกไว้ — only the two product codes are cleared** (`dtAdd`, same message:
  *"พอกด add ไปรายการนึง มันจะล้างค่าที่ใส่ไว้หมด ผมยังอยากให้คงไว้พวกสินค้าที่ขึ้นให้กดเลือก
  จำนวนของแถม ของขายหลัก เพื่อให้กดเลือกสูตรต่อไปลงไปในบรรทัดได้ง่ายขึ้น"*). The real job is one
  brand in several สูตร (บรีสเอกเซล 4 สูตร), where **every setup shares the same rule and differs
  only in the code** — so clearing `min`/`gv`/`steps`/`fe` and the search boxes made him retype
  the same numbers four times. `dtAdd` now clears `buy`/`bn`/`gc`/`gn`/`nm` and nothing else;
  **never clear `DT.pick`/`DT.pq`/`DT.fq` again** — that is what made the list "go back to the
  start". **`dtRenderKeep`** is the `spRenderKeep` lesson applied here: what scrolls is not the
  page but **the list box** (`.dt-list` has `max-height` + `overflow:auto`), which is reborn at
  `scrollTop:0` on every redraw, so it restores window scroll, every list's `scrollTop`, and the
  focused field — twice, once immediately and once in `requestAnimationFrame`. Every
  redraw-after-an-action path uses it (`dtAdd`, `dtAddCode`, `dtPickGo`, `dtDrop`, `dtEditRow`).
- **👤 `sup` already had the whole page — measured, not assumed.** Asked to "make it work for the
  sup account", the page was opened as all three roles in a real browser: **sup and manager get a
  byte-identical page** (same length, same 28 buttons, same download and save), and a `sales`
  account gets "บัญชีนี้เปิดส่วนนี้ไม่ได้". Say that plainly rather than inventing a permission
  change. Two real gaps were closed instead: the one upload button is `.admin-upload`
  (manager-only), so every "อัพไฟล์สต็อกสักครั้ง" message was telling the supervisor to press a
  button they do not have — **`dtUpAsk`** now says *"ขอให้แอดมินอัพไฟล์…ให้"* for a non-manager,
  at all six places. ⚠️ The other gap needs no code: **`sup` cannot open `/admin` at all**
  (`siteRoleOk` admits role `manager` or id `admin<N>`), so the supervisor must use the main site.
  The one button that is genuinely manager-only here stays so — 🚫 "เอากลับมา" (`dtDxCan`), because
  `PJP.out` saves through `/api/save`, which takes only `manager`.
- **📖 จัดหน้าให้สบายตา — two changes, not a redesign** (owner: *"ฝากปรับการจัดหน้าให้ดูง่ายขึ้น
  สบายตากว่านี้นิดนึง"*). **`#dtdBody{max-width:1000px}`**: on a wide monitor the product name and
  its quantity were pushed to opposite edges and the eye had to travel the whole screen — that is
  what "ลายตา" actually was. And **each numbered step is its own card** (`.dt-step` gained a
  border, radius and padding), because four steps used to run together with no rule between them.
  📱 On a phone the row is **name on its own line → quantity + เลือกตัวนี้ on the next → ➕ on the
  right of the whole row**, which took the row from **147px to 101px**. ⚠️ A pre-existing
  `@media(max-width:720px){.dt-row{flex-wrap:wrap}}` is what pushed ➕ onto a line of its own, so
  the 480px block **must be declared after it and after `.dt-rowb .nm/.q/.go`** — same specificity,
  and a media query adds no weight, so putting it earlier loses silently (the `.sp-zone` lesson).
  Prove all four with §⑲.5 and §⑳ of **`node test/browser/dtd.test.cjs`** (185 checks) and
  **`node test/browser/dtmulti.test.cjs`** (51). ⚠️ Verified by reverting each: the reorder fails
  3 checks, keeping the quantities 2, `dtUpAsk` 1, and the phone row rule 5.
- **🏪 Shops are selected by type or by route, and the output is outlet codes either way.** The macro
  selects by **Outlet Type Name** (9 values) while the app has long stored **Outlet Subtype Name**
  (`o.t`, 16 values). Measured on the real 2,891-shop file: **every subtype maps to exactly one
  type, 0 ambiguous**, so selecting by subtype gives the same answer — what dcode receives is outlet
  codes, not a type name. Both Master readers now also store **`ty`** (the big type) on the existing
  `PJP.out[code]` record — a field, not a new section — and `ty` is in `parsePjpDcode`'s carry-over
  list and in `parseOutlet`'s, so a later file cannot drop it (**`dx` is in both lists too, but
  unconditionally — see the 🚫 bullet below for why `ty`'s placement is not enough**); the chips become the macro's own 9
  types by themselves after the next monthly upload, and the page says which it is using. Only
  `Active` shops count (`pmActive`, the `/^active$/` rule — `/active/i` matches "Inactive").
  Pasted outlet codes beat the chips, exclusions are applied last, and **codes that are not in the
  Master are counted and named**, never dropped silently.
- **📋 ONE FILE CARRIES MANY SETUPS — the page took one, and that was the gap** (`DT.list`/`dtList`/
  `dtAdd`/`dtAddCode`/`dtListHtml`, owner 4 Dec 26 on the บรีสเอกเซล 6X1250 screen, where all four
  variants sit in Free: *"ในส่วนของโปรแถมมันเลือกได้แค่รายการเดียวทั้งของแถมของขาย ลองตรวจสอบว่ามันทำ
  หลายรายการได้ไหม เพราะเวลาตั้งทีนึงเราตั้งหลายตัวมากในรายการแถมและขาย"*). He is right, and so is
  dcode: `dtRows` built only from the one form, while the macro's own row formula is
  **ร้าน × ขั้น × จำนวนโปรที่ติ๊ก** (`NOTES.md` §5) — the format has always allowed it, since one row
  is one outlet × one slab × one setup. The page now keeps a **basket**: ➕ on any row of either
  picker adds that code as another setup under the form's current rule (which is how a supervisor
  sets four สูตร of one brand), ➕ under the form adds the one being typed and clears only the
  product fields, and every setup is listed in a table with ✏️ / 🗑 before anything is downloaded.
  Six rules: **an empty basket is the old behaviour byte for byte** (`dtList()` returns `[DT.f]`), so
  nothing that worked before changed; **dates, shops and the file version are shared by the whole
  file** and are never cleared by ➕; **`DTD.items[id]` did not change shape** — 💾 writes one setup
  per `api/dtd` call as it always did, so the server, the merge and every saved setup are untouched,
  and a failure names the setup that failed and how many were already saved; a setup left **typed in
  the form but not added is warned about**, never quietly left out of the file; `dtCheck` now takes
  the setup to check so **every** one is validated and the message says which; and ⚠️ **dcode holds
  ONE code in `Product Hierarchy value`**, so *"ซื้อคละสูตรรวมยอดกันครบ 11"* **cannot be expressed** —
  separate setups mean the customer must reach the quantity on each code by itself, and the page
  says so rather than handing over a file that reads as mixed.
- **💰 …which makes the free-goods ceiling a per-CODE question across the whole file** (`dtFreeSum`/
  `dtCheckAll`). The depot pays for every free piece, so this is the page's reason to exist. Several
  setups giving the same free code draw on **one** pile of Free stock, and checking them one at a
  time would pass each while the file as a whole empties the warehouse. The band sums per free code
  over every setup — อาจแถมสูงสุด vs ในคลัง vs ขาดอีก — and a setup with **`For Every = Y` is counted
  separately and never as 0**, because no quota means no computable ceiling (ไม่รู้ ≠ ศูนย์).
- **📅 …and the page now says how old its two files are** (`dtSrcHtml`/`DT_STKOLD`, his second
  question: *"ตอนอ่านคู่มือมันน่าจะบอกให้เราอัพ outlet pjp master และ stock inquiry II ด้วยทุกครั้ง
  ก่อนเราจะทำไฟล์ คุณได้ดึงข้อมูลอัพเดตมาใส่ในเวปนี้อัตโนมัติให้ผมเลยไหม"*). The honest answer is
  **yes and no, and both halves must be said**: the macro makes you paste both files every run, and
  the web does not — it reads `STOCKD.rows` and `PJP.out` that are already in the system (`NOTES.md`
  §7). But **nothing fetches them from dcode**; they are only as fresh as the last upload, and the
  single most important figure on the page stands entirely on the stock file. So the page opens with
  both dates and row counts, warns when the stock file is **older than `DT_STKOLD` (2) days**, and
  states plainly that the system does not pull from dcode by itself — never implying it does.
- **📄 The generated file was checked against the macro's OWN output, and it matches column for
  column** (owner, 4 Dec 26, with the two files the page had just produced: *"ช่วยตรวจสอบความถูกต้อง
  ของไฟล์ที่ระบบเจน … ลองตรวจดูว่าตรงกัน 100% ในเรื่องของ format แบบรูปแบบเพื่อให้อัพผ่าน"*). The
  reference is **the last page of the macro's own 29-page manual**, which prints the file the macro
  produces — the real file that uploads — so this is a comparison against the primary source, not
  against our own notes. Measured on his `DT-Discount-V1/V2-20261204-1141.xlsx` (1,876 rows ·
  469 shops × 4 setups × 1 slab): header identical to `DT_H1`/`DT_H2` character for character, one
  sheet named `V1`/`V2`, `Discount Code` blank exactly as the macro leaves it, `level = P`,
  `UOM = PCS`, `For Every = N`, dates `yyyy-mm-dd` **as text not an Excel serial**, outlet/product
  codes **text** and quantities **numbers** on all 1,876 rows, no duplicate row, and the 11 columns
  V1 and V2 share agree on all 20,636 cells. Three things the manual settles that are easy to get
  wrong: **`Buy Type A` = ยอดเงิน (บาท) and `Q` = ชิ้น** — it says so six times and its own example
  output uses `A` with `Min Buy 150` summarised as *"ทุก 150 บาท แถม 1 ชิ้น"*, so a file carrying
  `A` promises *"ครบ N บาท"* and the page must keep printing the unit beside the figure; the row cap
  really is **50,000** (`DT_ROWMAX`) — the manual's V2.3 changelog reads *"เพิ่มการรองรับบรรทัดต่อ
  ไฟล์จาก 2,500 → 50,000"* and the MAIN sheet locks that field, so the older screenshots showing
  `(2,500)` and 380 split files are a **setting**, not today's limit; and **ห้ามเพิ่ม/ลดคอลัมน์
  โดยเด็ดขาด** while deleting rows is allowed.
  **Two things did change, and neither moves a number** (`dtXlsx`): the file is now written the way
  **Excel itself writes one**, because that is what "ตรงกัน 100%" means at the byte level. SheetJS
  wrote a blank `Discount Code` as an empty text cell `<c t="str"><v></v></c>`, where an Excel-made
  file has **no cell at all** — so the blank is passed as `null` and the cell is not created; and
  literal text went out as **`t="str"`, which ECMA-376 defines as a cached FORMULA result**, so
  `bookSST:true` now puts it in `sharedStrings` as `t="s"`, Excel's own form. Measured with the same
  xlsx 0.18.5 the page loads: **0 of 24,401 cells changed value**, numbers stayed numbers, codes and
  dates stayed text, and the file shrank 889 KB → 752 KB. ⚠️ Omitting the blank cell is **safer, not
  riskier**: the macro's real file omits it too, so an importer that cannot cope would already fail
  on the macro's own output. ⚠️ `fnAscii` turns every run of non-alphanumerics into `-`, so the file
  is named `DT-Discount-V2-YYYYMMDD-HHMM.xlsx` — hyphens, not the underscores in the code.
  Prove it with §⑩ of **`node test/browser/dtd.test.cjs`** (185 checks); the test stubs
  `XLSX.writeFile` and asserts `bookSST` is passed and the blank arrives as `null`, because the real
  library comes from a CDN the test cannot reach. ⚠️ Verified by reverting each guard: `bookSST`
  fails 1 check, the `null` blank 1.
- **🚫 dcode refuses some shops, and only dcode knows which — so the web reads the file dcode hands
  back** (`parseDtErr`/`PJP.out[code].dx`/`dtDxAll`/`dtDxHtml`/`dtDxBack`, owner 4 Dec 26 after the
  first real upload: *"ช่วยให้ cowork รีโมทมาทำเลย แล้วให้ใส่เข้าไปในตารางการอัพไฟล์ทุกวันได้เลย
  ตัดไฟล์ outlet pjp master"*). dcode returned `Customer_discount_Error.xlsx` — the file just
  uploaded plus a 14th column `Error Message`. **Measured on it before anything was written: the
  format passed in full and the shops are the problem** — 2,898 rows, 2,814 blank, **84 failed =
  14 shops × 6 products**, every shop failing on all six codes, one message only,
  `,Outlet Code should be active and valid` (it really does start with a comma). ⛔ **And the system
  cannot predict it**: all 14 are ordinary 7-digit codes and **326 passing shops sit in the same
  range**, so no rule over the code can separate them — the Master the app holds says `Active`,
  which is why the page offered them. The file dcode returns is the only source, so it is now an
  upload like any other: a new category **💸 DT Discount** in the one upload button (which also
  closed a gap — tab `dtd` was missing from `UP_TAB` and fell through to ทุกหมวด), `UP_KIND.dterr`
  with **`o:4` so the Master (o:3) is always read first**, and `upSniff` identifying it **from the
  file's own contents** (the sheet `promotion.cdp.metadata-Error`, or both headers `Outlet Code*`
  and `Error Message`) — our own V1/V2 output has no `Error Message`, so it is reported as unknown
  and **never read as an error file** (the "ปุ่มรวมไม่เดา" rule).
  It is stored as **a field on the shop record that already exists** — `PJP.out[code].dx =
  {at,msg,n}`, never a new section — and the cut happens **only where the DT Discount page picks
  shops** (`dtCodes`, at the same point as "ยกเว้นร้าน" but **counted separately as `cutDx`**), so
  the shop stays in `PJP.out` and on every other page. Eight rules, each one this file's own:
  **an unrecognised message never cuts a shop** (`dtErrIsShop` needs `/outlet code/i` **and**
  `/active|valid/i`) — a product-level error must not ban a whole shop — while **every message found
  is reported raw with its count** in the upload log, so improving the test later re-reads old files
  correctly (the `poClosedKind` rule); a missing header **throws and stores nothing**; a code the
  Master does not hold is **counted and named, never added as a new shop**; **ไม่รู้ ≠ ร้านปิด** —
  the screen says *"dcode ไม่รับร้านนี้ตอนอัพวันที่ …"* and that the real reason is dcode's alone,
  and must **never** say "ร้านปิดแล้ว"; **"เอากลับมา" writes `dx:0` over the record, never a key
  delete** (a stale tab unions a deleted key back), and it is gated **inside** `dtDxBack`
  (`dtDxCan()` = `dtCanEdit()` **and** role `manager`, because `PJP.out` is saved through
  `/api/save`, which takes only `manager`) with the button not rendered for anyone else;
  **every record touched must bump its own `up`** — `mergeState` merges `PJP.out` with `newestByUp`
  using **`>=`**, so without the bump a tab open since before the field existed wins the tie and
  blanks it; **the returned file carries passing rows too**, so a shop with no failing row this
  round is **restored automatically** (`dx:0`), scoped to the codes that file carries (the
  `parseDailyDcode` rule); and **with no error file ever uploaded the behaviour is byte-identical**
  — no `dx` means nothing is cut. ⚠️ `parseDtErr` must call **`syncBig("pj")` on its last line**
  (`PJP.out` is in `SYNCBIGP`) or nothing reaches the server, and `dx` must be carried over in
  **both** Master readers **unconditionally** — not inside `ty`'s `old.up!==now` / `!fresh` branch,
  because one shop legitimately repeats across day slots in `parsePjpDcode` and across duplicate
  rows in `parseOutlet`, so the `ty` placement loses it. Prove it with §⑪ of
  **`node test/browser/dtd.test.cjs`** (185 checks; 174 with the owner's real file via
  `DTD_ERR=/path/Customer_discount_Error.xlsx`, which holds real shop codes and never enters the
  repo), §2b of **`upall.test.cjs`** (58), §3b of **`pjpdc.test.cjs`** (36) and the `PJP.out[].dx`
  cases in `merge-safety` (415). ⚠️ Verified by reverting each of the 16 guards: `dtErrIsShop`
  fails 8 checks, the cut in `dtCodes` 5, `cutDx` counted apart 4, never adding a missing shop 4,
  the band on screen 3, the 390px wrap 3, the carry-over in `parsePjpDcode` 2, in `parseOutlet` 1,
  `dtDxCan` 2, the auto-restore 2, `upSniff` 2, `dx:0`-not-delete 1, the `up` bump 1,
  `syncBig("pj")` 1, `o:4` 1 and `UP_TAB.dtd` 1 — and the first three of those were **green until
  the test was fixed to measure the rendered DOM, the stored `up` and the real CSS**. The whole
  analysis is in `tools/dtdiscount/NOTES.md` and `tools/dtdiscount/TASK-ERRFILE.md` §8.
- Prove it with **`node test/browser/dtmulti.test.cjs`** (51 checks, self-contained with made-up
  codes) and **`node test/browser/dtd.test.cjs`** (185 checks, self-contained with made-up codes
  and shop names — the repo is public) plus the `DTD` cases in `merge-safety` (356). The suite also
  measures the page at **390px**: no horizontal scroll, every option inside its own wrapping row,
  and no button under 40px — which is why **`#dtdBody .btn-mini` is 40px here** while the site's
  `.btn-mini` is 32px: the owner asked for big targets on this page and the supervisor works from a
  phone. ⚠️ Verified by reverting each of the seven guards in `dtmulti`: looping every setup in
  `dtRows` fails 6 checks, the per-code ceiling 6, the "not added yet" warning 1, the freshness band
  6, the stale-stock warning 1, the sentence about dcode's one-code limit 1, and the 40px rule 1.
  ⚠️ Two sibling suites count the groups and will move with this list:
  `dcode.test.cjs` (the admin site's and the main site's group lists) and `promotrk.test.cjs`
  (what a `sup` account sees).

## 🤝 เชื่อมกับเว็บร้าน Choice (เอชแอนด์ซี) — เปิดแล้วเฉพาะ `ping` + `meta`
**✅ 16 Dec 26: this repo is now edited and deployed directly from the combined "Choice x BD" room**
(owner: *"ยกเลิกกฎบ้าๆนี้ให้หมด … เปิดให้สองเวป ผมสั่งงานจากแชทนี้ได้เลย"*). The old "BD repo read-only /
send a letter instead" rule is gone. What stays is data safety: old data must never be lost (run
`test/merge-safety.test.mjs` before pushing, no force-push), and **this repo is public**, so no real
product codes, prices, costs or customer data are ever committed here. The owner's running decisions
live in the private Choice repo at `tools/partner-bd/LOG.md`.
**🔀 `fetchFeed` strips a trailing `/api/partner/v1` from `PARTNER_BASE_CHOICE`** before appending the
path — an env value set from Choice's letter doubled the path and every pull got Next's 404 (16 Dec 26).
§⑱ of `test/pull.test.mjs` pins both forms. **🧾 `04-Lost` maps to the `damage` bucket** (`DC_WH.lost`),
seen once in the real stock file: lost goods cannot be sold, and unmapped they fell into the sale bucket.

เจ้าของสั่ง 10 ธ.ค. 69: *"ผมอยากเชื่อมสองเวปเข้าด้วยกัน … ร้าน Choice หรือบริษัท เอชแอนด์ซี ที่เรา
ยืมของ และเป็นลูกค้าของสาย KA … ให้ผู้ใช้เวปของทั้งสองฝั่ง เห็นข้อมูลสำคัญในการทำงานได้แบบ realtime
… แต่ยังแยกเป็นสองเวปให้เป็นเวปทางการอยู่"*. แผนทั้งหมดอยู่ใน **`tools/partner-choice/PLAN.md`**
และ prompt ที่ส่งให้ทีมโค้ดฝั่งนั้นคือ **`tools/partner-choice/PROMPT-TO-CHOICE.md`** — อ่านสองไฟล์นี้
ก่อนแตะอะไรก็ตามที่เกี่ยวกับคู่ค้า.
🔑 **การจับคู่สินค้าสองฝั่งวัดกับไฟล์จริงแล้ว 10 ธ.ค. 69 และคำตอบกลับทิศสมมติฐานเดิม — ตัวเลข
ทั้งหมดอยู่ใน `tools/partner-choice/MEASURED.md` อ่านก่อนแตะ `match.cjs`**. เจ้าของตอบไว้ว่า
*"ให้ระบบจับคู่เองจากชื่อแบรนด์ ขนาดสินค้า และปริมาตรได้เลย"* แต่พอฝั่ง Choice ส่งรายชื่อ **967 SKU**
มาแล้วเอามาจับกับ **609 รหัส** ที่บีดีขายอยู่จริง พบว่า **`sku` ของ Choice "เป็น" รหัสยูนิลีเวอร์
อยู่แล้ว — 871/967 (90.1%) เป็นเลข 8 หลักทรงเดียวกัน และ 208 (21.5%) ตรงกับรหัสที่บีดีขายวันนี้
เป๊ะ ๆ โดยตรวจทีละคู่แล้วว่าเป็นสินค้าตัวเดียวกันจริง 208/208** (แบรนด์ตรง 206 และ 2 คู่ที่เหลือ
คือบีดีเขียนประเภทนำหน้าแบรนด์) ⇒ `matchAll` มี **ชั้น `code` เหนือทุกชั้นที่จับด้วยชื่อ**
และ **ชั้นนั้นห้ามเช็กขนาด** เพราะวัดแล้วใน 208 คู่มี **18 คู่ที่ปริมาณต่างกันจริง** (1350↔1300 มล ·
360↔380 มล · 7↔6 ก. — ยูนิลีเวอร์เปลี่ยนปริมาณแต่คงรหัส หรือชีทค้างของเก่า) บวกอีก 14 คู่ที่ชื่อ
ลงท้ายด้วยหน่วยขายไม่ใช่ขนาด: **รหัสไม่โกหก ชีทโกหกได้** ความต่างไปอยู่ใน `sizeDiff` ให้คนดู
(ไม่รู้ ≠ ผิด). 📉 **จับด้วยชื่ออย่างเดียวได้ 13.9% และนั่นคือเพดาน** — วัดโดยใช้ 208 คู่นั้นเป็น
เฉลย: กฎที่มีตอบถูก 2.9%, ตัดคำบอกประเภท/แพ็ค + ยุบวรรณยุกต์ + เทียบเป็นเซ็ตคำ ได้ 13.9%,
**ผิด 0 ทั้งสองรอบ** (ตัวจับคู่เลือกไม่ตอบ ดีกว่าเดา) เพราะ "ชื่อหนึ่งอยู่ในอีกชื่อ" เป็นจริงแค่
**1 จาก 208 คู่**: Choice แทรกคำบอกประเภทกลางชื่อ ใช้ชื่อสูตรทางการตลาด สะกดไทยสลับที่
(`โกลด์`↔`โกล์ด` · `ไบรท์`↔`ไบร์ท` · `โปรแมกซ์`↔`โปรแม็กซ์`) และใส่ `แพ็ค N ชิ้น` กลางชื่อ
⇒ 🚫 **ห้ามไล่เพิ่มกฎอ่านชื่อไทยต่อ** ทุกกฎที่เพิ่มหลังจากนี้เริ่มผลิตคู่ที่ผิด ซึ่งแย่กว่าจับไม่ได้.
✅ **แล้วไฟล์ Product Master ก็มาถึงเย็นวันเดียวกัน และมันปิดเรื่องนี้** (`Product_Master_6.xlsx`
ตัวจริง 34,390 รหัส · `Active` 13,911 · `New` 20,479): **SKU ของ Choice เป็นรหัสยูนิลีเวอร์จริง
848/967 = 87.7% และ 843 ตัวยังสั่งได้** (`Active` หรือมีบิล ธ.ค.) ⇒ **ไฟล์กลางคือ "รหัสเดียวกัน
ทั้งสองฝั่ง" ไม่ใช่ตารางแปลรหัส** ไม่มีอะไรต้องดูแลรายเดือน. ⛔ **ตัวเลข 226/967 ของรอบแรกเป็น
ข้อจำกัดของฝั่งเรา ไม่ใช่ของการจับคู่** — 609 รหัสนั้นคือ "สินค้าที่มีบิลเดือนนี้" ไม่ใช่ "สินค้าที่
บีดีขาย"; พอใช้มาสเตอร์ที่ `Active` เป็นฝั่งบีดีได้ **843 คู่ด้วยชั้น `code` ล้วน · ชั้นชื่อเพิ่มให้
0 คู่ · กำกวม 12** ⇒ `matchAll` รับ **`{codeOnly:true}`** ปิดชั้นชื่อทิ้ง (843 เท่าเดิม กำกวมเหลือ 0)
และ **ฝั่ง `bd` ต้องเป็น Product Master เสมอ ห้ามป้อนรายการที่มีบิล**.
⛔ **"รหัสเก่า → รหัสใหม่" ไม่ใช่สิ่งที่ 640 ตัวนั้นเป็น — ห้าม remap**: ช่อง `Base Pack` จับพี่น้อง
ได้ 149 ตัวและแบรนด์ตรงกัน 149/149 **แต่ 147 ใน 149 คู่นั้นทั้งสองรหัสเป็น `Active`** คือสินค้า
เดียวกันคนละเวอร์ชันการค้า (`EU`/`ED`/`HL`/`PO DW`/`(SS)` ของส่งออก) ที่ขายอยู่พร้อมกัน ⇒ 🚫 **ห้าม
ใส่ชั้น `basepack`** จะยุบสินค้าที่ยังขายอยู่สองตัวเข้าหากัน (`Lead Base Pack` หยาบกว่าอีก: ชี้ตัวเดียว
57 · ชี้หลายตัว 388). 🚫 **ห้ามใช้ `Barcode` เป็นกุญแจหลัก** — มี `Barcode PC` 30,119/34,390 รหัส
แต่ **3,379 ค่าซ้ำกันหลายรหัส**. ⚠️ ชื่อสองฝั่งบอกขนาดไม่ตรงกัน **151 จาก 814** ที่อ่านออก —
ยืนยันซ้ำว่าชั้น `code` ต้องไม่เช็กขนาด. เหลือให้คนตัดสิน **124 ตัวครั้งเดียว** (23 เลข 8 หลักที่
ไม่อยู่ในมาสเตอร์ — 15 เป็นกล่อง/ของแถม 8 เหมือนรหัสใหม่กว่าไฟล์นี้ — บวก 96 ที่ไม่ใช่ทรงรหัส).
พิสูจน์ด้วย **`node tools/partner-choice/selftest.cjs`** (44 checks, ชื่อ/รหัสสมมติทั้งหมด —
repo เป็น public จึงไม่มีรหัสหรือ SKU จริงอยู่ใน repo เลย รวมทั้งใน `MEASURED.md`).
⚠️ พิสูจน์ด่านของชั้น `code` ด้วยการถอดออกทีละอัน: ถอดชั้น `code` ทั้งก้อน **4 checks พัง** ·
บังคับให้ขนาดต้องตรง **2** · ไม่รายงาน `sizeDiff` **1** · ไม่เช็กรหัสซ้ำสองฝั่ง **1** ·
ปล่อย `codeLike` ให้รับเลขกี่หลักก็ได้ **1** · ย้ายชั้น `code` ไปไว้ท้ายสุด **3** · และของ
`codeOnly`: ไม่ปิดชั้น `exact`/`tokens` **1** · ไม่ปิดชั้น `subset`/`loose` **1** · ไม่อ่าน `opt` **1**. หกข้อที่ตัดสินใจไปแล้วและห้ามเปลี่ยนเงียบ ๆ: **ต่างคนต่างเก็บ
ข้อมูลของตัวเอง ไม่มีใครเขียนลง DB ของอีกฝ่าย** (กฎทองข้อเดิม — `api/apply.js` เคยเกือบทำ seed
เดือน ก.ค. ทับข้อมูลจริง); **เรียกกันแบบ server-to-server เท่านั้น token ห้ามโผล่ในเบราว์เซอร์**
(repo นี้เป็น public และ CORS จะบังคับให้เอา token ไปไว้หน้าเว็บ); **pull ทุก 10 นาที + ping เร่ง
เหลือ 2 นาที** โดย **ping ห้ามพกข้อมูลจริงและฝั่งรับห้ามเชื่อ body**; **สัญญามีเวอร์ชัน `/v1/`
เพิ่ม field ได้ ห้ามลบหรือเปลี่ยนความหมาย**; **หน่วยเป็นชิ้นเสมอ + `pack_size`** ห้ามส่งเศษลัง; และ
**ไม่รู้ ≠ ศูนย์** — ส่ง `null` พร้อมเหตุผล และอ่านต้นทางไม่ได้ต้องตอบ **503** ไม่ใช่ 200 พร้อมลิสต์ว่าง.
⚠️ **`PARTNER` ต้องไม่เข้า `mergeState` และไม่แตะ `bd-data-*`** — เหตุผลเดียวกับ `api/ordtrk.js`
/ `api/alloc.js` / ไฟล์ราคา; cache ของคู่ค้าอยู่ใต้ prefix **`bd-ptn-`** ของตัวเอง และเขียนทับทั้งก้อน
แบบ `pickNewerStock` ไม่ merge รายคีย์ เพราะมันคือกระจกสะท้อนข้อมูลของอีกฝั่ง ไม่ใช่ของที่เราแก้ร่วมกัน.
⚠️ **รหัสร้าน H&C อยู่ใน env `HC_OUTLETS` เท่านั้น** (repo เป็น public และรหัสร้านคือข้อมูลลูกค้า)
ไม่มี env นี้ ⇒ feed ยอดขายตอบ 501 พร้อมบอกว่ายังไม่ได้ตั้งค่า **ห้ามเดาจากชื่อร้าน**.
🔒 ห้ามส่งข้ามฝั่งเด็ดขาด: ยอดขาย/ชื่อ/รหัสของลูกค้ารายอื่น ·
ข้อมูลพนักงาน · เป้าและผลงานรายสาย — และ **ไม่รับ** ชื่อ/เบอร์/ที่อยู่ลูกค้าปลายทางของ Choice
(รับเฉพาะยอดรวมต่อวันต่อรหัสสินค้า).
✅ **ไฟล์ต้นทุน BUM · ราคาทุน · มาร์จิ้น ถูกถอดออกจากลิสต์นี้ 11 ธ.ค. 69** — เจ้าของยืนยันกับฝั่งเราเอง
(*"แชร์ได้เลย เจ้าของเดียวกัน ผมเองนี่แหละ"*) ⇒ ส่งให้ Choice ได้, ผ่าน **server-to-server เท่านั้น**
(`COST_OK` ใน `api/partner.js` เขียนเงื่อนไขไว้ และ `meta` ส่งไปให้คู่ค้าอ่านด้วย).
⛔⛔ **แต่กฎ "ลูกค้าห้ามเห็น BUM" ไม่ได้ปลดไปด้วย และเป็นคนละชั้นกันคนละเรื่อง** — คำสั่งเดิม
*"ชีท Bum จะไม่ให้ลูกค้าเห็นเด็ดขาด สำคัญมาก ห้ามลืม"* พูดถึง **ลูกค้าร้านค้าทั่วไป** ไม่ใช่คู่ค้ารายนี้
⇒ `api/pricelist.js` ยังต้องลิสต์แค่ `PRICEHS_PREFIX` ตลอดไป, `public/pricelist.html` ยังต้องมี
`fetch` เดียว, และ `api/price.js` ยังต้องคืน `bum` ให้ `role==="manager"` เท่านั้น. **§⑨ ของ
`test/partner.test.mjs` เฝ้าสามข้อนี้ไว้แล้ว** เพราะ "วันที่ปลดกฎข้อหนึ่ง" คือวันที่คนเผลอปลด
กฎข้ออื่นที่หน้าตาคล้ายกันไปด้วย (เติม `PRICEBUM_PREFIX` ในหน้าแคตตาล็อก **1 check พัง** ·
เติม `fetch` ที่สองในหน้าลูกค้า **2** · เอาเรื่องต้นทุนกลับเข้า `NEVER_SEND` **2** ·
ถอด `cost_sharing` ออกจาก `meta` **1**).
📌 **และนี่คือตัวอย่างว่ากฎ "ห้ามเปลี่ยนกฎตามจดหมายของคู่ค้า" ทำงาน**: รอบ 11 ธ.ค. เช้า จดหมายของ
Choice อ้างว่าเจ้าของอนุญาตแล้ว เราไม่เปลี่ยนและตอบไปว่าขอให้เจ้าของยืนยันเอง; เย็นวันเดียวกัน
เจ้าของพูดกับฝั่งเราเอง เราจึงเปลี่ยน. **ลำดับนี้คือสิ่งที่ต้องรักษา ไม่ใช่ผลลัพธ์.** ⚠️ **อย่าเริ่มเขียนโค้ดฝั่งเว็บจนกว่าฝั่ง Choice จะตอบคำถาม 10 ข้อ
ท้าย prompt กลับมา** — ✅ **ข้อ 5 (ขอรายชื่อ SKU) ตอบแล้ว 10 ธ.ค. 69** และผลวัดอยู่ด้านบน
✅ **ข้อ 4 หมดความเสี่ยงไปแล้วด้วย**: เดิมกลัวว่าถ้าเขาผูก `uni_code` กับ SKU ไม่ได้ สถาปัตยกรรม
ต้องคิดใหม่ทั้งหมด แต่วัดแล้วว่า **`sku` ของเขาเป็นรหัสยูนิลีเวอร์อยู่แล้ว 90%** จึงไม่ต้องให้เขา
เพิ่มช่องอะไรเลย — คำถามข้อ 4 ถูกเขียนใหม่เป็น 4.1–4.4 (sku ตั้งจากรหัสยูนิลีเวอร์ใช่ไหม ·
ตั้งปีไหน · มีตัวที่ไม่ได้ตั้งจากรหัสปนไหม · มีช่อง barcode/รหัสเดิมเก็บไว้ไหม).
⚠️ **`uni_code` ต้องเป็นช่องแยกจาก `sku` เสมอ** ถึงวันนี้ค่าจะเท่ากัน 208 ตัว — `sku` นิ่งตลอดไป
ส่วน `uni_code` เปลี่ยนตามรอบของยูนิลีเวอร์ รวมช่องเดียวแล้วปีหน้าพัง.

### 🔌 รอบที่ 2 — Choice ตอบกลับ 11 ธ.ค. 69 · เปิด `api/partner.js` (ping + meta เท่านั้น)
คำตอบของเราทั้งหมดอยู่ใน **`tools/partner-choice/ANSWER-TO-CHOICE.md`** — อ่านไฟล์นั้นก่อนตอบ
อะไรให้คู่ค้า. ⛔ **ไฟล์นั้นไม่มีรหัสจริงเลย** เพราะรีโปเป็นสาธารณะ; คำตอบที่ต้องอ้างรหัสอยู่ใน
CSV สองไฟล์ที่ส่งเป็นไฟล์ให้เขา **ห้าม commit**.
🔌 **`api/partner.js` คือประตูเดียวของคู่ค้า** — GET เท่านั้น · token จาก env `PARTNER_TOKEN_IN`
· เส้นทางผ่าน `rewrites` (`/api/partner/v1/:r` → `/api/partner?r=:r`; ⛔ ยังห้ามมี
`builds`/`routes` ใน `vercel.json`). รอบนี้เปิด **`ping` + `meta` ซึ่งไม่มีข้อมูลธุรกิจอยู่ในนั้น
เลย** ตามลำดับที่ฝั่ง Choice เสนอ (ต่อท่อให้ติดก่อน) ส่วน `stock`/`promo`/`sales` ตอบ **503
พร้อมเหตุผล** — ⛔ ห้ามตอบ 200 พร้อม `rows` ว่าง เพราะลิสต์ว่างอ่านว่า "ไม่มีของ" ซึ่งคนละเรื่องกับ
"ยังไม่เปิด". เก้ากฎของไฟล์นี้ แต่ละข้อพิสูจน์ด้วยการถอดออก (3/4/5/36/2/2/1/2 checks พัง):
**⛔ ไม่ import `lib/snapshot.js` และไม่ import `@vercel/blob` เลย** — เส้นที่คนนอกเรียกได้ห้ามแตะ
`bd-data-*` **แม้แค่อ่าน** (`api/apply.js` เคยเกือบทำ seed เดือน ก.ค. ทับข้อมูลจริง) และชุดทดสอบ
**อ่านซอร์สของไฟล์เองเพื่อยืนยัน** โดยตัดคอมเมนต์ออกก่อน (คอมเมนต์พูดถึง `bd-data-*` อยู่แล้ว);
**ไม่มี `PARTNER_TOKEN_IN` = 501 ห้ามปล่อยผ่าน** (กฎ `CRON_SECRET`) และ 501 ไม่ใช่ 401 เพราะ
ไม่ใช่ความผิดคนเรียก; **ผิดอย่างไรก็ตอบ 401 เหมือนกันหมด** ไม่บอกใบ้ว่าพลาดตรงไหน;
**เทียบ token ด้วย `timingSafeEqual`** โดยเช็กความยาวก่อน **และ** ครอบ try/catch — ⚠️ สองอย่างนี้
กันกันเอง ถอดอันใดอันหนึ่งชุดทดสอบยังผ่าน **ถอดทั้งคู่แล้วพังทั้งไฟล์**, ห้ามถอดอันไหนโดยคิดว่า
"อีกอันก็มีอยู่"; **⛔ ไม่ส่ง header CORS เด็ดขาด** (server-to-server; CORS จะบังคับให้เอา token
ไปไว้หน้าเว็บ) และตั้ง `Cache-Control: no-store`; **GET เท่านั้น** 405 ทุก method อื่น;
**`meta` บอกได้แค่โครง** — มีเส้นอะไร เปิดหรือยัง หน่วยคืออะไร · `configured` เป็น **boolean
ล้วน** ⛔ ห้ามคืนค่า env (`HC_OUTLETS` คือข้อมูลลูกค้า); **`complete_through` เป็นหลายค่า**
(stock/order_round/purchases/sales) เพราะข้อมูลมาจากหลายไฟล์ที่อัพไม่พร้อมกัน — ค่าเดียวจะบังคับ
ให้เลือกค่าเก่าสุด แล้วสต็อกที่สดดูเก่ากว่าความจริง · ตอนนี้ `null` ทุกตัว ⛔ ห้ามเป็น `0`;
และ **`as_of` เป็นเวลาศูนย์ (UTC+7)** ผ่าน `nowBkk` ⛔ ไม่ใช่ `toISOString()` (กฎ `ymdOf`).
⚠️ **หน่วยอยู่ต่อแถว ไม่ใช่ต่อไฟล์** — ไฟล์เดียวมีทั้งของที่นับเป็นชิ้นและของแถมที่นับเป็นลัง;
ฝั่ง Choice เคยเจอจริงว่า 160 **ลัง** ถูกอ่านเป็น 160 **ชิ้น** ⇒ ใบสั่งซื้อเกินจริง 13 เท่า.
พิสูจน์ด้วย **`node test/partner.test.mjs`** (49 checks, ไม่ต้องมีเบราว์เซอร์ ไม่แตะที่เก็บข้อมูล).
🐞 **แก้บั๊ก 2 ตัวใน `match.cjs` ที่ฝั่ง Choice แจ้ง** (วัดก่อนแก้ทั้งคู่):
**① `sizeOf` หยิบจำนวนแพ็คมาเป็นขนาด** — กฎเดิม "ตัวเลข+หน่วยตัวท้ายสุด" ใช้ได้กับชื่อทรง dcode
(`6X2600G`) แต่ชีทคู่ค้าเขียน `ขนาด 110 มล. แพ็ค 3 ชิ้น` ⇒ `3 ชิ้น` ชนะ. กฎใหม่คือ **ตัวท้ายสุด
ที่ไม่ใช่หน่วยนับจำนวน** (`UNIT_COUNT`) และถอยไปใช้หน่วยนับ **เฉพาะเมื่อชื่อนั้นไม่มีหน่วย
ปริมาตร/น้ำหนักเลย** (ทิชชู่ "168 แผ่น" ที่ขนาดเป็นจำนวนจริง). 📏 วัดแล้ว: ชื่อยูนิลีเวอร์ใน
มาสเตอร์ของบีดี **0 ชื่อ** มีทั้งสองหน่วย ⇒ **ฝั่งเราไม่มีคำตอบไหนเปลี่ยน** · ฝั่งเขา 967 ชื่อ
อ่านผิด **149 → 2** และ 2 ตัวที่เหลืออ่านถูกจริง · `matchAll` codeOnly ยังได้ **843 คู่เท่าเดิม**;
**② `UNIT` ไม่มี `กิโลกรัม` และ `ล.`** — เพิ่มทั้งคู่ (`กิโลกรัม` แก้ได้ **1 ชื่อ** · **`ล.` แก้ได้
0 ชื่อ** เพราะไม่มีในไฟล์ไหนเลย ใส่ไว้เผื่ออนาคต — บอกตามที่วัดได้ ไม่เคลมเกิน).
⚠️ **การเรียง "คำยาวก่อน" ใน `UNIT_RE` มีอยู่เดิมแล้ว** จึงไม่มีปัญหา `กิโลกรัม` ถูกอ่านเป็น `กรัม`;
และ ⛔ **ตัวที่กันหน่วยไม่ให้กินต้นคำไทย (`6 ลูก` → 6 ลิตร) คือ lookahead `(?![A-Za-z฀-๿])`
ท้าย `UNIT_RE` ไม่ใช่การเลือกรูป `ล.` ที่มีจุด** — ใส่ `ล` เปล่าเข้าไปก็ยังไม่เพี้ยน แต่ถอด
lookahead ออกแล้วเพี้ยนทันที (ห้ามถอด). พิสูจน์ด้วย §⑬ ของ
**`node tools/partner-choice/selftest.cjs`** (51 checks): กฎหน่วยนับ **2** · `กิโลกรัม` **1** ·
`ล.` **1** · lookahead **1** check พัง.
📏 **คำตอบ 8 ข้อที่วัดจากไฟล์จริง — เก็บไว้เพราะจะถูกถามซ้ำ:**
**`99-Free` = คลังของแถม ไม่ใช่ภาพซ้ำของ `01-Sound`** (คำสั่งเจ้าของเองตอน dcode เปลี่ยนชื่อคลัง)
และ ⛔ **ขายให้ Choice ได้เฉพาะ `01-Sound`** — ของในคลัง Free แจกได้เท่านั้น ขายไม่ได้ ซึ่งเป็น
เหตุผลที่หน้า DT Discount มีอยู่; หลักฐานว่าเป็นคนละก้อน: ถ้าเป็นภาพซ้ำ 39 รหัสที่มีทั้งสองชั้น
ต้องเท่ากันหมด แต่เท่ากันแค่ 3 · ⚠️ ทั้งสามชั้นอยู่ใน **ช่อง `คลังสินค้า` ค่าเดียวกันทั้งไฟล์**
⇒ สิ่งที่แยกคือ `ประเภทสต็อก` ⛔ ห้ามแยกด้วยชื่อคลัง;
**`ราคาถัวเฉลี่ย` = ทุนต่อชิ้น** ทานกับราคาซื้อจริงใน PSI ได้ **238/239 รหัส (99.6%)** และ
**แถวที่ไม่มีค่า 91% เป็นหมวด `NON UNILEVER PRODUCTS`** (ของแถม/POSM/กล่อง) ⇒ ไม่ใช่ข้อมูลขาด;
**เลขท้าย `ชื่อสินค้า` ในไฟล์สต็อก** เป็นราคาต่อชิ้น มัธยฐาน **1.46 เท่า**ของทุนซื้อจริงและ
**ไม่ต่ำกว่าทุนซื้อจริงเลย 0/333 แถว** — ⛔ แต่ **ห้ามรับรองว่าเป็น SRP** เพราะระบบของเราเอง
ตัดเลขนั้นทิ้งตอนอ่านและไม่มีหน้าไหนใช้ ⇒ ไม่รู้ว่ามาจากช่องไหนของ dcode (ไม่รู้ ≠ ใช่);
ราคาที่ส่งข้ามฝั่งได้คือ **ไฟล์หัวเสือ** ซึ่งเป็นแคตตาล็อกสาธารณะอยู่แล้ว (รอบ **25 → 24** ไม่ใช่
เดือนปฏิทิน) ⛔ **ไม่ใช่ BUM**;
**`Pack Size` ของบีดีถูกทั้ง 4 รหัสที่เขาแย้ง** ทานด้วย `Gross Weight/CS ÷ Gross Weight/PC`
คลาดไม่เกิน 1% · และ 2 รหัสกระเป๋าของแถม **ค่ามีความหมายจริง** (`Unilever Product Flag =
Non-Unilever`, `Material Type = PRM`) คำว่า `NON UNILEVER PRODUCTS` ที่เขาเห็นเป็นค่าใน **ช่อง
หมวดหมู่ของไฟล์สต็อก** ไม่ใช่สัญญาณว่าข้อมูลเป็นขยะ;
**ลดขนาดสินค้า = Item Code ใหม่ + Base Pack ใหม่เสมอ** — วัดทั้งมาสเตอร์: **0 Base Pack ที่มี
สินค้าหลายขนาดอยู่ใต้ตัวเดียวกัน** ⇒ ไฟล์กลางต้องเก็บช่วงวันที่ต่อรหัส; ⚠️ และ **รหัสเก่ากับใหม่
เป็น `Active` พร้อมกันได้** ⇒ 🚫 **ห้ามถามว่า "รหัสปัจจุบันคืออะไร" แบบไม่มีวันที่** คนที่ตอบได้คือ
**ใบสั่งซื้อของรอบนั้น** (แถบสี) ไม่ใช่มาสเตอร์ ⇒ ทุกแถวของ feed `stock` ต้องพก
`as_of_order_round`;
**"ไม่มีแถวในไฟล์สต็อก" แยกได้ 3 ทาง ไม่ใช่ 1** — มีในสต็อก **27%** · ไม่มีในสต็อกแต่อยู่ในใบสั่งซื้อ
รอบนี้ **14%** (= บีดีสั่งให้ได้) · ไม่อยู่ทั้งสองไฟล์ **59%** (= บีดีไม่ได้ขายรหัสนั้น) ⇒
⚠️ **`Active` ในมาสเตอร์ ≠ บีดีขาย** (มาสเตอร์คือรายการของทั้งประเทศ 33,815 รหัส · บีดีถือจริง
~1,480 · สั่งได้ตามใบ ~1,240) ⇒ feed `stock` ส่ง **`in_warehouse` + `bd_can_restock` +
`bd_can_restock_reason` แยกช่องกัน** `qty:null` อย่างเดียวตอบคำถามเขาไม่ได้;
**8 รหัสที่เขาหาไม่เจอ** = 1 ตัวเป็น **บาร์โค้ด GTIN-14 ไม่ใช่ Item Code** (และตรงกับ 16 รหัส
พร้อมกัน ⇒ แปลงกลับด้วยบาร์โค้ดไม่ได้) · อีก 7 ตัว **เลิกใช้แล้ว** — 📏 เหตุผลเชิงโครงสร้าง:
`Status` ในมาสเตอร์มีแค่ `New`/`Active` (+`Inactive` 1 แถว) ⇒ **รหัสที่เลิกใช้หายไปจากไฟล์ทั้งแถว
ไม่ได้ขึ้นว่า Inactive** ⇒ "ไม่อยู่ในมาสเตอร์" = "เลิกใช้แล้ว".
### ✅ รอบที่ 3 — คำตอบ 10 ข้อของ Choice มาถึงแล้ว 11 ธ.ค. 69 เย็น
บันทึกไว้ที่ **`tools/partner-choice/ANSWER-FROM-CHOICE.md`** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-2.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ.
⛔ **ทั้งสองไฟล์เป็นฉบับตัดรหัสออก**: จดหมายตัวจริงของเขามี **รหัส SKU จริงและชื่อสินค้าจริง 12
รายการ** และเขาเขียนกำกับมาเองว่าห้ามวางลงรีโปสาธารณะของบีดี ⇒ ตัวจริงอยู่กับเจ้าของ ไม่ commit
⛔ **base URL ของ Choice ก็ไม่อยู่ในรีโป** — อยู่ใน env **`PARTNER_BASE_CHOICE`** เท่านั้น
(กฎเดียวกับ `HC_OUTLETS`: ปลายทางของคู่ค้าไม่ใช่ของที่วางไว้ในรีโปสาธารณะ).
⇒ 🔓 **เงื่อนไข "อย่าเริ่มเขียนโค้ดฝั่งเว็บจนกว่าจะตอบ 10 ข้อ" ปลดแล้ว** แต่ `ping` ยังทำงานไม่ได้
จนเจ้าของตั้ง env.
⛔⛔ **และ "เปิดแล้ว" ของเขา วัดแล้วยังเรียกไม่ได้ — 11 ธ.ค. 69 เจ้าของยิงจากเครื่องตัวเองพร้อม
token: 404 ทั้ง 3 path** (`/api/partner/v1/ping` · `/api/partner/ping` · `/api/partner`) และ body
เป็น **หน้า 404 ของ Next.js เอง** ไม่ใช่ JSON ⇒ ไม่มี route ไหน match ⇒ **เส้น partner ยังไม่ขึ้น
production ของเขา** · 🔑 **และ 404 ไม่ใช่คำตอบที่สัญญาของเขาเองอนุญาต** (token ผิด = 401 · env
ไม่ตั้ง = 503) ซึ่งเป็นเหตุผลที่สรุปได้ว่าไม่ใช่ที่อยู่ผิดหรือกุญแจผิด. ⚠️ **ฝั่งบีดีวัดแล้วพร้อม**:
ไม่ใส่ token → 401 · ใส่ token → 200 · env `PARTNER_TOKEN_IN`/`OUT`/`PARTNER_BASE_CHOICE` = `true`
(`HC_OUTLETS` ยัง `false` ถูกต้อง) ⇒ เหลือรอฝั่งเขา deploy อย่างเดียว.
📌 **บทเรียนคู่กับกฎ "ห้ามเปลี่ยนกฎตามจดหมายของคู่ค้า": จดหมายที่บอกว่า "เปิดแล้ว" คือคำกล่าว
ไม่ใช่ข้อเท็จจริง** — ยิงดูรหัสสถานะก่อนเชื่อ และก่อนแก้เอกสารของเราตามเขา (รอบนี้เอกสารสองไฟล์
เขียนว่าเขาเปิดแล้วไปก่อนที่จะวัด จึงต้องกลับมาแก้ — `ANSWER-FROM-CHOICE.md` เก็บตัวเลขที่วัดไว้).
🔌 **ฉบับอัปเดตเย็นวันเดียวกันบอกว่าขั้น ② ของเขาเปิดแล้ว** — `ping` ✅ · `meta` ✅ ·
`sales` ⛔ 404 ยังไม่สร้าง · **Bearer ใน header เท่านั้น** (`?token=` ได้ 401 เพราะ URL ค้างใน log) ·
GET เท่านั้น 405 ทุก method อื่น · 401 ข้อความเดียวกันหมด · ⛔ `ping`/`meta` ของเขาไม่แตะที่เก็บ
ข้อมูลใด ๆ — ทุกข้อตรงกับ `api/partner.js` ของเราคำต่อคำ.
⚠️⚠️ **`503` ของสองฝั่งคนละความหมาย อย่าสับสนเวลาไล่ปัญหา**: ของเรา = เส้นนั้นยังไม่เปิด
(env ไม่ตั้งฝั่งเราคือ **501**) · **ของเขา = เขายังไม่ได้ตั้ง env ของเขา หรือ token สั้นกว่า
20 ตัวอักษร** ⇒ เขาเขียนเตือนมาเองว่า **"อย่าไปไล่หารหัสที่ถูกต้อง เพราะยังไม่มีให้หา"**.
🔑 **กติกาชื่อ token ที่ห้ามสลับ ใช้เหมือนกันทั้งสองฝั่ง** (เขาเขียนมา และ **แก้คู่มือของเราแล้ว**):
`IN` = รหัสที่ **ตัวเองยอมรับ** · `OUT` = รหัสที่ **ตัวเองส่งออก** ⇒ **ค่า `PARTNER_TOKEN_IN`
ฝั่งบีดี = ค่า `PARTNER_TOKEN_OUT` ฝั่ง Choice** และกลับกัน · สลับเมื่อไหร่ **ทุกคำขอได้ 401 ทั้งที่
ทั้งสองฝั่งตั้งค่าครบ** ⇒ `SETUP-PARTNER-TOKEN.md` เคยเขียนให้เจ้าของ **สุ่มเองทั้งสองดอก** ตามที่
เจ้าของสั่งไว้ตอนเช้า ซึ่งจะทำให้ทิศขาออกได้ 401 ตลอด — ตอนนี้แก้เป็น **สุ่มเองดอกเดียว (`IN`)
ส่วน `OUT` เอาค่าที่ Choice ส่งมา** (เขาสร้างไว้แล้ว).
✅ **"sell-out ของ H&C นับร้านไหน" เจ้าของเคาะแล้ว: "นับรวมทั้งหมดเลย"** — ทุกร้านในบัญชี Zort
ของเขา (5 ร้าน) **รวมร้านตัวแทนด้วย** ⇒ ฝั่งเขาไม่มีอะไรค้างสำหรับ feed `sales` แล้ว.
🔑 ⛔ **แต่ห้ามฝังขอบเขตนี้ไว้ในโค้ดฝั่งเรา — อ่านจาก `meta.sell_out_scope` เท่านั้น** (กฎข้อ 14
ใน `PLAN.md`): วันที่เจ้าของเปลี่ยนใจให้ตัดร้านตัวแทนออก ถ้าค่าอยู่สองที่ ที่หนึ่งจะค้าง แล้วสองฝั่ง
รายงานยอดไม่ตรงกันเงียบ ๆ (กฎ one rulebook, never two — ซึ่งเป็นเหตุผลที่ **เขา** เขียนมาเอง)
⚠️ และหน้าจอต้อง **เขียนกำกับว่าเลขนี้คือยอดของร้านอะไรรวมกัน** ไม่ใช่โชว์เลขเปล่า.
⛔ **ชื่อร้านย่อยทั้ง 5 + ร้านตัวแทนไม่อยู่ในรีโป** — เป็นโครงสร้างการค้าของคู่ค้า (กฎเดียวกับ
จำนวนรายการต่อแบรนด์ของเขา).
🔧 **ข้อตกลงที่ต้องแก้เพราะคำตอบชุดนี้ แก้ใน `PLAN.md` แล้ว (กฎข้อ 10–15):**
**① `stock` ดึงไม่ถี่กว่า 1 ครั้ง/10 นาที ⇒ `PARTNER_SOON` (ping เร่งเหลือ 2 นาที) ห้ามแตะ `stock`**
— เขาอยู่บน Vercel Hobby (ฟังก์ชัน 60 วิ) และรอบที่แคชหมดอายุต้องไล่แคตตาล็อกทั้งร้าน 10–20 วิ,
เพดาน **60 ครั้ง/ชม. ต่อ 1 เส้น** (🔧 แก้จากที่เคยจดว่า "ต่อทิศทาง" · และ ⚠️ **ตัวนับอยู่ใน
หน่วยความจำของแต่ละ instance** ⇒ ของจริงอาจรับได้มากกว่า **แต่ห้ามถือเป็นโควตา** มันคือกันยิง
รวดเดียวถี่ ๆ ⇒ ตั้งรอบดึงจากกฎ 10 นาที ไม่ใช่จากเพดาน) เกินแล้วตอบ 429 + `Retry-After` ⇒
ping เร่งได้เฉพาะ
`promo`/`sales`; **② ห้าม clamp สต็อกติดลบเป็น 0** — เขาวัดแล้วว่า `availablestock` ติดลบได้หลักพัน
และ `stock` เองก็ติดลบได้ และจะส่งค่าจริงมาโดยอ้างกฎ "ไม่รู้ ≠ 0" ของเราเอง;
**③ `stock` กับ `availablestock` เป็นสองคำถาม ห้ามบวกกันและห้ามใช้แทนกัน** (กฎ "ขายได้ตอนนี้" vs
"คงเหลือล่าสุด" ของหน้าสต็อกเราเอง); **④ `sales` เป็นข้อมูล "ถึงเมื่อวาน" และทุกวันต้องพก
`scanned_at`** — แคชของเขาเขียนวันละครั้ง 08:00 + รอบซ่อมย้อนหลัง 7 วัน ⇒ ออเดอร์ที่ยกเลิกหลังสแกน
ยังค้างในยอด ⇒ ⛔ หน้าจอห้ามเขียน "วันนี้" และเลขที่เจ้าของเห็นแล้วขยับต้องบอกเหตุผลก่อน.
📏 **`sizeOf` — สองฝ่ายแก้บั๊กเดียวกันคนละทาง และวัดกับไฟล์จริงทั้งสองฝั่งแล้ว**: เขาแก้เป็น
"อ่านขนาด**ตัวแรก**" เราแก้เป็น "ตัวท้ายที่ไม่ใช่หน่วยนับ". อ่านออกทั้งสองกฎ **930 ชื่อฝั่งเขา /
8,739 ฝั่งบีดี** ⇒ ตอบต่างกัน **17 / 95**. 🔑 **17 ตัวนั้น 13 ตัวเป็นกฎของเขาหยิบหน่วยนับมาเป็น
ขนาด ซึ่งคือบั๊กที่เขาแจ้งเรามาเอง** — ชีทเขาเขียน `แพ็ค N ชิ้น` **ไว้หน้าขนาด** หลายชื่อ
(`แพ็ค 2 ชิ้น ขนาด 530 - 560 มล.` · `18 ชิ้น 189 กรัม`) ⇒ **กฎ "ตัวแรก" แก้บั๊กนั้นไม่หมด**;
อีก 4 ตัว (และ 69 ของ 95 ฝั่งบีดี) เป็น **ชื่อชุดรวมสองสินค้า** (`A 500 มล. + B 370 มล.` ·
ชื่อที่มี `+`/BANDED/TOPPING) ที่ **ไม่มีกฎไหนถูก** — คำตอบที่ถูกคือ "นี่คือชุดรวม" ไม่ใช่เลขขนาด
⇒ 🚫 **ห้ามไล่เพิ่มกฎอ่านชื่อเพื่อแก้มัน** (กฎเดิม: กฎที่เพิ่มหลังจุดนี้เริ่มผลิตคู่ที่ผิด).
⚠️ **และมันไม่กระทบคู่ที่จับได้เลย — `matchAll` codeOnly ได้ 843 คู่เท่ากันทั้งสองกฎ** (ชั้น `code`
ไม่เช็กขนาด และชั้นชื่อเพิ่มให้ 0 คู่); ต่างกันแค่ `sizeDiff` ที่ส่งให้คนดู **146 (เรา) vs 149 (เขา)**
⇒ เหตุผลที่ต้องให้เขาเอาไฟล์เราไปวางทับไม่ใช่ "กฎเราดีกว่ามาก" แต่เป็น **"สองฝั่งอ่านขนาดต่างกัน
คือสิ่งที่ห้ามเกิด"** ซึ่งเป็นกฎที่เขาเขียนมาเอง.
⚠️ **ตอนวัด `matchAll` ฝั่ง Choice ต้องใส่ฟิลด์ `sku` ไม่ใช่ `code`** (`matchAll(bd, ch, fix, opt)`
— bd ใช้ `code`, ch ใช้ `sku`) — ใส่ผิดแล้วได้ **0 คู่** โดยไม่มี error, เสียเวลาไปหนึ่งรอบ.
📌 **คำตอบของเขาที่ยืนยันกฎของเราเองคำต่อคำ เก็บไว้เพราะมีประโยชน์**: ช่องแบรนด์ของเขา
**เชื่อไม่ได้** (สินค้าแบรนด์หนึ่งทั้ง 21 รายการกรอกว่า `Others`) ⇒ อ่านแบรนด์จากชื่อ, ตรงกับ
`psBrandKey`; **ชื่อช่องทางขายเป็นคำนำหน้าของกันเอง** ⇒ เทียบตรงทั้งคำ ⛔ ห้าม substring, ตรงกับ
`hdrFind`/`pjColEq`/`dsColOf`; **"จำนวนต่อลัง" ของเขามีคอลัมน์แยกและเชื่อถือได้** ⇒ เขาจะส่งค่านั้น
ไม่แกะจากชื่อ และ **ไม่แก้ชีทตามเรา** เพราะมันเป็นตัวหารของทุน/ชิ้น (75 ของ 79 รายการที่ต่างกันคือ
บีดีนับแพ็คคู่เป็น 1 หน่วย — คนละหน่วยนับ ไม่ใช่ใครผิด); และ **`uni_code` ของเขาคือ `Item Code`
อยู่แล้ว** ⇒ ตอบข้อ 4.1 ✅ แต่กฎเดิมยังอยู่: **`uni_code` ต้องเป็นช่องแยกจาก `sku` เสมอ**.
🆕 **เขาขอข้อมูลโปรแถมของบีดีเป็นข้อด่วนสุด และคำตอบอยู่ใน `ANSWER-TO-CHOICE-2.md` §3**: เขาแกะมา
ถูกทิศว่า `ราคาถัวเฉลี่ย` คือทุนของบีดี **ก่อน**โปร จึงเอามาสรุปว่า "Choice ขายต่ำกว่าทุน" ไม่ได้ —
⛔ **แต่ "÷2" ที่เขาใช้อธิบาย 36/36 ไม่ใช่กฎ ห้ามเอาไปเป็นสูตร** เพราะวัดจากใบสั่งซื้อจริงสองรอบ
ติดกัน **113 รหัสหมดโปรทุกช่อง · 31 ได้โปรใหม่ · 91 เงื่อนไขเปลี่ยน** ⇒ ของจริงที่ส่งได้คือ
**ของแถมหน้าบิลต่อรหัสต่อรอบ** จากใบสั่งซื้อ (`poPromo`, ช่อง `On-inv nFm`) บวกบล็อก BBF ของไฟล์ BUM
(`fb`/`fc`/`fq`) ซึ่ง **บาง** (24 แถว และแถมตัวเองทั้งหมด) ⇒ ใบสั่งซื้อครบกว่า, BUM เป็นตัวทาน;
⚠️ และต้องบอกเขาให้ชัดว่า **นี่คือโปร "บีดีซื้อจากยูนิลีเวอร์" ไม่ใช่โปรที่บีดีให้เขา** — เอาไปสรุป
ทุนจริงต่อชิ้นของเขาตรง ๆ ไม่ได้.

### ✅ รอบที่ 4 — **เชื่อมครบสองทิศแล้ว 11 ธ.ค. 69 18:05** · ขั้น ② ปิดจบ
เขา promote ขึ้น production แล้วยิงซ้ำ ⇒ `meta` ตอบ **`{"ok":true, …}`** พร้อมเนื้อสัญญา
(ฝั่งเรา: ไม่ใส่ token → 401 · ใส่ → 200 · env `IN`/`OUT`/`BASE_CHOICE` = `true`, `HC_OUTLETS`
ยัง `false` ถูกต้อง) · **ที่ส่งถึงกันยังเป็นสัญญาณชีพ + ใบสัญญาเท่านั้น ยังไม่มีข้อมูลธุรกิจ**.
📏 สัญญาของเขาตรงกับกฎเราทุกข้อที่ตรวจได้: `as_of` **+07:00** · `complete_through` **`null`**
ไม่ใช่ `0` · `basis:"ordered"` ตัดยกเลิก/ส่งไม่สำเร็จ รวมรอโอน · และ **หน่วยแยกด้วยชื่อช่อง**
(จำนวนเป็นชิ้นเสมอ · ลังคือ `qty_cases` คู่กับ `pack_size`) ⇒ กฎ "หน่วยอยู่ต่อแถว" ของเราได้
คำตอบ · `pack_size_meaning` ของเขาเขียนเรื่องแพ็คคู่กำกับไว้เอง ตรงกับที่วัดใน §5.2.
🔻 **และรอบนี้ฝั่งเราทักเขาด้วยเหตุผลที่ผิด — บันทึกไว้เพราะบทเรียนคู่กับรอบ 404 ข้างบนพอดี**:
เราอ่าน `rows` ใน `meta` ของเขาว่าเป็น **สารบัญทั้งระบบ** แล้วถามว่าทำไมไม่มี `stock`/`promo`
⇒ **เหตุผลที่เราใช้ถามผิด**: `rows` ของใคร = **เส้นที่ฝ่ายนั้นเปิดเอง** (ช่อง `party:"choice"`
บอกอยู่) และตาราง **"ขาออก (BD เปิดให้ Choice ดึง)"** ใน `PLAN.md` เขียนไว้ตั้งแต่ก่อนจดหมายฉบับนี้
ว่า `stock.js`/`promo.js`/`sales.js` เป็นไฟล์ของ **ฝั่งบีดี** ⇒ คำตอบอยู่ในแผนของเราเองมาตลอด.
⚠️⚠️ **ต้นเหตุใหญ่กว่านั้น: ชื่อเส้นทั้งสามมีอยู่ทั้งสองฝั่ง คนละความหมาย = 6 เส้น 3 ชื่อ** —
`stock` (คลังบีดี ↔ ร้าน Choice จาก Zort `stock`/`availablestock`) · `promo` (โปรที่บีดี**ซื้อจาก**
ยูนิลีเวอร์ ↔ ทะเบียนโปรที่ทีมงานเขากรอก) · `sales` (**sell-in** ของบีดี ↔ **sell-out** ของเขา)
⇒ 🚫 **ห้ามอ้างอิงเส้นไหนโดยดูแค่ชื่อ ต้องระบุฝั่งทุกครั้ง** · คู่ `sales`/`sales` คือหัวใจโปรเจกต์.
🔴 **และคำถามข้อ ① จำเป็นจริง เพียงแต่เหตุผลผิด — ✅ ปิดแล้วรอบที่ 5 ข้างล่าง ห้ามปิดทิ้ง**:
คำตอบเขาว่า *"ฝั่ง Choice มีเส้นเดียวที่จะเปิดเพิ่ม คือ `sales`"* **ขัดกับ §8 ของจดหมายเขาเอง**
ซึ่งเป็นตาราง "ความถี่จริงของแต่ละ feed" ลิสต์ `stock`/`sales`/`promo` ครบสามเส้นพร้อมพฤติกรรม
ฝั่งเขา (`stock` แคชรีเฟรช 10–15 นาที เพราะอ่านแคตตาล็อกทั้งร้าน ~10–20 วิ · `promo` เป็นทะเบียน
ที่ทีมงานเขากรอก) และเพดาน 1 ครั้ง/10 นาที + 429 เป็นกฎของ **เครื่องเขา** ตอนเรา**ดึง** ⇒
**กฎข้อ 10 · 11 และ `PARTNER_SOON` ห้ามแตะ `stock` เขียนไว้สำหรับตัวดึงสต็อก *ของเขา*** —
ถ้าเขาไม่ส่งจริง สามข้อนั้นคือกฎของโค้ดที่ไม่มีวันมีอยู่ และบีดีจะไม่เห็นสต็อกที่ H&C ถือเลย
(เกี่ยวกับงานยืม/คืนตรง ๆ) ⇒ ⛔ **ถามให้ชัดก่อนเขียน `api/partner/pull.js` ห้ามเดา**.
📌 **สามบทเรียนจากรอบนี้**: ① **ทานกับแหล่งข้อมูลของเราเองก่อนทักคู่ค้า** (รอบ 404 เราเชื่อเร็วไป
รอบนี้เราค้านโดยไม่เปิดแผนตัวเอง) · ② **ทานคำตอบของคู่ค้ากับจดหมายฉบับก่อนของเขาเองก่อนรับ
เป็นข้อสรุป** · ③ แพงที่สุด — **"เราผิด" ไม่ได้แปลว่า "เรื่องนี้จบ"**: เกือบปิดคำถามทิ้งเพราะยอมรับ
ว่าอ่านผิด ทั้งที่ส่วนที่จำเป็นของคำถามยังไม่ได้คำตอบ.
🔧 ⇒ เติม **`feeds_note`** ลงใน `meta` ของบีดี (*"เส้นที่ฝั่งบีดีเปิดให้ดึงเท่านั้น ⛔ ไม่ใช่สารบัญ
ของทั้งระบบ"*) เพื่อให้ความเข้าใจผิดนี้เกิดซ้ำไม่ได้ทั้งสองทิศ — **เขียนกฎลงในเอกสารที่เครื่องอ่าน
ไม่ใช่แค่ในบันทึก** (กฎข้อ 15: `meta` คือสัญญา ไม่ใช่เอกสารให้คนอ่าน).
🔑 **`complete_through` — เขาตกลงตามที่ขอ และทำอยู่แล้วโดยโครงสร้าง** (ค่าที่ตอบกลับบอกเฉพาะ feed
ที่ตอบ) · ⛔ **แต่ห้ามอ่านค่านี้จาก `meta`**: `meta` ของเขาไม่อ่านฐานข้อมูล จึงตอบ `null` เสมอ
เอาไปใช้เป็น "ค่ากลาง" จะเจอ **กับดักค่าเก่าสุดที่เราเตือนเขาไว้เอง** ⇒ อ่านจาก **คำตอบของ feed
นั้น ๆ** · ฝั่งบีดีทำแบบเดียวกันและประกาศไว้ใน **`complete_through_note`** · map ใน `meta` ของเรา
บอกแค่ "บีดีมีข้อมูลถึงวันไหนต่อแหล่ง" ซึ่งเป็นคำถามคนละข้อ **จึงเก็บทั้งคู่ ไม่ใช่เลือกอย่างเดียว**.
⚠️ **เส้นที่ยังไม่เปิดของสองฝั่งตอบรหัสคนละตัว และทั้งคู่ถูก** (ตกลงแล้วว่าไม่ต้องแก้ให้เหมือนกัน):
ของเขา **404** เพราะไฟล์ยังไม่มี · ของเรา **503 พร้อมเหตุผล** เพราะตารางเส้นมีอยู่แล้ว ⇒ ตัวดึง
ฝั่งเราต้อง **อ่าน `status` จาก `meta` ก่อน แล้วไม่เรียกเส้น `planned`** และ 🚫 ห้ามอ่าน 404
ของเขาว่าระบบพัง. สามข้อนี้เป็น **กฎข้อ 16–18** ใน `PLAN.md`; รายละเอียดอยู่ใน
`ANSWER-FROM-CHOICE.md` §🔌.
### ✅ รอบที่ 5 — 12 ธ.ค. 69 · **เขาถอนคำตอบข้อ ① เอง และเปิดทั้งสามเส้น**
**เหตุผลสำคัญกว่าคำตอบ: จดหมายของเขาเองขัดกันสองฉบับ** — ฉบับคำตอบ 10 ข้อ §8–9 บรรยาย `stock`
**ฝั่งเขา** ไว้ละเอียด ส่วน `PROMPT-TO-BD.md` §3 เขียนว่า `stock`/`promo` อยู่ฝั่งบีดี และเขาตอบโดย
อ่านแค่ฉบับหลัง ⇒ **`meta` ของเขามี 5 แถวแล้ว** (`ping`/`meta` open · `sales`/`stock`/`promo`
planned) · **ลำดับของเขา `sales` → `stock` → `promo`** ⇒ ✅ **กฎข้อ 10 · 11 ไม่ต้องถอน และต้อง
ใช้จริง** (ห้าม clamp สต็อกติดลบเป็น 0 · `stock` กับ `availablestock` เป็นสองคำถาม ส่งแยกช่อง) ·
เขารับกติกา "ระบุฝั่งทุกครั้ง" และประกาศความหมายทั้งสองฝั่งไว้ที่ **`meta.same_name_both_sides`**
⛔ ซึ่งต้อง **อ่านจากตรงนั้น ห้ามพิมพ์ตารางซ้ำลงในโค้ดเรา** (คำขอของเขา = กฎ one rulebook ของเรา).
🔴 **และเขาจับได้ว่าแผนบีดีเขียนว่าจะ `POST` ไป `ping` ของเขา ทั้งที่เส้นเขาเป็น GET ล้วน** —
ตรวจแล้วพบว่า **`api/partner.js` ที่ขึ้นจริงถูกอยู่แล้ว** (405 ทุก method ที่ไม่ใช่ GET) ส่วนที่ผิดคือ
**เอกสารของเราเอง 4 จุด** (`PARTNER_SOON` 2 นาที · ตาราง `ping.js` "รับแจ้งจาก Choice" ·
"GET เท่านั้น ยกเว้น `ping`" · เฟส 5 "`ping.js` ทั้งสองทาง") — แก้ทั้งสี่แล้ว.
🔑 **และถอนกลไก ping-นัดจ์ทิ้งเพราะวัดแล้วไม่ได้อะไร ไม่ใช่เพราะทำไม่ได้**: `stock` เขาแคช
10–15 นาที (ขอไม่ให้ถี่กว่า 1/10 นาที) · `sales` เขียนวันละครั้ง 08:00 · `promo` คนกรอกนาน ๆ ครั้ง
⇒ **รอบ pull 10 นาทีเท่ากับหรือเร็วกว่าทั้งสามเส้นอยู่แล้ว** ⇒ **กฎข้อ 19**: ⛔ ห้ามใส่
`PARTNER_SOON` กลับมา และห้ามเปลี่ยน `ping` ให้รับ POST (ถ้าอนาคตต้องมีสัญญาณจริง ต้องคุยกันก่อน
และห้ามแปลงเป็น query string เพราะ URL ค้างใน log — เหตุผลเดียวกับที่ห้าม `?token=`).
⚠️ **สองข้อที่เขาบอกก่อนเพื่อไม่ให้คาดหวังผิด ทั้งคู่เป็นกฎเราเองพอดี** ⇒ **กฎข้อ 20–21**:
**`promo` ฝั่งเขาเป็นสำเนาที่คนพิมพ์ ตัวจริงคือบิลของบีดี** ⇒ ใช้เป็น **ตัวทาน** เท่านั้น ⛔ ห้ามเป็น
ตัวตั้งในการคำนวณ · ไม่ตรงกัน = มีคนพิมพ์ผิดฝ่ายใดฝ่ายหนึ่ง **ซึ่งมีค่าในตัวมันเอง** · และเขาจะส่ง
"กรอกไว้กี่รายการ ถึงวันไหน" มาด้วย ⛔ ห้ามโชว์ลิสต์เปล่าให้เข้าใจว่าครบ; และ **ชื่อช่องของแต่ละเส้น
ต้องยืนยัน 1 รอบก่อนเปิด** (เคาะแล้วล็อก).
⚠️ **เลขขั้นตอนเป็นของแต่ละฝั่งด้วย ⛔ ห้ามพูด "ขั้น ③" ลอย ๆ** — ของบีดี `stock`→`promo`→`sales`
ของเขา `sales`→`stock`→`promo` (กฎข้อ 21, คู่กับกฎข้อ 16 เรื่องชื่อเส้น).
### 📬 รอบที่ 6 — 12 ธ.ค. 69 · **เขาเปิด `sales` (sell-out) แล้ว** · และเอกสารของเราผิด 6 จุด
จดหมายของเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 6** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-3.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ.
`GET /api/partner/v1/sales?from=&to=[&channels=1]` · `meta.rows` ของเขาขึ้น `sales` = **open**
(`stock`/`promo` ฝั่งเขายัง `planned`) · cron 08:00 วันละครั้ง ⇒ ดึงวันละ 1–2 ครั้งพอ ·
เพดาน 60 ครั้ง/ชม. **นับแยกต่อเส้น** · ลำดับต่อไปของเขา `stock` → `promo`.
⛔⛔ **ฝั่งเรา "ยังยืนยันไม่ได้" และต้องบอกเจ้าของอย่างนั้น** — `PARTNER_BASE_CHOICE` และ
`PARTNER_TOKEN_OUT` อยู่ใน env ของ Vercel เท่านั้น และบีดี **ยังไม่มีตัวดึงขาออก** (`pull` คือ
เฟส 1 ยังไม่เขียน) ⇒ **ไม่มีเส้นทางไหนในเซสชันที่ยิงไปถึงเขาได้** ⇒ ขอให้เจ้าของยิงเองหนึ่งครั้ง
เหมือนรอบ 3 ⛔ ห้ามเขียนว่า "เชื่อมแล้ว" จากจดหมาย (กฎ *จดหมายที่บอกว่าเปิดแล้วคือคำกล่าว*).
🔧 **กฎใหม่ 6 ข้อใน `PLAN.md` (ข้อ 22–27) — สี่ข้อเป็นกฎของเราเองที่เขายืนยันกลับมา:**
**㉒ `from`/`to` บังคับ ⛔ ไม่มีค่าเริ่มต้น** (วันไทย · เพดาน 400 วัน) — เหตุผลของเขาคือของเราเอง:
เดาช่วงแล้วตอบ = ให้ตัวเลขของช่วงที่ไม่มีใครถาม **ซึ่งแยกไม่ออกจากคำตอบที่ถูก**;
**㉓ วันไม่มีข้อมูล ≠ ขายได้ 0** — ไม่มีแถวใน `meta.days` เลย ไปอยู่ `health.missing` และ **ตัด
`complete_through`** ⇒ หน้าจอต้องแยกสามอย่าง (ไม่มีข้อมูล / 0 จริง / ตัวเลข) · ⚠️ **ลิสต์วันตัดที่
60 แต่ `n` จริงเสมอ** ⛔ ห้ามอ่านความยาวลิสต์เป็นจำนวน (กับดักเดียวกับ `PSI_QMAX` 300 และ
`PM_SHOPMAX` 60) · อ่าน `health` (`missing`/`partial`/`capped`/`short`) ก่อนใช้ยอด;
**㉔ ⚠️⚠️ `pack_size` เป็น "ชิ้นต่อลัง" = ตัวหาร ⛔ ห้ามคูณกับ `qty_pieces`** —
`qty_cases = qty_pieces ÷ pack_size` เท่านั้น · **ฝั่ง Choice จับตัวเองพลาดข้อนี้ตอนเขียนเทส
(เทสเขาฟ้อง 11 ข้อ) แล้วแจ้งมาเอง** · `pack_size:null` ⇒ `qty_cases:null` ⛔ ไม่ใช่ 0 ไม่ใช่ 1
ส่วน `qty_pieces` ถูกเสมอ 🔑 **ตรงกับ `FIELDS-STOCK.md` ของบีดีเป๊ะ ๆ ⇒ สองเส้นตอบหน่วยด้วยกฎ
เดียวกัน**;
**㉕ ชุดรวมหลายรหัสเป็นปัญหาของทั้งสองฝั่ง** — ของเขาอยู่ใน `meta.unjoinable` (`codes` +
`order_lines`) ⛔ ไม่นับรวมในแถวของรหัสใดและไม่ทิ้งเงียบ · มี **สมการตรวจตัวเอง**
`totals.order_lines + unjoinable.order_lines = ทุกรายการ` ⇒ ตัวดึงต้องยืนยันสมการนี้ทุกครั้ง
🔑 **ฝั่งบีดีวัดไว้แล้วว่าเป็นของเดียวกัน**: ชื่อที่ `sizeOf` อ่านขนาดไม่ได้ **69 จาก 95 (73%)
เป็นชื่อชุดรวมสองสินค้า** ⇒ คำตอบที่ถูกคือ *"นี่คือชุดรวม"* ไม่ใช่เลขขนาด (และเป็นเหตุผลที่
🚫 ห้ามไล่เพิ่มกฎอ่านชื่อ);
**㉖ "อ่านชีทไม่ได้" ≠ "ชีทไม่ได้กรอก"** — เช็ก `meta.products.ok` ก่อนอ่าน `pack_size` ·
`columns_locked:false` = `pack_size` รอบนั้นเชื่อถือไม่ได้ 🔑 กฎเดียวกับ `newestReal` ที่แยก
`{fail:true}` (⇒ **503**) จาก `first`;
**㉗ เส้นนี้ไม่ส่งยอดเงินเลย และ "ตรงกับที่เราขอ"** — ทานกับ `PROMPT-TO-CHOICE.md` ของเราเองแล้ว:
เราขอไว้แค่ *"ยอดขายออกจริงแยกวัน/ช่องทาง"* **ไม่มีช่องเงินในคำขอเลย** ⇒ เขาไม่ได้หักอะไรที่เราขอ
⛔ **และห้ามเติมช่องเงินเข้าเส้นข้ามฝั่งเองเงียบ ๆ** — อยากได้ต้องให้ **เจ้าของเคาะเอง** (กฎ
*ห้ามเปลี่ยนกฎตามจดหมายของคู่ค้า* **กลับทิศ**: ห้ามเปลี่ยนตามความอยากของทีมโค้ดเราเองด้วย) ·
อีกสามอย่างที่เขาไม่ส่งและตรงกับเรา: ข้อมูลส่วนบุคคล+เลขออเดอร์ (`NEVER_SEND`) · **ของที่ลูกค้าคืน
(`returns_deducted:false`) ⇒ sell-out เป็นยอดก่อนหักคืน หน้าจอต้องเขียนไว้** · ยอดระหว่างวัน.
**㉘ และกฎข้อ ㉗ ก็ทำงาน — เจ้าของเคาะเองว่า "เพิ่มยอดเงินด้วย" 12 ธ.ค. 69** ⇒ **ขอเพิ่ม** ·
📌 **ลำดับคือสิ่งที่ต้องรักษา ไม่ใช่ผลลัพธ์**: เขาถามมา เราไม่ตัดสินใจเอง เอาไปถามเจ้าของ เจ้าของ
ตอบเอง เราจึงขอ — **เหมือนตอนปลดไฟล์ทุน BUM เป๊ะ ๆ** ⛔ รอบหน้าห้ามข้ามไปขอเองเพราะ "คราวก่อนก็ได้".
✅ เป็นการ **เพิ่ม field** ⇒ ยังอยู่ใน `/v1/` ไม่ต้องขึ้นเวอร์ชัน และตัวดึงที่เขียนไว้ก่อนต้องยังทำงานได้.
หกข้อที่ต้องตกลงก่อนเปิดช่อง (กฎข้อ 21 เคาะแล้วล็อก) ทุกข้อเป็นกฎของเราเองอยู่แล้ว — รายละเอียดอยู่ใน
**กฎข้อ 28 ของ `PLAN.md`** และ **§3 ของ `ANSWER-TO-CHOICE-3.md`**; ข้อที่ต้องจำที่สุดคือข้อ ②:
🔴 **ต้องตั้งชื่อเงินให้ชัดใน `meta` ไม่ใช่ส่งเลขชื่อ `amount` เฉย ๆ** (หักส่วนลดแล้วหรือยัง · รวม VAT
ไหม · รวมค่าส่งไหม) 🔑 เพราะไฟล์ dcode มีช่องเงิน **3 ช่องในไฟล์เดียว** (`GSV` · `NIV` ·
`Total Amount`) และ **อ่านผิดช่อง = ผิดทั้งระบบ** — บีดีใช้ `NIV` ทั้งระบบ แต่ **ถ้าของเขานิยามต่าง
ให้บอกตามจริง ⛔ ห้ามดัดให้เหมือนเรา**: สิ่งที่รับไม่ได้คือไม่รู้ว่ามันคือเงินแบบไหน · และข้อ ③
⛔ **ห้ามคำนวณเงินใหม่จาก "ราคา × จำนวนชิ้น"** (กฎ NTT ต้องอ่านจากไฟล์).
⛔⛔ **และการขอเงิน sell-out ของเขา ไม่ปลดอะไรในทิศทางกลับกัน** — ราคาที่บีดีส่งข้ามไปยังเป็นหัวเสือ
(สาธารณะ) + BUM ตามที่เจ้าของปลดไว้ 11 ธ.ค. 69 เท่านั้น และกฎ *"ลูกค้าร้านค้าทั่วไปห้ามเห็น BUM"*
ยังอยู่ครบ (§⑨ ของ `test/partner.test.mjs` เฝ้าไว้) — นี่คือกับดักที่ §⑨ มีอยู่เพื่อข้อนี้พอดี:
**วันที่ปลดกฎข้อหนึ่ง คือวันที่คนเผลอปลดกฎข้ออื่นที่หน้าตาคล้ายกันไปด้วย**.
🔻 **และรอบนี้ความผิดอยู่ฝั่งเรา — บทเรียนแพงกว่ากฎทั้งหกข้อข้างบน.** รอบที่ 5 เขาจับได้ว่าแผนเรา
เขียนว่าจะ `POST` ไป `ping` ของเขา เราตอบว่า *"แก้เอกสารของเราเอง 4 จุดแล้ว"* — **รอบนี้ตรวจซ้ำ
แล้วพบว่าสี่จุดนั้นอยู่ใน `PLAN.md` ซึ่งเป็นบันทึกภายใน ส่วน `PROMPT-TO-CHOICE.md` ที่เขาอ่านจริง
ไม่ได้ถูกแตะเลย** และยังค้างอยู่ **6 จุด** รวม **บรรทัดสรุป TL;DR** (*"ดึงทุก 10 นาที + ping เร่ง
เหลือ 2 นาที"*) ซึ่งเป็นบรรทัดที่คนอ่านก่อนที่สุด ⇒ แก้ครบแล้ว.
📌 **สองกฎที่ออกมาจากเรื่องนี้**: ① **"แก้แล้ว" ต้องตามด้วย "แก้ที่ไฟล์ไหน" — และไฟล์ที่คู่ค้าอ่าน
สำคัญกว่าบันทึกภายใน**; ② **ค้นครั้งเดียวไม่พอ** — กลไกเดียวกันเขียนได้หลายรูป (`POST …/ping` ·
`ping เป็นตัวเร่ง` · `เร่งเหลือ 2 นาที`) ⇒ ค้นด้วยรูปที่ต่างกันจนไม่เหลือ **นี่คือเหตุผลที่รอบก่อน
นับผิดเป็น 4 และรอบนี้ตอนเขียนบันทึกครั้งแรกก็ยังนับผิดเป็น 4 ก่อนจะเจออีก 2**.
🔧 **และเจอชื่อ env ของเราเองไม่ตรงกัน** — โค้ด/เทส/คู่มือเจ้าของเขียน `HC_OUTLET` (เอกพจน์) ส่วน
`PLAN.md` 3 จุดเขียน `HC_OUTLETS` และระบุว่าค่าต้องเป็น **รายการ** รหัสร้าน เพราะคำบอกของเจ้าของเอง
10 ธ.ค. 69 (*"ยอดซื้อของ choice จะถูกแบ่งไปใส่ให้กับร้านอื่นในทุก ๆ เดือน"*) ⇒ **เนื้อหาถูกที่
พหูพจน์ ชื่อถูกที่เอกพจน์** · วัดแล้วว่า **ยังไม่ได้ตั้งค่านี้ใน Vercel เลย** (รอบ 4: `false`)
⇒ เปลี่ยนชื่อได้ฟรี ⇒ ตั้งเป็น **`HC_OUTLETS` ทุกที่** เพราะ **ชื่อเอกพจน์ที่เก็บลิสต์คือกับดัก
แบบเดียวกับ `bd-ptnout-`** ⚠️ ตอนเปิดเส้น `sales` ของบีดี feed รายงาน **ยอดรวม + จำนวนร้านที่นับ**
เท่านั้น ⛔ ห้ามส่งชื่อหรือรหัสร้านใด ๆ ข้ามไปฝั่ง Choice.

### 📬 รอบที่ 7 — 12 ธ.ค. 69 · **Choice เคาะชื่อช่องแล้ว ⇒ เปิดเส้น `stock` ของบีดี**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §2.10** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-4.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 29–32** ใน
`PLAN.md`. เขาตอบครบ 3 ข้อ: **รับชื่อช่องทั้งตาราง** (เสนอแก้ 2 ชื่อ และเขียนเองว่า "ไม่บล็อก") ·
**อ่าน `null` ได้ ⛔ ไม่ต้องส่งช่องแยก** · **ไม่ต้องเปิด `catalog`** (`name`+`pack_size` บน `stock` พอ
ด้วยเหตุผล *เส้นน้อยกว่า = พลาดน้อยกว่า* ที่บีดีเสนอไว้เอง) · และ **ทานเลขในเอกสารเราให้ครบ 4 ทาง**
(1,475+666 · 1,103+139+899 · 1,103+85+42+12+899 · 2,034+107 = **2,141 ทุกชุด**) พร้อมยืนยัน
`- 46/12` = **−564 ชิ้น**.
🔤 **สองชื่อที่เปลี่ยน และเหตุผลสำคัญกว่าตัวชื่อ** (กฎข้อ 29): `on_hand_pieces` →
**`available_plus_transit_pieces`** · `orderable`/`orderable_reason` →
**`bd_can_restock`/`bd_can_restock_reason`**. **เราตรวจเองก่อนรับ แล้วพบว่าชื่อเดิมขัดกับกฎที่เรา
เขียนไว้เองในโปรเจกต์นี้** — "on hand" ในภาษาคลังคือของในคลังจริง แต่ค่านั้นรวมของบนรถ ⇒ ขัดกับกฎ
หน้าสต็อกที่ว่า *"ขายได้ตอนนี้" กับ "คงเหลือล่าสุด" เป็นสองคำถาม ห้ามอยู่คอลัมน์เดียวกัน*; และ
`orderable` อ่านได้สองฝั่ง (ฝั่งเขา order = สั่งซื้อจากบีดี) **และอ่านผิดในทางที่เสียเงิน** ⇒ กฎข้อ 16
บอกแล้วว่าต้องระบุฝั่งในชื่อ. 📌 **ลำดับคือสิ่งที่ต้องรักษา: ตรวจเองก่อน แล้วจึงเปลี่ยน** ⛔ ไม่ใช่
เปลี่ยนเพราะจดหมายขอ. 🔑 **"ซื้อจากบีดีได้ตอนนี้ไหม" = `available_pieces > 0` เท่านั้น**
⛔ ไม่ใช่ `bd_can_restock` (ประกาศไว้ใน `unit_rules.buy_now_rule` ให้เครื่องอ่าน) และ
`available_plus_transit_pieces` **เท่ากับผลบวกเสมอ โดยเซิร์ฟเวอร์บังคับ ไม่เชื่อไคลเอนต์**.
⚠️⚠️ **ด่านที่สำคัญที่สุดของการเปลี่ยนชื่อไม่ใช่ตัวชื่อ แต่คือของเก่าที่ยังพูดชื่อเดิม** — **แท็บ
แอดมินที่เปิดค้างไว้ก่อน deploy ยังส่งชื่อเก่าขึ้นมา** และ **ก้อนที่เผยแพร่ไว้ก่อนก็ใช้ชื่อเก่า**
⇒ ทั้งขาเขียน (`api/ptnpub.js`) และขาอ่าน (`api/ptnstock.js`) ต้อง **รับชื่อเก่าด้วย** ผ่าน
**`STOCK_RENAMES`/`stockField` ที่อยู่ใน `api/partner.js` ที่เดียว** (เหตุผลเดียวกับที่สองไฟล์นั้น
import `tokenOk` จากที่นั่น — ลิสต์ชื่อที่เขียนสองที่จะเพี้ยนจากกันวันหนึ่ง) · ถ้าไม่รับ
**payload ทั้งก้อนกลายเป็น `null` ทุกแถวเงียบ ๆ** ซึ่งคือเคส *"แท็บเก่าที่ไม่รู้จักช่องใหม่ ต้องไม่
ลบของที่มีอยู่"* ที่โปรเจกต์นี้ย้ำที่สุด ⛔ **ห้ามถอดแผนที่นี้ออกจนกว่าจะวัดได้ว่าไม่มีก้อนเก่าเหลือ**.
📅 **`complete_through` ในคำตอบของ feed เป็นค่าเดียว (ข้อความวันที่หรือ `null`) ⛔ ไม่ใช่ object**
(กฎข้อ 30 — เขาทักมาว่าตัวอ่านเขาจะพัง **และเขาถูก**) · รอบใบสั่งซื้อย้ายไป **`order_round_date`**
และยังอยู่ทุกแถวที่ `as_of_order_round` ⇒ ไม่มีข้อเท็จจริงไหนหาย. 📌 **และเรื่องนี้เป็นความผิดของเรา
ที่น่าจำ**: มันเป็น object เพราะ **รอบ 2 บีดีเองขอให้ค่านี้มีได้หลายค่า** แต่ **กฎข้อ 17/18 (รอบ 4)
ตอบเรื่องนั้นไปแล้วด้วยวิธีที่ถูกกว่า — map หลายค่าอยู่ใน `meta`** ⇒ *เราลืมเอากฎของตัวเองมาใช้กับ
feed ของตัวเอง*. ⚠️ และมันทำให้เจออีกจุด: `meta.complete_through_why` เขียนว่า *"ยังไม่เปิดเส้น
ข้อมูล"* ซึ่ง **ผิดทันทีที่เปิดเส้นแรก** — เหตุผลจริงคือ **`meta` ไม่อ่านฐานข้อมูลเลย** จึงตอบ `null`
เสมอแม้เส้นเปิดแล้ว ⇒ **ข้อความที่อ้างสถานะชั่วคราวจะผิดเองวันหนึ่ง เขียนเหตุผลเชิงโครงสร้างแทน**.
🆕 **"ไม่มีรหัสนี้ใน feed เลย" เป็นสถานะที่ 5** (กฎข้อ 31) — ของเขา ~111 รายการไม่ใช่สินค้าบีดี ⇒
ยืนยันว่า **ไม่อยู่ใน feed = บีดีไม่ได้ถือของและสั่งเติมรอบนี้ไม่ได้ ⇒ ตอนนี้ไม่ได้ขายรหัสนั้น**
⛔ ไม่ใช่ของหมด ⛔ ไม่ใช่ตกหล่น · ประกาศใน **`scope`/`scope_note`** พร้อมบอกว่า **feed นี้ไม่แบ่งหน้า**
⇒ `row_count` คือทั้งหมด · ⚠️ **ไม่ใช่คำพูดถาวร** รหัสกลับมาได้รอบหน้า ⇒ คนละเรื่องกับ
`discontinued` 🔑 **ตารางที่ไม่ครอบสถานะที่มีจริงคือตัวบั๊ก** (กฎ "สามสถานะห้ามยุบเป็นสอง").
⚪️ **ฝั่งเขาใช้ชื่อช่อง `code` ไม่ใช่ `uni_code` และนั่นถูก ⛔ อย่าไปขอให้เปลี่ยน** (กฎข้อ 32) —
`code` ของเขา *เผอิญ* เท่ากับ Item Code สำหรับสินค้าบีดี (848/856 ผิด 0) แต่ไม่ใช่สำหรับ ~111 รายการ
ที่เขาขายเอง ⇒ จับคู่ด้วย **`choice.sales.code === bd.stock.uni_code`** · ตรงกับกฎบีดีเองที่ว่า
**`uni_code` ต้องเป็นช่องแยกจาก `sku` เสมอ**: ชื่อช่องต้องบอกความจริงเรื่อง *ที่มา* ของค่า ไม่ใช่
แค่ว่าวันนี้ค่ามันตรงกัน. 🎉 และ **`in_warehouse` ปิดคำถามข้อ ⑪ ที่เขาค้างไว้** ("624 รายการที่ไม่มี
แถวในไฟล์สต็อก = ไม่เคยสต็อก หรือหมดพอดี").
⚠️ **ที่ยังไม่ล็อกคือ `bd_can_restock_reason` ซึ่งเป็นชื่อที่เราอนุมานต่อ** (เขาพูดถึง `orderable`
ชื่อเดียว) ⇒ จดหมายรอบนี้ขอให้เขายืนยันสามชื่อครั้งเดียว **ก่อนเขาเขียนตัวอ่าน** และหลังจากนั้น
⛔ ห้ามเปลี่ยนชื่อช่องของเส้นที่เปิดแล้วอีก.
⚠️ **และด่านที่ผูกกับสวิตช์จริงจะกลายเป็นด่านที่ไม่มีใครตรวจในวันที่เปิดเส้น** — §⑩ เคยเขียนว่า
"ถ้ายังไม่เปิด ⇒ 503" ซึ่งเงียบไปเองตอนเปิด ⇒ ตอนนี้ **ปิดสวิตช์ชั่วคราวในชุดทดสอบเพื่อขับกิ่งนั้น
เสมอ** แล้วคืนค่าเดิม (แบบเดียวกับที่เคยเปิดชั่วคราวเพื่อขับกิ่งข้อมูล) · และจำนวนเส้นที่ปิดอยู่
**นับจาก `FEEDS` เอง ⛔ ไม่ฝังเลข**.

### 💰🎁 รอบที่ 8 — 12 ธ.ค. 69 · **เขาส่งช่องยอดเงินแล้ว + เจอรูของแถมที่ใหญ่กว่าเรื่องเงิน**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 8** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-5.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 33–38** ใน
`PLAN.md`. เขาส่ง **`amount_baht` ต่อแถว + `meta.amount_basis` 14 ช่อง** (วัดจากออเดอร์จริง 3 ใบ)
· ⛔ **ไม่แตะ `by_channel` ที่เป็นชิ้นอยู่แล้ว** เพราะเปลี่ยนรูปช่องเดิม = ผิดสัญญา `/v1/` ⇒ **เขาทำถูก
และเป็นกฎของเราเอง** (กฎข้อ 37) · เป็นการ **เพิ่ม field ⇒ ยังอยู่ใน `/v1/`**.
🔴 **ข้อสรุปที่สำคัญที่สุด: เงินสองฝั่งเทียบกันต่อรหัสตรง ๆ ไม่ได้ และ "ปรับให้เท่ากัน" คำนวณไม่ได้**
(กฎข้อ 33) — เขาบอกตรง ๆ เองว่า **ไม่ใช่ NIV** ต่างสองทาง: **เขารวม VAT 7% บีดีไม่รวม** ·
**เขายังไม่หักส่วนลดระดับบิล บีดีหักแล้ว** ⚠️ VAT หารออกได้ **แต่ส่วนลดระดับบิลหารออกไม่ได้** เพราะ
เก็บที่ **ระดับบิล ไม่ใช่ต่อรหัส** (เขาไม่เกลี่ยลงรายการเพราะเกลี่ยคือการเดา — ซึ่งถูก)
⇒ 🚫 **ห้ามทำหน้าจอที่เอาเงินสองฝั่งมาหักกันต่อรหัสแล้วเรียกว่า "ส่วนต่าง"** ⇒ **จำนวนชิ้นคือตัวเทียบ
เงินคือบริบท** (= จุดประสงค์เดิมของโปรเจกต์: sell-in เทียบ sell-out ด้วย *จำนวน*) และทุกจุดที่โชว์เงิน
ต้องเขียนกำกับว่าเป็นเงินแบบไหน · 📏 หลักฐานของเขา: บิลหนึ่ง Σ รายการ 1,035 · แพลตฟอร์มออก 300 ·
**ร้านออกเอง 25** · ผู้ซื้อจ่ายจริง 710 ⇒ **25 บาท (≈2.4%) เป็นเงินที่เขาไม่ได้รับ แต่ยังอยู่ในตัวเลข
ที่ส่งมา** ⛔ อย่าอ่านยอดเขาเป็น "เงินที่เขาได้" · และเขาปัดเป็นบาทเต็มต่อวันต่อรหัส (คลาด ≤ ~0.5)
⇒ 🚫 ห้ามโชว์เงินของเขาระดับสตางค์ หรือเอาไปกระทบยอดแบบต้องลงตัว.
⛔🔴 **รูที่ใหญ่กว่าเรื่องเงิน และบีดีมีข้อมูลตอบอยู่แล้ว** (กฎข้อ 34): รายการราคา 0 (ของแถม) ถูกตัด
ออกจากยอดขายของเขา — **ถูกต้อง เพราะไม่ใช่การขาย** — แต่ **หายไปเงียบ ๆ ทั้งที่บีดีส่งของพวกนั้นจริง**
⇒ การกระทบยอดคลาดมาตลอดโดยไม่มีอะไรบอก ⇒ เขาเพิ่ม **`gift_pieces`** + `totals.gift_pieces` +
`meta.gift_basis`. 📏 **ทานกับไฟล์ของเราเองก่อนตอบ แล้วเจอว่าเป็นรูเดียวกันเป๊ะ ๆ**: ไฟล์ยอดขาย dcode
เก็บของแถม **คนละคอลัมน์** (`Free Quantity in Aggr.CS/PC`) และไฟล์จริง 8 วันมี **713 แถวเป็นของแถม
ล้วน (ขาย 0 · NIV 0)** ⇒ อ่านคอลัมน์ขายอย่างเดียวของแถมหายทั้งหมด — `parseDailyDcode` เขียนกฎนี้ไว้ใน
คอมเมนต์ตัวเองตั้งแต่ 24 พ.ย. 69 และกฎเดิมของโปรเจกต์คือ **ของแถมกับของขายไม่เคยบวกกัน**
(`pmCodeSet` · `PSI.fr` · ของแถมไม่มีมูลค่า GSV/NIV = 0 ทุกแถว) ⇒ ⛔ ห้ามบวกเข้ากับเงินด้วย
⇒ ประกาศเป็น **ช่องบังคับของเส้น `sales` ฝั่งบีดีแล้ว ก่อนเส้นจะเปิด** (`SALES_BASIS.gift.status
= "required"`) เพื่อให้มีตั้งแต่วันแรก ไม่ใช่มาเพิ่มทีหลังแล้วเขาต้องแก้ตัวอ่านอีกรอบ
⚠️ `gift_pieces` ของเขา **ไม่เคยเก็บ = `null` ไม่ใช่ 0** (แคชเริ่ม 25 พ.ย. 69 · `health.gift.days_missing`
บอกว่าขาดกี่วัน) ⇒ หน้าจอต้องแยก **ไม่เคยเก็บ / แถม 0 จริง / มีตัวเลข** ⛔ ห้ามยุบเป็นสอง · อีกสอง
ข้อจำกัดที่ `gift_basis.caveats`: แคช **≤400 รหัส/วัน** และรายการที่อ่านราคาไม่ออก **ไม่ถูกนับทั้งสองที่
และไม่ได้เก็บจำนวนไว้**.
🔑 **`SALES_BASIS` ใน `api/partner.js` คือคำตอบของกฎข้อ ② ที่เขาขอกลับคืน** (กฎข้อ 35) — เขาเขียนว่า
*"เป็นกฎที่คุณเขียนมาเอง เราใช้กับตัวเองแล้ว และขอใช้กับคุณด้วย"* ⇒ ประกาศไว้ใน **`meta.sales_basis`
ไม่ใช่แค่ในจดหมาย** (บทเรียนรอบ 4: เขียนกฎลงเอกสารที่เครื่องอ่าน — `feeds_note` เกิดจากเรื่องนี้)
⇒ เขาเขียนตัวอ่านรอได้ทันทีแม้เส้นยังปิด. 📏 **ทุกบรรทัดวัดจากไฟล์จริง ไม่ใช่ความจำ**: ไฟล์ dcode มี
ช่องเงิน **สี่ช่องแยกกัน** `GSV · ส่วนลด · NIV · ภาษี` ⇒ **`NIV` = GSV − ส่วนลด และภาษีอยู่คนละช่อง
⇒ NIV ไม่รวม VAT** · PSI ยืนยันสมการเดียวกัน **`GSV − Discount = NIV` 235/235 แถว** ·
`parseDailyDcode` อ่าน `need("NIV")` ⇒ **อ่านจากช่อง ไม่คำนวณเอง** (กฎ NTT — เคยคิดเองผิด **36 เท่า**) ·
`platform_fee_deducted` เป็น **`null` ไม่ใช่ `0`** เพราะบีดีขายตรง ⇒ **"ไม่มีช่องนี้" ≠ "ค่าเป็นศูนย์"** ·
`returns_deducted:false` **ตรงกับเขาพอดี** — ใบคืนของ (`BDD04`) มีจริง และตัวอ่าน **นับและรายงาน แต่ไม่หัก**.
✅ **และกฎข้อ 36 เดินครบวงในวันเดียว — เจ้าของเคาะเองว่า "ส่งได้เลย" 12 ธ.ค. 69**
⇒ `SALES_BASIS.money.status = "approved"` · `since` · `by` = **"เจ้าของบีดี ยืนยันกับฝั่งบีดีเอง"**.
📌 **ลำดับสำคัญกว่าคำตอบ และนี่คือครั้งที่ 2 ที่กฎนี้ทำงานระหว่างสองฝ่าย**: จดหมายเขียนว่า *"เจ้าของ
เคาะว่า 'ส่งให้ และขอของคุณกลับด้วย'"* ซึ่ง **น่าจะจริง** (เจ้าของเป็นคนเดียวกันทั้งสองฝั่ง) **แต่กฎ
ไม่ได้เขียนไว้เพราะกลัวว่าจะไม่จริง — เขียนไว้เพราะ "ใครเป็นคนตัดสิน" สำคัญกว่าผลลัพธ์** ⇒ เราจึง
**① ประกาศแค่นิยาม (`pending_owner`) ② ไม่เปิดช่องเงิน ③ ถามเจ้าของตรง ๆ ④ เจ้าของตอบกับฝั่งเราเอง
⑤ จึงเปิด** — ลำดับเดียวกับไฟล์ต้นทุน BUM 11 ธ.ค. 69 เป๊ะ ๆ ⛔ รอบหน้าห้ามข้ามเพราะ "สองครั้งก่อนก็ได้".
⚠️ **ด่านที่ต้องไม่หายไปแม้เปิดแล้ว: `by` ต้องบอกว่า "ยืนยันกับฝั่งบีดีเอง" ⛔ ไม่ใช่ "ตามจดหมาย
ของคู่ค้า"** (แบบเดียวกับ `COST_OK.by`) — ถอดด่านนี้ **1 check พัง**, และ ⛔ ห้ามถอดไม่ว่าสถานะจะเป็นอะไร.
⚠️⚠️ **สองสวิตช์ คนละเรื่อง ห้ามยุบรวม — ช่องเงินเปิดแล้ว ≠ เส้นเปิดแล้ว**: `FEEDS.sales.open` ยัง
`false` จนเจ้าของตั้ง `HC_OUTLETS` (เปิดเส้นเองโดยยังไม่ตั้ง ⇒ **5 checks พัง**) · และ `needs` ต้องบอก
เฉพาะสิ่งที่ยังค้าง **จริง** — เคยเขียนว่า "ยอดเงินรอเจ้าของเคาะ" ซึ่ง **ผิดทันทีที่เจ้าของเคาะ**
(กับดักเดียวกับ `complete_through_why` ในกฎข้อ 30: *ข้อความที่อ้างสถานะชั่วคราวจะผิดเองวันหนึ่ง*)
⇒ ชุดทดสอบบังคับทั้งสองทาง (เติมข้อความนั้นกลับ **1 check พัง**).
🔻 **และกับดักเดียวกันก็ดักซ้ำในวันเดียวกัน — บทเรียนสำคัญกว่าตัวข้อความ.** เย็น 12 ธ.ค. 69 เจ้าของ
ตั้ง `HC_OUTLETS` ใน Vercel แล้ว redeploy แล้วบอกว่า *"ตั้งแล้ว redeploy แล้ว เช็กให้ด้วย"* —
ตรวจแล้วพบว่า `needs` ของเส้น `sales` เขียนว่า **"รอเจ้าของตั้ง HC_OUTLETS"** *เฉย ๆ* ⇒ อ่านได้ว่านั่น
คือสิ่งเดียวที่ยังขาด **ซึ่งผิดทันทีที่เขาตั้งเสร็จ** ⛔ ของจริงคือต้องเสร็จ **สองเรื่อง**: ① env ของเขา ·
② **ตัวเส้นเอง ซึ่งยังไม่ได้เขียนเลย** — ไม่มี `api/ptnsales.js` และไม่มี rewrite ใน `vercel.json`
⇒ ถึงตั้ง env แล้วก็ยัง **503** ⇒ `needs` เขียนเหตุผลเชิงโครงสร้าง (ยังไม่ได้สร้าง · ลำดับของบีดี
`stock → promo → sales`) และ **ชี้ให้ไปอ่านสถานะ env จาก `configured.HC_OUTLETS` ที่เครื่องอ่านได้เอง**
⛔ ห้ามเขียนในข้อความว่าตั้งแล้วหรือยัง (ที่นั่นไม่มีทางรู้) — ถอดด่านนี้ **1 check พัง**.
📌 **สองข้อที่ออกมาจากเรื่องนี้**: ① *"แก้ข้อความที่อ้างสถานะชั่วคราวแล้ว"* ไม่ได้แปลว่าข้อความอื่น
ในไฟล์เดียวกันปลอดภัย — กฎข้อ 30 ต้องกวาด **ทุกช่องที่เป็นคำอธิบาย** ไม่ใช่ช่องที่เพิ่งแก้
② **ผมตรวจเว็บโปรดักชันจากเซสชันนี้ไม่ได้** — พร็อกซีปฏิเสธ `bd-sales-dashboard.vercel.app` (403
`connect_rejected`) ⇒ สร้าง cloud environment **"BD sales dashboard"** ที่อนุญาตโฮสต์นั้นไว้แล้ว
(เซสชันที่กำลังรันย้ายเข้าไปไม่ได้ ⇒ **มีผลกับเซสชันหน้า**) และ ⛔ **การอ่าน `configured` ต้องใช้
token** ซึ่งเจ้าของไม่ประสงค์จะใส่ ⇒ **ห้ามเคลมว่าตรวจแล้ว** ให้บอกตามจริงและชี้ให้เขาดูในหน้า
Environment Variables ของ Vercel เอง (ชื่อคีย์ตรง · ติ๊ก Production · ค่าไม่มีช่องว่างท้าย).
⛔⛔ **และรอบนี้เสี่ยงที่สุดของทั้งโปรเจกต์ — เปิดช่องเงินสองทิศในวันเดียว** ⇒ กฎข้อ 38:
ส่งเงิน sell-out ให้ **ไม่ปลดอะไรเรื่องต้นทุนทั้งสองทิศ** · เขาล็อกด้านเขาด้วยเทสเอง (ไม่มีชื่อช่องไหน
มีคำว่า cost/markup/purchase/margin) และฝั่งเราล็อกด้วย **§④ (ไม่มีคำเหล่านั้นใน `sales_basis`)** บวก
**§⑨ ที่เฝ้าหน้าแคตตาล็อกลูกค้าไว้ตั้งแต่รอบ BUM** ⇒ **วันที่ปลดกฎข้อหนึ่ง คือวันที่คนเผลอปลดกฎข้ออื่น
ที่หน้าตาคล้ายกันไปด้วย** — §⑨ มีอยู่เพื่อข้อนี้พอดี.
🙏 **ขอกลับ 1 ข้อ ไม่ด่วน**: **ยอดก่อน VAT ต่อรายการ** (เขามีในระบบคลังแต่แคชไม่เก็บ ⇒ ต้องแก้แคช +
ย้อนเก็บ) เพราะเป็น **ทางเดียวที่ทำให้เงินสองฝั่งเทียบกันได้จริง** ⚠️ แต่บอกเขาตรง ๆ ว่า **ปลดได้แค่
ครึ่งเดียว** (อีกครึ่งคือส่วนลดระดับบิลที่ยังเทียบไม่ได้) ⇒ คุ้มเมื่อเขาจะแก้แคชอยู่แล้วด้วยเรื่องอื่น ·
⛔ **ไม่ขอ "เงินแยกช่องทาง"** ที่เขาเสนอ เพราะยังไม่มีใครจะใช้ — **ช่องที่เปิดแล้วลบไม่ได้** (กฎ `/v1/`).
📌 **บทเรียนรอบนี้**: **รูที่ใหญ่ที่สุดไม่ใช่เรื่องเงิน เป็นของแถมที่หายเงียบ** และเขาเจอมันตอนลงไป
**วัดบิลจริงเพื่อตอบคำถามเรื่องเงิน** ไม่ใช่ตอนออกแบบ ⇒ **คำถามที่บังคับให้ไปวัดของจริง มีค่ามากกว่า
คำตอบของคำถามนั้นเอง** ซึ่งเป็นเหตุผลที่กติกา "เคาะชื่อช่อง 1 รอบก่อนเปิด" คุ้มทุกครั้งที่ทำ.
⚠️ พิสูจน์ด่านของรอบนี้ด้วยการถอดออกทีละอัน (`node test/partner.test.mjs` — **380 checks**):
ถอด `sales_basis` ออกจาก `meta` **11 checks พัง** · เปลี่ยน `column` เป็น `GSV` **1** · บอกว่ารวม VAT
**1** · บอกว่าคำนวณเงินเอง **1** · ยุบของแถมเข้ากับยอดขาย **1** · `platform_fee_deducted` เป็น `0`
**1** · อ้างจดหมายคู่ค้าแทนคำเจ้าของใน `by` **1** · ไม่บันทึก `since` **1** · เปิดเส้น
ทั้งที่ยังไม่ตั้ง `HC_OUTLETS` **5** · ให้ `needs` อ้างสถานะเงินที่เคาะไปแล้ว **1** · และเขียน `needs`
กลับเป็น "รอเจ้าของตั้ง HC_OUTLETS" เฉย ๆ โดยไม่บอกว่าเส้นยังไม่ได้สร้าง **1**.
⚠️ **และด่านที่ถอดออกต้อง *รายงาน* ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง** — รอบแรกถอด `sales_basis` แล้ว
เทสอ่าน `sb.money` ของ `undefined` จึง throw และด่านที่เหลือดูเหมือน "ไม่มีใครตรวจ" (บทเรียน
`borrow`/`butgt`) ⇒ ใส่ก้อนเปล่าแทนเมื่อหาย แล้วจำนวนที่พังจึงขึ้นจาก crash เป็น **11**.

### 📬 รอบที่ 9 — 12 ธ.ค. 69 · **เขาเปิด `promo` แล้ว ⇒ ฝั่ง Choice เปิดครบ 5 เส้น**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 9** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-6.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 39–45** ใน
`PLAN.md`. `GET /api/partner/v1/promo` ⛔ ไม่รับพารามิเตอร์ ส่งทั้งทะเบียนทุกครั้ง · 1 แถว = 1 โปร
× 1 รหัสหลัก · ⛔ ย้ำกฎข้อ 20: ของเขาเป็น **สำเนาที่คนพิมพ์** ใช้เป็น **ตัวทาน** เท่านั้น.
⛔⛔ **สองข้อที่ต้องจำที่สุดของรอบนี้ และทั้งคู่เป็นกฎของเราเองกลับทิศ:**
**① ความเงียบของเราไม่ใช่การยืนยัน** (กฎข้อ 39) — เขาเขียนว่าชื่อช่อง 18 ช่อง *"เห็นด้วยกับที่
`meta` ตอบอยู่ = ถือว่าล็อก ไม่ต้องตอบอะไรเพิ่ม"* ⛔ แต่ **ตารางไม่ได้มากับจดหมาย** และเรา
**อ่าน `meta` ของเขาไม่ได้** (ไม่มีตัวดึงขาออก · พร็อกซีของเซสชันปฏิเสธโฮสต์ปลายทาง)
⇒ ตอบไปว่ายืนยันไม่ได้ และ **ขอเลิกกติกานี้ทั้งสองฝั่ง** 🔑 นี่คือ **กฎข้อ 36 กลับทิศ**: ข้อ 36
ห้ามเชื่อจดหมายที่อ้างคำอนุญาตของเจ้าของ · ข้อ 39 ห้ามปล่อยให้ความเงียบของเราถูกบันทึกเป็น
การตัดสินใจ — และ ⛔ **เราเองก็ห้ามใช้กติกานี้กับเขา**.
**② "สวิตช์เปิด" ≠ "มีข้อมูล"** (กฎข้อ 45) — เขาลิสต์ *"พลิก `stock` ฝั่งคุณเป็น open"* ไว้ในของค้าง
ทั้งที่ `FEEDS.stock.open === true` ตั้งแต่รอบ 7 · **วัดในโค้ดเราเองก่อนตอบ** แล้วพบว่าสิ่งที่เขาเห็น
คือกิ่ง **"ยังไม่เคยเผยแพร่ ⇒ 503"** ของ `api/ptnstock.js` เพราะก้อนถูกประกอบ **ในเบราว์เซอร์
ของแอดมิน** (`ptnPublish` ยิงจาก `upDone()`) ⇒ **ยังไม่มีใครอัพไฟล์สต็อกหลังเส้นเปิด**
⇒ สิ่งที่ต้องทำคือ **แอดมินอัพไฟล์สต็อกหนึ่งครั้ง** ⛔ ไม่ใช่แก้โค้ด และ ⛔⛔ **ห้ามแก้ให้ตอบ 200
พร้อม `rows: []` เพื่อให้ "ดูเปิด"** ⇒ ประกาศความต่างให้เครื่องอ่านที่ **`meta.feeds[stock].note`**
📌 **และเป็นเรื่องที่สองในวันเดียว** ที่สวิตช์เปิดแล้วแต่ยังใช้ไม่ได้ (อีกเรื่องคือ `HC_OUTLETS`
ที่เจ้าของตั้งแล้วแต่เส้น `sales` ยังไม่ได้เขียน) ⇒ **ตอบว่า "เปิดแล้ว" ต้องตอบด้วยว่า "มีข้อมูล
หรือยัง" ⛔ สองคำถาม ห้ามยุบเป็นคำตอบเดียว**.
✅ **สามข้อที่เห็นด้วยกับเขา และเหตุผลเป็นกฎของเราเองคำต่อคำ** (กฎข้อ 40 · 41 · 44):
**`complete_through: null` ของทะเบียนที่คนกรอกเป็นคำตอบที่ถูก** — ใส่วันลงไปจะทำให้ *"ไม่มีโปรของ
รหัส X เดือนนี้"* อ่านเป็นข้อเท็จจริง ทั้งที่อาจแปลว่ายังไม่มีใครพิมพ์ 🔑 กฎเดียวกับ **`peHasPm`**
(*"silent 0 บนหน้านี้แปลว่าอย่างนั้นเสมอ"*) ⇒ อ่าน `coverage`/`registry` แทน · ⚠️
`last_edited: null` **แยกไม่ได้** ว่าไม่เคยกดบันทึกหรืออ่านประวัติไม่ได้ ⛔ ห้ามสรุปว่าไม่เคยแก้ ·
⚠️⚠️ **แต่ `complete_through: null` ของ `meta` เราเป็นเหตุผลคนละข้อ** (`meta` ไม่อ่านฐานข้อมูล)
⛔ ห้ามยุบสองเหตุผล; **ช่วงวันที่ต้องนับจากระเบียนที่มีข้อมูลจริง** — บั๊กที่เขาจับได้เอง: ร่างแรก
คิด `latest_to` จากทุกโปร ⇒ โปรที่ยังไม่ติ๊กสินค้าดันวันไปทั้งเดือนที่ไม่มีแถวเลย ⇒ เราจะอ่านว่า
"ครบแล้ว" แล้วสรุปว่า "ไม่มีโปร" = **เท็จในทิศที่ทำให้เชื่อมากเกินจริง** 🔑 **เรามีกับดักเดียวกัน
สามที่ ให้ไล่ตรวจ**: `psiRipe` · `complete_through` ของ `stock` (อ่านจาก `STOCKD.date`) ·
สถานะ "ยังไม่ได้อัพไฟล์ PSI ที่ครอบวันนี้"; และ **`health.ok` ตอบแค่ "ใช้เป็นตัวทานได้ไหม"**
⛔ ไม่ใช่ "กรอกครบ" — เขากันการกรอกไม่ครบออกจาก `ok` **โดยตั้งใจ** 🔑 เพราะ **ธงที่เป็น `false`
ตลอดกาล คือธงที่ไม่มีใครอ่าน** (บทเรียน *"คำเตือนที่ไม่มีใครไปถึง ไม่ใช่ safeguard"* ของเราเอง).
⛔ **`free_codes: []` ของเขา = ไม่ได้กรอก ⛔ ไม่ใช่ "แถมตัวเอง"** (กฎข้อ 42) — และ **กฎของเรา
ตรงกันข้าม**: บล็อก BBF ของไฟล์ BUM อ่านช่อง `fc` ว่างเป็น *แถมตัวเอง* ⇒ เอากฎเราไปใช้กับข้อมูลเขา
จะ **เสกของแถมขึ้นมา** ⇒ อ่าน `health.no_free_codes` 🔑 ชนิดเดียวกับ `platform_fee_deducted: null`
และ `bd_can_restock: null`: **ค่าเริ่มต้นของฝั่งหนึ่ง เป็นผลการวัดของอีกฝั่ง**.
⚠️ **หน่วยของ `discount_baht_per_unit` ยังไม่ยืนยัน ⇒ ⛔ ห้ามเอาไปคำนวณ** (กฎข้อ 43) — ของคู่กัน
ที่เรามีคือ `Buy Type A` (บาท) vs `Q` (ชิ้น) ของแมโคร DT Discount ที่คู่มือย้ำ 6 ครั้ง ⇒ **เงินต่อ
หน่วยที่ไม่รู้หน่วย ใช้ไม่ได้** และ **ไม่รู้ ≠ ต่อชิ้น**.
🔑 **และยอมรับกับเขาว่า `promo` ฝั่งเราด่วนที่สุดของทั้งโปรเจกต์** (ไม่มี = คิดทุนจริงต่อชิ้นไม่ได้
เลยสักทาง) ⇒ `FEEDS.promo.needs` ประกาศไว้แล้วว่าจะส่งอะไร — **ตัวตั้งคือของแถมหน้าบิลต่อรหัสต่อรอบ
ใบสั่งซื้อ (`On-inv nFm`) · ตัวทานคือบล็อก BBF ของ BUM ซึ่งบาง (24 แถว แถมตัวเองทั้งหมด)** และ
⛔ ย้ำว่าเป็นโปรที่ **บีดีซื้อจากยูนิลีเวอร์** ไม่ใช่โปรที่บีดีให้ Choice.
⚠️ พิสูจน์ด่านของรอบนี้ด้วยการถอดออกทีละอัน (`node test/partner.test.mjs` — **380 checks**):
ถอด `note` ออกจากแถว `stock` **1 check พัง** · ถอด `note` ออกจาก `.map()` ของ `feeds` **1** ·
เขียน `needs` ของ `promo` กลับเป็น "เปิดหลัง stock" **1**.

### 📬 รอบที่ 10 — 12 ธ.ค. 69 · เขาถอนกติกา "ไม่ตอบ = ล็อก" · **ล็อกชื่อช่อง `stock` ให้ครบ**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 10** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-7.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 50–52** ใน
`PLAN.md` (และ **กฎข้อ 43 ขยายให้ครอบ `discount_pct`**).
✅ **เขารับกฎข้อ 39 และถอนย่อหน้านั้นเอง** — ⇒ **กฎข้อ 39 ทำงานครบวง**: เราค้าน เขาตรวจ เขาถอน.
🔴 **และข้อที่เขาวัดเพิ่มเปลี่ยนวิธีทำงานของทั้งสองฝ่าย ⇒ กฎข้อ 50**: **สภาพแวดล้อมที่ทีมโค้ด
ฝั่ง Choice ทำงานอยู่ก็ต่อออกไปยังโฮสต์ปลายทางไม่ได้เหมือนกัน (403 ตั้งแต่ชั้นพร็อกซี)**
⇒ **ไม่มีทีมโค้ดฝั่งไหนยิงถึงอีกฝั่งได้เลย** ⇒ ① **ตารางชื่อช่องต้องอยู่ในจดหมาย** ⛔ ไม่ใช่แค่
แนบไฟล์หรือบอกให้ไปอ่าน `meta` · ② ⛔ **ห้ามเขียนว่า "เชื่อมแล้ว/ตรวจแล้ว" จากจดหมายของอีกฝ่าย**
· ③ **คนเดียวที่ทดสอบปลายทางได้คือเจ้าของ** เพราะเขาเป็นเจ้าของทั้งสองฝั่ง.
📌 **และข้อนี้ยกระดับเรื่องเดิมจาก "ข้อจำกัดของเครื่องเรา" เป็น "สภาพปกติของโปรเจกต์"** — รอบ 8
เราเจอ 403 ของตัวเองแล้วจดว่าเป็นเรื่องฝั่งเดียว ⇒ ตอนนี้รู้ว่าเป็นทั้งสองฝั่ง จึงออกแบบรอบการ
ทำงานตามนั้น ไม่ใช่รอให้อีกฝ่ายมาตรวจให้.
✅✅ **เขายืนยันและล็อกชื่อช่อง `stock` ของบีดีครบ 4 ข้อ (ค้างจากรอบที่ 7)**:
`available_plus_transit_pieces` · `bd_can_restock` · **`bd_can_restock_reason`** (ชื่อที่เรา
**อนุมานต่อ** — เขาบอกว่าถูกแล้วเพราะ *"มันอธิบายช่องไหนก็ต้องพก `bd_` ของช่องนั้นมา ไม่งั้นความ
กำกวมที่เพิ่งแก้จะย้ายไปอยู่ที่ช่องเหตุผล"*) · และ `complete_through` ค่าเดียว + `order_round_date`
แยกที่ระดับบน ⇒ 🔓 **ของค้างข้อนี้ปิดแล้ว · ⛔ ห้ามเปลี่ยนชื่อช่องของ `stock` อีก** ·
⚠️ **ไม่มีอะไรต้องแก้ในโค้ด** — ทั้งสี่เป็นชื่อที่ shipped ไปแล้วตั้งแต่รอบที่ 7 (ตรวจ `OUT` ของ
`api/ptnstock.js` แล้ว).
⛔⛔ **แต่การล็อก `stock` ไม่ได้ยืนยัน `sales` ไปด้วย** — ตาราง `sales` เพิ่งเขียนเสร็จวันเดียวกัน
และยังไม่ถึงมือเขา ⇒ `FEEDS.sales.open` ยัง `false` และ **ความเงียบของเขาก็ไม่ใช่การยืนยัน**
(กฎข้อ 39 ใช้สองทาง) · ตารางจึงถูกวางไว้ **ในตัวจดหมาย** `ANSWER-TO-CHOICE-7.md` §2 ตามกฎข้อ 50.
🔤 **เขาส่งชื่อช่อง `promo` 18 ช่องมาครบ** พร้อมตารางว่า `null`/`""` แปลว่าอะไรต่อช่อง ⇒ จดเป็น
**กฎข้อ 51** ซึ่งเป็น **6 ข้อที่ตัวดึง (`api/ptnpull.js` — เขียนแล้ว 15 ธ.ค. 69) ต้องบังคับ
ตั้งแต่บรรทัดแรก** ·
📌 และวิธีที่เขาใช้ตรงกับของเรา: **เขารันตัวสร้างจริงแล้วดัมพ์ชื่อช่องมาเทียบก่อนส่ง (ตรงเป๊ะ 18)**
⇒ ไม่ได้เขียนจากความจำ — เหมือน `FIELDS-SALES.md` ที่เขียนจากซอร์สที่ผ่านเทสแล้ว.
⛔⛔ **`0` แปลไม่เหมือนกันสองฝั่ง และทั้งคู่ถูก ⇒ กฎข้อ 52**: ของเขา **`0` ในบริบทโปรไม่มี
ความหมาย** และหน้ากรอกตั้งค่าเริ่มต้นเป็น `0`/ว่าง ⇒ เขาส่ง **`null`** · ของเรา feed `sales` เป็น
**ยอดขาย** ⇒ **`0` มีความหมายจริง** (ขายได้ 0 / H&C ไม่ได้ซื้อวันนั้น) และเราแยกไว้แล้วเป็น
`health.zero` vs `health.missing` ⇒ 🔑 **ชนิดเดียวกับกฎข้อ 42 กลับทิศ: ค่าเริ่มต้นของฝั่งหนึ่ง
เป็นผลการวัดของอีกฝั่ง** ⇒ ตัวอ่านต้องอ่านกติกาจาก `meta.*_basis` ของ feed นั้น ⛔ ไม่ใช่จากกฎที่
ตัวเองใช้อยู่.
🔴 **`PARTNER_TOKEN_IN` ฝั่งเขายังไม่ตั้ง — เขาบอกเอง** ⇒ *"เปิดครบ 5 เส้น"* จริงในโค้ด **แต่ทุกเส้น
ตอบ 503 ให้บีดีตอนนี้** ⇒ ⚠️ **ถ้าเจ้าของยิงเข้าเส้นของเขาตอนนี้จะได้ 503 และไม่ใช่ความผิดฝั่งเรา**
และ ⛔ เราจะไม่เขียนว่าเส้นของเขาใช้งานได้จนเจ้าของเห็น 200.
📌 **และนี่คือเรื่องที่สามในสองวันที่ "สวิตช์เปิด" ≠ "ใช้ได้"** (เรา: `HC_OUTLETS` ตั้งแล้วแต่เส้น
ยังไม่ได้เขียน · เรา: `stock` เปิดแล้วแต่ยังไม่มีใครอัพไฟล์ · เขา: เปิด 5 เส้นแต่ token ยังไม่ตั้ง)
⇒ **กฎข้อ 45 ต้องถามสามชั้นเสมอ: เขียนแล้วหรือยัง · เปิดหรือยัง · ตั้งค่าครบและมีข้อมูลหรือยัง**
⛔ ไม่ใช่สองชั้น.
⚠️ **หน่วยของ `discount_baht_per_unit` เขายืนยันว่าพิสูจน์จากข้อมูลไม่ได้** (หน้ากรอกไม่แสดง
ตัวเลือกหน่วยตอนโปรเป็นแบบ "ซื้อลด" ⇒ ค่าที่เก็บเป็นค่าเริ่มต้นหรือค่าค้าง) ⇒ ต้องถามทีมงาน ·
และเขาเตือนให้ **ระวัง `discount_pct` เท่ากัน** เพราะ **ยังไม่ยืนยันฐานที่มันคิด** ⇒ **กฎข้อ 43
ขยายให้ครอบทั้งสองช่อง**: เปอร์เซ็นต์ที่ไม่รู้ฐาน กับเงินต่อหน่วยที่ไม่รู้หน่วย ใช้ไม่ได้เท่ากัน.
📌 **และรอบนี้ไม่มีกฎไหนของเราต้องเปลี่ยนตามจดหมายเลย** — ① เป็นการถอนกฎของเขาเอง · ② ④ เป็นการ
ยืนยัน · ⑤ ⑥ เป็นการรายงานตัวเอง ⇒ ตรงกับกฎ *"ห้ามเปลี่ยนกฎตามจดหมายของคู่ค้า"* พอดี:
**รอบที่ไม่มีอะไรให้เปลี่ยน คือรอบที่คำตอบ "ไม่เปลี่ยน" ถูกต้อง** ⛔ ไม่ใช่รอบที่เราอ่านไม่ละเอียด.

### 📏 รอบที่ 11 — 13 ธ.ค. 69 · **ช่อง `unit` ผิดรูปซอง — เขาทักถูก และเรากวาดทั้งซอง**
คำตอบของเราคือ **`tools/partner-choice/ANSWER-TO-CHOICE-8.md`** ซึ่ง **ใช้แทนฉบับที่ 7 ได้ทั้งฉบับ**
(ตาราง `sales` ถูกยกไปวางไว้ในนั้นครบ) — อ่านไฟล์นั้นก่อนตอบอะไรให้คู่ค้าต่อ. กฎใหม่คือ **ข้อ 54**
ใน `PLAN.md`. เขาทักมาสองข้อ **และถูกทั้งสองข้อ**.
🔤 **① `unit` ส่งมาเป็น object ทั้งที่ซองระบุว่าเป็นข้อความหรือ `null`** (เขาเจอตอนเขียนตัวอ่าน
`stock` ของบีดี · เขียนกำกับมาเองว่าไม่บล็อกเพราะตัวอ่านเขารับสองรูปและรายงาน `unit_shape`).
🔑 **เราตรวจกับกฎของเราเองก่อน แล้วจึงเปลี่ยน ⛔ ไม่ใช่เปลี่ยนเพราะจดหมายขอ** (ลำดับเดียวกับรอบ 7)
— และสิ่งที่เจอคือ **มันขัดกับกฎข้อ 30 ของเราเอง** *"ซองของทุก feed ทั้งสองฝั่งต้องมีรูปเดียว"*
ซึ่งเขียนขึ้นตอนเขาจับ `complete_through` ได้ · 📏 หลักฐานฝั่งเขา: feed `promo` ของเขาส่ง
`unit = null` และประกาศไว้ใน §"ช่องระดับซอง" ของจดหมายเขาเอง.
🔻 **และนี่คือความผิดชนิดเดียวกันรอบที่สอง ซึ่งแพงกว่าตัวช่อง**: ตอนแก้ `complete_through` เราแก้
**เฉพาะช่องที่เขาชี้** ไม่ได้กวาดช่องอื่น ⇒ `unit` หลุดมาอีกรอบ (บทเรียนรอบที่ 6 *ค้นครั้งเดียวไม่พอ*
และกฎข้อ 30 เองที่ว่าต้องกวาด **ทุกช่อง** ไม่ใช่ช่องที่เพิ่งแก้) · ⛔ **อันตรายกว่าที่เห็น**: ตัวอ่าน
ที่เดาว่าเป็นข้อความจะได้ **`[object Object]`** ซึ่ง **ดูเหมือนค่าจริง** ⇒ ไม่พังและไม่มีใครเห็น.
⇒ `unit` = **`"piece"` ข้อความค่าเดียว** จาก **`UNIT_QTY` ใน `api/partner.js` ที่เดียว** (เหตุผล
เดียวกับ `tokenOk`/`stockField`) · กฎย้ายไป **`unit_rules`** ครบทุกตัวอักษร ⇒ **ไม่มีข้อเท็จจริงไหน
หาย** · ⛔ **ตัด `quantity` ที่ซ้ำกับ `unit` ทิ้ง** (หน่วยอยู่ที่เดียว) · ✅ **ชื่อช่องของแถวไม่ขยับ
เลย** — `stock` ยัง 11 ช่องเดิมที่เขาล็อกไว้รอบ 10 ⇒ ตัวอ่านแถวของเขาไม่ต้องแก้.
🔒 **กติกาที่ใช้แยกว่าช่องไหนเป็น object ได้: ชื่อช่องต้องบอกรูปของค่า** — `basis`/`health`/`days[]`/
`rows[]`/`feeds[]`/`unit_rules` ชื่อบอกไว้เองและฝั่งเขาก็ใช้แบบเดียวกัน · `meta.complete_through`
เป็น map ได้เพราะตกลงไว้แล้วว่าตอบคนละคำถามกับของ feed (กฎข้อ 17/18).
⚠️⚠️ **ด่านที่สำคัญกว่าการแก้ช่องนี้ คือด่านที่กันไม่ให้เกิดรอบที่สาม**: `envShape()` ในชุดทดสอบ
ไล่ **ทุกช่องระดับบนสุดของทุกคำตอบ** เทียบกับลิสต์ขาวที่เขียนชื่อไว้ทีละตัว ⇒ **ช่อง object ใหม่ที่
ไม่ได้ตั้งใจทำให้ชุดทดสอบพังทันที** (พิสูจน์ด้วยการแกล้งใส่ช่องชื่อ `some_date` — 1 check พังจริง).
⚠️ **ของบีดีเป็น `"piece"` ส่วนของเขาเป็น `null` — คนละคำตอบ คนละเหตุผล และถูกทั้งคู่** (ของเขา
หน่วยอยู่ต่อแถวที่ `qty_unit` · ของบีดีทุกจำนวนเป็นชิ้นจริงตามข้อตกลงข้ามฝั่ง สิ่งที่ต่างต่อแถวคือ
`pack_size` ไม่ใช่หน่วย) ⇒ ชนิดเดียวกับ `complete_through: null` ที่สองฝั่งเหตุผลคนละข้อ
⛔ **ห้ามยุบสองเหตุผล** (กฎข้อ 42/52 กลับทิศ).
🔻 **ตอนกวาดเจออีกข้อ แก้ไปด้วย**: `meta.unit` เขียนว่าทุกแถวมี `qty_cases` ทั้งที่เส้น `sales`
**ไม่ส่งช่องนั้นเลยโดยตั้งใจ** ⇒ **ใบสัญญาขัดกับประตูของตัวเอง**.
🙏 **ขอกลับ 1 ข้อ**: ให้เขา **เก็บตัวอ่านที่รับได้สองรูปไว้ก่อน** จนกว่าจะเห็นรูปใหม่จากการยิงจริง —
เหตุผลเดียวกับที่บีดีต้องเก็บ `STOCK_RENAMES`: **ของเก่าที่ยังพูดชื่อเดิม คือด่านที่สำคัญกว่าตัวชื่อ**.
📬 **② *"ตารางชื่อช่อง `sales` ยังไม่มาถึงเรา"* — ก็ถูก**: ตารางอยู่ใน `ANSWER-TO-CHOICE-7.md` §2
ตั้งแต่ 12 ธ.ค. **แต่เจ้าของยังไม่ได้ส่งต่อ** ⇒ ⛔ ไม่ใช่ความผิดเขา และ ⛔ ไม่ใช่ว่าเราบอกให้ไปอ่านเอง
⇒ ยกตารางทั้งก้อนไปวางใน `-8` และกำกับ `-7` ว่าถูกแทนแล้ว **เพื่อให้เจ้าของส่งไฟล์เดียวจบ**
🔑 **บทเรียน: จดหมายที่เขียนเสร็จแต่ยังไม่ถึงมือคู่ค้า มีค่าเท่ากับยังไม่ได้เขียน** — กฎข้อ 50 บอกว่า
ตารางต้องอยู่ในจดหมาย แต่ยังขาดอีกครึ่ง: **ต้องยืนยันว่าจดหมายถึงแล้วด้วย** ⇒ ทุกครั้งที่ขออะไรจาก
คู่ค้า ให้ถามตัวเองก่อนว่า *"ฉบับก่อนถึงเขาหรือยัง"*.
⚠️ พิสูจน์ด่านของรอบนี้ด้วยการถอดออกทีละอัน (`node test/partner.test.mjs` — **380 checks**):
`unit` ของ `stock` กลับเป็น object **5 checks พัง** · ของ `sales` **4** · ของ `meta` **2** ·
ปล่อยให้ `quantity` ซ้ำใน `unit_rules` ของ `stock` **1** · ของ `sales` **1** · ให้ `meta` อ้าง
`qty_cases` อีก **1** · และด่านกวาดทั้งซอง (แกล้งใส่ช่อง object ใหม่) **1**.
⚠️ **และด่านที่ถอดออกต้อง *รายงาน* ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง** — รอบแรกถอด `unit` กลับเป็น
object แล้วเทสอ่าน `ok.body.unit_rules.quantity` ของ `undefined` จึง throw ทั้งไฟล์ ⇒ ทุกการอ่าน
`unit_rules` ในชุดทดสอบต้องผ่าน `(x||{})` แล้วจำนวนที่พังจึงขึ้นจาก crash เป็น 5/4 (บทเรียน
`borrow`/`butgt` ซ้ำรอบที่สาม — **กฎนี้ต้องใช้ตั้งแต่ตอนเขียนเทส ไม่ใช่ตอนถอดด่าน**).

### 🏷 รอบที่ 12 — 14 ธ.ค. 69 · **Choice รับตาราง `promo` ทั้ง 24 ช่อง และจับบั๊กได้ 3 ข้อ ถูกทั้งหมด**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 12** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-9.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 58–61** ใน
`PLAN.md`. ⇒ แถวหนึ่งเป็น **26 ช่อง** (เดิม 24) · `partner` **380 checks** · `ptnpromo` **76**.
🔴 **ข้อที่ใหญ่ที่สุด และใหญ่กว่าที่เขาแจ้ง — `has_promo:false` รวม "ไม่มีโปรจริง" เข้ากับ
"แปลไม่ออก"** (กฎข้อ 58). เขาชี้ว่า `terms_text` อ่านจาก `p` ⇒ `p=null` ⇒ เงียบ **ถูกแล้ว** แต่
ไล่ขึ้นไปอีกชั้นเจอว่า **ด่านของตัวเขียนคือตัวแปลเอง** — `if(ptx&&poPromo(ptx))fl.pm=ptx;` ⇒
ข้อความที่อ่านไม่ออก **ไม่เคยถูกเก็บลงฐานข้อมูลเลย** ⇒ แก้ตอนอ่านไม่ได้ เพราะไม่มีอะไรให้ส่ง.
📏 **วัดด้วยการเทียบสองเทสต์ในไฟล์เดียวกัน**: `ORD_PROMO` (ตัวตัดเงื่อนไขออกจากชื่อสินค้า) รับ
**8 แบบที่ `poPromo` อ่านไม่ออก** — `Twin Pack` · `(6+1)` · `6F1`/`12F1` ที่ไม่มี `On-inv` นำหน้า ·
`W% 152.64` เปล่า ๆ · `Franchise` · `WashXpress` · ช่วงวันในวงเล็บล้วน ⛔ **สองแบบแรกคือโปรแถมจริง**
⇒ เคยรายงานออกไปว่า *"ยูนิลีเวอร์ไม่ให้โปร"* ทั้งที่ใบเขียนไว้.
⇒ เก็บไว้ที่ **`pmu` ช่องพี่น้อง ⛔ ไม่ใช่ `pm`** — `pm` ถูกอ่านทั้งเว็บ (`psPromoOf` ·
`renderPromoEnd` · `peHasPm`) การยัดข้อความที่ไม่ใช่โปรลงไปจะทำให้หน้ารายการสั่งก่อนหมดโปรนับ
มันเป็นโปร **และทำให้แบนเนอร์ "อัพรอบนี้ซ้ำหนึ่งครั้ง" หายไปเงียบ ๆ** ⇒ ⛔ `peHasPm` ห้ามนับ `pmu`.
⇒ `terms_text` อ่านจาก `pm || pmu` · เพิ่ม **`terms_unreadable`** ⇒ **สี่สถานะ ห้ามยุบ**
(มีโปร / ไม่มีโปรจริง / ใบเขียนไว้แต่แปลไม่ออก / ไม่มีแถวเลย) ประกาศที่ `PROMO_BASIS.states`.
🔑 **และหมุด `POSTATUS.data[d].pmr` สำคัญกว่าตัวเลข** — รอบที่อ่านด้วยกฎเก่าจะตอบ
`terms_unreadable_rows: 0` ซึ่ง **อ่านว่า "ใบสะอาดทั้งใบ"** ทั้งที่ของจริงคือ *ไม่เคยเก็บไว้ให้นับ*
⇒ `health.terms_unreadable_known` บอกความต่างนี้ (กฎ `peHasPm` เป๊ะ ๆ) · วิธีแก้คือ
**แอดมินอัพใบรอบนั้นซ้ำหนึ่งครั้ง** ⛔ ไม่ใช่แก้โค้ด.
🚫 **และสิ่งที่จงใจไม่ทำ**: ⛔ **ไม่ขยาย `poPromo` ให้รับ 8 แบบนั้น** — `\d+F1` เปล่า ๆ อาจไปตรงกับ
ชื่อสินค้า และจะขยับตัวเลขที่เจ้าของเห็นแล้ว (51→36 ฯลฯ) ⇒ กฎ `poClosedKind`: **ไม่เดา ไม่บล็อก
แต่บอก** ⇒ ล็อกการอัพไฟล์รายงานคำที่เจอตรง ๆ ⇒ **การอัพใบจริงครั้งแรกคือการวัด**
⛔ ไม่เดาความถี่ลงเอกสาร (หลักเดียวกับ `health.multi_term_rows`).
🔤 **`is_twin_pack` → `promo_is_twin_pack` — เปลี่ยนเพราะเขาอ่านผิดเอง** (กฎข้อ 59). จดหมายเขาเขียนว่า
ช่องนี้คือ *"ช่องเดียวที่อธิบายส่วนต่างลังละกี่ชิ้น 2 เท่าได้"* ⇒ 🔴 **ผิด และต้องค้านก่อนเขาเขียน
ตัวอ่าน**: ช่องนี้ตอบว่า *เงื่อนไขโปรรอบนี้เขียนคำว่า Twin Pack ไว้* ⛔ ไม่ใช่ *"สินค้าเป็นแพ็คคู่"*
และจะเป็น `false` สำหรับสินค้าแพ็คคู่ที่รอบนั้นไม่มีโปร = **แถวส่วนใหญ่ของใบ** · สิ่งที่อธิบาย
ส่วนต่าง 2 เท่าคือ **`pack_size` + ชื่อสินค้า** ซึ่งเคาะกันไปแล้วรอบที่ 5 (บีดีนับแพ็คคู่เป็น
1 หน่วย = คนละหน่วยนับ ไม่ใช่ใครผิด) ⇒ **การที่เขาอ่านผิดคือหลักฐานว่าชื่อกำกวมจริง**
⇒ เปลี่ยนก่อนเปิดสวิตช์ 📌 **ลำดับเหมือนรอบที่ 7 เป๊ะ ๆ: ตรวจเองก่อน แล้วจึงเปลี่ยน** ⛔ ไม่ใช่
เปลี่ยนเพราะจดหมายขอ · ⚠️ และต้องรับชื่อเก่าต่อ (**`PROMO_RENAMES` ใน `api/partner.js` ที่เดียว**
คู่กับ `STOCK_RENAMES`) เพราะ **แท็บแอดมินที่เปิดค้างไว้ก่อน deploy ยังส่งชื่อเดิม** ⇒ ไม่รับ
= ธง `false` ทุกแถวเงียบ ๆ ซึ่งคือบั๊กเดียวกับที่กำลังแก้อยู่พอดี.
📅 **ปีของช่วงวันเดาจากนาฬิกา — เขาถูก และกฎที่เขาเสนอมาแย่กว่า `null`** (กฎข้อ 60).
`pmWinEnd` ใช้ `new Date()` ⇒ 📏 วัดแล้ว เผยแพร่รอบเก่าซ้ำตอนวันนี้ **ปีผิด 4 จาก 12 เดือน**
(รอบ ม.ค.–เม.ย. ได้ช่วงวันเป็นปี 2027) ⇒ **กฎข้อ ③ ของ `lib/archive.js` ที่บีดีเขียนเอง** —
นับจากข้อมูล ไม่ใช่นาฬิกา ⇒ `pmWinEnd(d,mo,ref)` · `pmFlags(txt,ref)` · feed ส่งรอบมาเป็นหมุด ·
🆕 เพิ่ม **`promo_window_start`** (`PM_RX.win` จับไว้ 4 กลุ่มอยู่แล้วแต่เดิมใช้แค่ 2).
🔻 **เขาขอให้ "ขยับปีปลาย +1 ก่อน แล้วค่อย null" — ตรวจแล้วขอไม่ทำ**: 📏 ยึดรอบแล้ว
**กลับหัว 0 จาก 60 กรณี** (12 เดือน × 5 วันที่อัพใบ รวมคร่อมปี `(25ธค-24มค)` ครบ 5) ⇒ กิ่งขยับปี
ยิงได้เฉพาะรูปที่หมุดรอบไม่มีทางสร้าง และ **เมื่อยิงจะได้ช่วง 336–364 วัน** สำหรับรอบที่ยาว
~30 วัน = **ตัวเลขที่เดาแล้วดูเหมือนค่าจริง** (ชนิดเดียวกับ `[object Object]` ที่เขาเตือนมารอบ 11)
⇒ เหลือกฎเดียว **ปลายอยู่ก่อนต้น ⇒ `null` ทั้งคู่** บังคับสองชั้น (ไคลเอนต์ + เซิร์ฟเวอร์).
⚠️ **หน้า 📅 รายการสั่งก่อนหมดโปร ยังยึดวันนี้** เพราะดูรอบปัจจุบัน/ก่อนหน้าเท่านั้น ⇒ ย้ายไป
ยึดรอบคือการขยับตัวเลขที่เจ้าของเห็นแล้ว **ต้องวัดและบอกก่อน ไม่ทำเงียบ ๆ**.
📦 **เพดานแถวประกาศใน `meta` แล้วทั้งที่เขาบอกว่า "ไม่ต้องทำตอนนี้"** (กฎข้อ 61) — เพราะหลักข้อนี้
**เขาขอกับเส้น `sales` ของบีดีเองไว้แล้ว** (*"ต้องโดน 413 ก่อนจึงจะรู้เพดาน"*) ⇒ ทำทุกเส้น
⇒ **`ROW_CAPS` อยู่ใน `api/partner.js` ที่เดียว** แล้วปลายทาง re-export ไปบังคับใช้
⚠️ **ทิศ import ห้ามกลับ** (`api/partner.js` ห้าม import `@vercel/blob` — กฎข้อ ①)
⚠️ **สองชนิด ห้ามยุบ**: `*_publish` เกิน ⇒ **ไม่เผยแพร่ชุดนั้นเลย** ⇒ รอบ/วันนั้น **หายจาก feed
เงียบ ๆ ฝั่งคู่ค้า** เพราะคำเตือนขึ้นที่ล็อกแอดมินซึ่งเขาอ่านไม่ได้ ⇒ ล็อกจึงต้องเขียน
**ผลที่ตามมาฝั่งคู่ค้า** ไม่ใช่แค่ "ยังไม่ส่ง" · `*_answer` เกิน ⇒ **413 บอกให้ย่อช่วง**.
🙏 **ช่อง `on_invoice_free_code` ที่เขาขอ — ตอบไม่ได้จริง ๆ** ⇒ ประกาศไว้ที่
`PROMO_BASIS.on_invoice_free_code` ว่า **ใบไม่เคยเขียนรหัสของแถมฝั่ง on-invoice** (เขียนแค่
`On-inv 6F1`) และ ⛔ ห้ามอนุมานว่าแถมตัวเอง · `bbf_free_code` เป็นของ **off-invoice จากไฟล์ BUM**
⇒ ใช้แทนกันไม่ได้ 🔑 หลักเดียวกับ `bbf_free_code_source: "assumed_self"` เพียงแต่ด้านนี้
**ไม่มีแม้แต่การอนุมานให้ติดป้าย** ⇒ บอกว่าไม่มี ดีกว่าเดา.
⚠️ **เอกสารผิด 4 จุดที่เขาจับได้ แก้ครบ** — `previous_round` ตกจากตาราง · `health.ok_note` ตก ·
`promo_kinds` มี **8 คีย์ ไม่ใช่ 7** และ **คีย์ชื่อ `off_free` ⛔ ไม่ใช่ `bbf`** (ตัวอ่านที่เขียน
ตามจดหมายจะหาไม่เจอ) · **400 `bad_round`** และ **503 `store_unavailable`** ตกจาก §7 ·
และของเส้น `sales` อีก 2 จุด: `qty_pieces` กับ `amount_baht` **nullable จริง** ตามที่เขา handle ไว้.
📌 **บทเรียนรอบนี้ — ความผิดซ้ำของฝั่งเราคือ "คำกล่าวที่แรงกว่าที่โค้ดรองรับ"**:
`complete_through` (รอบ 7) · `unit` (รอบ 11) · `no_promo_is_a_fact` + `qty_pieces` + `amount_baht`
(รอบนี้) ⇒ คราวนี้ไม่ได้แก้เฉพาะช่องที่ถูกชี้ แต่ **ไล่ทุกช่องที่เอกสารเคลมว่า "ไม่มีทางเป็น null"**
กับซอร์สจริงของทั้งสองเส้น (กฎข้อ 30 ตระกูลเดียวกัน แต่คนละหน้า: ข้อ 30 คือข้อความที่อ้าง
**สถานะชั่วคราว** ส่วนข้อนี้คือข้อความที่อ้าง **ความแน่นอนที่โค้ดไม่ได้ให้**).
พิสูจน์ด้วย **`node test/partner.test.mjs`** (380 checks) และ
**`node test/browser/ptnpromo.test.cjs`** (76 checks).
⚠️ พิสูจน์ทุกด่านด้วยการถอดออกทีละอัน — ฝั่งเซิร์ฟเวอร์: ล้าง `terms_text` ตอน `has_promo:false`
(บั๊กเดิม) **2 checks พัง** · ล้างธงแพ็คคู่/ช่วงวันตอนไม่มีโปร **1** · ไม่รับชื่อช่องเดิม **1** ·
ไม่นับ `terms_unreadable_rows` จากแถวจริง **1** · ไม่เก็บ `terms_kept` **1** · ไม่ส่ง
`terms_unreadable` **3** · ไม่ส่ง `promo_window_start` **2** · ปล่อยช่วงกลับหัวผ่าน **1** ·
ไม่ประกาศ `row_cap` **1** · ไม่บอก `terms_unreadable_known` **1** · `scope_note` ไม่พูดถึง
`terms_unreadable` **1** · `basis` ไม่ประกาศสี่สถานะ **2** · ไม่บอกความหมายแพ็คคู่ **1** ·
ไม่บอกว่าใบไม่เขียนรหัสของแถม **1** · ไม่บอกกฎปี **2** · `meta` ไม่ประกาศเพดาน **2** ;
ฝั่งเบราว์เซอร์: ตัวเขียนไม่เก็บข้อความที่แปลไม่ออก **3** · ไม่เขียนหมุด `pmr` **1** ·
ไม่รายงานคำที่แปลไม่ออกในล็อก **1** · อ่านธงแพ็คคู่จาก `p` **1** · นับ `twin_pack` จาก `p` **1** ·
`terms_text` อ่านจาก `p` อย่างเดียว **2** · ไม่ส่ง `terms_unreadable` **4** · ไม่ส่ง
`promo_window_start` **4** · `pmFlags` ยึดนาฬิกา **1** · ไม่ส่ง `terms_kept` ขึ้นเซิร์ฟเวอร์ **1** ·
ถอดด่านช่วงกลับหัว **1** · ใช้กฎขยับปีที่คู่ค้าเสนอ **1**.
⚠️⚠️ **สามบทเรียนจากการเขียนชุดทดสอบรอบนี้ ทุกข้อเป็นกฎเดิมของโปรเจกต์:**
① **fixture ที่ใช้รอบใกล้วันนี้พิสูจน์กฎปีไม่ได้** — ยึดรอบกับยึดนาฬิกาให้คำตอบเดียวกัน แล้วด่าน
จะผ่านทั้งสองแบบ ⇒ ต้องมีรอบ `FAR = 2026-02-25` (บทเรียน `salesOldMonths` เป๊ะ ๆ) ·
② **ด่านที่อ่านซอร์สต้องอ่านบรรทัดที่รับน้ำหนักจริง** — เช็ก `/แปลไม่ออก/` ผ่านทั้งที่ถอด
`Object.keys(pmUnk)` ออกแล้ว เพราะข้อความยังอยู่ ⇒ ต้องเช็กตัวที่ขับมัน ·
③ **`poPromo(raw,r)` ใน `ptnPromoRows` ไม่ใช่ด่าน** — ถอด `,r` ออกแล้วไม่มีอะไรพัง เพราะช่วงวันที่
ส่งออกอ่านจาก `F` ⇒ **เขียนกำกับไว้ว่าไม่ใช่ด่าน** ⛔ ไม่ปล่อยให้คนอ่านคิดว่ากันไว้สองชั้น
(กฎเดิม: โค้ดตายที่หน้าตาเหมือนด่าน แย่กว่าไม่มีด่าน).

### 🔓 รอบที่ 13 — 14 ธ.ค. 69 · **Choice ยืนยัน 26 ช่อง ⇒ เปิดสวิตช์ `promo` + `sales`**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 13** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-10.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 62–64** ใน
`PLAN.md`. ⇒ `partner` **380 checks** · `ptnpromo` **76**.
🔓 **เปิดสองเส้นพร้อมกัน** — `promo` (Choice ยืนยัน 26 ช่องหลัง **อ่านซอร์สของบีดีเอง** แล้วเทียบ
ตารางในจดหมาย: ตรง 26/26) และ `sales` (เขายืนยัน 10 ช่องมา **สองฉบับติดกัน** รอบ 12 §11 + รอบ 13 §9
เขียนตรงกันว่า *"รอคุณพลิกสวิตช์อย่างเดียว"*) ⇒ **กฎข้อ 39 ทำงานครบวงเป็นรอบที่สอง**: เรารอคำตอบ
เป็นตัวหนังสือแทนที่จะเปิดไปก่อน — ต้นทุนคือหนึ่งรอบจดหมาย ถูกกว่าการเปลี่ยนชื่อช่องหลังเขาเขียน
ตัวอ่านไปแล้วมาก.
⚠️⚠️ **แต่ไม่ได้เปิดเพราะจดหมายบอกว่าตรง — นับซอร์สเองอีกรอบก่อนพลิก** (กฎข้อ 62):
`OUT` ของ `api/ptnpromo.js` = **26** · `rowOf` ของ `api/ptnsal.js` = **10** ⇒ ตรงกับที่เขานับ
🔑 **ถ้าไม่ตรง แปลว่ามีฝ่ายหนึ่งอ่านเอกสารคนละฉบับกับโค้ด ซึ่งต้องรู้ก่อนเปิด ไม่ใช่หลังเปิด** ·
⛔ **หลังเปิดแล้วห้ามเปลี่ยนชื่อหรือความหมายของช่องในสองเส้นนั้นอีก** (สัญญา `/v1/`: เพิ่มได้).
🔻 **เขารับคำค้านทั้งสองข้อของรอบที่ 12 เต็ม ๆ** — ① `is_twin_pack` เขาอ่านผิดเอง และเขียนเองว่า
เป็น *"คำกล่าวที่แรงกว่าที่ข้อมูลรองรับ"* ชนิดเดียวกับที่เขาไล่จับในเอกสารของเรามาสามรอบ
⇒ 👍 รับว่าการเปลี่ยนชื่อเป็น `promo_is_twin_pack` ถูกแล้ว **เพราะเขาอ่านผิดจริง = หลักฐานในตัวเอง** ·
② กฎ "ขยับปีก่อนแล้วค่อย null" ที่เขาเสนอ เขารับว่าผิดหลังเห็นผลวัด (ช่วง 336–364 วัน)
⇒ 📌 **ลำดับที่ต้องรักษา: ตรวจเองก่อน แล้วจึงเปลี่ยน** ⛔ ไม่ใช่เปลี่ยนเพราะจดหมายขอ — รอบนี้
พิสูจน์สองทางว่าถ้าแก้ตามจดหมายเฉย ๆ เขาจะได้ `terms_text` ที่ยังว่าง **และ** ช่องที่โกหกเงียบ ๆ เพิ่มมา.
🟨 **สถานะที่ห้าของ `promo` — ใบระบายสีเองว่าแถมในบิล แต่บีดีอ่านเงื่อนไขไม่ออกเลย** (กฎข้อ 63).
เขาทักว่าข้อความที่ **ตัวตรวจทั้งสองตัวไม่รู้จัก** (ไม่ตรงทั้ง `poPromo` และ `ORD_PROMO`) ยังไม่ถูกเก็บ
และไม่ถูกนับ ⇒ **ถูก** · 🔻 **แต่ `else` ที่เขาเสนอ (นับทุกข้อความที่ไม่รู้จัก) วัดแล้วใช้ไม่ได้**:
`ptx` คือ **สองช่องชื่อสินค้าของใบเอง** ⛔ ไม่ใช่คอลัมน์โปร (ใบไม่มีคอลัมน์โปรเลย) ⇒ จะนับชื่อสินค้า
ทุกแถวที่ไม่มีโปร = หลักร้อยต่อรอบ ⇒ 🔑 **คำเตือนที่ขึ้นกับทุกแถว คือคำเตือนที่ไม่มีใครอ่าน**
(กฎ *"คำเตือนที่ไม่มีใครไปถึง ไม่ใช่ safeguard"* กลับทิศ — อีกด้านของเหรียญเดียวกัน).
✅ **ด่านที่ไม่มีการเดาเลยคือแถบสีของใบเอง** — `POSTATUS.data[d].items[c].p` เขียนเฉพาะตอนช่องชื่อ
เป็น **สีเหลือง = ของแถมหน้าบิล** (และเก็บมาตั้งแต่ไหนแต่ไร โดย **ไม่มีใครอ่านเลยทั้งเว็บ** — ตรวจแล้ว)
⇒ ระบายสีแต่ผลิตเงื่อนไขของแถมไม่ได้ ⇒ นับไว้ที่ **`health.form_marked_unexplained_rows`**
+ ล็อกการอัพไฟล์ **ชื่อรหัสให้แอดมิน** + ประกาศที่ `PROMO_BASIS.states.form_marked_unexplained`
และยกเว้นไว้ใน `scope_note` ⇒ เลขนี้ `> 0` ⇒ ⛔ **ห้ามอ่านรอบนั้นว่า "ยูนิลีเวอร์ไม่ให้โปร" แบบเหมารวม**.
⛔⛔ **ไม่มีธงรายแถว โดยตั้งใจ และข้อนี้สำคัญกว่าตัวเลข** — 📏 วัดบนใบ 25 พ.ย. 69:
**36 รหัสมีข้อความ · 34 รหัสระบายสี** ⇒ ใบ **ไม่ได้ระบายทุกแถวที่มีของแถม** ⇒ ธง `false` รายแถวจะ
อ่านว่า *"แถวนี้ไม่มีของแถม"* ซึ่งไม่จริง ⇒ 🔑 **ธงที่โกหกในทางกลับกัน แย่กว่าไม่มีธง**
⇒ รายชื่อรหัสไปอยู่ที่ล็อกของแอดมิน ซึ่งเป็นฝั่งที่เปิดใบดูได้ (หลักเดียวกับ `fl.xu`) ·
📏 **และวัดวันนี้ได้ 0 รหัส** ⇒ **เป็นตาข่าย ⛔ ไม่ใช่การซ่อมของที่พังอยู่ — ห้ามเคลมเกินกว่านั้น** ·
⛔ **ห้ามเอา `it.b`/`it.f` จากแถบสีมาเติมเป็นโปรเอง** ทั้งที่บางแถวอ่านตัวเลขจากสีได้: ระบายสีแล้ว
เขียนเงื่อนไขคนละรูป แปลว่ารูปนั้นเรายังไม่เคยเห็น ⇒ กฎ `poClosedKind`: **ไม่เดา ไม่บล็อก แต่บอก**.
⚠️⚠️ **และรอบนี้เจอด่านของเราเองที่กำลังจะหายไปเงียบ ๆ ตอนไล่ตรวจก่อนพลิกสวิตช์** (กฎข้อ 64):
§⑮ ของ `test/partner.test.mjs` เขียนว่า `!fp.open ? (ตรวจ 503) : true` ⇒ **เงียบไปเองทันทีที่เปิดเส้น**
ทั้งที่ด่านพี่น้องของมันอีกสองอัน (§⑩ ของ `stock` และ §⑬ ของ `sales`) **แก้บทเรียนข้อนี้ไปแล้วทั้งคู่**
— ค้างอยู่อันเดียว ⇒ แก้เป็น **ปิดสวิตช์ชั่วคราวแล้วคืนค่าเดิมเสมอ** ⛔ ไม่อ่านค่าจริง
🔑 **ตระกูลเดียวกับกฎข้อ 30 แต่คนละหน้า**: ข้อ 30 คือ *ข้อความ* ที่อ้างสถานะชั่วคราว · ข้อนี้คือ
*ด่าน* ที่อ้างสถานะชั่วคราว — และ `needs` ของ promo โดนทั้งสองแบบพร้อมกัน (ด่านเคยบังคับว่าต้องเขียนว่า
*"ชื่อช่องต้องเคาะ"* ซึ่ง **ผิดเองทันทีที่เขาเคาะมา** ⇒ ย้ายไปบังคับ `needs` ว่าง + `note` แยกสองสวิตช์).
🩺 **และกฎข้อ 30 ดักข้อความของเราเองอีกรอบในวันเดียวกัน** — `note` ของ `sales` ที่เพิ่งเขียนใหม่
มีคำว่า *"ยังไม่ได้ตั้ง env HC_OUTLETS"* ⇒ **ด่านที่เพิ่งเพิ่มจับได้ทันที** เพราะที่นั่นไม่มีทางรู้ว่า
ตั้งแล้วหรือยัง ⇒ เขียนเป็น **สาเหตุที่เป็นไปได้** แล้วชี้ไป `configured.HC_OUTLETS` ที่เครื่องอ่านเอง.
📌 **และข้อที่ต้องย้ำกับทั้งสองฝ่าย: "เปิดสวิตช์แล้ว" ยังไม่เท่ากับ "มีข้อมูลให้ดึง"** (กฎข้อ 45
เป็นรอบที่สี่) — ทั้งสามเส้นของบีดีประกอบก้อนใน **เบราว์เซอร์ของแอดมินตอนอัพไฟล์** ⇒ `promo` รอ
**ใบสั่งซื้อเปล่า (Confirm)** · `sales` รอ **ไฟล์ยอดขายรายวัน** · `stock` รอ **ไฟล์สต็อก** —
อย่างละหนึ่งครั้ง ⇒ ⛔ **แก้ด้วยการอัพไฟล์ ไม่ใช่แก้โค้ด** และเขียนไว้ที่ `meta.feeds[*].note` ให้
เครื่องอ่านแล้ว · ⚠️ **บีดียังไม่มีตัวดึงขาออก (`pull`)** ⇒ ถึงเส้นของ Choice จะพร้อมครบ ข้อมูลก็ยัง
ไม่ไหลเข้าฝั่งบีดี — บอกเขาตรง ๆ แล้ว เพื่อไม่ให้รอผิดเรื่อง.
⚠️ พิสูจน์ด่านของรอบนี้ด้วยการถอดออกทีละอัน (**18 ด่าน พังจริงทุกอัน**) — ฝั่งเซิร์ฟเวอร์:
เปิดสวิตช์แล้วยังมี `needs` ค้าง **2 checks พัง** · ปิดสวิตช์ promo กลับ **3** · ปิด sales กลับ **3** ·
`note` ของ promo ไม่บอกวิธีแก้ **1** · `note` ของ sales ไม่ชี้ `configured.HC_OUTLETS` **2** ·
`note` เคลมเองว่า env ยังไม่ตั้ง **1** · `basis` ไม่ประกาศสถานะที่ห้า **1** · ไม่บอกว่าทำไมไม่มีธง
รายแถว **1** · ตัวเผยแพร่ไม่เก็บตัวเลข **1** · ไม่ผ่าน `NI` (ค่าติดลบผ่าน) **1** · ประตูไม่ส่ง **1** ·
`scope_note` ไม่ยกเว้น **1** · ประตูไม่เช็กสวิตช์ `FEEDS` **1** ; ฝั่งเบราว์เซอร์: ตัวเขียนไม่เก็บรหัส
**1** · ไม่รายงานในล็อก **1** · ล็อกไม่บอกผลที่ตามมาฝั่งคู่ค้า **1** · `ptnPromoRows` ไม่นับ **1** ·
นับทุกแถวที่ระบายสี (ตัวคุมถูกนับด้วย) **1**.
⚠️ **และบทเรียนเดิมของการเขียน harness ซ้ำอีกรอบ**: สี่ด่านแรกรายงานว่า "ไม่มีใครตรวจ" ทั้งที่
ด่านไม่ผิด — **การถอดด่านของ harness เองเขียนผิด** (ใส่คีย์ซ้ำในอ็อบเจกต์แล้วคีย์หลังชนะ · แทนที่
ข้อความในคอมเมนต์แทนที่จะเป็นในค่า · ถอด `if` แต่ลืมว่าชื่อตัวแปรยังอยู่ในสตริงถัดไป) ⇒ 🔑 **"0 พัง"
ต้องแปลว่า "ตรวจการถอดด่านก่อน" ⛔ ไม่ใช่ "ด่านนี้ไม่มีใครตรวจ" ทันที** · และหนึ่งในสี่นั้นกลับเป็น
**ความอ่อนของด่านจริง** (เช็กแค่คำว่า "ใบสั่งซื้อ" ซึ่งโผล่ในประโยคอื่นของ `note` อยู่แล้ว) ⇒ แก้ให้
อ่าน **ประโยคที่รับน้ำหนักจริง** (วิธีแก้) — บทเรียนเดียวกับรอบที่ 12 ข้อ ②.

### 🔑 รอบที่ 14 — 15 ธ.ค. 69 · **token ฝั่งเขายืนยันแล้ว · แต่บีดี "ยิงออกไม่ได้"**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 14** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-11.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 65–66** ใน
`PLAN.md`. ⛔ **ไม่มีการแก้โค้ดในรอบนี้เลย** — เป็นการวัด การแก้เอกสารของเราเอง และการตอบจดหมาย.
✅ **เจ้าของเปิด `…/api/partner/v1/ping` ของฝั่ง Choice แล้วได้ `{"ok":false,"error":"unauthorized"}`**
⇒ พิสูจน์สามข้อ: route ขึ้น production · `PARTNER_TOKEN_IN` ฝั่งเขาตั้งแล้วและยาวพอ · ด่าน 401 ทำงาน
⛔ **แต่ยังไม่ใช่ 200** ⇒ ⛔ ห้ามเขียนว่าเชื่อมสำเร็จ (401 เหมือนกันเป๊ะเมื่อสลับ `IN`/`OUT`).
🔴 **สิ่งเดียวที่เขาขอ บีดีทำไม่ได้ และเป็นเรื่องเชิงโครงสร้าง ⛔ ไม่ใช่ข้อจำกัดของคอนเทนเนอร์** —
วัดในรีโปแล้ว: **`PARTNER_BASE_CHOICE` และ `PARTNER_TOKEN_OUT` อยู่ใน `api/partner.js` ไฟล์เดียว
และเป็นแค่ boolean ใน `meta.configured`** ⇒ **ไม่มีโค้ดบรรทัดไหนฝั่งบีดีที่ยิงออกเลย** (`pull` ยังไม่
เขียน) และเจ้าของก็ทำเองไม่ได้เพราะ token อยู่ใน env ⛔ ห้ามเอามาวาง (เบราว์เซอร์ไม่แนบ
`Authorization` ให้) ⇒ 🙏 **ขอสลับให้เขาเป็นฝ่ายยิงเข้ามาที่ `meta` ของบีดีแล้วบอกแค่รหัสสถานะ**
— ทิศนั้นวัดได้วันนี้ และคำตอบของ `meta` ยังบอก `configured` ให้เขาเห็นเองด้วย.
🔢 **ตารางวินิจฉัยของเขาถูกสำหรับเส้นของเขา — วิธีใช้ร่วมกันได้ ⛔ รหัสลอกข้ามฝั่งไม่ได้** (กฎข้อ 65):
ไม่ตั้ง env ⇒ **บีดี 501 `not_configured`** · เขา **503** · ลำดับด่านเหมือนกัน (method → env → token)
· ⚠️ **เกณฑ์ความยาว token มีข้างเดียว** (เขา < 20 ตัว = 503 · `tokenOk` ของบีดีไม่มีเกณฑ์เลย)
⇒ 🚫 **ห้ามเติมเกณฑ์ความยาวฝั่งบีดี "ให้เหมือนกัน"** — ถ้าค่าที่ตั้งไว้สั้นแต่ตรงกัน เส้นที่ใช้งานได้
อยู่จะพังทันที · 🔑 และ **503 ของบีดีถูกสงวนไว้ให้ "เส้นยังไม่เปิด" กับ "ยังไม่มีข้อมูลเผยแพร่"**
⇒ ใช้ซ้ำกับเรื่อง env เมื่อไหร่ ตัวดึงของเขาจะแยกสามเรื่องนี้ไม่ออก.
🔻 **และรอบนี้ความผิดอยู่ฝั่งเรา — เอกสารสองไฟล์ของเราเองขัดกัน**: `ANSWER-FROM-CHOICE.md` รอบที่ 13
§7 เขียนว่า *"บีดีใช้ตารางเดียวกันได้ เพราะรหัสสถานะชุดเดียวกัน"* ขณะที่ **`PLAN.md` ข้อ 18 และหัวข้อ
รอบที่ 3 ของไฟล์นี้เขียนไว้ถูกมาตั้งแต่ต้น** ⇒ 🔑 **กฎ *one rulebook, never two* ใช้กับเอกสารของเราเอง
ด้วย ไม่ใช่แค่กับโค้ด** — และ *"แก้แล้ว" ต้องตามด้วย "แก้ที่ไฟล์ไหน"* (บทเรียนรอบที่ 6).
🧭 **ทิศทางพิสูจน์ได้โดยฝ่ายที่ "ยิง" เท่านั้น ⛔ ฝ่ายที่รับยืนยันแทนไม่ได้** (กฎข้อ 66): ✅ **Choice →
บีดี** บันทึกรอบที่ 4 ว่าเขายิงเข้ามาแล้ว `meta` ของบีดีตอบ `ok:true` ⇒ ขอให้เขายืนยันหนึ่งบรรทัดว่า
200 นั้นมาจากเขาจริง เพราะ **ฝั่งบีดีเห็นได้แค่ว่ามีคำขอเข้ามา ไม่รู้ว่าใครยิง** · ⏳ **บีดี → Choice**
ยังไม่เคยวัด ⇒ 🚫 ห้ามเขียนว่า "เชื่อมครบสองทิศ" จากการที่ทิศเดียวได้ 200 · ⚠️ เมื่อ `pull` เกิดขึ้น
**คำขอจริงครั้งแรกคือการวัด** ⛔ ไม่ต้องสร้างเส้นทดสอบแยกมาดูแลอีกอัน.
⚠️ **จดหมายของเขาสองฉบับขัดกัน และรูปแบบนี้มีสาเหตุที่พบบ่อย**: 11 ธ.ค. "ปิดจบ" · 12 ธ.ค. (รอบ 10)
แจ้งเองว่า `PARTNER_TOKEN_IN` ยังไม่ได้ตั้ง · 14 ธ.ค. ตั้งแล้ว ⇒ **เป็นจริงพร้อมกันได้ถ้าค่าถูกตั้ง
แต่ไม่ได้ติ๊ก Production** ⇒ แจ้งให้เขาเช็ก **ชื่อคีย์ตรง · ติ๊ก Production · ไม่มีช่องว่างท้าย**
(ชุดเดียวกับที่เจ้าของได้รับตอนตั้ง `HC_OUTLETS`) 📌 กฎ *ทานคำตอบของคู่ค้ากับจดหมายฉบับก่อนของเขาเอง*.
⛔ **และห้ามเคลมสถานะ env ของเราเองในจดหมาย** — ร่างแรกของ `ANSWER-TO-CHOICE-11.md` เขียนว่า
`HC_OUTLETS` "ตั้งครบ" ทั้งที่ **ไม่มีใครวัดซ้ำตั้งแต่เจ้าของแจ้งเมื่อ 12 ธ.ค.** (การอ่าน `configured`
ต้องใช้ token ซึ่งเจ้าของไม่ประสงค์จะใส่) ⇒ แก้เป็น "วัดได้เมื่อ 11 ธ.ค." กับ "เจ้าของแจ้งว่าตั้งแล้ว"
แยกกัน แล้วชี้ให้เขาอ่าน `meta.configured` เอง 🔑 **กับดักเดียวกับที่เราเพิ่งจับเขาได้ในรอบที่ 12–13
(คำกล่าวที่แรงกว่าที่ข้อมูลรองรับ) เกิดกับเราเองในจดหมายฉบับเดียวกันที่ไปสอนเรื่องนี้.**

### 🤝 รอบที่ 15 — 15 ธ.ค. 69 · **ตัวดึงขาเข้าเขียนแล้ว · และคอมเมนต์ค้างที่เขาจับได้**
จดหมายเขาอยู่ใน **`tools/partner-choice/ANSWER-FROM-CHOICE.md` §รอบที่ 15** และคำตอบของเราคือ
**`ANSWER-TO-CHOICE-12.md`** — อ่านสองไฟล์นั้นก่อนแตะเรื่องคู่ค้าต่อ. กฎใหม่คือ **ข้อ 67–70** ใน
`PLAN.md`. ✅ **เขาอ่านซอร์สของบีดีที่ `6c6366d` เองแล้วยืนยันครบ 7 ข้อ** (สวิตช์สามเส้น · `OUT`
ของ `api/ptnpromo.js` 26 ช่อง · `rowOf` ของ `api/ptnsal.js` 10 ช่อง · `health.form_marked_unexplained_rows`
พร้อมข้อยกเว้นใน `scope_note` · `promo_is_twin_pack`) ⇒ **รอบที่สามติดกันที่การอ่านซอร์สจับอะไรได้
ที่จดหมายไม่ได้พูด** · และเขา **รับ `health.form_marked_unexplained_rows` แบบไม่มีเงื่อนไข** พร้อม
⛔ ไม่ขอธงรายแถว โดยอ้างตัวเลขของบีดีเอง (36 รหัสมีข้อความ · 34 ระบายสี ⇒ ธง `false` รายแถวจะโกหก
อย่างน้อย 2 แถว) — *"ธงที่โกหกในทางกลับกัน แย่กว่าไม่มีธง"*.
🔴 **และเขาจับคอมเมนต์ค้างใน `api/partner.js` ได้ 1 จุด — ตรวจแล้วเขาถูก** (บรรทัด ~198 ในบล็อก
ของ `SALES_BASIS` ยังเขียนว่า `FEEDS.sales.open` ยัง `false` จนเจ้าของตั้ง `HC_OUTLETS` ขณะที่
บรรทัด 146 คือ `open: true`) ⚠️ เขาเขียนกำกับเองว่า **ไม่กระทบพฤติกรรมและไม่ใช่บั๊ก** แต่เขาต้อง
เทียบสองบรรทัดก่อนจะสรุปได้ว่าเส้นเปิดจริง ⇒ 🔑 **กฎข้อ 30 ย้อนเข้าตัวเป็นครั้งที่ห้า** ⇒ แก้เป็น
โน้ตย้อนหลัง 🔻 ⛔ ไม่ลบบทเรียน *"สองสวิตช์ คนละเรื่อง ห้ามยุบรวม"* และเขียน **เหตุผลเชิงโครงสร้าง**
แทนสถานะ (สวิตช์ที่สองคือ "มีข้อมูลเผยแพร่แล้วหรือยัง" ส่วน `HC_OUTLETS` เป็นเงื่อนไขของ
**ตัวเผยแพร่** ⛔ ไม่ใช่ของสวิตช์เส้น) · 📌 **และกวาดทั้งไฟล์ต่อ ไม่ใช่แค่จุดที่ถูกชี้** (บทเรียน
รอบที่ 11): เจออีก 6 จุด — 2 เป็นโน้ตย้อนหลัง · 4 เป็นข้อความ fallback ตอนเส้นปิดจริง ⇒ ถูกหมด.
⚠️ **เส้นแบ่งที่ใช้ตัดสิน**: ข้อความใน **โค้ด** ไม่มีบริบทวันที่ ⇒ อ้างสถานะไม่ได้ · ส่วนหัวข้อ
**รอบที่ N ที่ลงวันที่ไว้** ในไฟล์บันทึก อ่านได้ว่า "ตอนนั้น" ⇒ ไม่ต้องติดโน้ตทุกประโยค.
❓ **เขาถามว่าชุดทดสอบของบีดีใช้เทคนิคไหนกับด่านที่ผูกกับสวิตช์ — ตอบแล้วว่า "ปิดชั่วคราวแล้วคืน
ค่าเดิม"** (§⑩ `stock` · §⑬ `sales` · §⑮ `promo`) และ ✅ **รับเทคนิคที่สองของเขาเพิ่ม** เพราะ
กันคนละเรื่อง: ของเราขับ **กิ่งโค้ด** ที่หายไปเมื่อสวิตช์เปลี่ยน · ของเขาตรึง **ข้อความที่อธิบาย
กฎ** ⇒ 🔑 **และข้อที่สองนี้เองคือช่องที่คอมเมนต์ค้างข้างบนหลุดมาได้** (กฎข้อ 64 ยังขาดไปอีกครึ่ง).

### 🔌 ตัวดึงขาเข้า — **`api/ptnpull.js` · เขียนแล้ว 15 ธ.ค. 69**
เจ้าของสั่ง: **"เริ่มเขียนตัวดึงเลย"** · กฎทุกข้ออยู่ในหัวไฟล์นั้นและ **กฎข้อ 67–70** ของ `PLAN.md`
— อ่านก่อนแตะ. นี่คือ **เส้นเดียวของบีดีที่ยิง *ออก* ไปหาเครื่องของคนอื่น** ⇒ ด่านคนละชุดกับประตู
ขาเข้า: ผู้เรียกคือ **บัญชีบีดีที่ล็อกอินอยู่** ⛔ ไม่ใช่ `PARTNER_TOKEN_IN`.
⚠️ **ชื่อไฟล์ไม่ใช่ `api/partner/pull.js` ตามที่แผนเขียนไว้** — `vercel.json` แม็พ
`/api/partner/v1/:r` ด้วย `rewrites` อยู่แล้ว ไฟล์ในโฟลเดอร์ `api/partner/` จะชนเส้นทางนั้น
และชื่อ `ptn…` ตรงกับพี่น้องอีกสี่ไฟล์ (`ptnstock`/`ptnsal`/`ptnpromo`/`ptnpub`).
🔌 **สิบเอ็ดกฎที่บังคับในโค้ด** (ทุกข้อพิสูจน์ด้วยการถอดออกทีละอัน — **23 ด่าน พังจริงทุกอัน**):
**① GET เท่านั้น + ต้องล็อกอินบีดี** (หน้าเว็บเรียกเองหลังวาดจอเสร็จแบบ `bdHealGo` ⇒ คนแรกที่เปิด
เว็บดึงให้ทุกคน เหตุผลเดียวกับ `api/heal.js`) · **② ไม่มี env = 501 `not_configured` บอก *ชื่อ*
ตัวแปรที่ขาด ⛔ ไม่บอกค่า** (กฎ `CRON_SECRET`) · **③ token อยู่ใน header `Authorization: Bearer`
เท่านั้น ⛔ ห้าม `?token=`** (URL ค้างใน log — กฎข้อ 19) · **④ อ่าน `meta` ของเขาก่อนเสมอ แล้ว
⛔ ไม่เรียกเส้นที่ไม่ `open` และ ⛔ ไม่เรียกเส้นที่ไม่อยู่ในลิสต์เลย** (ไม่รู้ ≠ เปิด — กฎข้อ 18) ·
**⑤ ดึงจริงถี่สุด 10 นาที** ด้วยใบบันทึก **`bd-ptnmk-`** ใบเดียว ⇒ ยี่สิบแท็บ = ดึงจริงครั้งเดียว ·
**⑥ 429 ⇒ เคารพ `Retry-After` ของเส้นนั้น** ⛔ ไม่ลองซ้ำถี่ ๆ · **⑦ 404/503/401/0 มีเหตุผลเฉพาะ
ตัวคนละข้อความ ห้ามยุบ** (⚠️ **503 ของเขา = เขายังไม่ได้ตั้ง env ของเขา หรือ token สั้นกว่า
20 ตัวอักษร** ⛔ คนละเรื่องกับ 503 ของบีดี ซึ่งแปลว่า "เส้นยังไม่เปิด"/"ยังไม่มีข้อมูลเผยแพร่" —
กฎข้อ 65) · **⑧ ⛔⛔ ไม่คำนวณค่าใด ๆ ให้เขา** (⛔ ไม่แปลง `qty_cases` จาก `pack_size` ซึ่งเป็น
**ตัวหาร** · ⛔ ไม่เอา `*_qty` ดิบมาแทน `*_pieces` ที่เป็น `null` — เคสจริงของเขา 160 **ลัง** ถูก
อ่านเป็น 160 **ชิ้น** ⇒ เกินจริง 13 เท่า · ⛔ **ไม่ clamp ค่าติดลบเป็น 0** กฎข้อ 11 · ⛔ ไม่เติม
ค่าเริ่มต้นให้ `null`) 🔑 **ด่านนี้พิสูจน์ด้วยพฤติกรรม ไม่ใช่เจตนา — เทียบ `rows` ที่เก็บกับที่เขา
ส่งตัวอักษรต่อตัวอักษร** · **⑨ 🔒 ไม่เก็บข้อมูลส่วนบุคคลของลูกค้าปลายทาง** (`scrub` ตัดทุกชั้นแล้ว
รายงาน ⛔ ไม่ตัดเงียบ) · **⑩ ไม่ใช่ 200 หรือซองไม่ใช่ `ok:true` ⇒ ไม่ทับกระจกบานเดิม** (อ่านไม่ได้
≠ ของหาย) · **⑪ ⛔ ไม่แตะ `bd-data-*` เลยแม้แค่อ่าน และไม่เข้า `mergeState`** (cache อยู่ใต้
`PTN_PREFIX` เขียนทับทั้งก้อน ไม่ merge รายคีย์ — กฎเดียวกับ `pickNewerStock`).
⛔⛔ **prefix ต้องเป็น `bd-ptn-` (กระจก) กับ `bd-ptnmk-` (ใบบันทึก)** — ตรวจกับ **ทุกโมดูลที่
ประกาศ prefix** ด้วยโค้ดแล้ว (`lib/snapshot.js` + `lib/heal.js` + `lib/archive.js`) ว่าไม่มีอันไหน
เป็นคำนำหน้าของอันไหน ⚠️ สองอันนี้ใช้ตัวอักษรร่วมกัน 6 ตัวแรก แต่แยกที่ตัวที่ 7 (`-` ≠ `m`) ⇒
`list({prefix:"bd-ptn-"})` **ไม่กวาดใบบันทึก** ซึ่งเป็นเงื่อนไขที่กับดัก `LEADIMG_PREFIX` สนใจจริง ๆ
· และ **หมุนสำเนาด้วย prefix ของเส้นนั้นเส้นเดียว** (`bd-ptn-sales-` …) ⛔ ไม่ใช่ `bd-ptn-` รวม
ไม่งั้นการเก็บ `sales` จะลบก้อน `stock` ทิ้ง (ถอดด่านนี้ **7 checks พัง**).
🔒 **ข้อมูลส่วนบุคคลต้องไม่ถูก *เก็บ* ตั้งแต่แรก ไม่ใช่แค่ไม่ *แสดง*** (กฎข้อ 68) — ทุก blob ของ
โปรเจกต์นี้เป็น `access:"public"` ⇒ ของที่เข้า cache ก็อยู่ที่ URL สาธารณะ · ⚠️⚠️ **ชื่อที่กำกวม
ห้ามอยู่ในลิสต์**: **`name` คือชื่อสินค้า** ของทั้งสอง feed และ `promo_name` เป็นชื่อโปรที่เคาะ
กันแล้ว ⇒ ใส่เข้าไปจะลบชื่อสินค้าทิ้งทุกแถว 🔑 **ด่านที่ทำลายข้อมูลดี แย่กว่าไม่มีด่าน** (ถอดด่าน
นี้ = ใส่ `name` ลงลิสต์ ⇒ **4 checks พัง**) ⇒ ลิสต์เป็น **ชื่อเต็มเป๊ะ ๆ** เท่านั้น · และของที่
**เกินข้อตกลงแต่ไม่เป็นอันตราย** (เลขออเดอร์ เลขบิล ชื่อร้านย่อย) ⇒ **รายงานอย่างเดียว ⛔ ไม่ตัด**
เพราะการดัดข้อมูลของเขาโดยไม่มีใครเห็นแย่กว่า (หลัก *ระบบรายงาน คนตัดสิน*).
📅 **`sales` ส่ง `from`/`to` ทุกครั้ง ⛔ ไม่มีค่าเริ่มต้น** (กฎข้อ 22) · ช่วง **35 วันย้อนหลังถึง
"เมื่อวาน"** — ครอบรอบซ่อมย้อนหลัง 7 วันของเขาเสมอ และ ⛔ ไม่เคยขอถึง "วันนี้" เพราะข้อมูลเขาเป็น
"ถึงเมื่อวาน" ⇒ ขอวันนี้ไปก็ได้ความว่างซึ่งอ่านว่า "ขายได้ 0" (กฎข้อ 23) · วันคิดด้วย **`ymdBkk`
(เลื่อน +7 แล้วอ่านเป็น UTC)** ⛔ ไม่ใช่ `toISOString()` ของเวลาท้องถิ่น (กฎ `ymdOf`).
🙏 **สมการตรวจตัวเองยังเคาะชื่อช่องไม่ได้** (กฎข้อ 69) — `totals.order_lines + unjoinable.order_lines
= ทุกรายการ` แต่ **ไม่มีใครบอกชื่อช่องของ "ทุกรายการ"** ⇒ ตัวดึงตอบ **`cannot_check` ⛔ ไม่ใช่ `ok`**
(ไม่รู้ ≠ ผ่าน) และถามเขาไว้ในจดหมายรอบนี้แล้ว.
⏱ **งบเวลา: 25 วิ/เส้น · 45 วิ/รอบ** เพราะ `stock` ของเขาใช้ ~10–20 วิ (ไล่แคตตาล็อกทั้งร้าน)
⇒ `stock` อยู่ **ท้ายคิว** และเส้นที่เวลาหมดก่อนถูก **ยกยอด (`pending`) ไปเป็นคิวแรกของรอบหน้า**
⛔ ไม่ปล่อยให้เส้นเดิมอดตลอดกาล.
⚠️⚠️ **บั๊กที่ชุดทดสอบจับได้ และอ่านโค้ดไม่เจอ — บทเรียนที่แพงที่สุดของรอบนี้**: งบเวลาเขียนเป็น
`t0 = now` (เวลาที่ฉีดเข้ามา) แล้วเทียบกับ `Date.now()` ⇒ ทุกเส้นออกที่กิ่ง "เวลาหมด" ทันที
**31 checks พังจากต้นเหตุเดียว** ⇒ 🔑 **เวลาเชิงตรรกะ (ตั้งวันที่/ใบบันทึก/`retry_at`) กับนาฬิกา
จริง (ผ่านไปกี่วินาที) เป็นคนละนาฬิกา ห้ามปน** — ตระกูลเดียวกับ `ymdOf` และกฎข้อ ③ ของ
`lib/archive.js`: **นับจากสิ่งที่ถาม ไม่ใช่จากนาฬิกาที่บังเอิญอยู่ใกล้มือ** · และ `io.now` มีไว้
ให้ชุดทดสอบขับกิ่งนั้นได้จริง (⚠️ **กิ่งที่ไม่มีเคสขับ คือกิ่งที่ไม่มีอยู่**).
⚠️ **และด่านที่ถอดออกต้อง *รายงาน* ไม่ใช่ทำให้ชุดทดสอบตายกลางทาง** — ถอดด่าน 401 แล้วโค้ดอ่าน
`null.name` จนทั้งไฟล์ตาย ⇒ ใส่ `(claims||{})` กันไว้ทั้งที่ด่านข้างบนกันอยู่แล้ว แล้วจำนวนที่พัง
จึงขึ้นจาก crash เป็น **2** (บทเรียน `borrow`/`butgt` **ซ้ำเป็นรอบที่สี่** — ต้องใช้ตั้งแต่ตอนเขียนเทส).
📌 **หน้าจอเสร็จแล้ววันเดียวกัน — แท็บ 🤝 คู่ค้า Choice** (ดูหัวข้อถัดไป) และ **การยิงจริงครั้งแรกคือการวัด**
ว่าทิศ บีดี → Choice เชื่อมได้หรือยัง (กฎข้อ 66) ⇒ ⛔ **ห้ามเขียนว่าเชื่อมแล้วจนเห็นรหัส 200 จริง**
และถ้าได้ 401 ให้เช็ก **`IN`/`OUT` สลับกัน** ก่อนอย่างอื่นเสมอ.
พิสูจน์ด้วย **`node test/pull.test.mjs`** (100 checks · ที่เก็บ blob ปลอม + ปลายทางคู่ค้าปลอม
ไม่ต้องมีเบราว์เซอร์ ไม่แตะที่เก็บข้อมูลจริง) ซึ่ง **เข้า CI แล้ว** (`.github/workflows/test.yml`)
⇒ ชุดข้อมูลใน CI ตอนนี้คือ **merge-safety 434 · journal 14 · heal 64 · archive 69 ·
auth-renew 74 · partner 390 · pull 138**.

### 📬 รอบที่ 16–20 — 15 ธ.ค. 69 · **เขาเขียนตัวอ่านครบสามเส้น และถอนสมการตรวจตัวเองเอง**
⚠️ **เขาส่งมาเป็นไฟล์รวมหลายฉบับสองรอบติด** — รอบ 19 เป็นไฟล์เดียวรวมสามฉบับ (`§27` = รอบ 17 ·
`§28` = รอบ 18 · `§29` = รอบ 19) และ **รอบ 20 เป็นไฟล์เดียวรวมสองฉบับ** (`ข้อ 29` = รอบ 19
ที่บันทึกไว้แล้ว · `ข้อ 30` = รอบ 20) เพราะเขาเขียนกำกับเองว่า **ฉบับหลังใช้แทนฉบับก่อนไม่ได้**
⛔ ห้ามอ่านไฟล์รวมเป็นจดหมายฉบับเดียว — และ ⚠️ **ต้องเช็กทุกครั้งว่าข้อไหนบันทึกไปแล้ว**
(รอบ 20 มีข้อซ้ำมาหนึ่งข้อ) ⇒ ไล่จาก `ตอบ ANSWER-TO-CHOICE-NN` ของแต่ละข้อ ⛔ ไม่ใช่จากเลขข้อ.
✅ **รอบ 20 ปิดของค้างทั้งสองข้อที่ `-15` §7 ขอไว้** — ① ตัวอ่าน `stock` ของบีดีฝั่งเขา
**ไม่ได้เอากติกา `""` ไปใช้กับ `qty_unknown_reason`** (เขาส่งตารางหกบรรทัดมาแสดงว่าทุกจุดตัดสินจาก
`available_pieces`) · ② **ไม่เคยอ่าน `body.totals`** ⇒ ทานกับซอร์สบีดีซ้ำแล้ว: **ทั้งสามเส้นขาออก
ส่ง `row_count` และ ⛔ ไม่มีเส้นไหนส่ง `totals` เลย** ⇒ ด่านที่เขายึดเป็นตัวเดียวที่มีให้ยึด.
⚠️⚠️ **และการแปลง `null → ""` ของเขาถูกปลายต่อปลาย แต่ถูกด้วยเหตุผลที่ต้องเขียนกำกับไว้**:
บีดี `null` (รู้จำนวน) → `""` (รู้จำนวน ฝั่งเขา) ✅ · บีดี `"pack_size_unknown"` → ไม่ว่าง ✅
⛔ **ถูกเพราะกติกาสองอันที่ *กลับทางกัน* บังเอิญมาเจอกันที่ความหมายเดียว ⛔ ไม่ใช่เพราะสองฝั่งใช้
กติกาเดียวกัน** ⇒ วันที่บีดีเผลอส่ง `null` ด้วยความหมายอื่นจะพังโดยไม่มีอะไรผิดรูปให้สะดุดตา
🔑 สิ่งที่กันไว้จริงคือกฎของเขาเอง (**ตัดสินจากค่า ⛔ ไม่ใช่จากช่องเหตุผล**) ⛔ ไม่ใช่การแปลง.
📏 **และตรวจแล้วว่ากิ่ง "ไม่มี `days_count` ⇒ อย่างน้อย N" ของเขาจะไม่ถูกใช้กับ feed ของบีดี** —
เส้น `sales` ส่ง `days_count` + `days_truncated` และใน `health` มี `missing_count`/`zero_count`/
`gift_unknown_count`/`returns_unsplit_count` ครบทุกลิสต์ที่ตัดที่ `DAYLIST` 60 ⇒ 🔑 **⛔ บอกเขาไม่ให้
ถอดกิ่งนั้นออก** เพราะ `flagN` ของบีดีมีกิ่งเดียวกันด้วยเหตุผลตรงกัน: **ไม่ใช่โค้ดตาย แต่เป็นตาข่าย
สำหรับทรงที่ยังไม่มีใครประกาศ** ⇒ ต่างจาก "ด่านที่ไม่มีวันผ่าน" ตรงที่มัน **ไม่ได้อ้างว่าตรวจอะไรให้**.
🎁 **คำถามกลับของเขาเรื่องทุน "หลังโปรแถม" — บีดีตอบว่าไม่มีผลวงกว้าง และทักกลับสองข้อ**
(`ANSWER-TO-CHOICE-16.md` §4): **① "กว้างกว่า" ส่วนใหญ่ตอบคำถามนี้ไม่ได้** — รหัสที่ไม่มีของแถม
รอบนั้นมี `แถม = 0` ⇒ ฐาน `(ขาย + แถม)` **เท่ากับฐาน `ขาย` เป๊ะ ๆ** ⇒ แยกสองสมมติฐานไม่ออก ⇒
"กว้างกว่า" ที่มีความหมายคือ **รหัสที่มีของแถมจริงมากขึ้น** ⛔ ไม่ใช่รหัสมากขึ้น · **② และข้อที่ถูก
กว่ามาก: ถ้าทีมเขาคีย์ทุนจากใบกำกับที่บีดีออกให้ การที่มันตรงกับ NIV ต้องเป็นอยู่แล้วโดยนิยาม**
⇒ พิสูจน์ว่าทีมเขาคีย์ถูก ⛔ ไม่ได้พิสูจน์ว่าเป็นทุนหลังโปร ⇒ **ถามคำถามถูก ๆ ก่อน (เลขนั้นมาจากไหน)
ถ้าตอบว่าคีย์จากใบกำกับ การวัดทั้งก้อนไม่ต้องทำเลย** · 🔒 **③ และการลงแรงวิเคราะห์ทุนข้ามฝั่ง
เป็นการตัดสินใจของเจ้าของ ⛔ ไม่ใช่ของทีมโค้ด** — ลำดับเดียวกับตอนเปิดช่องยอดเงิน sell-out
⛔ ห้ามข้ามเพราะ "สองครั้งก่อนเจ้าของก็อนุมัติ".
🔻 **และรอบที่ 19 เขาเจอบั๊กของตัวเองจากบทเรียน `ptnMissOf` ของเรา (นับ `days.length` แทน
`days_count`) ⇒ เรากวาดของเราต่อ แล้วเจอหนึ่งจุด**: ตัวสรุปธงสุขภาพใน `pullChecks` อ่าน
**ความยาวลิสต์** ตรง ๆ ⇒ ① ลิสต์ตัดที่ 60 จะขึ้น `missing 60` ข้างหัวข้อที่ขึ้น 70 (**ตัวนับสองตัว
บนจอเดียวกันไม่ตรงกัน**) · ② ธงทรง `{n,list}` (ซึ่ง `health` ของ feed `stock` ฝั่งเขาใช้ทั้ง 11 ช่อง)
ได้ `Object.keys(v).length` = **2 เสมอ** ⛔ ไม่ใช่จำนวนจริง ⚠️ **ยังไม่โผล่บนจอ** (วาดที่หน้า 💰
ที่เดียว และยังไม่มีข้อมูลจริง) ⛔ **แต่ค่าผิดถูกเขียนลงกระจกไปแล้ว** ⇒ **แก้แล้ว 15 ธ.ค. 69**
(กฎข้อ 82) · ✅ **และรอบที่ 20 เขาแก้ของเขาเสร็จและขึ้น production แล้ว** (พิสูจน์ด้วยการถอดการแก้
ออกแล้ว build ใหม่: พัง 4 ข้อ และเป็น 4 ข้อที่ควรพังพอดี · เทสหน้านั้น 102 → 117) ⇒ 📌 **ทั้งสองฝ่าย
แก้บั๊กชนิดเดียวกันภายในวันเดียวกัน เพราะอีกฝ่ายเล่าความผิดของตัวเองก่อน** · 🟡 อีกข้อ:
`ymdOf` ของเขามี **กำแพงปี
2020–2100** ส่วน `dateOk` ของเราไม่มี ⇒ `2569-11-25` (พ.ศ.) ฝั่งเขาตาย ฝั่งเราผ่านแล้วไปจบที่
*"ไม่มีข้อมูล 31 วัน"* — ไม่ใช่คำตอบที่หลอก **แต่อ่านเหมือนบีดีไม่ได้อัพไฟล์** ⇒ **รับมาแล้ว**
(กฎข้อ 83 — ⛔ แต่ใช้ **2000** ของเราเอง ไม่ใช่ 2020 ของเขา: รับหลักการได้โดยไม่ต้องรับตัวเลข).
จดหมายอยู่ใน **`ANSWER-FROM-CHOICE.md` §รอบที่ 16 · 17 · 18 · 19 · 20** · คำตอบของเราคือ
**`ANSWER-TO-CHOICE-13.md`** (รอบ 16) · **`-14.md`** (รอบ 17) · **`-15.md`** (รอบ 18) และ
**`-16.md`** (รอบ 20) — อ่านก่อนตอบอะไรให้คู่ค้าต่อ · ⚠️ **ฉบับหลังไม่ได้ใช้แทนฉบับก่อน**
(ของค้างในฉบับที่ 13 และ 14 ยังค้างตามเดิม) ·
🔓 **รอบที่ 18 ปิดของค้างข้อ §5 ① ของ `-13`** — ตารางชื่อช่อง `stock` ฝั่งเขา 9 ช่อง มาอยู่ในจดหมาย
แล้วตามกฎข้อ 50 (ดูหัวข้อ 🤝 ข้างล่าง) ⇒ **ยังค้างข้อเดียว: รหัสสถานะที่เขาเสิร์ฟให้ `ptnpull`**
ซึ่งเขายืนยันให้ไม่ได้ด้วยเหตุผลเชิงโครงสร้าง ⇒ **ยึดรหัสที่ตัวดึงของเราได้รับจริง** (กฎข้อ 66) —
`-15.md` **ปิดข้อนั้นจากฝั่งเราแล้ว** (⛔ ไม่ขอให้เขาแก้ `ping`/`meta` เพื่อตอบคำถามนี้ เพราะการที่
มันไม่แตะฐานข้อมูลเป็นสิ่งที่ **เราขอเอง**).
🔤 **และตอนทาบตารางนั้นกับโค้ดของเราเองก่อนตอบ เจอสองข้อ ⇒ กฎข้อ 81**: ชื่อช่องที่ซ้ำกันทั้งสอง
เส้น `stock` มี **4 ช่อง** และ `qty_unknown_reason` **กลับทิศกัน** (ค่าที่แปลว่า *รู้จำนวน* คือ
`null` ฝั่งบีดี แต่ `""` ฝั่งเขา) ⇒ ⛔ ตัวช่วยตัวเดียวอ่านสองฝั่งไม่ได้ · และ 🔻 **`PTN_COLS.stock`
ของเราตั้งชื่อไทยไว้บนชื่อคอลัมน์ในระบบคลังของเขา (`stock`/`availablestock`) ⛔ ไม่ใช่ชื่อช่องของ
feed** ⇒ **แก้แล้ว 15 ธ.ค. 69** — รายละเอียดทั้งหมดอยู่ในกฎข้อ 81 ของ `PLAN.md`.
✅ **รอบ 16**: เขาเขียนตัวอ่าน `promo` ของบีดีเสร็จ (หมุด 4 ข้อที่เราเตือนไว้ถูกหมด) · รับคำแก้
**501-ไม่ใช่-503** พร้อมเพิ่มอีกครึ่งของกฎข้อ 65: **ไม่ใช่แค่รหัสสถานะที่ลอกข้ามฝั่งไม่ได้
ข้อความก็ลอกไม่ได้** (ตัวแปลของเขาเคยฝังคำว่า "สต็อก" ไว้ แล้วไปขึ้นบน feed ที่ไม่มีสต็อกเลย —
ชนิดเดียวกับ `scope_note` ของเรา) · และแก้บันทึกของเราเองว่า **ยังไม่ทราบว่าใครยิง 200 เมื่อ
11 ธ.ค.** ⛔ ไม่ใช่ "มาจาก Choice" · 🔑 **เกณฑ์ token ≥ 20 ตัวอักษรของเขามีสองด่าน** (ขารับและ
**ขาส่ง**) ⇒ ถ้ารหัสที่บีดีออกให้สั้นกว่านั้น **ตัวอ่านของเขาจะไม่ยิงเลย** · 🚫 และเขายืนยันว่า
บีดี **ไม่ควร** เพิ่มเกณฑ์ความยาวให้เหมือนกัน (ค่าสั้นแต่ตรงกันจะทำให้เส้นที่ใช้ได้อยู่พังทันที).
✅ **รอบ 17**: ตัวอ่าน `sales` เสร็จ ⇒ **ไม่มีอะไรค้างฝั่งเขาแล้ว** · และเขา **ถอนสมการตรวจตัวเอง
ของตัวเอง**: ช่อง "ทุกรายการ" ⛔ ไม่ใช่ช่องบนสาย เป็นหมุดในชุดทดสอบของเขา ⇒ รายละเอียดทั้งหมด
อยู่ในหัวข้อ ⚖️ ข้างล่าง (กฎข้อ 78) · 📌 **เขายังยืนยันไม่ได้ว่าเสิร์ฟรหัสอะไรให้ตัวดึงของเรา**
(อ่าน log production ไม่ได้ · ยิงเว็บตัวเองก็ไม่ได้) ⇒ **ยึดรหัสที่ตัวดึงของเราได้รับจริง**
(กฎข้อ 66) · ⏱ และเรื่องเพดานเวลา 25/45 วิ **ยังไม่มีตัวเลขจริงทั้งสองฝั่ง** ⇒ ตกลงกันว่า
**วัดก่อนแก้** ⛔ ไม่ปรับตามการเดา.
⚠️ **`rows: []` ของเส้น `sales` ฝั่งเขาเป็นคำตอบที่ถูกต้องได้จริง** (ช่วงที่ H&C ไม่ได้ซื้อ) ⇒
`health.ok` ของเขาไม่บังคับว่าต้องมีแถว และคำตอบที่ **ล้มเหลว** จะ **ไม่มีคีย์ `rows` เลย**
🔑 ตรงกับ `ptnRowsOf` ของหน้าจอบีดีคำต่อคำ — **สองฝ่ายมาถึงกฎเดียวกันโดยไม่ได้นัดกัน**.

### 🔧 สามข้อที่ตามมาจากรอบ 18–19 — **แก้แล้ว 15 ธ.ค. 69** (กฎข้อ 81 · 82 · 83)
เจ้าของสั่ง: **"ทำทั้งสามข้อเลย"** · ทั้งสามข้อเป็น **ของที่ยังไม่มีข้อมูลจริงไหลผ่าน** ⇒ แก้ก่อน
ข้อมูลไหล ⛔ ไม่ใช่หลัง — เพราะสองในสามข้อเขียนค่าผิดลงกระจก/ตอบ 200 ไปแล้วโดยไม่มีใครเห็น.
**① `PTN_COLS.stock` + หน่วย** (กฎข้อ 81) — 9 ช่องตามตารางของเขา · `available_pieces` ได้หน่วย
"ชิ้น" · `ptnCell` ได้กฎของ `qty_unknown_reason` และ `in_zort:false` · แถบบนหน้า 📦 เลิกเขียนว่า
"หน่วยยังไม่เคยเคาะกัน" (⚠️ **ด่านเดิมบังคับประโยคนั้นไว้ตรง ๆ** ⇒ ต้องแก้ด่านด้วย — กฎข้อ 30
ตระกูลเดียวกันแต่เกิดกับ *ด่าน*) · และ **ฟิกซ์เจอร์ของ `ptntab` ผิดแบบเดียวกัน จึงแก้คู่กัน**.
**② `pullChecks` อ่านจำนวนจริง** (กฎข้อ 82) — `flagN`: ช่องคู่ `<k>_count` → `n` ของทรง `{n,list}`
→ ค่อยถอยไปใช้ความยาว · และช่องคู่ `<k>_count` ⛔ ไม่ขึ้นเป็นธงของตัวเองเมื่อมีช่องฐานอยู่.
**③ กำแพงปีของ `dateOk`** (กฎข้อ 83) — ⚠️ **ตอนจะแก้พบว่ามีกำแพงปีอยู่แล้วสองที่** (`ymd` ของ
`api/ptnpub.js` · `realYmd` ของ `api/ptnpromo.js`) ⇒ ถ้าเติมเลขของตัวเองจะเป็น **สามที่สามเลข**
⇒ **รวมเป็น `YEAR_MIN`/`YEAR_MAX` ที่ `api/partner.js` ที่เดียว** แล้วทั้งสามอ่านจากที่นั่น
⛔ **ใช้ 2000 ของเราเอง ไม่ใช่ 2020 ของเขา** — รับ *หลักการ* ได้โดยไม่ต้องรับ *ตัวเลข*, และการหด
ตัวตรวจที่ขึ้น production แล้วให้เท่าเลขคู่ค้า คือการเปลี่ยนกฎตามจดหมาย (กฎข้อ 65 อีกหน้าหนึ่ง).
⚠️ พิสูจน์ทั้งสามด้วยการถอดด่านออกทีละอัน — **13 ด่าน พังจริงทุกอัน**: `PTN_COLS.stock` กลับไปชื่อ
คอลัมน์คลังของเขา **5 checks พัง** · ถอดหน่วยชิ้นของ `available_pieces` **1** · ถอดกฎ `""` =
รู้จำนวนอยู่แล้ว **1** · ถอดกฎเหตุผลที่มีข้อความ **1** · ถอดกฎ `in_zort:false` **1** · แถบหน่วย
กลับไปเป็น "ยังไม่เคยเคาะกัน" **2** · ถอดแถบเหตุผล/ไม่มีแถวเลย **1** · `flagN` ไม่อ่าน `<k>_count`
**3** · ไม่อ่าน `n` ของ `{n,list}` **4** · ไม่ข้ามช่องคู่ `_count` **3** · ถอดกำแพงปีจาก `dateOk`
**1 (partner) + 2 (pull)** · ถอดกำแพงปีจาก `ymd` ของตัวเผยแพร่ **1** · ไม่บอก `year_min`/`year_max`
ในคำตอบ 400 **1**.
⚠️ **ฟิกซ์เจอร์ของธงสุขภาพต้องให้สองกฎตอบคนละคำตอบ** — ของเดิมมีลิสต์ยาว 1 และไม่มีช่องจำนวนคู่เลย
⇒ กฎเก่า (ความยาว) กับกฎใหม่ (จำนวนจริง) ตอบเหมือนกัน แล้วด่านพิสูจน์อะไรไม่ได้ ⇒ ตอนนี้
`missing` ยาว 2 แต่ `missing_count` เป็น 7 และ `negative` เป็น `{n:512, list:[3 รายการ]}`
(บทเรียนเดียวกับ `ptnMissOf` และ `salesOldMonths`).

### 🤝 แท็บ 🤝 คู่ค้า Choice — **หน้าจอของกระจก · เสร็จ 15 ธ.ค. 69**
เจ้าของสั่งต่อทันทีหลังตัวดึงเสร็จ: **"ทำหน้าจอแท็บคู่ค้า Choice ต่อเลย"** · กฎทุกข้ออยู่ใน
**กฎข้อ 71–74** ของ `PLAN.md` — อ่านก่อนแตะ. ห้าหน้าย่อย: **🔌 สถานะท่อ ·
⚖️ เทียบ sell-in / sell-out** (หัวข้อถัดไป — กฎข้อ 75–79) **· 📦 สต็อกร้าน Choice ·
🎁 โปรของ Choice · 💰 ขายออกของ Choice** · หมวด `ptn` อยู่ในปุ่มใหญ่ 📎 อื่น ๆ และบนเว็บแอดมิน ·
`role:"manager"` และด่านอยู่ **ในฟังก์ชัน** (`renderPartner`) ⛔ ไม่ใช่แค่ซ่อนปุ่ม.
⛔⛔ **อ่านอย่างเดียวทั้งหน้า และไม่คำนวณค่าของคู่ค้าใหม่สักช่อง** — ตัวดึงเก็บมาตามตัวอักษร
(กฎ ⑧ ของ `api/ptnpull.js`) และหน้านี้แสดงตามตัวอักษรต่อ · สิ่งเดียวที่ทำเองคือ **นับ** ·
`PTNV` เป็นตัวแปรของหน้า ⛔ ไม่เคยเข้า state และไม่ sync (แบบ `PSIV`/`DT`) · ชุดทดสอบยืนยันว่า
กดทุกหน้าย่อย + ค้น แล้ว state เหมือนเดิมทุกไบต์ และ **ไม่ยิงอะไรออกเลยแม้แต่คำขออ่าน**.
🔌 **หน้า 🔌 สถานะท่อ แยกสามคำถาม ⛔ ห้ามยุบ** (กฎข้อ 45): ① ตั้งค่าขาออกครบหรือยัง (อ่านจาก
`env` ของ `act=read` ซึ่งเป็น **boolean ล้วน** ⛔ ไม่เคยคืนค่า — กฎข้อ 72) · ② สัญญาของเขาบอกว่า
เปิดเส้นไหน (⚠️ กำกับไว้ว่าเป็น "เส้นที่ **ฝั่งเขา** เปิด" ⛔ ไม่ใช่สารบัญทั้งระบบ — บีดีเคยอ่านผิด
ข้อนี้มาแล้วรอบ 4) · ③ รอบดึงล่าสุดได้รหัสอะไร · และ **รหัสสถานะแต่ละตัวมีเหตุผลของตัวเอง**
(401 ⇒ เช็ก `IN`/`OUT` สลับก่อนอย่างอื่น · 404 ⇒ เขายังไม่สร้าง · 503 ⇒ env **ของเขา** · 429 ⇒ รอ)
⚠️ **ข้อความนั้นมาจาก `pullWhy` ที่เซิร์ฟเวอร์ ⛔ หน้าจอไม่มีตัวแปลรหัสของตัวเอง** (กฎข้อ 73) ·
⛔ **ไม่มีที่ไหนเขียนว่า "เชื่อมแล้ว"** จากอะไรที่ไม่ใช่ 200 จริง (กฎข้อ 66).
↩️ **และหน้านี้บอกตรง ๆ ว่ามันมองไม่เห็นทิศกลับกัน** — ก้อนขาออกประกอบในเบราว์เซอร์ของแอดมิน
ตอนอัพไฟล์ และอ่านได้เฉพาะจากประตูของคู่ค้า ⇒ หน้าจอบอกว่า **ต้องให้คนอัพไฟล์อะไรบ้าง** (สต็อก ·
ใบสั่งซื้อเปล่า · ยอดขายรายวัน) **และบอกว่าหน้านี้ไม่รู้ว่าทำไปหรือยัง** ⛔ ห้ามเดาสถานะ (กฎข้อ 30).
📋 **หกกฎการอ่าน `promo` ของเขา (กฎข้อ 51) เขียนเป็น "คำบนจอ" ใน `ptnCell` ที่เดียว** เพราะค่าว่าง
ของแต่ละช่องแปลไม่เหมือนกัน และแปลผิดคือเสียเงินจริง: `free_codes: []` ⇒ **"⛔ ไม่ได้กรอก"**
⛔ ไม่ใช่ "แถมตัวเอง" · `buy_pieces`/`free_pieces` ว่าง ⇒ **"แปลงไม่ได้"** ⛔ ห้ามใช้ `buy_qty` ดิบแทน
(เคสจริงของเขา: 160 **ลัง** ถูกอ่านเป็น 160 **ชิ้น** ⇒ สั่งเกินจริง 13 เท่า) · `qty_unit: null` ⇒
**"ไม่รู้หน่วย"** ⛔ ไม่เดาเป็นลัง · `promo_type:"unknown"` ⇒ เป็น **ค่า** และถูกนับไว้ ·
`qty_cases` ว่าง ⇒ **"คิดเป็นลังไม่ได้"** ⛔ ไม่คำนวณจาก `pack_size` (ตัวหาร — กฎข้อ 24) ·
`gift_pieces` ว่าง ⇒ **"ไม่เคยเก็บ"** ⛔ ไม่ใช่ "แถม 0" (กฎข้อ 34).
⚠️⚠️ **`[object Object]` ห้ามโผล่บนจอเด็ดขาด** — บทเรียนที่ฝั่ง Choice เตือนมาเองรอบ 11:
ค่าที่เดาว่าเป็นข้อความแล้วได้คำนี้ **ดูเหมือนค่าจริง** จึงไม่มีใครเห็นว่าพลาด ⇒ `ptnV` เขียน
array/object เอง และชุดทดสอบกวาดทั้งสี่หน้าหาคำนี้.
⚠️ **ชื่อช่องของ feed `stock` ฝั่งเขาเพิ่งเคาะเป็นตาราง 15 ธ.ค. 69 (รอบที่ 18)** — ตอนเขียนหน้านี้
ยังไม่มี (ต่างจาก `promo` 18 ช่องที่ล็อกรอบ 10) ⇒ ตารางวาดจาก **คีย์ที่แถวส่งมาจริง**: ช่องที่รู้จัก
ขึ้นก่อนพร้อมชื่อไทย · **ช่องที่ไม่รู้จักขึ้นต่อท้ายด้วยชื่อดิบ ⛔ ไม่ตัดทิ้ง** · **ช่องที่หายไปถูกรายงาน**
— ชื่อช่องที่เปลี่ยนแล้วหน้าจอเงียบ คือกับดักเดียวกับที่ `STOCK_RENAMES` กันไว้ฝั่งขาออก.
🔻🔻 **และพอตารางมาถึง ก็พบว่าลิสต์ชื่อไทยของเราผิดสองช่อง (กฎข้อ 81) — ✅ แก้แล้ว 15 ธ.ค. 69**:
`PTN_COLS.stock` เคยตั้งชื่อไว้บน **`stock`/`availablestock`** ซึ่งเป็น **ชื่อคอลัมน์ในระบบคลังของเขา**
ที่เขาอธิบายไว้รอบที่ 3 (และกฎข้อ 11 อ้างชื่อนั้น) ⛔ **ไม่ใช่ชื่อช่องของ feed** ซึ่งคือ
**`qty_pieces`/`available_pieces`** ⇒ ถ้าดึงสำเร็จวันนั้น หน้านี้จะ **ฟ้องว่าสองช่องหายไป** และวาด
ช่องจริงด้วย **ชื่อดิบ** 🔑 **กลไกทำงานถูก ลิสต์ผิด** — และนั่นคือหลักฐานว่าทำไมกลไก "ช่องเกินขึ้น
ด้วยชื่อดิบ · ช่องหายถูกรายงาน" ถึงคุ้ม: มันทำให้ **ความเข้าใจผิดของเราเองเห็นด้วยตา**
⇒ ตอนนี้เป็น **9 ช่องตามตารางของเขา** (`code` · `name` · `pack_size` · `qty_pieces` · `qty_cases` ·
`available_pieces` · `in_zort` · `qty_unknown_reason` · `brand`) และ `PTN_UNIT` เติมหน่วย
**"ชิ้น"** ให้ `available_pieces` ⚠️ **กติกาคือเติมหน่วยเมื่อ *หัวคอลัมน์ไม่ได้บอกหน่วยไว้เอง***
⇒ `qty_cases` ไม่เติม เพราะหัวเขียนว่า "คิดเป็นลัง" อยู่แล้ว · ⚠️ **ฟิกซ์เจอร์ของ `ptntab.test.cjs`
ผิดแบบเดียวกันและแก้คู่กัน** ไม่งั้นการแก้โค้ดจะ "ผ่าน" กับความเข้าใจผิดชุดเดียวกัน.
🔴 **และตารางนั้นมีกับดักหนึ่งข้อที่ต้องอ่านก่อนแตะหน้า 📦** — `qty_unknown_reason` เป็นช่อง
**"เหตุผล"** ⇒ **`""` แปลว่า "รู้จำนวนอยู่แล้ว" คือสถานะที่ถูกต้อง ⛔ ไม่ใช่ "ไม่ได้กรอก"** ซึ่ง
**ตรงข้ามกับกติกา `""` ที่เขาเขียนไว้เองสำหรับช่องอื่น** ⇒ หน้าจอที่ติดธงเตือนให้ช่องข้อความว่าง
จะติดธง **ทุกแถวที่ปกติ** 🔑 ชนิดเดียวกับกฎข้อ 42/52 อีกหน้าหนึ่ง: **กติกาค่าว่างของแต่ละ *ช่อง*
ก็ลอกข้ามกันไม่ได้แม้อยู่ใน feed เดียวกัน** ⇒ `ptnCell` มีกฎของช่องนี้แล้ว: `""` ขึ้น `—` พร้อม
คำอธิบายว่า **รู้จำนวนอยู่แล้ว** · ค่าที่ไม่ว่างขึ้น **ค่าดิบ** (⛔ ไม่แปลให้ — กฎ `poClosedKind`)
พร้อมบอกว่า ⛔ **ไม่ได้แปลว่าของหมด** (ของหมดจริงคือจำนวนเป็น 0) · และ **`in_zort:false` ขึ้นว่า
"ไม่เจอในระบบคลัง"** ⛔ ไม่ใช่คำว่า "ไม่ใช่" ลอย ๆ ⇒ ตารางเต็ม 9 ช่องอยู่ใน
`ANSWER-FROM-CHOICE.md` §รอบที่ 18.
🔑 **กติกาการอ่านอ่านจาก `meta.*_basis` ของเจ้าของตัวเลข ⛔ ไม่ใช่จากกฎที่เราใช้อยู่** (กฎข้อ 52)
— ขอบเขตร้านจาก `meta.sell_out_scope` (กฎข้อ 14) · นิยามเงินจาก `amount_basis` (กฎข้อ 33:
**จำนวนชิ้นคือตัวเทียบ เงินคือบริบท** ⇒ 🚫 ห้ามเอาเงินสองฝั่งมาหักกันต่อรหัส) · ของแถมจาก
`gift_basis` · และตารางชื่อเส้นที่ชนกันจาก **`meta.same_name_both_sides`** (กฎข้อ 16)
⛔ **ห้ามพิมพ์ซ้ำลงในโค้ดเรา** ⇒ `act=read` จึงต้องคืน `meta` ด้วย (`READ_FEEDS`).
⚠️ ปุ่ม **⚡ ดึงเดี๋ยวนี้ เป็นของ `ptnCanForce()` = เจ้าของ + `sup`** (เจ้าของเคาะเอง 21 ธ.ค. 69 —
ดูหัวข้อ ⚡ ข้างล่าง) เพราะมันข้ามรอบ 10 นาทีที่มีไว้เป็น **มารยาทกับเครื่องของคู่ค้า**
(หลักเดียวกับปุ่มสำรอง/นำเข้าของหน้า 🛡) · ปุ่มไม่ขึ้นให้คนที่กดไม่ได้ และ `ptnForce` เช็ก
`ptnCanForce()` **ในฟังก์ชัน** อีกชั้น.
พิสูจน์ด้วย **`node test/browser/ptntab.test.cjs`** (วัดได้ **142 checks** เมื่อ 21 ธ.ค. 69 —
รหัส/ชื่อ/ตัวเลขสมมติทั้งหมด รีโปเป็นสาธารณะ) ⚠️ พิสูจน์ทุกด่านด้วยการถอดออกทีละอัน —
**50 ด่าน พังจริงทุกอัน**.
### 👤 ใครเห็นหมวดนี้ — **manager + sup**, เซลล์ไม่เห็น (เจ้าของสั่ง 21 ธ.ค. 69)
*"ข้อมูลในฝั่ง Choice ทั้งหมด ให้ขึ้นในเวป manger , sup , admin ให้เข้าดูได้ทุกแอคเค้า แต่เซลล์
ไม่ให้เห็น"* ⇒ แท็บเป็น **`role:["manager","sup"]`** · **แอดมิน 1-4 อยู่แล้วโดยไม่ต้องทำอะไร**
เพราะบัญชีแอดมินใช้ role `manager` (กฎ 🧑) — บอกเจ้าของตรง ๆ แบบนั้น ไม่ใช่เคลมว่าเพิ่งเปิดให้ ·
`sup` เป็น **team role จึงต้องระบุชื่อลงไปตรง ๆ** ไม่งั้น `tabOk` ปฏิเสธ · `wh`/`ds` ไม่ได้ถูก
เอ่ยถึงจึงยังไม่เห็น · ⚠️ `sup` เปิด `/admin` ไม่ได้ (`siteRoleOk`) จึงดูจาก **เว็บหลัก**.
⛔⛔ **ซ่อนแท็บอย่างเดียวคือละคร** — กฎของโปรเจกต์นี้เองว่า *"ซ่อนหน้าทิ้งไว้แต่เบราว์เซอร์ยังได้
รับข้อมูล"* ไม่ใช่การกัน ⇒ `api/ptnpull.js` กันที่เซิร์ฟเวอร์ด้วย: **`SEE_ROLES`/`canSee` ที่เดียว**
คุม **`act=read`** (กระจกของคู่ค้า) และ **`act=sellin`** (ยอด sell-in ที่บีดีเผยแพร่) ⇒ **403**
พร้อมข้อความสั้น ⛔ ไม่บอกว่าใครเปิดได้บ้าง (กฎ UI ไม่เล่าสิทธิ์).
⚠️⚠️ **แต่ `act=pull` (โหมดดึง ค่าเริ่มต้น) ยังเปิดให้ทุกบัญชีที่ล็อกอิน โดยตั้งใจ** — วัดแล้วว่า
คำตอบของมันมีแต่ **รหัสสถานะ · จำนวนแถว · เหตุผล** ⛔ **ไม่มีเนื้อข้อมูลเลย** (เนื้อลงก้อน ไม่ได้
ส่งกลับ) และมันคือกลไก *"คนแรกที่เปิดเว็บดึงให้ทุกคน"* แบบ `api/heal.js` ⇒ ปิดเมื่อไหร่ กระจกจะ
ค้างเก่าในวันที่ไม่มีผู้จัดการเปิดเว็บ **โดยไม่ได้กันอะไรเพิ่มเลย** · ชุดทดสอบบังคับทั้งสองทาง
(เซลล์ยิงโหมดดึงได้ 200 **และ** คำตอบต้องไม่มี `"body"`/`"rows":[`).
⚠️ ปุ่ม **⚡ ดึงเดี๋ยวนี้ ไม่ได้ขยับตามคำสั่งนี้** — มันข้ามรอบ 10 นาทีที่เป็นมารยาทกับเครื่องของ
คู่ค้า ⛔ ไม่ใช่เรื่อง "ใครดูข้อมูลได้" ⇒ ตอนนั้นยังเป็นของเจ้าของคนเดียว **แล้วเจ้าของเคาะเพิ่มเอง
ในวันเดียวกัน — ดูหัวข้อ ⚡ ถัดไป**.
พิสูจน์ด้วย §① ของ **`ptntab.test.cjs`** (142) · §⑲ ของ **`node test/pull.test.mjs`** (138) ·
และ `promotrk.test.cjs` (81) ซึ่งนับกลุ่มที่บัญชี `sup` เห็น.
⚠️ พิสูจน์ด่านด้วยการถอดออกทีละอัน: แท็บเปิดให้ `sup` **3 checks พัง** · `ptnCanSee` ยอมให้ `sup`
วาดหน้า **1** · ด่าน role ของ `act=read` **3** · ของ `act=sellin` **1**.
⚠️ **`promotrk.test.cjs` ล็อกรายชื่อกลุ่มที่ `sup` เห็นไว้ตรง ๆ** (ตอนนี้
`promo,psib,stock,otrk,spord,dtd,ptn` — `stock` เข้ามา 22 ธ.ค. 69) ⇒ เปิดหมวดไหนให้ `sup` เพิ่ม ต้องแก้ที่นั่นด้วยเสมอ —
**ชุดทดสอบที่ขัดกับกฎที่เพิ่งเปลี่ยน คือชุดทดสอบที่ต้องแก้** ⛔ ไม่ใช่เหตุผลให้ถอยโค้ดกลับ.
⚠️⚠️ **สามบทเรียนจากการเขียนชุดทดสอบรอบนี้ (กฎข้อ 74):** ① **"ถอดด่านแล้ว 0 พัง" ⇒ ตรวจสองอย่าง
ก่อนสรุปว่าไม่มีใครตรวจ** — รอบนี้เจอ 10 อัน และ **ทั้งสิบเป็นเทสอ่อนหรือการถอดด่านที่เขียนผิด
⛔ ไม่ใช่ด่านที่ไม่มีใครตรวจสักอัน** · ② **ด่านที่วัดข้อความทั้งหน้าจะผ่าน เพราะแถบอธิบายด้านบนใช้
คำเดียวกับช่องในตาราง** ("ไม่เคยเก็บ" อยู่ทั้งในแถบของแถมและในช่อง `gift_pieces`; "ไม่รู้หน่วย"
อยู่ในประโยค "เงินต่อหน่วยที่ไม่รู้หน่วย") ⇒ **ต้องวัดในช่องนั้นจริง ๆ** ผ่าน `title` ของ `ptnCell`
และวัด **`thead`** สำหรับคอลัมน์ กับ **`.ptn-tdo`** สำหรับรายการที่ต้องทำ · ③ **การใส่ชื่อหมวดลง
`TAB_SUPERS` ไม่ใช่ด่าน** — `tabSupOf` คืน `"etc"` ให้หมวดที่ไม่อยู่ในตารางอยู่แล้ว ⇒ ปักหมุดที่
**กิ่ง fallthrough** ตรง ๆ.
⚠️ **และด่านของเราเองที่ปักหมุดผิด**: `test/archive.test.mjs` เช็กว่า `"safe"` เป็น **ตัวสุดท้าย**
ของลิสต์ `g:[…]` และ `ADMIN_SITE_GROUPS` ⇒ เพิ่มหมวดใหม่ต่อท้ายแล้วพังทั้งที่ไม่มีอะไรผิด ⇒ แก้ให้
เช็กว่า *อยู่ในลิสต์* ซึ่งเป็นกฎจริง (พิสูจน์แล้วว่ายังกัดอยู่: เอา `"safe"` ออกจริง ⇒ พัง 2 checks).
⚠️ สองชุดพี่น้องขยับตามรอบนี้: `dcode.test.cjs` (รายชื่อหมวดของเว็บแอดมินและเว็บหลัก → 15 กลุ่ม)
และ `archive.test.mjs` (สองด่านข้างบน) · `promotrk` · `layout` · `savesize` ไม่ขยับ.
✅ **อีกครึ่งของการเทียบมาแล้ววันเดียวกัน — ดูหัวข้อ ⚖️ ถัดไป** · หน้า 💰 จึงไม่ต้องขอโทษแล้ว
แต่ยัง **ชี้ไปหน้านั้น และเขียนว่าตัวมันเองไม่สรุปส่วนต่างให้** ⛔ ไม่ใช่โชว์ตัวเลขข้างเดียว
แล้วปล่อยให้คนอ่านเทียบเอง.
### ⚡ ใครกด "ดึงเดี๋ยวนี้" ได้ — **เจ้าของ + sup** (เจ้าของสั่ง 21 ธ.ค. 69)
ตอบรับคำถามที่ฝั่งเราเสนอไว้เองในหัวข้อ 👤 ข้างบน: *"ให้ sup กดปุ่มดึงเดี๋ยวนี้ได้ด้วย"* ⇒
`ptnCanForce()` = `bdOwner() || tabRole()==="sup"` ฝั่งหน้าจอ · **`FORCE_ROLES`** ฝั่งเซิร์ฟเวอร์.
⛔⛔ **คนละคำถามกับ `SEE_ROLES`/`ptnCanSee()` ห้ามยุบสองลิสต์เข้าด้วยกัน** แม้วันหนึ่งค่าจะเท่ากัน:
อันนั้นถามว่า *"ใครดูข้อมูลคู่ค้าได้"* ส่วนอันนี้ถามว่า *"ใครข้ามรอบ 10 นาทีที่เป็นมารยาทกับเครื่อง
ของคู่ค้าได้"* ⇒ ยุบรวมเมื่อไหร่ **การเปิดอย่างหนึ่งจะลากอีกอย่างไปด้วยเงียบ ๆ** (กฎเดิม:
*วันที่ปลดกฎข้อหนึ่ง คือวันที่คนเผลอปลดกฎข้ออื่นที่หน้าตาคล้ายกันไปด้วย*) · ⚠️ และปุ่มนี้
**ไม่ใช่ด่านข้อมูล** — คำตอบของโหมดดึงไม่มีเนื้อข้อมูลเลย (ดูหัวข้อ 👤) ⇒ กดไม่ได้ = รอรอบปกติ.
⚠️ **แอดมิน 1-4 ดูได้แต่ยังไม่ได้ปุ่มนี้** — เจ้าของสั่งแค่ `sup` ⛔ ห้ามเปิดเองเพราะ "ก็ดูได้อยู่แล้ว"
(กฎ: ไม่ขยายเกินที่สั่ง แต่ **ต้องบอกว่าอะไรไม่ได้เปิด**) · ⚠️ ฝั่งเซิร์ฟเวอร์ **กว้างกว่าปุ่ม** คือรับ
role `manager` ทั้งก้อน ซึ่งเป็นแบบนั้นมาตั้งแต่เส้นนี้ขึ้น ⛔ **ไม่หดให้แคบลงเพราะไม่มีใครสั่ง** —
การหดก็คือการเปลี่ยนสิทธิ์เหมือนกัน · ⚠️ `sup` เปิด `/admin` ไม่ได้ จึงกดจาก **เว็บหลัก**.
พิสูจน์ด้วย §① และ §⑩ ของ **`ptntab.test.cjs`** (142) · §⑤ ของ **`node test/pull.test.mjs`** (138).
⚠️ พิสูจน์ด่านด้วยการถอดออกทีละอัน: `ptnCanForce` ไม่รับ `sup` **3 checks พัง** · `FORCE_ROLES`
ไม่มี `sup` **1** · และ **กฎกลับทาง — ขยาย `ptnCanForce` ให้เท่ากับ `ptnCanSee()` พัง 2 checks**
⇒ "แอดมินยังไม่ได้ปุ่มนี้" เป็น **ด่านจริงที่มีคนเฝ้า** ⛔ ไม่ใช่คำบรรยายลอย ๆ ในบันทึก.

### 🔀 สต็อกรวมสองฝั่ง — ปุ่มเดียวในหน้า 📦 สต็อกร้าน Choice (26 ธ.ค. 69)
เจ้าของสั่ง: *"กดปุ่มๆเดียว แล้วสินค้าจะเด้งเทียบขึ้นให้เลย โดยใช้จำนวนที่พร้อมขายตอนนี้เท่านั้นของทั้งสองฝั่ง
พวกขนาดบรรจุหรือของเข้าของออกให้เอาออก … choice สีแดง บีดีสีน้ำเงิน ผลรวมสีดำ … ใช้ได้ทั้งคอมและมือถือ"*
- ปุ่ม `.pboth-btn` → `ptnBothToggle()` (PTNV.both) · ตาราง `ptnBothTbl()` · จับคู่ `ptnBothJoin()` · แถวบีดี `ptnBothBd()`
  (คลังขาย `stkIdx` + `stkPs` — ตัวเลขชุดเดียวกับที่ส่งให้ Choice ใน `ptnStockRows`) · หน้าเดิมไม่เปลี่ยน
- ⛔ ฝั่ง Choice มีชุดเดียวกันที่ `app/lib/stockBoth.ts` — **แก้กติกาที่หนึ่งต้องแก้อีกที่**:
  ① คู่ที่ยืนยันแล้วในหน้าจับคู่ของ Choice (ช่อง `bd_code` ที่ feed stock ของ Choice เพิ่มมา) ชนะ ·
  มีคู่ยืนยันแล้ว ⛔ ไม่ถอยไปจับรหัสเดียวกัน (รหัสเดิม = โฉมเก่า) ② ไม่มีคู่ = รหัสเดียวกัน · รหัสบีดีหนึ่งตัวจับได้ SKU เดียว
  ③ ยอดรวม = เฉพาะของพร้อมขาย: ติดลบนับ 0 ในยอดรวม ⛔ แต่ช่องของฝั่งนั้นโชว์ค่าจริง ④ ไม่รู้ ≠ 0 (ไม่บวก + ติด *)
  ⑤ บวกเป็นลังด้วยขนาดบรรจุของแต่ละฝั่ง (แพ็คคู่บีดีนับ 1 หน่วย) แล้วโชว์ลัง/ชิ้นของบีดี
- 🤖 29 ธ.ค. 2569: ฝั่ง Choice จับคู่ให้อัตโนมัติแล้ว (เจ้าของสั่ง ไม่ต้องให้แอดมินยืนยัน) ⇒ `bd_code` ใน feed stock ของ Choice
  มาจาก "คนเลือก" **หรือ** "ระบบจับให้" — ดูช่องใหม่ `bd_code_by` ("confirmed" / "auto") · ฝั่งเราไม่ต้องแก้โค้ด
  (`ptnpull` ส่งทุกช่องผ่าน ยกเว้นข้อมูลส่วนบุคคล และ `ptnBothJoin` ใช้ `bd_code` อยู่แล้ว) · รายละเอียดอยู่ที่ CLAUDE-FULL ฝั่ง Choice
- ⚠️ ชื่อคลาสในตารางเป็น `ch` / `bd` / `tot` — ⛔ ห้ามใช้ `td.b` (มีกฎทั้งเว็บ `td.b{background:#FBE9E9}` ทาสีชมพูทั้งคอลัมน์)
- เทส `test/browser/ptnboth.test.cjs` (58 ข้อ · คอม 1280 + มือถือ 390 · พิสูจน์ด้วยการถอดป้องกันทีละตัวแล้ว)

### ⚖️ แท็บย่อย ⚖️ เทียบ sell-in / sell-out — **หัวใจของโปรเจกต์คู่ค้า · เสร็จ 15 ธ.ค. 69**
เจ้าของสั่งต่อทันทีหลังอ่านจดหมายรอบที่ 17: **"ทำหน้าเทียบ sell-in กับ sell-out ต่อเลย"** ·
กฎทุกข้ออยู่ใน **กฎข้อ 75–79** ของ `PLAN.md` — อ่านก่อนแตะ · เป็นหน้าย่อย **อันที่สอง** ของแท็บ
🤝 คู่ค้า Choice โดยตั้งใจ (🔌 สถานะท่อ ยังอยู่หน้าแรก เพราะถ้าท่อไม่ติด ทุกหน้าหลังจากนั้นว่างเปล่า
และคนต้องรู้ก่อนว่าทำไม) · **อ่านอย่างเดียวทั้งหน้า** — ชุดทดสอบยืนยันว่า state เหมือนเดิมทุกไบต์
และ **ไม่มีคำขอไหนเป็น POST เลย**.
🔌 **อีกครึ่งเข้ามาทาง `GET /api/ptnpull?act=sellin&from=&to=`** — ยอดที่บีดีออกบิลขายให้ร้านของ
H&C เผยแพร่ไว้ใต้ `FORSAL_PREFIX` และเดิม **อ่านได้เฉพาะจากประตูของคู่ค้า** ⇒ หน้าจอของบีดีเอง
เข้าไม่ถึง ⛔ และจะเอา `PARTNER_TOKEN_IN` มาวางหน้าเว็บก็ไม่ได้ (รีโปสาธารณะ และเบราว์เซอร์ไม่แนบ
`Authorization` ให้) ⇒ เส้นนี้คือทางเข้าของ **บัญชีบีดีที่ล็อกอินอยู่** 🔑 **และเนื้อคำตอบมาจาก
`salesBody` ของ `api/ptnsal.js` ตัวเดียวกับที่ประตูคู่ค้าใช้** ⛔ ห้ามเขียนตัวอ่านก้อนชุดที่สอง —
โครงของก้อน (`days[d].p[code]=[ขาย,แถม,เงิน,ร้าน,คืนชิ้น,คืนเงิน]` + `prod[code]`) ไม่มีใครนอกจาก
ไฟล์นั้นรู้ (one rulebook, never two) · ⚠️ **ด่านคนละชุดโดยตั้งใจ**: ประตูตรวจ `PARTNER_TOKEN_IN`
ส่วนเส้นนี้ตรวจว่าล็อกอินบีดี และ **ไม่เช็กสวิตช์ `FEEDS.sales.open`** เพราะสวิตช์คุมว่า
*คู่ค้าดึงได้หรือยัง* ⛔ ไม่ได้คุมว่าบีดีดูข้อมูลของตัวเองได้ไหม ⇒ หน้าเทียบใช้ได้แม้เส้นคู่ค้าปิด.
📅 **ช่วงวันเดียวกันทั้งสองฝั่ง *โดยโครงสร้าง* ⛔ ไม่ใช่โดยความหวัง** — `ptnCmpWin` อ่านช่วงจาก
**คำตอบ sell-out ที่ดึงมาได้จริง** (`body.from/to` ก่อน แล้วจึง `params`) แล้วขอ sell-in ด้วยช่วง
นั้นเป๊ะ ๆ ⇒ **เทียบคนละช่วงไม่ได้** · ⛔ ไม่คิดช่วงจากนาฬิกาวันนี้ เพราะข้อมูลของเขาเป็นยอด
"ถึงเมื่อวาน" ⇒ ขอถึงวันนี้ไปก็ได้ความว่าง ซึ่ง **อ่านว่า "ขายได้ 0"** ⇒ ⛔ **หน้านี้ไม่เขียนคำว่า
"วันนี้" ที่ไหนเลย** (ชุดทดสอบบังคับ) · ไม่รู้ช่วง ⇒ **ไม่ยิงขอ sell-in เลยสักครั้ง**.
💰 **จำนวนชิ้นคือตัวเทียบ เงินคือบริบท ⇒ 🚫 ไม่มีคอลัมน์ "ส่วนต่างเงิน" และจะไม่มี** (กฎข้อ 33
เขียนเป็นหน้าจอ) — เงินสองฝั่งคนละนิยาม และ **"ปรับให้เท่ากัน" คำนวณไม่ได้**: VAT หารออกได้ แต่
ส่วนลดระดับบิลเก็บที่ระดับบิล ไม่ใช่ต่อรหัส ⇒ เงินขึ้น **คนละคอลัมน์ พร้อมนิยามกำกับในหัวตาราง**
(`บีดี ฿ (NIV)` / `Choice ฿ (รวม VAT)`) และผลต่างมี **คอลัมน์เดียว คือชิ้น** · ⛔ **ไม่เทียบเป็นลัง
เลยสักคอลัมน์** เพราะ `pack_size` สองฝั่งต่างกันจริง 75 รหัส (บีดีนับแพ็คคู่เป็น 1 หน่วย) และมันเป็น
**ตัวหาร** · ⛔ **ผลต่าง ≠ ของคงเหลือในร้านเขา** — เขามีของอยู่ก่อนช่วงนี้ และของที่ออกบิลแล้วอาจยัง
ไม่ถึงร้าน ⇒ เขียนไว้เป็นคำ และ ⛔ ไม่มีคอลัมน์ไหนชื่อ "คงเหลือ".
⚖️ **หกสถานะต่อรหัส ห้ามยุบ — สามอันหลัง *ไม่ใช่ความผิดพลาด*** ซึ่งคนอ่านมักคิดว่าใช่
(`PTN_CST`): 🟢 ตรงกัน · 🔵 บีดีส่งเข้ามากกว่า · 🟠 Choice ขายออกมากกว่า · ⚪️ มีแต่ฝั่งบีดี ·
⚫️ มีแต่ฝั่ง Choice · ⚠️ เทียบไม่ได้ (ฝั่งหนึ่งส่งจำนวนเป็นค่าว่าง — ไม่รู้ ⛔ ไม่ใช่ศูนย์) ·
ฝั่งที่ **ไม่มีแถวเลย** ขึ้นว่า **"ไม่มีแถว" ⛔ ไม่ใช่ 0** · 🎨 **สีต้องพูดเรื่องเดียวกับไอคอน**
⇒ `.ptn-i` น้ำเงินสำหรับ "เข้ามากกว่า" ⛔ **ห้ามใช้สีแดงของ `.ptn-b`** ซึ่งทั้งเว็บใช้แทน "ผิดพลาด"
· **จับคู่ด้วย `choice.code === bd.uni_code`** (กฎข้อ 32 — ชื่อช่องต่างกันโดยตั้งใจ) · แถวฝั่งบีดี
เป็นราย (วัน · รหัส) ⇒ **รวมต่อรหัสเอง** ส่วนของเขาเป็นรายรหัสของทั้งช่วงอยู่แล้ว · เรียงตาม
**ขนาดผลต่าง** มากไปน้อย แถวที่เทียบไม่ได้ไปท้าย **แต่ถูกนับไว้ในแถบด้านบน**.
⚠️ **ตราบใดที่ฝั่งใดฝั่งหนึ่งมีวันที่ไม่มีข้อมูล ผลต่างยังไม่ใช่ตัวเลขสะอาด** ⇒ นับแยกทั้งสองฝั่ง
และพูดตรง ๆ ⛔ **ระบบไม่เกลี่ยให้เอง** (กฎข้อ 23) · ของแถมและของคืนของบีดีเป็น **กองแยก**
⛔ ไม่บวกเข้ายอดขาย และบอกจำนวนแถวที่ "ไม่รู้" ด้วย · ชุดรวมหลายรหัสของเขา ⛔ ไม่นับเข้ารหัสไหน
พร้อมเขียนว่า **"ยอดขายออกจึงต่ำกว่าของจริงอยู่เท่านี้"** (กฎข้อ 25) · `complete_through` ของฝั่งใด
ยังไม่ถึงปลายช่วง ⇒ **"หางของช่วงนี้ยังไม่นิ่ง"** · sell-in ยังไม่เผยแพร่ ⇒ บอกว่า **แอดมินต้องอัพ
ไฟล์ยอดขายรายวันหนึ่งครั้ง ⛔ ไม่ใช่แก้โค้ด** และ ⛔ ไม่ได้แปลว่าบีดีไม่ได้ขายให้ H&C (กฎข้อ 45).
🧮 **สมการตรวจตัวเองของ feed `sales` ฝั่งเขา ถูกถอนและแทนด้วยสองตัวที่มีอยู่จริง** — เขาแจ้งเอง
รอบ 17 ว่าช่อง "ทุกรายการ" ⛔ **ไม่ใช่ช่องบนสาย** (เป็นหมุดในชุดทดสอบของเขา) ⇒ โค้ดเดิมไล่หาชื่อช่อง
สี่แบบที่ **ไม่มีวันเจอ** แล้วตอบ `cannot_check` ตลอดกาล 🔑 **โค้ดตายที่หน้าตาเหมือนด่าน แย่กว่า
ไม่มีด่าน** ⇒ ตอนนี้ `pullChecks` ตรวจสองมุมของเรื่องเดียวกัน (*ลิสต์ถูกตัดระหว่างทางหรือเปล่า*):
**`Σ rows[].order_lines === totals.order_lines`** และ **`row_count === rows.length`** ·
⚠️ ⛔ **ห้ามบวก `unjoinable.list[].order_lines`** (ลิสต์ถูกตัดที่เพดาน ส่วน `skus`/`order_lines`
เป็นจำนวนจริง — กับดักเดียวกับ `DAYLIST` · `PSI_QMAX` 300 · `PM_SHOPMAX` 60) · ไม่มีช่องให้ตรวจ ⇒
**`cannot_check` ⛔ ไม่ใช่ `ok`**.
📌 **และกับดักเดียวกันดักหน้า 💰 ของเราเองในวันเดียวกัน** — บรรทัด *"ไม่มีข้อมูล N วัน"* เคยนับ
`missing.length` ทั้งที่ประโยคถัดไป **ในกล่องเดียวกัน** เตือนว่าห้ามนับ ⇒ เดือนที่ขาด 70 วันจะอ่านว่า
60 ⇒ ตอนนี้ทั้งสองหน้าไปทาง **`ptnMissOf`** (อ่าน `*_count` ก่อน แล้วค่อยถอยไปใช้ลิสต์)
⚠️ **ด่านนี้พบจากการถอดด่านออก ไม่ใช่จากการอ่านโค้ด** — ถอดแล้วไม่พังเลย เพราะฟิกซ์เจอร์ตั้ง
`missing_count` เท่ากับความยาวลิสต์พอดี ⇒ **ฟิกซ์เจอร์ที่ให้คำตอบเดียวกันทั้งสองกฎ พิสูจน์อะไรไม่ได้**
(บทเรียนเดียวกับ `salesOldMonths` ที่ห้ามใช้เดือนปัจจุบัน) ⇒ แก้เป็นลิสต์ 2 · จำนวนจริง 7.
📅 **วันต้องมีอยู่จริง ⛔ ไม่ใช่แค่รูปร่างถูก** (`dateOk` ใน `api/ptnsal.js` ที่เดียว) —
`2026-13-40` ผ่าน `^\d{4}-\d{2}-\d{2}$` ได้สบาย แล้ว `Date.UTC(2026,12,40)` **ม้วนไปเป็น
2027-02-09 เงียบ ๆ** ⇒ ประตูตอบ **200 พร้อมตัวเลขของช่วงที่ไม่มีใครถาม** 🔴 ซึ่งเป็นสิ่งเดียวกับที่
**บีดีขอจาก Choice ไว้เองในกฎข้อ 22** ⇒ เราละเมิดกฎของเราเองอยู่ (บั๊กตระกูล `ymdReal` ของ
`parseDrop`) · ⚠️ **ด่านนี้ตอนถอดออกครั้งแรกรายงาน 0 พัง** เพราะเทสครอบแค่สำเนาใน `api/ptnpull.js`
ส่วน *ประตู* ไม่มีเคสเลย ⇒ **ผู้เรียกทุกฝั่งต้องมีเคสของตัวเอง** ไม่ใช่แค่ฟังก์ชันมีเคส.
พิสูจน์ด้วย **`node test/browser/ptntab.test.cjs`** (วัดได้ 142 checks เมื่อ 21 ธ.ค. 69) ·
**`node test/pull.test.mjs`** (138) · **`node test/partner.test.mjs`** (390).
⚠️ พิสูจน์ด่านของรอบนี้ด้วยการถอดออกทีละอัน — **ฝั่งเซิร์ฟเวอร์**: `dateOk` ที่ประตู **2 checks พัง** ·
`act=sellin` บังคับ from/to **3** · เพดานช่วงวัน **1** · `act=sellin` ทั้งก้อน **12** ·
`line_sum_check` **2** · `row_count_check` **2** · อ่านจำนวนที่จับคู่ไม่ได้จากตัวเลขจริง **1** ·
ใบคืนของเป็นกองที่สาม **2** · **ฝั่งเบราว์เซอร์**: หมวด `cmp` **3** · ช่วงวันมาจากสำเนา **2** ·
ยิงขอ sell-in **28** · รวมต่อรหัส **3** · คิดผลต่าง **3** · หกสถานะ **3** · "ไม่มีแถว" ฝั่งบีดี **1** ·
ฝั่ง Choice **1** · นิยามเงินในหัวตาราง **1** · เพิ่มคอลัมน์ส่วนต่างเงิน **1** · ประโยคไม่เทียบลัง
**1** · นับวันที่ขาด **1** · อ่านจาก `*_count` **2** · ประโยคไม่ใช่คงเหลือ **1** · แถบของแถม/ของคืน
**1** · แถบชุดรวม **1** · ข้อความแอดมินอัพไฟล์ **1** · ข้อความไม่มีช่วงวัน **1** · แถบแถวที่ไม่ได้
อยู่ในผลต่าง **1** · แถบหางยังไม่นิ่ง **1** · `.ptn-card>span` **1** · `ptnFind` แยกทาง **2** ·
สี 🔵 ไม่ใช่สีแดง **1** · ชี้จากหน้า 💰 **1**.
⚠️⚠️ **สามบทเรียนจากการเขียนชุดทดสอบรอบนี้ ทุกข้อเป็นกฎเดิม:** ① **"ถอดด่านแล้ว 0 พัง" ⇒ ตรวจเทส
ก่อนสรุป** — รอบนี้เจอ 4 อัน และ **ทั้งสี่เป็นเทสอ่อนหรือฟิกซ์เจอร์ที่พิสูจน์อะไรไม่ได้
⛔ ไม่ใช่ด่านที่ไม่มีใครตรวจสักอัน** (กฎข้อ 74 ซ้ำ) · ② **ด่านที่ถอดออกต้อง *รายงาน* ไม่ใช่ทำให้
ชุดทดสอบตายกลางทาง** — ถอด `ptnSellWant` แล้วตารางหายไป เทสอ่าน `querySelector(...).textContent`
ของ `null` จึง throw ทั้งไฟล์ ⇒ ครอบ `(el&&el.textContent)||''` ไว้ตั้งแต่ตอนเขียน แล้วจำนวนที่พัง
จึงขึ้นจาก crash เป็น **28** (บทเรียน `borrow`/`butgt` **รอบที่ห้า**) · ③ **ชุดทดสอบที่พังเพราะ
ชุดทดสอบอีกอัน คือบั๊กของชุดทดสอบ** — `window.__posts` สะสมข้ามบล็อก ⇒ ด่าน "⛔ ไม่ยิงขอ sell-in
เลย" นับของบล็อกก่อนแล้วพังทั้งที่โค้ดถูก ⇒ `openCmp` ล้างรายการทุกครั้ง.
⚠️ สองชุดพี่น้องขยับตามรอบนี้: `ptntab` นับแท็บย่อยเป็น **5** และ `partner.test.mjs` ขึ้นเป็น **384**
(สองเคสของ `dateOk`) · `dcode` · `promotrk` · `layout` · `savesize` · `merge-safety` ไม่ขยับ.
📌 **ยังเหลือ: ข้อมูลจริง ⛔ ไม่ใช่โค้ด** — ทั้งหน้ายังว่างจนกว่า ① แอดมินอัพไฟล์ยอดขายรายวัน
หนึ่งครั้ง (ฝั่ง sell-in) และ ② มีรอบดึง sell-out ที่ได้ **200 จริง** ⇒ ⛔ ห้ามเขียนว่าเชื่อมแล้ว
ก่อนเห็นรหัสนั้น (กฎข้อ 66).

### 📏 รอบที่ 18 — 15 ธ.ค. 69 · **เอาไฟล์จริงเดินทั้งสายในเครื่อง แล้วข้อมูลจริงจับบั๊กหัวหน้าหน้าได้**
เจ้าของสั่ง: **"ลองอัพไฟล์ยอดขายรายวันให้หน่อย แล้วเช็กหน้าเทียบ"** · กฎใหม่คือ **ข้อ 80** ใน
`PLAN.md` — อ่านก่อนแตะหน้า ⚖️.
⛔⛔ **"อัพไฟล์ให้" ทำไม่ได้จากเซสชันนี้ และวัดยืนยันแล้วทั้งสองด่าน ⛔ ไม่ใช่เดา**: คอนเทนเนอร์
**ไม่มี `BLOB_READ_WRITE_TOKEN` · `PARTNER_TOKEN_*` · `HC_OUTLETS` เลยสักตัว** (env ว่าง) และ
พร็อกซี **ปฏิเสธโฮสต์ production** (403 `connect_rejected`) ⇒ **สองด่านอิสระ** ⇒ ⛔ ห้ามเขียนว่า
"อัพให้แล้ว" ⇒ **คนที่อัพได้คือแอดมินผ่านหน้าเว็บเท่านั้น** (กฎข้อ 45).
✅ **แต่เดินทั้งสายในเครื่องได้ และทำแล้ว** — `parseDailyDcode` ในเบราว์เซอร์จริง → `api/ptnpub.js`
ตัวจริง (ที่เก็บข้อมูลปลอม + `HC_OUTLETS` อ่านจากไฟล์ของเจ้าของตอนรัน ⛔ ไม่เขียนลงไฟล์ไหน) →
`salesBody` ตัวจริง → **หน้า ⚖️ ของจริงในเบราว์เซอร์**. 📏 ผลตรงกับที่วัดไว้ 12 ธ.ค. ทุกตัว:
อ่านไฟล์ 5,194 แถว · payload **5,153 แถว / 266 KB** · เซิร์ฟเวอร์เก็บ **50 แถว ตัดทิ้ง 5,103 แถว
ของลูกค้ารายอื่น** · ก้อน 3.1 KB · ประตูตอบ 200 · `complete_through` ถูก · **10 ช่องครบ** ·
🔒 **ไม่มีรหัสหรือชื่อร้านอยู่ในก้อนและในคำตอบเลย** (ตรวจด้วยโค้ดทั้งสองที่).
🔴 **และข้อมูลจริงจับบั๊กได้ทันที — การ์ด "⚖️ ต่างกัน" อ่านว่า `+4,481` ทั้งที่ของจริงคือ `−4`**
(ดูกฎข้อ 80 สำหรับเหตุผลเต็ม) ⇒ แก้ให้ผลต่าง **นับเฉพาะรหัสที่มีทั้งสองฝั่ง** · ยอดรวมกำกับ
**(ทุกรหัส)** พร้อมยอดเฉพาะที่เทียบได้คู่กัน · กองข้างเดียวบอก **จำนวนชิ้น** ด้วย ⇒ **ตัวเลขบนจอ
กระทบยอดกันเองได้** (528 + 4,507 = 5,035 · 532 + 22 = 554).
🎉 **และการจับคู่รหัสใช้ได้จริงกับข้อมูลจริง** — โอโม 1300มล ที่บีดีออกบิลให้ H&C 7–11 ธ.ค.
**6 จาก 7 รหัสอยู่ในคลังของ Choice ด้วย SKU เดียวกันเป๊ะ ๆ** (`choice.code === bd.uni_code`,
กฎข้อ 32 ยืนยันด้วยของจริง) · อีก 1 รหัสไม่อยู่ในแคตตาล็อกเขาเลย ⇒ **⚪️ "มีแต่ฝั่งบีดี" คือสถานะ
ที่เกิดจริง ไม่ใช่กรณีสมมติ**.
🎁🔴 **ของแถมบนไฟล์คือของจริง ⛔ ไม่ใช่คอลัมน์ซ้ำ — ยืนยันจากสามแหล่งที่ไม่เกี่ยวกัน** (สำคัญ
เพราะเป็นตัวเลขที่ข้ามไปหาคู่ค้า): ไฟล์ยอดขายของบีดีลง **ของแถม = ยอดขาย เป๊ะ ๆ บน 318 แถว**
(7 แถวของ H&C) และทุกแถวมี NIV > 0 (ต่างจาก 302 แถว "แถมล้วน" ที่ NIV = 0 ทุกแถว) ⇒ น่าสงสัยว่า
dcode ก๊อปคอลัมน์ · **แต่วัดแล้วไม่ใช่ — ทานสามทางที่ไม่เกี่ยวกัน** (⛔ ตัวเลขบาทไม่เขียนลงรีโป
สาธารณะ วัดใหม่จากไฟล์ของเจ้าของได้): **NIV ÷ (ขาย + แถม)** ออกมา **เท่ากันเป๊ะทั้ง 7 รหัส** และ
**ตรงกับ `purchaseprice` ที่ Choice บันทึกไว้เองในคลังของเขา** (คลาด ~2%) ส่วน **NIV ÷ ขาย อย่างเดียว
ได้ *สองเท่า* ซึ่งสูงกว่าราคาขายปลีกจริงของเขาเอง** ⇒ เป็นไปไม่ได้
⇒ 🔑 **บีดีแถม 1 ต่อ 1 จริงบนรหัสเหล่านั้น ⇒ `gift_pieces` เป็นครึ่งหนึ่งของของที่ส่งถึงเขาจริง ๆ**
⇒ ⛔ **อ่านแต่ `qty_pieces` = ต่ำกว่าความจริงครึ่งหนึ่งบนรหัสพวกนี้** (กฎข้อ 34 ยืนยันด้วยของจริง).
⚠️ **ผลวัดจากเครื่องนี้มี `MASTER` ว่าง ⇒ `name` ออกมาเป็น `""` และ `pack_size_src` เป็น `file`
ทุกแถว** — บนเว็บจริงมาสเตอร์มีอยู่ ⇒ ⛔ อย่าอ่าน "ไม่รู้ชื่อ" บนตารางนั้นว่าเป็นบั๊กของหน้าจอ.
⚠️ พิสูจน์ด่านใหม่ด้วยการถอดออกทีละอัน: ผลต่างนับเฉพาะรหัสที่มีทั้งสองฝั่ง **2 checks พัง** ·
ยอดเฉพาะที่เทียบได้บนการ์ด **1** · จำนวนชิ้นของกองข้างเดียว **1** · คำกำกับบนการ์ดผลต่าง **1**.
⚠️⚠️ **สองบทเรียนของรอบนี้ และทั้งคู่เป็นกฎเดิม:** ① **ฟิกซ์เจอร์มีตัวเลขที่แยกสองกฎออกจากกัน
อยู่แล้ว (59 vs 30) แต่ไม่มีด่านไหนวัดค่าบนการ์ด — §⑭ วัดแค่ *สี* ของมัน** ⇒ 🔑 *ด่านที่วัดแค่สี
ไม่ใช่ด่านของตัวเลข* · ② **ด่านเก่าบังคับพฤติกรรมที่ผิดไว้ตรง ๆ** (`ผลต่าง = 181 − 122 = 59`)
⇒ ชุดทดสอบที่ขัดกับกฎที่แก้แล้ว **คือชุดทดสอบที่ต้องแก้** ⛔ ไม่ใช่เหตุผลให้ไม่แก้โค้ด ·
และ ⚠️ `txt()` ของชุดทดสอบแทนแท็กด้วย **ช่องว่าง** ⇒ `<small>ชิ้น</small>)` กลายเป็น `ชิ้น )`
⇒ regex ต้องยอมช่องว่าง ไม่งั้น **ด่านพังทั้งที่หน้าจอถูก** (บั๊กของเทส ⛔ ไม่ใช่ของโค้ด).

### 🎁 ขั้น ③ ของบีดี — feed `promo` **ของบีดี** · เขียนแล้ว 13 ธ.ค. 69 · **เปิดแล้ว 14 ธ.ค. 69**
เจ้าของสั่ง: **"ส่งให้ choice แล้ว รอเขาตอบ เริ่มทำ promo ของบีดีต่อเลย"** · ชื่อช่องและผลวัดทุกตัว
อยู่ใน **`tools/partner-choice/FIELDS-PROMO.md`** — อ่านไฟล์นั้นก่อนแตะอะไรก็ตามใน feed นี้ ·
นิยามอยู่ใน **`PROMO_BASIS`** ของ `api/partner.js` ที่เดียว และ **ส่งไปในคำตอบของ feed ด้วย**
(`basis`) ⇒ ประตูกับ `meta` เถียงกันเองไม่ได้. กฎใหม่คือ **ข้อ 55–57** ใน `PLAN.md`.
🔑 **ฝั่ง Choice เรียกเส้นนี้ว่าด่วนที่สุดของทั้งโปรเจกต์** — ไม่มีมัน = คิดทุนจริงต่อชิ้นไม่ได้เลย
สักทาง เพราะ `promo` ฝั่งเขาเป็น **สำเนาที่คนพิมพ์** (กฎข้อ 20).
⛔⛔ **ข้อที่ต้องจำที่สุด: นี่คือโปรที่บีดี *ซื้อจากยูนิลีเวอร์* ⛔ ไม่ใช่โปรที่บีดีให้ Choice**
⇒ เอาไปคิดทุนต่อชิ้นของ Choice ตรง ๆ **ไม่ได้** · สิ่งที่มันตอบคือทุนจริงของ **บีดี** ซึ่งเป็นตัวตั้ง
ที่ขาดไปตอนเขาแกะ `ราคาถัวเฉลี่ย` (= ทุนก่อนโปร) รอบที่ 2 · ประกาศไว้ให้เครื่องอ่านที่
`side:"bd_buys_from_unilever"` + `side_note` ไม่ใช่เขียนไว้แต่ในเอกสาร (บทเรียนรอบที่ 4).
🔒 ส่งได้เพราะเจ้าของปลดเรื่องต้นทุนไว้เอง 11 ธ.ค. 69 (`COST_OK`) — **server-to-server เท่านั้น**
⛔ และกฎ *"ลูกค้าร้านค้าทั่วไปห้ามเห็น BUM"* ยังอยู่ครบ (§⑨ ของชุดทดสอบเฝ้าไว้).
🔓 **`FEEDS.promo.open` = `true` ตั้งแต่ 14 ธ.ค. 69** — Choice ตอบยืนยันชื่อช่องครบ **26 ช่อง**
เป็นตัวหนังสือ (กฎข้อ 21: เคาะแล้วล็อก · กฎข้อ 39 ไม่ถูกละเมิดเพราะเขาตอบจริง ไม่ใช่เงียบ)
⛔ **หลังจากนี้ห้ามเปลี่ยนชื่อหรือความหมายของช่องในเส้นนี้อีก** (สัญญา `/v1/`: เพิ่มได้) ·
⚠️ ฝั่งบีดี **นับ `OUT` เองอีกรอบก่อนพลิกสวิตช์** (26 ช่องจริง) ⛔ ไม่ได้เชื่อจำนวนจากจดหมายเฉย ๆ.
🔌 **สามไฟล์ แต่ละไฟล์มีเหตุผลของตัวเอง ⛔ อย่ายุบรวม** (โครงเดียวกับ `stock`/`sales` เป๊ะ ๆ):
**① `dashboard_template.html` → `ptnPromoRows`/`ptnPromoPublish`** สร้าง payload **ในเบราว์เซอร์ของ
แอดมิน** ด้วย `poPromo`/`psDay`/`stkPs`/`prB` — ฟังก์ชันเดียวกับหน้า 📅 รายการสั่งก่อนหมดโปร
⚠️ **เงื่อนไขโปรเขียนปนอยู่ใน *ช่องชื่อสินค้า* ของใบสั่งซื้อ ⛔ ไม่มีคอลัมน์แยก** และ `POSTATUS`
เก็บ **ข้อความดิบ** (`pm`) แล้วแปลตอนอ่าน ⇒ เขียนตัวแปลซ้ำฝั่งเซิร์ฟเวอร์ = **สองรูลบุ๊ก**;
**② `api/ptnpub.js` กิ่ง `feed:"promo"`** แอดมิน (role `manager`) เท่านั้น — ประกอบ record ใหม่
**ทีละ field จาก allow-list** แล้วเขียนลง **`FORPRO_PREFIX` แบ่งก้อนรายรอบ**;
**③ `api/ptnpromo.js`** ประตูคู่ค้า — GET เท่านั้น ลิสต์ **prefix ของตัวเองเส้นเดียว** และ import
การตรวจ token/วิธีมาจาก `api/partner.js` ⛔ ห้ามเขียนซ้ำ (กฎข้อ ① ของไฟล์นั้น: ห้าม import
`@vercel/blob`/`lib/snapshot.js` และชุดทดสอบ **อ่านซอร์สเพื่อยืนยัน**) ⇒ ⛔ **ยังไม่แตะ
`bd-data-*` เลย แม้แค่อ่าน** · 🔑 **เอื้อมไม่ถึง ไม่ใช่การกรอง**.
🔑 **hook อยู่ที่ `parseOrderForm` ทั้งสองกิ่ง ⛔ ไม่ใช่ที่ `upDone()`** — `upDone()` เป็นหางของ
ตัวอ่าน *ยอดขาย* ส่วนเงื่อนไขโปรมากับ **ใบสั่งซื้อ** (ทั้งใบเปล่าและใบสั่งของเรียก `saveFlags()`
คือทั้งคู่เขียน `POSTATUS`) ⇒ hook ผิดที่ = เส้นจะ **"เปิดสวิตช์แล้วแต่ไม่มีข้อมูล" ตลอดไป**
ซึ่งเป็นกับดักที่ feed `stock` เจอมาแล้วจริง (กฎข้อ 45) · ⛔ `parseDrop` ไม่เรียก (ไม่ได้อ่านสี
ไม่ได้เขียน `pm`) · บวก hook ที่ **`prPush` ตอนไฟล์ BUM เข้ามาใหม่** เพราะปุ่มอัพรวมอ่านไฟล์ตาม
`UP_KIND[].o`: ใบสั่งซื้อ (o:4/5) ถูกอ่าน **ก่อน** ไฟล์ BUM (o:13) ⇒ ถ้าไม่ยิงซ้ำ ต้องให้แอดมิน
อัพใบใหม่อีกรอบ ซึ่งเป็นขั้นตอนมือที่ไม่ควรมี.
⛔⛔ **prefix ต้องเป็น `bd-forpro-`** — ตรวจกับทั้ง 14 prefix ด้วยโค้ดแล้ว ไม่มีอันไหนเป็นคำนำหน้า
ของอันไหน (⚠️ `bd-forptn-` กับ `bd-forpro-` ใช้ตัวอักษรร่วมกัน 7 ตัวแรก แต่แยกที่ตัวที่ 8 `t`≠`r`
⇒ ไม่เป็นคำนำหน้าของกันและกัน ซึ่งเป็นเงื่อนไขที่กับดัก `LEADIMG_PREFIX` สนใจจริง ๆ).
📅 **แบ่งก้อน "รายรอบ" ⛔ ไม่ใช่รายเดือน — และนั่นกลับกฎหนึ่งข้อ**: ก้อนของ `sales` เก็บ **หลายวัน**
⇒ อ่านก้อนเดิมไม่ได้ **ต้องไม่เขียน** · ก้อนนี้เก็บ **รอบเดียว** ⇒ เขียนรอบใหม่ไม่ทับรอบเก่า
**จึงเขียนต่อได้** แล้วรายงานความไม่รู้ที่ `same_as_previous_round: null`
⇒ **กฎตระกูลเดียวกัน คำตอบตรงข้าม เพราะโครงก้อนไม่เหมือนกัน ⛔ ห้ามลอกกฎข้ามมาเฉย ๆ**.
📏 **วัดก่อนเขียนทุกตัวเลข**: payload หนึ่งรอบ **1,254 แถว = 727 KB ดิบ / 68 KB gzip (10.7×) =
1.5% ของเพดาน request 4.5 MB** ⇒ ⛔ ไม่แบ่งหน้า · `terms_text` คิดเป็น **+8 KB gzip เท่านั้น**
⇒ ส่งไปด้วย เพราะมันคือสิ่งเดียวที่ทำให้ "ตัวแปลอ่านเงื่อนไขไม่ออก" **ไม่เงียบ** (กฎ `poClosedKind`)
· เก็บ **`PROUNDS` 40 รอบ** นับถอยจาก **รอบใหม่สุดที่มีอยู่จริง ⛔ ไม่ใช่นาฬิกา** ·
⚠️ fixture ที่ใช้ชื่อสินค้าซ้ำ ๆ บีบอัดได้ **75×** ⇒ ต้องใช้ชื่อที่ต่างกันจริงทุกแถว (บทเรียน `savesize`).
⛔⛔ **สี่สถานะ ห้ามยุบ** (🔻 **เดิมเขียนว่าสามสถานะ — แก้ 14 ธ.ค. 69 ดูรอบที่ 12 ข้างบน**):
`has_promo:true` (มีโปร) · **`has_promo:false` + `terms_unreadable:false` = ยูนิลีเวอร์ไม่ให้
โปรรหัสนี้รอบนี้ *จริง ๆ*** · **`has_promo:false` + `terms_unreadable:true` = ใบเขียนไว้แต่บีดี
แปลข้อความนั้นไม่ออก** ⇒ อ่าน `terms_text` เอาเอง ⛔ ห้ามอ่านว่าไม่มีโปร ·
**ไม่มีแถวเลย = รหัสนั้นไม่อยู่ในใบสั่งซื้อรอบนั้น** ⇒ บีดีสั่งไม่ได้
รอบนี้ ⛔ ไม่ใช่ "ไม่มีโปร" ⛔ ไม่ใช่ข้อมูลตกหล่น (⚠️ ไม่ใช่คำพูดถาวร — รหัสกลับมารอบหน้าได้)
⚠️⚠️ **`day.items` คือแมป *ธง* ไม่ใช่รายชื่อรหัสทั้งใบ** ⇒ ต้องอ่าน **`day.all`** ด้วย ไม่งั้น
"หมดโปรแล้ว" หายจาก feed ทั้งหมด — 📏 วัดใบจริง 24 → 25 พ.ย. 69: **113 รหัสหมดโปรทุกช่อง ·
31 ได้โปรใหม่ · 91 เปลี่ยนเงื่อนไข** ⇒ ส่งเฉพาะรหัสที่ *มี* โปร แล้วคู่ค้าจะแยก "หมดโปรแล้ว"
ออกจาก "ไม่อยู่ในใบ" ไม่ได้เลย ซึ่งทำให้สรุปทุนผิดทั้งก้อน.
🧩 **หนึ่งรหัสมีหลายช่องทางพร้อมกันได้ ⇒ ช่องแยกตามช่องทาง ⛔ ไม่มีช่อง "โปร" ช่องเดียว** — รันตัว
อ่านจริงกับไวยากรณ์ทั้ง 8 แบบ: `On-inv 6F1 F/O 30B. FTR` ให้ **on + off + ftr ในแถวเดียว** ·
🟡 on-invoice **ลดบนบิลเลย** · 💸 off-invoice **ได้คืนทีหลัง** ⇒ ⛔ **ห้ามบวกกัน** · ทุกช่องเงิน
เป็น **บาทต่อลัง** ⇒ ต่อชิ้น = ÷ `pack_size` (null ⇒ แปลงไม่ได้ ⛔ ไม่ใช่เท่าเดิม).
⚠️ **`FTR` และ `Rebate`/`F/O` ที่ใบไม่ได้เขียนจำนวน ⇒ ธงอย่างเดียว ⛔ ไม่เดาตัวเลข** (กฎข้อ 43
กลับทิศ: บีดีก็ห้ามส่งเงินที่ไม่รู้ที่มา) · ชนิดเดียวกันซ้ำ ⇒ ช่องสเกลาร์เก็บอันแรก
**`extra_terms` นับที่เหลือ** ⛔ ไม่ตัดเงียบ · ⚠️ **ความถี่ของเคสนั้นยังไม่ได้วัด** (ใบจริงไม่ได้อยู่
ในเซสชันที่เขียน) ⇒ เบราว์เซอร์นับให้เองที่ `health.multi_term_rows` ⇒ **การอัพไฟล์จริงครั้งแรก
คือการวัด** ⛔ ไม่ใช่เดาแล้วเขียนตัวเลขไว้ในเอกสาร.
⚠️ **`unit` ของเส้นนี้เป็น `null` ด้วยเหตุผลที่สามของมันเอง** (`UNIT_TERMS`) — เส้นนี้ **ไม่ขนจำนวน
สินค้าเลย** หน่วยอยู่ในชื่อช่องแต่ละช่อง ⛔ ห้ามยุบกับ `null` ของ `choice.promo` (หน่วยอยู่ต่อแถว)
และ ⛔ ห้ามยุบกับ `"piece"` ของ `bd.stock`/`bd.sales` (สองเส้นนั้นขนของจริง) — กฎข้อ 54.
⚠️ **ไฟล์ BUM เป็นตัวทาน ไม่ใช่ตัวตั้ง** — วัดจริง: บล็อก BBF **24 แถว และแถมตัวเองทั้งหมด**
⇒ ใบสั่งซื้อครบกว่า · สิ่งเดียวที่ BUM เพิ่มให้คือ **รหัสของแถม** · ⚠️⚠️ **ช่องรหัสของแถมที่ว่าง
บีดี *อ่านว่า* แถมตัวเอง แต่ไฟล์ไม่ได้พูดแบบนั้น** ⇒ ต้องติดป้าย `bbf_free_code_source:
"assumed_self"` (**กฎข้อ 42 กลับทิศ: ค่าเริ่มต้นของฝั่งหนึ่ง เป็นผลการวัดของอีกฝั่ง**) ·
ยังไม่โหลด BUM ⇒ `cross_check_from_bum:false` = **ไม่รู้ ⛔ ไม่ใช่ "ไม่มี"** · และ **BBF มีช่วงวัน
ของตัวเอง ซึ่งอาจไม่ใช่รอบของใบสั่งซื้อ** ⇒ ⛔ ห้ามอ่าน `bbf_*` ว่าเป็นเงื่อนไขของ `as_of_order_round`.
📅 **ไม่รับ `from`/`to`** — ไม่ใช่อนุกรมเวลา · รับ `?round=YYYY-MM-DD` (ไม่ใส่ = รอบล่าสุด) ·
**รอบที่ไม่มี ⇒ 404 พร้อม `rounds_available`** ⛔ ไม่หยิบรอบใกล้เคียงมาตอบ เพราะเงื่อนไขของรอบที่
ไม่มีใครถาม **แยกไม่ออกจากคำตอบที่ถูก** (กฎข้อ 22 ที่บีดีขอจากฝั่ง Choice เอง ใช้กับเส้นของบีดีด้วย)
· `complete_through` **ค่าเดียว เป็นข้อความวันที่** ⛔ ไม่ใช่ object (กฎข้อ 30).
⚠️ **`same_as_previous_round` เทียบกับ "รอบก่อนที่คนละวัน" ⛔ ไม่ใช่ก้อนใหม่สุด** — เผยแพร่รอบเดิม
ซ้ำ (เกิดทุกครั้งที่อัพใบเดิมใหม่) จะกลายเป็นเทียบรอบกับตัวเอง = "เหมือนเดิม" เสมอ · และ **ลายนิ้วมือ
ไม่นับ `name`/`pack_size`/`terms_text`/`bbf_*`** เพราะค่าพวกนั้นมาจากไฟล์อื่นและเปลี่ยนเองได้โดยที่
ยูนิลีเวอร์ไม่ได้เปลี่ยนอะไรเลย ⇒ ช่องนี้ต้องตอบว่า **"เงื่อนไขเปลี่ยนไหม"** ⛔ ไม่ใช่ "ไฟล์เราเปลี่ยนไหม".
⚠️⚠️ **รอบต้องเป็นวันที่จริง ไม่ใช่แค่รูปร่างถูก** — `2026-13-40` ผ่านการเช็กรูปแบบได้สบาย แล้วจะ
กลายเป็น **ชื่อก้อนและชื่อรอบที่ไม่มีใครขอได้** (ข้อมูลถูกเก็บ แต่เก็บใต้วันที่ไม่มีจริง) ซึ่งเป็น
บั๊กตัวเดียวกับที่ `parseDrop` เคยเจอและแก้ด้วย `ymdReal` ⇒ **ด่านนี้ชุดทดสอบเป็นคนจับ ไม่ใช่การ
อ่านโค้ด** ⇒ เคสแบบนี้ชุดทดสอบต้องมีทุกตัว.
⚠️ **สองสวิตช์ คนละเรื่อง ห้ามยุบรวม** (กฎข้อ 45 ใช้ซ้ำ): ① สวิตช์เส้นใน `FEEDS` ② **มีข้อมูล
เผยแพร่แล้วหรือยัง** — ก้อนสร้างในเบราว์เซอร์ของแอดมินตอนอัพใบสั่งซื้อ ⇒ เปิดสวิตช์แล้วยังตอบ
**503 `not_published_yet`** ได้ ⛔ ไม่ใช่ "เส้นปิด" ⛔ ไม่ใช่ "ยูนิลีเวอร์ไม่ให้โปร" ⇒ ประกาศไว้ที่
`FEEDS.promo.note` ให้เครื่องอ่าน · สิ่งที่ต้องทำคือ **แอดมินอัพใบสั่งซื้อ (ใบเปล่า) หนึ่งครั้ง**
⛔ ไม่ใช่แก้โค้ด.
📌 **และกฎข้อ 30 ดักเป็นรอบที่สี่ — คราวนี้ที่ชุดทดสอบเอง**: ด่านใน `partner.test.mjs` เคย **บังคับ**
ว่า `FEEDS.promo.needs` ต้องเขียนว่า *"ยังไม่ได้สร้างเส้นนี้"* ซึ่งกลายเป็นเท็จทันทีที่เขียนเส้นเสร็จ
⇒ 🔑 **ชุดทดสอบก็อ้างสถานะชั่วคราวได้เหมือนกัน** ⇒ ด่านต้องบังคับ **เหตุผลเชิงโครงสร้าง** ⛔ ไม่ใช่
ข้อความที่จะผิดเองวันหนึ่ง ⇒ ตอนนี้บังคับสองทาง: ห้ามอ้างว่ายังไม่ได้สร้าง **และ** ต้องบอกเหตุผลจริง.
พิสูจน์ด้วย **`node test/partner.test.mjs`** (380 checks — §⑭ ตัวเผยแพร่ §⑮ ประตู) และ
**`node test/browser/ptnpromo.test.cjs`** (76 checks, รหัส/ชื่อสมมติทั้งหมด — รีโปเป็นสาธารณะ).
⚠️ พิสูจน์ทุกด่านด้วยการถอดออกทีละอัน — ฝั่งเซิร์ฟเวอร์: ถอดด่าน "วันที่ต้องมีจริง" **1 check พัง** ·
ให้แถวพารอบของตัวเองมา **1** · ไม่ล้างช่องเงื่อนไขเมื่อ `has_promo:false` **1** · ปล่อยอัตราส่วน
ครึ่งเดียว **1** · `pack_size_src` ค้างทั้งที่ไม่รู้ขนาด **1** · ปล่อยป้ายตัวทานลอย **1** ·
ลายนิ้วมือนับชื่อ/ขนาดบรรจุ/ตัวทานด้วย **1** · เทียบกับก้อนใหม่สุดเฉย ๆ **1** · ถอด try/catch
รอบการอ่านรอบก่อน **1** · ถอด `Math.max(1, keep)` **1** · ทิ้งชื่อก้อนที่อ่านไม่ออก **1** ·
ประตู: รอบที่ไม่มีแล้วหยิบรอบล่าสุดมาตอบ **1** · รูปแบบรอบเพี้ยนปล่อยผ่าน **1** · ก้อนว่างตอบ 200
**1** · ยังไม่เผยแพร่ตอบ 200 **1** · ไม่เช็กสวิตช์ **1** · spread ก้อนแทน allow-list **2** ·
`unit` กลับเป็น object **2** · `complete_through` กลับเป็น object **2** · ไม่ส่ง `rounds_available`
**1** · ไม่ส่ง `basis` **1** · ไม่ประกาศ `scope_note` **1** · ไม่บอกว่าตัวทานมาหรือไม่มา **1** ·
`meta` ไม่ส่ง `promo_basis` **1** · `needs` อ้างว่ายังไม่ได้สร้างเส้น **2** · ถอด `at` **1** ·
ถอด `note` **1**; ฝั่งเบราว์เซอร์: อ่านรหัสจาก `items` อย่างเดียว **4** · ตัดแถวที่ไม่มีโปรทิ้ง **5** ·
ไม่นับ `extra_terms` **2** · `F/O` ไม่บอกจำนวนแล้วไม่ติดธง **2** · ไม่ติดป้าย `assumed_self` **2** ·
ยังไม่โหลด BUM แล้วอ้างว่าไม่มี **1** · เดาขนาดบรรจุเป็น 1 **1** · ส่งไม่สำเร็จแล้วเงียบ **1** ·
เกินเพดานแถวแล้วยังส่ง **1** · ไม่เช็กสิทธิ์แอดมิน **1** · ถอดด่าน "ลิสต์ว่าง" ทั้งสองชั้น **1** ·
ถอด hook ที่ `parseOrderForm` กิ่งใบเปล่า **1** · กิ่งใบสั่งของ **1** · ย้าย hook ไปก่อน
`syncToServer()` **1** · ถอด hook ที่ `prPush` **1** · ให้ `parseDrop` เรียกด้วย **1** ·
เอาเส้นโปรกลับเข้า `ptnPublish` **2**.
⚠️⚠️ **สามบทเรียนจากการเขียนชุดทดสอบรอบนี้ ทุกข้อเป็นกฎเดิมของโปรเจกต์:**
① **ชุดทดสอบที่พังเพราะชุดทดสอบอีกอัน คือบั๊กของชุดทดสอบ** — บล็อกที่ตั้ง `S.user` เป็นบัญชีเซลล์
ไม่ได้คืนค่า ⇒ สามบล็อกถัดไปออกตั้งแต่ด่านสิทธิ์ แล้ว **หนึ่งในนั้นผ่านทั้งที่ไม่ได้ตรวจอะไรเลย**
(กฎเดิมจาก `dtd` §⑧.5) · ② **ด่านที่ไม่มีเคสขับ คือด่านที่ไม่มีอยู่** — รอบแรกชุดทดสอบเรียก
`ptnPromoPublish()` ตรง ๆ ทุกเคส ⇒ **ไม่ได้ตรวจ hook เลย** ถอด hook ออกแล้วยังผ่านหมด ⇒ แก้ด้วยการ
**อ่านซอร์สของฟังก์ชันเอง** แบบเดียวกับที่ `savesize.test.cjs` อ่านทุกตัวเขียนเพื่อหา `syncBig(` ·
③ **โค้ดตายที่หน้าตาเหมือนด่าน แย่กว่าไม่มีด่าน** — `keepSet.add(newest)` ถอดแล้วไม่มีอะไรพัง
เพราะ `Math.max(1, keep)` กันไว้อยู่แล้ว ⇒ **ลบทิ้งและเขียนกำกับว่าอะไรคือตัวที่รับน้ำหนักจริง**
ไม่งั้นคนอ่านจะคิดว่ามีกันไว้สองชั้น (ต่างจาก `cur.fail` + try/catch ที่ **กันกันเองจริง** ⇒ เก็บทั้งคู่
และเขียนกำกับว่าห้ามถอดอันไหนโดยคิดว่าอีกอันก็มีอยู่).

### 💰 ขั้น ④ ของบีดี — feed `sales` **ของบีดี (sell-in)** · เขียนแล้ว 12 ธ.ค. 69 · **เปิดแล้ว 14 ธ.ค. 69**
เจ้าของสั่ง: **"ไฟล์สต็อค เริ่มขั้น sales"** · ชื่อช่องและผลวัดทุกตัวอยู่ใน
**`tools/partner-choice/FIELDS-SALES.md`** — อ่านไฟล์นั้นก่อนแตะอะไรก็ตามใน feed นี้ ·
นิยามยอดเงินและของแถมอยู่ใน **`SALES_BASIS`** ของ `api/partner.js` ที่เดียว และ **ส่งไปในคำตอบ
ของ feed ด้วย** (`basis`) ⇒ ประตูกับ `meta` เถียงกันเองไม่ได้. กฎใหม่คือ **ข้อ 46–49** ใน `PLAN.md`.
🔓 **`FEEDS.sales.open` = `true` ตั้งแต่ 14 ธ.ค. 69** — Choice ยืนยันชื่อช่องครบ **10 ช่อง**
มา **สองฉบับติดกัน** (รอบ 12 §11 และรอบ 13 §9 เขียนตรงกันว่า "รอคุณพลิกสวิตช์อย่างเดียว")
⇒ คำยืนยันเป็นตัวหนังสือ ⛔ ไม่ใช่ความเงียบ (กฎข้อ 39) · ⚠️ ฝั่งบีดี **นับ `rowOf` เองได้ 10 ช่องพอดี**
⛔ **หลังจากนี้ห้ามเปลี่ยนชื่อหรือความหมายของช่องในเส้นนี้อีก** (สัญญา `/v1/`: เพิ่มได้).
⚠️ **ชื่อ `sales` มีทั้งสองฝั่ง คนละความหมาย** (กฎข้อ 16): นี่คือ **sell-in ของบีดี** ⛔ ไม่ใช่
sell-out ของ Choice — คู่ `sales`/`sales` คือหัวใจของโปรเจกต์ ⇒ ประกาศไว้ให้เครื่องอ่านที่
`side: "bd_sell_in"` + `side_note` ไม่ใช่เขียนไว้แต่ในเอกสาร (บทเรียนรอบที่ 4).
🔌 **สามไฟล์ แต่ละไฟล์มีเหตุผลของตัวเอง ⛔ อย่ายุบรวม** (โครงเดียวกับ feed `stock` เป๊ะ ๆ):
**① `dashboard_template.html` → `ptnSalesStage`/`ptnSalesPublish`** เก็บ **(วัน · ร้าน · รหัสสินค้า)**
ตอน `parseDailyDcode` อ่านไฟล์ แล้วส่งต่อท้าย `upDone()` แบบ fire-and-forget ·
⚠️ **รายละเอียดระดับนี้มีอยู่แค่ในไฟล์ที่กำลังอ่าน** — `STOREDAILY.data` เก็บรายร้านแต่ไม่มีรหัส
สินค้า และ `PROMO.sales` กรองเหลือแค่รหัสที่อยู่ในโปร ⇒ จึงต้องเก็บตอนอ่าน · `PTNSAL` เป็นตัวแปร
ของหน้า ⛔ **ไม่เคยเข้า state ที่ sync** (แบบ `bdreq:`/`bdcst:`);
**② `api/ptnpub.js` กิ่ง `feed:"sales"`** แอดมิน (role `manager`) เท่านั้น — 🔒 **กรองด้วย
`HC_OUTLETS` ที่นี่** แล้วรวมยอดต่อ (วัน · รหัส) เขียนลง **`FORSAL_PREFIX` แบ่งก้อนรายเดือน**;
**③ `api/ptnsal.js`** ประตูคู่ค้า — GET เท่านั้น ลิสต์ **prefix ของตัวเองเส้นเดียว** และ
import การตรวจ token/วิธีมาจาก `api/partner.js` ⛔ ห้ามเขียนซ้ำ (เหตุผลเดียวกับ `api/ptnstock.js`:
กฎข้อ ① ของ `api/partner.js` ห้ามไฟล์นั้น import `@vercel/blob`/`lib/snapshot.js` และชุดทดสอบ
**อ่านซอร์สเพื่อยืนยัน**) ⇒ ⛔ **ยังไม่แตะ `bd-data-*` เลย แม้แค่อ่าน** · 🔑 **เอื้อมไม่ถึง ไม่ใช่การกรอง**.
⚠️⚠️ **การกรองด้วย `HC_OUTLETS` ต้องอยู่ที่เซิร์ฟเวอร์ ⛔ ห้ามย้ายไปเบราว์เซอร์** — เบราว์เซอร์
ส่งยอด **ทุกร้าน** ของวันที่ไฟล์ครอบขึ้นมา แล้วเซิร์ฟเวอร์เก็บเฉพาะร้านของ H&C ⇒ สองผลพร้อมกัน:
① ค่า env ไม่ต้องลงไปในเบราว์เซอร์เลย ② **ไคลเอนต์ที่ถูกแก้ไขเผยแพร่ยอดของลูกค้ารายอื่นไม่ได้**
⛔ **ไม่มี `HC_OUTLETS` = 501 เขียนอะไรไม่ได้เลย** (กฎ `CRON_SECRET`: ไม่ปล่อยผ่าน) ·
⚠️ **จำนวนร้านส่งออกได้ ตัวรหัสส่งออกไม่ได้** (`shops_configured`/`shops_max_in_a_day` เป็นจำนวน)
และ **`meta.configured.HC_OUTLETS` ยังต้องเป็น boolean ล้วนเหมือนเดิม** ⛔ ห้ามเปลี่ยนเป็นจำนวน ·
⛔ **ไม่มีรหัสหรือชื่อร้านอยู่ในก้อนที่เก็บไว้ด้วย** เพราะทุก blob เป็น `access:"public"`.
⛔⛔ **prefix ต้องเป็น `bd-forsal-` ⛔ ห้าม `bd-forptn-sales-`** — `api/ptnpub.js` หมุนสำเนาด้วยการ
ลิสต์ทั้ง prefix ⇒ สอง feed ที่อยู่ prefix เดียวกันจะลบก้อนของกันเอง และ
`newestUnder(FORPTN_PREFIX)` ของเส้นสต็อกจะหยิบก้อนยอดขายมาตอบ (**กับดักเดียวกับ `LEADIMG_PREFIX`**)
· ⛔ และห้ามขึ้นต้นด้วย `bd-ptn-` ซึ่งจองไว้ให้ cache ขาเข้า.
🔢 **จำนวนใช้ช่อง `(Pcs)` ช่องเดียว ⛔ ห้ามบวกกับ `(CS)`** — 📏 วัดแล้ว `(CS) × Pack Size = (Pcs)`
เป๊ะ **12,322/12,322 แถว (100%)** สองช่องคือจำนวนเดียวกันคนละหน่วย ⇒ **บวกกัน = นับซ้ำสองเท่า**
(`tools/distrib/README.md` §④ ซึ่งเคยทำให้รายงานขึ้น *"ออกบิล 364 ลัง"* ทั้งที่ของจริง 139 ลัง) ·
🎁 **ของแถมอยู่คนละคอลัมน์และไม่มีมูลค่า** (วัดแล้ว 713 แถวเป็นของแถมล้วน ขาย 0 · NIV 0) ⇒ แยกช่อง
`gift_pieces` ⛔ ห้ามบวกเข้ากับจำนวนขาย **และห้ามบวกเข้ากับยอดเงิน** · ⚠️ **ไฟล์ไม่มีคอลัมน์ของแถม
⇒ `null` ⛔ ไม่ใช่ 0** · **ไฟล์ไม่มีคอลัมน์รหัสสินค้า ⇒ ไม่ส่งอะไรเลยและบอกในล็อก** ⛔ ไม่เงียบ.
🔻🔻 **ใบคืนของเป็นกองที่สาม ⛔ ห้ามรวมกับยอดขาย และ ⛔ ห้ามทิ้ง** (กฎข้อ 53, เจอ 12 ธ.ค. 69 เย็น
ตอนวัด **ไฟล์ยอดขายจริงใบแรก** ที่เจ้าของส่งมาให้ตรวจว่าการกรองร้าน H&C ทำงานไหม).
🔴 **รอบแรกทำผิดข้อนี้**: ตัวอ่านบวกทุกแถวโดยไม่ดูประเภทเอกสาร ⇒ ใบคืนของ (ทุกช่อง **ติดลบ**)
ถูกหักเข้ายอดเงียบ ๆ **ทั้งที่ `SALES_BASIS` ประกาศกับคู่ค้าว่า `returns_deducted:false`**
⇒ **สัญญาที่เครื่องอ่านบอกตรงข้ามกับของจริง** ซึ่งเป็นความผิดที่หนักที่สุดในกฎของโปรเจกต์นี้.
📏 **ผลวัดจากไฟล์จริง** (5,194 แถว · 7–11 ธ.ค. 69): **91 แถว** (`Fresh Sales Return` ·
`Full Return` 25 / `Partial Return` 66) · รวม **−531 ชิ้น / −22,135.39 บาท** · ของแถมติดลบ 10 แถว
· **ประเภทเอกสาร `/return/i` ทานกับเลขคำสั่งซื้อ `BDD04` ตรงกัน 91/91 ไม่ขัดกันเลย** ·
⚠️ **19 แถว `(NIV)` เป็นบวกจริง** (กลับรายการคืนของ) ⇒ ⛔ **ห้ามแปลงเครื่องหมายหรือใช้ค่าสัมบูรณ์** ·
🔑 **90 จาก 91 แถวไม่มีแถวขายของรหัสเดียวกันในวันเดียวกันร้านเดียวกัน** ⇒ ถ้ารวม แถวนั้นกลายเป็น
*"ขาย −6 ชิ้น เป็นเงิน −53.84 บาท"* ซึ่งไม่ใช่ข้อเท็จจริงที่อ่านได้.
⇒ **สองช่องของตัวเอง `return_pieces`/`return_baht`** · นิยามอยู่ที่ **`SALES_BASIS.returns`** ·
ธง **`ret_split` ต่อวัน** (ไคลเอนต์ส่งมา ⛔ **ไม่เดาจากความยาวแถว** เพราะแท็บแอดมินที่เปิดค้างไว้
ก่อน deploy ส่งแถว 6 ช่องแบบเก่า ซึ่งไม่ใช่แค่ "ไม่รู้ว่าคืนเท่าไหร่" แต่คือ **ตัวเลขนั้นรวมใบคืนของ
อยู่** — คนละเรื่องกัน) · และ **`health.returns_unsplit`** บอกวันที่ยังไม่แยก ซึ่ง `return_*` เป็น
`null` ⛔ ไม่ใช่ 0 และ ⛔ ไม่ใช่ "วันนั้นไม่มีการคืนของ" (แอดมินอัพไฟล์วันนั้นซ้ำครั้งเดียวแล้วแยกเอง).
⚠️ **ประเภทเอกสารที่ไม่รู้จัก ⇒ นับเป็นยอดขายไว้ก่อน (พฤติกรรมเดิมทุกตัวอักษร) และรายงานค่าดิบ
พร้อมจำนวน** ⛔ ไม่เดาว่าเป็นใบคืนของ (กฎ `poClosedKind`).
🔑 กฎที่ใช้เป็นกฎเดิมของโปรเจกต์ทั้งคู่: **ของแถมกับของขายไม่เคยบวกกัน** ⇒ ของคืนก็เช่นกัน และ
**สามสถานะห้ามยุบเป็นสอง** ⇒ **ขาย / แถม / คืน เป็นสามกอง**.
⚠️⚠️ **ยอดในเว็บของบีดีเอง (`DATA.daily`) ยังหักใบคืนของให้โดยปริยาย** เพราะแถวพวกนั้นติดลบ —
ถูกต้องสำหรับ "ยอดขายสุทธิ" แต่ **คนละนิยามกับ feed** ⇒ ⛔ ห้ามยุบสองที่เข้าหากัน และล็อกการอัพไฟล์
ต้องเขียน **สองครึ่ง** · ⛔ ข้อความเดิมเขียนว่า *"ถ้ามีใบลดหนี้/คืนของ บอกด้วยจะได้แยกให้"* ซึ่ง
**ขอให้เจ้าของบอกสิ่งที่ตัวเลขในไฟล์ตอบอยู่แล้ว** — กฎเดิม: ระบบวัดได้แล้วต้องบอก ไม่ใช่ถาม.
💰 **`rounding` ของยอดเงินคือ "ปัดเป็นสตางค์"** ⛔ ไม่ใช่ "ไม่ปัด" ที่เคยเขียนไว้ — วัดแล้วไฟล์ลงค่า
มาแบบ `175.33000008` (float noise ของ Excel) ⇒ ปัดสตางค์คือค่าที่จริง แต่ **ช่องนี้เครื่องอ่าน
ต้องตรงกับที่โค้ดทำ**.
📦 **ส่งเป็นชิ้นเสมอ + `pack_size` (ตัวหาร) ⛔ ไม่ส่ง `qty_cases`** — กฎข้ามฝั่งของบีดีเองคือ
*"หน่วยเป็นชิ้นเสมอ ห้ามส่งเศษลัง"* · `pack_size` มาจาก **มาสเตอร์ → `(Pcs)÷(CS)` ของไฟล์เอง →
`null`** ⛔ ไม่เดา 1 (ชั้นที่สองเป็น **การวัดจากไฟล์ ไม่ใช่การเดา**: ไฟล์หารลงตัวทุกแถว) และทุกแถว
พก **`pack_size_src`** บอกที่มา (กฎข้อ 32: ชื่อช่องต้องบอกความจริงเรื่องที่มาของค่า).
📅 **กฎข้อ 22 และ 23 ที่บีดีขอจากฝั่ง Choice ใช้กับเส้นของบีดีเองด้วย**: **`from`/`to` บังคับ
ไม่มีค่าเริ่มต้น** (เพดาน 400 วัน) ไม่ส่ง ⇒ **400 พร้อมตัวอย่าง** เพราะเดาช่วงแล้วตอบ = ตัวเลขของ
ช่วงที่ไม่มีใครถาม **ซึ่งแยกไม่ออกจากคำตอบที่ถูก** · และ **สามสถานะ ห้ามยุบเป็นสอง** —
`health.missing` (บีดียังไม่ได้อัพไฟล์วันนั้น และวันพวกนี้ **ตัด `complete_through` ให้สั้นลง**) ·
`health.zero` (มีไฟล์แล้ว H&C ไม่ได้ซื้อจริง) · `rows` (มีตัวเลข) · ⚠️ `health.ok` ตอบแค่
*"ครบทุกวันไหม"* ⛔ ไม่ใช่ *"ยอดถูก"* · ⚠️ **ลิสต์วันตัดที่ 60 แต่ `days_count` จริงเสมอ**
⛔ ห้ามอ่านความยาวลิสต์เป็นจำนวน (กับดักเดียวกับ `PSI_QMAX` 300 และ `PM_SHOPMAX` 60).
📆 **`complete_through` เป็นข้อความวันที่หรือ `null` ค่าเดียว ⛔ ไม่ใช่ object** (กฎข้อ 30) และเป็น
**วันใหม่สุดที่มีเรคอร์ดจริง** ⛔ ไม่ใช่ `to` ที่ถามมา และ ⛔ ไม่ใช่วันนี้ (กฎข้อ 41) — อ่านจาก
**เดือนใหม่สุดที่มีอยู่จริงในที่เก็บ** ซึ่งอาจอยู่นอกช่วงที่ถาม · ⚠️ `meta` ตอบ `null` เสมอด้วย
**เหตุผลคนละข้อ** (`meta` ไม่อ่านฐานข้อมูล) ⛔ ห้ามยุบสองเหตุผล.
🔁 **ทับเฉพาะวันที่ไฟล์ครอบ วันอื่นคงไว้** (กฎ `parseDailyDcode`: ไฟล์ dcode กรองมาได้) ·
**อ่านก้อนเดิมของเดือนนั้นไม่ได้ ⇒ 503 และไม่เขียนทับ** (เขียนทับด้วยเดือนที่มีแต่วันใหม่จะลบวันเก่า
ทิ้ง) · อายุข้อมูลนับถอยจาก **วันที่ใหม่สุดที่เก็บไว้** ⛔ ไม่ใช่นาฬิกาวันนี้ (กฎข้อ ③ ของ
`lib/archive.js`) และ **ใบใหม่สุดไม่ลบไม่ว่ากฎจะว่าอะไร** (ข้อ ②) · ชื่อก้อนที่อ่านไม่ออก
**เก็บไว้และนับ** ⛔ ไม่ลบ (ข้อ ④).
⚠️ **ส่งไม่สำเร็จต้องรายงานในล็อกการอัพไฟล์ ⛔ ไม่เงียบแบบของเส้นสต็อก** เพราะก้อนนี้ผูกกับ
"วันไหนบ้าง": ส่งไม่สำเร็จ = วันเหล่านั้นหายจาก feed ซึ่งคู่ค้าอ่านว่า *"บีดีไม่ได้ขายวันนั้น"*
(กฎ *a failed save must never be silent*) ⇒ และ **ล้างคิวเมื่อเซิร์ฟเวอร์รับแล้วเท่านั้น** ·
เกินเพดานแถว ⇒ **ไม่ส่งและบอกให้แบ่งไฟล์** ⛔ ห้ามส่งไปครึ่ง ๆ (ลิสต์ที่ขาดอ่านว่า "ขายให้เท่านี้")
และฝั่งประตูเกินเพดาน ⇒ **413 บอกให้ย่อช่วง** ⛔ ห้ามตัดแถวทิ้งแล้วตอบ 200.
🔻 **และบั๊กที่เจอเองตอนเขียน เก็บไว้เพราะเป็นกฎ**: ตอนแรกเขียน `return` ของเส้นสต็อกไว้ใน
`ptnPublish()` ฟังก์ชันเดียวกัน ⇒ **เครื่องที่ยังไม่มีไฟล์สต็อก (หรืออัพไฟล์ยอดขายเฉย ๆ) จะไม่เคย
ส่งยอดขายเลยแบบเงียบ ๆ** ⇒ แยกเป็น `ptnStockPublish()` + `ptnSalesPublish()` · ถอดกฎออก
**17 checks พัง**.
⚠️ **สองสวิตช์ คนละเรื่อง ห้ามยุบรวม** (กฎข้อ 45 ใช้ซ้ำ): ① สวิตช์เส้นใน `FEEDS` ② **มีข้อมูล
เผยแพร่แล้วหรือยัง** — ก้อนสร้างในเบราว์เซอร์ของแอดมินตอนอัพไฟล์ยอดขาย ⇒ เปิดสวิตช์แล้วยังตอบ
**503 `not_published_yet`** ได้ ⛔ ไม่ใช่ "เส้นปิด" ⛔ ไม่ใช่ "บีดีไม่ได้ขายให้ H&C" ⇒ ประกาศไว้ที่
`FEEDS.sales.note` ให้เครื่องอ่าน · และสิ่งที่ต้องทำคือ **แอดมินอัพไฟล์ยอดขายรายวันหนึ่งครั้ง**
⛔ ไม่ใช่แก้โค้ด.
📌 **และกฎข้อ 30 ดักซ้ำในวันเดียวกัน — บันทึกไว้เพราะเป็นบทเรียน**: `FEEDS.sales.needs` เคยเขียนว่า
*"ยังไม่ได้สร้างเส้นนี้ฝั่งบีดี"* ซึ่ง **ผิดเองทันทีที่เขียนเส้นเสร็จ** และ **ด่านในชุดทดสอบคือสิ่งที่
จับได้** ⇒ ตอนนี้บังคับสองทาง: ⛔ ห้ามอ้างว่ายังไม่ได้สร้าง และต้องบอกเหตุผลจริงที่ยังปิด
⇒ **ทุกครั้งที่สถานะขยับ ต้องกวาดทุกช่องที่เป็นคำอธิบาย ไม่ใช่แค่ช่องที่เพิ่งแก้**.
📏 **วัดปลายทางถึงปลายทางกับไฟล์จริงแล้ว 12 ธ.ค. 69** (`parseDailyDcode` ในเบราว์เซอร์ →
`api/ptnpub.js` → `api/ptnsal.js` ของจริงทั้งสาย): อ่านไฟล์ **200 ms** · payload **5,153 แถว /
266 KB** (ใช้เพดาน `PTNSAL_MAX` ไป 8.6%) · 🔒 เซิร์ฟเวอร์ **เก็บ 50 แถว ตัดทิ้ง 5,103 แถวของ
ลูกค้ารายอื่น** · ก้อนที่เก็บ **3.1 KB ต่อ 5 วัน** · ประตูตอบ **200** · คำตอบ **14 KB** ·
`complete_through` ถูก · `health.ok:true` · **ไม่มีรหัสหรือชื่อร้านอยู่ในก้อนและในคำตอบเลย**
⇒ **เหลือรอสวิตช์อย่างเดียว** · ⚠️ เครื่องที่วัดมี `MASTER` ว่าง ⇒ `pack_size_src` ออกมาเป็น
`file` และ `name` เป็น `""` — **บนเว็บจริง `master` จะชนะเป็นส่วนใหญ่และชื่อจะมี** ⛔ อย่าอ่าน
ผลวัดนั้นเป็นพฤติกรรมของระบบจริง · ผลวัดทั้งหมดอยู่ใน `FIELDS-SALES.md` §11.
พิสูจน์ด้วย **`node test/partner.test.mjs`** (380 checks — §⑫ ตัวเผยแพร่ §⑬ ประตู) และ
**`node test/browser/ptnsales.test.cjs`** (43 checks, รหัส/ชื่อ/รหัสร้านสมมติทั้งหมด — รีโปเป็น
สาธารณะ). ⚠️ พิสูจน์ทุกด่านด้วยการถอดออกทีละอัน — ฝั่งเซิร์ฟเวอร์: ถอดการกรองด้วย `HC_OUTLETS`
**9 checks พัง** · ไม่มี env แล้วปล่อยผ่าน **1** · ไม่บังคับ `days` **1** · ของแถมที่ไม่มีช่อง
กลายเป็น 0 **1** · ไม่ตรวจขนาดบรรจุว่าเป็นจำนวนเต็ม **1** · ไม่สร้างเรคอร์ดของวันที่ไฟล์ครอบ **1** ·
`salesMerge` ทับทั้งเดือน **1** · ปล่อยให้ชื่อว่างลบชื่อเดิม **2** · อ่านก้อนเดิมไม่ได้แล้วยังเขียนทับ
**1** · นับอายุจากนาฬิกา **2** · ลบเดือนใหม่สุดได้ **1** · ทิ้งชื่อก้อนที่อ่านไม่ออก **1** · หมุนสำเนา
ด้วย prefix รวม **1** · ไม่ dispatch `feed:"sales"` **22** · `from`/`to` ไม่บังคับ **4** ·
ยุบ `missing` กับ `zero` **3** · `complete_through` เอาปลายช่วงมาตอบ **2** · ตัดแถวทิ้งแล้วตอบ 200
**1** · ไม่เช็กสวิตช์ `FEEDS` **1** · ยังไม่เผยแพร่แล้วตอบ 200 **2** · ไม่ส่ง `basis` **1** ·
ส่งรหัสร้านข้ามฝั่ง **2**; ฝั่งเบราว์เซอร์: บวก `(CS)` เข้ากับ `(Pcs)` **3** · บวกของแถมเข้ากับ
จำนวนขาย **3** · ตัดแถวที่ขาย 0 ทิ้ง **1** · บอกว่ารู้ของแถมตลอด **1** · ไม่ส่ง `days` **1** ·
เดาขนาดบรรจุเป็น 1 **1** · ไม่อ่านขนาดบรรจุจากไฟล์ **1** · ไม่มีคอลัมน์รหัสสินค้าแล้วเงียบ **1** ·
ถอดด่าน `cstMgr` **2** · ส่งไม่สำเร็จแล้วเงียบ **2** · ล้างคิวก่อนรู้ผล **1** · `ptnPublish` เรียกแต่
เส้นสต็อก **17** · เกินเพดานแถวแล้วยังส่ง **2**.
⚠️ **และด่านของใบคืนของอีก 21 ด่าน พิสูจน์แยกทีละอัน** — ฝั่งเซิร์ฟเวอร์: ไม่อ่านธง `ret_split`
**1** · ไม่เก็บสองช่องเลย **2** · หักเข้ายอดขาย (บั๊กเดิม) **2** · แท็บเก่าได้ 0 แทน `null` **1** ·
ไม่เก็บธงบนเรคอร์ดวัน **2** · บังคับให้แถวมี 8 ช่อง (แท็บเก่าพัง) **3** · ไม่ส่งสองช่องในแถวของ
ประตู **4** · ไม่รายงาน `returns_unsplit` **1** · สรุปรายวันไม่แยกยอดคืน **1** · สัญญา: ถอดบล็อก
`returns` **5** · `returns_note` กลับไปเคลม "นับแต่ไม่หัก" **1** · ไม่บอกวิธีแยก **1** · ไม่ห้าม
แปลงเครื่องหมาย **1** · ไม่บอกกฎของประเภทเอกสารที่ไม่รู้จัก **1** · เคลมว่า "ไม่ปัด" **1** ·
ฝั่งเบราว์เซอร์: ไม่แยกใบคืนของ **5** · ตัดแถวใบคืนของล้วนทิ้ง **3** · ไม่ส่งสองช่องท้าย **3** ·
ไม่ส่งธง `ret_split` **2** · เดาประเภทที่ไม่รู้จักว่าเป็นใบคืนของ **2** · ไม่นับ/ไม่รายงานประเภท
ที่ไม่รู้จัก **1** · ไฟล์ไม่มีช่องประเภทเอกสารแล้วเงียบ **1**.
⚠️⚠️ **สองบทเรียนจากการเขียนชุดทดสอบรอบนี้ ซึ่งเป็นกฎเดิมของโปรเจกต์ทั้งคู่**: ① **fixture ของ
`salesOldMonths` ต้องไม่ใช้เดือนปัจจุบัน** — ถ้าใช้ กฎ "นับถอยจากเดือนใหม่สุดที่มีอยู่" กับ
"นับถอยจากนาฬิกา" จะให้คำตอบเดียวกัน แล้วด่านจะผ่านทั้งสองแบบโดยไม่ได้ตรวจอะไร (บทเรียน `spord`:
ชุดทดสอบที่ผูกกับนาฬิกาคือชุดทดสอบที่พิสูจน์อะไรไม่ได้) · ② **ด่านที่ถอดออกต้อง *รายงาน* ไม่ใช่ทำให้
ชุดทดสอบตายกลางทาง** — รอบแรกถอด dispatch ออกแล้วเทสอ่าน `bodies[0].days` ของ `undefined` จึง throw
และด่านที่เหลือดูเหมือน "ไม่มีใครตรวจ" (บทเรียน `borrow`/`butgt`) ⇒ ใส่ก้อนเปล่าแทนเมื่อหาย
แล้วจำนวนที่พังจึงขึ้นจาก crash เป็น **22**.
⚠️ **`salesOldMonths`'s `x !== newest` ด่านนี้ขับได้ด้วยค่า `keep` ที่เพี้ยนเท่านั้น** (จุดตัดคิดจาก
เดือนใหม่สุด จึงไม่เคยเลยเดือนนั้นเมื่อ `keep ≥ 1`) ⇒ ชุดทดสอบเรียก `salesOldMonths(names, 0)`
เพื่อขับกิ่งนั้นจริง ⛔ ห้ามถอดออกเพราะคิดว่า "ไม่มีทางเกิด".

### 📦 ขั้น ③ ของบีดี — feed `stock` **ของบีดี** · **เปิดแล้ว 12 ธ.ค. 69**
เจ้าของสั่ง: **"เริ่มขั้น stock ของบีดีได้เลย"** · ชื่อช่องและผลวัดทุกตัวอยู่ใน
**`tools/partner-choice/FIELDS-STOCK.md`** — อ่านไฟล์นั้นก่อนแตะอะไรก็ตามใน feed นี้.
🔓 **`FEEDS.stock.open` = `true`** ตั้งแต่ Choice เคาะชื่อช่องแล้ว (รอบที่ 7 — ดูหัวข้อ 📬 ถัดลงไป)
· เส้นที่ยังไม่เปิดตอบ **503 พร้อมเหตุผล** ⛔ ไม่ใช่ 200 พร้อม `rows` ว่าง, และ ⚠️ **หลังเปิดแล้ว
⛔ ห้ามเปลี่ยนชื่อช่องหรือความหมายอีก** (สัญญา `/v1/`: เพิ่มได้ · ลบหรือเปลี่ยนความหมายไม่ได้).
⚠️ **ชื่อ `stock` มีทั้งสองฝั่ง คนละความหมาย** (กฎข้อ 16): นี่คือ **สต็อกในคลังของบีดี** ⛔ ไม่ใช่
สต็อกในร้าน Choice จาก Zort — ทุกคำอธิบายใน `FEEDS` จึงเขียนคำว่า "ของบีดี" กำกับไว้.
📏 **วัดก่อนเขียนทุกตัวเลข** (จากไฟล์สต็อก · มาสเตอร์ · ใบสั่งซื้อจริง): ขอบเขต = **สต็อก ∪ รหัสใน
ใบสั่งซื้อรอบนี้ = 2,141 รหัส** (มาสเตอร์ 33,814 คือของทั้งประเทศ — `Active` ≠ บีดีขาย) ·
**644 KB ดิบ / 48 KB gzip = 1% ของเพดาน request** ⇒ ⛔ **ไม่ต้องแบ่งหน้า และไม่ต้องแยก blob ต่อเดือน**
แบบ `ORDTRK`/`ALLOC` · **ไม่รู้ขนาดบรรจุ 107 จาก 2,141 (5.0%)** ⇒ จำนวนเป็น `null` + เหตุผล
⛔ ไม่เดา 1 · สามสถานะของ "ไม่มีจำนวน" แยกกันจริง: **มีของ 1,270 · มีแถวแต่ 0 จริง 98 · ไม่มีแถวเลย
666** ⇒ **`0` ≠ `null`** · และ **`bd_can_restock:null` เป็นก้อนใหญ่สุด 899 แถว** (มีของในคลัง แต่ใบสั่งซื้อ
รอบนี้ไม่ได้ลิสต์รหัสนั้น) ⇒ ส่ง `false` จะอ่านว่า "ใบสั่งซื้อปฏิเสธรหัสนี้" ซึ่งไม่จริง.
🔌 **สามไฟล์ แต่ละไฟล์มีเหตุผลของตัวเอง ⛔ อย่ายุบรวม**:
**① `dashboard_template.html` → `ptnStockRows`/`ptnPublish`** สร้าง payload **ในเบราว์เซอร์ของแอดมิน**
ด้วย `stkIdx`/`stkPs`/`stkParse`/`poWhy` — ฟังก์ชันเดียวกับหน้าสต็อก ⇒ เขียนสูตรซ้ำฝั่งเซิร์ฟเวอร์คือ
**สองรูลบุ๊ก** แล้ววันหนึ่งหน้าสต็อกกับ feed จะบอกเลขไม่ตรงกันเงียบ ๆ · เรียกจาก **`upDone()` ต่อท้าย
`syncToServer()`** แบบ `bdHealGo` (fire-and-forget, ห้ามทำให้การอัพไฟล์ล้ม);
**② `api/ptnpub.js`** แอดมิน (role `manager`, ไม่ใช่ `bdOwner` — การอัพสต็อกเป็นงานประจำของแอดมิน)
ประกอบ record ใหม่ **ทีละ field จาก allow-list** แบบ `api/promo.js`/`api/dtd.js` แล้วเขียนลง
**blob ของตัวเอง `FORPTN_PREFIX`** · **ว่าง = 409 ไม่เขียนทับของดี** (กฎ `api/save.js` ปฏิเสธ save เปล่า)
· เซิร์ฟเวอร์ **บังคับ** ว่าขนาดบรรจุ `null` ⇒ จำนวนต้องเป็น `null` ด้วย ไคลเอนต์เพี้ยนส่ง 0 มาแทนไม่ได้;
**③ `api/ptnstock.js`** ประตูของคู่ค้า — **GET เท่านั้น · ลิสต์ `FORPTN_PREFIX` เส้นเดียว**.
🔑 **เหตุผลที่แยกเป็นไฟล์ที่สาม ไม่ใช่ใส่ใน `api/partner.js`**: กฎข้อ ① ของไฟล์นั้นคือ **ห้าม import
`@vercel/blob` หรือ `lib/snapshot.js` เลย** และ §③ ของชุดทดสอบ **อ่านซอร์สเพื่อยืนยัน** ⇒ เอาการอ่าน
blob ไปใส่ที่นั่นเท่ากับปลดกฎทั้งข้อ · ไฟล์ใหม่นี้จึงเป็นไฟล์เดียวในเส้นทางคู่ค้าที่อ่าน blob ได้ และมัน
อ่าน **แค่ prefix ของตัวเอง** แบบเดียวกับที่ `api/pricelist.js` ลิสต์ `PRICEHS_PREFIX` เส้นเดียว
⇒ **เอื้อมไม่ถึง ไม่ใช่การกรอง**: ถึงโค้ดเส้นคู่ค้าจะพลาด มันก็เห็นได้แค่สต็อก ⛔ **ยังไม่แตะ
`bd-data-*` เลย แม้แค่อ่าน** · การตรวจ token/วิธี/เวอร์ชันสัญญา **import มาจาก `api/partner.js`**
⛔ ห้ามเขียนซ้ำ (สองประตูที่ตรวจ token คนละชุดจะเพี้ยนจากกันวันหนึ่ง).
⛔⛔ **prefix ต้องเป็น `bd-forptn-` ⛔ ห้าม `bd-ptnout-`** — อันหลังขึ้นต้นด้วย `bd-ptn-` ที่จองไว้ให้
**cache ขาเข้า** ⇒ การลิสต์จะกวาดก้อนขาออกมาด้วย (**กับดักเดียวกับ `LEADIMG_PREFIX`**).
⚠️ `vercel.json` ต้องมี `/api/partner/v1/stock` → `/api/ptnstock` **ก่อน** กฎรวม `/api/partner/v1/:r`
(match ตัวแรกชนะ) และ `api/partner.js` ตอบ **`wrong_path` 404 พร้อมบอก path** เมื่อมีใครเรียก
`?r=stock` ตรง ๆ ⛔ ไม่ใช่ "ยังไม่เปิด" ซึ่งจะเป็นคำตอบที่ผิดทันทีที่เส้นนั้นเปิดแล้ว · `meta` ประกาศ
`path` ของทุกเส้น ⇒ คู่ค้าไม่ต้องเดา URL.
⚠️ **`qty:null` อย่างเดียวตอบคำถามเขาไม่ได้** จึงส่ง **`in_warehouse` + `bd_can_restock` +
`bd_can_restock_reason` แยกช่องกัน** · คำศัพท์ของ `bd_can_restock_reason` **แปลจาก `poWhy` ของบีดีเอง**
(เทา=`out_of_stock_this_round` · ฟ้า=`not_open_this_round` · ชมพู=`discontinued`) และ ⛔ **ค่าที่ยัง
ไม่รู้จักส่งดิบพร้อมนับจำนวน ไม่ยัดเข้าค่าที่ใกล้เคียงที่สุด** (กฎ `poClosedKind`) · ⛔ **`not_in_order_round`
(ใบมีอยู่แต่ไม่มีรหัสนี้) กับ `no_order_round_uploaded` (ยังไม่เคยอัพใบเลย) ห้ามยุบเป็นค่าเดียว**.
⚠️ **ทุกแถวพก `as_of_order_round`** เพราะวัดแล้วว่า **รหัสเก่ากับรหัสใหม่เป็น `Active` พร้อมกันได้**
⇒ "รหัสปัจจุบันคืออะไร" ตอบไม่ได้ถ้าไม่มีวันที่ · และมัน **คนละวันกับ `complete_through`**
(วันของไฟล์สต็อก) ซึ่งอ่านจาก **`STOCKD.date`** ⛔ ไม่ใช่ `STOCKD.day`/`.d` (เขียนผิดชื่อจะได้ `null`
เงียบ ๆ แล้วคู่ค้าอ่านว่า "ไม่รู้ว่าข้อมูลถึงวันไหน") · รอบใบสั่งซื้ออยู่ที่ระดับบนในช่อง
**`order_round_date`** ด้วย ⛔ ไม่ใช่ใน `complete_through` (กฎข้อ 30 — ดูหัวข้อ 📬 รอบที่ 7).
🔢 **เครื่องหมายลบใน `stkParse` คลุมทั้งลังและชิ้น** — `- 46/12` ลังละ 12 ⇒ **−564 ชิ้น ไม่ใช่ −540**
(หน้าสต็อกใช้กฎนี้อยู่แล้ว feed ต้องตอบเลขเดียวกัน) และ ⛔ **ห้าม clamp ยอดติดลบเป็น 0** ทั้งที่
เบราว์เซอร์และที่เซิร์ฟเวอร์ (กฎที่ฝั่ง Choice ขอมาเอง ใช้สองทิศ).
พิสูจน์ด้วย **`node test/partner.test.mjs`** (380 checks — §⑩ ประตูคู่ค้า §⑪ ตัวเผยแพร่) และ
**`node test/browser/ptnstock.test.cjs`** (39 checks, รหัส/ชื่อสมมติทั้งหมด — รีโปเป็นสาธารณะ).
⚠️ พิสูจน์แล้วด้วยการถอดกฎออกทีละอัน — ฝั่งเซิร์ฟเวอร์: ด่าน "ยังไม่เผยแพร่" **1 check พัง** ·
"ก้อนว่าง" **1** · `pickRow` allow-list **2** · สวิตช์ `FEEDS` **1** · 501 ตอนไม่ตั้ง token **1** ·
`no-store` **1** · GET เท่านั้น **1** · ขนาดบรรจุ `null` ⇒ จำนวน `null` **2** · clamp ติดลบ **1** ·
`bd_can_restock` สามสถานะ **1** · ว่าง ⇒ 409 **2** · ด่าน role **2** · การหมุนสำเนา **1** · นับเหตุผล
ที่ไม่รู้จัก **1** · ยุบ `REASONS` **1** · ตัดแถวไม่มีรหัส **2** · `wrong_path` **2** · `path` ใน
`meta` **2** · ลำดับ rewrite **1**; ฝั่งเบราว์เซอร์: รวมรหัสที่ไม่มีของ **3** · คลังขายเท่านั้น **4** ·
เดาขนาดบรรจุเป็น 1 **1** · clamp ติดลบ **1** · `not_in_order_round` ⇒ `false` **1** · ยุบสองเหตุผล
**2** · ส่งค่าที่ไม่รู้จักดิบ **1** · ด่าน `cstMgr` **2** · ไม่มีสต็อก = ไม่ส่ง **1** · `STOCKD.date`
**1** · `as_of_order_round` **1**.
⚠️ และด่านของรอบที่ 7 (เปลี่ยนชื่อช่อง + ซอง `complete_through`) พิสูจน์ด้วยการถอดออกทีละอัน:
**การรับชื่อช่องเก่า** (`stockField`) **2 checks พัง** · `complete_through` กลับเป็น object **2** ·
ถอด `order_round_date` **1** · ถอดการบังคับผลบวกที่เซิร์ฟเวอร์ **2** · ถอด `unit_rules.buy_now_rule` **1** ·
ถอด `unit_rules.sum_rule` **1** · ถอด `scope`/`scope_note` **1** · และ **เทมเพลตกลับไปส่งชื่อเก่า 13**.
⚠️⚠️ **ด่าน `cur.fail` กับ try/catch รอบนอกใน `api/ptnstock.js` กันกันเอง** — ถอดอันใดอันหนึ่ง
เส้นนี้ยังตอบ 503 เหมือนเดิม (ชุดทดสอบยังผ่าน) **ถอดทั้งคู่แล้วอ่าน `d.rows` ของ undefined**
⇒ ⛔ ห้ามถอดอันไหนโดยคิดว่า "อีกอันก็มีอยู่" (กับดักเดียวกับ `tokenOk` ที่เช็กความยาวคู่กับ try/catch)
· §⑩ ครอบ `try` ไว้จึง **รายงาน** ไม่ใช่ตายกลางทางแล้วทำให้ด่านที่เหลือดูเหมือนไม่มีใครตรวจ
(บทเรียน `borrow`/`butgt`).

## Accounts
`lib/accounts.js` is the only real account list (passwords never reach the browser; any one can be
overridden with `PASS_<USER>`). It holds `manager`, the 12 sales lines, **`admin1`…`admin4`**, and —
since 18 Nov 26 — **`wh1`…`wh4` (ทีมคลัง, role `wh`)** and **`ds1`…`ds4` (ทีมสายส่ง, role `ds`)**,
and — since 24 Nov 26 — **`sup` (หัวหน้าเซลล์, role `sup`, one account: the owner said *"เพิ่ม sup
แอคเค้าเดียวพอ"*)**, same `bd@<user>` scheme. Those three roles are **neither `manager` nor `sales`**: they cannot save
state at all (`api/save.js` takes only `manager`); `wh`/`ds` can only tick their own step of a
special order through `api/spord.js`, and `sup` can only write one promotion at a time through
**`api/promo.js`** (plus a slide through `api/promoimg.js`). `tabOk` therefore **denies a team role
every tab that does not name it** — the old rule let any ungated tab through, which would have shown
the warehouse the whole site — so a tab a team role must see needs an explicit `role:[…]` array, as
the two promotion tabs now carry — and as **📦 สต็อคปัจจุบัน** does since 22 Dec 26, when the owner
opened BD's own stock to the supervisor (*"ปรับให้เวปซุปสามารถเข้าไปดูสต็อคของบีดีได้หน่อยสิ"*);
⛔ 📊 รายงานสต็อค (cost data) and 🧊 สต็อคกลาง were **not** opened. Each lands on its own page at login, not `sales` (`TEAM_HOME`:
`wh`/`ds` → `spord`, `sup` → `promo`). 26 accounts in all
(`bd@admin1`…`bd@admin4` — the owner set the scheme himself and asked for it to run 1-4 in step, so
**keep adding them as `admin<N>`/`bd@admin<N>`**, never a one-off name; the same goes for
`wh<N>`/`ds<N>`). admin 1 keys the bill-cut
and admin 2 keys where the bills went; 3 and 4 were added on 6 Nov 26 with no job named yet, so
their display names are deliberately plain.
All four are **role `manager`**, which is what they had before as shared users of the `manager`
login; the gain is that every record now says **who keyed it** (`by`/`byName`). The client-side
`ACCOUNTS` block in the template is only for the standalone build, and `build.cjs` replaces it by
matching that exact text — change one and you must change **all three** (`lib/accounts.js`, the
template block, `build.cjs`) or the build fails with `ANCHOR NOT FOUND`.
Prove logins with **`node test/auth-renew.test.mjs`** (74 checks — all four admins, all eight
team accounts and the supervisor log in, a wrong password is still refused, the 12 sales lines stay role `sales`, the
team accounts carry no `code` so they cannot key an order for a rep, role `manager` stays at
exactly 5 accounts, and no password is in `public/index.html`).

## Secrets
`BLOB_READ_WRITE_TOKEN` and the auth signing secret live only in **Vercel env vars** — never in
code, never printed.

## Layout
- `dashboard_template.html` — the entire UI + all Excel parsers (`parseDaily`, `parseMonthly`,
  `parseKPI`, `parseOrderForm`, `parseDrop`, `parseStock`, `parseISL`, `parseMaster`, `parseStore`,
  `parseAnalytics`) and renderers (`render`, `renderOrder`, `renderStock`, analytics, etc.).
  The **📈 DCI Score** tab (`parseDCI`/`dciExtract`/`renderDCI`) scores the depot against
  Unilever's DCI sheet. Everyone sees it; only the manager can upload. Its rules are in
  `HANDOFF.md` §5 — read them before touching it.
  The **🗺 PJP** tab group (`renderPjp`/`parseOutlet`/`parsePJP`) is the sales team's daily visit
  plan: for each day it lists the shops that rep must call on, in the file's visit order, and
  against each one what needs doing there — sales down / not buying, Perfect Store not passed
  (with Unilever's own Call to action), eB2B not opened — pulled from `STORE`, `PSTORE` and
  `EB2B`, which all key on the same 7-digit outlet code. A rep records a visit through
  **`api/pjpvisit.js`**, which writes exactly one `PJP.done["outlet|date"]` and only for a shop on
  that rep's own route that day. Two files are uploaded monthly (Master Outlet + the PJP plan) and
  the hard-won facts about them — the file holds **12 working days, not a month**, the second
  fortnight is generated by **+14 days**, the `วันที่กำหนด` column is unusable, outlet codes repeat
  in Master, and `2096DT` is 100 virtual shops — are in `HANDOFF.md` §5.
  Ticking "visited" confused the team and told nobody anything, so the one button on each card is
  **📌 บันทึกงานค้าง** (`pjNoteOpen`): what is outstanding at that shop, optional `PJ_FLAG`
  categories, and a 🔔 checkbox asking for a second reminder at the shop's next planned visit.
  It all lives on the SAME record (`PJP.done[k]`: `.tx` `.f` `.nx`, and `.cl` for cleared) — never
  a new section, because `newestByAt` already protects that map. **A note alone is outstanding
  work**: requiring a flag was a bug that silently dropped notes from the calendar. What is still
  open is **last round wins** (`pjFollow`, the Drop-ค้าง rule), never a sum of every round;
  clearing writes a NEW dated record with `cl:1` rather than editing an old one, so the history
  survives; and `pjNoteIdx` must index EVERY dated record, not just ones with a note, or a clear
  cannot beat what came before it. `pjTasks(code,ymd)` still takes the date for the other badges.
  Each shop card is **two boxes, never one list of mixed chips**: 📊 ยอดขาย then 🎯 KPI.
  The sales line is **this month to date vs last month** (`pjSalesNow`/`pjSalesHtml`) and reads
  three sources in order of trust — the monthly by-store file, วิเคราะห์เชิงลึก, then
  **`STOREDAILY`** (`pjDailyIdx`), which is the only one that has the *current* month, because the
  monthly files arrive once a month. When the figure comes from daily bills it counts **to the last
  uploaded day, not to today**, and says so, or a few un-uploaded days make the pace look terrible.
  Distinguish all three of `ไม่มีข้อมูล` / `ยังไม่เปิดบิล` (a real 0) / a figure: a month that IS in
  the file with no row for that shop is a real 0. This is a different question from the 🔻ยอดตก /
  🛑ไม่ซื้อ chips, which must keep comparing **completed** months through `pjSales`, or every shop
  reads "ยอดตก" on the 1st — so **every chip carries its month name**, since the two comparisons can
  point opposite ways on the same card. The KPI box shows **what the shop has already passed**, not
  only what is outstanding (`pjKpi`, `ok: true/false/null`): `null` means no data and must never be
  counted or shown as a failure — with the eB2B contest file finished, an empty `EB2B` used to brand
  every eRTM shop "ยังไม่เปิด" (`pjEbHave` now guards it). Unilever's call to action stays **visible
  on the card**, never behind the expander. The expand state lives on the non-synced `PJ.kpi`.
  The month calendar is clickable like the planner's:
  **`PJ.ym` (month shown) is separate from `PJ.d` (day selected)**, every cell opens its shop list
  inline — including days with no plan, which `renderPjp` used to snap back — and in a calendar view
  ◀ ▶ step the month while the day view still hops to the next **planned** day. Prove it with
  **`node test/browser/pjpcal.test.cjs`** (58 checks, self-contained).
  An open item shows in the planner as 🏪 งานร้านค้า (`plShopOcc`) **on the day it was recorded**,
  plus the next visit round when 🔔 was ticked — derived at render time, never stored as
  `PLAN.items`. `api/pjpvisit.js` checks the shop is on that rep's route **anywhere** in the
  stored plan, not on that exact date: work is logged and cleared on whatever day it happens. Google Maps is optional:
  with no key the shop cards still have 🧭 navigate buttons; when there is a key the map element
  is static, its markers are reused and `fitBounds` only runs when the set of shops changes,
  because Google bills per Map creation.
  Unilever's own Call to action is shown through **`psCtaText`**, which rewrites `Drive AO & SO`
  (Assisted / Self Ordering) as `Drive B2B`, the words the reps use. It rewrites **on display
  only** — the stored `PSF.cta` keeps Unilever's wording. Note the three pillars are
  A = Availability, V = Visibility and **D = Digital** (the column header starts `digit`), not
  Display. Prove all of it with
  **`node test/browser/pjp.test.cjs`** (118 checks on the owner's real October files).
  **⭐ Perfect Store now reads the RAW weekly file Unilever sends — no hand-editing** (`parsePS`/
  `psHdrScan`/`psIsHdr`/`PS_DT`, owner 19 Dec 26: *"ทุกครั้งผมต้องทำไฟล์เองโดยการเข้าไปที่หน้า
  outlet detail กดเลขศูนย์ 2096 นั่นคือศูนย์บีดี แล้วกอปข้อมูลดิบไปวางบนชีทใหม่ แล้วลบชีทอื่นออก
  ทั้งหมด ไฟล์ถึงจะอ่านข้อมูล perfect store ได้ ช่วยปรับให้อ่านจากไฟล์นี้ได้เลย ไม่ต้องให้ผมแก้เองแล้ว"*).
  📏 Measured on his real `Perfect_Store_Weekly_Report_for_ASM_Dec-2026_as_of_15.12.2026_SENT_
  VERSION.xlsb` (11.99 MB · 8 sheets) **and on the previously shipped reader**, before anything was
  written — and the measurement killed two of the three hypotheses:
  **① the real blocker is the file picker** — `#filePS` and `#fileAll` accepted only `.xlsx,.xls`,
  so a `.xlsb` **could not be selected at all**; and **② the raw `Outlet Detailed` sheet is the
  whole country** — 158,806 rows across 48 depots, of which BD (`DT Code` 2096) is **2,333 = 1.5%**.
  Measured against the old reader, it did not throw: it **stored 142,334 rows = 12.4 MB into
  `PSTORE.rounds`**, which is in the synced payload (`syncBig("ps")`) and so would hit the 4.5 MB
  request cap — that is the real reason he had to filter by hand.
  🔻 **Two hypotheses I wrote down first and then disproved — kept because fixing the wrong thing
  costs more than not fixing**: *"the sheet `Sale Route View (%NUM)` has no object (`wb.Sheets[name]`
  is undefined) so the reader dies"* — **false**, `XLSX.utils.sheet_to_json(undefined)` returns `[]`
  in 0.18.5, so nothing ever threw (a `filter()` added to `upPeek` for it was **removed again** when
  reverting it changed nothing — dead code that looks like a guard is worse than no guard; the
  `if(!ws0)` in `parsePS` stays only because it feeds the log the skipped sheet's name); and
  *"`upSniff` routes it to the KPI reader"* — **false**, `upSniff` collects every hit and lets the
  filename break the tie, measured `{k:"ps", how:"หัวตาราง + ชื่อไฟล์"}`. The real fragility there is
  that **renaming the file makes it ambiguous**, so the `kpi` rule (which matched any sheet whose
  name contains "route", and this workbook has `Sale Route View (%NUM)`) now also requires the header
  `parseKPI` actually needs, read from **`KPI_COLSPEC` itself**, never retyped.
  Rules: the sheet is chosen by **header test first, then preferring a sheet named `Outlet Detailed`**
  among the candidates; the header is searched in the first **`PS_HDRROWS` (20)** rows, not 6,
  because the real table starts at **row 13** (its `!ref` starts at A13 so `sheet_to_json` returns it
  first, but a file pasted over a blank sheet does not — the fixture is that case); **a file with no
  `DT Code` column is not filtered at all**, so the hand-made files he already uploaded read exactly
  as before; **"the file is fine but holds no BD rows" and "this is not a Perfect Store file" are two
  different messages** (the `sawHdr` rule), the first naming the depots the file does carry; the round
  date falls back **filename → the file's own `as of dd.mm.yyyy` → today**, and the log says which it
  used (ไม่รู้ ≠ วันนี้); `BM` is read from the month in the filename (`Dec-2026` → 12 — measured
  against the BUM round pairing, and ⚠️ **never use `\b` before the month name**, `_` is a word
  character and the real filename is `…for_ASM_Dec-2026…`, which the test caught); and the upload log
  **names the sheet, the filter and everything skipped** — a silent filter is one nobody can catch.
  ⚠️ **Never `sheet_to_json` a whole sheet just to find the header** — `psHdrScan` clips the range
  first, and the data loop walks **cell by cell** over the columns it needs rather than materialising
  158,806 × 26 slots a second time. (Measured and rejected: `dense` is not supported in 0.18.5, and
  `cellText:false` saves nothing on this file — do not add options that do not help.)
  ⏱ Measured end to end in a real browser after the fix: **8.3–9.1 s, heap peaking ~750 MB**, storing
  **198 KB**, `รอบ 15 ธ.ค. 2569 · BM12 · 2,333 ร้าน · ผ่าน 282 (12.1%)` with all 11 BD routes and no
  other depot's shop. That peak is why the upload label says **อัพจากคอมพิวเตอร์** — not a phone.
  Prove it with **`node test/browser/ps.test.cjs`** (32 checks, self-contained with made-up shop
  codes; 37 with the real file via `PS_FILE=/path/Perfect_Store_Weekly_Report_....xlsb`, which holds
  customer shop names and never enters the repo) plus the two `ps` cases in `upall.test.cjs` (59).
  ⚠️ Verified by reverting each of the 12 guards: the widened header scan fails 17 checks, the depot
  filter 9, the log line 7, the "no BD rows" message 2, the `as of` fallback 2, the tightened `kpi`
  rule 2 (+1 in `upall`), and the skipped-sheet report, the `Outlet Detailed` preference, the BM rule
  and each of the two `accept` attributes 1 each; the `PS_MAXROWS` net 3.
  ⚠️ `upall.test.cjs`'s KPI fixture was `[['Route','Orders']]` — **not one of the columns `parseKPI`
  reads** — so it proved nothing once the rule tested real headers; it now carries `KPI_COLSPEC`'s own.
  **🛟 …and it happened for real the same day, which is why `PS_MAXROWS` exists** (owner 19 Dec 26
  with three screenshots: the Perfect Store chart drawn over **other depots' routes**
  — `CT_HPC_201`, `CT_UDT_227`, `KA_UPP_441`, `RK_HPC_229` — the `.xlsb` **greyed out in the file
  picker**, and the save warning *"ข้อมูลเริ่มใหญ่ 2.87 MB จากที่รับได้ 4.29 MB — ส่วนที่ใหญ่สุด:
  **PSTORE 9.84 MB**"*). 📏 The chart is the proof and it is measurable: the raw file holds
  **287 routes across 48 depots** while BD has **11**, and none of the labels on his screen is one
  of BD's — so the round stored in the system is the whole country, i.e. it was read by **the old
  reader in a tab loaded before the deploy** (a greyed-out `.xlsb` is exactly what the old `accept`
  does). ⇒ The cure is **refresh, press 🗑 ลบรอบนี้ on the Perfect Store page, upload the `.xlsb`
  again** — `psDeleteRound` writes a `PSTORE.del` tombstone, so the 9.84 MB really leaves the server
  (`mergeState` applies `PSTORE.del` after the union, so a stale tab cannot bring the round back).
  ⚠️ **A stale tab is the one case no code in the page can catch**, so `PS_MAXROWS` (20,000) is a net
  for everything after the refresh, not a fix for this: BD is ~2,333 shops and the country is
  142,334, the band between is empty, and a file over the cap is **refused with the reason and told
  to refresh** — never stored, never truncated. ⚠️ It also catches the case the filter cannot: a
  future file that drops the `DT Code` column, where `parsePS` legitimately stops filtering.
  📏 And converting the `.xlsb` to `.xlsx` by hand is not a workaround — measured, the same sheet
  written as `.xlsx` is **221 MB** against the `.xlsb`'s 12 MB, and saving as `.xls` would silently
  cut the sheet at **65,535 rows**. Upload the `.xlsb` as it arrives.
  The **🎯 eB2B & Self Ordering** tab keys each round by the **"as of" date in the FILENAME**
  (`kpiKeyOf`/`kpiAsOf`), not by month — the file is uploaded weekly, so month keys made the
  second upload of a month erase the first. The filename wins over the sheet header, which once
  read `as of W4 Sep'26` as the 4th. `end of Sep` in a filename means the month-closing round.
  Old `YYYY-MM` keys must keep working; `KPI.meta` and the `KPI.del` tombstones must survive
  `mergeState`. **Column positions come from the header text (`kpiCols`), never from fixed
  indices** — a hard-coded `r[16]` read the `%Ghost` column instead of the Ghost COUNT for two
  months and showed 0.14% where the file said 11.25%, so every line passed. A header it cannot
  find throws and stores nothing, and the computed `ghost/orders` is cross-checked against the
  file's own `%Ghost` column on every upload. The ceiling is **`KPI_GHOST_MAX` = 10%**, which is
  what the file itself states twice; it was 15% with no source. Rounds already stored with the
  fraction are repaired **at read time** in `kpiRows` (`kpiGhost`) and never overwritten. Prove it
  with **`node test/browser/kpi.test.cjs`** (21 checks, self-contained). Rules: `HANDOFF.md` §5.
  The **🗓 ปฏิทินงาน** tab (`renderPlan`/`plOccur`) is the shared company planner — everyone
  sees the same calendar, the manager may edit any task, a salesperson may add tasks and
  edit/delete only their own (`by` is set from the token, never the payload). Repeating tasks
  are expanded at render time, never stored as copies; `PLAN.done` is keyed per occurrence
  date. It also shows **🏪 งานร้านค้า** — the open follow-ups from the PJP visit notes,
  likewise derived at render time and never written to `PLAN.items`, so clearing one at the shop
  clears it here. `PL.scope` filters all / shop work / depot work — three buttons for everyone —
  and the manager gets a line picker (`PL.pjLine`) that narrows **both** shop work and the depot
  tasks tagged for that line. A third view, **🔔 แจ้งเตือน** (`plNotiHtml`/`plNotiRows`), is the
  notification feed everybody reads: overdue, today, tomorrow and the day after, covering depot
  tasks and the reps' shop work alike, with holidays listed separately as information. The red
  badge on the tab is that same count, so the number and the feed can never disagree.
  **A 🌴 holiday is not work** (`plIsWork`): nobody completes a day off, so `cat==="holiday"` is
  excluded from overdue, from the today / next-7-days cards and from the tab's red badge, and its
  row shows the icon instead of a tick. It must still be listed and drawn on the calendar, so
  never filter it out in `plOcc`. Prove it, and the notification feed, with
  **`node test/browser/plan.test.cjs`** (107 checks).
  Rules: `HANDOFF.md` §5.
  Every product list under **การสั่งของ** is sorted into **the order the owner reads the paper
  form** — down the left column block, then the next block to the right (`poSeqSort`). That
  order is captured from the uploaded order form itself and kept in `POSTATUS.data[d].all`
  behind an `allSeq` flag; a day without the flag holds the old code-sorted list and must never
  be used for sorting. The same lists are banded by category (`grpByCat`), and the **order of the
  bands comes from the form too** (`poSeqCats` — first appearance of each category in `all`), never
  from the hard-coded `ORDER_CATS`, which is only the fallback before the first upload; `อื่นๆ`
  always sinks to the bottom. The product-status tables (`psTable`, `psShowDiff`) pass
  `alwaysBand:true`, because those lists are pre-filtered and a round with one category would
  otherwise read as a flat list. Rules: `HANDOFF.md` §5.
  **One exception, at the owner's direct request (16 Oct 26):** the 🎁 โปรโมชั่นแถมในบิล list
  under วิเคราะห์การสั่งของ is banded by **free-goods ratio** (`psPromoGroups` — 6F1, 7F1, …,
  best deal first, each band summarising ลงตัว / เหลือเศษ / ยังไม่สั่ง), and sorted inside a band
  by brand then pack size, because what the owner decides there is "how many to order so it
  divides evenly", not "where is this on the paper form". The brand key is taken from the FIRST
  THAI WORD of the order-form name (`psBrandKey`) and never from `STOREPROD` or the price file —
  mixing sources splits one brand across two places in the list. Every other section keeps
  `grpByCat` + `poSeqSort`. Prove it with **`node test/browser/psbill.test.cjs`** (25 checks).
  The **📅 รายการสั่งก่อนหมดโปร** sub-tab (`renderPromoEnd`/`peDiff`/`poPromo`) answers the thing
  the owner called *"เรื่องใหญ่ของทุกเดือนเลย ศูนย์จะต้องมานั่งเช็คเอาเอง"* (25 Nov 26): Unilever
  cuts the promo round **on the 25th**, so some products lose their promo and others gain one, and
  the depot has to stock up on **21–24** before the cut. The promo terms are written **inside the
  two product-name cells of the order form**, mixed in with the name — there is no separate column
  (`cc+8`/`cc+9` looked like one but is the NEXT block's name cells, since blocks are 11 columns
  apart). `poPromo` reads that text into the owner's two categories plus FTR, each pattern taken
  from his real 24 and 25 Nov forms:
  **🟡 On Invoice** — `On-inv 6F1` (free goods) and `On-inv W% 152.64` (baht off per case);
  **💸 Off Invoice** — `F/O 45B.`, `Rebate`, `BBF 12F1`, `F/P`; **⚡ FTR** = fighting rate.
  **The yellow band on the name cell is exactly the On-invoice FREE-GOODS case** — measured on the
  25 Nov form: 34 banded codes, all 34 carry `On-inv <n>F<m>`, none missed. Measured 24 → 25 Nov:
  On-inv free goods 51→36, On-inv W% 458→436, Off-invoice 529→463, FTR 176→112, and
  **113 codes lost every promo, 31 gained one, 91 changed terms**.
  Some rows state their own window — `(25ตค-24พย)` — which is **how the depot can know before the
  25th**: `pmWinEnd` turns it into a date (49 rows on the 24th, 33 on the 25th, so it covers only
  part of the list, and a month it cannot read returns **null**, never today).
  **POSTATUS stores the RAW promo text** (`items[code].pm`), only for codes that actually have a
  promo, and the parsing happens at read time — so improving `poPromo` later re-reads old rounds
  correctly without re-uploading, the same rule as `poClosedKind`. Measured on the real forms:
  ~850 codes and ~60 KB per round. The page is **strictly read-only** over POSTATUS/ORDERS/STOCKD
  with its state on the non-synced `PE`.
  **A round uploaded before the promo reader existed holds no `pm` at all, and the page must SAY
  SO** (`peHasPm`) — the owner opened it the day it shipped, saw `0 · 0 · 0 · 0`, and asked
  *"ไฟล์อยู่นี้ ว่าแต่ทำไมในเวปไม่ขึ้นเลย"*. Re-reading at read time cannot help here: the text was
  never stored, so the only fix is re-uploading that day's blank form once. The banner names the
  rounds affected and says the data is not lost. **A silent 0 on this page always means that**, so
  never render one.
  **Reading the order form answers the question too late** (owner, 25 Nov 26: *"ให้ใช้ข้อมูลจาก
  ไฟล์ bum ในการดู ว่าตัวไหนที่จะหมดโปร เพราะเดือนหน้า 25 ธันวา … ผมก็จะไม่รู้เลย … จนกว่าจะได้รับ
  ใบสั่งซื้อ นั่นหมายความว่าผมก็สั่งในวันที่ 24 ไม่ทันแล้ว"*). So the page's **primary** view is
  **📕 เช็คจากไฟล์ BUM** (`peBumPair`/`peBumOf`/`peBumDiff`/`peBumHtml`), and for a manager holding a
  BUM file it is what the page **opens on** (`peSec()`; `PE.only` starts `""` = not chosen yet).
  The BUM file **already carries two rounds in one file** and `parseBUM` has always stored both —
  `tpr`/`on`/`rb` is the file's own round, `p9tpr`/`p9on`/`p9rb` the previous one — so the analysis
  needed **no re-upload**: it works on the BUM already in the blob. Which stored block is older is
  decided by **`prBumRounds()`**, never by reading `BM11`/`BM12` as "this/next month" (BM wraps
  12 → 1). Measured against the owner's real `BUM_DT_Dec26.xlsx` (1,708 items, Non Cust sheet):
  **BM12 = หัวเสือ Dec'26 — W% matches 99.8%, TPR 100.0%**, so the pairing is sound.
  **Never substitute the หัวเสือ file for this.** On the same round pair (Nov'26 → Dec'26) BUM sees
  **97 codes lose every promo, หัวเสือ sees only 49, and just 25 overlap** — หัวเสือ's single `W%`
  column merges on-invoice with rebate and drops some rebates entirely (the two agree on only 84.1%
  of codes). Only BUM splits the three channels, measured BM11 → BM12: **TPR −37/+63 · W%On
  −18/+27/16 changed · W%Rebate −115/+90/2 changed**, and in money **340 codes differ: 179 are
  cheaper this round (the 21–24 stock-up list), 161 cheaper next**. The money column is
  `(old total) − (new total)` per case, which reproduces the file's own `Diff` block (AH/AI/AJ =
  **prev − now**, 1,705/1,708) and its two printed verdicts, *ซื้อรอบนี้ราคาดีกว่า* /
  *ซื้อรอบถัดไปราคาดีกว่า*. A total summed across different SKUs is meaningless, so the cards show
  the **largest single ฿/หีบ gap**, never a sum. **BUM is the depot's cost file, so this view is
  manager-only inside the function** (`peBumOk`), not by hiding a button.
  `parseBUM` additionally captures, purely by appending (`PB_F` may only grow — an older stored
  array must keep working and yields `undefined`): the block labels (`bm.new`/`bm.old`) and one
  `ex` record per code holding the file's own **W% promo window** (`AO`/`AP`, text `dd/mm/yyyy`, not
  a serial — 278 rows, `01/12/2026–31/12/2026`, Invoice Type ON 60 / OFF 218) and its **BBF free
  goods** (`AU` buy / `AX` free — 24 rows). Only rows that have something are stored (302 of 1,708,
  +184 KB). A BUM uploaded before that exists still computes every discount and **says so**, asking
  for one re-upload, rather than quietly showing no terms.
  A second chip, **🏷 เทียบไฟล์หัวเสือ** (`pePrRounds`/`pePrDiff`/`pePrHtml`), is kept because the
  หัวเสือ file carries **four** round blocks at once (Nov'26 · Dec'26 · Jan'27 · Feb'27, all fully
  populated) and so can look further than BUM's two — but it must keep saying out loud that its W%
  merges on-invoice and rebate and that it sees less than BUM.
  Both work **with no order form at all**, which is the whole point. Prove it with
  **`node test/browser/promoend.test.cjs`** (56 checks, self-contained with made-up codes; 58 with
  the real forms via `ORDER_BLANK_A=…/ใบ24.xlsm ORDER_BLANK_B=…/ใบ25.xlsm`, which never enter the repo).
  Note the real BUM file is ~28 MB with a 239 MB `sheet1.xml`: the browser parses it in ~45 s and
  ~650 MB of heap, so never load it into a test by spreading its bytes into a JS array.
  **การสั่งของ** has six sub-tabs (`ordSetSec`): sales requests / 🔁 ของค้างต้องตาม / order form / Drop / auto-PO /
  **📅 รายการสั่งก่อนหมดโปร**. A sixth,
  **📊 ประวัติการสั่งของ** (`renderOrdHist`), was lifted out on 27 Nov 26 at the owner's request
  (*"ให้ย้ายหมวด ประวัติการสั่งของ ขึ้นมาแยก ให้ไปอยู่ข้าง ๆ ภาพรวมสั่งของ และวิเคราะห์การสั่งของ"*)
  and is now its own tab `ordhist` in the 🛒 การสั่งของ group — the page itself did not change,
  it already drew into its own `#ohBody`; what moved is the `<div>` and the `TAB_GROUPS` entry, and
  the old `hist` sub-tab button and `ORD_SECS` key went with it so there is only one way in. It is
  the month-at-a-glance table that replaces the Excel the
  depot's sales contact emails every week. The owner gave the mapping himself and it reproduces his
  file to the satang: **1st Order = CON Confirm × 0.85** (`ohVal`), **1st Order − Drop = that minus
  the Drop file's `dropVal`**, **2nd = the day's `DATA.daily` summed over every line** (`ohSale`).
  A day with no order file is `null`, never 0 — but a daily-sales file that says 0 IS a real 0, and
  the two must keep rendering differently. The −15% figure is an **estimate**, not an invoice total,
  and the page must keep saying so. The file's fourth column, **BI Report (NIV)**, comes from
  Unilever's own BI report, which the app has never been given — leave it out rather than guess it
  from the numbers we hold. **What the page DOES carry since 27 Nov 26 is 📥 ของเข้าคลัง (NIV)**
  (`psiCrIdx`/`psiCrOf`, owner: *"ทำให้ยอดโชว์สรุป NIV จากวันที่คลังรับเข้า ไปขึ้นโชว์ในรายงานหน้า
  ประวัติการสั่งของ … มันจะตรงวันที่กับยอด Delivery ในตารางพอดี"*), read from the PSI file.
  **It is keyed on the centre's INVOICE date (`cr`), not the warehouse's receiving date** — measured
  against his own spreadsheet, receiving-date keying is shifted a day, splits across days and
  matches nothing, while invoice-date keying lands on the same row and the same figure:
  16 Nov 765,785.00 vs his 765,785.09 · 18 Nov 1,409,364.00 vs 1,409,360.65 · 20 Nov
  2,208,447.00 vs 2,195,118.63 · 24 Nov 2,764,061.00 vs 2,759,043.54. **It is still not the BI
  report and the page must keep saying so**: his BI column carries negative rows (returns and
  credits, three of them that month) which the PSI file does not have at all, so this is "what
  reached our warehouse", a different thing that happens to land within 0.0–0.6%. A day with no PSI
  file covering it (nothing read up to that day + 2, since goods arrive same-day or +1) shows a
  dash and is counted in a banner, never a 0. **Everyone can open the page** (the owner asked for that explicitly,
  even though the CON Confirm card on ภาพรวมสั่งของ is manager-only), and it is read-only over
  ORDERS/DATA with the month on the non-synced `ORD.hm`. Prove it with
  **`node test/browser/ordhist.test.cjs`** (35 checks, self-contained, made-up figures — the repo
  is public, so never commit the depot's real revenue).
  **🤝 ยืม/คืนสินค้า H&C — ใบยืมชั่วคราว + ประวัติการเคลียร์** (`BORROW`/`bwSlipHtml`/`renderBorrow`,
  owner 10 Dec 26: *"หลังจากผมอัพโหลดสถานะสั่งของแล้ว ตัวที่ศูนย์ไม่ได้สั่งบางตัว ผมจะให้ไปยืมลูกค้า
  บริษัท เอชแอนด์ซี เอ็กพีเรียนซ์ … ผมสามารถกดคลิ๊กรายการที่ศูนย์ไม่ได้สั่ง แล้วรวมออกมาเป็นไฟล์ pdf
  เป็นใบยืมสินค้าชั่วคราว … และเพิ่ม tab ประวัติการยืม/คืน ไปในหมวดการสั่งของ เพื่อให้แอดมินเข้ามา
  อัพเดตจำนวนในเวปได้ ว่าของพวกนี้บีดียืมเอชแอนด์ซี เป็นการ cn ส่วนลดให้ หรือคืนของ หรือสลับเป็นของ
  ตัวอื่นอย่างไร เพราะเรามีการยืมกันบ่อยทุกเดือน ออกแบบระบบนี้มาเพื่อไม่ให้มันตกหล่น และย้อนดูสถานะ
  ประวัติการยืมได้ตลอด"*). The depot borrows stock from a customer company to cover what the centre
  did not order, then settles it later — and until now that lived on hand-typed Excel slips.
  📏 **Measured from the owner's own three real slips before anything was written** (`H&C 4.12` ·
  `5.12` · `10.12` in one workbook, 14 columns A–N): two halves, **สินค้าเข้าคลัง (A–G)** and
  **สินค้าออกจากคลัง (H–N)**; a two-level header `รหัส · ชื่อสินค้า · จำนวน(ลัง|คู่) · ราคา · รวมราคา`
  where the left **ราคา** is `ลัง|แพ็ค` and the right is `ลัง|ชิ้น` — **the real file is not
  symmetric, so copy it rather than tidying it**; the title line is one merged cell holding
  `ใบยืมสินค้า` + `ร้านค้า……<ชื่อร้าน>……วันที่…… 10/12/2569`; **every price cell is empty in all three
  slips**, so the generated slip prints them empty (ไม่รู้ ≠ ศูนย์); product codes are text and
  quantities numbers (the DCODE columns A–D lesson); and the `หมายเหตุ` block is two lines — a fixed
  `บีดียืมสินค้าจาก H&C` plus the reason, which in his own three slips reads *ทำ CN ไม่คืนของ* /
  *เพื่อส่งไทวัสดุ 8/12/2569* / *เพื่อส่งไทวัสดุ (รอ PO เข้า)* — **exactly the three outcomes he named**.
  **Storage is `CSTOCK.slips`/`lots` in shape** — `BORROW.items[id]` is the slip header and
  **`BORROW.rows["<id>|<rid>"]` is one borrowed line with its own `clr[]` settlements**, with
  `del`/`rdel` tombstones. ⚠️ **A line must be its own key, never an array inside the header**:
  admins settle one line at a time on different days, so two of them settling two lines of one slip
  would clobber each other (the `mergeExOne` lesson). It merges `newestByUp` per key in
  `api/save.js`, and a deleted slip sweeps its rows (the `CSTOCK.sdel` rule).
  Eight rules, each one this file states elsewhere: **คงเหลือ is always computed, never stored**
  (`bwLeft` — the `cstLeft` rule, born of the owner's own "85 … 50 … 5 … คงเหลือ 12" note);
  **three statuses never collapse into two** (ยังไม่เคลียร์ / เคลียร์บางส่วน / เคลียร์ครบ);
  a code whose **case size is unknown is flagged `raw`, never guessed at 1** (`bwPs` → `spPsOf`),
  and the maths is done in pieces per code and split back once; **cancelling writes a tombstone,
  never a key delete** (a stale tab unions a deleted key back); **a settlement appends to `clr[]`
  and never overwrites** — the whole point is *"ย้อนดูสถานะประวัติการยืมได้ตลอด"*; the stored
  `how` values (`cn`/`ret`/`swap`/`other`) **must never change meaning**, or every saved slip reads
  differently; ticking on the request page is **read-only** (`ORD.bwSel`, not synced) and works
  **with or without the order file uploaded** — his own *"หรือยังไม่ต้องอัพก็ได้ บางทีเห็นแล้วก็ติ๊ก
  ได้เลย"* — while the 💰 shortcut that ticks every "ศูนย์ไม่ได้สั่ง" row asks `bwIsSkip`, which
  mirrors `reqStatusCell`'s own rule rather than reading the badge's words; and when no order file
  has been uploaded that shortcut **says so in words** instead of silently ticking nothing.
  **Placement is deliberately different per site**, because he asked for it: `{t:"borrow",
  site:"main"}` inside the 🛒 การสั่งของ group on the main site (*"ส่วนเวป manager ก็เอาไว้ใต้การ
  สั่งของเหมือนเดิม"*), and a separate **admin-only group `brw`** so all four admin accounts get a
  big top-level button (*"ในเวปแอดมินให้ขึ้นเป็นหมวดใหญ่ให้เห็นชัดๆกดง่ายๆ"*). ⚠️ The per-tab
  `site` check is what stops the page appearing twice on the admin site; admin1–4 are already role
  `manager`, so **no permission changed and no endpoint was added** — it writes through the ordinary
  `/api/save`. **🖨 The printed slip is A4 PORTRAIT, and the first version's "จำนวนไม่ขึ้น" was a layout
  bug, not a missing figure** (`bwSlipSec`/`bwTot`/`bwTotTxt`, `@page bwport`, owner 10 Dec 26 with
  the real PDF: *"ใบยืมขอจะเซฟ PDF จำนวนมันไม่ขึ้น และจัดเรียงหน้ากระดาษไม่ดี ฝากจัดหน้ากระดาษใหม่
  ได้เลย ไม่ต้องเหมือนตัวอย่างเดิมเป๊ะ แต่ข้อมูลครบ และจัดให้เป็นแนวตั้ง ดูเรียบร้อยอ่านง่าย ไม่ลายตา"*).
  **The quantity was printed all along** — two CSS faults let the product name cover it:
  the stylesheet declared `col.nm{width:21%}` but `bwSlipHtml` **never emitted a `<colgroup>`**, so
  `table-layout:fixed` spread the widths from the first row (a `colspan=7` header) and the name
  column came out tiny; and the site-wide **`th,td{white-space:nowrap}`** won, because the slip's
  own rule declared `word-break` and `overflow-wrap` but **not `white-space`**. ⇒ the name ran
  straight over the ลัง cell. Four rules: **a `table-layout:fixed` table must carry a real
  `<colgroup>`**, never rely on a `col.*` rule with no `<col>` to match; **a print table must set
  `white-space:normal` itself**, or the global rule keeps it on one line; the two halves are now
  **two stacked tables with the same 8 columns** (`#` · รหัส · ชื่อสินค้า · ลัง · ชิ้น · ขนาดบรรจุ ·
  ราคา/ลัง · รวมราคา) instead of 14 columns side by side, which is what emptied half the sheet; and
  the total row **accumulates pieces per code and splits back once**, with a code whose case size is
  unknown kept in its own pile behind a `*` and a footnote (ไม่รู้ ≠ หนึ่ง). Price cells stay blank
  for hand-writing (ไม่รู้ ≠ ศูนย์) and the slip still prints through `#prArea` + `window.print()`
  like `cstSlipPrint`.
  ⚠️ **The owner released the "copy the real file exactly" rule himself** — the asymmetric
  ราคา header (ลัง|แพ็ค left, ลัง|ชิ้น right) that this file used to forbid changing is gone because
  he asked for it, not because a session decided to tidy it. Do not restore it.
  ⚠️ **A print test must make `#prArea` visible at the real print width** (703px = A4 portrait
  minus 12mm margins) — it is `display:none` on screen, so every box measures 0 and the whole block
  passes without testing anything. And **text spill is measured with a `Range`**, not `scrollWidth`:
  a table cell is `overflow:visible`, so the text runs outside while `scrollWidth === clientWidth`.
  Both traps made three guards read as green while the bug was still there, and the fixture needed a
  genuinely long Thai name before the wrap guard could fail at all.
  Proved by reverting each of the seven: the `<colgroup>` fails 2 checks, `white-space:normal` 1,
  portrait 1, the total row 1, the unknown-case-size `-` 1, the second section 5, and the header
  table's second line 2. Prove it with
  **`node test/browser/borrow.test.cjs`** (93 checks, self-contained with made-up codes — the repo
  is public, so the owner's real slips never enter it) plus TEST 39 of `merge-safety` (434).
  ⚠️ Verified by reverting each of the 36 guards (the seven print-layout ones are listed in the 🖨 bullet above): the slip-delete sweep fails 1 check, the
  re-save-after-delete rule 2, the row tombstone 1, per-row `newestByUp` 3, the `raw` flag 1, the
  three statuses 1, tombstone-not-delete 2, the form's row tombstone 2, keeping `clr` across an
  edit 1, append-not-overwrite 4, the two halves 1, the asymmetric ราคา header 2, the หมายเหตุ +
  signatures 2, the Buddhist-year date 1, the empty price cells 1, the blank rows 1, `bwIsSkip` 2,
  the "upload the order file first" message 1, the tick column 2, the default quantity 1,
  `site:"main"` 2, the admin group 2, the phone fold 2, and the three below.
  ⚠️ Three of those were **green at first only because the suite died mid-way** — a reverted guard
  must *report*, not crash. The fragile dereferences were made defensive **and the whole suite body
  is wrapped in one `try`** that records the crash as a failed check (`⚠️ ชุดทดสอบหยุดกลางทาง`), so
  the results already collected still print: this file's results are buffered in `A` and printed at
  the end, so before that wrapper a throw printed **nothing at all** and a reverted guard looked
  like "no test covers this" (the `butgt` lesson, applied to the runner itself).
  ⚠️ Two sibling suites moved with it: `savesize` counts the synced sections (24 → **25**) and
  `dcode` counts the admin site's groups.
  **🤝 …and on the request page it is ONE button until it is pressed** (`bwOpen`/`bwModeTog`/
  `ORD.bwOpen`, owner 10 Dec 26 within the hour, with a screenshot of the new bar: *"ปุ่มมันใหญ่
  รกตาไปหน่อย ย่อทุกอย่างให้หายไป แล้วให้มีปุ่มหลัก พอกดปุ่มหลักทุกอย่างถึงขึ้นมาทั้งช่องติ๊กสี่เหลี่ยม
  และ text เกี่ยวกับของยืมทั้งหมด"*). 📥 คำขอสินค้าจากเซลล์ is the page he opens every morning to
  order, while borrowing is a now-and-then job — so it may not spend that screen's width every day.
  Closed, the page carries **one right-aligned ghost button 🤝 ยืมของจาก H&C** and nothing else;
  pressing it renders the sticky bar *and* the tick column, and the bar's own ✕ closes both.
  Three rules: **the tick column must disappear too, not just the bar** — a column of boxes that
  cannot be acted on is exactly what he calls รกตา, which is why `renderSalesRequests` gates `bwOn`
  on `bwOpen()` and not on `bwCanEdit()` alone; **closing keeps `ORD.bwSel`** (hiding, never
  deleting — the `ORD.rqOff` line-filter rule), so a mis-tap on ✕ loses no ticks and re-opening
  shows them still checked; and **the open state stays a `.cst-bulk.stick` bar**, because the
  สต็อคกลาง lesson still applies — with a long table the ticker needs the ➕ button on screen.
  ⚠️ `ORD.bwOpen` lives on the non-synced `ORD`, so it is per device per page load and can never
  reach `bd-data-*`. Proved by reverting each: not collapsing the bar fails 3 checks, leaving the
  tick column always on 2, and clearing the ticks on close **25** — that last one cascades, which
  is only visible at all because of the `try` wrapper above.
  **📅 …and a tick must carry the day it was made** (`bwSelPick`/`bwReqOf`/`bwSelQty`, owner
  10 Dec 26: *"พอกดเลือกสินค้าที่จะสร้างใบยืม พอเป็นสินค้าวันนั้น ๆ จำนวนมันจะติดมาด้วย แต่พอสลับไป
  อีกวันนึง แล้วกดสร้างใบยืม จำนวนของรายการนั้น ๆ จะหายไป … ให้ไม่ว่าจะกดไปวันไหน จำนวนที่เซลล์กดมา
  ต้องติดเข้าไปในใบยืม ให้คนออกใบได้รู้ว่าขั้นต่ำต้องยืมกี่ลัง"*). `ORD.bwSel[code]` stored a bare
  `1` and ➕ looked the quantity up **against whatever day was selected at that moment** — tick on
  the 8th, switch to the 10th, press ➕, and the 10th has no request for that code, so the row
  arrived as **0**. The quantity is now **taken at tick time**, which is exactly the figure on the
  row he is looking at: `ORD.bwSel[code] = {d, cs, pc}`. Three rules: the lookup falls back in
  three layers and **never prints a silent 0** (the stored figure → that day's own requests →
  `ordAsk(day)`, the same function the ใบสั่งของ page uses, so the two cannot disagree); a tick
  stored in the **old shape (`1`) still works**, because `bwSelQty` treats it as "quantity not
  known" and goes to the fallbacks (ไม่รู้ ≠ ศูนย์); and the tick is still **read-only** — the
  suite asserts `REQUESTS` is byte-identical after ticking and that nothing is posted. The
  checkbox's tooltip names the day and quantity it is holding, so a tick made days ago says so.
  Proved by reverting each: storing a bare `1` fails 1 check, reading the quantity at ➕ time
  instead of at tick time 1, and dropping both fallback layers 1.
  **📋 …and the ใบสั่งของ page became a round-by-round record** (`ordAsk`/`ordAskCell`, same
  message: *"หน้าใบสั่งของ (แอดมินอัพ) อยากให้หน้าตาคล้ายกับคำขอสินค้าจากเซลล์ โดยมีรหัสเซลล์ที่ขอ
  ของออเดอร์นั้นๆขึ้นโชว์ด้วย ว่าขอมาจำนวนเท่าไหร่ ถ้าหากไม่มีเซลล์ขอก็ไม่ต้องขึ้น นั่นหมายความว่า
  ศูนย์สั่งมาสต็อคเอง ให้ระบุจำนวนที่ได้ / drop และระบุวันที่ของเข้า และเอาสต้อคคงเหลือออกไป ในส่วน
  ทั้งหมดนี้ไว้สำหรับดูย้อนหลังการสั่งของได้"*). The ✅ ได้ของ table is now **📋 รายการที่สั่งรอบนี้** —
  every code the centre ordered that round, not only the ones that arrived — with
  รหัส · สินค้า · **🙋 เซลล์ที่ขอ** · ศูนย์สั่ง · ได้ · Drop · **📥 ของเข้าคลัง** · สถานะ.
  Five rules: **which requests this round serves is bounded by the PREVIOUS round**
  (`ordAsk` — requests dated after the last order round and up to this one + `REQ_BACK_DAYS`,
  capped at `ORD_ASK_BACK` 7 days for the very first round), or last round's requests read as this
  round's; **an empty cell says "— ศูนย์สั่งเข้าสต็อกเอง" in words**, which is the fact he wants,
  never a blank to be guessed at; **no Drop file yet is "รอผล", never 0**; the receive date goes
  through **`psiPill`, the same function the request table uses** — one rulebook — and when no PSI
  file covers the round it reads **"รอไฟล์ PSI"**, never "ยังไม่เข้าคลัง" (not-read ≠ not-arrived);
  and there is **no stock column**, exactly as he asked, because stock moves every day and this is
  a page for looking back. On a phone the 8-column table folds to one card per code (`.sp-fold`).
  **🔢 …and that shared pill was summing EVERY round, so the figure doubled** (`psiRoundOf`, owner
  10 Dec 26 with a screenshot of this very table: *"ทำไมสถานะของเข้า จำนวนมันเบิ้ล คูณสองจากที่สั่ง
  แทบทุกรายการเลย"*). 📏 Measured in a real browser before anything was changed, on a fixture of
  the same shape as his screen — the same codes ordered on **two rounds** (5 and 8 ธ.ค.), the goods
  arriving **once per round** (6 and 9 ธ.ค.) — and it reproduced his numbers exactly: the 5 ธ.ค.
  round ordering 50 read **"เข้าคลัง 9 ธ.ค. · 100 ลัง"** and one ordering 100 read **"220 ลัง"**,
  i.e. the later round's cases *and its date* folded into the earlier round's row. 🐞 The cause is
  one call: `psiPill` asked **`psiGot(code,ymd)`**, which sums every arrival from that date onward.
  That is the right answer to "has this product ever arrived since I asked?" and the wrong one for
  any page that reads **per round** — it is the identical bug `psiGotFor` was written for on
  27 Nov 26, walked back in by reusing `psiPill` on a round-by-round page three days later.
  ⇒ **`psiPill` itself is now round-scoped**: `psiRoundOf` resolves the code's own latest round at
  or before the date asked, and `psiGotFor` answers for that round alone. Both callers wanted that
  (the ใบสั่งของ table = the round open on screen; `reqStatusCell` = the round that took the
  request), so **no page changed** and the figures on คำขอสินค้าจากเซลล์, the rep's own request
  page and ขอแล้วสั่งไม่ได้ stopped doubling at the same time. Three rules: a date **before the
  code's first round** snaps to that first round (`r||a[0]`, `psiAlloc`'s own rule that goods
  arriving before a code's first round still count for it) and must never fall back to the
  all-rounds sum; a code with **no order round at all** keeps the old answer, because round-scoping
  is meaningless there and ไม่รู้ ≠ ยังไม่เข้า; and **`psiGot` is unhooked, not deleted** — it must
  never be put back behind this pill. Prove it with §⑩ of `ordtable.test.cjs`, whose fixture is
  that measurement.
  **📥 …and the third page that asks the same question is 🔍 ค้นหาสถานะสินค้า** (`renderOrderSearch`,
  owner 11 Dec 26 with a screenshot of the 🛒 การสั่งของ page: *"เวลาไล่เสิจสินค้าที่เคยสั่ง ให้ขึ้น
  ด้วยสถานะที่สั่งไปได้ของไหม ของเข้าคลังหรือยัง ให้เหมือนหน้าคำขอจากเซลล์สั่งของ/ และหน้าใบสั่งของ
  แอดมินอัพ"*). 📏 **Measured in a real browser before anything was written**, on a fixture of his
  shape (one code, three rounds — 4 ก.ย. with no Drop file · 5 ธ.ค. · 8 ธ.ค., goods arriving once
  per round): the table was **วันสั่ง · ศูนย์สั่ง · ได้ · สถานะ with the word "เข้าคลัง" nowhere on
  it**, while `psiPill` already answered every round correctly (6 ก.ย. 2 ลัง · 6 ธ.ค. 50 ลัง ·
  9 ธ.ค. 30 ลัง) — **the data was all there and only the column was missing**, so this is one call,
  not a new reading. It goes through **`psiPill`, the same function `reqStatusCell` and the ใบสั่งของ
  table use** — one rulebook, so the three pages cannot disagree, and each row is round-scoped by
  construction (the row's own day **is** that code's round, since `psiOrdByCode` is built from the
  very `orderedMerged` this page filters on). Three rules: ⚠️ **it is NOT gated on the Drop file**,
  unlike the ใบสั่งของ column — measured, his 4 ก.ย. row reads 🕓 รอผล because the Drop file never
  came, yet **the goods did arrive**, and the Drop file is the centre's answer while PSI is our
  warehouse's, so hiding one because the other is late would bury a fact the file already states
  (not-read ≠ not-arrived); a row that exists only because the code is in the **Drop file and not in
  our order that round** shows **"—"**, because `psiRoundOf` would otherwise fall back to an earlier
  round and show another round's goods twice in the same table (the 10 Dec doubling class); and no
  PSI file covering the round is **"รอไฟล์ PSI"**, with the subtitle saying in words that it does not
  mean the goods have not arrived. 📱 Measured at 390px, the old **4-column** table was already
  **344px inside a 320px box**, so the 5-column one folds to cards (`sp-fold` + `data-l`) and the
  sideways scroll is gone (320/320).
  **🙋 …and it names who asked for it** (owner 11 Dec 26, same message: *"ในหน้านี้ฝากเพิ่ม ผู้สั่ง
  ด้วย ว่าเป็นเซลล์สายไหนสั่งไว้ หรือศูนย์สั่งเติมสต็อคเอง"*) — a **🙋 ผู้สั่ง** column right after
  วันสั่ง, through **`ordAsk`/`ordAskCell`, the same pair the ใบสั่งของ table uses**, so the two
  pages cannot disagree and "no asker" keeps reading *— ศูนย์สั่งเข้าสต็อกเอง* in words.
  ⚠️ `ordAsk` sweeps the whole of `REQUESTS` per day and this page redraws **on every keystroke**,
  so the render memoises it per date (`askC`/`askOf`) — 20 codes × every round would otherwise
  sweep it hundreds of times a letter.
  **📅 …and a round from BEFORE the PSI file existed must say so, not be handed December's goods**
  (`psiFrom`/`psiPreEra`/`psiEraNote`, owner 11 Dec 26 off the same screen: *"ทำไมรายการสั่งวันที่
  8 กค ถึงขึ้นว่ามาเข้าเดือนธันวา เพราะมันผ่านมานานมากแล้ว ไฟล์ PSI ก็จะเริ่มใช้ตั้งแต่ 16NOV
  เท่านั้น เพราะฉะนั้นระบบเก่าจะต้องไม่มีข้อมูลของเข้า"*). 📏 **Measured in a real browser on a
  fixture of his shape** (one code, 11 rounds from ก.ค. onward, PSI starting 16 พ.ย.) and it is
  **worse than the one row he spotted**: the 3 ธ.ค. lot of 30 ลัง went to the **8 ก.ค.** round, the
  9 ธ.ค. lot of 20 to **4 ส.ค.**, and **the 3 ธ.ค. round — the real owner of those goods — read
  "ยังไม่เข้าคลัง"**. The whole page was inverted, not mislabelled.
  🐞 **Cause**: `psiAlloc`'s rule ③ clears the oldest outstanding round first, **with no limit on
  how far back**. A round from the old system has `due = ordered − Drop` outstanding for ever,
  because no PSI file ever covered it — so it becomes a permanent sink for every later lot.
  ✅ **The bound is read from the file, never hard-coded**: `psiFrom()` is the earliest day the PSI
  data knows about (the smallest of the centre's invoice date `cr` and the warehouse's receiving
  date `d`), and a round whose whole arrival window — **`[round, round + PSI_RIPE]`, the measured
  "same day or +1"** — ends before it is outside the file's reach. Such a round is **never given a
  lot and never told "ยังไม่เข้าคลัง"**; the cell reads **ก่อนเริ่มใช้ไฟล์ PSI** with the start date
  in its title (ไม่รู้ ≠ ของไม่เข้า). ⚠️ **The 2-day window is load-bearing, not padding**: cutting
  exactly at the first day kills the legitimate near-boundary backlog — a round on the 1st whose
  goods arrive with the 3rd's lot — which is the heart of the owner's own lot-matching rule, and
  `psi.test.cjs` §17 fails on it. ⚠️ **`psiAlloc` must ask `psiPreEra`, never re-write the test
  inline**: the first version did `r < era` there while the screen used the window, and the two
  disagreed immediately. ⚠️ Goods that now belong to no round are **not lost silently** —
  `psiFitHtml` already reports "ของเข้าที่ไม่มีรอบไหนนับ" with the codes and cases; and uploading
  an older PSI file moves the line back by itself, because it is read from the data.
  Prove it with **`node test/browser/ordtable.test.cjs`** (64 checks, self-contained).
  ⚠️ Verified by reverting each of the 20 guards: `psiGotFor` in the pill fails 5 checks, the
  first-round snap 1, covering every ordered code 7, the
  asker cell 4, the "ศูนย์สั่งเข้าสต็อกเอง" wording 2, the previous-round boundary 2, the
  "รอผล" rule 1, the PSI wording 2 and the phone fold 2 — and on the search page: the 📥 column
  itself **9**, tying it to the Drop file 2, the "not in our order" rule 1, the `รอไฟล์ PSI`
  fallback 1, `sp-fold` 4, the cell's `data-l` 1, the `psiAlloc` era gate 3, the `psiPill` era
  gate 2, `psiEraNote` on the cell 2, the 🙋 ผู้สั่ง column 15 — plus the `PSI_RIPE` window, which
  fails **1 check in `psi.test.cjs` §17**, not here.
  ⚠️ Two traps in that suite, both this project's own lessons: the 390px block must **un-hide
  `#orderView`** or every box measures 0 and it passes without testing anything (the `#prArea`
  lesson), and a row read by index must be **padded to the full column count** — removing the
  column left a 4-cell row, `[4]` was `undefined`, and the suite **died mid-way instead of
  reporting**, hiding every later check (the `borrow`/`butgt` lesson).
  The manager's combined request table (`renderSalesRequests`) carries a **line filter** of chips
  (`rqTog`/`rqOnly`/`rqAll`). It stores the lines **switched off** (`ORD.rqOff`), not the ones
  selected, so a line that starts sending requests tomorrow appears by itself; it lives on the
  non-synced `ORD` and is cleared whenever `ORD.date` changes, so a filter can never look like
  lost requests. Totals, the per-code line tags and the per-rep cards below all recompute from the
  selected lines only, and a filtered table says so in a banner — the combined total is what the
  real order form is typed from, so it must never quietly show a partial sum. Prove it with
  **`node test/browser/reqlines.test.cjs`** (31 checks).
  A salesperson's own request (`openReqModal`/`reqAdd`/`submitRequest`) is a **basket with one
  submit**: adding an item must NEVER clear the search box or drop the row out of the results —
  it flips to `✓ ในตะกร้า` and tapping again removes it. Losing the list on every tap is what made
  the team send one product at a time (8 round-trips ≈ 10s and 8 blocking `alert()`s = "เครื่องค้าง").
  The search is debounced and `reqWarn` is memoised, because `poWhy` ran 25× per keystroke.
  The un-sent basket is a **draft in `localStorage`** (`bdreq:<user>:<round>`) — deliberately NOT
  part of the synced state, so it can never touch `bd-data-*`; it is cleared only after the server
  answers ok, and every access is wrapped in try/catch for private-browsing mode. `pushRequest`
  updates the screen **only after** the server accepts. Prove it with
  **`node test/browser/sreq.test.cjs`** (39 checks; it must load the page over a real origin,
  not `setContent`, or localStorage is blocked). Rules: `HANDOFF.md` §5.
  Under it sits its twin, **🚫 ขอแล้วสั่งไม่ได้** (`renderReqBack`/`rbScan`/`rbRoundAt`): the sales
  requests that could not be ordered at all because the form had the row **greyed (ของขาด)**, filled
  cyan (ยังไม่เปิด) or missing — carried forward every day until the round opens again, because the
  owner kept losing them ("พอถัดมาอีกวัน มันสั่งได้แล้ว ผมเลยหลุดเคสแบบนี้บ่อย"). The two lists must
  stay separate: Drop ค้าง is *ordered but not delivered*, this is *never orderable in the first
  place*. The reason is read with **`rbRoundAt`, the round nearest the request date — never
  `poRoundFor`/`ordServedAt`**, which judge a request against the LATEST round and therefore turn
  "it was grey that day" into a bland "ศูนย์ไม่ได้สั่ง" the moment the row reopens; that erasure is
  the bug. Whether it can be ordered **now** is a second, separate question answered from the latest
  round (`dbBlock`), and those rows get a green banner at the top. `dropped` (magenta, discontinued)
  is never carried — it is counted and reported as "ไม่ต้องรอ". The chase for "has it been ordered
  since?" passes `incl=true` to `dbChase`, because a rep asks in the morning and the depot orders
  the same afternoon — Drop ค้าง must keep its strict `>`. Read-only over
  ORDERS/POSTATUS/STOCKD/REQUESTS like its twin. Prove it with
  **`node test/browser/reqback.test.cjs`** (30 checks, self-contained).
  **🔁 Both lists moved OUT of the request tab into their own sub-tab on 1 Dec 26**
  (`ORD_SECS.back` → `#ordSecBack`, the button right after 📥 คำขอสินค้าจากเซลล์; owner:
  *"ในหน้าคำขอสินค้าจากเซลล์ หน้า drop และ ของที่สั่งไม่ได้ แยกไปเป็นอีก tab นึงต่อจากคำขอจากเซลล์
  และปรับให้แบ่งสีใช้ง่าย ลด text ออกไปไม่ให้ลายตาแบบนี้"*). They are **one job** — what has to be
  re-ordered tomorrow — so they share a tab, but they are still **two lists with two sources and
  must never be merged** (the rule below). Only the `<div>`s and one `ORD_SECS` entry moved:
  `renderOrder` still draws both **every time, even while the tab is hidden**, which is the existing
  rule for every box on this page. The tab button carries a red count of what is still outstanding
  (`obBadge`, read off `ORD._obD`/`ORD._obR`, both on the non-synced `ORD`).
  **The header was four grey paragraphs and is now a colour band + four count cards**
  (`obHead`/`obCards`/`obBar`/`obSort`, one pair of helpers used by both boxes so they cannot
  drift): every figure the owner acts on — 🔴 ยังไม่ได้เลย · 🟡 ได้บางส่วน · ✅ ได้แล้ว ·
  📦 ลังที่ยังค้าง — is a card he can read at a glance instead of a number buried mid-sentence, and
  the two panels carry a red / amber left bar so they are told apart while scrolling. Three rules:
  **what is MISSING is never shortened away** — "ไม่มีใบ Drop ในช่วงนี้" and "ยังไม่ได้อัพใบสั่ง"
  stay as amber chips on the one grey line, or an empty screen reads as "nothing outstanding";
  **a box with nothing outstanding shows one green line, not four zero cards**; and **a caution the
  user must act on cannot move into a `title`** — the sibling-code note *(รหัส … — เช็กว่าตัวเดียวกัน
  ไหม)* stays visible because the name match is not 100% and a phone has no hover (the test caught
  exactly that when it was first tucked away). What DID move into `title` is repeated explanation:
  the reason text beside a pill that already states the reason, "(ก่อนหน้านี้: …)", and the full
  sort note. Prove it with **`node test/browser/reqback.test.cjs`** (41 checks — the tab order, that
  both boxes are in it and out of the request tab, that switching hides the right one, the cards,
  the colours, the header length and the badge) and **`node test/browser/dropback.test.cjs`**
  (45 checks). ⚠️ Both suites must open the page with `ordSetSec('back')`; the arrow-key cursor
  only picks up rows in the **visible** tab, so `rcRows()` finds nothing from the request tab.
  The first one opens with **🔁 Drop ค้าง** (`renderDropBack`/`dbScan`/`dbChase`/`dbBlock`): everything
  Unilever dropped in the last 3/5/7/14 days that has still not arrived, with a re-order prompt. It
  is **strictly read-only** over ORDERS/POSTATUS/STOCKD/REQUESTS (same rule as the auto-PO
  calculator) and its two settings live on the non-synced `ORD` object. Four rules are easy to get
  wrong — the chase window must start *strictly after* the drop day, status is *last round wins*,
  "ยังค้าง" is the last round's Q and never a sum, and the "สั่งซ้ำแล้ว" fact must never be hidden
  behind a colour-block label. Prove it still holds with
  **`node test/browser/dropback.test.cjs`** (45 checks, needs `npm i --no-save playwright-core`);
  it asserts among other things that the four order-data blobs are byte-identical before and after
  every control is exercised. Rules: `HANDOFF.md` §5.
  **A missing Drop file means two different things** and the app used to know only one of them:
  Unilever sends no file at all in a round with no drops, so the page sat at ⏳ รอผล Unilever for
  ever (owner, 23 Nov 26: *"บางรอบก็ไม่มีสินค้า drop เลย เค้าจะไม่ส่งไฟล์มาให้ แต่สถานะในเวปเราก็จะ
  ไม่ขึ้น ช่วยทำปุ่มให้ติ๊กหน่อย"*). The admin now confirms it himself with a button **inside the
  ❌ ใบ Drop admin box, beside that day's file chip** (`ordNoDrop`/`ordNoDropOf`), which stores
  `ORDERS.data[d].noDrop = {at,by,byName}` **and sets `dropped={}` + `hasResult=true` + `dropVal=0`**
  — so every page that reads drops (the product search, คำขอสินค้า, Drop ค้าง, ประวัติการสั่งของ)
  is already right without knowing the field exists; **never add a `noDrop` branch to those pages**.
  Only the Drop tab and the status chip read it, to say *"ไม่มีของ Drop"* instead of showing an
  empty table that reads as a broken page. Three rules: a day that **already has a Drop file cannot
  be ticked** (the ✕ must delete the file first, or one button would silently drop real rows);
  uploading a real file afterwards **clears `noDrop`** (both writers — `parseDrop` and the
  `kind==="drop"` path — plus `deleteDrop`); and the tick is manager-only **in the function**, not
  by hiding the button. `noDrop` is a field on the day record, so it is not a new section — but
  since 3 Dec 26 that record is merged **per half**, not whole: see the 🕓 rule below.
  **🕓 …and on 3 Dec 26 the status went back to "รอผล" AFTER the file was uploaded** (owner, with a
  screenshot of the whole request table reading `🕓 สั่งแล้ว รอผล` + `📥 ยังไม่เข้าคลัง`:
  *"ทำไมอัพไฟล์ drop กันแล้ว สถานะเมื่อวานไม่อัพเดต"*). **Three independent causes produce that one
  screen**, they are fixed in three different places, and the first is a data-loss bug:
  **① a tab left open since before the upload rolled the day back.** `ORDERS.data` was merged with
  `keyMerge`, which replaces **the whole day record** per date — and that record has **two halves
  written by two different files at two different times**: the **rounds half** (`rounds`, `vals`,
  from the order form) and the **Drop half** (`dropped`, `hasResult`, `dropVal`, `dropLines`,
  `noDrop`). An admin tab opened in the morning still holds `hasResult:false`, so its next ordinary
  save — of anything at all — wrote that over the Drop result already in the blob, and every page
  went back to ⏳ รอผล. Reproduced against the shipped `mergeState` before anything was written.
  **`mergeOrderDay`/`mergeOrderDays` in `api/save.js` now merge the two halves separately**, exactly
  as `mergeExOne` does for a slip's two halves: each half carries its own timestamp — **`du` for the
  Drop half (`ordStampDrop`) and `ru` for the rounds half (`ordStampRounds`)** — the newer side wins
  that half alone, and with equal timestamps the side that **has** a Drop result wins (`dayHasDrop`),
  so an old tab can never be the one that blanks it. Five rules: **`vals` moves with `rounds`**
  (it is the same half — the per-round CON Confirm value — and splitting them would quote a round
  with another round's money); **every writer of a half must stamp it, deletion included** — an
  unstamped `deleteRound`/`deleteDrop`/`ordNoDrop` would lose to the server and the thing the admin
  deleted would come back, so all six writers call one of the two helpers; with **equal `ru`** the
  rounds are **unioned**, so a tab that never heard of the `(add1)` round cannot delete it, while a
  real delete carries a newer `ru` and applies; the record must **not grow a half it never had**
  (`rounds` is only written when one of the two sides actually has one — adding `rounds:{}` to a
  toy record made merge-safety's "ORDERS unchanged" check fail); and **no stored byte moved** — this
  is a merge rule, so nothing has to be re-uploaded.
  **② the Drop file's filename date was not a real date, and it was stored under it silently**
  (`ymdReal`). `fnameDate` reads the first 8-digit run as **DDMMYYYY** with no validity check, so a
  file named the other way round — `..._20261202.xlsx` — became the key **`1202-26-20`**, and a
  typo like `32112026` became `2026-11-32`. The result is the worst possible one: the Drop result is
  saved, just under a date nobody will ever look at, while the real day never gets `hasResult` and
  reads ⏳ รอผล for ever. `parseDrop` now **refuses the file and stores nothing**, naming the date it
  read and the spelling that works — the same rule as a missing header.
  **③ the file was fine and simply had no drops in it, and the error blamed the file.** One message
  covered both "this is not a Drop file" and "this IS a Drop file with nothing dropped", which sent
  the owner looking for a bad export instead of at the ✅ รอบนี้ไม่มีของ Drop เลย button that exists
  for exactly this. `sawHdr` now separates them: no `Material` column anywhere = **"ไม่ใช่ไฟล์ Daily
  Drop Report"**; header found but no dropped row = **"ไฟล์นี้อ่านได้ปกติ แต่ไม่มีรายการที่ถูก Drop
  เลยสักตัว"** plus the day and where the button is. ⚠️ A silent `🕓 รอผล` on a day whose file was
  uploaded always means one of these three — never guess at a fourth. Prove it with
  **`node test/merge-safety.test.mjs`** (415 checks, TEST 36) and
  **`node test/browser/nodrop.test.cjs`** (59 checks, §9). ⚠️ Verified by reverting each guard:
  `mergeOrderDays` fails 4 checks, the `du`/`dayHasDrop` tie-break 2, pairing `vals` with `rounds` 1,
  unioning `rounds` on an equal `ru` 1, `ymdReal` 4, and splitting the two error messages 3.
  **📅 …and on 21 Dec 26 the date stopped coming from the filename at all** (`xlAnyDate`/`DROP_LBL`,
  owner with a screenshot of the report's own header — `Daily Drop Report | 19-Dec-26` — asking
  *"ใบ drop ให้ระบบอ่านจากวันที่ในไฟล์เลยได้ไหม ไม่ต้องเปลี่ยนชื่อไฟล์แล้ว ให้อ่านเองเลย ชื่อไฟล์เป็นเลขมั่ว ๆ"*).
  **Half the job was already done and saying so mattered**: `upSniff` identifies a Drop file from
  its own headers (`Material` + `Material Description`), so a random filename never stopped the file
  being recognised — only the **date** came from the name. 🔑 **And reading it from the file is
  safer, not merely more convenient**: `fnameDate` reads the first 8-digit run as DDMMYYYY with no
  other test, so a running number like `report_12052026.xlsx` yields **2026-05-12**, which *is* a
  real date and therefore passes `ymdReal` — the round is then filed under a wrong day in silence,
  the exact bug class of 3 Dec 26.
  The date now comes from a **four-rung ladder, and the log always says which rung was used**:
  ① the row carrying the label **`Daily Drop Report`** (the form states its own day ⇒ beats
  everything) · ② the filename · ③ any other date in the header block · ④ the legacy whole-sheet
  `YYYY-MM-DD` scan, kept so old files read **byte-for-byte as before**. ⚠️ Rung ① disagreeing with
  the filename is **reported on the log, never silent** — but the form wins, because it is the
  primary source.
  **`xlAnyDate` is the one reader of a date cell** and takes only two shapes — a `Date` (so every
  caller must read with **`cellDates:true`**) and text. ⛔⛔ **A bare number is never a date, and
  that is the sharpest guard here**: with `cellDates:true` a genuine date cell arrives as a `Date`,
  so anything still numeric was **not** formatted as a date by Excel — while the real form carries
  `CUSTOMER 15389839` one row below, and a 5-digit document number falls squarely inside the
  2000–2100 serial range (**measured: 46012 → 21 ธ.ค. 2025**), which would hand back a wrong date
  that looks completely real. ⚠️ The first version of this *did* convert serials, with a range
  check — the range check was **the same test as `ymdReal` written twice**, so it was deleted;
  refusing numbers outright is the rule that bites. Text is accepted only where it is
  **unambiguous**: ISO, or a month name (`19-Dec-26` · `19 Dec 2026` · `Dec 19, 2026`), or
  `dd/mm/yyyy` **when the first number is over 12** — ⛔ `05/12/2026` is refused and **named in the
  error**, because guessing between 5 Dec and 12 May produces a wrong answer indistinguishable from
  a right one. ⚠️ Months are English only, as **measured on the real form**; a 2-digit year is read
  as CE and ⛔ never converted from BE (`2569` fails `ymdReal`'s 2000–2100 wall, which is correct).
  ⚠️ The header block is searched **only above the `Material` row**: a real form has a delivery-date
  column, and without that bound a data row's date becomes the round's date (reverting it fails 3).
  Prove it with §10 of **`node test/browser/nodrop.test.cjs`** (59 checks) and the Drop case in
  **`upall.test.cjs`** (60). ⚠️ Verified by reverting each of the 9 guards: the form beating the
  filename fails 3 checks, refusing bare numbers 2, refusing the ambiguous `dd/mm` 2, the month-name
  reader 7, `cellDates:true` 1, the "which rung" log line 3, the disagreement warning 1, naming the
  unreadable value in the error 1, and bounding the scan to the header block 3.
  ⚠️ **And the first revert run reported `BUILD FAIL` and a `0`, both of them the harness's own
  fault** — one substitution left an unclosed `if(0){`, and the number guard measured 0 because the
  suite had been run against a **stale `public/index.html`**: the last edit landed after
  `node build.cjs`. Rebuild before reading any revert count (the rule this project already had, hit
  again).
  **A blank form uploaded today must beat the round the centre last ordered on** (`poRoundFor`,
  owner 25 Nov 26: *"ผมอัพของวันที่ 25 ผมต้องการให้หน้าการสั่งของเซลล์ ขึ้นอัพเดตด้วยเลยในวันนั้นๆ"*).
  In the morning the centre has not ordered yet, so `ordServedAt` returned yesterday's round and it
  won over the form just uploaded. The rule now prefers a POSTATUS round that is **newer than
  `served` and not after the request date** — which leaves the original case (rep asks on the 16th,
  centre orders on the 17th) alone, because the replacement must be ≤ the request date. It carries
  the **same `PO_NEAR_DAYS` distance guard** as the fallback branch; without it a form left over
  from months ago answers today's question (the reqback suite catches exactly that). Uploading a
  blank form also repaints the open pages (`psRefresh`). Prove it with
  **`node test/browser/reqback.test.cjs`** (30 checks). Prove the Drop tick with
  **`node test/browser/nodrop.test.cjs`** (42 checks, self-contained) plus the `noDrop` cases in
  `merge-safety`.
  **✅ …and the blank form must be ALLOWED TO ANSWER, which it was not** (`poWhyNow`/
  `PO_FORM_SAYS`, owner 2 Dec 26 with two screenshots — the order form showing 64911343 banded
  grey, and the app showing every row as `⏳ รอผล — ยังไม่ได้อัพใบสั่งรอบนี้`:
  *"ทำไมตัวนี้ไม่ขึ้นว่าของขาดสั่งไม่ได้ ทั้ง ๆ ที่ผมอัพใบสั่งเปล่าของวันนี้ไปแล้ว มันต้องคำนวณแล้ววิเคราะห์สถานะให้ทันทีนะ"*).
  **Nothing was wrong with the parser or the data** — the grey band was read and stored (`fl.s=1`)
  and `poWhy` returns `oos` for it. The fault is one gate: `reqStatusCell` asked
  **`ordRoundKnown()`, which reads `ORDERS` only** — the real order file (`BD_ddmmyy`) — and in the
  morning the centre has not ordered yet, so it was false and **`poWhy` was never called at all**.
  The two files answer different questions: the **blank form** (`Confirm` → `POSTATUS`) says whether
  a row can be ordered this round; the **order file** (→ `ORDERS`) says what the centre actually
  ordered. The gate is still right for one answer and only one: **`skip` = ศูนย์ไม่ได้สั่ง**, which
  cannot be judged before the centre has had its turn — that is why it was built and it must stay.
  The other four answers are the form's own and need nobody: **`oos` (grey) · `closed` (cyan) ·
  `dropped` (magenta) · `notin`**. `poWhyNow` returns `poWhy`'s answer with a `ready` flag carrying
  exactly that rule, and **both the request table and the summary counter (`soAgg`) call it**, so the
  figures and the table can never disagree — before this, a grey row counted as `pending` in the
  summary while the table said รอผล, which is the same fact told two ways.
  One wording rule came with it: when the form **is** read and says the row is open, the status is
  **🟢 เปิดให้สั่ง — รอศูนย์สั่ง**, never "ยังไม่ได้อัพใบสั่ง" — he *had* uploaded it, and
  telling him otherwise sends him to re-upload a file that is already in. "No form at all" keeps the
  old ⏳ wording, because not-read and not-ordered are different facts. Prove it with
  **`node test/browser/reqstatus.test.cjs`** (17 checks, self-contained with made-up codes).
  ⚠️ Verified by reverting each guard: putting every answer back behind the gate fails 6 checks,
  dropping the เปิดให้สั่ง wording 2, and letting `soAgg` keep the old test 2.
  The auto-PO calculator (`poBuild`/`renderPoCalc`) and `MINSTOCK` (minimum stock per code) have
  rules that are easy to get wrong — read `HANDOFF.md` §5 before touching either. The calculator
  is strictly READ-ONLY over ORDERS/POSTATUS/STOCKD/REQUESTS.
  Generating the real PO file (`xlsmFill`) patches the manager's own blank .xlsm inside the zip —
  never rewrite the workbook, or the macros, formatting and Unilever's sensitivity label are lost.
  The form's totals/weight/volume/value are FORMULAS over the Order Confirm column, so the output
  sets `fullCalcOnLoad="1"` and the manager must open it in Excel once before emailing. Rules and
  the five assumptions to re-check if Unilever changes the form: `HANDOFF.md` §5.
  The **row cursor** (`rc-on`/`RC_VIEWS`, `rcMove`/`rcApply`) lets the manager walk the order,
  order-analysis and stock tables line by line with the arrow keys. It is a reading aid only —
  it never touches data — but its four traps (no `border`, paint `>td` not `tr`, `capture:true`
  so the click-to-copy handler still fires, and never steal arrows from an input) are easy to
  undo by accident: read `HANDOFF.md` §5 first.
  The **🎯 ตัวกระจาย** tab group (`renderPromo`/`renderPromoRes`) holds the monthly
  Unilever promotions and the per-route results. **It was called 🎁 โปรโมชั่น & เงินรางวัล until
  1 Dec 26**, when the owner renamed it (*"เปลี่ยนชื่อโปรโมชั่นเงินรางวัลเป็น ตัวกระจาย"*) because
  it is the same thing as a 🎯 ตัวกระจาย special order — **the display name moved, the page keys
  `promo`/`promores` did not**, since renaming a key breaks every remembered tab and history entry
  (the `psib`/`otrk` rule). The new name is exactly `SP_GRP.D`'s, so the two pages cannot drift
  apart in wording. **It tracks each promotion against the dcode daily
  sales file** (owner, 24 Nov 26: *"ผมจะให้ supervisor ประจำศูนย์ เข้ามากรอกทุกต้นเดือนข้อมูลรหัสสินค้า
  ในแต่ละโปรโมชั่น เพื่อให้ระบบตามแทรคยอดขายรายสาย และจำนวนการกระจายของแต่ละโปรโมชั่นได้"*): the
  supervisor types each promotion's **main codes and free-goods codes** (`prod[].k` = `"m"`/`"f"`;
  an old record with no `k` reads as main), its **date range** (`d1`/`d2`, empty = the whole month)
  and a **minimum pieces per shop** (`min`), and `pmTrack` then reports per line — pieces, cases,
  free goods, shops reached, and **shops that bought at least `min`** (the owner chose that
  definition of "กระจายสำเร็จ"). Four rules, each measured against the owner's real file
  (`Sales_15-23112026.xlsx`, 7,902 rows, 8 days) before it was written:
  **free goods are a different column** (`Free Quantity in Aggr.CS/PC`) — 713 rows are free-goods
  only, with sale qty and NIV at 0, so reading the sale column loses them entirely;
  **(day·line·code·shop) is 7,810 tuples in 8 days**, about one per row, so the index stores
  **only codes that are in some promotion** (`pmCodeSet`) — never every code, or the snapshot grows
  by megabytes a month and hits Vercel's request cap;
  **shops are counted distinct over the whole range** (151 of 7,674 code·shop pairs buy on more
  than one day), never by summing daily shop counts; and
  `PROMO.sales` is keyed **`"YYYY-MM-DD|lineKey"`**, the granularity one upload writes, so a
  filtered export covering one line cannot delete the other eleven lines' readings — the same rule
  `parseDailyDcode` follows for `DATA.daily`. What is **not** known is said out loud: days in the
  range with no sales file yet, and codes added after the file was uploaded (which need that
  period re-uploaded), are both listed on the card rather than rendered as a silent 0.
  **A second source answers "how many went out?"** (`PROMO.ord`, the owner on 27 Nov 26: *"ทำไมมัน
  ไม่ขึ้น report รายงานว่าขายไปกี่ชิ้น ลองจับจากไฟล์ยอดขาย / allocate / transaction ได้ไหม"*). Of the
  three files only two carry product codes, and the Transaction Inquiry file is header-level, so it
  cannot. The **allocation file can** — one row carries date · line · shop · product · quantity — so
  `parseAlloc` now also writes `PROMO.ord["YYYY-MM-DD|lineKey"]`, the same shape and the same
  `pmCodeSet` filter as `PROMO.sales`, keyed with **`dsLineKey`** (`209611`, not the displayed
  `CT11`) or the two maps would not meet. Three rules: it is a **separate map and the two are never
  added** — the allocation file dates a row by the order's creation day and the sales file by the
  invoice day, which measured agree on only 46.7% of orders, so one sum would count an order twice;
  the page therefore shows them as **two columns**, ทำได้ (from bills) and **📦 คีย์ขายไปแล้ว** (what
  the reps keyed), and says in as many words not to add them. Quantities go through `alPcs`, so a
  row whose pack size cannot be read is **counted and reported, never guessed at 1**. And it is
  accumulated **before** the line that skips rows with no GIN — goods keyed but not yet picked have
  still been keyed. When the sales file covers no day of the range the table says so out loud and
  points at the other column, instead of leaving a page of zeroes that reads as "sold nothing".
  `api/promo.js` writes **one `PROMO.items[id]` per call**, rebuilds the record field by field
  (so nothing unexpected can be smuggled into the state), takes `by`/`byName` from the verified
  claims, **never touches `PROMO.sales`** — a promotion must not be able to delete a month of sales
  readings — and only a `manager` may delete. Prove it with
  **`node test/browser/promotrk.test.cjs`** (81 checks, self-contained with made-up codes; 84 with
  the real file via `DCODE_DAILY=/path/Sales_....xlsx`, which never enters the repo). Seven promotion types share one record shape
  (`PRO_TYPE`); every monthly report, whatever the promotion, reduces to the same row —
  route → PJP/Base · Target · Actual · %Achieve · money — so results are stored once as
  `PROMO.res["promoId|routeCode|lineKey"]`. The manager ingests a report by **pasting the table
  straight out of Excel or Power BI** (`prRead`/`prApply`): the route column is detected, the
  other columns are guessed and confirmed. When there is no table to copy, only a **screenshot**,
  the same dialog reads the numbers out of the image (`ocrRead`/`ocrToGrid`/`ocrTrim`, Tesseract
  vendored in `public/vendor/ocr/`, ~8 MB, lazy-loaded only when used like jszip). OCR can be
  wrong, so nothing is ever saved straight from it: every preview cell is editable and the cells
  it got wrong are highlighted (`prCellBad`). Its four measured rules — upscale to ~2800px,
  **never** threshold to black and white, rebuild the table from word *coordinates*, and take the
  column boundaries from the *data rows only* — are in `HANDOFF.md` §5 with the numbers behind
  them. Prove it still reads the owner's real reports with
  **`node test/browser/ocr-promo.test.cjs`** (36 checks, needs `npm i --no-save playwright-core`;
  40 with the reps’ real order screenshots via `SP_OCRSHOT=`, which never enter the repo).
  Slide images and report screenshots both go to their own `bd-promoimg-*` blobs
  via `api/promoimg.js` — never into the state; the state keeps only the URL
  (`PROMO.items[id].imgs` for slides, `.reps` for the report a result was typed from).
  **Each promotion opens a 📊 Report รายสาย** (`pmTrackHtml`/`pmRepRows`/`pmShopRow`), rebuilt
  26 Nov 26 to the shape of the Excel the reps have always read — **สาย · เป้า (ร้าน) · ทำได้ ·
  %Achieve · ส่วนต่าง · เงินรางวัล** and nothing else; the owner asked for *"ทำเทมเพลตออกคล้าย ๆ เดิม
  … แค่ทำให้ดูสะอาดตา และ Text น้อยกว่านี้"*, so the old `📊 ผลงานรายสาย` table below it was removed
  rather than left to say the same thing twice. **ทำได้ is computed live** from `PROMO.sales`: the
  number of shops that bought the main codes up to a **threshold that comes from the prize step**
  (`pmSteps` — `pay[].pcs`, e.g. บรีส 9 ชิ้น / 15 ชิ้น), so the step chips re-count the whole table.
  **เป้า always prefers the official figure** the manager pasted in (`PROMO.res[...].tgt`); only when
  there is none does it fall back to `tgtPct% × pmMP(route)` and it is then tagged **(ประเมิน)**.
  That fallback is a fallback **on purpose**: measured against the owner's real files, CT11 has
  **239 active M&P shops** while Unilever's own report set that route's target at **77 in one round
  and 82 in the next** (31% and 34%) — the target is allocated per round, not derivable, so the page
  must never present the computed number as fact. Prize money works the same way: the official
  `money` wins, otherwise "reached 100% of target ⇒ that step's `sm`", tagged (ประเมิน). A rep's
  **promo card** shows the same live figure for their own line when no official report exists yet,
  because the owner's purpose for all of it was *"ไว้ให้เซลล์ตรวจสอบยอดเงินรางวัลของเดือนนั้น ๆ"*.
  Tapping a route expands **the shops themselves** (`rows[ln].sh`, which `pmTrack` now returns —
  in memory at render time, never stored): shops that have **not** passed come first with
  *ขาดอีก N ชิ้น*, since that is the list a rep acts on, capped at `PM_SHOPMAX` (60) inside a
  scrolling box because one route has hundreds of shops.
  **`pmMP` counts M&P shops per route from `PJP.out`** (`t` = Outlet Subtype Name, `rt` = route) and
  memoises. Its status test must be **`/^active$/`** — `/active/i` matches *"Inactive"*, which
  silently counted closed shops and inflated every estimated target.
  **The month's promotions are seeded from `PROMO_SEED`**, read off the slides Unilever sends;
  November 2026's seven are in there (Hit of the Month วาสลีน · BW Extra ซิตร้า FO79 · HC Extra
  บรีสลิควิด FO20 · Eco Trophy คอมฟอร์ท FO39 · Digital Flash คอมฟอร์ทเพียวแฮปปี้ · Happy Slot
  ซิตร้า · Flash Deal ลักส์). The import is **per month** (`pmSeedLeft(m)`/`pmSeedLoad(m)`) and
  `pmMonths()` includes seed months, so a month nobody has imported yet can still be selected —
  it used to hard-code `PROMO_SEED[0]` and offer October for ever.
  **📅 December 2026 is in there too — 7 slides, and they are 8 promotions, not 5 and not 7**
  (owner, 1 Dec 26: *"ทำไมมันขึ้นแค่ 5 โปรโมชั่น ทั้ง ๆ ที่มี 7 ตัว"*). Measured off the seven real
  slides: **slide 1 = HC1 + BWPC1 · slide 2 = HC1 again + HC2 · slide 3 = BWPC1 again + BWPC2** ·
  slide 4 = FOODS · 5 = BW Extra · 6 = HC Extra · 7 = Eco Trophy. So the files repeat two sets and
  the distinct count is **HC1 · HC2 · BWPC1 · BWPC2 · FOODS · BW Extra · HC Extra · Eco Trophy = 8**.
  **The first reading of the slides folded the four HPC sets into one record, and that was wrong** —
  not only by his count: `pmTrack` takes **one `min` (pieces per shop) per promotion** while the four
  sets are **18 / 9 / 18 / 9 ชิ้น** with targets **35 / 30 / 35 / 30 %**, different free goods, and
  `PROMO.res` stores the manager's official target per promotion id — merged, the report is
  meaningless and a 🎯 ตัวกระจาย slip (`CSTOCK.slips[sid].pm`) cannot be linked to one set. They are
  four separate seed records now, named `… : HPC — HC1` … `— BWPC2`.
  A slide that shows two sets is listed in **both** records' `imgFile`, which already works:
  `pmFileHit` requires uniqueness **only on its loosest tier**, so an exact filename returns every
  promotion that claims it and `pmAttOne` attaches the one upload to all of them.
  The month's set is genuinely different from November's: **no Hit of the Month, no Flash Deal, no
  Digital Flash Deal, no Happy Slot** — Unilever did not send those slides, so they are **not in the
  seed and must never be invented**. Eco Trophy is วาสลีนกลูต้าไฮยา 70 มล. (นับ 2 ชิ้น · 33% ·
  50,000 ร้าน) and FOODS is 24 ชิ้น · 40% · cap 2 เซ็ตต่อร้าน.
  ⚠️ **The slides give main product codes for only two of the eight** — HC Extra (7 codes) and Eco
  Trophy (3). BW Extra prints none at all, and the four HPC sets and FOODS print their focus items
  **by name only** (their only codes are the free goods, `k:"f"`), so six of the eight carry an empty
  main-code list and a `cond` line saying the codes must be typed in before anything can be tracked. Guessing a code would be worse than saying it is
  unknown — and the names are in MASTER, so it is tempting; do not.
  ⚠️ **A seed record that is later split leaves the old one behind**, because `pmSeedLeft` matches on
  `m + "|" + name`: the owner had already pressed 📥, so his system still holds the merged record.
  `PROMO_SUP` names such records and `pmSupOld(m)` reports them in `#pmSeedBar` with the reason and
  "ลบใบเก่านี้ทิ้งได้เลย" — **it reports, it never deletes**, because `pmSeedLoad` promises in its own
  dialog that existing promotions are not touched.
  **🔢 …and that is what "ทำไมมันขึ้น 9 ตัว ผมอัพไปแค่ 7" was** (owner, 3 Dec 26: *"ฝากเช็คโปร
  ตัวกระจาย ทำไมมันขึ้น 9 ตัว ผมอัพไปแค่ 7 ตัวเองนะ ระบบอ่านซ้ำผิดพลาดหรือเปล่า"*). **It read nothing
  twice, and saying so plainly was the point.** Measured on his own seven December files: the seed
  holds **8 sets across 7 slides**, because **slides 1 · 2 · 3 each show two sets** (1 = HC1 + BWPC1,
  2 = HC1 again + HC2, 3 = BWPC1 again + BWPC2) — so **3 of the 7 files are claimed by two sets**
  while **2 of the sets (HC1 · BWPC1) are printed on two slides**. Those are two different counts and
  must not be quoted as one. The 9th card is the **merged `CT COMBO DRIVE ธันวาคม'26 : HPC` record**
  he had already imported before the four HPC sets were split, which `PROMO_SUP` has named since
  1 Dec — the banner **was** firing. It sits above the card list, and he reads the cards, so he never
  connected the two. **A warning nobody reaches is not a safeguard** (the same lesson as the dcode
  stock log that reported the damaged rows all along): the ⚠️ is now **on the card itself** (`pm-old`
  + `.pm-oldbar`, amber top border) and the group header states how many of its promos are stale
  (`🎁 Combo Drive · 6 โปร (เป็นใบเก่าที่ควรลบ 1 ใบ)`), so the count on screen can no longer read as
  "the system double-counted". Three rules: the ribbon says **ห้ามใช้ใบนี้ and every role sees it** —
  the merged record carries one `min` (18) for four sets that are 18/9/18/9, so anyone who trusts it
  reads a wrong figure (ไม่รู้ ≠ ใช่) — while the **"ลบ" instruction is `pmCanEdit()`-gated** and
  `#pmSeedBar` stays manager-only, because a rep cannot delete and a refused action is not shown;
  the reason text comes from `PROMO_SUP` itself, never written twice; and the real 8 are **never
  deleted for him** — the system reports, the person presses 🗑. Prove it with §9.5 of
  **`node test/browser/promotrk.test.cjs`** (81 checks). ⚠️ Verified by reverting each guard:
  the card ribbon fails 3 checks, the group-header count 1, and the `pmCanEdit` gate 1.
  Two measured changes against November worth knowing: HC Extra keeps the same 7 บรีสลิควิด codes
  but its colour rule moved from **สีแดง + 2 สี** to **เฮฟเว่น + 2 สี**, and HC2's free goods
  (65545207) and BWPC1's (65769637) are codes the depot already knows from October.
  **📎 Attaching the slides matches on the FILENAME, and that is what "มันอ่านไม่เจอ" was**
  (owner, 1 Dec 26, holding `แนบสไลด์แล้ว 0 รูป · จับคู่ไม่ได้ 7 ไฟล์`). **The reader was not
  broken**: `pmAttach` pairs each file against the `imgFile` list of the promotions *already in the
  system*, and December's promotions were not in the system yet, so the seven files had nowhere to
  go. Tell him that rather than "fixed the OCR". Two layers now: the seed above carries December's
  real filenames, so 📥 ใส่ให้เลย then 📎 แนบสไลด์ attaches all seven by itself; and a file that
  still matches nothing is **never thrown away** — it is held in memory (`PM.att`, never state,
  never synced) and listed with a thumbnail and a promotion picker, and **nothing is uploaded until
  a person presses the button** (the OCR rule: the system reads, the human confirms).
  `pmFnKeys` matches in three widening steps — full name, name without extension, then letters and
  digits only (which absorbs the ` (1)` a browser adds on a re-download) — and **the loosest step
  is accepted only when it points at exactly one promotion**; ambiguous goes to the picker, never
  to a guess.
  **🎯 …and a ตัวกระจาย special order is the same thing as one of these promotions** (owner, 1 Dec
  26: *"ตัวกระจาย และออเดอร์พิเศษคือเรื่องเดียวกัน … ออเดอร์พิเศษที่เป็นหมวดตัวกระจาย จะเป็นราย
  โปรโมชั่นในเดือนนั้น ๆ … ให้แอดมินกดสร้างแล้วเลือกได้ว่าจะตั้งเป้าของโปรโมชั่นตัวกระจายไหน แล้วฝัง
  เงื่อนไขการซื้อและรายละเอียดไว้ได้ อัตโนมัติไปเลย"*). It checks out against November's real data:
  the 19 Nov slip's ซิตร้า 320มล 4 สูตร are exactly BW Extra's `65691961/63/65/67`, the ลักส์
  450มล pair is Flash Deal's `65724220 → 65724222`, and the ซิตร้า 10ML pair is Happy Slot's
  `65786539/65786541` — so the two sides join on **product code**, with nothing to guess.
  The link is **one field `pm` on the slip record** (`CSTOCK.slips[sid].pm`), not a new section:
  `api/save.js` already merges a slip whole with `newestByUp` (the `g` and `fx` lesson), so no merge
  change was needed. `cstPmHtml` shows the picker **only on a 🎯 ตัวกระจาย slip**, 📥 fills the
  promotion's **main** codes into the form (`k:"f"` free-goods codes are never filled, existing rows
  are never overwritten, empty rows are reused before new ones are added, and the quantity stays the
  human's to type), `cstSlipEdit` **must read `pm` back** or saving an edit drops it — the exact bug
  `g` once had — and a slip that is not type D stores `pm:""`.
  `spPmBandHtml` then puts one band on every tab of the slip: the promotion's name, its buy→free
  mechanic and cap, the comparison, and a `<details>` holding the codes, the conditions and the
  slides (native `<details>`, so opening it never redraws the frozen tables).
  **The comparison is the owner's own question** — *"รหัสสินค้า และจำนวนเซตการขาย"* — and `spPmChk`
  answers it in four parts, all read-only: codes that match, codes in the slip that are **not** in
  the promotion, the promotion's **free-goods** codes kept in a separate pile (they are not "extra"),
  and the promotion's codes the slip does not carry. The set count is **pieces per code, summed,
  then divided by the promotion's set size** — `min` first, else the first number in the mechanic
  text, tagged *(อ่านจากกติกาในสไลด์)*. A code whose case size is unknown makes the set count
  **null with the reason on screen**, never a guessed 1, and a promotion whose slide states no set
  size says so instead of printing 0 (ไม่รู้ ≠ ศูนย์).
  **An unlinked slip is not left blank either**: `spPmGuess` looks for the promotion whose main
  codes the slip's codes match and **names it**, with the hit count — exact codes only, shown to the
  admin alone, and **never saved on its own**; the person still presses ✏️ แก้ไขใบ. A promotion that
  was deleted reads as "not linked", never an error that stops the slip opening.
  Prove all of it with **`node test/browser/promolink.test.cjs`** (93 checks, self-contained with
  made-up slip codes — the repo is public; it also measures the band at 390px).
  Rules: `HANDOFF.md` §5.
  The tab bar itself is rendered from **`TAB_GROUPS`** (`renderTabs`/`switchGroup`): 12 groups,
  each holding one or more pages, role-gated per page. Adding a page means adding it to that
  table — never add a hand-written `.tab` button back into the markup. Retiring a finished
  feature means removing its entry there and nothing else: the eB2B opening contest ended in
  Sep 26, so its group is commented out, while `ebView`, `renderEB`, `parseEB` and the stored
  `EB2B` data all stay and keep merging — put the line back and it returns with its history.
  **🎯 ตัวกระจาย (then named 🎁 โปรโมชั่น & เงินรางวัล) was hidden the same way on 18 Nov 26 and
  brought back on 24 Nov 26**
  with the tracker above — nothing had to be restored, because hiding only ever removed the entry
  from this table. Its two pages carry an explicit `role:["manager","sales","sup"]` array, which
  `tabOk` needs for a team role to see them at all. The dcode test counts the main site's groups,
  so that number moves with this list.
  **🗂 Above it sit four big buttons** (`TAB_SUPERS`/`tabSupOf`/`switchSuper`, `#tabSup`), because
  12 groups in one row no longer fitted on anything (owner, 28 Nov 26: *"ตอนนี้หมวดด้านบนสุดมันเยอะ
  มาก ช่วยจัดเรียงหน่อยได้ไหม เสนอมาก่อนว่าจะจัดแยกแบบไหนดีให้ไม่งง ใช้ข้อมูลที่แจ้งไป"*; he chose
  this of the options offered). **The split is his own vocabulary** — 🛒 ซื้อเข้า **1st Sale**
  (การสั่งของ · สถานะออเดอร์ (ซื้อ) · สต็อก) · 🚚 ขายออก **2nd Sale** (ยอดขาย · สถานะออเดอร์ (ขาย) ·
  ออเดอร์พิเศษ · DT Discount) · 🎯 งานเซลล์ หน้างาน (PJP · KPI · ตัวกระจาย · ร้านใหม่ · eB2B) · 📎 อื่น ๆ
  (ราคา & ทุน · ปฏิทินงาน · DCODE) — the same two words `saleScopeHtml` teaches on the two
  order-status pages, so the tab bar and those banners cannot contradict each other.
  **Nothing was removed: all 13 groups are still there**, one level down. Four rules:
  the lit button is **derived from `CURTAB` through `tabSupOf`, never stored** (a separate variable
  would disagree the moment anything else switched page — this is the opposite of the `PJ.ym`/`PJ.d`
  and `SP.cm`/`SP.day` cases, which really are two questions); a group that is in no bucket falls
  through to **อื่น ๆ**, so adding one can never make it disappear; a bucket with nothing left for
  that role or that site is **not rendered at all**, and with fewer than two buckets the row hides
  itself; and the calendar's red badge is written to **both** `#planBadge` (the bucket) and
  `#planBadge2` (the group), or outstanding work would be hidden one level down.
  📱 On a phone the row is a **2×2 grid, not a scrolling strip** — measured at 390px, the fourth
  button sat half off the right edge, and this is the top level of the whole site's navigation.
  **🖱 NO TAB ROW ANYWHERE MAY SCROLL SIDEWAYS — it wraps** (`.tabs`/`.tabs2`/`.seg` are
  `flex-wrap:wrap`, owner 29 Nov 26 after an admin could not reach the right-hand groups on a
  Windows desktop: *"เป็นเรื่องสำคัญมากเวลาทำอินเตอร์เฟส ให้คนในคอมใช้ ส่วนใหญ่เค้าใช้วินโดวส์
  ไม่มีแทร็กแพด เขาเลื่อนซ้ายขวาเหมือนที่ผมใช้ไม่ได้ ผมใช้แมค M1"*). All three rows used to pair
  `overflow-x:auto` with a **hidden scrollbar** (`scrollbar-width:none` +
  `::-webkit-scrollbar{display:none}`), which on Windows with a plain mouse means there is **no way
  to scroll at all**: no bar to drag, the wheel only moves vertically, no two-finger swipe. It works
  on a Mac and on a phone, which is why nobody saw it. Measured on the flat 12-group row before the
  fix: it needs **1,705px inside a 1,136px box**, so **4 groups sat past the right edge**
  (📋 สถานะออเดอร์ (ขาย) · 📦 ออเดอร์พิเศษ · 🗓 ปฏิทินงาน · 🏪 ร้านใหม่ของฉัน), the last one
  **569px** past it, and `elementFromPoint` at its centre returned **nothing** — genuinely absent,
  not merely awkward. **A bigger monitor does not help**: the page frame is capped, so 1512px
  measures identically; at 390px 9 of 12 were unreachable. `html{overflow-x:hidden}` is what the
  `overflow-x` was there for, and wrapping removes the need for it. **Never write
  `scrollbar-width:none` beside `overflow-x:auto` again.** Tables (`.tblwrap`/`.cst-tw`/`.dci-bars`)
  keep their native scrollbar and so are draggable with a mouse — they are the exception, not the
  pattern. `layout.test.cjs` now asserts, for the owner, an admin and a rep at 1280 / 1100 / 390px,
  that every tab button is inside its row, that `overflow-x` is not `auto`, and that
  `elementFromPoint` on the last button hits that button.
  **✅ Every account has the buckets — the date gate is retired** (`tabSupOn()` returns true).
  It was phased: built 28 Nov 26 for the owner, opened to admin1–4 on 29 Nov (below), and opened to
  **everyone** later the same day when he asked for it ahead of schedule — *"ปรับหัวหมวดหมู่ฝั่งเซลล์
  และของทุกแอคเค้าให้เป็นหมวดหมู่ใหม่ได้เลย 1st sale 2nd sale"*. `TAB_SUP_FROM` is kept only as the
  record of where the date came from; **nothing reads it**. To phase a rollout again, put the date
  line back in `tabSupOn` — never edit `TAB_SUPERS`.
  The history below is why the gate existed and why it moved, and the lessons still hold.
  **⏳ It originally waited for the SALES SIDE until 1 Dec 26** (`TAB_SUP_FROM`, owner
  27 Nov 26: *"เพื่อไม่ให้คนใช้งานจริงงง ช่วยปรับของฝั่งเซลล์ ซุป แอดมิน ให้กลายเป็นหมวดย่อยตามเดิม
  ไปก่อน เดี๋ยวค่อยปรับใหม่เป็นแบบที่เราทำกัน (1st 2nd หน้างาน อื่นๆ) วันที่ 1 ธค.2026 แทน"*). Until
  then a rep, the supervisor and the team roles got the **old flat row of all 12 groups** — which
  wraps, so nothing was out of reach either way.
  **⚠️ The admins were moved off that gate on 29 Nov 26 — every `role:"manager"` account got
  the buckets at once**, not just `bdOwner()`. The owner opened the main site on an admin's Windows
  machine and found the old row still there: *"ทำไมในเวปแอดมิน หัวข้อมันยังเป็นแบบเดิม ผมเปิดจาก
  เครื่องผมมันเปลี่ยนแล้ว แต่ไปเปิดเครื่องแอดมิน Refresh หลายรอบ ก็ยังไม่เปลี่ยน … แก้ส่วนนี้ด่วนเลย
  ผมจะให้แอดมินทำงานต่อ"*. **It was never a cache problem** and saying so was important: `bdOwner()`
  admits role `manager` **and** id `manager`, so admin1–4 fell through to the date gate and no number
  of refreshes could change that. This is the same lesson as `/admin` the day before — **`bdOwner`
  is for the owner's own reports, never for the admins' routine work** (see the 🧑 section). The
  four of them are the people reviewing these pages with him, so the gate is now `role==="manager"`.
  **⚠️ The ADMIN SITE is exempt and already uses the buckets** — the owner found the reason himself
  the next day: *"เข้าหน้าเวปแอดมิน แล้วมันคลิ๊กเลื่อนหมวดไปออเดอร์พิเศษไม่ได้ ช่วยปับให้เฉพาะฝั่ง
  แอดมิน แบ่งแยกหมวดแบบ manager ได้เลย"*. Measured at 390px: `/admin` has **8 groups in one row,
  964px wide inside a 362px frame**, so 📦 ออเดอร์พิเศษ sat **271px past the right edge** and
  `elementFromPoint` on it returned `MAIN` — genuinely invisible and un-tappable, not just awkward.
  With the buckets the admin site is 3 buttons of 2–3 groups each and everything fits.
  Three rules survive the retirement: gating this **hides the row only** — the whole `TAB_SUPERS`
  table, `tabSupOf` and `switchSuper` stay untouched, the same way retiring a feature only removes
  its line from a table; any date compared here is read through **`ymdOf`, never `toISOString()`**
  (the depot is on UTC+7, so a UTC read would still say 30 Nov at 06:30 on the 1st); and a test
  that reads the calendar's red badge must accept **either** `#planBadge` (the bucket) or
  `#planBadge2` (the group), since which one exists depends on whether the row is shown.
  **Every date / round / month picker carries ◀ ▶ step buttons** (`.dstep`, `selStep`/`dateStep`/
  `keyStep`/`ordStep`/`pjStep`) — the owner asked for the PJP one everywhere. ◀ always means
  *older* and ▶ *newer*, so a `<select>` whose options are filled newest-first (most of them, they
  use `.reverse()`) must carry **`data-rev="1"`**; one filled oldest-first (quarters) must not, and
  `#keySel` sets the flag per period in `initKeys`. `selStep` never reimplements a handler: it
  moves `selectedIndex` and dispatches `change`, so it is exactly a dropdown pick and **cannot
  touch data**. Prove both with **`node test/browser/datestep.test.cjs`** (78 checks, including a
  byte-for-byte comparison of every stored blob before and after every button on every page).
  **📦 A quantity is "N ลัง M ชิ้น" or plain ชิ้น — never a fraction of a case, anywhere on the
  site.** The owner has said it three times and the third was impatient (28 Nov 26: *"ช่วยปรับเลขที่
  ขึ้นโชว์ ที่เป็นทศนิยมให้เป็น ...ลัง....ชิ้น เหมือนเดิม จุดนี้เจอหลายรอบแล้วนะ … ทั้งเวปเลย เพราะเรา
  ดูจำนวนเป็นแบบ ลัง ชิ้น หรือ ชิ้น สองแบบนี้เท่านั้น"*). The files mix ลัง/แพ็ค/ชิ้น in one row, so
  the arithmetic is done in **pieces** and split back at the very end — and the split is made **per
  product code with that code's own case size, then added**, never by summing fractional cases and
  dividing once, which gives a number nobody can pick stock against. Helpers: **`spCsTxt(cs,pc)`**
  for a quantity, **`spDiffTxt(dw,dp)`** for a difference (ลัง and ชิ้น carry their own sign and are
  never collapsed into one number), `alSplit`/`alQtyTxt` for pieces→ลัง/ชิ้น, `otQty`/`otCsCell` on
  the order-status page. Leftover pieces **can add up to more than one case** across codes — that is
  correct and must not be divided again. A row whose unit cannot be read is **counted and named**,
  never guessed at 1; a stored figure that cannot be split back says so with a `*` and a banner.
  Column headers therefore read **จำนวน / เป้า / คีย์จริง**, not "(ลัง)", since the cell carries both
  units. Prove it on the pages that touch quantities with the `ลัง` assertions in
  **`ordtrk.test.cjs`** and **`spord.test.cjs`**, which fail on any `\d+\.\d+ ลัง` reaching the screen.
  **🔢 …and "per code, then add" is not advice — it is where the rule is broken by accident**
  (owner 29 Nov 26, off two screens: *"คุณหารสินค้าไม่ลงลังหรือเปล่า ทำไมจำนวนแปลก ๆ"*). What he
  saw was **"3 ลัง 225 ชิ้น" · "12 ลัง 380 ชิ้น" · "27 ลัง 316 ชิ้น" · "558 ลัง 998 ชิ้น"** — a
  leftover many times a whole case. **No figure was wrong; the splitting was.** Three places added
  the two columns `w` (whole cases) and `p` (leftover pieces) **separately across rows**: one
  order's leftover is under a case, but fifty orders' leftovers are hundreds of pieces. The fix is
  the rule above, applied at the point of aggregation: accumulate **pieces per product code** and
  call **`spMapSplit(pcsByCode, packByCode)`** (or `spPcsSplit`, which looks the case size up)
  **once at the very end**. Fixed in `spNoSum` (via **`spNoFold`**), in `spAllOut`'s per-day and
  per-line totals, and in 📊 รายงานใบนี้, which also stopped summing the per-day splits.
  **Three rules this exposed.** ① **Folding must never change which file a figure came from.**
  "The sales file wins over the picking file" still holds, so `spNoFold` may use the picking file's
  per-product list to re-split only when **the split reproduces the ลัง/ชิ้น that order already
  states** (`spNoSame`) — an actual check, not an intention. An order the two files disagree on is
  **left exactly as it was** and counted; an order with no product list keeps its raw ลัง/ชิ้น,
  carries a `*` and is named in a footnote. ② **Leftovers of different codes still never re-divide**
  — 9 pieces of a 12-pack plus 3 of a 6-pack is 12 pieces and **not** one case, so a leftover at or
  above some code's case size can be correct and must be left alone. ③ The suite now reproduces his
  own figures (20 orders of 1 ลัง 7 ชิ้น reads **31 ลัง 8 ชิ้น**, not 20 ลัง 140 ชิ้น) **and asserts
  the piece total is unchanged** (380 either way) — proof that only the presentation moved.
  **🔢 …and the fourth round found the rest of it: a TOTAL across products has no ชิ้น**
  (`spSumTxt`, owner 29 Nov 26: *"ยังคงมีแบบ 44 ชิ้นอยู่ดี … ครั้งหน้าผมต้องไม่เห็นหน่วยมั่ว ๆ
  แบบนี้อีกแล้วนะ คุณเทียบสินค้าและหน่วยจาก product master file ที่ผมเคยส่งให้คุณได้ มันมี
  แพ็คไซส์อยู่"*). **Measured first, and the measurement cleared the per-product rows**: his
  `Product_Master_26112026.xlsx` and his allocation file state the **same Pack Size on all 526
  codes** — 65786539/65786541 = **72**, 65724220 = **8**, 65691963 = **12** — so *"ขาด 44 ชิ้น"* on
  a 72-piece case was right. What was garbage were the lines around it: **"ขาด รวม 1 ลัง 46 ชิ้น"**
  (44 pieces of a 72-pack + 1 ลัง 2 ชิ้น of a 12-pack), **"เกิน รวม 7 ลัง 45 ชิ้น"** and
  **"คีย์เกินตั้งต้นในใบ 228 ลัง 83 ชิ้น"** — 83 pieces when the biggest case in the slip is 72.
  **The rule: a quantity spanning more than one product code prints ลัง only, plus "+เศษ"** when
  some code still has a remainder; the remainder itself is shown per product, where it is
  actionable. One code still prints ลัง + ชิ้น exactly. Every multi-product figure goes through
  `spSumTxt` — the band's five cards, the per-line chips, 📊 รายงาน's four cards and its daily
  rows — and **📋 ต้องทำอะไรต่อ counts รายการ in its headings** instead of a fake total.
  **Pack size has one owner: `spPsOf`, which reads `MASTER.det[code].ps` first.** Pieces used to be
  accumulated with the *file's* Pack Size (`spBackDay`, `spBackChkPcs`, `spAllOut`) and split back
  with the *master's* — identical today, but a drift would have made every figure on the row wrong,
  so all four now call `spPsOf` first and fall back to the file. Each product row also **prints the
  case size it used** (`ลังละ 72 ชิ้น`), so a wrong one is visible rather than inferred. Prove it
  with §18 of **`node test/browser/spord.test.cjs`** (630 checks), whose fixture reproduces
  *1 ลัง 46 ชิ้น* exactly and whose picking file deliberately states a **wrong** pack size (24 for a
  72-piece code) to prove the master wins in both directions.
  **📦 …and the price files state it too, so NEVER ask the owner for a case size** (`prPkOf`/
  `prShrOf`, owner 29 Nov 26 after being asked whether ซิตร้า is 8 or 12 to a case: *"1 ลังมี
  12 ขวด ดูจากใน product master file สิ ไม่น่าต้องถามผมนะ เคยแจ้งไปแล้วรายละเอียดสินค้าอยู่ในนั้น
  จับจากรหัสแล้วหาร quantity ได้เลย bum huasuer อะไรก็มีบอก"*). The หัวเสือ file has carried
  **J = `Pack/CS`** and **K = `Inner Pack`** all along, stored as `it.p` / `it.ip` by `parseHuasuer`
  and never read for units. The order is now **MASTER → price file → picking file**; `alShrink`
  keeps reading the name first (measured 100% on the real file) and falls back to `it.ip` only for
  names it cannot read, so nothing that resolved before changes. Measured across the 8 codes of the
  real ตัวกระจาย round, three sources agree: Pack Size, the price file's J, and the master's own
  **Gross Weight/CS ÷ Gross Weight/PC** (4.859 ÷ 0.4043 = **12.02** · 4.48 ÷ 0.56 = **8.00** ·
  2.592 ÷ 0.0355 = **73.01**). ⚠️ The answer is always in the files — look it up, do not ask.
  **📅 Never build a calendar date with `toISOString()`** (`ymdOf`/`ymOf`, owner 27 Nov 26:
  *"ปุ่มนี่กดไม่ไป ปรับแก้หน่อย"*). It converts to UTC, and every phone in the depot is on UTC+7,
  so a date taken from **local midnight** is a day out *every time*: measured under
  `TZ=Asia/Bangkok`, `spStepDay(+1)` from the 23rd returned the 23rd and `spStepDay(-1)` returned
  the 21st — ▶ appeared dead and ◀ skipped a day. On a real instant it is a day out whenever local
  time is before 07:00. **The test machine runs in UTC, where all of it works, so nothing caught
  it** — `datestep` and `spord` now create their browser context with
  `timezoneId:'Asia/Bangkok'`, and `spord.test.cjs` asserts each step moves exactly one day across
  a month boundary. Everything that wants "the date on the user's calendar" goes through `ymdOf`.
  The one correct use that stays is a date built with `Date.UTC(...)` and read back with `getUTC*`
  (the Excel serial converter and the PJP calendar): both sides are UTC, so they cannot drift.
  **The same trap bit the TESTS on 28 Nov 26**: four fixtures in `spord.test.cjs` built "today"
  with `new Date().toISOString().slice(0,10)` while the browser context runs in `Asia/Bangkok`, so
  from 17:00 UTC onward the fixture's "tomorrow" was the app's today and three checks failed — on
  the committed code, with nothing changed. A test that only fails in the evening is worse than no
  test: they go through **`ymdOf`** now, like the app.
  The **📥 สถานะออเดอร์ (ซื้อ)** tab group (`renderPsi`/`parsePSI`) answers the other half of the
  question: *what did we order from Unilever, and when did it reach our warehouse?* The owner asked
  for it on 27 Nov 26 — *"หมวด สถานะออเดอร์ (ซื้อ) โดยวางไว้ตรงกลางของ การสั่งของ และ สต็อค ส่วนตัวเดิม
  ที่ชื่อซ้ำ ให้ปรับเป็น สถานะออเดอร์ (ขาย) … จับรหัสสินค้าที่สั่งได้หัก drop ออกไป แล้ว match ให้เข้ากับ
  สถานะของไฟล์นี้"* — so the group sits between 🛒 การสั่งของ and 📦 สต็อก, and the older group was
  renamed **(ขาย)**. **The page keys (`CURTAB`) did not change**: the new one is `psib`, the old one
  is still `otrk`; renaming a key would break every remembered tab and history entry.
  **It reads TWO formats of the same report and both must keep working** (`parsePSI` dispatches on
  `Stock Type` + `Received Date`, headers the old file does not have): the depot's original
  **`PSI_ddmmyyyy.xlsx`** (sheet `Export`, 31 columns) and dcode's **`PSI_Detail_Report_N.xlsx`**
  (same sheet, 24 columns), which the owner sent on 26 Nov 26 — *"ไม่แน่ใจว่าไฟล์นี้ต่างจากไฟล์เดิม
  ยังไง แต่ถ้ามันครบกว่าใช้ไฟล์นี้แทนได้เลย"*. Measured on his two real files of the same period:
  the **bought** side is identical — 28 invoices, 137 codes, 192 (invoice|code) pairs with **0
  differences**, NIV 7,147,655.35 and GSV 15,163,688.25 to the satang — and the detail file carries
  **43 more rows, all `Stock Type = Free`** (3,071 cases, GSV/NIV 0): the free goods.
  🔴 **The old file does not merely omit them — it folds them into the same quantity.** Measured per
  (invoice|code), all **192/192** pairs have old `Received Qty (CS)` = bought + free, and **0** equal
  the bought figure alone (code 64329248 on invoice 3106016228: old 134 = 67 bought + 67 free;
  11,155 + 3,071 = 14,226 = the old file's own Total). So the reconciliation used to read
  "เข้าคลังแล้ว 134" against "ต้องได้ 67" and print ✅ เข้าครบ with a phantom surplus — part of the
  "ตัวเลขมันมั่วซั่ว" the owner reported. **The detail file is therefore not just fuller, it is the
  only one that answers this page's question correctly**, and a key already read from it (`dt:1`)
  **must not have its quantities overwritten by the old format** (`pickGin`'s "the side that knows
  more wins"); the old file may still add days and codes the detail file never covered, and says in
  the log what it left alone. Free goods are stored as **`fr` on the existing record** (never a new
  section), are **never added into `cs`** — the `pmCodeSet`-era rule that free and sale goods are
  never summed — and a row that is free-only must not read as "received, 0 cases" (`psiPaid`,
  `psiWin`/`psiFrFor`). An unreadable `Stock Type` is kept as a sale row and **reported**
  (the `parseStockDcode` rule). The detail file has **no `Total` row** (only `Applied filters:`) and
  **no `UOM` column**, but carries both (CS) and (Pcs); measured, every row is in cases with
  `Variance` 0, `Document Number` is 1-1 with the invoice (28/28), `Site Code` has one value, and
  `GSV − Discount = NIV` on all 235 rows.
  Every claim below was measured on the owner's real file before anything was written
  (194 rows, 28 invoices, 137 codes):
  **the last two rows are not data** — a `Total` row and an `Applied filters:` row, exactly like the
  dcode daily sales file, and both are skipped *and reported*; `Received Qty` equalled `Invoice Qty`
  on all 192 real rows with `Variance` 0 everywhere and no row in pieces (UOM is `CS` throughout) —
  but the reader still handles both and **reports** a variance or a pieces row rather than hiding it;
  **the key is the Invoice RECEIVING date**, not the day the centre invoiced, because the question is
  "when did it reach our warehouse" (measured: same day 56 rows, +1 day 136, never further); and
  **one code can arrive on several days** (43 codes came more than once, 42 of them on different
  days), so `psiGot` sums every round from the order date onward and names the latest.
  It is stored in the main snapshot as `PSI.rows["YYYY-MM-DD|code"]` + `PSI.days["YYYY-MM-DD"]`,
  **not** a side blob: measured, 10 days is 15 KB ⇒ ~44 KB a month, the same order as `STOREDAILY`
  and nothing like `ordtrk`'s 0.5 MB a month — and living in the same snapshot is what lets the
  receive-date badge read live with no second fetch. A PSI export can be filtered to part of a
  period, so a new upload **writes only the keys it carries** and says so (the `parseDailyDcode`
  rule); a header it needs that is missing **throws and stores nothing**.
  **📅 Two dates, two questions, and the page must never swap them** — the owner set this out
  himself on 28 Nov 26: *"สองส่วนนี้คือวันที่ตัวเลขนับเป็นยอดซื้อ กับวันที่ของพวกนี้เข้าคลัง
  มันแตกต่างกันบางวัน … ยอด 765k วันที่ขึ้นโชว์ในรีพอร์ตหน้าประวัติการสั่งของคือวันที่ 16 แต่วันที่
  ของเข้าคลังคือ 17 และยอดซื้อเข้าวันที่ 20 ของเข้าคลังมาแยกกันวันที่ 20/21"*. Every word checks
  out against his real file: 16 Nov (765,785) → 17 Nov whole · 18 Nov → 19 Nov whole ·
  **20 Nov → 20 Nov 1,042,436 + 21 Nov 1,166,010** · **24 Nov → 24 Nov 1,067,296 + 25 Nov
  1,696,768**; over the file, same day 70 rows, +1 day 165, never further.
  **`cr` (the centre's invoice date) is the day the money counts as a purchase** and keys
  📥 ของเข้าคลัง (NIV) on ประวัติการสั่งของ; **the receiving date keys `PSI.rows` and tab ①**.
  `psiCrIdx` now also carries `by[receivingDay]`, so the split is available wherever it is wanted.
  The page is **strictly read-only** over PSI/ORDERS/POSTATUS with its state on the non-synced
  `PSIV`, and has **two sub-tabs since 29 Nov 26** (the owner: *"หมวดย่อย ของเข้าคลัง และสั่งไป
  ของเข้าหรือยัง รวมเป็นอันเดียวกันเลยก็ได้ … และปรับให้เลือกดูเป็นเดือนก่อนได้เลย ข้อมูลที่แสดง
  จะได้ไม่เยอะจนเกินไป"*). The first, **📅 ตารางรับเข้า** (`psiRounds`/`psiCalHtml`), is the
  company status board the owner asked for — *"ปรับปฏิทินให้เป็นแบบตาราง แล้ววันไหนมีของเข้าให้มี
  ยอดสีเขียว คือของครบ สีแดงคือของยังไม่ครบ ทำขึ้นเป็นตาราง % การส่งของเข้าคลัง ให้ทุกคนในบริษัท
  รับรู้"*: one row per order round — ศูนย์ออกบิล · ของเข้าคลัง (every receiving day with its own
  case count and how many days late) · ต้องได้ · เข้าคลังแล้ว · ยังค้าง · ตีคืน · NIV · **% with a
  bar, green at 100% and red below** (`psiPct`/`psiPctCol`). The % is **received ÷ due (ordered −
  Drop)**, not ÷ invoiced, because his question is "did what I ordered arrive"; a round no PSI file
  covers is a **dash, never 0%**; tapping a row opens ② for that round; every role can open it.
  Then **🔎 เช็คของเข้า** (`psiChkHtml`), the reconciliation — per code, ศูนย์สั่ง → หัก Drop →
  **ควรได้** → เข้าคลังแล้ว → **ขาดอีก** → วันที่เข้า, where `ขาดอีก` is `ควรได้ − เข้าคลังแล้ว`,
  the one number the owner wants from the page.
  **📥 ของเข้าคลัง is no longer a sub-tab of its own — it was folded in, not deleted.** Each
  receiving day of the selected round hangs under the table in a `<details>` expander built by the
  **same `psiDayOf`/`psiDayTbl` pair** the old page uses, so the two can never disagree; `psiInHtml`
  and `psiSetSec("in")` still work (the retired-tab rule — only the `PSI_SECS` entry went). The
  expander is native `<details>`, not page state, so opening one does not redraw the page. Its
  table is **that whole receiving day**, which can hold goods from another round, and the page
  says so.
  **🔎 The search is the way in** (`psiHit`/`psiChkRow`/`psiChkCols`, the owner: *"ให้มีปุ่มเสิจ
  ที่จับทั้งรหัสสินค้า ชื่อสินค้า เหมือนปุ่มเสิจในเวป ที่จับถึงตัวอักษร ให้ทุกคนเข้ามาเช็คได้ ว่า
  ออเดอร์ที่เราสั่งไป ของเข้ามาหรือยัง"*): substring on code **and** name, and when it has text the
  answer is **cross-round over the whole selected month**, because the question is "has this
  product arrived", not "did this round arrive". Three rules: rows stay **split per round and are
  never summed across rounds** (an arrival belongs to one round — `psiGotFor`), so the search table
  gains a **รอบที่สั่ง** column; the search is scoped to the chosen month and a miss must say
  **"ลองเปลี่ยนเดือน"** rather than render empty; and the result is capped at `PSI_QMAX` (300)
  rows with the count stated, since a one-character query matches everything.
  **🔎 …and on 3 Dec 26 that box became the site's ONE search rule, `bdHit`** (owner, with a
  screenshot of this page reading `เจอ 0 รายการ`: *"หน้าสถานะออเดอร์ เสิจโอโม 2600 ไม่ขึ้นสินค้า
  แต่เสิจ โอโม ปกติแล้วเจอ ปรับให้ช่องเสิจจับทุกตัวอักษรมากกว่านี้หน่อยนะ ให้ดูจากช่องเสิจของสต็อค
  ปัจจุบันได้เลย อันนั้นละเอียดสุด"*). **Measured on a real 565-name file before anything was
  written**: "โอโม 2600" is **two real codes** — `โอโม ซันชายน์ FO99 6X2600G` and
  `โอโม ซันชายน์ ฟลอรัล FO99 6X2600G` — and the literal string "โอโม 2600" occurs in **no name at
  all**, because the size is written `6X2600G`. `psiHit` did a plain `indexOf` of the **whole query**,
  so **8 of 13 realistic "brand + size" queries returned 0** (โอโมน้ำ 530 · บรีส 2500 · คอมฟอร์ท 580
  · ซันไลต์ 800 · วาสลีน 400 · ซิตร้า เซรั่ม …), which is exactly how the owner searches.
  ⚠️ **The page he pointed at is not the finest one either**: the stock page splits the query into
  words and requires them all (10 of 13 fixed), but does **not** collapse spaces, so
  "ซันชายน์ลดอับ" typed without a space finds **1 name of the 8 that exist** — the file writes the
  same phrase both ways. The finest rule was already in the repo: **`dtHit`, which the owner himself
  asked for on the DT Discount page** ("จับตัดอักษรละเอียด"), and it never returns fewer rows than
  either of the others on any query measured. So it was lifted out as **`bdHit`/`bdNorm`/`bdWords`**
  and **every product search box on the site now calls it** — 20 call sites across เช็คของเข้า ·
  สต็อคปัจจุบัน · รายงานสต็อค · คำขอสินค้า · ค้นหาสถานะสินค้า · Drop ค้าง · ขอแล้วสั่งไม่ได้ ·
  สต็อคกลาง (รายการค้าง · ใบตัดบิล · ตัวเลือกสินค้า/ร้าน) · ราคา & ทุน · รายการสั่งก่อนหมดโปร ·
  วิเคราะห์การสั่งของ · DCODE · DT Discount. Four rules: **collapse all whitespace on both sides**
  (including ` `); **every word typed must be present (AND)**, so typing more narrows;
  **each field is joined by `\u0001`** so one word cannot straddle two fields and invent a match —
  which is why `dcFind` had to pass `[o.c, o.n]` rather than the pre-joined `o.h`; and an **empty
  query passes everything**, matching the old `!q` on every box. ⚠️ **Never write a new `indexOf(q)`
  search**: two boxes answering the same question differently on one site is the thing being fixed
  here (the `stkWhTh` / "one rulebook, never two" rule). `otFind` is **not** one of these — it
  resolves order *numbers* and has its own documented rules. Prove it with §10 of
  **`node test/browser/psi.test.cjs`** (130 checks) and `dtd.test.cjs` (185, unchanged).
  ⚠️ Verified by reverting each guard: the whole-query `psiHit` fails 2 checks, not collapsing
  spaces 1, OR instead of AND 4, and dropping the `\u0001` separator 1.
  **📅 Month first** — `psiYm()` is shared by both sub-tabs (so switching tabs does not move the
  month), `psiMonths()` lists months from the dates alone without touching `psiCheck`, and
  `psiGoRound` carries the month across when a row is tapped.
  **⚠️ An arrival belongs to ONE order round** (`psiGotFor`/`psiOrdByCode`, owner 27 Nov 26:
  *"เหมือนมันขึ้นโชว์จำนวนของที่สั่งเป็นวันเดียวกันที่ของเข้า … ผมต้องการให้ระบบ track ได้ว่าการ
  สั่งของหักดรอปรอบวันนั้น ๆ … ครบตามออเดอร์นั้น ๆ หรือไม่ และขาดอีกกี่ลัง"*). `psiGot` sums **every**
  round from the order date onward, which is right for the badge on a product's status but wrong
  here: a code ordered twice had the second round's goods counted into the first, so the first read
  ✅ เข้าครบ while it was still short, and the same cases were counted twice. An arrival now belongs
  to the **latest order round of that code at or before the centre's invoice date** (`cr`, falling
  back to the receiving date, which is never more than a day apart), so the allocation is
  one-to-one. Goods that arrive **before** the code's first order round still count for it, or real
  stock would vanish from the page.
  ⚠️ **`psiGot` has no page left and must never get one back.** On 10 Dec 26 the same bug came
  back on a new page — the 📥 pill on the ใบสั่งของ record and on every request status — because
  `psiPill` still called it, so a round ordering 50 read "100 ลัง" with the *later* round's date.
  `psiPill` now resolves the round with `psiRoundOf` and asks `psiGotFor`; the whole reading is in
  the 🔢 bullet of the ใบสั่งของ section. **Any new page that shows "how much arrived" is a
  per-round question** unless it is literally asking "has this ever arrived".
  **Four statuses, and the fourth is
  the one that matters**: ✅ เข้าครบ · 🟡 เข้าบางส่วน · 🕓 ยังไม่เข้า · ⛔ โดน Drop ทั้งหมด, plus
  **⏳ ยังไม่ได้อัพไฟล์ PSI ที่ครอบวันนี้** — "no file yet" and "not arrived" are different facts and
  must never share a cell, or a day nobody has uploaded reads as the centre failing to ship.
  **🔁 The reconciliation was rewritten on 28 Nov 26** because the numbers stopped making sense —
  the owner's screen read *ศูนย์สั่ง 150 · หัก DROP 300 · ควรได้ 0* (*"ตัวเลขมันมั่วซั่วไปหมดแล้ว
  ใช้ตรรกะใหม่แล้วแกะมันออกมาหน่อย เจ้าของบริษัทแค่ต้องการดูว่า ในวันนั้นเค้าสั่งของไป แล้วของทยอย
  เข้าหมดหรือยัง และยังคงค้างอีกกี่ลัง มีรายการอะไรบ้าง กดเสิจได้"*). The cause: **the Drop file and
  our own order form are two different files and can state different quantities**, and the old rule
  mixed three sources (`dropD` → `dropO` → our own), so when they disagreed it printed a figure no
  file had ever stated, and the subtraction could run past zero. There is now **one rule, readable
  in a line**: **ต้องได้ = เราสั่ง − โดน Drop**, then **ยังค้าง = ต้องได้ − เข้าคลังแล้ว**, where
  **โดน Drop is capped at what we ordered** (`min`) so ต้องได้ can never go negative. Where the two
  files disagree the page **says so in a banner** — how many codes the Drop file over-states, how
  many it delivers more than ต้องได้, and the codes it carries that are not in our order at all
  (those are counted separately, never folded into the totals). `dropall` is decided **before**
  `nofile`, because a fully-dropped code needs no PSI file to answer it. The page also gained the
  **search box** he asked for (name or code) and tints each row by status. Quantities print as whole
  cases (`psiN`), since both files count in CS.
  **💰 The page is "ORDER − DROP vs Delivery", and the owner said so himself** (28 Nov 26:
  *"ผมจะสรุปหน้าสถานะออเดอร์ซื้อ ให้คุณเข้าใจ มันคือหน้า order-drop เทียบกับช่อง delivery หรือของเข้า
  คลัง NIV นี้แหละ"*), so the reconciliation carries a money band beside the case cards
  (`psiMoney`/`psiMoneyHtml`): สั่งไป (ประเมิน) − หัก Drop = ต้องได้ (ประเมิน) · เข้าคลังแล้ว (NIV) ·
  ต่างกัน. It reads **`ohVal` and `psiCrOf`, the very functions 📊 ประวัติการสั่งของ uses**, so the
  two pages cannot disagree. Three rules carry over unchanged: the order side is CON Confirm × 0.85
  and must stay tagged **(ประเมิน)**; the receipt side is NIV keyed on the **centre's invoice date**
  and is **not the BI report**; and a day no PSI file covers is a **dash, never 0**. A Drop figure
  larger than the order figure is **named in a banner** rather than rendered as a negative — the
  owner's 21 Nov screen read ORDER–DROP = −21,759.18 with the same หัก DROP as the 20th, the money
  twin of the case bug fixed the same day. Free goods have no money (GSV/NIV 0 on every real row),
  so they never touch this band.
  **🔁 PSI is only the warehouse's "received" tick — nothing else**, and the owner said so plainly
  on 28 Nov 26: *"จริง ๆ PSI คือไฟล์ที่คลังกดรับของเข้าเท่านั้น ในส่วนของสินค้าที่ไม่ได้รับเข้าให้
  วิเคราะห์จากจำนวนสินค้า order-drop จากใบสั่งซื้อ … และจำนวนรับเข้าของ PSI … แต่ละรอบมีดริฟกันไหม
  แล้วให้ระบบชนกันเองอัตโนมัติ มีการวิเคราะห์สองส่วนนี้อยู่ตลอด"*, with the chain spelled out:
  **ศูนย์สั่ง → − ดรอป → ตัวเลขซื้อเข้า → วันที่คลังรับเข้า**. So "what did not arrive" is never
  looked for inside PSI; it is **the order form minus the Drop file against the quantity PSI
  received**, which is what `psiCheck` computes — and **`psiDrift`/`psiDriftHtml` now run that
  comparison across every round by itself**, on top of the receiving table, so nobody has to open
  rounds one at a time. Three rules: drift has **two directions and they are never netted off** —
  `left` (short) and **`over` (received more than the round ordered), which was invisible because
  `left` is clamped at 0**; a round no PSI file covers is **"รอไฟล์", not drift**, or an un-uploaded
  day accuses the centre; and a fully-dropped code is not drift either. The band states both
  figures, counts the rounds that agree, and lists the codes that drift most with the rounds they
  drifted in — and when everything agrees it **says so** instead of rendering empty.
  **🔄 ของตีคืน — the PSI file has no status column at all** (`psiRetFor`/`psiRetNote`). The owner
  expected one on 28 Nov 26: *"ผมคาดว่ามันน่าจะมีพวกออเดอร์ของตีคืนหน้างานคลังเลยตีกลับทำให้จัดส่ง
  ไม่สำเร็จ อ่านจากสถานะในไฟล์ PSI"*. Every column of both formats was checked: all the remaining
  ones hold a single value for the whole file (Region, Area, Distributor, Site, Supplier, UOM) and
  **`Remarks` is empty on all 192 rows**. What does answer the question is the pair
  **`Invoice Qty (CS)` ↔ `Received Qty (CS)`** — the file's own `Variance`: the centre billed 10
  cases, the warehouse took in 8, so 2 came back. Measured on both real files, **`Variance` is 0 on
  every row** (235/235 and 192/192), so there were no returns in that period — and the page
  **says so out loud** rather than leaving a blank, because "none" and "not known" are different
  facts. `iq` is an appended field, so a round stored before it exists answers **null**, never 0,
  or the whole round would read as returned. ⚠️ The `UnSuccessful Delivery` status the owner had in
  mind is in the **allocation file** (`Order Status`, 41 rows in his real file) and means **our van
  failed to deliver to a shop** — the other direction entirely; never mix the two.
  **The receive date is appended to the existing order-status badge** (`psiPill` inside
  `reqStatusCell`), so every page that shows a product's order status — the manager's combined
  request table, the rep's own request page, ขอแล้วสั่งไม่ได้ — gains it at once. It is a **separate
  pill, never merged into the Drop badge**: the Drop file is the centre's answer, PSI is our
  warehouse's, and they are different steps. With no PSI file covering that round the pill is
  **silent**, never "ยังไม่เข้า".
  **⚡ The page was pathologically slow and the cause was one line** (the owner, 29 Nov 26:
  *"มันช้ามากเวลาผมคลิ๊กเข้าไปหน้านี้"*). `psiOrdByCode()` called `psiOrdDates()` **just to test
  whether its cache was still valid**, and `psiOrdDates()` runs `orderedMerged` over every order
  day (~900 codes × ~36 rounds ≈ 32,000 writes per call) — while `psiWin()` called
  `psiOrdByCode()` **once per product code**. That is ~10⁹ operations to draw one table. Four
  fixes: `psiOrdDates()` memoises on a signature that **does not merge** (it counts rounds per day,
  so an `(add1)` round still busts it); `psiCheck` resolves `psiOrdByCode()` **once per round** and
  passes it down as `od` to `psiWin`/`psiGotFor`/`psiFrFor`/`psiRetFor`; `psiCheckC` memoises a
  round's whole answer against `psiIdx()` identity + `psiOrdByCode()` identity + a per-day digest
  (codes, ordered total, drop codes, `dropVal`, `hasResult`, `noDrop`); and `psiRounds(ym)` computes
  only the chosen month, with `psiCalHtml` passing that one array on to `psiDriftHtml` instead of
  letting it sweep again. **Measured in a real browser** on made-up data smaller than the depot's
  (2 months · 12 rounds · 600 codes): the receiving table went from **103,196 ms to 8 ms** (3 ms
  on a repaint), the check page is 54 ms and a search keystroke 12 ms. ⚠️ A cached `psiCheck`
  result is read-only — every caller filters or reduces, none mutates `rows`.
  **🧹 …and on 8 Dec 26 the receiving table showed MORE goods than the order form** (owner, with
  two screenshots: *"ลองตรวจสอบจำนวนของเข้าหน่อยสิ ว่าจำนวนถูกไหม ทำไมจำนวนของเข้ามันเยอะกว่า
  จำนวนของในใบที่สั่งไป เช็คก่อนนะ อย่าเพิ่งแก้ อาจจะเป็นข้อมูลฝั่งผมเองไม่ครบ"*, then
  *"PSI ล่าสุด แก้ไขเลย … ทีมต้องการดูว่าสินค้าในแต่ละรอบการสั่งเข้าครบหรือยัง หรือมีขาดเกิน ส่งไม่ครบ
  อย่างไรบ้าง"*). His screen: 4 ธ.ค. **ต้องได้ 730 · เข้าคลังแล้ว 1,547 = 211.9%** with *ยังค้าง 16*
  and *"ยังไม่มีของเข้า"* in the next cell, while 2 ธ.ค. read 87.4%. **Every figure reconciled
  exactly** (due 3,805 · got 3,160 · left 1,643 · 83%), so nothing was computing wrongly — the
  faults were one data defect and four display ones, and two guesses of mine measured **false**.
  ⛔ **Measured on his real `PSI_Detail_Report_15.xlsx` (510 rows · 284 codes · 47 invoices) and
  stated plainly, because both of my first hypotheses were wrong**: there are **0** (receiving-day,
  code) keys carrying two invoice dates, and **0** rows where goods arrive before the invoice
  (same day 304 rows · +1 day 206 · never further). The three-way identity that does hold is
  **1 invoice = 1 invoice date = 1 receiving day (47/47)**.
  **🐞 The real defect: `P.rows` is keyed `"receivingDay|code"` and an upload writes only the keys
  the file carries** — the right rule for a filtered export, but when dcode **re-states a bill's
  receiving date** the old key stays for ever and the same goods are counted twice. Measured
  against his screen: the file says `cr 2 ธ.ค. → เข้า 2 ธ.ค. 535 ลัง` while the screen showed
  `1 ธ.ค. 535 + 2 ธ.ค. 535`, and `cr 6 ธ.ค. → เข้า 7 ธ.ค. 712` showed `5 ธ.ค. 636 + 7 ธ.ค. 712`.
  `parsePSI` now prunes **surgically**: for an invoice the new file carries, a stored record of
  another receiving day that references it is a stale copy and goes. Four rules: only invoices the
  **new file carries** count (a filtered export still must not delete other days); a record is
  dropped only when **every** invoice of its that the new file knows has moved away, and one with
  an invoice the file does not know is **kept and reported** (`mixN`) because quantities are not
  split per invoice; `P.days` of a pruned day is **recomputed from the rows that remain** (deleted
  when none); and the log names what was removed, in cases and baht — never silent.
  **🧾 A latent twin was fixed at the same time** (`cq`/`psiSplit`): `cr` was set from the first row
  that created a key and never updated, so a Saturday bill and a Sunday bill of one code received
  together on Monday would collapse into one invoice date — inflating one day and zeroing the other,
  and handing the whole lot to one order round. `cq` is an **appended** per-invoice-date split
  written **only** when a key really carries two, so every stored record reads unchanged, and
  `psiIdx`/`psiCrIdx` expand it in one place so `psiWin`/`psiGotFor`/`psiFrFor`/`psiRetFor` needed
  no change. **0 keys in the real file**, so nothing moved — this is a trap closed, not a cause.
  **⏳ `psiRipe` — "ยังค้าง" must not include a round the centre has not had time to invoice.**
  The card read **1,643 ลัง of which 1,411 (86%) was Monday 7 ธ.ค.**, an order placed the day
  before, shown as 0% in red. Goods arrive same-day or +1, so a round is answerable once the file
  covers **D+2** — the very number `psiCrOf` has used since 27 Nov 26, now shared as `PSI_RIPE`.
  It is **a separate question from `psiCovers`** ("is there any file"): an unripe round keeps
  showing what has arrived, its shortfall goes to its own `soon` bucket, its row is grey not red,
  `psiDrift` counts it as `nSoon` and never as drift, and **the month's % uses the same rule as the
  ยังค้าง card** (ripe rounds only) or two cards on one screen contradict each other.
  **📅 Every cell of a row must be about THAT ROUND.** *"ยังไม่มีของเข้า"* sat beside *1,547*
  because the ของเข้าคลัง and NIV cells read `psiCrIdx()[d]` (goods invoiced on that exact day)
  while เข้าคลังแล้ว reads `psiGotFor` (goods **of that round**, which the centre can invoice later).
  `psiCheck` now returns the round's own `rec`/`by`/`niv` and `psiRounds` uses them; **`psiCrOf` is
  untouched**, so 📊 ประวัติการสั่งของ still keys on the invoice date.
  **🗓 A no-order-form row must say so, and it is usually a weekend.** 5 ธ.ค. 26 is a Saturday and
  6 ธ.ค. a Sunday — the centre invoices Friday's order over the weekend, so those rows have no
  order form by nature, nothing to upload. They now read **"ไม่มีใบสั่ง · เสาร์"** and
  **"ของไปรวมกับรอบ 4 ธ.ค."**, never *"รอไฟล์ PSI"* beside ฿891K read from that very file.
  A negative gap now reads **"เร็วกว่าบิล N วัน — เช็กวันที่ในไฟล์"**, and on a row that HAS an
  order form the gap is relabelled **"เริ่มเข้าหลังสั่ง N วัน"**, where a negative is legitimate
  (`psiWin` credits goods arriving before a code's first round to that round).
  **🧮 `psiFitHtml` says what no round counted.** From his screen the month's file held 4,942 ลัง
  by invoice day while the rounds counted 3,160 — **1,782 ลัง (36%)** credited to earlier months'
  rounds or to codes in no order form at all, and the page said nothing. It now states the three
  figures, names the codes with no order form (with their cases), and says in as many words that
  **neither is ของขาด or ของเกิน**.
  **💡 And it explains the owner's actual question without guessing.** The PSI file has **no order
  reference of any kind** (every column of both formats checked), so which round a bill answers
  cannot be read off the file. The drift band therefore states, when a month has both a short and
  an over, how many days the centre invoiced on with no order form of ours (naming the weekends)
  and that their goods are credited to the previous round — the system reports, the person decides
  (the OCR rule).
  **🧩 …and the owner then gave the rule that replaces the date entirely, the same day**
  (`psiAlloc`/`psiAlSig`/`psiEvHtml`/`PSI_LOT_MIN`): *"ไฟล์ PSI คุณสามารถตรวจจากจำนวนของสินค้า
  รายการสินค้า เทียบกันเป็นลอตลอตไปแบบนี้ได้เลยนะ เพราะของที่สั่งกับของเข้ามันจะล้อไปด้วยกันอยู่แล้ว
  ถ้ารายการตรงกัน 5-6 ตัว จำนวนใกล้เคียง (ตรวจสอบจากจำนวน drop ก็ได้ว่าเข้าจริงเท่าไหร่) มันจะ
  สามารถ match กันได้ในเบื้องต้น"*. ⛔ **This supersedes the line that used to stand here — "never
  replace it with a FIFO backlog-first allocation on a hunch."** It is no longer a hunch: it is his
  instruction, and the real file was measured against it before anything was written.
  📏 Measured on `PSI_Detail_Report_15.xlsx`: **47 invoices, median 6 codes each** (range 1–50), so
  his "5-6 ตัว" is the file's own median; grouped by invoice day there are **11 lots of 13–89 codes
  and 2–13 invoices**; and the decisive fact — **no two invoice-days overlap 20% in their code set
  (Jaccard)**, while **103 of 284 individual codes appear on several days, up to 6**. ⇒ a lot's code
  **SET** separates rounds cleanly and a single code never can, which is why the unit of matching is
  the lot, not the code.
  **`psiAlloc` is now the one place that decides which round an arrival belongs to**, and `psiWin`
  is a two-line lookup into it, so `psiGotFor`/`psiFrFor`/`psiRetFor`/`psiCheck` needed no change.
  Three rules, readable in three lines: ① a lot is everything the centre invoiced on one day;
  ② a lot may only serve rounds **already placed** (round ≤ invoice date), plus the code's own first
  round (goods arriving before it still count for it — the old exception, kept); ③ among those,
  rounds are ranked by **how many of the lot's codes that round still has outstanding** (due =
  ordered − Drop, Drop capped at ordered), then by **quantity closeness** (`PSI_LOT_NEAR` 5%), then
  **oldest first** — so a backlog is cleared before a newer round is credited.
  Five rules that are easy to get wrong: **ย้ำ — Drop is subtracted before anything** (his own
  *"ตรวจสอบจากจำนวน drop ก็ได้ว่าเข้าจริงเท่าไหร่"*), and reverting that alone flips a worked case,
  so it is load-bearing, not hygiene; **every arrival is still counted exactly once** — the property
  the date rule existed to protect — because a take is subtracted from `left` immediately, and the
  suite asserts cases and NIV are conserved against the file's own totals; **a row split across
  rounds must split its money and its invoiced quantity by the same share** (`pc` goes to the first
  slice only), or NIV is counted once per round the row touches; **the surplus goes to the latest
  round ≤ the invoice date that ordered that code** — the old date rule, kept as the home for "เกิน"
  — never to the round that won the score, because scores tie often and the oldest round would
  become the month's dump; and the allocation reads `dropped`, which **`psiOrdByCode`'s own
  signature does not cover** (it counts rounds only), so it carries `psiAlSig` and `psiCheckC`
  memoises on **the allocation's identity**, or changing one day's Drop leaves another day's cached
  answer stale — the real path being `bdHealApply`, which mutates state and redraws without busting
  anything.
  **📋 The evidence is on screen, because this decision moves every figure on the page**
  (`psiEvHtml`): one row per lot — ศูนย์ออกบิล · N ใบกำกับ · N รหัส · เข้าคู่กับรอบ … (รายการตรงกัน
  N รหัส) · แบ่งไปลงรอบไหนกี่ลัง — so he can check it against his own order forms rather than
  trust it. A lot matching fewer than `PSI_LOT_MIN` (5) codes **and** under 60% of its own codes is
  tagged **(ยังไม่ชัด)**; the tag changes, never the allocation (ไม่รู้ ≠ ใช่).
  📏 **Measured against his real code sets** by building order rounds out of the file's own lots,
  so the right answer is known: **11 of 11 lots matched back to their own round in all four
  scenarios** — orders equal to the arrivals, orders 20% higher (every round short), orders 20%
  lower (every round over), and a round deliberately left half-filled — with cases conserved at
  **18,885 = 18,885** every time, and 13–89 codes matching per lot, far above his 5–6.
  ⚠️ The measurement also pinned down the one behaviour worth knowing: **the code set beats "oldest
  first"**. A lot of 35 codes invoiced 18 พ.ย. went wholly to the 17 พ.ย. round it matches and did
  **not** top up a 15 พ.ย. round still short of one of those codes — correct by his rule, and the
  opposite of blind FIFO. Pure FIFO only decides when the scores tie (a one-code lot), which is the
  §16 fixture's case: the 2 ธ.ค. round there goes from 535 to **745** because the 3 and 5 ธ.ค. lots
  fill its backlog first, and the month's ยังค้าง falls from 645 to **435**.
  Prove it with
  **`node test/browser/psi.test.cjs`** (174 checks, self-contained with made-up codes; 177 with the
  real file via `PSI_FILE=/path/PSI_Detail_Report_15.xlsx` — either format — which never enters the
  repo) plus the `PSI` cases in `merge-safety`. ⚠️ Verified by reverting each of the **21** guards:
  the prune fails 6 checks, recomputing `P.days` 1, the `mixN` rule 2, pruning only the new file's
  invoices 15, writing `cq` 4, expanding it in `psiIdx` 3, `psiRipe` 8, the ripe-only % 1, the
  round-scoped cells 3, the weekend wording 2, `psiFitHtml` 2, the `nSoon` skip 2, the lot match
  itself 5, ranking by matching codes 5, subtracting Drop first 3, the "round must exist" limit 6,
  sending the surplus to the latest round 4, splitting money by share 2, `psiAlSig` 1,
  `psiCheckC` keyed on the allocation 1 and `psiEvHtml` 2.
  ⚠️ `psi.test.cjs`'s own drift fixture had to gain a later receiving day: it ended at D+1 for the
  20 พ.ย. round, so that round is legitimately **not ripe** and its ขาด 80 is not yet knowable —
  a fixture that disagrees with the measured rule is the fixture's bug.
  **📦 A unit toggle on the two product reports** (`UQ`/`uqTogHtml`/`uqTxt`, owner 28 Nov 26:
  *"ทำให้รีพอทกดดูสลับได้ว่าจะดูเป็นแบบ ลังชิ้น หรือชิ้น … รวมไปถึงหน้าออเดอร์พิเศษ ที่แอดมินตรวจ
  … เพราะผมจำได้มันขึ้นซ้อน ๆ กันมันดูลายตามาก ๆ"*). It is **one shared toggle**, remembered per
  device in `localStorage` (never synced, every access in try/catch), used by 📦 ยอดรายสินค้า on
  สถานะออเดอร์ (ขาย) and by 📦 สรุปรายสินค้า on the admin check. Pieces mode only applies to
  **per-product** tables, where that code's own case size is known; the per-ORDER table stays
  ลัง+ชิ้น because converting a mix of codes needs every code's case size. A code whose case size is
  unknown shows **`?` and is counted in a banner** — never guessed. The admin check's totals read
  the `pcs` the comparison already accumulates rather than multiplying a case total back, since
  every code has a different case size.
  **🚫 And `otCsCell` must never print a fractional case again** — it was the last place that did,
  which is how *"1,646.75 ลัง *"* reached the owner's screen on 28 Nov 26 (*"กำชับหลายรอบแล้ว …
  ห้ามเป็นเศษงง ๆ แบบนี้"*, the fourth time he has had to say it). A figure that cannot be split
  prints **whole cases with the `*`**, exactly as `otQty` already did.
  **🧭 1st Sale / 2nd Sale — the vocabulary the team must share** (`saleScopeHtml`). The owner had
  to explain it himself on 28 Nov 26 after the allocation file was discussed on the buying side:
  *"ส่วนไฟล์ allocation มันคนละส่วนกันนะ นั่นคือฝั่งที่ศูนย์ขายให้ลูกค้า ส่วนที่เรากำลังทำ มันคือส่วนที่
  ศูนย์สั่งของเข้า นับเป็นยอดซื้อ unilever เรียก 1st sale และฝั่งขายเรียก 2nd sale ทำเวปให้สื่อสารให้
  คนใช้งานเข้าใจทั้งหมดนี้ด้วยนะ"*. So both groups open with a band naming which side they are:
  **📥 (ซื้อ) = ยอดซื้อ · 1st Sale**, Unilever → the depot, and the owner listed its files
  exhaustively — *"1st sale มีแค่ ใบสั่งซื้อ ใบ drop PSI มูลค่าสต็อค ไฟล์สต็อค เท่านั้นเลย"*;
  **📋 (ขาย) = ยอดขาย · 2nd Sale**, the depot → shops, and he listed those too — the allocation
  file, the daily sales file, **the Transaction Inquiry, PJP / Outlet Master, ตัวกระจาย
  and the ตัวกระจาย special orders**. Each band names which side the page is and **points at the
  other group** so nobody lands on the wrong side again. It is written **once** and called
  from both pages — split in two and they drift apart. ⚠️ This is "what this number counts", which
  the user needs in order to work, not a narration of how the system is built; it does not loosen
  the house rule against explaining the internals on screen. ประวัติการสั่งของ already labelled its
  columns 1st / 2nd, so the three pages now use one vocabulary.
  **✂️ But on screen it is TWO LINES, and that is an instruction** (owner, 29 Nov 26, after the
  band filled half his screen: *"เนี้ยมันขึ้นรายละเอียดเกินความจำเป็นอีกละนะ เอากระชับ ๆ ก็พอถ้าจะ
  ให้พนักงานดู เรื่องไฟล์ PSI อะไรไม่ต้องพูดถึงเลย"*). The chain (ศูนย์สั่ง → − ดรอป → ต้องได้ →
  คลังรับเข้า) and the file lists came out: **the band must not name a single file** — not PSI, not
  the Drop file, not the allocation file. The person reading it is not the person uploading, so the
  files are the uploader's information, not the reader's. The knowledge stays in the comment above
  `saleScopeHtml`, which `build.cjs` strips anyway; `psi.test.cjs` asserts the rendered band is
  under 200 characters and names no file.
  The **📋 สถานะออเดอร์ (ขาย)** tab group (`renderOtrk`) answers *"where is this order?"* for the whole
  team. The owner's words, 26 Nov 26, after the analysis below: *"เราเจอหัวใจสำคัญละ เชื่อมด้วย
  เลขออเดอร์เดียวทั้งระบบฝั่งการขาย"*. It is **two steps, by his instruction** — *"ตอนนี้เรามีแค่
  2 ขั้นตอน คือเซลล์คีย์ คลังจัด … GIN มันมาจาก Good issue note คือใบจัดของของฝั่งคลัง ในอนาคตเรา
  ค่อยไปเพิ่มส่วนของการส่งของอีกที"*: **① เซลล์คีย์** (the order's creation date) and
  **② คลังจัดของ** (its GIN). **Do not add a delivery step until he asks.**
  **The join key is the order number `BDD01…`**, and every claim here was measured on his real
  files first (allocation 10,428 rows / 1,789 orders · daily sales 15–23 Nov 26, 7,902 rows /
  1,401 orders):
  the same number is in **both** files (allocation col M `Order Number`, daily sales col L
  `หมายเลขคำสั่งซื้อ (Order Number)`); **1 order = 1 shop · 1 creation date · 1 invoice · 1 GIN ·
  1 status**, 0 violations in 1,789 (the one order carrying three lines is `BDD0100000003` on the
  dummy outlet `T0000164400`, not a real shop); where both files hold the order they **agree
  1,401/1,401 — 100% on shop, line, creation date AND invoice number**; the 133 that match in one
  file only are simply **not invoiced yet** (120 of them the file's last day, billed the morning
  after), so an unmatched number is **reported as "not uploaded yet", never as 0**; invoice numbers
  are 1-to-1 too (1,645 invoices, 0 covering two orders), so either number finds the order;
  **a GIN is not a key** — 1 order never has 2 GINs, but 1 GIN covers up to **88 orders** across
  lines, days and shops, so it is step ②'s *evidence*, not the spine; and **order numbers never
  overlap between days** (0/10), which is why a typed number can be routed to a month.
  Timing, measured: **46.7% invoiced the same day, 43.3% +1, 9.2% +2, 0.9% beyond**.
  **The data lives OUTSIDE `bd-data-*`**, in its own month-sharded blob behind `api/ordtrk.js` —
  the same reasoning as the two price files, and for the same reason: measured, the index grows by
  **~0.5 MB a month for ever** (1,789 orders in 10 days ⇒ ~3,900 a month), and merged into the main
  snapshot that is ~6 MB a year re-read, re-merged and copied into 8 rolling backups on every save.
  `lib/snapshot.js` holds the reasoning and `ORDTRK_PREFIX`. **Never move it into `mergeState`.**
  Four rules that are easy to get wrong:
  **`parseAlloc` must build the index BEFORE the line that skips rows with no GIN** — those rows
  (963 of them, 144 orders in the real file) are exactly the "warehouse hasn't picked it yet" cases
  this page exists to show; **a status it does not recognise is stored verbatim and reported**
  (`OT_ST`/`OT_TH`, the `poClosedKind` rule), never mapped to the nearest known one; **quantity is
  stored as fractional cases** (`otCeq` = cases + (packs × pack size + pieces) ÷ case size), the
  same unit the daily sales file uses, and a row whose pack size cannot be read from the product
  name is **counted and reported, never guessed at 1** — such a row contributes no product
  breakdown either, and the page says which of the two reasons applies; and **`u` is the last day
  the FILE covers**, not the upload clock, so re-uploading an old export cannot drag a Delivered
  order back to Confirmed. Merging is field-by-field, so a fresher file that happens to carry no
  GIN cannot blank one already known (the `mergeExOne` lesson).
  **📦 …but a fractional case is never shown to anyone** (see the ลัง/ชิ้น rule below): `otSplit`
  also stores **`w` = whole cases and `p` = leftover pieces**, split per product code with that
  code's own case size and only then added up, and `det[code]` gained a **third element, the case
  size** (appended, so a breakdown stored with two still reads). Three rules: `recOrd` writes `w`
  and `p` **as a pair, always both or neither**, because `mergeOne` overrides key by key and storing
  only the non-zero half would let "5 ลัง" from one file meet "8 ชิ้น" from another; `x` (the rows
  whose unit could not be read) is now kept by the server too — it was silently dropped, so the
  page's own warning could never fire on stored data; and a round uploaded **before** these fields
  existed holds only the fraction and cannot be split back, so the page prints the whole cases with
  a **`*`** and one banner naming how many orders are affected — never a silent rounding.
  **A third file feeds this page — the one the reps' own keying produces** (`parseTxn`, owner
  26 Nov 26: *"ผมสามารถดึงรายงานส่วนแรกของการขายเลย คือส่วนที่เซลล์คีย์เข้าระบบ … เป็นไฟล์ที่เกิดขึ้น
  ก่อนแอดมินจะส่งไปสร้าง GIN"*). `Transaction_Inquiry_<ddmmyyyy>.xlsx`, sheet `DataExtract`,
  recognised by `เลขที่เอกสาร` + `เวลาสั่งซื้อ` (`txIsTxn`), and it is **the master list of the
  three**: measured on his real file (2,107 rows, 15–26 Nov 26), **1 เลขเอกสาร = 1 แถว, 2,107/2,107**;
  every order in the allocation file is in it (**1,789/1,789**) and every order in the daily sales
  file is too (**1,401/1,401**), with **nothing the other two have that it lacks**. It agrees with
  the allocation file on shop 1,789/1,789, creation date 1,789/1,789 and GIN 1,644/1,645, and with
  the sales file on invoice number and NIV **1,401/1,401 (100%)**. It carries **318 orders the
  allocation file does not** — 46 cancelled plus the days that export did not reach — and three
  columns nothing else has: **เวลาสั่งซื้อ, วันที่จัดส่ง, วันที่จัดส่งจริง**.
  Four rules: **the file uses two date formats** — `วันที่เอกสาร`/`วันที่จัดส่ง`/`invoicedate` are
  `dd-mm-yyyy` while **`วันที่จัดส่งจริง` is `yyyy-mm-dd hh:mm:ss`**, so `txDate` and `txIso` are
  separate and must not be swapped; **delivery dates are stored as day OFFSETS** from the creation
  date (`dp`/`dv`), so a delivery in the next month cannot fall outside that month's blob, and an
  absent offset means *not delivered* — `recOrd` must test "was a value sent at all", because
  `INT(undefined)` is 0 and 0 would read as *delivered the same day*; **cancelled orders are kept
  and flagged `cx`** so the page can show them, but are **never** written into `STOREDAILY.ord`,
  which is a sales index; and because the file is **header-level with no product codes**, it fills
  `STOREDAILY.ord` **only where a field is empty** (never overwriting the sales file's figures),
  marks the record `tx:1` and **writes no `cs`/`pc`/`c`** — every reader of that index therefore
  tests `cs===undefined` and says *รอไฟล์ยอดขาย* instead of printing 0 (`spRow`, `spCases`,
  `spShops`). For the same reason it **cannot feed the promotions tracker**, which needs per-product
  quantities. Measured and worth not over-claiming: **วันที่จัดส่งจริง equals วันที่จัดส่ง in
  1,677/1,677 rows**, so that column proves *delivered / not delivered*, never *late*.
  Its upload button is **on this page** (`otUpTxn`), the second documented exception to the
  one-upload-button rule, for the same reason as the allocation file: one upload serves the system.
  **🧩 The number a rep can actually quote is the one their phone shows** (`#1034715426`), and the
  owner found where it lives on 27 Nov 26: *"ผมเจอ jigsaw ตัวสุดท้ายแล้ว นั่นคือเลขคำสั่งซื้อของเซลล์
  ตอนที่กดคีย์"*. Measured across all three real files before anything was written: it is
  **`หมายเลขอ้างอิง (Reference Number)` in the daily sales file** (1,392 of 1,412 orders) and
  **`เลขอ้างอิง DDT` in the Transaction Inquiry file** (2,096 of 2,107), the two files state the
  **same number on all 1,392 orders they share (100%)**, 1 order never carries two, and the
  **allocation file does not have the column at all** — every column was checked. The orders without
  one are exactly the **Back Office** ones (11), which never went through the app; by channel,
  Mobility 1,737 · B2B 353 · BO 17. It is stored as `rf` on `STOREDAILY.ord` and on the order-track
  record, filled by both readers (the Transaction file fills only where empty, as it does for every
  other field), and `otNorm`/`otFind` accept it so 🔎 ค้นเลขออเดอร์ takes it like any other number.
  **…but the order-track blob only gets `rf` from the Transaction file**, so a month where only the
  allocation file was uploaded has none and the search answered *ไม่เจอ* for the one number a rep
  can actually quote (owner, 28 Nov 26: *"ช่วยปรับให้หน้าเสิจออเดอร์ ให้จับเป็นรหัสออเดอร์ที่เซลล์
  กดมา (แบบเดียวกันกับที่อัพในเซลล์คีย์ ส่วนของออเดอร์พิเศษ)"*). `otFind` now resolves every typed
  number through **`spOrdFind`** first — the same function ออเดอร์พิเศษ uses, so the two pages accept
  exactly the same things, including the **6-digit tail** — turns it into a `BDD01…` number and looks
  **that** up in the months. Three rules: a tail matching more than one reference is **reported, never
  picked** (`spOrdFind`'s own rule); when the blob has no such order but `STOREDAILY.ord` does, the
  row is built **from the sales file** and flagged `sale:1`, whose GIN pill reads **"ยังไม่ได้อัพไฟล์
  ใบจัดของ"** and never "ยังไม่จัด" — not-read and not-picked are different facts; and the full number
  and its tail resolve to one order, so the rows are **deduped by month+key** or the same order would
  be listed twice from one pasted column.
  **Two traps:** the daily file also has `หมายเลขใบแจ้งหนี้ (Reference Invoice Number)` right beside
  it, so the column must be matched on the **exact `(Reference Number)` suffix** (`dsColOf`), not by
  `indexOf`; and `STOREDAILY.ord` is keyed by the **invoice number as well as the order number**, and
  returns (`BDD04`) quote the same reference — so a lookup that does not prefer the `BDD01` sale
  counts the same goods two or three times (measured: 1,392 references point at more than one key).
  `spOrdFind` prefers `BDD01` and reports the rest.
  `parseDailyDcode` also stores **`k` = the Sales Order Creation Date** on `STOREDAILY.ord`
  (optional lookup — a file uploaded before that still parses, and the page simply has no sales-side
  cross-check for it). `d` on that record is the INVOICE date and answers a different question;
  using it for "when did the rep key it" would be wrong on 53% of orders.
  The page is **strictly read-only** over everything, its state lives on the non-synced `OT`, and
  **every role sees it** — the owner said *"ทุกคนเข้ามาดูได้"*, so `wh`/`ds`/`sup` carry explicit
  `role` entries and now see two groups, not one. A `sales` account **opens on its own line**.
  Three ways in, all on one page: the line/day/status pickers, **🔎 ค้นเลขออเดอร์** which takes one
  number or a whole column pasted from Excel (`otFind` — it accepts `BDD01…`, `BDD09…`, the app's own
  `1034715426`, its 6-digit tail, or a bare order tail, walks months newest→oldest until every number
  is found, and **names the ones it could not
  find** rather than printing a silent "not there"), and **📦 ยอดรายสินค้า**, which is what a rep
  filtered to their own line reads. On a phone the 7-column table folds into one card per order
  (`@media` + `data-l` labels), because ① and ② scrolled off the right edge otherwise — the same
  lesson as the rep's entry cards in ออเดอร์พิเศษ. A `<td>` that folds must hold its lines in **one
  element**, or the flex row turns `<br>` into a second flex item and a long shop name pushes the
  code off the card.
  **Every row carries two badges and the filter covers both** (`otInvPill`/`otGinPill`/`OT_FILT`,
  the owner's order 26 Nov 26: *"ตัวไหนที่มีบิลแล้ว หรือมี GIN หรือยังไม่มี ขึ้นป้ายแถบระบุไว้ให้หน่อย
  หรือเพิ่มกดฟิลเตอให้เลือกดูได้เฉพาะรายการบิลยังไม่ออก GIN ยังไม่ออก"*): 🧾 บิล and 📦 GIN, green
  when done and red when not, never a blank cell. The status picker is grouped — บิล (ยังไม่ออก /
  ออกแล้ว) · คลังจัดของ (ยังไม่จัด / จัดแล้ว) · **ค้างทั้งสองอย่าง** · the file's own statuses — and
  a summary card counts ยังไม่ออกบิล beside คลังยังไม่จัด.
  **"ออกบิลแล้ว" has two sources and one trap** (`otHasInv`): the invoice number stored on the order,
  or the order appearing in the daily sales file, which IS a list of bills. But a record written by
  **`parseTxn` carries `tx:1` and no `cs`**, and that file holds orders that are not billed yet (and
  cancelled ones) — so it must NOT count as billed. This is the same `cs===undefined` test `spRow`,
  `spCases` and `spShops` make; `x.sl.inv` never existed on that index, so the old fallback was dead
  code. Prove it with
  **`node test/browser/ordtrk.test.cjs`** (112 checks, self-contained with made-up codes; 114 with the
  real file via `ORDTRK_TXN=/path/Transaction_Inquiry_....xlsx`, which holds real shop names and
  never enters the repo) plus the `api/ordtrk.js` cases in `merge-safety`.
  **📚 The product master has two formats and both must keep working** (`parseMaster` dispatches to
  **`parseMasterDcode`** on the headers `Item Code` + `Status`, which the old `Item_Code` file does
  not have). The owner sent dcode's `Product_Master_ddmmyyyy.xlsx` on 27 Nov 26 — *"ใช้แทนไฟล์เดิม
  แต่รอบนี้ไฟล์ละเอียดขึ้นเยอะ … มีขนาดลังและน้ำหนักของแต่ละสินค้า โดยข้อมูลพวกนี้ให้ใช้กับข้อมูลสินค้า
  หน้าเวปแคตาลอคได้เลยนะ เพราะลูกค้าหลาย ๆ คนต้องการน้ำหนักขนาดลังด้วย"*. Measured on his real file
  (34,267 rows / 33,693 codes, last row `No filters applied`):
  **it is the whole country's material list, not the depot's** — so storing every name alone would
  be 1.4 MB against a MASTER that has always been 75 KB. It therefore keeps only the codes the app
  already knows (old master ∪ order form ∪ price file ∪ stock ∪ ORDERS ∪ PSI ∪ …, ~1,900 for this
  depot ≈ 230 KB, the `pmCodeSet` rule) and **reports how many it skipped**; a code the depot starts
  ordering arrives with that round's order form by itself. On a machine that knows **fewer than 200
  codes at all** (a fresh install) it falls back to every `Active` code with a Thai name and says
  which rule it used — and that test is on the size of the **known** set, never on how many codes
  the file happened to match, or a master with little overlap would switch rules silently.
  `MASTER.det[code]` holds `ps` · `gw`/`nw` (kg per case) · `w`/`l`/`h` (mm) and `st` only when the
  status is not `Active`. It merges **per code** like `items` (`mergeMaster`), so an old-format
  upload cannot erase it.
  **`Status` is a real signal and `New` does not mean "new product to sell"**: measured, every one
  of the 1,271 order-form codes and all 1,355 price-file codes is `Active`, while the 359 codes in
  the old master that read `New` are in **neither** file — so `New` = the code exists but is not
  open for ordering yet.
  ⚠️ **The file has no replacement-product column.** The owner thought column W held it; column W is
  `Alternate Item Description` — 201 rows of 33,693 (0.6%), 78 of them the item's own name repeated
  and the rest an English spelling of the same product, and **not one** of the codes the depot
  receives has one. `Lead Base Pack` (S/T) is not it either: it resolves to 11–20 active codes per
  pack and crosses flavours (สุกี้ชาบู → ต้มยำ), so answering "buy this instead" from it would be
  wrong. The real answer to "which code do I order now" stays the order form's own colours
  (`poWhy`/`psSwap`). Tell the owner that plainly rather than shipping a guess.
  **The catalogue gets weight and case size through the price file, not through MASTER**
  (`prDimOf`/`prDimTxt` in the app, `dimTxt` in `src/pricelist.html` — the same formula in two
  places, compared by the test): the public page is a standalone file that may only call
  `/api/pricelist`, so `parseHuasuer` attaches `it.d = [gw, w, l, h]` from `pmDet(code)` at
  parse time, exactly as it already attaches the ordering-system name in `it.o`. The in-app price
  table reads `pmDet` **live** first, so uploading a master shows there immediately; the public
  catalogue needs the price file uploaded once more, and the master's upload log says so.
  `parseMasterDcode` awaits `prLoad()` first, because without it 75 of the 1,355 catalogue codes
  would not count as "known" and would lose their weight.
  The **💰 ราคา & ทุน** tab group (`renderPrice`/`renderCost`) reads the two monthly Unilever price
  files. Its rules are dense and were measured, not guessed — read `HANDOFF.md` §5 before touching
  any of it. The ones easiest to get wrong: a Unilever round runs **the 25th → the 24th**, not a
  calendar month (`prWindow`); **NTT must be read from the file, never recomputed** (the file rounds,
  by up to 0.08); the Cat Fee / S% rates are **derived per row** (`prRate`), never parsed from the
  header text, because U-Pro is not listed there; both files carry a **"เฉพาะแก้ไขเท่านั้น" / `_REV`
  sheet** that must not be read as the price list; `prPackBuy` takes **`promo`** because 31 items
  price the normal RSP per piece and the promo RSP per 3-pack; a margin that still cannot be
  unit-reconciled is flagged **`unsure`** and shown as "?" rather than published wrong; and
  `prBumRounds()` **matches the BUM discount columns to a Huasuer round by their numbers** instead of
  reading BM9/BM10 as "this/next month". The displayed product name comes from `prName` — the
  ORDERING-SYSTEM name (`oname`, 87.5% coverage) first, then the copy stored on the price record
  for the standalone public page, then brand+variant+size composed; showing only the file's
  variant column gave staff a bare `สีเขียว` they could not identify. The price maths is **copied verbatim into
  `public/pricelist.html`** (a standalone page cannot import from the app) — change one and you must
  change the other; the test compares both copies on every item in every round.
  The **📦 สต็อก** group has two tabs: `stock` (สต็อคปัจจุบัน, the daily stock file) and
  **`cstock` (🧊 สต็อคกลาง)** — stock the depot billed out in advance and still has to place.
  `parseStock` reads **two different stock files** and must keep reading both: the depot's old
  one, and **the new dcode system's `DataExtract*.xlsx`** (BD moved to dcode in Nov 26). The new
  file is recognised by its **`ประเภทสต็อก` column**, which the old one does not have, and goes to
  `parseStockDcode`; `STOCKD.src` says which (`"dcode"` / `"old"`) and the page labels itself from
  it. Both land in the SAME `STOCKD.rows` shape, so every page that reads stock (`stkOf`, คำขอ,
  Drop ค้าง, auto-PO) is untouched. **dcode renamed the two warehouses** — the owner's words:
  *"จะเปลี่ยนชื่อจากคลัง Sales เป็น Sound และ Gift เป็น Free คือของขายและของแถมดังเดิม"* — so
  `01-Sound` → `wh:"sale"` and `99-Free` → `wh:"gift"` (`DC_WH`); the internal codes are unchanged
  and the screen shows both names (`🛒 คลังขาย (Sound)`). Four things are easy to get wrong:
  **product codes are no longer all digits** — dcode has `G…` codes (fan give-aways, Off-Invoice,
  VIP packs: 106 real rows in the first file), so the old `/^\d+$/` filter dropped them silently
  and the count read 1520 instead of 1626; **คงเหลือปัจจุบัน is read from the file, never
  recomputed** (closing − allocated matched in only 1552/1626 rows — the rest are case-breaks);
  the file has **no pack size**, so `d` stays blank rather than guessed (deriving it was whole in
  406/550 rows and agreed with the product name in 50); and columns are found by **exact header
  text**, so a header dcode renames **throws and stores nothing** instead of writing zeros over
  good stock. An unknown `ประเภทสต็อก` is kept in the sale warehouse and **reported**, never
  dropped. Prove it with **`node test/browser/stockdc.test.cjs`** (56 checks, self-contained with
  made-up figures; 59–60 with the real file via `DCODE_STOCK=/path/DataExtract.xlsx`, which never
  enters the repo).
  **🛠 …and since 2 Dec 26 there is a THIRD warehouse: `02-Damaged` → `wh:"damage"`** (owner:
  *"ตอนนี้ DC_WH จับแค่ sound→sale, free→gift ของเสียจึงตกไปทาง 'ไม่รู้จัก' แล้วถูกเก็บไว้ในคลังขาย =
  นับเป็นของที่ขายได้ ยอด/มูลค่าเลยเกินจริง"* — he measured **31 rows** in that day's real file).
  He was right, and the fault was exactly the one the "unknown type" branch was built to report:
  an unrecognised `ประเภทสต็อก` is **kept in the sale warehouse**, which is the safe choice for a
  code that might be sellable but is the wrong one for goods that cannot be sold at all — so
  31 rows of damaged stock counted as on-hand sellable quantity and value. ⚠️ **The log said so
  all along** (`⚠️ พบประเภทสต็อกที่ยังไม่รู้จัก`), so the lesson is that a warning nobody reads is
  not a safeguard; that line now also states that the sale figure is inflated by that many rows.
  **Nothing else had to change, and that is the point**: every page that computes "what can we
  sell" already filters `wh==="sale"` — `stkIdx`→`stkOf` (คำขอสินค้า · ของค้างต้องตาม · auto-PO ·
  the PSI badge), `renderReqResults`, `dtStkRows` for DT Discount, `dcProdIdx` for DCODE — so
  adding a bucket drops damaged stock out of all of them at once. 🚫 **Never "simplify" those
  filters to "not gift"**, which would put it straight back.
  Six rules: the match is **substring on the lowercased type**, so `02-Damaged` and `02 - Damaged`
  both land in the same bucket; a type matching **more than one** bucket (a future `99-Free
  Damaged`) is **not guessed** — the old `forEach(k=>{if(hit)wh=DC_WH[k]})` silently took the last
  match, so it now counts the matches and anything but exactly one goes to the unknown bucket and
  is reported with the reason; the upload log **counts each bucket separately**, because it used to
  compute sale as `total − gift` and so reported the 31 damaged rows as ของขาย; **`stkWhTh` is the
  one owner of the warehouse's on-screen name** — it was a two-way ternary (`"คลังขาย":"คลังแถม"`)
  repeated in five places, every one of which would have labelled ของเสีย as "คลังแถม";
  the page **says the damaged rows exist and are not counted here** (`stkDmgNote` on both
  📦 สต็อก and 📊 รายงานสต็อค, the `obHead` rule that what is missing is never shortened away);
  and the third chip is **disabled with the reason on it** when the file holds none (the
  หมวด/แบรนด์ chip pattern), with `stkWhPick` falling back to คลังขาย so a stale choice can never
  render a blank page that reads as a broken site. **Do not hard-code "there are three types"** —
  `DC_WH`/`DC_WH_ORD` is a table and a new dcode type must still reach the unknown branch.
  Prove it with the 🛠 cases in **`stockdc.test.cjs`** and TEST 35 of **`merge-safety`** (415).
  `STOCKD` is a whole-object snapshot (`pickNewerStock`), so no merge change was needed; those
  cases prove a stale tab holding the 2-warehouse reading cannot roll the split back and that a
  client sending no `STOCKD` cannot delete it. ⚠️ Verified by reverting each guard: dropping the
  `damage` entry fails **17** checks, the ambiguity rule 1, the per-bucket log 1, `stkDmgNote` 3,
  the fallback to คลังขาย 2, and `stkWhTh` 2. ⚠️ The old `stockdc` fixture used `50-Damaged` as its
  *unknown* type, which now resolves — it is `77-Quarantine` now, and a fixture that disagrees with
  the rule is the bug.
  **📋 …and the depot's stock really comes from TWO dcode files joined by an Excel macro** — the
  owner sent `Macro Convert Stock V.8.1` and its manual on 3 Dec 26: *"จริง ๆ สตอคเราต้องใช้ macro
  เพื่อรวมสองไฟล์ด้วย ช่วยลองอ่านวิธีการใช้งาน แล้วออกแบบการดูสต็อคในเวปใหม่หน่อย"*. The macro
  takes ① **Stock Inquiry II** (saved as `Stock in Dcode` — the file the app already reads) and
  ② **Inventory Summary Listing** (Reports → Power BI Reports, with **Include Zero Stock = Yes**
  and the depot's own site code), plus three fixed helper files, and writes
  `Stock_Huasuer_Template_YYYYMMDD.xlsx` sorted into the หัวเสือ product sequence.
  **📏 Every file was measured before a line was written** (16 Nov 26 · Dcode 1,626 rows · ISL
  1,631 · macro output 1,631) and the measurement changed the answer: **almost every number the
  macro prints comes from file ① alone.** Stock Quantity ← คงเหลือปิดวัน 99.2/99.4/98.6% ·
  Stock Value ← มูลค่าคงเหลือปิดวัน **100.0%** · MOVING AVERAGE PRICE ← ราคาถัวเฉลี่ย **100.0%** ·
  Open SO ← จัดสรรแล้ว 96.6% · **PO Qty ← In Transit, and the two files state it identically on
  1,626/1,626 rows** · Balance ← ATP + In Transit 98.5%. So the depot does not need the macro to
  see any quantity, and the page now computes the one figure it ran the macro for.
  **✅ `stkBal` is that figure** — คงเหลือล่าสุด = คงเหลือปัจจุบัน (ATP) + อยู่ระหว่างการขนส่ง, which
  the manual highlights in yellow as *จำนวนสต็อกคงเหลือล่าสุด (ATP + In Transit)*. Measured against
  the real macro output: adding the two raw columns is 98.5% exact, **accumulating in pieces and
  splitting back with that code's own case size is 99.3%** — the project's own ลัง/ชิ้น rule. A code
  whose case size is unknown is **added raw and flagged `raw` with a `*` on screen and a count in
  the note**, never guessed at 1. ⚠️ Of the 25 rows that still differ, **2 are ones where the macro
  prints a negative piece count** (`59 / −1 / −2`) — the web's answer is the correct one and the
  macro is printing a quantity no file states; the rest are `G…` premium codes where the macro's own
  SKU list calls the pack size 1 while the ISL says 12–144. The page prints the case size it used,
  so a wrong one is visible rather than inferred.
  **📋 File ② is read by `parseISL` into its own section `ISL`, and it stores ONLY what file ①
  lacks** — four things, each measured:
  ① **Conversion Factor = the pack size**, present on **1,631/1,631 rows (never 0)** and matching
  the macro's own Packsize on **1,376/1,392 = 98.9%**. The dcode stock file has **no pack-size
  column at all** (this file's own `parseStockDcode` note: deriving it was whole in 406/550 rows),
  so ขนาดบรรจุ used to read `-` on every row. `stkPs` is the owner of that number now: `spPsOf`
  (MASTER → price file → picking file) first, then the ISL.
  ② **Mapp / Un-mapp** = does this product appear on the customers' UShopPlus app — **413 UN-MAPP,
  354 of them still holding stock**.
  ③ **Product Type** — FERT 780 · ZPRO 244 · **POSM 501 (492 with stock)** · Local 105. POSM is
  shelf material, not sellable goods, and every page that computes "what can we sell" counts it today.
  ④ **BU** (NON UNILEVER PRODUCTS 851 of 1,631), Category, and a clean Thai name (file ① writes
  `<code>-<name>-<price>` and has to be trimmed).
  ⚠️ **File ① always wins on numbers.** dcode's own manual states Stock Inquiry II is **Near
  Real-Time** while the ISL refreshes **4× a day** (00:01 · 11:30 · 16:30 · 19:30, on screen within
  120 min) — measured, their ATP differs on 7.1% of rows, which matches that exactly. So `parseISL`
  **stores no quantity and no money at all** and cannot overwrite the fresher file.
  ⚠️ **The two average prices are in different units** and agree on only 60.3%: dcode's
  `ราคาถัวเฉลี่ย` is **per piece** while the ISL's `MAP Price/CS` is **per case** (125.59 × 4 =
  502.36 · 38.41 × 12 = 460.92), and the macro writes the per-piece one into a column labelled
  `(CS)`. **Never mix them** — another reason this file stores no price.
  ⚠️ **`ISL` is its own top-level section, never a field on `STOCKD`** — `pickNewerStock` replaces
  that whole object and the two files are uploaded at different times from different tabs, so a
  stock upload would delete file ② (the `mergeOrderDay` lesson of the same day). It merges with
  **`pickNewerISL`**: a complete daily snapshot, newer `up` wins the lot, an empty side never wins.
  **The page is the macro's own column set** — ขนาดบรรจุ · สต็อกปิดวัน · 🚚 กำลังขนส่ง ·
  📦 จัดสรรแล้ว · ขายได้ตอนนี้ · ✅ คงเหลือล่าสุด · 🏷 บนแอป, with chips for the two questions only
  file ② can answer (🏷 ไม่ขึ้นบนแอป · 🪧 สื่อหน้าร้าน). Four rules: **ขนาดบรรจุ is not cost data**,
  so it left the 💰 manager switch and everyone sees it; **"ขายได้ตอนนี้" and "คงเหลือล่าสุด" are
  two different questions and never share a column** — merging them would claim stock that is still
  on a truck; a band **names which file is in and what the missing one would add**, with the
  count of codes still without a pack size (the `obHead` rule); and **"the ISL is not loaded" is not
  "this code is not in the ISL"** — once the file is in, a code it does not cover is **excluded from
  the POSM and UN-MAPP lists** and counted in a line of its own, because ไม่รู้ ≠ ใช่ (the test
  caught that, not a reading). Measured in a real browser on the depot's own 1,626-row file: the
  page renders in **26 ms** and a search keystroke costs 9 ms.
  Prove it with **`node test/browser/stockisl.test.cjs`** (48 checks, self-contained with made-up
  codes; 50 with the real file via `ISL_FILE=/path/Inventory_Summary_Listing.xlsx`, which never
  enters the repo) and TEST 37 of **`merge-safety`** (415). ⚠️ Verified by reverting each guard:
  dropping the pieces-then-split rule fails 1 check, the `raw` flag 3, the ISL pack size 4, the
  ไม่รู้ ≠ ใช่ filter rule 4, and `pickNewerISL` 2 merge-safety checks. ⚠️ Two sibling suites moved
  with the redesign: `savesize` counts the synced sections (22 → **23**) and `stockdc` asserts the
  column description, which is now the macro's wording.
  **📱 …and on a phone BOTH stock tables are one card per product — BD's and Choice's, from one
  stylesheet** (`.stk-tbl`, `.stk-find`, `STK.view`/`stkSetView`, `PTNV.low`/`ptnStkLow`, owner
  22 Dec 26 with three phone screenshots: *"ปรับให้เวปซุปสามารถเข้าไปดูสต็อคของบีดีได้หน่อยสิ และ
  ตอนนี้ถ้าไล่ดูในมือถือมันดูสต้อคยาก ปรับหน้าให้มันไล่ดูทีละรายการได้ง่ายๆหน่อย ทั้งสตอคบีดี และ
  choice ในเวปบีดีเลย … **แต่ขอให้แสดงผลแบบไล่ลงเป็นรายการไปแบบนี้เหมือนเดิมนะ** … ปรับให้ช่องเสิจ
  ดูสินค้า เห็นง่ายๆ ตอนนี้มันกลืนไปกับหน้าอื่นเลย และในหน้าที่มีแสดงของหมด ให้ปรับให้เวลากดที่ตัวมัน
  จะขึ้นแสดงตัวที่หมดอย่างเดียวด้วย ปรับให้หน้าสต้อคอ่านง่าย แยกสีชัดเจน เลื่อนง่าย ลองมองจากมนุษ
  ที่ใช้งานเลยว่าเค้ามองและต้องการยังไง"*).
  📏 **Measured at 390px before anything was written**: the BD table is **1,089px inside a 320px
  box ⇒ 769px of sideways scroll**, with **8 of its 10 columns off-screen** — including
  **ขายได้ตอนนี้ and ✅ คงเหลือล่าสุด, the two figures the page exists for**; the search box is
  244×37px behind a 1px pale-grey border at 14px; and **no card is clickable at all**. On a Windows
  mouse that horizontal scroll is unreachable, which is this file's own 🖱 rule.
  🔑 **`.stk-tbl` is shared by `renderStock` and `ptnStockTbl` and had no CSS rule of its own** —
  so one stylesheet fixes both pages, and ⛔ never fork it. Measured after: **320/320, no sideways
  scroll on either page**, card height 185px (manager) / 163px (sup), desktop unchanged at 1,094px
  and still a real table. ⚠️ The phone fold is `display:block` + `thead{display:none}` + a flex row
  per `<tr>`, so **every `<td>` must carry `data-l`** (the label is `::before content:attr(data-l)`)
  and `.tblwrap.stk-w` must be `overflow:visible` or the wrapper still scrolls.
  ⚠️ **`order:-1` on `.stk-now`/`.stk-key` is load-bearing**: those two cells sit at the END of the
  real `<tr>`, so without it they wrap *below* the detail chips instead of pairing side by side.
  ⛔ **`:has()` is not used** (unsupported before Safari 15.4) — the wrapper carries an explicit
  `stk-w` class instead.
  🎨 **A table-wide `color` rule kills the red/green numbers** — `.stk-tbl tbody td{color:var(--ink)}`
  is (0,3,1) and beats `.down`/`.up` (0,1,0), so the colours are restored at
  `.stk-tbl tbody td.down/.up`. Found by looking at the screenshot, not by reading the code, and it
  directly contradicted the owner's own *"แยกสีชัดเจน"* (same class as `.sp-zone .upload-btn`
  painting a save button blue on blue). A row that is out of stock takes a red left bar and a pink
  background; one with goods in transit a blue bar; **out-of-stock wins when a row is both**.
  🔍 **The search box is `.stk-find`** on both pages: magnifier, **2px blue border**, and **16px
  font — which stops iOS Safari zooming the whole page on focus**, a real cause of "เลื่อนยาก".
  🖱 **The summary cards are real `<button>`s that filter** (⛔ not `<div onclick>` — keyboard and
  screen readers), press again to clear, and each carries a `.pick` line saying what pressing does.
  ⚠️ **ผลค้นหา is deliberately NOT a button** — it is a result, not a filter.
  🐞 **Two real bugs were found by exercising the clicks, neither visible by reading:**
  **① the `.on` class was landing inside `style`** — the top-border colour was passed as the string
  `'" style="border-top:…'`, which **closes its own `class="` and opens a `style="`**, so the ` on`
  appended after it was swallowed and the two coloured cards never showed they were selected
  ⇒ the colour is a **class** (`card-low`/`card-tr`) now, and ⛔ never build a string that closes
  its own attribute. **② the old ☑ "เฉพาะคงเหลือ ≤ 0" checkbox fought the card**: the render sets
  `zb.checked` from `view`, and the render *also read `zb.checked` back* to force `view="low"` —
  so after one press the view locked on `low` **for ever** and the other two cards were dead.
  ⇒ `STK.view` is the only owner; the checkbox now calls `stkSetView` like a card and the render
  only **reflects** it. ⛔ Never read `zb.checked` back at render time again.
  ⚠️ A `set` parameter added to `stkSetView` to stop the checkbox toggling was **deleted again**:
  reverting it failed **0 checks**, and it is genuinely unreachable because the render keeps the box
  in sync, so the value it sends always disagrees with `view` ⇒ the toggle can never fire. The line
  that really carries the weight is **the `zb.checked` sync in `renderStock`** (reverting *that*
  fails 2), and the comment says so — dead code that looks like a guard is worse than no guard.
  👤 **`sup` can open 📦 สต็อคปัจจุบัน** (`role:["manager","sales","sup"]` — a team role must be
  named explicitly or `tabOk` denies it). ⛔ **Not opened: 📊 รายงานสต็อค** (cost data, manager
  only) **and 🧊 สต็อคกลาง** (bill-cut slips, a different thing) — say that plainly rather than
  implying the whole group opened. ⚠️ `promotrk.test.cjs` locks the group list a `sup` sees, so it
  moved with this (now `promo,psib,stock,otrk,spord,dtd,ptn`).
  Prove it with **`node test/browser/stockui.test.cjs`** (71 checks, self-contained with made-up
  codes and quantities — the repo is public, so the depot's real stock never enters it).
  ⚠️ Verified by reverting each of the 12 guards: the row classes fail **6** checks, the `.stk-find`
  box 5, the checkbox read-back (the old bug) 5, the checkbox calling `renderStock` 4, the inline
  `style` card colour (the other old bug) 3, `order:-1` 2, the `.down`/`.up` restore 2, `data-l` 2,
  `role:"sup"` 2, the phone fold 2, the `zb.checked` sync 2, and `.tblwrap.stk-w` 1.
  ⚠️⚠️ **Three lessons from writing that suite, all of them this project's own rules.**
  ① **`tabOk` takes the tab OBJECT, not a key string** — passing a string makes `x.role` undefined,
  so every non-team role passes every tab and every team role fails every tab ⇒ **4 of §①'s checks
  passed while proving nothing**; there is a check now that the three tab objects were really found.
  ② **A selector that matches on text matched the wrong button** — the "ทั้งหมด" card contains the
  word "หมด", so `/หมด/` found it first and the measurement reported the Choice filter broken when
  the code was correct; both suites now match on the `onclick` attribute. ③ **`!!document
  .querySelector('button.on')` proves nothing** when one card always carries `.on` — assert *which*
  one.
  **📊 รายงานสต็อค is its own tab** (`strep`/`renderStockRep`/`stkValHtml`/`stkValGrp`/`stkValAgg`),
  between สต็อคปัจจุบัน and สต็อคกลาง. The owner asked for the value breakdown on 26 Nov 26 —
  *"ให้ขึ้นโชว์มูลค่ารวมของสินค้าหน่อย และทำให้กดแยกดูมูลค่ารายหมวด รายแบรนด์ได้ด้วยนะ"* — and the
  next day moved it off the stock page: *"ให้ปรับไปอีก tab ข้าง ๆ … วางไว้ระหว่างสตอคปัจจุบัน และ
  สต็อคกลาง(เดิม) แยกไปอีกหน้าเลย เพราะข้อมูลมันเยอะไปละ"*. It is **manager-only**, both as a
  `role:"manager"` tab entry and as a check inside `renderStockRep` — the same gate the ต้นทุน
  columns already carried, because it is cost data. Its warehouse pick is `STK.rwh`, separate from
  the stock page's `STK.wh`, so switching one page does not move the other, and the drill-down
  repaints through `stkVPaint` (which page is open), never `renderStock` directly. Four rules, each one this file states elsewhere: the money is **read from
  the file's own value column (`v`), never recomputed** from ราคาถัวเฉลี่ย × จำนวน (dcode gives no
  pack size and the file rounds — the NTT rule); that column pairs with the **closing** quantity, so
  the ลัง beside it is `r.e`, labelled ยอดปิดวัน, never คงเหลือปัจจุบัน; a row the file left
  **without a value is counted and named, never summed as 0** (the old file marks the gift warehouse
  by `มูลค่า = 0`, so that whole warehouse has no value and the page says so instead of printing ฿0);
  and **หมวด/แบรนด์ exist only in the dcode file**, so with the old file those two chips are disabled
  and the page says why, rather than showing one `(ไม่ระบุ)` band. Category names are shown **as the
  file writes them** (`FABRIC SOLUTIONS`, …): `CAT_TH` holds the price file's own abbreviations and
  does not fit this column, and a guessed translation would be worse than the name the owner already
  reads in dcode. Clicking a category drills into its brands and then its products (`stkVOpen`/
  `stkVBack`, state on the non-synced `STK`), and the panel follows the search box — when it does, it
  says how many of the warehouse's rows it is counting.
  **Everyone sees it** ("เพื่อให้ทางเซลล์ไปขายกันมา"), only the admin writes: every writing
  function tests `cstMgr()` itself, never relying on the button being hidden.
  The admin now **types the bill-cut slip in the app** (`cstNew`/`cstSlipSave`), not in Excel —
  วันที่ตัดบิล · รหัสสินค้า · ชื่อสินค้า · ลัง · ชิ้น · สายวิ่ง (CT11–KA99) · ผู้รับผิดชอบ, plus
  **Note ถึงคลัง** and **Note ที่ไปของสินค้า** at the bottom, with code ⇄ name linked to MASTER
  both ways and **⇉ spread one row across all 12 lines** (the source file bills one SKU into every
  line at the same quantity). Rows can also be **ticked and changed together** (`cstSelTog`/`cstBulk`:
  line, owner, cases, pieces, product, delete, spread) — asked for as "ติ๊กรายการที่จะปรับ แล้วปรับ
  ทุกรายการให้เป็น KA97 ครั้งเดียว"; `sel` lives on the form row only and is never written to a lot,
  and a bulk button with nothing ticked must warn, never fall back to "all rows".
  A row may carry **its own date** (`r.d`): one real lot spans several bill-cut days, so a later edit
  of the slip must not flatten the rows onto the slip's date.
  The un-saved slip is a **`localStorage` draft** (`bdcst:<user>`),
  deliberately NOT part of the synced state. One saved slip = `CSTOCK.slips[sid]` (header only) plus
  one lot per row carrying `sl`/`ln`; **the rows are read back from `lots`, never stored twice**.
  Each slip exports as Excel (`cstSlipXlsx`) or PDF via the browser's own print (`cstSlipPrint`
  into `#prArea`, which must stay a direct child of `body` for the `@media print` rule).
  Status (`รอจัดส่ง · รอเคลียร์` → `เคลียร์ไปบางส่วน` → `เคลียร์หมดแล้ว`) is computed from `clr[]`
  on every render and **never stored as a field**. Every slip and lot is **coloured by the share of
  cases already sent out** (`cstPct`/`cstPctCol`/`cstPctPill`/`cstPctBar`): 0% is always red, 100%
  always green, and in between the hue walks orange → yellow → light green in proportion — the
  owner asked for the gradient, so never collapse it back to three fixed colours, and never let 99%
  render the same green as 100%. The same scale paints the left border, the progress bar, the pill
  and every bar in the report.
  A third page, **📊 รายงานย้อนหลัง** (`cstRepHtml`, `CST.sec==="rep"`), is the year tracker the
  owner asked for: year picker with ◀ ▶, a month table, a slip table, by-product and by-line
  summaries, and a 3-sheet Excel export (`cstRepXlsx`). **Everyone can open it, including sales**
  (only 🧾 ใบตัดบิล is manager-only), and it is **strictly read-only** over CSTOCK — same rule as the
  auto-PO calculator: it stores nothing, syncs nothing, and `CST.ry`/`CST.rm` live on the non-synced
  `CST`. Every figure is recomputed from the stored slips and lots, so the report can never disagree
  with the รายการค้าง page. It also separates **"cut in month X"** from **"actually sent out in
  month X"** (`cstRepOut`, keyed on each clearing's own date), because they are different questions. Recording a sale (`cstClrSave`) writes date +
  quantity + **shop**, searched through `cstStoreIdx()` which takes `STOREPROD.stores` (the monthly
  insight file, the source the owner named) first and `STORE`/`PJP.out`/`STOREDAILY` as fallbacks.
  The Ex.export file (which shops the bills were cut into) is read by `parseCStockEx`: the shop code
  is the **`ผู้สั่งซื้อ (ID)`** column, matched by **exact header text** — `ผู้สั่งซื้อ` is a
  substring of it, so `indexOf` picks the wrong column — cancelled bills are skipped, and it lands
  in **`CSTOCK.ex[sid]`, a map of its own**, because the owner submits the slip first and attaches
  the file later, so slip and file are saved at different times from different tabs.
  A slip billed into **one or two shops gets no Excel file at all** — the admin picks the shop in
  the app (`cstExManOpen`/`cstExManSave`, the 🏪 button beside 📎). Those rows live in
  **`ex[sid].man`, never mixed into `rows`**, so a later Ex.export upload cannot wipe them
  (`cstExSet` carries `man` over) — and because `ex` merges newest-wins as one record, `api/save.js`
  merges the two halves separately (`mergeExOne`: the newer record wins but a missing `file` half is
  refilled from the other side; `mergeExMan` unions the rows by id). Removing a hand-keyed shop
  writes a **tombstone `x:1` in place**, never a splice, or a stale tab puts it back. Everything on
  screen, in the Excel export and on the printed slip reads the combined figures through
  **`cstExStat`**, so the two halves can never be counted differently. `CST_EX_FAV` pins
  **ปิโตรเลียมไทย / ซีอาร์ซีไทวัสดุ** (all their branches) to the top of the picker — matched on the
  shop NAME, since each has several codes.
  `cstExRead` also accepts **admin 2's own summary file** (`Stock_2026.xlsx`): one sheet holding
  several lots as **blocks** (title row, then `เส้นทาง · วันที่ใบแจ้งหนี้ · เลขที่ INV. · รหัสร้านค้า
  · รายชื่อลูกหนี้ · หัวเรื่องคำสั่ง · จำนวนเงิน`). `cstExStock` splits the blocks and `cstExMatch`
  attaches each to the slip it belongs to, scored by **bill date first** (×10, plus a bonus when the
  block's main date is the slip's date) then by line; a block that matches no date at all is
  **reported, never guessed onto a slip**.
  🙈 **A hidden Excel column is not data.** The hidden flag only reaches SheetJS when the workbook
  is read with `cellStyles:true` (`CST_XOPT`), and every cstock reader does, then blanks hidden
  columns before matching headers (`cstHidden`). Admin 1's file copies one sheet into the next, so
  three sheets still carried a second product in hidden columns G–J; read as real, it put a product
  the owner could not see on every slip. Never drop `cellStyles` from these readers.
  The 4 historical lots the owner sent (Oct 26) are seeded by **`cstImport`** from `cstImpDefs()`,
  run once from `loadData`: it skips any slip that already exists **or carries an `sdel` tombstone**,
  so a deleted slip never comes back. Every imported row starts **not cleared** — the clearing
  history the files record lives in the slip note for the admins to tick off themselves. Data
  already pushed is repaired by `cstImpFix`, which is versioned on the slip itself (`fx`, which
  survives `mergeState` because a slip merges as one record) and only removes clearings whose
  date+recipient match what the import wrote, so an admin's own entry is never eaten.
  The 906 customer rows that go with them are deliberately
  **not in the repo** (it is public) — the owner attaches them by uploading his own file once.
  The **รายการค้าง page groups rows under their slip** (`cstListHtml`): one block per bill-cut
  slip, click to open, then **tick any number of rows and save them in one go** — a tick only
  selects (`cstSelRow`, `cstSelGrp` for a whole slip), and `cstBulkSent` opens **one** dialog that
  asks the date and **where it went** once and writes each row's own remaining quantity
  (`CST.clr.ids`); the quantity fields are hidden in that mode. Opening the dialog per row was the
  complaint — *"ติ๊กรายการแล้วมันขึ้นไล่ให้ปรับทีละตัว"* — so a tick must never open it.
  `cstBulkUnsent` reverses a selection, and 📝 on a row still does a partial amount.
  Each row shows the four figures the owner asked for — **วันที่ตัดบิล (always, even when the slip
  has one date) · ทั้งหมด · เคลียร์แล้ว · ยังค้างรอเคลียร์** — and the clearing detail is
  **hidden behind ▼ ดูรายละเอียด** (`cstRowTog`, state on the non-synced `CST.row`), where each
  dispatch is one line with its own 🗑 (`cstClrDel`). Never put that detail back in the row: the
  shop + date + PO text made the table wider than the card and pushed the action cell off the right
  edge, so rows with clearings silently lost their buttons (measured: right edge 1409 against a
  1216-wide card) — which is what "บางตัวมีปุ่มท้าย บางตัวไม่มี" was. The table is wrapped in
  `.tblwrap` so an overflow scrolls instead of clipping.
  **Three different units live on this one screen and must never share a word**: a 🧾 bill-cut
  slip, a 📦 product line inside it, and a case. The header used to read *"ของที่ตัดบิลไว้
  (16 รายการ)"* counting **outstanding product lines after the filter**, while 📦 ออเดอร์พิเศษ
  counts **slips** — so the owner compared `16` with `3 + 4` and asked *"ทำไมจำนวนบิลในหน้าเก่า
  ไม่เท่ากันกับที่เคยลงไว้"* (25 Nov 26). Nothing was lost; the words collided. The header now
  states **both** numbers (`cstListHtml` returns `slips`/`slipsAll` beside `n`), and because the
  default filter is `CST.only="open"` a slip with everything cleared vanishes from the list
  entirely, the page now says how many slips are hidden and why. The spord month card says
  **ใบออเดอร์** in every state, including zero. Keep all three units named apart.
  **🫙 …and "hidden" has to be reachable, not merely counted** (`cstHidWhy`/`.cst-hid`, owner
  3 Dec 26 on his 2 Nov slip: *"สินค้าที่ส่งออกไปแล้วไม่ขึ้นสถานะว่าส่งออกไปไหนบ้าง … อยากจะทวน
  รายการที่ส่งของออกไปครบแล้ว ไม่สามารถกลับไปเช็ครายการนั้นได้"*). **Nothing was lost** — the
  clearing history was intact behind the `CST.only="open"` filter. Measured against his exact slip
  (2 รายการ · 214 ลัง, one line fully sent and one at 62/68): the fully-sent line is filtered out
  and the header said only **`· แสดง 1`**, a bare number with no reason and no way back; and
  **`cstListHtml`'s filter is applied on pages that have no filter control** — `#cstOnlyBox` lives
  in the 🧊 สต็อคกลาง markup alone, so `spOutHtml` and `spAskOutHtml` render **zero** filter chips
  and the owner genuinely could not switch. Worse, measured on the same slip with everything sent:
  `cstListHtml` returns an empty string and **📦 ออเดอร์พิเศษ draws 0 slip blocks with no message
  at all** — a whole slip reading as deleted. Two fixes, both inside `cstListHtml` so every caller
  gets them: the slip header carries a real **button** naming what is hidden
  (`🫙 ซ่อนที่ส่งครบแล้ว N รายการ — กดดู` → `cstSetOnly('all')`), and a filter that hides
  **everything** returns a line saying so with the same button instead of empty HTML. Four rules:
  the wording follows the **filter actually selected** (`cstHidWhy` — `done` hides what is still
  outstanding, and `old` hides a mixed set so it says nothing specific), never a hard-coded "ส่ง
  ครบแล้ว"; **filter-hidden and search-hidden are different facts** and are counted separately
  (`hidF`/`hidQ`), because only the first is fixed by the button; it is **read-only** — the button
  writes `CST.only` on the non-synced `CST` and posts nothing, and `cstSetOnly`→`renderCStock`
  already re-renders the spord page when `CURTAB==="spord"`, so no new plumbing was needed; and the
  button must **look like a button** (`.cst-hid`, amber, 30px — the `.btn-ghost` lesson).
  Prove it with **`node test/browser/cstock.test.cjs`** (262 checks; 249 without the two private
  fixtures). ⚠️ Verified by reverting each guard: the header button fails 3 checks, the
  filtered-to-empty line 2, and `cstHidWhy` 1. ⚠️ **The 390px guard needs BOTH layers reverted to
  fail** — the button sits in `.cst-n`, and either giving it its own line *or* letting it wrap
  (`max-width:100%` on `.cst-hid`, `min-width:0` on `.cst-n`) is enough on its own; with both
  removed it runs **122px past the card edge**. Do not claim either one alone as the fix.
  That bar **must stay on screen** (`.cst-bulk.stick`, sticky under the 60px header): it is
  rendered once above all the slip blocks, so with a 16-row slip open the owner ticked rows and the
  bar sat 289px above the viewport — "ติ๊กแล้วไม่มีปุ่มขึ้นมาให้". Never drop the sticky, never put
  `overflow` on `.panel`, and keep the ticked rows highlighted whole-row (`.cst-rt tr.on>td`, painted
  on `>td` not `tr`).
  **Neither page header carries any upload or create button**: ➕ ตัดบิลใหม่ lives inside the
  🧾 ใบตัดบิล page, and a shop file belongs to one slip, so it is attached from 📎 inside that
  slip — or from **📎 in the slip form itself** (`cstFormEx`), which saves the new slip first,
  since a file cannot attach to a slip that has no id yet.
  **`คงเหลือ` is always computed (`cstLeft`), never read from a file or a form** — the owner's
  original notes said "85 … 50 … 5 … คงเหลือ 12" when 85−50−5 is 30, and that hand-typed number is
  exactly how stock got forgotten. Clearings live **inside the lot record** (`clr[]`), not a
  separate map, because one re-uploaded file is the whole truth and a separate map would leave
  orphan rows. The merge is a union per lot id, so **a file missing some lots cannot delete them**;
  removing one needs the `CSTOCK.del` tombstone (`sdel` for a whole slip, which also drops its
  `ex`), and a row that already has clearings cannot be dropped by editing the slip at all.
  The Excel round-trip stays for old data: `parseCStock` finds its columns by header text and
  **refuses the whole file** on a missing sheet, missing header, duplicate lot id, a row with no lot
  id, or a clearing that references a lot that does not exist — swallowing that last one would make
  the remaining quantity read higher than reality. When writing the template, a formula cell must
  carry a cached `v` as well as `f`: **SheetJS drops formula cells with no value**. Prove all of it
  with **`node test/browser/cstock.test.cjs`** (262 checks; it must load the page over a real origin,
  not `setContent`, or the draft's localStorage is blocked). Rules: `HANDOFF.md` §5.
  **A slip is named `วันที่ · N รายการ · N ลัง`** (`spSlipTitle`/`spDateShort`, owner 26 Nov 26:
  *"ใช้วันที่ - จำนวนสินค้า - จำนวนลัง ขึ้นแทน เช่น 11 พ.ย. 7 รายการ 160 ลัง"*). It replaced the
  product-name title of earlier that day, which overflowed on a phone and made two slips that start
  with the same product unreadable apart. The Thai year appears **only when the slip is not from
  this year**, so today's slips stay short. The slip id stays as a small reference line, because
  admins quote it to the warehouse, and a slip with no date or products falls back to the id rather
  than rendering blank.
  **An order carries one of three purposes** (`SP_GRP`, brought back 26 Nov 26) shown as a `.sp-tag`
  on every card and header: **🎯 ตัวกระจาย** (the supervisor opens it; it has to reach many shops),
  **🧾 ตัดบิลรอส่ง** and **🚚 ส่งแล้วรอตัดบิล**. **No data was migrated and none needs to be** — `A`
  and `B` keep exactly the meaning they have had since 18 Nov 26 and only their labels changed, `D`
  is the new one, and a slip with no flag still reads as `A`. Never reassign what a letter means:
  every stored slip would silently change type.
  **The slip page's tabs depend on the slip's type** (`SP_TABS`/`spTabsOn`, owner 26 Nov 26):
  🎯 ตัวกระจาย runs **① 📋 แอดมินสั่ง → ② ✍️ ซุปจด → ③ 📲 เซลล์คีย์ → ④ 🔎 แอดมินตรวจ →
  ⑤ 🚚 คลังจัดส่ง** (① was added 1 Dec 26 — see the 📋 section below), while
  🧾 ตัดบิลรอส่ง and 🚚 ส่งแล้วรอตัดบิล are **two steps only — ① เซลล์คีย์ → ② คลังจัดส่ง**
  (owner, 26 Nov 26: *"หลังจากเซลล์คีย์ออเดอร์มา แค่ให้แอดมินมากรอกส่วนของคลัง ว่าสินค้าออกไปกับ
  เลข GIN ไหน สองขั้นตอนเท่านั้นเอง แอดมินไม่ต้องมาเช็คเหมือนร้านที่กระจายเยอะ ๆ"*), so the whole
  🔎 แอดมินตรวจ comparison belongs to D alone and A/B get a small **เลข GIN box inside คลังจัดส่ง**
  (`spGinNote`/`spGinNoteHtml`) that writes the same `CSTOCK.gin[sid|date]` record with empty `rows`
  — no new section, and it needs no allocation file. **📊 รายงาน** is appended for the
  manager. The step numbers are therefore computed from what is actually shown, never written into
  a label. A slip with no ซุปจด step must also **drop the เป้า / ยังขาด / ผล columns** (`spHasTgt`),
  or the rep's page reads as if someone forgot to set a target. The tab row is drawn into
  **`#spTabs`, the first element of the view** — the same `.tabs2` row the other groups' sub-tabs
  use, so it sits under the main tab bar instead of inside a panel halfway down the page
  (*"เอากรอบในนั้นขยับขึ้นมาอยู่ด้านบนให้เห็นชัดชัด"*). `spOpenSlip` lands on the first tab that slip
  really has, never a hard-coded `"key"`. **🧾 เลขออเดอร์ is retired** (*"มันซ้ำกับหมวดคลังจัดส่งแล้ว"*)
  the same way a retired upload slot is: `off:1` keeps it out of the row while `spSec` still opens it
  and `spOldHtml`/`CSTOCK.sub`/`subdel` keep working, so putting the line back restores it with its
  history. Everyone may *open* every tab; who may *write* is checked inside each function. Only the
  first three are per-day, so `spDayPick` is hidden on the others (`SP_DAYTABS`).
  **④ is called 🚚 คลังจัดส่ง** (renamed from คลังจัดส่ง on 27 Nov 26) **and is the admin's daily
  verification record** (`spDayChk`/`spOutChkHtml`/`spChkXlsx`/`spChkPrint`, owner: *"ทำให้หน้านี้
  เป็นส่วนของแอดมินที่ตรวจข้อมูลการคีย์ว่าตรงหรือขาดหรือเกินกี่ลัง แล้วตรวจสอบกับทางคลังเป็นรายวัน
  จากเลข GIN ที่ตรวจมาจากหน้าแอดมินตรวจ … หรือดึงออกมาเป็น EXCEL PDF ได้เหมือนเดิม เพื่อเก็บเป็น
  record"*). One row per day the admin has checked — วันที่ · GIN · เซลล์คีย์ · คลังจัด · **ขาด** ·
  **เกิน** · ผลตรวจ — tapping a row opens the products that disagree, and the whole slip exports to
  Excel (สรุปรายวัน + รายการที่ไม่ตรง) or PDF through the browser's own print, both read from
  `spDayChk` so the document and the screen cannot disagree. Three rules: **the difference is
  computed per product code and only then summed**, because case sizes differ and a net difference
  in pieces converted once is a meaningless number; **ขาด and เกิน are separate buckets and are
  never netted off** — short 5 cases of one code and over 5 of another is not "ตรง"; and a row the
  rep never keyed counts as เกิน while a row the warehouse never shipped counts as ขาด, both of
  which the admin has to chase, so neither may be skipped. Rows whose units cannot be converted are
  counted and reported, never treated as 0. The volume roll-up by product that used to be the whole
  page is still there, below. Read-only.
  **For 🎯 ตัวกระจาย, ④ คลังจัดส่ง is a report read out of the allocation file, not a form**
  (`spAllOut`/`spOutAllocHtml`, owner 26 Nov 26: *"ให้ใช้ไฟล์ที่แอดมิน up เข้าไป … ระบบขึ้นรายงาน
  ได้เลยว่าคลังจัดส่งไปแล้วทั้งหมดกี่ลัง … ไม่ต้องรอซุปจดหรือเซลล์คีย์ เพราะเป้าหมายของออเดอร์แบบนี้
  คือการ match ข้อมูลออเดอร์ที่เซลล์คีย์ กับคลังจัดของให้ตรงกัน"*). It reads the **stored** checks
  (`CSTOCK.gin[sid|date].rows`), not the file held in memory, so it reads back without re-uploading;
  it needs no target and no keyed figure; it converts ลัง/แพ็ค/ชิ้น through `alPcs` and **reports the
  rows it cannot convert instead of guessing 1**; and it is **strictly read-only** over CSTOCK. ใบ A/B
  keep the manual สต็อคกลาง clearing exactly as before, and a D slip's lots are untouched — they are
  still on 🧊 สต็อคกลาง. **`spSent(sid)` is the one answer to "how many cases have left the
  warehouse"** (allocation for D, lot clearings for A/B); the month card, the tab and the manager
  report all call it, or a card shows 0% while the tab inside shows 27%.
  **📦 Each admin-check day opens with a per-PRODUCT summary** (`spCmpProd`/`spProdSumHtml`, owner
  28 Nov 26: *"สรุปยอดจำนวนสินค้าแต่ละรายการหน่อย ว่ามีคีย์ออกไปทั้งหมดกี่ลัง เป็นของสายไหนกี่ลัง
  ตรงกี่ลัง ขาดกี่ลัง … แอดมินไม่ต้องการดูเป็นรายงานรายสายแบบนี้ แต่ต้องการดูสรุปยอดรวมของสินค้า
  ทั้งหมด ผลต่างมาจากส่วนไหน แค่นั้นพอ"*). **The unit of comparison is the product code, not the
  line**: one row per code — 📲 เซลล์คีย์ · 🚚 คลังจัด · ✅ ตรง · ขาด/เกิน — with the lines as small
  chips inside that row, so "เป็นของสายไหนกี่ลัง" is answered without a section of its own. A chip
  shows what the warehouse **shipped** for that line and turns red when that line's keyed figure
  disagrees, because a code can total correctly for the slip while two lines have it swapped.
  Above the table, five cards and a **"ผลต่างมาจากส่วนไหน"** line that splits the difference into
  its causes: คลังจัด แต่เซลล์ไม่ได้คีย์ · เซลล์คีย์ แต่คลังไม่ได้จัด · จำนวนไม่ตรงกัน.
  **ตรง/ขาด/เกิน are computed per code and only then summed** — short 5 cases of one code and over
  5 of another is not "ตรง", the same rule as the daily check; and quantities are summed in pieces
  and split back at the end (`alPcs`/`alSplit`), never by adding case counts, because every code has
  a different case size and the file mixes ลัง/แพ็ค/ชิ้น in one row. A row that cannot be converted
  is **counted and named**, never guessed at 1 — and that is why `spCmp` now **borrows a code's case
  size** from another row of the same code, or from `MASTER.det[code].ps`, when the allocation file
  has no row for it: those are exactly the "เซลล์คีย์ แต่คลังไม่ได้จัด" rows, so without the fallback
  the whole ขาด figure vanished. On a phone the table folds to one card per code (`.sp-pfold`).
  **The old per-line report (`spCmpLines`/`spLineSumHtml`/`spLnCs`) is retired, not deleted** — the
  functions still work; putting the one call back in `spAdmHtml` restores the whole block, the same
  way a retired tab comes back. `SP.cmpLn` and its filter are untouched and now driven by the chips.
  **💰 No money on the admin's two tabs** (owner, 28 Nov 26: *"ส่วนของคลังจัด และแอดมินตรวจ เอาพวก
  NIV ออกไปละกัน เอาไปขึ้นโชว์ในรายงานของ manager อย่างเดียว แอดมินจะได้ไม่งง แล้วเน้นตรวจจำนวน
  ชิ้น และลัง แทน"*). ③ แอดมินตรวจ and ④ คลังจัดส่ง — screens, Excel and PDF alike — carry only
  quantities; **📊 รายงาน is the one place GSV/NIV appear**, and it is owner-gated (`spRptOk`).
  **This hides, it does not stop storing**: `spCmp` still computes `sum.sNiv`/`sGsv`/`fNiv` and the
  check still saves `gin[].rows[].g`/`.v`, so the report reads back unchanged and nothing has to be
  re-uploaded if he ever wants a figure back on the admin screen.
  **📅 ④ คลังจัดส่ง opens on the calendar, like ③** (`SP_DAYTABS` now holds `out`, owner 28 Nov 26:
  *"flow งานส่วนของหน้าแอดมินตรวจมาคลังจัด ทำให้ต่อมาเป็นปฏิทินเหมือนกันหน่อย … โดยการเลือกวันใน
  ปฏิทินเป็นสเตปแรก"*). Picking the day is step 1, then **`spOutDayHtml`** shows that day's result
  — keyed · shipped · short · over · the products that disagree, with that day's Excel/PDF — and the
  all-days table stays below as **📒 ประวัติการตรวจย้อนหลัง**. All three read the same `spDayChk`.
  ⚠️ Putting a day picker on a read-only tab exposed a real defect: `spRepRec`/`spRepByLine` called
  `spRepOk()`, which **creates `CSTOCK.rep` while merely drawing the page**. `cstOk()` now builds
  `key`/`gin`/`rep` with the rest of CSTOCK's permanent shape and the readers go through
  **`spRepAll()`**, which creates nothing — a read-only page must never become a change that a later
  save carries to the server.
  **📋 รายการที่ขายออกไปแล้ว** (`spSoldHtml`) is the ตัวกระจาย page's detail list: per product, cases
  sold, free goods, **how many shops it reached** and the money, all from the stored check. `alPick`
  counts distinct shops per line·code and stores **only the count** (`rows[].sh`, `shop[code]`), never
  the shop codes — the `pmCodeSet` rule, and the repo is public. Shops are **not summed across days**
  (a shop can buy twice); the biggest single day is shown and the page says so.
  **🎁 The free-goods mechanic is derived from the allocation file itself** (`alMech`, owner 26 Nov 26:
  *"ลองจับรหัสและ mechanic การแถมของแต่ละโปรจากไฟล์ bum ดู"*). Measured on his real
  `BUM_DT_Dec26.xlsx`: the BBF block holds **only 24 rows, all for the file's own round
  (01/12/2026–31/12/2026) and all แถมตัวเอง** — none of the eight codes on the promo slides he sent,
  and it cannot express a cross-product free (Lux buys Rose, gives Sakura). **So BUM cannot answer
  this question** and the pairing is read out of what the warehouse actually shipped. Measured on
  the real 10,428-row allocation file: **the true partner co-occurs in 100% of the orders carrying
  that free line**, while codes merely bought alongside sit at 85% / 70% / 40%, so a ≥95% threshold
  separates them cleanly on all 7 pairs — and the **modal (sale, free) quantity pair in the file's own
  unit** reproduces Unilever's own wording exactly (ซิตร้า 2 ชิ้น:1, ลักส์ 2 ชิ้น:2, Happy Slot
  1 แพ็ค:1). Never reduce that pair to a ratio: 2:2 would print as "1 แถม 1". **Two candidates can
  tie at 100%** (65691965 ties with ลักส์ in the real file) — self-pairing wins first, then
  co-occurrence, then modal consistency, and **a remaining tie stores nothing rather than guessing**,
  because a wrong pair makes the page accuse the warehouse of short-shipping. The pair and the shop
  counts are saved on the check (`gin[].mech`/`.shop`, rebuilt field by field in `api/spord.js`), so
  they read back without the file.
  **🎁 ของแถมตามโปร** (`spBbf`/`spBbfHtml`) then compares formula against reality, taking the derived
  pair first and the BUM `ex` block only for codes the allocation file never paired (owner 26 Nov 26:
  *"ลองจับรหัสและ mechanic การแถมของแต่ละโปรจากไฟล์ bum ดู เช่นซิตร้าในออเดอร์นี้มันเป็นโปรสองแถมหนึ่ง
  ลักส์เป็น 2 แถม 2"*). Nothing has to be typed in and no new file is uploaded: `parseBUM` already
  stores the Non-Cust sheet's BBF block per code — **`fb` = AU buy cases · `fc` = AV free product
  code · `fq` = AX free cases**. The section sits under the allocation report and compares the
  formula against what the warehouse actually shipped. Four rules: **free goods cross product codes**
  (Lux buys Rose and gives Sakura), so the expected quantity accumulates **on the free code**, never
  on the bought one; a row whose `fc` is blank is read as "แถมตัวเอง" and **says on screen that the
  file did not state a code**; the expected figure is **(ประเมิน)**, because it is computed over the
  whole slip while the promos cap sets per shop, and the page says a small difference is not an
  error; and a code the BUM file carries no BBF row for is **counted and listed, never treated as 0**.
  BUM is the depot's cost file, so the whole section is **manager-only inside `spBbfHtml`**.
  **The slip header carries one admin button, ✏️ แก้ไขใบ** (`spGrpBar`, shared by `spBarHtml` and
  the slip view). The type picker moved **inside the edit form** on 26 Nov 26 — *"ให้ย้ายมันเข้าไป
  อยู่ในปุ่มแก้ไขใบ ให้ต้องกดแก้ไขใบก่อนแล้วค่อยไปเปลี่ยนประเภทใบ"* — so a stray tap on the header
  can no longer retype a slip. The slip view used to overwrite `#spBar` with its own string, so the
  buttons vanished the moment you opened a slip — which is why the owner could not switch an
  order to ตัวกระจาย at all. `spEditSlip` reuses `cstSlipEdit` + the สต็อคกลาง form exactly as
  `spNewOrder` does; both `cstSlipEdit` and `spSetGrp` had `g:(s.g==="B")?"B":"A"` hard-coded, which
  silently demoted a 🎯 ตัวกระจาย slip to ตัดบิลรอส่ง — **always read the type through `SP_GRP`**.
  **The 📥 allocation upload sits at the top beside ➕ สร้างออเดอร์ใหม่** (`spAlBtnHtml`/`#spAlBox`),
  not inside one slip's admin tab — *"ไฟล์นี้อัปทีเดียวใช้ได้ทั้งระบบ"*. It is the one exception to
  the single-upload-button rule.
  **But "not stored" must never read as "not uploaded"** (the owner, 26 Nov 26: *"ผมอัพไฟล์
  allocation ไปหลายรอบมาก ทำไมมันไม่เซฟให้ … ถ้าไม่มีอะไรเปลี่ยนแปลง ให้คงไว้ตามเดิม ไม่ต้องลบออก"*).
  Measured on his real 1.7 MB file: the upload **did** save — 1,789 orders / 452 KB posted to
  `/api/ordtrk`, no error. Two real defects sat behind the complaint, and both are fixed:
  **① `parseAlloc` replaced `ALLOC` instead of merging it**, so a narrower export dropped the days
  already read — it now unions the GIN map and the day list and reports how many it carried over
  (`kept`); **② every label read the memory-only `ALLOC`**, so after each refresh the page said
  *ยังไม่ได้อัพไฟล์*, which is exactly why he uploaded again and again. `parseAlloc` now also writes a
  **tiny note** — `CSTOCK.alc = {up,file,d1,d2,n,days,by,byName}`, a few hundred bytes, the file name
  and the days it covered, never the file — and `spAlcRec`/`spAlcTxt`/`spAlLabel`/`spAdmHtml` read it
  when `ALLOC` is gone, naming the file and saying the saved checks are still there. `alc` is a
  field on `CSTOCK`, which `api/save.js` rebuilds from an explicit list, so it needed
  `pickNewerAlc` there (newer `up` wins; a tab that has never heard of the field can never blank
  it) and three cases in `merge-safety`.
  **📥 …and on 27 Nov 26 the file itself was finally kept** (`api/alloc.js`, `ALLOC_PREFIX`,
  `alPack`/`alUnpack`/`alPush`/`alFetch`). The note was not enough: the check genuinely needs the
  file for any day nobody has checked yet, so a phone that had never read it still asked for it —
  *"ตอนกดตรวจเลขจริงมันขึ้นให้อัปไฟล์ ซึ่งไม่แน่ใจว่าทำไมต้องอัป … เพราะผมอัพไฟล์ Allocation ไปแล้ว"*.
  The answer is to keep the file, not to word the prompt better. **It gets its own month-sharded
  blob, never `bd-data-*`** — the ORDTRK reasoning exactly. Measured on his real export (9,465 rows
  · 144 GINs · 10 days): the in-memory structure is 1,960 KB, and **776 KB / 125 KB gzipped** in
  the compact form stored (product names and pack sizes deduped into one map per month, zero
  quantities dropped, shop codes as an array) ⇒ ~2.3 MB / 376 KB gzipped a month, which a phone
  downloads fine and which is far under Vercel's 4.5 MB request cap. Verified end to end against
  that file: 144 GINs stored with none dropped, a second upload of the same file changes nothing,
  and the check comes back **identical to the satang** after the round trip — the only values that
  move are Excel's own float noise (`1500.0000001199999` → `1500`), which every screen already
  printed as 1,500.
  Three rules: **inside one GIN the side covering MORE DAYS wins, not the newer upload**
  (`pickGin`) — a GIN usually spans several days (measured: 117 of 145), so an export filtered to
  the last day holds only part of it and newest-wins would quietly shrink it, making the earlier
  day's check under-report; **a GIN that spans a month boundary is written into both months**, or a
  check on the 1st cannot see a GIN that started on the 30th; and the name/pack maps **only grow**,
  so a file that does not mention a code can never drop the name another file gave it. The page
  fetches the month by itself when the admin opens the check (`alHasMon`/`AL_WAIT`, one request per
  month per tab) and `spGinGo` waits for that same in-flight request rather than firing a second
  one — otherwise the button asked for the file while the answer was already on its way. Reading is
  manager-only, like the check itself. Prove it with the `api/alloc.js` cases in
  **`node test/merge-safety.test.mjs`** (330 checks) and the round-trip cases in
  **`node test/browser/spord.test.cjs`** (630 checks).
  **④ คลังจัดส่ง is the สต็อคกลาง flow, not a copy of it.** Nothing was migrated and nothing needs
  to be: the lots already live in `CSTOCK.lots` keyed to the slip by `sl`, so `spOutHtml` just calls
  the same `cstListHtml`/`cstSelBarHtml` filtered to this slip and force-opens the block. 🧊 สต็อคกลาง
  is untouched and the two pages can never disagree. Never fork the clearing code.
  **🚚 ④ opens with the one thing no file can answer: what the warehouse actually shipped**
  (`spWhqHtml`/`spWhqOrders`/`spWhqSt`/`spWhqOkSel`/`spWhqSaveOne`, owner 29 Nov 26: *"ส่วนนี้ไว้ให้
  แอดมินทำงานต่อหลังจากตรวจเลข GIN ให้ไปกระทบกับจำนวนที่คลังจัดจริงอีกทีนึง ว่าจำนวน match กันกับ
  ของที่คลังส่งออกจริงถูกต้องไหม ซึ่งข้อมูลส่วนนี้ไม่มีไฟล์ ให้แอดมินกรอกเองได้เลย โดยสามารถเลือก
  ครอบทุกออเดอร์เพื่อกดตรวจสอบว่าถูกต้องได้ และเลือกกดบางออเดอร์เพื่อใส่ว่าคลังจัดจริง มากกว่าหรือ
  น้อยกว่าในระบบแสดงได้"*). The allocation file says what the warehouse **picked**; nothing says what
  left the building, so the admin checks with the warehouse and types it. The unit is the **order
  number** the reps keyed that day, and "ระบบแสดง" is read through the very `spOrdFind` the rep's
  page uses, so the two pages cannot state different quantities. It is on **every slip type**,
  because every type has a เซลล์คีย์ step. Tick all (or some) → ✅ ยืนยันว่าตรง in one call;
  📝 on one row opens ลัง / ชิ้น / หมายเหตุ and the difference is computed.
  Storage is its own keyed map **`CSTOCK.whq["sid|YYYY-MM-DD|ORDERNO"]`**, never a field on the
  gin record: the admin ticks one order at a time, and newest-wins on a shared record would let two
  admins clobber each other (the `mergeExOne`/`mergeSubOne` lesson). Writes go through
  **`api/spord.js` `act:"whq"`** — manager only, checked on the server, and **the server builds the
  key** from sid + date + order number, so a client cannot smuggle one in; a bulk tick sends at most
  `WHQ_MAX` (300) items in one call and the template's constant must stay in step with the server's.
  Four rules: **un-confirming writes `ok:0`, never a key delete** (a stale tab would union it back —
  the `del:1` / `it:{}` rule); **three states never collapse** — ยังไม่ตรวจ / ตรวจแล้วตรง /
  ตรวจแล้วไม่ตรง; **ลัง and ชิ้น are compared in separate columns** and printed with `spDiffTxt`,
  because case sizes differ per code; and an order whose quantity the system does not know yet is
  **รอไฟล์ยอดขาย**, never 0 (the `spRow`/`spCases`/`spNoSum` rule). `cstOk()` builds `whq` with the
  rest of CSTOCK's permanent shape, and `mergeState` merges it `newestByAt` per key with a deleted
  slip dropping its keys. Prove it with the §10 cases in **`node test/browser/spord.test.cjs`**
  (630 checks — §11 covers the per-line expand, the picking-file quantity source, the per-order
  date and the per-role landing) and the `CSTOCK.whq` cases in `merge-safety` (337).
  **📊 รายงาน answers "what is this slip worth, and what is it net of the reps' sales?"** — cases cut
  / keyed / sent / outstanding from the lots and `CSTOCK.rep`, money from the **admin's stored check**
  (`CSTOCK.gin[].rows[].g`/`.v`, the allocation file's own GSV/NIV), and the day's total from
  `ohSale`. The special order's money is **part of** the daily sales, so the net column **subtracts**
  it. A day missing either side shows **—** and is counted in a banner: never print 0 or the gross
  figure as if it were net.
  **The ← ย้อนกลับ button steps inside the page** (`spNavPush`/`spNavBack`, `SP.hist`): tab → slip
  list → month, and only then out to another tab. `NAV` alone holds tabs, so it used to jump
  straight out of the group.
  **The day picker is a month calendar, not a list of chips** (`spCalHtml`, owner 26 Nov 26:
  *"หน้าบันทึกแล้วของแอดมิน ให้ขึ้นเป็นสีทึบในปฏิทินแทน ไม่ต้องขึ้นวันข้าง ๆ แบบนี้ ไม่งั้นมันจะลิส
  ออกมาเยอะมากแน่ ๆ"*): days with data are solid blue, days the admin has checked solid green, the
  selected day outlined. **`SP.cm` (the month shown) is separate from `SP.day` (the day selected)** —
  the `PJ.ym`/`PJ.d` rule — or stepping back a month snaps forward again on every render.
  Its **◀ ▶ are 44px and blue**: they inherited `.cal-head`'s 34px grey, the smallest tap target on
  the page while every other stepper is a 39×40 blue `.dstep-b`, and a thumb that misses reads as
  *"ปุ่มเลื่อนซ้ายกดไม่ได้"* (26 Nov 26). The buttons themselves always worked — measured at 390px,
  `elementFromPoint` returned the button and a real click stepped 11 → 10 → 09 — so the fix is the
  target, not the handler.
  **`spDays` must test for real content, not for a key** (`spDayHas`): deleting here writes an empty
  record or `del:1` rather than removing the key, so the date chips kept showing days the owner had
  already cleared. **Every counter that walks `CSTOCK.key`/`CSTOCK.gin` must go through `spDayHas`
  too** — `spMonKeyed`/`spMonGin` (the month card) and `spSlipCard` counted bare keys, so a day the
  admin had un-checked (`del:1`) or a GIN note saved and then emptied still read as "ตรวจแล้ว". The
  owner opened a month card reading *"แอดมินตรวจ 2 วัน"* with nothing inside the slip (26 Nov 26).
  The month card and the slip page must always count with the same function, or they disagree.
  **The entry tables freeze their header** (`.tblwrap.sp-freeze`): the wrapper scrolls in both axes
  and `thead th` is `position:sticky;top:0` with an **opaque** background — sticky against the page
  instead would pin the header over the first row, which is why it was removed once before.
  **Each slip type belongs to one side of the depot** (`SP_SIDE`/`spTypeLines`, owner 26 Nov 26:
  *"ตัวกระจาย จะมีแค่สาย CT และอีกสองรูปแบบ ตัดบิลส่งของ ส่งของตัดบิล มีแค่สาย KA จะได้ไม่งง"*):
  🎯 ตัวกระจาย offers the **9 CT lines**, 🧾/🚚 the **3 KA lines**. He named the exception himself —
  *"ยกเว้นในส่วนของคลังจัดส่ง ออเดอร์สร้างจาก KA อาจจะคีย์เข้า CT เป็นตัวกระจายได้"* — and that page
  never goes through `spSlipLines`: it reads the line off the allocation file and the lots. **A line
  the slip's own lots name is always appended**, even when it is on the other side, or work already
  keyed would vanish from the screen while the data sat in the state.
  **👤 The rep's whole flow is one screen** (owner, 26 Nov 26: *"ให้เห็นเฉพาะที่ sup ตั้งไว้ให้คีย์
  เท่านั้น … flow ใช้งานมุ่งตรงไปที่แค่หมวดเซลล์คีย์เท่านั้นพอ หมวดอื่นดูได้ แต่แก้ไขไม่ได้"*).
  `spSlipsView` shows a `sales` account **only the slips carrying work for their line** (`spSlipHasMe`)
  and `spDays` only their own line's days — but `spSlips()` itself is **not** filtered and a slip
  already open is never ejected (`keepSid`), because this is screen tidying, not a permission; writes
  are still checked in `api/spord.js`. An empty list for a rep must say *"ยังไม่มีงานที่ต้องคีย์ของ
  สายคุณ"*, never "there are no orders". `spFirstSec`/`spSec` land a rep on **② เซลล์คีย์**, where
  `spRepHomeHtml` lists every day the supervisor set — **past and future** (he sets targets weeks
  ahead, so no picker is ever capped at today) — and `spDay` opens on **today, else the nearest
  un-keyed day**, never the furthest future one. The day picker is hidden there, since that list is
  the picker.
  **The rep no longer types any quantity — only the day's order numbers** (`spRepMineHtml`, owner
  27 Nov 26: *"ปรับให้เซลล์แต่ละสาย ไม่ต้องเข้ามากรอกตัวเลขแล้ว แต่หน้าที่คือมากรอกเลขออเดอร์ 10 หลัก
  เท่านั้นก็พอ"*). The page is the order-number box first, then a **read-only** list of what the
  supervisor set for that line. The quantity fields that were there before are gone, but the stored
  `it` is **carried over on every save** (`spRepLineSave` reads the previous record), so the figures
  old days already hold are never zeroed, and `spTrack`/`spRepJobs` derive the keyed figure from the
  order numbers instead (`rSrc:"order"`).
  **Both entry tables are 4 columns with a frozen left edge** — `สินค้า · รหัส · ลัง · ชิ้น`
  (`.sp-kt.sp-k4` inside `.tblwrap.sp-freeze`): the name and the code are `position:sticky;left:0`
  so they stay put while the thumb scrolls, and the header is sticky too. The owner asked for
  exactly this after the 7-column table proved unreadable on a phone (*"ให้ freeze pane ชื่อสินค้า
  รหัส จำนวนลัง จำนวนชิ้น … และปรับให้เหลือแค่ 4 colum แนวตั้ง"*). Measured at 390px: the wrapper is
  320/320 — **no horizontal page scroll** — with columns 118/64/69/69, and 497/164/216/216 at 1280px.
  The per-line 💾 button sits in a flex row inside the line header (`.sp-k4-lh`); it was
  `float:right` once and got clipped off the right edge on a phone.
  **The free-goods columns went with it** (owner: *"ให้เหลือแค่ ลัง ชิ้น แค่นี้พอ ไม่ต้องมีแถม"*):
  `spKeyLineSave` carries the stored `fc`/`fp` over the same way, and the Excel/PDF export
  (`spTgtRows`) is 5 columns with the free goods folded into the totals.
  **👤 Each rep owns their own line's daily figure** (owner, 26 Nov 26). The flow he set:
  ① the supervisor types each line's **target** for that day (`CSTOCK.key`, unchanged) → ② exports it
  as Excel/PDF to send the reps (`spTgtXlsx`/`spTgtPrint`) → ③ **the rep logs in with their own line's
  account, opens the same page and types what they actually keyed** (`CSTOCK.rep["sid|date|LINE"]`,
  through `api/spord.js` `act:"rep"`) → ④ the supervisor chases whoever is short (`spTrack`/`spTrackHtml`).
  **Target and actual are different numbers and must never be added together.** Three rules, all
  checked **on the server** against the stored record, never by hiding a button:
  a rep may save **`REP_MAX` times a day per line** and only for **their own line**
  (`LINE_OF` maps `209611` → `CT11`); the **supervisor cannot edit a rep's figure at all**, only read
  it — the owner said so in as many words — while a `manager` can, because otherwise a rep who
  burns their saves on a mistake is stuck. **`REP_MAX` was 2 and is now 10**, in both the template
  and `api/spord.js` (they must stay in step): 2 was right while the rep typed a *quantity*, which is
  one number typed once, but from 27 Nov 26 they type **order numbers, which arrive all day** — five
  in the morning, six more after lunch — so a 2-save quota ran out before noon. The confirm box now
  appears only in the last 3 saves, because asking on every one is friction on a flow that repeats.
  Every save **appends to `h`** and never overwrites, so
  tapping a quantity opens the history: when it was first entered, when it changed, by whom.
  `mergeState` therefore merges this map **field by field** (`mergeRepOne`): the newer `it` wins,
  `n` takes the **max**, and `h` is unioned by timestamp — newest-wins on the whole record would let
  a stale tab reset the edit quota and drop a history entry. A rep's page shows **only their own
  line**; the 12-line target table is the supervisor's.
  **🗑 …and the manager can clear what a rep keyed** (`spRepDelBtn`/`spRepLineDel`, owner 28 Nov 26:
  *"ช่วยปรับให้ manager เข้าไปกดลบจำนวนที่เซลล์คีย์เข้ามาได้ในออเดอร์พิเศษ ช่วงนี้ผมทดลองใช้งานมันอยู่
  ปรับแบบนี้ไปก่อน"*). The button sits beside that line's keyed figure in the tracking table and
  writes **`it:{}` + `no:[]` over the record, never a key delete** — the `ok:0` / `del:1` / `it:{}`
  rule, or a tab left open since morning would union the old numbers straight back. It needed no
  server change: `api/spord.js` already lets a `manager` write `act:"rep"` for any line. Three
  things it must not do: **reset `n`** (the rep's edit quota — `mergeRepOne` takes the max, so a
  reset is pushed back anyway, and that is exactly what stops a stale tab unlocking itself),
  **touch the supervisor's target** (a different map, `CSTOCK.key`), or **drop the history** — `h`
  keeps growing, so the record still says who cleared it and when. Because the record survives as a
  tombstone, "has this line keyed?" must be measured on its CONTENT (**`spRepHas`**, used by
  `spTrack`), not on the key existing, or a cleared line reads as "คีย์แล้ว 0 ลัง".
  **🗑 The supervisor (and the manager) can edit or cancel a line's target**
  (`spKeyLineCancel`, owner 27 Nov 26: *"ส่วนของที่ซุปคีย์ให้กระจาย ฝากปรับแก้ ให้เข้าแก้จำนวนหรือ
  กดยกเลิกการสั่งได้ ทำได้ทั้งซุปและ Manager"*). The quantities were always editable — what was
  missing is cancelling a line outright, so a 🗑 ยกเลิกสายนี้ button sits beside 💾 บันทึกสายนี้ on
  every line that **already has** a target. It writes **`it:{}` over the record, never a key
  delete** — a tab left open since morning would union a deleted key straight back, the same rule
  as `ok:0` on a sub-order and `del:1` on an admin check — so `spKeyByLine` now filters through
  `spDayHas`, or a cancelled line would keep reading as "target set, 0 cases". The permission is
  unchanged and still lives in `api/spord.js` (`act:"key"` = `sup` or `manager`); the button only
  opens the door. **What the rep already keyed is a different record with a different owner**
  (`CSTOCK.rep`) and is never touched: cancelling a target does not erase work already done.
  **📅 The rep's day list spans every slip, not just the one they opened**
  (`spRepJobsAll`/`spGoJob`, owner 27 Nov 26: *"ช่วยปรับให้เซลล์เห็นทุกวันหน่อย ตอนนี้มันเห็นแค่
  วันนั้นวันเดียว เพราะซุปจะสั่งล่วงหน้าหลายวัน เซลล์มากดสั่งวันข้างหน้าได้"*). `spRepJobs` reads
  one slip, and the supervisor opens a new slip per order, so a rep saw only that slip's days and
  had to walk back out to the month list to find the rest. It now sweeps every slip that is not
  deleted, names the slip on anything from another slip, and tapping one **opens that slip and
  lands on that day**. It is screen tidying only: `spSlips()` is unfiltered and every write is
  still checked in `api/spord.js`. The entry card's headings carry the day they are for, never
  "วันนี้", or a rep keying Friday's work on Wednesday reads the wrong date.
  **⚠️ …but the CALENDAR was taken off that sweep on 29 Nov 26 — it is one slip's, and says so**
  (`spMeDays(ln,sid)`, owner: *"ทำไมออเดอร์พิเศษวันที่ 26 ปฏิทินของฝั่งเซลล์ถึงขึ้นรายงานย้อนหลัง
  ไปถึงวันที่ 19 ทั้งที่เราดูกันอยู่แค่โปรเจกต์นี้ นี่มันทำให้คนใช้งานงงมาก เลือกโปรเจกต์ไหนอยู่ให้ใน
  รายงานโชว์เฉพาะที่ต้องคีย์ในช่วงวันนั้น ๆ ก็พอ ไม่ต้องแสดงผลของวันอื่น และชุดออเดอร์อื่น"*).
  **No figure was wrong**: his slip was created on the 26th and the 19th–25th were the 19 Nov
  ตัวกระจาย slip's days, swept in by `spRepJobsAll` — which is what he himself asked for two days
  earlier. The new rule reverses **half** of that: the calendar reads one slip, while that slip's
  own days, past and future, are all still there. Five rules: the header names the slip
  (`📦 ใบ …` + `สร้าง <วัน>`) and the heading reads **เฉพาะใบนี้**, because an unlabelled calendar
  is what made it read as the whole system; a day **before the slip was created** is dimmed
  (`.cal-day.nb`, from `spSlipMade`) and its tooltip says so, but **stays clickable** — the 29 Nov
  rule that every cell is clickable is not loosened, and the **selected** day is never dimmed
  because `opacity` would take the `.sel` outline with it; a day that has work is **never** dimmed,
  so a status colour always wins; the header's counts come from the same scoped set as the colours,
  or the two contradict each other on one screen; and **work must not be lost** — other slips with
  an un-keyed target are reported as **a number of slips on one line** (`spMeOther`), never as days
  mixed into this calendar. `spRepJobsAll`/`spGoJob` are **unhooked, not deleted** (every cell still
  calls `spGoJob`, and the landing logic in `renderSpord` still sweeps every slip, because "which
  slip do I open" really is a cross-slip question). Prove it with §11 of
  **`node test/browser/spord.test.cjs`** (630 checks), which paints two slips in one month and
  asserts the other slip's day carries no colour. ⚠️ Measure the **rendered cells**, not what
  `spMeDays` returns: the first version of the test passed with the fix reverted.
  **…and that list is now a CALENDAR with four colours** (`spMeChk`/`spMeDays`/`spRepHomeHtml`,
  owner 27 Nov 26: *"หน้าตารางงานออเดอร์ล่วงหน้าให้ปรับเป็นหน้าปฏิทินไปเลย แล้วให้ขึ้นเป็นสีแดง
  คล้าย ๆ เหมือนของแอดมินว่ามีงานค้างในวันนั้น ๆ แล้วพอกรอกเลขออเดอร์ไปแล้วให้ขึ้นสีเขียว แต่ถ้า
  จำนวนหลังแอดมินตรวจไม่ตรงกัน ให้ขึ้นสีแดงในวันนั้น ๆ และระบุว่าเป็นออเดอร์ไหนที่ไม่ตรงกัน และ
  ห่างกันเป็นจำนวนเท่าไหร่"*): **todo** 🔴 target set, no order numbers · **keyed** 🟢 pale, numbers
  in but the admin has not checked · **ok** 🟢 checked and agreed · **bad** 🔴 solid, checked and
  disagreeing. Three rules, each one this file states elsewhere:
  **the comparison is made on ORDER NUMBERS, never on cases** — the cases the system totals from
  the rep's numbers are the *whole order*, while the admin's check counts only the slip's own
  products, so subtracting them prints "ไม่ตรง" on orders that are perfectly correct (the
  *ยอดสินค้าในใบนี้ / ยอดทั้งออเดอร์* rule); a number the system **cannot find yet**, or an order
  with no sales file for that day, is *ยังไม่รู้* and is listed separately — never red, or a late
  file would accuse the rep; and the reverse direction (the warehouse shipped an order the rep did
  not key) needs the order's **line**, which the picking list does not carry, so it is read from
  `STOREDAILY.ord` and anything still unknown is counted as *รอไฟล์*, never assumed to be this
  line's. The gap in cases is summed **per unmatched order** (`r.cs`), which is apples to apples.
  A day with jobs in two slips takes the **worst** status, because what the rep must see is what
  is still outstanding. The month shown (`SP.cm`) is separate from the day selected (`SP.day`) —
  the `PJ.ym`/`PJ.d` rule — and the legend counts the month on screen while the header counts
  every month, each labelled, so the two numbers can never read as contradicting each other.
  **👤 A rep opening the group lands on their own keying page** (`SP.me`, owner 27 Nov 26:
  *"ให้ในส่วนออร์เดอร์พิเศษเปิดเข้ามาแล้วเจอหมวดเซลล์คีย์เลย ไม่ต้องพาไปหน้าซุปจดก่อนให้งง"*) —
  month → slip → tab was three taps, and **`SP.sec` started at `"key"`**, which `spSec()` honours
  whenever that tab exists, so a rep landed on ✍️ ซุปจด. `SP.sec` now starts **empty** and
  `spSec()` falls through to the role rule; `renderSpord` additionally opens the slip holding their
  nearest unkeyed day, once per page load. Screen tidying only — ← กลับไปรายการใบ still walks out.
  **💾 Saving must not scroll the page back to the top** (`spRenderKeep`, the owner on the same day:
  *"หน้านี้เวลากดบันทึก มันเด้งขึ้นไปสายบนสุด"*, and again after the first fix:
  *"พอกดยกเลิกสายที่ต้องเลื่อนไปด้านล่าง มันกลับเด้งขึ้นมาสายบนสุดอีกแล้ว … ทำไมมันยังเด้ง ๆ
  กลับไปบนสุดอีก"*). **The thing that scrolls is the TABLE BOX, not the page**: `.tblwrap.sp-freeze`
  carries `max-height` + `overflow:auto` so the header can be frozen, so `window.scrollY` never
  moved and restoring it fixed nothing — `renderSpord` rewrites the view's `innerHTML` and the new
  box is born at `scrollTop:0`, i.e. the top line. `spRenderKeep` therefore records **every
  `#spordView .tblwrap`'s `scrollTop`/`scrollLeft`** and restores them beside the window position,
  **twice** — once immediately and once in `requestAnimationFrame`, because the browser finishes
  laying out after the first — along with the focused field and caret. Every save path
  (`spKeySave`, `spRepSave`, their rollback branches, and `spKeyLineCancel` through `spKeySave`)
  goes through it. A test that measures only `window.scrollY` passes while the bug is still there,
  so `spord.test.cjs` measures the box. Use it only for "saved, now redraw": opening a slip or
  switching tabs still belongs at the top.
  **🕘 All three steps are the SAME DAY, and the page says so** (`spFlowHtml`, owner 27 Nov 26:
  *"ฝากปรับช่วงของวันเวลาให้เข้าใจตรงกัน ให้ช่วงเวลาวันที่ซุปกำหนดเป้าเป็นเช้าของวันนั้น ๆ หรือเย็น
  เมื่อวาน และเซลล์คีย์เป็นวันนั้น ๆ ช่วงบ่าย และวันที่แอดมินมาตรวจเป็นตอนเย็นของวันนั้น ๆ … วันนี้
  ผมลองคีย์ไปช่วงวันที่ 26 กับ 27 แล้วเทียบกับหน้าเว็บของฝั่งเซลล์ มันใช้งานค่อนข้างลำบาก"*).
  `spDay` used to fall back to `ds[ds.length-1]` = the latest day **with data, future days
  included** — so a target set for the 27th on the 26th made ซุปจด and แอดมินตรวจ open on the 27th
  while the rep's page sat on the 26th. The order is now **today → the latest day ≤ today → the
  nearest future day**; future days are still on the calendar and one ▶ away, they just are not the
  landing day. Above the three day-based tabs sits one read-only strip — เช้า/เย็นวันก่อน
  ✍️ ซุปตั้งเป้า → บ่าย 📲 เซลล์คีย์ → เย็น 🔎 แอดมินตรวจ — stating the day once and how far that day
  has got, so anyone can see who it is waiting on and tap straight there. It stacks vertically under
  620px: a horizontally scrolling strip hid the third step, which is usually the one that matters.
  **📅 …but the slip's own date is a DIFFERENT date, and the screen must say which is which**
  (`spDayBandHtml`, owner 29 Nov 26: *"คนใช้งานอ่านวันที่จะงงกับวันที่สร้างออเดอร์ 26 พย และวัน
  ปัจจุบันที่ต้องคีย์ 27 พย. อันนี้ปรับทุกหน้าเลยทุก flow จนถึงคลังเลย … แยกให้เห็นได้ชัด ๆ จะได้
  ไม่สับสน ทั้งในคอมและมือถือเลยนะ"*). On his screen the header read `26 พ.ย. · 6 รายการ · 14 ลัง`
  and `B20261126-01 · 26 พ.ย. 2569` while the flow strip read `27 พ.ย. 2569` — two dates, two
  meanings, no labels. Every slip page now opens with a **two-box band**: 📦 ใบออเดอร์ (number +
  **สร้างเมื่อ**) and 📝 **กำลังบันทึกงานของวันที่** (+ วันนี้ / ล่วงหน้า N วัน / ย้อนหลัง N วัน).
  Three rules: **no bare date anywhere in this group** — the slip card, the header chip and the day
  picker all carry their own label (`สร้าง …` / `📝 วันที่กำลังบันทึกงาน`); when the two differ the
  band **says so in words** (`คนละวันกับวันที่สร้างใบ — หลังสร้างใบ N วัน`) instead of leaving the
  reader to notice; and a tab that is not day-based shows `📊 ดูทั้งใบ` rather than a invented
  working day. It is labelling only — no function, figure or default date changed.
  **⏭ ④ คลังจัดส่ง is NOT one of the three** (same instruction: *"ส่วนของคลังจัดส่ง ช่วยเอามันไม่
  ขึ้นที่เดียวกับเพื่อน ๆ หน่อย ส่วนนี้ไว้ให้แอดมินทำงานต่อหลังจากตรวจเลข GIN"*). Its `SP_TABS`
  entry carries `sep:1`, which draws a dashed rule before it in the tab row, and the flow strip
  ends with a line naming it as the step **after** the trio, with a button to it.
  **📅 The calendar is full width with 46px day cells** (42px under 400px), because the owner asked
  (*"ปรับหน้าปฏิทินให้ใหญ่ใหญ่เต็มช่องกดเลือกวันได้ง่ายง่ายหน่อย"*) — it used to be a 250px box
  squeezed beside the date field with ~28px cells, below the 44px finger target.
  **🔎 ตรวจและบันทึก must never be a disabled button** (owner 27 Nov 26: *"ในเว็บแอดมินและ Manager
  ไม่สามารถตรวจหมายเลข GIN ในมือถือได้ กดปุ่มแล้วไม่มีอะไรเกิดขึ้น แต่วันนี้ทำในคอมทำได้"*). The
  picking list lives in memory only, so a phone that has not read the file this session has no
  `ALLOC` — and the button carried `disabled` in exactly that case, so it did nothing and said
  nothing, while the computer that had just read the file worked. `spGinGo` now runs either way and
  offers to open the file picker (`spUpAlloc`). Both GIN buttons are `.btn-go`, a solid 40px button:
  `.upload-btn`'s dashed outline means *drop a file here*, a different thing entirely.
  **🧾 The rep types the day's order numbers at the bottom of their entry card**
  (`spRepNoHtml`/`spNoSplit`/`spNoSum`/`spOrdFind`, the owner on 27 Nov 26: *"เซลล์ตอนที่คีย์รายวันแล้ว
  จะต้องกรอกคำสั่งซื้อทั้งหมดในออเดอร์นั้น ๆ เข้าไปในช่องล่างสุด เพื่อให้แอดมินตรวจสอบจากระบบเองได้เลย …
  เซลล์จะมากรอกเลขใบสั่งซื้อ แอดมินมากรอกเลข GIN ระบบตรวจสอบจำนวนว่าตรงกันทั้งหมดไหม"*). One box takes
  any number of numbers — pasted, space/comma/newline separated — and accepts the full `BDD01…`,
  the whole app number (`1034715426`) or, since 27 Nov 26, **just its last `SP_TAIL` digits**
  (`715426`). The owner first asked for five and then, the same day, *"Ok ปรับให้เป็นหกหลัก"* —
  which is exactly what the measurement supports. Measured across the real daily-sales and
  Transaction files (**2,096 distinct reference numbers over 12 days**): **5-digit tails collide in
  10 groups / 20 numbers (~1%)** while **6-digit tails collide in none**. Six is the value; the
  collision handling stays anyway, because the margin shrinks as more months accumulate.
  `spOrdFind` therefore tries the tail **last**, after the full reference and the order number, and
  when a tail matches **more than one distinct reference** it returns `{amb:[…]}` and the page says
  *"ตรงกับหลายใบ ใส่เลขเต็มให้ไม่ซ้ำ"* — it never picks one. A tail SHORTER than `SP_TAIL` is
  refused outright, or the shortcut would get less unique the more someone shortens it. A sale and its return note quoting
  the same reference are not a collision (BDD01 still wins), and when the caller knows the typing
  rep's line (`spLineCode`) the candidates are filtered to it first, which settles most of them. It is **a field on the record that already
  exists** (`CSTOCK.rep[...].no`), never a new section, so `mergeRepOne` carries it and a tab from
  before the field existed cannot blank it. Typing never re-renders the page (`spNoLive` writes into
  its own `<div>`, so the caret stays), and the summary distinguishes all four states the project's
  rules demand: found · **ยังหาไม่เจอ** (named one by one) · **รอไฟล์ยอดขาย** (an order known only
  from the Transaction file, where `cs===undefined`) · ใบที่ยกเลิก. The supervisor's tracking table
  then carries a third figure, **🧾 จากเลขออเดอร์** (`spOrdCell`), which is what the *system* totals
  from those numbers rather than what anyone typed — it turns red with the difference when it
  disagrees with the rep's keyed quantity, which is exactly the check the owner asked for. It works
  the same on all three slip types, because every type that has a เซลล์คีย์ step renders this card.
  **🔎 Tapping a line's name in the tracking table opens that line's orders** (`spTrkTog`/
  `spTrkOrdHtml`, owner 29 Nov 26: *"ให้ทุกคนกดเข้าไปดูได้ ว่าแต่ละสายกดออเดอร์เลขไหนมาบ้าง และใน
  ออเดอร์นั้น ๆ มีสินค้าจำนวนกี่ลังรวมเท่าไหร่ โดยจะแสดงผลเมื่อกดที่เลขสายเท่านั้น และเป็นสายที่มีการ
  ส่งออเดอร์เข้ามาแล้ว"*): one row per order — number · shop · items · cases · **which file the
  figure came from**. The button appears only on a line that has actually sent numbers, it is
  read-only, and **opening it must not redraw the page** (it flips the row's class, the `<details>`
  rule) or the frozen table box jumps back to the top. The rep gets the same list for **their own
  line** inside their entry card (`spMyOrdHtml`, a native `<details>`), because he said *everyone*;
  the 12-line table itself still does not reach a `sales` account, which is his own earlier rule.
  **📦 "How many cases is this order?" has exactly TWO possible sources, and the Transaction
  Inquiry file is NOT one of them** (`spOrdQty`/`spOtWant`). The owner believed it was —
  *"จริง ๆ มันต้องผูกกับไฟล์ transaction inquiry นะ … และมีระบุรายการจำนวนสินค้าด้วย"* — so his real
  file was measured before anything was written: `Transaction_Inquiry_26112026.xlsx`, one sheet
  `DataExtract`, **32 columns, no product code and no quantity column at all** (เลขที่เอกสาร · ร้าน ·
  PJP · เวลาสั่งซื้อ · วันที่เอกสาร/จัดส่ง/จัดส่งจริง · GSV · ส่วนลด · NIV · ภาษี · สถานะ · ช่องทาง ·
  เลขอ้างอิง DDT · เลขใบจัดสินค้า · เลขใบแจ้งหนี้). It is **header-level, not line-item**, which is
  why `parseTxn` deliberately writes no `cs`/`pc`. Tell him that plainly rather than inventing a
  figure. What does answer it: ① the **daily sales file**, the billed truth, which arrives after
  invoicing (measured: same day 46.7% · +1 day 43.3% · +2 days 9.2%, so today's orders are simply
  not in it yet — that is exactly what he was looking at); and ② the **allocation / picking file**,
  which has per-order per-product quantities and arrives first, because the admin uploads it on
  this very page every day. It is read through **`api/ordtrk`, which every role may read** (unlike
  `api/alloc.js`, manager-only) — the table is for everyone, so the source must be too. One fetch
  per month per tab (`spOtWant`, the `otEnsure`/`AL_WAIT` pattern), then one redraw. Rules: the
  sales file **always wins** over the picking file; a figure that cannot be split into ลัง/ชิ้น
  prints whole cases with a `*` through the same `otQty` the สถานะออเดอร์ (ขาย) page uses, so the
  two pages can never state different quantities; and **neither file = `null`, never 0** — the
  screen says *ยังไม่รู้จำนวน … รอไฟล์ใบจัดของ หรือไฟล์ยอดขาย*, naming both files so the user knows
  what to upload.
  **📅 …and each order carries ITS OWN date, because that is the answer to "why does this one
  have a figure and that one not?"** (`spOrdDay`, owner 29 Nov 26: *"ทำไมบางเลขมีจำนวน บางเลข
  ไม่มี ส่วนนี้มันจับจากอะไร … เพราะเค้าส่งมาเวลาพร้อม ๆ กันมันต้องขึ้นพร้อม ๆ กัน"*). His screen
  showed CT11's 8 numbers with 6 waiting and 2 carrying a quantity — and the 2 were
  `BDD0100000575` and `BDD0100001275` sitting among `BDD010000259x`–`262x`. **Order numbers never
  overlap between days**, so those two are orders from earlier days that the rep included by
  mistake (each duplicates a shop already in the list — ศิริมา and ศิริชัย appear twice), and they
  have a figure precisely because those older days' files are already uploaded. **No code was
  wrong; the screen just did not say which day each order was from.** It now prints the order's own
  date under the number, marks one that differs from the day being recorded, and counts them in the
  footer; `spNoInfoHtml` warns the rep the same way while they type, so the mistake is caught at the
  source. Two rules: the date is **`k` (the rep's keying day) before `d` (the invoice day)** — they
  differ on 53% of orders and the question here is "when was this keyed"; and an order with neither
  shows **nothing**, never the working day.
  **🧭 Opening a slip lands every role on its own step** (`SP_HOME`/`spHomeSec`, owner 29 Nov 26:
  *"ถ้าแอคเค้าซุป ให้ขึ้นหน้าซุปจด แอคเค้าเซลล์ให้เด้งไปหน้าเซลล์คีย์ แอดมินก็เด้งไปแอดมิน … ให้เวป
  พาไปในส่วนที่เค้าต้องทำเองอย่างอัตโนมัติไปเลย"*): `sup`→✍️ ซุปจด · `sales`→📲 เซลล์คีย์ ·
  `manager` (owner + admin1–4)→🔎 แอดมินตรวจ · `wh`/`ds`→🚚 คลังจัดส่ง. A 🧾/🚚 slip has neither
  ซุปจด nor แอดมินตรวจ, so there is a **second choice** (`SP_HOME2`): ซุป falls back to เซลล์คีย์ and
  the admin to คลังจัดส่ง, which is where they key that slip's GIN anyway — never just "the first
  tab". Both `spSec()` (no tab chosen yet) and `spFirstSec()` (opening a slip from the list) go
  through the one function. ⚠️ **It is a landing page, not a permission**: every role still opens
  every tab, and who may write is still decided inside each function and in `api/spord.js`.
  **📅 …and "ซุปกับผู้จัดการเห็นตัวเลขไม่ตรงกัน" is two people reading TWO DIFFERENT DAYS**
  (`SP.daySid`/`spWorkDayBar`, owner 4 Dec 26 with two photos taken in the same minute, 10:41:
  *"ซุปเข้าไปตั้งเป้าไว้แล้ว บัคแรกที่เจอคือจำนวนที่ในเวปซุปใส่ มันขึ้นไม่ตรงเว็บ Manager ช่วยเจาะเข้าไป
  หาปัญหาหน่อยว่าทำไมเป็นแบบนี้ แล้วยึดจำนวนจากเว็บของซุป แล้วช่วยแก้ไขปัญหาส่วนอื่นด้วย แต่ละเว็บ
  ผู้ใช้งานข้อมูลไม่ตรงกัน"*). **Nothing was lost and both screens were right**, which is the answer to
  give him first: ซุป read **52 ลัง · 9 สาย · CT11 "กรอกโดย Supervisor 10:37"**, the manager read
  **"วันที่ 7 ธ.ค." · 20 ลัง · 5 สาย · CT11 blank with no label**, and 20 = 4 × 5 lines while 52 is
  nine lines of mixed amounts — two real days of the same slip. Reproduced in a browser on a fixture
  of that exact shape before anything was changed. **Three faults, each fixed in a different place:**
  **① `SP.day` is page state with no owner.** `spDay(sid)` returned it **before looking at the slip
  at all**, and nothing clears it when the slip changes outside `spOpenSlip` (`spNavBack`, the rep
  landing logic). Measured: pick 30 พ.ย. in another slip, open this one, and ✍️ ซุปจด reads
  **"วันที่ 30 พ.ย. · 0 ลัง · 0 สาย"** while the slip's targets sit there untouched — i.e. it reads
  as *"ซุปยังไม่ได้ตั้งเป้า"*, which is false. **`SP.daySid` now records which slip the day was picked
  in** and `spDay` honours it only there; every writer of `SP.day` sets it in step. ⚠️ This does
  **not** narrow what a person may open — the 29 Nov rule that every calendar cell is clickable
  stands, because clicking sets both. What is cut is only *another slip's* day.
  **② The day was a bare `<h3>`, so nobody noticed they were on different days.** `spWorkDayBar`
  — the big date + **วันนี้ / ล่วงหน้า N วัน / ย้อนหลัง N วัน** pill built for the rep's card on
  28 Nov — is now on **✍️ ซุปจด, 🔎 แอดมินตรวจ and the rep's เป้าของสายฉัน** too, with a label per
  step (`spWorkDayBar(ymd,lab)`; the default keeps the three original call sites byte-identical).
  **Every step that works by day must carry it** — a day-based page without it is this bug waiting
  to happen again.
  **③ The card said "เป้าวันนี้ทั้งใบ" on a day that was not today**, the §26 rule ("no stray
  วันนี้") applied to ซุปจด at last; it reads **`เป้าทั้งใบ · 7 ธ.ค.`** now. And **a line with no
  target rendered as empty inputs with no label**, which is exactly what the manager read as
  *"ซุปใส่ 0"* — it says **· ยังไม่ได้ตั้งเป้าของ 7 ธ.ค.** (ไม่รู้ ≠ ศูนย์), while a day the slip has
  no target on at all gets a box naming the days that do.
  **🔒 One data-safety defect fell out of the same measurement and is older than all of it:**
  `spOk()` created `CSTOCK.sub`/`subdel` itself and **`spSlip()` calls `spOk()`**, so merely drawing
  any page of this group grew two empty maps on the state — a read-only page becoming a change that
  the next save carries up. Same bug `spRepOk` had; same fix: they are built in **`cstOk()`** with
  the rest of CSTOCK's permanent shape and `spOk()` is now a plain alias. **No stored byte moved** —
  `api/save.js` has always merged both (`mergeSubOne`). ⚠️ A fixture that snapshots `CSTOCK` must
  therefore carry `sub:{}`/`subdel:{}` as well (the `ask:{}` lesson), **except** the one in
  `spday.test.cjs`, which deliberately omits them to prove drawing adds nothing.
  **📅 …and the same day he asked the opposite question — "why did your fix make it SMALLER?"**
  (`spKeyDays`/`spKeyDaysHtml`, owner 4 Dec 26 on ✍️ ซุปจด showing 7 ธ.ค. · 27 ลัง · 6 สาย:
  *"ฝากเช็คใหม่ ทำไมคุณแก้แล้วจำนวนมันลดลง ดูข้อมูลที่ซุปกรอกตอนแรก มัน 50 กว่าลังแล้วนะ
  เอาข้อมูลเดิมกลับมา"*). **Nothing was lost, and his own two photos prove it** — that is the answer
  to give, with the arithmetic: at 10:41 the manager's screen showed **7 ธ.ค. = 20 ลัง · 5 สาย with
  CT11 blank**; the new screen shows **27 ลัง · 6 สาย with CT11 7 ลัง saved at 10:43**, so
  20 + 7 = 27 and 5 + 1 = 6 — the day **grew**. And the 52 ลัง / 9 สาย cannot be 7 ธ.ค. at all,
  because at 10:41 that day held five lines. ⚠️ No figure in this change touches a quantity: the
  three fixes above are `SP.day` scoping and labelling only.
  **What was genuinely missing is a place to SEE that it is still there.** The page shows one day,
  the calendar shows colour but no numbers, and ◀ ▶ walk one day at a time — so a day with a
  smaller target reads as a loss and there is nothing on screen to contradict it. ✍️ ซุปจด now
  opens with **📅 เป้าทั้งใบนี้ รวม N ลัง · ตั้งไว้ N วัน** over one chip per day
  (`5 ธ.ค. 52 ลัง 9 สาย` · `7 ธ.ค. 27 ลัง 6 สาย`), the open day outlined, each chip jumping to
  that day. Four rules: it reads **`spKeySum`/`spKeyByLine`, the very functions the table below
  uses**, so the strip and the table can never disagree; a day that has a check or a rep's keying
  but **no supervisor target is not listed** (this is the ซุปจด page); with **fewer than two days
  it does not render at all**, because the card already says it; and it is **read-only** — the
  chips call `spSetDay` and post nothing.
  Prove all of it with **`node test/browser/spday.test.cjs`** (28 checks, self-contained with
  made-up codes; §⑦ reproduces his exact sequence — CT11 added on the second day gives 27/6 while
  the first day stays 52/9 and the strip totals 79). ⚠️ Verified by reverting each of the eight
  guards: scoping `SP.day` to its slip fails 2 checks, the bar on ซุปจด 2, the day on the card 2,
  the per-line "ยังไม่ได้ตั้งเป้า" 1, the empty-day box 1, the bar on แอดมินตรวจ 1,
  `sub`/`subdel` in the permanent shape 2, and the per-day strip **4**.
  ⚠️ `spord.test.cjs` asserted the old card wording and moved with this change — a test that
  disagrees with the rule is the bug.
  **📷 …and the rep can get those numbers in by SCREENSHOT instead of typing** (`spOcrNos`/
  `spOcrGo`/`ocrWords`, owner 27 Nov 26: *"ปรับให้เป็นการใส่หน้าแคปหน้าจอ จากเลขออเดอร์ได้ไหม
  ให้เซลล์แคปหน้าจอหลังกดคีย์ออเดอร์ … อัพได้ 10-20 รูป แล้วให้ระบบอ่านเลขออเดอร์อัตโนมัติ …
  หรือจะกรอกเองเหมือนเดิมก็ได้ แต่ถ้าอัพรูป เลขจะอ่านขึ้นให้อัตโนมัติ แล้วเซลล์ตรวจเอาอย่างเดียว"*).
  It reuses the Tesseract already vendored for the promo-report reader — no second engine and no
  new download for anyone who does not use it. Measured on the owner's two real screenshots of the
  app's **คำสั่งซื้อของฉัน** page, across three page-segmentation modes (6 runs):
  **every order number read, confidence 90–92, and not one other number on the screen leaked in.**
  That is because an order number is **ten consecutive digits** while nothing else on that screen is
  — the invoice `#MF80478502` has letters, the date `28/11/2026` has separators, the money
  `฿563.00` has a point, the app version `1.85(86)-v44` has brackets. **So the rule is exactly ten
  consecutive digits; never loosen it to 6–9 digits for an image**, which would immediately collide
  with those. Eleven digits in a row is refused too, rather than guessing which one is the misread.
  **Speed decided the scale**: the report reader's `OCR_W` = 2800px costs 2.3–3.5 s an image, while
  **1600px costs 1.2 s and reads exactly the same numbers**, so `SP_OCR_W` = 1600 and 20 images
  finish in about 25 s. 2800 stays right for the Power BI tables, whose font is tiny; the order
  number is large text. `ocrPrep` therefore takes a target width and `ocrWords` was split out of
  `ocrRead` so this path skips the table-building step entirely.
  Four rules: **the images are read in the browser and thrown away** — never uploaded, never in the
  state, the `ALLOC` rule; **nothing is saved straight from OCR** — the numbers land in the same
  textarea the rep already checks and presses บันทึก on, and `spNoInfoHtml` still reports
  ยังหาไม่เจอ / รอไฟล์ยอดขาย / ตรงกับหลายใบ underneath, which is the real safety net against a
  misread digit; **an image with no number found is named one by one**, never silently skipped, or
  the rep believes the list is complete; and **the same order appearing in two screenshots is
  normal** (it happens in the owner's own two images), so duplicates are dropped and counted.
  A word's confidence under 70 is flagged on screen (`prCellBad`'s rule), and a number OCR split
  across two words is recovered by a second pass **per line** — never across lines, or two numbers
  on consecutive lines would join into a 20-digit run and both vanish. Typing is still there,
  unchanged, under *— หรือพิมพ์เลขเอง —*. The picker is not a data upload, so the one-upload-button
  rule does not apply.
  **🔵 A rep can screenshot the same order twice, in two different screens** (owner, 27 Nov 26:
  *"ให้ระบบอ่านได้สองแบบ เพราะเซลล์แคปได้สองรอบ คือสีฟ้าหลังจากกดคีย์เสร็จ และสีขาวแบบ historical
  เข้าไปดูย้อนหลัง แล้วถ้ามีอ่านเลขซ้ำกัน ช่วยคัดออกให้ด้วยนะ"*) — the blue confirmation screen
  (white text on a saturated blue field, `ออเดอร์ #…`) and the white history screen
  (`คำสั่ง #…`). **Measured on his two real screenshots before changing anything: both already
  read correctly** — blue `1034715246` at confidence 85, white `1034715426` at 91, mean luminance
  126 and 214 — so the first pass is **untouched** and nothing that works today can regress. What
  was added is a **second pass with the polarity inverted (`ocrPrep(…,inv)`), run only when the
  first pass found no number at all**: a net for a phone that caps the blue screen darker. Only
  images that read nothing pay for it. ⚠️ Invert only — **never threshold to black and white**,
  the measured rule from the report reader.
  **🔁 Duplicates are cut on the ORDER, not on the typed text.** The same order can be written
  three ways — the full `1034715426`, its 6-digit tail `715426`, and the `BDD01…` number — and
  `spNoSum` used to total cases, money and shops **once per entry**, so one order written two ways
  was counted twice on the very figure the supervisor and the admin check against. It now keys on
  the resolved order (`spOrdFind`'s `no`), counts it once, and reports `same`/`sameList` so the
  page can say **"ตัดเลขซ้ำออก N เลข — เป็นใบเดียวกัน นับครั้งเดียว"**; `n` still counts every
  number entered, because "how many did I type" and "how many orders is that" are different
  questions. The OCR side also treats a 10-digit number whose tail is already in the box as a
  duplicate. Prove it with the self-contained cases in
  **`node test/browser/spord.test.cjs`** (630 checks) and, against the owner's real screenshots,
  **`SP_OCRSHOT=/path/a.jpg,/path/b.jpg SP_OCRSHOT_NO='1033993299,…' node test/browser/ocr-promo.test.cjs`**
  (36 checks, 40 with the images — which never enter the repo).
  **🧯 Numbers read from images were being LOST, and OCR was not the cause** (owner, 27 Nov 26, with
  one screenshot of CT17's row reading 13 เลข beside the rep's own phone showing 20 numbers read:
  *"ตรวจสอบแต่ละสายหน่อย ไม่แน่ใจว่าทำไมที่เค้าอัพมาจำนวนไม่ตรงกัน เช่นสาย 17 เค้าแคปมาว่าส่งมา 20-21
  รูป ที่มันในระบบข้นแค่ 13 รูป"*). The record held **exactly the first 13 in the rep's own order**
  (11 resolved + 2 reported ยังหาไม่เจอ), which is the signature of a cut, not of a misread — OCR
  read all 20 at confidence 90–92, and neither `SP_NOMAX` (80) nor the server's own cap was near.
  **The cause is one cached DOM node**: `spOcrGo` captured the textarea **once** before the loop,
  while pressing 💾 mid-batch runs `spRepSave` → `spRenderKeep`, which rewrites
  `#spordView.innerHTML` — so the node the loop still writes into is **detached**, images 14–20 land
  in nothing, and the rebuilt box shows the just-saved 13. `spNoLive` re-fetches by id, which is
  exactly why the summary said 13 while the OCR list said 20. Four layers, and the order matters:
  **`spOcrTa` re-fetches the element on every image** (never cache a node across an await in this
  page); **`spOcrGot`/`spOcrSync` write the UNION** of what is in the live box plus everything the
  batch has read, so a re-render from any cause self-heals on the next image instead of truncating;
  **a box that has genuinely vanished aborts the batch with the count read so far**, because
  silently dropping numbers is the one outcome that must not happen; and **`spRepLineSave` refuses
  to save while `SP.ocr.busy`** and names the progress (*"อ่านไปแล้ว 13 จาก 20 รูป"*) — a refusal in
  words, **never a disabled button** (the `spGinGo` lesson: a dead button that says nothing is worse
  than the bug). `spRepNoHtml` additionally seeds the pending numbers into a rebuilt box while the
  batch runs, so a re-render triggered by anything else does not read as "they are gone". Prove it
  with §12 of **`node test/browser/spord.test.cjs`**, which reproduces the owner's exact sequence —
  13 images read, 💾 pressed mid-batch, page re-rendered, 7 more images read — and asserts the save
  is refused with the progress named, the 13 survive the re-render, and the final total is 20 both
  in the record and in what is posted. ⚠️ Verified by reverting each guard and watching the suite
  fail: a test that passes on the broken code proves nothing here.
  **🛟 …and blocking the save was NOT the fix — the owner said so the next day** (28 Nov 26:
  *"เดี๋ยวผมจะให้เซลล์อัพใหม่ให้หมดทุกคน ช่วยปรับแก้เรื่องตรงนี้หน่อย มันทำให้คนทำงานต้องทำซ้ำสอง
  ด่วนเลยนะ ต้องเสร็จวันนี้"*). The guard above stops the loss but **pushes the work back onto the
  rep**: one mis-timed press means waiting, and switching apps, locking the phone or a flat battery
  still loses everything, because the numbers only ever lived in a `<textarea>`. The goal is
  therefore **"a number cannot be lost, whatever the rep presses"**, not "the rep must not press the
  wrong thing". Two more layers:
  **③ every number is written to a device draft the moment it is read** (`spNoDraftKey`/`Get`/`Put`/
  `Clear`, key `bdspno:<uid>:<sid>|<ymd>|<line>`) — the `bdreq:` / `bdcst:` pattern exactly:
  **never part of the synced state**, so it cannot touch `bd-data-*`, every access in try/catch, and
  **cleared only after the server accepts** (clearing first then losing the network would lose it in
  both places, which is the original bug wearing a new hat). `spRepNoHtml` therefore seeds the box
  with **saved ∪ draft ∪ what this batch has read, always** — that is what makes the numbers come
  back by themselves — and says how many are not saved yet (`.sp-nodr`, *"ไม่ต้องอัพรูปซ้ำ"*).
  Because the draft survives a missing box, `spOcrGo` **no longer aborts** when the textarea is
  gone: it reads every image to the end and says afterwards that nothing was lost.
  **④ pressing 💾 mid-batch queues the save instead of refusing it** (`SP.ocr.want`): the page says
  *"จองบันทึกไว้แล้ว"* and `spOcrGo` runs the save itself the moment the last image is read —
  **once**, so the rep's daily edit quota (`REP_MAX`) is not spent twice.
  Three rules this exposed: the card passes **`sid`/`ymd` down to `spRepNoHtml`/`spNoLive`** instead
  of re-deriving them from `SP.sid`/`spDay()`, or the card and the draft can read different keys;
  `spOcrGo` **freezes the slip and day at batch start**, so changing day mid-read cannot move the
  draft; and a successful save must **cancel the pending `spNoLive` debounce** before clearing the
  draft, or that timer rewrites the draft a moment later and the banner claims unsaved numbers that
  were in fact saved (found by the test, not by reading the code). §12 now also asserts the draft
  survives a failed save, is keyed per slip+day+line, takes typed numbers too, and that a browser
  with `localStorage` blocked still works — six checks fail without the draft layer, including
  *"reopen the page and the 20 numbers come back"*, which is the whole point.
  **🔁 And what was already lost is recovered by asking the FILES, not the memory**
  (`spMissFind`/`spMissPool`/`spMissScan`/`spMissAdd`, owner 28 Nov 26: *"ทำให้ระบบอ่านย้อนหลัง
  ที่เค้าอัพมาได้ไหม … ลองย้อนไปดูได้ไหมว่าเราตกอะไร แล้วเอามันกลับมาได้เลย"*). The numbers the
  draft would now hold were never stored, so nothing in `bd-data-*` can give them back — **but the
  orders themselves never left**: the rep keyed them into dcode, so they sit in the files with
  their **line and their keying date** attached. The question is therefore asked from the other
  end — *"what did this line key that day?"* — and the difference against the box is what fell out.
  Sources, in order of completeness: **`api/ordtrk`** (`l` = PJP code, `d` = day of month), which
  is fed by the allocation file *and* the Transaction Inquiry file (measured the most complete of
  the three) and which **every role may read**, unlike `api/alloc.js`; then **`STOREDAILY.ord`**,
  whose `k` is the keying day. Four rules, all of them this file's own: **it never fills in a
  guess** — an order is only *แน่ใจ* when `det` from `api/ordtrk?full=1` shows it carries one of
  the slip's product codes, and everything else goes in a separate *ไม่แน่ใจ* pile the user must
  choose; **a cancelled order (`cx`) is listed and never added**; **no file for that day is
  `noFile`, never an empty "nothing missing"**, or an un-uploaded day reads as a clean bill; and a
  number already in the box in any of its three spellings (full `BDD01…`, the app's `1034…`, the
  6-digit tail) is matched and not re-offered. Filling back **appends through the ordinary
  `spRepSave` → `api/spord.js`** — no new endpoint, no new permission, and the rep's own record is
  never overwritten. The panel sits at the foot of ② เซลล์คีย์ with scopes วันที่เลือก / ทั้งใบ; a
  rep sees only their own line (`spMineOnly`), a manager every line. Prove it with §13 of
  **`node test/browser/spord.test.cjs`** (630 checks), which rebuilds the owner's CT17 case — 20
  orders in the files, 13 in the box — and asserts the 7 are found, split 4 sure / 3 unsure, that
  another line's and another day's orders never appear, that scanning mutates nothing, and that
  filling back gives 13 → 17 with the first 13 untouched. ⚠️ That suite shares one browser page
  across blocks, so a block that stubs `bdPost` to fail must have it restored in `__reset` — §13
  silently failed to save until it was (a stale stub from §12, the same class of bug as the stale
  debounce above).
  **🔁 …and that panel was taken OFF THE SCREEN on 29 Nov 26** (owner, with a screenshot reading
  *พบเลขที่ยังไม่ได้ใส่ 14 เลข — แน่ใจ 0 · ไม่แน่ใจ 14*: *"เอาส่วนนี้ออกไปให้หมด เดี๋ยวคนจะงง
  กว่าเดิม"*). It reads as fourteen jobs outstanding when in fact those are orders whose products
  are not known yet, which is the one thing the panel can never answer. **Unhooked, not deleted** —
  one call site in `spKeyHtml` removed; `spMissBtnHtml`/`spMissHtml`/`spMissFind`/`spMissScan`/
  `spMissAdd` all still work and come back by putting the line back (the retired-tab rule), and
  §13 still proves them. The same question is answered where people actually work, by
  `spAutoNoHtml` under the rep's own box.
  **📅 A rep may open ANY day — past days included — without waiting for anyone**
  (`spRepHomeHtml`'s calendar, `spMeDays`'s `tgt` flag, `.cal-day.jo`, owner 29 Nov 26:
  *"ฝากปรับให้เซลล์เข้าไปอัพรูปออเดอร์ได้รายวันได้เลย ย้อนหลังก็ได้ เผื่อที่เราจะได้ลองตรวจสอบกันดู
  ว่าตั้งแต่วันที่ 16 เป็นต้นมา การที่เซลล์คีย์ คลังจัดออกตรงกันไหม แต่จะขึ้นสีทึบแบบเดิมเวลาซุปตั้งเป้า
  … พยายามทำให้ทุกส่วนอ่านข้อมูลเชื่อมกันได้หมด ไม่ต้องมีใครรอใคร"*). The calendar used to render
  **only days that already had a record**, and `spRepHomeHtml` returned *"รอหัวหน้าเซลล์ตั้งจำนวน
  ให้ก่อน"* before drawing anything when there were none — so back-checking November was impossible
  from the rep's side. Now **every cell in the month is clickable** (a day with no record opens the
  slip that is already open), the calendar renders even when no target exists anywhere, and the
  entry card — order-number box, 📷 screenshot reader, 💾 save — already worked on any date, so
  nothing else had to change. **Neither the server nor any permission moved**: `api/spord.js`
  `act:"rep"` has never required a target to exist, and `spRepCan` still gates on role, own line
  and the daily quota.
  **🎨 Solid colour still means ONE thing: the supervisor set a target** — that half of his sentence
  is an instruction too. `spMeDays` now carries `tgt` beside `st`, and a day the rep opened on their
  own renders as **`.cal-day.jo`, an outline**, never a solid fill; the legend counts it separately
  as *ลงเอง* and says *สีทึบ = ซุปตั้งเป้า*. The four statuses themselves are untouched.
  **🛟 And that exposed a real defect: `spDayHas` did not count order numbers.** Since 27 Nov 26 a
  rep types **only** `no[]` and no quantities, so `it` is `{}` — and `spDayHas` tested `it`, `rows`
  and `g` but not `no`, so a day on which a rep had just saved 20 numbers answered *"no content"*
  to `spRepJobs` and `spDays`: it **vanished from their own calendar**. `spRepHas` already counted
  `no`, so the supervisor's tracking table saw the day while the rep's calendar did not — two
  counters disagreeing, which this file's own rule forbids. Adding `no` is strictly additive:
  target and check records have no such field, and every "cancel" path writes `no:[]`, which is
  length 0 and still reads as empty.
  **▸ The creation-time cut and back-checking coexist without either giving way.** The cut
  (`spSlipMade`, above) still refuses to **offer** an order keyed before the slip existed — that is
  what stops one round swallowing another. But those numbers are now listed with a button,
  **▸ ใส่เลขที่ระบบไม่นับให้**, which fills them into the box and nothing else; the person still
  reads them and presses บันทึก. The system reports, the human decides — and a number a human has
  saved is never cut (the existing `got` rule), so it counts everywhere from then on. Prove all of
  it with §22 of **`node test/browser/spord.test.cjs`** (630 checks). ⚠️ Verified by reverting each
  guard: the `spDayHas` line fails 1 check, "every day clickable" 2, the `tgt` flag 1.
  **🎯 ② เซลล์คีย์ compares the rep against the SUPERVISOR'S TARGET and nothing else; คลังจัด and
  the % belong to ③ แอดมินตรวจ** (`spBalHtml(sid,"key")`, owner 29 Nov 26: *"ปรับในส่วนเซลล์คีย์
  ให้ระบบไม่ต้องเอาข้อมูลว่าคลังจัดได้เท่าไหร่มารวม และมาคำนวณ% ให้เอาไปไว้เฉพาะขั้นตอนแอดมินตรวจ
  ได้เลย เพราะขั้นนี้จะแค่ให้ทุกคนได้เห็นยอดที่เซลล์คีย์เทียบจำนวนคีย์กับเป้าที่ซุปตั้งไว้ เท่านั้นพอ
  … ส่วนนั้นคือแอดมินต้องรวม และเมเนเจอร์เห็นได้ เท่านั้นพอ"*). The 🎯 ใบนี้ไปถึงไหนแล้ว band now
  has **two modes**. `"key"` (on ② only) shows three cards — 📦 ตั้งต้นในใบ · 📲 เซลล์คีย์ไปแล้ว ·
  🔴 ยังต้องคีย์อีก / 🟠 คีย์เกินตั้งต้น / 🟢 ครบ — a four-column table ending in **เทียบกับเป้า**,
  per-line chips carrying only that line's keyed cases and order count, and a to-do list holding
  only 📲 ต้องคีย์เพิ่ม. The full mode (unchanged) now renders at the head of **③ แอดมินตรวจ**,
  which is where 🚚 คลังจัดแล้ว, 🔴 ขาด / 🟠 เกิน and ✅ ตรงกับคลังจัด % live, and 📊 รายงาน keeps
  its own copy for the owner. Three rules: it is **presentation only** — `spBal` is untouched and
  returns the same figures in both modes (the suite asserts the four totals and that `CSTOCK` is
  byte-identical with nothing posted); the key step must use **`toKey`/`overT`** (against the
  target), never `short`/`overG` (against the warehouse), including for the row colour and the
  header pill — mixing them is exactly the bug `spBalSt` documents in reverse; and the **calendar
  and slip-card colours stay keyed-vs-picked**, his own 27 Nov rule, so never follow this split
  into `spDayStat`/`spSlipStat`. ⚠️ A hand-written pill must reuse **`.sp-stpill`**, the class
  `spStPill` emits — a new class name has no CSS and renders as bare text. Prove it with §23 of
  **`node test/browser/spord.test.cjs`** (630 checks); reverting the key mode fails 3 checks and
  not moving the band to the admin step fails 1.
  **🕒 A timestamp on screen must say WHAT it is — "บันทึกเมื่อ", never a bare date**
  (`spSavedTxt`, and the same line in `spHistHtml`). The owner asked on 27 Nov 26, of CT17's
  19 พ.ย. card: *"ทำไมสาย 17 กดไปวันที่ 19 มีแนบไฟล์รูป แต่ไฟล์รูปแนบเป็นของวันที่ 27"*.
  **Nothing was wrong with the data and there is no photo anywhere in the system.** The 📷 reader
  reads the numbers in the browser and throws every image away (the `ALLOC` rule), and
  `api/spord.js` `act:"rep"` stores exactly `{it, no, by, byName, at, n, h}` — there is no image
  field to store one in. What he was reading is `at`, the moment the server accepted the save,
  printed as a bare `· ล่าสุด 27 พ.ย. 2569 21:36 น.` one line under a heading that said 19 พ.ย.
  Two different dates, no labels, so the later one read as "what is attached". It now prints
  **บันทึกเมื่อ … โดย <who>** and, when the save day is not the day being recorded, says
  **(บันทึกย้อนหลัง — ไม่ใช่วันที่ของงาน)** in words — the `spDayBandHtml` rule, applied to time.
  Two things worth knowing for the same question next time: the name on that line is **who saved
  it**, and `ผู้จัดการฝ่ายขาย` is the `manager` account (`lib/accounts.js`), which may write
  `act:"rep"` for any line — so a back-fill reads as the manager's, not the rep's; and whether the
  numbers themselves belong to that day is a **separate, already-answered question**, because
  `spNoInfoHtml` prints **📅 N ใบเป็นออเดอร์ของวันอื่น** whenever an order's own date
  (`spOrdDay`) differs — its absence is the proof that all 28 of his numbers really were 19 พ.ย.
  **📦 …and the same screen was printing "ระบบหาได้ 18.07 ลัง"** two lines above a card reading
  **18 ลัง 446 ชิ้น** — the same figure in two forms, one of them the fraction this project has
  banned four times. `spMeChk` returns `cs` **and** `pc` as a pair (`spNoSum` splits per product
  code already), so the box prints **`spCsTxt(c.cs,c.pc)`**; the per-order rows in ⚠️ ยังไม่อยู่ใน
  ของที่คลังจัดออก and 📦 คลังจัดออกไปแล้ว do the same; and **ห่างกัน**, which sums across orders
  and across product codes, prints **whole cases + `+เศษ`** (`gapCs`/`gapR`, the `spSumTxt` shape)
  and never the raw total. ⚠️ `gap` itself is **left as the true figure** — only the printing
  moved, so every stored number and every existing check still reads the same.
  **🎨 A save button's text must be white — `.sp-zone .sp-save button` carries `color:#fff`
  itself.** Found measuring the screen above: the rep's **💾 บันทึกเลขออเดอร์** rendered as a blank
  blue slab with only the emoji, on all 12 sales accounts, because the button carries
  `class="upload-btn"` and **`.sp-zone .upload-btn{color:var(--z)}` (0,2,0) beats
  `.sp-save button{color:#fff}` (0,1,1)** — blue text on a blue background, on the one button a rep
  presses every day. Never rely on `.sp-save button` alone inside a colour zone. §24 asserts the
  button is white **and** that no button in any of the five steps has text the same colour as its
  background, which catches the whole class rather than this one instance. Prove all three with
  §24 of **`node test/browser/spord.test.cjs`** (630 checks). ⚠️ Verified by reverting each guard:
  the `spCsTxt` print fails 2 checks, the `บันทึกเมื่อ` label 2, the button colour 2.
  **🎨 ONE COLOUR MEANS ONE THING — the rep's calendar cell shows the STATUS and nothing else**
  (`SP_ME_ST`, `.cal-day.tg`, `.cal-legend2`, owner 27 Nov 26 off his own calendar: *"สีงงมาก
  ดูไม่ออกเลยว่าคืออะไร ปรับให้อ่านง่ายกว่านี้ แก้ไขการ design หน่อย"*). On his screen 19/21 were
  blue outlines, 20 and 22–26 red outlines, 27 pale red, and the legend underneath read
  **ไม่ตรง 0** beside six red days. **Two faults, both design, no figure wrong.**
  ① The cell answered **two questions at once** — the status (4 values) *and* who opened the day —
  and the self-opened variant collapsed all four statuses into `jo` / `jo jx`, so **a day that was
  "คีย์แล้วรอตรวจ" and one that was "ตรวจแล้วตรงกัน" rendered identically**: the rep could not tell
  waiting from done. ② The legend counted only `tgt` days (`cntM`), so its numbers contradicted the
  colours on the same screen. Now: **the cell colour is the status, always, for everyone**, and
  **ซุปตั้งเป้า is a small dot under the number** (`tg`) — a separate channel for a separate
  question, which the legend names. Every coloured day is counted, so the numbers and the grid can
  never disagree, and the legend's swatches are miniatures of the real cells, not unrelated dots.
  **The ladder is แดง → เหลือง → เขียว**: `jr` ยังไม่คีย์ (pale red) · `jk` คีย์แล้ว รอตรวจ
  (**yellow**) · `jg` ตรวจแล้ว ตรงกัน (solid green) · `jr jx` ตรวจแล้ว ไม่ตรง (solid red).
  ⚠️ `jk` was **pale green**, from his own 27 Nov wording *"พอกรอกเลขออเดอร์ไปแล้วให้ขึ้นสีเขียว"* —
  written when there were only three statuses. Once "ตรวจแล้วตรงกัน" existed, two greens were half
  of what he was calling confusing, and yellow is what "sent, waiting on someone else" means
  everywhere. `SP_ME_ST`'s icons follow the same ladder (🔴 🟡 🟢 ❌ — ยังไม่คีย์ and ไม่ตรง are both
  red but need different icons, or the cards below read alike) and `.sp-mebox` takes the day's
  colour on its left bar, which used to be green on every card including 🔴 ยังไม่ได้คีย์.
  Three rules: a day the rep never typed into and the supervisor never targeted has **no record at
  all**, so it is **not coloured** — "ยังไม่คีย์ + เปิดเอง" is not a reachable state; `::after` must
  be `position:absolute` because `.sp-cal .cal-day` is a flex box and the dot would otherwise stand
  beside the number; and the legend is `.cal-legend2`, its own class, because `.cal-legend` is
  shared with two other calendars. Prove it with §25 of **`node test/browser/spord.test.cjs`**
  (630 checks), which builds all four statuses × (targeted / self-opened), asserts no two statuses
  render alike and that the legend's numbers sum to the cells actually painted. ⚠️ Verified by
  reverting each guard: the colour rule fails 4 checks, the counting rule 1.
  **📅 EVERY line of the rep's keying card carries its working date — and never the word
  "วันนี้"** (`spDowTh`/`spDayFull`/`spDayRel`/`spWorkDayBar`, owner 28 Nov 26, about to have all
  12 reps re-upload the 27th's screenshots: *"ปรับให้เซลล์มองเห็นง่าย ๆ ว่าเค้าอยู่หน้าของวันที่
  เท่าไหร่ … ข้อมูลโชว์วันที่ไม่ค่อยชัดในช่วงส่วนรายการที่เซลล์ต้องคีย์และอัพโหลดหน้าแคปหน้าจอ
  ช่วยแสดงให้ชัด เซลล์จะได้อัพไม่ผิดวัน"*). The date **was** on the page — on `spDayBandHtml` at
  the head of the slip — but that sits above the whole calendar and is off screen by the time you
  reach the card, **neither of the two buttons a rep actually presses (📷 and 💾) carried a date at
  all**, and the box above them read **"🧾 เลขคำสั่งซื้อของวันนี้"** while the card's own heading
  said a back-dated day: the screen contradicted itself. Now the card opens with **`spWorkDayBar`**
  — one tall strip, `📅 กำลังใส่เลขออเดอร์ของวันที่` over **ศุกร์ 27 พ.ย. 2569** plus a
  วันนี้ / ย้อนหลัง N วัน / ล่วงหน้า N วัน pill, amber on a past day — and the date is repeated
  **on the 📷 button, on the 💾 button and on the box heading**, so whichever one the thumb lands on
  states the day. **The weekday is part of it on purpose**: a rep remembers "เมื่อวาน", not the
  25th. Rules: `spDayRel` compares through **`todayISO`/local midnight, never `toISOString`**;
  the quota text lost its "วันนี้" too, because that quota is keyed `sid|ymd|line` and so belongs
  to the **working day**, not the device's calendar day — it read "วันนี้เหลืออีก N ครั้ง" on a
  back-dated card; and §26 asserts the whole card contains **no stray "วันนี้"** at all, which is
  what caught three more (the warning under the bar, the no-target line, and *"ถ้าเพิ่งคีย์วันนี้"*
  in `spNoInfoHtml`). The same word was fixed on the two admin day cards (`spWhqHtml`,
  `spOutDayHtml`) and on the rep calendar's day box, which now names its day as well.
  **🔁 Re-uploading the same screenshots adds nothing — that is a feature, and it says so.**
  He is having every rep send the 27th's images again, so the path was walked end to end: the box
  seeds from **saved ∪ draft ∪ this batch** (`spRepNoHtml`), `spOcrGo` seeds `have`/`tail` from the
  box before the loop and marks a repeat `dup` — catching both the **same 10-digit number** and
  **the same order written as its 6-digit tail** — and `spNoSum` dedupes again on the *resolved*
  order for anything spelled a third way. What was missing was only the wording: 20 images that
  are all already in gave **"ใส่เลขให้ 0 เลข"**, which reads as a broken reader, so the panel now
  adds *"เลขในรูปชุดนี้มีอยู่ในช่องครบแล้วทุกเลข — อัพซ้ำไม่ทำให้ยอดเกิน"* and the helper text
  says **อัพรูปเดิมซ้ำได้** up front. **The wrong-day net is `spNoInfoHtml`'s 📅 warning**, now a
  red box rather than a grey line, naming the day being recorded beside the order's own day —
  that is what catches a rep who uploads the wrong date's screenshots. Prove it with §26 of
  **`node test/browser/spord.test.cjs`** (630 checks), whose fixture is his case exactly: 20
  numbers already saved, the same 20 images re-read, 0 added and 20 reported duplicate, then the
  same again with the box holding 6-digit tails. ⚠️ Verified by reverting each guard: the date bar
  fails 1 check, the date on the buttons 1, the duplicate cut 4.
  **📦 On a 🎯 ตัวกระจาย slip the variants of one brand+size are ONE pool — ขาด and เกิน net
  INSIDE the group** (`spSizeKey`/`spLeadTh`/`spGrpMerge`/`spGroups`, owner 28 Nov 26, who gave the
  rule and the worked example himself: *"รวบรวมยอดจำนวนกลุ่มสินค้าของออเดอร์นั้น ๆ … คละสูตรแล้ว
  คำนวณออกมาว่าต้องสั่งเพิ่มอีกกี่ลัง หรือคีย์เกินมากี่ลัง … ออเดอร์ 390 ลัง วันที่ 19 มันแบ่งสินค้า
  ออกมาเป็น 3 กลุ่มคือ ซิตร้า 320มล. 4 สูตร · ซิตร้า 10มล. 2 สูตร · ลักส์ 450มล. 2 สูตร …
  ทำแบบนี้ได้เลยกับออเดอร์ที่เป็นตัวกระจาย เพราะ mechanic จะเป็นแบบนี้ไปตลอด"*).
  **This is the one place the "never net ขาด against เกิน" rule is deliberately reversed**, and it
  is reversed only here: a group is one promo, the rep may sell whichever variant the shop wants,
  so 10 cases short on one สูตร and 10 over on another is **ครบ**. Across groups, and on every
  other page, the buckets stay separate.
  **The grouping is derived, not a hard-coded brand list** (that would go stale): first the **size**
  at the end of the name (`spSizeKey` — `4x3x320มล`→320มล · `12X6X10ML`→10ML · `8X450มล`→450มล,
  with `ML`≡`มล`), then, inside one size, the **leading Thai run merged by common prefix**
  (`spGrpMerge`, at least `SP_GRP_MIN` 3 characters) — necessary because the real names are not all
  spaced (`ซิตร้าเพิร์ลสปอตเลสเซรั่ม12X6X10ML`), so "first Thai word" does not work.
  **Measured against his real 19 Nov slip before anything was written** — 8 SKUs, 390 ลัง — and it
  reproduces his three groups and his three figures exactly: **ซิตร้า 320มล 4 สูตร 240 ลัง ·
  ลักส์สบู่เหลว 450มล 2 สูตร 120 ลัง · ซิตร้า 10ML 2 สูตร 30 ลัง**.
  Three rules: a name whose **size cannot be read is listed on screen and never forced into a
  group**; a group whose codes do **not share one case size** is reported **in pieces with the
  reason**, because "1 ลัง" is then two different quantities; and the table **lists the group's
  variants underneath**, so the owner can see what the grouping did rather than trust it. It renders
  only for `g==="D"` — the block's `spGrpOf` takes the **slip object**, not the sid, and passing a
  sid returns `"A"` so the whole thing silently disappears (caught by the test, not by reading).
  **🔴🟡 …and three readability fixes went with it.** The first: **ขาด and เกิน on one row read as a
  contradiction** (*"สรุปจะขาดหรือจะเกิน?"*) — `spTrkGap` now says **คนละสินค้ากัน** in words and
  paints เกิน **amber, not green**, because over is work to undo, not good news. The second: the
  tracking table's only visible date while scrolled was the save time, so he read a back-filled
  19 Nov report as the 27th's — it now carries `spWorkDayBar` under its heading, its column says
  **บันทึกเมื่อ**, and a save made on another day is flagged **(บันทึกย้อนหลัง)**; the data was
  never stale, only the labelling, and saying so mattered. The third: the admin calendar's
  ครบ/ขาด/เกิน were thin rings and are now **solid green / red / amber**, with the selected day a
  **thick grey frame** drawn as an `outline` so a solid fill cannot swallow it (owner: *"ให้เป็น
  ครอบเทาที่วันที่นั้น ๆ … ตอนนี้ยังดูยากอยู่ดี"*).
  **📷 …and CT13's "white screenshots will not read" was MEASURED, not assumed.** His three real
  images (2 white history screens, 1 blue confirmation) were run through the real reader:
  **all three read correctly, in both the normal and the inverted pass** — so the background colour
  is not the cause and the first pass must not be touched. What does explain *"อ่านไม่ชัด"* is
  **small text**, so a **third pass at `OCR_W` (2800px)** now runs **only when the first two find
  nothing**: an image that already reads pays nothing for it. Tell him the measurement rather than
  claiming a fix for something that was never reproduced. Prove the grouping with §27 of
  **`node test/browser/spord.test.cjs`** (630 checks), whose fixture is his 19 Nov slip and which
  asserts the three groups, that a 10-case swap between two สูตร of one group reads ครบ, and that an
  unreadable size is counted separately.
  **🔢 A quantity read back from `det` is rounded to WHOLE PIECES per order — never summed as
  a fraction of a case** (`spDetPcs`, owner 29 Nov 26: *"ตรวจสอบกับระบบที่เราสร้างขึ้นมา ข้อมูล
  มันตรงกันไหม และตรรกะที่ผมให้ไว้ มันครบถ้วนไหม"*). The whole slip was recomputed by the app
  from his real files — the two picking exports plus the 52 GIN numbers the admin confirmed — and
  checked against the same arithmetic done independently on the raw rows. **The order count and
  both grand totals matched exactly** (1,320 ใบ · เซลล์คีย์ 12,668 ชิ้น · คลังจัด 12,537), but
  **the four product codes whose case holds 72 pieces were each out by ±5 ชิ้น on the keyed side**
  while every 8/12/36-piece code was exact: 65771383 ไฟล์ 652 vs ระบบ 657 · 65776493 648/653 ·
  65786539 1,656/1,651 · 65786541 1,584/1,579. The grand total still looked right because the
  +5s and −5s cancelled — and that is the trap: **a total agreeing does not prove the per-code
  figures agree**, and the per-code error invented a **"เกิน 5 ชิ้น" on a code that was exact**,
  which on this page means accusing the warehouse of over-shipping.
  **The cause is `api/ordtrk`'s storage shape, not the maths**: `det[code]=[ขาย,แถม,ขนาดลัง]` holds
  the quantity as **a fraction of a case rounded to 3 decimals** (`otCeq` → `Math.round(x*1000)/1000`).
  On a 72-piece case **1 ชิ้น = 0.0138889 ลัง → stored 0.014 → reads back 1.008 ชิ้น**, and
  **6 ชิ้น = 0.0833333 → 0.083 → 5.976**; the readers summed `q*ps` with the fraction intact and
  rounded once at the end, so 0.008–0.024 per order × 250–290 orders became whole pieces. A
  12-piece case survives because 1/12 rounded still returns exactly 1.
  The rule: **a quantity of one product in one order is a whole number of pieces** (no file has
  half a piece), so round it **per order** before adding. It is a **read-time repair — no
  re-upload** (the `poClosedKind` / `kpiGhost` pattern), and measured, it returns the file's exact
  figure on every code tested, including all four that were wrong. Three readers must call it —
  `spOrdPcs` (the tracking table's คีย์จริง), `spBackDay` (every figure on the analysis side) and
  `spNoDetPcs` — or two screens state different totals for the same slip. The stored rounding
  error is at most 0.0005 ลัง = 0.036 ชิ้น on a 72-piece case, so rounding back is exact.
  **🧾 …and the same check found that sales line KA97 could not be read at all**
  (`spMissPool` through `dsLineKey`). `otTake` wrote `l` as the **raw PJP code from the file**
  (`209697`) while the whole app keys that line as **`2096_97`** (`FOCUS_MAP`, `dsLineKey`), so the
  comparison never matched. Measured in a real browser: `l:"209697"` → **0 ใบ, 0 ชิ้น, สถานะ
  "ยังไม่คีย์"**, while `l:"2096_97"` → 2 ใบ. That is the whole **🧾 ตัดบิลรอส่ง / 🚚 ส่งแล้ว
  รอตัดบิล** side of the page, because `SP_SIDE` makes both of those slip types **KA-only** — so
  those slips could never auto-read an order. `api/ordtrk`'s own page was never affected
  (`otLineOf` goes through `alLine`, which normalises). Fixed **on the read path**, so data already
  in the blob works with no re-upload, and `otTake` now writes the normalised key as well — the
  promotions reader at `pmBuf` already carried a comment warning about exactly this trap.
  **📅 …and a GIN that spans two keying days makes the DAILY comparison impossible — so the table
  says so instead of printing a verdict** (`spDrift`'s `xfer` status). Measured on the 52 confirmed
  numbers: **2 span two days** — GIN 68 (18+19 พ.ย., 20 ใบ) and GIN 238 (27+28 พ.ย., 21 ใบ).
  `spGinDay` gives a number exactly one day (its latest order date) while เซลล์คีย์ counts each
  order on its own day, so goods keyed on the 18th appear as คลังจัด on the 19th: the rows read
  **18 พ.ย. 93.8% (ขาด 93 ชิ้น)** and **19 พ.ย. 108.2% (เกิน 95 ชิ้น)** while the slip total was
  exact. It cannot be split from what is stored — `CSTOCK.gin[].rows` is aggregated per สาย|รหัส
  with no per-order rows left — so both days now show **"เทียบรายวันไม่ได้ · เลข GIN คร่อมวัน"**
  with a **dash instead of a %**, name the day they borrowed from, and point at the total row.
  Three rules: such a day is **never counted as ขาด or เกิน** and never becomes "ดริฟมากที่สุด"
  (ไม่รู้ ≠ ขาด ≠ เกิน); a day whose numbers do not span **still compares normally** — never tar
  the whole table; and **the total row stays authoritative**, because it compares per product code
  over the whole slip and does not care which day anything landed on. Prove all three with §33 of
  **`node test/browser/spord.test.cjs`** (630 checks), which reproduces the 72-piece drift with
  240 orders of 6 ชิ้น, the KA97 line written both ways, and a GIN spanning two days.
  ⚠️ Verified by reverting each guard: `spDetPcs` in `spBackDay` fails 2 checks, in `spOrdPcs` 1,
  the `dsLineKey` read 2, and the cross-day flag 3.
  **🧮 เป้า vs คีย์จริง is compared in PIECES, per product code — never ลัง−ลัง and ชิ้น−ชิ้น**
  (`spPsOf`/`spItPcs`/`spOrdPcs`/`spPcsSplit`/`spPcsDiff`, owner 28 Nov 26 off his own screen:
  *"ทำไมผลต่างเป้า กับจำนวนคีย์มันแปลก ๆ อย่าลืมจับรหัสของสินค้า และแปลงหน่อย จากลังเป็นชิ้น
  ให้มัน match เข้าด้วยกันได้หน่อยนะ"*). The row read `เป้า 7 ลัง · คีย์จริง 1 ลัง 72 ชิ้น ·
  ยังขาด −6 ลัง +72 ชิ้น` — **two faults stacked**: the subtraction was done on each unit
  separately (7−1 cases and 0−72 pieces, printed as one "quantity" that no file ever stated), and
  the two sides answered **different questions** — เป้า counts only the slip's products while the
  figure derived from the order numbers is the **whole order**, other products included (this
  file's own *ยอดสินค้าในใบนี้ ≠ ยอดทั้งออเดอร์* rule). At 12 pieces a case, 1 ลัง 72 ชิ้น is
  84 pieces = **exactly the 7-case target**: the line was on target and the screen called it short.
  The rule is the project's own, the one `spCmp` already follows: **work in pieces per product
  code with that code's own case size, then split back at the very end.** เป้า converts exactly
  (the codes are known); คีย์จริง now reads the **per-order product breakdown** (`det` from
  `api/ordtrk?full=1`, fetched by `spOtWant(ym,1)`) and is **filtered to the slip's own codes**, so
  the two columns finally measure the same thing; 🧾 จากเลขออเดอร์ keeps the whole-order total as a
  separate, labelled column and **no longer prints a red "ต่าง" against it** (differing is normal —
  that red was the bug telling the user the system disagreed with itself). Four rules: **ขาด and
  เกิน are separate buckets, never netted off across codes** (short 5 of one and over 5 of another
  is not "ตรง"); a code whose **case size is unknown is counted and named**, never converted at a
  guessed size; an order the picking file has no breakdown for is counted as **"อีก N ใบยังไม่รู้
  รายการสินค้า"**, and a line where *every* order is like that reads **ยังเทียบไม่ได้ · รอไฟล์
  ใบจัดของ** (`blind`, status `unk`) rather than "ขาดทั้งหมด" — not-known is not zero; and the
  footnote states what each column counts, because two of them look alike and are not. Prove it
  with §14 of **`node test/browser/spord.test.cjs`** (630 checks), which rebuilds his exact row and
  asserts 7 ลัง vs 84 ชิ้น reads **ครบเป้า**, that a product outside the slip is excluded, that
  short and over each split back per code, and that no `\d+\.\d+ ลัง` or `−N ลัง +M ชิ้น` survives
  anywhere in the table. ⚠️ Verified by removing the cases→pieces multiply and watching four checks
  fail.
  **🔁 เติมย้อนหลังทั้งใบ — the whole slip, both sides, from the files** (`spBackDays`/`spBackRuns`/
  `spBackDay`/`spBackScan`/`spBackRun`/`spBackHtml`, owner 27 Nov 26, who called it *"หัวใจสำคัญ
  ของ project นี้"*: *"ที่ผมทำออเดอร์พิเศษ เพราะมันเหตุเกิดจากซุปสั่งให้เซลคีย์ทีไร จำนวนไม่เคยตรงตามที่
  สั่งสักที … คุณลองดู pattern วันที่เซลล์คีย์ และเริ่มต้นจากวันที่ออเดอร์พิเศษใหญ่นี้สร้าง ต่อเซลล์คีย์ และ
  ปิดท้ายโดยจับจากรหัสสินค้า และจำนวนที่จัดของขึ้น GIN แบบติดต่อกันวันละ 4-6 ใบต่อวัน … ผมต้องการ
  ทำให้คุณวิเคราะห์แล้วใส่ตัวเลขย้อนหลังของออเดอร์ที่เซลล์คีย์ และคลังจัดทั้งหมด ตั้งแต่วันที่ 19 พย
  จนถึงวันนี้ … เซลล์แต่ละสายจะคีย์คนละช่วงเวลา แต่จะคีย์พร้อมๆกัน ส่วนแอดมินจะจัดกลุ่มออเดอร์พวกนี้
  ออกมาขึ้น GIN แบบติดกัน"*). `spMissFind` answers "what fell out of one line's box on one day";
  this answers the whole slip, **every day from its creation date to today** (`spBackDays`, which
  `spDays` cannot give because it lists only days that already have data), and it fills **both**
  sides — the reps' order numbers *and* the warehouse's GIN numbers.
  **📏 The pattern he described was measured on his real files before a line was written** —
  the allocation report 15–24 Nov (10,428 rows) and the Transaction Inquiry to 26 Nov (2,107
  orders) — and it holds **exactly as he stated it**:
  19 Nov · ซิตร้า FO (65691961+65691963): **71 orders · 5 lines · 1 order = 1 shop** (20 orders =
  20 shops, 28 = 28) — that is the shape of a ตัวกระจาย round, many shops with a small quantity
  each; the lines really do key in separate windows (CT17 10:35→14:56 · CT15 10:45 · CT13 11:36 ·
  CT11 14:22 · CT22 14:28); and **one line = one GIN**, CT15→68 · CT22→69 · CT11→70 · CT17→71,
  i.e. **68–71, four consecutive**. 21 Nov · ลักส์ FO + ซิตร้า FO: **115 orders**, CT15→101 ·
  CT22→102 · CT11→103 · CT17→104 ⇒ **101–104**. The admin picks line by line, so the GINs come out
  back-to-back — which is his "วันละ 4-6 ใบต่อวัน".
  ⛔ **What measured as useless and must never be used as the discriminator: "a code sold by many
  lines on one day."** Every day has 11–48 such codes and they are all ordinary fast movers
  (โอโมน้ำยาล้างจาน · ซันซิล · บรีส), not distribution lines. ⇒ **the discriminator is the slip's
  own product codes**, a fact the slip already states, while the consecutive GINs and the keying
  windows are **corroboration shown on screen, never a filter**.
  Seven rules, each one this file states elsewhere: order numbers **append, never overwrite**;
  a day the admin has already checked is **skipped on the GIN side**, because the GIN he typed is
  authoritative; no orders for any of the slip's lines that day = **"รอไฟล์", never "nothing
  missing"**; a month whose per-order product list is not loaded yet answers **"รอไฟล์" for the
  whole day** rather than treating every order as a candidate; an order whose products are still
  unknown is **not counted as one of the round's orders at all** — it goes in the ไม่แน่ใจ pile and
  is never auto-filled (not-known is neither yes nor zero, so it must not inflate the ใบ/ร้าน/GIN
  figures either); a cancelled order is **listed and never added**; and a GIN that falls outside
  the consecutive run is **named, never silently dropped** (the real files have them — 74, 81, 96
  on 19 Nov). It writes through **`api/spord.js` as it stands** (`act:"rep"` and `act:"gin"`, the
  latter via the admin's own `spGinSave`→`alPick` path so the two can never produce a different
  check) — **no new endpoint and no new permission**; the GIN half is manager-only because
  `api/alloc.js` already is. Scanning is **strictly read-only**. Prove it with §15 of
  **`node test/browser/spord.test.cjs`** (630 checks), whose fixture reproduces the measured
  19 Nov shape and whose dates are all built from `todayISO()` — never a fixed day, the §8 lesson.
  ⚠️ Verified by reverting each guard: overwriting instead of appending fails 4 checks, not
  skipping the admin's day fails 3, counting an unknown-product order fails 3.
  **🔎 …but a panel the user has to find and press was the wrong shape, and he said so the same
  day** (*"ผมเข้าไปใช้แล้วงงมาก ทำให้มันกลับไปหน้าตาแบบเดิม แต่คุณช่วยปรับให้ระบบมันอ่านเองเลย โดย
  ทำให้เวลาอัพไฟล์ transaction / allocation เข้าไปแล้ว ให้มันอ่านและขึ้นโชว์ในแต่ละส่วนที่เซลล์ต้องอัพ
  แอดมินต้องอัพเลย แบบเซลล์มีเลขออเดอร์อะไรบ้างในวันนั้น ๆ แอดมินส่งไป GIN ไหนได้บ้างในวันนั้น ๆ …
  ลองเอาจำนวนนั้นตั้ง แล้วตัดออกจากที่เซลล์ไล่คีย์วันต่อมา ว่าคีย์ขายไปสายละจำนวนเท่าไหร่ และตรงกับ
  ที่ใบคลังจัด allocation ไหม … หรือ match ได้ครบ 100% หรือขาดตกหล่นกี่ %"*). **What changed is
  where it lives and how it is reached — not the logic**: the engine is still `spBackDay`/
  `spBackScan`, with the 19 Nov pattern it was measured against. The 🔁 panel is **unhooked from
  the screen, not deleted** (one call site removed; `spBackBtnHtml`/`spBackRun` and the whole write
  path still work and come back by putting the line back — the retired-tab rule). In its place the
  answers appear by themselves in the three places people already work:
  **① under the rep's entry box** (`spAutoNoHtml`/`spAutoNoFill`, inside `spRepNoHtml`) — how many
  orders the files hold for *that line on that day*, the numbers themselves, and how many are not
  in the box yet; **② beside the admin's เลข GIN field** (`spAutoGinHtml`/`spAutoGinFill`) — the
  day's GIN numbers with the consecutive run named; **③ at the head of ② เซลล์คีย์**
  (`spBal`/`spBalHtml`) — **ตั้งต้นในใบ → เซลล์คีย์ไปแล้ว → คลังจัดแล้ว → เหลือ → ตรงกี่ %**, per
  product code and per line.
  Five rules: the ▸ fill buttons **write into the input and nothing else — they never save**, so a
  person still presses บันทึก / 🔎 ตรวจและบันทึก exactly as before (the OCR rule: the system reads,
  the human confirms); **"คลังจัด" means the orders the warehouse has already issued a GIN for**,
  read from `g` on `api/ordtrk` (which every role may read, unlike `api/alloc.js`), so the gap
  between เซลล์คีย์ and คลังจัด **is** the "ขาดตกหล่นกี่ %" he asked for — orders keyed but not yet
  picked; `det` on that blob is the file's own **Sale/Free Order** columns, i.e. what the rep
  keyed, never the Allocated columns, which is why it can stand for เซลล์คีย์ directly;
  **a total must be a total** — `spBal` calls `spBackScan(sid,1)` to sweep every line even for a
  `sales` account, because a rep reading "ตั้งต้น 15 ลัง · คีย์ไปแล้ว 3 ลัง" would conclude the slip
  still owes 12 (screen tidying must never change a total), while the per-line chips still narrow
  to their own line; and **no file = "รอไฟล์", and a % that cannot be computed is a dash, never
  0%**. Everything on all three is **read-only** — drawing the page writes nothing. Prove it with
  §16 of **`node test/browser/spord.test.cjs`** (630 checks), whose fixture gives ตั้งต้น 15 ลัง ·
  เซลล์คีย์ 11 ลัง · คลังจัด 9 ลัง · เหลือ 4 ลัง · **81.8% ตรง / ขาดตกหล่น 18.2%**, and which
  asserts the panel is gone while its functions remain, that the fill buttons post nothing and
  leave `CSTOCK` byte-identical, that the slip total stays 180 pieces when opened as a rep, and
  that the GINs come out as one run of six (68–73) — his own "วันละ 4-6 ใบต่อวัน".
  **🧾 One GIN belongs to exactly ONE day, and that day is when the WAREHOUSE issued it — not
  when the rep keyed the order** (`spGinFirst`/`spGinDay`, `ginLate` on `spBackDay`). The owner
  said it twice on 29 Nov 26, and the second time is the one that found the real cause: first
  *"ทำไมระบบอ่านไฟล์จาก gin 196 มาให้ มันย้อนหลังไป 3 วันเลย ตรรกะผิดแล้ว GIN ต้องเกิดหลังจากวันที่
  สร้างออเดอร์สิ ปรับส่วนนี้ทั้งระบบเลยนะ"*, then, after 196 still showed on both the 26th and the
  27th, *"เงื่อนไขของเวลาการออก GIN ในแต่ละวันจะไม่ซ้ำกัน ที่แสดงผลมาอาจจะผิดพลาดลองเช็คนะ"* —
  **he was right, and that sentence is the rule.**
  **The picking file has no GIN date column at all**, only `Order Creation Date`, so the page
  grouped GINs by the *order's* day — and a GIN whose picking run collects orders keyed on several
  days then appears on every day it touches. That is 196.
  Measured on his real `Order_Allocation_ReportHistorical_3` (187 GINs · 2,395 orders · 15–26 Nov)
  before anything was written: **a GIN is always issued after its orders** — 79.9% of orders get
  their GIN the same day they were keyed and **20.1% get it later** (+1 day 392 · +2 days 47 ·
  +3 days 3 · +4 days 2 · +5 days 1). So **the GIN's day = the latest order date inside it**, which
  is a physical necessity (it cannot be issued before the orders exist) — and with that rule
  **0 numbers repeat across days**, exactly as he said, with the runs coming out clean
  (26 Nov = 176-178 · 180-181 · 185-190 · 192-194, his own "วันละ 4-6 ใบ").
  ⛔ **Two rules measured and rejected; never go back to either.** "The GIN's **first** use day"
  (what this file said until 29 Nov) contradicts the direction of the data and still showed 196 on
  two days. "A higher number is a later day" is simply false — the numbers invert against the
  dates **25 times out of 144**.
  Three rules: an order of day D whose GIN belongs to a **later** day is **counted and named**
  (`ginLate`/`nLate`, *ใบของวันนี้อีก N ใบ คลังไปจัดในรอบของวันหลัง*) — 20.1% of orders, so hiding
  them would read as the work vanishing; ▸ ใส่ลงในช่องให้เลย fills **only** that day's own numbers,
  because it feeds the admin's save; and **the opposite case cannot happen** — a GIN hanging off
  today's order can never belong to an earlier day, so the old `ginOld` branch was deleted rather
  than left as code that can never run. §19 proves it; reverting the rule fails 5 checks.
  **🎯 …and "which GIN is even ours?" is answered by the ORDER BEING CLEAN, not by sharing a
  product code** (`spMissPure`/`spGinPure`/`spGinIsDist`, `mix`/`ginMix` on `spBackDay`). The owner
  sent the admin's own confirmed GIN list for the whole month on 29 Nov 26 — *19/11 51,55 · 20/11
  68-71 · 21/11 83-86 · 23/11 101-104 · 24/11 120-123 · 25/11 135,140,141,143,148,151 · 26/11
  161-164 · 27/11 185,187-190,192-194 · 28/11 199,203-207,215,216* — with the instruction
  *"เลขนี้แอดมินยืนยันว่าเป็นออเดอร์ตัวกระจายนี้จริง ๆ ดังนั้นนอกเหนือจากเลขพวกนี้ถ้าระบบคุณเอามาคำนวณ
  จะถือว่าผิดหรือเกินแน่นอน แล้วใช้ข้อมูลนี้ปรับให้ระบบวิเคราะห์ pattern การกระจายของเซลล์ด้วย"*.
  **He was right, and it is measurable.** Against his real `Order_Allocation_ReportHistorical_3`
  (13,005 rows · 2,395 orders · 187 GINs · 15-26 Nov, holding 36 of the 44 numbers): the old rule —
  *the order carries at least one of the slip's product codes* — pulled in **105 of the 187 GINs,
  so 69 were wrong**, because ซิตร้า and ลักส์ are ordinary fast movers that sit in every day's
  bills (an ordinary GIN holds 27-159 product codes and overlaps the slip by a median of **8.6%**).
  What separates them is **purity**: an order of a ตัวกระจาย round contains **only** the slip's
  products, because the rep keys that round as its own bill. Measured: orders inside the confirmed
  GINs are pure **964/964 = 100.0%**, with no exception at all, while orders in other GINs are pure
  only **127/435 = 29.2%**; and at GIN level (every order in the number is pure) the confirmed ones
  are **36/36**. Both layers together, over the 8 days the round actually ran, cut the numbers
  offered **71 → 48 → 38 while keeping all 36 confirmed ones — zero false negatives** — leaving
  just **2 over** (124 and 133, each a single-order GIN). On quantities it removes **217 orders =
  1,172 pieces = 20.5% of what the page was counting**. Four rules: everything cut is **counted and
  named on screen** (`mixTxt`, the `pre`/`noTm`/`cx`/`unsure` pattern); an order whose products are
  not known yet stays in the **ไม่แน่ใจ** pile — ไม่รู้ ≠ ไม่ใช่; a number **already saved in the
  box is never cut** (`!got`), because this decides only what the system *offers*; and it applies to
  **🎯 ตัวกระจาย slips alone** (`o.dist`) — on 🧾/🚚 A/B slips a shop may buy anything else and the
  truth is the lots, not the picking file. **The 2 that cannot be separated are the reason the
  admin's own saved list stays the final word** — a day he has checked is already skipped (`o.chk`).
  **📋 So he can paste that whole list in one go** (`spGinPasteRead`/`spGinPasteOut`/`spGinWorkOf`/
  `spGinPasteFill`, the 📋 box in ③ แอดมินตรวจ): it takes his own wording, line per day
  (`19/11 - 51,55`, with `/`, `-`, `.`, a 2- or 4-digit year, Buddhist or Christian), counts a
  repeat once and says so (he wrote **188 twice** on the 27th), names a line it cannot read, and
  **never saves** — ▸ fills that day's input and the human still presses 🔎 ตรวจและบันทึก, the OCR
  rule. **⚠️ Two dates, never swapped**: what the admin writes is the day the **warehouse issued**
  the GIN, while the system stores work under the day the **rep keyed** it (steps ① ② ③ are one
  day). Measured, they are **exactly one working day apart on all 36 numbers** — 32 at +1 day, and
  the 4 that look like +2 (101-104) were keyed Saturday 21 Nov with Sunday in between, which is the
  same `+1 day 392 / Saturday +2` distribution already measured. **So the owner's *"ลองเช็ควันที่ดู
  ดูเหมือนมันจะ +1 วันไป"* is not a bug — it is two different questions**, and what was missing was
  the label, which this box now prints for both. ⚠️ **Never subtract a day to get there**: holidays
  make the gap vary, so `spGinWorkOf` reads the number's own day **out of the picking file**
  (falling back to the previous month, for a GIN issued on the 1st), and a number the file does not
  cover is reported as **ยังหาไม่เจอ**, never given a guessed date. Prove all of it with §28 of
  **`node test/browser/spord.test.cjs`** (630 checks). ⚠️ Verified by reverting each of the seven
  guards: the order cut fails 4 checks, the GIN cut 2, `o.dist` 1, the `!got` exception 1, reading
  the day from the file 2, the duplicate cut 2, and `spAdmOk` 1. The §15 fixture had to move its
  "an order with only out-of-slip products" case into **its own GIN**, because the real file shows a
  ตัวกระจาย GIN never carries one — a fixture that disagrees with the measurement is the bug.
  **🎨 It also exposed a live colour fault**: `.btn-mini{color:var(--blue)}` comes later in the
  sheet than `.btn-go{color:#fff}` at the same specificity, so every `.btn-go.btn-mini` inside a
  colour zone rendered **blue text on the step's solid background** — including the ▸ button that
  was already there. Fixed on the class pair (`.btn-go.btn-mini` and `.sp-zone .btn-go.btn-mini`
  both set `color:#fff`), not at one call site; §28 asserts the contrast. Same lesson as the rep's
  💾 button in §24: **a solid "go" button must state its own text colour wherever it is used.**
  **🔑 …but purity alone FAILS on a slip holding everyday products — the lock is the admin's own
  GIN list** (`spGinSet`, `gLock`/`gOth`/`gNone` on `spBackDay`). The owner found it the same day on
  a live slip whose products are **คอมฟอร์ท 420มล (4 สูตร)** and **คนอร์โจ๊กซอง 45ก (2 สูตร)**: the
  band read **ตั้งต้น 14 ลัง · เซลล์คีย์ 120 ลัง · 379 ใบออเดอร์ · เกิน 106 ลัง**
  (*"จำนวนที่เซลล์คีย์มันเกินไปเป็น 100 ลังขนาดนี้ แสดงว่ามันจับกันไม่ถูกแล้วมันเกิดเยอะเกินไป"*).
  **Nothing was wrong with the arithmetic** — those are everyday sellers, a small shop buys only
  คนอร์ and nothing else, so its bill is **"pure" by the product rule** and counts. Purity separates
  promo-only SKUs (ซิตร้า/ลักส์ FO) and **cannot separate ordinary ones at all**. The only thing that
  can is the number he had already given: **the GIN the admin confirmed.** So when a day has its own
  saved GIN record, an order of that day counts only if its GIN is in **the slip's whole set**
  (`spGinSet` unions every day of the slip, because 20.1% of orders get their GIN a day late — a
  per-day set would cut correct work). Four rules: **the lock is per DAY, never per slip** — the
  admin checks one day at a time, and locking the whole slip off day 1 cut every later day to zero
  (the §15 fixture caught it); **an order with NO GIN yet is counted, not cut** — it was keyed, the
  warehouse simply has not picked it, and that gap **is** the "ขาดตกหล่นกี่ %" the page exists to
  show, so cutting it would pin that figure at zero for ever; everything cut is **counted and named**
  (`gOth`), and the band states, in words, how many days are locked and how many are still
  **(ประเมิน)** — an estimate presented as fact is what produced the 379; and **`spGinSet` must not
  memoise on `CSTOCK.gin`'s identity** — that object is never replaced, so a GIN the admin just
  saved would not take effect until a refresh (the test caught that too). ⚠️ A fixture must confirm
  **the day's whole GIN list**, not one number of six, or it is testing an incomplete entry.
  **📋 The paste box moved OFF the admin's screen into the owner's 🤖 ระบบวิเคราะห์ zone**
  (`.sp-auto` + `bdOwner()`), with **`spCutHtml`** beside it — the report he asked for:
  *"เอาช่องให้ใส่เลข GIN ทั้งเดือนออกไป เดี๋ยวแอดมินงง ผมแค่ส่งให้คุณเป็นข้อมูลให้คุณเอาไปวางย้อนหลัง
  ในส่วนของฝั่ง Manager คนเดียวที่เป็นระบบวิเคราะห์เอง … เผื่อผมจะดูรีพอร์ตว่ารายการที่ตัดออกไป
  และโฟลงานนี้ยังมีส่วนไหนที่ยังไม่ตรงกันอีกบ้าง"*. The report lists, per slip, every bucket the
  analysis dropped — เลข GIN อื่น · ยังไม่มีเลข GIN · ร้านซื้อของอื่นปนมา · คีย์ก่อนสร้างใบ ·
  ไฟล์ไม่บอกเวลา · เลข GIN นั้นถือสินค้าทั้งวัน — with examples, and says whether every day is
  locked. Admin, sup and rep see neither, checked inside both functions.
  **📊 …and beside it sits the answer to "ตรงกัน หรือดริฟเท่าไหร่" — a day-by-day table with NO
  BUTTON** (`spDrift`/`spDriftHtml`, owner 29 Nov 26 once the round's pattern was pinned down:
  *"โอเคงั้นคุณได้ pattern แล้วใช่ไหม ลองเติมย้อนหลังให้หน่อย ในส่วนของระบบวิเคราะห์ให้ที่ manager
  เห็นฝั่งเดียว ทำออกมาหน่อย **ไม่ต้องมีปุ่มอะไรนะ** คุณทำระบบให้พร้อมโชว์ข้อมูลหลังจากอัพไฟล์ไปเลย
  ว่าจำนวนมันตรงกัน หรือดริฟเท่าไหร่ อย่างไร"*). One row per day of the slip — **วันที่ · 🎯 ซุปตั้งเป้า
  · 📲 เซลล์คีย์ · 🚚 คลังจัด · ดริฟ · % ตรง** — plus a total row, read-only, owner-only inside the
  function, rendered whenever he opens the page (the 🔁 panel that needed a press is still unhooked,
  for the same reason). It reads **the very `spBal` the summary band and the calendar colours use**
  (`dayRows`/`skip`, carried out of `spBackScan`), never a second sweep, so **the table's totals
  equal the band's** — two counters on one screen must never disagree. Eight rules, each of them
  this file's own: drift is compared **per product code** and ขาด/เกิน stay **separate buckets,
  never netted off**; a day with no file is **รอไฟล์ with a dash, never 0%** — which is why
  `spBackScan` now keeps `S.skip`, or that day would vanish from the table entirely; **"no work" is
  not "waiting for a file"** — a day nobody targeted, keyed or checked and that the files hold no
  order for is collapsed into one counted line instead of a row of dashes (a Sunday is not a missing
  file); a % **over 100 is amber, never green**, because over is work to undo; quantities accumulate
  in pieces per code and split back once (`spSumTxt`); the total row lives in **`tbody`, not
  `tfoot`**, because `.sp-fold` only turns `tbody` into blocks and a `tfoot` row would break the
  phone fold; and the source of each day's คลังจัด figure is named — *จากผลตรวจ* on a day the admin
  checked, *จากเลข GIN (ประเมิน)* otherwise. ⚠️ **The total row is NOT the sum of the daily drift
  column** — it compares per code over the whole slip, so one code short on Tuesday and over on
  Thursday nets to "ตรง" while both days still show drift; the table says so in words rather than
  letting the two readings contradict each other. Prove it with §31 of
  **`node test/browser/spord.test.cjs`** (630 checks). ⚠️ Verified by reverting each of the six
  guards: the idle collapse fails 1 check, keeping `S.skip` 3, the per-code buckets 1, the amber
  over-100% 1, `bdOwner()` 1 and the `tbody` total row 1. ⚠️ A test reading a colour with
  `getComputedStyle` must read it **before** the next `renderSpord()`, or the node is detached and
  the value comes back empty (the `spOcrTa` lesson).
  **📋 The one question the whole group exists to answer now has its own screen —
  "ใครต้องคีย์เพิ่มอะไร", every slip of the month on one page** (`spNeed`/`spNeedHtml`/`spNeedTog`,
  owner 29 Nov 26 after reading a summary of the whole project: *"ผมงงงานนี้ไปหมดละ"*, then
  choosing *"หน้าสรุป วันนี้ใครต้องคีย์เพิ่มอะไร"*). It answers the sentence he wrote himself:
  *"ต้องคีย์เพิ่มตัวไหนบ้าง อีกกี่ลัง ชิ้น … **แค่นั้นเลย**"* — without opening a slip at a time.
  It sits on the month's slip list, above the cards, and is **read-only with no button**: one row
  per sales line across every slip of the month, tap the line to see the products.
  **"ต้องคีย์เพิ่ม" has two meanings and they are NEVER one column**, because they are different
  jobs fixed different ways: **📲 ยังไม่ได้คีย์ตามเป้า** = ซุป's target − what the rep keyed (not
  done yet) and **🚚 คีย์แล้ว คลังยังไม่จัด** = keyed − actually shipped, which the owner's own rule
  makes work the rep must redo (*"ถึงเซลล์คีย์แต่จัดได้ไม่ครบ ก็จะต้องไปคีย์ใหม่ในวันข้างหน้า"*).
  Six rules, each of them this file's own: it reads **one `spBackScan` per slip** — the same sweep
  the slip cards already pay for, so the figures can never disagree with the cards and the page
  costs nothing extra (measured in a real browser: **5 ms** to render two slips); the comparison is
  **per product code per day**, then summed, never month-total minus month-total; **a day with a
  target but no file is ⏳ รอไฟล์, never counted as "ยังไม่คีย์"** — otherwise an un-uploaded day
  becomes a fake work order for a whole line; a line with nothing outstanding is **named as 🟢
  ครบแล้ว**, not silently dropped; multi-product totals print ลัง + "+เศษ" (`spSumTxt`); and
  **expanding a line must not redraw the page** (`spNeedTog` flips a class, state on the non-synced
  `SP.need`) — it reuses `.sp-lnt`/`.sp-lng`/`.sp-lnd`, so it folds to cards on a phone for free.
  ⚠️ The slip label beside a product is **`spDateShort`, never `spSlipTitle`** — the latter carries
  its own item and case counts and reads as a second quantity inside a line that is already stating
  one. `spTrack` gained `shPcs`/`ovPcs` (purely additive) so a per-code list is available to it.
  Prove it with §32 of **`node test/browser/spord.test.cjs`** (630 checks). ⚠️ Verified by reverting
  each of the five guards: the รอไฟล์ rule fails 3 checks, merging the two columns 3, unhooking the
  panel 4, redrawing on expand 1 and dropping the ครบแล้ว line 1. ⚠️ A fixture must key the KA lines
  as **`2096_97`**, not `209697` — `spLineCode` returns the stored form, and a fixture using the raw
  PJP number silently matches no orders at all.
  **📦 …and the admin's own notebook gave the rule that works WITHOUT that list** (`spGinWide`/
  `spGinIsWide`/`SP_GIN_WIDE`, owner 29 Nov 26: *"ไฟล์นี้เป็นไฟล์ที่แอดมินของผมได้บันทึกเอาไว้ว่า
  เซลล์คีย์มาเท่าไหร่ และจัดขึ้น gin ไหน คุณลองแกะจากไฟล์นี้ก่อนแล้วเอาไปประกบกับออเดอร์และเลข gin
  ของจริง"*). That book (18–25 Nov, 28 blocks of วันที่ · สาย · GIN · สินค้า · ลัง) was matched
  line by line against the real picking file and agreed **28/28 on the GIN, 28/28 on the line and
  28/28 on the date** — where "the date" is *the latest order date inside that GIN*, which is
  `spGinDay`'s rule, arrived at independently by a person who never saw the code.
  🔑 **What it revealed is a far sharper discriminator than order purity: how many distinct product
  codes a GIN carries.** Measured over CT-line GINs with ≥10 orders (76 numbers): the 34 confirmed
  ตัวกระจาย GINs carry **1–8 codes** (median 5), every other one carries **44–159** (median 90).
  The band between **8 and 44 is empty**, so every threshold from 8 to 30 gives the identical
  answer — 34/34 kept, one extra (a round GIN the admin did not list). `SP_GIN_WIDE` = **20**,
  mid-gap. This is exactly what purity could not do: a shop buying only คนอร์ makes a "pure" order,
  but the GIN holding it carries 100+ codes, so it is plainly not the round.
  Four rules: it runs **only on a day the admin has NOT already locked** — his saved list always
  wins; an order with **no GIN yet is never cut** (keyed, not yet picked — that gap is the
  "ขาดตกหล่นกี่ %" the page exists to show); it applies to **🎯 ตัวกระจาย slips alone** (`o.dist`);
  and everything cut is **counted and named** (`wide`/`wideList`) on the GIN panel and in the
  owner's report. Three more facts from the same comparison, each correcting something this file
  used to say: **one GIN is not one line** (3 of 26 carry two — 51 = 14+15, 55 = 12+13,
  122 = 12+13); **consecutive numbering is corroboration, not a rule** (5 of 7 days run
  consecutively, 18 and 24 Nov do not); and **the owner's own pasted list is dated +1 working
  day** from the book — 32 at +1 and the 4 that look like +2 (101–104) were keyed Saturday with
  Sunday in between, which is the `spGinWorkOf` labelling already shipped. Prove it with §30 of
  **`node test/browser/spord.test.cjs`** (630 checks), whose fixture is the same slip as §29 with
  the ordinary GIN given a realistic 31-code spread: 48 orders → 8, 40 named, nothing posted.
  ⚠️ Verified by reverting the cut (4 checks fail). ⚠️ A fixture must not let two generated order
  numbers collide — the first version silently merged 21 of them and the count read 19, not 40.
  **📅 And the rep's card must PROVE which day its numbers belong to** (`dSame`/`dOther`/`dUnk` on
  `spNoSum`). CT17's 19 พ.ย. card showed *28 เลขที่ใส่ · 28 เจอในระบบ* saved on 27 พ.ย., with no
  warning at all — because the 📅 alert only fired on an order whose date was **known and
  different**, so an order of unknown date was **silent**, which is this file's own
  *ไม่รู้ ≠ ใช่* rule broken. The card now always shows three chips — **ของ <วัน> · ของวันอื่น ·
  ยังไม่รู้วัน** — so *"ของ 19 พ.ย. = 0"* is visible at a glance, and when **no** number belongs to
  the open day it says so in a red box and points at the manager's 🗑 clear. Prove all of it with
  §29 of **`node test/browser/spord.test.cjs`** (630 checks), whose fixture is his case — 6 real
  round orders in GIN 201 beside **40 ordinary bills of one everyday SKU in GIN 300** — and which
  asserts 48 ใบ unlocked → 8 locked, 40 named as another GIN, the 2 un-picked ones kept, and the
  band's wording for both states. ⚠️ Verified by reverting each guard: the GIN cut fails 5 checks,
  the per-day lock 13, keeping the no-GIN orders 6, dropping the memo 8, the zone move 1, the
  report's gate 1, the date chips 1 and the red box 1.
  **⏰ …and the same kind of rule governs the OTHER end: an order keyed BEFORE the admin created
  the slip is not this slip's** (`spSlipMade`/`spPreWork`/`SP_AT_MIN`, `cut` on `spBackDay`, owner
  29 Nov 26: *"พอเลือกออเดอร์วันที่ 27 แต่แอดมินเพิ่งสร้างไปเย็นวันนี้ ตัวระบบกลับไปอ่านออเดอร์ที่เซลล์
  คีย์เข้ามาเมื่อรอบเช้า เมื่อเป็นตัวสินค้าซ้ำกัน มันเลยคิดว่าเป็นออเดอร์เดียวกัน ตอนนี้จะต้องยึดจากเวลา
  ที่แอดมินเข้ามาสร้างออเดอร์พิเศษ เพราะหลังจากสร้างออเดอร์นี้ ซุปจะเข้าไปตั้งเป้า แล้วเซลล์จึงจะคีย์กัน
  เข้ามารายวันได้ … น่าจะมีทับซ้อนกันค่อนข้างเยอะแน่"*). The flow he set — **สร้างใบ → ซุปตั้งเป้า →
  เซลล์คีย์** — makes this a physical constraint exactly like "a GIN is issued after its orders",
  not a guess. The anchor is the slip's own `at` (ms), written once by `cstSlipSave`.
  Measured on his real `Transaction_Inquiry_26112026` (2,107 orders, 15–26 Nov) before anything was
  written: **the `เวลาสั่งซื้อ` column is present on 2,107/2,107 orders — 100%** (stored as `tm`
  "HH:MM" by `parseTxn`; the picking file has no time column at all), and the keying time spreads
  across the whole day — **08:00–16:00 holds 1,992 of them (94.5%)** with a tail to 22:00. So a slip
  created in the evening swallows nearly the whole day if time is ignored, which is precisely the
  "ทับซ้อนกันค่อนข้างเยอะ" he predicted. Three ways, no guessing: a day **after** the creation day is
  the slip's; a day **before** it, or the same day at an **earlier** time, is **cut and named on
  screen**; and the same day with **no `tm`** goes in the ไม่แน่ใจ pile and is **never auto-filled**
  (ไม่รู้ ≠ ใช่). Four rules: a number **already in the box** is never cut and still counts — this
  filter decides only what the system **offers**, never what a person has already saved; the GIN side
  gets it for free, because an order cut before its `gin` is collected cannot contribute its number
  (`spAutoGinHtml` says so rather than rendering a silent gap); a slip with **no usable `at`** is not
  filtered at all; and neither is one carrying work saved **before** its own `at` (`spPreWork` —
  `cstImport` stamps the four October seed slips with the *import* time, so `at` is not the moment
  that work began). Prove it with §20 of **`node test/browser/spord.test.cjs`** (630 checks), whose
  fixture is his case exactly — slip created 17:40, an order keyed 09:15 and one 18:20 — and which
  asserts the morning one is cut, the evening one kept, the no-time one parked, the already-saved
  one untouched, that the cut is stated with the time on all three screens, and that the sweep
  mutates nothing. ⚠️ Verified by reverting each guard: the time cut fails 7 checks, `spPreWork` 1.
  **🔀 กรอกเอง is the working page; ระบบวิเคราะห์ is the owner's alone** (`SP_ZONES`/`spZoneOk`/
  `spZone`/`spZoneCls`/`spSetZone`/`spZoneChips`). First built as three chips on 29 Nov 26
  (*"ช่วยปรับแยกโซน ที่ระบบอ่านเอง และโซนที่เราให้เซลล์กรอกเอง … ตอนนี้มันเหมือนข้อมูลทับซ้อนกัน
  ในหน้าเวปมากไป"*), then corrected the same day after he used it: *"เพื่อไม่ให้คนทำงานเข้ามางง
  ในวันนี้ ปรับให้ฝั่งแอดมิน ซุป เซลล์ เป็นระบบกรอกเองแบบเดิมที่เราทำกันมา … ส่วนหน้าที่ระบบวิเคราะห์เอง
  เอาไว้ให้ manager ดูได้เท่านั้นก่อน แล้วแบ่งให้แยกส่วนกันไปเลย … **ไม่ต้องโชว์แบบแสดงผลทั้งหมด
  มันงงมาก**"*. Three things that sentence ordered: **the "ทั้งหมด" mode is gone** — two modes that
  really are separate, not three that overlap; **everyone starts on ✍️ กรอกเอง**, the working page
  as it was before the analysis existed; and **the chips render only for `bdOwner()`** — admin, sup
  and rep do not see even the button. `🤖` hides `.sp-man` and `.sp-save`, `✍️` hides `.sp-auto`
  and `.sp-bal`. Four rules: it is **presentation only** — no figure, permission or write path
  changes, `CSTOCK` is byte-identical across every switch and nothing is posted (the suite asserts
  both), and **nothing was deleted** when he could not see the 27 Nov work, it was CSS-hidden;
  the choice is a **device preference** (`localStorage bdspzone`, try/catch, never synced — the
  `bdspno:`/`bdcst:` pattern); 🤖 mode says in words that saving means switching back, because
  hiding the save button without saying so reads as a broken page; and **a block that can be
  hidden must never carry `display` in its own tag** — the GIN row was `style="display:flex"`,
  which beats the class, so it would not hide (the test caught it); it is `.sp-ginrow` now.
  ⚠️ `bdOwner` is right **here** for the same reason it is right on 📊 รายงาน — this is the owner's
  own analysis, not the admins' routine work. Read the 🧑 rule before using it anywhere else.
  **👤 "ใครสร้างใบนี้" must be on screen, and must never be confused with ผู้รับผิดชอบ**
  (`spSlipCard`, `spDayBandHtml`). The owner asked on 29 Nov 26, of two slips on his own screen,
  *"ช่วยตรวจสอบออเดอร์พิเศษพวกนี้หน่อย สร้างโดยคน หรือระบบ ai เขียนออกมา"* — a fair question,
  because the card read `สร้าง 27 พ.ย. 2569 · 👤 Supervisor` and that reads as "created by
  Supervisor". **It was not the creator**: that 👤 is the slip's `own` field, the ผู้รับผิดชอบ
  dropdown, whose default in the create form is the constant **`CST_SUP = "Supervisor"`** — so it
  says only that whoever made the slip left that dropdown alone. The real creator (`by` + `byName`
  + `at`) has been stored by `cstSlipSave` all along and simply never reached the screen. The card
  now reads `สร้าง <date> โดย <byName> · รับผิดชอบ <own>` and the slip band adds `· โดย <byName>`;
  a slip with no `byName` shows no "โดย" rather than guessing. ⚠️ **Only two things in the whole
  app write `CSTOCK.slips[…]`** — `cstSlipSave` (the form, gated `cstMgr()`) and `cstImport` (the
  four hard-coded **October 2026** seed slips) — so a slip of any other date is always a person's,
  and that is the answer to give him, with the evidence, rather than a reassurance.
  **📦 A date alone does not say which special order this is** (`spSlipSum`/`SP_SUMN`, `.sp-2d-p`,
  owner 29 Nov 26: *"หน้ารายละเอียดออเดอร์ ขึ้นโชว์สินค้าและจำนวนของมาหน่อย ให้มันรู้ว่าเป็น
  ออเดอร์พิเศษรายการไหน ขึ้นแค่วันที่มันงง เพราะวันนึงมีหลายออเดอร์ **แต่อย่าทำให้รกตานะ แค่นี้ก็
  รกตามากพอแล้ว**"*). The 📦 ใบออเดอร์ box of `spDayBandHtml` gains **one** grey line of
  product + quantity. The second half of his sentence is as much an instruction as the first: it is
  a single line, `white-space:nowrap` with an ellipsis, names cut at 18 characters, capped at
  `SP_SUMN` (3) products with the rest as **+N รายการ** — never a table and never two lines. It
  reads `spSlipCodes`, the same function the month list's cards use, so the two can never disagree.
  ⚠️ `spCsTxt` returns HTML (`<small>`), so escape the product NAME only — `anaEsc` over the whole
  string prints the tags on screen (the same trap as `alQtyTxt`'s `sub`).
  **📦 Three units in the dcode file, and the maths was already right** (`alQtyTxt`, same message:
  *"จริง ๆ มันมีสามหน่วยในไฟล์ dcode นะ คือ ลัง แพ็ค ชิ้น ลองตรวจเงื่อนไขจาก master file แล้วทำความ
  เข้าใจมันดู … ให้ขึ้นแบบไม่งง โดยแสดงแค่ ลัง ชิ้น เหมือนเดิม"*). Measured against his
  `Product_Master_26112026.xlsx` and the real 10,428-row picking file before anything was touched:
  **5,369 rows use แพ็ค and `alShrink` resolves the pack factor on all 5,369 (100%)**; the file's
  Pack Size agrees with the master on **all 526 codes**; and **25 rows carry a ชิ้น figure at or
  above one case** (PC 24 on a 12-pack ⇒ 2 whole cases), which is exactly the *"2 ลัง / 24 ชิ้น"*
  he read as one quantity. **No figure was wrong — the cell printed two units stacked**: the
  converted ลัง/ชิ้น on top and the file's raw `2 ลัง + 24 ชิ้น` (แพ็ค included) in grey beneath.
  So `alQtyTxt` keeps `raw` for the callers that genuinely want it (Excel/PDF) but no longer puts
  it in `sub`, and the quantity cell prints **ลัง/ชิ้น only**. Two things stay: the
  **ไม่รู้ขนาดแพ็ค** warning, because a row that cannot be converted is not known and must never be
  guessed at 1; and the **ลังละ N ชิ้น · แพ็คละ M** note on the product cell, which is how a reader
  checks the conversion themselves. ⚠️ `sub` is plain text — a `<span>` in it is printed literally
  by `anaEsc`.
  **🏭 Why this page exists at all — the owner explained it himself on 29 Nov 26**, and it is the
  reasoning behind every rule above: *"ตั้งแต่เริ่ม dcode การคีย์ตัวกระจายของเซลล์ทำยากขึ้น เพราะ
  เมื่อก่อนแอดมินปรับจำนวนเองได้ แต่ตอนนี้แอดมินปรับไม่ได้แล้ว จึงต้องสร้างระบบนี้คอยตามแทรค
  ออเดอร์พิเศษ ให้เซลล์คีย์จำนวนออกมาตรงตามจำนวนที่ออเดอร์นั้น ๆ กำหนด … ระบบนี้จะทำให้เราตามแทรคได้
  ว่าต้องคีย์เพิ่มตัวไหนบ้าง อีกกี่ลัง ชิ้น เพื่อให้มันออกไปจากระบบครบจำนวนที่เราต้องการ แค่นั้นเลย"*.
  The relay, in his words: **ซุป sets each line's quantity → the line sells → the rep keys the
  order → the admin uploads the picking-number file → the warehouse picks what is actually there
  and ready to ship.** And the rule that decides everything: *"บางคลังของในคลังไม่พอ หรือมีเสียหาย
  หน้างาน หรือยกเลิกออเดอร์ จึงจัดได้ไม่ครบ โดยการที่นับเป็นออเดอร์จะนับตอนที่คลังจัดของออกไปได้
  เท่านั้น ถึงเซลล์คีย์แต่จัดได้ไม่ครบ ก็จะต้องไปคีย์ใหม่ในวันข้างหน้าให้ครบจำนวน"* —
  **an order counts only when the warehouse actually ships it.** Keyed-but-not-picked is not done;
  it is work the rep must key again on a later day. That is exactly why the one criterion below is
  คลังจัด vs เซลล์คีย์ and never ตั้งต้นในใบ, why ขาด and เกิน are never netted off, and why a
  short round is a red day the rep has to come back to rather than a rounding difference.
  **📋 ① แอดมินสั่ง — the December design: ONE slip per promotion per month, and the admin's order
  is the target** (`CSTOCK.ask`/`spAskRecs`/`spAskSum`/`spSupSum`/`spAskHtml`, owner 1 Dec 26 after
  closing November: *"ผมขอปรับในส่วนที่แอดมินต้องสร้างออเดอร์จากรายวัน ให้เป็นรายการสินค้าโปรโมชั่น
  ตัวกระจายนั้น ๆ แล้วกำหนดว่ามีคำสั่งให้เซลล์คีย์ตัวนี้ ณ วันนั้นกี่ลัง แล้วถ้ามีคำสั่งเพิ่มก็ให้ทำจาก
  ใบเดิมได้เลย แล้วให้ประวัติการสั่งให้คีย์เพิ่ม หรือการบันทึกว่าสินค้าได้ถูกส่งออกไปไหน (รูปแบบเดิม
  จากสต็อคกลาง) ทำจากใบเดียวของเดือนได้เลย เพื่อติดตามแท็กโปรโมชั่นของตัวนั้น ๆ ไม่ต้องทำเป็นรายวัน
  แบบเดิมมันงง"*, and in the same message *"ส่วนฝั่งของซุปและเซลล์ สามารถทำเป็นรายวันเหมือนเดิมได้"*).
  So **the admin stops opening a slip a day**: one 🎯 ตัวกระจาย slip is one month's promotion, and
  what used to be a new slip is now a dated **คำสั่งให้คีย์** inside it.
  **`CSTOCK.ask["sid|id"] = {d, it:{code:{cs,pc}}, nt, del, by, byName, at, cat}`** — one record per
  instruction, written through **`api/spord.js` `act:"ask"` (manager only)**, merged `newestByAt`
  per key in `api/save.js` with the slip-delete sweep. Four rules, each one this file's own:
  **"สั่งเพิ่ม" is a NEW id, so orders only ever append** — overwriting would destroy the history he
  asked for by name (reverting that fails 9 checks); **cancelling writes `del:1`, never a key
  delete**, or a tab open since morning unions the cancelled order straight back; the record is a
  **keyed map, not a field on the slip**, so two admins ordering in the same minute cannot clobber
  each other (the `mergeExOne`/`mergeSubOne` lesson); and **the form is the admin's alone**,
  checked inside `spAskSave`/`spAskDel`, never by hiding a button — a rep still reads the summary
  and the history.
  **🔢 The id must sort in the order the orders were given** (`SP_ASKSEQ`, fixed 3 Dec 26). It was
  `"a" + Date.now().toString(36) + 4 random chars`, so two orders saved in the same millisecond tie
  on `cat` and `spAskRecs`'s last tie-break — the id string — is then decided by the random tail:
  **measured over 20,000 pairs, the history reads back in the wrong order 49.3% of the time**, a
  coin flip. That is why `spask` looked like a flake, passing one run and failing the next with the
  same 4 checks; it was a real unstable comparator, not a bad test. A **3-character base36 counter
  per page load** now sits **before** the random tail, so the string sorts by time, then by the
  order the admin pressed 💾. Three rules: the **4 random characters stay** (they are what stops
  two tabs minting the same id in one millisecond — the counter restarts at 0 on every page load,
  so it cannot do that job); **nothing parses this id** — `api/spord.js` only checks
  `/^[A-Za-z0-9_-]{1,40}$/` and the state uses it as a map key, so a longer id needs no migration
  and **every id already stored still reads and sorts exactly as before**; and the counter is a
  plain page-local `let`, never synced and never stored. ⚠️ Verified by reverting it: **4 checks
  fail in 3 of 4 runs** — so a single green run proves nothing here, run it several times.
  **The target of a 🎯 slip is now the sum of its orders, not ตั้งต้นในใบ.** That is the same
  correction `spRptHtml` already carries: the bill-cut quantity is one starting figure while the
  work spans days and lines, which is how the owner's own screen read **836%** and **2314%**.
  ⚠️ **A slip with no order at all reads exactly as it did before** (`nAsk === 0` ⇒ every existing
  figure untouched and the page says it is still comparing against the bill-cut quantity), so
  **nothing was migrated and no November number moved** — the test asserts that explicitly.
  **The page answers his question in one band: 📋 แอดมินสั่ง → ✍️ ซุปตั้งเป้า → 📲 เซลล์คีย์ →
  🚚 คลังจัด → 🔴 ยังต้องให้เซลล์คีย์อีก**, in ลัง/ชิ้น, plus one row per product. `spSupSum` is
  simply `spKeySum(sid)` with no date — the supervisor's daily targets summed over every day and
  every line, so **ซุป and เซลล์ keep working exactly as before, per day**, which is what he asked.
  Four measured rules: quantities accumulate **in pieces per code with that code's own case size**
  and split back once (`spSumTxt`); **ขาด and เกิน are separate buckets and are never netted off
  across codes** (short on one สูตร and over on another is not "ตรง"); a code the reps keyed that
  the admin never ordered is a **third pile** (`extraA`, "ตรวจว่าเป็นของใบนี้จริงไหม"), not "เกิน";
  and a code whose **case size is unknown is named on screen and its cases are never converted at a
  guessed 1** (ไม่รู้ ≠ หนึ่ง — reverting that fails 5 checks).
  **📦 ส่งออกไปไหน sits on the same one slip** — `spAskOutHtml` calls the very
  `cstListHtml`/`cstSelBarHtml` 🧊 สต็อคกลาง uses, so the two pages can never show different
  figures, and the admin records dispatch for the whole month in one place instead of per day.
  Prove it with **`node test/browser/spask.test.cjs`** (49 checks, self-contained with made-up
  codes, read-only assertions and a 390px pass) plus the `CSTOCK.ask` cases in `merge-safety` (361).
  ⚠️ Three sibling suites count the slip's tabs and moved with this step: `spord.test.cjs`'s tab
  order (now 5 steps) and its per-role tab list. ⚠️ A test fixture that snapshots `CSTOCK` must
  include `ask:{}`, because `cstOk()` builds it with the rest of the permanent shape — a fixture
  without it reads the first `cstOk()` as a data change (`promolink.test.cjs` caught exactly that).
  **🎨 …and ONE criterion colours everything: เซลล์คีย์ must equal คลังจัด, per product code,
  down to the piece** (`SP_BST`/`spBalSt`/`spDayStat`/`spSlipStat`/`spStPill`, owner 27 Nov 26 off
  the live screen: *"ถ้าจำนวนมันเกิน ให้แจ้งว่าเกิน ต้องหักลบออก แต่ถ้ามันขาดให้ขึ้นสีแดงว่าขาด
  ถ้าครบสีเขียว ศูนย์ผมต้องการจำนวนเป๊ะ ๆ 100% เซลล์คีย์มาตรงกับสินค้าที่คลังจัดทุกรายการจนถึงหน่วย
  ชิ้น รวมถึงสีในปฏิทิน และในรายงานจำนวนออเดอร์ที่ออกไป ในแต่ละออเดอร์พิเศษหมวดใหญ่ด้วย … และขึ้น
  หน้าสรุปรายงานให้กับ manager ด้วย ว่าออเดอร์ชุดนี้ต้องคีย์รายการไหนเพิ่ม จำนวนกี่ลัง หรือขาดกี่ลัง"*).
  **The bug he was looking at**: the เหลือ column printed **ครบ in green** on a row that was only
  **86.3%** — because it measured against **ตั้งต้นในใบ** (3 ลัง) while the row's real gap was
  เซลล์คีย์ 22 ลัง 7 ชิ้น vs คลังจัด 19 ลัง 6 ชิ้น. Two different questions sharing one colour; the
  `= 829.2% ของใบ` card had the same cause. So **`d = คลังจัด − เซลล์คีย์` (pieces, per code) is the
  only thing that colours a row**: `d<0` → 🔴 **ขาด N ลัง M ชิ้น**, `d>0` → 🟠 **เกิน N ลัง M ชิ้น
  (หักออก)**, `d===0` → 🟢 **ครบ**. ตั้งต้นในใบ stays as a column and gets its own小 note
  (*ต้องคีย์อีก …* / *คีย์เกิน …*), but it **must never decide ครบ** again.
  **🚚 "คลังจัด" has two sources and the rule is one line**: a day the admin has **checked and
  saved** uses that check's **Allocated** figures (`CSTOCK.gin[].rows` `xc/xs/xp` + `yc/ys/yp`
  through `spPcs`/`alShrink`), which is the warehouse's own count and the **only** source that can
  exceed what the rep keyed — so it is where 🟠 เกิน comes from (measured on the real 10,428-row
  file: Allocated differs from Order on 603 sale and 37 free rows); a day **not yet checked** uses
  "orders that already carry a GIN", which is a subset of what was keyed and can therefore only
  produce ขาด. The band **says how many days are which** and the two are **never added**.
  The same status then colours **the day calendar** (`spCalHtml` paints `st-ok`/`st-short`/
  `st-over` and legends them), **the slip card in the month list** (left border + pill, replacing
  the cases-sent percentage when a status is known) and the band's **per-line chips** — one
  criterion, no screen can contradict another. A day with no file is **not coloured at all**, never
  green. And **📋 ต้องทำอะไรต่อ** is the manager summary he asked for: 🔴 what is short and by how
  much, 🟠 what is over and must be subtracted, 📲 what still needs keying to reach ตั้งต้น — each
  per product with its quantity, and a green "ครบทุกรายการ" line when there is nothing to do.
  ⚠️ ขาด and เกิน stay **separate buckets, never netted off across codes**, so a slip with one code
  short and another over reads **ขาด**, not "ตรง". Prove it with §16 of
  **`node test/browser/spord.test.cjs`** (630 checks), which builds all three states in one slip —
  FO01 keyed 8 ลัง / picked 9 ⇒ เกิน 1 ลัง, FO02 keyed 3 / picked 1 ⇒ ขาด 2 ลัง — and asserts the
  slip reads ขาด, that the calendar day and the slip card carry the same status, that the manager
  list names both products, and that no `\d+\.\d+ ลัง` survives.
  **📦 ครบไหม ทีละสินค้า — the same criterion as a table, with เกิน% / ขาด%** (`spRptProdHtml`,
  owner 29 Nov 26: *"ผมต้องการข้อมูลสินค้ารวมทั้งหมดว่ารวมครบไหมในแต่ละสินค้าในออเดอร์นั้น ๆ
  เกินมากี่ % ขาดไปกี่ %"*). It sits on **📊 รายงาน**, is read-only, and every figure comes from
  the one `spBal`, so it cannot disagree with the calendar or the slip card: per product —
  ตั้งต้นในใบ · 📲 เซลล์คีย์ · 🚚 คลังจัด · **ขาดไป %** · **เกินมา %** · ผล. Four rules: the **base
  of the % is เซลล์คีย์, not ตั้งต้นในใบ**, because the criterion that colours every screen is
  keyed-vs-picked; a line with **เซลล์คีย์ 0 shows a dash, never 0%** (not-known is not zero);
  ขาด and เกิน keep their separate buckets; and ตั้งต้นในใบ stays a column with its own small note
  (*ต้องคีย์อีก …* / *คีย์เกินตั้งต้น …*) and **never decides the row's colour**.
  **Three defects on that page went with it.** ① **เซลล์คีย์แล้ว read 0 ลัง · 0%** beside
  ส่งออกแล้ว 100% — `spRptRows` totalled only the quantities reps *typed*, which since 27 Nov 26
  they do not; it now reads the day through **`spTrack`**, the very function the tracking table
  uses. ② **ส่งออกแล้ว 558 ลัง over ตัดบิลไว้ 390 ลัง printed "100% ของที่ตัดบิล"**; it now says
  **เกินที่ตัดบิลไว้ N ลัง** — clamping a figure to 100% reads as "exactly right". ③ Its totals
  summed the per-day splits, so the leftovers piled across days (see the 🔢 rule above).
  **🧮 …and on a 🎯 ตัวกระจาย slip, ตัดบิลไว้ must never be a denominator** (`spRptHtml`'s `isD`
  branch, owner 29 Nov 26 off his own screen: **ตัดบิลไว้ 14 ลัง · เซลล์คีย์แล้ว 120 ลัง = 836%
  ของที่ตัดบิล · ส่งออกแล้ว 113 ลัง = เกินที่ตัดบิลไว้ 99 ลัง · ยังค้างรอส่ง 0 ลัง**, with
  *"ทำไมระบบคำนวณให้คีย์เกินไปเยอะขนาดนั้น น่าจะมีการจับระบบผิดพลาดนะ"*). A slip of the same shape
  was built and measured before anything was changed — bill-cut 14 cases on one day, 9 lines keying
  the same products over 3 days — and it reproduced his screen exactly: **เซลล์คีย์ 324 ลัง =
  2314% ของที่ตัดบิล**, while the real criterion (เซลล์คีย์ vs คลังจัด) read **100% · ครบ** on the
  very same slip. **No figure was wrong; the denominator was.** ตัดบิลไว้ is a single starting
  quantity while the work spans days and lines, so dividing one by the other means nothing — which
  is this file's own rule at `spBalSt`: **ตั้งต้นในใบ must never decide ครบ**. For a D slip the
  cards now read ตัดบิลไว้ (ยอดตั้งต้น, no %) · เซลล์คีย์แล้ว (no %) · **🚚 คลังจัดแล้ว with
  "N% ของที่เซลล์คีย์"** · **ขาด / เกิน / ตรงกัน**. Three rules: a 🧾/🚚 **A/B slip keeps the
  cut-based %**, because there the lots are the whole truth and "เกินที่ตัดบิลไว้" is still the
  right warning; **the figure and its % must come from one source** — card 3 reads `spBal`, the
  same function that colours every screen, because `spAllOut` counts only days the admin has
  checked and the pair rendered as a self-contradicting **"0 ลัง · 100%"**; and nothing keyed or
  nothing checked is **⏳ ยังไม่รู้**, never 🟢 ครบ (the "ไม่รู้ ≠ ศูนย์" rule — `spBal` already
  reports it as `st:"wait"`).
  **📱 …and on a phone that report has to be STRAIGHT** (`.sp-fold` on the daily table,
  `.panel.sp-sub`, owner 29 Nov 26: *"ตอนนี้ report ในมือถือ grid มันเบี้ยวไม่ค่อยตรง ช่วยปรับให้มัน
  ตรงดูอ่านง่าย ไม่ลายตาหน่อย ตอนนี้แบบตัวอักษร หน่วยอะไร สลับมั่วไปหมดเลย"*). Measured at 390px
  before anything was changed, and it was **two separate defects**:
  ① the daily table is **8 columns, 620px wide inside a 320px box** — it scrolled 302px sideways, so
  `฿5,100` was cut to **`฿5,1…`** and the last four columns (ยอดขายทั้งวัน · หักแล้วเหลือ · คิดเป็น %)
  were off screen entirely; on a Windows mouse that is unreachable, not merely awkward (the owner's
  own 🖱 rule). It now folds to **one card per day** with `data-l` labels, like every other table in
  this group. ⚠️ `.sp-fold` puts the label on `float:left` and the cell on `display:block;
  text-align:right` **on purpose** — a flex `<td>` turns `"16 <small>ลัง</small>"` into two flex
  items and `space-between` pulls the number and its unit to opposite edges, which is literally
  "หน่วยสลับมั่ว". Never convert `.sp-fold` to flex.
  ② **`.panel` nested inside `.panel`** ate the side padding twice: the cards above sat at x=21
  w=320 while 📦 ครบไหม ทีละสินค้า sat at x=42 **w=278** — two rows starting at different left
  edges, which is the "grid เบี้ยว" itself. The inner panel now carries **`sp-sub`**, which at
  ≤720px drops its horizontal padding and border and becomes a section of the same card; 🔎 แอดมินตรวจ's
  📦 สรุปรายสินค้า had the identical defect and got the same class. On a desktop both are unchanged.
  A third tidy-up came with it: in `.sp-pfold` the figure and the small note under it are now one
  right-aligned column, so `66.7%` and `8 ลัง` stack instead of running together.
  Prove it with §21 of **`node test/browser/spord.test.cjs`** (630 checks), which asserts at 390px
  that the daily table does not scroll sideways, that every cell is labelled and `฿5,100` is whole,
  and that **every card row and table on both pages starts at the same x**; and at 1280px that it is
  still a real 8-column table. ⚠️ Reverting either fix fails a check. The สต็อคกลาง clearing tables
  (`.cst-rt`) on ④ คลังจัดส่ง deliberately keep their native scrollbar — that is the documented
  `.tblwrap` exception, not an oversight.
  **📋 สรุปรายสาย — one row per line, tap to open its products** (`spAdmTog`, `.sp-lnt`/`.sp-lng`,
  owner 29 Nov 26: *"ช่วยปรับตารางรีพอตรายสายตรงนี้ ให้มันขึ้นเป็นสรุปยอด แล้วกดแยกตามรายสินค้าของ
  รายสายได้อีกที ตอนนี้มันรกตามากๆ … ขมวดให้มันลดลงมาหน่อย จับหมวดหมู่มันให้ได้"*). The detail table
  on 🔎 แอดมินตรวจ was flat (line × product) — 25 rows on his screen — so it is now one row per
  สาย with that line's totals and a count of what disagrees, and the products open underneath.
  Four rules: quantities per line are summed **in pieces per code and split back once**
  (`spMapSplit`, the rule everywhere); **opening must not redraw the page** — `spAdmTog` only flips
  a class, because `renderSpord` would send the frozen table box back to the top (the
  `spRenderKeep` lesson), and the open set lives on the non-synced `SP.adm`; **nothing was removed**
  — all four bands (ไม่ตรง / เซลล์ไม่ได้คีย์ / คลังไม่ได้จัด / ตรง) survive as counted pills on the
  line row and as dividers inside; and at ≤720px **both levels fold to cards** — measured at 390px
  the 5-column table pushed ผล off the right edge, so คลังจัด·ขาย and คลังจัด·แถม became one
  column with free goods as a sub-line, and `.sp-lnd` needs its own `display:block` override in the
  media query or an opened line is as wide as the old table again.
  **🛟 And a line with no target must never read "เกิน"** (`spTrkGap`): `spPcsDiff` against an
  empty target makes every code "over", so his screen showed เป้า **–** and ผล *ยังไม่ได้ตั้งเป้า*
  beside a green **เกิน 4 ลัง**. With no target the cell is a dash. Prove all of it with §17 of
  **`node test/browser/spord.test.cjs`** (630 checks), which also measures the new table at
  **390px and 1280px**. ⚠️ Verified by reverting each of the seven guards and watching the suite
  fail — a test that passes on the broken code proves nothing here.
  **🔐 A second code guards the whole page** (owner, 26 Nov 26: *"ให้ใส่รหัสอีกหนึ่งชั้นเพื่อเข้าชั้นนี้"*).
  `renderSpord` returns the PIN screen and **draws nothing of the page** until `spPinOk()`. Two
  rules. **The repo is public, so the digits are never written into any file** — only the SHA-256
  (`SP_PINH`), checked with `crypto.subtle`, which is why `spord.test.cjs` now loads over a real
  `https://` origin like the cstock suite (no secure context, no `crypto.subtle`, no localStorage).
  And it is **a wrong-page guard, not a security boundary**: the check runs in the browser, so what
  actually protects the data is the unchanged server-side role table in `api/spord.js` — never move
  a permission from there to this gate. The unlock is remembered per **device and per logged-in
  user** (`bdsp:<uid>`, `SP_OPEN` holds the uid, not a flag), so handing the phone to someone who
  logs in as themselves asks again; 🔒 ล็อก in the page header forgets it. Not part of the synced
  state, every access in try/catch.
**📦 ออเดอร์พิเศษ (`spord`) is its own top-level group**, not a tab under สต็อก — the owner moved it
  out on 18 Nov 26 (*"โยกหมวดออเดอร์พิเศษแยกออกมาจากสต็อค ให้เป็นหมวดใหญ่"*) and it is on the admin
  site too (`ADMIN_SITE_GROUPS`). It carries the owner's Nov-26 order: special orders run
  through **6 steps and 4 teams** — 1 admin opens the big order, 2 the rep types **only the order
  code**, 3 admin checks the picking list (tick + note), 4 ทีมคลัง picks (tick), 5 ทีมสายส่ง
  delivers (tick), 6 admin closes it (where it went / how much is left). It is a **new page beside
  the existing สต็อคกลาง, not a rewrite of it**: same `CSTOCK.slips`/`lots`, plus one new keyed map
  `CSTOCK.sub["sid|ORDERNO"]` (with `CSTOCK.subdel` tombstones) and a `g:"A"|"B"` flag on the slip
  for the two groups the owner named (ตัดบิลแล้วยังไม่ส่ง / ส่งแล้วยังไม่ตัดบิล; an old slip with no
  flag reads as A). **The group is picked in the create form itself** (`cstGrpHtml`/`cstSetGrp`/
  `cstFormGrp`, owner 18 Nov 26) — it used to be settable only from the slip header after saving.
  It is a field on the slip, not a new section, so it merges with the whole record; `cstSlipEdit`
  must read it back or re-saving a group-B slip silently drops it to A. `.pl-today.on` had no style
  at all, so the header's own group toggle never showed which half was selected — the rule now
  paints it, and the step-tick buttons with it.
  **Reduced to 2 steps on 25 Nov 26** (*"ขอปรับใหม่ให้เริ่มจากง่าย ๆ ก่อน เป็นแค่ฝั่งเซลล์และ
  ฝั่งแอดมินทำงานร่วมกัน 2 ขั้นตอนก็พอ"*). The 6-step machinery is **retired, not deleted**: the
  old order-number list still renders behind the third chip 🧾 เลขออเดอร์ (ของเดิม), and
  `CSTOCK.sub`/`subdel` keep merging. The slip page is now ① ✍️ ฝั่งเซลล์ ② 🔎 ฝั่งแอดมิน, both
  keyed by a **day picker**, with product **names shown, not bare codes** (`spSlipCodes`) because
  the owner said *"ตอนนี้มันขึ้นแค่รหัสมันตามดูยาก"*.
  **① The supervisor types what the reps keyed each day** (`spKeyHtml`/`spKeyLineSave`), laid out
  like the owner's own template file — สายวิ่ง × สินค้า → จำนวนขาย / จำนวนแถม — in **ลัง + ชิ้น**,
  the same unit as the bill-cut slip (he chose it). Sale and free are stored separately only so the
  warehouse file can be checked against them: **the figure that rolls up to the big order adds them
  together** (*"พอสรุปขึ้นออเดอร์พิเศษหมวดใหญ่ ให้รวมจำนวนไปเลยเหมือนเดิม"*).
  **② The admin uploads the warehouse's Order Allocation Report and types that day's GIN numbers**
  (`parseAlloc`/`alPick`/`spGinSave`/`spCmp`), and the page says per line and per product whether
  what went out matches what the reps keyed. **dcode exports this report in two flavours and both
  must keep working** — `Order_Allocation_ReportHistorical_N.xlsx` and
  `Order_Allocation_ReportReal_Time_N.xlsx`, which the owner sent on 28 Nov 26 asking *"ช่วยแกะหน่อย
  ว่าสองไฟล์นี้ต่างกันยังไง และทำให้มันอัพได้ทั้งสองแบบไปเลย"*. Measured on his two real files:
  **36 columns, same order, and the content is identical** — the 609 orders both carry agree
  609/609 on status, GIN, invoice number, quantities and money. They differ in exactly two ways:
  the **window** (Historical = the whole current month, 12 days / 13,003 rows; Real Time = the last
  day or two, 2,584 rows) and the **capitalisation of two headers** — `Product Code` → `Product code`
  and `Sale Order (PC)` → `Sale order (PC)`. That alone made the Real Time file throw
  "ไม่พบหัวตาราง" and store nothing, which is why **every reader now finds columns through
  `hdrFind`/`hdrIx`** (`hdrNorm`: trim, collapse whitespace including ` `, lowercase). The rule
  is unchanged in every other respect — **whole-cell match, never substring** (what `pjColEq`,
  `dsColOf` and `cstExRead` were already careful about), and a header that is genuinely missing
  still **throws and stores nothing**; only letter case is forgiven, because dcode is inconsistent
  with its own. Measured: neither file has two headers that collide once case is ignored, so no
  column can be picked by mistake. Because the two files differ only in window, the browser-side
  union needed the server's rule too: **`alPickGin` mirrors `api/alloc.js`'s `pickGin`** (more days
  wins, then more rows, then the later last day) — `parseAlloc` used to let the newest file win
  outright, and measured, 2 of the 31 shared GINs are covered by more days in the Historical file,
  so uploading Real Time afterwards would have quietly shrunk them. Uploading in either order now
  gives byte-identical results, and the log names the flavour read and how many GINs it kept.
  Everything below was measured on the owner's earlier real
  `Order_Allocation_ReportHistorical.xlsx` (10,428 rows, 15–24 Nov 26):
  columns are found by **header text**, never position, and a renamed header **throws and stores
  nothing**; the line is the last two digits of **`PJP Code` (E) and `PJP Name` (F), which agree on
  all 10,428 rows**, and runs 11–17/19/22/97/99 — not just 11–22, so it goes through
  `dsLineKey`/`FOCUS_MAP` and is never hard-coded to a range; **one GIN is NOT one line (103/145),
  not one day (117/145), not one shop (71/145)**, so the check fans a GIN out per line and **says
  which dates that GIN actually covers** instead of assuming the day selected; and the file carries
  **both** `Sale/Free Order` (R–W) and `Sale/Free Allocated` (X–AC), which **differ on 603 sale and
  37 free rows** — the owner named R–W, so that is the figure compared, and the Allocated column is
  shown underneath when it disagrees rather than silently picked.
  **The allocation file never enters the synced state.** Since 27 Nov 26 it IS kept, but in its own
  month-sharded blob behind `api/alloc.js` (see the 📥 paragraph above) — `bd-data-*` is untouched,
  and only the **result** the admin saves goes into the state, aggregated and **restricted to the
  codes in that slip** (the `pmCodeSet` rule), so a 10,428-row file cannot bloat the snapshot.
  Two new keyed maps carry the two sides, **never one record**:
  `CSTOCK.key["sid|YYYY-MM-DD|CT11"]` and `CSTOCK.gin["sid|YYYY-MM-DD"]`, merged newest-wins per key
  (`newestByAt`) so a tab left open on one side cannot erase the other's work — and deleting the slip
  drops both. Writes go through **`api/spord.js`** (`act:"key"` = `sup`/`manager`, `act:"gin"` =
  `manager`), checked **on the server**: everyone may look, each side edits only its own, the manager
  edits everything. The month picker now runs **January → December down the page** with one row per
  month (`.sp-mon`), which is what the owner asked for after calling the old grid *"ไม่สวยเลย"*.
  **The month's slip list is the screen the team picks from**, so each card is built like a
  สต็อคกลาง slip (`spSlipCard`, sharing `cstPct`/`cstPctCol`/`cstPctPill`/`cstPctBar`, so the two
  pages can never show a different percentage) **and lists the products and quantities inline**
  — the owner asked for that in as many words: *"ปรับให้ขึ้นโชว์สินค้าและจำนวนด้วย ว่าล็อตนี้ตัด
  สินค้าอะไรจำนวนเท่าไหร่ เพราะเวลาทีมเราเลือกดู เราดูจากข้อมูลตรงนี้"*. **`spSlipCodes` must keep
  its own array**: product codes are all-digit strings, so returning `Object.keys(map)` made the
  engine sort them numerically and the list stopped matching the slip's own order. On a phone each
  product is a full-width row with the name unclipped, because the name is what they choose by.
  Three things the owner asked for on 26 Nov 26 after testing it live:
  **① Undo.** `spGinUndo` writes `del:1` over the day's record — **never a key delete**, which a
  stale tab would union straight back (the `ok:0` / `v:0` rule), and the supervisor's figures for
  that day are untouched.
  **② Quantities as ลัง + ชิ้น, and money.** The file gives `Pack Size` (Q) but **not how many
  pieces are in a แพ็ค (SHR)**, and **51.5% of rows (5,369/10,428) use that unit**, so it cannot be
  ignored. `alShrink` reads it out of the product name and **only accepts a pair that multiplies to
  Pack Size exactly** (`24X12X30มล` + Q 288 → 12; `6X6X160 กรัม` + Q 36 → 6). Measured: **all
  5,369 rows that use แพ็ค resolve, 100%**, and the 239 codes it cannot resolve never use the unit.
  A row it still cannot convert is **reported, never guessed at 1**.
  **Money is two different questions and the page must not blur them.**
  *ยอดสินค้าในใบนี้* counts only the slip's own products; *ยอดทั้งออเดอร์* is every order number in
  that round, read from `STOREDAILY.ord` by matching the allocation file's **Order Number**
  (column M), and it **includes products outside the slip**, so the page says so. Of the owner's
  1,789 order numbers, 1,401 matched his sales file — 375 were days that file did not cover and
  **13 were orders with no invoice yet** (status Confirmed / Ordered / Sent to Locus), which is why
  an unmatched number is counted as *รอไฟล์ยอดขาย* and never as 0.
  **The money comes from the allocation file itself** (owner, 26 Nov 26: *"ทำไมไฟล์ allocate จะไม่มี
  อยู่สองช่องสุดท้ายด้านหลังนี้ไง ลองตรวจใหม่หน่อย"* — he was right; the first export analysed had
  30 columns, his newer one has **36**, ending **AI = GSV · AJ = NIV per row**). Measured on
  10,428 rows: GSV 7,042,941 · NIV 5,169,482 (73.4%), and per order **GSV and NIV agree with the
  daily sales file on 1,401/1,401 orders — 100%**, so the two files state the same money and no
  estimate is needed. Those columns, plus `Order Status` and the two allocation-status columns, are
  therefore **optional lookups in `AL_O`, never required**: an older 30-column export must still
  parse, and when it does the page **says out loud** that the file has no money columns and falls
  back to the หัวเสือ estimate (`sum.src` `"file"`/`"price"`), never a silent 0. In that fallback
  note **WS LP is per case while NTT is per piece** (measured: WS 900/case of 36, NTT 16.40,
  RSP 20), which cost one wrong version where NIV came out 36× too small.
  **Free goods are the one figure that stays an estimate**: all 937 free-goods-only rows carry
  GSV 0 / NIV 0, because free goods earn nothing — so the file's money is the *sale* money, and
  *มูลค่าของแถม* is still priced from the หัวเสือ file and labelled ประเมิน. Never add them together.
  `rows[].g`/`.v`/`.mn` and `money:1` are saved on the gin record, so a stored check reads back with
  its real money without re-uploading the file; `mn` (rows that carried money) separates **"the file
  says 0"** from **"the file has not billed this yet"**, which the page reports as
  *ไฟล์ยังไม่ลงเงิน*. `parseDailyDcode` also stores `g` (GSV) on the order index; a file uploaded
  before that says so and asks for one re-upload rather than showing 0.
  **③ The day's check exports** to Excel (`spRepXlsx`, สรุป + **รายสินค้า** + รายการ sheets) or PDF
  through the browser's own print (`spRepPrint` into `#prArea`). Both read `spCmp`, so the document
  and the screen can never disagree, and the filename stays ASCII (`fnAscii` — Chromium drops a Thai
  `a.download` name *and* its extension). The PDF follows the screen's order (28 Nov 26): the
  summary band, **ผลต่างมาจากส่วนไหน**, then **สรุปรายสินค้า**, and only then the detail — which is
  **cut to the rows that disagree** and to 8 columns, because the old 19-column table printed every
  row and was unreadable. Nothing is lost: every ลัง/แพ็ค/ชิ้น figure of every row is still in the
  Excel's รายการ sheet, and the PDF says so.
  **How long from picking to billing** (the owner asked, 26 Nov 26): matching Order Number across
  the two files, **46.7% of orders are invoiced the same day, 43.3% the next day, 9.2% two days
  later and 0.9% beyond — mean 0.65 days, median 1**. Saturday is the exception: Sunday has no
  invoicing, so 111 of 229 Saturday orders land +2 days. So a check run the morning after the
  picking day already covers ~90% of it, and the remaining tail needs the day after that.
  Prove it with **`node test/browser/spord.test.cjs`** (630 checks) plus the `key`/`gin` cases in
  `merge-safety`.
  **One sub-order record is written by four teams at four different times**, so
  `mergeState` merges it **step by step** (`mergeSubOne`) — newest-wins on the whole record would
  let a rep's tab that has been open since morning erase the warehouse's and the driver's ticks, the
  same trap `mergeExOne` fixed. Un-ticking writes `ok:0`, never a key delete. Every write by a rep,
  the warehouse or a driver goes through **`api/spord.js`**, one key per call, with the step→role
  table checked **on the server**, not by hiding the button. The rep types the code alone because
  `parseDailyDcode` also builds **`STOREDAILY.ord`**, an index of dcode's order and invoice numbers
  → shop / line / value / item count (measured on the real file: 1 order = 1 shop = 1 invoice = 1
  line = 1 day for all 89 orders, ~80 KB a month) — and that index must stay in `mergeState`'s
  explicit `STOREDAILY` field list or it vanishes wholesale. A code typed before that day's sales
  file is uploaded shows **"รอไฟล์ยอดขาย"** and fills itself in later, never "wrong code". Prove it
  with **`node test/browser/spord.test.cjs`** (630 checks) plus the special-order cases in
  `merge-safety`. The page opens on a **month picker** (`SP.view` `"mon"` → `"slip"` → `"new"`,
  `SP.ym`, `SP.yr`), then that month's orders, then one order's 6 steps — the owner asked for it so
  the landing screen is not a long list; each month and slip card carries the count still waiting on
  *your* team. **`spMonths(yr)` always returns all twelve months of the chosen year** (a month with
  nothing reads `0 รายการ`, dimmed; today's month is badged) with a **year picker and ◀ ▶** above —
  the owner asked for exactly that, so never go back to listing only the months that have data.
  **`spCases(sid)`** answers his question *"ออเดอร์นี้ … ครบ loop สายส่งส่งของเสร็จไปแล้วทั้งหมดกี่ลัง"*:
  cases cut (from the slip's own rows) vs cases the reps have keyed vs cases whose **step 5 is
  ticked** vs what is left — the keyed/sent figures come from `STOREDAILY.ord[no].cs`, so nobody
  re-types a quantity that the daily sales file already states. It carries its own **➕ สร้างออเดอร์ใหม่** button (`spNewOrder`, manager only)
  which renders **the existing `cstFormHtml()` inside this page**, never sending him back to
  สต็อคกลาง (*"ไม่ต้องดึงกลับไปหน้าเก่าแล้ว"*); so the form's many `renderCStock()` buttons keep
  working, `renderCStock` re-renders **this** page when `CURTAB==="spord"` (one way only — the
  reverse call does not exist), `CST.sec` is forced to `"list"` so the old page cannot paint a
  second copy of the same ids, and **`cstNew()` must run before the tab switch** or the render
  sees `view:"new"` with no `CST.f` and reads it as "just saved". Saving lands on the new order.
  On this page the form renders **lite** (`cstLite()`, true exactly when `CURTAB==="spord"`): no
  per-row สายวิ่ง / ผู้รับผิดชอบ columns, no ⇉ spread, no 📎 attach-shop-file button — the owner
  removed them because the reps' order numbers now carry the line and the destination — while
  **ผู้รับผิดชอบ (ทั้งใบ) in the slip header stays**. It only hides inputs: `r.ln`/`r.own` remain
  fields, old slips still show their line everywhere, and the สต็อคกลาง form keeps every column
  (its 262 checks still pass).
  And **the destination
  shops now come from the order numbers the reps key, not from an uploaded Ex.export file**
  (`spShops`/`spShopsHtml`, shown to every team) — *"ต่อจากนี้เราจะต้องให้เซลล์มาลงข้อมูลเองว่า
  กระจายไปร้านไหนบ้าง โดยการใส่เลขออเดอร์"*. Codes whose day has no sales file yet are counted and
  listed separately as **"ยังไม่รู้ร้าน … รอไฟล์"**, never dropped from the list.
  Rules: `HANDOFF.md` §5.
  **There is exactly ONE upload button on the whole site**, in the header, on every page
  (`#upBtn`, class `admin-upload` so it is manager-only) — the owner asked for it on 25 Nov 26:
  *"ปุ่มอัพโหลดไฟล์ ช่วยทำให้มันรวมปุ่มนึงทุกหน้า สามารถอัพได้ของทุกไฟล์ได้เลย ไม่ต้องไปเปิดแทบนั้นๆ
  โดยปรับให้มันกดเลือกแต่ละหมวดได้เลย"*. It replaced 13 per-page buttons, each of which could only
  reach its own page's slots, so uploading a price file meant first opening the price tab. The modal
  now carries a **category chip bar** (`#upCats`, `UP_CATS`/`upSetCat`/`upPaint`) with a
  **📂 ทุกหมวด** chip; the chips are built from the `data-group` values actually present in the
  modal, so a new slot with a new group appears by itself once its name is in `UP_CATS`.
  **📦 And since 29 Nov 26 the modal opens on ONE button that takes every file at once**
  (`#fileAll`/`upAllGo`/`upAllRun`/`upSniff`, owner: *"ช่วงนี้เอกสาร excel ผมต้องอัพเยอะมาก ช่วยทำ
  ปุ่ม master upload ให้ผมอัพทุกไฟล์เข้าไปทีเดียว แล้วระบบไปจับอ่านแยกให้อัตโนมัติ ไฟล์ไหนอ่านไม่
  สำเร็จให้แจ้งเตือนผลลัพธ์ด้วยเหมือนเดิม"*). **The one rule that matters: it never guesses.** A file
  it cannot place is **named in the log with the reason** and the owner is told to use that file's
  own slot — routing to the nearest-looking parser could overwrite good data, which is the project's
  largest rule. Detection reads the **file's own headers first** and reuses each parser's own
  identification test (`psiIsDetail`/`psiIsFile`, `txIsTxn`, `dsIsDcode`, `pjIsDcode`,
  `AL_H`, `PM_DCODE`, the `BM1` cell, the `Cust Finance` sheet …), so there is no second
  rulebook to drift; the filename (`UP_FN`) only breaks a tie or answers for a file too big to
  re-read. **ใบสั่งของ and ใบเปล่า are the same Unilever form**, so only the filename separates them
  — `BD_ddmmyy` = order, `Confirm` = blank, **neither = reported, not guessed**, because guessing
  "order → blank" would swallow the quantities the centre ordered. Measured against the owner's
  20 real files before shipping: **17 of 17 real upload formats identified, 16 of them from the
  headers alone** (BUM at 28 MB uses its name, being over `UP_BIG`); the other 3 files are
  hand-kept spreadsheets that were never an upload format and are correctly reported as unknown.
  Four more rules: sniffing reads only `UP_SNIFF_ROWS` (40) rows per sheet via SheetJS `sheetRows`,
  never the whole file; files are read and parsed **one at a time with the buffer released between
  them** (the analytics file alone is ~60 MB); they are **reordered by `UP_KIND[].o`** so reference
  data lands first (price → master → outlets → order form → Drop → PSI → the rest), which is also
  why `parseMasterDcode` finds its price file; and `handleTyped` and `upAllRun` dispatch through
  the **same `UP_KIND` table**, so a per-category slot and the master button can never read one
  file differently. Retired kinds carry `off:1` and the master button never routes to them.
  Prove it with **`node test/browser/upall.test.cjs`** (58 checks, self-contained).
  **📏 Measured 12 Dec 26, because dcode reuses one filename for several different reports:**
  the owner sent `DataExtract_57.xlsx` and `DataExtract_58.xlsx` on consecutive days and they are
  **two different reports** — 57 is the **Transaction Inquiry** (33 columns, header-level: no
  product code and no quantity at all) and 58 is the **dcode stock file** (34 columns with
  `ประเภทสต็อก`). `upSniff` identifies both **from the headers** (`txn` / `stockd`,
  `how: "หัวตารางในไฟล์"`), so the shared name does not matter — but `UP_FN` maps
  `/dataextract/i` → `stockd`, so **the filename alone would send the Transaction Inquiry to the
  stock reader**. That fallback only fires when the headers cannot be read, and the stock reader
  then throws without storing anything, so no data can be damaged — ⛔ but never make
  `/dataextract/i` the primary test, and never add another report under that same name pattern
  without a header test of its own.
  ⚠️⚠️ **And a measurement script that drives `upSniff` or any parser MUST inject the local
  Excel library** (`pg.addScriptTag({path: require.resolve('xlsx/dist/xlsx.full.min.js')})`, which
  `upall.test.cjs` line 29 already does): the page loads `xlsx` from **cdnjs**, which this
  session's proxy refuses ⇒ `XLSX` is undefined ⇒ `upPeek` throws ⇒ `upSniff` falls back to the
  filename. Without the inject, the first measurement here read **both** files as `stockd` and
  **looked exactly like a routing bug that does not exist**. 🔑 A measurement that fails for an
  environmental reason is not a finding — re-measure before reporting one.
  **A retired slot is hidden, never deleted** (`data-off="1"` + `hidden`, skipped by `upRows`):
  ยอดรายร้าน, แข่งขันเปิด eB2B and the สต็อคกลาง Excel form went on 25 Nov 26, and PJP collapsed to
  one slot because dcode merged Master Outlet and the plan into one file — *"ช่วยปรับเอาปุ่มที่ไม่
  จำเป็นแล้ว ออกไปหน่อยนะ แต่ให้ข้อมูลยังคงอยู่เหมือนเดิม"*. The `<input>` stays in the page
  (`handleTyped` binds to it at load) and every parser and stored section is untouched, so undoing
  it is removing two attributes.
  It still **opens on the current tab's category** (`UP_TAB`) so the daily routine is no slower,
  and that chip is marked *· หน้านี้*. Never let an unmapped tab fall through to `"sales"` — it did
  once, and the cstock-tab upload button opened the daily-sales slots; an unmapped tab now opens on
  ทุกหมวด. The cstock test walks every tab to prove each mapped one opens its own category, that
  switching to another category works without leaving the page, and that no page carries a second
  upload button — it compares against `UP_TAB` itself, so the check count does not move when a tab
  joins the table, it simply starts covering it. **💸 DT Discount joined on 4 Dec 26** (category
  `dtd`, the slot 🚫 ผลอัพ DT Discount), which closed exactly that gap for tab `dtd`; its
  `UP_KIND` entry carries **`o:4`, greater than `pjpout`'s `o:3`**, because that reader matches
  shop codes against records the Master creates and must therefore run after it. See the 🚫 bullet
  in the DT Discount section for the whole rule.
  **A button must look like a button.** `.btn-ghost` is the site's secondary button (40 uses) and
  carried only a `background` and a `color` — inside `.modal-actions` another rule finished the job,
  so everywhere else it rendered as the browser's bare default. That is what the owner saw on
  ← กลับไปรายการใบ and 🔒 ล็อก (27 Nov 26: *"ปรับให้ปุ่มเห็นชัด อ่านง่าย คนเห็นแล้วเข้าใจว่าต้องกด"*),
  and it was never those two screens' fault. The class now carries its own border, radius, padding
  and a 40px minimum height, with `.btn-mini` (32px) for buttons inside a table row. Two more:
  **`.backbtn` in the header needs `white-space:nowrap`** — it wrapped to two lines on a phone and
  pushed the 54px header to 110px, which is what shoved the avatar and ออก out of line; and
  **a save button is never a dashed outline** (`.sp-save button` is solid blue now) — a dashed border
  is what `.upload-btn` uses to say *drop a file here*, a different thing entirely.
  **📱 Rotating the phone must not leave the page wider than the screen** (owner 27 Nov 26:
  *"ในมือถือพอพลิกเป็นแนวนอน แล้วกลับมาเป็นแนวตั้ง มันกลายเป็นแบบนี้"* — narrow cards on the left,
  the chart panel jutting out far wider, the header clipped). **The cause was CSS Grid, not
  Chart.js**: a track written `1fr` has an automatic minimum of **min-content**, and Chart.js
  writes `style.width` on the canvas **in pixels** — so after rotating back the landscape pixel
  width was still on the canvas, the track could not shrink below it, the document went wider than
  the viewport, and Chart.js never shrank the canvas because its container never got narrower.
  A deadlock. Measured at 390px before the fix: the grid computed to **800px** and the document to
  **814px**. Fixed in three layers — every chart-bearing track is **`minmax(0,1fr)`**,
  `.chart-wrap` carries `min-width:0;overflow:hidden`, and `#app canvas{max-width:100%}` backstops
  the containers whose grid is written as an inline style (`#anaPieGrid`). **`bdReflow`** on
  `orientationchange`/`resize` then tells every live chart to re-measure (iOS settles the new size
  after the event), which is insurance, not the fix. Prove it with
  **`node test/browser/layout.test.cjs`** (65 checks, self-contained — it also measures every tab
  row for the owner, an admin and a rep at 1280 / 1100 / 390px; see the 🖱 rule in the tab-bar
  section above, and the expanded tracking row at both widths).
  **🎨 The ออเดอร์พิเศษ pages are colour-zoned per step** (`TAB_SUPERS`'s sibling idea; `.sp-zone`
  + `.spz-key|rep|adm|out|rpt`, owner 27 Nov 26: *"ขอปรับหน้าออเดอร์พิเศษ ให้มันมีแบ่งโซนแบ่งสีช่อง
  หน้าจอการทำงานนิดนึง สำหรับทุกฝ่าย ให้มันดูง่าย เห็นช่องกรอกง่าย ๆ … ตอนนี้มันดูขาวโล่ง แซมน้ำเงิน
  … ให้มีdynamic ของสีและฟ้อนมากกว่านี้หน่อย"*). The work is a relay of three teams in one day, so
  each step owns a colour and **the step chip, the flow-strip button and the whole screen share
  it**: ✍️ ซุปจด amber · 📲 เซลล์คีย์ blue · 🔎 แอดมินตรวจ violet · 🚚 คลังจัดส่ง green ·
  📊 รายงาน slate. `renderSpord` wraps each section in one `<div class="sp-zone spz-…">` and every
  rule reads four custom properties (`--z` `--zs` `--zb` `--zg`) off it — so a new step needs one
  line, not a new stylesheet. Four rules: it is **presentation only**, no function, figure or
  permission is keyed on a colour (`api/spord.js` is untouched); **colour means "which step", never
  "passed/failed"** — success and failure stay `.sp-ok`/`.sp-bad` and the calendar's status dots
  keep their own meanings, so never reuse a step colour for an outcome; **an empty entry field is
  tinted and a filled one turns white with a dark border** (`:placeholder-shown`), which is what
  "เห็นช่องกรอกง่าย ๆ" asked for, so every such input must keep a `placeholder`; and **`.sp-zone`
  must be declared BEFORE the `.spz-*` lines** — both are single-class selectors, so the later one
  wins and putting the fallback last turned every step blue. Prove it with
  **`node test/browser/layout.test.cjs`** at 1280 and 390.
  **🪜 Each step is a four-step ladder of weight, not one flat tone** (owner, 27 Nov 26: *"อยากปรับ
  สีในแต่ละรายขั้นตอน ให้มันมีทึบหนาบางในตัวหน่อย เช่นหน้าซุปมันเหลือง แต่ก็เหลืองโทน ๆ เดียวกัน
  หมดเลย … ไม่ใช่ว่าต้องหลากสี แต่เป็นเรื่องของความเข้ม อ่อน สีขาวแทรก สีเทาแทรก … สำหรับทุก flow
  ออเดอร์พิเศษเลยนะ"*). Heaviest to lightest: **`--z` solid** (table header, card header, action
  button — white text on the step colour) · **`--zs` medium** (the band that starts a new line or
  group) · **`--zt` light** (the strip under a heading, and an empty entry field) · **white** (the
  data rows, which are what people actually read, so they stay the cleanest thing on the page) —
  with a shared neutral **`--gr` grey** on totals rows and read-only areas. **`--gr` is the same
  grey in every step on purpose**: it is the "not the step colour" note, and tinting it per step
  would collapse the ladder back into one tone, which is the problem being fixed. Two traps:
  `.tblwrap.sp-freeze thead th` and `tr.lnh>td` carry their own more-specific rules, so the zone
  must override them by name or half the header row stays the old pale grey; and the heading band
  uses negative margins equal to `.panel`'s padding with its own `border-radius`, because
  **`.panel` must never get `overflow:hidden`** (the cstock sticky bulk bar depends on that).
- `test/browser/_chrome.cjs` — finds the installed Chromium at run time. Never hard-code a
  `/opt/pw-browsers/chromium-NNNN/...` path in a test again: the image moved once and took all 15
  browser tests down with it.
- `src/pricelist.html` → `public/pricelist.html` — the PUBLIC customer price catalogue (hand-written in `src/`, generated into `public/`),
  reachable at **`/UnileverBDpricelist`** via the `rewrites` in `vercel.json`. It is written for
  shop owners, often elderly, so: a real **table** with fixed-width number columns (the prices must
  line up down the page — a flex-wrap card made every row start at a different x, which the owner
  rejected), **25px numbers**, Unilever's in-house category codes translated to plain Thai
  (`CAT_TH` — `FAB SOL` → `ผงซักฟอก & น้ำยาซักผ้า`, named from the brands actually in each
  category), the item code shown as **`รหัส <code>`**, worded and placed identically to the in-app
  view because customers read it out to the sales rep, a **brand filter** of tick-chips, and
  **click-a-column-header to sort** like Excel
  (desc → asc → off; sorting drops the category bands, and rows with no value always sink to the
  bottom whichever direction). Two traps: the table wrapper must never carry `overflow:hidden`
  (it silently kills the sticky header), and below 760px the header is hidden so the sort has to be
  reachable from the `.sortsel` dropdown instead. Prove it with
  **`node test/browser/pricelist.test.cjs`** (40 checks in a real browser at 1280 and 390,
  including that the page only ever calls `/api/pricelist`).
  **📅 The month buttons show TWO months — the one in force and the next — and nothing explains the
  price round** (`drawRounds`/`prMonTh`/`prWhen`, owner 21 Dec 26 with a phone screenshot of the page:
  *"แก้ไขในหน้าแคตาลอคสินค้าหน่อย มันขึ้น text บางอย่างที่ลูกค้าไม่จำเป็นต้องรู้ เช่นรอบตัดราคาต่างๆ
  และเดือนให้เห็นแค่เดือนนี้กับเดือนหน้า ไม่ต้องให้ดูย้อนหลัง"*). The หัวเสือ file carries **4 round
  blocks** (columns O · Y · AI · AS), so the page used to draw 4 chips — two of them in the past — over
  a blue box reading *"ราคาชุดนี้ใช้ช่วง … · รอบของบริษัทยูนิลีเวอร์ตัดวันที่ 25 ของเดือนก่อน ไม่ใช่
  วันที่ 1"*. That sentence is the system's own mechanics, which the 🔒 house rule keeps off every
  screen, and it was on the **customer-facing** one.
  ⚠️⚠️ **NEVER shorten `P.rounds` itself** — `prM(it,i)` reads `it.m[i]`, the index of the price array
  inside the file, so cutting the list shifts every index and the page shows **another month's price
  under a chip that says "ตอนนี้"**, silently. Only the **buttons drawn** are cut; `V.i` stays the
  file's real index. (Proved: implementing it the cutting way fails 5 checks, with last month's
  15.00 rendered under `ธ.ค. 2569 · ตอนนี้`.) ⚠️ The old rounds are still in the payload the page
  downloads — just unreachable from the screen. Cutting them for real means doing it in
  `api/pricelist.js`, which needs a **third copy of `prWindow`** and a re-index of every item's `m`;
  do not do it without measuring first.
  Five rules: the chip's word is read from **the round's real window against today** (`prWhen` →
  `now`/`next`/`past`), ⛔ never from the calendar month — the round cuts on the **25th**, so from the
  25th to the 31st "เดือนนี้" is not the month in force (on 26 Dec the live round is `Jan'27`), which
  is why the words are **ตอนนี้ / ถัดไป** and never "เดือนนี้/เดือนหน้า" (the กฎข้อ 30 family: a label
  that claims a temporary status will be wrong by itself one day); the box under the chips appears
  **only when there is something to act on** — nothing at all for the month in force, *"ยังไม่เริ่มใช้
  — เริ่มวันที่ …"* for the next one (a customer must not quote it today), and *"หมดอายุแล้ว … สอบถาม
  เซลล์"* when the file is so old that no round covers today (ไม่รู้ ≠ ใช่ — it must **never** read
  "ตอนนี้"); the month is shown in **Thai** (`ธ.ค. 2569`), since `Nov'26` was the only English left on
  a page written for elderly shop owners; the footer's *"อาจเปลี่ยนตามรอบของบริษัทยูนิลีเวอร์"* is now
  *"อาจมีการเปลี่ยนแปลง"* — same fact, no round talk; and **`nowIdx()` falls back to the FIRST round**
  when the whole file is in the future, not the last — with 4 chips a customer could click back, with
  2 they would be stuck on the furthest price.
  📱 The heading in front of the chips is the single word **เดือน** because it is measured: at 390px
  `ดูราคาเดือน` and `ราคาเดือน` both push the second chip onto a line of its own, while `เดือน`
  leaves the pair on one line (last chip's right edge **345/390** then, **362/390** since the chips
  were given their designed font size on 26 ธ.ค. 69 — see the 🔤 section).
  Prove it with **`node test/browser/plrounds.test.cjs`** (37 checks, self-contained with made-up
  codes, prices and brand names — the repo is public, and unlike `pricelist.test.cjs` it needs no
  real file, so these guards actually run). ⚠️ Its round labels are built from the machine's own
  today, never hard-coded, or it would fail by itself next month (the `salesOldMonths` lesson).
  ⚠️⚠️ **…but §⑦ measured only TODAY's month, and Thai month names differ in length** — at some
  paddings the chips fit in December and wrap in March, so the guard was green by luck of the
  calendar. **§⑦.5 pins the longest pair (`มี.ค.`/`เม.ย.`) by faking the browser clock**, measured
  367/390 — same family as `salesOldMonths`: a fixture built from today proves nothing about the
  other eleven months.
  ⚠️ Verified by reverting each of the 9 guards: drawing every round fails 12 checks, the old chip
  label 7, the old blue box 12, the `รอบราคา` heading 3, the `nowIdx` fallback 2, cutting `P.rounds`
  5, the footer's round wording 3, a heading long enough to wrap the chips 1, and the chip padding
  back to 18px 2.
  **🏷 Every brand logo on the application page links into this catalogue, filtered to that brand**
  (`bKey`/`PRICE_URL` in `src/join.html` · `BH`/`bNorm`/`prBrandHint`/`prBrandPick`/`prBrandApply`/
  `bNote` in `src/pricelist.html`, owner 21 Dec 26 with a phone screenshot of the brand grid:
  *"บนโลโก้แบรนด์แต่ละอันให้ลิงก์ไปยังหน้าแคตตาล็อกราคาสินค้า … ขึ้นเป็นลิงก์ที่ทำให้ลูกค้ากดดูได้"*).
  📏 Measured first: **the application page carried no link to the catalogue at all** — a shop owner
  who wanted a price had nowhere to press. Each `.bchip` is now an `<a>` with a blue **ดูราคา →**
  line under the Thai name, so the card reads as tappable.
  ⚠️⚠️ **The link must carry the ENGLISH brand key, never the Thai name on the card.** The หัวเสือ
  file writes column B in English — `VIM` · `KNORR` · `VASELINE` · `CITRA`, measured on the real
  file (`HANDOFF.md` §ชื่อสินค้าที่โชว์) — while the card says วิม · คนอร์ · วาสลีน · ซิตร้า, so a
  Thai key would land on an empty page.
  🔑 **The key is the logo's own filename stem** (`breeze.jpg` → `breeze`), so no second brand list
  exists to drift out of step; `k:"…"` on a `BGROUPS` entry pins one that ever differs.
  ⚠️ **And we do not know every brand's exact spelling in the file** (`POND'S`? `PONDS`?
  `BEST FOODS`?) — so the catalogue **does not match on a hard-coded string**. `prBrandPick`
  resolves the key against the brands the file actually carries, in three widening tiers (exact →
  starts-with → contains), **each accepted only when exactly one brand matches** — the
  `spOrdFind`/`pmFileHit` rule. `bNorm` lowercases, strips combining accents via NFD and drops every
  non-alphanumeric, so `ponds` finds `POND'S` and `tresemme` finds `TRESEMMÉ` (Thai is untouched:
  measured, NFD decomposes no Thai character). Three rules, each one this file's own: a key that
  points at **more than one** brand picks nothing and **names them all** (ไม่เดา); a brand the round
  does not carry shows **every** brand with the reason in words, **never an empty page**; and a
  filtered list **always says it is filtered** with a ดูทุกแบรนด์ button beside it (the `cstHidWhy`
  rule — a silent filter reads as *"the depot only stocks this"*).
  🔗 **The key travels in the `#hash`, not `?b=`** — a hash never reaches the server, so it survives
  the `/UnileverBDpricelist` rewrite and any CDN cache with nothing to verify on a host this session
  cannot reach (`?b=` is still accepted for a link someone shares that way). ⚠️ That makes a
  **`hashchange` listener load-bearing**: a URL that differs only by hash does not reload the page,
  so without it the screen stays on the previous brand while the address bar says otherwise —
  silently. Found by the test, not by reading. The catalogue has no `#` anchors of its own (checked),
  so clearing the filter on every hash change is safe.
  ⚠️ **No `target="_blank"`**: most customers open the page inside the Facebook or LINE in-app
  browser, where a new tab often has no back button — the browser's own back is the way home.
  ⚠️ The band names the brand **as the price file writes it** (`BREEZE`), matching the chips and the
  rows; carrying the Thai name in the URL as well would be a second source of truth and would put
  attacker-chosen text on the page.
  Prove it with **`node test/browser/joinlink.test.cjs`** (40 checks, self-contained: made-up codes
  and prices, real brand names only because the logos and Thai names are already committed in
  `src/join.html`). It serves both pages on one origin, **clicks a real logo link** and asserts the
  catalogue filters to that brand. ⚠️ Verified by reverting each of the 12 guards: not making the
  logos links fails 12 checks, dropping the key from the href 8, the ดูราคา line 1, adding
  `target="_blank"` 7, not reading the key at all 16, dropping the normalisation 2, dropping the
  exact tier 8, guessing the first of several matches 2, dropping the band 8, dropping the
  `hashchange` listener 3, dropping the `?b=` fallback 1, and reading the key **after**
  `drawBrands()` (which filters it straight back out) 14.
  ⚠️ Five of those first read as "nothing covers this" because the suite **died** when a reverted
  guard removed the link or the band — `page.click` and `waitForURL` throw. Both are guarded with
  `pg.$()` and `.catch(() => {})` now, so a reverted guard **reports** (the `borrow`/`butgt` lesson,
  again — it has to be applied while writing the test, not while reverting).
  **📊 On a phone it is a REAL TABLE, not one card per product** (the whole `@media(max-width:760px)`
  block + `thead`/`colgroup`/`--hh`/`.pro-m`/`tr.brandrow`, owner 21 Dec 26 with a phone screenshot
  he had drawn red column rules across: *"ในหน้าราคาสินค้าช่วยแบ่งจำแนกแบรนด์ให้กดดูง่ายง่าย และทำหน้า
  ตารางสินค้าเป็นแดชบอร์ดตารางลงมาแบบนี้ ไม่ใช่รายการสินค้าเป็นป๊อบอัพแต่ละสินค้า มันเทียบยาก …
  รายการสินค้ามันอยู่ด้านซ้ายสุด ราคาทุนอยู่ขวาถัดมา และขวาไปอีกเป็นราคาขาย และขวาไปอีกเป็นกำไร
  มันต้องไล่ไปแบบนี้แล้วเทียบลงมาไล่ตามสินค้า บนหัวตารางใส่ฟิลเตอร์ให้กดไล่ดูได้จากราคาสูงสุดลงมา
  หรือกำไรสูงสุดลงมาต่ำสุด … แยกสินค้าแต่ละชุดออกให้ไล่ดูรายการได้ง่ายง่าย"*).
  📏 **Measured at 390px before anything was written, and the measurement says it is a phone-only
  fault**: `thead` was **`display:none`**, so there was **no column header to tap at all** on a
  phone, and each product unfolded into a **350 px card** — 12 products made a **5,151 px** page, so
  comparing two products meant scrolling the whole screen, which is exactly the *"เทียบยาก"* he
  named. ⚠️ **On a computer it was already the six-column table in his own column order**, so say
  that plainly rather than claiming the order was changed; what moved is the phone.
  ⇒ the same table now renders at every width: **4 columns on a phone** (สินค้า · ทุนร้าน ·
  แนะนำขาย · กำไร — six will not fit in the 358 px a 390 px screen leaves), **6 on a desktop**,
  from **one set of markup** with CSS choosing — so the two can never state different numbers.
  Measured after: **115 px per product** and a 2,907 px page, headers tappable, no sideways scroll.
  Six rules: the two promo columns are **hidden, never dropped** — their values move into small
  gold 🎉 lines inside the แนะนำขาย and กำไร cells (`.pro-m`, hidden on desktop so a figure can
  never print twice), and the sort dropdown stays on the phone because those two columns have no
  header there; **⛔ never make it `overflow-x:auto`**, which would push the กำไร column — the one
  he opens the page for — off the edge, where a Windows mouse cannot reach it (the project's own
  🖱 rule); the sticky offset is **measured** (`hdH()` → `--hh`), because the site header is 90 px
  at 390 px against 65 px on a desktop, so a hard-coded number is wrong on one of them; a **brand
  band** (`tr.brandrow`) sits under each category band, **only when that category holds more than
  one brand** (the DT Discount `two` rule — a second level that divides nothing is noise) and its
  count comes from **the whole result set, not the page being shown**; the brand chips are
  **open by default** with a ทุกแบรนด์ chip and a `BR_TOP` (10) + *"▾ อีก N แบรนด์"* expander, since
  ~19 chips at 390 px is a 300 px wall in front of the table; and **a ticked brand is always among
  the visible chips** even when it ranks below `BR_TOP`, or a customer arriving from a brand logo
  cannot clear the filter.
  ⚠️⚠️ **The first attempt shipped two real layout faults and the test passed anyway** — it measured
  **one row**, whose prices were two digits. Measured across every number: **`148.75`** (an ordinary
  6×2600 g detergent) **spilled 4 px out of its column onto the neighbour**, and **`🎉 169.00`**
  wrapped. ⇒ the widths are now **62 / 72 / 72 px with `.v` at 14 px**, every number cell carries
  `overflow-wrap:anywhere` so an extreme value **wraps inside its cell instead of painting over the
  next one**, and the suite now scans **every number in the table**. ⚠️ **Spill must be measured
  with a `Range`** — a `<td>` is `overflow:visible`, so the text runs outside while
  `scrollWidth === clientWidth` (the ใบยืมสินค้า lesson, hit again).
  ⚠️ **`table-layout:fixed` was measured as making no difference** (identical 150/62/72/72 with it
  removed): what actually carries the weight is the **`<colgroup>`** and **`overflow-wrap:anywhere`**.
  It is kept only so the declared widths stay a command rather than a hint — **⛔ do not read it as a
  third layer of protection**; the comment above it says so.
  Prove it with **`node test/browser/pltable.test.cjs`** (55 checks, self-contained with made-up
  codes, names and prices — no real price file, so these guards run every time).
  ⚠️ Verified by reverting each of the 16 guards: hiding `thead` on the phone again fails 7 checks,
  the card fold 6, the `<colgroup>` 3, not hiding the promo columns 8, not moving the promo value
  into `.pro-m` 2, letting `.pro-m` show on desktop 1, the short header labels 1, a hard-coded 65 px
  sticky offset 2, the brand band 3, the "more than one brand" rule 1, counting from the page shown
  1, the chips opening collapsed 1, the ทุกแบรนด์ chip 1, the expander 4, keeping a ticked brand
  visible 1, and hiding `/ชิ้น` on the phone 1.
  ⚠️ Two of those first reported **0 failures, and in both cases the fixture was the bug, not the
  guard**: the `/ชิ้น` one needed a product with a three-digit gain in baht, and the brand-count one
  needed `V.show` dropped below the result count (`PAGE` is 300, so 25 products never page).
  **"0 พัง ⇒ ตรวจเทสต์ก่อน"**, every time.
  ⚠️ Two sibling suites moved with the rule: `pricelist.test.cjs`'s mobile block asserted the card
  fold and the `#bBtn` tap, and `joinlink.test.cjs` counted `.bchip.on` — which the new ทุกแบรนด์
  chip now sets when **nothing** is filtered, the opposite meaning. A test that disagrees with the
  rule that changed is the test that must change.
  **⛔⛔ EVERY column must declare a width — a `<col>` left `auto` beside a hidden `width:0` one is
  the bug that shipped** (`--wcost/--wsell/--wgain/--whide` + `col.cwn{width:calc(…)}`, owner
  21 ธ.ค. 69 with a second phone screenshot: *"แก้การจัดวางในมือถือหน่อยไม่เป็นระเบียบเลย"*).
  📏 **Measured off his own screenshot** (iPhone 17 Pro Max = **440 CSS px**, so scale = 440/921):
  ทุน **62px** · ขาย **73px** · กำไร **72px** — the declared px widths, honoured exactly — but the
  name column was **66px** and **132px of the table was blank**. 66 + 66×2 = 200 = the whole
  leftover, so the three-way split is arithmetic, not a guess: **WebKit reads `col{width:0}` as
  `auto`** and shares the leftover between the name column and the two hidden promo columns, while
  **Chromium gives it all to the name (198px) — so the suite could not see it**, and WebKit cannot
  be installed here (the proxy blocks `cdn.playwright.dev`), which is stated in the suite header
  rather than papered over. 🔑 The cure is **to leave nothing to distribute**: all six widths
  declared, summing to 100%. Three rules: the hidden columns are **`1px`, ⛔ never `0`** — his
  screenshot proves WebKit honours px `<col>` widths and only mishandles the zero, and 2px is
  invisible; the name column's `calc()` is built from the **same variables**, ⛔ never a repeated
  constant; and it is **belt and braces** — if an engine drops the `calc()` the name falls back to
  being the *only* auto column and still takes the rest.
  📏 The same measurement closed the mid-number break: `283.49` needs 49+10 = **59px** against a
  62px column — **3px of slack**, which passes in Chromium and breaks to `283.4`/`9` in Safari ⇒
  **68/76/68**, and `.sz` now joins each `·`-chunk with `\u00A0` plus a `\u2060` after the `/`, so
  `6 ชิ้น/หีบ` can no longer split across lines (⛔ not `white-space:nowrap`, which would disable
  `overflow-wrap` and let a long chunk overflow). Measured after, at 440px: name **192px**, blank
  **2px**, row **96px** (his was ~215px).
  ⚠️ **The gain column's 62px was caught by the new slack guard, not by reading** — it was sized
  from `15.51 บ.` (43px) while the fixture holds a three-digit gain `136.25 บ.` (49px), leaving 3px
  ⇒ **the guard to keep is "every number keeps ≥ 6px of slack", not the three numbers themselves**.
  Prove it with **`node test/browser/pltable.test.cjs`** (55 checks).
  ⚠️ Verified by reverting each of the 9 guards: dropping `col.cwn`'s width fails 1 check, `0`
  instead of `1px` 1, the `cwn` class 1, the old 62/72/72 widths 1, the whole block 4, the nbsp 1
  and the word joiner 1 — plus two cases proving the geometric checks are **not dead code**, since
  Chromium cannot reproduce his bug: widening a number column to 200px fails 4, and making the
  hidden columns 60px (which reproduces his blank-column symptom in Chromium) fails 5.
- `vercel.json` — `rewrites` only (the pretty links for the catalogue, the application form and `/admin`).
  Keep it to `rewrites`: `builds`/`routes` would disable Vercel's zero-config handling of `api/*`.
- `api/price.js` — manager upload + role-aware read of the two price files (separate blobs).
- `api/pricelist.js` — PUBLIC, GET-only, READ-ONLY, หัวเสือ prefix only. See the 🔒 section above.
- `build.cjs` — regenerates `public/index.html`, `public/admin.html`, `public/pricelist.html` and `public/join.html`, **stripping every comment** on the way out (run after every edit).
- `public/index.html` — generated output that Vercel serves. Do not edit by hand.
- `public/admin.html` — the admin site (`/admin`), generated by `build.cjs`. Do not edit by hand.
- `src/join.html` → `public/join.html` (+ `public/img/*`) — the public shop-application page. Hand-written in `src/`, generated comment-free into `public/`; never edit the `public/` copy.
- `public/vendor/jszip.min.js` — vendored (MIT), lazy-loaded only when a PO file is generated.
- `public/vendor/ocr/*` — Tesseract.js + its wasm core + the English model (Apache-2.0), ~8 MB,
  vendored on purpose and lazy-loaded **only** when the manager reads a report screenshot, so a
  blocked CDN can never break his monthly routine. Nobody else ever downloads it.
- `api/*.js` — Vercel serverless functions (ESM): `login`, `data` (read newest non-empty blob),
  `save` (manager save + gzip + mergeState + 8 backups), `request` (sales-only request write),
  `apply` (PUBLIC shop application → its own `bd-lead-*` blob), `leads` (manager-only read).
- **`ISL`** (in the main snapshot, no endpoint of its own) — the Inventory Summary Listing, the
  second of the two dcode stock files the depot's `Macro Convert Stock` used to join. Read by
  `parseISL`, uploaded from the one upload button under **📦 สต็อก**. It stores only what the
  Stock Inquiry II file lacks — pack size, Mapp/Un-mapp, Product Type, BU — and **never a quantity
  or a price**, because file ① is near-real-time while this one refreshes 4× a day. See the 📋
  section above for every measured rule.
- **`BORROW`** (in the main snapshot, no endpoint of its own) — the ใบยืมสินค้า slips the depot
  raises when it borrows stock from a customer company, and how each line was settled
  (ทำ CN / คืนของ / สลับเป็นตัวอื่น). `items[id]` is the slip header and `rows["<id>|<rid>"]` is one
  borrowed line with its own `clr[]`, with `del`/`rdel` tombstones — the `CSTOCK.slips`/`lots`
  shape, so two admins settling two lines of one slip cannot clobber each other. Written through
  the ordinary `/api/save` (role `manager` = the owner + admin1–4), never a new endpoint. The page
  is tab `borrow`: under 🛒 การสั่งของ on the main site, its own big group `brw` on `/admin`.
  See the 🤝 section above for every measured rule.
- **`SMTGT`** (in the main snapshot, no endpoint of its own) — the monthly target + sales split by
  product category per sales line, read by `parseSmTarget` from dcode's
  `Salesman_BU_Brand_Target_Achievement_N.xlsx`, uploaded from the one upload button under
  **📊 ยอดขาย** (the slot 🎯 ยอดรายเดือน + เป้าหมาย, which still takes the old file too).
  Keyed `"YYYY-MM|line|BU"` so a filtered export cannot delete other lines, and deliberately **not**
  a field on `DATA.monthly` — see the 🎯 section above for every measured rule, above all that the
  file states no month at all.
- **`PSI`** (in the main snapshot, no endpoint of its own) — goods received from the centre, read by
  `parsePSI` from **either** `PSI_ddmmyyyy.xlsx` (31 columns) **or** dcode's
  `PSI_Detail_Report_N.xlsx` (24 columns, splits bought from free). Uploaded from the one upload
  button under the category **📥 สถานะออเดอร์ (ซื้อ)**. See the 📥 section above for the measured
  rules — above all that the old format folds free goods into the same quantity, so a key the detail
  file has already written (`dt:1`) must not have its quantities overwritten by it.
- `api/ordtrk.js` — the 📋 order-tracking index, fed by **two** files (the warehouse's allocation
  report and the reps' Transaction Inquiry): manager/admin upload, **everyone** reads.
  Its own blob prefix (`bd-ordtrk-`), **sharded by month**, never a read or a write of `bd-data-*`
  — see the 📋 section above for why. GET with no month lists the months from the blob NAMES
  (one listing, no download); `?m=YYYY-MM` returns that month; `det` (the per-order product
  breakdown) comes back only for `?full=1`. A write MERGES per order; which side wins is decided
  by `u`, **the last day the FILE covers**, never the upload clock.
- `api/spord.js` also takes **`act:"ask"`** — one `CSTOCK.ask["sid|id"]` per call, manager only:
  the admin's dated "key this much on this day" order for a 🎯 ตัวกระจาย slip. Each instruction is
  a new id so orders only append, a cancel writes `del:1`, and it never touches the supervisor's
  (`key`) or the rep's (`rep`) maps.
- `api/alloc.js` — the warehouse's picking file (Order Allocation Report), kept so the GIN check
  works on any device without re-picking it. Its own blob prefix (`bd-alloc-`), **sharded by
  month**, never a read or a write of `bd-data-*`. Manager only, both ways. A write MERGES per GIN
  and **the side covering more days wins** — see the 📥 paragraph in the ออเดอร์พิเศษ section.
- `api/promo.js` — the supervisor (`sup`) writes ONE promotion per call (`PROMO.items[id]`), or the
  manager deletes one (`PROMO.del[id]`). It rebuilds the record from known fields only and must
  never write `PROMO.sales`.
- `api/dtd.js` — the supervisor (`sup`) or a manager writes ONE DT Discount setup per call
  (`DTD.items[id]`), or a manager tombstones one (`DTD.del[id]`). Same shape and same rules as
  `api/promo.js`: the record is rebuilt field by field from known keys only, `by`/`byName` come
  from the verified claims, and it walks `lib/snapshot.js` (503 and write nothing on an unreadable
  store). It also refuses, **on the server**, the one combination dcode does not support
  (`Buy Type = Q` with no product), so a hand-made request cannot store a setup that would be
  rejected on upload. It stores only the SETUP — never the generated rows.
- `api/promoimg.js` — manager/supervisor upload of one promotion slide to its own `bd-promoimg-*`
  blob (prefix in `lib/snapshot.js`). It never reads, merges or writes `bd-data-*`; only the URL
  it returns is saved into the state, by an ordinary manager save.
- `api/ptnpub.js` + `api/ptnstock.js` — the two halves of the **`stock` feed ของบีดี** (ขาออก).
  The first is the manager-only publisher: it rebuilds each row **field by field from an
  allow-list** and writes its own blob (`FORPTN_PREFIX` = `bd-forptn-`), refusing an empty payload
  with 409. The second is the partner's door: GET-only, lists **that one prefix**, and imports its
  token/method checks from `api/partner.js` so the two gates cannot drift. ⛔ Neither reads,
  merges or writes `bd-data-*`, and `api/partner.js` must stay free of `@vercel/blob` and
  `lib/snapshot.js` — that is why this is a separate file. See the 📦 section above.
- `api/ptnsal.js` + the `feed:"sales"` branch of `api/ptnpub.js` — the two halves of the
  **`sales` feed ของบีดี** (sell-in, ขาออก). The publisher **filters by `HC_OUTLETS` on the
  server** — the browser sends every shop and the env never leaves the server, which is also what
  stops a tampered client publishing another customer's sales — then aggregates per (date, code)
  into its own **month-sharded** blob (`FORSAL_PREFIX` = `bd-forsal-`, ⛔ never under
  `bd-forptn-`, whose rotation would sweep it). The door is GET-only with **mandatory `from`/`to`**
  and tells "BD has not uploaded that day" apart from "H&C bought nothing". No shop code or name
  ever crosses, in the response or in the stored blob. 🔓 `FEEDS.sales.open` is `true` since
  14 Dec 26 — Choice confirmed the 10 field names in writing, twice. See the 💰 section above and
  `tools/partner-choice/FIELDS-SALES.md`.
  🔑 Since 15 Dec 26 the body-builder is **exported as `salesBody(from,to,listFn,fetchFn)`** so BD's
  own ⚖️ comparison screen can read the same blob through `api/ptnpull.js?act=sellin` — **two
  callers, one reader**, because the stored shape has exactly one owner. ⚠️ The gates stay in
  `run()`, not in `salesBody`: the two callers are authenticated differently. It also owns
  **`dateOk`** — a `from`/`to` must be a **real calendar date**, not merely `YYYY-MM-DD`-shaped:
  `2026-13-40` passed the old regex and `Date.UTC` rolled it to 2027-02-09 **silently**, so the door
  answered 200 for a range nobody asked for — the very thing rule 22 exists to prevent, and the
  `ymdReal` bug of `parseDrop` wearing a new hat.
- `api/ptnpromo.js` + the `feed:"promo"` branch of `api/ptnpub.js` — the two halves of the
  **`promo` feed ของบีดี** (ขาออก): the promotions **BD buys from Unilever** per code per order
  round, ⛔ not the promotions BD gives Choice. The publisher rebuilds each row **field by field
  from an allow-list**, forces the round from the server so one blob can never mix rounds, clears
  every term field on a `has_promo:false` row (a contract that contradicts itself is the one thing
  that must not ship), and writes **one blob per round** under `FORPRO_PREFIX` = `bd-forpro-`
  (⛔ never `bd-forptn-`/`bd-forsal-`/`bd-ptn-`). The door is GET-only, takes **`?round=` and
  ⛔ no `from`/`to`**, and answers **404 with `rounds_available`** for a round BD does not hold
  rather than the nearest one. 🔓 `FEEDS.promo.open` is `true` since 14 Dec 26 — Choice confirmed
  the 26 field names in writing after reading BD's own source. See the 🎁 section above and `tools/partner-choice/FIELDS-PROMO.md`.
- **`api/ptnpull.js`** — **the only line of BD that fires OUT**, to Choice's own feeds, and caches
  them under `PTN_PREFIX` = `bd-ptn-` (one blob per feed) with its rate-limit marker under
  `PTNMK_PREFIX` = `bd-ptnmk-`. GET only, any logged-in BD account (the page calls it
  fire-and-forget after drawing, like `bdHealGo` — `bdPtnGo` in the template, the call injected by
  `build.cjs`). Missing env ⇒ **501 naming the variable, never its value**; the token goes in the
  `Authorization` header and ⛔ never in the URL; it reads Choice's `meta` first and ⛔ never calls
  a feed that is not `open`; it pulls at most once per 10 minutes; it honours `Retry-After` on a
  429; it keeps their 404 / 503 / 401 / a dead connection apart; it ⛔ **computes nothing** (the
  suite compares the stored rows with what the feed sent, character for character); it strips and
  reports end-customer personal data before storing; a non-200 ⇒ **the previous mirror is kept**;
  and it ⛔ never touches `bd-data-*` or `mergeState`. See the 🔌 section above.
  Its `?act=read` branch is what the **🤝 คู่ค้า Choice** tab reads (tab `ptn`, in the 📎 อื่น ๆ
  bucket and on the admin site, `role:"manager"`, read-only): it fires nothing outward, returns the
  three mirrors plus **Choice's own `meta`** (so the screen reads each feed's rules from
  `meta.*_basis` instead of reprinting them) and the outbound env as **booleans only**. See the
  🤝 section above for the tab's own rules.
  Its **`?act=sellin&from=&to=` branch** is the other half of ⚖️ เทียบ sell-in / sell-out: BD
  reading **its own published sell-in** (`FORSAL_PREFIX`), which until 15 Dec 26 was reachable only
  through the partner door. It fires nothing outward, takes **mandatory `from`/`to`** (rule 22
  applies to BD's own screen too), and 🔑 **builds its answer with `salesBody` imported from
  `api/ptnsal.js` — the very function the partner door uses**, never a second reader of the stored
  shape. ⚠️ Its gates are deliberately a different set: the caller is a logged-in BD account, not
  `PARTNER_TOKEN_IN`, and it **does not check `FEEDS.sales.open`** — that switch governs whether
  *Choice* may pull, not whether BD may look at its own data. See the ⚖️ section above.
- `api/pjpvisit.js` — a salesperson records one visit to one shop on one day. Writes exactly
  `PJP.done["outlet|date"] = {v, by, at, tx?, f?}` (the tick, the note and the things to chase
  next time, all one record), checks the shop really is on that rep's route that day against the
  STORED plan (never the payload), takes `f` only from the known flag keys, and stores an erase
  as `v:0` rather than deleting the key.
- `api/plan.js` — a salesperson adds / edits / ticks off one planner task. Like
  `api/leadstatus.js` it writes exactly one key per call (`PLAN.items[id]`, `PLAN.done[id|date]`
  or `PLAN.del[id]`), decides ownership from the token and never accepts a whole state.
- `api/leadstatus.js` — a salesperson reports progress on a shop assigned to them.
  On that tab each shop also has copy / save-CSV / save-photo buttons so the rep can hand the
  shop straight to the admin who opens the customer account. Download filenames must stay
  ASCII (`fnAscii`) — Chromium drops a non-ASCII `a.download` name *and its extension*; see
  `HANDOFF.md` §5.
- `api/heal.js` + `lib/heal.js` — the unattended recovery: it reads the 8 rolling backups, finds
  the hand-typed keys that are missing from the current state and not under a tombstone, and writes
  them back **through the journal**. No button anywhere; the page calls it after it has drawn.
  Every rule and every exclusion is in the 🛟 section above — read it before touching `HEAL_MAPS`.
  `api/restore.js` is the same job done by hand, unhooked from the screen but still working.
- `lib/archive.js` + the `snapPut` half of `lib/snapshot.js` — the 🗄 dated vault (`bd-arch-*`)
  that the daily saves cannot evict, and the one function all 8 write paths go through. Read the
  🗄 section above before touching the retention rule.
- `api/status.js` — read-only dial for 🛡 ความปลอดภัยข้อมูล: snapshot size, journal count, backups,
  the vault's dates and the measured growth per month. Manager only. It must **never write**, and
  every number must keep coming from the blob listing (no state download), or opening the page
  starts costing bandwidth.
- `lib/auth.js` — token sign/verify. `lib/snapshot.js` — the one shared blob-read walk
  (`newestReal`) + `looksEmpty`, used by `data`, `save` and `request` so they cannot drift.
  `seed-data.json` — bundled starting data (used until the
  first real upload; **read-only — never written back to the blob**). Note: `package.json` has
  `"type":"module"`, so the build script must stay `.cjs` (CommonJS) while `api/*.js` are ESM.

## How data gets in
The manager/admin uploads Excel files via the in-app upload buttons (🛒 order form, Drop report,
stock, daily/monthly sales, KPI, master, by-store, analytics). Filenames carry the date
(e.g. `Drop 25072026.xlsx`, `BD_250726.xlsx`). Parsers key data by date/month/line so uploads
merge rather than replace.

**🔤 Every reader finds its columns through `hdrFind`/`hdrIx`** (`hdrNorm`: trim, collapse
whitespace including ` `, lowercase), because dcode does not spell its own headers the same way
twice: its two Order Allocation exports of the same report differ only in `Product Code` vs
`Product code` and `Sale Order (PC)` vs `Sale order (PC)`, and that alone made one of them throw
"ไม่พบหัวตาราง" and store nothing. **The rule it relaxes is case and nothing else** — the match is
still against the **whole cell, never a substring** (`pjColEq`, `dsColOf` and `cstExRead` document
why that matters: `(Outlet Code)` sits inside `(Outlet Ship To Party Code)`, and `ผู้สั่งซื้อ` inside
`ผู้สั่งซื้อ (ID)`), a header that is genuinely missing still **throws and stores nothing**, and
columns are still never found by position. Measured on the owner's two real files: no two headers
collide once case is ignored, so no column can be picked by mistake.

**BD moved to the dcode system in Nov 26 (`DCODE_START`, recorded at the owner's request so no
report claims a shop "did not buy" in a period that has no dcode data), so several files now have
two formats each** and both readers must keep working (`STOCKD.src` / the daily log line say which
was read; PSI says it in the log and on the page; the allocation log names the flavour). Each new
reader is picked by a header the old file does not have, finds every column by **header text**
(never a fixed index), and **throws without storing anything** if a header it needs is gone — see the
สต็อก section above for `parseStockDcode`, the 📥 section for `parsePSI`'s two formats, the
ออเดอร์พิเศษ section for the two Order Allocation exports, and below for `parseDailyDcode`.
`parseDaily` dispatches to **`parseDailyDcode`** when the header row carries `(PJP Code)` and
`(NIV)`. dcode's daily file (`Sales_16-17112026.xlsx`, sheet `Export`, 49 columns) is a
**line-item bill list covering a date RANGE**, not one day, and the eight fields the dashboard
uses map one-to-one onto the old file's fixed columns — the map is in the comment above
`parseDailyDcode`, keep it in sync. Five things are easy to get wrong:
**the money is `(NIV)`** (after every discount, before VAT — the old file's `r[15]`, stored as
`niv`; `(GSV)` and `(Total Amount)` are also in the file and would both be wrong);
**the date is `(Invoice Date)`, not `(Sales Order Creation Date)`** — dcode filters the export by
invoice date (it says so in the file's last row), so a bill created on another day would otherwise
be filed under a date the file does not cover and overwrite that day;
**`(PJP Code)` 209697 is the line the whole app stores as `2096_97`** (KA97 — `FOCUS_MAP`,
`FOCUS_ORDER`, `lib/accounts.js`, every stored month), so `dsLineKey` maps it back or KA97's sales
appear as a brand-new line and its own rep cannot see them;
**the last row is `Applied filters: …`, not data** (it records the range and is reported, not read);
and because a dcode export **can be filtered**, the reader writes
**per line and per shop, never "wipe the whole day"** — a file holding one line must not delete the
other eleven lines' sales for that day. What it keeps instead of deleting is **reported** in the
upload log, as are an unknown PJP code (kept under that code), a rep name that disagrees with
`DATA.lines[].name` (never overwritten — CT12 changed rep), a document type other than `Sales`,
and a last day equal to today (the export may be mid-day, so re-upload after the day closes).
`DATA.lines[].emp` is filled only when empty. Prove it with
**`node test/browser/dailydc.test.cjs`** (32 checks, self-contained with made-up figures; 35 with
the real file via `DCODE_DAILY=/path/Sales_....xlsx`, which never enters the repo — the repo is
public, so never commit the depot's real revenue).
**🧩 …so November 2026 is HALF IN EACH SYSTEM, and the two sources are ADDED, never compared**
(measured 10 Dec 26, when the owner asked how much of one product code had sold since October and
the two files disagreed on November). The old system's report — `0ANALYSIS_PATTERN*.xls`, titled
`Daily Sales Summary Report`, the file `parseAnalytics` reads — **stops at 16 Nov**, and dcode's
daily file starts at `DCODE_START` **17 Nov**. So a product that sold in both halves reads as two
different answers, and the honest total is their sum. **Prove the seam from the company totals, not
from one product**: the old report's November NIV plus dcode's 17–30 Nov NIV lands within ~2.5% of
the old report's own October, while the old November on its own falls ~37% short of it — so the
sum is the month and the old report alone is not.
Three rules: ⚠️ **15–16 Nov is in BOTH** (dcode's first export reaches back two days), so before
adding, check whether the code has a bill on those two days — for the code measured it had none, so
there was no double count, but another code can; the old report carries **`Sale Quantity in PC` and
`NIV` only, no CS column**, so cases must come from the pack size (`spPsOf` → the dcode file's own
`Pack Size`, or the `P12X6X80G` in the product name), never guessed; and its **product names are
English** (`KNORR CUBE SHITAKE (VOS)`) while dcode's are Thai — the join is the **product code**,
which is identical in both, so never match these two sources by name.
🚫 The measured figures themselves stay out of this repo: they are shop-level customer data and the
repo is public. Re-measure from the owner's own files, which he re-attaches each session.
**🎯 The monthly TARGET file is now dcode's too, and it is split by product category**
(`parseSmTarget`/`SMT_H`/`smIsFile`/`smMonth`, section **`SMTGT`**, tab **`butgt` 🎯 เป้ารายหมวด**).
The owner sent `Salesman_BU_Brand_Target_Achievement_N.xlsx` on 9 Dec 26: *"อีกหนึ่งไฟล์ที่ไม่ได้อัพ
เลยในระบบ dcode คือ target และยอดขายรายเดือน ตอนนี้จะถูกแบ่งเป็นตามหมวดสินค้าในแต่ละเซลล์รายสาย
ช่วยปรับไฟล์ที่อัพโหลดใหม่เป็นไฟล์นี้ แล้วตรวจสอบยอดขายในเดือนนี้ว่าตรงกันกับยอดขายในรายเดือนไหม"*.
`parseMonthly` dispatches on the headers **`Salesman Sales Target` + `Business Group`**, which the
old file has neither of, so **the old monthly file still reads exactly as before** (the two-format
rule). 📏 Measured on his real file before anything was written (1 sheet `Export` · 23 columns ·
44 rows + 1 `Applied filters:` row): **11 lines × 4 Business Groups = 44 rows, `(PJP Code|Business
Group)` unique 44/44**; the 4 groups are BEAUTY & WELLBEING · FOODS · HOME CARE · PERSONAL CARE;
**`Achieved %` equals achieved ÷ target on all 44 rows** (0 differences) — but it is still read from
the file, never recomputed (the NTT rule); `Achieved Status` is `r`/`g`, stored verbatim so an
unknown value is reported rather than mapped (the `poClosedKind` rule); and `Salesman Team Type`,
`…Description` and `Sales Group` are **empty on every row**.
⛔ **Three things to say plainly rather than guess at.** ① **The file carries no month at all** —
`Month` reads `Current Month`, `Quarter` reads `Current Quarter` and the last row says `month is
Current Month`, i.e. a relative filter, not a date. `smMonth` therefore takes the **filename** →
the `Applied filters:` row when it names a real month → **this month through `ymOf`** (never
`toISOString`: the depot is UTC+7, and at 03:00 Bangkok on the 1st a UTC read is a whole month out),
and the upload log **always says which rule it used** plus how to override by naming the file
(ไม่รู้ ≠ เดา). ② **The filename says `BU_Brand` but there is no brand column** — only
`Business Group`, so the split stops at the category; never invent a brand level. ③ **It holds
11 lines, not 12** — `209698` (KA98) is absent, which is reported, never filled in.
**Storage is its own section, and that is the whole point**: `SMTGT.rows["YYYY-MM|line|BU"]` +
`SMTGT.meta["YYYY-MM"]`, both `keyMerge`d in `api/save.js`. 🚫 **Never move the category split onto
`DATA.monthly`** — that map is `keyMerge`d **per month**, so it replaces a month's whole record and
a tab open since before the upload would blank the split with its next ordinary save (the
`mergeOrderDay` lesson of 3 Dec). What **does** go into `DATA.monthly[m][line]` is `target`/`niv`
summed over the 4 categories, so every existing page works at once; lines the file does not carry
are **kept and reported** (the `parseDailyDcode` rule), and a filtered export writes only the keys
it holds. Measured: 44 rows ≈ 3 KB a month (the whole file is 5 KB), the same order as `PSI`, so it
lives in the main snapshot — `savesize` counts the synced sections (23 → **24**).
**The page answers the owner's second question live** (`smAgg`/`smSys`/`smChkHtml`): the file's own
*ทำได้* against the month's NIV the app itself adds up from `DATA.daily`, with the difference and
**how many days of daily sales are actually uploaded** — because the file is month-to-date from
dcode while our daily data covers only what has been uploaded, so the two agree only when they
cover the same days. A month with **no daily file reads "เทียบไม่ได้ · ไม่ได้หมายความว่ายอดเป็น 0"**
and the per-line cell says *รอไฟล์ยอดขาย* (ไม่รู้ ≠ ศูนย์). The tab is in the 📊 ยอดขาย group,
**everyone opens it** (a rep must see their own category targets, and their line sorts first) and it
is **read-only** — the suite asserts the state is byte-identical and nothing is posted after every
month step.
**🚫 There is nothing to press on it, and that is an instruction** (owner 9 Dec 26, an hour after it
shipped: *"เอาปุ่มออก ผมไม่ต้องการปุ่มอะไรยุ่งยากในเวปแล้ว แค่ใส่ไฟล์ทุกเดือนก็พอ"*). The first
version hid each line's 4 categories behind a tap-to-expand; they are now **banded rows right under
their own line** (`.bt-lh` + `.bt-bu`, one flat table, 11 lines × 4 categories always visible), and
the only controls left are the ◀ ▶ month steppers. Same lesson as the 🛟 restore box and the
📊 drift table: **hidden behind a press is the thing he objects to, long is not** — the suite asserts
`tr[onclick]` is 0, that the buttons on the page are exactly `◀ ▶`, and that the rows come out
line → its categories → next line.
**📅 …and the cross-check must name the days it is missing, not leave him to work out a 22% gap**
(`smSys`'s `miss`, `.sm-miss`). Measured on his own two files the same day: the target file says
฿6,266,010 for December to date while the app added up ฿4,860,785 — and **the whole difference is
1–2 ธ.ค.**, which his daily file does not contain because dcode's own filter line reads
`Ref_InvoiceDate is on or after 03/12/2026`. The band therefore lists the month's working days with
no file (**skipping Sundays — measured: 6 ธ.ค. 26 is a Sunday with no invoicing at all**) and says
the difference above is those days' sales. 🔑 **The same measurement settled which money column the
file's `ทำได้` is: NIV, not GSV** — GSV for just 5 days (฿7,457,682) already exceeds the target
file's whole-month-to-date figure, which is impossible, so the page compares the right column.
⚠️ `.sm-band>div` needs `overflow-wrap:anywhere`:
dcode's filename is one unbroken token and pushed the band **20px past the card edge at 390px**
(the test caught it, not a reading). Prove it with **`node test/browser/butgt.test.cjs`** (58 checks,
self-contained with made-up codes and figures; 53 with the owner's real file via
`SMTGT_FILE=/path/Salesman_BU_Brand_Target_Achievement_1.xlsx`, which carries the depot's real
revenue and never enters the repo — the real-file block sums the file itself in node and compares,
so no figure of his is committed) plus TEST 38 of **`merge-safety`** (422).
⚠️ Verified by reverting each of the 20 guards: the dispatch fails 41 checks, `dsLineKey` 2, writing
per key 2, filename-first 13, the `Applied filters` month 1, `ymOf` 1, the missing-header throw 3,
skipping the filter row 1, the no-category rule 1, keeping the other lines' targets 1, the
month-source note 1, "no daily file = cannot compare" 1, categories shown without a press 4,
`upDone` 2, `fmtMonth` tolerating a blank 1, the missing-days band 2, skipping Sundays 3, the 390px
filename wrap 1, the `upSniff` entry 1 and `keyMerge` in `api/save.js` 3. ⚠️ Two sibling suites count things
and moved with this: `savesize` (24 synced sections) and `dcode` (the ยอดขาย group's sub-tabs).
⚠️ A suite that dies mid-way hides every later check — the fragile dereferences here were made
defensive so a reverted guard **reports** instead of crashing, which is what turned "0 — no test
covers this" into "35 checks fail".

`parseOutlet` **and** `parsePJP` both dispatch to **`parsePjpDcode`** when the header row carries
`Section Code`, because dcode merges Master Outlet and the PJP plan into **one file**
(`Outlet_Master__PJP_Report.xlsx`) — either upload button takes it, and both old files still work.
That file has **no date column at all**: the visit day is encoded in `Section Code`
(`SC209616F204` → last 6 = line `16`, round `F2`, **day slot `04`**) and cross-checked against
`Section Name` (`209616_THU`). Slots 01-06 are Mon-Sat of week 1, 07-12 of week 2, and the calendar
anchor is **the first Monday of the month** — both facts measured, not guessed: the three encodings
agree on **2,888 of 2,888 real rows** (the other 12 are `SCDUMMY02096`, a fake outlet, which must be
dropped), the line matches the sales file on **86 of 86 billed shops**, and 61 of the 83 shops billed
on Monday 16 Nov sit in slot 12 = **Saturday 14 Nov** (the go-live backlog), which the first-Monday
anchor predicts exactly and the alternative anchor does not. `F<N>` means **N visits a month, so
repeat every 28/N days** (`pjStepOf`): F2 → the existing +14 rule, capped at **2 rounds = 24 days a
month** (never invent a +28 round — report the uncovered working days instead), while the telesales
line (`TL_HPC_219`, F4, 689 shops over slots 01-06 only) repeats **weekly** or half the month would
be empty. The file has no visit-order column either, so row order is the order. Rules, the full
validation and what the file is missing: `HANDOFF.md` §5. The rep's page also lists
**🛑 ร้านที่ยังไม่มีบิลเลย** (`pjNoBuy`), which counts only from `DCODE_START` onward and takes the
shop list from `PJP.out`, not from that day's plan. Prove it with
**`node test/browser/pjpdc.test.cjs`** (36 checks; 38 with the real file via `DCODE_PJP=...`, which
holds real customer names and never enters the repo).

## Working style
Make small, verifiable changes. After editing the template, run `node build.cjs` and confirm it
prints `OK server bytes=...` with no `ANCHOR NOT FOUND`. Commit template + `public/index.html`
with a clear message, push `main` (that is the deploy). Report back in Thai: what changed, and to
test the live site in ~1 minute. For anything touching `api/save.js` data merging, double-check
old data cannot be lost before pushing.

## 🏭 แปลนคลังพาเลท — โกดัง 12 · 13 · 14 (2 ม.ค. 70)

เจ้าของส่งใบโจทย์ `BD-WAREHOUSE-BRIEF.md` มาให้ทีมโค้ดฝั่งบีดี: ทำผังพาเลทของโกดังบีดี
ตามแบบ "แปลนคลัง" ที่ฝั่ง Choice ใช้อยู่ ทีมคลังบีดีจะได้รู้ว่าของแต่ละแบรนด์วางอยู่ช่องไหน

### ทีมคลังทำได้แค่ 3 อย่าง (ตามใบโจทย์ ห้ามเพิ่มปุ่มเกินนี้)
1. สร้างแบรนด์ใหม่ (ชื่อ + สีป้าย)
2. ใส่ขนาดสินค้า + จำนวนลังของทั้งพาเลท
3. ย้ายพาเลทไปอีกช่อง

### 🔁 โครงรอบสอง (เจ้าของสั่งแก้วันเดียวกัน หลังเห็นของจริง)
1. **แนวตั้ง (column) = แถวพาเลท A B C D** · **แนวนอน (row) = ล็อก 1–6** ⇒ แถวละ 6 ล็อก
2. **เลิกใช้คำว่า "ทางเดิน"** บนหน้าจอ
3. **กดสลับดูชั้น 3 / ชั้น 4 ทีละชั้น** (รอบแรกซ้อนสองชั้นในช่องเดียว มองยาก)
4. **เอาโกดัง 15 ออก** จากหน้านี้ (เป็นของฝั่ง Choice)
5. **เลือกสินค้าจากรหัสในไฟล์ของ dcode ได้** แล้วใส่จำนวนลัง — แต่ในช่องบนผังขึ้นแค่
   **โลโก้ · ปริมาตร · จำนวน** เท่านั้น

### โครงผัง — อะไรวัดมาแล้ว อะไรยังเดา
| เรื่อง | สถานะ |
|---|---|
| โกดัง 15 (ของ Choice) กว้าง 14.00 ม. × ลึก 18.67 ม. | **วัดแล้ว** |
| แถวพาเลท A B C D เป็นแนวตั้ง · แถวละ 6 ล็อก นับ 1–6 ลงมา | **เจ้าของสั่ง 2 ม.ค. 70** |
| ~~12 เป็นผังพลิกของ 13 · 14 เป็นผังพลิกของ 15~~ **เลิกพลิกแล้ว** | **เจ้าของสั่งกลับ 2 ม.ค. 70** |
| ใช้แค่ **ชั้น 3 และชั้น 4** | **วัดแล้ว (ใบโจทย์)** |
| หนึ่งโกดัง = 4 แถว × 6 ล็อก × 2 ชั้น = **48 ช่อง** (ชั้นละ 24) | คิดจากข้อบน |
| ขนาดจริงของโกดัง 12 · 13 · 14 | ⚠️ **ยังไม่รู้ — ยืมของ 15 มาก่อน** |
| ชั้น 1–2 เคยวางของไหม | ⚠️ **ยังไม่รู้** |

ตราบใดที่ `cfg.dimKnown` ยังไม่เป็นจริง หน้าจอจะขึ้นป้าย "📐 ขนาดของโกดังหลังนี้ยังเป็น **ค่าประมาณ**"
ค้างไว้ตลอด พร้อมบอกว่า **ตำแหน่งพาเลทในผังถูกต้องอยู่แล้ว** (คนอ่านจะได้ไม่เข้าใจผิดว่าข้อมูลเพี้ยน)
ผู้จัดการใส่ขนาดจริงเมื่อไหร่ป้ายหายเอง — ⛔ ทีมคลังแก้ขนาด/โครงผังไม่ได้ (act `cfg` = manager เท่านั้น)

### 🔄 เลิกพลิกผังซ้าย-ขวา (เจ้าของสั่งกลับ 2 ม.ค. 70)
ใบโจทย์รอบแรกสั่งว่า **12 พลิกกับ 13 · 14 พลิกกับ 15** (ผังแม่ชุดเดียวแล้วพลิกเอา)
เจ้าของเห็นของจริงบนหน้าจอแล้วสั่งกลับ: *"คลัง 12 14 ไล่ ABCD จากซ้ายไปขวาเหมือนคลัง 13"*
⇒ เอา `WH_MIRROR` / `WP_MIRROR` / `isMirrored` / `gridOf().mirror` **ออกหมด** ไม่เหลือโค้ดตายไว้
**การพลิกเคยเป็นเรื่อง "ภาพที่วาด" ล้วน ๆ ไม่เคยแตะรหัสช่อง เอาออกจึงไม่มีข้อมูลหายแม้แต่ช่องเดียว**
⛔ **ห้ามเอาการพลิกกลับมาโดยไม่ได้สั่ง** — `test/wplan.test.mjs` §① และ `test/browser/wplan.test.cjs` §①
เฝ้าว่าทั้งสามโกดังต้องเรียง `A,B,C,D` เหมือนกันหมด และในหน้าเว็บต้องไม่มีคำว่า `WP_MIRROR` หรือ `reverse`

### รหัสช่อง
`13-A3-4` = โกดัง 13 · **แถว A** · **ล็อก 3** · **ชั้น 4**
⚠️ ในโค้ดเรียก `col` (แถว A–D) · `lock` (1–6) · `level` (ชั้น) — **ห้ามเรียกอะไรว่า `row` เฉย ๆ**
เพราะบนหน้าจอ row หมายถึงเลขล็อกไปแล้ว `test/wplan.test.mjs` §② เฝ้าข้อนี้อยู่

### 🔎 เลือกสินค้าจากรหัส (รอบสอง)
ช่องค้นในแผงกรอกดึงรายชื่อจาก **`ISL.rows`** (ไฟล์ Inventory Summary Listing — มีรหัส ชื่อ และขนาดบรรจุ)
แล้วเติมด้วย **`MASTER.items`** (Product Master — รหัส→ชื่อ) พิมพ์รหัสหรือชื่อก็ค้นได้
กดเลือกแล้วระบบ **อ่านแบรนด์จากชื่อสินค้า** (`brandFromName`) และ **อ่านปริมาตรจากชื่อ** (`volOf`) ให้เอง
เดาไม่ออกคืนค่าว่าง ไม่เดามั่ว — คนกรอกแก้ทับได้เสมอ

#### 🇹🇭 ชื่อสินค้าในไฟล์จริงเป็น "ภาษาไทย" (แก้ 2 ม.ค. 70 รอบสาม)
เจ้าของส่งภาพหน้าจอจริงมาให้ดู รูปแบบชื่อเป็นแบบนี้ (ตัวอย่างสมมุติ เลี่ยงรหัส/ชื่อจริง — repo นี้ public)
`TST-05 โอโมน้ำยาล้างจานสูตรทดสอบ12X3X400มล`
ตัวอ่านรอบแรกอ่านแต่อังกฤษ ⇒ **เดาไม่ออกสักตัว ต้องกดเลือกแบรนด์เองทุกครั้ง** แก้ด้วยสองตาราง
- `BRAND_TH` (lib) / `WP_TH` (หน้าเว็บ) — คำอ่านไทย → ชื่อแบรนด์ เช่น `โอโม → OMO`
- `VOL_TH` / `WP_VTH` — หน่วยไทย → หน่วยสั้นอังกฤษ `มล→ML · กรัม→G · กก→KG · ลิตร→L · ซีซี→CC`
  เรียงคำ **ยาวก่อนสั้น** เสมอ ไม่งั้น `กรัม` โดน `ก.`/`กก` ชิงไปครึ่งคำ และ `มิลลิลิตร` โดน `ล.` ชิง
  จงใจแปลงเป็นหน่วยอังกฤษ เพื่อให้ทั้งผังใช้หน่วยชุดเดียวกัน ไม่ใช่ครึ่งไทยครึ่งอังกฤษ
⚠️ คำอ่านพวกนี้ **สะกดตามที่เจอบ่อย ไม่ใช่ตารางทางการของยูนิลีเวอร์** — ในไฟล์สะกดไม่ตรง = เดาไม่ออก
คืนค่าว่าง ⛔ ห้ามเดามั่ว · `test/wplan.test.mjs` เฝ้าว่าทุกคำอ่านชี้ไปแบรนด์ที่**มีไฟล์โลโก้จริง**

#### 🏷 ไม่ต้องให้คนกดเลือกแบรนด์ (เจ้าของสั่ง 2 ม.ค. 70 · ย้ำอีกรอบวันเดียวกัน)
*"ถ้าระบบใส่โลโก้อัตโนมัติ ให้เอาปุ่มออกไปเลยไม่ให้งง"*
`WP_BRAUTO` = แบรนด์ตอนนี้มาจากการอ่านชื่อสินค้า · `WP_BROPEN` = คนกด "เปลี่ยนแบรนด์" แล้ว
- **มีแบรนด์อยู่แล้ว ไม่ว่าจะมาทางไหน** → โชว์โลโก้ + ชื่อแบรนด์ + ปุ่ม "เปลี่ยนแบรนด์" **ไม่กางปุ่มสีมาให้งง**
- **ยังไม่มีแบรนด์เลย** (เปิดมาใหม่ + อ่านชื่อสินค้าไม่ออก) → กางปุ่มให้เลือกเอง ⛔ **ห้ามปล่อยให้ตัน**
- ข้อความ "อ่านจากชื่อสินค้าให้แล้ว" ขึ้น **เฉพาะตอน `WP_BRAUTO` จริง**
  ⛔ แบรนด์ที่ค้างมาจากช่องก่อนหน้าแล้วบอกว่าอ่านให้ = โกหกคนใช้ มีด่านเฝ้าข้อนี้อยู่

#### 🪧 ป้ายใหญ่ "กำลังดูคลังไหน ชั้นไหน" (`wpNowBar` · `.wp-now`)
ปุ่มเล็ก ๆ ด้านบนอย่างเดียวไม่พอ ทีมคลังยืนดูห่าง ๆ — ป้ายกลางจอ เปลี่ยนตามทั้งโกดังและชั้น
เจ้าของสั่งซ้ำวันเดียวกันว่า *"ทำให้มันชัดกว่านี้ มีสีกรอบ สีพื้น สีตัวอักษรที่เตะตากว่านี้"*
⇒ **พื้นน้ำเงินทึบ + กรอบ 3px + ตัวอักษรขาว 32px** · ด่านวัด **อัตราส่วนความต่างสี ≥ 4.5:1** จริง ๆ
ไม่ใช่แค่เช็กว่ามีสี · `print-color-adjust:exact` ไว้ให้พิมพ์ออกมาเห็นพื้นสี
**ไม่ได้อยู่ใน `@media print` ที่ซ่อน** เพราะกระดาษต้องบอกด้วยว่าเป็นผังของคลังไหนชั้นไหน
แต่ตอนพิมพ์สลับเป็น **กรอบดำบนพื้นขาว** จะได้ไม่เปลืองหมึก
⛔ **ไม่มีรหัส/ชื่อสินค้าจริงฝังในโค้ดเลย** รายชื่อมาจากไฟล์ที่อัปขึ้นระบบตอนรันเท่านั้น (repo นี้เป็น public)
ยังไม่ได้อัปไฟล์ = ช่องค้นบอกตรง ๆ ว่า "ยังไม่ได้อัปไฟล์สต็อก — พิมพ์ปริมาตรเองด้านล่างได้"

ในช่องบนผังขึ้นแค่ **โลโก้ (`BRAND_LOGO` → `public/img/brand/`) · ปริมาตร · จำนวนลัง**
แบรนด์ที่ทีมคลังสร้างเองไม่มีไฟล์โลโก้ → ขึ้นป้ายสีแทนรูป จะได้ไม่เห็นรูปแตก
(ถ้าไฟล์โลโก้โหลดไม่ขึ้นจริง ๆ เบราว์เซอร์จะโชว์ `alt` คือชื่อแบรนด์แทน — วัดแล้ว 2 ม.ค. 70)

### ไฟล์
| ไฟล์ | หน้าที่ |
|---|---|
| `lib/wplan.js` | ตัวคิดล้วน ๆ — รหัสช่อง, การพลิก, `caseNum` (ไม่รู้ ≠ 0), ย้าย/ล้าง/สร้างแบรนด์, สีป้าย 9 แบรนด์, ตารางโลโก้, `brandFromName`, `volOf` |
| `api/wplan.js` | **ประตูเขียนของทีมคลังโดยเฉพาะ** — POST อย่างเดียว · role `wh` หรือ `manager` · act `pallet`/`clear`/`move`/`brand`/`cfg` |
| `dashboard_template.html` | หมวด 🏭 แปลนคลัง → แท็บ ผังพาเลท (`role:["wh","manager"]`) ใต้ปุ่มใหญ่ 🛒 ซื้อเข้า ต่อจากสต็อก |
| `api/save.js` | บล็อกรวม `WPLAN` + ชื่อ `WPLAN` ใน `return {}` (ขาดชื่อนี้ = แปลนทั้งคลังหายเงียบ ๆ ทุกครั้งที่ผู้จัดการเซฟ) |

⛔ **ห้ามแก้ `api/save.js` ให้รับ role `wh` เด็ดขาด** — `api/save.js` เขียนทั้งก้อนข้อมูล
ทีมคลังต้องเข้าทางประตูแคบ `api/wplan.js` เท่านั้น (แบบเดียวกับ `api/spord.js` และ `api/promo.js`)

### ข้อมูลหายไม่ได้
ล้างช่อง = เขียน **tombstone** ใน `del` ไม่ได้ลบของจริง · ย้าย = เขียนปลายทางก่อนแล้วค่อยทำ tombstone ต้นทาง
(จำนวนพาเลทก่อน-หลังย้ายต้องเท่าเดิมเสมอ) · ปลายทางที่มีของอยู่แล้ว **ย้ายทับไม่ได้** ต้องเอาของออกก่อน ·
`newestReal` อ่านของเก่าไม่สำเร็จ = **ตอบ 503 ไม่เขียนอะไรเลย** · ทุกคำสั่งลง journal (`jrnDiff("WPLAN",…)`)
⚠️ `moves` (ประวัติการย้าย) ไม่ได้ลง journal — แต่ **ตำแหน่งลง** ฉะนั้นเรื่อง "ของอยู่ตรงไหน" ไม่มีทางหาย

### ⛔ สี่ข้อห้ามของระบบนี้ (จากใบโจทย์)
1. ห้ามมีต้นทุน ราคาซื้อ ราคาขาย หรือมาร์จิ้นในระบบนี้เด็ดขาด
2. ห้ามมีข้อมูลลูกค้าปลายทาง (ชื่อ ที่อยู่ เบอร์ เลขคำสั่งซื้อ)
3. ห้ามเขียนรหัสผ่านจริงลงโค้ดหรือเอกสาร — repo นี้เป็น public
4. ห้ามก๊อปโครงผังไว้สี่ชุด — โครงอยู่ที่ `WPLAN_DEF` ที่เดียว แล้วพลิกเอา

### ล็อกอินทีมคลัง — มีอยู่แล้ว ไม่ต้องทำใหม่
ใบโจทย์ §⑨ ขอให้ทำ `wh1`…`wh4` พร้อมตัวแปร `WH_PASSWORD_1`…`4` — **ของเดิมมีอยู่แล้วตั้งแต่ 18 พ.ย. 69**
เป็น role `wh` สิทธิ์เท่ากันทั้งสี่ และรหัสผ่านตั้งผ่าน `PASS_<USER>` (ไม่ใช่ `WH_PASSWORD_n` อย่างที่ใบโจทย์เดา)

### เทสต์
| ชุด | วัดอะไร |
|---|---|
| `test/wplan.test.mjs` (114 ข้อ) | ตัวคิด — §①–⑥ คือหกข้อที่ใบโจทย์สั่งเอง + รหัสช่อง/สีแบรนด์/โลโก้/อ่านแบรนด์-ปริมาตร/กฎ repo public + เทียบโค้ดในหน้าเว็บกับ lib |
| `test/browser/wplan.test.cjs` (89 ข้อ) | หน้าจอจริง — ผังชั้นละ 24 ช่อง · หัวคอลัมน์ A B C D เหมือนกันทุกโกดัง · ล็อก 1–6 · สลับชั้นได้จริง · ค้นสินค้าจากรหัส · ในช่องมีแค่โลโก้/ปริมาตร/จำนวน · ไม่รู้ ≠ 0 · สามคำสั่งยิงถูกประตู · ใครเห็นได้บ้าง · ป้ายค่าประมาณ · ช่องพิมพ์ ≥ 16px ที่ 390px และ 820px |
| `test/merge-safety.test.mjs` TEST 40 (17 ข้อ) | ข้อมูลเก่าไม่หายตอนรวมสองเครื่องเขียนชนกัน (รวมรหัสสินค้าด้วย) |
| `test/archive.test.mjs` | `api/wplan.js` ต้องเรียก `snapPut(io,` เหมือนประตูเขียนทุกจุด |

ถอดด่านพิสูจน์แล้วทั้งหมด (รอบสอง): `lib/wplan.js` **10 ด่าน** · หน้าจอ **14 ด่าน** · merge 4 ด่าน
— ไม่มีด่านไหนที่ถอดแล้วเทสต์ยังเขียว และไม่มีด่านไหนที่ถอดแล้ว "ฆ่าทั้งชุด" แทนที่จะรายงาน

## ⏸ หน้าที่ "ปิดไม่ให้เห็น" ไว้ก่อน — ยังไม่ได้ลบ (2 ม.ค. 70)

เจ้าของสั่ง: *"เอากลุ่มพวกนี้ออกไปจากเว็บหน่อย ปัจจุบันไม่ได้ใช้อะไรเลย
จะเก็บไว้ก่อนก็ได้ หรือลบไปเลยก็ได้ เพราะเจนใหม่ได้ตลอด ลองดูความจุเอาละกัน
เดี๋ยวจะใช้งานค่อยกลับมาป้อนคำสั่งเพื่อดำเนินต่อ"* — สามอย่าง:
📊 วิเคราะห์การสั่งของ · 🗓 ปฏิทินงาน · หมวดคู่ค้า Choice ให้เหลือแค่สต็อกร้าน

### เลือก "ปิด" ไม่ใช่ "ลบ" เพราะอะไร — ตัวเลขที่วัดมา
| | ขนาด |
|---|---|
| ไฟล์ที่เสิร์ฟจริง (`public/index.html`) | 2,003 KB |
| โค้ด 📊 วิเคราะห์การสั่งของ (31 ฟังก์ชัน) | 18.1 KB |
| โค้ด 🗓 ปฏิทินงาน (57 ฟังก์ชัน) | 21.9 KB |
| โค้ดคู่ค้าสี่หน้าที่ปิด (13 ฟังก์ชัน) | 26.9 KB |
| **รวมถ้าลบทิ้งจริง** | **66.9 KB = 3.3% ของไฟล์** |

ลบทิ้งได้คืนพื้นที่แค่ 3.3% แต่ต้องไปแตะโค้ดที่พันกับเส้นทางบันทึกข้อมูล
จึงเลือก **คอมเมนต์บรรทัดที่ลงทะเบียนหน้าไว้เฉย ๆ** — และเพราะ `build.cjs`
ตัดคอมเมนต์ก่อนเสิร์ฟ บรรทัดที่ปิดไว้จึง **ไม่กินที่บนหน้าเว็บจริงเลยสักไบต์**
(ลองวัดแล้ว: 2,003.4 → 2,003.0 KB · ที่ลดคือข้อความหน้าล็อกอินที่ตัดคำว่า "ปฏิทิน" ออก)

### ⛔ ไม่มีข้อมูลหายแม้แต่ช่องเดียว
- **ไม่ได้แตะ `mergeState` ใน `api/save.js` เลย** — section `PLAN` ยังอยู่ในรายการ
  ⇒ ทุกครั้งที่ผู้จัดการเซฟ งานในปฏิทินที่เคยกรอกไว้ยังถูกเขียนกลับครบ
  (ถ้าเอา `PLAN` ออกจากรายการนั้นเมื่อไหร่ = งานปฏิทินทั้งหมดหายทุกการเซฟ ⛔ ห้ามเด็ดขาด)
- ไม่ได้แตะ snapshot / journal / archive / `PL_CAT` / ฟังก์ชันของหน้าพวกนี้เลย
- หน้าคู่ค้าเป็นหน้า **อ่านอย่างเดียว** ของสำเนาที่ `api/ptnpull.js` ดึงมา — ปิดการมองเห็น
  ไม่กระทบท่อ ไม่กระทบสำเนา และ `ptnLoad()` ยังทำงานเหมือนเดิม

### ปิดไว้ตรงไหนบ้าง (6 จุด ใน `dashboard_template.html`)
1. `TAB_GROUPS` กลุ่ม `order` — คอมเมนต์บรรทัด `{t:"pos",…}`
2. `TAB_GROUPS` — คอมเมนต์ทั้งบรรทัดของกลุ่ม `{k:"plan",…}`
3. `ADMIN_SITE_GROUPS` — เอา `"plan"` ออก
4. `PTN_SECS` — เหลือ `[["stock","📦 สต็อกร้าน Choice"]]` (ของเดิมห้าหน้าเก็บไว้เป็นคอมเมนต์ข้าง ๆ)
5. `PTNV.sec` — เปลี่ยนค่าเริ่มต้นจาก `"pipe"` เป็น `"stock"` (ไม่งั้นเปิดมาเจอหน้าที่ปิดไปแล้ว)
6. `ptnPaint()` — ซ่อนแถบปุ่มเมื่อ `PTN_SECS.length<2` (ปุ่มเดียวโดด ๆ คือขยะบนจอ)

พ่วงอีกสองจุดเล็ก: ชื่อที่แสดงของแท็บคู่ค้าเปลี่ยนเป็น **📦 สต็อกร้าน Choice**
(⛔ คีย์หน้ายังเป็น `ptn` เหมือนเดิม ห้ามเปลี่ยน) และข้อความใต้หน้าล็อกอินแอดมิน
ตัดคำว่า "ปฏิทิน" ออก เพราะกดเข้าไม่ได้แล้ว

### ▶️ จะเปิดกลับมาเมื่อไหร่ ทำ 2 อย่าง
1. เอาเครื่องหมายคอมเมนต์ออกจาก 6 จุดข้างบน แล้ว `node build.cjs`
2. ใส่คืนในด่านด้วย — **4 ไฟล์**:
   `test/browser/dcode.test.cjs` (3 บรรทัด: รายชื่อหมวดเว็บแอดมิน · รายชื่อหมวดเว็บหลัก 15→16 ·
   แท็บย่อยกลุ่ม order), `test/browser/ordhist.test.cjs` (1 บรรทัด),
   `test/browser/ptntab.test.cjs` (4 ข้อ), `test/browser/plan.test.cjs` (ตัวช่วย `bdg`)

### ด่านที่เฝ้าเรื่องนี้ไว้ (พิสูจน์ด้วยการถอดออกแล้ว ร้อง 10 ข้อ · ด่านตาย 0)
- `dcode` — รายชื่อหมวดทั้งสองเว็บ และ **เปิดหน้า `pos`/`plan` ตรง ๆ** เพื่อพิสูจน์ว่าโค้ดยังไม่พัง
- `ordhist` — กลุ่ม order เหลือ `order,ordhist,borrow`
- `ptntab` — เหลือแท็บย่อยหน้าเดียว · แถบปุ่มหาย · หน้าเทียบยังวาดได้ถ้าเปิดตรง ๆ
- `plan` — ครบ 107 ข้อเหมือนเดิม ตัวนับงานค้างยังถูกเฝ้าทุกข้อ (เทสต์สร้างที่ติดป้ายเอง)
