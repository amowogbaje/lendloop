"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap">
      <h1 className="h-md">That page didn&rsquo;t load</h1>
      <p className="muted">Check your connection, then try again.</p>
      <button className="btn primary" onClick={reset}>
        Reload this page
      </button>
    </main>
  );
}
