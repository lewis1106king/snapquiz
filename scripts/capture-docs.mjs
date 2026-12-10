import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const base = process.env.SNAPQUIZ_URL ?? "http://127.0.0.1:3000";
const docs = join(new URL("..", import.meta.url).pathname, "docs");
mkdirSync(docs, { recursive: true });

const browser = await chromium.launch();

const hero = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const heroPage = await hero.newPage();
await heroPage.goto(base, { waitUntil: "networkidle" });
await heroPage.screenshot({ path: join(docs, "hero.png") });
await hero.close();

const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  recordVideo: { dir: "/tmp/snapquiz-video", size: { width: 780, height: 1688 } },
});
const page = await context.newPage();
await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(700);
await page.screenshot({ path: join(docs, "home.png") });

await page.getByRole("button", { name: "예시 페이지로 체험하기" }).click();
await page.waitForTimeout(600);
await page.getByRole("button", { name: "문제 만들기" }).click();
await page.getByRole("button", { name: "시작하기" }).waitFor({ timeout: 20_000 });
await page.waitForTimeout(500);
await page.getByRole("button", { name: "시작하기" }).click();

const blank = page.getByLabel("빈칸에 들어갈 말");
if (await blank.count()) await blank.fill("모름");
else await page.getByRole("radio").first().click();
await page.getByRole("button", { name: "확인하기" }).click();
await page.getByText(/정답이에요!|아쉬워요/).waitFor();
await page.waitForTimeout(400);
await page.screenshot({ path: join(docs, "quiz.png") });

for (let step = 0; step < 5; step += 1) {
  if (step > 0) {
    const field = page.getByLabel("빈칸에 들어갈 말");
    if (await field.count()) await field.fill("모름");
    else await page.getByRole("radio").first().click();
    await page.getByRole("button", { name: "확인하기" }).click();
  }
  await page.getByRole("button", { name: "계속하기" }).click();
  await page.waitForTimeout(250);
}

await page.getByRole("button", { name: "오답 노트 보기" }).click();
await page.getByRole("heading", { name: "오답 노트" }).waitFor();
await page.waitForTimeout(400);
await page.screenshot({ path: join(docs, "review.png") });

const video = page.video();
await context.close();
const videoPath = video ? await video.path() : "";
await browser.close();
console.log(videoPath);
