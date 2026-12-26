"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Bookmark, BriefcaseBusiness, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, Layers3, ListOrdered, Shuffle } from "lucide-react";
import type { Video, Question } from "@/lib/schema";
import type { Progress } from "@/lib/progress";
import { RichContent, SourceLinks } from "./rich-content";
import { queueProgress } from "@/lib/client-progress";
import { StudyTopics } from "./study-topics";
import { ExamPriority } from "./exam-priority";
import { hasInterviewPrep, INTERVIEW_TOPIC, isInterviewExercise } from "@/lib/interview-prep";
function shuffle<T>(items:T[]) { const result=[...items]; for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result; }
export default function Study({video,initial}:{video:Video;initial:Progress}) {
  const hasQuizzes = video.topics.some(topic => topic.questions.length > 0);
  const hasExamOrder = video.topics.some(topic => topic.flashcards.some(card => card.examOrder !== undefined));
  const interviewAvailable = hasInterviewPrep(video);
  const [examOpen, setExamOpen] = useState(false);
  const [state,setState]=useState(initial);
  const [revealed,setRevealed]=useState(false);
  const [shuffled,setShuffled]=useState<string[]|null>(null);
  const [difficult,setDifficult]=useState(false);
  const [bookmarks,setBookmarks]=useState(false);
  const [selected,setSelected]=useState("");
  const [saveError,setSaveError]=useState(false);
  const latestSave=useRef(0);
  const [saving,setSaving]=useState(false);
  const interviewOpen = interviewAvailable && state.topic === INTERVIEW_TOPIC;
  const topics=state.topic==="all"||interviewOpen?video.topics:video.topics.filter(t=>t.id===state.topic);
  const interviewCards = interviewOpen ? topics.flatMap(t => t.flashcards).filter(isInterviewExercise) : [];
  const cards=(interviewOpen ? interviewCards : topics.flatMap(t=>t.flashcards)).filter(c=>(!difficult||["again","hard"].includes(state.reviews[c.id]?.rating||""))&&(!bookmarks||state.reviews[c.id]?.bookmarked));
  const ordered=shuffled?cards.toSorted((a,b)=>shuffled.indexOf(a.id)-shuffled.indexOf(b.id)):cards;
  const index=Math.max(0,ordered.findIndex(c=>c.id===state.cardId));
  const card=ordered[index];
  const questions=topics.flatMap(t=>t.questions).filter(q => !interviewOpen || isInterviewExercise(q));
  const allQuestions=video.topics.flatMap(t=>t.questions);
  const attempt=state.attempt?.topic===state.topic&&state.attempt.ids.every(id=>allQuestions.some(q=>q.id===id&&q.revision===state.attempt?.revisions[id]))?state.attempt:undefined;
  const question=attempt?allQuestions.find(q=>q.id===attempt.ids[attempt.index]):undefined;
  const answer=question&&attempt?.answers[question.id];
  function save(next:Progress) {
    setState(next);
    const url=new URL(window.location.href);
    url.searchParams.set("topic",next.topic);url.searchParams.set("mode",next.mode);
    if(next.cardId)url.searchParams.set("card",next.cardId);else url.searchParams.delete("card");
    window.history.replaceState(null,"",url);
    const sequence=++latestSave.current;
    setSaving(true);
    void queueProgress(async()=>{try{const body=JSON.stringify(next);const response=await fetch(`/api/progress/${video.id}`,{method:"PUT",headers:{"Content-Type":"application/json"},body,keepalive:body.length<60000});if(!response.ok)throw new Error("Save failed");setSaveError(false);}catch(error){setSaveError(true);throw error;}finally{if(sequence===latestSave.current)setSaving(false);}}).catch(()=>{});
  }
  function move(offset:number) { const target=ordered[index+offset]; if(target){setRevealed(false);save({...state,cardId:target.id});} }
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(examOpen||state.mode!=="flashcards"||e.target instanceof HTMLElement&&e.target.closest("input,textarea,select,button,a,summary,[contenteditable]"))return;
      if(e.code==="Space"){e.preventDefault();setRevealed(true);}
      if(e.key==="ArrowLeft"){e.preventDefault();move(-1);}
      if(e.key==="ArrowRight"){e.preventDefault();move(1);}
    }
    window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);
  });
  function changeTopic(topic:string){setExamOpen(false);setRevealed(false);setShuffled(null);setSelected("");save({...state,topic,cardId:undefined});}
  function changeMode(mode: Progress["mode"], topic = state.topic) {
    setExamOpen(false);
    setRevealed(false);
    setSelected("");
    if (topic !== state.topic) {
      setShuffled(null);
      setBookmarks(false);
      setDifficult(false);
      save({ ...state, topic, mode, cardId: undefined });
    } else if (mode !== state.mode) save({ ...state, mode });
  }
  function openRankedCard(topic:string, cardId:string){setExamOpen(false);setRevealed(false);setShuffled(null);setDifficult(false);setBookmarks(false);save({...state,topic,cardId,mode:"flashcards"});}
  function review(rating?: "again"|"hard"|"got",toggle=false){if(!card)return;const old=state.reviews[card.id]||{bookmarked:false};save({...state,cardId:card.id,reviews:{...state.reviews,[card.id]:{...old,...(rating?{rating}:{}),...(toggle?{bookmarked:!old.bookmarked}:{})}}});}
  function startQuiz(items:Question[]){setSelected("");save({...state,attempt:{topic:state.topic,ids:shuffle(items.map(q=>q.id)),revisions:Object.fromEntries(items.map(q=>[q.id,q.revision])),index:0,answers:{},completed:false}});}
  function check(){if(!attempt||!question||!selected)return;save({...state,attempt:{...attempt,answers:{...attempt.answers,[question.id]:{option:selected,correct:selected===question.correctOptionId}}}});}
  function next(){if(!attempt)return;setSelected("");if(attempt.index+1<attempt.ids.length){save({...state,attempt:{...attempt,index:attempt.index+1}});}else{const completed={...attempt,completed:true};save({...state,attempt:completed,history:[...state.history,completed]});}}
  const done=attempt?.completed;
  const wrong=done?attempt.ids.filter(id=>!attempt.answers[id]?.correct):[];
  const correct=done?attempt.ids.length-wrong.length:0;
  const wrongTopics=video.topics.filter(t=>t.questions.some(q=>wrong.includes(q.id)));
  const topicLabel=interviewOpen?"Interview Prep":state.topic==="all"?"All topics":topics[0]?.title||"Topic";
  const mainTopic = interviewOpen ? "all" : state.topic;
  return <main className="study-page"><Link className="back-link" href={video.url ? "/?collection=youtube" : "/?collection=exam"}><ArrowLeft size={15}/> {video.url ? "YouTube Learning" : "Exam Prep"}</Link><div className="course-head"><div><h1>{video.title}</h1><p>{video.creator || (video.url ? "YouTube course" : "Study notes")} · {video.topics.length} topics {video.coverage==="partial"?" · Partial coverage":""}</p></div>{video.url && <a className="button secondary" href={video.url} target="_blank" rel="noopener noreferrer">Open original video <ExternalLink size={15}/></a>}</div>
    <div className="workspace">
      <StudyTopics video={video} progress={state} onSelect={changeTopic}/>
      <div className="topics mobile-topics"><label htmlFor="topic-select">Topic</label><select id="topic-select" value={state.topic} onChange={e=>changeTopic(e.target.value)}><option value="all">All topics</option>{interviewAvailable && <option value={INTERVIEW_TOPIC}>Interview Prep</option>}{video.chapters.map(chapter=>{const group=video.topics.filter(t=>t.chapterId===chapter.id);return group.length>0&&<optgroup key={chapter.id} label={chapter.title}>{group.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</optgroup>;})}{video.topics.filter(t=>!t.chapterId).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></div>
      <section className="study-area">
      <div className={`mode-tabs${interviewAvailable ? " mode-tabs-interview" : ""}`} role="group" aria-label="Study mode">
        <button className={!examOpen&&!interviewOpen&&state.mode==="flashcards"?"active":""} aria-pressed={!examOpen&&!interviewOpen&&state.mode==="flashcards"} onClick={()=>changeMode("flashcards",mainTopic)}><Layers3 size={18}/> Flashcards</button>
        {hasExamOrder && <button className={examOpen?"active":""} aria-pressed={examOpen} onClick={()=>setExamOpen(true)}><ListOrdered size={18}/> Exam Priority</button>}
        {hasQuizzes && <button className={!examOpen&&!interviewOpen&&state.mode==="quiz"?"active":""} aria-pressed={!examOpen&&!interviewOpen&&state.mode==="quiz"} onClick={()=>changeMode("quiz",mainTopic)}><CheckCircle2 size={18}/> Quiz</button>}
        {interviewAvailable && <button className={interviewOpen?"active":""} aria-pressed={interviewOpen} onClick={()=>changeMode("flashcards",INTERVIEW_TOPIC)}><BriefcaseBusiness size={18}/> Interview Prep</button>}
      </div>
      {interviewOpen && <div className="interview-controls" role="group" aria-label="Interview practice">
        {interviewCards.length > 0 && <button className={`button secondary${state.mode==="flashcards"?" selected":""}`} aria-pressed={state.mode==="flashcards"} onClick={()=>changeMode("flashcards")}>Practice cards <span>{interviewCards.length}</span></button>}
        {questions.length > 0 && <button className={`button secondary${state.mode==="quiz"?" selected":""}`} aria-pressed={state.mode==="quiz"} onClick={()=>changeMode("quiz")}>Practice quiz <span>{questions.length}</span></button>}
      </div>}
      {examOpen?<ExamPriority video={video} topicId={state.topic} onOpen={openRankedCard}/>:state.mode==="flashcards"?<>
        <div className="study-controls"><button className={`button secondary ${shuffled?"selected":""}`} aria-pressed={!!shuffled} onClick={()=>{setShuffled(shuffled?null:shuffle(cards.map(c=>c.id)));setRevealed(false);}}><Shuffle size={15}/> {shuffled?"Shuffled":"Ordered"}</button><button className={`button secondary ${difficult?"selected":""}`} aria-pressed={difficult} onClick={()=>{setDifficult(!difficult);setRevealed(false);}}>Difficult cards</button><button className={`button secondary ${bookmarks?"selected":""}`} aria-pressed={bookmarks} onClick={()=>{setBookmarks(!bookmarks);setRevealed(false);}}><Bookmark size={15}/> Bookmarked</button></div>
        {card?<><div className="study-card"><div className="card-top"><span>{topicLabel} · {index+1} of {ordered.length}</span><button className={`icon-button ${state.reviews[card.id]?.bookmarked?"bookmarked":""}`} aria-pressed={!!state.reviews[card.id]?.bookmarked} aria-label="Bookmark card" onClick={()=>review(undefined,true)}><Bookmark size={19} fill={state.reviews[card.id]?.bookmarked?"currentColor":"none"}/></button></div><div className="card-prompt">{card.examPriority && <p className="exam-priority">Priority {card.examPriority}</p>}<RichContent blocks={card.question}/></div>{!revealed?<div className="reveal-area"><button className="button primary" onClick={()=>setRevealed(true)}>Reveal answer</button></div>:<div className="answer-area"><h3>Answer</h3><RichContent blocks={card.answer}/>{card.explanation&&<details><summary>Explanation</summary><RichContent blocks={card.explanation}/></details>}{card.example&&<details><summary>Worked example</summary><RichContent blocks={card.example}/></details>}<SourceLinks sources={card.sources} url={video.url}/><div className="ratings">{(["again","hard","got"] as const).map((r,i)=><button className={`button secondary rating ${state.reviews[card.id]?.rating===r?"selected":""}`} key={r} onClick={()=>review(r)}>{["Again","Hard","Got it"][i]}</button>)}</div></div>}</div><div className="card-navigation"><button className="button secondary" disabled={index===0} onClick={()=>move(-1)}><ChevronLeft size={17}/> Previous</button><span>{index+1} / {ordered.length}</span><button className="button secondary" disabled={index===ordered.length-1} onClick={()=>move(1)}>Next <ChevronRight size={17}/></button></div></>:<div className="study-card"><h2>No cards in this view</h2><p>Choose another topic or reset your filters.</p><button className="button secondary" onClick={()=>{setBookmarks(false);setDifficult(false);}}>Clear filters</button></div>}
      </>:<div className="study-card">{!attempt?<div className="quiz-result"><h2>{topicLabel} quiz</h2><p>{questions.length} {questions.length === 1 ? "question" : "questions"} available.</p><button className="button primary" disabled={!questions.length} onClick={()=>startQuiz(questions)}>Start quiz <ArrowRight size={17}/></button></div>:done?<div className="quiz-result"><h2>Quiz complete</h2><div className="score">{Math.round(correct/attempt.ids.length*100)}%</div><p>{correct} correct / {attempt.ids.length} attempted</p>{wrongTopics.length>0&&<div><h3>Topics to review</h3>{wrongTopics.map(t=><p key={t.id}>{t.title}</p>)}</div>}<button className="button primary" disabled={!wrong.length} onClick={()=>startQuiz(allQuestions.filter(q=>wrong.includes(q.id)))}>Retry incorrect questions</button><button className="button secondary" onClick={()=>{setSelected("");save({...state,mode:"flashcards",topic:wrongTopics[0]?.id||state.topic});}}>Review related flashcards</button><button className="button secondary" onClick={()=>startQuiz(questions)}>Start new quiz</button></div>:question?<><div className="card-top"><span>{topicLabel} · Question {attempt.index+1} of {attempt.ids.length}</span></div><div className="card-prompt"><RichContent blocks={question.prompt}/></div><div className="quiz-options">{question.options.map((o,i)=><button key={o.id} className={`quiz-option ${(answer?.option||selected)===o.id?"selected":""} ${answer&&o.id===question.correctOptionId?"correct":""} ${answer&&!answer.correct&&answer.option===o.id?"incorrect":""}`} aria-pressed={(answer?.option||selected)===o.id} disabled={!!answer} onClick={()=>setSelected(o.id)}><span className="option-letter">{String.fromCharCode(65+i)}</span><RichContent blocks={o.content}/>{answer&&o.id===question.correctOptionId&&<CheckCircle2 size={18}/>}</button>)}</div>{answer?<><div className="quiz-feedback" role="status"><h3>{answer.correct?"Correct":"Incorrect"}</h3><RichContent blocks={question.explanation}/>{question.options.filter(o=>o.explanation&&o.id!==question.correctOptionId).map(o=><div key={o.id}><strong>{String.fromCharCode(65+question.options.indexOf(o))}. </strong><RichContent blocks={o.explanation!}/></div>)}<SourceLinks sources={question.sources} url={video.url}/></div><button className="button primary" onClick={next}>{attempt.index+1===attempt.ids.length?"View results":"Continue"}<ArrowRight size={16}/></button></>:<button className="button primary" disabled={!selected} onClick={check}>Check answer</button>}</>:null}</div>}
      {saveError?<p className="save-error" role="alert">Progress could not be saved. Your next action will retry.</p>:<p className="save-status" role="status">{saving?"Saving progress…":"Progress saved"}</p>}
      </section>
    </div></main>;
}
