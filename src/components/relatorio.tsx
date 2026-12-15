import { Bar, BarChart, LabelList, XAxis } from "recharts";
import { brl, CATEGORIAS, type Cenario, type Limite35 } from "../lib/simulador";

export type LinhaComp = {
  c: string;
  total: number;
  lanc: number;
  membros: number;
  pvtac: number;
  gecjao: number;
  limitados: number;
};
export type LinhaCenario = {
  folga: boolean;
  limite: Limite35;
  total: number;
  membros: number;
  lanc: number;
};
export type LinhaMembro = {
  matricula: string;
  nome: string;
  total: number;
  meses: Record<string, number>;
};

const LIM_LABEL: Record<Limite35, string> = {
  nenhum: "Sem limite",
  subsidio: "35% do subsídio",
  teto: "35% do teto",
};

type Props = {
  arquivo: string;
  nLinhas: number;
  cen: Cenario;
  conf: { ok: boolean; dif: number; n: number } | null;
  total: number;
  exato: number;
  membrosCom: number;
  nLanc: number;
  limitados: number;
  comps: string[];
  porComp: LinhaComp[];
  cenarios: LinhaCenario[];
  membros: LinhaMembro[];
  /** "membro": só o cenário e o detalhamento de um membro */
  modo?: "geral" | "membro";
  /** detalhamento por membro (versão de impressão), já montado */
  detalhes?: React.ReactNode;
  nDetalhes?: number;
};

const th = "border-b-2 border-primary px-2 py-1 text-left font-semibold";
const thr = th + " text-right";
const td = "border-b border-gray-200 px-2 py-1";
const tdr = td + " text-right tabular-nums";

function H2({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mt-6 mb-2 break-after-avoid border-l-4 border-primary pl-2 text-base font-semibold">
      {children}
    </h2>
  );
}

/** Relatório do cenário escolhido, em página branca, pronto para imprimir ou salvar em PDF. */
export function Relatorio(p: Props) {
  const { cen } = p;
  const emitido = new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  const ind35 = [
    ...(cen.contaGecjao ? ["GECJAO paga no mês"] : []),
    ...CATEGORIAS.filter((c) => cen.categorias[c.key]).map((c) => c.label),
  ];
  const fora35 = [
    ...(cen.contaGecjao ? [] : ["GECJAO paga no mês"]),
    ...CATEGORIAS.filter((c) => !cen.categorias[c.key]).map((c) => c.label),
  ];
  const pagos = p.membros.filter((m) => m.total > 0);
  const totMes = (c: string) => pagos.reduce((s, m) => s + (m.meses[c] ?? 0), 0);

  return (
    <article className="relatorio mx-auto max-w-[210mm] bg-white p-10 text-[11px] leading-snug text-black shadow print:max-w-none print:p-0 print:shadow-none">
      <header className="pb-3">
        <img
          src="/logo-mppi.png"
          alt="MPPI – Ministério Público do Estado do Piauí"
          className="mb-3 h-11 w-auto"
        />
        <div className="mb-3 h-1 bg-primary" />
        <p className="text-[10px] font-semibold uppercase tracking-widest text-primary">
          Análise de cenário – simulação
        </p>
        <h1 className="mt-1 text-lg font-bold">
          Diferença de PVTAC e GECJAO – Ofício-Circular CNMP nº 57/2026
          {p.modo === "membro" ? " – detalhamento de membro" : ""}
        </h1>
        <p className="mt-1">
          Emitido em {emitido}. Arquivo: {p.arquivo} ({p.nLinhas} linhas, competências{" "}
          {p.comps.join(", ")}).
        </p>
      </header>

      <H2>1. Cenário simulado</H2>
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td className={td + " w-1/2"}>Diferença limitada à folga do teto</td>
            <td className={td + " font-semibold"}>{cen.folga ? "Sim" : "Não"}</td>
          </tr>
          <tr>
            <td className={td}>Limite de 35% para indenizações</td>
            <td className={td + " font-semibold"}>{LIM_LABEL[cen.limite]}</td>
          </tr>
          <tr>
            <td className={td}>Teto constitucional</td>
            <td className={td + " font-semibold"}>{brl(cen.teto)}</td>
          </tr>
          {cen.limite !== "nenhum" && (
            <>
              <tr>
                <td className={td}>Indenizações que contam no limite de 35%</td>
                <td className={td}>{ind35.length ? ind35.join("; ") : "nenhuma"}</td>
              </tr>
              <tr>
                <td className={td}>Indenizações fora do limite de 35%</td>
                <td className={td}>{fora35.length ? fora35.join("; ") : "nenhuma"}</td>
              </tr>
            </>
          )}
        </tbody>
      </table>
      {p.conf && (
        <p className="mt-2">
          {p.conf.ok
            ? `Conferência do cálculo: reproduz a planilha-modelo nas ${p.conf.n} linhas (comparação feita sem limite de folga e sem limite de 35%).`
            : `ATENÇÃO: o cálculo diverge da planilha-modelo (diferença máxima de ${brl(p.conf.dif)}).`}
        </p>
      )}

      {p.modo === "membro" ? (
        <>
          <H2>2. Detalhamento do membro</H2>
          {p.detalhes}
        </>
      ) : (
        <>
          <H2>2. Resultado</H2>
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className={td + " w-1/2"}>Total a pagar (soma dos lançamentos)</td>
                <td className={tdr + " text-left text-sm font-bold"}>{brl(p.total)}</td>
              </tr>
              <tr>
                <td className={td}>Total sem arredondamento</td>
                <td className={tdr + " text-left"}>{brl(p.exato)}</td>
              </tr>
              <tr>
                <td className={td}>Membros com lançamento</td>
                <td className={tdr + " text-left"}>{p.membrosCom}</td>
              </tr>
              <tr>
                <td className={td}>Lançamentos (um por membro e competência)</td>
                <td className={tdr + " text-left"}>{p.nLanc}</td>
              </tr>
              <tr>
                <td className={td}>Meses-membro reduzidos pelos limites do cenário</td>
                <td className={tdr + " text-left"}>{p.limitados}</td>
              </tr>
            </tbody>
          </table>

          <H2>3. Por competência</H2>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>Competência</th>
                <th className={thr}>Membros</th>
                <th className={thr}>Lançamentos</th>
                <th className={thr}>Limitados</th>
                <th className={thr}>Diferença PVTAC</th>
                <th className={thr}>Diferença GECJAO</th>
                <th className={thr}>A pagar</th>
              </tr>
            </thead>
            <tbody>
              {p.porComp.map((c) => (
                <tr key={c.c}>
                  <td className={td}>{c.c}</td>
                  <td className={tdr}>{c.membros}</td>
                  <td className={tdr}>{c.lanc}</td>
                  <td className={tdr}>{c.limitados}</td>
                  <td className={tdr}>{brl(c.pvtac)}</td>
                  <td className={tdr}>{brl(c.gecjao)}</td>
                  <td className={tdr}>{brl(c.total)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className={td}>Total</td>
                <td className={tdr}>{p.membrosCom}</td>
                <td className={tdr}>{p.nLanc}</td>
                <td className={tdr}>{p.limitados}</td>
                <td className={tdr}>{brl(p.porComp.reduce((s, c) => s + c.pvtac, 0))}</td>
                <td className={tdr}>{brl(p.porComp.reduce((s, c) => s + c.gecjao, 0))}</td>
                <td className={tdr}>{brl(p.total)}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-1 text-[10px]">
            As diferenças de PVTAC e GECJAO são brutas (V e W do modelo), antes de zerar valores
            negativos e de aplicar os limites.
          </p>
          <div className="mt-3 break-inside-avoid">
            <p className="mb-1 font-semibold">Valor a pagar por competência</p>
            {/* largura fixa e sem animação, para o gráfico sair completo na impressão */}
            <BarChart
              width={680}
              height={210}
              data={p.porComp}
              margin={{ top: 20, right: 8, bottom: 0, left: 8 }}
            >
              <XAxis dataKey="c" fontSize={11} stroke="#000" tick={{ fill: "#000" }} />
              <Bar dataKey="total" fill="var(--primary)" isAnimationActive={false}>
                <LabelList
                  dataKey="total"
                  position="top"
                  fontSize={11}
                  fill="#000"
                  formatter={(v: number) => brl(v)}
                />
              </Bar>
            </BarChart>
          </div>

          <H2>4. Comparativo dos 6 cenários</H2>
          <p className="mb-1 text-[10px]">
            Com o mesmo teto e as mesmas indenizações no limite de 35%. Em negrito, o cenário deste
            relatório.
          </p>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>Folga do teto</th>
                <th className={th}>Limite de 35%</th>
                <th className={thr}>Membros</th>
                <th className={thr}>Lançamentos</th>
                <th className={thr}>Total</th>
              </tr>
            </thead>
            <tbody>
              {p.cenarios.map((c) => {
                const atual = c.folga === cen.folga && c.limite === cen.limite;
                return (
                  <tr key={`${c.folga}${c.limite}`} className={atual ? "font-bold" : ""}>
                    <td className={td}>{c.folga ? "Sim" : "Não"}</td>
                    <td className={td}>{LIM_LABEL[c.limite]}</td>
                    <td className={tdr}>{c.membros}</td>
                    <td className={tdr}>{c.lanc}</td>
                    <td className={tdr}>{brl(c.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <H2>5. Valores a pagar por membro</H2>
          <p className="mb-1 text-[10px]">
            {pagos.length} membros com lançamento, em ordem alfabética. Valores arredondados ao
            centavo.
          </p>
          <table className="w-full border-collapse text-[10px]">
            <thead className="table-header-group">
              <tr>
                <th className={th}>Matrícula</th>
                <th className={th}>Nome</th>
                {p.comps.map((c) => (
                  <th key={c} className={thr}>
                    {c}
                  </th>
                ))}
                <th className={thr}>Total</th>
              </tr>
            </thead>
            <tbody>
              {pagos.map((m) => (
                <tr key={m.matricula} className="break-inside-avoid">
                  <td className={td}>{m.matricula}</td>
                  <td className={td}>{m.nome}</td>
                  {p.comps.map((c) => (
                    <td key={c} className={tdr}>
                      {m.meses[c] ? brl(m.meses[c]!) : "—"}
                    </td>
                  ))}
                  <td className={tdr + " font-semibold"}>{brl(m.total)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className={td} colSpan={2}>
                  Total
                </td>
                {p.comps.map((c) => (
                  <td key={c} className={tdr}>
                    {brl(totMes(c))}
                  </td>
                ))}
                <td className={tdr}>{brl(p.total)}</td>
              </tr>
            </tbody>
          </table>

          {p.detalhes && (
            <>
              <div className="break-before-page" />
              <H2>6. Detalhamento por membro</H2>
              <p className="mb-2 text-[10px]">
                {p.nDetalhes} membros com valor a pagar, em ordem alfabética: comparativo pago ×
                devido e, para cada competência, o contracheque e a memória de cálculo.
              </p>
              {p.detalhes}
            </>
          )}
        </>
      )}

      <footer className="mt-6 border-t border-gray-400 pt-2 text-[10px]">
        Documento com dados pessoais e funcionais: uso interno. Simulação gerada pelo Simulador
        Ofício CNMP 57/2026 para análise de cenários.
      </footer>
    </article>
  );
}
