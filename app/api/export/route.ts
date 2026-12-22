import { owner } from "@/lib/auth";
import { getVideos, getProgress } from "@/lib/data";
export async function GET() {
  if (!await owner()) return new Response("Unauthorized", { status: 401 });
  const videos = await getVideos();
  const progress = await Promise.all(videos.map(async v => ({ videoId: v.id, state: await getProgress(v.id) })));
  return Response.json({ version: 1, videos, progress }, { headers: { "Content-Disposition": 'attachment; filename="recue-export.json"', "Cache-Control": "no-store" } });
}
