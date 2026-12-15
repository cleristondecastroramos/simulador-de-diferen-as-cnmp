import { useState } from "react";
import { GraficoCompetencia } from "./grafico-competencia";
import {
  brl,
  CATEGORIAS,
  CLASSIFICACAO,
  type Cenario,
  type Linha,
  type Resultado,
  type Rubrica,
} from "../lib/simulador";

export type MesMembro = { r: Linha; x: Resultado };

const pct = (v: number) =>
  (v * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + "%";

const th = "border-b px-2 py-1.5 text-right font-semibold whitespace-nowrap";
const thl = "border-b px-2 py-1.5 text-left font-semibold";
const td = "border-b px-2 py-1 text-right tabular-nums whitespace-nowrap";
const tdl = "border-b px-2 py-1 text-left";

const COR_CLASSE: Record<string, string> = {
  subsidio: "bg-accent text-accent-foreground",
  ats: "bg-accent text-accent-foreground",
  outras_remuneratorias: "bg-accent text-accent-foreground",
  pvtac_paga: "bg-primary text-primary-foreground",
  gecjao_paga: "bg-primary-dark text-primary-foreground",
  verbas_indenizatorias: "bg-muted text-foreground",
  gaju: "bg-muted text-foreground",
  desconsiderada: "bg-transparent text-muted-foreground border",
};

function Linha2({
  rotulo,
  valor,
  forte,
  explica,
}: {
  rotulo: React.ReactNode;
  valor: string;
  forte?: boolean;
  explica?: React.ReactNode;
}) {
  return (
    <div className={`flex justify-between gap-4 py-0.5 ${forte ? "font-semibold" : ""}`}>
      <span>
        {rotulo}
        {explica && <span className="block text-xs text-muted-foreground">{explica}</span>}
      </span>
      <span className="tabular-nums whitespace-nowrap">{valor}</span>
    </div>
  );
}

function Passo({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <div className="break-inside-avoid rounded border bg-card p-3">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">
        {n}. {titulo}
      </p>
      {children}
    </div>
  );
}

function MemoriaCalculo({
  r,
  x,
  cen,
  colunas,
}: {
  r: Linha;
  x: Resultado;
  cen: Cenario;
  colunas?: boolean;
}) {
  const baseP = r.G + r.H + r.I;
  const baseG = r.G + r.H + r.I + x.S;
  const indCont = [
    ...(cen.contaGecjao ? [{ k: "GECJAO paga", v: r.L }] : []),
    ...CATEGORIAS.filter((c) => cen.categorias[c.key] && Math.abs(r.ind[c.key]) > 0.005).map(
      (c) => ({ k: c.label, v: r.ind[c.key] }),
    ),
  ];
  const baseLim = cen.limite === "subsidio" ? r.G : cen.teto;
  return (
    <div className={colunas ? "grid grid-cols-2 gap-2" : "space-y-3 text-sm"}>
      <Passo n={1} titulo="Base da PVTAC">
        <Linha2 rotulo="Subsídio" valor={brl(r.G)} />
        <Linha2 rotulo="+ ATS" valor={brl(r.H)} />
        <Linha2 rotulo="+ Outras remuneratórias" valor={brl(r.I)} />
        <Linha2 rotulo="= Soma" valor={brl(baseP)} />
        <Linha2
          rotulo="Base da PVTAC (limitada ao teto)"
          valor={brl(x.R)}
          forte
          explica={baseP > cen.teto ? `A soma passa do teto (${brl(cen.teto)}).` : undefined}
        />
      </Passo>
      <Passo n={2} titulo="PVTAC: paga × devida">
        <Linha2
          rotulo="Alíquota de PVTAC"
          valor={pct(r.P)}
          explica="PVTAC paga no mês ÷ subsídio."
        />
        <Linha2 rotulo="PVTAC paga (folha: alíquota × subsídio)" valor={brl(r.K)} />
        <Linha2 rotulo="PVTAC devida (alíquota × base da PVTAC)" valor={brl(x.S)} />
        <Linha2 rotulo="Diferença de PVTAC" valor={brl(x.V)} forte />
      </Passo>
      <Passo n={3} titulo="Base da GECJAO">
        <Linha2 rotulo="Subsídio + ATS + outras remuneratórias" valor={brl(baseP)} />
        <Linha2 rotulo="+ PVTAC devida" valor={brl(x.S)} />
        <Linha2 rotulo="= Soma" valor={brl(baseG)} />
        <Linha2
          rotulo="Base da GECJAO (limitada ao teto)"
          valor={brl(x.T)}
          forte
          explica={baseG > cen.teto ? `A soma passa do teto (${brl(cen.teto)}).` : undefined}
        />
      </Passo>
      <Passo n={4} titulo="GECJAO: paga × devida">
        {r.faz_jus ? (
          <>
            <Linha2
              rotulo="Alíquota de GECJAO"
              valor={pct(r.Q)}
              explica="GECJAO paga no mês ÷ subsídio."
            />
            <Linha2 rotulo="GECJAO paga (folha: alíquota × subsídio)" valor={brl(r.L)} />
            <Linha2 rotulo="GECJAO devida (alíquota × base da GECJAO)" valor={brl(x.U)} />
          </>
        ) : (
          <Linha2
            rotulo="Sem GECJAO no mês"
            valor={brl(0)}
            explica="O membro não recebeu GECJAO nesta competência."
          />
        )}
        <Linha2 rotulo="Diferença de GECJAO" valor={brl(x.W)} forte />
      </Passo>
      <Passo n={5} titulo="Diferença e limites do cenário">
        <Linha2 rotulo="Diferença do mês (PVTAC + GECJAO, nunca negativa)" valor={brl(x.bruto)} />
        {cen.folga && (
          <Linha2
            rotulo="Folga até o teto"
            valor={brl(x.folga)}
            explica="Teto − (subsídio + ATS + outras + GAJU + PVTAC paga + GECJAO paga + outro órgão)."
          />
        )}
        {x.espaco35 !== null && (
          <>
            <Linha2
              rotulo={`35% × ${cen.limite === "subsidio" ? "subsídio" : "teto"}`}
              valor={brl(0.35 * baseLim)}
            />
            {indCont.map((i) => (
              <Linha2 key={i.k} rotulo={`− ${i.k}`} valor={brl(i.v)} />
            ))}
            <Linha2 rotulo="Espaço de 35%" valor={brl(x.espaco35)} />
          </>
        )}
        {!cen.folga && x.espaco35 === null && (
          <p className="text-xs text-muted-foreground">
            O cenário não aplica limite de folga nem de 35%.
          </p>
        )}
        <div className="mt-2 border-t pt-2">
          <Linha2
            rotulo="Valor a pagar no mês"
            valor={brl(x.valor)}
            forte
            explica={
              x.limitadoPor === "folga"
                ? "Reduzido à folga até o teto."
                : x.limitadoPor === "35%"
                  ? "Reduzido ao espaço de 35%."
                  : undefined
            }
          />
        </div>
      </Passo>
    </div>
  );
}

function Contracheque({ rubricas, comp }: { rubricas: Rubrica[]; comp: string }) {
  const doMes = rubricas.filter((x) => x.competencia === comp);
  const deOutro = rubricas.filter(
    (x) => x.competencia !== comp && x.competencia_considerada === comp,
  );
  const prov = doMes.reduce((s, x) => s + x.proventos, 0);
  const desc = doMes.reduce((s, x) => s + x.descontos, 0);
  const catLabel = (k: string) => CATEGORIAS.find((c) => c.key === k)?.label;
  const linha = (x: Rubrica, i: number) => (
    <tr key={`${x.codigo}-${i}`}>
      <td className={tdl + " font-mono text-xs"}>{x.codigo}</td>
      <td className={tdl}>
        {x.descricao}
        {x.competencia_considerada !== x.competencia && (
          <span className="block text-xs text-primary">
            {x.competencia === comp
              ? `Considerada em ${x.competencia_considerada} (refere-se ao mês anterior).`
              : `Paga em ${x.competencia}; considerada nesta competência.`}
          </span>
        )}
      </td>
      <td className={td}>{x.proventos ? brl(x.proventos) : ""}</td>
      <td className={td}>{x.descontos ? brl(x.descontos) : ""}</td>
      <td className={tdl}>
        <span
          className={`inline-block rounded px-1.5 py-0.5 text-[11px] ${COR_CLASSE[x.classificacao] ?? "border"}`}
        >
          {CLASSIFICACAO[x.classificacao] ?? x.classificacao}
          {x.categoria_ind ? ` · ${catLabel(x.categoria_ind) ?? ""}` : ""}
        </span>
      </td>
    </tr>
  );
  if (!doMes.length && !deOutro.length)
    return <p className="text-sm text-muted-foreground">Sem rubricas nesta competência.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-muted-foreground">
            <th className={thl}>Rubrica</th>
            <th className={thl}>Descrição</th>
            <th className={th}>Proventos</th>
            <th className={th}>Descontos</th>
            <th className={thl}>Entra no cálculo como</th>
          </tr>
        </thead>
        <tbody>
          {doMes.map(linha)}
          <tr className="font-semibold">
            <td className={tdl} colSpan={2}>
              Totais do contracheque (líquido {brl(prov - desc)})
            </td>
            <td className={td}>{brl(prov)}</td>
            <td className={td}>{brl(desc)}</td>
            <td className={tdl} />
          </tr>
          {deOutro.length > 0 && (
            <>
              <tr>
                <td colSpan={5} className="px-2 pt-3 text-xs font-semibold text-primary">
                  Rubricas pagas em outro mês e consideradas nesta competência
                </td>
              </tr>
              {deOutro.map(linha)}
            </>
          )}
        </tbody>
      </table>
    </div>
  );
}

function TabelaComparativo({
  comps,
  meses,
  sel,
  onSel,
}: {
  comps: string[];
  meses: Record<string, MesMembro>;
  sel?: string;
  onSel?: (c: string) => void;
}) {
  const disponiveis = comps.filter((c) => meses[c]);
  const soma = (f: (m: MesMembro) => number) => disponiveis.reduce((s, c) => s + f(meses[c]!), 0);
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-muted-foreground">
          <th className={thl}>Competência</th>
          <th className={th}>Subsídio</th>
          <th className={th}>PVTAC paga</th>
          <th className={th}>PVTAC devida</th>
          <th className={th}>Dif. PVTAC</th>
          <th className={th}>GECJAO paga</th>
          <th className={th}>GECJAO devida</th>
          <th className={th}>Dif. GECJAO</th>
          <th className={th}>Diferença</th>
          <th className={th}>A pagar</th>
        </tr>
      </thead>
      <tbody>
        {comps.map((c) => {
          const m = meses[c];
          if (!m)
            return (
              <tr key={c} className="text-muted-foreground">
                <td className={tdl}>{c}</td>
                <td className={tdl} colSpan={9}>
                  Sem folha nesta competência.
                </td>
              </tr>
            );
          return (
            <tr
              key={c}
              onClick={onSel ? () => onSel(c) : undefined}
              className={
                onSel
                  ? `cursor-pointer ${c === sel ? "bg-accent font-semibold" : "hover:bg-muted"}`
                  : ""
              }
            >
              <td className={tdl}>
                {c}
                {m.x.limitadoPor && (
                  <span className="ml-1 text-xs font-normal text-primary">
                    ({m.x.limitadoPor === "folga" ? "limitado à folga" : "limitado a 35%"})
                  </span>
                )}
              </td>
              <td className={td}>{brl(m.r.G)}</td>
              <td className={td}>{brl(m.r.K)}</td>
              <td className={td}>{brl(m.x.S)}</td>
              <td className={td}>{brl(m.x.V)}</td>
              <td className={td}>{brl(m.r.L)}</td>
              <td className={td}>{brl(m.x.U)}</td>
              <td className={td}>{brl(m.x.W)}</td>
              <td className={td}>{brl(m.x.bruto)}</td>
              <td className={td + " font-semibold"}>{brl(m.x.valor)}</td>
            </tr>
          );
        })}
        <tr className="font-semibold">
          <td className={tdl}>Total</td>
          <td className={td}>{brl(soma((m) => m.r.G))}</td>
          <td className={td}>{brl(soma((m) => m.r.K))}</td>
          <td className={td}>{brl(soma((m) => m.x.S))}</td>
          <td className={td}>{brl(soma((m) => m.x.V))}</td>
          <td className={td}>{brl(soma((m) => m.r.L))}</td>
          <td className={td}>{brl(soma((m) => m.x.U))}</td>
          <td className={td}>{brl(soma((m) => m.x.W))}</td>
          <td className={td}>{brl(soma((m) => m.x.bruto))}</td>
          <td className={td}>{brl(soma((m) => m.x.valor))}</td>
        </tr>
      </tbody>
    </table>
  );
}

type PropsDetalhe = {
  nome: string;
  matricula: string;
  comps: string[];
  meses: Record<string, MesMembro>;
  rubricas: Rubrica[] | null;
  cen: Cenario;
};

const SEM_CONTRACHEQUE =
  "Para ver as rubricas do contracheque, carregue também o arquivo contracheques_simulador.csv na seção 1.";

export function DetalheMembro({
  nome,
  matricula,
  comps,
  meses,
  rubricas,
  cen,
  onImprimir,
}: PropsDetalhe & { onImprimir?: () => void }) {
  const disponiveis = comps.filter((c) => meses[c]);
  const [sel, setSel] = useState(disponiveis[0] ?? "");
  const atual = meses[sel];

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 pr-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Detalhamento do membro
          </p>
          <p className="text-base font-semibold">
            {nome}{" "}
            <span className="font-normal text-muted-foreground">· matrícula {matricula}</span>
          </p>
        </div>
        {onImprimir && (
          <button
            type="button"
            onClick={onImprimir}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-dark"
          >
            Imprimir detalhamento
          </button>
        )}
      </div>

      <div>
        <p className="mb-1 text-sm font-semibold">Comparativo mensal: pago × devido</p>
        <p className="mb-2 text-xs text-muted-foreground">
          Clique em uma competência para ver o contracheque e a memória de cálculo.
        </p>
        <div className="overflow-x-auto">
          <TabelaComparativo comps={comps} meses={meses} sel={sel} onSel={setSel} />
        </div>
      </div>

      {atual && (
        <>
          <div className="flex flex-wrap gap-2">
            {disponiveis.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSel(c)}
                className={`rounded-md border px-3 py-1 text-sm ${c === sel ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
            <div>
              <p className="mb-2 text-sm font-semibold">Contracheque de {sel}</p>
              {rubricas ? (
                <Contracheque rubricas={rubricas} comp={sel} />
              ) : (
                <p className="rounded border border-dashed p-3 text-sm text-muted-foreground">
                  {SEM_CONTRACHEQUE}
                </p>
              )}
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Memória de cálculo de {sel}</p>
              <MemoriaCalculo r={atual.r} x={atual.x} cen={cen} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Versão para impressão: comparativo e, para cada competência, contracheque e memória de cálculo. */
export function DetalheMembroImpressao({
  nome,
  matricula,
  comps,
  meses,
  rubricas,
  cen,
  grafico,
}: PropsDetalhe & { grafico?: boolean }) {
  const disponiveis = comps.filter((c) => meses[c]);
  return (
    <section className="detalhe-impressao text-[10px] [&_*]:text-[10px]">
      <h3 className="mb-1 border-l-4 border-primary pl-2 font-semibold [&]:text-[12px]">
        {nome} · matrícula {matricula}
      </h3>
      <p className="mb-1 font-semibold">Comparativo mensal: pago × devido</p>
      <TabelaComparativo comps={comps} meses={meses} />
      {grafico && (
        <GraficoCompetencia
          dados={disponiveis.map((c) => ({ c, total: meses[c]!.x.valor }))}
          titulo="Valor a pagar ao membro por competência"
        />
      )}
      {disponiveis.map((c) => (
        <div key={c} className="mt-3">
          <p className="mb-1 border-b border-primary font-semibold text-primary">Competência {c}</p>
          <p className="mb-1 font-semibold">Contracheque</p>
          {rubricas ? (
            <Contracheque rubricas={rubricas} comp={c} />
          ) : (
            <p className="text-muted-foreground">{SEM_CONTRACHEQUE}</p>
          )}
          <p className="mt-2 mb-1 font-semibold break-after-avoid">Memória de cálculo</p>
          <MemoriaCalculo r={meses[c]!.r} x={meses[c]!.x} cen={cen} colunas />
        </div>
      ))}
    </section>
  );
}
