# Simulador de Diferenças – Ofício-Circular CNMP nº 57/2026

Ferramenta de **análise de cenários** para a diferença de **PVTAC** (Parcela de Valorização por Tempo de Atuação na Carreira) e **GECJAO** (Gratificação por Exercício Cumulativo de Jurisdição, Acervo e Ofícios) dos membros do Ministério Público do Estado do Piauí (MPPI), nas competências de **maio a setembro de 2026**, segundo o Ofício-Circular CNMP nº 57/2026.

O simulador segue as fórmulas da planilha-modelo, com uma diferença: a base da GECJAO é igual à base da PVTAC, sem somar a PVTAC devida (a planilha-modelo soma). Ele permite comparar o efeito de cada parâmetro: a limitação à folga do teto, o limite de 35% para indenizações, o valor do teto e as indenizações que entram nesse limite. Para cada membro, ele mostra o contracheque, o comparativo entre o valor pago e o valor devido e a memória de cálculo mês a mês. Também gera o relatório para impressão e o arquivo de lançamentos para a folha.

> O sistema serve para **analisar cenários e apoiar decisões**. Nenhum parâmetro vem pré-definido como decisão tomada: os valores iniciais são só um ponto de partida para a simulação.

---

## Privacidade e segurança dos dados

- **Tudo roda no navegador.** O app não tem login, banco de dados nem servidor de aplicação. Os arquivos CSV são lidos e mantidos apenas na memória da aba aberta. Ao fechar ou recarregar a página, os dados somem.
- **Nenhum dado é enviado pela rede.** O processamento é local e o servidor que hospeda o app só entrega a página.
- **Os dados de membros nunca entram neste repositório.** Os arquivos `dados_simulador.csv` e `contracheques_simulador.csv` são gerados e guardados fora daqui, na pasta do levantamento. Os testes automatizados usam apenas dados fictícios.

---

## Começo rápido

1. **Gere os arquivos de entrada** com o script do levantamento. O script fica fora deste repositório, na pasta do levantamento:
   ```powershell
   python scripts/calculo_oficio57.py
   ```
   Ele produz:
   - `dados_simulador.csv`, obrigatório: uma linha por membro e competência, com os valores que entram no cálculo;
   - `contracheques_simulador.csv`, opcional: todas as rubricas dos contracheques, usadas no detalhamento por membro.
2. **Abra o simulador** e clique em **"Carregar arquivos CSV"**. Os dois arquivos podem ser escolhidos juntos.
3. Confira a mensagem de **conferência**: ela diz se o cálculo do app reproduz, em todas as linhas, a diferença calculada pelo script do levantamento.
4. **Escolha o cenário** na seção 2 e analise os resultados, a comparação entre os 6 cenários e o detalhamento de cada membro.
5. **Imprima o relatório** ou **exporte os lançamentos** do cenário escolhido.

O passo a passo completo de cada tela está no [Guia de uso](docs/guia-de-uso.md).

---

## O que o sistema faz

| Recurso                    | Onde                          | Para quê                                                                                                                                  |
| -------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Importação e conferência   | Seção 1                       | Lê os CSVs, valida o formato e compara o cálculo com o do script do levantamento, linha a linha                                           |
| Parâmetros do cenário      | Seção 2                       | Folga do teto, limite de 35%, valor do teto e indenizações que contam no limite, cada um com uma explicação (ícone ⓘ)                     |
| Resultado                  | Cartões                       | Total a pagar, total sem arredondamento, membros com diferença e número de lançamentos                                                    |
| Por competência            | Tabela e gráfico              | Membros, lançamentos, meses limitados e total de cada mês                                                                                 |
| Comparativo dos 6 cenários | Cartões                       | O total de cada combinação de folga (Sim/Não) e limite de 35% (sem limite, do subsídio, do teto); clicar em um cartão aplica o cenário    |
| Por membro                 | Tabela                        | Busca por nome ou matrícula e ordenação por total, nome ou matrícula                                                                      |
| Detalhamento do membro     | Janela "Detalhar"             | Comparativo pago × devido, contracheque completo e memória de cálculo de cada mês                                                         |
| Relatório para impressão   | Botão no topo da tabela       | Relatório A4 com o cenário, os resultados, o gráfico, o comparativo e os valores por membro; opcionalmente, o detalhamento de cada membro |
| Relatório do membro        | Botão "Imprimir detalhamento" | Relatório A4 de um único membro, com gráfico, contracheques e memória de cálculo                                                          |
| Exportação                 | "Exportar lançamentos (CSV)"  | Arquivo de lançamentos no layout da folha, rubrica "Ofício CNMP 57/2026"                                                                  |

---

## Documentação

| Documento                                       | Conteúdo                                                                                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [Guia de uso](docs/guia-de-uso.md)              | Cada tela e botão, o que cada parâmetro faz e como ler os resultados, o detalhamento e os relatórios                          |
| [Regras de cálculo](docs/calculo.md)            | Fórmulas das colunas R a Y, diferença em relação à planilha-modelo, limites, arredondamento, conferência e exemplos numéricos |
| [Arquivos de entrada e saída](docs/arquivos.md) | Formato e colunas do `dados_simulador.csv`, do `contracheques_simulador.csv` e do CSV de lançamentos exportado                |
| [Desenvolvimento](docs/desenvolvimento.md)      | Tecnologias, estrutura do código, comandos, testes, regras do projeto e integração com o Lovable                              |

---

## Desenvolvimento em resumo

Requer Node.js 22 (ou 20.19 e mais recentes), exigência do Vite 8. O repositório também traz `bun.lock`, de quem usar o Bun.

```powershell
npm install
```

```powershell
npm run dev
```

Outros comandos:

```powershell
npm test
```

```powershell
npm run lint
```

```powershell
npm run build
```

- **Lógica de cálculo:** fica em [`src/lib/simulador.ts`](src/lib/simulador.ts), com funções puras, testadas em [`src/test/simulador.test.ts`](src/test/simulador.test.ts).
- **Tela:** fica em [`src/routes/index.tsx`](src/routes/index.tsx), com os componentes em [`src/components/`](src/components).

Os detalhes estão em [docs/desenvolvimento.md](docs/desenvolvimento.md).

## Lovable

O projeto foi criado e continua conectado ao [Lovable](https://lovable.dev/projects/c8438b7f-3e48-45ca-a7e7-70a7ff3ee38a). O que é enviado (push) para a branch `main` no GitHub aparece no editor do Lovable, e o que é alterado no Lovable vira commit nesta branch.

**Não reescreva o histórico já publicado**: nada de force push nem de rebase, amend ou squash de commits já enviados.
