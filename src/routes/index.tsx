import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, Fragment } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { parseCSV, valorAPagar, ordemComp, brl, parseNum, exportCSV, type Linha, type Cenario, type Limite35 } from "../lib/simulador";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Simulador Ofício CNMP 57/2026 – PVTAC e GECJAO" },
    { name: "description", content: "Simulação das diferenças de PVTAC e GECJAO conforme Ofício CNMP 57/2026." },
  ] }),
  component: Index,
});

const LIM_LABEL: Record<Limite35, string> = { nenhum: "Sem limite", subsidio: "35% do subsídio", teto: "35% do teto" };

function Card({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-5 shadow-xs">
      <div className="text-sm text-muted-foreground">{title}</div>
      <div className="mt-1 text-2xl font-semibold text-primary">{value}</div>
    </div>
  );
}
function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="rounded-lg border bg-card shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
        <h2 className="font-semibold text-foreground">{title}</h2>{right}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Index() {
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [arquivo, setArquivo] = useState("");
  const [erro, setErro] = useState("");
  const [folga, setFolga] = useState(false);
  const [limite, setLimite] = useState<Limite35>("nenhum");
  const [tetoTxt, setTetoTxt] = useState("46366,19");
  const [busca, setBusca] = useState("");
  const [ord, setOrd] = useState<{ k: "nome" | "matricula" | "total"; asc: boolean }>({ k: "total", asc: false });
  const [aberto, setAberto] = useState<string | null>(null);

  const teto = parseNum(tetoTxt);
  const cen: Cenario = { folga, limite, teto };

  const calc = useMemo(() => linhas.map((r) => ({ r, v: valorAPagar(r, cen) })), [linhas, folga, limite, teto]);
  const comps = useMemo(() => [...new Set(linhas.map((l) => l.competencia))].sort((a, b) => ordemComp(a) - ordemComp(b)), [linhas]);

  const total = calc.reduce((s, x) => s + x.v, 0);
  const lanc = calc.filter((x) => x.v > 0);
  const membrosCom = new Set(lanc.map((x) => x.r.matricula)).size;

  const porComp = comps.map((c) => {
    const xs = calc.filter((x) => x.r.competencia === c);
    const pos = xs.filter((x) => x.v > 0);
    return { c, total: Math.round(xs.reduce((s, x) => s + x.v, 0) * 100) / 100, lanc: pos.length, membros: new Set(pos.map((x) => x.r.matricula)).size };
  });

  const membros = useMemo(() => {
    const m = new Map<string, { matricula: string; nome: string; total: number; meses: Record<string, number> }>();
    for (const { r, v } of calc) {
      const e = m.get(r.matricula) ?? { matricula: r.matricula, nome: r.nome, total: 0, meses: {} };
      e.total += v; e.meses[r.competencia] = (e.meses[r.competencia] ?? 0) + v;
      m.set(r.matricula, e);
    }
    const q = busca.trim().toLowerCase();
    const arr = [...m.values()].filter((e) => !q || e.nome.toLowerCase().includes(q) || e.matricula.includes(q));
    arr.sort((a, b) => {
      const d = ord.k === "total" ? a.total - b.total : a[ord.k].localeCompare(b[ord.k], "pt-BR", { numeric: true });
      return ord.asc ? d : -d;
    });
    return arr;
  }, [calc, busca, ord]);

  const cenarios = useMemo(() => {
    const out: { folga: boolean; limite: Limite35; total: number; membros: number; lanc: number }[] = [];
    for (const f of [false, true]) for (const l of ["nenhum", "subsidio", "teto"] as Limite35[]) {
      const vs = linhas.map((r) => ({ r, v: valorAPagar(r, { folga: f, limite: l, teto }) })).filter((x) => x.v > 0);
      out.push({ folga: f, limite: l, total: vs.reduce((s, x) => s + x.v, 0), membros: new Set(vs.map((x) => x.r.matricula)).size, lanc: vs.length });
    }
    return out;
  }, [linhas, teto]);

  async function onFile(f: File | undefined) {
    if (!f) return;
    setErro("");
    try {
      const rows = parseCSV(await f.text());
      setLinhas(rows); setArquivo(f.name);
    } catch (e) { setErro(e instanceof Error ? e.message : "Arquivo inválido"); setLinhas([]); }
  }

  function exportar() {
    const blob = new Blob([exportCSV(calc)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `lancamentos_oficio_57_2026_folga-${folga ? "sim" : "nao"}_${limite}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  }

  const sortBtn = (k: typeof ord.k, label: string) => (
    <button className="font-semibold hover:text-primary" onClick={() => setOrd((o) => ({ k, asc: o.k === k ? !o.asc : k !== "total" }))}>
      {label}{ord.k === k ? (ord.asc ? " ▲" : " ▼") : ""}
    </button>
  );
  const sel = "rounded-md border border-input bg-background px-3 py-2 text-sm";

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 py-6">
          <p className="text-xs uppercase tracking-widest opacity-80">Simulação</p>
          <h1 className="text-2xl font-semibold">Simulador Ofício CNMP 57/2026 – PVTAC e GECJAO</h1>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <Section title="1. Importação">
          <div className="flex flex-wrap items-center gap-4">
            <label className="cursor-pointer rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Carregar arquivo CSV
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            <span className="text-sm text-muted-foreground">
              {arquivo ? `${arquivo} — ${linhas.length} linhas, ${comps.length} competências` : "Nenhum arquivo carregado."}
            </span>
          </div>
          {erro && <p className="mt-3 text-sm text-destructive">{erro}</p>}
          <p className="mt-3 text-xs text-muted-foreground">Os dados são processados apenas no seu navegador e não são enviados a nenhum servidor.</p>
        </Section>

        <Section title="2. Cenário">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="space-y-1 text-sm"><span className="block font-medium">Diferença limitada à folga do teto?</span>
              <select className={sel + " w-full"} value={folga ? "s" : "n"} onChange={(e) => setFolga(e.target.value === "s")}>
                <option value="n">Não</option><option value="s">Sim</option>
              </select></label>
            <label className="space-y-1 text-sm"><span className="block font-medium">Limite de 35% para indenizações</span>
              <select className={sel + " w-full"} value={limite} onChange={(e) => setLimite(e.target.value as Limite35)}>
                {(Object.keys(LIM_LABEL) as Limite35[]).map((k) => <option key={k} value={k}>{LIM_LABEL[k]}</option>)}
              </select></label>
            <label className="space-y-1 text-sm"><span className="block font-medium">Teto (R$)</span>
              <input className={sel + " w-full"} value={tetoTxt} onChange={(e) => setTetoTxt(e.target.value)} inputMode="decimal" /></label>
          </div>
        </Section>

        {linhas.length > 0 && <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card title="Total a pagar" value={brl(total)} />
            <Card title="Membros com diferença" value={membrosCom.toLocaleString("pt-BR")} />
            <Card title="Lançamentos (> 0)" value={lanc.length.toLocaleString("pt-BR")} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Por competência">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-left text-muted-foreground"><th className="py-2">Competência</th><th className="text-right">Membros</th><th className="text-right">Lançamentos</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {porComp.map((p) => <tr key={p.c} className="border-b last:border-0"><td className="py-2">{p.c}</td><td className="text-right">{p.membros}</td><td className="text-right">{p.lanc}</td><td className="text-right tabular-nums">{brl(p.total)}</td></tr>)}
                  <tr className="font-semibold"><td className="py-2">Total</td><td className="text-right">{membrosCom}</td><td className="text-right">{lanc.length}</td><td className="text-right tabular-nums">{brl(total)}</td></tr>
                </tbody>
              </table>
            </Section>
            <Section title="Gráfico por competência">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={porComp}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="c" fontSize={12} />
                    <YAxis fontSize={11} width={80} tickFormatter={(v) => (v / 1000).toLocaleString("pt-BR") + " mil"} />
                    <Tooltip formatter={(v: number) => brl(v)} />
                    <Bar dataKey="total" name="Total" fill="var(--primary)" radius={[4, 4, 0, 0]} />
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
                  <button key={`${c.folga}${c.limite}`} onClick={() => { setFolga(c.folga); setLimite(c.limite); }}
                    className={`rounded-lg border p-4 text-left transition-colors ${ativo ? "border-primary bg-accent ring-2 ring-primary" : "hover:bg-muted"}`}>
                    <div className="text-xs text-muted-foreground">Folga do teto: {c.folga ? "Sim" : "Não"} · {LIM_LABEL[c.limite]}</div>
                    <div className="mt-1 text-lg font-semibold text-primary">{brl(c.total)}</div>
                    <div className="text-xs text-muted-foreground">{c.membros} membros · {c.lanc} lançamentos</div>
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Por membro" right={
            <div className="flex gap-2">
              <input placeholder="Buscar nome ou matrícula" value={busca} onChange={(e) => setBusca(e.target.value)} className={sel + " w-56"} />
              <button onClick={exportar} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">Exportar lançamentos (CSV)</button>
            </div>}>
            <div className="max-h-[600px] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card"><tr className="border-b text-left text-muted-foreground">
                  <th className="py-2">{sortBtn("matricula", "Matrícula")}</th><th>{sortBtn("nome", "Nome")}</th><th className="text-right">{sortBtn("total", "Total")}</th><th></th></tr></thead>
                <tbody>
                  {membros.map((m) => (
                    <Fragment key={m.matricula}>
                      <tr className="border-b hover:bg-muted/50">
                        <td className="py-2">{m.matricula}</td><td>{m.nome}</td><td className="text-right tabular-nums">{brl(m.total)}</td>
                        <td className="text-right"><button className="text-xs text-primary underline" onClick={() => setAberto(aberto === m.matricula ? null : m.matricula)}>{aberto === m.matricula ? "Ocultar" : "Detalhe"}</button></td>
                      </tr>
                      {aberto === m.matricula && <tr className="border-b bg-muted/40"><td colSpan={4} className="px-4 py-3">
                        <div className="flex flex-wrap gap-3">
                          {comps.map((c) => <div key={c} className="rounded border bg-card px-3 py-2"><div className="text-xs text-muted-foreground">{c}</div><div className="tabular-nums">{m.meses[c] === undefined ? "—" : brl(m.meses[c])}</div></div>)}
                        </div></td></tr>}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </>}
      </main>
    </div>
  );
}
