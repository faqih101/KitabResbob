// Ekstrak CSS + data asli dari legacy/KitabResbob_v5.4.4.html (tanpa mengetik ulang manual).
// Output: src/app/legacy.css, src/data/seed.json, supabase/seed.sql
import fs from "node:fs";
import vm from "node:vm";

const src = fs.readFileSync("legacy/KitabResbob_v5.4.4.html", "utf8").replace(/\r/g, "");

// 1. CSS
const css = src.match(/<style>([\s\S]*?)<\/style>/)[1];
fs.writeFileSync("src/app/legacy.css", css.trim() + "\n");

// 2. Data (blok const sebelum RATIO_DIMS)
const start = src.indexOf("const BASE_QUOTES");
const end = src.indexOf("const RATIO_DIMS");
const code = src.slice(start, end) +
  "\n;({BASE_QUOTES,GLOSSARY,TIMELINE,QUIZ_BANK,WP_TEMPLATES,STUDIO_TEMPLATES})";
const d = vm.runInNewContext(code);

const seed = {
  quotes: d.BASE_QUOTES,
  glossary: d.GLOSSARY,
  timeline: d.TIMELINE,
  quiz: d.QUIZ_BANK,
  wallpapers: d.WP_TEMPLATES,
  studio: d.STUDIO_TEMPLATES,
};
fs.writeFileSync("src/data/seed.json", JSON.stringify(seed, null, 2) + "\n");

// 3. SQL seed
const s = (v) => "'" + String(v).replace(/'/g, "''") + "'";
const arr = (a) => "array[" + a.map(s).join(",") + "]::text[]";
const out = [];
out.push("-- KitabResbob v5.4.4 seed (dihasilkan otomatis oleh scripts/extract-legacy.mjs)");
out.push("-- Idempoten: aman dijalankan ulang.\n");
out.push("insert into public.quotes (id, pasal, source, tags, text, nsfw, position) overriding system value values");
out.push(seed.quotes.map((q, i) => `  (${q.id}, ${s(q.pasal)}, ${s(q.source)}, ${arr(q.tags)}, ${s(q.text)}, ${q.nsfw}, ${i + 1})`).join(",\n"));
out.push("on conflict (id) do update set pasal=excluded.pasal, source=excluded.source, tags=excluded.tags, text=excluded.text, nsfw=excluded.nsfw, position=excluded.position;");
out.push("select setval(pg_get_serial_sequence('public.quotes','id'), (select max(id) from public.quotes));\n");

out.push("insert into public.glossary (term, category, definition, position) values");
out.push(seed.glossary.map((g, i) => `  (${s(g.term)}, ${s(g.cat)}, ${s(g.def)}, ${i + 1})`).join(",\n"));
out.push("on conflict (term) do update set category=excluded.category, definition=excluded.definition, position=excluded.position;\n");

out.push("insert into public.timeline_events (era, title, description, position) values");
out.push(seed.timeline.map((t, i) => `  (${s(t.era)}, ${s(t.title)}, ${s(t.desc)}, ${i + 1})`).join(",\n"));
out.push("on conflict (era, title) do update set description=excluded.description, position=excluded.position;\n");

out.push("insert into public.quiz_questions (id, question, options, position) overriding system value values");
out.push(seed.quiz.map((q, i) => `  (${q.id}, ${s(q.q)}, ${s(JSON.stringify(q.opts))}::jsonb, ${i + 1})`).join(",\n"));
out.push("on conflict (id) do update set question=excluded.question, options=excluded.options, position=excluded.position;");
out.push("select setval(pg_get_serial_sequence('public.quiz_questions','id'), (select max(id) from public.quiz_questions));\n");

const tpl = (kind, list) => list.map((t, i) =>
  `  (${s(t.id)}, ${s(kind)}, ${s(t.name)}, ${s(t.swatch)}, ${s(t.bg[0])}, ${s(t.bg[1])}, ${s(t.fg)}, ${s(t.acc)}, ${s(t.style)}, ${i + 1})`).join(",\n");
out.push("insert into public.design_templates (id, kind, name, swatch, bg_from, bg_to, fg, acc, style, position) values");
out.push(tpl("wallpaper", seed.wallpapers) + ",\n" + tpl("studio", seed.studio));
out.push("on conflict (id) do update set kind=excluded.kind, name=excluded.name, swatch=excluded.swatch, bg_from=excluded.bg_from, bg_to=excluded.bg_to, fg=excluded.fg, acc=excluded.acc, style=excluded.style, position=excluded.position;\n");

out.push("insert into public.site_settings (id) values (1) on conflict (id) do nothing;");
fs.writeFileSync("supabase/seed.sql", out.join("\n") + "\n");

console.log("quotes", seed.quotes.length, "glossary", seed.glossary.length, "timeline", seed.timeline.length,
  "quiz", seed.quiz.length, "wallpapers", seed.wallpapers.length, "studio", seed.studio.length);
