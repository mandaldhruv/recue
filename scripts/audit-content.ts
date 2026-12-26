import { readFile } from "node:fs/promises";
import { validatePackage, type Block } from "../lib/schema";

const nonTextVisuals = new Set(["chart", "heatmap", "boxplot", "image"]);

function hasBlock(blocks: Block[], types: Set<string>) {
  return blocks.some(block => types.has(block.type));
}

function repeatedPrompts(items: { id: string; prompt: Block[] }[]) {
  const seen = new Map<string, string>();
  return items.flatMap(({ id, prompt }) => {
    const key = JSON.stringify(prompt).toLowerCase().replace(/\s+/g, " ");
    const original = seen.get(key);
    if (original) return [{ original, repeated: id }];
    seen.set(key, id);
    return [];
  });
}

async function audit(filename: string) {
  const video = validatePackage(JSON.parse(await readFile(filename, "utf8")));
  const flashcards = video.topics.flatMap(topic => topic.flashcards);
  const questions = video.topics.flatMap(topic => topic.questions);
  const topics = video.topics.map(topic => {
    const cardBlocks = topic.flashcards.flatMap(card => [
      ...card.question, ...card.answer, ...(card.example ?? []), ...(card.explanation ?? []),
    ]);
    const quizBlocks = topic.questions.flatMap(question => question.prompt);
    return {
      id: topic.id,
      title: topic.title,
      chapterId: topic.chapterId,
      start: topic.start,
      flashcards: topic.flashcards.length,
      questions: topic.questions.length,
      visuals: hasBlock([...cardBlocks, ...quizBlocks], nonTextVisuals),
      math: [...cardBlocks, ...quizBlocks].some(block => block.type === "math"),
      quizUsesCodeOrData: quizBlocks.some(block => block.type === "code" || block.type === "table" || nonTextVisuals.has(block.type)),
    };
  });
  const duplicateFlashcardPrompts = repeatedPrompts(flashcards.map(card => ({ id: card.id, prompt: card.question })));
  const duplicateQuizPrompts = repeatedPrompts(questions.map(question => ({ id: question.id, prompt: question.prompt })));

  return {
    id: video.id,
    title: video.title,
    videoUrl: video.url,
    coverage: video.coverage,
    counts: { topics: topics.length, flashcards: flashcards.length, questions: questions.length },
    reviewFlags: {
      topicsWithThreeOrFewerFlashcards: topics.filter(topic => topic.flashcards <= 3).map(topic => topic.id),
      topicsWithTwoOrFewerQuizQuestions: topics.filter(topic => topic.questions <= 2).map(topic => topic.id),
      duplicateFlashcardPrompts,
      duplicateQuizPrompts,
    },
    topics,
  };
}

async function main() {
  const files = process.argv.slice(2);
  if (!files.length) throw new Error("Usage: tsx scripts/audit-content.ts <package.json> [...]");
  const reports = await Promise.all(files.map(audit));
  console.log(JSON.stringify(reports, null, 2));
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
