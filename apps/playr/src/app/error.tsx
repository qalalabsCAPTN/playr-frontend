"use client";

import { useEffect } from "react";
import Link from "next/link";
import { logger } from "@playr/nectar-core";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global Error Boundary caught:", error);
    logger.captureException(error);
  }, [error]);

  return (
    <div className="listing" style={{ minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 24 }}>
      <h2 className="listing__title" style={{ marginBottom: 12 }}>We encountered an issue.</h2>
      <p style={{ color: 'var(--muted)', maxWidth: 420, marginBottom: 28, fontSize: 14 }}>
        Something went wrong loading this page. Try again, or go back to playR.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button type="button" onClick={() => reset()} className="drawer__checkout" style={{ width: 'auto', padding: '14px 28px' }}>
          Try Again
        </button>
        <Link href="/" className="pill pill--ghost" style={{ padding: '14px 28px' }}>
          Go Home
        </Link>
      </div>
    </div>
  );
}
