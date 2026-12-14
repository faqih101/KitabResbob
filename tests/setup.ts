// Jsdom tidak punya kanvas 2D; engine sudah ditest terpisah dengan @napi-rs/canvas.
if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  HTMLCanvasElement.prototype.toDataURL = (() => "data:image/png;base64,AAAA") as never;
}
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
}
