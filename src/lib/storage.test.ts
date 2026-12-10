import { describe, expect, it } from "vitest";
import { mathQuiz } from "@/data/demo/quizzes";
import { readHistory, writeHistory, type StoredAttempt } from "@/lib/storage";

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("history storage", () => {
  it("최근 기록을 앞에 두고 같은 아이디는 덮어써요", () => {
    const store = memoryStore();
    const base: StoredAttempt = {
      id: "a",
      title: mathQuiz.title,
      subject: mathQuiz.subject,
      createdAt: 10,
      elapsedMs: 20,
      questions: mathQuiz.questions.slice(0, 1),
      records: [],
    };
    writeHistory(store, base);
    writeHistory(store, { ...base, id: "b", createdAt: 30 });
    writeHistory(store, { ...base, id: "a", createdAt: 40 });
    const items = readHistory(store);
    expect(items.map((item) => item.id)).toEqual(["a", "b"]);
    expect(items[0]?.createdAt).toBe(40);
  });

  it("깨진 기록은 빈 목록으로 봐요", () => {
    const store = memoryStore();
    store.setItem("snapquiz.history.v1", "{");
    expect(readHistory(store)).toEqual([]);
  });
});
