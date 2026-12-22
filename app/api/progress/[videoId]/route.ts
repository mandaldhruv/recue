import { NextResponse } from "next/server";
import { owner } from "@/lib/auth";
import { getVideos, putProgress } from "@/lib/data";
import { progressSchema } from "@/lib/progress";
export async function PUT(request: Request, { params }: { params: Promise<{ videoId: string }> }) {
  if (!await owner()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { videoId } = await params;
  if (!(await getVideos()).some(v => v.id === videoId)) return NextResponse.json({ error: "Unknown video" }, { status: 404 });
  const result = progressSchema.safeParse(await request.json().catch(() => null));
  if (!result.success) return NextResponse.json({ error: "Invalid progress" }, { status: 400 });
  await putProgress(videoId, result.data);
  return NextResponse.json({ saved: true });
}
