"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap">
      <h1>Unable to load this page</h1>
      <button className="btn" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
