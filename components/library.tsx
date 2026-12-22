"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock3, FolderOpen, Layers3, LibraryBig, Play, Search, SquareStack, X } from "lucide-react";
import type { Video } from "@/lib/schema";
import type { Progress } from "@/lib/progress";

export default function Library({ entries }: { entries: { video: Video; progress: Progress }[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All subjects");
  const categories = useMemo(() => ["All subjects", ...new Set(entries.flatMap(e => e.video.categories))], [entries]);
  const filtered = entries.filter(({video}) => (category === "All subjects" || video.categories.includes(category)) && [video.title, video.creator, ...video.topics.map(t => t.title)].filter(Boolean).join(" ").toLowerCase().includes(search.toLowerCase().trim()));
  return <main className="library-page">
    <div className="page-heading"><div><p className="section-label"><span className="status-dot"/> Your learning space</p><h1>My library</h1><p className="subtitle">Revisit what you learn, one topic at a time.</p></div><div className="library-total"><LibraryBig size={21}/><span><strong>{entries.length}</strong> {entries.length === 1 ? "video" : "videos"}</span></div></div>
    <section className="library-section" aria-labelledby="library-heading">
      <div className="library-toolbar"><h2 id="library-heading">Learning collection</h2><div className="filters"><label className="search"><Search size={18}/><input placeholder="Search videos or topics" aria-label="Search videos or topics" value={search} onChange={e => setSearch(e.target.value)}/>{search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={16}/></button>}</label>{categories.length > 1 && <select className="subject-filter" aria-label="Filter by subject" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select>}</div></div>
      {entries.length === 0 ? <div className="empty-library">
        <div className="empty-content"><div className="library-art" aria-hidden="true"><div className="art-back"/><div className="art-mid"/><div className="art-front"><div className="art-play"><Play size={20} fill="currentColor" strokeWidth={0}/></div><div className="art-lines"><i/><i/></div><span className="art-check"><CheckCircle2 size={19}/></span></div><span className="art-spark">✳</span></div>
        <h3>Your library is ready.</h3><p>When your agent imports your first YouTube lesson,<br className="desktop-break"/> its topics, flashcards and quizzes will appear here.</p><div className="empty-label"><FolderOpen size={15}/> Awaiting your first video</div></div>
        <div className="empty-footer"><BookOpen size={18}/><span>Bring a video title, YouTube link, and transcript or notes to your coding agent.</span></div>
      </div> : filtered.length === 0 ? <div className="empty-search"><Search size={28}/><h3>No matching videos</h3><p>Try another title, topic or subject.</p><button className="button secondary" onClick={() => {setSearch("");setCategory("All subjects");}}>Clear filters</button></div> : <div className="video-grid">{filtered.map(({video, progress}) => {
        const cards = video.topics.flatMap(t => t.flashcards);
        const reviewed = cards.filter(c => progress.reviews[c.id]?.rating).length;
        const questions = video.topics.reduce((count,t) => count + t.questions.length,0);
        return <article className="video-card" key={video.id}><div className="video-cover"><div className="cover-icon"><Play size={27}/></div><span>{video.categories[0]}</span></div><div className="video-body"><div className="tags">{video.categories.map(c => <span key={c}>{c}</span>)}{video.coverage === "partial" && <span>Partial coverage</span>}</div><h3><Link href={`/study/${video.id}`}>{video.title}</Link></h3><p className="creator">{video.creator || "YouTube course"}{video.duration !== undefined && <><Clock3 size={14}/>{Math.round(video.duration/60)} min</>}</p><div className="counts"><span><BookOpen size={15}/>{video.topics.length} topics</span><span><SquareStack size={15}/>{cards.length} cards</span><span><CheckCircle2 size={15}/>{questions} questions</span></div><div className="progress-label"><span>{reviewed} of {cards.length} cards assessed</span><strong>{cards.length ? Math.round(reviewed/cards.length*100) : 0}%</strong></div><div className="progress-track"><i style={{width: cards.length ? `${reviewed/cards.length*100}%` : "0%"}}/></div><Link className="button primary resume" href={`/study/${video.id}?topic=${progress.topic}&mode=${progress.mode}${progress.cardId ? "&card="+progress.cardId : ""}`}>{progress.cardId || progress.attempt ? "Resume studying" : "Start studying"}<ArrowRight size={17}/></Link></div></article>;
      })}</div>}
    </section>
    <section className="study-intro" aria-label="Study modes"><h2>Make it stick</h2><div className="study-modes"><div className="mode-info"><div className="mode-icon"><Layers3 size={23}/></div><div><h3>Flashcards</h3><p>Recall, reveal and review at your own pace.</p></div></div><div className="mode-info"><div className="mode-icon quiz-icon"><CheckCircle2 size={23}/></div><div><h3>Quiz</h3><p>Put your understanding to the test.</p></div></div></div></section>
  </main>;
}
