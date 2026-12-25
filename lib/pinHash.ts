// Edge-trygg (Web Crypto) – brukes både av proxy.ts (middleware) og PIN-APIet.
// Cookien er PIN-en signert med OKT_HEMMELIGHET (HMAC-SHA256). En ren hash av
// fire siffer holder ikke: da kan alle 10 000 cookiene regnes ut og prøves
// direkte, utenom sperren i lib/pinSperre.ts.
export const PIN_COOKIE = "amerikaner_auth";

export async function hashPin(pin: string): Promise<string> {
  const hemmelighet = process.env.OKT_HEMMELIGHET;
  if (!hemmelighet || hemmelighet.length < 32) {
    throw new Error("OKT_HEMMELIGHET mangler eller er for kort. Sett den i .env (openssl rand -hex 32).");
  }
  const enc = new TextEncoder();
  const nokkel = await crypto.subtle.importKey(
    "raw", enc.encode(hemmelighet), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", nokkel, enc.encode(`amerikaner:${pin}`));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
