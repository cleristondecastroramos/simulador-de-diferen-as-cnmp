import { describe, it, expect } from "vitest";
import {
  calcular,
  parseContracheques,
  splitLinha,
  tipoArquivo,
  centavos,
  exportCSV,
  parseCSV,
  todasCategorias,
  CATEGORIAS,
  type Cenario,
  type Linha,
} from "../lib/simulador";

// Dados fictícios. Valores esperados calculados à mão pelas fórmulas do modelo.
const zeros = Object.fromEntries(CATEGORIAS.map((c) => [c.key, 0])) as Linha["ind"];
const r: Linha = {
  competencia: "mai/2026",
  matricula: "1",
  nome: "Fulano",
  situacao: "Ativo",
  faz_jus: true,
  G: 10000,
  H: 1000,
  I: 0,
  J: 0,
  K: 1500,
  L: 2000,
  M: 1500,
  O: 0,
  P: 0.15,
  Q: 0.2,
  N: 46366.19,
  ind: { ...zeros, ind_licenca_premio: 1000, ind_auxilio_saude: 500 },
  ref: null,
};
const base: Cenario = {
  folga: false,
  limite: "nenhum",
  teto: 46366.19,
  contaGecjao: true,
  categorias: todasCategorias(),
};

describe("modelo (colunas R a Y)", () => {
  // R = 11000; S = 0,15 × 11000 = 1650; T = R = 11000; U = 0,2 × 11000 = 2200; V = 150; W = 200
  it("sem limites: V + W", () => {
    const x = calcular(r, base);
    expect(x.V).toBeCloseTo(150, 9);
    expect(x.W).toBeCloseTo(200, 9);
    expect(x.T).toBeCloseTo(x.R, 9);
    expect(x.valor).toBe(350);
    expect(x.limitadoPor).toBeNull();
  });
  it("teto menor limita a base da GECJAO", () => {
    // R = T = min(11000; 10500) = 10500 → S = 1575, V = 75; U = 2100, W = 100
    expect(calcular(r, { ...base, teto: 10500 }).valor).toBe(175);
  });
  it("limita à folga do teto", () => {
    // X = 14800 − (10000 + 1000 + 1500 + 2000) = 300 < 350
    const x = calcular(r, { ...base, teto: 14800, folga: true });
    expect(x.valor).toBe(300);
    expect(x.limitadoPor).toBe("folga");
  });
  it("sem direito à GECJAO, a diferença negativa vira zero", () => {
    expect(calcular({ ...r, faz_jus: false }, base).valor).toBe(0);
  });
  it("aposentado sem paridade: PVTAC sobre o subsídio", () => {
    // S = 0,15 × 10000 = 1500 → V = 0
    expect(calcular({ ...r, situacao: "Aposentado sem paridade" }, base).V).toBeCloseTo(0, 9);
  });
});

describe("limite de 35%", () => {
  it("com todas as indenizações: espaço = 3500 − (2000 + 1500) = 0", () => {
    const x = calcular(r, { ...base, limite: "subsidio" });
    expect(x.valor).toBe(0);
    expect(x.limitadoPor).toBe("35%");
  });
  it("sem a licença-prêmio: espaço = 3500 − 2500 = 1000, não limita", () => {
    const c = {
      ...base,
      limite: "subsidio" as const,
      categorias: { ...todasCategorias(), ind_licenca_premio: false },
    };
    expect(calcular(r, c).valor).toBe(350);
  });
  it("limite parcial: espaço = 3500 − (2000 + 1200) = 300", () => {
    const r2 = { ...r, M: 1200, ind: { ...r.ind, ind_licenca_premio: 0, ind_auxilio_saude: 1200 } };
    expect(calcular(r2, { ...base, limite: "subsidio" }).valor).toBe(300);
  });
  it("sem contar a GECJAO: espaço = 3500 − 1500 = 2000", () => {
    expect(calcular(r, { ...base, limite: "subsidio", contaGecjao: false }).valor).toBe(350);
  });
  it("35% do teto: espaço = 16228,17 − 3500", () => {
    expect(calcular(r, { ...base, limite: "teto" }).valor).toBe(350);
    expect(
      calcular(
        { ...r, M: 14000, ind: { ...r.ind, ind_licenca_premio: 13500 } },
        { ...base, limite: "teto" },
      ).valor,
    ).toBe(228.17);
  });
});

describe("arredondamento", () => {
  it("meio centavo para cima", () => {
    expect(centavos(0.125)).toBe(0.13);
    expect(centavos(1.005)).toBe(1.01);
    expect(centavos(2.675)).toBe(2.68);
    expect(centavos(2.6749)).toBe(2.67);
  });
});

describe("arquivo", () => {
  const cab =
    "competencia;matricula;nome;situacao;faz_jus_gecjao;subsidio;ats;outras_rem;gaju;pvtac_paga;gecjao_paga;verbas_ind;teto;pago_outro_orgao;aliq_pvtac;aliq_gecjao;" +
    CATEGORIAS.map((c) => c.key).join(";") +
    ";ref_dif_nao";
  const lin =
    "mai/2026;1;Fulano;Ativo;Sim;10000,00;1000,00;0,00;0,00;1500,00;2000,00;1500,00;46366,19;0,00;0,1500000000;0,2000000000;1000,00;0,00;0,00;0,00;500,00;0,00;0,00;0,00;350,000000";
  it("lê o dados_simulador.csv", () => {
    const [x] = parseCSV("﻿" + cab + "\r\n" + lin + "\r\n");
    expect(x!.G).toBe(10000);
    expect(x!.P).toBe(0.15);
    expect(x!.ind.ind_licenca_premio).toBe(1000);
    expect(x!.ref).toBe(350);
    expect(calcular(x!, base).valor).toBe(350);
  });
  it("teto proporcional na linha: segue o teto do cenário na mesma proporção", () => {
    // Inativo fictício com 27 de 31 dias: teto da linha = 46366,19 × 27/31 = 40383,46.
    // Proventos 36000 + irredutibilidade 10000 = 46000 → R = 40383,46; S = 0,35 × 40383,46 = 14134,21; V = 14134,21 − 12000
    const inat =
      "mai/2026;2;Beltrano;Inativo;Não;36000,00;10000,00;0,00;0,00;12000,00;0,00;0,00;40383,46;0,00;0,3500000000;0,0000000000;0,00;0,00;0,00;0,00;0,00;0,00;0,00;0,00;2134,211000";
    const [a, b] = parseCSV(
      cab + "\n" + lin + "\n" + lin.replace(";1;Fulano;", ";3;Sicrano;") + "\n" + inat,
    );
    expect(a!.fatorTeto).toBe(1);
    const x = parseCSV(cab + "\n" + lin + "\n" + lin + "\n" + inat)[2]!;
    expect(x.fatorTeto).toBeCloseTo(40383.46 / 46366.19, 12);
    expect(calcular(x, base).R).toBeCloseTo(40383.46, 6);
    expect(calcular(x, base).valor).toBe(2134.21);
    // teto do cenário reduzido em 10%: o teto da linha cai na mesma proporção
    expect(calcular(x, { ...base, teto: 46366.19 * 0.9 }).R).toBeCloseTo(40383.46 * 0.9, 6);
    expect(b!.fatorTeto).toBe(1);
  });
  it("recusa arquivo no formato antigo", () => {
    expect(() => parseCSV("competencia;matricula;nome\nmai/2026;1;X")).toThrow(/Colunas ausentes/);
  });
  it("recusa tipos de indenização que não somam verbas_ind", () => {
    expect(() =>
      parseCSV(cab + "\n" + lin.replace(";1500,00;46366,19", ";1600,00;46366,19")),
    ).toThrow(/não somam/);
  });
  it("exporta por competência e nome, só valores > 0", () => {
    const a = { ...r, nome: "Beltrano", competencia: "jun/2026" };
    const b = { ...r, nome: "Ciclano" };
    const out = exportCSV([
      { r: a, v: 10.5 },
      { r: b, v: 0 },
      { r, v: 1234.56 },
    ]).split("\r\n");
    expect(out).toEqual([
      "﻿matricula;nome;competencia;rubrica;descricao;valor",
      "1;Fulano;mai/2026;Ofício CNMP 57/2026;Ofício 57/2026 CNMP;1234,56",
      "1;Beltrano;jun/2026;Ofício CNMP 57/2026;Ofício 57/2026 CNMP;10,50",
    ]);
  });
});

describe("contracheques", () => {
  const cab =
    "competencia;matricula;codigo;descricao;qtde;proventos;descontos;classificacao;categoria_ind;competencia_considerada";
  const txt =
    "\uFEFF" +
    cab +
    "\r\n" +
    "set/2026;1;09301;PVTAC - DIFERENÇA;30;1987,66;0,00;pvtac_paga;;ago/2026\r\n" +
    'jul/2026;1;01400;"COMPLEMENTO : A; B";25;1602,95;0,00;outras_remuneratorias;;jul/2026\r\n';
  it("separa campos entre aspas com ponto e vírgula", () => {
    expect(splitLinha('a;"b; c";"d ""e""";f')).toEqual(["a", "b; c", 'd "e"', "f"]);
  });
  it("identifica o tipo de arquivo pelo cabeçalho", () => {
    expect(tipoArquivo(txt)).toBe("contracheques");
    expect(tipoArquivo("competencia;matricula;aliq_pvtac\n")).toBe("dados");
    expect(tipoArquivo("x;y\n1;2")).toBeNull();
  });
  it("lê as rubricas, inclusive a competência considerada", () => {
    const [a, b] = parseContracheques(txt);
    expect(a).toMatchObject({
      codigo: "09301",
      proventos: 1987.66,
      competencia_considerada: "ago/2026",
    });
    expect(b).toMatchObject({
      descricao: "COMPLEMENTO : A; B",
      qtde: 25,
      classificacao: "outras_remuneratorias",
    });
  });
  it("o cálculo expõe as parcelas devidas", () => {
    const x = calcular(r, base);
    expect(x.S).toBeCloseTo(1650, 9);
    expect(x.U).toBeCloseTo(2200, 9);
    expect(x.R).toBe(11000);
    expect(x.T).toBe(11000);
  });
});
