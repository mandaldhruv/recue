import { z } from "zod";
export const reviewSchema = z.object({ rating: z.enum(["again", "hard", "got"]).optional(), bookmarked: z.boolean().default(false) });
export const attemptSchema = z.object({
  topic: z.string(), ids: z.array(z.string()), revisions: z.record(z.string(), z.number()),
  index: z.number().int().nonnegative(), answers: z.record(z.string(), z.object({ option: z.string(), correct: z.boolean() })),
  completed: z.boolean()
});
export const progressSchema = z.object({
  topic: z.string().default("all"), cardId: z.string().optional(), mode: z.enum(["flashcards", "quiz"]).default("flashcards"),
  reviews: z.record(z.string(), reviewSchema).default({}), attempt: attemptSchema.optional(),
  history: z.array(attemptSchema).default([])
});
export type Progress = z.infer<typeof progressSchema>;
export const emptyProgress = (): Progress => progressSchema.parse({});
