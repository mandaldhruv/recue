import { describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { validatePackage } from "../lib/schema";
import { ensureCompatible, runContent } from "../scripts/content";
import fixture from "../fixtures/example.json";

describe("versioned content", () => {
  it("validates structured example and keeps code indentation", () => {
    const video=validatePackage(fixture);
    const code=video.topics[0].flashcards[0].answer.find(b=>b.type==="code");
    expect(code?.type==="code" && code.code).toContain("\nprint");
  });
  it("rejects nonexistent correct choices", () => {
    const invalid=structuredClone(fixture);
    invalid.topics[0].questions[0].correctOptionId="missing";
    expect(()=>validatePackage(invalid)).toThrow();
  });
  it("accepts syllabus-only flashcards with a paper source and an exam priority", () => {
    const course = structuredClone(fixture);
    const { url: videoUrl, ...syllabus } = course;
    const topic = course.topics[0];
    const card = { ...topic.flashcards[0], examPriority: 1, sources: [{ reference: "Sample past paper", url: "https://example.com/paper.pdf" }] };
    const parsed = validatePackage({ ...syllabus, topics: [{ ...topic, flashcards: [card], questions: [] }] });
    expect(parsed.url).toBeUndefined();
    expect(parsed.topics[0].flashcards[0].examPriority).toBe(1);
    expect(validatePackage(course).url).toBe(videoUrl);
  });
  it("enforces a contiguous priority order within each unit", () => {
    const topic = fixture.topics[0];
    const ranked = { ...fixture, chapters: [{ id: "unit-1", title: "Unit I" }], topics: [{ ...topic, chapterId: "unit-1", flashcards: [{ ...topic.flashcards[0], examOrder: 1 }] }] };
    expect(validatePackage(ranked).topics[0].flashcards[0].examOrder).toBe(1);
    ranked.topics[0].flashcards[0].examOrder = 2;
    expect(() => validatePackage(ranked)).toThrow("Invalid exam priority ordering");
  });
  it("rejects duplicate items", () => {
    const invalid=structuredClone(fixture);
    invalid.topics[0].flashcards.push(invalid.topics[0].flashcards[0]);
    expect(()=>validatePackage(invalid)).toThrow();
  });
  it("validates chart data and rejects mismatched series lengths", () => {
    const chart = { type: "chart", kind: "bar", title: "Group totals", description: "A has twice B's value", xLabel: "Group", yLabel: "Total", x: ["A", "B"], series: [{ label: "Total", values: [4, 2] }] };
    const video = structuredClone(fixture);
    const card = video.topics[0].flashcards[0];
    const withChart = { ...video, topics: [{ ...video.topics[0], flashcards: [{ ...card, answer: [...card.answer, chart] }] }] };
    expect(()=>validatePackage(withChart)).not.toThrow();
    chart.series[0].values = [4];
    expect(()=>validatePackage(withChart)).toThrow("Each chart series must match the x-axis length");
  });
  it("blocks silently removing content", () => {
    const original=validatePackage(fixture);
    const next=structuredClone(original);
    next.topics[0].flashcards=[];
    expect(()=>ensureCompatible(original,next)).toThrow("Missing existing card");
  });
  it("requires revision change when correct option changes", () => {
    const original=validatePackage(fixture);
    const next=structuredClone(original);
    next.topics[0].questions[0].correctOptionId="b";
    expect(()=>ensureCompatible(original,next)).toThrow("Increment revision");
    next.topics[0].questions[0].revision++;
    expect(()=>ensureCompatible(original,next)).not.toThrow();
  });
  it("does not treat reordered JSONB object keys as a changed answer", () => {
    const original=validatePackage(fixture);
    const stored=structuredClone(original);
    const answer=stored.topics[0].questions[0].options[0].content;
    const block=answer[0];
    if(block.type!=="paragraph")throw new Error("Expected paragraph in fixture");
    answer[0]={text:block.text,type:"paragraph"};
    expect(()=>ensureCompatible(stored,original)).not.toThrow();
  });
  it("imports idempotently, preserves another video and rejects invalid publication", async()=>{
    const directory=path.join(".recue","unit-"+randomUUID());
    const previous=process.env.RECUE_DATA_DIR;
    process.env.RECUE_DATA_DIR=directory;
    const logs=vi.spyOn(console,"log").mockImplementation(()=>{});
    const table=vi.spyOn(console,"table").mockImplementation(()=>{});
    try {
      await mkdir(directory,{recursive:true});
      const first=path.join(directory,"first.json");
      const second=path.join(directory,"second.json");
      const invalid=path.join(directory,"invalid.json");
      await writeFile(first,JSON.stringify(fixture));
      await writeFile(second,JSON.stringify({...fixture,id:"second-fixture"}));
      await writeFile(invalid,JSON.stringify({...fixture,id:"invalid-fixture",topics:[]}));
      await runContent(["import",first]);
      await runContent(["import",first]);
      expect(await readdir(path.join(directory,"drafts"))).toEqual(["fixture-only.json"]);
      await runContent(["import",second]);
      expect((await readdir(path.join(directory,"drafts"))).sort()).toEqual(["fixture-only.json","second-fixture.json"]);
      await expect(runContent(["import",invalid])).rejects.toThrow();
      await expect(runContent(["publish","fixture-only"])).rejects.toThrow("--approved");
      await runContent(["publish","fixture-only","--approved"]);
      expect(JSON.parse(await readFile(path.join(directory,"published","fixture-only.json"),"utf8")).id).toBe("fixture-only");
      expect(await readdir(path.join(directory,"published"))).toEqual(["fixture-only.json"]);
    } finally {
      if(previous===undefined)delete process.env.RECUE_DATA_DIR;
      else process.env.RECUE_DATA_DIR=previous;
      logs.mockRestore();table.mockRestore();
    }
  });
});
