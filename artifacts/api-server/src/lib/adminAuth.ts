import jwt from "jsonwebtoken";
import type { Request } from "express";

export const JWT_SECRET = process.env.FORUM_JWT_SECRET ?? "dev-forum-secret";
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "yanwei888";

export interface UserPayload {
  userId: number;
  nickname: string;
  realName: string;
}

export function verifyUserToken(req: Request): UserPayload | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) return null;
  try {
    return jwt.verify(auth.slice(7), JWT_SECRET) as UserPayload;
  } catch {
    return null;
  }
}

export function verifyAdminToken(req: Request): boolean {
  const token = req.headers["x-admin-token"] as string | undefined;
  if (!token) return false;
  try {
    const p = jwt.verify(token, JWT_SECRET) as { isAdmin?: boolean };
    return p.isAdmin === true;
  } catch {
    return false;
  }
}
