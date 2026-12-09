// The address a table's QR code opens. The QR is printed once and stuck on the table, so
// this must be the FINAL public address of the site, not localhost.
//
// Set VITE_PUBLIC_SITE_URL (for example https://restora.example) when building for real.
// Without it we fall back to the address of the page you are looking at right now.

export function siteUrl() {
  const configured = import.meta.env.VITE_PUBLIC_SITE_URL;
  return (configured || window.location.origin).replace(/\/+$/, "");
}

// The link stored inside a table's QR code.
export function tableUrl(code) {
  return `${siteUrl()}/t/${encodeURIComponent(code)}`;
}

// True while the address is only reachable from this computer. A QR code made from such
// an address would be useless on a customer's phone.
export function siteIsLocal() {
  try {
    const { hostname } = new URL(siteUrl());
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return true; // not a valid address at all: also not fit to print
  }
}
