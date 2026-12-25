import { beforeEach, describe, expect, it } from "vitest";
import { MAKS_PER_IP, MAKS_SAMLET, sjekkPin, VINDU_IP_MS, VINDU_SAMLET_MS } from "./pinSperre";

const T = 1_000_000_000_000;
beforeEach(() => {
  (globalThis as { pinFeil?: unknown }).pinFeil = undefined;
});

describe("sjekkPin", () => {
  it("godtar riktig PIN og avviser feil og ugyldige verdier", () => {
    expect(sjekkPin("1234", "1234", "a", T)).toBe("ok");
    for (const v of ["0000", "", undefined, null, 1234, {}]) {
      expect(sjekkPin(v, "1234", String(v), T)).toBe("feil");
    }
  });

  it("sperrer IP-en etter grensen, også for riktig PIN, og slipper opp etterpå", () => {
    for (let i = 0; i < MAKS_PER_IP; i++) expect(sjekkPin("0", "1234", "a", T)).toBe("feil");
    expect(sjekkPin("1234", "1234", "a", T)).toBe("sperret");
    expect(sjekkPin("1234", "1234", "b", T)).toBe("ok");
    expect(sjekkPin("1234", "1234", "a", T + VINDU_IP_MS)).toBe("ok");
  });

  it("sperrer samlet når mange IP-er gjetter", () => {
    for (let i = 0; i < MAKS_SAMLET; i++) expect(sjekkPin("0", "1234", `ip${i}`, T)).toBe("feil");
    expect(sjekkPin("1234", "1234", "ny", T)).toBe("sperret");
    expect(sjekkPin("1234", "1234", "ny", T + VINDU_SAMLET_MS)).toBe("ok");
  });

  it("riktig PIN nullstiller bare egen IP", () => {
    for (let i = 0; i < 4; i++) sjekkPin("0", "1234", "a", T);
    for (let i = 0; i < 5; i++) sjekkPin("0", "1234", "b", T);
    expect(sjekkPin("1234", "1234", "a", T)).toBe("ok");
    expect(sjekkPin("0", "1234", "a", T)).toBe("feil");
    expect(sjekkPin("1234", "1234", "b", T)).toBe("sperret");
  });
});
