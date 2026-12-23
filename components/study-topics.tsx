"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, ChevronDown, Circle, CircleDot, Layers3 } from "lucide-react";
import type { Topic, Video } from "@/lib/schema";
import type { Progress } from "@/lib/progress";

export function StudyTopics({ video, progress, onSelect }: { video: Video; progress: Progress; onSelect: (topic: string) => void }) {
  const modules = [...video.chapters, { id: "", title: "Topics" }]
    .map(chapter => ({ ...chapter, topics: video.topics.filter(topic => (topic.chapterId || "") === chapter.id) }))
    .filter(chapter => chapter.topics.length > 0);
  const activeModule = modules.find(module => module.topics.some(topic => topic.id === progress.topic))?.id ?? modules[0]?.id;
  const [expanded, setExpanded] = useState<{ topic: string; id: string | undefined }>({ topic: progress.topic, id: activeModule });
  const openModule = expanded.topic === progress.topic ? expanded.id : activeModule;
  const quizAnswers = new Set([...progress.history, ...(progress.attempt ? [progress.attempt] : [])].flatMap(attempt => Object.keys(attempt.answers).map(id => `${id}:${attempt.revisions[id]}`)));
  const metric = progress.mode === "flashcards" ? "cards assessed" : "questions attempted";

  function coverage(topics: Topic[]) {
    if (progress.mode === "flashcards") {
      const cards = topics.flatMap(topic => topic.flashcards);
      return { done: cards.filter(card => progress.reviews[card.id]?.rating).length, total: cards.length };
    }
    const questions = topics.flatMap(topic => topic.questions);
    return { done: questions.filter(question => quizAnswers.has(`${question.id}:${question.revision}`)).length, total: questions.length };
  }

  const overall = coverage(video.topics);
  const fraction = ({ done, total }: { done: number; total: number }) => total ? Math.round(done / total * 100) : 0;
  return <aside className="topics desktop-topics module-sidebar" aria-label="Course topics">
    <div className="module-sidebar-header">
      <div className="module-heading"><h2>Course modules</h2><span>{modules.length} {modules.length === 1 ? "module" : "modules"}</span></div>
      <div className="module-overall"><span>{overall.done} of {overall.total} {metric}</span><strong>{fraction(overall)}%</strong></div>
      <div className="module-progress" role="progressbar" aria-label={`Course ${metric}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={fraction(overall)}><i style={{ width: `${fraction(overall)}%` }}/></div>
      <button className={`module-all ${progress.topic === "all" ? "active" : ""}`} aria-pressed={progress.topic === "all"} onClick={() => onSelect("all")}><Layers3 size={17}/><span>All topics</span><span className="module-count">{video.topics.length}</span></button>
    </div>
    <div className="module-list">
      {modules.map((module, index) => {
        const stats = coverage(module.topics);
        const isOpen = openModule === module.id;
        const percentage = fraction(stats);
        const panelId = `module-${index}-topics`;
        return <section className={`module-card ${isOpen ? "expanded" : ""}`} key={module.id}>
          <button className="module-toggle" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setExpanded({ topic: progress.topic, id: isOpen ? undefined : module.id })}>
            <span className="module-icon"><BookOpen size={17}/></span>
            <span className="module-summary"><strong>{module.title}</strong><small>{module.topics.length} {module.topics.length === 1 ? "topic" : "topics"} · {stats.done}/{stats.total}</small></span>
            <ChevronDown className="module-chevron" size={15}/>
          </button>
          <div className="module-progress-row"><div className="module-progress" role="progressbar" aria-label={`${module.title} ${metric}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}><i style={{ width: `${percentage}%` }}/></div><span>{percentage}%</span></div>
          <div className="module-topic-list" id={panelId} hidden={!isOpen}>
            {module.topics.map(topic => {
              const counts = coverage([topic]);
              const selected = progress.topic === topic.id;
              const complete = counts.total > 0 && counts.done === counts.total;
              const Status = complete ? CheckCircle2 : counts.done > 0 || selected ? CircleDot : Circle;
              return <button className={`module-topic ${selected ? "active" : ""}`} key={topic.id} aria-pressed={selected} onClick={() => onSelect(topic.id)}>
                <Status className={`topic-status ${complete ? "finished" : ""}`} size={15}/><span className="module-topic-name">{topic.title}</span><span className="module-count" aria-label={`${counts.done} of ${counts.total} ${metric}`}>{counts.done}/{counts.total}</span>
              </button>;
            })}
          </div>
        </section>;
      })}
    </div>
  </aside>;
}
