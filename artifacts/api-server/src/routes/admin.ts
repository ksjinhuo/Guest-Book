import { Router } from "express";
import jwt from "jsonwebtoken";
import { JWT_SECRET, ADMIN_PASSWORD } from "../lib/adminAuth";

const router = Router();

router.post("/admin/verify", (req, res) => {
  const { password } = req.body ?? {};
  if (password !== ADMIN_PASSWORD) {
    res.status(401).json({ error: "密码错误" });
    return;
  }
  const token = jwt.sign({ isAdmin: true }, JWT_SECRET, { expiresIn: "8h" });
  res.json({ token });
});

export default router;
