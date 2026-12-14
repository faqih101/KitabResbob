// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { BerandaView } from "@/components/views/BerandaView";
import { LabView } from "@/components/views/LabView";
import { PasalView } from "@/components/views/PasalView";
import { PengaturanView } from "@/components/views/PengaturanView";
import { seedContent } from "@/lib/content";
import { PREFS_KEY } from "@/lib/constants";

let pathname = "/";
const push = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/app/actions/suggestions", () => ({ submitSuggestion: vi.fn(async () => ({ ok: true })) }));

const content = seedContent();

function app(ui: React.ReactNode) {
  return render(
    <AppProvider content={content}>
      <AppShell>{ui}</AppShell>
    </AppProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  pathname = "/";
  push.mockClear();
  document.documentElement.removeAttribute("style");
});
afterEach(cleanup);

describe("Beranda", () => {
  it("menampilkan hero pasal pertama, statistik 54/0/50, dan 3 pasal pilihan", () => {
    app(<BerandaView />);
    expect(screen.getAllByText(/Udahlah, Tuhan cuman nyuruh/).length).toBeGreaterThan(0);
    const stats = [...document.querySelectorAll(".stat-num")].map((n) => n.textContent);
    expect(stats).toEqual(["54", "0", "50"]);
    expect(document.querySelectorAll(".quotes-grid .quote-card")).toHaveLength(3);
  });

  it("Favorit: tombol hero menyimpan, menaikkan statistik, dan tersimpan di localStorage", async () => {
    const user = userEvent.setup();
    app(<BerandaView />);
    await user.click(screen.getByRole("button", { name: "☆ Favorit" }));
    expect(await screen.findByRole("button", { name: "★ Tersimpan" })).toBeTruthy();
    expect(document.querySelectorAll(".stat-num")[1].textContent).toBe("1");
    await waitFor(() => expect(JSON.parse(localStorage.getItem(PREFS_KEY)!).favs).toEqual([1]));
  });

  it("kartu QR donasi mengikuti pengaturan site (disembunyikan bila qrVisible=false)", () => {
    const hidden = { ...content, site: { ...content.site, qrVisible: false } };
    render(
      <AppProvider content={hidden}>
        <AppShell>
          <BerandaView />
        </AppShell>
      </AppProvider>,
    );
    expect((document.getElementById("creatorQrCard") as HTMLElement).style.display).toBe("none");
  });
});

describe("Pasal", () => {
  it("pencarian dan filter tag menyaring daftar; Favorit kosong menampilkan pesan", async () => {
    const user = userEvent.setup();
    app(<PasalView />);
    expect(document.querySelectorAll(".quotes-grid .quote-card")).toHaveLength(54);

    await user.type(screen.getByLabelText("Cari pasal"), "kuburan");
    const n = document.querySelectorAll(".quotes-grid .quote-card").length;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(54);

    await user.clear(screen.getByLabelText("Cari pasal"));
    await user.click(screen.getByRole("button", { name: "★ Favorit" }));
    expect(screen.getByText("Tidak ada pasal yang cocok.")).toBeTruthy();
  });

  it("tombol tampilan beralih Kartu ↔ Ringkas", async () => {
    const user = userEvent.setup();
    app(<PasalView />);
    await user.click(screen.getByRole("button", { name: "Tampilan: Kartu" }));
    expect(document.querySelector(".compact-list")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tampilan: Ringkas" })).toBeTruthy();
  });

  it("Mode Aman menyensor pasal 18+ dan klik membuka sensor", async () => {
    const withNsfw = { ...content, quotes: content.quotes.map((q, i) => (i === 0 ? { ...q, nsfw: true } : q)) };
    const user = userEvent.setup();
    render(
      <AppProvider content={withNsfw}>
        <AppShell>
          <PasalView />
        </AppShell>
      </AppProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Tampilan Baca" }));
    await user.click(screen.getByRole("button", { name: "Nonaktif" }));
    const censored = document.querySelector(".quote-text.censored") as HTMLElement;
    expect(censored).toBeTruthy();
    await user.click(censored);
    expect(document.querySelector(".quote-text.censored.revealed")).toBeTruthy();
  });
});

describe("Tema, huruf, preferensi", () => {
  it("mengubah tema & ukuran huruf menerapkan atribut <html> dan menyimpannya", async () => {
    const user = userEvent.setup();
    app(<PengaturanView />);
    await user.click(screen.getByRole("button", { name: "Kertas Hangat" }));
    await user.click(screen.getByRole("button", { name: "Besar" }));
    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("paper"));
    expect(document.documentElement.style.fontSize).toBe("18.5px");
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY)!);
    expect(saved).toMatchObject({ theme: "paper", font: "lg" });
  });

  it("memigrasi favorit & preferensi dari kunci localStorage HTML lama (v5.4.3)", async () => {
    localStorage.setItem("kitabresbob_v543_state", JSON.stringify({ theme: "light", font: "sm", favs: [3, 7], safeMode: true, quotes: [] }));
    app(<BerandaView />);
    await waitFor(() => expect(document.querySelectorAll(".stat-num")[1].textContent).toBe("2"));
    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("light"));
  });

  it("Reset Default mengosongkan favorit dan preferensi", async () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: "light", font: "lg", safeMode: false, favs: [1, 2] }));
    const user = userEvent.setup();
    app(<PengaturanView />);
    await user.click(screen.getByRole("button", { name: "Reset Default" }));
    await user.click(screen.getByRole("button", { name: "Ya, Reset Default" }));
    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("dark"));
  });
});

describe("Spotlight, navigasi, dan Admin tersembunyi", () => {
  it("Ctrl+K membuka Spotlight; memilih hasil menuju Beranda; Esc menutup", async () => {
    const user = userEvent.setup();
    app(<PasalView />);
    await user.keyboard("{Control>}k{/Control}");
    const overlay = document.getElementById("spotlightOverlay")!;
    expect(overlay.classList.contains("open")).toBe(true);
    await user.type(within(overlay).getByPlaceholderText(/Cari pasal, kutipan/), "kuburan");
    await user.click(within(overlay).getAllByRole("button")[0]);
    expect(push).toHaveBeenCalledWith("/");
    await user.keyboard("{Escape}");
    expect(overlay.classList.contains("open")).toBe(false);
  });

  it("navigasi desktop & mobile menandai halaman aktif", () => {
    pathname = "/galeri";
    app(<PasalView />);
    expect(document.querySelector('.nav-btn.active')?.textContent).toBe("Galeri");
    expect(document.querySelector(".mob-btn.active")?.getAttribute("data-view")).toBe("galeri");
  });

  it("ketuk footer 4× membuka /admin; ikon gembok adalah tautan ke /admin", async () => {
    const user = userEvent.setup();
    app(<PengaturanView />);
    const footer = screen.getByText(/Arsip Independen v5\.4\.4/);
    for (let i = 0; i < 4; i++) await user.click(footer);
    expect(push).toHaveBeenCalledWith("/admin");
    expect(screen.getByLabelText("Admin CMS").getAttribute("href")).toBe("/admin");
  });
});

describe("Lab", () => {
  it("Tes Mentalitas: 5 pertanyaan → hasil, lalu 'Ulangi Tes' memulai soal baru", async () => {
    const user = userEvent.setup();
    app(<LabView />);
    await user.click(screen.getByRole("tab", { name: "Tes Mentalitas" }));
    for (let i = 1; i <= 5; i++) {
      expect(await screen.findByText(`Pertanyaan ${i} dari 5`)).toBeTruthy();
      const opts = document.querySelectorAll("#quizContainer .grid button");
      expect(opts).toHaveLength(4);
      await user.click(opts[0]);
    }
    expect(await screen.findByText("Hasil Tes Mentalitas")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Ulangi Tes (Soal Baru)" }));
    expect(await screen.findByText("Pertanyaan 1 dari 5")).toBeTruthy();
  });

  it("Kamus: 18 entri, pencarian menyaring; Sejarah: 5 era", async () => {
    const user = userEvent.setup();
    app(<LabView />);
    await user.click(screen.getByRole("tab", { name: "Acak & Kamus" }));
    expect(document.querySelectorAll(".quotes-grid .liquid-card")).toHaveLength(18);
    await user.type(screen.getByLabelText("Cari istilah"), "waiting");
    expect(document.querySelectorAll(".quotes-grid .liquid-card")).toHaveLength(1);
    await user.click(screen.getByRole("tab", { name: "Sejarah" }));
    expect(document.querySelectorAll(".tl-item")).toHaveLength(5);
  });

  it("Studio: dropdown kutipan memilih pasal dan template dapat diacak", async () => {
    const user = userEvent.setup();
    app(<LabView />);
    const trigger = document.querySelectorAll(".lg-dropdown-trigger")[1] as HTMLElement; // pemicu kutipan
    await user.click(trigger);
    const menu = document.getElementById("quotePortal")!;
    expect(menu.classList.contains("open")).toBe(true);
    await user.type(within(menu).getByLabelText("Cari pasal"), "Pasal 2 Ayat 2");
    await user.click(within(menu).getAllByRole("option")[0]);
    expect(menu.classList.contains("open")).toBe(false);
    expect(document.querySelectorAll(".lg-dropdown-trigger .badge")[0].textContent).toBe("Pasal 2 Ayat 2");
  });
});

describe("Usulan pasal", () => {
  it("mengirim usulan lewat server action dan menutup sheet", async () => {
    const { submitSuggestion } = await import("@/app/actions/suggestions");
    const user = userEvent.setup();
    app(<PasalView />);
    await user.click(screen.getByRole("button", { name: "+ Usulan Pasal" }));
    const sheet = document.getElementById("submitSheet") ?? document.querySelector(".overlay.open")!;
    await user.type(within(sheet as HTMLElement).getByPlaceholderText("Tulis teks sabda di sini..."), "Usulan uji dari pengunjung");
    await user.click(within(sheet as HTMLElement).getByRole("button", { name: "Kirim Usulan" }));
    await waitFor(() => expect(submitSuggestion).toHaveBeenCalledWith(expect.objectContaining({ text: "Usulan uji dari pengunjung", source: "Komunitas", tag: "Mentalitas", nsfw: false })));
    await waitFor(() => expect(document.querySelectorAll(".overlay.open")).toHaveLength(0));
  });
});
