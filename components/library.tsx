"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, FolderOpen, Layers3, LibraryBig, Play, Search, SquareStack, X } from "lucide-react";
import type { Video } from "@/lib/schema";
import type { Progress } from "@/lib/progress";

function youtubeId(url: string) {
  const parsed = new URL(url);
  const parts = parsed.pathname.split("/").filter(Boolean);
  const candidate = parsed.hostname === "youtu.be" ? parts[0] : parsed.searchParams.get("v") || (["shorts", "embed", "live"].includes(parts[0]) ? parts[1] : undefined);
  return candidate && /^[\w-]{11}$/.test(candidate) ? candidate : undefined;
}

const examCovers: Record<string, string> = {
  "sppu-2024-software-engineering": "/exam-covers/software-engineering.webp",
  "sppu-2024-deep-learning": "/exam-covers/deep-learning.webp",
  "sppu-2024-cyber-security": "/exam-covers/cyber-security.webp",
  "sppu-2024-ui-ux": "/exam-covers/ui-ux.webp",
  "sppu-2024-agentic-ai": "/exam-covers/agentic-ai.webp",
};

function CourseCover({ video, href, eager }: { video: Video; href: string; eager: boolean }) {
  const videoId = video.url ? youtubeId(video.url) : undefined;
  const [quality, setQuality] = useState(0);
  const variants = ["maxresdefault", "hqdefault"];
  const src = videoId && variants[quality] ? `https://i.ytimg.com/vi/${videoId}/${variants[quality]}.jpg` : (quality === 0 ? examCovers[video.id] : undefined);
  return <Link href={href} className="video-cover" aria-label={`Study ${video.title}`}>
    {src ? <Image src={src} fill unoptimized alt="" loading={eager ? "eager" : "lazy"} referrerPolicy="no-referrer" className="video-thumbnail" sizes="(max-width: 540px) 100vw, (max-width: 820px) 50vw, 380px" onError={() => setQuality(current => current + 1)} onLoad={event => { if (event.currentTarget.naturalWidth < 200) setQuality(current => current + 1); }} /> : <div className="cover-fallback"><div className="cover-icon">{video.url ? <Play size={27}/> : <BookOpen size={27}/>}</div><span>{video.categories[0]}</span></div>}
  </Link>;
}

export default function Library({ entries, collection }: { entries: { video: Video; progress: Progress }[]; collection: "youtube" | "exam" }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All subjects");
  const categories = useMemo(() => ["All subjects", ...new Set(entries.flatMap(e => e.video.categories))], [entries]);
  const filtered = entries.filter(({video}) => (category === "All subjects" || video.categories.includes(category)) && [video.title, video.creator, ...video.topics.map(t => t.title)].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase().trim()));
  return <main className="library-page">
    <Link className="back-link collection-back" href="/"><ArrowLeft size={15}/> My library</Link>
    <div className="page-heading"><div><h1>{collection === "exam" ? "TE AI & DS · Sem VI Exam Prep" : "YouTube Learning"}</h1><p className="subtitle">{collection === "exam" ? "SPPU · 2024 Pattern" : "Revisit what you learn, one topic at a time."}</p></div><div className="library-total"><LibraryBig size={21}/><span><strong>{entries.length}</strong> {collection === "exam" ? (entries.length === 1 ? "subject" : "subjects") : (entries.length === 1 ? "course" : "courses")}</span></div></div>
    <section className="library-section" aria-labelledby="library-heading">
      <div className="library-toolbar"><h2 id="library-heading">Learning collection</h2><div className="filters"><label className="search"><Search size={18}/><input placeholder="Search courses or topics" aria-label="Search courses or topics" value={search} onChange={e => setSearch(e.target.value)}/>{search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={16}/></button>}</label>{categories.length > 1 && <select className="subject-filter" aria-label="Filter by subject" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select>}</div></div>
      {entries.length === 0 ? <div className="empty-library">
        <div className="empty-content"><div className="library-art" aria-hidden="true"><div className="art-back"/><div className="art-mid"/><div className="art-front"><div className="art-play"><Play size={20} fill="currentColor" strokeWidth={0}/></div><div className="art-lines"><i/><i/></div><span className="art-check"><CheckCircle2 size={20}/></span></div></div>
        <h3>Your library is ready.</h3><p>{collection === "exam" ? "Published syllabus flashcards will appear here." : "Published YouTube lessons, flashcards and quizzes will appear here."}</p><div className="empty-label"><FolderOpen size={15}/> Awaiting your first {collection === "exam" ? "subject" : "video"}</div></div>
        <div className="empty-footer"><BookOpen size={18}/><span>Bring a video title, YouTube link, and transcript or notes to your coding agent.</span></div>
      </div> : filtered.length === 0 ? <div className="empty-search"><Search size={28}/><h3>No matching videos</h3><p>Try another title, topic or subject.</p><button className="button secondary" onClick={() => {setSearch("");setCategory("All subjects");}}>Clear filters</button></div> : <div className="video-grid">{filtered.map(({video, progress}, index) => {
        const cards = video.topics.flatMap(t => t.flashcards);
        const reviewed = cards.filter(c => progress.reviews[c.id]?.rating).length;
        const questions = video.topics.reduce((count,t) => count + t.questions.length,0);
        const percent = cards.length ? reviewed / cards.length * 100 : 0;
        const studyHref = `/study/${video.id}?topic=${progress.topic}&mode=${questions ? progress.mode : "flashcards"}${progress.cardId ? "&card="+progress.cardId : ""}`;
        return <article className="video-card" key={video.id}>
          <CourseCover video={video} href={studyHref} eager={index === 0} key={video.url}/>
          <div className="video-body">
            <div className="tags">{video.categories.map(c => <span key={c}>{c}</span>)}{video.coverage === "partial" && <span>Partial coverage</span>}</div>
            <h3><Link href={`/study/${video.id}`}>{video.title}</Link></h3>
            <p className="creator">{video.creator || "YouTube course"}{video.duration !== undefined && <><Clock3 size={14}/>{Math.round(video.duration/60)} min</>}</p>
            <div className="counts"><span><BookOpen size={15}/>{video.topics.length} topics</span><span><SquareStack size={15}/>{cards.length} cards</span>{questions > 0 && <span><CheckCircle2 size={15}/>{questions} questions</span>}</div>
            <div className="video-progress"><div className="progress-label"><span>{reviewed} of {cards.length} cards assessed</span><strong>{Math.round(percent)}%</strong></div><div className="progress-track"><i style={{width:`${percent}%`}}/></div></div>
            <Link className="button primary resume" href={studyHref}>{progress.cardId || progress.attempt ? "Resume studying" : "Start studying"}<ArrowRight size={17}/></Link>
          </div>
        </article>;
      })}</div>}
    </section>
    {collection === "youtube" && <section className="study-intro" aria-label="Study modes"><h2>Make it stick</h2><div className="study-modes"><div className="mode-info"><div className="mode-icon"><Layers3 size={23}/></div><div><h3>Flashcards</h3><p>Recall, reveal and review at your own pace.</p></div></div><div className="mode-info"><div className="mode-icon quiz-icon"><CheckCircle2 size={23}/></div><div><h3>Quiz</h3><p>Put your understanding to the test.</p></div></div></div></section>}
  </main>;
}
