import { QuizSchema, type Quiz } from "@/lib/ai/schema";
import { ModelQuizSchema, type ModelQuiz } from "@/lib/ai/model-schema";

function blankMarker(question: string): string {
  if (question.includes("____")) return question;
  return question.replace(/_{2,}/g, "____");
}

export function modelToQuiz(model: ModelQuiz): Quiz {
  if (!model.readable || model.questions.length === 0) {
    return {
      readable: false,
      title: model.title.trim() || "사진을 읽지 못했어요",
      subject: model.subject.trim() || undefined,
      questions: [],
    };
  }

  const questions = model.questions.map((item, index) => {
    const shared = {
      id: item.id.trim() || `q${index + 1}`,
      question:
        item.type === "fill_blank" ? blankMarker(item.question.trim()) : item.question.trim(),
      explanation: item.explanation.trim(),
      sourceExcerpt: item.sourceExcerpt.trim() || undefined,
      difficulty: item.difficulty,
    };
    if (item.type === "multiple_choice") {
      return {
        ...shared,
        type: "multiple_choice" as const,
        choices: item.choices.map((choice) => choice.trim()).slice(0, 4),
        answerIndex: item.answerIndex,
      };
    }
    if (item.type === "ox") {
      return {
        ...shared,
        type: "ox" as const,
        answer: item.answerBool,
      };
    }
    return {
      ...shared,
      type: "fill_blank" as const,
      answer: item.answerText.trim(),
      acceptableAnswers: item.acceptableAnswers.map((answer) => answer.trim()).filter(Boolean),
    };
  });

  return QuizSchema.parse({
    readable: true,
    title: model.title.trim() || "오늘의 퀴즈",
    subject: model.subject.trim() || undefined,
    questions,
  });
}

export function normalizeModelQuiz(input: unknown): Quiz {
  return modelToQuiz(ModelQuizSchema.parse(input));
}
