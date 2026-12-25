import { z } from "zod";
import katex from "katex";

export const id = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/);
const text = z.string().trim().min(1).max(20000);
const youtube = z.url().refine(value => {
  const url = new URL(value);
  return url.protocol === "https:" && ["www.youtube.com", "youtube.com", "youtu.be", "m.youtube.com"].includes(url.hostname) && !url.username && !url.password;
}, "Use a valid HTTPS YouTube URL");
const seconds = z.number().int().nonnegative();
export const sourceSchema = z.object({ reference: text, timestamp: seconds.optional(), url: z.url().refine(value => new URL(value).protocol === "https:").optional() }).strict();
const chartSchema = z.object({
  type: z.literal("chart"), kind: z.enum(["bar", "histogram", "line", "scatter"]),
  title: text, description: text, xLabel: text, yLabel: text,
  x: z.array(z.union([z.number(), z.string().min(1).max(80)])).min(1).max(60),
  series: z.array(z.object({ label: text, values: z.array(z.number()).min(1).max(60) }).strict()).min(1).max(4)
}).strict().superRefine((chart, ctx) => {
  if (chart.series.some(series => series.values.length !== chart.x.length)) {
    ctx.addIssue({ code: "custom", message: "Each chart series must match the x-axis length" });
  }
  if (chart.kind === "scatter" && chart.x.some(x => typeof x !== "number")) {
    ctx.addIssue({ code: "custom", message: "Scatter charts require numeric x values" });
  }
  if (chart.kind === "histogram" && (chart.series.length !== 1 || chart.series[0].values.some(y => y < 0))) {
    ctx.addIssue({ code: "custom", message: "Histograms require one nonnegative frequency series" });
  }
  if (chart.x.some(x => typeof x === "number") && chart.x.some(x => typeof x === "string")) {
    ctx.addIssue({ code: "custom", message: "Chart x-axis values must all have the same type" });
  }
});
const heatmapSchema = z.object({ type: z.literal("heatmap"), title: text, description: text,
  rowLabels: z.array(text).min(1).max(12), columnLabels: z.array(text).min(1).max(12),
  values: z.array(z.array(z.number()).min(1).max(12)).min(1).max(12)
}).strict().superRefine((map, ctx) => {
  if (map.values.length !== map.rowLabels.length || map.values.some(row => row.length !== map.columnLabels.length)) {
    ctx.addIssue({ code: "custom", message: "Heatmap values must match the row and column labels" });
  }
});
const boxplotSchema = z.object({ type: z.literal("boxplot"), title: text, description: text, axisLabel: text,
  whiskers: z.tuple([z.number(), z.number()]), quartiles: z.tuple([z.number(), z.number(), z.number()]),
  outliers: z.array(z.number()).max(30).default([])
}).strict().superRefine((plot, ctx) => {
  const sequence = [plot.whiskers[0], ...plot.quartiles, plot.whiskers[1]];
  if (sequence.some((value, index) => index > 0 && value < sequence[index - 1]) || plot.outliers.some(value => value >= sequence[0] && value <= sequence[4])) {
    ctx.addIssue({ code: "custom", message: "Boxplot statistics must be ordered and outliers outside the whiskers" });
  }
});
export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text }).strict(),
  z.object({ type: z.literal("list"), ordered: z.boolean().default(false), items: z.array(text).min(1) }).strict(),
  z.object({ type: z.literal("table"), headers: z.array(text).min(1), rows: z.array(z.array(text)).min(1) }).strict(),
  z.object({ type: z.literal("math"), latex: text }).strict(),
  chartSchema,
  heatmapSchema,
  boxplotSchema,
  z.object({ type: z.literal("code"), language: z.string().regex(/^[\w+#.-]{1,30}$/), code: z.string().min(1).max(20000) }).strict(),
  z.object({ type: z.literal("image"), url: z.url().refine(v => new URL(v).protocol === "https:"), alt: text }).strict()
]);
const blocks = z.array(blockSchema).min(1);
const priority = z.enum(["core", "application", "advanced"]);
const card = z.object({ id, question: blocks, answer: blocks, explanation: blocks.optional(), example: blocks.optional(), priority, examPriority: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(), examOrder: z.number().int().min(1).max(15).optional(), examBasis: text.optional(), sources: z.array(sourceSchema).min(1) }).strict();
const question = z.object({
  id, revision: z.number().int().positive(), prompt: blocks,
  options: z.array(z.object({ id, content: blocks, explanation: blocks.optional() }).strict()).min(2).max(8),
  correctOptionId: id, explanation: blocks, priority, sources: z.array(sourceSchema).min(1)
}).strict();
const topic = z.object({ id, title: text, chapterId: id.optional(), start: seconds.optional(), end: seconds.optional(), coverage: text, flashcards: z.array(card), questions: z.array(question) }).strict();
export const packageSchema = z.object({
  version: z.literal(1), id, title: text, creator: text.optional(), url: youtube.optional(),
  categories: z.array(text).min(1), duration: seconds.optional(),
  coverage: z.enum(["complete", "partial"]), sources: z.array(text).min(1), warnings: z.array(text).default([]),
  chapters: z.array(z.object({ id, title: text, start: seconds.optional(), end: seconds.optional() }).strict()).default([]),
  topics: z.array(topic).min(1)
}).strict().superRefine((video, ctx) => {
  function issue(message: string) { ctx.addIssue({ code: "custom", message }); }
  function unique(values: string[], kind: string) { if (new Set(values).size !== values.length) issue("Duplicate " + kind + " ID"); }
  unique(video.chapters.map(c => c.id), "chapter");
  unique(video.topics.map(t => t.id), "topic");
  unique(video.topics.flatMap(t => t.flashcards.map(c => c.id)), "flashcard");
  unique(video.topics.flatMap(t => t.questions.map(q => q.id)), "question");
  for (const section of [...video.chapters, ...video.topics]) {
    if (section.start !== undefined && section.end !== undefined && section.start > section.end) issue("Invalid timestamp range: " + section.id);
    if (video.duration !== undefined && [section.start, section.end].some(s => s !== undefined && s > video.duration!)) issue("Timestamp exceeds video duration: " + section.id);
  }
  for (const chapter of video.chapters) {
    const ranks = video.topics.filter(topic => topic.chapterId === chapter.id).flatMap(topic => topic.flashcards.flatMap(card => card.examOrder === undefined ? [] : [card.examOrder]));
    if (ranks.toSorted((a, b) => a - b).some((rank, index) => rank !== index + 1)) issue("Invalid exam priority ordering in " + chapter.id);
  }
  for (const t of video.topics) {
    if (t.chapterId && !video.chapters.some(c => c.id === t.chapterId)) issue("Unknown chapter: " + t.chapterId);
    for (const q of t.questions) {
      unique(q.options.map(o => o.id), "option");
      if (!q.options.some(o => o.id === q.correctOptionId)) issue("Correct option missing: " + q.id);
    }
    for (const item of [...t.flashcards, ...t.questions]) {
      for (const s of item.sources) if (video.duration !== undefined && s.timestamp !== undefined && s.timestamp > video.duration) issue("Source timestamp exceeds duration: " + item.id);
    }
  }
});
export type Video = z.infer<typeof packageSchema>;
export type Block = z.infer<typeof blockSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Topic = Video["topics"][number];
export type Card = Topic["flashcards"][number];
export type Question = Topic["questions"][number];

export function validatePackage(input: unknown): Video {
  const video = packageSchema.parse(input);
  function check(value: unknown) {
    if (Array.isArray(value)) value.forEach(check);
    else if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (record.type === "table") {
        const headers = record.headers as string[];
        if ((record.rows as string[][]).some(row => row.length !== headers.length)) throw new Error("Table rows must match headers");
      }
      if (record.type === "math") katex.renderToString(record.latex as string,{throwOnError:true,trust:false,strict:"warn"});
      Object.values(record).forEach(check);
    }
  }
  check(video);
  return video;
}
