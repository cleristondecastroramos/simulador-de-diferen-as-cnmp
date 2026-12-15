import { describe, it, expect } from "vitest";
import { valorAPagar, type Linha } from "../lib/simulador";
const r: Linha = { competencia: "mai/2026", matricula: "1", nome: "X", subsidio: 10000, gecjao_paga: 2000, verbas_ind: 1000, dif_pvtac: 600, dif_gecjao: 500, folga_teto: 800 };
describe("valorAPagar", () => {
  it("sem limites soma as diferenças", () => expect(valorAPagar(r, { folga: false, limite: "nenhum", teto: 46366.19 })).toBe(1100));
  it("limita à folga do teto", () => expect(valorAPagar(r, { folga: true, limite: "nenhum", teto: 46366.19 })).toBe(800));
  it("limita a 35% do subsídio", () => expect(valorAPagar(r, { folga: false, limite: "subsidio", teto: 46366.19 })).toBe(500));
  it("limita a 35% do teto", () => expect(valorAPagar({ ...r, verbas_ind: 14000 }, { folga: false, limite: "teto", teto: 46366.19 })).toBe(228.17));
  it("nunca negativo", () => expect(valorAPagar({ ...r, dif_pvtac: -5000 }, { folga: false, limite: "nenhum", teto: 1 })).toBe(0));
});
