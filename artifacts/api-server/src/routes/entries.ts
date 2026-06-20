import { Router } from "express";
import { db } from "@workspace/db";
import { roomsTable, entriesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ListEntriesParams, CreateEntryParams, CreateEntryBody } from "@workspace/api-zod";

const router = Router();

router.get("/rooms/:code/entries", async (req, res) => {
  const parsed = ListEntriesParams.safeParse(req.params);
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
    const entries = await db
      .select()
      .from(entriesTable)
      .where(eq(entriesTable.roomCode, code))
      .orderBy(entriesTable.createdAt);
    res.json(
      entries.map((e) => ({
        id: e.id,
        roomCode: e.roomCode,
        blessingImage: e.blessingImage,
        signatureImage: e.signatureImage,
        createdAt: e.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    res.status(500).json({ error: "Failed to list entries" });
  }
});

router.post("/rooms/:code/entries", async (req, res) => {
  const paramsParsed = CreateEntryParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const bodyParsed = CreateEntryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { code } = paramsParsed.data;
  const { blessingImage, signatureImage } = bodyParsed.data;
  try {
    const [room] = await db.select().from(roomsTable).where(eq(roomsTable.code, code)).limit(1);
    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }
    const [entry] = await db
      .insert(entriesTable)
      .values({ roomCode: code, blessingImage, signatureImage })
      .returning();
    res.status(201).json({
      id: entry.id,
      roomCode: entry.roomCode,
      blessingImage: entry.blessingImage,
      signatureImage: entry.signatureImage,
      createdAt: entry.createdAt.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create entry" });
  }
});

export default router;
