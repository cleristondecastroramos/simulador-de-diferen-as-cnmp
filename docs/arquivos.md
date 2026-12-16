# Arquivos de entrada e saída

O simulador lê dois arquivos CSV e gera um terceiro. Os arquivos de entrada são produzidos pelo script do levantamento (`scripts/calculo_oficio57.py`), que fica **fora deste repositório**, na pasta do levantamento. Esse script extrai os dados das folhas de pagamento e da planilha-modelo.

> **Nunca grave estes arquivos no repositório.** Eles contêm dados pessoais e funcionais dos membros. O app só os lê no navegador e não os envia a lugar nenhum.

## Formato comum

| Item                | Regra                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| Separador de campos | `;` (ponto e vírgula)                                                                                           |
| Decimal             | vírgula (`37765,55`). Ponto como separador de milhar também é aceito (`37.765,55`)                              |
| Codificação         | UTF-8, com ou sem BOM                                                                                           |
| Quebra de linha     | `\r\n` ou `\n`                                                                                                  |
| Campos com `;`      | entre aspas duplas (`"ENTR. INTERMEDIÁRIA; ENTR. FINAL"`); aspas dentro do campo são escritas duplicadas (`""`) |
| Competência         | `mmm/aaaa` em minúsculas: `mai/2026`, `jun/2026`, `jul/2026`, `ago/2026`, `set/2026`                            |
| Nomes das colunas   | não diferenciam maiúsculas de minúsculas e podem vir em qualquer ordem                                          |

O app reconhece o tipo de cada arquivo **pelo cabeçalho**, não pelo nome:

- se o cabeçalho tem `aliq_pvtac`, é o arquivo de dados;
- se tem `codigo` e `proventos`, é o arquivo de contracheques.

Por isso, os dois arquivos podem ser escolhidos juntos e em qualquer ordem.

---

## 1. `dados_simulador.csv` (obrigatório)

Uma linha por **membro e competência**. É a base de todo o cálculo.

| Coluna                    | Letra no modelo | Tipo                 | Descrição                                                                                                                                                                                                                 |
| ------------------------- | --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `competencia`             | –               | texto                | Competência a que o valor se refere (`mai/2026`)                                                                                                                                                                          |
| `matricula`               | –               | texto                | Matrícula do membro                                                                                                                                                                                                       |
| `nome`                    | –               | texto                | Nome do membro                                                                                                                                                                                                            |
| `situacao`                | –               | texto                | `Ativo`, `Cedido`, `Aposentado sem paridade`, `Pensionista` etc. Define as regras de S e U (veja [calculo.md](calculo.md))                                                                                                |
| `faz_jus_gecjao`          | –               | `Sim`/`Não`          | Se o membro tem direito à GECJAO                                                                                                                                                                                          |
| `subsidio`                | G               | número               | Subsídio                                                                                                                                                                                                                  |
| `ats`                     | H               | número               | Adicional por tempo de serviço                                                                                                                                                                                            |
| `outras_rem`              | I               | número               | Outras parcelas remuneratórias da base                                                                                                                                                                                    |
| `gaju`                    | J               | número               | GAJU                                                                                                                                                                                                                      |
| `pvtac_paga`              | K               | número               | PVTAC paga, incluídos os retroativos atribuídos a esta competência                                                                                                                                                        |
| `gecjao_paga`             | L               | número               | GECJAO paga                                                                                                                                                                                                               |
| `verbas_ind`              | M               | número               | Total das verbas indenizatórias                                                                                                                                                                                           |
| `teto`                    | N               | número               | Teto constitucional da linha. O valor mais frequente preenche o campo "Teto (R$)" do app; uma linha com teto diferente (proporcional aos dias) mantém a proporção em relação a ele                                        |
| `pago_outro_orgao`        | O               | número               | Valores pagos por outro órgão que contam para o teto                                                                                                                                                                      |
| `aliq_pvtac`              | P               | número               | Alíquota de PVTAC em fração (0,15 = 15%), com até 10 casas decimais                                                                                                                                                       |
| `aliq_gecjao`             | Q               | número               | Alíquota de GECJAO em fração                                                                                                                                                                                              |
| `ind_licenca_premio`      | –               | número               | Indenização de licença-prêmio                                                                                                                                                                                             |
| `ind_ferias`              | –               | número               | Indenização de férias                                                                                                                                                                                                     |
| `ind_terco_ferias`        | –               | número               | Adicional de 1/3 de férias                                                                                                                                                                                                |
| `ind_abono_permanencia`   | –               | número               | Abono de permanência                                                                                                                                                                                                      |
| `ind_auxilio_saude`       | –               | número               | Auxílio-saúde                                                                                                                                                                                                             |
| `ind_primeira_infancia`   | –               | número               | Gratificação de primeira infância                                                                                                                                                                                         |
| `ind_redutor_teto`        | –               | número               | Redutor de teto das indenizatórias (em geral negativo)                                                                                                                                                                    |
| `ind_estornos_devolucoes` | –               | número               | Estornos e devoluções de indenizações (em geral negativo)                                                                                                                                                                 |
| `ref_dif_nao`             | Y               | número, **opcional** | Diferença calculada pelo script do levantamento (mesmas regras do app), sem limite de folga e sem limite de 35%, com 6 casas decimais. Serve para a [conferência](calculo.md#5-conferência-com-o-cálculo-do-levantamento) |

**Validações feitas pelo app:**

- todas as colunas da tabela, exceto `ref_dif_nao`, precisam existir. Senão, o app avisa quais colunas estão ausentes;
- em cada linha, a soma das oito colunas `ind_*` precisa ser igual a `verbas_ind`, com tolerância de meio centavo. Senão, o app indica a linha, a matrícula e a competência com problema.

---

## 2. `contracheques_simulador.csv` (opcional)

Uma linha por **rubrica** de cada membro e competência. Sem este arquivo, o app funciona normalmente, mas o detalhamento por membro não mostra as rubricas do contracheque.

| Coluna                    | Obrigatória | Descrição                                                                                                                                                                                                   |
| ------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `competencia`             | sim         | Competência da folha em que a rubrica foi paga                                                                                                                                                              |
| `matricula`               | sim         | Matrícula do membro                                                                                                                                                                                         |
| `codigo`                  | sim         | Código da rubrica na folha (ex.: `00100`, `09300`)                                                                                                                                                          |
| `descricao`               | sim         | Descrição da rubrica, como no contracheque                                                                                                                                                                  |
| `qtde`                    | não         | Quantidade ou referência da rubrica                                                                                                                                                                         |
| `proventos`               | sim         | Valor em proventos (0 se for desconto)                                                                                                                                                                      |
| `descontos`               | sim         | Valor em descontos (0 se for provento)                                                                                                                                                                      |
| `classificacao`           | sim         | Coluna do modelo em que o valor entra (tabela abaixo)                                                                                                                                                       |
| `categoria_ind`           | não         | Para as indenizatórias, o tipo (`ind_auxilio_saude`, `ind_ferias` etc.); vazio nas demais                                                                                                                   |
| `competencia_considerada` | sim         | Competência em que o valor entra no cálculo. Em geral é igual a `competencia`; difere quando um valor pago em um mês se refere a outro mês (ex.: retroativo de PVTAC pago em setembro e referente a agosto) |

**Valores de `classificacao`:**

| Valor                   | Etiqueta no app              | Entra em                                            |
| ----------------------- | ---------------------------- | --------------------------------------------------- |
| `subsidio`              | Subsídio (base)              | G                                                   |
| `ats`                   | ATS (base)                   | H                                                   |
| `outras_remuneratorias` | Outras remuneratórias (base) | I                                                   |
| `gaju`                  | GAJU                         | J                                                   |
| `pvtac_paga`            | PVTAC paga                   | K                                                   |
| `gecjao_paga`           | GECJAO paga                  | L                                                   |
| `verbas_indenizatorias` | Indenizatória (+ tipo)       | M e a coluna `ind_*` do tipo                        |
| `desconsiderada`        | Fora do cálculo              | – (descontos, contribuições, IR, consignações etc.) |

**Coerência entre os dois arquivos:** para cada membro e competência considerada, a soma de `proventos − descontos` das rubricas de cada classificação é igual à coluna correspondente do `dados_simulador.csv`. Isso foi verificado com os dados reais: as 5.859 comparações bateram.

No detalhamento, as rubricas com `competencia_considerada` diferente de `competencia` aparecem com um aviso. No mês a que se referem, aparecem na lista "Rubricas pagas em outro mês e consideradas nesta competência".

---

## 3. CSV de lançamentos exportado

O botão **"Exportar lançamentos (CSV)"** gera o arquivo do cenário escolhido na tela, no layout de lançamento da folha:

- **nome:** `lancamentos_oficio_57_2026_folga-<sim|nao>_<nenhum|subsidio|teto>.csv`;
- **formato:** `;`, decimal com vírgula, UTF-8 com BOM, linhas `\r\n`.

| Coluna        | Conteúdo                                     |
| ------------- | -------------------------------------------- |
| `matricula`   | Matrícula                                    |
| `nome`        | Nome                                         |
| `competencia` | Competência da diferença (`mai/2026` …)      |
| `rubrica`     | `Ofício CNMP 57/2026`                        |
| `descricao`   | `Ofício 57/2026 CNMP`                        |
| `valor`       | Valor a pagar no mês, arredondado ao centavo |

- Uma linha por membro e competência, **só para valores maiores que zero**.
- Ordem: competência, depois nome.
- No cenário "folga Não, sem limite", com o teto e todas as indenizações do arquivo, o export é idêntico ao arquivo de lançamentos gerado pelo script do levantamento para esse cenário.
