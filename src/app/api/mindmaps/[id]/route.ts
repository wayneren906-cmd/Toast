import { NextRequest, NextResponse } from "next/server";
import { getMindMapById } from "@/lib/db";

export const runtime = "edge";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const map = await getMindMapById(id);

    if (!map) {
      return NextResponse.json({ error: "导图不存在" }, { status: 404 });
    }

    return NextResponse.json(map.data);
  } catch {
    return NextResponse.json({ error: "加载失败" }, { status: 500 });
  }
}
