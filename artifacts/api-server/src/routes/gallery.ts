import { Router } from "express";
import { db } from "@workspace/db";
import { galleryItemsTable, galleryRequestsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { verifyAdminToken } from "../lib/adminAuth";

const router = Router();

function toGalleryItem(i: typeof galleryItemsTable.$inferSelect) {
  return { id: i.id, type: i.type, objectPath: i.objectPath, fileName: i.fileName ?? null, createdAt: i.createdAt.toISOString() };
}

function toRequest(r: typeof galleryRequestsTable.$inferSelect) {
  return { id: r.id, type: r.type, objectPath: r.objectPath, fileName: r.fileName ?? null, requesterName: r.requesterName, status: r.status, createdAt: r.createdAt.toISOString() };
}

// GET /gallery/items
router.get("/gallery/items", async (req, res) => {
  try {
    const type = req.query.type as string | undefined;
    const items = type
      ? await db.select().from(galleryItemsTable).where(eq(galleryItemsTable.type, type)).orderBy(galleryItemsTable.createdAt)
      : await db.select().from(galleryItemsTable).orderBy(galleryItemsTable.createdAt);
    res.json(items.map(toGalleryItem));
  } catch {
    res.status(500).json({ error: "Failed to list gallery items" });
  }
});

// POST /gallery/items (admin: approve)
router.post("/gallery/items", async (req, res) => {
  const { type, objectPath, fileName } = req.body;
  if (!type || !objectPath) { res.status(400).json({ error: "type and objectPath are required" }); return; }
  try {
    const [item] = await db.insert(galleryItemsTable).values({ type, objectPath, fileName: fileName ?? null }).returning();
    res.status(201).json(toGalleryItem(item));
  } catch {
    res.status(500).json({ error: "Failed to create gallery item" });
  }
});

// DELETE /gallery/items/:id (admin)
router.delete("/gallery/items/:id", async (req, res) => {
  if (!verifyAdminToken(req)) { res.status(401).json({ error: "管理员权限不足" }); return; }
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  try {
    await db.delete(galleryItemsTable).where(eq(galleryItemsTable.id, id));
    res.json({ status: "ok" });
  } catch {
    res.status(500).json({ error: "删除失败" });
  }
});

// GET /gallery/requests (admin)
router.get("/gallery/requests", async (req, res) => {
  if (!verifyAdminToken(req)) { res.status(401).json({ error: "管理员权限不足" }); return; }
  try {
    const requests = await db.select().from(galleryRequestsTable).orderBy(galleryRequestsTable.createdAt);
    res.json(requests.map(toRequest));
  } catch {
    res.status(500).json({ error: "获取申请列表失败" });
  }
});

// POST /gallery/requests
router.post("/gallery/requests", async (req, res) => {
  const { type, objectPath, fileName, requesterName } = req.body ?? {};
  if (!type || !objectPath || !requesterName) {
    res.status(400).json({ error: "缺少必要参数" });
    return;
  }
  try {
    const [r] = await db.insert(galleryRequestsTable).values({ type, objectPath, fileName: fileName ?? null, requesterName }).returning();
    res.status(201).json(toRequest(r));
  } catch {
    res.status(500).json({ error: "提交申请失败" });
  }
});

// PATCH /gallery/requests/:id (admin: approve or reject)
router.patch("/gallery/requests/:id", async (req, res) => {
  if (!verifyAdminToken(req)) { res.status(401).json({ error: "管理员权限不足" }); return; }
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { action } = req.body ?? {};
  if (action !== "approve" && action !== "reject") {
    res.status(400).json({ error: "action must be approve or reject" });
    return;
  }
  try {
    const [r] = await db.select().from(galleryRequestsTable).where(eq(galleryRequestsTable.id, id)).limit(1);
    if (!r) { res.status(404).json({ error: "申请不存在" }); return; }

    if (action === "approve") {
      await db.insert(galleryItemsTable).values({ type: r.type, objectPath: r.objectPath, fileName: r.fileName });
    }
    const [updated] = await db.update(galleryRequestsTable).set({ status: action === "approve" ? "approved" : "rejected" }).where(eq(galleryRequestsTable.id, id)).returning();
    res.json(toRequest(updated));
  } catch {
    res.status(500).json({ error: "操作失败" });
  }
});

export default router;
