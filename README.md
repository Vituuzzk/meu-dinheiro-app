# 💰 Meu Dinheiro

**Meu Dinheiro** é um aplicativo de finanças pessoais completo, desenvolvido como um PWA (Progressive Web App) com HTML, CSS e JavaScript puro. Ele oferece controle de contas, cartões de crédito, transações, planejamento de orçamentos, empréstimos e muito mais, com uma interface moderna e intuitiva.

![Versão](https://img.shields.io/badge/versão-3.21.0-green)
![Licença](https://img.shields.io/badge/licença-MIT-blue)
![Status](https://img.shields.io/badge/status-Beta-orange)

---

## ✨ Funcionalidades

- **Dashboard principal:** Saldo em contas, receitas e despesas do mês, saldo projetado.
- **Gráfico do saldo:** No cartão do saldo, uma linha verde mostra a evolução do saldo nos últimos 6 meses, no estilo do Zeno — sem nenhum ícone no valor.
- **Tema escuro corrigido:** Botões e campos que ficavam com texto invisível no escuro, seletor de mês, busca e gráficos agora seguem o tema.
- **Tema escuro harmonizado:** Título do mês branco, botões de navegação escuros e subtítulos cinza claro no escuro, para nada sumir no fundo preto.
- **Perfil no escuro:** O seletor de tema ficava com a letra invisível (fundo claro com texto branco); agora segue o tema, junto com "Modo offline", a foto do perfil e as barras de categoria.
- **Contas e Cartões:** Gerencie contas normais e cartões de crédito com limite, dia de fechamento e vencimento.
- **Transações:** Registre receitas, despesas e transferências com categorias personalizáveis.
- **Busca de transações:** Encontre um gasto rapidinho por descrição, categoria, conta ou observação — sem acento e sem diferenciar maiúsculas de minúsculas.
- **Duplicar transação:** Na lista de transações, toque em 📋 para copiar uma transação (mesmo valor, conta, categoria e descrição, com a data de hoje) — ideal para gastos que se repetem, como o lanche de sempre.
- **Despesas por categoria:** Rosca com % por categoria do mês, lista ordenada com valor, % e barra, e resumo da maior fatia — tocar numa categoria abre as transações dela já filtradas. A lista funciona mesmo offline.
- **Maiores gastos do mês:** Os 3 maiores gastos do mês no dashboard, com medalha, valor e % das despesas — toque num gasto para ver as transações.
- **Comparação com o mês passado:** Despesas e receitas do mês contra o mês anterior, com variação em R$ e % e um resumo ("gastou R$ X a menos que em novembro").
- **Compartilhar resumo do mês:** Gera um texto pronto para WhatsApp com receitas, despesas, resultado, maior gasto e progresso da meta do mês exibido — usa o compartilhamento do celular ou copia para a área de transferência.
- **Quanto posso gastar por dia:** No dashboard, o valor seguro para gastar por dia até o fim do mês (saldo projetado dividido pelos dias restantes) — em meses passados mostra a média real gasta por dia, e avisa quando o saldo projetado está zerado ou negativo.
- **Lançamentos rápidos:** Salve os gastos e receitas de sempre (ex.: Coxinha R$ 7,50 no cartão) e lance cada um com um toque no dashboard, sempre com a data de hoje — nada é lançado sozinho, e os atalhos entram no backup JSON.
- **Repetir último gasto:** No dashboard, a despesa mais recente aparece com um botão "🔁 Repetir hoje" — um toque lança o mesmo gasto (valor, conta, categoria e descrição) com a data de hoje, ideal para o lanche de sempre. Sem despesa ainda, o card fica escondido.
- **Fixas do mês:** No dashboard, as receitas e despesas fixas de meses anteriores que ainda não foram lançadas no mês exibido, com botão "Lançar" que cria a transação no mesmo dia do mês — nada é lançado sozinho, e se o valor mudou, lançar de novo não duplica.
- **Próximos vencimentos:** No dashboard, o próximo vencimento de cada cartão (com a fatura do mês) e as parcelas de empréstimos vencidas ou a vencer nos próximos 30 dias, com "vence hoje / amanhã / em X dias" e o total a pagar — tocar num item abre o cartão ou a seção de empréstimos.
- **Planejamento:** Defina orçamentos por categoria e acompanhe com barras de progresso.
- **Meta de economia:** Defina um objetivo (ex.: caixinha, viagem, reserva), acompanhe o progresso com barra e porcentagem e registre os valores guardados.
- **Previsão da meta:** No card da meta, uma linha 🔮 estima quando você chega lá, pela economia média (receitas recebidas − despesas) dos últimos 3 meses com movimentação — "em fevereiro de 2027" — e avisa quando não sobrou nada para prever.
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

Desafios semanais

Gravação de áudio para descrição de transações

Migração para React Native (versão mobile nativa)

📄 Licença
Este projeto está sob a licença MIT. Veja o arquivo LICENSE para mais detalhes.

Feito com 💚 e muito JavaScript.

text

---

Agora é só criar um arquivo chamado `README.md` no seu repositório (na raiz) e colar esse conteúdo. Vai dar um ar super profissional ao seu projeto! 🚀💚
