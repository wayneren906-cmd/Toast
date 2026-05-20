import type { MindMap, User } from "@/types";

function getDB(): D1Database {
  const db = (process.env as unknown as { DB: D1Database }).DB;
  if (!db) throw new Error("D1 binding not found");
  return db;
}

function generateId(): string {
  return crypto.randomUUID();
}

export async function createUser(username: string, passwordHash: string): Promise<User> {
  const db = getDB();
  const id = generateId();
  await db
    .prepare("INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, datetime('now'))")
    .bind(id, username, passwordHash)
    .run();
  return { id, username, passwordHash, createdAt: new Date().toISOString() };
}

export async function getUserByUsername(username: string): Promise<User | null> {
  const db = getDB();
  const row = await db.prepare("SELECT * FROM users WHERE username = ?").bind(username).first<UserRow>();
  if (!row) return null;
  return { id: row.id, username: row.username, passwordHash: row.password_hash, createdAt: row.created_at };
}

export async function createMindMap(userId: string | null, title: string, data: string): Promise<MindMap> {
  const db = getDB();
  const id = generateId();
  await db
    .prepare("INSERT INTO mindmaps (id, user_id, title, data, created_at, updated_at) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))")
    .bind(id, userId, title, data)
    .run();
  return { id, userId, title, data: JSON.parse(data), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}

export async function getMindMapsByUser(userId: string): Promise<MindMap[]> {
  const db = getDB();
  const result = await db.prepare("SELECT * FROM mindmaps WHERE user_id = ? ORDER BY updated_at DESC").bind(userId).all<MindMapRow>();
  return result.results.map(row => ({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    data: JSON.parse(row.data),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function getMindMapById(id: string): Promise<MindMap | null> {
  const db = getDB();
  const row = await db.prepare("SELECT * FROM mindmaps WHERE id = ?").bind(id).first<MindMapRow>();
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    data: JSON.parse(row.data),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
}

interface MindMapRow {
  id: string;
  user_id: string | null;
  title: string;
  data: string;
  created_at: string;
  updated_at: string;
}
