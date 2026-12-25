import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Felles PIN-sjekk med sperre mot gjetting. ALLE steder som sammenligner PIN-en
 * må gå gjennom sjekkPin, ellers er det bare å gjette der sperren mangler.
 *
 * Fire siffer er bare 10 000 muligheter, så det trengs to grenser: per IP, og
 * samlet for alle, slik at mange IP-er ikke hjelper. Den samlede kan stenge for
 * nye innlogginger et døgn under et angrep, men de som alt er inne, merker det
 * ikke. Tellerne ligger i minnet (én serverprosess): omstart nullstiller dem.
 */
export const MAKS_PER_IP = 5;
export const VINDU_IP_MS = 15 * 60 * 1000;
export const MAKS_SAMLET = 100;
export const VINDU_SAMLET_MS = 24 * 60 * 60 * 1000;
export const SPERRET_TEKST = "For mange forsøk. Vent et kvarter.";

type Feilet = { ip: string; tid: number };

// globalThis: ruter og server actions kan få hver sin kopi av modulen.
const globalt = globalThis as unknown as { pinFeil?: Feilet[] };

const hash = (s: string) => createHash("sha256").update(s).digest();

export function sjekkPin(
  oppgitt: unknown,
  riktig: string,
  ip: string,
  naa = Date.now(),
): "ok" | "feil" | "sperret" {
  const feil = (globalt.pinFeil ?? []).filter((f) => naa - f.tid < VINDU_SAMLET_MS);
  globalt.pinFeil = feil;

  const fraIp = feil.filter((f) => f.ip === ip && naa - f.tid < VINDU_IP_MS).length;
  if (fraIp >= MAKS_PER_IP || feil.length >= MAKS_SAMLET) return "sperret";

  if (typeof oppgitt === "string" && timingSafeEqual(hash(oppgitt), hash(riktig))) {
    globalt.pinFeil = feil.filter((f) => f.ip !== ip);
    return "ok";
  }
  feil.push({ ip, tid: naa });
  return "feil";
}

/** Caddy setter X-Forwarded-For selv og forkaster det klienten sender. */
export function klientIp(h: Headers): string {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "ukjent";
}
