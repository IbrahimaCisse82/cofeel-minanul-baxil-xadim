import { describe, it, expect } from "vitest";
import { eurToFcfa, DEFAULT_EUR_FCFA_RATE } from "@/hooks/cofeel/useExchangeRateData";

describe("eurToFcfa", () => {
  it("convertit à la parité fixe et arrondit au franc", () => {
    expect(eurToFcfa(50, DEFAULT_EUR_FCFA_RATE)).toBe(32798);
    expect(eurToFcfa(1, DEFAULT_EUR_FCFA_RATE)).toBe(656);
  });

  it("utilise le taux fourni", () => {
    expect(eurToFcfa(100, 650)).toBe(65000);
  });

  it("renvoie 0 pour un montant ou un taux invalide", () => {
    expect(eurToFcfa(0, 655.957)).toBe(0);
    expect(eurToFcfa(-5, 655.957)).toBe(0);
    expect(eurToFcfa(10, 0)).toBe(0);
  });
});
