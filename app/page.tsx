import { redirect } from "next/navigation";
import { owner, localPreview } from "@/lib/auth";
import { getProgress, getVideos } from "@/lib/data";
import { Shell } from "@/components/shell";
import Library from "@/components/library";
export const dynamic = "force-dynamic";
export default async function Home() {
  if (!await owner()) redirect("/sign-in");
  const videos = await getVideos();
  const entries = await Promise.all(videos.map(async video => ({ video, progress: await getProgress(video.id) })));
  return <Shell local={localPreview()}><Library entries={entries}/></Shell>;
}
