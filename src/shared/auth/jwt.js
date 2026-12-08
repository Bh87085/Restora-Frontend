// Reads what is INSIDE a JWT, for display only.
// A JWT is three base64url parts joined by dots: header.payload.signature.
// Decoding is not verifying: anyone can read a token, only the server (which holds
// the secret) can tell whether the signature is genuine.

function decodePart(part) {
  const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return JSON.parse(atob(padded));
}

export function decodeJwt(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    return {
      parts,
      header: decodePart(parts[0]),
      payload: decodePart(parts[1]),
    };
  } catch {
    return null;
  }
}
