# Simulador de Diferenças CNMP

Simulador da diferença de PVTAC e GECJAO (Ofício-Circular CNMP nº 57/2026), competências de maio a setembro de 2026. Roda só no navegador: sem login, sem banco de dados e sem envio dos dados a servidores.

## Uso

1. Gere os arquivos `dados_simulador.csv` e `contracheques_simulador.csv` com o script do levantamento (`python scripts/calculo_oficio57.py`, fora deste repositório).
2. Carregue os arquivos na tela (podem ser escolhidos juntos; o de contracheques é opcional e alimenta o detalhamento por membro). O app confere o cálculo com o valor da planilha-modelo em cada linha e mostra o resultado da conferência.
3. Escolha o cenário: limite pela folga do teto (Sim/Não), limite de 35% para indenizações (sem limite, 35% do subsídio ou 35% do teto), valor do teto e quais indenizações contam no limite de 35%.
4. Exporte os lançamentos do cenário escolhido, no layout da folha.

**Nunca grave o CSV com dados de membros neste repositório.** Os testes usam apenas dados fictícios.

## Cálculo

Em `src/lib/simulador.ts`, testado em `src/test/simulador.test.ts`. Reproduz as colunas R a Y da planilha-modelo:

- R = MIN(G + H + I; teto); S = P × R (P × G para aposentado sem paridade e pensionista); T = MIN(G + H + I + S; teto)
- U = Q × T, se faz jus à GECJAO e é ativo ou cedido; V = S − K; W = U − L
- X (folga) = MAX(0; teto − (G + H + I + J + K + L + O))
- diferença = MAX(0; V + W), limitada a X (se a folga se aplica) e a MAX(0; 35% × base − indenizações marcadas) (se o limite de 35% se aplica)
- lançamento = diferença arredondada ao centavo, meio centavo para cima

## Arquivo de entrada (`dados_simulador.csv`)

Separador `;`, decimal com vírgula, UTF-8 com BOM, uma linha por membro e competência. Colunas: competencia, matricula, nome, situacao, faz_jus_gecjao, subsidio, ats, outras_rem, gaju, pvtac_paga, gecjao_paga, verbas_ind, teto, pago_outro_orgao, aliq_pvtac, aliq_gecjao, ind_licenca_premio, ind_ferias, ind_terco_ferias, ind_abono_permanencia, ind_auxilio_saude, ind_primeira_infancia, ind_redutor_teto, ind_estornos_devolucoes e, opcional, ref_dif_nao (valor da planilha-modelo, sem limites, para conferência). Os tipos de indenização precisam somar verbas_ind.

## Arquivo de contracheques (`contracheques_simulador.csv`, opcional)

Mesmo formato. Uma linha por rubrica de cada membro e competência: competencia, matricula, codigo, descricao, qtde, proventos, descontos, classificacao (coluna do modelo em que o valor entra), categoria_ind e competencia_considerada (difere da competência de pagamento nos retroativos de PVTAC). Campos com `;` vêm entre aspas. Alimenta o detalhamento por membro: contracheque do mês, comparativo pago × devido e memória de cálculo.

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
