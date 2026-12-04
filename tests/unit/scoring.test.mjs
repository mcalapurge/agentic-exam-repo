import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allocateDomainQuotas, buildQuiz } from "../../src/features/quiz/lib/scoring.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (rel) => JSON.parse(await readFile(path.join(root, rel), "utf8"));

function seededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe("allocateDomainQuotas", () => {
  test("matches largest-remainder quotas and sums to total", () => {
    const weights = { A: 0.2, B: 0.17, C: 0.15, D: 0.12, E: 0.1, F: 0.1, G: 0.08, H: 0.08 };
    const available = { A: 100, B: 100, C: 100, D: 100, E: 100, F: 100, G: 100, H: 100 };
    const q = allocateDomainQuotas(weights, available, 70, seededRng(1));
    assert.equal(
      Object.values(q).reduce((a, b) => a + b, 0),
      70,
    );
    // Exact targets at 70: A=14, B=11.9->12, C=10.5, D=8.4, E=7, F=7, G=5.6->6, H=5.6->6 (sum=70)
    assert.equal(q.A, 14);
    assert.equal(q.B, 12);
    assert.equal(q.E, 7);
    assert.equal(q.F, 7);
    assert.equal(q.G, 6);
    assert.equal(q.H, 6);
  });

  test("caps saturated domains and redistributes overflow to remaining domains", () => {
    const weights = { A: 0.5, B: 0.5 };
    const available = { A: 3, B: 20 };
    const q = allocateDomainQuotas(weights, available, 10, seededRng(1));
    assert.deepEqual(q, { A: 3, B: 7 });
  });
});

describe("buildQuiz weighted sampling", () => {
  test("draws CCDV-F (70 Qs) and CCAO-F (60 Qs) according to official domain weights", async () => {
    for (const [rel, expectedLength] of [
      ["src/features/quiz/data/claude/developer-foundations.json", 70],
      ["src/features/quiz/data/claude/associate-foundations.json", 60],
    ]) {
      const exam = await readJson(rel);
      assert.equal(exam.examLength, expectedLength);
      assert.ok(exam.domainWeights && Object.keys(exam.domainWeights).length > 0);

      const quiz = buildQuiz(
        exam,
        { examId: exam.examId, feedback: "end", length: exam.examLength, shuffle: true },
        seededRng(7),
      );
      assert.equal(quiz.questions.length, expectedLength);
      assert.equal(new Set(quiz.questions.map((q) => q.id)).size, expectedLength);

      const counts = {};
      for (const q of quiz.questions) counts[q.examSet] = (counts[q.examSet] ?? 0) + 1;
      for (const [domain, weight] of Object.entries(exam.domainWeights)) {
        const expected = expectedLength * weight;
        assert.ok(
          Math.abs((counts[domain] ?? 0) - expected) <= 1,
          `${exam.examShort} ${domain}: got ${counts[domain]}, expected ~${expected}`,
        );
      }
    }
  });

  test("preserves source order when shuffle is false", async () => {
    const exam = await readJson("src/features/quiz/data/claude/developer-foundations.json");
    const quiz = buildQuiz(
      exam,
      { examId: exam.examId, feedback: "instant", length: 5, shuffle: false },
      seededRng(1),
    );
    assert.deepEqual(
      quiz.questions.map((q) => q.id),
      exam.questions.slice(0, 5).map((q) => q.id),
    );
  });

  test("falls back to uniform sampling for unweighted (AWS) exams", async () => {
    const exam = await readJson("src/features/quiz/data/aws/cloud-practitioner.json");
    assert.equal(exam.examLength, 65);
    assert.equal(exam.domainWeights, undefined);
    const quiz = buildQuiz(
      exam,
      { examId: exam.examId, feedback: "end", length: 65, shuffle: true },
      seededRng(3),
    );
    assert.equal(quiz.questions.length, 65);
    assert.equal(new Set(quiz.questions.map((q) => q.id)).size, 65);
  });
});
