import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="mx-auto min-h-[calc(100vh-76px)] max-w-4xl px-5 py-20 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">A little about us</p>
      <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight tracking-[-0.055em] text-ink sm:text-6xl">
        The right words make a moment last.
      </h1>
      <p className="mt-6 max-w-2xl text-base leading-8 text-muted">
        Captionly is a simple creative companion for your Instagram posts and Reels. Bring the moment you want to share, add a little context, and find a caption that sounds like you.
      </p>
      <Link href="/" className="mt-9 inline-flex rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent">
        Find your caption
      </Link>
    </main>
  );
}
