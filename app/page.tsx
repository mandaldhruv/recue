import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Bookmark, GraduationCap, Play } from "lucide-react";
import { owner, localPreview } from "@/lib/auth";
import { getProgress, getVideos } from "@/lib/data";
import { Shell } from "@/components/shell";
import Library from "@/components/library";

const youtubeCourseOrder = [
  "python-full-course-sheryians",
  "numpy-full-course-sheryians",
  "pandas-full-course-sheryians",
  "data-visualization-sheryians",
  "statistics-for-data-science-sheryians",
  "machine-learning-part-1",
  "machine-learning-part-2",
  "machine-learning-part-3",
  "machine-learning-part-4",
  "machine-learning-part-5",
  "deep-learning-part-1",
  "deep-learning-part-2",
  "deep-learning-part-3",
  "deep-learning-part-4",
];
const youtubeCourseRank = new Map(youtubeCourseOrder.map((id, index) => [id, index]));

export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: { searchParams: Promise<{ collection?: string }> }) {
  if (!await owner()) redirect("/sign-in");
  const videos = await getVideos();
  const { collection } = await searchParams;
  if (collection === "youtube" || collection === "exam") {
    const list = videos.filter(video => Boolean(video.url) === (collection === "youtube"));
    if (collection === "youtube") {
      list.sort((a, b) =>
        (youtubeCourseRank.get(a.id) ?? youtubeCourseOrder.length) -
        (youtubeCourseRank.get(b.id) ?? youtubeCourseOrder.length)
      );
    }
    const entries = await Promise.all(list.map(async video => ({ video, progress: await getProgress(video.id) })));
    return <Shell local={localPreview()}><Library entries={entries} collection={collection}/></Shell>;
  }

  const videoCount = videos.filter(video => video.url).length;
  const examCount = videos.length - videoCount;
  return <Shell local={localPreview()} libraryHome>
    <main className="library-home">
      <div className="library-backdrop" aria-hidden="true" />
      <div className="library-overview">
        <header className="library-hero">
          <div className="library-hero-copy">
            <p className="library-kicker">Your Study Library</p>
            <h1>My library</h1>
            <p className="library-lead">Choose a collection to continue studying.</p>
          </div>
          <div className="library-glass-stack" aria-hidden="true"><i/><i/><i><Bookmark strokeWidth={1.8}/></i></div>
        </header>
        <section className="collection-grid" aria-label="Study collections">
          <Link href="/?collection=youtube" className="collection-card collection-card-video">
            <div className="collection-card-main">
              <div className="collection-art"><Image src="/library-art/video.webp" alt="" fill sizes="(max-width:580px) 112px, (max-width:1100px) 144px, 235px" unoptimized/></div>
              <div className="collection-copy"><h2>YouTube Learning</h2><p>Video courses with topic-wise flashcards and quizzes.</p></div>
            </div>
            <div className="collection-meta"><span><Play size={22} aria-hidden="true"/>{videoCount} {videoCount === 1 ? "course" : "courses"}</span><span className="collection-arrow"><ArrowRight size={22} aria-hidden="true"/></span></div>
          </Link>
          <Link href="/?collection=exam" className="collection-card collection-card-exam">
            <div className="collection-card-main">
              <div className="collection-art collection-art-university"><Image src="/library-art/exam.webp" alt="" fill sizes="(max-width:580px) 112px, (max-width:1100px) 144px, 235px" unoptimized/><span aria-hidden="true">SPPU</span></div>
              <div className="collection-copy"><h2>TE AI &amp; DS · Sem VI Exam Prep</h2><p>SPPU · 2024 Pattern</p></div>
            </div>
            <div className="collection-meta"><span><GraduationCap size={24} aria-hidden="true"/>{examCount} {examCount === 1 ? "subject" : "subjects"}</span><span className="collection-arrow"><ArrowRight size={22} aria-hidden="true"/></span></div>
          </Link>
        </section>
      </div>
    </main>
  </Shell>;
}
