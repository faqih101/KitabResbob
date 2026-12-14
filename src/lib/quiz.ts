import type { QuizQuestion } from "@/types/content";

export type Rng = () => number;

export function shuffleArr<T>(arr: readonly T[], rnd: Rng = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Menjamin keempat huruf (A–D) muncul sebagai jawaban terbaik di 5 soal — tidak pernah seragam. */
export function generateAntiPatternSlots(rnd: Rng = Math.random): number[] {
  const base = shuffleArr([0, 1, 2, 3], rnd);
  base.push(Math.floor(rnd() * 4));
  return shuffleArr(base, rnd);
}

export const QUIZ_LENGTH = 5;

/** Memilih 5 soal baru dari bank (rolling pool) dan mengacak posisi jawaban terbaik. */
export function buildQuiz(bank: QuizQuestion[], usedIds: number[], rnd: Rng = Math.random) {
  let used = [...usedIds];
  let pool = bank.filter((item) => !used.includes(item.id));
  if (pool.length < QUIZ_LENGTH) {
    used = [];
    pool = [...bank];
  }
  const picked = shuffleArr(pool, rnd).slice(0, QUIZ_LENGTH);
  picked.forEach((p) => used.push(p.id));

  const slots = generateAntiPatternSlots(rnd);
  const active = picked.map((item, i) => {
    const top = item.opts.find((o) => o.s === 4) ?? item.opts[0];
    const others = shuffleArr(item.opts.filter((o) => o !== top), rnd);
    const arranged = new Array(4);
    arranged[slots[i]] = top;
    let k = 0;
    for (let s = 0; s < 4; s++) if (s !== slots[i]) arranged[s] = others[k++];
    return { ...item, opts: arranged };
  });
  return { active, used };
}

export function quizResult(score: number, total: number) {
  const pct = Math.round((score / (total * 4)) * 100);
  const rank = pct >= 85 ? "Suhu Resbob Mentality" : pct >= 70 ? "Penjaga Pasal" : pct >= 50 ? "Kader Nicegang" : "Warga Sipil Tertib";
  const desc =
    pct >= 85
      ? "Mental baja, anti-baper, fokus cari uang bukan cari muka."
      : pct >= 70
        ? "Paham filosofi abu-abu dan tahu kapan harus diam lalu membuktikan."
        : pct >= 50
          ? "Sudah mulai kebal sindiran, tinggal perbanyak jam terbang."
          : "Masih terlalu rapi dan sering mikirin omongan orang. Yuk baca ulang Pasal 1–10!";
  return { pct, rank, desc };
}
