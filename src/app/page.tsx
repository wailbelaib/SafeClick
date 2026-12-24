"use client";

import { FormEvent, useRef, useState } from "react";
import { BinaryBackground } from "./components/BinaryBackground";
import type { ScanResult } from "@/lib/url-scanner";

export default function HomePage() {
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const resultRef = useRef<HTMLElement | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError("Please paste a link before scanning.");
      return;
    }

    if (!/^https?:\/\//i.test(trimmed)) {
      setError("Please include http:// or https:// at the beginning of the link.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed })
      });

      const data = (await response.json()) as ScanResult & { error?: string };

      if (!response.ok) {
        setError(data.error || "Unable to scan that link. Please check it and try again.");
        return;
      }

      setResult(data);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
    } catch {
      setError("We couldn’t reach the scanning service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const activeTheme = result?.riskLevel ?? "low";

  return (
    <>
      <div className={`theme-backdrop theme-${activeTheme}`} aria-hidden="true" />
      <BinaryBackground theme={activeTheme} />
      <div className={`page-shell theme-${activeTheme}`}>
        <header className="site-header">
          <a
            href="/"
            className="brand"
            aria-label="SafeClick home"
            onClick={(e) => {
              e.preventDefault();
              setUrlInput("");
              setError(null);
              setResult(null);
              if (window.location.hash) {
                window.history.replaceState(null, "", window.location.pathname);
              }
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 2L4 5.5V11.2C4 16.3 7.4 20.9 12 22C16.6 20.9 20 16.3 20 11.2V5.5L12 2Z"
                  stroke="var(--accent-bright)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M8.5 12L10.8 14.3L15.5 9.5"
                  stroke="var(--accent-bright)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            SafeClick
          </a>
          <nav aria-label="Primary">
            <a href="#how-it-works" className="nav-link">
              How it works
            </a>
          </nav>
        </header>

        <main className="main-content">
          <section className="hero" aria-labelledby="hero-heading">
            <div className="hero-badge">Static link inspection • No account needed</div>
            <h1 id="hero-heading">
              Check before you <span className="ellipsis">…</span>
            </h1>
            <p>
              Paste a suspicious link to inspect common structural warning signs before opening it. SafeClick is the best tool to protect you from phishing or losing your credentials
            </p>
          </section>

          <section className="scanner-card" aria-label="Link scanner">
            <form className="scan-form" onSubmit={handleSubmit} noValidate>
              <label htmlFor="url-field" className="scan-label">
                Link to inspect
              </label>
              <div className="scan-row">
                <input
                  id="url-field"
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  className="url-input"
                  placeholder="https://example.com/path"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (error) setError(null);
                  }}
                  aria-invalid={error ? "true" : "false"}
                  aria-describedby={error ? "scan-error" : "scan-help"}
                />
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="spinner" aria-hidden="true" />
                      Scanning…
                    </>
                  ) : (
                    "Scan link"
                  )}
                </button>
              </div>
              {error ? (
                <p id="scan-error" className="inline-error" role="alert">
                  {error}
                </p>
              ) : (
                <p id="scan-help" className="helper-note">
                  Must begin with <code>http://</code> or <code>https://</code>. Local and private
                  network addresses are rejected.
                </p>
              )}
            </form>
          </section>

          {result && (
            <section
              ref={resultRef}
              className={`result-card risk-${result.riskLevel}`}
              aria-live="polite"
              aria-label="Scan result"
            >
              {result.riskLevel === "low" && (
                <div className="status-banner status-low" role="status">
                  <svg
                    className="status-face-icon low"
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="#06170b"
                      stroke="#4ade80"
                      strokeWidth="3.2"
                    />
                    <circle cx="23" cy="25" r="3.6" fill="#4ade80" />
                    <circle cx="41" cy="25" r="3.6" fill="#4ade80" />
                    <path
                      d="M21 37C24 43.5 40 43.5 43 37"
                      stroke="#4ade80"
                      strokeWidth="3.4"
                      strokeLinecap="round"
                    />
                  </svg>
                  <p className="status-banner-text">Looks clear so far</p>
                </div>
              )}

              {result.riskLevel === "medium" && (
                <div className="status-banner status-medium" role="status">
                  <svg
                    className="status-face-icon medium"
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      fill="#1a1204"
                      stroke="#f59e0b"
                      strokeWidth="3.2"
                    />
                    <path
                      d="M19 22L26 24.5M45 22L38 24.5"
                      stroke="#fcd34d"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <circle cx="23" cy="28" r="3.2" fill="#fcd34d" />
                    <circle cx="41" cy="28" r="3.2" fill="#fcd34d" />
                    <path
                      d="M20 42C22.5 38.5 25.5 45 28 41.5C30.5 38 33.5 45 36 41.5C38.5 38 41.5 44.5 44 41"
                      stroke="#fcd34d"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <p className="status-banner-text">Suspicious — check carefully</p>
                </div>
              )}

              {result.riskLevel === "high" && (
                <div className="danger-banner" role="alert">
                  <svg
                    className="danger-skull-icon"
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M32 6C18.745 6 8 16.297 8 29c0 7.64 3.88 14.41 9.85 18.6.42.3.65.79.65 1.3V54a4 4 0 0 0 4 4h19a4 4 0 0 0 4-4v-5.1c0-.51.23-1 .65-1.3C52.12 43.41 56 36.64 56 29 56 16.297 45.255 6 32 6Z"
                      fill="#1a0607"
                      stroke="#ef4444"
                      strokeWidth="3.2"
                      strokeLinejoin="round"
                    />
                    <circle cx="23" cy="29" r="5.5" fill="#ef4444" />
                    <circle cx="41" cy="29" r="5.5" fill="#ef4444" />
                    <path d="M32 34l-3.2 5.5h6.4L32 34Z" fill="#ef4444" />
                    <path
                      d="M25 49v8M32 49v8M39 49v8"
                      stroke="#ef4444"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </svg>
                  <p className="danger-banner-text">danger never open this</p>
                </div>
              )}

              <div className="result-header">
                <div>
                  <span className="risk-pill">
                    {result.riskLevel === "low"
                      ? "Low signal"
                      : result.riskLevel === "medium"
                      ? "Review carefully"
                      : "High signal"}
                  </span>
                  <h2 className="result-title">{result.riskLabel}</h2>
                  <p className="result-host">{result.hostname}</p>
                </div>
              </div>

              <p className="result-summary">{result.summary}</p>

              <ul className="signals-list">
                {result.signals.map((signal) => (
                  <li key={signal.id} className="signal-item">
                    <span className={`signal-dot ${signal.status}`} aria-hidden="true" />
                    <div>
                      <span className="signal-label">{signal.label}</span>
                      <span className="signal-detail">{signal.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="disclaimer-box">
                These checks are indicators, not proof. A link showing no obvious warning signs
                is not guaranteed to be safe.
              </div>
            </section>
          )}

          <section id="how-it-works" className="how-section" aria-labelledby="how-heading">
            <h2 id="how-heading">How it works</h2>
            <p className="how-subtitle">
              A quick, clear review of a link’s key details.
            </p>
            <div className="steps-grid">
              <article className="step-card">
                <div className="step-number">1</div>
                <h3>Paste a link</h3>
                <p>
                  Enter any <code>http://</code> or <code>https://</code> link you want to check.
                  No signup or account is required.
                </p>
              </article>
              <article className="step-card">
                <div className="step-number">2</div>
                <h3>Review the signals</h3>
                <p>
                  SafeClick inspects the URL for unencrypted HTTP, raw IP addresses, Punycode
                  encoding, long subdomain chains, and obscuring characters.
                </p>
              </article>
              <article className="step-card">
                <div className="step-number">3</div>
                <h3>Choose carefully</h3>
                <p>
                  Use the plain-English indicators to decide your next step. Remember that a
                  low-risk result is never a guarantee of safety.
                </p>
              </article>
            </div>
          </section>
        </main>

        <footer className="site-footer">
          <span>SafeClick — Check before you …</span>
          <span>made by wailbelaib</span>
        </footer>
      </div>

    </>
  );
}
