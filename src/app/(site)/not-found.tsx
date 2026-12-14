import Link from "next/link";

export default function NotFound() {
  return (
    <section className="view active">
      <div className="liquid-card hero-card text-center">
        <span className="badge">404</span>
        <blockquote className="hero-quote">Pasal yang kamu cari tidak ada di arsip.</blockquote>
        <div className="hero-actions justify-center">
          <Link href="/" className="btn-primary">
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </section>
  );
}
