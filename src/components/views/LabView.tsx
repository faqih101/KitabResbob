"use client";

import { useEffect, useRef, useState } from "react";
import { downloadCanvas } from "@/lib/browser";
import { renderDesignToCanvas } from "@/lib/canvas/engine";
import { ensureCanvasFonts } from "@/lib/canvas/fonts";
import { RATIO_DIMS } from "@/lib/constants";
import { filterGlossary } from "@/lib/quotes";
import { buildQuiz, quizResult, QUIZ_LENGTH } from "@/lib/quiz";
import type { QuizQuestion } from "@/types/content";
import { useApp, type LabTab, type StudioAlign, type StudioSize } from "../AppProvider";
import { DesignCanvas } from "../DesignCanvas";
import { QuoteTrigger, TemplateTrigger } from "../Portals";
import { RatioButtons } from "../Sheets";

const TABS: { id: LabTab; label: string }[] = [
  { id: "studio", label: "Studio PNG" },
  { id: "quiz", label: "Tes Mentalitas" },
  { id: "kamus", label: "Acak & Kamus" },
  { id: "sejarah", label: "Sejarah" },
];

/* ───────── Studio PNG ───────── */
function StudioTab() {
  const { content, sel, setSel, getQuote, getStudioTemplate, toast } = useApp();
  const ref = useRef<HTMLCanvasElement | null>(null);
  const tpl = getStudioTemplate(sel.studioTemplate);
  const idx = Math.max(0, content.studio.findIndex((t) => t.id === tpl.id));
  const dim = RATIO_DIMS[sel.studioRatio];

  const aligns: { id: StudioAlign; label: string }[] = [
    { id: "left", label: "Kiri" },
    { id: "center", label: "Tengah" },
    { id: "right", label: "Kanan" },
  ];
  const sizes: { id: StudioSize; label: string }[] = [
    { id: "sm", label: "Kecil" },
    { id: "md", label: "Sedang" },
    { id: "lg", label: "Besar" },
  ];

  return (
    <div id="lab-studio" className="lab-panel active">
      <div className="studio-grid">
        <div className="liquid-card studio-preview-box">
          <DesignCanvas
            canvasRef={ref}
            template={tpl}
            quote={getQuote(sel.studioQuoteId)}
            width={dim.w}
            height={dim.h}
            options={{ align: sel.studioAlign, size: sel.studioSize, customText: sel.studioCustomText }}
          />
          <div className="flex w-full flex-wrap justify-center gap-2">
            <button
              className="btn-primary"
              onClick={() => {
                if (!ref.current) return;
                downloadCanvas(`kitabresbob-studio-${sel.studioTemplate}.png`, ref.current);
                toast("Kartu HD PNG diunduh");
              }}
            >
              Unduh HD PNG
            </button>
            <button className="btn-pill" onClick={() => setSel({ studioTemplate: content.studio[Math.floor(Math.random() * content.studio.length)].id })}>
              Acak Gaya
            </button>
          </div>
        </div>

        <div className="liquid-card studio-controls">
          <div className="control-group">
            <label className="ctrl-label">Pilih Desain Kartu ({content.studio.length} Template)</label>
            <TemplateTrigger template={tpl} index={idx} total={content.studio.length} mode="studio" />
          </div>
          <div className="control-group">
            <label className="ctrl-label">Pilih Kutipan / Pasal</label>
            <QuoteTrigger quote={getQuote(sel.studioQuoteId)} mode="studio" />
          </div>
          <div className="control-group">
            <label className="ctrl-label">Teks Kustom (Opsional)</label>
            <textarea
              className="form-textarea min-h-[3.8rem]"
              placeholder="Kosongkan untuk memakai teks pasal terpilih..."
              value={sel.studioCustomText}
              onChange={(e) => setSel({ studioCustomText: e.target.value })}
              maxLength={600}
            />
          </div>
          <div className="control-group">
            <label className="ctrl-label">Rasio Ekspor</label>
            <RatioButtons value={sel.studioRatio} onChange={(r) => setSel({ studioRatio: r })} className="flex flex-wrap gap-[0.4rem]" />
          </div>
          <div className="grid grid-cols-2 gap-[0.65rem]">
            <div className="control-group">
              <label className="ctrl-label">Perataan Teks</label>
              <div className="flex flex-wrap gap-[0.35rem]">
                {aligns.map((a) => (
                  <button key={a.id} className={sel.studioAlign === a.id ? "btn-primary" : "btn-pill"} onClick={() => setSel({ studioAlign: a.id })}>
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="control-group">
              <label className="ctrl-label">Ukuran Teks</label>
              <div className="flex flex-wrap gap-[0.35rem]">
                {sizes.map((s) => (
                  <button key={s.id} className={sel.studioSize === s.id ? "btn-primary" : "btn-pill"} onClick={() => setSel({ studioSize: s.id })}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── Tes Mentalitas ───────── */
function QuizTab() {
  const { content, quizUsedRef, toast } = useApp();
  const [active, setActive] = useState<QuizQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);

  const init = () => {
    const { active: a, used } = buildQuiz(content.quiz, quizUsedRef.current);
    quizUsedRef.current = used;
    setActive(a);
    setIdx(0);
    setScore(0);
  };

  useEffect(() => {
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hanya saat tab dibuka (sama seperti switchLabTab('quiz'))
  }, []);

  const downloadResult = (pct: number, rank: string) => {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1080;
    const draw = () =>
      renderDesignToCanvas(c, content.studio[1] ?? content.studio[0], {
        id: pct,
        pasal: `Tes Mentalitas ${pct}%`,
        text: `${rank} — Mentalitas telah teruji di arsip KitabResbob.`,
      });
    draw();
    ensureCanvasFonts().then(() => {
      draw();
      downloadCanvas(`kitabresbob-mentalitas-${pct}.png`, c);
      toast("Kartu hasil PNG diunduh");
    });
  };

  if (!content.quiz.length) return <div className="liquid-card p-6 text-text-2">Bank soal belum tersedia.</div>;
  if (!active.length) return <div id="lab-quiz" className="lab-panel active"><div className="liquid-card p-[1.45rem]" /></div>;

  const letters = ["A", "B", "C", "D"];
  return (
    <div id="lab-quiz" className="lab-panel active">
      <div className="liquid-card p-[1.45rem]" id="quizContainer">
        {idx >= active.length ? (
          (() => {
            const { pct, rank, desc } = quizResult(score, active.length);
            return (
              <div className="text-center">
                <span className="badge">Hasil Tes Mentalitas</span>
                <h3 className="mb-[0.4rem] mt-3 text-[1.55rem]">
                  {pct}% · {rank}
                </h3>
                <p className="mb-[1.1rem] mt-0 text-[0.9rem] leading-[1.5] text-text-2">{desc}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button className="btn-primary" onClick={() => downloadResult(pct, rank)}>
                    Unduh Kartu Hasil PNG
                  </button>
                  <button className="btn-pill" onClick={init}>
                    Ulangi Tes (Soal Baru)
                  </button>
                </div>
              </div>
            );
          })()
        ) : (
          <>
            <div className="quiz-progress-track">
              <div className="quiz-progress-fill" style={{ width: `${Math.round((idx / active.length) * 100)}%` }} />
            </div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="badge">
                Pertanyaan {idx + 1} dari {active.length || QUIZ_LENGTH}
              </span>
              <span className="text-[0.78rem] text-text-2">Bank: {content.quiz.length} Soal Rolling</span>
            </div>
            <h3 className="mb-4 mt-0 text-[1.08rem] leading-[1.45]">{active[idx].q}</h3>
            <div className="grid gap-[0.55rem]">
              {active[idx].opts.map((o, i) => (
                <button
                  key={`${active[idx].id}-${i}`}
                  className="btn-pill justify-start whitespace-normal px-4 py-3 text-left"
                  onClick={() => {
                    setScore((s) => s + o.s);
                    setIdx((n) => n + 1);
                  }}
                >
                  <span className="badge mr-2 shrink-0">{letters[i]}</span>
                  <span>{o.t}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────── Acak & Kamus ───────── */
function KamusTab() {
  const { content, quotes, sel, setSel, getQuote, copyQuote, openCardModal } = useApp();
  const [query, setQuery] = useState("");
  const roll = () => setSel({ gachaId: quotes[Math.floor(Math.random() * quotes.length)].id });

  useEffect(() => {
    roll(); // seperti rollRandomLab() saat tab dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = getQuote(sel.gachaId);
  const list = filterGlossary(content.glossary, query);
  return (
    <div id="lab-kamus" className="lab-panel active">
      <div className="liquid-card mb-[1.1rem] p-[1.35rem]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-[0.65rem]">
          <span className="badge">Gacha Sabda</span>
          <div className="flex gap-[0.45rem]">
            <button className="btn-pill" onClick={() => copyQuote(q.id)}>
              Salin
            </button>
            <button className="btn-pill" onClick={() => openCardModal(q.id)}>
              Kartu PNG
            </button>
            <button className="btn-primary" onClick={roll}>
              Putar Gacha
            </button>
          </div>
        </div>
        <blockquote className="mb-2 mt-0 font-serif text-[1.32rem] leading-[1.45]">“{q.text}”</blockquote>
        <div className="font-mono text-[0.8rem] text-text-2">
          {q.pasal} · {q.source}
        </div>
      </div>

      <div className="toolbar">
        <div className="search-input-wrap">
          <svg className="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input type="text" className="search-input" placeholder={`Cari istilah di Kamus Nicegang (${content.glossary.length} entri)...`} value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari istilah" />
        </div>
      </div>
      <div className="quotes-grid">
        {list.map((g) => (
          <div key={g.term} className="liquid-card p-4">
            <div className="mb-[0.35rem] flex items-center justify-between gap-2">
              <strong className="text-[0.94rem]">{g.term}</strong>
              <span className="badge">{g.cat}</span>
            </div>
            <p className="m-0 text-[0.84rem] leading-[1.5] text-text-2">{g.def}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────── Sejarah ───────── */
function SejarahTab() {
  const { content } = useApp();
  return (
    <div id="lab-sejarah" className="lab-panel active">
      <h3 className="mb-[0.85rem] mt-0 text-[1.05rem]">Kronik Garis Waktu Komunitas</h3>
      <div className="timeline" id="timelineContainer">
        {content.timeline.map((t) => (
          <div key={`${t.era}-${t.title}`} className="liquid-card tl-item">
            <span className="badge mb-[0.4rem]">{t.era}</span>
            <h4 className="mb-1 mt-0 text-[0.98rem]">{t.title}</h4>
            <p className="m-0 text-[0.84rem] leading-[1.55] text-text-2">{t.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LabView() {
  const { content, sel, setSel } = useApp();
  return (
    <section id="view-lab" className="view active">
      <div className="section-head">
        <div>
          <h2 className="section-title">Lab &amp; Kronik</h2>
          <p className="section-sub">Studio kartu PNG {content.studio.length} desain, tes mentalitas, gacha &amp; kamus istilah, serta sejarah.</p>
        </div>
      </div>

      <div className="seg-bar liquid-glass" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={sel.labTab === t.id} className={`seg-btn${sel.labTab === t.id ? " active" : ""}`} onClick={() => setSel({ labTab: t.id })}>
            {t.label}
          </button>
        ))}
      </div>

      {sel.labTab === "studio" && <StudioTab />}
      {sel.labTab === "quiz" && <QuizTab />}
      {sel.labTab === "kamus" && <KamusTab />}
      {sel.labTab === "sejarah" && <SejarahTab />}
    </section>
  );
}
