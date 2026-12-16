# Regras de cálculo

Este documento descreve como o simulador calcula a diferença de PVTAC e GECJAO de cada membro em cada competência. O cálculo reproduz as colunas **R a Y** da planilha-modelo do Ofício-Circular CNMP nº 57/2026.

O código fica em [`src/lib/simulador.ts`](../src/lib/simulador.ts), nas funções `modelo`, `espaco35`, `calcular` e `centavos`. Os testes ficam em [`src/test/simulador.test.ts`](../src/test/simulador.test.ts).

---

## 1. Dados de entrada de cada linha

Cada linha do `dados_simulador.csv` representa **um membro em uma competência**. As letras seguem as colunas da planilha-modelo:

| Letra | Coluna do CSV      | Significado                                              |
| ----- | ------------------ | -------------------------------------------------------- |
| G     | `subsidio`         | Subsídio pago no mês                                     |
| H     | `ats`              | Adicional por tempo de serviço                           |
| I     | `outras_rem`       | Outras parcelas remuneratórias que entram na base        |
| J     | `gaju`             | GAJU                                                     |
| K     | `pvtac_paga`       | PVTAC efetivamente paga                                  |
| L     | `gecjao_paga`      | GECJAO efetivamente paga                                 |
| M     | `verbas_ind`       | Total das verbas indenizatórias do mês                   |
| N     | `teto`             | Teto constitucional informado no arquivo                 |
| O     | `pago_outro_orgao` | Valores pagos por outro órgão, que contam para o teto    |
| P     | `aliq_pvtac`       | Alíquota de PVTAC do membro (ex.: 0,10 = 10%)            |
| Q     | `aliq_gecjao`      | Alíquota de GECJAO do membro                             |
| –     | `situacao`         | Ativo, Cedido, Aposentado sem paridade, Pensionista etc. |
| –     | `faz_jus_gecjao`   | "Sim" se o membro tem direito à GECJAO                   |

As oito colunas `ind_*` detalham por tipo as verbas indenizatórias (M). A soma delas precisa ser igual a M (veja [arquivos.md](arquivos.md)).

---

## 2. Fórmulas (colunas R a Y)

Na tabela, _teto_ é o teto da linha: o valor do campo **Teto (R$)** do cenário, multiplicado pela proporção da linha. Ao carregar o arquivo, o campo recebe o teto predominante do arquivo (o valor de N mais frequente), e o usuário pode alterá-lo para simular outro valor.

A proporção da linha é `N da linha ÷ teto predominante`. Ela vale 1 na maioria das linhas. Fica menor que 1 quando o arquivo traz um teto proporcional aos dias do mês (por exemplo, 27 de 31 dias). Ao mudar o teto do cenário, o teto dessas linhas muda na mesma proporção.

| Coluna | Nome                | Fórmula                                                                              |
| ------ | ------------------- | ------------------------------------------------------------------------------------ |
| **R**  | Base da PVTAC       | `MIN(G + H + I ; teto)`                                                              |
| **S**  | PVTAC devida        | `P × R`. Para **Aposentado sem paridade** e **Pensionista**: `P × G` (só o subsídio) |
| **T**  | Base da GECJAO      | `R` (idêntica à base da PVTAC; a PVTAC é indenizatória e não entra)                  |
| **U**  | GECJAO devida       | `Q × T` se o membro faz jus à GECJAO **e** está Ativo ou Cedido; senão `0`           |
| **V**  | Diferença de PVTAC  | `S − K` (devida − paga; pode ser negativa)                                           |
| **W**  | Diferença de GECJAO | `U − L` (devida − paga; pode ser negativa)                                           |
| **X**  | Folga do teto       | `MAX(0 ; teto − (G + H + I + J + K + L + O))`                                        |
| **Y**  | Diferença a pagar   | `MAX(0 ; V + W)`, reduzida pelos limites do cenário (seção 3)                        |

Observações:

- **V e W são compensadas entre si.** Se a PVTAC foi paga a mais e a GECJAO a menos, as duas diferenças se somam, e só o resultado positivo é pago.
- A **diferença bruta** é `MAX(0 ; V + W)`: o valor antes de qualquer limite.
- **Base da GECJAO (T):** na planilha-modelo, a coluna T repete a base da PVTAC (`T = R`), porque a PVTAC é indenizatória e não entra. Numa versão anterior da planilha, a fórmula era `MIN(G + H + I + S ; teto)`, com a PVTAC devida somada à base. Um `dados_simulador.csv` gerado com essa versão anterior não confere com o app.
- As alíquotas P e Q vêm do arquivo com 10 casas decimais, para reproduzir o cálculo com precisão.

---

## 3. Limites do cenário

### 3.1 Limitação à folga do teto ("Diferença limitada à folga do teto?")

- **Não:** paga a diferença bruta inteira.
- **Sim:** paga no máximo a folga X, isto é, o quanto ainda cabe abaixo do teto depois de tudo o que o membro já recebeu no mês.

### 3.2 Limite de 35% para indenizações

Aplica um teto às parcelas de natureza indenizatória do mês:

```
espaço35 = MAX(0 ; 35% × base − indenizações que contam no limite)
```

- **Sem limite:** não verifica os 35%.
- **35% do subsídio:** `base = G`, o subsídio do próprio membro no mês.
- **35% do teto:** `base = teto` da linha (o do cenário, na proporção da linha).

As **indenizações que contam no limite** são escolhidas na seção 2 do app:

| Opção                                 | Coluna do CSV                                                      |
| ------------------------------------- | ------------------------------------------------------------------ |
| GECJAO paga no mês                    | `gecjao_paga` (L)                                                  |
| Indenização de licença-prêmio         | `ind_licenca_premio`                                               |
| Indenização de férias                 | `ind_ferias`                                                       |
| Adicional de 1/3 de férias            | `ind_terco_ferias`                                                 |
| Abono de permanência                  | `ind_abono_permanencia`                                            |
| Auxílio-saúde                         | `ind_auxilio_saude`                                                |
| Gratificação de primeira infância     | `ind_primeira_infancia`                                            |
| Redutor de teto das indenizatórias    | `ind_redutor_teto` (em geral negativo: desconto que reduz o total) |
| Estornos e devoluções de indenizações | `ind_estornos_devolucoes` (em geral negativo)                      |

O valor a pagar fica limitado ao `espaço35`.

### 3.3 Ordem de aplicação

```
valor = diferença bruta
se folga = Sim e X < valor          → valor = X              (limitado à folga)
se limite 35% ativo e espaço35 < valor → valor = espaço35    (limitado a 35%)
valor = MAX(0 ; valor)
```

Quando um limite reduz o valor, a linha fica marcada como **limitada** ("limitado à folga" ou "limitado a 35%"). Na tela, a contagem aparece como **meses-membro limitados**.

---

## 4. Arredondamento

O valor de cada mês é arredondado **ao centavo, com meio centavo para cima**, da mesma forma que o script do levantamento (`cent()` em Python). Para evitar erros de ponto flutuante, o número é antes fixado em 8 casas decimais (`toFixed(8)`) e só então arredondado.

- Cada membro e competência gera no máximo **um lançamento**. Só valores maiores que zero são lançados.
- Um mês com diferença de frações de centavo arredonda para R$ 0,00 e **não gera lançamento**. Por isso, o número de "membros com diferença" conta só quem tem pelo menos um lançamento positivo.
- O **total a pagar** é a soma dos lançamentos arredondados. O **total sem arredondamento**, mostrado ao lado, é a soma dos valores exatos. A pequena diferença entre os dois vem do arredondamento mês a mês.

---

## 5. Conferência com o cálculo do levantamento

Quando o `dados_simulador.csv` traz a coluna `ref_dif_nao` (a diferença calculada pelo script do levantamento, com as mesmas regras do app, sem limite de folga e sem limite de 35%), o app recalcula todas as linhas nessas mesmas condições e compara:

- **✓ Cálculo conferido**: todas as linhas diferem menos de meio centavo do valor de referência;
- **✗ O cálculo diverge do levantamento**: alguma linha difere mais que isso. A mensagem mostra a maior diferença encontrada e avisa para não usar os valores sem verificar.

A conferência usa o teto do arquivo e considera todas as indenizações, independentemente do cenário escolhido na tela.

---

## 6. Comparativo dos 6 cenários

O app calcula de uma vez as 6 combinações possíveis:

| Folga do teto | Limite de 35%   |
| ------------- | --------------- |
| Não           | Sem limite      |
| Não           | 35% do subsídio |
| Não           | 35% do teto     |
| Sim           | Sem limite      |
| Sim           | 35% do subsídio |
| Sim           | 35% do teto     |

Todas usam o mesmo teto e as mesmas indenizações marcadas na seção 2. Clicar em um cartão aplica aquele cenário à tela.

---

## 7. Exemplo numérico (dados fictícios)

Membro **Ativo** que **faz jus à GECJAO**, teto de R$ 46.366,19:

| Dado                        | Valor     |
| --------------------------- | --------- |
| G subsídio                  | 30.000,00 |
| H ATS                       | 0,00      |
| I outras remuneratórias     | 1.000,00  |
| J GAJU                      | 0,00      |
| K PVTAC paga                | 3.000,00  |
| L GECJAO paga               | 5.000,00  |
| O pago em outro órgão       | 0,00      |
| P alíquota PVTAC            | 10%       |
| Q alíquota GECJAO           | 20%       |
| Auxílio-saúde (indenização) | 2.000,00  |

Cálculo:

| Passo            | Conta                                        | Resultado    |
| ---------------- | -------------------------------------------- | ------------ |
| R base da PVTAC  | MIN(30.000 + 0 + 1.000 ; 46.366,19)          | 31.000,00    |
| S PVTAC devida   | 10% × 31.000                                 | 3.100,00     |
| T base da GECJAO | = R                                          | 31.000,00    |
| U GECJAO devida  | 20% × 31.000                                 | 6.200,00     |
| V dif. PVTAC     | 3.100 − 3.000                                | 100,00       |
| W dif. GECJAO    | 6.200 − 5.000                                | 1.200,00     |
| Diferença bruta  | MAX(0 ; 100 + 1.200)                         | **1.300,00** |
| X folga          | 46.366,19 − (30.000 + 1.000 + 3.000 + 5.000) | 7.366,19     |

Resultado em alguns cenários:

| Cenário                                          | Conta                                     | A pagar                       |
| ------------------------------------------------ | ----------------------------------------- | ----------------------------- |
| Folga Não, sem limite                            | diferença bruta                           | 1.300,00                      |
| Folga Sim                                        | MIN(1.300 ; 7.366,19)                     | 1.300,00 (a folga não limita) |
| 35% do subsídio, GECJAO e auxílio-saúde contam   | espaço = 10.500 − (5.000 + 2.000) = 3.500 | 1.300,00 (não limita)         |
| Idem, com mais 2.500,00 de licença-prêmio no mês | espaço = 10.500 − 9.500 = 1.000           | **1.000,00** (limitado a 35%) |
| Folga Sim, com 6.500,00 pagos em outro órgão     | X = 46.366,19 − 45.500 = 866,19           | **866,19** (limitado à folga) |

---

## 8. Onde o cálculo aparece na tela

A janela **Detalhar** de cada membro mostra esta mesma sequência com os valores reais, em cinco passos:

1. base da PVTAC;
2. PVTAC paga × devida;
3. base da GECJAO;
4. GECJAO paga × devida;
5. diferença e limites do cenário.

Assim, qualquer valor pode ser conferido à mão. Veja o [Guia de uso](guia-de-uso.md#4-detalhamento-do-membro).
