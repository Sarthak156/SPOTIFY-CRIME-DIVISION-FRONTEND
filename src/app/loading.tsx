export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center font-mono text-green-400">
      <div className="panel rounded-2xl px-8 py-6 shadow-glow">
        <p className="text-xs uppercase tracking-[0.45em] text-green-300/80">Classified loading sequence</p>
        <h1 className="mt-4 text-2xl font-bold text-green-200">Initializing federal surveillance grid</h1>
        <p className="mt-3 text-sm text-green-300/70">
          Querying discography, assembling dossier, and pretending this is not an overreaction.
          <span className="blink">_</span>
        </p>
      </div>
    </main>
  );
}
