# Desenvolvimento

## Tecnologias

| Camada    | Tecnologia                                                                       |
| --------- | -------------------------------------------------------------------------------- |
| Framework | [TanStack Start](https://tanstack.com/start) (React 19, roteamento por arquivos) |
| Build     | Vite 8                                                                           |
| Estilo    | Tailwind CSS v4 e componentes shadcn/ui (Radix)                                  |
| Gráficos  | Recharts                                                                         |
| Testes    | Vitest                                                                           |
| Qualidade | ESLint e Prettier                                                                |

Não há backend nem banco de dados: o app inteiro roda no navegador.

---

## Estrutura do código

```
src/
├── lib/
│   └── simulador.ts          ← regras de cálculo e leitura dos CSVs (funções puras)
├── routes/
│   ├── __root.tsx            ← casca da aplicação (HTML, título, estilos)
│   └── index.tsx             ← página única: importação, cenário, resultados e relatórios
├── components/
│   ├── ajuda-cenario.tsx     ← explicações (ⓘ) dos parâmetros do cenário e das indenizações
│   ├── detalhe-membro.tsx    ← janela de detalhamento e sua versão de impressão
│   ├── grafico-competencia.tsx ← gráfico de colunas usado nos relatórios
│   ├── relatorio.tsx         ← relatório A4 (geral e de um membro)
│   └── ui/                   ← componentes shadcn/ui (gerados; evite editar)
├── test/
│   ├── simulador.test.ts     ← testes do cálculo e da leitura de arquivos (dados fictícios)
│   └── app-routing.test.tsx  ← teste de rota da página inicial
├── styles.css                ← tema (cores do MPPI), estilo sem cantos arredondados, grade das tabelas e regras de impressão
└── routeTree.gen.ts          ← gerado automaticamente pelo TanStack Router (não editar)
public/
└── logo-mppi.png             ← logomarca usada no cabeçalho e nos relatórios
docs/                         ← esta documentação
```

### `src/lib/simulador.ts`

| Função / tipo                              | Para quê                                                            |
| ------------------------------------------ | ------------------------------------------------------------------- |
| `Linha`, `Cenario`, `Resultado`, `Rubrica` | Tipos dos dados, do cenário e do resultado de uma linha             |
| `CATEGORIAS`                               | Os 8 tipos de indenização (chave da coluna `ind_*` e rótulo)        |
| `parseCSV(text)`                           | Lê e valida o `dados_simulador.csv`                                 |
| `parseContracheques(text)`                 | Lê o `contracheques_simulador.csv`                                  |
| `tipoArquivo(text)`                        | Diz se um CSV é de dados ou de contracheques, pelo cabeçalho        |
| `splitLinha(l)`                            | Divide uma linha CSV respeitando campos entre aspas                 |
| `modelo(r, teto)`                          | Colunas R a X do modelo (base da GECJAO = base da PVTAC)            |
| `espaco35(r, c)`                           | Espaço disponível no limite de 35%                                  |
| `calcular(r, c)`                           | Resultado completo de uma linha num cenário (bruto, limites, valor) |
| `centavos(x)`                              | Arredondamento ao centavo, meio centavo para cima                   |
| `exportCSV(rows)`                          | Gera o CSV de lançamentos                                           |
| `brl`, `num2`, `parseNum`, `ordemComp`     | Formatação e ordenação                                              |

As regras estão explicadas em [calculo.md](calculo.md).

---

## Comandos

Instale as dependências uma vez:

```powershell
npm install
```

| Comando              | O que faz                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento, com recarga automática                                                      |
| `npm test`           | Roda os testes uma vez                                                                                   |
| `npm run test:watch` | Testes em modo observação                                                                                |
| `npm run lint`       | ESLint                                                                                                   |
| `npm run format`     | Prettier em todo o projeto. Prefira formatar só os arquivos alterados: `npx prettier --write <arquivos>` |
| `npm run build`      | Build de produção                                                                                        |
| `npm run preview`    | Serve o build localmente                                                                                 |

Para testar com os dados reais, rode `npm run dev` e carregue os CSVs da pasta do levantamento pela própria tela. Não copie os arquivos para dentro do projeto.

---

## Regras do projeto

1. **Cálculo só em `src/lib/simulador.ts`**, com funções puras e testadas. A tela não refaz contas: chama `calcular`. Assim, as regras ficam testáveis e num só lugar.
2. **Toda mudança no cálculo vem com teste** em `src/test/simulador.test.ts`, e os testes usam **apenas dados fictícios**.
3. **Nenhum dado real no repositório**: nada de CSV de membros, nomes ou matrículas reais em código, testes ou documentação.
4. **Sem backend.** Os arquivos são lidos no navegador e ficam só na memória.
5. **Linguagem neutra.** O sistema é uma ferramenta de análise de cenários: textos, explicações e relatórios não apresentam nenhum parâmetro como decisão já tomada.
6. **Arquivos gerados:** não edite `src/routeTree.gen.ts` nem os componentes de `src/components/ui/`. O servidor de desenvolvimento e o build regeneram o `routeTree.gen.ts`. Se ele aparecer modificado só por quebra de linha, descarte a alteração com `git checkout -- src/routeTree.gen.ts`.
7. **Histórico:** nunca faça force push nem reescreva commits já enviados, porque o Lovable perde o histórico.

### Verificação antes de enviar

```powershell
npx tsc --noEmit
```

```powershell
npm run lint
```

```powershell
npm test
```

```powershell
npm run build
```

---

## Como fazer mudanças comuns

### Incluir um novo tipo de indenização no limite de 35%

1. No script do levantamento, acrescente o tipo, com as rubricas da folha que o compõem, e exporte a nova coluna `ind_<tipo>` no `dados_simulador.csv`. O valor dela também precisa entrar em `verbas_ind`.
2. Em `src/lib/simulador.ts`, acrescente `{ key: "ind_<tipo>", label: "…" }` a `CATEGORIAS`. A coluna passa a ser obrigatória na leitura e o tipo aparece na lista da tela.
3. Em `src/components/ajuda-cenario.tsx`, acrescente o texto da explicação em `TEXTO_IND`.
4. Atualize os testes e a tabela de colunas em [arquivos.md](arquivos.md).

### Mudar uma fórmula

1. Altere `modelo`, `espaco35` ou `calcular` em `src/lib/simulador.ts`.
2. Ajuste ou acrescente os testes.
3. Atualize a memória de cálculo em `src/components/detalhe-membro.tsx` (`MemoriaCalculo`), se os passos mudarem.
4. Atualize [calculo.md](calculo.md).

Lembre-se de que a conferência compara o app com a coluna `ref_dif_nao`, que vem do cálculo em Python do script do levantamento (`scripts/calculo_oficio57.py`, fora deste repositório). Uma mudança que altere o cenário sem limites vai aparecer como divergência até que o script seja ajustado da mesma forma e o `dados_simulador.csv` seja gerado de novo.

---

## Integração com o Lovable

O repositório está conectado ao projeto no [Lovable](https://lovable.dev/projects/c8438b7f-3e48-45ca-a7e7-70a7ff3ee38a).

- O que é enviado (push) para a `main` aparece no editor do Lovable.
- O que é feito no Lovable vira commit na `main`.

Por isso:

- mantenha a `main` sempre funcionando (testes e build passando);
- não reescreva o histórico publicado;
- as regras do Lovable para agentes ficam no bloco `LOVABLE` de [`AGENTS.md`](../AGENTS.md). As regras próprias do projeto ficam logo abaixo desse bloco.
