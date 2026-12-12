import { describe, it, expect } from "vitest";
import { fmt, pct, isAdmin, canCollect, canSupervise, relTime, today, nowT, type EventRow } from "@/types/cofeel";

describe("cofeel helpers", () => {
  describe("fmt", () => {
    it("formats numbers with F suffix", () => {
      expect(fmt(1000)).toContain("1");
      expect(fmt(1000)).toContain("F");
      expect(fmt(0)).toContain("0");
    });
  });

  describe("pct", () => {
    it("calculates percentage", () => {
      expect(pct(50, 100)).toBe(50);
      expect(pct(100, 100)).toBe(100);
      expect(pct(150, 100)).toBe(100); // capped
    });
    it("returns 0 for zero denominator", () => {
      expect(pct(50, 0)).toBe(0);
    });
  });

  describe("isAdmin", () => {
    it("returns true for admin roles", () => {
      expect(isAdmin("super_admin")).toBe(true);
      expect(isAdmin("admin")).toBe(true);
    });
    it("returns false for non-admin roles", () => {
      expect(isAdmin("taloube")).toBe(false);
      expect(isAdmin("dieuwrigne")).toBe(false);
      expect(isAdmin(undefined)).toBe(false);
    });
  });

  describe("canCollect", () => {
    it("returns true when user is collector", () => {
      const event = { collector_id: "p1" } as EventRow;
      expect(canCollect("p1", event)).toBe(true);
    });
    it("returns false otherwise", () => {
      const event = { collector_id: "p2" } as EventRow;
      expect(canCollect("p1", event)).toBe(false);
    });
  });

  describe("canSupervise", () => {
    it("returns true when user is supervisor", () => {
      const event = { supervisor_id: "p1" } as EventRow;
      expect(canSupervise("p1", event)).toBe(true);
    });
  });

  describe("relTime", () => {
    it("returns 'À l\\'instant' for recent times", () => {
      expect(relTime(new Date().toISOString())).toBe("À l'instant");
    });
    it("returns minutes for recent past", () => {
      const d = new Date(Date.now() - 5 * 60000).toISOString();
      expect(relTime(d)).toBe("5m");
    });
  });

  describe("today", () => {
    it("returns date in YYYY-MM-DD format", () => {
      expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe("nowT", () => {
    it("returns time in HH:MM format", () => {
      expect(nowT()).toMatch(/^\d{2}:\d{2}$/);
    });
  });
});
