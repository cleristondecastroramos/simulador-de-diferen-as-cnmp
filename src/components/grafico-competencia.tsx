import { Bar, BarChart, LabelList, XAxis } from "recharts";
import { brl } from "../lib/simulador";

/** Gráfico de colunas para impressão: valor a pagar por competência, com rótulos de dados.
 * Largura fixa e sem animação, para sair completo no papel. */
export function GraficoCompetencia({
  dados,
  titulo = "Valor a pagar por competência",
}: {
  dados: { c: string; total: number }[];
  titulo?: string;
}) {
  return (
    <div className="mt-3 break-inside-avoid">
      <p className="mb-1 font-semibold">{titulo}</p>
      <BarChart
        width={680}
        height={210}
        data={dados}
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
  );
}
