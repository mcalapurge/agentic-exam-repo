import type { AnswerRecord, ExamData, Question, QuizConfig, QuizResult, QuizState } from "../types";

function shuffleArray<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Allocates `total` question slots across domains proportional to `weights`
 * using the largest-remainder method, capping each domain at `available[d]`
 * and redistributing any overflow to domains with remaining capacity.
 */
export function allocateDomainQuotas(
  weights: Record<string, number>,
  available: Record<string, number>,
  total: number,
  rng: () => number = Math.random,
): Record<string, number> {
  const quotas: Record<string, number> = {};
  const domains = Object.keys(weights).filter((d) => weights[d] > 0 && (available[d] ?? 0) > 0);
  for (const d of domains) quotas[d] = 0;

  let remaining = Math.min(
    total,
    domains.reduce((sum, d) => sum + (available[d] ?? 0), 0),
  );

  // Iterate in case a domain hits its pool cap and its overflow must be redistributed.
  while (remaining > 0) {
    const active = domains.filter((d) => quotas[d] < (available[d] ?? 0));
    if (active.length === 0) break;

    const weightSum = active.reduce((sum, d) => sum + weights[d], 0);
    if (weightSum <= 0) break;

    let assigned = 0;
    const remainders: { domain: string; rem: number; tie: number }[] = [];

    for (const d of active) {
      const cap = (available[d] ?? 0) - quotas[d];
      const exact = (remaining * weights[d]) / weightSum;
      const whole = Math.min(Math.floor(exact), cap);
      quotas[d] += whole;
      assigned += whole;
      if (quotas[d] < (available[d] ?? 0)) {
        remainders.push({ domain: d, rem: exact - Math.floor(exact), tie: rng() });
      }
    }

    remaining -= assigned;
    if (remaining <= 0) break;

    // Distribute leftover slots to the largest fractional remainders (random tie-break).
    remainders.sort((a, b) => b.rem - a.rem || b.tie - a.tie);
    let distributed = 0;
    for (const r of remainders) {
      if (remaining <= 0) break;
      if (quotas[r.domain] < (available[r.domain] ?? 0)) {
        quotas[r.domain] += 1;
        remaining -= 1;
        distributed += 1;
      }
    }
    if (assigned === 0 && distributed === 0) break;
  }

  return quotas;
}

export function buildQuiz(
  exam: ExamData,
  config: QuizConfig,
  rng: () => number = Math.random,
): QuizState {
  const length = Math.min(config.length, exam.questions.length);

  let questions: Question[];
  if (!config.shuffle) {
    questions = exam.questions.slice(0, length);
  } else if (exam.domainWeights && Object.keys(exam.domainWeights).length > 0) {
    const byDomain = new Map<string, Question[]>();
    const unmatched: Question[] = [];
    for (const q of exam.questions) {
      if (Object.prototype.hasOwnProperty.call(exam.domainWeights, q.examSet)) {
        const list = byDomain.get(q.examSet);
        if (list) list.push(q);
        else byDomain.set(q.examSet, [q]);
      } else {
        unmatched.push(q);
      }
    }

    const available: Record<string, number> = {};
    for (const [d, list] of byDomain) available[d] = list.length;

    const quotas = allocateDomainQuotas(exam.domainWeights, available, length, rng);
    const picked: Question[] = [];
    for (const [d, count] of Object.entries(quotas)) {
      if (count <= 0) continue;
      const bucket = shuffleArray(byDomain.get(d) ?? [], rng);
      picked.push(...bucket.slice(0, count));
    }
    if (picked.length < length && unmatched.length > 0) {
      picked.push(...shuffleArray(unmatched, rng).slice(0, length - picked.length));
    }
    questions = shuffleArray(picked, rng);
  } else {
    questions = shuffleArray(exam.questions, rng).slice(0, length);
  }

  return {
    config,
    questions,
    answers: {},
    cursor: 0,
    startedAt: Date.now(),
    finishedAt: null,
  };
}

export function isAnswerCorrect(question: Question, selected: string[]): boolean {
  if (selected.length !== question.correct.length) return false;
  const a = [...selected].sort().join(",");
  const b = [...question.correct].sort().join(",");
  return a === b;
}

export function scoreQuiz(state: QuizState) {
  let correctCount = 0;
  for (const q of state.questions) {
    const ans = state.answers[q.id];
    if (ans && isAnswerCorrect(q, ans.selected)) correctCount++;
  }
  const score = state.questions.length === 0 ? 0 : correctCount / state.questions.length;
  return { correctCount, score };
}

export function finalize(state: QuizState): QuizResult {
  const { correctCount, score } = scoreQuiz(state);
  return {
    config: state.config,
    questions: state.questions,
    answers: state.answers,
    startedAt: state.startedAt,
    finishedAt: Date.now(),
    score,
    correctCount,
  };
}

export function emptyAnswer(): AnswerRecord {
  return { selected: [], locked: false };
}

export function answeredCount(state: QuizState): number {
  return state.questions.reduce((n, q) => {
    const a = state.answers[q.id];
    if (!a) return n;
    if (state.config.feedback === "instant") return a.locked ? n + 1 : n;
    return a.selected.length > 0 ? n + 1 : n;
  }, 0);
}
