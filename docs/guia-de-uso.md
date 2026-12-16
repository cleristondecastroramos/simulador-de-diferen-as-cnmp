# Guia de uso

Este guia percorre a tela do simulador de cima para baixo e explica cada campo, botão e resultado. As fórmulas estão em [calculo.md](calculo.md), e o formato dos arquivos em [arquivos.md](arquivos.md).

O sistema foi pensado para **telas de computador**: ocupa a largura inteira da janela e as tabelas têm grade, para facilitar a leitura.

---

## 1. Importação

1. Clique em **"Carregar arquivos CSV"**.
2. Selecione o `dados_simulador.csv` e, se quiser ver os contracheques no detalhamento, também o `contracheques_simulador.csv`. Os dois podem ser selecionados de uma vez (Ctrl + clique).
3. Ao lado do botão, aparece a situação de cada arquivo:
   - **Dados:** nome do arquivo, número de linhas e de competências;
   - **Contracheques:** nome do arquivo e número de rubricas, ou "não carregado (opcional…)".
4. Logo abaixo, aparece o resultado da **conferência com o cálculo do levantamento**:
   - ✓ verde: o cálculo do app reproduz, em todas as linhas, a diferença calculada pelo script do levantamento;
   - ✗ vermelho: há divergência. Não use os valores antes de verificar.

Para trocar um arquivo, basta carregá-lo de novo. Se um arquivo estiver fora do formato, o app mostra uma mensagem dizendo o que falta. Os dados ficam só na memória do navegador: ao recarregar a página, carregue os arquivos de novo.

---

## 2. Cenário

Aqui ficam os parâmetros da simulação. Todos os resultados abaixo são recalculados na hora. Cada campo tem um ícone **ⓘ**: clique nele (ou passe o mouse) para ver uma explicação do parâmetro, com o efeito da opção selecionada no momento.

### Diferença limitada à folga do teto?

- **Não:** paga a diferença inteira.
- **Sim:** paga no máximo o que ainda cabe abaixo do teto naquele mês, considerando tudo o que o membro já recebeu.

### Limite de 35% para indenizações

- **Sem limite:** não verifica os 35%.
- **35% do subsídio:** a soma das indenizações marcadas mais a diferença não pode passar de 35% do subsídio do membro no mês.
- **35% do teto:** idem, tendo o teto como base.

### Teto (R$)

Ao carregar os dados, o campo recebe o teto que veio no arquivo (o valor mais frequente, se houver mais de um). Altere-o para simular outro valor. Uma linha com teto proporcional aos dias do mês acompanha a mudança na mesma proporção. O teto muda as bases da PVTAC e da GECJAO, a folga e, no caso de "35% do teto", o próprio limite.

### Indenizações que contam no limite de 35%

Esta lista só fica ativa quando um limite de 35% está escolhido. Marque os tipos de indenização que devem ocupar o espaço dos 35%:

- GECJAO paga no mês;
- indenização de licença-prêmio;
- indenização de férias;
- adicional de 1/3 de férias;
- abono de permanência;
- auxílio-saúde;
- gratificação de primeira infância;
- redutor de teto das indenizatórias;
- estornos e devoluções.

Mais detalhes sobre cada tipo:

- **Total entre parênteses:** cada item mostra o total pago no período, em todos os membros e meses.
- **Explicação ⓘ:** cada item tem a sua, com as rubricas da folha que o compõem e quanto foi pago em cada mês.
- **Atalhos:** "Marcar todas" e "Desmarcar todas" agilizam a escolha.

---

## 3. Resultados

Os resultados aparecem depois que os dados são carregados.

### Cartões de resumo

- **Total a pagar:** a soma dos lançamentos, já arredondados ao centavo. Abaixo, o total sem arredondamento e quantos meses-membro foram reduzidos pelos limites.
- **Membros com diferença:** quantos membros têm pelo menos um lançamento maior que zero.
- **Lançamentos (> 0):** número de pares membro × competência com valor a pagar.

### Por competência e gráfico

A tabela mostra, para cada mês, os membros com valor, os lançamentos, os meses limitados e o total. O gráfico ao lado traz o total de cada competência escrito sobre a coluna.

### Comparativo dos 6 cenários

Cada cartão mostra o total, o número de membros e o de lançamentos de uma combinação:

- folga do teto: Sim ou Não;
- limite de 35%: sem limite, 35% do subsídio ou 35% do teto.

O cartão do cenário atual fica destacado. **Clique em um cartão para aplicar aquele cenário.**

### Por membro

Lista os membros com o total do período no cenário atual.

- **Buscar:** filtra por nome ou matrícula.
- **Ordenar por:** total (maior ou menor primeiro), nome (A–Z ou Z–A) ou matrícula (crescente ou decrescente). Também dá para clicar no título da coluna: ⇅ indica que a coluna é ordenável, e ▲ ou ▼ indica a ordem atual.
- **Exportar lançamentos (CSV):** baixa o arquivo de lançamentos do cenário atual (veja [arquivos.md](arquivos.md#3-csv-de-lançamentos-exportado)).
- **Relatório para impressão:** abre o relatório do cenário (seção 5 deste guia).
- **Detalhar:** abre o detalhamento do membro (seção 4 deste guia).

---

## 4. Detalhamento do membro

Abre numa janela ampla, que fecha com o **×** ou com a tecla Esc.

### Comparativo mensal: pago × devido

Uma linha por competência, com estas colunas:

- subsídio;
- PVTAC paga, PVTAC devida e diferença de PVTAC;
- GECJAO paga, GECJAO devida e diferença de GECJAO;
- diferença do mês;
- valor a pagar.

Quando um limite reduziu o valor, o mês mostra "(limitado à folga)" ou "(limitado a 35%)". A última linha traz os totais. **Clique em uma competência**, na tabela ou nos botões de mês, para ver as duas partes seguintes.

### Contracheque do mês

Todas as rubricas da folha daquele mês: código, descrição, proventos e descontos. Uma **etiqueta colorida** mostra como cada rubrica entra no cálculo:

- Subsídio (base), ATS (base), Outras remuneratórias (base);
- PVTAC paga, GECJAO paga;
- Indenizatória, com o tipo;
- Fora do cálculo, para descontos, contribuições e IR.

O rodapé traz o total de proventos, o de descontos e o líquido.

Rubricas pagas num mês mas consideradas em outro aparecem destacadas. É o caso de um retroativo de PVTAC pago em setembro e referente a agosto, que aparece com o aviso "Considerada em ago/2026". No contracheque de agosto, a mesma rubrica aparece em **"Rubricas pagas em outro mês e consideradas nesta competência"**.

Sem o `contracheques_simulador.csv`, esta parte mostra um aviso para carregá-lo.

### Memória de cálculo do mês

O cálculo passo a passo, com os valores do membro:

1. **Base da PVTAC:** subsídio + ATS + outras remuneratórias, limitada ao teto.
2. **PVTAC paga × devida:** alíquota, valor pago, valor devido e diferença.
3. **Base da GECJAO:** igual à base da PVTAC (a PVTAC é indenizatória e não entra).
4. **GECJAO paga × devida:** alíquota, valor pago, valor devido e diferença.
5. **Diferença e limites do cenário:** a diferença do mês, a folga e o espaço de 35%, com a lista das indenizações que contaram, e o **valor a pagar**.

### Imprimir detalhamento

O botão **"Imprimir detalhamento"** abre o relatório deste membro (seção 5 deste guia).

---

## 5. Relatórios para impressão

Os relatórios abrem numa página no formato A4. Use **"Imprimir / salvar em PDF"** e escolha a impressora ou a opção "Salvar como PDF" do navegador. **"← Voltar ao simulador"** retorna à tela, com o mesmo cenário.

### Relatório geral (botão "Relatório para impressão")

1. **Cenário simulado:** os parâmetros e o resultado da conferência.
2. **Resultado:** total a pagar, total sem arredondamento, membros, lançamentos e meses limitados.
3. **Por competência:** tabela com as diferenças brutas de PVTAC e GECJAO e o valor a pagar, mais o gráfico "Valor a pagar por competência".
4. **Comparativo dos 6 cenários:** o cenário do relatório aparece em negrito.
5. **Valores a pagar por membro:** um membro por linha e uma coluna por competência, em ordem alfabética.
6. **Detalhamento por membro**, opcional: marque **"Incluir o detalhamento de cada membro"** no topo da página. Cada membro com valor a pagar ganha uma ou mais páginas, com o comparativo, os contracheques e a memória de cálculo de cada mês. A montagem pode levar alguns segundos.

### Relatório do membro (botão "Imprimir detalhamento")

1. **Cenário simulado.**
2. **Detalhamento do membro:**
   - o comparativo pago × devido;
   - o gráfico "Valor a pagar ao membro por competência";
   - para cada competência, o contracheque e a memória de cálculo.

**Dicas de impressão:**

- **Cores:** as cores e linhas vermelhas da identidade visual saem impressas.
- **Quebras de página:** os gráficos e os passos da memória de cálculo não se dividem entre duas páginas.

---

## Perguntas frequentes

**O total a pagar difere um pouco do "total sem arredondamento". Está errado?**
Não. Cada lançamento é arredondado ao centavo, mês a mês. O total a pagar é a soma desses valores arredondados, e a diferença vem só do arredondamento.

**Um membro tem diferença, mas não aparece com lançamento. Por quê?**
A diferença dele em cada mês é menor que meio centavo, então arredonda para R$ 0,00. Só valores maiores que zero geram lançamento.

**Mudei o teto e a conferência continua ✓. Faz sentido?**
Sim. A conferência sempre usa o teto do arquivo, sem limites, para comparar com o cálculo do levantamento. Ela não depende do cenário da tela.

**Preciso carregar o arquivo de contracheques?**
Não. Ele só alimenta a parte "Contracheque" do detalhamento e dos relatórios. Os cálculos dependem apenas do `dados_simulador.csv`.
