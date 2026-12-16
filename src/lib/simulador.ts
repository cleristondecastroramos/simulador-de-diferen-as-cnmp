// Cálculo do modelo "diferença PVTAC e GECJAO" (Ofício-Circular CNMP 57/2026).
// Reproduz as colunas R a Y da planilha-modelo a partir das colunas de entrada (G a Q),
// mais os limites opcionais de folga do teto e de 35% para indenizações.

export const CATEGORIAS = [
  { key: "ind_licenca_premio", label: "Indenização de licença-prêmio" },
  { key: "ind_ferias", label: "Indenização de férias" },
  { key: "ind_terco_ferias", label: "Adicional de 1/3 de férias" },
  { key: "ind_abono_permanencia", label: "Abono de permanência" },
  { key: "ind_auxilio_saude", label: "Auxílio-saúde" },
  { key: "ind_primeira_infancia", label: "Gratificação de primeira infância" },
  { key: "ind_redutor_teto", label: "Redutor de teto das indenizatórias" },
  { key: "ind_estornos_devolucoes", label: "Estornos e devoluções de indenizações" },
] as const;
export type CatKey = (typeof CATEGORIAS)[number]["key"];

export type Linha = {
  competencia: string;
  matricula: string;
  nome: string;
  situacao: string;
  faz_jus: boolean;
  /** G subsídio, H ATS, I outras remuneratórias, J GAJU, K PVTAC paga, L GECJAO paga, M verbas indenizatórias, O pago em outro órgão */
  G: number;
  H: number;
  I: number;
  J: number;
  K: number;
  L: number;
  M: number;
  O: number;
  /** alíquotas de PVTAC (P) e GECJAO (Q) */
  P: number;
  Q: number;
  /** teto informado no arquivo */
  N: number;
  /** N ÷ teto predominante do arquivo (1 na maioria; menor que 1 quando o teto da linha é proporcional aos dias) */
  fatorTeto?: number;
  ind: Record<CatKey, number>;
  /** diferença calculada pelo script do levantamento (sem limite de folga e sem limite de 35%), para conferência */
  ref: number | null;
};

export type Limite35 = "nenhum" | "subsidio" | "teto";
export type Cenario = {
  folga: boolean;
  limite: Limite35;
  teto: number;
  /** a GECJAO paga no mês conta como indenização no limite de 35% */
  contaGecjao: boolean;
  /** tipos de indenização que contam no limite de 35% */
  categorias: Record<CatKey, boolean>;
};

export const todasCategorias = (v = true) =>
  Object.fromEntries(CATEGORIAS.map((c) => [c.key, v])) as Record<CatKey, boolean>;

export const parseNum = (s: string | undefined) => {
  if (!s) return 0;
  const n = Number(s.trim().replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

const OBRIGATORIAS = [
  "competencia",
  "matricula",
  "nome",
  "situacao",
  "faz_jus_gecjao",
  "subsidio",
  "ats",
  "outras_rem",
  "gaju",
  "pvtac_paga",
  "gecjao_paga",
  "verbas_ind",
  "teto",
  "pago_outro_orgao",
  "aliq_pvtac",
  "aliq_gecjao",
  ...CATEGORIAS.map((c) => c.key),
];

/** Separa uma linha de CSV com ";", respeitando campos entre aspas ("" dentro das aspas vira "). */
export function splitLinha(l: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < l.length; i++) {
    const ch = l[i];
    if (q) {
      if (ch === '"' && l[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ";") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

const linhasDe = (text: string) =>
  text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
const cabecalho = (l: string | undefined) => splitLinha(l ?? "").map((h) => h.trim().toLowerCase());

/** Identifica o arquivo pelo cabeçalho. */
export function tipoArquivo(text: string): "dados" | "contracheques" | null {
  const head = cabecalho(linhasDe(text.slice(0, 2000))[0]);
  if (head.includes("aliq_pvtac")) return "dados";
  if (head.includes("codigo") && head.includes("proventos")) return "contracheques";
  return null;
}

export function parseCSV(text: string): Linha[] {
  const lines = linhasDe(text);
  if (!lines.length) return [];
  const head = cabecalho(lines[0]);
  const falt = OBRIGATORIAS.filter((c) => !head.includes(c));
  if (falt.length)
    throw new Error(
      "Arquivo fora do formato esperado (use o dados_simulador.csv gerado pelo script). Colunas ausentes: " +
        falt.join(", "),
    );
  const ix = (c: string) => head.indexOf(c);
  const rows = lines.slice(1).map((l, i) => {
    const p = splitLinha(l);
    const g = (c: string) => (p[ix(c)] ?? "").trim();
    const n = (c: string) => parseNum(g(c));
    const ind = Object.fromEntries(CATEGORIAS.map((c) => [c.key, n(c.key)])) as Record<
      CatKey,
      number
    >;
    const r: Linha = {
      competencia: g("competencia"),
      matricula: g("matricula"),
      nome: g("nome"),
      situacao: g("situacao"),
      faz_jus: g("faz_jus_gecjao").toLowerCase() === "sim",
      G: n("subsidio"),
      H: n("ats"),
      I: n("outras_rem"),
      J: n("gaju"),
      K: n("pvtac_paga"),
      L: n("gecjao_paga"),
      M: n("verbas_ind"),
      O: n("pago_outro_orgao"),
      P: n("aliq_pvtac"),
      Q: n("aliq_gecjao"),
      N: n("teto"),
      ind,
      ref: head.includes("ref_dif_nao") && g("ref_dif_nao") !== "" ? n("ref_dif_nao") : null,
    };
    const soma = CATEGORIAS.reduce((s, c) => s + ind[c.key], 0);
    if (Math.abs(soma - r.M) > 0.005)
      throw new Error(
        `Linha ${i + 2}: os tipos de indenização não somam verbas_ind (${r.matricula}, ${r.competencia}).`,
      );
    return r;
  });
  const t = tetoArquivo(rows);
  for (const r of rows) r.fatorTeto = t > 0 && r.N > 0 ? r.N / t : 1;
  return rows;
}

/** Teto predominante do arquivo (o valor de N mais frequente). */
export function tetoArquivo(rows: { N: number }[]): number {
  const cont = new Map<number, number>();
  for (const r of rows) cont.set(r.N, (cont.get(r.N) ?? 0) + 1);
  let melhor = 0;
  let max = 0;
  for (const [v, k] of cont) if (k > max) [melhor, max] = [v, k];
  return melhor;
}

/** Teto aplicado à linha: o teto do cenário × a proporção da linha (teto proporcional aos dias). */
export const tetoDaLinha = (r: Linha, teto: number) => teto * (r.fatorTeto ?? 1);

/** Uma rubrica do contracheque, como veio da folha analítica. */
export type Rubrica = {
  competencia: string;
  matricula: string;
  codigo: string;
  descricao: string;
  qtde: number;
  proventos: number;
  descontos: number;
  /** coluna do modelo em que o valor entra (subsidio, ats, pvtac_paga, ..., desconsiderada) */
  classificacao: string;
  categoria_ind: string;
  /** competência em que o valor é considerado no cálculo (difere da de pagamento nos retroativos de PVTAC) */
  competencia_considerada: string;
};

export const CLASSIFICACAO: Record<string, string> = {
  subsidio: "Subsídio (base)",
  ats: "ATS (base)",
  outras_remuneratorias: "Outras remuneratórias (base)",
  gaju: "GAJU",
  pvtac_paga: "PVTAC paga",
  gecjao_paga: "GECJAO paga",
  verbas_indenizatorias: "Indenizatória",
  desconsiderada: "Fora do cálculo",
};

const COLS_CONTRACHEQUE = [
  "competencia",
  "matricula",
  "codigo",
  "descricao",
  "proventos",
  "descontos",
  "classificacao",
  "competencia_considerada",
];

export function parseContracheques(text: string): Rubrica[] {
  const lines = linhasDe(text);
  if (!lines.length) return [];
  const head = cabecalho(lines[0]);
  const falt = COLS_CONTRACHEQUE.filter((c) => !head.includes(c));
  if (falt.length)
    throw new Error(
      "Arquivo de contracheques fora do formato esperado (use o contracheques_simulador.csv). Colunas ausentes: " +
        falt.join(", "),
    );
  const ix = (c: string) => head.indexOf(c);
  return lines.slice(1).map((l) => {
    const p = splitLinha(l);
    const g = (c: string) => (ix(c) < 0 ? "" : (p[ix(c)] ?? "").trim());
    return {
      competencia: g("competencia"),
      matricula: g("matricula"),
      codigo: g("codigo"),
      descricao: g("descricao"),
      qtde: parseNum(g("qtde")),
      proventos: parseNum(g("proventos")),
      descontos: parseNum(g("descontos")),
      classificacao: g("classificacao"),
      categoria_ind: g("categoria_ind"),
      competencia_considerada: g("competencia_considerada") || g("competencia"),
    };
  });
}

/** Colunas R a X do modelo, com o teto do cenário. */
export function modelo(r: Linha, teto: number) {
  const { G, H, I, J, K, L, O, P, Q } = r;
  const R = Math.min(G + H + I, teto);
  const S =
    r.situacao === "Aposentado sem paridade" || r.situacao === "Pensionista" ? P * G : P * R;
  // Base da GECJAO = base da PVTAC: a PVTAC é indenizatória e não entra (decisão de 15/12/2026).
  const T = R;
  const U = r.faz_jus && (r.situacao === "Ativo" || r.situacao === "Cedido") ? Q * T : 0;
  const V = S - K;
  const W = U - L;
  const X = Math.max(0, teto - (G + H + I + J + K + L + O));
  return { R, S, T, U, V, W, X };
}

export type Resultado = {
  /** base da PVTAC (R), PVTAC devida (S), base da GECJAO (T), GECJAO devida (U) */
  R: number;
  S: number;
  T: number;
  U: number;
  /** diferença de PVTAC (V) e de GECJAO (W) */
  V: number;
  W: number;
  /** diferença antes dos limites: MAX(0; V + W) */
  bruto: number;
  /** folga do teto (X) e espaço de 35% (null se não se aplica) */
  folga: number;
  espaco35: number | null;
  /** valor sem arredondar e valor do lançamento (centavos, meio centavo para cima) */
  exato: number;
  valor: number;
  limitadoPor: "folga" | "35%" | null;
};

export function espaco35(r: Linha, c: Cenario): number | null {
  if (c.limite === "nenhum") return null;
  const base = c.limite === "subsidio" ? r.G : tetoDaLinha(r, c.teto);
  const ind =
    (c.contaGecjao ? r.L : 0) +
    CATEGORIAS.reduce((s, k) => s + (c.categorias[k.key] ? r.ind[k.key] : 0), 0);
  return Math.max(0, 0.35 * base - ind);
}

export function calcular(r: Linha, c: Cenario): Resultado {
  const { R, S, T, U, V, W, X } = modelo(r, tetoDaLinha(r, c.teto));
  const bruto = Math.max(0, V + W);
  const esp = espaco35(r, c);
  let exato = bruto;
  let limitadoPor: Resultado["limitadoPor"] = null;
  if (c.folga && X < exato) {
    exato = X;
    limitadoPor = "folga";
  }
  if (esp !== null && esp < exato) {
    exato = esp;
    limitadoPor = "35%";
  }
  exato = Math.max(0, exato);
  if (exato > bruto - 0.005) limitadoPor = null;
  return {
    R,
    S,
    T,
    U,
    V,
    W,
    bruto,
    folga: X,
    espaco35: esp,
    exato,
    valor: centavos(exato),
    limitadoPor,
  };
}

export const valorAPagar = (r: Linha, c: Cenario) => calcular(r, c).valor;

/** Arredonda ao centavo, meio centavo para cima, como o script do levantamento (8 casas antes de arredondar). */
export function centavos(x: number): number {
  const neg = x < 0;
  const [int, dec = ""] = Math.abs(x).toFixed(8).split(".");
  let c = Number(int) * 100 + Number(dec.slice(0, 2));
  if (Number(dec.slice(2)) >= 500000) c += 1;
  return (neg ? -c : c) / 100;
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const ordemComp = (c: string) => {
  const [m, a] = c.toLowerCase().split("/");
  return Number(a || 0) * 100 + MESES.indexOf(m ?? "");
};

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const num2 = (v: number) =>
  v.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });

/** Lançamentos no layout da folha: por competência e nome, só valores > 0. */
export function exportCSV(rows: { r: Linha; v: number }[]): string {
  const out = ["matricula;nome;competencia;rubrica;descricao;valor"];
  const ord = [...rows].sort(
    (a, b) =>
      ordemComp(a.r.competencia) - ordemComp(b.r.competencia) ||
      (a.r.nome < b.r.nome ? -1 : a.r.nome > b.r.nome ? 1 : 0),
  );
  for (const { r, v } of ord)
    if (v > 0)
      out.push(
        [
          r.matricula,
          r.nome,
          r.competencia,
          "Ofício CNMP 57/2026",
          "Ofício 57/2026 CNMP",
          num2(v),
        ].join(";"),
      );
  return "\uFEFF" + out.join("\r\n");
}
