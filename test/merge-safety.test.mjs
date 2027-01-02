/* Data-safety test: proves old data survives mergeState after the PSTORE change.
   Loads the REAL mergeState/mergeRequests source out of api/save.js (imports and the
   HTTP handler stripped) so we test the shipped code, not a copy. */
import { readFileSync } from "fs";
import { newestReal, looksEmpty } from "../lib/snapshot.js";

const HERE = new URL(".", import.meta.url);
const src = readFileSync(new URL("../api/save.js", HERE), "utf8");
const cut = src.indexOf("export default async function handler");
if (cut < 0) throw new Error("handler not found — save.js shape changed");
const body = src
  .slice(0, cut)
  .split("\n")
  .filter((l) => !/^\s*import\s/.test(l))
  .join("\n");
const mergeState = new Function(body + "\nreturn mergeState;")();

/* Deep compare that ignores object key ORDER (mergeState rebuilds objects, so key
   order legitimately differs while the data is identical). */
const canon = (o) => JSON.stringify(o, (k, v) =>
  (v && typeof v === "object" && !Array.isArray(v))
    ? Object.keys(v).sort().reduce((a, x) => ((a[x] = v[x]), a), {})
    : v);
const same = (a, b) => canon(a) === canon(b);

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.log("  ✗ FAIL: " + name + (extra ? " → " + extra : "")); }
}

/* A realistic "server already has lots of history" state, including a PS round. */
const server = {
  DATA: {
    lines: { "209611": { display: "CT11" }, "209613": { display: "CT13" } },
    monthly: { "2026-06": { x: 1 }, "2026-07": { x: 2 } },
    daily: { "2026-07-28": { a: 1 }, "2026-07-29": { a: 2 } },
    focus_order: ["209611", "209613"],
  },
  STORE: { months: ["2026-06", "2026-07"], stores: [1, 2, 3] },
  KPI: { months: ["2026-06", "2026-07"], lines: { "209611": "CT11" }, data: { "2026-06": { z: 1 }, "2026-07": { z: 2 } }, meta: { "2026-07": { up: 500, file: "KPI 310726.xlsx", src: "month" } }, del: {}, workdays: 26 },
  ORDERS: { dates: ["2026-07-28", "2026-07-29"], data: { "2026-07-28": { r: 1 } }, names: { p1: "n1" }, cat: { c: 1 }, catN: { c: 2 } },
  STOCKD: { date: "2026-07-29", rows: [1, 2, 3], names: { s: "x" }, up: 5 },
  REQUESTS: { data: { "2026-07-29": { "209613": { items: { p: 1 }, at: 1000 } } } },
  MASTER: { items: { m1: "a", m2: "b" } },
  ANALYTICS: { months: ["2026-06"], lines: { CT11: {} }, data: { CT11: { g: 1 } } },
  STOREPROD: { months: ["2026-06"], cat: { c1: {} }, stores: { s1: {} }, data: { CT11: {} } },
  STOREDAILY: { data: { "2026-07-28": { st: 1 } }, ord: {} },   // ord = ดัชนีเลขออเดอร์ (ออเดอร์พิเศษ)
  PSTORE: { rounds: { "2026-06-30": { asof: "2026-06-30", bm: 6, rows: [["CT_HPC_211", "1", "r", "N", 1, "G", "", "", 1, 0, "", 0.01]] } } },
};

console.log("TEST 1 — old browser tab with NO PSTORE key saves (worst case for the new field)");
{
  const client = JSON.parse(JSON.stringify(server));
  delete client.PSTORE;                       // old tab predates the feature
  client.DATA.daily["2026-07-30"] = { a: 3 }; // it uploads today's sales
  const out = mergeState(server, client);
  check("PS round from June survives", !!out.PSTORE.rounds["2026-06-30"]);
  check("PS row data intact", same(out.PSTORE.rounds["2026-06-30"].rows, server.PSTORE.rounds["2026-06-30"].rows));
  check("new sales day added", !!out.DATA.daily["2026-07-30"]);
  check("old sales days kept", !!out.DATA.daily["2026-07-28"] && !!out.DATA.daily["2026-07-29"]);
}

console.log("TEST 2 — uploading a NEW PS round must not erase the old round");
{
  const client = JSON.parse(JSON.stringify(server));
  client.PSTORE.rounds["2026-07-30"] = { asof: "2026-07-30", bm: 7, rows: [["CT_HPC_213", "2", "r2", "F", 0, "R", "G", "G", 0, 5, "Drive IQ", 0.02]] };
  const out = mergeState(server, client);
  check("both rounds present", Object.keys(out.PSTORE.rounds).sort().join(",") === "2026-06-30,2026-07-30",
        Object.keys(out.PSTORE.rounds).join(","));
  check("June round untouched", out.PSTORE.rounds["2026-06-30"].bm === 6);
  check("July round stored", out.PSTORE.rounds["2026-07-30"].bm === 7);
}

console.log("TEST 3 — a PS upload must not touch ANY other section");
{
  const client = JSON.parse(JSON.stringify(server));
  client.PSTORE.rounds["2026-07-30"] = { asof: "2026-07-30", bm: 7, rows: [[1]] };
  const out = mergeState(server, client);
  const sections = ["DATA", "STORE", "KPI", "ORDERS", "STOCKD", "REQUESTS", "MASTER", "ANALYTICS", "STOREPROD", "STOREDAILY"];
  sections.forEach((k) => {
    check(k + " unchanged", same(out[k], server[k]),
          "got " + JSON.stringify(out[k]).slice(0, 120));
  });
}

console.log("TEST 4 — manager save must not clobber a salesperson's newer request");
{
  const client = JSON.parse(JSON.stringify(server));
  client.REQUESTS = { data: {} };  // manager's tab loaded before the sales request existed
  const serverWithNewReq = JSON.parse(JSON.stringify(server));
  serverWithNewReq.REQUESTS.data["2026-07-30"] = { "209611": { items: { q: 9 }, at: 5000 } };
  const out = mergeState(serverWithNewReq, client);
  check("newer sales request survives manager save", !!out.REQUESTS.data["2026-07-30"]);
  check("older request also survives", !!out.REQUESTS.data["2026-07-29"]);
}

console.log("TEST 5 — completely empty client (crashed/blank tab) cannot erase anything");
{
  const out = mergeState(server, { DATA: {} });
  check("PS rounds survive", !!out.PSTORE.rounds["2026-06-30"]);
  check("sales months survive", Object.keys(out.DATA.monthly).length === 2);
  check("sales days survive", Object.keys(out.DATA.daily).length === 2);
  check("KPI months survive", out.KPI.months.length === 2);
  check("orders survive", out.ORDERS.dates.length === 2);
  check("stock rows survive", out.STOCKD.rows.length === 3);
  check("master items survive", Object.keys(out.MASTER.items).length === 2);
  check("store months survive", out.STORE.months.length === 2);
  check("focus_order survives", out.DATA.focus_order.length === 2);
}

console.log("TEST 6 — first-ever save on a fresh blob store (server = null) must not crash");
{
  const client = { DATA: { lines: {}, monthly: {}, daily: {}, focus_order: [] }, PSTORE: { rounds: { "2026-07-30": { rows: [[1]] } } } };
  const out = mergeState(null, client);
  check("PS round stored on empty server", !!out.PSTORE.rounds["2026-07-30"]);
  check("no crash / shape valid", !!out.DATA && !!out.REQUESTS && !!out.STOCKD);
}

console.log("TEST 7 — deleting a wrongly-uploaded PS round must actually stick");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.PSTORE.rounds["2026-08-07"] = { asof: "2026-08-07", up: 1000, rows: [["bad"]] };   // the wrong file
  const client = JSON.parse(JSON.stringify(srv));
  delete client.PSTORE.rounds["2026-08-07"];
  client.PSTORE.del = { "2026-08-07": 2000 };                                            // manager pressed delete
  const out = mergeState(srv, client);
  check("bad round removed", !out.PSTORE.rounds["2026-08-07"]);
  check("good round untouched", !!out.PSTORE.rounds["2026-06-30"]);
  check("tombstone kept", out.PSTORE.del["2026-08-07"] === 2000);

  // a stale tab that still holds the deleted round saves afterwards
  const stale = JSON.parse(JSON.stringify(srv));   // no del map, still has the bad round
  const out2 = mergeState(out, stale);
  check("stale tab cannot resurrect it", !out2.PSTORE.rounds["2026-08-07"]);
  check("stale tab keeps every other section", !!out2.PSTORE.rounds["2026-06-30"] && Object.keys(out2.DATA.monthly).length === 2);

  // re-uploading the same date later must win over the tombstone
  const re = JSON.parse(JSON.stringify(out));
  re.PSTORE.rounds["2026-08-07"] = { asof: "2026-08-07", up: 9000, rows: [["good"]] };
  delete re.PSTORE.del["2026-08-07"];
  const out3 = mergeState(out, re);
  check("re-upload after delete is kept", !!out3.PSTORE.rounds["2026-08-07"]);
  check("re-uploaded rows are the new ones", JSON.stringify(out3.PSTORE.rounds["2026-08-07"].rows) === JSON.stringify([["good"]]));
  check("tombstone cleared after re-upload", !out3.PSTORE.del["2026-08-07"]);
}

console.log("TEST 8 — eB2B contest table survives stale clients and never rolls backwards");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.EB2B = { asof: "2026-09-12", up: 5000, lines: { "209611": "CT11" }, data: { "209611": { n: 23, stores: [] } } };

  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.EB2B;                                   // browser from before the feature
  const out = mergeState(srv, oldTab);
  check("contest survives a tab that has no EB2B at all", out.EB2B.data["209611"].n === 23);

  const blank = JSON.parse(JSON.stringify(srv));
  blank.EB2B = { asof: null, up: 0, lines: {}, data: {} };   // client that failed to load
  check("blank client cannot wipe the contest", mergeState(srv, blank).EB2B.data["209611"].n === 23);

  const older = JSON.parse(JSON.stringify(srv));
  older.EB2B = { asof: "2026-08-10", up: 9999, lines: {}, data: { "209611": { n: 2, stores: [] } } };
  check("an older report cannot roll the count back", mergeState(srv, older).EB2B.data["209611"].n === 23);

  const newer = JSON.parse(JSON.stringify(srv));
  newer.EB2B = { asof: "2026-09-20", up: 6000, lines: {}, data: { "209611": { n: 27, stores: [] } } };
  check("a newer report is taken", mergeState(srv, newer).EB2B.data["209611"].n === 27);

  const cleared = JSON.parse(JSON.stringify(srv));
  cleared.EB2B = { asof: null, up: 9000, cleared: 9000, lines: {}, data: {} };
  const outC = mergeState(srv, cleared);
  check("an explicit clear by the manager goes through", !Object.keys(outC.EB2B.data).length);
  check("clearing the contest touches nothing else", Object.keys(outC.DATA.monthly).length === 2 && !!outC.PSTORE.rounds["2026-06-30"]);
}

console.log("TEST 9 — order-form product status accumulates by PO date and never loses a day");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.POSTATUS = { dates: ["2026-07-01", "2026-07-02"], data: {
    "2026-07-01": { up: 1, file: "BD_010726.xlsx", items: { "111": { s: 1 } } },
    "2026-07-02": { up: 2, file: "BD_020726.xlsx", items: { "222": { p: "12F1", b: 12, f: 1 } } },
  } };

  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.POSTATUS;                                  // browser from before the feature
  const o1 = mergeState(srv, oldTab);
  check("both PO days survive a tab with no POSTATUS", Object.keys(o1.POSTATUS.data).length === 2);
  check("dates stay in step with data", o1.POSTATUS.dates.join(",") === "2026-07-01,2026-07-02");

  const blank = JSON.parse(JSON.stringify(srv));
  blank.POSTATUS = { dates: [], data: {} };                 // client that failed to load
  check("blank client cannot wipe PO status", Object.keys(mergeState(srv, blank).POSTATUS.data).length === 2);

  const newDay = JSON.parse(JSON.stringify(srv));
  newDay.POSTATUS.data["2026-08-21"] = { up: 3, file: "BD_210826.xlsx", items: { "333": { q: 8 } } };
  const o2 = mergeState(srv, newDay);
  check("a new PO day is added alongside the old ones", Object.keys(o2.POSTATUS.data).length === 3);
  check("the July days are untouched", o2.POSTATUS.data["2026-07-01"].items["111"].s === 1);

  const redo = JSON.parse(JSON.stringify(srv));            // re-uploading one day refreshes only it
  redo.POSTATUS.data["2026-07-02"] = { up: 9, file: "BD_020726 (add1).xlsx", items: { "222": { p: "8F1", b: 8, f: 1 } } };
  const o3 = mergeState(srv, redo);
  check("re-upload refreshes that day", o3.POSTATUS.data["2026-07-02"].items["222"].b === 8);
  check("re-upload leaves the other day alone", o3.POSTATUS.data["2026-07-01"].items["111"].s === 1);
  check("PO status does not disturb any other section",
        Object.keys(o3.DATA.monthly).length === 2 && !!o3.PSTORE.rounds["2026-06-30"] && o3.ORDERS.dates.length === 2);
}

console.log("TEST 10 — the PO round's full code list survives every merge path");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.POSTATUS = { dates: ["2026-08-20", "2026-08-21"], data: {
    "2026-08-20": { up: 1, file: "old.xlsx", items: { "111": { s: 1 } } },              // stored before "all" existed
    "2026-08-21": { up: 2, file: "BD_210826.xlsx", items: { "222": { x: "00FFFF" } }, all: "111,222,333" },
  } };

  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.POSTATUS;
  const o1 = mergeState(srv, oldTab);
  check("code list survives a tab with no POSTATUS", o1.POSTATUS.data["2026-08-21"].all === "111,222,333");
  check("the pre-'all' day is left exactly as it was", o1.POSTATUS.data["2026-08-20"].all === undefined);

  const blank = JSON.parse(JSON.stringify(srv));
  blank.POSTATUS = { dates: [], data: {} };
  check("blank client cannot wipe the code list", mergeState(srv, blank).POSTATUS.data["2026-08-21"].all === "111,222,333");

  const reup = JSON.parse(JSON.stringify(srv));   // re-upload one day with a different offering
  reup.POSTATUS.data["2026-08-21"] = { up: 9, file: "BD_210826 (add1).xlsx", items: { "333": { s: 1 } }, all: "333,444" };
  const o2 = mergeState(srv, reup);
  check("re-upload replaces that day's code list", o2.POSTATUS.data["2026-08-21"].all === "333,444");
  check("re-upload leaves the other day alone", o2.POSTATUS.data["2026-08-20"].items["111"].s === 1);
  check("re-upload disturbs no other section",
        Object.keys(o2.DATA.monthly).length === 2 && !!o2.PSTORE.rounds["2026-06-30"] && o2.ORDERS.dates.length === 2);
}

console.log("TEST 11 — a sales request can NEVER republish the bundled seed (lib/snapshot.js)");
{
  /* The read path shared by api/data.js, api/save.js and api/request.js. api/request.js
     used to read only the newest blob and, on any non-OK fetch, fall back to the bundled
     seed — then WRITE that seed back as the newest snapshot, rolling the whole app back to
     July and evicting the good backups after 8 more requests. */
  const live = {
    DATA: { lines: {}, monthly: { "2026-08": {} }, daily: { "2026-08-21": {} }, focus_order: [] },
    ORDERS: { dates: ["2026-08-21"], data: {}, names: {} },
    POSTATUS: { dates: ["2026-08-21"], data: { "2026-08-21": { all: "111,222" } } },
    PSTORE: { rounds: { "2026-07-30": {} } },
    REQUESTS: { data: { "2026-08-20": { "209611": { items: { p: 1 }, at: 1 } } } },
  };
  const seedish = { DATA: { lines: {}, monthly: { "2026-07": {} }, daily: {}, focus_order: [] }, ORDERS: { dates: ["2026-07-11"], data: {}, names: {} } };
  const blobs = [
    { url: "new", uploadedAt: "2026-08-22T02:00:00Z" },
    { url: "old", uploadedAt: "2026-08-21T02:00:00Z" },
  ];
  const listFn = async () => ({ blobs: blobs.slice() });
  const mkFetch = (map) => async (url) => {
    const v = map[url];
    if (!v) return { ok: false, json: async () => { throw new Error("no"); } };
    return { ok: true, json: async () => JSON.parse(JSON.stringify(v)) };
  };

  // the newest blob 503s (the exact CDN hiccup that used to publish the seed)
  const r1 = await newestReal(listFn, mkFetch({ old: live }));
  check("a broken newest blob falls through to the older REAL snapshot", !!r1.data && !!r1.data.POSTATUS);
  check("it does NOT report a first-run (which would write the seed)", !r1.first);
  check("the older snapshot still carries the PO colour data", r1.data.POSTATUS.data["2026-08-21"].all === "111,222");
  check("and another line's request", !!r1.data.REQUESTS.data["2026-08-20"]);

  // NOTHING readable at all -> must refuse to write, not fall back to the seed
  const r2 = await newestReal(listFn, mkFetch({}));
  check("nothing readable → fail (caller must 503, never write)", r2.fail === true && !r2.data);
  check("fail is not mistaken for a first run", !r2.first);

  // an empty snapshot must never shadow a good older one
  const r3 = await newestReal(listFn, mkFetch({ new: { DATA: { lines: {}, monthly: {}, daily: {} } }, old: live }));
  check("an empty newest snapshot is skipped for the real one", !!r3.data && !!r3.data.POSTATUS);

  // genuinely first-ever run
  const r4 = await newestReal(async () => ({ blobs: [] }), mkFetch({}));
  check("a truly empty store reports first-run", r4.first === true && !r4.data);

  // looksEmpty must recognise every section as "real data"
  check("looksEmpty: blank state is empty", looksEmpty({ DATA: { monthly: {}, daily: {} } }) === true);
  check("looksEmpty: PO status alone counts as real data", looksEmpty({ DATA: {}, POSTATUS: { data: { "2026-08-21": {} } } }) === false);
  check("looksEmpty: PS round alone counts as real data", looksEmpty({ DATA: {}, PSTORE: { rounds: { "2026-07-30": {} } } }) === false);
  check("looksEmpty: eB2B alone counts as real data", looksEmpty({ DATA: {}, EB2B: { data: { "209611": {} } } }) === false);
  check("looksEmpty: the bundled seed is NOT empty (so it must never be written back)", looksEmpty(seedish) === false);
}

console.log("TEST 12 — manager notes on shop applications (LEADS) never roll back or vanish");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.LEADS = { meta: {
    L1: { st: "open", line: "209611", store: "1234567", at: 1000 },
    L2: { st: "contact", at: 900 },
  }, del: { L9: 500 } };

  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.LEADS;                                   // browser from before the feature
  const o1 = mergeState(srv, oldTab);
  check("notes survive a tab with no LEADS at all", o1.LEADS.meta.L1.store === "1234567");
  check("the hidden-application tombstone survives too", o1.LEADS.del.L9 === 500);

  const blank = JSON.parse(JSON.stringify(srv));
  blank.LEADS = { meta: {}, del: {} };                   // client that failed to load
  check("blank client cannot wipe the notes", Object.keys(mergeState(srv, blank).LEADS.meta).length === 2);

  const stale = JSON.parse(JSON.stringify(srv));         // tab that still holds the OLD status
  stale.LEADS.meta.L1 = { st: "new", at: 400 };
  check("a stale tab cannot roll a status backwards", mergeState(srv, stale).LEADS.meta.L1.st === "open");

  const fresh = JSON.parse(JSON.stringify(srv));         // manager updates one, adds one
  fresh.LEADS.meta.L1 = { st: "drop", at: 2000 };
  fresh.LEADS.meta.L3 = { st: "new", at: 2100 };
  const o2 = mergeState(srv, fresh);
  check("a newer edit wins", o2.LEADS.meta.L1.st === "drop");
  check("a new application's note is added", !!o2.LEADS.meta.L3);
  check("the untouched one is kept", o2.LEADS.meta.L2.st === "contact");
  check("touching LEADS disturbs no other section",
        Object.keys(o2.DATA.monthly).length === 2 && !!o2.PSTORE.rounds["2026-06-30"] && o2.ORDERS.dates.length === 2);

  const first = mergeState(null, { DATA: { lines: {}, monthly: {}, daily: {} } });
  check("fresh blob store gets a valid LEADS shape", !!first.LEADS && !!first.LEADS.meta && !!first.LEADS.del && !!first.LEADS.sales);
}

console.log("TEST 13 — the salesperson's progress and the manager's notes never overwrite each other");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.LEADS = {
    meta:  { L1: { st: "contact", line: "209613", at: 1000 } },
    sales: { L1: { st: "contacted", note: "โทรแล้ว", at: 1100, line: "209613" } },
    del: {},
  };

  // the manager saves from a tab that has never seen the salesperson's report
  const mgr = JSON.parse(JSON.stringify(srv));
  delete mgr.LEADS.sales;
  mgr.LEADS.meta.L1 = { st: "open", line: "209613", store: "1234567", at: 2000 };
  const o1 = mergeState(srv, mgr);
  check("manager's newer note is taken", o1.LEADS.meta.L1.store === "1234567");
  check("the salesperson's report survives a manager save", o1.LEADS.sales.L1.st === "contacted");

  // the salesperson reports again from a tab holding an older manager note
  const sale = JSON.parse(JSON.stringify(o1));
  sale.LEADS.meta.L1 = { st: "contact", line: "209613", at: 1000 };   // stale half
  sale.LEADS.sales.L1 = { st: "opened", store: "1234567", at: 3000, line: "209613" };
  const o2 = mergeState(o1, sale);
  check("newer sales progress is taken", o2.LEADS.sales.L1.st === "opened");
  check("a stale tab cannot roll the manager's note back", o2.LEADS.meta.L1.store === "1234567");

  // an old browser that predates the feature entirely
  const oldTab = JSON.parse(JSON.stringify(o2));
  delete oldTab.LEADS;
  const o3 = mergeState(o2, oldTab);
  check("both halves survive a tab with no LEADS at all",
        o3.LEADS.sales.L1.st === "opened" && o3.LEADS.meta.L1.store === "1234567");
  check("touching LEADS still disturbs no other section",
        Object.keys(o3.DATA.monthly).length === 2 && !!o3.PSTORE.rounds["2026-06-30"] && o3.ORDERS.dates.length === 2);
}

console.log("TEST 14 — the depot's DCI Score periods are never dropped");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.DCI = {
    up: 1000, file: "dci-q1.xlsm",
    periods: ["BM1", "BM2", "BM3", "Q1"],
    data: { BM1: { tot: 104.4 }, BM2: { tot: 107.2 }, BM3: { tot: 108.9 }, Q1: { tot: 106.8 } },
  };

  // an old browser tab that predates the DCI feature saves something else entirely
  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.DCI;
  const o1 = mergeState(srv, oldTab);
  check("a tab with no DCI at all cannot erase it", o1.DCI.periods.length === 4 && o1.DCI.data.Q1.tot === 106.8);

  // the manager uploads a newer file that only carries Q2's months
  const up = JSON.parse(JSON.stringify(o1));
  up.DCI = {
    up: 2000, file: "dci-q2.xlsm",
    periods: ["BM4", "BM5", "BM6", "Q2"],
    data: { BM4: { tot: 100.9 }, BM5: { tot: 97.3 }, BM6: { tot: 101.2 }, Q2: { tot: 99.8 } },
  };
  const o2 = mergeState(o1, up);
  check("the new periods are added", o2.DCI.data.BM5.tot === 97.3);
  check("Q1's periods survive an upload that only had Q2", o2.DCI.data.BM1.tot === 104.4 && o2.DCI.data.Q1.tot === 106.8);
  check("periods come back in calendar order",
        o2.DCI.periods.join(",") === "BM1,BM2,BM3,Q1,BM4,BM5,BM6,Q2");
  check("the newest file name/stamp wins", o2.DCI.up === 2000 && o2.DCI.file === "dci-q2.xlsm");

  // a stale tab (loaded before the Q2 upload) saves an unrelated section
  const stale = JSON.parse(JSON.stringify(o1));
  stale.DATA.daily["2026-08-01"] = { a: 9 };
  const o3 = mergeState(o2, stale);
  check("a stale tab cannot roll DCI back to the Q1-only file",
        o3.DCI.data.BM5.tot === 97.3 && o3.DCI.periods.length === 8);

  // re-uploading the same period refreshes it rather than duplicating it
  const re = JSON.parse(JSON.stringify(o3));
  re.DCI = { up: 3000, file: "dci-fix.xlsm", periods: ["BM5"], data: { BM5: { tot: 98.1 } } };
  const o4 = mergeState(o3, re);
  check("re-uploading one period refreshes just that one", o4.DCI.data.BM5.tot === 98.1 && o4.DCI.periods.length === 8);
  check("adding DCI still disturbs no other section",
        Object.keys(o4.DATA.monthly).length === 2 && !!o4.PSTORE.rounds["2026-06-30"] &&
        o4.ORDERS.dates.length === 2 && Object.keys(o4.DATA.daily).length === 3);

  // a fresh blob store: first ever save carries DCI and nothing is lost
  const first = mergeState(null, { DATA: server.DATA, DCI: srv.DCI });
  check("first save into an empty store keeps DCI", first.DCI.data.BM3.tot === 108.9);
  check("looksEmpty: DCI alone does NOT count as real data (a DCI-only save is still refused)",
        looksEmpty({ DATA: {}, DCI: srv.DCI }) === true);
}

console.log("TEST 15 — minimum stock typed in a few codes at a time never rolls back");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.MINSTOCK = { man: {
    "64829056": { v: 20, at: 1000, by: "ผู้จัดการ" },
    "64939086": { v: 5, at: 1000, by: "ผู้จัดการ" },
  } };

  // a tab from before the feature existed saves something else
  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.MINSTOCK;
  const o1 = mergeState(srv, oldTab);
  check("a tab with no MINSTOCK at all cannot erase it",
        o1.MINSTOCK.man["64829056"].v === 20 && Object.keys(o1.MINSTOCK.man).length === 2);

  // the manager types two more codes from a second browser
  const b2 = JSON.parse(JSON.stringify(o1));
  b2.MINSTOCK.man["65446209"] = { v: 12, at: 2000, by: "ผู้จัดการ" };
  b2.MINSTOCK.man["64826009"] = { v: 0, at: 2000, by: "ผู้จัดการ" };
  const o2 = mergeState(o1, b2);
  check("codes added later are kept alongside the earlier ones", Object.keys(o2.MINSTOCK.man).length === 4);
  check("v:0 survives — it means 'never auto-order', not 'unset'", o2.MINSTOCK.man["64826009"].v === 0);

  // THE case keyMerge would get wrong: a stale tab still holding the old number
  const stale = JSON.parse(JSON.stringify(o1));                 // loaded before the noon edits
  stale.MINSTOCK.man["64829056"] = { v: 20, at: 1000, by: "ผู้จัดการ" };
  const noon = JSON.parse(JSON.stringify(o2));
  noon.MINSTOCK.man["64829056"] = { v: 9, at: 3000, by: "ผู้จัดการ" };
  const o3 = mergeState(o2, noon);
  check("the noon edit is taken", o3.MINSTOCK.man["64829056"].v === 9);
  const o4 = mergeState(o3, stale);
  check("a stale tab CANNOT roll a minimum back to its old value", o4.MINSTOCK.man["64829056"].v === 9);
  check("...and the stale tab's other codes are untouched", o4.MINSTOCK.man["65446209"].v === 12);

  // clearing a value must be a tombstone: deleting the key is undone by the union
  const del = JSON.parse(JSON.stringify(o4));
  delete del.MINSTOCK.man["64939086"];
  const o5 = mergeState(o4, del);
  check("deleting the key does NOT clear it (this is why we need a tombstone)",
        o5.MINSTOCK.man["64939086"].v === 5);
  const tomb = JSON.parse(JSON.stringify(o4));
  tomb.MINSTOCK.man["64939086"] = { v: null, at: 4000, by: "ผู้จัดการ" };
  const o6 = mergeState(o4, tomb);
  check("a {v:null} tombstone DOES clear it", o6.MINSTOCK.man["64939086"].v === null);
  check("...and the tombstone itself survives a later stale save",
        mergeState(o6, o4).MINSTOCK.man["64939086"].v === null);

  // first save into an empty store, and no cross-section damage
  const first = mergeState(null, { DATA: server.DATA, MINSTOCK: srv.MINSTOCK });
  check("first save into an empty store keeps MINSTOCK", first.MINSTOCK.man["64829056"].v === 20);
  check("touching MINSTOCK disturbs no other section",
        Object.keys(o6.DATA.monthly).length === 2 && !!o6.PSTORE.rounds["2026-06-30"] &&
        o6.ORDERS.dates.length === 2 && Object.keys(o6.REQUESTS.data).length >= 1);
  check("looksEmpty: MINSTOCK alone does NOT count as real data (same call as DCI)",
        looksEmpty({ DATA: {}, MINSTOCK: srv.MINSTOCK }) === true);
}

console.log("TEST 16 — KPI rounds keyed by date (weekly uploads) never overwrite each other");
{
  // Before: the KPI file was keyed by month, so two uploads in the same month collided.
  // Now the round is keyed by the file's "as of" date, and KPI.meta says where that date
  // came from. Old month keys must keep working side by side with the new date keys.
  const srv = JSON.parse(JSON.stringify(server));

  // week 1 of September arrives (as-of 08/09)
  const w1 = JSON.parse(JSON.stringify(srv));
  w1.KPI.data["2026-09-08"] = { z: 8 };
  w1.KPI.months.push("2026-09-08");
  w1.KPI.meta = { "2026-09-08": { up: 1000, file: "KPI 080926.xlsx", src: "asof" } };
  const k1 = mergeState(srv, w1);
  check("the old month-keyed rounds are still there", !!k1.KPI.data["2026-06"] && !!k1.KPI.data["2026-07"]);
  check("the new date-keyed round is added", k1.KPI.data["2026-09-08"].z === 8);
  check("KPI.meta is carried through mergeState (it used to be dropped)",
        !!k1.KPI.meta && k1.KPI.meta["2026-09-08"].src === "asof");

  // week 2 of the SAME month — this is the bug that date keys fix
  const w2 = JSON.parse(JSON.stringify(k1));
  w2.KPI.data["2026-09-15"] = { z: 15 };
  w2.KPI.months.push("2026-09-15");
  w2.KPI.meta["2026-09-15"] = { up: 2000, file: "KPI 150926.xlsx", src: "asof" };
  const k2 = mergeState(k1, w2);
  check("week 2 does NOT overwrite week 1 of the same month",
        k2.KPI.data["2026-09-08"].z === 8 && k2.KPI.data["2026-09-15"].z === 15);
  check("both rounds keep their own provenance",
        k2.KPI.meta["2026-09-08"].file === "KPI 080926.xlsx" && k2.KPI.meta["2026-09-15"].file === "KPI 150926.xlsx");
  check("months lists month keys and date keys together, sorted",
        k2.KPI.months.join(",") === "2026-06,2026-07,2026-09-08,2026-09-15");

  // an old browser tab from before this change: no meta at all, month keys only
  const oldTab = JSON.parse(JSON.stringify(k2));
  delete oldTab.KPI.meta;
  const k3 = mergeState(k2, oldTab);
  check("a tab with no KPI.meta cannot erase it", Object.keys(k3.KPI.meta).length === 3);
  check("...and the legacy month-keyed round keeps its own meta", k3.KPI.meta["2026-07"].src === "month");
  check("...and it cannot erase the date-keyed rounds either",
        !!k3.KPI.data["2026-09-08"] && !!k3.KPI.data["2026-09-15"]);

  // a tab that never saw September still keeps September
  const older = JSON.parse(JSON.stringify(server));
  const k4 = mergeState(k3, older);
  check("a tab that predates every September round keeps them all",
        Object.keys(k4.KPI.data).length === 4 && k4.KPI.meta["2026-09-15"].up === 2000);

  // first save into an empty store, and no cross-section damage
  const first = mergeState(null, { DATA: server.DATA, KPI: k2.KPI });
  check("first save into an empty store keeps KPI.meta", first.KPI.meta["2026-09-08"].src === "asof");
  check("touching KPI disturbs no other section",
        Object.keys(k4.DATA.monthly).length === 2 && !!k4.PSTORE.rounds["2026-06-30"] &&
        k4.ORDERS.dates.length === 2 && Object.keys(k4.REQUESTS.data).length >= 1);
}

console.log("TEST 17 — deleting a KPI round whose date was read wrong needs a tombstone");
{
  // The manager uploaded a file whose header said "as of W4 Sep'26"; it was filed as
  // 2026-09-04. Removing it client-side is not enough — the server unions the keys, so a stale
  // tab would resurrect it. KPI.del is applied after the union, exactly like PSTORE.del.
  const srv = JSON.parse(JSON.stringify(server));
  srv.KPI.data["2026-09-04"] = { z: 4 };
  srv.KPI.data["2026-09-23"] = { z: 23 };
  srv.KPI.months.push("2026-09-04", "2026-09-23");
  srv.KPI.meta["2026-09-04"] = { up: 1000, file: "Incentive SEP.xlsx", src: "as of ในหัวรายงาน" };
  srv.KPI.meta["2026-09-23"] = { up: 2000, file: "Incentive (as of 23 Sep'26).xlsx", src: "as of ในชื่อไฟล์" };

  // just deleting the key does nothing — this is why the tombstone exists
  const plain = JSON.parse(JSON.stringify(srv));
  delete plain.KPI.data["2026-09-04"]; delete plain.KPI.meta["2026-09-04"];
  plain.KPI.months = plain.KPI.months.filter((m) => m !== "2026-09-04");
  check("deleting the key alone does NOT remove the round", !!mergeState(srv, plain).KPI.data["2026-09-04"]);

  // the real delete: tombstone
  const del = JSON.parse(JSON.stringify(plain));
  del.KPI.del = { "2026-09-04": 3000 };
  const d1 = mergeState(srv, del);
  check("a tombstone DOES remove the round", !d1.KPI.data["2026-09-04"] && !d1.KPI.meta["2026-09-04"]);
  check("...and drops it from months too, so the picker cannot offer it",
        d1.KPI.months.indexOf("2026-09-04") < 0, d1.KPI.months.join(","));
  check("...while the good round is untouched", d1.KPI.data["2026-09-23"].z === 23);
  check("...and the legacy month keys are untouched", !!d1.KPI.data["2026-06"] && !!d1.KPI.data["2026-07"]);

  // a stale tab that still holds the deleted round must not bring it back
  const stale = JSON.parse(JSON.stringify(srv));
  const d2 = mergeState(d1, stale);
  check("a stale tab CANNOT resurrect a deleted round", !d2.KPI.data["2026-09-04"]);
  check("...and the tombstone itself survives", d2.KPI.del["2026-09-04"] === 3000);

  // re-uploading the same round after the delete wins (newer meta.up beats the tombstone)
  const re = JSON.parse(JSON.stringify(d2));
  re.KPI.data["2026-09-04"] = { z: 44 };
  re.KPI.months.push("2026-09-04");
  re.KPI.meta["2026-09-04"] = { up: 4000, file: "Incentive fixed.xlsx", src: "as of ในชื่อไฟล์" };
  delete re.KPI.del["2026-09-04"];
  const d3 = mergeState(d2, re);
  check("re-uploading that round after the delete brings it back", d3.KPI.data["2026-09-04"].z === 44);
  check("...and clears the tombstone, so it stops being deleted every save", !d3.KPI.del["2026-09-04"]);

  // a tab from before the feature (no KPI.del at all) cannot erase the tombstones
  const oldTab = JSON.parse(JSON.stringify(d2));
  delete oldTab.KPI.del;
  check("a tab with no KPI.del cannot erase it", mergeState(d2, oldTab).KPI.del["2026-09-04"] === 3000);

  // no cross-section damage
  check("deleting a KPI round disturbs no other section",
        Object.keys(d2.DATA.monthly).length === 2 && !!d2.PSTORE.rounds["2026-06-30"] &&
        d2.ORDERS.dates.length === 2 && Object.keys(d2.REQUESTS.data).length >= 1);
}

console.log("TEST 18 — the shared planner: manager and every salesperson write at once");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.PLAN = { items: {
    pA: { t: "ส่ง PO รอบ 15", d: "2026-10-15", cat: "deadline", lines: [], by: "manager", byName: "ผู้จัดการ", at: 1000, up: 1000 },
    pB: { t: "เก็บเงินร้านค้าง", d: "2026-10-08", cat: "task", lines: ["209611"], by: "209611", byName: "CT11", at: 1000, up: 1000 },
  }, done: {}, del: {} };

  // a tab from before the planner existed saves something else
  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.PLAN;
  const o1 = mergeState(srv, oldTab);
  check("a tab with no PLAN at all cannot erase the planner",
        !!o1.PLAN.items.pA && !!o1.PLAN.items.pB, Object.keys(o1.PLAN.items).join(","));

  // CT12 adds a task of their own while the manager's tab still holds the old two
  const ct12 = JSON.parse(JSON.stringify(o1));
  ct12.PLAN.items.pC = { t: "นับสต็อกสิ้นเดือน", d: "2026-10-31", cat: "task", lines: ["209612"], by: "209612", byName: "CT12", at: 2000, up: 2000 };
  const o2 = mergeState(o1, ct12);
  check("a salesperson's new task is added alongside the others", Object.keys(o2.PLAN.items).length === 3);
  const mgrStale = JSON.parse(JSON.stringify(o1));           // manager tab opened before pC existed
  const o3 = mergeState(o2, mgrStale);
  check("a manager save from a stale tab cannot erase a salesperson's task", !!o3.PLAN.items.pC);
  check("...and the manager's own tasks are still there", !!o3.PLAN.items.pA && !!o3.PLAN.items.pB);

  // THE case keyMerge would get wrong: a stale tab still holding the old wording
  const noon = JSON.parse(JSON.stringify(o3));
  noon.PLAN.items.pA = { ...noon.PLAN.items.pA, t: "ส่ง PO รอบ 15 (เลื่อนเป็น 16)", d: "2026-10-16", up: 3000 };
  const o4 = mergeState(o3, noon);
  check("the noon edit is taken", o4.PLAN.items.pA.d === "2026-10-16");
  const o5 = mergeState(o4, JSON.parse(JSON.stringify(o3)));  // the morning tab saves again
  check("a stale tab CANNOT roll an edited task back", o5.PLAN.items.pA.d === "2026-10-16",
        o5.PLAN.items.pA.d);

  // ticking a repeating task is per occurrence date, and un-ticking needs {v:0}
  const tick = JSON.parse(JSON.stringify(o5));
  tick.PLAN.done["pA|2026-10-16"] = { v: 1, by: "CT11", at: 4000 };
  tick.PLAN.done["pA|2026-11-16"] = { v: 1, by: "CT11", at: 4000 };
  const o6 = mergeState(o5, tick);
  check("each occurrence of a repeating task is ticked on its own",
        o6.PLAN.done["pA|2026-10-16"].v === 1 && o6.PLAN.done["pA|2026-11-16"].v === 1);
  const untickByDelete = JSON.parse(JSON.stringify(o6));
  delete untickByDelete.PLAN.done["pA|2026-10-16"];
  check("deleting the done key does NOT untick (this is why we need {v:0})",
        mergeState(o6, untickByDelete).PLAN.done["pA|2026-10-16"].v === 1);
  const untick = JSON.parse(JSON.stringify(o6));
  untick.PLAN.done["pA|2026-10-16"] = { v: 0, by: "CT11", at: 5000 };
  const o7 = mergeState(o6, untick);
  check("a {v:0} tombstone DOES untick it", o7.PLAN.done["pA|2026-10-16"].v === 0);
  check("...and a stale tab cannot re-tick it", mergeState(o7, o6).PLAN.done["pA|2026-10-16"].v === 0);

  // deleting a task needs a tombstone, and a re-save beats it
  const plain = JSON.parse(JSON.stringify(o7));
  delete plain.PLAN.items.pC;
  check("deleting the key alone does NOT remove a task", !!mergeState(o7, plain).PLAN.items.pC);
  const tomb = JSON.parse(JSON.stringify(plain));
  tomb.PLAN.del = { pC: 6000 };
  const o8 = mergeState(o7, tomb);
  check("a tombstone DOES remove it", !o8.PLAN.items.pC);
  check("...and a stale tab cannot bring it back", !mergeState(o8, o7).PLAN.items.pC);
  check("...while every other task survives", Object.keys(o8.PLAN.items).sort().join(",") === "pA,pB");
  const back = JSON.parse(JSON.stringify(o8));
  back.PLAN.items.pC = { t: "นับสต็อกสิ้นเดือน", d: "2026-10-31", cat: "task", lines: [], by: "209612", byName: "CT12", at: 2000, up: 7000 };
  delete back.PLAN.del.pC;
  const o9 = mergeState(o8, back);
  check("re-adding that task later wins over the tombstone", !!o9.PLAN.items.pC);
  check("...and clears the tombstone so it stops being deleted every save", !o9.PLAN.del.pC);

  // first save into an empty store, and no cross-section damage
  const first = mergeState(null, { DATA: server.DATA, PLAN: srv.PLAN });
  check("first save into an empty store keeps the planner", !!first.PLAN.items.pA);
  check("the planner disturbs no other section",
        Object.keys(o9.DATA.monthly).length === 2 && !!o9.PSTORE.rounds["2026-06-30"] &&
        o9.ORDERS.dates.length === 2 && Object.keys(o9.REQUESTS.data).length >= 1 &&
        Object.keys(o9.KPI.data).length === 2);
  check("looksEmpty: a planner-only save does NOT count as real data (same as DCI/MINSTOCK)",
        looksEmpty({ DATA: {}, PLAN: srv.PLAN }) === true);
}

console.log("TEST 20 — PJP: the monthly visit plan, the outlet book and the visit ticks");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.PJP = {
    out: { "2493638": { n: "ธงฟ้าสารภี", la: 13.9, lo: 100.48, up: 1000 },
           "4887526": { n: "Washmax", la: 13.93, lo: 100.48, up: 1000 } },
    plan: { "2026-09-14": { "209611": "2493638:1,4887526:2" },
            "2026-10-05": { "209611": "2493638:1,4887526:2", "209612": "2491545:1" } },
    done: { "2493638|2026-09-14": { v: 1, by: "ชลศิต", at: 1000 } },
    cfg: { gmap: "AIza-OLD", up: 1000, planMon: "2026-10" },
  };

  // a tab that predates the whole feature
  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.PJP;
  const p1 = mergeState(srv, oldTab);
  check("a tab with no PJP at all cannot erase the visit plan",
        Object.keys(p1.PJP.plan).length === 2 && Object.keys(p1.PJP.out).length === 2);
  check("...and the visit ticks survive it too", !!p1.PJP.done["2493638|2026-09-14"]);

  // uploading NEXT month must not touch this month
  const nov = JSON.parse(JSON.stringify(srv));
  nov.PJP.plan = { "2026-11-02": { "209611": "2493638:1" } };
  const p2 = mergeState(srv, nov);
  check("uploading November keeps September and October",
        !!p2.PJP.plan["2026-09-14"] && !!p2.PJP.plan["2026-10-05"] && !!p2.PJP.plan["2026-11-02"],
        Object.keys(p2.PJP.plan).join(","));

  // re-uploading the SAME month replaces that day whole (routes come as one unit)
  const reup = JSON.parse(JSON.stringify(p2));
  reup.PJP.plan["2026-10-05"] = { "209611": "2493638:1,9999999:2" };
  const p3 = mergeState(p2, reup);
  check("re-uploading a day replaces that day's routes", p3.PJP.plan["2026-10-05"]["209611"] === "2493638:1,9999999:2");
  check("...and leaves every other day alone", !!p3.PJP.plan["2026-09-14"] && !!p3.PJP.plan["2026-11-02"]);

  // a Master file that no longer lists a shop must NOT delete it
  const master = JSON.parse(JSON.stringify(p3));
  master.PJP.out = { "2493638": { n: "ธงฟ้าสารภี (ชื่อใหม่)", la: 13.9, lo: 100.48, up: 2000 } };
  const p4 = mergeState(p3, master);
  check("a new Master updates a shop it lists", p4.PJP.out["2493638"].n === "ธงฟ้าสารภี (ชื่อใหม่)");
  check("...and does NOT delete a shop it no longer lists", !!p4.PJP.out["4887526"]);
  check("...and a stale tab cannot undo the rename",
        mergeState(p4, p3).PJP.out["2493638"].n === "ธงฟ้าสารภี (ชื่อใหม่)");

  // visit ticks: newest `at` wins, and unticking is a value not a deleted key
  const tick = JSON.parse(JSON.stringify(p4));
  tick.PJP.done["2493638|2026-10-05"] = { v: 1, by: "ชลศิต", at: 3000 };
  const p5 = mergeState(p4, tick);
  check("a salesperson's tick is kept", p5.PJP.done["2493638|2026-10-05"].v === 1);
  const stale = JSON.parse(JSON.stringify(p4));
  check("a stale tab that never saw the tick cannot remove it",
        mergeState(p5, stale).PJP.done["2493638|2026-10-05"].v === 1);
  const untick = JSON.parse(JSON.stringify(p5));
  untick.PJP.done["2493638|2026-10-05"] = { v: 0, by: "ชลศิต", at: 4000 };
  const p6 = mergeState(p5, untick);
  check("unticking later wins", p6.PJP.done["2493638|2026-10-05"].v === 0);
  check("...and the older tick cannot come back", mergeState(p6, p5).PJP.done["2493638|2026-10-05"].v === 0);

  // the Maps key: newest `up` wins, and an old tab cannot blank it
  const key = JSON.parse(JSON.stringify(p6));
  key.PJP.cfg = { gmap: "AIza-NEW", up: 5000, planMon: "2026-11" };
  const p7 = mergeState(p6, key);
  check("the Google Maps key can be changed", p7.PJP.cfg.gmap === "AIza-NEW");
  check("...and a stale tab cannot roll it back", mergeState(p7, p6).PJP.cfg.gmap === "AIza-NEW");

  // the visit NOTE and the things to chase next time live on the same record as
  // the tick (PJP.done[code|date].tx / .f) — adding fields must not drop any
  const note = JSON.parse(JSON.stringify(p7));
  note.PJP.done["4887526|2026-10-05"] =
    { v: 1, by: "ชลศิต", at: 6000, tx: "เจ้าของไม่อยู่ ให้กลับมาต้นเดือน", f: ["sell", "eb"] };
  const p8 = mergeState(p7, note);
  check("a visit note is saved on the visit record",
        p8.PJP.done["4887526|2026-10-05"].tx === "เจ้าของไม่อยู่ ให้กลับมาต้นเดือน");
  check("...together with the things to chase next time",
        (p8.PJP.done["4887526|2026-10-05"].f || []).join(",") === "sell,eb");
  check("...and it does not touch another day's record",
        p8.PJP.done["2493638|2026-09-14"].v === 1 && !p8.PJP.done["2493638|2026-09-14"].tx);

  // ⚠️ a tab opened BEFORE notes existed saves the same key with only {v,by,at}.
  // It is older, so it must not wipe the note the rep just typed.
  const preNote = JSON.parse(JSON.stringify(p7));
  preNote.PJP.done["4887526|2026-10-05"] = { v: 1, by: "ชลศิต", at: 5500 };
  check("an older tab that knows nothing about notes cannot erase one",
        mergeState(p8, preNote).PJP.done["4887526|2026-10-05"].tx === "เจ้าของไม่อยู่ ให้กลับมาต้นเดือน");

  // the next visit clears the chase list: newer record, no f → nothing is left open
  const cleared = JSON.parse(JSON.stringify(p8));
  cleared.PJP.done["4887526|2026-10-19"] = { v: 1, by: "ชลศิต", at: 7000, tx: "ขายเพิ่มได้ 2 ลัง" };
  const p9 = mergeState(p8, cleared);
  check("a later visit with no chase flags is stored as the newer record",
        !!p9.PJP.done["4887526|2026-10-19"] && !p9.PJP.done["4887526|2026-10-19"].f);
  check("...and the older note it supersedes is still on file (history is kept)",
        (p9.PJP.done["4887526|2026-10-05"].f || []).join(",") === "sell,eb");
  check("...and a stale tab cannot resurrect the chase list as the newest word",
        mergeState(p9, p8).PJP.done["4887526|2026-10-19"].tx === "ขายเพิ่มได้ 2 ลัง");

  // erasing today's record is v:0 with the note gone — and it must stick
  const erase = JSON.parse(JSON.stringify(p9));
  erase.PJP.done["4887526|2026-10-05"] = { v: 0, by: "ชลศิต", at: 8000 };
  const p10 = mergeState(p9, erase);
  check("deleting a visit note keeps the key as v:0 rather than dropping it",
        p10.PJP.done["4887526|2026-10-05"].v === 0 && !p10.PJP.done["4887526|2026-10-05"].tx);
  check("...and the older note cannot come back", !mergeState(p10, p9).PJP.done["4887526|2026-10-05"].tx);

  // the "remind me again next round" flag and the explicit clear marker ride on the
  // same record (nx / cl) — new fields must not cost anything that was there before
  const nx = JSON.parse(JSON.stringify(p10));
  nx.PJP.done["2493638|2026-10-20"] =
    { v: 1, by: "ชลศิต", at: 9000, tx: "ขอโปรใหม่", f: ["pay"], nx: 1 };
  const p11 = mergeState(p10, nx);
  check("the remind-next-round flag is saved", p11.PJP.done["2493638|2026-10-20"].nx === 1);
  check("...and a tab that predates the flag cannot strip it",
        mergeState(p11, p10).PJP.done["2493638|2026-10-20"].nx === 1);

  const cl = JSON.parse(JSON.stringify(p11));
  cl.PJP.done["2493638|2026-10-26"] = { v: 1, by: "ชลศิต", at: 10000, cl: 1 };
  const p12 = mergeState(p11, cl);
  check("clearing writes a NEW dated record rather than editing the old one",
        p12.PJP.done["2493638|2026-10-26"].cl === 1 &&
        p12.PJP.done["2493638|2026-10-20"].tx === "ขอโปรใหม่");
  check("...so the history of what was outstanding is still on file",
        Object.keys(p12.PJP.done).filter((k) => k.startsWith("2493638|")).length === 4,
        Object.keys(p12.PJP.done).join(" "));
  check("...and a stale tab cannot un-clear it",
        mergeState(p12, p11).PJP.done["2493638|2026-10-26"].cl === 1);

  // 🚫 PJP.out[code].dx — "dcode refused this shop when the DT Discount file was uploaded".
  // Read from the file dcode sends back (Customer_discount_Error.xlsx); it is a FIELD on the
  // outlet record, never a new section. The reader bumps that record's `up`, because
  // newestByUp settles a tie in the client's favour — so without the bump a tab left open
  // since before the field existed would win the tie and blank it.
  const dx = JSON.parse(JSON.stringify(p12));
  dx.PJP.out["2493638"] = Object.assign({}, dx.PJP.out["2493638"],
    { dx: { at: 11000, msg: ",Outlet Code should be active and valid", n: 6 }, up: 11000 });
  const p13 = mergeState(p12, dx);
  check("a shop dcode refused is marked on the outlet record it already had",
        p13.PJP.out["2493638"].dx.n === 6 &&
        /active and valid/.test(p13.PJP.out["2493638"].dx.msg));
  check("...without touching any other shop",
        !p13.PJP.out["4887526"].dx && p13.PJP.out["4887526"].n === "Washmax");
  check("...and a tab that never heard of the field cannot erase it",
        mergeState(p13, p12).PJP.out["2493638"].dx.n === 6);
  // the restore button writes dx:0 over it — never a deleted key, or a stale tab unions the
  // refusal straight back (the del:1 / ok:0 / it:{} rule)
  const dxBack = JSON.parse(JSON.stringify(p13));
  dxBack.PJP.out["2493638"] = Object.assign({}, dxBack.PJP.out["2493638"], { dx: 0, up: 12000 });
  const p14 = mergeState(p13, dxBack);
  check("bringing a shop back is dx:0 written over it, with the key still there",
        "dx" in p14.PJP.out["2493638"] && p14.PJP.out["2493638"].dx === 0);
  check("...and a stale tab cannot resurrect the refusal",
        mergeState(p14, p13).PJP.out["2493638"].dx === 0);
  // a Master re-upload must keep it — proved in the browser suite for the two readers, and
  // here for the merge: the Master's record is newer, so whatever it sends is what sticks
  const dxMaster = JSON.parse(JSON.stringify(p13));
  dxMaster.PJP.out["2493638"] = { n: "ธงฟ้าสารภี", la: 13.9, lo: 100.48, up: 13000,
    dx: { at: 11000, msg: ",Outlet Code should be active and valid", n: 6 } };
  check("a Master upload that carries dx over keeps it",
        mergeState(p13, dxMaster).PJP.out["2493638"].dx.n === 6);

  // uploading PJP must disturb nothing else
  check("the visit plan disturbs no other section",
        Object.keys(p12.ORDERS.data).length === Object.keys(srv.ORDERS.data).length &&
        Object.keys(p12.REQUESTS.data).length === Object.keys(srv.REQUESTS.data).length &&
        p12.STORE.stores.length === srv.STORE.stores.length);
  check("a new month's plan upload never touches the visit notes",
        Object.keys(p12.PJP.done).length === 6, Object.keys(p12.PJP.done).join(" "));
  check("looksEmpty: a PJP-only save does NOT count as real data (same as PLAN/PROMO)",
        looksEmpty({ DATA: {}, PJP: srv.PJP }) === true);
}

console.log("TEST 19 — monthly promotions and the prize money typed in against them");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.PROMO = {
    items: {
      pCombo: { m: "2026-10", type: "combo", name: "CT COMBO DRIVE : HPC", tgtPct: 35, by: "manager", at: 1000, up: 1000 },
      pEco: { m: "2026-10", type: "eco", name: "Eco Trophy ต.ค.", tgtPct: 27, by: "manager", at: 1000, up: 1000 },
    },
    res: {
      "pCombo|209611|HC1": { pjp: 129, tgt: 129, act: 40, up: 1000 },
      "pCombo|209612|HC1": { pjp: 89, tgt: 89, act: 50, up: 1000 },
      "pEco|209611|": { pjp: 247, tgt: 87, act: 100, money: 0, up: 1000 },
    },
    del: {},
  };

  // a tab from before the feature saves something else
  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.PROMO;
  const o1 = mergeState(srv, oldTab);
  check("a tab with no PROMO at all cannot erase the promotions",
        Object.keys(o1.PROMO.items).length === 2 && Object.keys(o1.PROMO.res).length === 3);

  // last month's promotions must survive adding this month's
  const nov = JSON.parse(JSON.stringify(o1));
  nov.PROMO.items.pNov = { m: "2026-11", type: "extra", name: "HC Extra Dist พ.ย.", tgtPct: 25, by: "manager", at: 2000, up: 2000 };
  const o2 = mergeState(o1, nov);
  check("adding next month's promotion keeps the previous month's",
        !!o2.PROMO.items.pCombo && !!o2.PROMO.items.pEco && !!o2.PROMO.items.pNov,
        Object.keys(o2.PROMO.items).join(","));
  check("...and keeps every result row already typed in", Object.keys(o2.PROMO.res).length === 3);

  // pasting one promotion's report must not disturb another's rows
  const paste = JSON.parse(JSON.stringify(o2));
  paste.PROMO.res["pEco|209612|"] = { pjp: 221, tgt: 78, act: 102, up: 3000 };
  paste.PROMO.res["pEco|209613|"] = { pjp: 266, tgt: 94, act: 104, up: 3000 };
  const o3 = mergeState(o2, paste);
  check("pasting one promotion's report only adds its own rows",
        Object.keys(o3.PROMO.res).length === 5 && o3.PROMO.res["pCombo|209611|HC1"].act === 40,
        Object.keys(o3.PROMO.res).join(" "));

  // THE case keyMerge would get wrong: a stale tab holding the pre-correction number
  const fix = JSON.parse(JSON.stringify(o3));
  fix.PROMO.res["pCombo|209611|HC1"] = { pjp: 129, tgt: 129, act: 61, up: 4000 };   // corrected at noon
  const o4 = mergeState(o3, fix);
  check("a corrected result is taken", o4.PROMO.res["pCombo|209611|HC1"].act === 61);
  const o5 = mergeState(o4, JSON.parse(JSON.stringify(o3)));                        // morning tab saves again
  check("a stale tab CANNOT roll a corrected result back", o5.PROMO.res["pCombo|209611|HC1"].act === 61,
        o5.PROMO.res["pCombo|209611|HC1"].act);
  const edit = JSON.parse(JSON.stringify(o5));
  edit.PROMO.items.pCombo = { ...edit.PROMO.items.pCombo, tgtPct: 40, up: 5000 };
  const o6 = mergeState(o5, edit);
  check("an edited promotion is taken", o6.PROMO.items.pCombo.tgtPct === 40);
  check("...and a stale tab cannot undo the edit", mergeState(o6, o5).PROMO.items.pCombo.tgtPct === 40);

  // the screenshot of the report the numbers were typed from (PROMO.items[id].reps)
  const rep = JSON.parse(JSON.stringify(o6));
  rep.PROMO.items.pCombo = { ...rep.PROMO.items.pCombo,
    reps: [{ u: "https://blob/bd-promoimg-1.jpg", line: "HC1", at: 5500, by: "ผู้จัดการ" }], up: 5500 };
  const r1 = mergeState(o6, rep);
  check("the report screenshot attached to a promotion survives a save",
        (r1.PROMO.items.pCombo.reps || []).length === 1, JSON.stringify(r1.PROMO.items.pCombo.reps));
  check("...and attaching it changed no result row",
        r1.PROMO.res["pCombo|209611|HC1"].act === 61 && Object.keys(r1.PROMO.res).length === Object.keys(o6.PROMO.res).length);
  check("...a stale tab that never saw it cannot strip it off",
        (mergeState(r1, o6).PROMO.items.pCombo.reps || []).length === 1);
  const rep2 = JSON.parse(JSON.stringify(r1));
  rep2.PROMO.items.pCombo = { ...rep2.PROMO.items.pCombo,
    reps: rep2.PROMO.items.pCombo.reps.concat([{ u: "https://blob/bd-promoimg-2.jpg", line: "BWPC1", at: 5600 }]), up: 5600 };
  const r2 = mergeState(r1, rep2);
  check("...a second report screenshot is added, the first is kept",
        r2.PROMO.items.pCombo.reps.length === 2 &&
        r2.PROMO.items.pCombo.reps[0].u === "https://blob/bd-promoimg-1.jpg");
  check("...and the slide images (imgs) are a separate list, untouched by reps",
        !r2.PROMO.items.pCombo.imgs || !r2.PROMO.items.pCombo.imgs.length);

  // deleting a promotion: tombstone, and it takes its OWN results with it — nobody else's
  const plain = JSON.parse(JSON.stringify(o6));
  delete plain.PROMO.items.pEco;
  check("deleting the key alone does NOT remove a promotion", !!mergeState(o6, plain).PROMO.items.pEco);
  const tomb = JSON.parse(JSON.stringify(plain));
  tomb.PROMO.del = { pEco: 6000 };
  const o7 = mergeState(o6, tomb);
  check("a tombstone DOES remove it", !o7.PROMO.items.pEco);
  check("...and removes that promotion's result rows too",
        !o7.PROMO.res["pEco|209611|"] && !o7.PROMO.res["pEco|209612|"], Object.keys(o7.PROMO.res).join(" "));
  check("...while every OTHER promotion's results are untouched",
        o7.PROMO.res["pCombo|209611|HC1"].act === 61 && !!o7.PROMO.res["pCombo|209612|HC1"],
        Object.keys(o7.PROMO.res).join(" "));
  check("...and a stale tab cannot bring the deleted promotion back", !mergeState(o7, o6).PROMO.items.pEco);
  const back = JSON.parse(JSON.stringify(o7));
  back.PROMO.items.pEco = { m: "2026-10", type: "eco", name: "Eco Trophy ต.ค. (แก้ใหม่)", tgtPct: 27, by: "manager", at: 1000, up: 7000 };
  delete back.PROMO.del.pEco;
  const o8 = mergeState(o7, back);
  check("re-adding that promotion later wins over the tombstone", !!o8.PROMO.items.pEco);
  check("...and clears the tombstone so it stops being deleted every save", !o8.PROMO.del.pEco);

  // a promotion id that is a prefix of another must not lose its rows to the other's delete
  const pfx = JSON.parse(JSON.stringify(o8));
  pfx.PROMO.items.p = { m: "2026-10", type: "flash", name: "สั้นจนเป็น prefix", by: "manager", at: 1000, up: 1000 };
  pfx.PROMO.res["p|209611|"] = { pjp: 10, tgt: 5, act: 7, up: 1000 };
  pfx.PROMO.res["pCombo|209614|HC1"] = { pjp: 1, tgt: 1, act: 1, up: 1000 };
  const o9 = mergeState(o8, pfx);
  const killP = JSON.parse(JSON.stringify(o9));
  delete killP.PROMO.items.p; killP.PROMO.del = { p: 8000 };
  const o10 = mergeState(o9, killP);
  check("deleting promotion \"p\" does not take \"pCombo\"'s rows with it",
        !o10.PROMO.res["p|209611|"] && !!o10.PROMO.res["pCombo|209611|HC1"] && !!o10.PROMO.res["pCombo|209614|HC1"],
        Object.keys(o10.PROMO.res).join(" "));

  // first save into an empty store, and no cross-section damage
  const first = mergeState(null, { DATA: server.DATA, PROMO: srv.PROMO });
  check("first save into an empty store keeps the promotions", !!first.PROMO.items.pCombo);
  check("promotions disturb no other section",
        Object.keys(o10.DATA.monthly).length === 2 && !!o10.PSTORE.rounds["2026-06-30"] &&
        o10.ORDERS.dates.length === 2 && Object.keys(o10.REQUESTS.data).length >= 1 &&
        Object.keys(o10.KPI.data).length === 2 && !!o10.PLAN);
  check("looksEmpty: a promotions-only save does NOT count as real data (same as DCI/MINSTOCK/PLAN)",
        looksEmpty({ DATA: {}, PROMO: srv.PROMO }) === true);
}

/* ============================================================================
 * 📦 สต็อคกลาง (CSTOCK) — ของที่ตัดบิลไว้ก่อนแล้วยังค้าง
 * แอดมินถือไฟล์ Excel ฉบับเดียว แล้วอัพทับทุกรอบที่มีการเคลียร์ของออกไป
 * สิ่งที่ห้ามเกิด: ไฟล์ที่กรอกไม่ครบ (หรือแท็บเก่า) ลบลอตที่เซิร์ฟเวอร์มีอยู่
 * ==========================================================================*/
{
  const base = JSON.parse(JSON.stringify(server));
  const srv = JSON.parse(JSON.stringify(base));
  srv.CSTOCK = {
    lots: {
      "ST-01": { id: "ST-01", d: "2026-10-22", own: "PT", nm: "คอมฟอร์ท อินโนเซนท์", cs: 10,
                 clr: [{ d: "2026-10-25", who: "คุณกรานรุ้ง", cs: 4 }], up: 1000 },
      "ST-02": { id: "ST-02", d: "2026-10-27", own: "พี่แอ๊ะ", nm: "โอโม ซอฟท์ ทัช", cs: 11,
                 clr: [], up: 1000 },
    },
    del: {}, up: 1000,
  };

  // แท็บเก่าที่ยังไม่รู้จักสต็อคกลางเลย
  const oldTab = JSON.parse(JSON.stringify(base));
  delete oldTab.CSTOCK;
  const c1 = mergeState(srv, oldTab);
  check("แท็บเก่าที่ไม่มี CSTOCK เลย ลบลอตที่เก็บไว้ไม่ได้",
        Object.keys(c1.CSTOCK.lots).length === 2 && c1.CSTOCK.lots["ST-01"].clr.length === 1);

  // ไฟล์รอบใหม่ของแอดมิน: มีแค่ลอตที่เขากำลังตามอยู่ + เพิ่มลอตใหม่
  const round2 = JSON.parse(JSON.stringify(base));
  round2.CSTOCK = { lots: {
    "ST-01": { id: "ST-01", d: "2026-10-22", own: "PT", nm: "คอมฟอร์ท อินโนเซนท์", cs: 10,
               clr: [{ d: "2026-10-25", who: "คุณกรานรุ้ง", cs: 4 },
                     { d: "2026-10-30", who: "ลัดดาวัล", cs: 6 }], up: 2000 },
    "ST-03": { id: "ST-03", d: "2026-10-29", own: "พี่แอ๊ะ", nm: "คนอร์", cs: 4, clr: [], up: 2000 },
  }, del: {}, up: 2000 };
  const c2 = mergeState(c1, round2);
  check("อัพไฟล์รอบใหม่ที่ไม่มี ST-02 อยู่ในไฟล์ → ST-02 ต้องยังอยู่",
        !!c2.CSTOCK.lots["ST-02"] && c2.CSTOCK.lots["ST-02"].cs === 11,
        Object.keys(c2.CSTOCK.lots).join(","));
  check("...ลอตเดิมรับรายการเคลียร์ใหม่ครบ (เคลียร์เพิ่มเป็น 2 ครั้ง)",
        c2.CSTOCK.lots["ST-01"].clr.length === 2 &&
        c2.CSTOCK.lots["ST-01"].clr[1].who === "ลัดดาวัล");
  check("...และลอตใหม่เข้ามาด้วย", !!c2.CSTOCK.lots["ST-03"]);

  // แท็บที่เปิดค้างไว้ก่อนแอดมินบันทึกการเคลียร์ ต้องย้อนยอดคืนไม่ได้
  const stale = JSON.parse(JSON.stringify(base));
  stale.CSTOCK = { lots: {
    "ST-01": { id: "ST-01", d: "2026-10-22", own: "PT", nm: "คอมฟอร์ท อินโนเซนท์", cs: 10,
               clr: [{ d: "2026-10-25", who: "คุณกรานรุ้ง", cs: 4 }], up: 900 },
  }, del: {}, up: 900 };
  const c3 = mergeState(c2, stale);
  check("🛟 แท็บเก่า (up เก่ากว่า) ย้อนรายการเคลียร์ที่บันทึกไปแล้วไม่ได้",
        c3.CSTOCK.lots["ST-01"].clr.length === 2,
        JSON.stringify(c3.CSTOCK.lots["ST-01"].clr.length));

  // ลบลอตที่คีย์ผิด ต้องใช้ tombstone และแท็บเก่าต้องปลุกกลับไม่ได้
  const kill = JSON.parse(JSON.stringify(c3));
  delete kill.CSTOCK.lots["ST-03"];
  kill.CSTOCK.del = { "ST-03": 5000 };
  const c4 = mergeState(c3, kill);
  check("ลบลอตที่คีย์ผิดด้วย tombstone ได้จริง", !c4.CSTOCK.lots["ST-03"]);
  const revive = JSON.parse(JSON.stringify(base));
  revive.CSTOCK = { lots: { "ST-03": { id: "ST-03", nm: "คนอร์", cs: 4, clr: [], up: 2000 } }, del: {}, up: 2000 };
  const c5 = mergeState(c4, revive);
  check("🛟 แท็บเก่าปลุกลอตที่ลบไปแล้วกลับมาไม่ได้", !c5.CSTOCK.lots["ST-03"]);
  const redo = JSON.parse(JSON.stringify(base));
  redo.CSTOCK = { lots: { "ST-03": { id: "ST-03", nm: "คนอร์ (คีย์ใหม่)", cs: 4, clr: [], up: 9000 } }, del: {}, up: 9000 };
  const c6 = mergeState(c5, redo);
  check("...แต่ถ้าแอดมินคีย์ลอตนั้นกลับเข้ามาใหม่ (up ใหม่กว่า tombstone) ต้องได้",
        !!c6.CSTOCK.lots["ST-03"] && c6.CSTOCK.lots["ST-03"].nm === "คนอร์ (คีย์ใหม่)");

  const firstC = mergeState(null, { DATA: server.DATA, CSTOCK: srv.CSTOCK });
  check("บันทึกครั้งแรกในที่เก็บว่าง ลอตไม่หาย", !!firstC.CSTOCK.lots["ST-01"]);

  /* ------------------------------------------------------------------
   * 🧾 ใบตัดบิลที่แอดมินกรอกในเว็บ (slips / sdel) + ไฟล์ร้าน Ex.export (ex)
   * เจ้าของสั่ง 4 พ.ย. 69: เลิกทำผ่าน Excel · "ซับมิทก่อนแล้วมาอัพไฟล์ทีหลังก็ได้"
   * ซึ่งหมายความว่าหัวใบกับไฟล์ร้าน **ถูกบันทึกคนละเวลา คนละแท็บ** ได้
   * ------------------------------------------------------------------ */
  const B1 = "B20261104-01";
  const srvB = JSON.parse(JSON.stringify(base));
  srvB.CSTOCK = {
    lots: {
      [B1 + "-r1"]: { id: B1 + "-r1", sl: B1, sq: 1, d: "2026-11-04", nm: "โอโม ซอฟท์ ทัช",
                      code: "65660382", cs: 8, pc: 0, ln: "CT11", clr: [], up: 1000 },
      [B1 + "-r2"]: { id: B1 + "-r2", sl: B1, sq: 2, d: "2026-11-04", nm: "โอโม ซอฟท์ ทัช",
                      code: "65660382", cs: 8, pc: 0, ln: "CT12", clr: [], up: 1000 },
    },
    del: {},
    slips: { [B1]: { id: B1, d: "2026-11-04", own: "Supervisor", nw: "จัดของแยกไว้", ng: "รอขายเข้าร้าน", up: 1000 } },
    sdel: {},
    ex: { [B1]: { file: "Ex.export.xlsx", d: "2026-11-04", n: 60, val: 2977.2,
                  rows: [{ c: "4862412", n: "ประภัสสร", v: 49.62 }], up: 1200 } },
    up: 1200,
  };
  // แท็บเก่าที่ยังไม่รู้จักใบตัดบิลเลย (รุ่นก่อนฟีเจอร์นี้)
  const preBill = JSON.parse(JSON.stringify(base));
  preBill.CSTOCK = { lots: srvB.CSTOCK.lots, del: {}, up: 1000 };
  const b1 = mergeState(srvB, preBill);
  check("🛟 แท็บรุ่นก่อนมีใบตัดบิล บันทึกทับแล้วใบ+ไฟล์ร้านยังอยู่ครบ",
        !!b1.CSTOCK.slips[B1] && b1.CSTOCK.slips[B1].nw === "จัดของแยกไว้" &&
        !!b1.CSTOCK.ex[B1] && b1.CSTOCK.ex[B1].n === 60,
        JSON.stringify(Object.keys(b1.CSTOCK.slips || {})));

  // ใบใหม่จากอีกวัน ต้องไม่ลบใบเดิม
  const B2 = "B20261105-01";
  const addBill = JSON.parse(JSON.stringify(base));
  addBill.CSTOCK = { lots: {
      [B2 + "-r1"]: { id: B2 + "-r1", sl: B2, sq: 1, d: "2026-11-05", nm: "คนอร์", cs: 4, pc: 48, ln: "CT15", clr: [], up: 3000 },
    }, del: {},
    slips: { [B2]: { id: B2, d: "2026-11-05", own: "CT15", nw: "", ng: "", up: 3000 } },
    sdel: {}, ex: {}, up: 3000 };
  const b2 = mergeState(b1, addBill);
  check("ตัดบิลใบใหม่ → ใบเดิมและแถวเดิมยังอยู่ครบทั้งคู่",
        !!b2.CSTOCK.slips[B1] && !!b2.CSTOCK.slips[B2] &&
        Object.keys(b2.CSTOCK.lots).filter(k => k.startsWith("B")).length === 3,
        Object.keys(b2.CSTOCK.slips).join(","));
  check("...และไฟล์ร้านของใบเดิมไม่ถูกบันทึกใบใหม่ลบทิ้ง", !!b2.CSTOCK.ex[B1]);

  // 🔑 เหตุผลที่ ex ต้องแยก map: แท็บที่ "ซับมิทใบไว้ก่อนอัพไฟล์" บันทึกทับทีหลัง
  const staleBill = JSON.parse(JSON.stringify(base));
  staleBill.CSTOCK = { lots: {}, del: {},
    slips: { [B1]: { id: B1, d: "2026-11-04", own: "Supervisor", nw: "จัดของแยกไว้", ng: "รอขายเข้าร้าน", up: 1000 } },
    sdel: {}, ex: {}, up: 1000 };
  const b3 = mergeState(b2, staleBill);
  check("🛟 แท็บที่ยังไม่มีไฟล์ร้าน บันทึกหัวใบทับ → ไฟล์ร้านที่อัพทีหลังไม่หาย",
        !!b3.CSTOCK.ex[B1] && b3.CSTOCK.ex[B1].n === 60);
  check("🛟 ...และแถวสินค้าของใบนั้นก็ยังอยู่ (แท็บส่ง lots มาว่าง)",
        !!b3.CSTOCK.lots[B1 + "-r1"] && !!b3.CSTOCK.lots[B1 + "-r2"]);
  // ตรงกันข้าม: อัพไฟล์ร้านทีหลัง ต้องไม่ลบ Note ที่แก้ไปแล้ว
  const noteFirst = JSON.parse(JSON.stringify(base));
  noteFirst.CSTOCK = { lots: {}, del: {},
    slips: { [B1]: { id: B1, d: "2026-11-04", own: "Supervisor", nw: "ส่งคลัง 2 รอบ", ng: "ลัดดาวัลย์", up: 5000 } },
    sdel: {}, ex: {}, up: 5000 };
  const b4 = mergeState(b3, noteFirst);
  const exLater = JSON.parse(JSON.stringify(base));
  exLater.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {},
    ex: { [B1]: { file: "Ex.export (2).xlsx", d: "2026-11-04", n: 61, val: 3000, rows: [], up: 6000 } }, up: 6000 };
  const b5 = mergeState(b4, exLater);
  check("🔑 อัพไฟล์ร้านทีหลัง → Note ที่แอดมินพิมพ์ไว้ไม่ถูกทับหาย",
        b5.CSTOCK.slips[B1].nw === "ส่งคลัง 2 รอบ" && b5.CSTOCK.ex[B1].n === 61,
        b5.CSTOCK.slips[B1].nw + " / " + b5.CSTOCK.ex[B1].n);

  // 🔑 หมวดออเดอร์ (g = A ตัดบิลแล้วยังไม่ส่ง / B ส่งแล้วยังไม่ตัดบิล) อยู่บน "ตัวใบเอง"
  //    ไม่ได้เป็น section ใหม่ จึงไป merge รวมกับใบทั้งเรคอร์ด — แท็บเก่าที่เปิดค้างไว้ตั้งแต่
  //    ก่อนมีช่องนี้ บันทึกทับด้วย up ที่เก่ากว่า ต้องไม่ดันใบกลุ่ม B กลับไปเป็นกลุ่ม A
  const grpB = JSON.parse(JSON.stringify(base));
  grpB.CSTOCK = { lots: {}, del: {},
    slips: { [B1]: { id: B1, d: "2026-11-04", own: "Supervisor", g: "B",
                     nw: "ส่งคลัง 2 รอบ", ng: "ลัดดาวัลย์", up: 7000 } },
    sdel: {}, ex: {}, up: 7000 };
  const b5b = mergeState(b5, grpB);
  check("ตั้งใบเป็นกลุ่ม 'ส่งของแล้ว ยังไม่ตัดบิล' ได้", b5b.CSTOCK.slips[B1].g === "B");
  const oldTabNoG = JSON.parse(JSON.stringify(base));
  oldTabNoG.CSTOCK = { lots: {}, del: {},
    slips: { [B1]: { id: B1, d: "2026-11-04", own: "Supervisor",
                     nw: "ส่งคลัง 2 รอบ", ng: "ลัดดาวัลย์", up: 2000 } },
    sdel: {}, ex: {}, up: 2000 };
  const b5c = mergeState(b5b, oldTabNoG);
  check("🛟 แท็บเก่าที่ยังไม่รู้จักช่องหมวด บันทึกทับ → ใบกลุ่ม B ไม่ถูกดันกลับเป็น A",
        b5c.CSTOCK.slips[B1].g === "B", String(b5c.CSTOCK.slips[B1].g));
  check("🛟 ...และไฟล์ร้าน/แถวสินค้าของใบนั้นก็ยังอยู่ครบ",
        !!b5c.CSTOCK.ex[B1] && !!b5c.CSTOCK.lots[B1 + "-r1"] && !!b5c.CSTOCK.lots[B1 + "-r2"]);

  // ลบใบทั้งใบ = tombstone ของใบ + ไฟล์ร้านของใบนั้นต้องไปด้วย
  const killBill = JSON.parse(JSON.stringify(b5c));
  delete killBill.CSTOCK.slips[B2];
  killBill.CSTOCK.sdel = { [B2]: 8000 };
  const b6 = mergeState(b5, killBill);
  check("ลบใบที่คีย์ผิดด้วย tombstone ได้", !b6.CSTOCK.slips[B2] && !!b6.CSTOCK.sdel[B2]);
  const reviveBill = JSON.parse(JSON.stringify(base));
  reviveBill.CSTOCK = { lots: {}, del: {},
    slips: { [B2]: { id: B2, d: "2026-11-05", up: 3000 } }, sdel: {},
    ex: { [B2]: { file: "เก่า.xlsx", n: 9, rows: [], up: 3000 } }, up: 3000 };
  const b7 = mergeState(b6, reviveBill);
  check("🛟 แท็บเก่าปลุกใบที่ลบไปแล้วกลับมาไม่ได้ (ทั้งใบและไฟล์ร้าน)",
        !b7.CSTOCK.slips[B2] && !b7.CSTOCK.ex[B2]);
  const redoBill = JSON.parse(JSON.stringify(base));
  redoBill.CSTOCK = { lots: {}, del: {},
    slips: { [B2]: { id: B2, d: "2026-11-05", nw: "คีย์ใหม่", up: 9000 } }, sdel: {}, ex: {}, up: 9000 };
  const b8 = mergeState(b7, redoBill);
  check("...แต่ถ้าแอดมินคีย์ใบนั้นกลับเข้ามาใหม่ (up ใหม่กว่า tombstone) ต้องได้",
        !!b8.CSTOCK.slips[B2] && b8.CSTOCK.slips[B2].nw === "คีย์ใหม่");
  check("ใบตัดบิลไม่ไปกวนลอตที่มาจากไฟล์ Excel รอบเก่า",
        !!b8.CSTOCK.lots["ST-01"] === false && !!b8.CSTOCK.lots[B1 + "-r1"],
        Object.keys(b8.CSTOCK.lots).join(","));
  /* ------------------------------------------------------------------
   * 🏪 ร้านที่ "คีย์เอง" ในใบตัดบิล (ex[sid].man) — เจ้าของสั่ง 6 พ.ย. 69
   * *"บางออเดอร์เราคีย์เข้าไม่เยอะ แค่ 1 ร้านจะไม่ได้อัพไฟล์ excel"*
   * ex ทั้งก้อนเป็น newest-wins ดังนั้นถ้าไม่ union รายแถว แท็บที่อัพไฟล์ทีหลัง
   * (หรือแท็บรุ่นก่อนที่ไม่รู้จัก man) จะกินร้านที่คีย์มือหายทั้งหมด
   * ------------------------------------------------------------------ */
  const M1 = { id: "m1", m: 1, c: "4862412", n: "ปิโตรเลียมไทย", v: 1200, at: 7000 };
  const M2 = { id: "m2", m: 1, c: "4870011", n: "ซีอาร์ซีไทวัสดุ", v: 980, at: 7100 };
  const manTab = JSON.parse(JSON.stringify(base));
  manTab.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {},
    ex: { [B1]: { d: "2026-11-04", man: [M1], up: 7000 } }, up: 7000 };
  const m1 = mergeState(b8, manTab);
  check("🏪 คีย์ร้านเองใส่ใบที่มีไฟล์อยู่แล้ว → ได้ทั้งแถวจากไฟล์และแถวที่คีย์เอง",
        m1.CSTOCK.ex[B1].man.length === 1 && m1.CSTOCK.ex[B1].man[0].c === "4862412" &&
        m1.CSTOCK.ex[B1].n === 61,
        JSON.stringify(m1.CSTOCK.ex[B1].man));
  // แท็บอื่นอัพไฟล์ Ex.export ทับทีหลัง — ของที่คีย์มือต้องไม่หาย
  const exOver = JSON.parse(JSON.stringify(base));
  exOver.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {},
    ex: { [B1]: { file: "Ex.export (3).xlsx", d: "2026-11-04", n: 70, val: 5000,
                  rows: [{ c: "4862412", n: "ประภัสสร", v: 49.62 }], up: 9000 } }, up: 9000 };
  const m2 = mergeState(m1, exOver);
  check("🛟 แท็บอื่นอัพไฟล์ร้านทับทีหลัง → ร้านที่แอดมินคีย์เองไม่หาย",
        m2.CSTOCK.ex[B1].file === "Ex.export (3).xlsx" &&
        (m2.CSTOCK.ex[B1].man || []).length === 1 && m2.CSTOCK.ex[B1].man[0].id === "m1",
        JSON.stringify((m2.CSTOCK.ex[B1].man || []).map(x => x.id)));
  // สองแท็บคีย์คนละร้านพร้อมกัน — ต้องได้ทั้งคู่ ไม่ใช่ตัวใดตัวหนึ่ง
  const manTab2 = JSON.parse(JSON.stringify(base));
  manTab2.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {},
    ex: { [B1]: { d: "2026-11-04", man: [M2], up: 7100 } }, up: 7100 };
  const m3 = mergeState(m2, manTab2);
  check("🛟 สองแท็บคีย์คนละร้านในใบเดียวกัน → อยู่ครบทั้งสองร้าน",
        (m3.CSTOCK.ex[B1].man || []).length === 2 &&
        m3.CSTOCK.ex[B1].man.map(x => x.id).sort().join(",") === "m1,m2",
        JSON.stringify(m3.CSTOCK.ex[B1].man.map(x => x.c)));
  // เอาร้านออก = ธง x:1 (ไม่ตัดออกจากอาเรย์) แท็บเก่าจึงปลุกกลับมาไม่ได้
  const manDel = JSON.parse(JSON.stringify(base));
  manDel.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {},
    ex: { [B1]: { d: "2026-11-04", man: [Object.assign({}, M1, { x: 1, at: 9500 })], up: 9500 } }, up: 9500 };
  const m4 = mergeState(m3, manDel);
  const live = (m4.CSTOCK.ex[B1].man || []).filter(r => !r.x);
  check("เอาร้านที่คีย์ผิดออกได้ (ธง x:1) และร้านอีกตัวยังอยู่",
        live.length === 1 && live[0].id === "m2",
        JSON.stringify((m4.CSTOCK.ex[B1].man || []).map(x => x.id + (x.x ? "(x)" : ""))));
  const manRevive = JSON.parse(JSON.stringify(base));
  manRevive.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {},
    ex: { [B1]: { d: "2026-11-04", man: [M1, M2], up: 9600 } }, up: 9600 };
  const m5 = mergeState(m4, manRevive);
  check("🛟 แท็บเก่าที่ยังเห็นร้านที่ถูกเอาออก บันทึกทับแล้วมันต้องไม่กลับมา",
        ((m5.CSTOCK.ex[B1].man || []).filter(r => r.id === "m1")[0] || {}).x === 1,
        JSON.stringify((m5.CSTOCK.ex[B1].man || []).map(x => x.id + (x.x ? "(x)" : ""))));
  check("🛟 ลบทั้งใบแล้ว ร้านที่คีย์เองไปด้วย (ไม่เหลือค้างใน ex)",
        !mergeState(m5, (() => { const k = JSON.parse(JSON.stringify(base));
          k.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: { [B1]: 99000 }, ex: {}, up: 99000 };
          return k; })()).CSTOCK.ex[B1]);

  check("looksEmpty: บันทึกที่มีแต่ใบตัดบิล ยังไม่นับว่าเป็นข้อมูลจริง",
        looksEmpty({ DATA: {}, CSTOCK: srvB.CSTOCK }) === true);
  check("สต็อคกลางไม่ไปกวนก้อนอื่น",
        Object.keys(c6.DATA.monthly).length === 2 && !!c6.PSTORE.rounds["2026-06-30"] &&
        c6.ORDERS.dates.length === 2 && !!c6.PLAN && !!c6.PROMO && !!c6.PJP &&
        Object.keys(c6.KPI.data).length === 2);
  check("looksEmpty: บันทึกที่มีแต่สต็อคกลาง ยังไม่นับว่าเป็นข้อมูลจริง (เหมือน PLAN/PROMO)",
        looksEmpty({ DATA: {}, CSTOCK: srv.CSTOCK }) === true);

  /* ------------------------------------------------------------------
   * 📦 ออเดอร์พิเศษ (CSTOCK.sub / subdel) — เจ้าของสั่ง 18 พ.ย. 69
   * ออเดอร์ย่อย 1 ใบ มี 4 ทีมเขียนคนละขั้น คนละเวลา คนละเครื่อง
   *   s3 แอดมินตรวจ · s4 คลังจัดของ · s5 สายส่งส่งของ · s6 แอดมินปิดงาน
   * ถ้า merge แบบ newest-wins ทั้งเรคอร์ด แท็บเซลล์ที่เปิดค้างไว้ตั้งแต่เช้า
   * จะลบการติ๊กของคลัง/สายส่งทิ้งทันทีที่บันทึกอะไรก็ตาม
   * ------------------------------------------------------------------ */
  const SK = B1 + "|BDD0100000006";
  const SK2 = B1 + "|BDD0100000007";
  const subSrv = JSON.parse(JSON.stringify(m5));
  subSrv.CSTOCK.sub = {
    [SK]: { sid: B1, no: "BDD0100000006", ln: "209611", by: "ct11", byName: "CT11 · ชลศิต",
            at: 10000, up: 10400,
            s3: { ok: 1, by: "admin1", byName: "แอดมิน 1", at: 10200, tx: "ตรวจแล้ว" },
            s4: { ok: 1, by: "wh1", byName: "ทีมคลัง 1", at: 10300 },
            s5: { ok: 1, by: "ds1", byName: "ทีมสายส่ง 1", at: 10400 } },
    [SK2]: { sid: B1, no: "BDD0100000007", ln: "209612", by: "ct12", byName: "CT12", at: 10100, up: 10100 },
  };
  subSrv.CSTOCK.subdel = {};

  // แท็บรุ่นก่อนมีฟีเจอร์นี้เลย (ไม่มี sub ในก้อนที่ส่งมา)
  const preSub = JSON.parse(JSON.stringify(base));
  preSub.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, up: 10500 };
  const u1 = mergeState(subSrv, preSub);
  check("🛟 แท็บรุ่นก่อนมีออเดอร์พิเศษ บันทึกทับแล้วออเดอร์ย่อยยังอยู่ครบ",
        Object.keys(u1.CSTOCK.sub || {}).length === 2 && u1.CSTOCK.sub[SK].s5.byName === "ทีมสายส่ง 1",
        JSON.stringify(Object.keys(u1.CSTOCK.sub || {})));

  // 🔑 แท็บเซลล์ที่เปิดค้างไว้ตั้งแต่ก่อนคลัง/สายส่งติ๊ก — บันทึกทับต้องไม่ลบการติ๊ก
  const staleSales = JSON.parse(JSON.stringify(base));
  staleSales.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, subdel: {},
    sub: { [SK]: { sid: B1, no: "BDD0100000006", ln: "209611", by: "ct11", byName: "CT11 · ชลศิต",
                   at: 10000, up: 10600 } },   // up ใหม่กว่า แต่ไม่มี s3/s4/s5 เลย
    up: 10600 };
  const u2 = mergeState(u1, staleSales);
  check("🔑 แท็บเซลล์ที่ไม่เห็นการติ๊กของคลัง/สายส่ง บันทึกทับแล้วการติ๊กต้องไม่หาย",
        !!u2.CSTOCK.sub[SK].s3 && !!u2.CSTOCK.sub[SK].s4 && !!u2.CSTOCK.sub[SK].s5 &&
        u2.CSTOCK.sub[SK].s4.byName === "ทีมคลัง 1",
        JSON.stringify(Object.keys(u2.CSTOCK.sub[SK])));

  // คลังกับสายส่งติ๊กพร้อมกันคนละเครื่อง — ต้องได้ทั้งคู่
  const whTab = JSON.parse(JSON.stringify(base));
  whTab.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, subdel: {},
    sub: { [SK2]: { sid: B1, no: "BDD0100000007", ln: "209612", at: 10100, up: 11000,
                    s4: { ok: 1, by: "wh2", byName: "ทีมคลัง 2", at: 11000 } } }, up: 11000 };
  const dsTab = JSON.parse(JSON.stringify(base));
  dsTab.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, subdel: {},
    sub: { [SK2]: { sid: B1, no: "BDD0100000007", ln: "209612", at: 10100, up: 11010,
                    s5: { ok: 1, by: "ds2", byName: "ทีมสายส่ง 2", at: 11010 } } }, up: 11010 };
  const u3 = mergeState(mergeState(u2, whTab), dsTab);
  check("🔑 คลังกับสายส่งติ๊กคนละเครื่องพร้อมกัน → อยู่ครบทั้งสองขั้น",
        u3.CSTOCK.sub[SK2].s4.byName === "ทีมคลัง 2" && u3.CSTOCK.sub[SK2].s5.byName === "ทีมสายส่ง 2",
        JSON.stringify(u3.CSTOCK.sub[SK2]));

  // ยกเลิกติ๊ก = ok:0 ทับ (ไม่ลบคีย์) แท็บเก่าจึงปลุกกลับมาไม่ได้
  const untick = JSON.parse(JSON.stringify(base));
  untick.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, subdel: {},
    sub: { [SK]: { sid: B1, no: "BDD0100000006", ln: "209611", at: 10000, up: 12000,
                   s4: { ok: 0, by: "wh1", byName: "ทีมคลัง 1", at: 12000 } } }, up: 12000 };
  const u4 = mergeState(u3, untick);
  check("ยกเลิกติ๊กขั้นคลังได้ (ok:0) และขั้นอื่นไม่กระทบ",
        u4.CSTOCK.sub[SK].s4.ok === 0 && u4.CSTOCK.sub[SK].s5.ok === 1);
  const staleTick = JSON.parse(JSON.stringify(base));
  staleTick.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, subdel: {},
    sub: { [SK]: { sid: B1, no: "BDD0100000006", ln: "209611", at: 10000, up: 10300,
                   s4: { ok: 1, by: "wh1", byName: "ทีมคลัง 1", at: 10300 } } }, up: 10300 };
  const u5 = mergeState(u4, staleTick);
  check("🛟 แท็บเก่าที่ยังเห็นติ๊กเดิม บันทึกทับแล้วการยกเลิกต้องไม่ถูกปลุกกลับ",
        u5.CSTOCK.sub[SK].s4.ok === 0, JSON.stringify(u5.CSTOCK.sub[SK].s4));

  // เซลล์กรอกเลขผิดแล้วลบ = tombstone · แท็บเก่าปลุกกลับไม่ได้ แต่กรอกใหม่ได้
  const killSub = JSON.parse(JSON.stringify(base));
  killSub.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {},
    subdel: { [SK2]: 13000 }, up: 13000 };
  const u6 = mergeState(u5, killSub);
  check("เซลล์ลบเลขที่กรอกผิดได้ (tombstone)", !u6.CSTOCK.sub[SK2] && !!u6.CSTOCK.subdel[SK2]);
  const reviveSub = JSON.parse(JSON.stringify(base));
  reviveSub.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, subdel: {},
    sub: { [SK2]: { sid: B1, no: "BDD0100000007", ln: "209612", at: 10100, up: 10100 } }, up: 10100 };
  check("🛟 แท็บเก่าปลุกเลขที่ลบแล้วกลับมาไม่ได้",
        !mergeState(u6, reviveSub).CSTOCK.sub[SK2]);
  const redoSub = JSON.parse(JSON.stringify(base));
  redoSub.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, subdel: {},
    sub: { [SK2]: { sid: B1, no: "BDD0100000007", ln: "209612", at: 14000, up: 14000 } }, up: 14000 };
  const u7 = mergeState(u6, redoSub);
  check("...แต่กรอกเลขเดิมเข้ามาใหม่ (ใหม่กว่า tombstone) ต้องได้", !!u7.CSTOCK.sub[SK2]);
  check("ออเดอร์พิเศษไม่ไปกวนใบตัดบิล/ลอต/ไฟล์ร้านของเดิม",
        !!u7.CSTOCK.slips[B1] && !!u7.CSTOCK.ex[B1] && !!u7.CSTOCK.lots[B1 + "-r1"]);

  /* ================================================================
   * 📦 ออเดอร์พิเศษ 2 ขั้น (CSTOCK.key / CSTOCK.gin) — เจ้าของสั่ง 25 พ.ย. 69
   *   key["sid|วันที่|สาย"] = จำนวนที่หัวหน้าเซลล์กรอก
   *   gin["sid|วันที่"]      = ผลตรวจของแอดมินจากไฟล์ allocation
   * สองฝั่งนี้ทำงานคนละเวลาคนละเครื่อง ห้ามฝั่งใดลบฝั่งใด
   * ================================================================ */
  const KK = B1 + "|2026-11-20|CT11", GK = B1 + "|2026-11-20";
  const twoSrv = JSON.parse(JSON.stringify(u7));
  twoSrv.CSTOCK.key = { [KK]: { it: { "90000001": { sc: 5, sp: 0, fc: 1, fp: 0 } },
    by: "sup", byName: "หัวหน้าเซลล์", at: 20000 } };
  twoSrv.CSTOCK.gin = { [GK]: { g: ["141"], rows: { "CT11|90000001": { sc: 5, ss: 0, sp: 0, fc: 1, fs: 0, fp: 0 } },
    dd: ["2026-11-20"], by: "admin1", byName: "แอดมิน 1", at: 20100 } };
  /* แท็บรุ่นก่อนหน้า (ไม่รู้จักสองช่องนี้เลย) บันทึกทับ */
  const oldTab2 = JSON.parse(JSON.stringify(base));
  oldTab2.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 21000 };
  const t1 = mergeState(twoSrv, oldTab2);
  check("🛟 แท็บรุ่นก่อนบันทึกทับ จำนวนที่หัวหน้าเซลล์กรอกยังอยู่",
        !!(t1.CSTOCK.key || {})[KK] && t1.CSTOCK.key[KK].it["90000001"].sc === 5,
        JSON.stringify(t1.CSTOCK.key));
  check("🛟 ...และผลตรวจของแอดมินยังอยู่",
        !!(t1.CSTOCK.gin || {})[GK] && t1.CSTOCK.gin[GK].g[0] === "141");
  /* ฝั่งแอดมินบันทึกผลตรวจ จากแท็บที่ไม่มีของฝั่งเซลล์เลย */
  const admOnly = JSON.parse(JSON.stringify(base));
  admOnly.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, key: {},
    gin: { [GK]: { g: ["141", "142"], rows: {}, dd: [], by: "admin2", byName: "แอดมิน 2", at: 22000 } },
    up: 22000 };
  const t2 = mergeState(t1, admOnly);
  check("🔑 แอดมินบันทึกผลตรวจ ไม่ลบจำนวนที่ฝั่งเซลล์กรอกไว้",
        !!(t2.CSTOCK.key || {})[KK] && t2.CSTOCK.key[KK].it["90000001"].fc === 1);
  check("...และผลตรวจอันใหม่ชนะของเก่า", (t2.CSTOCK.gin[GK].g || []).length === 2);
  /* ฝั่งเซลล์แก้ตัวเลขจากแท็บที่ไม่มีผลตรวจของแอดมิน */
  const supOnly = JSON.parse(JSON.stringify(base));
  supOnly.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, gin: {},
    key: { [KK]: { it: { "90000001": { sc: 7, sp: 0, fc: 1, fp: 0 } }, by: "sup", at: 23000 },
           [B1 + "|2026-11-20|CT12"]: { it: { "90000001": { sc: 2, sp: 0, fc: 0, fp: 0 } }, by: "sup", at: 23000 } },
    up: 23000 };
  const t3 = mergeState(t2, supOnly);
  check("🔑 ฝั่งเซลล์แก้ตัวเลข ไม่ลบผลตรวจของแอดมิน",
        !!(t3.CSTOCK.gin || {})[GK] && (t3.CSTOCK.gin[GK].g || []).length === 2);
  check("...และตัวเลขใหม่ชนะ พร้อมสายที่เพิ่งเพิ่มเข้ามา",
        t3.CSTOCK.key[KK].it["90000001"].sc === 7 &&
        !!t3.CSTOCK.key[B1 + "|2026-11-20|CT12"]);
  /* แท็บเก่าที่ถือตัวเลขเดิม (at น้อยกว่า) ต้องย้อนของใหม่ไม่ได้ */
  const staleSup = JSON.parse(JSON.stringify(base));
  staleSup.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, gin: {},
    key: { [KK]: { it: { "90000001": { sc: 5, sp: 0, fc: 1, fp: 0 } }, by: "sup", at: 20000 } }, up: 24000 };
  const t4 = mergeState(t3, staleSup);
  check("🛟 แท็บเก่าที่ถือตัวเลขเดิม ย้อนของใหม่ไม่ได้", t4.CSTOCK.key[KK].it["90000001"].sc === 7);
  /* 💵 เงินในผลตรวจ (ช่อง GSV/NIV ของไฟล์ใบจัดของ — เพิ่ม 26 พ.ย. 69)
     แท็บรุ่นก่อนไม่รู้จัก money/g/v/mn เลย บันทึกทับแล้วเงินต้องไม่หาย */
  const gmSrv = JSON.parse(JSON.stringify(t4));
  gmSrv.CSTOCK.gin[GK] = { g: ["141", "142"], money: 1,
    rows: { "CT11|90000001": { sc: 5, ss: 0, sp: 0, fc: 1, fs: 0, fp: 0, g: 1500, v: 1100, mn: 1 } },
    dd: ["2026-11-20"], by: "admin1", at: 40000 };
  const gmOldTab = JSON.parse(JSON.stringify(base));
  gmOldTab.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 41000 };
  const gm1 = mergeState(gmSrv, gmOldTab);
  check("🛟 แท็บรุ่นก่อนบันทึกทับ เงิน GSV/NIV ในผลตรวจยังอยู่",
        gm1.CSTOCK.gin[GK].money === 1 &&
        gm1.CSTOCK.gin[GK].rows["CT11|90000001"].g === 1500 &&
        gm1.CSTOCK.gin[GK].rows["CT11|90000001"].v === 1100,
        JSON.stringify(gm1.CSTOCK.gin[GK]));
  /* 🎁 คู่ของแถมที่ถอดจากไฟล์ใบจัดของ + จำนวนร้าน (เพิ่ม 26 พ.ย. 69)
     เป็นช่องใหม่บนเรคอร์ดผลตรวจ ซึ่ง merge ทั้งเรคอร์ดตาม at — แท็บรุ่นก่อนต้องลบไม่ได้ */
  const gmMech = JSON.parse(JSON.stringify(t4));
  gmMech.CSTOCK.gin[GK] = { g: ["141"], money: 1, at: 50000, by: "admin1",
    rows: { "CT11|90000001": { sc: 5, fc: 1, sh: 40 } },
    mech: { "90000002": { b: "90000001", bq: [0, 0, 2], fq: [0, 0, 2], n: 40, hit: 40 } },
    shop: { "90000001": 40 }, dd: ["2026-11-20"] };
  const gmOld2 = JSON.parse(JSON.stringify(base));
  gmOld2.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 51000 };
  const gm3 = mergeState(gmMech, gmOld2);
  check("🛟 แท็บรุ่นก่อนบันทึกทับ คู่ของแถม + จำนวนร้าน ในผลตรวจยังอยู่ครบ",
        !!gm3.CSTOCK.gin[GK].mech && gm3.CSTOCK.gin[GK].mech["90000002"].b === "90000001" &&
        gm3.CSTOCK.gin[GK].mech["90000002"].fq.join() === "0,0,2" &&
        gm3.CSTOCK.gin[GK].shop["90000001"] === 40 &&
        gm3.CSTOCK.gin[GK].rows["CT11|90000001"].sh === 40,
        JSON.stringify(gm3.CSTOCK.gin[GK]));
  /* แอดมินอัพไฟล์รุ่นเก่า (ไม่มีช่องเงิน) ทับทีหลัง — อันใหม่ชนะตามปกติ แต่ต้องบอกได้ว่าไม่มีเงิน */
  const gmNo = JSON.parse(JSON.stringify(base));
  gmNo.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, key: {},
    gin: { [GK]: { g: ["143"], money: 0, rows: { "CT11|90000001": { sc: 5, g: 0, v: 0, mn: 0 } },
      dd: [], by: "admin2", at: 42000 } }, up: 42000 };
  const gm2 = mergeState(gm1, gmNo);
  check("...อัพไฟล์รุ่นเก่าทับ ผลตรวจใหม่ชนะและรู้ตัวว่าไม่มีช่องเงิน",
        gm2.CSTOCK.gin[GK].money === 0 && gm2.CSTOCK.gin[GK].g[0] === "143");
  check("🛟 ...แต่จำนวนที่ฝั่งเซลล์กรอกไว้ยังอยู่ครบ",
        gm2.CSTOCK.key[KK].it["90000001"].sc === 7);
  /* 🚚 คลังจัดส่งจริง (CSTOCK.whq) — แอดมินกรอกเอง ไม่มีไฟล์ (เจ้าของสั่ง 29 พ.ย. 69)
       whq["sid|วันที่|เลขออเดอร์"] = {ok, re, cs, pc, sys, nt}
     ⚠️ หนึ่งคีย์ = หนึ่งใบ แอดมินสองคนติ๊กคนละใบพร้อมกันต้องไม่ทับกัน
     ⚠️ แท็บรุ่นก่อนที่ไม่รู้จักช่องนี้เลย บันทึกทับแล้วผลตรวจต้องไม่หายทั้งก้อน */
  const WA = B1 + "|2026-11-20|1034715426";
  const WB = B1 + "|2026-11-20|1034715427";
  const whSrv = JSON.parse(JSON.stringify(gm2));
  whSrv.CSTOCK.whq = { [WA]: { ok: 1, re: 0, cs: 0, pc: 0, sys: 5, nt: "", by: "admin1", at: 60000 } };
  /* แอดมินอีกคนติ๊กอีกใบจากอีกเครื่อง — ส่งมาแค่ใบของตัวเอง */
  const whB = JSON.parse(JSON.stringify(base));
  whB.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    whq: { [WB]: { ok: 0, re: 1, cs: 3, pc: 0, sys: 5, nt: "คลังจัดขาด 2 ลัง", by: "admin2", at: 61000 } },
    up: 61000 };
  const wh1 = mergeState(whSrv, whB);
  check("🚚 แอดมินสองคนตรวจคนละใบพร้อมกัน — อยู่ครบทั้งสองใบ",
        !!(wh1.CSTOCK.whq || {})[WA] && wh1.CSTOCK.whq[WA].ok === 1 &&
        !!wh1.CSTOCK.whq[WB] && wh1.CSTOCK.whq[WB].re === 1 && wh1.CSTOCK.whq[WB].cs === 3,
        JSON.stringify(wh1.CSTOCK.whq));
  /* แท็บเก่าที่ไม่เคยรู้จักช่องนี้ บันทึกอะไรก็ตามทับ — ผลตรวจทั้งหมดต้องไม่หาย */
  const whOld = JSON.parse(JSON.stringify(base));
  whOld.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 62000 };
  const wh2 = mergeState(wh1, whOld);
  check("🛟 แท็บรุ่นก่อนบันทึกทับ ผลตรวจคลังจัดส่งจริงยังอยู่ครบทั้งสองใบ",
        Object.keys(wh2.CSTOCK.whq || {}).length === 2 && wh2.CSTOCK.whq[WA].ok === 1,
        JSON.stringify(wh2.CSTOCK.whq));
  /* ยกเลิกยืนยัน = เขียน ok:0 ทับ ไม่ใช่ลบคีย์ — แท็บเก่าที่ถือ ok:1 ต้องเอากลับมาไม่ได้ */
  const whUndo = JSON.parse(JSON.stringify(base));
  whUndo.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    whq: { [WA]: { ok: 0, re: 0, cs: 0, pc: 0, sys: 5, nt: "", by: "admin1", at: 63000 } }, up: 63000 };
  const wh3 = mergeState(wh2, whUndo);
  check("🚚 ยกเลิกยืนยันเขียน ok:0 ทับ (ไม่ใช่ลบคีย์) — คีย์ยังอยู่และเป็น 0",
        !!wh3.CSTOCK.whq[WA] && wh3.CSTOCK.whq[WA].ok === 0);
  const whStale = JSON.parse(JSON.stringify(base));
  whStale.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    whq: { [WA]: { ok: 1, re: 0, cs: 0, pc: 0, sys: 5, nt: "", by: "admin1", at: 59000 } }, up: 64000 };
  const wh4 = mergeState(wh3, whStale);
  check("🛟 แท็บเก่าที่ยังถือ ok:1 ย้อนการยกเลิกกลับไม่ได้", wh4.CSTOCK.whq[WA].ok === 0);
  check("🛟 ...และงานฝั่งอื่นของวันเดียวกันไม่ได้ถูกแตะเลย",
        wh4.CSTOCK.key[KK].it["90000001"].sc === 7 && !!wh4.CSTOCK.gin[GK]);
  /* 📋 คำสั่งให้คีย์ของแอดมิน (CSTOCK.ask) — เจ้าของสั่ง 1 ธ.ค. 69 ให้ทำจากใบเดียวของเดือน
       ask["sid|id"] = {d, it:{รหัส:{cs,pc}}, nt, del}
     ⚠️ "สั่งเพิ่ม" คือ id ใหม่ ต้องต่อท้ายเสมอ — ทับคำสั่งเดิมเมื่อไหร่ ประวัติการสั่งหายทันที
     ⚠️ ยกเลิกคำสั่งเขียน del:1 ทับ ไม่ใช่ลบคีย์ (กฎเดียวกับ gin/whq) */
  const QA = B1 + "|a1", QB = B1 + "|a2";
  const qSrv = JSON.parse(JSON.stringify(wh4));
  qSrv.CSTOCK.ask = { [QA]: { sid: B1, id: "a1", d: "2026-12-02",
    it: { "90000001": { cs: 10, pc: 0 } }, nt: "รอบแรก", del: 0, by: "admin1", at: 70000, cat: 70000 } };
  /* แอดมินสั่งเพิ่มอีกรอบจากใบเดิม — ส่งมาแค่คำสั่งใหม่ */
  const qAdd = JSON.parse(JSON.stringify(base));
  qAdd.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    ask: { [QB]: { sid: B1, id: "a2", d: "2026-12-05",
      it: { "90000001": { cs: 4, pc: 0 }, "90000002": { cs: 2, pc: 6 } }, nt: "สั่งเพิ่ม",
      del: 0, by: "admin2", at: 71000, cat: 71000 } }, up: 71000 };
  const q1 = mergeState(qSrv, qAdd);
  check("📋 สั่งเพิ่มจากใบเดิม — คำสั่งเดิมกับคำสั่งใหม่อยู่ครบทั้งสอง",
        !!(q1.CSTOCK.ask || {})[QA] && q1.CSTOCK.ask[QA].it["90000001"].cs === 10 &&
        !!q1.CSTOCK.ask[QB] && q1.CSTOCK.ask[QB].it["90000002"].pc === 6,
        JSON.stringify(q1.CSTOCK.ask));
  /* แท็บรุ่นก่อนที่ไม่เคยรู้จักช่องนี้ บันทึกทับ — คำสั่งทั้งหมดต้องไม่หาย */
  const qOld = JSON.parse(JSON.stringify(base));
  qOld.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 72000 };
  const q2 = mergeState(q1, qOld);
  check("🛟 แท็บรุ่นก่อนบันทึกทับ คำสั่งให้คีย์ยังอยู่ครบทั้งสองคำสั่ง",
        Object.keys(q2.CSTOCK.ask || {}).length === 2 && q2.CSTOCK.ask[QA].it["90000001"].cs === 10,
        JSON.stringify(q2.CSTOCK.ask));
  /* ยกเลิกคำสั่ง = del:1 ทับ ไม่ใช่ลบคีย์ */
  const qDel = JSON.parse(JSON.stringify(base));
  qDel.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    ask: { [QA]: { sid: B1, id: "a1", d: "2026-12-02",
      it: { "90000001": { cs: 10, pc: 0 } }, nt: "รอบแรก", del: 1, by: "admin1", at: 73000, cat: 70000 } },
    up: 73000 };
  const q3 = mergeState(q2, qDel);
  check("📋 ยกเลิกคำสั่งเขียน del:1 ทับ (ไม่ใช่ลบคีย์) — คีย์ยังอยู่และถูกทำเครื่องหมายไว้",
        !!q3.CSTOCK.ask[QA] && q3.CSTOCK.ask[QA].del === 1 && !!q3.CSTOCK.ask[QB]);
  const qStale = JSON.parse(JSON.stringify(base));
  qStale.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    ask: { [QA]: { sid: B1, id: "a1", d: "2026-12-02",
      it: { "90000001": { cs: 10, pc: 0 } }, nt: "รอบแรก", del: 0, by: "admin1", at: 69000, cat: 70000 } },
    up: 74000 };
  const q4 = mergeState(q3, qStale);
  check("🛟 แท็บเก่าปลุกคำสั่งที่ยกเลิกแล้วกลับมาไม่ได้", q4.CSTOCK.ask[QA].del === 1);
  check("🛟 ...และงานฝั่งซุป/แอดมินของใบเดียวกันไม่ได้ถูกแตะ",
        q4.CSTOCK.key[KK].it["90000001"].sc === 7 && !!q4.CSTOCK.gin[GK] &&
        q4.CSTOCK.whq[WA].ok === 0);
  /* 👤 จำนวนที่เซลล์คีย์จริง (CSTOCK.rep) — เซลล์แก้ได้ครั้งเดียว โควต้าอยู่ใน n ประวัติอยู่ใน h
     ⚠️ ถ้า merge แบบ newest-wins ทั้งเรคอร์ด แท็บเก่าที่ถือ n=1 จะทับของใหม่ที่ n=2
        = เซลล์กลับมาแก้ได้อีก และประวัติหายไปหนึ่งครั้ง */
  const RK = B1 + "|2026-11-20|CT11";
  const repSrv = JSON.parse(JSON.stringify(gm2));
  repSrv.CSTOCK.rep = { [RK]: { it: { "90000001": { sc: 11, sp: 0, fc: 1, fp: 0 } },
    by: "209611", byName: "CT11", at: 52000, n: 2,
    h: [{ at: 51000, by: "209611", it: { "90000001": { sc: 8 } } },
        { at: 52000, by: "209611", it: { "90000001": { sc: 11 } } }] } };
  const staleRep = JSON.parse(JSON.stringify(base));
  staleRep.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, key: {}, gin: {},
    rep: { [RK]: { it: { "90000001": { sc: 8, sp: 0, fc: 1, fp: 0 } },
      by: "209611", at: 51000, n: 1,
      h: [{ at: 51000, by: "209611", it: { "90000001": { sc: 8 } } }] } }, up: 53000 };
  const r1 = mergeState(repSrv, staleRep);
  check("🔑 แท็บเก่าของเซลล์บันทึกทับ โควต้าแก้ไม่ถูกรีเซ็ต",
        r1.CSTOCK.rep[RK].n === 2, JSON.stringify(r1.CSTOCK.rep[RK].n));
  check("🛟 ...และประวัติการกรอกยังอยู่ครบทั้งสองครั้ง",
        (r1.CSTOCK.rep[RK].h || []).length === 2 &&
        r1.CSTOCK.rep[RK].it["90000001"].sc === 11,
        JSON.stringify(r1.CSTOCK.rep[RK]));
  /* แท็บรุ่นก่อนที่ไม่รู้จัก rep เลย บันทึกทับ — ของเซลล์ต้องไม่หายทั้งก้อน */
  const oldTabR = JSON.parse(JSON.stringify(base));
  oldTabR.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 54000 };
  const r2 = mergeState(r1, oldTabR);
  check("🛟 แท็บรุ่นก่อนบันทึกทับ จำนวนที่เซลล์คีย์ยังอยู่",
        !!(r2.CSTOCK.rep || {})[RK] && r2.CSTOCK.rep[RK].it["90000001"].sc === 11);
  check("🔑 ...และเป้าของหัวหน้าเซลล์ก็ยังอยู่ (คนละช่อง ไม่ทับกัน)",
        r2.CSTOCK.key[KK].it["90000001"].sc === 7);
  /* 🧾 เลขคำสั่งซื้อที่เซลล์กรอก (rep[].no) — ช่องใหม่บนเรคอร์ดเดิม
     ⚠️ mergeRepOne เอาเรคอร์ดที่ใหม่กว่าทั้งก้อน ช่องใหม่จึงต้องติดไปด้วย
        และแท็บเก่าที่ไม่รู้จักช่องนี้ ต้องลบเลขที่เซลล์กรอกไว้ไม่ได้ */
  const noSrv = JSON.parse(JSON.stringify(base));
  noSrv.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, key: {}, gin: {},
    rep: { [RK]: { it: { "90000001": { sc: 11, sp: 0, fc: 1, fp: 0 } },
      no: ["1034715426", "1034715427"],
      by: "209611", byName: "CT11", at: 58000, n: 1, h: [{ at: 58000, by: "209611", it: {}, no: ["1034715426"] }] } },
    up: 58000 };
  const n1 = mergeState(r1, noSrv);
  check("\u{1F9FE} เลขคำสั่งซื้อที่เซลล์กรอกถูกบันทึก",
        (n1.CSTOCK.rep[RK].no || []).join(",") === "1034715426,1034715427",
        JSON.stringify(n1.CSTOCK.rep[RK].no));
  const oldNo = JSON.parse(JSON.stringify(base));
  oldNo.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 54000 };
  const n2 = mergeState(n1, oldNo);
  check("\u{1F6DF} แท็บเก่าที่ไม่รู้จักช่องนี้ บันทึกทับ เลขที่กรอกไว้ไม่หาย",
        (n2.CSTOCK.rep[RK].no || []).length === 2 && n2.CSTOCK.rep[RK].it["90000001"].sc === 11,
        JSON.stringify(n2.CSTOCK.rep[RK].no));

  /* เซลล์อีกสายบันทึกเข้ามา ต้องไม่ลบของสายแรก */
  const otherLine = JSON.parse(JSON.stringify(base));
  otherLine.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, key: {}, gin: {},
    rep: { [B1 + "|2026-11-20|CT12"]: { it: { "90000001": { sc: 4 } }, by: "209612", at: 55000, n: 1, h: [] } },
    up: 55000 };
  const r3 = mergeState(n2, otherLine);
  check("🔑 เซลล์อีกสายบันทึก ไม่ลบของสายแรก",
        !!r3.CSTOCK.rep[RK] && !!r3.CSTOCK.rep[B1 + "|2026-11-20|CT12"],
        JSON.stringify(Object.keys(r3.CSTOCK.rep)));
  /* 📥 บันทึกย่อว่าอ่านไฟล์ใบจัดของอะไรไปแล้ว (CSTOCK.alc)
     ⚠️ ตัวไฟล์เองไม่เคยเก็บขึ้นระบบ เก็บแค่ชื่อไฟล์กับช่วงวัน เพื่อให้หน้าเว็บบอกได้ว่า
     อ่านอะไรไปแล้ว แทนที่จะขึ้นว่า "ยังไม่ได้อัพไฟล์" ทุกครั้งที่รีเฟรช
     mergeState สร้าง CSTOCK ใหม่จากรายชื่อช่อง ลืมใส่ alc = บันทึกย่อหายทั้งก้อน */
  const alcSrv = JSON.parse(JSON.stringify(r3));
  alcSrv.CSTOCK.alc = { up: 60000, file: "Order_Allocation.xlsx", d1: "2026-11-15",
    d2: "2026-11-24", n: 1789, days: ["2026-11-15", "2026-11-24"], by: "admin1" };
  const oldTabA = JSON.parse(JSON.stringify(base));
  oldTabA.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {}, up: 54000 };
  const a1 = mergeState(alcSrv, oldTabA);
  check("🛟 แท็บรุ่นก่อนบันทึกทับ บันทึกย่อไฟล์ใบจัดของยังอยู่",
        !!(a1.CSTOCK.alc || {}).file && a1.CSTOCK.alc.n === 1789,
        JSON.stringify(a1.CSTOCK.alc));
  const newA = JSON.parse(JSON.stringify(base));
  newA.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    alc: { up: 70000, file: "Order_Allocation_26.xlsx", d1: "2026-11-15", d2: "2026-11-26", n: 1920 },
    up: 70000 };
  const a2 = mergeState(a1, newA);
  check("🔑 อัพไฟล์ใหม่ บันทึกย่อขยับตาม (อันที่ใหม่กว่าชนะ)",
        a2.CSTOCK.alc.d2 === "2026-11-26" && a2.CSTOCK.alc.n === 1920);
  const staleA = JSON.parse(JSON.stringify(base));
  staleA.CSTOCK = { lots: {}, del: {}, slips: {}, sdel: {}, ex: {}, sub: {}, subdel: {},
    alc: { up: 60000, file: "เก่า.xlsx", d1: "2026-11-01", d2: "2026-11-10", n: 10 }, up: 60000 };
  const a3 = mergeState(a2, staleA);
  check("🛟 แท็บที่ค้างไว้ตั้งแต่เช้าบันทึกทับ ไม่ดึงบันทึกย่อกลับไปเป็นของเก่า",
        a3.CSTOCK.alc.d2 === "2026-11-26" && a3.CSTOCK.alc.file === "Order_Allocation_26.xlsx",
        JSON.stringify(a3.CSTOCK.alc));

  /* ลบใบออเดอร์ = งานสองฝั่งของใบนั้นหายตามไป ไม่ทิ้งเศษค้าง */
  const killSlip = JSON.parse(JSON.stringify(base));
  killSlip.CSTOCK = { lots: {}, del: {}, slips: {}, ex: {}, sub: {}, subdel: {}, key: {}, gin: {},
    sdel: { [B1]: 30000 }, up: 30000 };
  const t5 = mergeState(a3, killSlip);
  check("🛟 ลบใบออเดอร์ทิ้ง งานทุกฝั่งของใบนั้นไม่ค้างเป็นเศษ",
        !Object.keys(t5.CSTOCK.key || {}).some((k) => k.indexOf(B1 + "|") === 0) &&
        !Object.keys(t5.CSTOCK.gin || {}).some((k) => k.indexOf(B1 + "|") === 0) &&
        !Object.keys(t5.CSTOCK.rep || {}).some((k) => k.indexOf(B1 + "|") === 0),
        JSON.stringify({ key: Object.keys(t5.CSTOCK.key || {}), gin: Object.keys(t5.CSTOCK.gin || {}) }));

  /* 📇 ดัชนีเลขออเดอร์จากไฟล์ยอดขาย (STOREDAILY.ord) — ใช้แปลงเลขเป็นชื่อร้าน/ยอด
     ⚠️ mergeState สร้าง STOREDAILY ใหม่จากรายชื่อช่อง ถ้าลืมใส่ ord ดัชนีหายทั้งก้อน */
  const ordSrv = JSON.parse(JSON.stringify(u7));
  ordSrv.STOREDAILY = { data: { "2026-11-17": { "4862383": { l: "209611", niv: 100 } } },
    ord: { BDD0100000006: { s: "4862383", l: "209611", d: "2026-11-17", v: 351.47, c: 4 } } };
  const preOrd = JSON.parse(JSON.stringify(base));
  preOrd.STOREDAILY = { data: { "2026-11-18": { "4862365": { l: "209611", niv: 50 } } } };
  const o1 = mergeState(ordSrv, preOrd);
  check("🛟 แท็บที่ไม่มีดัชนีเลขออเดอร์ บันทึกทับแล้วดัชนีไม่หาย",
        !!(o1.STOREDAILY.ord || {}).BDD0100000006 &&
        o1.STOREDAILY.ord.BDD0100000006.v === 351.47,
        JSON.stringify(Object.keys(o1.STOREDAILY.ord || {})));
  check("...และยอดรายร้านของทั้งสองวันอยู่ครบ",
        !!o1.STOREDAILY.data["2026-11-17"] && !!o1.STOREDAILY.data["2026-11-18"]);
  const ordNew = JSON.parse(JSON.stringify(base));
  ordNew.STOREDAILY = { data: {}, ord: { BDD0100000099: { s: "4862999", l: "209613", d: "2026-11-18", v: 9, c: 1 } } };
  const o2 = mergeState(o1, ordNew);
  check("อัพไฟล์ยอดขายวันใหม่ → เลขออเดอร์ของวันเก่ายังค้นหาได้อยู่",
        Object.keys(o2.STOREDAILY.ord).sort().join(",") === "BDD0100000006,BDD0100000099",
        Object.keys(o2.STOREDAILY.ord).join(","));
}

console.log("TEST 22 — product master: every upload takes effect, no code is ever lost (DCODE, 10 Nov 26)");
{
  /* เจ้าของสั่ง: SKU ในหน้า DCODE ต้อง "อัพเดตทุกครั้งเมื่อมีการอัพ master file"
     ของเดิม (pickBiggerMaster) เก็บก้อนที่ "มีรายการมากกว่า" → ไฟล์ใหม่ที่ตัดรหัสเลิกขายออกไป
     ไม่กี่ตัวถูกปฏิเสธเงียบ ๆ และแท็บเก่าที่ถือก้อนเก่า (ใหญ่กว่า) ย้อนไฟล์ใหม่กลับได้ */
  const base = JSON.parse(JSON.stringify(server));
  base.MASTER = { date: "2026-10-01", up: 1000, items: { "67000001": "บรีส เก่า", "67000002": "โอโม", "67000003": "ซันไลต์" } };
  const fresh = JSON.parse(JSON.stringify(base));
  fresh.MASTER = { date: "2026-11-01", up: 2000, items: { "67000001": "บรีส ชื่อใหม่", "67000009": "สินค้าใหม่ พ.ย." } };
  const m1 = mergeState(base, fresh);
  check("ไฟล์ master ใหม่ที่มีรายการ 'น้อยกว่า' ยังอัพเดตชื่อได้ (เดิมถูกปฏิเสธเงียบ ๆ)",
        m1.MASTER.items["67000001"] === "บรีส ชื่อใหม่", m1.MASTER.items["67000001"]);
  check("...รหัสใหม่ในไฟล์ใหม่เข้ามาครบ", m1.MASTER.items["67000009"] === "สินค้าใหม่ พ.ย.");
  check("🛟 ...รหัสที่ไฟล์ใหม่ไม่มีแล้ว ยังอยู่ (ไม่มีรหัสไหนหายเพราะอัพไฟล์)",
        m1.MASTER.items["67000002"] === "โอโม" && m1.MASTER.items["67000003"] === "ซันไลต์",
        Object.keys(m1.MASTER.items).join(","));
  check("...สแตมป์/วันที่ของก้อนเป็นของไฟล์ใหม่", m1.MASTER.up === 2000 && m1.MASTER.date === "2026-11-01");
  const stale = JSON.parse(JSON.stringify(base));
  stale.MASTER = { date: "2026-10-01", up: 1000, items: Object.assign({}, base.MASTER.items, { "67000004": "x", "67000005": "y" }) };
  const m2 = mergeState(m1, stale);
  check("🛟 แท็บเก่าที่ถือ master ก้อนเก่า (ใหญ่กว่า) บันทึกทับ → ชื่อใหม่ไม่ถูกย้อนกลับ",
        m2.MASTER.items["67000001"] === "บรีส ชื่อใหม่" && m2.MASTER.up === 2000, m2.MASTER.items["67000001"]);
  check("...และรหัสที่แท็บเก่ามีเพิ่ม ก็ไม่ถูกทิ้ง (union)", m2.MASTER.items["67000004"] === "x");
  const blank = JSON.parse(JSON.stringify(base)); delete blank.MASTER;
  check("🛟 แท็บที่ไม่มี MASTER เลย ลบ master ไม่ได้", Object.keys(mergeState(m2, blank).MASTER.items).length === 6);
  const empty = JSON.parse(JSON.stringify(base)); empty.MASTER = { items: {} };
  check("🛟 MASTER ว่าง ๆ ลบ master ไม่ได้", Object.keys(mergeState(m2, empty).MASTER.items).length === 6);
  check("เซิร์ฟเวอร์ยังไม่มี master → รับของ client ทั้งก้อน",
        mergeState(Object.assign({}, base, { MASTER: undefined }), fresh).MASTER.items["67000009"] === "สินค้าใหม่ พ.ย.");
  const noUp = mergeState({ MASTER: { items: { a: "1", b: "2" } } }, { MASTER: { items: { a: "9" } } });
  check("ข้อมูลรุ่นเก่าที่ไม่มี up ทั้งคู่ → client ชนะชื่อ (เหมือนเดิม) แต่ไม่ทิ้งรหัสของเซิร์ฟเวอร์",
        noUp.MASTER.items.a === "9" && noUp.MASTER.items.b === "2", JSON.stringify(noUp.MASTER.items));
  check("master ไม่ไปกวนก้อนอื่น",
        Object.keys(m1.DATA.monthly).length === 2 && !!m1.PSTORE.rounds["2026-06-30"] && m1.ORDERS.dates.length === 2);

  /* เลข PJP (pj) + รหัสพนักงาน (emp) อยู่ในเรคอร์ดร้านเดิม — ไม่ใช่ section ใหม่ */
  const o1 = JSON.parse(JSON.stringify(base));
  o1.PJP = { out: { "2488705": { n: "ร้านนิตท์", up: 100, la: 13.88, lo: 100.4, rt: "209616" },
                    "2490866": { n: "ปณตพงค์", up: 100 } }, plan: {}, done: {}, cfg: { outUp: 100 } };
  const o2 = JSON.parse(JSON.stringify(base));
  o2.PJP = { out: { "2488705": { n: "ร้านนิตท์", up: 200, la: 13.88, lo: 100.4, rt: "209616", pj: "401842", emp: "16956", st: "Active" } },
             plan: {}, done: {}, cfg: { outUp: 200 } };
  const p1 = mergeState(o1, o2);
  check("🧾 อัพ Master Outlet ใหม่ → เลข PJP + รหัสพนักงานเข้าเรคอร์ดร้าน",
        p1.PJP.out["2488705"].pj === "401842" && p1.PJP.out["2488705"].emp === "16956",
        JSON.stringify(p1.PJP.out["2488705"]));
  check("🛟 ร้านที่ไฟล์ใหม่ไม่มี ยังอยู่ครบ", !!p1.PJP.out["2490866"]);
  const p2 = mergeState(p1, o1);
  check("🛟 แท็บเก่า (ก่อนมีเลข PJP) บันทึกทับ → เลข PJP ไม่หาย",
        p2.PJP.out["2488705"].pj === "401842", JSON.stringify(p2.PJP.out["2488705"]));
}

console.log("TEST 29 — ✅ \"รอบนี้ไม่มีของ Drop เลย\" (แอดมินยืนยันเอง เมื่อยูนิลีเวอร์ไม่ส่งไฟล์มา)");
{
  /* noDrop เป็นช่องบนเรคอร์ด "วัน" เดียวกับ dropped/dropVal — ไม่ได้เป็น section ใหม่
     ORDERS.data merge ทีละวัน (keyMerge) วันที่ฝั่งไหนมีอยู่ฝั่งเดียวจึงต้องอยู่ครบทั้งสองฝั่ง */
  const base = JSON.parse(JSON.stringify(server));
  const nd = JSON.parse(JSON.stringify(base));
  nd.ORDERS = { dates: ["2026-11-20"], data: {
    "2026-11-20": { rounds: { main: { "1001": 10 } }, dropped: {}, hasResult: true,
                    dropVal: 0, dropLines: [],
                    noDrop: { at: 5000, by: "admin1", byName: "แอดมิน 1" } } },
    names: {}, cat: {}, catN: {} };
  const n1 = mergeState(base, nd);
  check("ยืนยันว่าไม่มีของ Drop แล้วบันทึกขึ้นเซิร์ฟเวอร์ได้",
        !!n1.ORDERS.data["2026-11-20"].noDrop &&
        n1.ORDERS.data["2026-11-20"].hasResult === true &&
        n1.ORDERS.data["2026-11-20"].dropVal === 0,
        JSON.stringify(n1.ORDERS.data["2026-11-20"].noDrop));
  check("🛟 วันเก่าที่เคยอัพไว้ยังอยู่ครบ", !!n1.ORDERS.data["2026-07-28"] && n1.ORDERS.dates.length === 3,
        n1.ORDERS.dates.join(","));
  /* แท็บอื่นที่เปิดค้างไว้ตั้งแต่ก่อนมีปุ่มนี้ บันทึกวันอื่น → วันที่ยืนยันไว้ต้องไม่หาย */
  const other = JSON.parse(JSON.stringify(base));
  other.ORDERS = { dates: ["2026-11-21"], data: { "2026-11-21": { rounds: { main: { "1002": 2 } } } },
                   names: {}, cat: {}, catN: {} };
  const n2 = mergeState(n1, other);
  check("🛟 แท็บเก่าบันทึกวันอื่น → การยืนยัน \"ไม่มีของ Drop\" ไม่หาย",
        !!n2.ORDERS.data["2026-11-20"].noDrop && !!n2.ORDERS.data["2026-11-21"],
        n2.ORDERS.dates.join(","));
  /* อัพใบ Drop จริงทีหลัง = วันเดียวกันถูกเขียนใหม่ทั้งเรคอร์ด ต้องไม่เหลือ noDrop ค้าง */
  const real = JSON.parse(JSON.stringify(base));
  real.ORDERS = { dates: ["2026-11-20"], data: {
    "2026-11-20": { rounds: { main: { "1001": 10 } }, dropped: { "1001": { o: 10, d: 7, q: 3 } },
                    hasResult: true, dropVal: 555.5, dropLines: [{ code: "1001", o: 10, d: 7, q: 3 }] } },
    names: {}, cat: {}, catN: {} };
  const n3 = mergeState(n2, real);
  check("อัพใบ Drop จริงทีหลัง → ขึ้นรายการ drop และไม่เหลือการยืนยันค้าง",
        !n3.ORDERS.data["2026-11-20"].noDrop && n3.ORDERS.data["2026-11-20"].dropVal === 555.5,
        JSON.stringify(n3.ORDERS.data["2026-11-20"].noDrop || null));
}

console.log("TEST 30 — 🎁 ดัชนียอดขายของโปรโมชั่น (PROMO.sales) ที่ parseDailyDcode เก็บไว้");
{
  const base = JSON.parse(JSON.stringify(server));
  /* คีย์ "วัน|สาย" = หน่วยเดียวกับที่ไฟล์ยอดขายหนึ่งใบเขียน */
  const up1 = JSON.parse(JSON.stringify(base));
  up1.PROMO = { items: { p1: { m: "2026-11", type: "combo", name: "คอมโบ พ.ย.", up: 1000, at: 1000 } }, res: {}, del: {},
    sales: {
      "2026-11-10|209611": { up: 1000, p: { 90000001: { cs: 0, pc: 4, fc: 0, fp: 0, niv: 400, sh: { S1: 4 } } } },
      "2026-11-10|209612": { up: 1000, p: { 90000001: { cs: 1, pc: 12, fc: 0, fp: 0, niv: 1200, sh: { S3: 12 } } } },
    } };
  const m1 = mergeState(base, up1);
  check("🎁 อัพไฟล์ยอดขายแล้วดัชนีของโปรฯ ถูกบันทึก",
        Object.keys(m1.PROMO.sales).length === 2 && m1.PROMO.sales["2026-11-10|209611"].p["90000001"].pc === 4,
        Object.keys(m1.PROMO.sales).join(" "));

  /* 🛟 แท็บที่เปิดค้างไว้ตั้งแต่ก่อนมีฟีเจอร์นี้ (ไม่มี sales เลย) บันทึกทับ */
  const oldTab = JSON.parse(JSON.stringify(base));
  oldTab.PROMO = { items: { p1: { m: "2026-11", type: "combo", name: "คอมโบ พ.ย.", up: 900, at: 900 } }, res: {}, del: {} };
  const m2 = mergeState(m1, oldTab);
  check("🛟 แท็บเก่าที่ไม่รู้จักดัชนีนี้ บันทึกทับ → ยอดที่เก็บไว้ไม่หาย",
        Object.keys(m2.PROMO.sales).length === 2, Object.keys(m2.PROMO.sales).join(" "));

  /* 🛟 ไฟล์ที่กรองมาแค่สายเดียว ต้องทับได้แค่คีย์ของสายนั้น */
  const oneLine = JSON.parse(JSON.stringify(base));
  oneLine.PROMO = { items: {}, res: {}, del: {},
    sales: { "2026-11-10|209611": { up: 5000, p: { 90000001: { cs: 0, pc: 9, fc: 0, fp: 0, niv: 900, sh: { S2: 9 } } } } } };
  const m3 = mergeState(m2, oneLine);
  check("🛟 ไฟล์ที่ดึงมาแค่สายเดียว ทับได้แค่ \"วัน|สาย\" นั้น",
        m3.PROMO.sales["2026-11-10|209611"].p["90000001"].pc === 9 &&
        m3.PROMO.sales["2026-11-10|209612"].p["90000001"].pc === 12,
        Object.keys(m3.PROMO.sales).join(" "));

  /* 🔑 ลบโปรโมชั่นทิ้ง ต้องไม่พายอดขายของวันนั้นไปด้วย (คนละเรื่องกัน) */
  const kill = JSON.parse(JSON.stringify(m3));
  delete kill.PROMO.items.p1;
  kill.PROMO.del = { p1: 9000 };
  const m4 = mergeState(m3, kill);
  check("🔑 ลบโปรฯ ทิ้งแล้ว ยอดขายรายวันที่เก็บไว้ยังอยู่ (ไม่ใช่ข้อมูลของใบโปร)",
        !m4.PROMO.items.p1 && !!m4.PROMO.del.p1 && Object.keys(m4.PROMO.sales).length === 2,
        Object.keys(m4.PROMO.sales).join(" "));
  check("🛟 ...และยอดขาย/สต็อก/ใบสั่งของเดิมไม่ถูกแตะ",
        Object.keys(m4.DATA.monthly).length === 2 && m4.ORDERS.dates.length === 2 &&
        m4.STOCKD.rows.length === 3);

  /* 🧾 ก้อนที่สอง: ยอดที่เซลล์คีย์ออกไป อ่านจากไฟล์ใบจัดของ (PROMO.ord · เจ้าของถาม 27 พ.ย. 69)
     ⚠️ คนละก้อนกับ sales โดยตั้งใจ — ใบจัดของลงวันที่เซลล์คีย์ ไฟล์ยอดขายลงวันที่ออกบิล
        (ตรงกันแค่ 46.7%) รวมเป็นก้อนเดียวเมื่อไหร่ ออเดอร์เดียวจะถูกนับสองรอบ */
  const alc = JSON.parse(JSON.stringify(base));
  alc.PROMO = { items: {}, res: {}, del: {},
    ord: { "2026-11-10|209611": { up: 6000, p: { 90000001: { cs: 2, pc: 33, fc: 1, fp: 12, sh: { S1: 24 } } } } } };
  const o1 = mergeState(m4, alc);
  check("🧾 ยอดจากไฟล์ใบจัดของถูกบันทึก และไม่ไปแตะยอดจากไฟล์ยอดขาย",
        o1.PROMO.ord["2026-11-10|209611"].p["90000001"].pc === 33 &&
        o1.PROMO.sales["2026-11-10|209611"].p["90000001"].pc === 9,
        JSON.stringify({ ord: Object.keys(o1.PROMO.ord), sales: Object.keys(o1.PROMO.sales) }));
  const oldTab2 = JSON.parse(JSON.stringify(base));
  oldTab2.PROMO = { items: {}, res: {}, del: {}, sales: {} };
  const o2 = mergeState(o1, oldTab2);
  check("🛟 แท็บเก่าที่ไม่รู้จักก้อนนี้ บันทึกทับ → ยอดที่เก็บไว้ไม่หาย",
        Object.keys(o2.PROMO.ord).length === 1 && Object.keys(o2.PROMO.sales).length === 2,
        JSON.stringify({ ord: Object.keys(o2.PROMO.ord), sales: Object.keys(o2.PROMO.sales) }));
  const alc2 = JSON.parse(JSON.stringify(base));
  alc2.PROMO = { items: {}, res: {}, del: {},
    ord: { "2026-11-11|209612": { up: 7000, p: { 90000001: { cs: 1, pc: 12, fc: 0, fp: 0, sh: { S4: 12 } } } } } };
  const o3 = mergeState(o2, alc2);
  check("🛟 อัพไฟล์ใบจัดของของอีกวัน ไม่ลบวันเดิม",
        Object.keys(o3.PROMO.ord).sort().join(" ") === "2026-11-10|209611 2026-11-11|209612",
        Object.keys(o3.PROMO.ord).join(" "));
}

/* ============================================================================
 * 📋 สถานะออเดอร์ — api/ordtrk.js เก็บแยกก้อน ไม่แตะ bd-data-* เลย
 *
 * กฎที่ต้องพิสูจน์ (ทั้งหมดเป็นเรื่อง "ข้อมูลเดิมห้ามหาย"):
 *   · ไฟล์ที่ไม่ได้เอ่ยถึงออเดอร์ใบไหน ลบใบนั้นไม่ได้ (union รายเลข)
 *   · อัพไฟล์เก่าทับ ต้องไม่ลากสถานะถอยหลัง — ตัดสินด้วย u (วันสุดท้ายที่ไฟล์ครอบคลุม)
 *     ไม่ใช่เวลาอัพโหลด
 *   · รวมแบบทีละช่อง — ไฟล์ใหม่ที่บังเอิญไม่มีเลข GIN ต้องไม่ล้าง GIN ที่รู้แล้ว
 *   · รายสินค้าของใบที่ไฟล์ใหม่ไม่ได้พูดถึง ต้องยังอยู่
 * ==========================================================================*/
{
  const oSrc = readFileSync(new URL("../api/ordtrk.js", HERE), "utf8");
  const oCut = oSrc.indexOf("export default async function handler");
  if (oCut < 0) throw new Error("handler not found — ordtrk.js shape changed");
  const oBody = oSrc.slice(0, oCut).split("\n")
    .filter((l) => !/^\s*import\s/.test(l))
    .map((l) => l.replace(/^\s*export\s+/, ""))
    .join("\n");
  const { mergeMonth, recOrd } = new Function(oBody + "\nreturn {mergeMonth, recOrd};")();

  const srv = {
    ord: {
      "00000101": { d: 17, l: "209611", s: "9000001", g: "44", t: "D", i: "00000501", c: 12, v: 5000, n: 2, u: 20261124 },
      "00000102": { d: 17, l: "209612", s: "9000002", t: "C", c: 5, v: 2000, n: 1, u: 20261124 },
      "00000103": { d: 18, l: "209611", s: "9000003", g: "45", t: "R", c: 8, n: 1, u: 20261124 },
    },
    det: { "00000101": { 1001: [10, 2] }, "00000103": { 1001: [8, 0] } },
  };

  /* ไฟล์รอบใหม่: มีใบใหม่ 1 ใบ และอัปเดตสถานะใบ 102 (ตอนนี้คลังจัดแล้ว) */
  const fresh = {
    ord: {
      "00000102": { d: 17, l: "209612", s: "9000002", g: "60", t: "D", i: "00000520", c: 5, v: 2000, n: 1, u: 20261130 },
      "00000201": { d: 28, l: "209611", s: "9000009", g: "61", t: "L", c: 3, n: 1, u: 20261130 },
    },
    det: { "00000201": { 1002: [3, 0] } },
  };
  const m1 = mergeMonth(srv, fresh);
  check("🔑 ไฟล์ใหม่ที่ไม่ได้เอ่ยถึงใบเก่า ลบใบเก่าไม่ได้",
        Object.keys(m1.ord).length === 4 && !!m1.ord["00000101"] && !!m1.ord["00000103"],
        Object.keys(m1.ord).join(" "));
  check("🔑 ใบที่คลังเพิ่งจัด อัปเดตเป็นค่าใหม่",
        m1.ord["00000102"].g === "60" && m1.ord["00000102"].t === "D",
        JSON.stringify(m1.ord["00000102"]));
  check("🛟 รายสินค้าของใบที่ไฟล์ใหม่ไม่ได้พูดถึง ยังอยู่ครบ",
        !!m1.det["00000101"] && !!m1.det["00000103"] && !!m1.det["00000201"],
        Object.keys(m1.det).join(" "));

  /* 🔑 อัพไฟล์เก่าทับ — ไฟล์เดิม (u เก่ากว่า) ต้องแพ้ ไม่ลากสถานะถอยหลัง */
  const stale = {
    ord: { "00000102": { d: 17, l: "209612", s: "9000002", t: "C", c: 5, v: 2000, n: 1, u: 20261120 } },
    det: {},
  };
  const m2 = mergeMonth(m1, stale);
  check("🔑 อัพไฟล์เก่าทับ ไม่ลากใบที่ส่งถึงร้านแล้วถอยกลับไปเป็น \"รอยืนยัน\"",
        m2.ord["00000102"].t === "D" && m2.ord["00000102"].g === "60",
        JSON.stringify(m2.ord["00000102"]));

  /* 🔑 ไฟล์ใหม่กว่าแต่บังเอิญไม่มีเลข GIN ต้องไม่ล้าง GIN ที่รู้แล้ว (รวมทีละช่อง) */
  const newerNoGin = {
    ord: { "00000101": { d: 17, l: "209611", s: "9000001", t: "D", c: 12, v: 5000, n: 2, u: 20261201 } },
    det: {},
  };
  const m3 = mergeMonth(m2, newerNoGin);
  check("🔑 ไฟล์ใหม่ที่ไม่มีเลข GIN ต้องไม่ล้าง GIN เดิมทิ้ง",
        m3.ord["00000101"].g === "44" && m3.ord["00000101"].i === "00000501",
        JSON.stringify(m3.ord["00000101"]));

  /* 🛟 เดือนที่ยังไม่เคยมีข้อมูล (ครั้งแรก) ต้องเขียนได้ตามปกติ */
  const first = mergeMonth(null, fresh);
  check("🛟 เดือนแรกที่ยังไม่มีข้อมูล เขียนได้ปกติ",
        Object.keys(first.ord).length === 2 && !!first.det["00000201"],
        Object.keys(first.ord).join(" "));

  /* 🔑 ไฟล์รายการสั่งซื้อ (ฝั่งเซลล์คีย์) กับไฟล์ใบจัดของ รู้คนละเรื่องกัน
     ไฟล์ใบจัดของรู้ "จำนวนลัง/รายสินค้า" · ไฟล์รายการสั่งซื้อรู้ "เวลา/วันนัดส่ง/วันส่งจริง"
     merge ทีละช่องจึงต้องได้ทั้งสองฝั่ง ไม่ใช่ฝั่งใหม่กว่าลบของอีกฝั่งทิ้ง */
  const fromAlloc = { ord: { "00000401": { d: 17, l: "209611", s: "9000001", g: "44", t: "D",
                                           c: 12, n: 6, u: 20261124 } }, det: {} };
  const fromTxn = { ord: { "00000401": { d: 17, l: "209611", s: "9000001", t: "D", v: 820,
                                         tm: "10:22", dp: 2, dv: 2, cn: "M", u: 20261126 } }, det: {} };
  const mix = mergeMonth(fromAlloc, fromTxn);
  check("🔑 ไฟล์รายการสั่งซื้อเติมเวลา/วันส่ง โดยไม่ลบจำนวนลังที่ไฟล์ใบจัดของให้ไว้",
        mix.ord["00000401"].c === 12 && mix.ord["00000401"].n === 6 &&
        mix.ord["00000401"].tm === "10:22" && mix.ord["00000401"].dv === 2,
        JSON.stringify(mix.ord["00000401"]));
  const back = mergeMonth(mix, { ord: { "00000401": { d: 17, l: "209611", s: "9000001", g: "44",
                                                      t: "D", c: 12, n: 6, u: 20261124 } }, det: {} });
  check("🔑 อัพไฟล์ใบจัดของรอบเก่าทับทีหลัง ก็ต้องไม่ลบเวลา/วันส่งที่รู้แล้ว",
        back.ord["00000401"].tm === "10:22" && back.ord["00000401"].dv === 2 &&
        back.ord["00000401"].c === 12,
        JSON.stringify(back.ord["00000401"]));
  const cxRec = recOrd({ d: 18, l: "209611", s: "9000003", t: "X", cx: 1, tm: "11:00", dp: 2, cn: "M", u: 20261126 });
  check("🛟 ใบที่ยกเลิกเก็บธง cx ไว้ได้ (หน้าเว็บต้องบอกผู้ใช้ ไม่ใช่ทิ้งเงียบ)",
        cxRec.cx === 1 && cxRec.t === "X" && cxRec.tm === "11:00", JSON.stringify(cxRec));
  check("🛟 ช่องวัน/เวลาที่อ่านไม่ได้ ไม่ถูกเก็บลงที่เก็บ",
        recOrd({ d: 1, tm: "ไม่ใช่เวลา", dp: -5, dv: 999, cn: "XYZ", u: 1 }).tm === undefined &&
        recOrd({ d: 1, tm: "9:99x", dp: -5, dv: 999, u: 1 }).dp === undefined &&
        recOrd({ d: 1, dv: 999, u: 1 }).dv === undefined,
        JSON.stringify(recOrd({ d: 1, tm: "ไม่ใช่เวลา", dp: -5, dv: 999, cn: "XYZ", u: 1 })));

  /* 🛟 สร้างเรคอร์ดใหม่ทีละช่อง — ของแปลกปลอมที่ส่งมาต้องไม่ถูกเก็บ */
  const clean = recOrd({ d: 17, l: "209611", s: "9000001", g: "44", t: "D",
                         i: "00000501", c: 12, v: 5000, n: 2, u: 20261124,
                         evil: "x", __proto__x: 1, cd: { a: 1 } });
  check("🛟 เก็บเฉพาะช่องที่รู้จัก ของแปลกปลอมไม่ถูกเขียนลงที่เก็บ",
        !("evil" in clean) && !("cd" in clean) && clean.g === "44",
        JSON.stringify(clean));
  check("🛟 ข้อมูลที่อ่านไม่ได้ ไม่กลายเป็นเรคอร์ดว่าง ๆ",
        recOrd(null) === null && recOrd({}) === null);

  /* 📦 ลังเต็ม + เศษชิ้น (เจ้าของสั่งซ้ำ 28 พ.ย. 69 ว่าห้ามโชว์ลังทศนิยมทั้งเว็บ)
     ⚠️ ต้องเก็บ "คู่กันเสมอ" — ถ้าเก็บเฉพาะข้างที่ไม่เป็นศูนย์ mergeOne จะจับคู่
        w ของไฟล์หนึ่งกับ p ของอีกไฟล์ แล้วพิมพ์จำนวนที่ไม่มีไฟล์ไหนเคยบอกไว้เลย */
  const qA = recOrd({ d: 17, c: 2.5, w: 2, p: 18, u: 20261124 });
  const qB = recOrd({ d: 17, c: 5, w: 5, p: 0, u: 20261124 });
  const qC = recOrd({ d: 17, c: 0.5, w: 0, p: 18, u: 20261124 });
  check("📦 เก็บลังเต็ม + เศษชิ้น และเก็บเป็นคู่เสมอ (ทั้งตอน p=0 และ w=0)",
        qA.w === 2 && qA.p === 18 && qB.w === 5 && qB.p === 0 &&
        qC.w === 0 && qC.p === 18 && "p" in qB && "w" in qC,
        JSON.stringify([qA, qB, qC]));
  /* เรคอร์ดเก่าที่ยังไม่มีสองช่องนี้ ต้องไม่ถูกยัดเลขมั่วให้ */
  const qOld = recOrd({ d: 17, c: 8.25, u: 20261120 });
  check("🛟 เรคอร์ดรอบเก่าที่ไม่มีลัง/ชิ้น ไม่ถูกเติมเลขให้เอง (หน้าเว็บต้องบอกว่ายังไม่ได้แยก)",
        !("w" in qOld) && !("p" in qOld) && qOld.c === 8.25, JSON.stringify(qOld));
  const qMix = mergeMonth({ ord: { K: recOrd({ d: 1, c: 8.25, u: 20261120 }) }, det: {} },
                          { ord: { K: recOrd({ d: 1, c: 2.5, w: 2, p: 18, u: 20261124 }) }, det: {} });
  check("🔑 ไฟล์ใหม่ที่มีลัง/ชิ้น ทับของเก่าได้ทั้งคู่ ไม่ผสมครึ่งเก่าครึ่งใหม่",
        qMix.ord.K.w === 2 && qMix.ord.K.p === 18 && qMix.ord.K.c === 2.5,
        JSON.stringify(qMix.ord.K));
  /* แถวที่แปลงหน่วยไม่ได้ ต้องเก็บไว้รายงาน — เดิมเซิร์ฟเวอร์ทิ้ง x ทั้งที่หน้าเว็บจะโชว์ */
  check("🛟 จำนวนแถวที่แปลงหน่วยไม่ได้ (x) ถูกเก็บไว้ให้หน้าเว็บรายงาน ไม่ถูกทิ้ง",
        recOrd({ d: 1, c: 0, x: 3, u: 1 }).x === 3 &&
        !("x" in recOrd({ d: 1, c: 1, x: 0, u: 1 })),
        JSON.stringify(recOrd({ d: 1, c: 0, x: 3, u: 1 })));
  /* รายสินค้า: ขนาดลังต่อท้าย — ของเก่าสองช่องยังอ่านได้ */
  const { recDet } = new Function(oBody + "\nreturn {recDet};")();
  const dNew = recDet({ "1001": [10, 2, 36] }), dOld = recDet({ "1001": [10, 2] });
  check("📦 รายสินค้าเก็บขนาดลังต่อท้าย และของเก่าสองช่องยังอ่านได้เหมือนเดิม",
        dNew["1001"].length === 3 && dNew["1001"][2] === 36 &&
        dOld["1001"].length === 2 && dOld["1001"][0] === 10 && dOld["1001"][1] === 2,
        JSON.stringify([dNew, dOld]));
}

console.log("TEST 33 — 📥 PSI (คลังรับของเข้าจากศูนย์) และ MASTER.det (น้ำหนัก/ขนาดลัง)");
{
  /* PSI เป็น section ใหม่ · rows เป็นแมป "วันรับเข้า|รหัส" · days เป็นสรุปรายวัน
     ไฟล์ PSI กรองมาบางช่วงได้ ⇒ อัพรอบใหม่ต้องไม่ลบวันเก่า (keyMerge)
     และแท็บที่เปิดค้างไว้ตั้งแต่ก่อนมีช่องนี้ ต้องลบของทั้งก้อนไม่ได้ */
  const base = JSON.parse(JSON.stringify(server));
  const srv = JSON.parse(JSON.stringify(base));
  srv.PSI = { rows: {
      "2026-11-17|90000001": { cs: 35, v: 13072, inv: ["3100000001"], cr: "2026-11-16" },
      "2026-11-17|90000002": { cs: 160, v: 65566, inv: ["3100000001"], cr: "2026-11-16" } },
    days: { "2026-11-17": { n: 2, cs: 195, v: 78638, iv: 1, at: 50000, by: "admin1", file: "PSI_17.xlsx" } },
    up: 50000 };

  const oldTab = JSON.parse(JSON.stringify(base));
  delete oldTab.PSI;
  const p1 = mergeState(srv, oldTab);
  check("🛟 แท็บที่ไม่เคยรู้จัก PSI บันทึกทับ ของที่คลังรับเข้ายังอยู่ครบ",
        Object.keys(p1.PSI.rows).length === 2 && p1.PSI.rows["2026-11-17|90000001"].cs === 35,
        JSON.stringify(Object.keys(p1.PSI.rows)));

  const newFile = JSON.parse(JSON.stringify(base));
  newFile.PSI = { rows: { "2026-11-25|90000009": { cs: 7, v: 999, inv: ["3100000009"], cr: "2026-11-24" } },
    days: { "2026-11-25": { n: 1, cs: 7, v: 999, iv: 1, at: 60000, by: "admin1", file: "PSI_25.xlsx" } },
    up: 60000 };
  const p2 = mergeState(p1, newFile);
  check("🔑 อัพไฟล์ที่กรองมาแค่วันเดียว วันเก่ายังอยู่ครบ และวันใหม่ถูกเพิ่ม",
        Object.keys(p2.PSI.rows).length === 3 && !!p2.PSI.rows["2026-11-17|90000001"] &&
        !!p2.PSI.rows["2026-11-25|90000009"] && Object.keys(p2.PSI.days).length === 2,
        JSON.stringify(Object.keys(p2.PSI.rows)));

  const fix = JSON.parse(JSON.stringify(base));
  fix.PSI = { rows: { "2026-11-17|90000001": { cs: 40, v: 14000, inv: ["3100000001"], cr: "2026-11-16" } },
    days: { "2026-11-17": { n: 2, cs: 200, v: 80000, iv: 1, at: 70000, by: "admin2", file: "PSI_fix.xlsx" } },
    up: 70000 };
  const p3 = mergeState(p2, fix);
  check("🔑 อัพไฟล์เดิมซ้ำ (ศูนย์แก้ตัวเลข) รอบใหม่ชนะ และคีย์อื่นไม่ถูกแตะ",
        p3.PSI.rows["2026-11-17|90000001"].cs === 40 &&
        p3.PSI.rows["2026-11-17|90000002"].cs === 160 &&
        p3.PSI.days["2026-11-17"].by === "admin2",
        JSON.stringify(p3.PSI.rows["2026-11-17|90000001"]));

  const stale = JSON.parse(JSON.stringify(base));
  stale.PSI = { rows: {}, days: { "2026-11-17": { n: 2, cs: 195, v: 78638, iv: 1, at: 50000,
    by: "admin1", file: "PSI_17.xlsx" } }, up: 50000 };
  const p4 = mergeState(p3, stale);
  check("🛟 แท็บที่ค้างไว้ตั้งแต่เช้าบันทึกทับ ไม่ดึงสรุปรายวันกลับไปเป็นของเก่า",
        p4.PSI.days["2026-11-17"].by === "admin2" && Object.keys(p4.PSI.rows).length === 3,
        JSON.stringify(p4.PSI.days["2026-11-17"]));

  /* 🎁 ไฟล์ละเอียด (PSI_Detail_Report) เพิ่ม fr = ของแถม และ dt:1 = คีย์นี้มาจากไฟล์ละเอียด
     ทั้งสองเป็น "ช่องบนเรคอร์ดเดิม" ไม่ใช่ section ใหม่ · rows/days merge ทีละคีย์ทั้งเรคอร์ด
     แท็บเก่าที่ไม่รู้จักช่องนี้ ต้องลบของแถมของคีย์อื่นทิ้งไม่ได้ */
  const det = JSON.parse(JSON.stringify(base));
  det.PSI = { rows: {
      "2026-11-17|90000001": { cs: 40, fr: 6, v: 14000, inv: ["3100000001"], cr: "2026-11-16", dt: 1 },
      "2026-11-17|90000007": { cs: 0, fr: 3, v: 0, inv: ["3100000001"], cr: "2026-11-16", dt: 1 } },
    days: { "2026-11-17": { n: 3, cs: 200, fr: 9, v: 80000, iv: 1, at: 80000,
      by: "admin1", file: "PSI_Detail_Report_3.xlsx", dt: 1 } }, up: 80000 };
  const pd1 = mergeState(p4, det);
  check("🎁 ไฟล์ละเอียดเก็บของแถม (fr) และธงไฟล์ละเอียด (dt) ได้ครบ",
        pd1.PSI.rows["2026-11-17|90000001"].fr === 6 &&
        pd1.PSI.rows["2026-11-17|90000001"].dt === 1 &&
        pd1.PSI.rows["2026-11-17|90000007"].fr === 3 &&
        pd1.PSI.days["2026-11-17"].fr === 9,
        JSON.stringify(pd1.PSI.rows["2026-11-17|90000001"]));
  const oldTab2 = JSON.parse(JSON.stringify(base));
  oldTab2.PSI = { rows: { "2026-11-25|90000009": { cs: 7, v: 999, inv: ["3100000009"], cr: "2026-11-24" } },
    days: { "2026-11-25": { n: 1, cs: 7, v: 999, iv: 1, at: 90000, by: "admin1", file: "PSI_25.xlsx" } },
    up: 90000 };
  const pd2 = mergeState(pd1, oldTab2);
  check("🛟 แท็บที่ไม่เคยรู้จักช่องของแถม บันทึกทับ ของแถมของคีย์อื่นยังอยู่ครบ",
        pd2.PSI.rows["2026-11-17|90000001"].fr === 6 &&
        pd2.PSI.rows["2026-11-17|90000007"].fr === 3 &&
        pd2.PSI.days["2026-11-17"].fr === 9 && pd2.PSI.days["2026-11-17"].dt === 1,
        JSON.stringify(pd2.PSI.days["2026-11-17"]));

  const blank = JSON.parse(JSON.stringify(base));
  blank.PSI = { rows: {}, days: {}, up: 0 };
  const pd3 = mergeState(pd2, blank);
  check("🛟 ไคลเอนต์ที่โหลดไม่ขึ้น (PSI ว่าง) ลบของที่รับเข้าไม่ได้",
        Object.keys(pd3.PSI.rows).length === 4 && Object.keys(pd3.PSI.days).length === 2,
        JSON.stringify(Object.keys(pd3.PSI.rows)));

  /* MASTER.det — น้ำหนัก/ขนาดลังต่อรหัส จากไฟล์ master ของ dcode
     merge ทีละรหัสเหมือน items · ไม่งั้นไฟล์ master ที่ใหม่กว่าแต่มีรายละเอียดน้อยกว่า
     (หรือแท็บที่ไม่เคยรู้จักช่องนี้) จะลบของเดิมทิ้ง */
  const mSrv = JSON.parse(JSON.stringify(base));
  mSrv.MASTER = { date: "2026-11-26", up: 50000,
    items: { "90000001": "สินค้า A", "90000002": "สินค้า B" },
    det: { "90000001": { ps: 36, gw: 5.625, w: 225, l: 365, h: 220 },
           "90000002": { ps: 6, gw: 16.38, w: 272, l: 447, h: 284 } } };
  const mOld = JSON.parse(JSON.stringify(base));
  mOld.MASTER = { date: "2026-12-01", up: 60000, items: { "90000003": "สินค้า C" } };
  const m1 = mergeState(mSrv, mOld);
  check("🛟 ไฟล์ master รุ่นเก่า (ไม่มีน้ำหนัก/ขนาดลัง) อัพทับ ของเดิมยังอยู่ครบ",
        !!m1.MASTER.det && Object.keys(m1.MASTER.det).length === 2 &&
        m1.MASTER.det["90000001"].gw === 5.625 && Object.keys(m1.MASTER.items).length === 3,
        JSON.stringify(Object.keys(m1.MASTER.det || {})));
  const mNew = JSON.parse(JSON.stringify(base));
  mNew.MASTER = { date: "2026-12-02", up: 70000, items: { "90000001": "สินค้า A ชื่อใหม่" },
    det: { "90000001": { ps: 36, gw: 5.7, w: 225, l: 365, h: 220 } } };
  const m2 = mergeState(m1, mNew);
  check("🔑 อัพ master รอบใหม่ รหัสที่มีในไฟล์อัพเดต รหัสอื่นไม่หาย",
        m2.MASTER.det["90000001"].gw === 5.7 && m2.MASTER.det["90000002"].gw === 16.38 &&
        m2.MASTER.items["90000001"] === "สินค้า A ชื่อใหม่" && !!m2.MASTER.items["90000003"],
        JSON.stringify(m2.MASTER.det));
}

/* ============================================================================
 * 📥 ไฟล์ใบจัดของ — api/alloc.js เก็บแยกก้อน ไม่แตะ bd-data-* เลย
 *
 * กฎที่ต้องพิสูจน์ (ทั้งหมดเป็นเรื่อง "ข้อมูลเดิมห้ามหาย"):
 *   · ไฟล์ที่ไม่ได้เอ่ยถึงเลข GIN ไหน ลบเลขนั้นไม่ได้ (union รายเลข)
 *   · ⚠️ ภายในหนึ่ง GIN "ฝั่งที่ครอบวันมากกว่าชนะ" ไม่ใช่ฝั่งที่อัพทีหลัง —
 *     export ที่กรองวันไว้จะมีแถวของ GIN นั้นแค่บางส่วน ถ้าของใหม่ชนะเสมอ
 *     GIN ที่คร่อมหลายวันจะหดลง แล้วผลตรวจของวันก่อนหน้าจะขาดไป
 *   · แมพชื่อสินค้า/ขนาดลัง มีแต่โตขึ้น ไฟล์ที่ไม่มีรหัสนั้นลบชื่อทิ้งไม่ได้
 *   · เดือนแรกที่ยังไม่มีข้อมูล เขียนได้ตามปกติ
 *   · ช่องที่เป็น 0 ถูกตัดทิ้งตอนเก็บ แต่ต้องไม่ทำให้ค่าที่ไม่ใช่ 0 หาย
 * ==========================================================================*/
{
  const aSrc = readFileSync(new URL("../api/alloc.js", HERE), "utf8");
  const aCut = aSrc.indexOf("export default async function handler");
  if (aCut < 0) throw new Error("handler not found — alloc.js shape changed");
  const aBody = aSrc.slice(0, aCut).split("\n")
    .filter((l) => !/^\s*import\s/.test(l))
    .map((l) => l.replace(/^\s*export\s+/, ""))
    .join("\n");
  const { mergeMonth, recGin, pickGin } = new Function(aBody + "\nreturn {mergeMonth, recGin, pickGin};")();

  const G = (days, n, qty) => ({ n, d: days, o: ["BDD0100000001"],
    ln: { CT11: { 90000001: Object.assign({ sc: 10, v: 100 }, qty || {}) } } });
  const srv = { g: { 44: G(["2026-11-23", "2026-11-24"], 20), 45: G(["2026-11-24"], 8) },
    nm: { 90000001: "สินค้า ก" }, pk: { 90000001: 36 } };

  /* ไฟล์รอบใหม่ที่กรองไว้แค่วันที่ 24 — มี GIN 44 แค่บางส่วน และมี GIN ใหม่ 46 */
  const narrow = { g: { 44: G(["2026-11-24"], 9), 46: G(["2026-11-25"], 5) },
    nm: { 90000002: "สินค้า ข" }, pk: { 90000002: 12 } };
  const a1 = mergeMonth(srv, narrow);
  check("🔑 ไฟล์ใบจัดของรอบใหม่ ไม่ลบเลข GIN ที่ไฟล์นั้นไม่มี",
        Object.keys(a1.g).length === 3 && !!a1.g[45] && !!a1.g[46],
        Object.keys(a1.g).join(" "));
  check("🔑 GIN ที่คร่อมหลายวัน ต้องไม่ถูกไฟล์ที่กรองวันไว้ทำให้หดลง",
        a1.g[44].d.length === 2 && a1.g[44].n === 20,
        JSON.stringify(a1.g[44].d) + " n=" + a1.g[44].n);
  check("🛟 ชื่อสินค้าที่ไฟล์ใหม่ไม่มี ต้องยังอยู่ และชื่อใหม่ถูกเพิ่มเข้าไป",
        a1.nm["90000001"] === "สินค้า ก" && a1.nm["90000002"] === "สินค้า ข" &&
        a1.pk["90000001"] === 36,
        JSON.stringify(a1.nm));

  /* ไฟล์ที่กว้างกว่าจริง ๆ ต้องชนะ (ครอบวันมากกว่า) */
  const wide = { g: { 45: G(["2026-11-23", "2026-11-24", "2026-11-25"], 30) }, nm: {}, pk: {} };
  const a2 = mergeMonth(a1, wide);
  check("🔑 ไฟล์ที่ครอบวันมากกว่า เข้ามาแทนของเดิมที่แคบกว่า",
        a2.g[45].d.length === 3 && a2.g[45].n === 30,
        JSON.stringify(a2.g[45].d));
  check("🛟 วันเท่ากัน ตัดสินด้วยจำนวนแถว แล้วค่อยวันล่าสุด",
        pickGin(G(["2026-11-24"], 5), G(["2026-11-24"], 9)).n === 9,
        String(pickGin(G(["2026-11-24"], 5), G(["2026-11-24"], 9)).n));

  /* เดือนแรกที่ยังไม่เคยมีข้อมูล */
  const first = mergeMonth(null, narrow);
  check("🛟 เดือนแรกที่ยังไม่มีไฟล์ใบจัดของ เขียนได้ปกติ",
        Object.keys(first.g).length === 2 && !!first.g[46],
        Object.keys(first.g).join(" "));

  /* บันทึกทีละช่อง — ของแปลกปลอมเข้าไม่ได้ · 0 ถูกตัด · ค่าที่ไม่ใช่ 0 ต้องอยู่ครบ */
  const r = recGin({ n: 7, d: ["2026-11-24", "ไม่ใช่วันที่"], o: ["BDD0100000009"],
    ln: { CT11: { 90000001: { sc: 4, ss: 0, sp: 0, fc: 2, v: 250.456, mn: 1,
      s: ["9000001", "9000002"], แปลกปลอม: 9 } } },
    od: { BDD0100000009: { 90000001: [4, 0, 0, 2, 0, 0] } }, ของแปลก: 1 });
  check("🔑 เก็บทีละช่อง — ช่องที่เป็น 0 ถูกตัด ช่องที่มีค่าอยู่ครบ และของแปลกปลอมไม่เข้า",
        r.ln.CT11["90000001"].sc === 4 && r.ln.CT11["90000001"].fc === 2 &&
        r.ln.CT11["90000001"].v === 250.46 && r.ln.CT11["90000001"].ss === undefined &&
        r.ln.CT11["90000001"]["แปลกปลอม"] === undefined && r["ของแปลก"] === undefined,
        JSON.stringify(r.ln.CT11["90000001"]));
  check("🔑 รหัสร้านยังอยู่ครบ (ใช้นับร้านแบบไม่ซ้ำข้าม GIN) และวันที่ผิดรูปถูกทิ้ง",
        r.ln.CT11["90000001"].s.length === 2 && r.d.length === 1 && r.d[0] === "2026-11-24",
        JSON.stringify(r.d) + " " + JSON.stringify(r.ln.CT11["90000001"].s));
  check("🛟 GIN ที่ไม่มีรายการสินค้าเลย ไม่ถูกเก็บ (กันไฟล์พังเขียนทับของดี)",
        recGin({ n: 0, d: [], o: [], ln: {} }) === null);

  /* 🔒 ไม่แตะ bd-data-* เลย — ตรวจจากตัวไฟล์จริง ไม่ใช่จากคำอธิบาย */
  check("🔒 api/alloc.js ไม่อ่านไม่เขียน bd-data-* และไม่เรียก mergeState",
        !/bd-data-|[{,]\s*PREFIX\s*[,}]|mergeState|newestReal/
          .test(aSrc.replace(/\/\*[\s\S]*?\*\//g, "")) &&      /* ตัดคอมเมนต์ก่อน — ในคอมเมนต์พูดถึง bd-data-* ได้ */
        /ALLOC_PREFIX/.test(aSrc),
        "ok");
}

console.log("TEST 34 — 💸 DT Discount: โปรที่ศูนย์ตั้งเองตอนสิ้นเดือน (DTD.items / DTD.del)");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.DTD = {
    items: {
      dA: { nm: "โอโมน้ำ 1300 ซื้อ 8 แถม 1", m: "2026-11", buy: "64329248", bt: "Q", min: 8, minU: "pc",
            gt: "F", gv: 1, gvU: "pc", gc: "64329248", steps: 10, fe: "N",
            d1: "2026-11-25", d2: "2026-11-30", dc: "", ver: "V2",
            sel: { ty: ["SS HPC - MPS_Mom & Pop Small"], ln: [], man: [], ex: [] },
            by: "sup", byName: "หัวหน้าเซลล์", at: 1000, up: 1000 },
      dB: { nm: "บรีสน้ำ ครบ 5000 ลด 2.21%", m: "2026-11", buy: "64391615", bt: "A", min: 5000, minU: "pc",
            gt: "P", gv: 2.21, gvU: "pc", gc: "", steps: 1, fe: "N",
            d1: "2026-11-25", d2: "2026-11-30", dc: "", ver: "V2",
            sel: { ty: [], ln: ["209611"], man: [], ex: [] },
            by: "manager", byName: "ผู้จัดการฝ่ายขาย", at: 1100, up: 1100 },
    },
    del: {}, up: 1100,
  };

  // ① แท็บเก่าที่ยังไม่รู้จัก DTD เลย (เปิดค้างไว้ก่อนมีหน้านี้) ห้ามลบโปรทิ้ง
  const oldTab = JSON.parse(JSON.stringify(srv));
  delete oldTab.DTD;
  const d1 = mergeState(srv, oldTab);
  check("แท็บที่ไม่รู้จัก DTD เลย ลบโปรที่ตั้งไว้ไม่ได้",
        Object.keys(d1.DTD.items).length === 2, Object.keys(d1.DTD.items).join(","));

  // ② หัวหน้าเซลล์เพิ่มใบใหม่ ของเดิมต้องอยู่ครบ
  const add = JSON.parse(JSON.stringify(srv));
  add.DTD.items.dC = { nm: "ซิตร้า ครบ 12 ชิ้น แถม 1", m: "2026-12", buy: "65691961", bt: "Q", min: 12,
    minU: "pc", gt: "F", gv: 1, gvU: "pc", gc: "65691961", steps: 5, fe: "N",
    d1: "2026-12-25", d2: "2026-12-31", dc: "", ver: "V2",
    sel: { ty: [], ln: ["209612"], man: [], ex: [] }, by: "sup", byName: "หัวหน้าเซลล์", at: 2000, up: 2000 };
  const d2 = mergeState(srv, add);
  check("ใบใหม่เข้ามาแล้ว และสองใบเดิมยังอยู่",
        !!d2.DTD.items.dA && !!d2.DTD.items.dB && !!d2.DTD.items.dC, Object.keys(d2.DTD.items).join(","));

  // ③ แก้ใบเดิม แล้วแท็บเก่าต้องย้อนกลับไม่ได้
  const edit = JSON.parse(JSON.stringify(d2));
  edit.DTD.items.dA = { ...edit.DTD.items.dA, steps: 4, up: 3000 };
  const d3 = mergeState(d2, edit);
  check("แก้จำนวนขั้นแล้วมีผล", d3.DTD.items.dA.steps === 4);
  check("แท็บเก่าย้อนการแก้ไม่ได้", mergeState(d3, d2).DTD.items.dA.steps === 4,
        mergeState(d3, d2).DTD.items.dA.steps);

  // ④ ลบต้องเป็น tombstone — ลบ key เปล่า ๆ ไม่พอ
  const plain = JSON.parse(JSON.stringify(d3));
  delete plain.DTD.items.dB;
  check("ลบ key เฉย ๆ ไม่ทำให้ใบหาย", !!mergeState(d3, plain).DTD.items.dB);
  const tomb = JSON.parse(JSON.stringify(plain));
  tomb.DTD.del = { dB: 4000 };
  const d4 = mergeState(d3, tomb);
  check("tombstone ลบได้จริง", !d4.DTD.items.dB && !!d4.DTD.items.dA);
  check("แท็บเก่าปลุกใบที่ลบแล้วกลับมาไม่ได้", !mergeState(d4, d3).DTD.items.dB);

  // ⑤ บันทึกใบเดิมใหม่หลังลบ = ใบกลับมา (เหมือน PLAN/PROMO)
  const again = JSON.parse(JSON.stringify(d4));
  again.DTD.items.dB = { ...d3.DTD.items.dB, up: 5000 };
  const d5 = mergeState(d4, again);
  check("บันทึกใบเดิมใหม่หลังลบ ใบกลับมาได้", !!d5.DTD.items.dB && !d5.DTD.del.dB);

  // ⑥ ตั้งโปรแล้วห้ามกระทบส่วนอื่น (ไฟล์ที่ส่ง dcode ไม่ได้เก็บใน state เลย)
  check("ตั้งโปร DT Discount ไม่แตะส่วนอื่น",
        Object.keys(d5.ORDERS.data).length === Object.keys(srv.ORDERS.data).length &&
        Object.keys(d5.REQUESTS.data).length === Object.keys(srv.REQUESTS.data).length &&
        d5.STORE.stores.length === srv.STORE.stores.length &&
        Object.keys(d5.PROMO.items || {}).length === Object.keys((srv.PROMO || {}).items || {}).length);
  check("DTD เก็บแต่นิยามของใบ ไม่ได้เก็บแถวที่กางไว้",
        JSON.stringify(d5.DTD).length < 4000, JSON.stringify(d5.DTD).length);
  check("looksEmpty: เซฟที่มีแต่ DTD ไม่นับเป็นข้อมูลจริง (กฎเดียวกับ PLAN/PROMO)",
        looksEmpty({ DATA: {}, DTD: srv.DTD }) === true);

  // ⑦ api/dtd.js ต้องเขียน "ทีละใบ" ผ่าน snapshot จริง และห้ามแตะ bd-data อื่น
  const dSrc = readFileSync(new URL("../api/dtd.js", import.meta.url), "utf8");
  check("api/dtd.js เดินตาม lib/snapshot.js และตอบ 503 ถ้าอ่านไม่ได้",
        /newestReal/.test(dSrc) && /cur\.fail/.test(dSrc) && /503/.test(dSrc));
  check("api/dtd.js ไม่มี branch ถอยไปใช้ seed บนทางเขียน (ไม่ import seed-data เลย)",
        !/seed-data/.test(dSrc) && !/\bSEED\b/.test(dSrc));
  check("api/dtd.js รับแต่ manager กับ sup", /role !== "manager" && role !== "sup"/.test(dSrc));
  check("api/dtd.js ลบได้เฉพาะ manager", /act === "del" && role !== "manager"/.test(dSrc));
  check("api/dtd.js ประกอบใบใหม่เอง ไม่รับ object ดิบจาก client",
        /function clean\(/.test(dSrc) && !/Object\.assign\(\{\}, *body\.item/.test(dSrc));
  check("api/dtd.js กัน “ครบ xx ชิ้น + รวมยอดทั้งบิล” ที่ฝั่งเซิร์ฟเวอร์ด้วย",
        /bt === "Q" && !it\.buy/.test(dSrc));
  check("api/dtd.js เอา by/byName จาก claims ไม่ใช่จาก body",
        /claims\.name/.test(dSrc) && !/body\.by/.test(dSrc));
  check("api/dtd.js ไม่แตะ PROMO / CSTOCK / PSI", !/PROMO|CSTOCK|PSI/.test(dSrc));
}

/* ───────────────────────────────────────────────────────────────────────────
   📦 ฝั่งเวปส่งเฉพาะ "ก้อนใหญ่ที่แท็บนั้นเพิ่งอ่านไฟล์เข้ามา" (SYNCBIG/syncBigCut)
   เจ้าของเจอ 1 ธ.ค. 69: ข้อมูลโตถึง 4.26 MB จากเพดาน 4.29 MB แล้วถามว่าแก้ยังไง
   วัดแล้ว STOREPROD.data เป็นครึ่งหนึ่งของทั้งก้อน (ดิบ 10.63 MB → gzip 2.31 MB)
   และโตเดือนละ ~2 MB ไปเรื่อย ๆ จึงไม่ส่งขึ้นไปถ้าแท็บนั้นไม่ได้แก้

   นี่คือข้อพิสูจน์ว่า "ไม่ส่ง" ≠ "ให้ลบ" — keyMerge(server,client) เป็น
   Object.assign({},server) แล้วค่อยทับด้วยคีย์ของ client ถ้า client เป็น undefined
   ของเดิมบนเซิร์ฟเวอร์ต้องอยู่ครบทุกคีย์ ไม่ใช่กลายเป็น {}
   ─────────────────────────────────────────────────────────────────────────── */
console.log("\nTEST 26 — ฝั่งเวปตัดก้อนใหญ่ที่ไม่ได้แก้ออกจากที่ส่ง (ของเดิมต้องอยู่ครบ)");
{
  /* เซิร์ฟเวอร์มีประวัติหลายเดือนอยู่แล้วในทุกก้อนใหญ่ */
  const srv = JSON.parse(JSON.stringify(server));
  srv.ANALYTICS.data = { CT11: { g: 1 }, CT13: { g: 2 } };
  srv.STOREPROD.data = { CT11: { "2096001": { "65786539": { niv: { "2026-10": 12.5 }, pc: { "2026-10": 3 } } } }, CT13: { "2096002": {} } };
  srv.STOREPROD.stores = { "2096001": { n: "ร้านทดสอบ", l: "CT11" } };
  srv.STOREDAILY = { data: { "2026-10-01": { "2096001": { niv: 500 } } }, ord: { BDD0100000001: { s: "2096001", cs: 2 } } };
  srv.PJP = { out: { "2096001": { n: "ร้านทดสอบ", rt: "CT11" } }, plan: { "2026-10-01": { CT11: ["2096001"] } },
              done: { "2096001|2026-10-01": { v: 1, at: 100 } }, cfg: { planMon: "2026-10" } };
  srv.PSTORE = { rounds: { "2026-10-30": { asof: "2026-10-30", bm: 10, up: 100, rows: [["CT11", "2096001", "ร้านทดสอบ", "F", 1, "G", "G", "G", 3, 0, "", 0.02]] } }, del: {} };

  /* สิ่งที่ syncBigCut ส่งขึ้นไปจริง ๆ เมื่อแท็บนั้นไม่ได้อ่านไฟล์ก้อนใหญ่เลย
     (เช่น อัพใบสั่งของ แล้วเซฟ) — ฟิลด์เล็กยังไปครบ */
  const client = JSON.parse(JSON.stringify(srv));
  delete client.ANALYTICS.data;
  delete client.STOREPROD.data;
  delete client.PSTORE.rounds;
  delete client.STOREDAILY.data;
  delete client.STOREDAILY.ord;
  delete client.PJP.out; delete client.PJP.plan; delete client.PJP.done;
  client.ORDERS.data["2026-11-20"] = { r: 9 };        /* ของที่แท็บนี้แก้จริง */

  const out = mergeState(srv, client);
  check("ANALYTICS.data อยู่ครบทั้งสองสาย", same(out.ANALYTICS.data, srv.ANALYTICS.data), JSON.stringify(out.ANALYTICS.data).slice(0, 60));
  check("STOREPROD.data อยู่ครบ ไม่ถูกล้างเป็น {}", same(out.STOREPROD.data, srv.STOREPROD.data), JSON.stringify(out.STOREPROD.data).slice(0, 80));
  check("STOREPROD.data ลงลึกถึงตัวเลขรายเดือน", out.STOREPROD.data.CT11["2096001"]["65786539"].niv["2026-10"] === 12.5);
  check("STOREPROD.stores (ฟิลด์เล็กที่ส่งทุกครั้ง) ยังอยู่", !!out.STOREPROD.stores["2096001"]);
  check("PSTORE.rounds อยู่ครบ", !!out.PSTORE.rounds["2026-10-30"] && out.PSTORE.rounds["2026-10-30"].bm === 10);
  check("PSTORE แถวข้อมูลไม่ถูกแตะ", same(out.PSTORE.rounds["2026-10-30"].rows, srv.PSTORE.rounds["2026-10-30"].rows));
  check("STOREDAILY.data อยู่ครบ", !!out.STOREDAILY.data["2026-10-01"]);
  check("STOREDAILY.ord (ดัชนีเลขออเดอร์) อยู่ครบ", !!out.STOREDAILY.ord.BDD0100000001);
  check("PJP.out อยู่ครบ", !!out.PJP.out["2096001"]);
  check("PJP.plan อยู่ครบ", !!out.PJP.plan["2026-10-01"]);
  check("PJP.done อยู่ครบ", !!out.PJP.done["2096001|2026-10-01"]);
  check("PJP.cfg (ฟิลด์เล็กที่ส่งทุกครั้ง) ยังอยู่", out.PJP.cfg.planMon === "2026-10");
  check("ของที่แท็บนี้แก้จริงถูกบันทึก", !!out.ORDERS.data["2026-11-20"]);
  check("วันเดิมของ ORDERS ไม่หาย", !!out.ORDERS.data["2026-07-28"]);
}

console.log("\nTEST 27 — อัพไฟล์วิเคราะห์: ส่ง ANALYTICS/STOREPROD เต็มก้อน แต่ตัดก้อนอื่น");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.STOREPROD.data = { CT11: { "2096001": { A: { niv: { "2026-10": 1 } } } } };
  srv.PSTORE = { rounds: { "2026-10-30": { asof: "2026-10-30", bm: 10, up: 100, rows: [[1]] } }, del: {} };
  srv.STOREDAILY = { data: { "2026-10-01": { x: 1 } }, ord: { o1: { s: "1" } } };
  srv.PJP = { out: { "2096001": { n: "ร้าน" } }, plan: {}, done: {}, cfg: {} };

  const client = JSON.parse(JSON.stringify(srv));
  /* syncBig("ana") ถูกตั้ง → ส่งสองก้อนนี้เต็ม พร้อมเดือนใหม่ */
  client.STOREPROD.data = { CT11: { "2096001": { A: { niv: { "2026-10": 1, "2026-11": 2 } } } }, CT13: { "2096009": {} } };
  client.STOREPROD.months = ["2026-06", "2026-11"];
  client.ANALYTICS.data = { CT11: { g: 1 }, CT15: { g: 5 } };
  /* ธงอื่นไม่ได้ตั้ง → ถูกตัดออก */
  delete client.PSTORE.rounds; delete client.STOREDAILY.data; delete client.STOREDAILY.ord;
  delete client.PJP.out;

  const out = mergeState(srv, client);
  check("เดือนใหม่ของ STOREPROD ถูกบันทึก", out.STOREPROD.data.CT11["2096001"].A.niv["2026-11"] === 2);
  check("สายใหม่ของ STOREPROD ถูกบันทึก", !!out.STOREPROD.data.CT13);
  check("เดือนเก่ายังอยู่", out.STOREPROD.data.CT11["2096001"].A.niv["2026-10"] === 1);
  check("months รวมกันไม่ทับ", out.STOREPROD.months.join(",") === "2026-06,2026-11", out.STOREPROD.months.join(","));
  check("ANALYTICS สายใหม่เข้า และสายเก่าอยู่", !!out.ANALYTICS.data.CT15 && !!out.ANALYTICS.data.CT11);
  check("PSTORE.rounds ที่ถูกตัดยังอยู่ครบ", !!out.PSTORE.rounds["2026-10-30"]);
  check("STOREDAILY ที่ถูกตัดยังอยู่ครบ", !!out.STOREDAILY.data["2026-10-01"] && !!out.STOREDAILY.ord.o1);
  check("PJP.out ที่ถูกตัดยังอยู่ครบ", !!out.PJP.out["2096001"]);
}

console.log("\nTEST 28 — ลบรอบ Perfect Store: tombstone ต้องทำงานแม้ฝั่งเวปไม่ส่ง rounds");
{
  const srv = JSON.parse(JSON.stringify(server));
  srv.PSTORE = { rounds: { "2026-10-30": { asof: "2026-10-30", bm: 10, up: 100, rows: [[1]] },
                           "2026-11-30": { asof: "2026-11-30", bm: 11, up: 200, rows: [[2]] } }, del: {} };
  /* psDeleteRound ตั้ง syncBig("ps") จึงส่ง rounds มาด้วย — เคสปกติ */
  {
    const c = JSON.parse(JSON.stringify(srv));
    delete c.PSTORE.rounds["2026-10-30"];
    c.PSTORE.del = { "2026-10-30": 300 };
    const out = mergeState(srv, c);
    check("รอบที่สั่งลบหายไปจริง", !out.PSTORE.rounds["2026-10-30"]);
    check("รอบอื่นไม่ถูกแตะ", !!out.PSTORE.rounds["2026-11-30"]);
  }
  /* แท็บที่ไม่ได้ตั้งธง (ส่งแค่ tombstone ไม่ส่ง rounds) ก็ต้องลบได้ ไม่ใช่เงียบ */
  {
    const c = JSON.parse(JSON.stringify(srv));
    delete c.PSTORE.rounds;
    c.PSTORE.del = { "2026-10-30": 300 };
    const out = mergeState(srv, c);
    check("tombstone ลบรอบได้แม้ไม่ได้ส่ง rounds", !out.PSTORE.rounds["2026-10-30"]);
    check("รอบอื่นยังอยู่", !!out.PSTORE.rounds["2026-11-30"]);
  }
  /* อัพไฟล์รอบเดิมใหม่ทีหลัง (up ใหม่กว่า tombstone) ต้องชนะ */
  {
    const s2 = JSON.parse(JSON.stringify(srv));
    s2.PSTORE.del = { "2026-10-30": 300 };
    s2.PSTORE.rounds["2026-10-30"].up = 400;
    const c = JSON.parse(JSON.stringify(s2));
    delete c.PSTORE.rounds;
    const out = mergeState(s2, c);
    check("อัพรอบเดิมใหม่ชนะ tombstone แม้ฝั่งเวปไม่ส่ง rounds", !!out.PSTORE.rounds["2026-10-30"]);
  }
}

console.log("\nTEST 35 — 🛠 ของเสีย (02-Damaged) ในไฟล์สต็อก dcode");
/* STOCKD เป็น snapshot ทั้งก้อน (pickNewerStock เลือกตาม up*1e9+date) ไม่ได้ merge ทีละแถว
   จึงไม่ต้องแก้ตัว merge เลย — แต่ต้องพิสูจน์ว่าแถวของเสียรอดทั้งสองทิศ:
   แท็บเก่าที่อ่านไฟล์ 2 คลังค้างไว้ ต้องไม่ย้อนของใหม่กลับ และฝั่งที่ไม่ส่ง STOCKD มาเลยต้องไม่ลบ */
{
  const dmgRows = [
    { c: "70000001", n: "ของขาย", wh: "sale", i: "10/0", v: 500 },
    { c: "70000002", n: "ของแถม", wh: "gift", i: "4/0", v: 0 },
    { c: "70000003", n: "ของเสีย", wh: "damage", i: "7/3", v: 350 },
  ];
  const oldRows = [
    { c: "70000001", n: "ของขาย", wh: "sale", i: "10/0", v: 500 },
    { c: "70000002", n: "ของแถม", wh: "gift", i: "4/0", v: 0 },
    /* ก่อน 2 ธ.ค. 69 ของเสียถูกเก็บไว้ในคลังขาย = ยอดเกินจริง */
    { c: "70000003", n: "ของเสีย", wh: "sale", i: "7/3", v: 350 },
  ];
  const dmgOf = (x) => ((x && x.STOCKD && x.STOCKD.rows) || []).filter((r) => r.wh === "damage").length;
  const saleOf = (x) => ((x && x.STOCKD && x.STOCKD.rows) || []).filter((r) => r.wh === "sale").length;

  /* อัพไฟล์ใหม่ที่แยกของเสียแล้ว → ต้องชนะของเก่า */
  {
    const srv = JSON.parse(JSON.stringify(server));
    srv.STOCKD = { date: "2026-12-01", rows: oldRows, names: {}, up: 100, src: "dcode" };
    const c = JSON.parse(JSON.stringify(srv));
    c.STOCKD = { date: "2026-12-02", rows: dmgRows, names: {}, up: 200, src: "dcode" };
    const out = mergeState(srv, c);
    check("อัพไฟล์รอบใหม่ที่แยกของเสียแล้ว ต้องชนะไฟล์รอบก่อน", dmgOf(out) === 1 && saleOf(out) === 1);
  }
  /* แท็บเก่าที่ค้างอยู่กับไฟล์เดิม (up เก่ากว่า) ต้องไม่ย้อนของเสียกลับไปเป็นของขาย */
  {
    const srv = JSON.parse(JSON.stringify(server));
    srv.STOCKD = { date: "2026-12-02", rows: dmgRows, names: {}, up: 200, src: "dcode" };
    const c = JSON.parse(JSON.stringify(srv));
    c.STOCKD = { date: "2026-12-01", rows: oldRows, names: {}, up: 100, src: "dcode" };
    const out = mergeState(srv, c);
    check("แท็บเก่าที่ยังถือไฟล์ 2 คลัง ต้องย้อนของใหม่ไม่ได้", dmgOf(out) === 1 && saleOf(out) === 1);
  }
  /* แท็บที่ไม่เคยรู้จักช่องของเสีย / ไม่ได้ส่ง STOCKD มาเลย ต้องไม่ลบของที่เก็บไว้ */
  {
    const srv = JSON.parse(JSON.stringify(server));
    srv.STOCKD = { date: "2026-12-02", rows: dmgRows, names: {}, up: 200, src: "dcode" };
    const c = JSON.parse(JSON.stringify(srv));
    delete c.STOCKD;
    const out = mergeState(srv, c);
    check("ฝั่งเวปไม่ส่ง STOCKD มา ของเสียที่เก็บไว้ต้องไม่หาย", dmgOf(out) === 1);
    check("...และของขาย/ของแถมก็ต้องอยู่ครบ", out.STOCKD.rows.length === 3);
  }
  /* แท็บที่พังกลางทาง (STOCKD ว่าง) ต้องไม่ล้างสต็อกทั้งก้อน */
  {
    const srv = JSON.parse(JSON.stringify(server));
    srv.STOCKD = { date: "2026-12-02", rows: dmgRows, names: {}, up: 200, src: "dcode" };
    const c = JSON.parse(JSON.stringify(srv));
    c.STOCKD = { date: null, rows: [], names: {} };
    const out = mergeState(srv, c);
    check("แท็บที่ส่งสต็อกว่างมา ต้องไม่ล้างของเสีย/ของขายทิ้ง", dmgOf(out) === 1 && out.STOCKD.rows.length === 3);
  }
}

console.log("TEST 36 — 🕓 แท็บที่เปิดค้างไว้ ต้องทับผลใบ Drop ของวันเดียวกันไม่ได้");
/* เจ้าของเจอเอง 3 ธ.ค. 69: อัพใบ Drop แล้ว แต่หน้าคำขอยังขึ้น "🕓 สั่งแล้ว รอผล"
   เดิม ORDERS.data merge ด้วย keyMerge = ฝั่งเวปทับทั้งเรคอร์ด "วัน" แท็บแอดมินที่เปิดไว้
   ตั้งแต่ก่อนอัพ จึงเขียน hasResult:false ทับผลที่อัพไปแล้ว */
{
  const D = "2026-12-02", D2 = "2026-12-03";
  const srvDay = () => ({ rounds: { main: { "64391613": 10 } }, vals: { main: { ov: 9, cv: 11 } },
    dropped: { "64391613": { o: 10, d: 0, q: 10 } }, hasResult: true, dropVal: 1234.5,
    dropLines: [{ code: "64391613", o: 10, d: 0, q: 10 }] });
  const base = () => { const x = JSON.parse(JSON.stringify(server));
    x.ORDERS = { dates: [D], data: { [D]: srvDay() }, names: {}, cat: {}, catN: {} }; return x; };

  /* ① แท็บเก่าที่ยังไม่รู้ว่ามีใบ Drop — ส่งวันเดียวกันมาแบบไม่มีผล */
  {
    const srv = base();
    const stale = JSON.parse(JSON.stringify(srv));
    stale.ORDERS.data[D] = { rounds: { main: { "64391613": 10 } }, dropped: null, hasResult: false };
    const d = mergeState(srv, stale).ORDERS.data[D];
    check("🔑 แท็บเก่าทับวันเดียวกัน → ผลใบ Drop ต้องไม่หาย",
      d.hasResult === true && !!d.dropped && d.dropVal === 1234.5,
      "hasResult=" + d.hasResult + " dropVal=" + d.dropVal);
    check("...และมูลค่าใบสั่งรายรอบ (vals) ก็ต้องอยู่ครบ", !!(d.vals && d.vals.main), JSON.stringify(d.vals));
  }
  /* ② แอดมินกด ✕ ลบใบ Drop จริง ๆ — ประทับ du ใหม่ ต้องลบได้ */
  {
    const srv = base(); srv.ORDERS.data[D].du = 1000;
    const c = JSON.parse(JSON.stringify(srv));
    c.ORDERS.data[D] = { rounds: { main: { "64391613": 10 } }, dropped: null, hasResult: false,
                         dropVal: 0, dropLines: null, du: 2000 };
    const d = mergeState(srv, c).ORDERS.data[D];
    check("🔑 แอดมินกด ✕ ลบใบ Drop (ตราเวลาใหม่กว่า) → ลบได้จริง",
      d.hasResult === false && d.dropped === null, "hasResult=" + d.hasResult);
  }
  /* ③ แท็บเก่าที่มีตราเวลาเก่ากว่า ต้องแพ้ */
  {
    const srv = base(); srv.ORDERS.data[D].du = 5000;
    const c = JSON.parse(JSON.stringify(srv));
    c.ORDERS.data[D] = { rounds: {}, dropped: null, hasResult: false, du: 1000 };
    const d = mergeState(srv, c).ORDERS.data[D];
    check("🛟 ตราเวลาเก่ากว่า → ทับไม่ได้", d.hasResult === true && !!d.dropped);
  }
  /* ④ อัพใบ Drop ใหม่ทับวันเดิม ต้องชนะเสมอ */
  {
    const srv = base();
    const c = JSON.parse(JSON.stringify(srv));
    c.ORDERS.data[D] = { rounds: { main: { "64391613": 10 } },
      dropped: { "64391613": { o: 10, d: 4, q: 6 } }, hasResult: true, dropVal: 77, du: 9000 };
    const d = mergeState(srv, c).ORDERS.data[D];
    check("อัพใบ Drop รอบใหม่ทับวันเดิม → ตัวใหม่ชนะ", d.dropVal === 77 && d.dropped["64391613"].q === 6);
  }
  /* ⑤ rounds: แท็บที่ไม่รู้จักรอบ (add1) ต้องไม่ลบมันทิ้ง */
  {
    const srv = base(); srv.ORDERS.data[D].rounds.add1 = { "64766468": 5 };
    const c = JSON.parse(JSON.stringify(srv));
    c.ORDERS.data[D] = { rounds: { main: { "64391613": 10 } }, dropped: null, hasResult: false };
    const d = mergeState(srv, c).ORDERS.data[D];
    check("🔑 แท็บเก่าที่ไม่รู้จักรอบ (add1) → รอบนั้นต้องไม่หาย",
      !!(d.rounds && d.rounds.add1), JSON.stringify(Object.keys(d.rounds || {})));
  }
  /* ⑥ ลบรอบจริง ๆ (ประทับ ru ใหม่) ต้องลบได้ */
  {
    const srv = base(); srv.ORDERS.data[D].rounds.add1 = { "64766468": 5 };
    const c = JSON.parse(JSON.stringify(srv));
    c.ORDERS.data[D] = { rounds: { main: { "64391613": 10 } }, ru: 4000,
                         dropped: srv.ORDERS.data[D].dropped, hasResult: true };
    const d = mergeState(srv, c).ORDERS.data[D];
    check("🔑 แอดมินลบรอบ (ตราเวลาใหม่) → ลบได้จริง", !(d.rounds && d.rounds.add1),
      JSON.stringify(Object.keys(d.rounds || {})));
  }
  /* ⑦ วันอื่น ๆ และการยืนยัน "ไม่มีของ Drop" ต้องไม่ถูกกระทบ */
  {
    const srv = base();
    srv.ORDERS.data[D2] = { rounds: {}, dropped: {}, hasResult: true, dropVal: 0,
      noDrop: { at: 1, by: "admin1", byName: "แอดมิน 1" } };
    srv.ORDERS.dates = [D, D2];
    const c = JSON.parse(JSON.stringify(srv));
    c.ORDERS.data[D] = { rounds: {}, dropped: null, hasResult: false };
    delete c.ORDERS.data[D2];
    const out = mergeState(srv, c).ORDERS;
    check("🛟 วันอื่นที่ฝั่งเวปไม่ได้ส่งมา ต้องอยู่ครบ พร้อมการยืนยันไม่มีของ Drop",
      !!out.data[D2] && !!out.data[D2].noDrop && out.dates.length === 2, out.dates.join(","));
  }
}

console.log("TEST 37 — 📋 ไฟล์ที่สองของสต็อก (Inventory Summary Listing)");
/* เจ้าของส่ง macro Convert Stock มา 3 ธ.ค. 69 — สต็อกมาจากไฟล์ dcode สองใบที่อัพคนละเวลา
   ⚠️ `ISL` ต้องเป็น section ของตัวเอง ไม่ใช่ช่องบน STOCKD เพราะ pickNewerStock เปลี่ยน
      STOCKD ทั้งก้อน — ถ้าแปะไว้ด้วยกัน การอัพไฟล์สต็อกจะลบไฟล์ที่สองทิ้งทันที */
{
  const mk = (up, codes) => { const r = {}; codes.forEach(c => { r[c + "|sale"] = { n: "สินค้า " + c, f: 12, m: 1, t: "FERT", b: "HOME CARE", c: "FABRIC" }; }); return { up: up, file: "isl.xlsx", d: "2026-12-03", n: codes.length, rows: r }; };
  const base = () => { const x = JSON.parse(JSON.stringify(server));
    x.ISL = mk(1000, ["70000001", "70000002", "70000003"]);
    x.STOCKD = { date: "2026-12-03", up: 1000, rows: [{ c: "70000001", wh: "sale", e: "9/7", i: "9/7", po: "30/0" }], names: {} };
    return x; };

  /* ① อัพไฟล์ที่สองรอบใหม่ → ชนะทั้งก้อน (ของที่เลิกขายหลุดออกไปจริง) */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv));
    c.ISL = mk(2000, ["70000001", "70000009"]);
    const o = mergeState(srv, c).ISL;
    check("🔑 ไฟล์ที่สองใบใหม่ชนะทั้งก้อน", o.up === 2000 && Object.keys(o.rows).length === 2 && !!o.rows["70000009|sale"],
      o.up + " · " + Object.keys(o.rows).join(","));
  }
  /* ② แท็บเก่าที่ยังถือใบเดิม ต้องย้อนใบใหม่ไม่ได้ */
  {
    const srv = base(); srv.ISL = mk(5000, ["70000001", "70000009"]);
    const c = JSON.parse(JSON.stringify(srv)); c.ISL = mk(1000, ["70000001", "70000002", "70000003"]);
    const o = mergeState(srv, c).ISL;
    check("🛟 แท็บเก่า (ตราเวลาเก่ากว่า) ย้อนไฟล์ใหม่ไม่ได้", o.up === 5000 && !!o.rows["70000009|sale"], o.up);
  }
  /* ③ แท็บที่ไม่เคยรู้จักช่องนี้ ส่ง undefined มา ⇒ ของเดิมอยู่ครบ */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv)); delete c.ISL;
    const o = mergeState(srv, c).ISL;
    check("🔑 แท็บที่ไม่รู้จักช่องนี้ ส่ง undefined มา → ไฟล์เดิมอยู่ครบ",
      !!o && Object.keys(o.rows || {}).length === 3, JSON.stringify(Object.keys((o || {}).rows || {})));
  }
  /* ④ แท็บที่ส่งของว่างมา ต้องล้างไม่ได้ */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv)); c.ISL = { rows: {}, up: 0 };
    const o = mergeState(srv, c).ISL;
    check("🛟 แท็บที่ส่งของว่างมา ล้างไฟล์ที่สองทิ้งไม่ได้", Object.keys(o.rows || {}).length === 3);
  }
  /* ⑤ 🔑 อัพไฟล์สต็อกทับ ต้องไม่ลบไฟล์ที่สอง (เหตุผลที่ต้องแยก section) */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv));
    c.STOCKD = { date: "2026-12-04", up: 9000, rows: [{ c: "70000001", wh: "sale", e: "1/0", i: "1/0", po: "0/0" }], names: {} };
    const out = mergeState(srv, c);
    check("🔑 อัพไฟล์สต็อกรอบใหม่ → ไฟล์ที่สองต้องยังอยู่ครบ",
      Object.keys(out.ISL.rows || {}).length === 3 && out.STOCKD.date === "2026-12-04",
      Object.keys(out.ISL.rows || {}).length + " · " + out.STOCKD.date);
  }
  /* ⑥ 🔑 อัพไฟล์ที่สอง ต้องไม่แตะไฟล์สต็อก */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv));
    c.ISL = mk(9000, ["70000001"]);
    const out = mergeState(srv, c);
    check("🔑 อัพไฟล์ที่สอง → จำนวนในไฟล์สต็อกต้องไม่ขยับ",
      JSON.stringify(out.STOCKD) === JSON.stringify(srv.STOCKD), JSON.stringify(out.STOCKD).slice(0, 90));
  }
  /* ⑦ เซิร์ฟเวอร์ยังไม่เคยมีช่องนี้ (ข้อมูลเก่าก่อนวันที่เพิ่ม) */
  {
    const srv = base(); delete srv.ISL;
    const c = JSON.parse(JSON.stringify(srv)); c.ISL = mk(1, ["70000001"]);
    const o = mergeState(srv, c).ISL;
    check("🔑 เซิร์ฟเวอร์เก่าที่ยังไม่มีช่องนี้ → อัพครั้งแรกเข้าได้", !!o && !!o.rows["70000001|sale"]);
  }
  /* ⑧ ไม่มีทั้งสองฝั่ง = ต้องได้โครงว่าง ไม่ใช่ undefined */
  {
    const srv = base(); delete srv.ISL;
    const c = JSON.parse(JSON.stringify(srv)); delete c.ISL;
    const o = mergeState(srv, c).ISL;
    check("🛟 ไม่มีทั้งสองฝั่ง → ได้โครงว่าง ไม่ใช่ undefined", !!o && typeof o.rows === "object", JSON.stringify(o));
  }
}

console.log("TEST 38 — 🎯 เป้า + ยอดรายเดือน รายหมวด (ไฟล์ Salesman BU Target Achievement)");
/* เจ้าของส่งไฟล์มา 9 ธ.ค. 69 — เป้า/ยอดแยก "รายหมวดสินค้า รายสาย"
   ⚠️ ต้องเป็น section ของตัวเอง ไม่ใช่ช่องบน DATA.monthly: ก้อนนั้น keyMerge "ระดับเดือน"
      คือทับเรคอร์ดของเดือนทั้งก้อน แท็บที่เปิดค้างไว้ก่อนอัพไฟล์นี้จะลบส่วนแยกหมวดทิ้งได้
      ด้วยการเซฟอะไรก็ได้ (บทเรียน mergeOrderDay เดียวกัน)
   ⚠️ ไฟล์ dcode กรองได้ ⇒ ต้อง keyMerge ระดับ "เดือน|สาย|หมวด" ไม่ใช่ทับทั้งเดือน */
{
  const K = (m, ln, bu) => m + "|" + ln + "|" + bu;
  const base = () => {
    const x = JSON.parse(JSON.stringify(server));
    x.SMTGT = { up: 1000, meta: { "2026-12": { up: 1000, file: "t.xlsx", n: 4, src: "today", lines: 2, bus: ["FOODS", "HOME CARE"] } },
      rows: {
        [K("2026-12", "209611", "HOME CARE")]: { t: 100, a: 40 },
        [K("2026-12", "209611", "FOODS")]: { t: 50, a: 30 },
        [K("2026-12", "209612", "HOME CARE")]: { t: 200, a: 80 },
        [K("2026-12", "209612", "FOODS")]: { t: 40, a: 10 },
      } };
    x.DATA = x.DATA || {}; x.DATA.monthly = Object.assign({}, x.DATA.monthly, {
      "2026-12": { "209611": { target: 150, niv: 70 }, "209612": { target: 240, niv: 90 } } });
    return x;
  };

  /* ① ไฟล์ที่กรองมาแค่สายเดียว ต้องทับได้แค่คีย์ของตัวเอง */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv));
    c.SMTGT.rows = { [K("2026-12", "209611", "HOME CARE")]: { t: 111, a: 41 } };
    c.SMTGT.up = 2000;
    const o = mergeState(srv, c).SMTGT;
    check("🔑 ไฟล์สายเดียวทับได้แค่คีย์ของตัวเอง — เป้าสายอื่นไม่หาย",
      Object.keys(o.rows).length === 4 && o.rows[K("2026-12", "209611", "HOME CARE")].t === 111 &&
      o.rows[K("2026-12", "209612", "HOME CARE")].t === 200,
      Object.keys(o.rows).length + " · " + JSON.stringify(o.rows[K("2026-12", "209612", "HOME CARE")]));
  }
  /* ② แท็บที่ไม่เคยรู้จักหมวดนี้ ส่ง undefined มา ⇒ ของเดิมอยู่ครบ */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv)); delete c.SMTGT;
    const o = mergeState(srv, c).SMTGT;
    check("🛟 แท็บเก่าที่ไม่รู้จักหมวดนี้ → เป้ารายหมวดอยู่ครบ",
      Object.keys((o || {}).rows || {}).length === 4 && !!(o.meta || {})["2026-12"],
      JSON.stringify(Object.keys((o || {}).rows || {})));
  }
  /* ③ แท็บที่ส่งของว่างมา ล้างทิ้งไม่ได้ */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv)); c.SMTGT = { rows: {}, meta: {}, up: 0 };
    const o = mergeState(srv, c).SMTGT;
    check("🛟 แท็บที่ส่งของว่างมา ล้างเป้ารายหมวดทิ้งไม่ได้", Object.keys(o.rows).length === 4,
      Object.keys(o.rows).length);
  }
  /* ④ อัพเดือนใหม่ ต้องไม่ลบเดือนเก่า */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv));
    c.SMTGT.rows = { [K("2027-01", "209611", "HOME CARE")]: { t: 1, a: 1 } };
    c.SMTGT.meta = { "2027-01": { up: 3000, file: "jan.xlsx", n: 1, src: "name", lines: 1, bus: ["HOME CARE"] } };
    const o = mergeState(srv, c).SMTGT;
    check("🔑 อัพเดือนใหม่ → เดือนเก่ายังอยู่ทั้งแถวและ meta",
      Object.keys(o.rows).length === 5 && !!o.meta["2026-12"] && !!o.meta["2027-01"],
      Object.keys(o.rows).length + " · " + Object.keys(o.meta).join(","));
  }
  /* ⑤ 🔑 เซิร์ฟเวอร์เก่าที่ยังไม่มีหมวดนี้ — อัพครั้งแรกเข้าได้ */
  {
    const srv = base(); delete srv.SMTGT;
    const c = JSON.parse(JSON.stringify(srv));
    c.SMTGT = { up: 1, meta: {}, rows: { [K("2026-12", "209611", "FOODS")]: { t: 9, a: 8 } } };
    const o = mergeState(srv, c).SMTGT;
    check("🔑 เซิร์ฟเวอร์เก่าที่ยังไม่มีหมวดนี้ → อัพครั้งแรกเข้าได้",
      !!o && !!o.rows[K("2026-12", "209611", "FOODS")]);
  }
  /* ⑥ ไม่มีทั้งสองฝั่ง = โครงว่าง ไม่ใช่ undefined */
  {
    const srv = base(); delete srv.SMTGT;
    const c = JSON.parse(JSON.stringify(srv)); delete c.SMTGT;
    const o = mergeState(srv, c).SMTGT;
    check("🛟 ไม่มีทั้งสองฝั่ง → ได้โครงว่าง ไม่ใช่ undefined",
      !!o && typeof o.rows === "object" && typeof o.meta === "object", JSON.stringify(o));
  }
  /* ⑦ 🔑 แท็บเก่าที่ถือ DATA.monthly แบบไม่มีหมวด ต้องลบส่วนแยกหมวดทิ้งไม่ได้
        — นี่คือเหตุผลทั้งหมดที่ไม่เอาไปแปะบน DATA.monthly */
  {
    const srv = base(), c = JSON.parse(JSON.stringify(srv));
    c.DATA.monthly["2026-12"] = { "209611": { target: 150, niv: 70 } };   /* แท็บเก่า: สายเดียว */
    delete c.SMTGT;
    const out = mergeState(srv, c);
    check("🔑 แท็บเก่าเขียน DATA.monthly ทับ → เป้ารายหมวดต้องยังอยู่ครบ",
      Object.keys(out.SMTGT.rows).length === 4, Object.keys(out.SMTGT.rows).length);
  }
}

/* ============================================================================
 * TEST 39 — 🤝 ใบยืมสินค้า H&C (BORROW)
 *   หัวใบหนึ่งคีย์ · บรรทัดสินค้าอีกคีย์หนึ่ง · tombstone ของทั้งสอง
 *   สิ่งที่ต้องพิสูจน์: แอดมินสองคนเคลียร์คนละบรรทัดของใบเดียวกันต้องไม่ทับกัน
 *   และแท็บที่เปิดค้างไว้ก่อนมีหมวดนี้ต้องลบของที่บันทึกไว้แล้วไม่ได้
 * ==========================================================================*/
console.log("TEST 39 — 🤝 ใบยืมสินค้า H&C (BORROW)");
{
  const base = () => ({
    DATA: { lines: {}, daily: {}, monthly: {} },
    BORROW: {
      items: { B1: { d: "2026-12-10", co: "H&C", nt: "รอ PO", at: 100, up: 100 } },
      rows: {
        "B1|r1": { sl: "B1", side: "in", c: "90000001", n: "สินค้าทดสอบ ก", cs: 5, pc: 0, clr: [], at: 100, up: 100 },
        "B1|r2": { sl: "B1", side: "in", c: "90000002", n: "สินค้าทดสอบ ข", cs: 4, pc: 0, clr: [], at: 100, up: 100 },
      },
      del: {}, rdel: {}, up: 100,
    },
  });

  /* ① สองคนเคลียร์คนละบรรทัดของใบเดียวกัน — ต้องอยู่ครบทั้งคู่ */
  {
    const srv = base();
    srv.BORROW.rows["B1|r1"] = Object.assign({}, srv.BORROW.rows["B1|r1"],
      { clr: [{ id: "c1", d: "2026-12-12", cs: 5, pc: 0, how: "cn" }], up: 200 });
    const c = base();
    c.BORROW.rows["B1|r2"] = Object.assign({}, c.BORROW.rows["B1|r2"],
      { clr: [{ id: "c2", d: "2026-12-13", cs: 4, pc: 0, how: "ret" }], up: 300 });
    const out = mergeState(srv, c);
    check("① แอดมิน A เคลียร์บรรทัด 1 · B เคลียร์บรรทัด 2 → อยู่ครบทั้งคู่",
      ((out.BORROW.rows["B1|r1"] || {}).clr || []).length === 1 && ((out.BORROW.rows["B1|r2"] || {}).clr || []).length === 1,
      JSON.stringify([(out.BORROW.rows["B1|r1"] || {}).clr, (out.BORROW.rows["B1|r2"] || {}).clr]));
    check("① การเคลียร์ของ A (up เก่ากว่า) ต้องไม่หาย",
      (((out.BORROW.rows["B1|r1"] || {}).clr || [])[0] || {}).how === "cn",
      JSON.stringify((out.BORROW.rows["B1|r1"] || {}).clr));
  }

  /* ② แท็บเก่าไม่รู้จัก BORROW เลย — ห้ามลบอะไรทิ้ง */
  {
    const srv = base(), c = base();
    delete c.BORROW;
    const out = mergeState(srv, c);
    check("② แท็บที่ไม่รู้จัก BORROW → ใบและบรรทัดยังอยู่ครบ",
      Object.keys(out.BORROW.items).length === 1 && Object.keys(out.BORROW.rows).length === 2,
      JSON.stringify([Object.keys(out.BORROW.items), Object.keys(out.BORROW.rows)]));
  }

  /* ③ แท็บเก่าที่ยังถือ clr ว่าง ห้ามลบการเคลียร์ที่เซิร์ฟเวอร์มีแล้ว */
  {
    const srv = base();
    srv.BORROW.rows["B1|r1"] = Object.assign({}, srv.BORROW.rows["B1|r1"],
      { clr: [{ id: "c1", cs: 5, pc: 0, how: "cn" }], up: 500 });
    const out = mergeState(srv, base());        /* client ยัง up:100 */
    check("③ แท็บเก่า (up เก่ากว่า) ต้องไม่ล้างการเคลียร์ทิ้ง",
      ((out.BORROW.rows["B1|r1"] || {}).clr || []).length === 1, JSON.stringify((out.BORROW.rows["B1|r1"] || {}).clr));
  }

  /* ④ ยกเลิกใบ = tombstone แล้วบรรทัดของใบนั้นต้องหายตามไปด้วย */
  {
    const srv = base(), c = base();
    c.BORROW.del.B1 = 900;
    const out = mergeState(srv, c);
    check("④ ยกเลิกใบ → หัวใบหาย", !out.BORROW.items.B1, JSON.stringify(out.BORROW.items));
    check("④ ยกเลิกใบ → บรรทัดของใบนั้นหายตามไปด้วย",
      Object.keys(out.BORROW.rows).length === 0, JSON.stringify(Object.keys(out.BORROW.rows)));
  }

  /* ⑤ แท็บเก่าที่ยังถือใบที่ถูกลบไปแล้ว ห้ามปลุกใบกลับมา */
  {
    const srv = base();
    srv.BORROW.del.B1 = 900; delete srv.BORROW.items.B1;
    const out = mergeState(srv, base());        /* client ยังมี items.B1 (up:100 < 900) */
    check("⑤ แท็บเก่ารวมใบที่ถูกลบกลับมาไม่ได้", !out.BORROW.items.B1, JSON.stringify(out.BORROW.items));
  }

  /* ⑥ บันทึกใบซ้ำหลังลบ (up ใหม่กว่า tombstone) = ใบกลับมา และ tombstone ถูกถอน */
  {
    const srv = base();
    srv.BORROW.del.B1 = 900; delete srv.BORROW.items.B1;
    const c = base();
    c.BORROW.items.B1 = Object.assign({}, c.BORROW.items.B1, { up: 1000 });
    const out = mergeState(srv, c);
    check("⑥ สร้างใบเดิมซ้ำหลังลบ → ใบกลับมา", !!out.BORROW.items.B1, JSON.stringify(out.BORROW.items));
    check("⑥ tombstone ถูกถอนออก", !out.BORROW.del.B1, JSON.stringify(out.BORROW.del));
  }

  /* ⑦ ลบบรรทัดเดียว ไม่กระทบบรรทัดอื่นและไม่กระทบหัวใบ */
  {
    const srv = base(), c = base();
    c.BORROW.rdel["B1|r2"] = 900;
    const out = mergeState(srv, c);
    check("⑦ ลบบรรทัดเดียว → อีกบรรทัดกับหัวใบยังอยู่",
      !!out.BORROW.items.B1 && !!out.BORROW.rows["B1|r1"] && !out.BORROW.rows["B1|r2"],
      JSON.stringify(Object.keys(out.BORROW.rows)));
  }

  /* ⑧ เซิร์ฟเวอร์ยังไม่มีหมวดนี้เลย — ใบใบแรกต้องเข้าได้ */
  {
    const srv = { DATA: { lines: {}, daily: {}, monthly: {} } };
    const out = mergeState(srv, base());
    check("⑧ เซิร์ฟเวอร์ยังไม่มี BORROW → ใบแรกบันทึกได้",
      Object.keys(out.BORROW.items).length === 1 && Object.keys(out.BORROW.rows).length === 2,
      JSON.stringify(out.BORROW));
  }

  /* ⑨ ไม่มีทั้งสองฝั่ง — ต้องได้รูปว่าง ไม่ใช่ undefined */
  {
    const out = mergeState({ DATA: { lines: {}, daily: {}, monthly: {} } },
      { DATA: { lines: {}, daily: {}, monthly: {} } });
    check("⑨ ไม่มีทั้งสองฝั่ง → ได้รูปว่าง ไม่ใช่ undefined",
      !!out.BORROW && !!out.BORROW.items && !!out.BORROW.rows, JSON.stringify(out.BORROW));
  }
}

/* ============================================================================
 * TEST 40 — 🏭 แปลนคลังพาเลท (WPLAN)
 *   หนึ่งช่องพาเลท = หนึ่งคีย์ (รหัส 13-B4-3) · ช่องที่ล้างแล้วเก็บเป็น tombstone
 *   สิ่งที่ต้องพิสูจน์ (ใบโจทย์ของเจ้าของ 2 ม.ค. 70 ข้อ 10–11):
 *     · ทีมคลังสองคนแก้คนละช่องพร้อมกัน ต้องอยู่ครบทั้งคู่ ไม่ใช่คนหลังทับคนแรก
 *     · แท็บที่เปิดค้างไว้ "ก่อนมีหมวดนี้" (ไม่มี WPLAN ในก้อน) ต้องลบแปลนทั้งคลังไม่ได้
 *     · ช่องที่ล้างแล้วต้องยังว่าง และของที่เอาไปวางใหม่ทีหลังต้องชนะ tombstone
 *     · ⚠️ ด่านจริงของเรื่องนี้คือ "WPLAN ต้องอยู่ในลิสต์ return ของ mergeState"
 *       ถ้าหลุดไปบรรทัดเดียว ผู้จัดการกดบันทึกครั้งเดียวแปลนหายทั้งคลัง
 * ==========================================================================*/
console.log("TEST 40 — 🏭 แปลนคลังพาเลท (WPLAN)");
{
  /* 🧯 อ่าน WPLAN แบบไม่ทำให้ทั้งชุดตาย — ด่านใหญ่สุดของหมวดนี้คือ "WPLAN หลุดจากลิสต์ return"
     พอหลุดจริง out.WPLAN เป็น undefined แล้ว .pallets ทำให้ทั้งไฟล์ crash ⇒ ไม่มีสรุปผลออกมาเลย
     (เจอเอง 2 ม.ค. 70 ตอนถอดด่าน) กฎบ้านนี้: ด่านที่ถูกถอดต้องรายงานว่าไม่ผ่าน ไม่ใช่ฆ่าทั้งชุด */
  const W = (o) => (o && o.WPLAN) || {};
  const P = (o) => W(o).pallets || {};
  const D = (o) => W(o).del || {};
  const base = () => ({
    DATA: { lines: {}, daily: {}, monthly: {} },
    WPLAN: {
      pallets: {
        "13-A4-3": { brand: "OMO", pcode: "TST-01", size: "3000G", cases: 40, at: 100, up: 100 },
        "13-B4-4": { brand: "Breeze", pcode: "TST-02", size: "800ML", cases: 25, at: 100, up: 100 },
        "12-D6-3": { brand: "Dove", pcode: "TST-03", size: "100G", cases: null, at: 100, up: 100 },
      },
      del: {}, brands: { OMO: { bg: "#D1021C", fg: "#FFFFFF", at: 100, up: 100 } },
      moves: [], cfg: { w: 14, d: 18.67, up: 100 }, up: 100,
    },
  });

  /* ① สองคนแก้คนละช่องพร้อมกัน — ต้องอยู่ครบทั้งคู่ */
  {
    const srv = base(); srv.WPLAN.pallets["13-A4-3"] = { brand: "Comfort", cases: 12, at: 100, up: 200 };
    const c = base();   c.WPLAN.pallets["13-B4-4"] = { brand: "Clear", cases: 33, at: 100, up: 210 };
    const out = mergeState(srv, c);
    check("① คนละช่องกัน อยู่ครบทั้งคู่ ไม่ทับกัน",
      (P(out)["13-A4-3"] || {}).brand === "Comfort" &&
      (P(out)["13-B4-4"] || {}).brand === "Clear",
      JSON.stringify([P(out)["13-A4-3"], P(out)["13-B4-4"]]));
    check("① ช่องที่ไม่มีใครแตะยังอยู่ครบ", (P(out)["12-D6-3"] || {}).brand === "Dove");
    /* 🔑 รหัสสินค้า (pcode) เพิ่มมาทีหลัง — ของเก่าที่ไม่มีช่องนี้ต้องไม่ทำให้ของใหม่หาย
       และของที่มีรหัสแล้วต้องไม่ถูกก้อนเก่าที่ไม่มีรหัสทับจนรหัสหลุด */
    check("① รหัสสินค้าของช่องที่ไม่มีใครแตะยังอยู่ครบ", (P(out)["12-D6-3"] || {}).pcode === "TST-03",
      JSON.stringify(P(out)["12-D6-3"]));
    const srv2 = base(), c2 = base();
    c2.WPLAN.pallets["13-A4-3"] = { brand: "Clear", pcode: "TST-09", size: "900ML", cases: 8, at: 100, up: 300 };
    const out2 = mergeState(srv2, c2);
    check("① ก้อนที่ใหม่กว่าชนะแล้วรหัสสินค้าติดมาด้วย", (P(out2)["13-A4-3"] || {}).pcode === "TST-09",
      JSON.stringify(P(out2)["13-A4-3"]));
    check("① ของคนละโกดังไม่ปนกัน", Object.keys(P(out)).length === 3,
      Object.keys(P(out)).join(","));
  }

  /* ② แท็บเก่าที่ยังไม่รู้จักหมวดนี้ — ลบแปลนไม่ได้ (ด่าน "อยู่ในลิสต์ return") */
  {
    const out = mergeState(base(), { DATA: { lines: {}, daily: {}, monthly: {} } });
    check("② แท็บที่ไม่มี WPLAN เลย ลบแปลนทั้งคลังไม่ได้",
      !!out.WPLAN && Object.keys(P(out)).length === 3,
      JSON.stringify(Object.keys(P(out))));
    check("② แบรนด์ที่ทีมคลังสร้างไว้ก็ไม่หาย", !!(W(out).brands || {}).OMO);
    check("② ค่าตั้งค่าขนาดโกดังไม่หาย", (W(out).cfg || {}).d === 18.67, JSON.stringify(W(out).cfg));
  }

  /* ③ ฝั่งเซิร์ฟเวอร์ยังไม่มีหมวดนี้ (ครั้งแรกสุด) — ของใหม่ต้องเข้าไปได้ */
  {
    const out = mergeState({ DATA: { lines: {}, daily: {}, monthly: {} } }, base());
    check("③ ครั้งแรกสุด บันทึกแปลนเข้าไปได้", Object.keys(P(out)).length === 3);
  }

  /* ④ ล้างช่อง = tombstone และต้องยังว่างหลังรวมก้อน */
  {
    const srv = base();
    const c = base(); delete c.WPLAN.pallets["13-A4-3"]; c.WPLAN.del["13-A4-3"] = 300;
    const out = mergeState(srv, c);
    check("④ ช่องที่ล้างแล้วยังว่างอยู่ ไม่เด้งกลับ",
      !P(out)["13-A4-3"] && D(out)["13-A4-3"] === 300,
      JSON.stringify([P(out)["13-A4-3"], D(out)]));
    check("④ ช่องอื่นไม่โดนลบตามไปด้วย", Object.keys(P(out)).length === 2);
  }

  /* ⑤ ล้างแล้วเอาของไปวางใหม่ทีหลัง — ของใหม่ต้องชนะ tombstone */
  {
    const srv = base(); srv.WPLAN.del["13-A4-3"] = 300; delete srv.WPLAN.pallets["13-A4-3"];
    const c = base();   c.WPLAN.pallets["13-A4-3"] = { brand: "Vaseline", cases: 7, at: 400, up: 400 };
    const out = mergeState(srv, c);
    check("⑤ วางของใหม่หลังล้าง ของใหม่ชนะ tombstone",
      (P(out)["13-A4-3"] || {}).brand === "Vaseline" && !D(out)["13-A4-3"],
      JSON.stringify([P(out)["13-A4-3"], D(out)]));
  }

  /* ⑥ ล้างทีหลังของที่วางไว้ก่อน — tombstone ต้องชนะ */
  {
    const srv = base();
    const c = base(); delete c.WPLAN.pallets["13-B4-4"]; c.WPLAN.del["13-B4-4"] = 500;
    const out = mergeState(srv, c);
    check("⑥ ล้างทีหลัง tombstone ชนะ", !P(out)["13-B4-4"] && D(out)["13-B4-4"] === 500);
  }

  /* ⑦ "ยังไม่ได้นับ" (cases:null) ต้องรอดข้ามการรวมก้อน ไม่กลายเป็น 0 */
  {
    const out = mergeState(base(), base());
    check("⑦ cases:null รอดมาเป็น null ไม่ใช่ 0",
      (P(out)["12-D6-3"] || {}).cases === null,
      JSON.stringify(P(out)["12-D6-3"]));
  }

  /* ⑧ ประวัติการย้าย — ต่อท้าย ไม่ทับ และไม่ซ้ำ */
  {
    const srv = base(); srv.WPLAN.moves = [{ f: "13-A4-3", t: "13-C2-3", at: 100 }];
    const c = base();   c.WPLAN.moves = [{ f: "13-A4-3", t: "13-C2-3", at: 100 },
                                         { f: "13-B4-4", t: "13-D1-4", at: 200 }];
    const out = mergeState(srv, c);
    check("⑧ ประวัติการย้ายรวมกันได้ ไม่ทับของเดิม", (W(out).moves || []).length === 2,
      JSON.stringify(W(out).moves));
    check("⑧ รายการเดิมไม่ถูกนับซ้ำ",
      (W(out).moves || []).filter((m) => m.at === 100).length === 1);
  }

  /* ⑨ ไม่มีทั้งสองฝั่ง → ต้องได้รูปว่าง ไม่ใช่ undefined (หน้าเว็บจะได้ไม่พัง) */
  {
    const out = mergeState({ DATA: { lines: {}, daily: {}, monthly: {} } },
      { DATA: { lines: {}, daily: {}, monthly: {} } });
    check("⑨ ไม่มีทั้งสองฝั่ง → ได้รูปว่าง ไม่ใช่ undefined",
      !!out.WPLAN && !!W(out).pallets && !!W(out).del && Array.isArray(W(out).moves),
      JSON.stringify(out.WPLAN));
  }
}

console.log("\n" + (fail === 0 ? "ALL PASS (" + pass + " checks) — ข้อมูลเก่าไม่หาย" : fail + " FAILED of " + (pass + fail)));
process.exit(fail === 0 ? 0 : 1);
