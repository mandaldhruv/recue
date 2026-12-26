import type { Source, Video } from "./schema";

export const INTERVIEW_TOPIC = "interview-prep";
const interviewReference = "Original Recue interview practice · Extension beyond the source video";

export function isInterviewExercise(item: { sources: Source[] }) {
  return item.sources.some(source => source.reference === interviewReference);
}

export function hasInterviewPrep(video: Video) {
  return Boolean(video.url) && video.topics.some(topic =>
    topic.flashcards.some(isInterviewExercise) || topic.questions.some(isInterviewExercise)
  );
}
