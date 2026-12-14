import { describe, expect, it } from "vitest";
import seed from "@/data/seed.json";
import { buildQuiz, generateAntiPatternSlots, quizResult } from "@/lib/quiz";
import type { QuizQuestion } from "@/types/content";

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const bank = seed.quiz as QuizQuestion[];

describe("Tes Mentalitas", () => {
  it("slot jawaban terbaik memuat keempat huruf A–D dan tidak pernah seragam", () => {
    for (let s = 1; s <= 300; s++) {
      const slots = generateAntiPatternSlots(rng(s));
      expect(slots).toHaveLength(5);
      expect(new Set(slots).size).toBe(4);
    }
  });

  it("memilih 5 soal berbeda, 4 opsi, jawaban terbaik tetap ada & sesuai slot", () => {
    const { active, used } = buildQuiz(bank, [], rng(7));
    expect(active).toHaveLength(5);
    expect(new Set(active.map((a) => a.id)).size).toBe(5);
    expect(used).toHaveLength(5);
    for (const q of active) {
      expect(q.opts).toHaveLength(4);
      expect(q.opts.filter((o) => o.s === 4)).toHaveLength(1);
      expect(q.opts.map((o) => o.s).sort()).toEqual([1, 2, 3, 4]);
    }
    expect(new Set(active.map((q) => q.opts.findIndex((o) => o.s === 4))).size).toBe(4);
  });

  it("rolling pool: tidak mengulang soal sampai bank hampir habis, lalu reset", () => {
    let used: number[] = [];
    const seen = new Set<number>();
    for (let i = 0; i < 6; i++) {
      const r = buildQuiz(bank, used, rng(i + 1));
      r.active.forEach((q) => {
        expect(seen.has(q.id)).toBe(false);
        seen.add(q.id);
      });
      used = r.used;
    }
    expect(seen.size).toBe(30);
    const again = buildQuiz(bank, used, rng(99)); // pool < 5 → reset
    expect(again.used).toHaveLength(5);
  });

  it("peringkat hasil sesuai ambang 85/70/50", () => {
    expect(quizResult(20, 5).rank).toBe("Suhu Resbob Mentality");
    expect(quizResult(15, 5).rank).toBe("Penjaga Pasal"); // 75%
    expect(quizResult(10, 5).rank).toBe("Kader Nicegang"); // 50%
    expect(quizResult(5, 5).rank).toBe("Warga Sipil Tertib"); // 25%
  });
});
