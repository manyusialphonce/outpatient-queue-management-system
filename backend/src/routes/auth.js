import { Router } from "express";
import rateLimit from "express-rate-limit";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const loginLimit = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false });
const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(1).max(256)
});

router.post("/login", loginLimit, async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.active || !(await argon2.verify(user.passwordHash, password))) {
      return res.status(401).json({ error: "INVALID_CREDENTIALS" });
    }
    await new Promise((resolve, reject) => req.session.regenerate(error => error ? reject(error) : resolve()));
    req.session.user = { id: user.id, email: user.email, fullName: user.fullName, role: user.role, active: user.active, departmentId: user.departmentId };
    await new Promise((resolve, reject) => req.session.save(error => error ? reject(error) : resolve()));
    res.json({ data: { id: user.id, email: user.email, fullName: user.fullName, role: user.role, departmentId: user.departmentId } });
  } catch (error) { next(error); }
});

router.get("/me", requireAuth, (req, res) => res.json({ data: req.session.user }));

router.post("/logout", requireAuth, async (req, res, next) => {
  try {
    await new Promise((resolve, reject) => req.session.destroy(error => error ? reject(error) : resolve()));
    res.clearCookie(process.env.SESSION_COOKIE_NAME || "oqms.sid", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    res.status(204).end();
  } catch (error) { next(error); }
});
export default router;
