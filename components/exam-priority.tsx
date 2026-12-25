"use client";

import { useState } from "react";
import { ArrowRight, ListOrdered } from "lucide-react";
import type { Video } from "@/lib/schema";
import { SourceLinks } from "./rich-content";

export function ExamPriority({ video, topicId, onOpen }: { video: Video; topicId: string; onOpen: (topicId: string, cardId: string) => void }) {
  const units = video.chapters.map(chapter => ({ ...chapter, cards: video.topics.filter(topic => topic.chapterId === chapter.id)
    .flatMap(topic => topic.flashcards.filter(card => card.examOrder !== undefined).map(card => ({ topic, card })))
    .toSorted((a, b) => a.card.examOrder! - b.card.examOrder!) })).filter(unit => unit.cards.length);
  const [unitId, setUnitId] = useState(() => units.find(unit => unit.cards.some(({ topic }) => topic.id === topicId))?.id);
  const unit = units.find(unit => unit.id === unitId) ?? units[0];
  if (!unit) return null;
  const evidenceTopics = video.topics.filter(topic => topic.chapterId === unit.id).flatMap(topic => {
    const sources = [...new Map(topic.flashcards.flatMap(card => card.sources)
      .filter(source => source.url && source.reference.startsWith("2019"))
      .map(source => [source.url, source])).values()];
    return sources.length ? [{ title: topic.title, id: topic.id, sources }] : [];
  });
  return <div className="study-card exam-panel">
    <div className="exam-heading"><span className="module-icon"><ListOrdered size={18}/></span><div><h2>Exam Priority</h2><p>Start with these SPPU 2024 revision prompts. PYQ counts refer to the topic in the reviewed 2019 papers.</p></div></div>
    <label className="exam-unit" htmlFor="exam-unit-select">Select unit<select id="exam-unit-select" value={unit.id} onChange={event => setUnitId(event.target.value)}>{units.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
    <details className="exam-evidence"><summary>Ranking and PYQ sources</summary>
      <p>Order reflects syllabus importance, question depth and verified overlap. The prompts are revision guides.</p>
      {evidenceTopics.length ? evidenceTopics.map(topic => <section key={topic.id}><h3>{topic.title}</h3><SourceLinks sources={topic.sources}/></section>) : <p>This unit is ranked from the 2024 syllabus. No matching paper was used.</p>}
      {video.warnings.map(warning => <p key={warning}>{warning}</p>)}
    </details>
    <ol className="exam-ranking">{unit.cards.map(({ topic, card }) => <li key={card.id}>
      <button onClick={() => onOpen(topic.id, card.id)}><span className="exam-rank">{card.examOrder}</span><span className="exam-entry"><strong>{card.question.find(block => block.type === "paragraph")?.text ?? topic.title}</strong><small>{topic.title}{card.examBasis && ` · ${card.examBasis}`}</small></span><ArrowRight size={16}/></button>
    </li>)}</ol>
  </div>;
}
