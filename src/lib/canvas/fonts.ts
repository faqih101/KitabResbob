let promise: Promise<void> | null = null;

/** Engine canvas memakai font web (Newsreader, Plus Jakarta Sans, JetBrains Mono): pastikan sudah termuat sebelum menggambar. */
export function ensureCanvasFonts(): Promise<void> {
  if (promise) return promise;
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  const faces = [
    "400 20px Newsreader",
    "600 20px Newsreader",
    "700 20px Newsreader",
    "400 20px 'Plus Jakarta Sans'",
    "600 20px 'Plus Jakarta Sans'",
    "700 20px 'Plus Jakarta Sans'",
    "800 20px 'Plus Jakarta Sans'",
    "400 20px 'JetBrains Mono'",
    "600 20px 'JetBrains Mono'",
  ];
  promise = Promise.all(faces.map((f) => document.fonts.load(f).catch(() => []))).then(() => undefined);
  return promise;
}
