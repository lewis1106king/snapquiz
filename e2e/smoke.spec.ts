import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("예시 페이지로 퀴즈를 끝까지 풀 수 있어요", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /사진 한 장이면/ })).toBeVisible();
  const homeAxe = await new AxeBuilder({ page }).analyze();
  expect(homeAxe.violations).toEqual([]);

  await page.getByRole("button", { name: "예시 페이지로 체험하기" }).click();
  await expect(page.getByText("사진이 조금 흐려요")).toHaveCount(0);
  await page.getByRole("button", { name: "문제 만들기" }).click();
  await expect(page.getByRole("button", { name: "시작하기" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("지금은 예시 문제로 보여 드려요")).toBeVisible();
  await page.getByRole("button", { name: "시작하기" }).click();

  for (let step = 0; step < 5; step += 1) {
    const blank = page.getByLabel("빈칸에 들어갈 말");
    if (await blank.count()) {
      await blank.fill("모름");
    } else {
      await page.getByRole("radio").first().click();
    }
    await page.getByRole("button", { name: "확인하기" }).click();
    await expect(page.getByText(/정답이에요!|아쉬워요/)).toBeVisible();
    await page.getByRole("button", { name: "계속하기" }).click();
  }

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "오답 노트 보기" }).click();
  await expect(page.getByRole("heading", { name: "오답 노트" })).toBeVisible();
  await expect(page.getByText("해설").first()).toBeVisible();
  await expect(page.getByText("사진에서 나온 부분").first()).toBeVisible();

  const reviewAxe = await new AxeBuilder({ page }).analyze();
  expect(reviewAxe.violations).toEqual([]);
});
