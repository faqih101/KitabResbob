/** Utilitas khusus browser: salin teks, unduh berkas. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* jatuh ke metode lama */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function downloadHref(filename: string, href: string) {
  const a = document.createElement("a");
  a.download = filename;
  a.href = href;
  a.click();
}

export function downloadCanvas(filename: string, canvas: HTMLCanvasElement) {
  downloadHref(filename, canvas.toDataURL("image/png"));
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  downloadHref(filename, url);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
