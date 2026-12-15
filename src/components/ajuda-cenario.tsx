import { useState } from "react";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./ui/tooltip";
import { brl, type Limite35 } from "../lib/simulador";

/** Ícone de ajuda que abre a explicação ao passar o mouse, ao focar com o teclado ou ao clicar/tocar. */
function Ajuda({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip open={aberto} onOpenChange={setAberto}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={`Explicação: ${titulo}`}
            onClick={() => setAberto((a) => !a)}
            className="inline-flex size-5 items-center justify-center rounded-full text-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Info className="size-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="start"
          className="max-w-md border border-t-4 border-t-primary bg-white p-4 text-[13px] leading-relaxed text-foreground shadow-lg"
        >
          <p className="mb-2 font-semibold text-primary">{titulo}</p>
          {children}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function Opcao({
  ativa,
  nome,
  children,
}: {
  ativa: boolean;
  nome: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`mt-2 rounded border-l-4 px-2 py-1 ${ativa ? "border-primary bg-accent" : "border-transparent"}`}
    >
      <span className="font-semibold">
        {nome}
        {ativa ? " (selecionado)" : ""}:
      </span>{" "}
      {children}
    </div>
  );
}

export function AjudaFolga({ folga, teto }: { folga: boolean; teto: number }) {
  return (
    <Ajuda titulo="Diferença limitada à folga do teto?">
      <p>
        A <b>folga</b> é quanto ainda falta para a remuneração do mês chegar ao teto ({brl(teto)}):
      </p>
      <p className="my-1 rounded bg-muted px-2 py-1 text-xs">
        folga = teto − (subsídio + ATS + outras remuneratórias + GAJU + PVTAC paga + GECJAO paga +
        valor pago em outro órgão)
      </p>
      <Opcao ativa={!folga} nome="Não">
        a diferença de cada mês é paga inteira, sem comparar com a folga. As bases de cálculo da
        PVTAC e da GECJAO continuam limitadas ao teto.
      </Opcao>
      <Opcao ativa={folga} nome="Sim">
        a diferença de cada mês fica limitada à folga. Quem já recebe, somando essas parcelas, um
        valor igual ou acima do teto tem folga zero e não recebe nada naquele mês. Exemplo:
        diferença de R$ 2.000,00 e folga de R$ 500,00 → paga R$ 500,00.
      </Opcao>
    </Ajuda>
  );
}

export function AjudaLimite35({ limite, teto }: { limite: Limite35; teto: number }) {
  return (
    <Ajuda titulo="Limite de 35% para indenizações">
      <p>
        Verifica se ainda cabe a diferença dentro do limite de 35% para verbas indenizatórias. O{" "}
        <b>espaço</b> do mês é:
      </p>
      <p className="my-1 rounded bg-muted px-2 py-1 text-xs">
        espaço = 35% × base − indenizações já pagas no mês (as marcadas na lista abaixo)
      </p>
      <p>A diferença do mês é paga até o valor do espaço. Se o espaço for zero, nada é pago.</p>
      <Opcao ativa={limite === "nenhum"} nome="Sem limite">
        a diferença é paga inteira, sem verificar os 35%.
      </Opcao>
      <Opcao ativa={limite === "subsidio"} nome="35% do subsídio">
        a base é o subsídio do próprio membro no mês. Exemplo: subsídio de R$ 40.000,00 → 35% = R$
        14.000,00; se ele já recebeu R$ 12.000,00 de indenizações marcadas, o espaço é R$ 2.000,00.
      </Opcao>
      <Opcao ativa={limite === "teto"} nome="35% do teto">
        a base é o teto, igual para todos: 35% × {brl(teto)} = {brl(0.35 * teto)}. Desse valor saem
        as indenizações marcadas que o membro já recebeu no mês.
      </Opcao>
      <p className="mt-2 text-xs text-muted-foreground">
        Se a folga do teto também estiver em &quot;Sim&quot;, vale o menor dos dois limites.
      </p>
    </Ajuda>
  );
}

/** Frase curta, abaixo do campo, sobre a opção escolhida. */
export function ResumoFolga({ folga }: { folga: boolean }) {
  return (
    <span className="block text-xs text-muted-foreground">
      {folga
        ? "Cada diferença mensal é limitada à folga até o teto."
        : "Paga a diferença inteira, sem limitar à folga do teto."}
    </span>
  );
}

export function ResumoLimite35({ limite, teto }: { limite: Limite35; teto: number }) {
  return (
    <span className="block text-xs text-muted-foreground">
      {limite === "nenhum"
        ? "Paga a diferença inteira, sem verificar os 35%."
        : limite === "subsidio"
          ? "Limita a diferença a 35% do subsídio do membro, menos as indenizações marcadas."
          : `Limita a diferença a ${brl(0.35 * teto)} (35% do teto), menos as indenizações marcadas.`}
    </span>
  );
}

/** Explicação de cada indenização que pode contar no limite de 35%. */
const TEXTO_IND: Record<string, { codigos: string; texto: React.ReactNode }> = {
  gecjao: {
    codigos: "09700, 09701, 09706, 09707 (ofícios) e 09800, 09801, 09802, 09806 (funções)",
    texto: (
      <>
        Gratificação por exercício cumulativo de ofícios e de funções da administração superior, com
        as diferenças, estornos e devoluções do mês. Tem natureza indenizatória e, por isso, pode
        ser considerada no limite. É paga todo mês a quem acumula ofício ou exerce função.
      </>
    ),
  },
  ind_licenca_premio: {
    codigos: "02300",
    texto: (
      <>
        Conversão em dinheiro da licença-prêmio não usufruída. É eventual e costuma ter valor alto:
        quando é paga a muitos membros no mesmo mês, sozinha pode esgotar o espaço dos 35% naquele
        mês.
      </>
    ),
  },
  ind_ferias: {
    codigos: "05700 e 05707 (estorno)",
    texto: (
      <>
        Indenização de férias não usufruídas, líquida dos estornos. Também é eventual e de valor
        alto; nos meses em que é paga, tende a zerar o espaço dos 35%.
      </>
    ),
  },
  ind_terco_ferias: {
    codigos: "05000",
    texto: (
      <>
        Adicional de 1/3 pago quando o membro tira férias. Neste levantamento foi classificado como
        verba indenizatória, fora da base de cálculo da PVTAC e da GECJAO.
      </>
    ),
  },
  ind_abono_permanencia: {
    codigos: "05200, 05201 (diferença) e 05206 (meses anteriores)",
    texto: (
      <>
        Pago a quem já cumpre os requisitos para se aposentar e continua em atividade; equivale à
        contribuição previdenciária. É mensal para quem recebe e foi classificado como verba
        indenizatória neste levantamento.
      </>
    ),
  },
  ind_auxilio_saude: {
    codigos: "08800, 08801 (diferença) e 08806 (meses anteriores)",
    texto: <>Auxílio-saúde. Verba mensal e recorrente, paga à maior parte dos membros.</>,
  },
  ind_primeira_infancia: {
    codigos: "10000",
    texto: (
      <>
        Gratificação de primeira infância, paga só em maio e junho de 2026 e depois derrubada. Fica
        fora de qualquer base de cálculo, mas foi efetivamente paga nesses meses.
      </>
    ),
  },
  ind_redutor_teto: {
    codigos: "10100, 10101, 10106 (descontos) e 10102, 10108 (devoluções e estornos)",
    texto: (
      <>
        Redutor aplicado pela folha quando as verbas indenizatórias passam do limite. O valor é
        quase sempre <b>negativo</b>: se marcado, abate das indenizações e <b>aumenta</b> o espaço;
        se desmarcado, as indenizações consideradas ficam maiores e o espaço <b>diminui</b>.
      </>
    ),
  },
  ind_estornos_devolucoes: {
    codigos: "01007, 04502, 04507 e 07102",
    texto: (
      <>
        Estornos e devoluções de indenizações (cumulação, função e diárias). São valores{" "}
        <b>negativos</b>: se marcados, reduzem as indenizações consideradas e aumentam o espaço.
      </>
    ),
  },
};

export type OcorrenciaMes = { c: string; n: number; total: number };

export function AjudaIndenizacao({
  chave,
  titulo,
  porMes,
}: {
  chave: string;
  titulo: string;
  porMes: OcorrenciaMes[];
}) {
  const t = TEXTO_IND[chave];
  if (!t) return null;
  const comValor = porMes.filter((m) => m.n > 0);
  return (
    <Ajuda titulo={titulo}>
      <p>{t.texto}</p>
      <p className="mt-2 text-xs text-muted-foreground">Rubricas: {t.codigos}.</p>
      <p className="mt-2">
        <b>Marcado:</b> o valor pago no mês é descontado do espaço de 35%. <b>Desmarcado:</b> não
        entra na conta.
      </p>
      {porMes.length > 0 && (
        <div className="mt-2">
          <p className="font-semibold">No arquivo carregado:</p>
          {comValor.length === 0 ? (
            <p>não há valores em nenhuma competência.</p>
          ) : (
            <table className="mt-1 w-full text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="text-left font-normal">Competência</th>
                  <th className="text-right font-normal">Membros</th>
                  <th className="text-right font-normal">Total</th>
                </tr>
              </thead>
              <tbody>
                {porMes.map((m) => (
                  <tr key={m.c}>
                    <td>{m.c}</td>
                    <td className="text-right tabular-nums">{m.n}</td>
                    <td className="text-right tabular-nums">{brl(m.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </Ajuda>
  );
}

export function AjudaListaIndenizacoes() {
  return (
    <Ajuda titulo="Indenizações que contam no limite de 35%">
      <p>
        O limite de 35% considera as indenizações <b>já pagas no mês</b>. Esta lista define quais
        delas entram nessa conta: quanto mais itens marcados, menor o espaço que sobra para a
        diferença.
      </p>
      <p className="mt-2">
        Com todos os itens marcados, a conta considera a GECJAO paga e todas as verbas
        indenizatórias. Desmarcando itens, é possível comparar cenários, por exemplo, com e sem as
        indenizações eventuais de férias e de licença-prêmio.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Entre parênteses, ao lado de cada item, está o total pago de maio a setembro. Os itens só
        têm efeito quando um limite de 35% está selecionado.
      </p>
    </Ajuda>
  );
}

export function AjudaTeto({ teto, tetoArquivo }: { teto: number; tetoArquivo: number | null }) {
  const alterado = tetoArquivo !== null && Math.abs(teto - tetoArquivo) > 0.005;
  return (
    <Ajuda titulo="Teto (R$)">
      <p>
        Teto remuneratório constitucional usado em todos os meses da simulação. Ao abrir o arquivo,
        o campo recebe o valor que veio nele
        {tetoArquivo !== null ? ` (${brl(tetoArquivo)})` : ""}.
      </p>
      <p className="mt-2 font-semibold">Onde o teto entra no cálculo:</p>
      <ul className="ml-4 list-disc">
        <li>
          <b>Base da PVTAC:</b> subsídio + ATS + outras remuneratórias, limitada ao teto.
        </li>
        <li>
          <b>Base da GECJAO:</b> igual à base da PVTAC (a PVTAC é indenizatória e não entra).
        </li>
        <li>
          <b>Folga:</b> teto − parcelas já pagas no mês (usada quando a diferença é limitada à
          folga).
        </li>
        <li>
          <b>35% do teto:</b> 35% × {brl(teto)} = {brl(0.35 * teto)} (usado quando essa base é
          escolhida para o limite de 35%).
        </li>
      </ul>
      <p className="mt-2">
        Mudar o valor permite simular outro teto: as bases, a folga e o limite de 35% são
        recalculados. Os valores pagos que vieram no arquivo não mudam.
      </p>
      {alterado && (
        <p className="mt-2 rounded bg-accent px-2 py-1 text-xs">
          O teto em uso ({brl(teto)}) é diferente do que veio no arquivo ({brl(tetoArquivo!)}).
        </p>
      )}
    </Ajuda>
  );
}
