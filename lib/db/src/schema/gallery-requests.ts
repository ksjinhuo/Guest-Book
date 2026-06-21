import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";

export const galleryRequestsTable = pgTable("gallery_requests", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  objectPath: text("object_path").notNull(),
  fileName: text("file_name"),
  requesterName: text("requester_name").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type GalleryRequest = typeof galleryRequestsTable.$inferSelect;
