import { chromium } from "@playwright/test";
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const publicDir = join(root, "public");

const sheets = {
  "sets.png": {
    title: "집합의 연산",
    subject: "공통수학2",
    blocks: [
      ["합집합", "A ∪ B = {x | x ∈ A 또는 x ∈ B}"],
      ["교집합", "A ∩ B = {x | x ∈ A 그리고 x ∈ B}", "공통 원소의 집합을 교집합이라 한다."],
      [
        "여집합",
        "A의 여집합은 전체집합에서 A를 뺀 집합이다.",
        "전체집합에서 A를 제외한 집합을 여집합이라 한다.",
      ],
      ["원소의 개수", "n(A ∪ B) = n(A) + n(B) − n(A ∩ B)"],
      [
        "공집합",
        "공집합은 모든 집합의 부분집합이다.",
        "원소가 하나도 없는 집합을 공집합이라 한다.",
        "A ∩ B = A이면 A는 B의 부분집합이다.",
        "공통 원소가 없으면 두 집합은 서로소이고, 교집합은 공집합이다.",
      ],
    ],
  },
  "photosynthesis.png": {
    title: "광합성",
    subject: "통합과학",
    blocks: [
      [
        "정의",
        "광합성은 엽록체에서 일어난다.",
        "빛 에너지로 포도당을 만드는 과정을 광합성이라 한다.",
      ],
      ["전체 반응", "6CO2 + 6H2O → C6H12O6 + 6O2"],
      [
        "광반응",
        "광반응은 빛 에너지를 이용한다.",
        "산소는 물의 광분해로 발생한다.",
        "광반응에서 물이 분해되면 산소가 나온다.",
      ],
      [
        "색소",
        "엽록소는 적색광과 청색광을 주로 흡수한다.",
        "엽록체 안에서 빛을 흡수하는 녹색 색소는 엽록소다.",
      ],
      [
        "암반응과 호흡",
        "암반응은 빛이 직접 없어도 진행될 수 있고, 낮에도 일어난다.",
        "식물도 포도당을 분해하는 세포 호흡을 한다.",
      ],
    ],
  },
};

function pageHtml(sheet) {
  const blocks = sheet.blocks
    .map(
      (lines) =>
        `<section><h2>${lines[0]}</h2>${lines
          .slice(1)
          .map((line) => `<p>${line}</p>`)
          .join("")}</section>`,
    )
    .join("");
  return `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="/font.css" />
  <style>
    html, body { margin: 0; background: #d9d3c7; }
    main {
      width: 900px;
      height: 1200px;
      box-sizing: border-box;
      padding: 108px 88px;
      background:
        linear-gradient(180deg, rgba(255,255,255,0.35), transparent 120px),
        #f7f4ec;
      color: #191f28;
      font-family: "Pretendard Variable", sans-serif;
      word-break: keep-all;
    }
    .eyebrow { margin: 0; color: #1b64da; font-size: 22px; font-weight: 600; }
    h1 { margin: 12px 0 28px; font-size: 54px; line-height: 1.25; letter-spacing: -0.03em; }
    h2 { margin: 0 0 8px; font-size: 28px; }
    p { margin: 0 0 8px; font-size: 26px; line-height: 1.45; }
    section { margin-bottom: 22px; }
  </style>
</head>
<body>
  <main>
    <p class="eyebrow">${sheet.subject} · 학습 노트</p>
    <h1>${sheet.title}</h1>
    ${blocks}
  </main>
</body>
</html>`;
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".png": "image/png",
};

copyFileSync(join(root, "src/styles/font.css"), join(publicDir, "font.css"));
for (const [name, sheet] of Object.entries(sheets)) {
  writeFileSync(join(publicDir, `${name}.html`), pageHtml(sheet));
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1");
  const filePath = join(publicDir, decodeURIComponent(url.pathname));
  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type": types[extname(filePath)] ?? "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end("missing");
  }
});

await new Promise((resolve) => server.listen(8765, "127.0.0.1", resolve));
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 900, height: 1200 },
  deviceScaleFactor: 1,
});
mkdirSync(join(publicDir, "samples"), { recursive: true });
for (const name of Object.keys(sheets)) {
  await page.goto(`http://127.0.0.1:8765/${name}.html`, { waitUntil: "networkidle" });
  await page.locator("main").screenshot({ path: join(publicDir, "samples", name) });
}
await browser.close();
server.close();
for (const name of Object.keys(sheets)) rmSync(join(publicDir, `${name}.html`), { force: true });
rmSync(join(publicDir, "font.css"), { force: true });
console.log("samples ready");
