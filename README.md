# 💰 Meu Dinheiro

**Meu Dinheiro** é um aplicativo de finanças pessoais completo, desenvolvido como um PWA (Progressive Web App) com HTML, CSS e JavaScript puro. Ele oferece controle de contas, cartões de crédito, transações, planejamento de orçamentos, empréstimos e muito mais, com uma interface moderna e intuitiva.

![Versão](https://img.shields.io/badge/versão-3.76.0-purple)
![Licença](https://img.shields.io/badge/licença-MIT-blue)
![Status](https://img.shields.io/badge/status-Beta-orange)

---

## ✨ Funcionalidades

- **Dashboard principal:** Saldo em contas, receitas e despesas do mês, saldo projetado.
- **Visual de banco (v3.73.0):** Cara de banco inspirada no Nubank — roxo #820AD1, cabeçalho da conta com saudação e olho para mostrar/ocultar valores, ações rápidas (Pix, Pagar, Transferir, Depositar) ligadas às funções que já existiam, extrato em estilo bancário e card da meta com visual de Caixinha. A linha verde do saldo foi mantida.
- **Tela Painel (v3.76.0):** novo item 📊 na barra inferior — o mês inteiro numa só tela, sem rolar os 47 cartões da Principal, no layout de referência do Victor: saudação, herói verde escuro com o dinheiro total, seletor de mês, variação contra o mês anterior e a linha verde do saldo; ações em destaque (Nova transação, Ver relatórios); Receitas, Despesas e Saldo do mês; lado a lado a rosca de gastos por categoria e a evolução em barras dos últimos 6 meses com a média diária; transações recentes, metas com barra de progresso (caixinha em destaque), orçamentos com status (dentro / perto do limite / estourado), vencimentos dos próximos 7 dias, as 3 maiores despesas do mês e atalhos (nova transação, extrato, Principal). Reage à troca de mês, ao tema claro/escuro e à paleta; tudo reaproveita os cálculos que já existiam.
- **Ícones de bancos (v3.75.0):** cada conta mostra o logo do banco (fonte: logos-bancos-br, lista do Banco Central/Open Finance, versão 0.8.6) — na lista de contas, em Gastos por conta, na transferência e no modal de contas. Os 16 bancos mais comuns vão embutidos no app (offline); os demais carregam do CDN jsDelivr, com fallback para a inicial quando não há logo. Detecção automática pelo nome da conta (Nubank, Caixa, Inter...) e seletor de banco com busca na base completa ao criar/editar uma conta.
- **Tela inicial organizada + polimento nativo (v3.74.0):** Principal em 8 seções recolhíveis (No momento, Metas e sonhos, Orçamentos, Contas e cartões, Análises, Investimentos, Família e casa, Aprendizado e desafios) com o estado salvo nas preferências; Caixinha sempre visível no topo. Modais viraram bottom sheets (deslizam de baixo, com alça e fundo escurecido, fecham tocando fora), feedback de toque em botões e cartões, transições suaves entre telas, safe-area, sem barra de rolagem visível e barra inferior com ativo bem marcado. Tokens de design centralizados (cores, espaçamentos, raios, sombras) pensando na futura versão nativa em React Native.
- **Gráfico do saldo:** No cartão do saldo, uma linha verde mostra a evolução do saldo nos últimos 6 meses, no estilo do Zeno — sem nenhum ícone no valor.
- **Tema escuro corrigido:** Botões e campos que ficavam com texto invisível no escuro, seletor de mês, busca e gráficos agora seguem o tema.
- **Tema escuro harmonizado:** Título do mês branco, botões de navegação escuros e subtítulos cinza claro no escuro, para nada sumir no fundo preto.
- **Perfil no escuro:** O seletor de tema ficava com a letra invisível (fundo claro com texto branco); agora segue o tema, junto com "Modo offline", a foto do perfil e as barras de categoria.
- **Contas e Cartões:** Gerencie contas normais e cartões de crédito com limite, dia de fechamento e vencimento.
- **Transações:** Registre receitas, despesas e transferências com categorias personalizáveis.
- **Importar extrato CSV (Nubank):** Na tela Transações, toque em "📥 Importar extrato CSV" e escolha o arquivo da fatura do cartão ou do extrato da conta — o app mostra uma prévia com cada linha, já desmarca as que já existem para não duplicar, e deixa você escolher a conta de destino e a categoria antes de importar. Também aceita o CSV exportado pelo próprio app.
- **Busca de transações:** Encontre um gasto rapidinho por descrição, categoria, conta ou observação — sem acento e sem diferenciar maiúsculas de minúsculas.
- **Filtros na tela Transações:** Chips "Todas / Receitas / Despesas" e um seletor de conta para ver só o que interessa no mês — combinam com a busca e mostram o total do que está na tela ("3 transações • Receitas R$ X • Despesas R$ Y"), com botão "✕ Limpar filtros".
- **Gastos acima do normal:** No dashboard, o gasto do mês em cada categoria é comparado com a média dos 3 meses anteriores — vermelho quando está 30% ou mais acima (⚠️) e verde quando está 30% ou mais abaixo (👍); tocar numa linha abre as transações da categoria já filtradas, com resumo de quantas categorias estão acima do normal no mês.
- **Desafio da semana:** No dashboard, toda segunda nasce um desafio novo — gastar no máximo 80% da média semanal da categoria em que você mais gastou nos últimos 28 dias (ex.: "Gaste no máximo R$ 125,00 com Alimentação esta semana"), com barra de progresso verde dentro do limite e vermelha ao estourar; no domingo, se ficou dentro da meta, o desafio conta no placar "🏆 Desafios cumpridos: N" — sempre relativo a hoje, sem seguir a navegação de mês.
- **Porquinho consultor:** No dashboard, o porquinho analisa o mês exibido e dá uma dica por vez, por prioridade — orçamento estourado ("Opa! Alimentação já passou R$ 69,50 do limite..."), gasto repetido miúdo ("Você comprou Coxinha 5 vezes este mês — R$ 37,50 no total"), ritmo de gasto acima do seguro por dia, meta de economia perto (faltam até R$ 100,00) ou "Tudo sob controle este mês!"; tocar na dica de orçamento ou de gasto repetido abre as transações já filtradas; acompanha a navegação de mês.
- **Simulador "E se eu cortasse...?":** No dashboard, pega o gasto que mais se repete no mês (ou o maior gasto, se nada se repetir) e simula quanto você economizaria cortando tudo ou pela metade — no mês, em 3 meses e em 1 ano — e mostra o quanto a economia de 1 ano representa do que falta para a meta de economia ("Em 1 ano, isso cobre os R$ 344,85 que faltam para a Caixinha Nubank!"); tocar no gasto abre as transações dele já filtradas; é só uma simulação, nada é lançado ou apagado; acompanha a navegação de mês.
- **Desfazer exclusão:** Apagou uma transação sem querer? Por 8 segundos aparece um botão "↩️ Desfazer" no aviso — um toque devolve a transação exatamente como estava (mesma data, valor, conta, categoria, comprovante e áudio), sem precisar digitar tudo de novo.
- **Aviso de lançamento duplicado:** Ao salvar um lançamento novo igual a um que já existe (mesma descrição, valor, conta e data — "Coxinha" e "coxinha" contam como iguais), o app pergunta "Você já lançou isso... Lançar de novo mesmo assim?" — cancelar não salva nada e deixa o formulário aberto para ajustar; confirmar lança normalmente. Editar, duplicar com 📋, atalhos, "Repetir último gasto" e lançar fixas não mostram o aviso, porque são relançamentos intencionais.
- **Duplicar transação:** Na lista de transações, toque em 📋 para copiar uma transação (mesmo valor, conta, categoria e descrição, com a data de hoje) — ideal para gastos que se repetem, como o lanche de sempre.
- **Parcelar compra:** Na lista de transações, toque em 🧾 numa despesa para dividir em 2 a 12 parcelas mensais — o valor é repartido em centavos (o resto vai para a última parcela) e cada parcela cai no mesmo dia dos meses seguintes (dia 31 vira 28 em fevereiro); as parcelas ficam ligadas entre si, com "(1/3)" na descrição, e aparecem nos meses certos sem precisar lançar uma por uma.
- **Gastos por conta:** No dashboard, o total gasto no mês em cada conta (Nubank, cartão, carteira...) com a fatia de cada uma nas despesas, barra de progresso, valor e quantidade de compras — tocar numa conta abre as transações dela já filtradas (só despesas); gastos de uma conta excluída aparecem como "Conta removida".
- **Despesas por categoria:** Rosca com % por categoria do mês, lista ordenada com valor, % e barra, e resumo da maior fatia — tocar numa categoria abre as transações dela já filtradas. A lista funciona mesmo offline.
- **Receitas por categoria:** O espelho do card de despesas para o lado do dinheiro que entra — rosca com % por categoria de receita do mês, lista ordenada com valor, % e barra, e resumo da maior fonte ("🏆 Shows é a maior fonte: R$ 150,00 (60% das receitas)") — tocar numa categoria abre só as receitas dela já filtradas. Receitas ainda não recebidas não entram. A lista funciona mesmo offline.
- **Maiores gastos do mês:** Os 3 maiores gastos do mês no dashboard, com medalha, valor e % das despesas — toque num gasto para ver as transações.
- **Comparação com o mês passado:** Despesas e receitas do mês contra o mês anterior, com variação em R$ e % e um resumo ("gastou R$ X a menos que em novembro").
- **Resumo do ano:** No dashboard, os totais do ano do mês exibido (receitas, despesas e resultado), as médias por mês com movimento, o melhor e o pior mês e um mini-gráfico de barras com o resultado de cada mês — tocar numa barra abre aquele mês.
- **Compartilhar resumo do mês:** Gera um texto pronto para WhatsApp com receitas, despesas, resultado, maior gasto e progresso da meta do mês exibido — usa o compartilhamento do celular ou copia para a área de transferência.
- **Quanto posso gastar por dia:** No dashboard, o valor seguro para gastar por dia até o fim do mês (saldo projetado dividido pelos dias restantes) — em meses passados mostra a média real gasta por dia, e avisa quando o saldo projetado está zerado ou negativo.
- **Saldo no fim do mês:** No dashboard, a previsão de como o mês termina — no mês atual, soma o saldo projetado de hoje com as fixas que ainda faltam lançar e desconta o ritmo do dia a dia (média de gasto por dia até hoje × dias restantes); em meses passados mostra o resultado real (receitas recebidas − despesas) e em meses futuros só o que já está marcado mais as fixas; avisa em vermelho quando a previsão é negativa.
- **Calendário de gastos:** No dashboard, a grade do mês exibido com cada dia pintado de vermelho conforme o valor gasto (o dia mais caro é o mais forte), um pontinho verde nos dias só com receita e contorno no dia de hoje — tocar num dia abre as transações daquele dia já filtradas, com o resumo "dia que mais gastou" e quantos dias sem gastar no mês.
- **Sequência sem gastar:** No dashboard, quantos dias seguidos você está sem gastar (sempre relativo a hoje — receitas não quebram a sequência e gastos futuros não contam), com o recorde de dias seguidos e o período dele ("🏆 Recorde: 5 dias (28/11 a 02/12)") e o quanto falta para batê-lo; se gastou hoje, o card anima a recomeçar amanhã.
- **Gastos por dia da semana:** No dashboard, um gráfico de barras mostra quanto você gastou em cada dia da semana no mês exibido — o dia campeão fica em destaque com 👑 e o resumo conta em que dia você gasta mais (com a média por aquele dia no mês) e quanto das despesas vai para o fim de semana; acompanha a navegação de mês.
- **Gastos por semana do mês:** No dashboard, um gráfico de barras divide as despesas do mês exibido em semanas fixas (1–7, 8–14, 15–21, 22–28 e 29 até o fim do mês) — a semana mais cara fica em destaque com 👑 e a semana atual ganha a marca "esta semana"; o resumo conta qual foi a semana mais cara e quanto dela foi das despesas do mês, e tocar numa semana abre as transações dela já filtradas (só despesas); acompanha a navegação de mês.
- **Preço subiu?:** No dashboard, para cada item comprado no mês exibido que também foi comprado em outro mês, o app compara o valor mais recente com o anterior — se ficou mais caro, mostra "R$ 6,00 → R$ 7,50 (+25%)" e quanto o aumento pesa no mês (diferença × vezes comprado); os 5 maiores aumentos aparecem primeiro, com o total a mais no mês e o aviso quando há mais aumentos menores; tocar num item abre as transações dele já filtradas; acompanha a navegação de mês.
- **Histórico de preço:** No card "Preço subiu?", cada item ganha um botão 📊 que expande o histórico de preço mês a mês até o mês exibido — valor mais recente de cada mês, quantidade de compras, barrinha proporcional ao maior preço e variação contra o mês anterior (▲ vermelho quando sobe, ▼ verde quando cai, "—" quando igual ou no primeiro mês, "era grátis" quando antes era R$ 0,00); só um histórico aberto por vez e tocar no resto da linha continua abrindo as transações do item; trocar de mês fecha o histórico.
- **Lançamentos rápidos:** Salve os gastos e receitas de sempre (ex.: Coxinha R$ 7,50 no cartão) e lance cada um com um toque no dashboard, sempre com a data de hoje — nada é lançado sozinho, e os atalhos entram no backup JSON.
- **Repetir último gasto:** No dashboard, a despesa mais recente aparece com um botão "🔁 Repetir hoje" — um toque lança o mesmo gasto (valor, conta, categoria e descrição) com a data de hoje, ideal para o lanche de sempre. Sem despesa ainda, o card fica escondido.
- **Fixas do mês:** No dashboard, as receitas e despesas fixas de meses anteriores que ainda não foram lançadas no mês exibido, com botão "Lançar" que cria a transação no mesmo dia do mês — nada é lançado sozinho, e se o valor mudou, lançar de novo não duplica.
- **Gastos recorrentes detectados:** No dashboard, o app detecta sozinho os gastos que se repetem em 2 ou mais meses com a mesma descrição e o mesmo valor (assinaturas e contas que ainda não foram marcadas como fixas), mostra em quais meses apareceram e o custo mensal total — com um botão "📌 Marcar como fixa" em cada um, que passa a incluir o gasto no card "Fixas do mês" para você lançar com um toque no mês seguinte; tocar num gasto abre as compras dele já filtradas; acompanha a navegação de mês.
- **Cofrinho de troco:** No dashboard, o app arredonda cada gasto do mês para a próxima nota de R$ 5 ou R$ 10 (você escolhe a base) e mostra quanto juntaria guardando o troco — ex.: uma coxinha de R$ 7,50 vira R$ 10,00 e o troco é R$ 2,50 — com os 3 maiores trocos, a projeção em 1 ano e o quanto isso representa do que falta para a meta; o botão "🪙 Guardar troco na meta" soma o troco do mês ao valor guardado da meta, só quando você toca; acompanha a navegação de mês.
- **Próximos vencimentos:** No dashboard, o próximo vencimento de cada cartão (com a fatura do mês) e as parcelas de empréstimos vencidas ou a vencer nos próximos 30 dias, com "vence hoje / amanhã / em X dias" e o total a pagar — tocar num item abre o cartão ou a seção de empréstimos.
- **Planejamento:** Defina orçamentos por categoria e acompanhe com barras de progresso.
- **Orçamentos do mês:** No dashboard, os orçamentos definidos no Planejamento aparecem com o gasto do mês, barra de progresso e alerta — verde até 80%, amarelo perto do limite e vermelho quando estoura ("R$ X acima do limite"); tocar numa categoria abre as transações dela já filtradas, e o card acompanha a navegação de mês.
- **Meta de economia:** Defina um objetivo (ex.: caixinha, viagem, reserva), acompanhe o progresso com barra e porcentagem e registre os valores guardados.
- **Projeção da meta:** No card da meta, uma linha 📈 estima quando você bate a meta no seu ritmo atual — pela economia média (receitas recebidas − despesas) dos últimos 6 meses com movimentação, "você bate a meta em ~4 meses — por volta de 04/2027" — e, quando o ritmo não está economizando, diz quanto guardar por mês para bater a meta em 6 meses; sem nenhuma transação, a linha não aparece. Sempre relativa a hoje, sem seguir a navegação de mês.
- **Categorização inteligente:** O app sugere a categoria pela descrição — na importação de CSV, as linhas do extrato já chegam com a categoria sugerida (marcada com "💡 sugerida") em vez de caírem todas na categoria padrão, e no lançamento manual a categoria é sugerida ao digitar a descrição (só vale até você tocar num chip); o app aprende com você: cada categoria confirmada vira uma regra (a palavra principal da descrição ligada à categoria) e na próxima vez ele acerta sozinho — as regras entram no backup JSON.
- **Alertas e ajuste rápido do orçamento:** No card "Orçamentos do mês", cada categoria agora avisa quando passa de 50% (🔵), 80% (🟡) e 100% (🔴) do limite, com o resumo contando quantas estão em cada faixa — e dá para ajustar o teto em poucos toques, com botões "− R$ 10" e "+ R$ 10" em cada categoria, sem abrir o Planejamento.
- **Regra 50-30-20:** No dashboard, a renda do mês é dividida em 50% necessidades (Alimentação, Contas, Transporte, Saúde e Educação), 30% desejos e 20% economia — com o valor e a % reais de cada parte, barra de progresso e aviso quando alguma parte passa do ideal.
- **Simulador de investimentos:** No dashboard, três calculadoras: juros compostos (valor inicial + aporte mensal + taxa + meses, com o total investido e o ganho de juros), Caixinha × poupança (mesmo valor e prazo, com o CDI editável, mostrando quanto a caixinha rende a mais) e projeção da caixinha (usa o valor já guardado na sua meta, com aporte mensal e CDI editável, mostrando mês a mês até 12 meses). Valores brutos, sem IR — uma estimativa, não uma promessa.
- **Meus investimentos:** No dashboard, a sua carteira: cadastre CDB, Tesouro, LCI/LCA, fundos, ações e FIIs com valor, data e taxa ao ano; registre aportes em cada um; o app estima o valor atual de cada aplicação e da carteira toda, mostra o rendimento e já desconta o IR regressivo (22,5% até 180 dias, 20% até 360, 17,5% até 720 e 15% depois — LCI/LCA são isentas). Os investimentos não entram no saldo do app: é só um acompanhamento, e entram no backup JSON.
- **Aporte sugerido e rendimento da meta:** No card da meta, agora aparece o rendimento estimado da caixinha neste mês (a 100% do CDI) e um campo "Quero bater a meta até:" — escolha a data e o app diz quanto guardar por mês para chegar lá.
- **Múltiplas metas:** Dá para criar quantas metas quiser (botão "+ Nova meta" no card) — cada uma com foto, recompensa ao bater a meta, trava de saque e marcação de longo prazo. Cada meta tem seu histórico de aportes e saques (o saque pede o motivo: Emergência, Conta inesperada, Presente, Lazer ou Outro), e o troco guardado também entra no histórico. A meta principal continua igual para o resto do app.
- **Transferências entre contas:** No card Contas, o link "Transferir" abre um modal para mover dinheiro de uma conta para outra (origem, destino, valor, data e descrição). A transferência cria as duas pernas ligadas, move os saldos, aparece na lista com o selo 🔄 e não conta como receita nem como despesa do mês — nem nos gráficos, nem nos maiores gastos, nem na sequência sem gastar. Excluir uma perna exclui as duas; transferências não podem ser editadas, duplicadas nem parceladas (é só excluir e criar de novo).
- **Subcategorias e gastos por estabelecimento:** No lançamento, dá para informar uma subcategoria (ex.: Alimentação → Mercado, Lanche) — o app sugere as que você já usou naquela categoria, a busca acha pela subcategoria e ela aparece na lista e na planilha CSV. E no dashboard, o card "Gastos por estabelecimento" agrupa as despesas do mês por onde você gastou (iFood, Mercado, Uber...) com total e quantidade — toque para ver as transações daquele lugar.
- **Lançamento por texto livre:** No topo do modal de lançamento, dá para digitar "coxinha 15 no nubank" e tocar em Preencher (ou Enter): o app entende o valor, a descrição, a conta e a categoria (e "recebi salário 2500" vira receita). Nada é salvo sem você conferir — o texto só preenche os campos, e o Salvar continua sendo seu.
- **Comprovante com foto:** Ao anexar um comprovante, o app agora guarda a foto do recibo (reduzida para no máximo 800px, para não estourar o banco) ou o PDF (até 2 MB) — não só o nome do arquivo. Na lista, o 📎 vira "ver comprovante": toque para ver a foto ou o PDF e baixar. Comprovantes antigos, que só têm o nome, continuam aparecendo como antes.
- **Import OFX e colar extrato:** Além do CSV do Nubank, dá para importar o arquivo OFX que qualquer banco exporta (Itaú, Bradesco, BB, Caixa...) — o app lê as transações, sugere a categoria e mostra a mesma prévia de sempre. E no Perfil, o botão "Colar extrato em texto" aceita o extrato copiado (uma transação por linha, como "05/12 Mercado 120,50") e importa do mesmo jeito.
- **Conciliação de saldo:** No card de Contas, cada conta tem um "✓ Conferir": digite o saldo real (o que está no app do banco) e o app compara com o saldo dele. Se bater, registra a conferência; se tiver diferença, mostra o valor e oferece ajustar o saldo inicial da conta — sem criar lançamento no mês — e guarda o histórico das conferências.
- **Orçamento total, rollover e semanal:** No card de Orçamentos, dá para definir um teto geral do mês (além dos limites por categoria), com barra e alertas próprios. Na virada do mês, o que sobrou de cada categoria rola automaticamente para o limite do mês seguinte (sem inflar a base: o limite volta para a base + a sobra). E o card mostra o orçamento da semana atual: quantas semanas tem o mês, quanto já gastou nela e quanto ainda pode gastar.
- **Contas a pagar e receber:** Um card novo no dashboard junta o que vai sair e o que vai entrar, com vencimento, forma (boleto, Pix, cartão...) e recorrência mensal. O botão Pagar/Receber quita a conta e já lança a transação na conta escolhida — e, se for mensal, o próximo mês já fica agendado sozinho. O card de vencimentos ganhou um calendário do mês, com o total a pagar em vermelho e a receber em verde em cada dia.
- **Ordem para quitar dívidas:** Um card novo lista cada dívida com valor restante, juros e próxima parcela — empréstimos pegos e a fatura do cartão — e ordena pela estratégia que você escolher: maior juro primeiro (avalanche) ou menor valor primeiro (bola de neve, para a vitória rápida). A estratégia fica salva.
- **Resumo mensal e semanal em texto:** O resumo do mês agora aparece escrito num card ("você gastou R$ X, economizou R$ Y, sua maior categoria foi Z", com o comparativo com o mês passado) e dá para compartilhar. E todo domingo o card do resumo da semana ganha o selo de revisão: total gasto na semana, maior categoria, comparação com a semana passada e o progresso da meta — também dá para compartilhar.
- **Fluxo de caixa e patrimônio:** Um card novo projeta o saldo dia a dia nos próximos 30 dias com o que já está agendado (contas a pagar/receber, parcelas e a próxima fatura do cartão) e avisa se o saldo vai ficar negativo — e em que dia. E o gráfico de evolução ganhou a linha do patrimônio (contas + investimentos − dívidas), com o valor de hoje no resumo abaixo do gráfico.
- **Relatório com filtros e PDF:** Na tela Planejamento, o card de Relatório deixa escolher qualquer intervalo de datas, o tipo (receitas/despesas) e as categorias, e mostra totais, gasto por categoria e a lista filtrada. O botão Imprimir/PDF abre o relatório pronto para salvar em PDF, e o CSV baixa só o que está filtrado.
- **Gamificação:** Um card novo junta tudo: nível e pontos (por registros, aportes, marcos da meta, desafios e meses dentro do orçamento), sequência de dias registrando (com recorde), sequência sem gastar, desafio de 7 dias sem delivery e de guardar R$ 10 por dia, degraus da meta em 10 etapas e a prateleira de medalhas — primeira meta, R$ 500 guardados, 30 dias registrando e mais. Medalha nova ganha comemoração na hora.
- **Quiz e dica do dia:** Um card novo traz todo dia uma dica prática de dinheiro (que gira com a data) e um quiz curto de educação financeira — CDI, poupança, juros compostos, cartão, reserva de emergência — com resposta na hora e explicação. Cada acerto vale 5 pontos no nível.
- **Dividir conta e acertar no Pix:** Um card novo divide um gasto entre várias pessoas em partes iguais e mostra quem deve a quem — "Maria te deve R$ 40,00" ou "Você deve R$ 20,00 a João". No acerto dá para salvar a chave Pix da pessoa, copiar o valor exato e a chave, e marcar como pago — o valor entra no extrato da conta escolhida.
- **Casa x pessoal e modo casal:** Cada lançamento agora tem um escopo — Pessoal, Da casa ou Privado — escolhido no formulário. Um card novo mostra quanto do mês foi da casa, quanto foi pessoal e quanto foi privado (o privado aparece só no total, sem detalhar cada gasto), com uma barra de proporção. Na lista, os gastos da casa e privados ganham um selinho 🏠 ou 🔒.
- **Mesada, lista de compras e vaquinha:** Um card novo de família e grupos: carteirinha para cada filho com mesada mensal, gastos e uma metinha de economia; lista do mercado com quantidade e preço, que marca o comprado, compartilha no WhatsApp e vira lançamento no extrato; e vaquinha em grupo com meta comum, mostrando quem já pagou quanto e quanto falta para cada um.
- **PIN local e privacidade:** Em Perfil, uma seção nova explica que os dados ficam só no aparelho e permite proteger a abertura do app com um PIN de 4 dígitos — só o resumo do PIN é guardado, nunca o PIN em si. Dá para trocar ou remover o PIN e bloquear o app na hora.
- **Acesso rápido e acessibilidade:** Atalhos na tela inicial (no manifest) abrem o app direto no novo lançamento ou no extrato; o campo de valor ganhou uma calculadora embutida (soma e subtrai sem sair do app); em Perfil dá para aumentar a fonte (Grande ou Muito grande); e uma busca global na tela principal acha lançamentos, contas e metas, com atalhos de teclado no computador (N novo lançamento, B buscar, 1–4 telas, Esc fechar).
- **Automação do mês:** Lançamentos fixos mensais são criados sozinhos no mês (com o mesmo dia, sem duplicar); a tela de Transações ganhou filtro por tags (as etiquetas do formulário) e a busca passa a achar por tag; o card "Posso gastar?" responde em uma frase com base no orçamento da categoria ou no limite diário; e o card "Onde dá para economizar" mostra as categorias que mais cresceram em relação ao mês passado e quanto dá para cortar.
- **Sobra do mês e reserva de emergência:** Um card novo mostra quanto sobrou do orçamento no mês e manda a sobra para a meta com um toque (só uma vez por mês); outro card calcula a reserva ideal como 3 a 6 meses do gasto médio dos últimos 3 meses, mostra quantos meses de cobertura você já tem guardado e deixa adotar 3 ou 6 meses como meta com um toque.
- **App de celular (PWA instalável):** Ícone próprio (carteira verde com moeda de R$, em SVG) no cache offline — dá para instalar na tela inicial do Android direto do Chrome, abrir em tela cheia e usar sem internet.
- **Empréstimos:** Controle empréstimos pessoais com cálculo de parcelas e juros simples.
- **Backup e Exportação:** Exporte seus dados em JSON (backup) ou CSV (Excel).
- **Login com Google:** Sincronize seus dados na nuvem com Firebase (opcional).
- **Tema escuro:** Interface adaptável para uso noturno.
- **Micro-interações:** Animações suaves e feedback tátil para uma experiência de app nativo.

---

## 🚀 Tecnologias Utilizadas

| Tecnologia | Finalidade |
| :--- | :--- |
| HTML5, CSS3 | Estrutura e estilização |
| JavaScript (Vanilla) | Lógica e interatividade |
| Chart.js | Gráficos dinâmicos |
| Lucide Icons | Ícones vetoriais modernos |
| Firebase | Autenticação e banco de dados em nuvem |
| Vercel | Hospedagem contínua |

---

## 📁 Estrutura do Projeto
/meu-dinheiro-app
├── index.html # Página principal (SPA)
├── app.js # Lógica central do aplicativo
├── exportar.js # Funções de exportação (legado)
├── css/
│ ├── style.css # Estilos principais
│ └── dark-theme.css # Estilos do tema escuro
├── js/
│ ├── firebase.js # Configuração do Firebase
│ ├── auth.js # Autenticação (Google)
│ └── modules/ # Módulos auxiliares
│ ├── mascaras.js
│ ├── backup.js
│ ├── ui.js
│ └── categorias.js
└── README.md

text

---

## 🔧 Como Executar Localmente

1. Clone o repositório:
   ```bash
   git clone https://github.com/seu-usuario/meu-dinheiro-app.git
Abra o arquivo index.html em seu navegador.

Para usar a sincronização com Firebase, configure as credenciais em js/firebase.js.

☁️ Configuração do Firebase (Opcional)
Crie um projeto no Firebase Console.

Ative a Autenticação com Google.

Crie um banco de dados Firestore.

Registre um app Web e copie as credenciais para js/firebase.js.

Ative o Firebase Hosting para deploy simplificado.

🧪 Testando a Versão Beta
A versão mais recente está disponível em:
👉 https://meu-dinheiro-app.vercel.app

Nota: O login com Google é opcional. Você pode usar o app completamente offline.

👨‍💻 Desenvolvimento
Este projeto é mantido por Victor Rodrigues.
Feedbacks e sugestões são muito bem-vindos!

📋 Próximos passos (roadmap)
Gamificação (porquinho consultor)

Ranking anônimo de economia

Gravação de áudio para descrição de transações

Migração para React Native (versão mobile nativa)

📄 Licença
Este projeto está sob a licença MIT. Veja o arquivo LICENSE para mais detalhes.

Feito com 💚 e muito JavaScript.

text

---

Agora é só criar um arquivo chamado `README.md` no seu repositório (na raiz) e colar esse conteúdo. Vai dar um ar super profissional ao seu projeto! 🚀💚
