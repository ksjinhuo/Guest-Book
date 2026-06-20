import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { forumUsersTable, forumMessagesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  RegisterForumUserBody,
  LoginForumUserBody,
  CreateForumMessageBody,
} from "@workspace/api-zod";

const router = Router();
const JWT_SECRET = process.env.FORUM_JWT_SECRET ?? "dev-forum-secret";

interface TokenPayload {
  userId: number;
  nickname: string;
  realName: string;
}

function verifyToken(req: Request): TokenPayload | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    return jwt.verify(auth.slice(7), JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

const onlineUsers = new Map<number, { nickname: string; realName: string; lastSeen: number }>();
setInterval(() => {
  const cutoff = Date.now() - 35_000;
  for (const [id, u] of onlineUsers) {
    if (u.lastSeen < cutoff) onlineUsers.delete(id);
  }
}, 10_000);

// POST /forum/register
router.post("/forum/register", async (req: Request, res: Response) => {
  const parsed = RegisterForumUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "请填写完整信息" });
    return;
  }
  const { phone, realName, nickname, password } = parsed.data;
  try {
    const existing = await db
      .select()
      .from(forumUsersTable)
      .where(eq(forumUsersTable.phone, phone))
      .limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: "该手机号已注册" });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db
      .insert(forumUsersTable)
      .values({ phone, realName, nickname, passwordHash })
      .returning();
    res.status(201).json({
      id: user.id,
      phone: user.phone,
      realName: user.realName,
      nickname: user.nickname,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "register error");
    res.status(500).json({ error: "注册失败，请重试" });
  }
});

// POST /forum/login
router.post("/forum/login", async (req: Request, res: Response) => {
  const parsed = LoginForumUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "请填写手机号和密码" });
    return;
  }
  const { phone, password } = parsed.data;
  try {
    const [user] = await db
      .select()
      .from(forumUsersTable)
      .where(eq(forumUsersTable.phone, phone))
      .limit(1);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: "手机号或密码错误" });
      return;
    }
    const payload: TokenPayload = { userId: user.id, nickname: user.nickname, realName: user.realName };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
    onlineUsers.set(user.id, { nickname: user.nickname, realName: user.realName, lastSeen: Date.now() });
    res.json({
      token,
      user: { id: user.id, phone: user.phone, realName: user.realName, nickname: user.nickname, createdAt: user.createdAt.toISOString() },
    });
  } catch (err) {
    req.log.error({ err }, "login error");
    res.status(500).json({ error: "登录失败，请重试" });
  }
});

// GET /forum/messages
router.get("/forum/messages", async (req: Request, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(forumMessagesTable)
      .orderBy(desc(forumMessagesTable.createdAt))
      .limit(100);
    res.json(
      rows.reverse().map((m) => ({
        id: m.id,
        userId: m.userId,
        nickname: m.nickname,
        realName: m.realName,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "listMessages error");
    res.status(500).json({ error: "获取消息失败" });
  }
});

// POST /forum/messages
router.post("/forum/messages", async (req: Request, res: Response) => {
  const payload = verifyToken(req);
  if (!payload) {
    res.status(401).json({ error: "请先登录" });
    return;
  }
  const parsed = CreateForumMessageBody.safeParse(req.body);
  if (!parsed.success || !parsed.data.content.trim()) {
    res.status(400).json({ error: "消息内容不能为空" });
    return;
  }
  try {
    const [msg] = await db
      .insert(forumMessagesTable)
      .values({
        userId: payload.userId,
        nickname: payload.nickname,
        realName: payload.realName,
        content: parsed.data.content.trim(),
      })
      .returning();
    onlineUsers.set(payload.userId, { nickname: payload.nickname, realName: payload.realName, lastSeen: Date.now() });
    res.status(201).json({
      id: msg.id,
      userId: msg.userId,
      nickname: msg.nickname,
      realName: msg.realName,
      content: msg.content,
      createdAt: msg.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "createMessage error");
    res.status(500).json({ error: "发送失败" });
  }
});

// GET /forum/online
router.get("/forum/online", (_req: Request, res: Response) => {
  const users = Array.from(onlineUsers.values()).map((u) => ({
    nickname: u.nickname,
    realName: u.realName,
  }));
  res.json({ count: users.length, users });
});

// POST /forum/heartbeat
router.post("/forum/heartbeat", (req: Request, res: Response) => {
  const payload = verifyToken(req);
  if (!payload) {
    res.status(401).json({ error: "请先登录" });
    return;
  }
  onlineUsers.set(payload.userId, { nickname: payload.nickname, realName: payload.realName, lastSeen: Date.now() });
  res.json({ status: "ok" });
});

export default router;
