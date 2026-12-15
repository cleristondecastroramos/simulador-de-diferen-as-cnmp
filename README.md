# Simulador de Diferenças CNMP

Crie um app web simples em React + Tailwind, em português, chamado "Simulador Ofício CNMP 57/2026 – PVTAC e GECJAO". Sem login e sem banco de dados: tudo roda no navegador.

1. Importação: botão para carregar um arquivo CSV (separador ";", decimal com vírgula, codificação UTF-8 com BOM). O arquivo tem uma linha por membro e competência, com as colunas: competencia, matricula, nome, subsidio, gecjao_paga, verbas_ind, dif_pvtac, dif_gecjao, folga_teto. Os dados ficam só na memória e não são enviados a nenhum servidor.

2. Controles de cenário:

- "Diferença limitada à folga do teto?": Sim / Não (padrão: Não).

- "Limite de 35% para indenizações": Sem limite / 35% do subsídio / 35% do teto (padrão: Sem limite).

- Campo "Teto", com o valor padrão 46366,19.

3. Cálculo por linha:

- bruto = max(0, dif_pvtac + dif_gecjao)

- Se o limite da folga do teto estiver em "Sim": bruto = min(bruto, folga_teto)

- Se houver limite de 35%: base = subsidio (ou teto), espaço = max(0, 0,35 × base − (gecjao_paga + verbas_ind)) e bruto = min(bruto, espaço)

- valor_a_pagar = max(0, bruto), arredondado ao centavo

4. Tela:

- Cards com o total a pagar, o número de membros com diferença e o número de lançamentos (> 0).

- Tabela por competência (mai a set/2026).

- Gráfico de barras por competência.

- Tabela por membro com busca, ordenação e detalhe mês a mês.

- Comparativo dos 6 cenários lado a lado.

- Botão para exportar os lançamentos do cenário escolhido em CSV, com as colunas matricula; nome; competencia; rubrica "Ofício CNMP 57/2026"; descricao "Ofício 57/2026 CNMP"; valor.

Use valores em reais no formato brasileiro. Visual limpo e institucional.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c8438b7f-3e48-45ca-a7e7-70a7ff3ee38a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
