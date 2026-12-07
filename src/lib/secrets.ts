/**
 * Secret redaction for chat messages (S1).
 *
 * Pure TypeScript with no DOM or server dependencies, so it can be imported
 * from both the browser client and server-only code. It is a safety net, not
 * a guarantee: a bare password with no surrounding label cannot be detected.
 * Anything it flags is replaced with [redacted] BEFORE the message is saved,
 * so secrets never reach Supabase, the model, or Sentry replays.
 */

export type RedactionKind =
  | "api-key"
  | "private-key"
  | "bot-token"
  | "card-number"
  | "password"
  | "otp-code";

export interface RedactionResult {
  text: string;
  redacted: boolean;
  kinds: RedactionKind[];
}

/** Luhn check: a 13–19 digit run is only treated as a card number if it passes. */
function luhnOk(digits: string): boolean {
  let sum = 0;
  let doubleIt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (doubleIt) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    doubleIt = !doubleIt;
  }
  return digits.length >= 13 && sum % 10 === 0;
}

const CARD_RE = /\b(?:\d[ -]?){13,19}\b/g;
const PRIVATE_KEY_RE = /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/g;
const API_KEY_RE = /\b(?:sk-(?:proj|ant|live)-[A-Za-z0-9_-]{16,}|sk-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,})\b/g;
const BOT_TOKEN_RE = /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/g;
// Keyword-anchored values only: a bare word can never be identified as a secret.
const PASSWORD_RE =
  /(password|passwd|pwd|passcode|api[_-]?key|secret|client[_-]?secret|access[_-]?token|auth[_-]?token)(\s*(?:is|:|=)\s*)(["']?)([^\s"'\n]{4,200})\3/gi;
const OTP_RE =
  /(otp|one-time (?:code|password)|verification code|2fa code|authenticator code|login code)(\D{0,30}?)(\d{4,8})/gi;

/** Scan `text` and replace any detected secret with [redacted]. */
export function redactSecrets(text: string): RedactionResult {
  if (!text) return { text, redacted: false, kinds: [] };
  const kinds = new Set<RedactionKind>();
  let out = text;

  out = out.replace(PRIVATE_KEY_RE, () => {
    kinds.add("private-key");
    return "[redacted private key]";
  });
  out = out.replace(API_KEY_RE, () => {
    kinds.add("api-key");
    return "[redacted]";
  });
  out = out.replace(BOT_TOKEN_RE, () => {
    kinds.add("bot-token");
    return "[redacted]";
  });
  out = out.replace(CARD_RE, (match) => {
    const digits = match.replace(/[ -]/g, "");
    if (!luhnOk(digits)) return match;
    kinds.add("card-number");
    return "[redacted card number]";
  });
  out = out.replace(PASSWORD_RE, (_m, label: string, sep: string, _q: string, _v: string) => {
    kinds.add("password");
    return `${label}${sep}[redacted]`;
  });
  out = out.replace(OTP_RE, (_m, label: string, between: string) => {
    kinds.add("otp-code");
    return `${label}${between}[redacted]`;
  });

  return { text: out, redacted: kinds.size > 0, kinds: [...kinds] };
}

/** True when the text looks like it contains a secret (use for warnings). */
export function containsSecret(text: string): boolean {
  return redactSecrets(text).redacted;
}
