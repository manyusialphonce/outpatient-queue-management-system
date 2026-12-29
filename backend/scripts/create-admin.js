import "dotenv/config";
import argon2 from "argon2";
import { prisma } from "../src/db.js";
const email = process.env.BOOTSTRAP_EMAIL?.trim().toLowerCase();
const password = process.env.BOOTSTRAP_PASSWORD;
const fullName = process.env.BOOTSTRAP_NAME?.trim();
if (!email || !password || !fullName || password.length < 14) throw new Error("Set BOOTSTRAP_EMAIL, BOOTSTRAP_NAME and BOOTSTRAP_PASSWORD (at least 14 characters).");
try {
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  if (await prisma.user.findUnique({ where: { email } })) throw new Error("Account already exists; refusing to overwrite it.");
  const user = await prisma.user.create({ data: { email, fullName, passwordHash, role: "SUPER_ADMIN", active: true }, select: { id: true, email: true, fullName: true, role: true } });
  console.log("Initial administrator created:", user);
} finally { await prisma.$disconnect(); }
