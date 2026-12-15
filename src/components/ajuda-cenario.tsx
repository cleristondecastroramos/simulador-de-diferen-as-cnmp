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
        PVTAC e da GECJAO continuam limitadas ao teto. Foi a opção decidida pela chefia em
        14/12/2026.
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
        a diferença é paga inteira, sem verificar os 35%. A aplicação desse limite ainda está
        pendente de decisão da chefia.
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
