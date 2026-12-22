import { owner } from "@/lib/auth";
import { getVideos, getProgress } from "@/lib/data";
export async function GET() {
  if (!await owner()) return new Response("Unauthorized", { status: 401 });
  const videos = await getVideos();
  const progress = await Promise.all(videos.map(async v => ({ videoId: v.id, state: await getProgress(v.id) })));
  return new Response(JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), videos, progress }, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="recue-export.json"', "Cache-Control": "private, no-store" } });
}
