"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="error-card card" role="alert">
      <h2>Something went wrong</h2>
      <p>
        CardPin hit an unexpected error.
        {error?.digest ? ` (Reference: ${error.digest})` : ""}
      </p>
      <button type="button" className="dev-submit-btn" onClick={reset}>
        Reload
      </button>
    </div>
  );
}
