import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { db } from "@workspace/db";
import { forumUsersTable, forumMessagesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { RegisterForumUserBody, LoginForumUserBody, CreateForumMessageBody } from "@workspace/api-zod";
import { JWT_SECRET, verifyUserToken, verifyAdminToken } from "../lib/adminAuth";

const router = Router();

interface OnlineEntry { nickname: string; realName: string; lastSeen: number; lat?: number; lng?: number; }
const onlineUsers = new Map<number, OnlineEntry>();
setInterval(() => {
  const cutoff = Date.now() - 35_000;
  for (const [id, u] of onlineUsers) { if (u.lastSeen < cutoff) onlineUsers.delete(id); }
}, 10_000);

// ── Forum cleanup scheduler (every 5 days) ──────────────────────────────
const CLEANUP_STATE_PATH = path.join(process.cwd(), "data", "cleanup-state.json");
const CYCLE_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

interface CleanupState { lastCleanupAt: number; nextCleanupAt: number; }

function loadCleanupState(): CleanupState {
  try {
    if (fs.existsSync(CLEANUP_STATE_PATH)) {
      return JSON.parse(fs.readFileSync(CLEANUP_STATE_PATH, "utf-8"));
    }
  } catch {}
  const now = Date.now();
  const state: CleanupState = { lastCleanupAt: now, nextCleanupAt: now + CYCLE_MS };
  saveCleanupState(state);
  return state;
}

function saveCleanupState(state: CleanupState) {
  try {
    fs.mkdirSync(path.dirname(CLEANUP_STATE_PATH), { recursive: true });
    fs.writeFileSync(CLEANUP_STATE_PATH, JSON.stringify(state, null, 2));
  } catch {}
}

let cleanupState = loadCleanupState();

async function runCleanupIfDue() {
  if (Date.now() < cleanupState.nextCleanupAt) return;
  try {
    await db.delete(forumMessagesTable);
    const now = Date.now();
    cleanupState = { lastCleanupAt: now, nextCleanupAt: now + CYCLE_MS };
    saveCleanupState(cleanupState);
    console.log("[forum] Auto-cleanup done, next at", new Date(cleanupState.nextCleanupAt).toISOString());
  } catch (e) { console.error("[forum] Cleanup failed:", e); }
}

runCleanupIfDue();
setInterval(runCleanupIfDue, 60 * 60 * 1000);

// ── POST /forum/register ──────────────────────────────────────────────────
router.post("/forum/register", async (req: Request, res: Response) => {
  const parsed = RegisterForumUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "请填写完整信息" }); return; }
  const { phone, realName, nickname, password } = parsed.data;
  const avatar = typeof req.body.avatar === "string" ? req.body.avatar : null;
  try {
    const existing = await db.select().from(forumUsersTable).where(eq(forumUsersTable.phone, phone)).limit(1);
    if (existing.length > 0) { res.status(409).json({ error: "该手机号已注册" }); return; }
    const passwordHash = await bcrypt.hash(password, 10);
    const [user] = await db.insert(forumUsersTable).values({ phone, realName, nickname, passwordHash, avatar }).returning();
    res.status(201).json({ id: user.id, phone: user.phone, realName: user.realName, nickname: user.nickname, avatar: user.avatar, createdAt: user.createdAt.toISOString() });
  } catch (err) { req.log.error({ err }, "register error"); res.status(500).json({ error: "注册失败" }); }
});

// ── POST /forum/login ──────────────────────────────────────────────────────
router.post("/forum/login", async (req: Request, res: Response) => {
  const parsed = LoginForumUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "请填写手机号和密码" }); return; }
  const { phone, password } = parsed.data;
  try {
    const [user] = await db.select().from(forumUsersTable).where(eq(forumUsersTable.phone, phone)).limit(1);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) { res.status(401).json({ error: "手机号或密码错误" }); return; }
    const token = jwt.sign({ userId: user.id, nickname: user.nickname, realName: user.realName }, JWT_SECRET, { expiresIn: "30d" });
    onlineUsers.set(user.id, { nickname: user.nickname, realName: user.realName, lastSeen: Date.now() });
    res.json({ token, user: { id: user.id, phone: user.phone, realName: user.realName, nickname: user.nickname, avatar: user.avatar, createdAt: user.createdAt.toISOString() } });
  } catch (err) { req.log.error({ err }, "login error"); res.status(500).json({ error: "登录失败" }); }
});

// ── PATCH /forum/users/avatar ─────────────────────────────────────────────
router.patch("/forum/users/avatar", async (req: Request, res: Response) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  const { avatar } = req.body ?? {};
  if (!avatar || typeof avatar !== "string") { res.status(400).json({ error: "缺少avatar" }); return; }
  try {
    await db.update(forumUsersTable).set({ avatar }).where(eq(forumUsersTable.id, payload.userId));
    res.json({ status: "ok", avatar });
  } catch { res.status(500).json({ error: "更新头像失败" }); }
});

// ── GET /forum/messages ───────────────────────────────────────────────────
router.get("/forum/messages", async (req: Request, res: Response) => {
  try {
    const rows = await db.select({
      id: forumMessagesTable.id, userId: forumMessagesTable.userId,
      nickname: forumMessagesTable.nickname, realName: forumMessagesTable.realName,
      content: forumMessagesTable.content, type: forumMessagesTable.type,
      audioPath: forumMessagesTable.audioPath, location: forumMessagesTable.location,
      createdAt: forumMessagesTable.createdAt, avatar: forumUsersTable.avatar,
    }).from(forumMessagesTable)
      .leftJoin(forumUsersTable, eq(forumUsersTable.id, forumMessagesTable.userId))
      .orderBy(desc(forumMessagesTable.createdAt)).limit(200);
    res.json(rows.reverse().map(m => ({ id: m.id, userId: m.userId, nickname: m.nickname, realName: m.realName, content: m.content, type: m.type ?? 'text', audioPath: m.audioPath ?? null, location: m.location ?? null, createdAt: m.createdAt.toISOString(), avatar: m.avatar ?? null })));
  } catch (err) { req.log.error({ err }, "listMessages error"); res.status(500).json({ error: "获取消息失败" }); }
});

// ── POST /forum/messages ──────────────────────────────────────────────────
router.post("/forum/messages", async (req: Request, res: Response) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  const parsed = CreateForumMessageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "消息内容不能为空" }); return; }
  const location = typeof req.body.location === "string" ? req.body.location : null;
  const type = req.body.type === "voice" ? "voice" : "text";
  const audioPath = type === "voice" && typeof req.body.audioPath === "string" ? req.body.audioPath : null;
  const content = parsed.data.content.trim();
  if (!content && type !== "voice") { res.status(400).json({ error: "消息内容不能为空" }); return; }
  try {
    const [msg] = await db.insert(forumMessagesTable).values({ userId: payload.userId, nickname: payload.nickname, realName: payload.realName, content: content || '[语音消息]', type, audioPath, location }).returning();
    onlineUsers.set(payload.userId, { nickname: payload.nickname, realName: payload.realName, lastSeen: Date.now() });
    const [user] = await db.select({ avatar: forumUsersTable.avatar }).from(forumUsersTable).where(eq(forumUsersTable.id, payload.userId)).limit(1);
    res.status(201).json({ id: msg.id, userId: msg.userId, nickname: msg.nickname, realName: msg.realName, content: msg.content, type: msg.type, audioPath: msg.audioPath ?? null, location: msg.location ?? null, createdAt: msg.createdAt.toISOString(), avatar: user?.avatar ?? null });
  } catch (err) { req.log.error({ err }, "createMessage error"); res.status(500).json({ error: "发送失败" }); }
});

// ── DELETE /forum/messages/:id (admin) ───────────────────────────────────
router.delete("/forum/messages/:id", async (req: Request, res: Response) => {
  if (!verifyAdminToken(req)) { res.status(401).json({ error: "管理员权限不足" }); return; }
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try { await db.delete(forumMessagesTable).where(eq(forumMessagesTable.id, id)); res.json({ status: "ok" }); }
  catch (err) { req.log.error({ err }, "deleteMessage error"); res.status(500).json({ error: "删除失败" }); }
});

// ── GET /forum/online ─────────────────────────────────────────────────────
router.get("/forum/online", (_req: Request, res: Response) => {
  const users = Array.from(onlineUsers.entries()).map(([id, u]) => ({ id, nickname: u.nickname, realName: u.realName, lat: u.lat ?? null, lng: u.lng ?? null }));
  res.json({ count: users.length, users });
});

// ── POST /forum/heartbeat ─────────────────────────────────────────────────
router.post("/forum/heartbeat", (req: Request, res: Response) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  const lat = typeof req.body?.lat === "number" ? req.body.lat : undefined;
  const lng = typeof req.body?.lng === "number" ? req.body.lng : undefined;
  onlineUsers.set(payload.userId, { nickname: payload.nickname, realName: payload.realName, lastSeen: Date.now(), lat, lng });
  res.json({ status: "ok" });
});

// ── GET /forum/cleanup-status ─────────────────────────────────────────────
router.get("/forum/cleanup-status", (_req: Request, res: Response) => {
  const msLeft = Math.max(0, cleanupState.nextCleanupAt - Date.now());
  const daysLeft = msLeft / (24 * 60 * 60 * 1000);
  res.json({
    nextCleanupAt: new Date(cleanupState.nextCleanupAt).toISOString(),
    daysUntilCleanup: Math.ceil(daysLeft),
    willCleanTomorrow: daysLeft > 0 && daysLeft <= 1,
  });
});

export default router;
