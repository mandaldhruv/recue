import { notFound, redirect } from "next/navigation";
import { getVideos, getProgress } from "@/lib/data";
import { owner, localPreview } from "@/lib/auth";
import { Shell } from "@/components/shell";
import { hasInterviewPrep, INTERVIEW_TOPIC } from "@/lib/interview-prep";
import Study from "@/components/study";
export default async function StudyPage({params,searchParams}: {params:Promise<{videoId:string}>;searchParams:Promise<{topic?:string;mode?:string;card?:string}>}) {
  if (!await owner()) redirect("/sign-in");
  const {videoId} = await params;
  const video = (await getVideos()).find(v=>v.id===videoId);
  if (!video) notFound();
  const progress = await getProgress(videoId);
  const query = await searchParams;
  const interviewAvailable = hasInterviewPrep(video);
  if (query.topic === "all" || video.topics.some(t=>t.id===query.topic) ||
      (query.topic === INTERVIEW_TOPIC && interviewAvailable)) progress.topic=query.topic!;
  if (progress.topic === INTERVIEW_TOPIC && !interviewAvailable) progress.topic = "all";
  if (!video.topics.some(topic => topic.questions.length)) progress.mode = "flashcards";
  else if (query.mode === "quiz" || query.mode === "flashcards") progress.mode = query.mode;
  if(query.card) progress.cardId=query.card;
  return <Shell local={localPreview()}><Study video={video} initial={progress}/></Shell>;
}
