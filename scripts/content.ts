import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { validatePackage, id, type Video } from "../lib/schema";
import { readJson, saveJson, files } from "../lib/local-store";

export function ensureCompatible(previous: Video | null, incoming: Video) {
  if (!previous) return;
  for (const old of previous.chapters) if (!incoming.chapters.some(c => c.id === old.id)) throw new Error("Missing existing chapter: " + old.id);
  for (const old of previous.topics) {
    const topic = incoming.topics.find(t => t.id === old.id);
    if (!topic) throw new Error("Missing existing topic: " + old.id);
    for (const card of old.flashcards) if (!topic.flashcards.some(c => c.id === card.id)) throw new Error("Missing existing card: " + card.id);
    for (const question of old.questions) {
      const updated = topic.questions.find(q => q.id === question.id);
      if (!updated) throw new Error("Missing existing question: " + question.id);
      const oldAnswer=question.options.find(o=>o.id===question.correctOptionId);
      const newAnswer=updated.options.find(o=>o.id===updated.correctOptionId);
      const changed=updated.correctOptionId!==question.correctOptionId||!isDeepStrictEqual(oldAnswer?.content,newAnswer?.content);
      if (updated.revision < question.revision || changed && updated.revision <= question.revision) throw new Error("Increment revision for changed correct answer: " + question.id);
    }
  }
}
function report(video: Video) {
  console.log(video.title, "—", video.coverage, "coverage");
  console.table(video.topics.map(t => ({ chapter: video.chapters.find(c=>c.id===t.chapterId)?.title||"", topic:t.title, flashcards:t.flashcards.length, questions:t.questions.length, coverage:t.coverage })));
  video.warnings.forEach(w=>console.log("Review warning:",w));
}
export async function runContent(args: string[]) {
  const [command, value, ...flags] = args;
  const remote = value === "--remote" || flags.includes("--remote");
  const admin = remote ? remoteImporter() : null;
  if (command === "export") {
    if (admin) { const {data,error}=await admin.from("videos").select("id,draft,published");if(error)throw error;console.log(JSON.stringify(data,null,2)); }
    else { const entries=await Promise.all((await files("drafts")).map(async f => ({draft:await readJson("drafts/"+f,null),published:await readJson("published/"+f,null)})));console.log(JSON.stringify(entries,null,2)); }
    return;
  }
  if (command === "publish") {
    const videoId=id.parse(value);
    if (!flags.includes("--approved")) throw new Error("Publish requires --approved after reviewing content.");
    if (admin) { const {data,error}=await admin.from("videos").select("draft").eq("id",videoId).single();if(error)throw error;const video=validatePackage(data.draft);report(video);const result=await admin.from("videos").update({published:video}).eq("id",videoId);if(result.error)throw result.error; }
    else { const video=validatePackage(await readJson("drafts/"+videoId+".json",null));report(video);await saveJson("published/"+videoId+".json",video); }
    console.log("Published",videoId);return;
  }
  if (!["validate","dry-run","import","verify"].includes(command)) throw new Error("Usage: content validate|dry-run|import|verify <package.json>, publish <id> --approved, export --local [--remote]");
  const video=validatePackage(JSON.parse(await readFile(value,"utf8")));
  if (command === "verify") {
    let published: unknown;
    if (admin) {
      const { data, error } = await admin.from("videos").select("published").eq("id", video.id).maybeSingle();
      if (error) throw error;
      published = data?.published;
    } else {
      published = await readJson("published/" + video.id + ".json", null);
    }
    if (!published) throw new Error("No published content for " + video.id);
    if (!isDeepStrictEqual(video, validatePackage(published))) {
      throw new Error("Published content differs from the expected package for " + video.id);
    }
    const cards = video.topics.reduce((total, topic) => total + topic.flashcards.length, 0);
    const questions = video.topics.reduce((total, topic) => total + topic.questions.length, 0);
    console.log(`Verified ${video.id} (${cards} flashcards, ${questions} quiz questions)`);
    return;
  }
  report(video);
  if(command==="validate")return;
  let previous: Video|null;
  if(admin){const {data,error}=await admin.from("videos").select("draft").eq("id",video.id).maybeSingle();if(error)throw error;previous=data?.draft||null;}
  else previous=await readJson("drafts/"+video.id+".json",null);
  ensureCompatible(previous,video);
  console.log(previous?"Update existing draft":"Create new draft",video.id);
  if(command==="dry-run")return;
  if(admin){const {error}=await admin.from("videos").upsert({id:video.id,draft:video,updated_at:new Date().toISOString()});if(error)throw error;}
  else await saveJson("drafts/"+video.id+".json",video);
  console.log("Draft saved. Review and explicitly publish when approved.");
}
function remoteImporter() {
  for (const file of [".env.local", ".env.import.local"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Remote import requires SUPABASE_URL and SUPABASE_SECRET_KEY in the private import environment.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
if (process.argv[1]?.endsWith("content.ts")) runContent(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
