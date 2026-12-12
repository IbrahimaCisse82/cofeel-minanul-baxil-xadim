import { describe, it, expect } from "vitest";
import { hasPermission, canSuperviseEnhanced, PERMISSIONS_MATRIX } from "@/types/permissions";
import type { EventRow } from "@/types/cofeel";

describe("permissions", () => {
  describe("hasPermission", () => {
    it("super_admin has all permissions", () => {
      const perms = Object.keys(PERMISSIONS_MATRIX.super_admin) as (keyof typeof PERMISSIONS_MATRIX.super_admin)[];
      perms.forEach((p) => {
        expect(hasPermission("super_admin", p)).toBe(true);
      });
    });

    it("taloube cannot validate contributions", () => {
      expect(hasPermission("taloube", "validateAsCollector")).toBe(false);
      expect(hasPermission("taloube", "validateAsSupervisor")).toBe(false);
    });

    it("dieuwrigne can validate as collector", () => {
      expect(hasPermission("dieuwrigne", "validateAsCollector")).toBe(true);
    });

    it("admin can manage exchange rate", () => {
      expect(hasPermission("admin", "manageExchangeRate")).toBe(true);
    });

    it("taloube can contribute", () => {
      expect(hasPermission("taloube", "contribute")).toBe(true);
    });
  });

  describe("canSuperviseEnhanced", () => {
    it("returns true for event supervisor", () => {
      const event = { supervisor_id: "p1", collector_id: "p2" } as EventRow;
      expect(canSuperviseEnhanced("p1", "dieuwrigne", event)).toBe(true);
    });

    it("returns true for dieuwrigne_universelle regardless", () => {
      const event = { supervisor_id: "p2", collector_id: "p3" } as EventRow;
      expect(canSuperviseEnhanced("p1", "dieuwrigne_universelle", event)).toBe(true);
    });

    it("returns false for taloube", () => {
      const event = { supervisor_id: "p2", collector_id: "p3" } as EventRow;
      expect(canSuperviseEnhanced("p1", "taloube", event)).toBe(false);
    });
  });
});
