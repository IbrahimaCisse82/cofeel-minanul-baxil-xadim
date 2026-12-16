import { describe, expect, it } from "vitest";
import { escapeCsvCell, serializeCsv } from "@/lib/csv";

describe("export CSV sécurisé", () => {
  it.each(["=HYPERLINK(\"https://example.test\")", "+CMD", "-2+3", "@SUM(A1:A2)"])(
    "neutralise le préfixe de formule %s",
    (value) => {
      expect(escapeCsvCell(value)).toBe(`"'${value.replace(/"/g, '""')}"`);
    },
  );

  it("neutralise une formule précédée d'espaces", () => {
    expect(escapeCsvCell("  =1+1")).toBe("\"'  =1+1\"");
  });

  it("échappe les guillemets, séparateurs et sauts de ligne", () => {
    expect(serializeCsv([["Nom", "Note"], ["Alice; Admin", 'Il a dit "oui"\nMerci']]))
      .toBe("\"Nom\";\"Note\"\r\n\"Alice; Admin\";\"Il a dit \"\"oui\"\"\nMerci\"");
  });

  it("conserve une valeur texte ordinaire sans ajouter de préfixe", () => {
    expect(escapeCsvCell("Aminata Diop")).toBe('"Aminata Diop"');
  });
});
