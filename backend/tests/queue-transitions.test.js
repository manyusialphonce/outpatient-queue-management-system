import test from "node:test";
import assert from "node:assert/strict";
import { assertTransition, priorityFromTriage, transitions } from "../src/services/queue-policy.js";

test("waiting tickets can be called",()=>assert.doesNotThrow(()=>assertTransition("WAITING","CALLED")));
test("completed and transferred tickets are terminal",()=>{
 assert.deepEqual(transitions.COMPLETED,[]);
 assert.deepEqual(transitions.TRANSFERRED,[]);
});
test("waiting tickets cannot complete directly",()=>assert.throws(()=>assertTransition("WAITING","COMPLETED"),{message:"INVALID_QUEUE_TRANSITION"}));
test("only in-progress tickets can be transferred",()=>{
 assert.doesNotThrow(()=>assertTransition("IN_PROGRESS","TRANSFERRED"));
 assert.throws(()=>assertTransition("CALLED","TRANSFERRED"),{message:"INVALID_QUEUE_TRANSITION"});
});
test("no-show, skipped, cancelled and hold transitions require a reason",()=>{
 for(const status of ["NO_SHOW","SKIPPED","CANCELLED","ON_HOLD"])assert.throws(()=>assertTransition(status==="NO_SHOW"?"CALLED":"WAITING",status),{message:"TRANSITION_REASON_REQUIRED"});
 assert.doesNotThrow(()=>assertTransition("CALLED","NO_SHOW","Patient did not respond"));
});
test("triage priorities map to queue ordering without diagnosis",()=>{
 assert.equal(priorityFromTriage("ROUTINE"),0);
 assert.equal(priorityFromTriage("URGENT"),1);
 assert.equal(priorityFromTriage("VERY_URGENT"),2);
 assert.equal(priorityFromTriage("EMERGENCY"),3);
 assert.equal(priorityFromTriage("UNKNOWN"),0);
});
