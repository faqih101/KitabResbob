import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="app-main">
      <section className="view active">
        <div className="liquid-card hero-card text-center">
          <span className="badge">404</span>
          <blockquote className="hero-quote">Halaman tidak ditemukan.</blockquote>
          <div className="hero-actions justify-center">
            <Link href="/" className="btn-primary">
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
