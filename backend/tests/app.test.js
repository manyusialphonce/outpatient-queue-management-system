import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../src/app.js";

test("health endpoint verifies PostgreSQL connectivity",async()=>{
 const response=await request(app).get("/api/v1/health");
 assert.equal(response.status,200);
 assert.equal(response.body.status,"ok");
 assert.equal(response.body.database,"connected");
});

test("protected patient API rejects unauthenticated access",async()=>{
 const response=await request(app).get("/api/v1/patients?q=patient");
 assert.equal(response.status,401);
 assert.equal(response.body.error,"AUTHENTICATION_REQUIRED");
});

test("cross-origin state-changing requests are rejected",async()=>{
 const response=await request(app).post("/api/v1/auth/login").set("Origin","https://untrusted.example").send({email:"test@example.com",password:"not-a-real-password"});
 assert.equal(response.status,403);
 assert.equal(response.body.error,"CROSS_SITE_REQUEST_BLOCKED");
});
