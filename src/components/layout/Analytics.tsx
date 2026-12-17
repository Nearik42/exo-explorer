import Script from "next/script";

// Privacy-friendly analytics (Plausible — cookieless, no personal profiles).
// Env-gated: renders nothing at all until NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set,
// so nothing tracks until the variable is set in the server environment.
export function Analytics() {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (!domain) return null;

  return (
    <Script
      defer
      data-domain={domain}
      src="https://plausible.io/js/script.js"
      strategy="afterInteractive"
    />
  );
}
