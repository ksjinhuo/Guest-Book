import { Router } from "express";
import { db } from "@workspace/db";
import { forumFeedbackTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { verifyAdminToken } from "../lib/adminAuth";

const router = Router();

router.post("/forum/feedback", async (req, res) => {
  const { name, content } = req.body ?? {};
  if (!name?.trim() || !content?.trim()) { res.status(400).json({ error: "请填写姓名和内容" }); return; }
  try {
    const [fb] = await db.insert(forumFeedbackTable).values({ name: name.trim(), content: content.trim() }).returning();
    res.status(201).json({ id: fb.id, name: fb.name, content: fb.content, createdAt: fb.createdAt.toISOString() });
  } catch { res.status(500).json({ error: "提交失败" }); }
});

router.get("/forum/feedback", async (req, res) => {
  if (!verifyAdminToken(req)) { res.status(401).json({ error: "管理员权限不足" }); return; }
  try {
    const rows = await db.select().from(forumFeedbackTable).orderBy(desc(forumFeedbackTable.createdAt));
    res.json(rows.map(r => ({ id: r.id, name: r.name, content: r.content, createdAt: r.createdAt.toISOString() })));
  } catch { res.status(500).json({ error: "获取失败" }); }
});

export default router;
