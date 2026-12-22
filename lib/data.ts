import "server-only";
import { owner, localPreview, supabase } from "./auth";
import { emptyProgress, progressSchema, type Progress } from "./progress";
import type { Video } from "./schema";
export async function getVideos(): Promise<Video[]> {
  if (!await owner()) return [];
  if (process.env.NODE_ENV !== "production" && localPreview()) {
    const {files,readJson}=await import("./local-store");
    return (await Promise.all((await files("published")).map(f => readJson<Video | null>("published/" + f, null)))).filter((v): v is Video => !!v);
  }
  const { data, error } = await (await supabase()).from("videos").select("published").not("published", "is", null);
  if (error) throw error;
  return data.map(row => row.published as Video);
}
export async function getProgress(videoId: string): Promise<Progress> {
  const user = await owner();
  if (!user) return emptyProgress();
  if (process.env.NODE_ENV !== "production" && localPreview()) {
    const {readJson}=await import("./local-store");
    return progressSchema.parse(await readJson("progress/" + videoId + ".json", {}));
  }
  const { data, error } = await (await supabase()).from("progress").select("state").eq("video_id", videoId).eq("owner_id", user.id).maybeSingle();
  if (error) throw error;
  return progressSchema.parse(data?.state || {});
}
export async function putProgress(videoId: string, progress: Progress) {
  const user = await owner();
  if (!user) throw new Error("Unauthorized");
  if (process.env.NODE_ENV !== "production" && localPreview()) {
    const {saveJson}=await import("./local-store");
    return saveJson("progress/" + videoId + ".json", progress);
  }
  const { error } = await (await supabase()).from("progress").upsert({ owner_id: user.id, video_id: videoId, state: progress, updated_at: new Date().toISOString() });
  if (error) throw error;
}
