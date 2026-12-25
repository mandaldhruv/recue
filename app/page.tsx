import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import { owner, localPreview } from "@/lib/auth";
import { getProgress, getVideos } from "@/lib/data";
import { Shell } from "@/components/shell";
import Library from "@/components/library";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: { searchParams: Promise<{ collection?: string }> }) {
  if (!await owner()) redirect("/sign-in");
  const videos = await getVideos();
  const { collection } = await searchParams;
  if (collection === "youtube" || collection === "exam") {
    const list = videos.filter(video => Boolean(video.url) === (collection === "youtube"));
    const entries = await Promise.all(list.map(async video => ({ video, progress: await getProgress(video.id) })));
    return <Shell local={localPreview()}><Library entries={entries} collection={collection}/></Shell>;
  }

  const videoCount = videos.filter(video => video.url).length;
  const examCount = videos.length - videoCount;
  return <Shell local={localPreview()}><main className="library-page">
    <div className="page-heading"><div><h1>My library</h1><p className="subtitle">Choose a collection to continue studying.</p></div></div>
    <div className="collection-grid">
      <Link href="/?collection=youtube" className="collection-card"><span className="collection-icon"><Play size={26}/></span><h2>YouTube Learning</h2><p>Video courses with topic-wise flashcards and quizzes.</p><span className="collection-link">{videoCount} {videoCount===1 ? "course" : "courses"}<ArrowRight size={19}/></span></Link>
      <Link href="/?collection=exam" className="collection-card"><span className="collection-icon"><BookOpen size={26}/></span><h2>TE AI &amp; DS · Sem VI Exam Prep</h2><p>SPPU · 2024 Pattern</p><span className="collection-link">{examCount} {examCount===1 ? "subject" : "subjects"}<ArrowRight size={19}/></span></Link>
    </div>
  </main></Shell>;
}
