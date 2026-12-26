import { test, expect } from "@playwright/test";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import fixture from "../fixtures/example.json";
import { INTERVIEW_TOPIC } from "../lib/interview-prep";

test("library collections fit phone, tablet and desktop viewports", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "My library" })).toBeVisible();
  const collectionCards = page.locator(".collection-card");
  await expect(collectionCards).toHaveCount(2);
  await expect(page.locator(".collection-art img").filter({ visible: true })).toHaveCount(2);
  await expect.poll(() => page.locator(".collection-art img").evaluateAll(
    images => images.every(image => (image as HTMLImageElement).naturalWidth > 0)
  )).toBe(true);
  for (const width of [320, 375, 390, 430, 768, 820, 1024, 1280, 1440, 1864]) {
    await page.setViewportSize({ width, height: 844 });
    const layout = await collectionCards.evaluateAll(cards => {
      const [first, second] = cards.map(card => card.getBoundingClientRect());
      return {
        fitsViewport: document.documentElement.scrollWidth <= innerWidth,
        alignment: Math.abs(first.top - second.top) < 1 ? "side by side" : "stacked",
      };
    });
    expect(layout, `Library layout at ${width}px`).toEqual({
      fitsViewport: true,
      alignment: width <= 720 ? "stacked" : "side by side",
    });
  }
});

test("empty library, responsive study, flashcard progress and quiz resume",async({page})=>{
  await page.goto("/");
  await page.getByRole("link",{name:/YouTube Learning/}).click();
  await expect(page.getByText("Your library is ready.")).toBeVisible();
  const [emptyDownload]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Export learning backup"}).click()]);
  const emptyBackup=JSON.parse(await readFile((await emptyDownload.path())!,"utf8"));
  expect(emptyBackup.videos).toEqual([]);
  expect(emptyBackup.progress).toEqual([]);
  for(const width of [320,375,390,768,820,1024,1280,1440]){
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  const target=path.join(process.env.RECUE_DATA_DIR!,"published");
  await mkdir(target,{recursive:true});
  await writeFile(path.join(target,fixture.id+".json"),JSON.stringify(fixture));
  await page.reload();
  await expect(page.getByText("Isolated test fixture")).toBeVisible();
  await page.getByRole("link",{name:"Start studying"}).click();
  await page.setViewportSize({width:375,height:800});
  await page.getByRole("button",{name:"Reveal answer"}).click();
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.locator(".katex")).toBeVisible();
  await expect(page.getByText("print(sum(data) / len(data))")).toBeVisible();
  await page.getByRole("button",{name:"Bookmark card"}).click();
  await Promise.all([page.waitForResponse(r=>r.url().includes("/api/progress/")&&r.ok()&&r.request().postDataJSON().reviews["fixture-card"]?.rating==="hard"),page.getByRole("button",{name:"Hard",exact:true}).click()]);
  await page.reload();
  await expect(page.getByRole("button",{name:"Bookmark card"})).toHaveAttribute("aria-pressed","true");
  await page.getByRole("button",{name:"Quiz",exact:true}).click();
  await page.getByRole("button",{name:"Start quiz"}).click();
  await expect(page.getByText("Incorrect",{exact:true})).toHaveCount(0);
  await page.getByRole("button",{name:"B 6"}).click();
  await Promise.all([page.waitForResponse(r=>r.url().includes("/api/progress/")&&r.ok()&&r.request().postDataJSON().attempt?.answers["fixture-question"]?.option==="b"),page.getByRole("button",{name:"Check answer"}).click()]);
  await expect(page.getByText("Incorrect",{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByText("Incorrect",{exact:true})).toBeVisible();
  await Promise.all([page.waitForResponse(r=>r.url().includes("/api/progress/")&&r.ok()&&r.request().postDataJSON().attempt?.completed===true),page.getByRole("button",{name:"View results"}).click()]);
  await expect(page.getByText("0%",{exact:true})).toBeVisible();
  const [download]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name:"Export learning backup"}).click()]);
  expect(download.suggestedFilename()).toBe("recue-export.json");
  const backup=JSON.parse(await readFile((await download.path())!,"utf8"));
  expect(backup.videos).toEqual([fixture]);
  expect(backup.progress[0].state.reviews["fixture-card"]).toEqual({rating:"hard",bookmarked:true});
  expect(backup.progress[0].state.history[0].answers["fixture-question"]).toEqual({option:"b",correct:false});
  await page.getByRole("button",{name:"Retry incorrect questions"}).click();
  await expect(page.getByText("Question 1 of 1",{exact:false})).toBeVisible();
});

test("educational chart blocks render inside flashcards on narrow screens", async ({ page }) => {
  const visualFixture = structuredClone(fixture);
  visualFixture.id = "visual-fixture-only";
  const card = visualFixture.topics[0].flashcards[0];
  const visualBlocks = [
    { type: "chart", kind: "bar", title: "Illustrative totals", description: "Two test categories", xLabel: "Category", yLabel: "Count", x: ["A", "B"], series: [{ label: "Count", values: [3, 5] }] },
    { type: "heatmap", title: "Illustrative matrix", description: "Two test rows", rowLabels: ["A", "B"], columnLabels: ["A", "B"], values: [[1, 0.4], [0.4, 1]] },
    { type: "boxplot", title: "Illustrative distribution", description: "Summary of test values", axisLabel: "Value", whiskers: [1, 9], quartiles: [3, 4, 7], outliers: [15] }
  ];
  const video = { ...visualFixture, topics: [{ ...visualFixture.topics[0], flashcards: [{ ...card, answer: [...card.answer, ...visualBlocks] }] }] };
  const target = path.join(process.env.RECUE_DATA_DIR!, "published");
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, video.id + ".json"), JSON.stringify(video));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/study/${video.id}`);
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await expect(page.locator(".study-chart")).toHaveCount(3);
  await expect(page.getByRole("img", { name: /Illustrative totals/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Illustrative distribution/ })).toBeVisible();
  await expect(page.locator(".heatmap table")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByText("Data values", { exact: true }).click();
  await expect(page.locator(".chart-values table")).toBeVisible();
});

test("library card sections align across different title lengths", async ({ page }) => {
  const target = path.join(process.env.RECUE_DATA_DIR!, "published");
  await mkdir(target, { recursive: true });
  const examples = [
    { id: "machine-learning-part-2", title: "Short course" },
    { id: "numpy-full-course-sheryians", title: "A much longer course title with two lines of text" },
    { id: "layout-fixture-unranked", title: "Another course" },
  ];
  for (const example of examples) {
    const video = { ...fixture, ...example, categories: ["Layout test"], url: "https://www.youtube.com/watch?v=abcdefghijk" };
    await writeFile(path.join(target, video.id + ".json"), JSON.stringify(video));
  }
  await page.route("https://i.ytimg.com/**", route => route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#dce9dd"/></svg>' }));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?collection=youtube");
  await page.getByRole("combobox", { name: "Filter by subject" }).selectOption("Layout test");
  await expect(page.locator(".video-card")).toHaveCount(3);
  await expect(page.locator(".video-card h3")).toHaveText([examples[1].title, examples[0].title, examples[2].title]);
  await expect(page.locator(".video-thumbnail")).toHaveCount(3);
  for (const selector of [".video-cover", ".tags", "h3", ".creator", ".counts", ".video-progress", ".resume"]) {
    const positions = await page.locator(`.video-card ${selector}`).evaluateAll(elements => elements.map(element => Math.round(element.getBoundingClientRect().top)));
    expect(new Set(positions).size, `Aligned ${selector}`).toBe(1);
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(page.locator(".video-card")).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("chapter modules show real review progress and expand independently", async ({ page }) => {
  const first = { ...fixture.topics[0], chapterId: "first-module", title: "First topic" };
  const second = { ...fixture.topics[0], id: "second-topic", chapterId: "second-module", title: "Second topic", flashcards: [{ ...fixture.topics[0].flashcards[0], id: "second-card" }], questions: [{ ...fixture.topics[0].questions[0], id: "second-question" }] };
  const video = { ...fixture, id: "module-fixture-only", title: "Module fixture", chapters: [{ id: "first-module", title: "First module" }, { id: "second-module", title: "Second module" }], topics: [first, second] };
  const target = path.join(process.env.RECUE_DATA_DIR!, "published");
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, video.id + ".json"), JSON.stringify(video));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/study/${video.id}?topic=${first.id}&mode=flashcards`);
  const firstModule = page.getByRole("button", { name: /First module/ });
  const secondModule = page.getByRole("button", { name: /Second module/ });
  await expect(firstModule).toHaveAttribute("aria-expanded", "true");
  await expect(secondModule).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: "Hard", exact: true }).click();
  await expect(page.getByRole("progressbar", { name: "Course cards assessed" })).toHaveAttribute("aria-valuenow", "50");
  await expect(page.getByRole("progressbar", { name: "First module cards assessed" })).toHaveAttribute("aria-valuenow", "100");
  await secondModule.click();
  await expect(firstModule).toHaveAttribute("aria-expanded", "false");
  await expect(secondModule).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: /Second topic/ }).click();
  await expect(page.getByRole("button", { name: /Second topic/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Quiz", exact: true }).click();
  await expect(page.getByRole("progressbar", { name: "Course questions attempted" })).toHaveAttribute("aria-valuenow", "0");
  await page.getByRole("button", { name: "Start quiz" }).click();
  await page.getByRole("button", { name: "A 3" }).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByRole("progressbar", { name: "Course questions attempted" })).toHaveAttribute("aria-valuenow", "50");
});

test("exam collection shows ranked cards without quiz controls", async ({ page }) => {
  const topic = fixture.topics[0];
  const video = { ...fixture, url: undefined, id: "exam-fixture-only", title: "Isolated exam fixture", chapters: [{ id: "unit-1", title: "Unit I" }], topics: [{ ...topic, chapterId: "unit-1", questions: [], flashcards: [{ ...topic.flashcards[0], examOrder: 1, examBasis: "2024 syllabus focus" }] }] };
  const target = path.join(process.env.RECUE_DATA_DIR!, "published");
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, video.id + ".json"), JSON.stringify(video));
  await page.goto("/");
  await page.getByRole("link", { name: /TE AI & DS/ }).click();
  await expect(page.getByText(video.title, { exact: true })).toBeVisible();
  await expect(page.getByText(fixture.title, { exact: true })).toHaveCount(0);
  await page.goto(`/study/${video.id}?mode=quiz`);
  await expect(page.getByRole("button", { name: "Quiz", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Exam Priority" }).click();
  await expect(page.getByLabel("Select unit")).toHaveValue("unit-1");
  await page.getByRole("button", { name: /How do you compute the arithmetic mean/ }).click();
  await expect(page.getByRole("button", { name: "Reveal answer" })).toBeVisible();
});

test("Interview Prep uses its own practice set and resumes its quiz", async ({ page }) => {
  const source = { reference: "Original Recue interview practice · Extension beyond the source video" };
  const topic = fixture.topics[0];
  const card = {
    ...topic.flashcards[0], id: "interview-fixture-card", sources: [source],
    question: [{ type: "paragraph", text: "Interview practice card" }],
  };
  const question = {
    ...topic.questions[0], id: "interview-fixture-question", sources: [source],
    prompt: [{ type: "paragraph", text: "Interview practice question" }],
  };
  const video = {
    ...fixture,
    id: "interview-fixture-only",
    topics: [{ ...topic, flashcards: [...topic.flashcards, card], questions: [...topic.questions, question] }],
  };
  const target = path.join(process.env.RECUE_DATA_DIR!, "published");
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, video.id + ".json"), JSON.stringify(video));
  await page.setViewportSize({ width: 375, height: 820 });
  await page.goto(`/study/${video.id}`);
  await page.getByRole("button", { name: "Interview Prep", exact: true }).click();
  await expect(page.getByText("Interview practice card")).toBeVisible();
  await expect(page.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: /Practice quiz/ }).click();
  await expect(page.getByText("1 question available.")).toBeVisible();
  await Promise.all([
    page.waitForResponse(response => response.ok() && response.request().method() === "PUT"
      && response.url().includes(`/api/progress/${video.id}`)
      && response.request().postDataJSON().attempt?.topic === INTERVIEW_TOPIC),
    page.getByRole("button", { name: "Start quiz" }).click(),
  ]);
  await page.reload();
  await expect(page.getByText("Interview practice question")).toBeVisible();
  await expect(page.getByRole("button", { name: "Interview Prep", exact: true })).toHaveAttribute("aria-pressed", "true");
});
