export function createToken(subject, ttlMs) {
  return {
    subject,
    expiresAtMs: Date.now() + ttlMs,
  };
}

export function isTokenExpired(token) {
  return Date.now() >= token.expiresAtMs;
}
