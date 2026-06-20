import { Router } from "express";
import { db } from "@workspace/db";
import { galleryItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/gallery/items", async (req, res) => {
  try {
    const type = req.query.type as string | undefined;
    let items;
    if (type) {
      items = await db.select().from(galleryItemsTable).where(eq(galleryItemsTable.type, type)).orderBy(galleryItemsTable.createdAt);
    } else {
      items = await db.select().from(galleryItemsTable).orderBy(galleryItemsTable.createdAt);
    }
    res.json(items.map(i => ({
      id: i.id,
      type: i.type,
      objectPath: i.objectPath,
      fileName: i.fileName ?? null,
      createdAt: i.createdAt.toISOString(),
    })));
  } catch (err) {
    res.status(500).json({ error: "Failed to list gallery items" });
  }
});

router.post("/gallery/items", async (req, res) => {
  const { type, objectPath, fileName } = req.body;
  if (!type || !objectPath) {
    res.status(400).json({ error: "type and objectPath are required" });
    return;
  }
  try {
    const [item] = await db.insert(galleryItemsTable).values({ type, objectPath, fileName: fileName ?? null }).returning();
    res.status(201).json({
      id: item.id,
      type: item.type,
      objectPath: item.objectPath,
      fileName: item.fileName ?? null,
      createdAt: item.createdAt.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to create gallery item" });
  }
});

export default router;
