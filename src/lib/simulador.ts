export type Linha = {
  competencia: string; matricula: string; nome: string;
  subsidio: number; gecjao_paga: number; verbas_ind: number;
  dif_pvtac: number; dif_gecjao: number; folga_teto: number;
};
export type Limite35 = "nenhum" | "subsidio" | "teto";
export type Cenario = { folga: boolean; limite: Limite35; teto: number };

export const parseNum = (s: string | undefined) => {
  if (!s) return 0;
  const n = Number(s.trim().replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

export function parseCSV(text: string): Linha[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const head = (lines[0] ?? "").split(";").map((h) => h.trim().toLowerCase());
  const req = ["competencia","matricula","nome","subsidio","gecjao_paga","verbas_ind","dif_pvtac","dif_gecjao","folga_teto"];
  const falt = req.filter((c) => !head.includes(c));
  if (falt.length) throw new Error("Colunas ausentes: " + falt.join(", "));
  const ix = (c: string) => head.indexOf(c);
  return lines.slice(1).map((l) => {
    const p = l.split(";");
    const g = (c: string) => (p[ix(c)] ?? "").trim();
    return {
      competencia: g("competencia"), matricula: g("matricula"), nome: g("nome"),
      subsidio: parseNum(g("subsidio")), gecjao_paga: parseNum(g("gecjao_paga")),
      verbas_ind: parseNum(g("verbas_ind")), dif_pvtac: parseNum(g("dif_pvtac")),
      dif_gecjao: parseNum(g("dif_gecjao")), folga_teto: parseNum(g("folga_teto")),
    };
  });
}

export function valorAPagar(r: Linha, c: Cenario): number {
  let bruto = Math.max(0, r.dif_pvtac + r.dif_gecjao);
  if (c.folga) bruto = Math.min(bruto, r.folga_teto);
  if (c.limite !== "nenhum") {
    const base = c.limite === "subsidio" ? r.subsidio : c.teto;
    const espaco = Math.max(0, 0.35 * base - (r.gecjao_paga + r.verbas_ind));
    bruto = Math.min(bruto, espaco);
  }
  return Math.round(Math.max(0, bruto) * 100) / 100;
}

const MESES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
export const ordemComp = (c: string) => {
  const [m, a] = c.toLowerCase().split("/");
  return Number(a || 0) * 100 + MESES.indexOf(m ?? "");
};

export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const num2 = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });

export function exportCSV(rows: { r: Linha; v: number }[]): string {
  const out = ["matricula;nome;competencia;rubrica;descricao;valor"];
  for (const { r, v } of rows) if (v > 0)
    out.push([r.matricula, r.nome, r.competencia, "Ofício CNMP 57/2026", "Ofício 57/2026 CNMP", num2(v)].join(";"));
  return "\uFEFF" + out.join("\r\n");
}
