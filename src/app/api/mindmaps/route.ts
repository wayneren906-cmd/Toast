import { NextRequest, NextResponse } from "next/server";
import { createMindMap, getMindMapsByUser } from "@/lib/db";
import { verifyToken } from "@/lib/auth";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const payload = await verifyToken(token);

    const maps = await getMindMapsByUser(payload.userId);
    return NextResponse.json(maps);
  } catch {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const payload = await verifyToken(token);

    const { title, root } = await request.json() as { title: string; root: unknown };
    const data = JSON.stringify({ title, root });

    const map = await createMindMap(payload.userId, title, data);
    return NextResponse.json(map, { status: 201 });
  } catch {
    return NextResponse.json({ error: "保存失败" }, { status: 500 });
  }
}
