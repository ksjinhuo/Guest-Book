import { Router } from "express";
import { db } from "@workspace/db";
import { roomsTable, entriesTable } from "@workspace/db";
import { eq, count, max } from "drizzle-orm";
import { GetRoomParams, GetRoomStatsParams } from "@workspace/api-zod";

const router = Router();

function generateCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

router.post("/rooms", async (req, res) => {
  try {
    let code: string;
    let attempts = 0;
    while (true) {
      code = generateCode();
      const existing = await db.select().from(roomsTable).where(eq(roomsTable.code, code)).limit(1);
      if (existing.length === 0) break;
      attempts++;
      if (attempts > 20) {
        res.status(500).json({ error: "Could not generate unique code" });
        return;
      }
    }
    const [room] = await db.insert(roomsTable).values({ code: code! }).returning();
    res.status(201).json({
      id: room.id,
      code: room.code,
      createdAt: room.createdAt.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create room" });
  }
});

router.get("/rooms/:code", async (req, res) => {
  const parsed = GetRoomParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const { code } = parsed.data;
  try {
    const [room] = await db.select().from(roomsTable).where(eq(roomsTable.code, code)).limit(1);
    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    res.json({
      id: room.id,
      code: room.code,
      createdAt: room.createdAt.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to get room" });
  }
});

router.get("/rooms/:code/stats", async (req, res) => {
  const parsed = GetRoomStatsParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const { code } = parsed.data;
  try {
    const [room] = await db.select().from(roomsTable).where(eq(roomsTable.code, code)).limit(1);
    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    const [stats] = await db
      .select({ totalEntries: count(), lastEntryAt: max(entriesTable.createdAt) })
      .from(entriesTable)
      .where(eq(entriesTable.roomCode, code));
    res.json({
      totalEntries: stats?.totalEntries ?? 0,
      lastEntryAt: stats?.lastEntryAt ? stats.lastEntryAt.toISOString() : null,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to get room stats" });
  }
});

export default router;
