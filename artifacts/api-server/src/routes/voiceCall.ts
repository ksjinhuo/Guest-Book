import { Router } from "express";
import { verifyUserToken } from "../lib/adminAuth";

interface VoiceParticipant {
  userId: number;
  nickname: string;
  avatar: string | null;
  joinedAt: number;
  lastHeartbeat: number;
}

interface VoiceSignal {
  id: string;
  from: number;
  fromNickname: string;
  to: number;
  type: string;
  data: string;
  createdAt: number;
}

const room = new Map<number, VoiceParticipant>();
const signalQueues = new Map<number, VoiceSignal[]>();

setInterval(() => {
  const now = Date.now();
  for (const [id, p] of room) {
    if (now - p.lastHeartbeat > 12_000) {
      room.delete(id);
      signalQueues.delete(id);
    }
  }
  for (const [userId, signals] of signalQueues) {
    if (!room.has(userId)) { signalQueues.delete(userId); continue; }
    const fresh = signals.filter(s => now - s.createdAt < 30_000);
    if (fresh.length !== signals.length) signalQueues.set(userId, fresh);
  }
}, 10_000);

const router = Router();

router.get("/forum/voice/room", (_req, res) => {
  res.json({ participants: Array.from(room.values()).map(p => ({ userId: p.userId, nickname: p.nickname, avatar: p.avatar, joinedAt: p.joinedAt })) });
});

router.post("/forum/voice/join", (req, res) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  const { avatar } = req.body ?? {};
  room.set(payload.userId, { userId: payload.userId, nickname: payload.nickname, avatar: avatar ?? null, joinedAt: Date.now(), lastHeartbeat: Date.now() });
  if (!signalQueues.has(payload.userId)) signalQueues.set(payload.userId, []);
  const others = Array.from(room.values()).filter(p => p.userId !== payload.userId).map(p => ({ userId: p.userId, nickname: p.nickname, avatar: p.avatar }));
  res.json({ participants: others });
});

router.post("/forum/voice/heartbeat", (req, res) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  const p = room.get(payload.userId);
  if (p) p.lastHeartbeat = Date.now();
  res.json({ status: "ok" });
});

router.delete("/forum/voice/join", (req, res) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  room.delete(payload.userId);
  signalQueues.delete(payload.userId);
  res.json({ status: "ok" });
});

router.post("/forum/voice/signal", (req, res) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  const { to, type, data } = req.body ?? {};
  if (!to || !type || !data) { res.status(400).json({ error: "缺少参数" }); return; }
  const toId = Number(to);
  const signal: VoiceSignal = {
    id: Math.random().toString(36).slice(2) + Date.now().toString(36),
    from: payload.userId, fromNickname: payload.nickname,
    to: toId, type, data, createdAt: Date.now()
  };
  if (!signalQueues.has(toId)) signalQueues.set(toId, []);
  signalQueues.get(toId)!.push(signal);
  res.json({ status: "ok" });
});

router.get("/forum/voice/signals", (req, res) => {
  const payload = verifyUserToken(req);
  if (!payload) { res.status(401).json({ error: "请先登录" }); return; }
  const signals = signalQueues.get(payload.userId) ?? [];
  signalQueues.set(payload.userId, []);
  res.json({ signals });
});

export default router;
