import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const forumUsersTable = pgTable("forum_users", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull().unique(),
  realName: text("real_name").notNull(),
  nickname: text("nickname").notNull(),
  passwordHash: text("password_hash").notNull(),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertForumUserSchema = createInsertSchema(forumUsersTable).omit({ id: true, createdAt: true });
export type InsertForumUser = z.infer<typeof insertForumUserSchema>;
export type ForumUser = typeof forumUsersTable.$inferSelect;

export const forumMessagesTable = pgTable("forum_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  nickname: text("nickname").notNull(),
  realName: text("real_name").notNull(),
  content: text("content").notNull(),
  type: text("type").default("text").notNull(),
  audioPath: text("audio_path"),
  location: text("location"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const forumFeedbackTable = pgTable("forum_feedback", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertForumMessageSchema = createInsertSchema(forumMessagesTable).omit({ id: true, createdAt: true });
export type InsertForumMessage = z.infer<typeof insertForumMessageSchema>;
export type ForumMessage = typeof forumMessagesTable.$inferSelect;
