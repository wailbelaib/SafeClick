export type RiskLevel = "low" | "medium" | "high";

export type SignalStatus = "ok" | "warn" | "alert";

export interface ScanSignal {
  id: string;
  label: string;
  status: SignalStatus;
  detail: string;
}

export interface ScanResult {
  url: string;
  hostname: string;
  protocol: "http:" | "https:";
  riskLevel: RiskLevel;
  riskLabel:
    | "No obvious warning signs"
    | "Some details deserve a closer look"
    | "Threat indicators found";
  summary: string;
  signals: ScanSignal[];
  checkedAt: string;
}

const MAX_URL_LENGTH = 2048;

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower === "::"
  ) {
    return true;
  }

  // IPv6 private/link-local ranges
  if (/^(fc|fd|fe80)/i.test(lower)) {
    return true;
  }

  // IPv4 private/loopback/link-local ranges
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }

  return false;
}

function isRawIpAddress(hostname: string): boolean {
  const cleaned = hostname.replace(/^\[|\]$/g, "");
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(cleaned)) {
    return true;
  }
  if (cleaned.includes(":")) {
    return true;
  }
  return false;
}

export function validateSubmittedUrl(rawInput: unknown):
  | { ok: true; parsed: URL; raw: string }
  | { ok: false; error: string } {
  if (typeof rawInput !== "string") {
    return { ok: false, error: "Please enter a valid web address." };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: "Please paste a link before scanning." };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      error: `That link is too long. Please keep it under ${MAX_URL_LENGTH} characters.`
    };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      error: "Please include http:// or https:// at the beginning of the link."
    };
  }

  // Reject embedded credentials explicitly before relying on URL parsing
  const withoutScheme = trimmed.replace(/^https?:\/\//i, "");
  const authorityPart = withoutScheme.split(/[/?#]/)[0] ?? "";
  if (authorityPart.includes("@")) {
    return {
      ok: false,
      error:
        "Links with embedded login credentials (user@host) are rejected for safety because they can disguise the real destination."
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: "That doesn’t look like a valid URL. Check for typos or extra spaces."
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "Only http:// and https:// links are supported."
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "Embedded credentials in URLs are not allowed."
    };
  }

  if (!parsed.hostname) {
    return {
      ok: false,
      error: "The link is missing a valid domain name."
    };
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return {
      ok: false,
      error: "Local or private network addresses cannot be scanned."
    };
  }

  return { ok: true, parsed, raw: trimmed };
}

export function analyzeUrl(parsed: URL, originalInput: string): ScanResult {
  const signals: ScanSignal[] = [];
  let score = 0;

  const hostname = parsed.hostname.toLowerCase();
  const fullPathAndQuery = `${parsed.pathname}${parsed.search}${parsed.hash}`;

  // 1. Protocol (HTTPS vs HTTP)
  if (parsed.protocol === "https:") {
    signals.push({
      id: "protocol",
      label: "Encrypted connection (HTTPS)",
      status: "ok",
      detail:
        "Uses HTTPS to encrypt traffic in transit. Note that malicious sites can still use HTTPS."
    });
  } else {
    score += 2;
    signals.push({
      id: "protocol",
      label: "Unencrypted connection (HTTP)",
      status: "warn",
      detail:
        "Uses plain HTTP without encryption. Information entered on this page could be intercepted."
    });
  }

  // 2. Raw IP address instead of domain
  if (isRawIpAddress(hostname)) {
    score += 3;
    signals.push({
      id: "raw-ip",
      label: "Raw IP address detected",
      status: "alert",
      detail:
        "Points directly to a numeric IP address instead of a recognizable domain name—a common tactic in suspicious links."
    });
  } else {
    signals.push({
      id: "raw-ip",
      label: "Standard domain name",
      status: "ok",
      detail: "Uses a domain name rather than a raw numeric IP address."
    });
  }

  // 3. Punycode / encoded domain characters
  if (hostname.includes("xn--") || /[^\x20-\x7e]/.test(hostname)) {
    score += 3;
    signals.push({
      id: "punycode",
      label: "Punycode or encoded domain characters",
      status: "alert",
      detail:
        "Contains internationalized or encoded characters (xn--) that can sometimes impersonate familiar domains."
    });
  } else {
    signals.push({
      id: "punycode",
      label: "No encoded domain characters",
      status: "ok",
      detail: "The domain uses standard plain ASCII characters."
    });
  }

  // 4. Subdomain chain depth
  const domainParts = isRawIpAddress(hostname) ? [] : hostname.split(".").filter(Boolean);
  const subdomainCount = Math.max(0, domainParts.length - 2);
  if (subdomainCount >= 3 || hostname.length > 60) {
    score += 2;
    signals.push({
      id: "subdomains",
      label: "Unusually long subdomain chain",
      status: "warn",
      detail: `Has ${subdomainCount} subdomains (${hostname.length} characters). Long chains are sometimes used to hide the real registered domain.`
    });
  } else {
    signals.push({
      id: "subdomains",
      label: "Normal subdomain length",
      status: "ok",
      detail: "The domain structure does not show excessive nesting."
    });
  }

  // 5. @ symbol obscuring destination in path/query
  if (fullPathAndQuery.includes("@") || originalInput.includes("%40")) {
    score += 2;
    signals.push({
      id: "at-symbol",
      label: "@ symbol present in link",
      status: "warn",
      detail:
        "An @ symbol or encoded %40 appears in the URL. Always double-check the actual domain before the first slash."
    });
  } else {
    signals.push({
      id: "at-symbol",
      label: "No @ obfuscation symbol",
      status: "ok",
      detail: "No @ character was found trying to obscure the destination."
    });
  }

  // 6. Excessive percent-encoding or very long URL
  const encodedMatches = originalInput.match(/%[0-9a-fA-F]{2}/g) ?? [];
  if (originalInput.length > 180 || encodedMatches.length > 6) {
    score += 1;
    signals.push({
      id: "encoding",
      label: "Heavy URL encoding or length",
      status: "warn",
      detail:
        "This link is unusually long or contains many percent-encoded characters, which can make it harder to inspect at a glance."
    });
  }

  let riskLevel: RiskLevel;
  let riskLabel: ScanResult["riskLabel"];
  let summary: string;

  if (score >= 4) {
    riskLevel = "high";
    riskLabel = "Threat indicators found";
    summary =
      "Several structural signals commonly associated with deceptive or risky links were detected. Avoid opening this link unless you independently verify the sender.";
  } else if (score >= 2) {
    riskLevel = "medium";
    riskLabel = "Some details deserve a closer look";
    summary =
      "This link has one or more unusual traits. Confirm the domain name carefully and make sure you trust where it came from before opening.";
  } else {
    riskLevel = "low";
    riskLabel = "No obvious warning signs";
    summary =
      "No common structural red flags stood out in this link. Even so, a low-risk check is not a guarantee that the destination is safe.";
  }

  return {
    url: originalInput,
    hostname,
    protocol: parsed.protocol as "http:" | "https:",
    riskLevel,
    riskLabel,
    summary,
    signals,
    checkedAt: new Date().toISOString()
  };
}
