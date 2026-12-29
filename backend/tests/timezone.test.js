import test from "node:test";
import assert from "node:assert/strict";
import { tanzaniaDayKey, tanzaniaDayRange } from "../src/utils/time.js";

test("Tanzania day key uses Africa/Dar_es_Salaam rather than server UTC date",()=>{
 assert.equal(tanzaniaDayKey(new Date("2026-12-28T21:30:00.000Z")),"2026-12-29");
 assert.equal(tanzaniaDayKey(new Date("2026-12-28T20:59:59.000Z")),"2026-12-28");
});
test("Tanzania day range starts at local midnight represented in UTC",()=>{
 const {start,end}=tanzaniaDayRange(new Date("2026-12-29T10:00:00.000Z"));
 assert.equal(start.toISOString(),"2026-12-28T21:00:00.000Z");
 assert.equal(end.toISOString(),"2026-12-29T21:00:00.000Z");
});
