import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, Fragment } from "react";
import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import {
  parseCSV,
  parseContracheques,
  tipoArquivo,
  tetoArquivo,
  type Rubrica,
  calcular,
  ordemComp,
  brl,
  num2,
  parseNum,
  exportCSV,
  todasCategorias,
  CATEGORIAS,
  type Linha,
  type Cenario,
  type Limite35,
  type CatKey,
} from "../lib/simulador";
import { Relatorio } from "../components/relatorio";
import {
  DetalheMembro,
  DetalheMembroImpressao,
  type MesMembro,
} from "../components/detalhe-membro";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../components/ui/dialog";
import {
  AjudaFolga,
  AjudaLimite35,
  ResumoFolga,
  ResumoLimite35,
  AjudaIndenizacao,
  AjudaListaIndenizacoes,
  AjudaTeto,
  type OcorrenciaMes,
} from "../components/ajuda-cenario";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Simulador Ofício CNMP 57/2026 – PVTAC e GECJAO" },
      {
        name: "description",
        content: "Simulação das diferenças de PVTAC e GECJAO conforme Ofício CNMP 57/2026.",
      },
    ],
  }),
  component: Index,
});

const LIM_LABEL: Record<Limite35, string> = {
  nenhum: "Sem limite",
  subsidio: "35% do subsídio",
  teto: "35% do teto",
};

function Card({ title, value, sub }: { title: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-t-4 border-t-primary bg-card p-5">
      <div className="text-sm text-muted-foreground">{title}</div>
      <div className="mt-1 text-2xl font-semibold text-foreground">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}
function Section({
  title,
  children,
  right,
}: {
  title: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
        <h2 className="border-l-4 border-primary pl-3 font-semibold text-foreground">{title}</h2>
        {right}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Index() {
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [arquivo, setArquivo] = useState("");
  const [rubricas, setRubricas] = useState<Rubrica[] | null>(null);
  const [arquivoCC, setArquivoCC] = useState("");
  const [erro, setErro] = useState("");
  const [folga, setFolga] = useState(false);
  const [limite, setLimite] = useState<Limite35>("nenhum");
  const [tetoTxt, setTetoTxt] = useState("46366,19");
  const [busca, setBusca] = useState("");
  const [ord, setOrd] = useState<{ k: "nome" | "matricula" | "total"; asc: boolean }>({
    k: "total",
    asc: false,
  });
  const [aberto, setAberto] = useState<string | null>(null);
  const [verRelatorio, setVerRelatorio] = useState(false);
  // relatório de um único membro (aberto pela janela de detalhe) e opção de detalhar todos no geral
  const [relMembro, setRelMembro] = useState<string | null>(null);
  const [incluirDetalhes, setIncluirDetalhes] = useState(false);

  const [contaGecjao, setContaGecjao] = useState(true);
  const [categorias, setCategorias] = useState<Record<CatKey, boolean>>(todasCategorias());

  const teto = parseNum(tetoTxt);
  const semLimite = limite === "nenhum";
  const cen: Cenario = { folga, limite, teto, contaGecjao, categorias };

  const calc = useMemo(
    () =>
      linhas.map((r) => {
        const x = calcular(r, cen);
        return { r, x, v: x.valor };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [linhas, folga, limite, teto, contaGecjao, categorias],
  );
  const exato = calc.reduce((s, x) => s + x.x.exato, 0);
  const limitados = calc.filter((x) => x.x.limitadoPor).length;
  const totCat = useMemo(
    () =>
      Object.fromEntries(
        CATEGORIAS.map((c) => [c.key, linhas.reduce((s, r) => s + r.ind[c.key], 0)]),
      ) as Record<CatKey, number>,
    [linhas],
  );
  const totGecjao = linhas.reduce((s, r) => s + r.L, 0);
  // conferência com o cálculo do levantamento (ref_dif_nao): sem limite de folga, sem 35%, teto do arquivo
  const conf = useMemo(() => {
    const comRef = linhas.filter((r) => r.ref !== null);
    if (!comRef.length) return null;
    const base: Cenario = {
      folga: false,
      limite: "nenhum",
      teto: tetoArquivo(comRef),
      contaGecjao: true,
      categorias: todasCategorias(),
    };
    const dif = Math.max(...comRef.map((r) => Math.abs(calcular(r, base).exato - (r.ref ?? 0))));
    return { ok: dif < 0.005, dif, n: comRef.length };
  }, [linhas]);
  const comps = useMemo(
    () =>
      [...new Set(linhas.map((l) => l.competencia))].sort((a, b) => ordemComp(a) - ordemComp(b)),
    [linhas],
  );

  // por competência: quantos membros receberam cada indenização e quanto
  const ocorrencias = useMemo(() => {
    const porMes = (valor: (r: Linha) => number): OcorrenciaMes[] =>
      comps.map((c) => {
        const xs = linhas.filter((r) => r.competencia === c && Math.abs(valor(r)) > 0.005);
        return { c, n: xs.length, total: xs.reduce((s, r) => s + valor(r), 0) };
      });
    return {
      gecjao: porMes((r) => r.L),
      ...Object.fromEntries(CATEGORIAS.map((k) => [k.key, porMes((r) => r.ind[k.key])])),
    } as Record<string, OcorrenciaMes[]>;
  }, [linhas, comps]);

  const rubricasPorMembro = useMemo(() => {
    if (!rubricas) return null;
    const m = new Map<string, Rubrica[]>();
    for (const x of rubricas) {
      const l = m.get(x.matricula) ?? [];
      l.push(x);
      m.set(x.matricula, l);
    }
    return m;
  }, [rubricas]);

  const total = calc.reduce((s, x) => s + x.v, 0);
  const lanc = calc.filter((x) => x.v > 0);
  const membrosCom = new Set(lanc.map((x) => x.r.matricula)).size;

  const porComp = comps.map((c) => {
    const xs = calc.filter((x) => x.r.competencia === c);
    const pos = xs.filter((x) => x.v > 0);
    return {
      c,
      total: Math.round(xs.reduce((s, x) => s + x.v, 0) * 100) / 100,
      lanc: pos.length,
      membros: new Set(pos.map((x) => x.r.matricula)).size,
      pvtac: xs.reduce((s, x) => s + x.x.V, 0),
      gecjao: xs.reduce((s, x) => s + x.x.W, 0),
      limitados: xs.filter((x) => x.x.limitadoPor).length,
    };
  });

  const membros = useMemo(() => {
    const m = new Map<
      string,
      {
        matricula: string;
        nome: string;
        total: number;
        meses: Record<string, MesMembro>;
      }
    >();
    for (const { r, x, v } of calc) {
      const e = m.get(r.matricula) ?? { matricula: r.matricula, nome: r.nome, total: 0, meses: {} };
      e.total += v;
      e.meses[r.competencia] = { r, x };
      m.set(r.matricula, e);
    }
    const q = busca.trim().toLowerCase();
    const arr = [...m.values()].filter(
      (e) => !q || e.nome.toLowerCase().includes(q) || e.matricula.includes(q),
    );
    arr.sort((a, b) => {
      const d =
        ord.k === "total"
          ? a.total - b.total
          : a[ord.k].localeCompare(b[ord.k], "pt-BR", { numeric: true });
      return ord.asc ? d : -d;
    });
    return arr;
  }, [calc, busca, ord]);

  const membroAberto = aberto ? membros.find((m) => m.matricula === aberto) : undefined;

  const cenarios = useMemo(() => {
    const out: {
      folga: boolean;
      limite: Limite35;
      total: number;
      membros: number;
      lanc: number;
    }[] = [];
    for (const f of [false, true])
      for (const l of ["nenhum", "subsidio", "teto"] as Limite35[]) {
        const vs = linhas
          .map((r) => ({
            r,
            v: calcular(r, { folga: f, limite: l, teto, contaGecjao, categorias }).valor,
          }))
          .filter((x) => x.v > 0);
        out.push({
          folga: f,
          limite: l,
          total: vs.reduce((s, x) => s + x.v, 0),
          membros: new Set(vs.map((x) => x.r.matricula)).size,
          lanc: vs.length,
        });
      }
    return out;
  }, [linhas, teto, contaGecjao, categorias]);

  // aceita um ou mais arquivos: dados_simulador.csv e, opcionalmente, contracheques_simulador.csv
  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setErro("");
    for (const f of Array.from(files)) {
      try {
        const txt = await f.text();
        const tipo = tipoArquivo(txt);
        if (tipo === "dados") {
          const rows = parseCSV(txt);
          setLinhas(rows);
          setArquivo(f.name);
          const t = tetoArquivo(rows);
          if (t) setTetoTxt(num2(t));
        } else if (tipo === "contracheques") {
          setRubricas(parseContracheques(txt));
          setArquivoCC(f.name);
        } else {
          throw new Error(
            `${f.name}: arquivo não reconhecido. Use o dados_simulador.csv e o contracheques_simulador.csv.`,
          );
        }
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Arquivo inválido");
      }
    }
  }

  function exportar() {
    const blob = new Blob([exportCSV(calc)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `lancamentos_oficio_57_2026_folga-${folga ? "sim" : "nao"}_${limite}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const sortBtn = (k: typeof ord.k, label: string) => (
    <button
      type="button"
      title={`Ordenar por ${label.toLowerCase()}`}
      className="font-semibold hover:text-primary"
      onClick={() => setOrd((o) => ({ k, asc: o.k === k ? !o.asc : k !== "total" }))}
    >
      {label}
      <span className={ord.k === k ? "" : "text-muted-foreground"}>
        {ord.k === k ? (ord.asc ? " ▲" : " ▼") : " ⇅"}
      </span>
    </button>
  );
  const sel = "rounded-md border border-input bg-background px-3 py-2 text-sm";
  const btn =
    "rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-dark";

  if (verRelatorio && linhas.length > 0) {
    const membrosRel = [...membros.values()]
      .map((m) => ({
        matricula: m.matricula,
        nome: m.nome,
        total: m.total,
        meses: Object.fromEntries(Object.entries(m.meses).map(([c, mm]) => [c, mm.x.valor])),
      }))
      .sort((a, b) => (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0));
    const umMembro = relMembro ? membros.find((m) => m.matricula === relMembro) : undefined;
    const comValor = membros
      .filter((m) => m.total > 0)
      .sort((a, b) => (a.nome < b.nome ? -1 : a.nome > b.nome ? 1 : 0));
    const detalheDe = (m: (typeof membros)[number], quebra: boolean) => (
      <div key={m.matricula} className={quebra ? "mt-4 break-before-page" : "mt-2"}>
        <DetalheMembroImpressao
          nome={m.nome}
          matricula={m.matricula}
          comps={comps}
          meses={m.meses}
          rubricas={rubricasPorMembro?.get(m.matricula) ?? null}
          cen={cen}
          grafico={!!umMembro}
        />
      </div>
    );
    return (
      <div className="min-h-screen bg-muted/40 py-6 print:bg-white print:py-0">
        <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
          <button
            onClick={() => {
              setVerRelatorio(false);
              if (relMembro) setAberto(relMembro);
              setRelMembro(null);
            }}
            className="rounded-md border bg-background px-4 py-2 text-sm"
          >
            ← Voltar ao simulador
          </button>
          {!umMembro && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-primary"
                checked={incluirDetalhes}
                onChange={(e) => setIncluirDetalhes(e.target.checked)}
              />
              Incluir o detalhamento de cada membro ({comValor.length} membros, uma ou mais páginas
              cada; a montagem pode levar alguns segundos)
            </label>
          )}
          <button onClick={() => window.print()} className={btn}>
            Imprimir / salvar em PDF
          </button>
        </div>
        <Relatorio
          arquivo={arquivo}
          nLinhas={linhas.length}
          cen={cen}
          conf={conf}
          total={total}
          exato={exato}
          membrosCom={membrosCom}
          nLanc={lanc.length}
          limitados={limitados}
          comps={comps}
          porComp={porComp}
          cenarios={cenarios}
          membros={membrosRel}
          modo={umMembro ? "membro" : "geral"}
          detalhes={
            umMembro
              ? detalheDe(umMembro, false)
              : incluirDetalhes
                ? comValor.map((m, i) => detalheDe(m, i > 0))
                : undefined
          }
          nDetalhes={comValor.length}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="border-b bg-white">
        <div className="flex w-full flex-wrap items-center justify-between gap-4 px-8 py-4">
          <img
            src="/logo-mppi.png"
            alt="MPPI – Ministério Público do Estado do Piauí"
            className="h-12 w-auto"
          />
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Simulação
            </p>
            <h1 className="text-xl font-semibold text-foreground">
              Diferença de PVTAC e GECJAO – Ofício-Circular CNMP nº 57/2026
            </h1>
          </div>
        </div>
        <div className="h-1.5 bg-primary" />
        <div className="h-0.5 bg-primary-dark" />
      </header>
      <main className="w-full space-y-6 px-8 py-8">
        <Section title="1. Importação">
          <div className="flex flex-wrap items-center gap-4">
            <label className="cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-dark">
              Carregar arquivos CSV
              <input
                type="file"
                accept=".csv,text/csv"
                multiple
                className="hidden"
                onChange={(e) => {
                  void onFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            <div className="text-sm text-muted-foreground">
              <div>
                Dados:{" "}
                {arquivo
                  ? `${arquivo} — ${linhas.length} linhas, ${comps.length} competências`
                  : "não carregado (obrigatório)."}
              </div>
              <div>
                Contracheques:{" "}
                {arquivoCC
                  ? `${arquivoCC} — ${rubricas?.length ?? 0} rubricas`
                  : "não carregado (opcional, para o detalhamento por membro)."}
              </div>
            </div>
          </div>
          {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}
          {conf && (
            <p className={`mt-3 text-sm ${conf.ok ? "text-emerald-700" : "text-destructive"}`}>
              {conf.ok
                ? `✓ Cálculo conferido com o levantamento nas ${conf.n} linhas (comparação feita sem limite de folga e sem limite de 35%).`
                : `✗ O cálculo diverge do levantamento (diferença máxima de ${brl(conf.dif)}). Não use os valores sem verificar.`}
            </p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Selecione o dados_simulador.csv e, para ver o contracheque de cada membro, também o
            contracheques_simulador.csv (os dois podem ser escolhidos juntos). Ambos são gerados
            pelo script do levantamento. Os dados são processados apenas no seu navegador e não são
            enviados a nenhum servidor.
          </p>
        </Section>

        <Section title="2. Cenário">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-1">
                <label htmlFor="cen-folga" className="font-medium">
                  Diferença limitada à folga do teto?
                </label>
                <AjudaFolga folga={folga} teto={teto} />
              </div>
              <select
                id="cen-folga"
                className={sel + " w-full"}
                value={folga ? "s" : "n"}
                onChange={(e) => setFolga(e.target.value === "s")}
              >
                <option value="n">Não</option>
                <option value="s">Sim</option>
              </select>
              <ResumoFolga folga={folga} />
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-1">
                <label htmlFor="cen-limite" className="font-medium">
                  Limite de 35% para indenizações
                </label>
                <AjudaLimite35 limite={limite} teto={teto} />
              </div>
              <select
                id="cen-limite"
                className={sel + " w-full"}
                value={limite}
                onChange={(e) => setLimite(e.target.value as Limite35)}
              >
                {(Object.keys(LIM_LABEL) as Limite35[]).map((k) => (
                  <option key={k} value={k}>
                    {LIM_LABEL[k]}
                  </option>
                ))}
              </select>
              <ResumoLimite35 limite={limite} teto={teto} />
            </div>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-1">
                <label htmlFor="cen-teto" className="font-medium">
                  Teto (R$)
                </label>
                <AjudaTeto teto={teto} tetoArquivo={linhas.length ? tetoArquivo(linhas) : null} />
              </div>
              <input
                id="cen-teto"
                className={sel + " w-full"}
                value={tetoTxt}
                onChange={(e) => setTetoTxt(e.target.value)}
                inputMode="decimal"
              />
              <span className="block text-xs text-muted-foreground">
                Recalcula as bases, a folga e o limite de 35% sobre o teto.
              </span>
            </div>
          </div>
          <fieldset className="mt-5 rounded-md border p-4">
            <legend className="flex items-center gap-1 px-1 text-sm font-medium">
              Indenizações que contam no limite de 35%
              {limite === "nenhum" ? " (escolha um limite para usar)" : ""}
              <AjudaListaIndenizacoes />
            </legend>
            <p className="mb-3 text-xs text-muted-foreground">
              Espaço = 35% × {limite === "teto" ? "teto" : "subsídio"} − indenizações marcadas pagas
              no mês. Entre parênteses, o total pago no período.
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-1 text-sm">
                <label className={`flex items-center gap-2 ${semLimite ? "opacity-50" : ""}`}>
                  <input
                    type="checkbox"
                    className="accent-primary"
                    disabled={semLimite}
                    checked={contaGecjao}
                    onChange={(e) => setContaGecjao(e.target.checked)}
                  />
                  GECJAO paga no mês{" "}
                  <span className="text-xs text-muted-foreground">({brl(totGecjao)})</span>
                </label>
                <AjudaIndenizacao
                  chave="gecjao"
                  titulo="GECJAO paga no mês"
                  porMes={ocorrencias["gecjao"] ?? []}
                />
              </div>
              {CATEGORIAS.map((c) => (
                <div key={c.key} className="flex items-center gap-1 text-sm">
                  <label className={`flex items-center gap-2 ${semLimite ? "opacity-50" : ""}`}>
                    <input
                      type="checkbox"
                      className="accent-primary"
                      disabled={semLimite}
                      checked={categorias[c.key]}
                      onChange={(e) => setCategorias({ ...categorias, [c.key]: e.target.checked })}
                    />
                    {c.label}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({brl(totCat[c.key] ?? 0)})
                    </span>
                  </label>
                  <AjudaIndenizacao
                    chave={c.key}
                    titulo={c.label}
                    porMes={ocorrencias[c.key] ?? []}
                  />
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-3 text-xs">
              <button
                type="button"
                disabled={semLimite}
                className="text-primary underline disabled:opacity-50"
                onClick={() => {
                  setContaGecjao(true);
                  setCategorias(todasCategorias(true));
                }}
              >
                Marcar todas
              </button>
              <button
                type="button"
                disabled={semLimite}
                className="text-primary underline disabled:opacity-50"
                onClick={() => {
                  setContaGecjao(false);
                  setCategorias(todasCategorias(false));
                }}
              >
                Desmarcar todas
              </button>
            </div>
          </fieldset>
        </Section>

        {linhas.length > 0 && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Card
                title="Total a pagar (soma dos lançamentos)"
                value={brl(total)}
                sub={`Sem arredondar: ${brl(exato)} · ${limitados} meses-membro limitados`}
              />
              <Card title="Membros com diferença" value={membrosCom.toLocaleString("pt-BR")} />
              <Card title="Lançamentos (> 0)" value={lanc.length.toLocaleString("pt-BR")} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Section title="Por competência">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2">Competência</th>
                      <th className="text-right">Membros</th>
                      <th className="text-right">Lançamentos</th>
                      <th className="text-right">Limitados</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {porComp.map((p) => (
                      <tr key={p.c} className="border-b last:border-0">
                        <td className="py-2">{p.c}</td>
                        <td className="text-right">{p.membros}</td>
                        <td className="text-right">{p.lanc}</td>
                        <td className="text-right">{p.limitados}</td>
                        <td className="text-right tabular-nums">{brl(p.total)}</td>
                      </tr>
                    ))}
                    <tr className="font-semibold">
                      <td className="py-2">Total</td>
                      <td className="text-right">{membrosCom}</td>
                      <td className="text-right">{lanc.length}</td>
                      <td className="text-right">{limitados}</td>
                      <td className="text-right tabular-nums">{brl(total)}</td>
                    </tr>
                  </tbody>
                </table>
              </Section>
              <Section title="Gráfico por competência">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={porComp} margin={{ top: 24, right: 8, bottom: 0, left: 8 }}>
                      <XAxis dataKey="c" fontSize={12} />
                      <Tooltip formatter={(v: number) => brl(v)} />
                      <Bar dataKey="total" name="Total" fill="var(--primary)">
                        <LabelList
                          dataKey="total"
                          position="top"
                          fontSize={12}
                          fill="var(--foreground)"
                          formatter={(v: number) => brl(v)}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Section>
            </div>

            <Section title="Comparativo dos 6 cenários">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cenarios.map((c) => {
                  const ativo = c.folga === folga && c.limite === limite;
                  return (
                    <button
                      key={`${c.folga}${c.limite}`}
                      onClick={() => {
                        setFolga(c.folga);
                        setLimite(c.limite);
                      }}
                      className={`rounded-lg border p-4 text-left transition-colors ${ativo ? "border-primary bg-accent ring-2 ring-primary" : "hover:bg-muted"}`}
                    >
                      <div className="text-xs text-muted-foreground">
                        Folga do teto: {c.folga ? "Sim" : "Não"} · {LIM_LABEL[c.limite]}
                      </div>
                      <div className="mt-1 text-lg font-semibold text-primary">{brl(c.total)}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.membros} membros · {c.lanc} lançamentos
                      </div>
                    </button>
                  );
                })}
              </div>
            </Section>

            <Section
              title="Por membro"
              right={
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    Ordenar por
                    <select
                      value={`${ord.k}-${ord.asc ? "asc" : "desc"}`}
                      onChange={(e) => {
                        const [k, d] = e.target.value.split("-") as [typeof ord.k, string];
                        setOrd({ k, asc: d === "asc" });
                      }}
                      className={sel}
                    >
                      <option value="total-desc">Total (maior primeiro)</option>
                      <option value="total-asc">Total (menor primeiro)</option>
                      <option value="nome-asc">Nome (A–Z)</option>
                      <option value="nome-desc">Nome (Z–A)</option>
                      <option value="matricula-asc">Matrícula (crescente)</option>
                      <option value="matricula-desc">Matrícula (decrescente)</option>
                    </select>
                  </label>
                  <input
                    placeholder="Buscar nome ou matrícula"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className={sel + " w-56"}
                  />
                  <button onClick={exportar} className={btn}>
                    Exportar lançamentos (CSV)
                  </button>
                  <button
                    onClick={() => {
                      setBusca("");
                      setVerRelatorio(true);
                      window.scrollTo(0, 0);
                    }}
                    className={btn}
                  >
                    Relatório para impressão
                  </button>
                </div>
              }
            >
              <div className="max-h-[600px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card">
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2">{sortBtn("matricula", "Matrícula")}</th>
                      <th>{sortBtn("nome", "Nome")}</th>
                      <th className="text-right">{sortBtn("total", "Total")}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {membros.map((m) => (
                      <Fragment key={m.matricula}>
                        <tr className="border-b hover:bg-muted/50">
                          <td className="py-2">{m.matricula}</td>
                          <td>{m.nome}</td>
                          <td className="text-right tabular-nums">{brl(m.total)}</td>
                          <td className="text-right">
                            <button
                              className="text-xs text-primary underline"
                              onClick={() => setAberto(m.matricula)}
                            >
                              Detalhar
                            </button>
                          </td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
            <Dialog open={!!membroAberto} onOpenChange={(o) => !o && setAberto(null)}>
              <DialogContent className="max-h-[92vh] max-w-[98vw] grid-cols-1 overflow-y-auto p-4 sm:p-6 [&>*]:min-w-0">
                <DialogTitle className="sr-only">
                  Detalhamento de {membroAberto?.nome ?? ""}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Contracheque, comparativo pago × devido e memória de cálculo por competência.
                </DialogDescription>
                {membroAberto && (
                  <DetalheMembro
                    key={membroAberto.matricula}
                    nome={membroAberto.nome}
                    matricula={membroAberto.matricula}
                    comps={comps}
                    meses={membroAberto.meses}
                    rubricas={rubricasPorMembro?.get(membroAberto.matricula) ?? null}
                    cen={cen}
                    onImprimir={() => {
                      setRelMembro(membroAberto.matricula);
                      setAberto(null);
                      setVerRelatorio(true);
                      window.scrollTo(0, 0);
                    }}
                  />
                )}
              </DialogContent>
            </Dialog>
          </>
        )}
      </main>
    </div>
  );
}
