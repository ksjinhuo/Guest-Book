import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";

export async function runMigrations(): Promise<void> {
  try {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS forum_users (
        id SERIAL PRIMARY KEY, phone TEXT NOT NULL UNIQUE, real_name TEXT NOT NULL,
        nickname TEXT NOT NULL, password_hash TEXT NOT NULL, avatar TEXT,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);
    await db.execute(sql`ALTER TABLE forum_users ADD COLUMN IF NOT EXISTS avatar TEXT;`);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS forum_messages (
        id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL, nickname TEXT NOT NULL,
        real_name TEXT NOT NULL, content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);
    await db.execute(sql`ALTER TABLE forum_messages ADD COLUMN IF NOT EXISTS location TEXT;`);
    await db.execute(sql`ALTER TABLE forum_messages ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'text';`);
    await db.execute(sql`ALTER TABLE forum_messages ADD COLUMN IF NOT EXISTS audio_path TEXT;`);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS gallery_requests (
        id SERIAL PRIMARY KEY, type TEXT NOT NULL, object_path TEXT NOT NULL,
        file_name TEXT, requester_name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS forum_feedback (
        id SERIAL PRIMARY KEY, name TEXT NOT NULL, content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    logger.info("Database migrations complete");
  } catch (err) {
    logger.error({ err }, "Migration failed");
    throw err;
  }
}
