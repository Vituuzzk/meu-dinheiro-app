// Meu Dinheiro v3.76.0 — lógica central. Firebase é opcional e carregado
// dinamicamente; sem ele o app funciona 100% offline com o banco local.
(function(){
    "use strict";
    const APP_VERSION = '3.76.0';
    const DB_KEY = 'meu-dinheiro-db-v1';
    console.log('Meu Dinheiro v' + APP_VERSION);

    // ---------- ESTADO ----------
    let contas = [];
    let transacoes = [];
    let emprestimos = [];
    let contasPagarReceber = []; // Contas a pagar/receber (ideias 37+42)
    let orcamentos = {};
    let orcamentoTotal = 0; // Teto geral do mês (ideia 26); 0 = sem teto
    let categorias = [
        { nome: 'Alimentação', icone: 'utensils', cor: '#f97316' },
        { nome: 'Transporte', icone: 'car', cor: '#3b82f6' },
        { nome: 'Lazer', icone: 'popcorn', cor: '#10b981' },
        { nome: 'Contas', icone: 'file-text', cor: '#8b5cf6' },
        { nome: 'Salário', icone: 'briefcase', cor: '#ec4899' },
        { nome: 'Freelance', icone: 'laptop', cor: '#94a3b8' },
        { nome: 'Saúde', icone: 'heart-pulse', cor: '#ef4444' },
        { nome: 'Educação', icone: 'book-open', cor: '#14b8a6' }
    ];
    let preferencias = { tema: 'auto', paleta: 'nubank', cor: '#820AD1' };
    let mesAtual = new Date().getMonth();
    let anoAtual = new Date().getFullYear();
    let categoriaSelecionada = 'Alimentação';
    let tipoTransacaoAtual = 'receita';
    let editandoTransacaoId = null;
    let duplicandoTransacao = false; // Modal aberto pelo botão 📋 Duplicar: relançamento intencional, sem aviso de duplicada.
    let editandoContaId = null;
    let comprovanteNome = '';
    let comprovanteDados = ''; // Comprovante (ideia 8): o arquivo em data URL (foto reduzida p/ no máx. 800px), não só o nome.
    let audioGravado = false;
    let mediaRecorder = null;
    let chartInstance = null;
    let planejamentoChartInstance = null;
    let evolucaoChartInstance = null;
    let sparklineChartInstance = null;
    let painelEvolucaoChartInstance = null;
    let painelCategoriasChartInstance = null;
    let painelSaldoChartInstance = null;
    let receitasChartInstance = null;
    let metaEconomia = null;
    let atalhos = []; // Lançamentos rápidos: { id, descricao, valor, tipo, contaId, categoria }
    let regrasCategoria = []; // Regras aprendidas (ideias 56/99): { palavra, categoria, acertos }
    let categoriaEscolhidaManual = false; // No modal: o usuário tocou num chip de categoria (sugestão não sobrescreve).
    let desafiosCumpridos = []; // Semanas ISO cumpridas do Desafio da semana: ['2026-W49', ...]
    let conquistas = []; // Medalhas ganhas: [{ id, data }] (ideia 63)
    let contasDivididas = []; // Gastos divididos: { id, descricao, valor, data, pagador, participantes[], contaId, quitados[] } (ideias 70+71)
    let mesadas = []; // Carteirinhas dos filhos: { id, nome, mesada, metaNome, metaValor, historico[] } (ideia 73)
    let listaCompras = []; // Lista do mercado: { id, nome, qtd, preco, comprado } (ideia 74)
    let vaquinhas = []; // Grupos com meta comum: { id, nome, meta, participantes[], contribuicoes[] } (ideia 75)
    let buscaTransacoes = '';
    let filtroTipoTransacao = 'todas'; // Filtro da tela Transações: todas | receita | despesa
    let filtroTagTransacao = ''; // Filtro por tag na tela Transações (ideia 6)
    let filtroContaTransacao = ''; // Filtro da tela Transações: '' = todas as contas
    let filtroDiaTransacao = ''; // Filtro da tela Transações: 'AAAA-MM-DD' = só as transações desse dia (via calendário)
    let filtroSemanaTransacao = null; // Filtro da tela Transações: { inicio: 'AAAA-MM-DD', fim: 'AAAA-MM-DD' } = só as despesas daquela semana do mês (via card "Gastos por semana do mês")
    let importacaoCSV = null; // Prévia da importação de extrato CSV: { arquivo, formato, itens, ignoradas }
    let contaConciliandoId = null; // Conta em conferência de saldo (modal)
    let conciliacaoDiff = null; // Diferença real − app da conferência atual
    let transacaoExcluida = null; // Última transação excluída, para "Desfazer": { transacao, indice }
    let timerDesfazer = null; // Expira o desfazer depois de alguns segundos
    let parcelarAlvoId = null; // Despesa aberta no modal "Parcelar compra"
    let modoMeta = 'criar';
    let modoSimuladorCorte = 'tudo'; // Simulador "E se eu cortasse...?": 'tudo' | 'metade'
    let baseTroco = 10; // Cofrinho de troco: arredonda cada gasto p/ a próxima nota de R$ 5 ou R$ 10
    let expandirRecorrentes = false; // Card "Gastos recorrentes": mostra todos os grupos
    let historicoPrecoAberto = null; // Card "Preço subiu?": chave normalizada do item com o histórico de preço aberto (só um por vez)
    let simInvest = { inicial: 2000, aporte: 100, meses: 12, taxaMes: 0.8, compValor: 2000, compMeses: 12, cdiAno: 13.65, projAporte: 50, projMeses: 12, resultadoSim: null, resultadoComp: null, resultadoProj: null }; // Simulador de investimentos (ideias 77–79): só na sessão, não vai ao banco.
    let investimentos = []; // Carteira de investimentos (ideias 80–82): { id, nome, tipo, valorInicial, data, taxaAno, aportes: [{ valor, data }] }
    let aporteInvestimentoId = null; // Investimento aberto no modal "Registrar aporte"
    let metaDataAlvo = ''; // Meta (ideia 17): data escolhida para bater a meta — só na sessão.
    let metasExtras = []; // Metas extras (ideia 14): mesma forma da meta principal, com id próprio.
    let metaEditandoId = null; // Modal da meta: null = meta principal, 'nova-extra' = criando uma extra, ou o id da meta extra sendo editada/adicionada.
    let metaSaqueId = null; // Modal de saque: id da meta ('principal' ou o id da extra).
    let currentUser = null;
    let usandoFirebase = false;
    let fb = null; // { db, auth, loginComGoogle, logout, observarAuth, handleRedirectResult, collection, addDoc, getDocs, query, where, orderBy }
    let anoAnteriorSelecao = anoAtual;
    let mesAnteriorSelecao = mesAtual;

    const getEl = (id) => document.getElementById(id);
    const formatarMoeda = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    // Valor curto para caber nas barrinhas do gráfico ("R$ 7,50" / "R$ 320" / "R$ 1,2 mil").
    const formatarMoedaCurto = (v) => {
        const n = Number(v) || 0;
        if (n >= 1000) return 'R$ ' + (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
        if (n === Math.round(n)) return 'R$ ' + Math.round(n);
        return formatarMoeda(n);
    };
    const converterMoedaParaFloat = (v) => {
        if (v === null || v === undefined) return 0;
        if (typeof v === 'number') return v;
        const limpo = String(v).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
        return parseFloat(limpo) || 0;
    };
    function gerarId() { return Date.now() + '-' + Math.random().toString(36).substr(2, 9); }
    function escapar(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
    // Busca sem acento e sem diferenciar maiúsculas/minúsculas ("cafe" acha "Café").
    function normalizarTexto(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function toast(msg) {
        const el = getEl('toast'); if (!el) { alert(msg); return; }
        // Um toast simples cancela um "Desfazer" pendente: sem botão na tela,
        // não há como desfazer — a cópia guardada expira junto.
        if (timerDesfazer) { clearTimeout(timerDesfazer); timerDesfazer = null; }
        transacaoExcluida = null;
        el.style.pointerEvents = 'none';
        el.textContent = msg; el.style.opacity = '1'; el.style.transform = 'translateX(-50%) translateY(0)';
        clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(20px)'; }, 2600);
    }
    function esconderToast() {
        const el = getEl('toast'); if (!el) return;
        el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(20px)';
        el.style.pointerEvents = 'none';
    }
    // Toast com botão de ação (ex.: "Desfazer"): fica 8 s na tela.
    // O toast padrão tem pointer-events:none no HTML; aqui liberamos o clique.
    function toastComAcao(msg, rotulo, acao) {
        const el = getEl('toast'); if (!el) return;
        clearTimeout(el._t);
        el.textContent = '';
        const span = document.createElement('span'); span.textContent = msg; el.appendChild(span);
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = rotulo;
        btn.style.cssText = 'margin-left:12px;padding:4px 12px;border:none;border-radius:16px;background:#059669;color:#fff;font-size:14px;font-weight:700;cursor:pointer;';
        btn.addEventListener('click', () => { clearTimeout(el._t); esconderToast(); acao(); });
        el.appendChild(btn);
        el.style.pointerEvents = 'auto';
        el.style.opacity = '1'; el.style.transform = 'translateX(-50%) translateY(0)';
        el._t = setTimeout(() => { esconderToast(); }, 8000);
    }
    // Devolve a última transação excluída ao banco, no lugar original dela
    // (mesmo id, data, valor, conta, categoria, comprovante e áudio).
    function desfazerExclusaoTransacao() {
        if (!transacaoExcluida) return;
        const copia = transacaoExcluida; transacaoExcluida = null;
        if (timerDesfazer) { clearTimeout(timerDesfazer); timerDesfazer = null; }
        if (transacoes.some(t => t.id === copia.transacao.id)) { toast('Essa transação já está na lista.'); return; }
        transacoes.splice(Math.min(Math.max(copia.indice, 0), transacoes.length), 0, copia.transacao);
        salvarLocal(); atualizarTudo(); toast('Transação restaurada! ↩️');
    }

    // Atalho válido: descrição, valor positivo, tipo despesa/receita, conta e categoria.
    // Itens inválidos (de backup antigo ou corrompido) são descartados na leitura.
    function normalizarAtalho(a) {
        if (!a || typeof a !== 'object') return null;
        const descricao = String(a.descricao || '').trim();
        const valor = Math.round((Number(a.valor) || 0) * 100) / 100;
        if (!descricao || !(valor > 0)) return null;
        if (a.tipo !== 'despesa' && a.tipo !== 'receita') return null;
        if (typeof a.contaId !== 'string' || !a.contaId) return null;
        if (typeof a.categoria !== 'string' || !a.categoria) return null;
        return { id: String(a.id || gerarId()), descricao, valor, tipo: a.tipo, contaId: a.contaId, categoria: a.categoria };
    }

    // ---------- BANCO DE DADOS LOCAL (chave única versionada) ----------
    function carregarLocal() {
        try {
            const raw = localStorage.getItem(DB_KEY);
            if (raw) {
                const db = JSON.parse(raw);
                if (db && typeof db === 'object') {
                    contas = Array.isArray(db.contas) ? db.contas : [];
                    transacoes = Array.isArray(db.transacoes) ? db.transacoes : [];
                    emprestimos = Array.isArray(db.emprestimos) ? db.emprestimos : [];
                    if (Array.isArray(db.contasPagarReceber)) contasPagarReceber = db.contasPagarReceber.filter(c => c && typeof c.descricao === 'string' && Number(c.valor) > 0).map(c => ({ id: c.id || gerarId(), descricao: c.descricao, tipo: c.tipo === 'receber' ? 'receber' : 'pagar', valor: Number(c.valor), vencimento: c.vencimento || '', categoria: c.categoria || 'Contas', contaId: c.contaId || '', forma: c.forma || 'Outro', recorrencia: c.recorrencia === 'mensal' ? 'mensal' : 'nunca', pago: !!c.pago, dataPagamento: c.dataPagamento || null, criadoEm: c.criadoEm || '' }));
                    orcamentos = db.orcamentos && typeof db.orcamentos === 'object' ? db.orcamentos : {};
                    if (typeof db.orcamentoTotal === 'number') orcamentoTotal = db.orcamentoTotal;
                    if (Array.isArray(db.categorias) && db.categorias.length) categorias = db.categorias;
                    if (db.preferencias) preferencias = Object.assign({ tema: 'auto', paleta: 'nubank', cor: '#820AD1' }, db.preferencias);
                    // v3.73.0: a paleta padrão virou Nubank (roxo #820AD1). Quem
                    // ainda estava no verde padrão (nunca escolheu uma cor) migra
                    // uma vez só; quem escolheu outra cor mantém a sua.
                    if (db.preferencias && db.preferencias.paleta === 'verde') { preferencias.paleta = 'nubank'; preferencias.cor = '#820AD1'; salvarLocal(); }
                    if (db.metaEconomia && typeof db.metaEconomia === 'object' && Number(db.metaEconomia.alvo) > 0) metaEconomia = normalizarMeta(db.metaEconomia);
                    if (Array.isArray(db.metasExtras)) metasExtras = db.metasExtras.map(normalizarMeta).filter(m => m && Number(m.alvo) > 0);
                    if (Array.isArray(db.atalhos)) { const antes = db.atalhos.length; atalhos = db.atalhos.map(normalizarAtalho).filter(Boolean); if (atalhos.length !== antes) salvarLocal(); }
                    if (Array.isArray(db.regrasCategoria)) regrasCategoria = db.regrasCategoria.filter(r => r && typeof r.palavra === 'string' && typeof r.categoria === 'string').slice(0, 300);
                    if (Array.isArray(db.desafiosCumpridos)) desafiosCumpridos = db.desafiosCumpridos.filter(s => typeof s === 'string');
                    if (Array.isArray(db.conquistas)) conquistas = db.conquistas.filter(c => c && typeof c.id === 'string');
                    if (Array.isArray(db.contasDivididas)) contasDivididas = db.contasDivididas.filter(c => c && typeof c.descricao === 'string' && Number(c.valor) > 0 && Array.isArray(c.participantes));
                    if (Array.isArray(db.mesadas)) mesadas = db.mesadas.filter(m => m && typeof m.nome === 'string');
                    if (Array.isArray(db.listaCompras)) listaCompras = db.listaCompras.filter(i => i && typeof i.nome === 'string');
                    if (Array.isArray(db.vaquinhas)) vaquinhas = db.vaquinhas.filter(v => v && typeof v.nome === 'string' && Number(v.meta) > 0);
                    if (Array.isArray(db.investimentos)) investimentos = db.investimentos.filter(inv => inv && typeof inv.nome === 'string' && Number(inv.valorInicial) > 0).map(inv => ({ id: inv.id || gerarId(), nome: inv.nome, tipo: inv.tipo || 'Outro', valorInicial: Number(inv.valorInicial), data: inv.data || '', taxaAno: Number(inv.taxaAno) || 0, aportes: Array.isArray(inv.aportes) ? inv.aportes.filter(a => a && Number(a.valor) > 0).map(a => ({ valor: Number(a.valor), data: a.data || '' })) : [] }));
                }
            } else {
                // Migração das chaves antigas, sem apagá-las.
                const ler = (k, padrao) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? padrao : v; } catch (e) { return padrao; } };
                contas = ler('contas', []); transacoes = ler('transacoes', []); emprestimos = ler('emprestimos', []);
                orcamentos = ler('orcamentos', {}); const cats = ler('categorias', null); if (cats) categorias = cats;
                metaEconomia = ler('metaEconomia', null);
            }
        } catch (e) { console.warn('Banco local:', e); contas = []; transacoes = []; emprestimos = []; orcamentos = {}; }
        if (!Array.isArray(contas) || contas.length === 0) {
            contas = [{ id: gerarId(), nome: 'Carteira', tipo: 'normal', saldoInicial: 0, incluirNoTotal: true }];
            salvarLocal();
        }
        // Conciliação de saldo (ideia 59): campos novos por conta.
        contas.forEach(c => { c.ultimaConciliacao = c.ultimaConciliacao || null; c.saldoConferido = (typeof c.saldoConferido === 'number') ? c.saldoConferido : null; if (!Array.isArray(c.historicoConciliacao)) c.historicoConciliacao = []; });
        aplicarPreferencias();
    }
    function salvarLocal() {
        try {
            localStorage.setItem(DB_KEY, JSON.stringify({ versao: APP_VERSION, contas, transacoes, emprestimos, contasPagarReceber, orcamentos, orcamentoTotal, categorias, preferencias, metaEconomia, atalhos, regrasCategoria, desafiosCumpridos, conquistas, investimentos, metasExtras, contasDivididas, mesadas, listaCompras, vaquinhas, atualizadoEm: new Date().toISOString() }));
        } catch (e) { console.warn('Salvar local:', e); toast('Não consegui salvar os dados no aparelho.'); }
    }

    // ---------- APARÊNCIA: tema + cores ----------
    const PALETAS = { nubank: '#820AD1', verde: '#059669', azul: '#2563eb', roxo: '#7c3aed', rosa: '#db2777', laranja: '#ea580c' };
    function aplicarPreferencias() {
        const cor = PALETAS[preferencias.paleta] || preferencias.cor || '#820AD1';
        preferencias.cor = cor;
        document.documentElement.style.setProperty('--accent', cor);
        const modo = preferencias.tema === 'escuro' || (preferencias.tema === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.body.classList.toggle('dark-theme', !!modo);
        document.body.classList.toggle('fonte-grande', preferencias.fonte === 'grande');
        document.body.classList.toggle('fonte-muito-grande', preferencias.fonte === 'muito-grande');
        const sel = getEl('select-tema'); if (sel) sel.value = preferencias.tema || 'auto';
        const selFonte = getEl('select-fonte'); if (selFonte) selFonte.value = preferencias.fonte || 'normal';
        document.querySelectorAll('.paleta-btn').forEach(b => { b.textContent = b.dataset.paleta === preferencias.paleta ? '✓' : ''; });
        // Os gráficos guardam as cores de quando foram desenhados: redesenha com
        // as cores do tema atual (texto claro no escuro, escuro no claro).
        if (typeof renderizarEvolucaoMensal === 'function') { renderizarEvolucaoMensal(); renderizarDespesasPorCategoria(); renderizarSparklineSaldo(); if (typeof renderizarPainel === 'function') renderizarPainel(); }
    }

    // ---------- MÁSCARAS ----------
    function aplicarMascaraMoeda(e) {
        let v = e.target.value.replace(/[^\d,]/g, '');
        const partes = v.split(',');
        if (partes.length > 2) v = partes[0] + ',' + partes.slice(1).join('');
        e.target.value = v;
    }
    function configurarMascaras() {
        document.querySelectorAll('.moeda').forEach(i => {
            i.addEventListener('input', aplicarMascaraMoeda);
            i.addEventListener('blur', (e) => {
                if (e.target.value) {
                    const numero = converterMoedaParaFloat(e.target.value);
                    if (!isNaN(numero)) e.target.value = numero.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                }
            });
        });
    }

    // ---------- FIREBASE OPCIONAL (dinâmico, com fallback offline) ----------
    async function carregarFirebaseOpcional() {
        try {
            const modFirebase = await import('./js/firebase.js');
            const modAuth = await import('./js/auth.js');
            const firestore = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
            fb = { db: modFirebase.db, auth: modFirebase.auth, loginComGoogle: modAuth.loginComGoogle, logout: modAuth.logout, observarAuth: modAuth.observarAuth, handleRedirectResult: modAuth.handleRedirectResult, collection: firestore.collection, addDoc: firestore.addDoc, getDocs: firestore.getDocs, query: firestore.query, where: firestore.where, orderBy: firestore.orderBy };
            await fb.handleRedirectResult();
            fb.observarAuth(async (user) => {
                currentUser = user; usandoFirebase = !!user;
                if (user) {
                    getEl('perfil-nome').textContent = user.displayName || 'Usuário';
                    getEl('perfil-email').textContent = user.email || '';
                    getEl('btn-login-google').style.display = 'none';
                    getEl('btn-logout').style.display = 'block';
                    try { await carregarFirebase(user.uid); } catch (e) { console.warn('Firebase:', e); }
                } else {
                    getEl('perfil-nome').textContent = 'Usuário Local';
                    getEl('perfil-email').textContent = 'Modo offline';
                    getEl('btn-login-google').style.display = 'block';
                    getEl('btn-logout').style.display = 'none';
                }
                atualizarTudo();
            });
        } catch (e) {
            console.warn('Firebase indisponível, seguindo só com o banco local:', e);
            fb = null; usandoFirebase = false;
        }
    }
    async function carregarFirebase(userId) {
        const contasSnap = await fb.getDocs(fb.query(fb.collection(fb.db, 'contas'), fb.where('userId', '==', userId)));
        contas = contasSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const transSnap = await fb.getDocs(fb.query(fb.collection(fb.db, 'transacoes'), fb.where('userId', '==', userId), fb.orderBy('data', 'desc')));
        transacoes = transSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const empSnap = await fb.getDocs(fb.query(fb.collection(fb.db, 'emprestimos'), fb.where('userId', '==', userId)));
        emprestimos = empSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        const configSnap = await fb.getDocs(fb.query(fb.collection(fb.db, 'configuracoes'), fb.where('userId', '==', userId)));
        configSnap.forEach(doc => { const data = doc.data(); if (data.orcamentos) orcamentos = data.orcamentos; if (data.categorias) categorias = data.categorias; });
        salvarLocal(); atualizarTudo();
    }
    async function salvarFirebase(colecao, obj) {
        if (!fb || !currentUser) return;
        try { await fb.addDoc(fb.collection(fb.db, colecao), Object.assign({}, obj, { userId: currentUser.uid })); } catch (e) { console.warn('Salvar Firebase:', e); }
    }

    // ---------- CÁLCULOS ----------
    function getDataLimite() { return new Date(anoAtual, mesAtual + 1, 0); }
    function calcularFaturaAtual(cartaoId) {
        return transacoes.filter(t => t.tipo === 'despesa' && t.contaId === cartaoId && (() => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })()).reduce((s, t) => s + (Number(t.valor) || 0), 0);
    }
    function calcularSaldoConta(contaId) {
        const conta = contas.find(c => c.id === contaId); if (!conta) return 0;
        if (conta.tipo === 'credito') return -calcularFaturaAtual(contaId);
        const dataLimite = getDataLimite(); let saldo = conta.saldoInicial || 0;
        transacoes.forEach(t => {
            const dataTransacao = new Date(t.data + 'T00:00:00');
            if (dataTransacao > dataLimite) return;
            if (t.contaId === contaId) { if (t.tipo === 'despesa') saldo -= t.valor; else if (t.tipo === 'receita' && t.recebido !== false) saldo += t.valor; }
        });
        return saldo;
    }
    function calcularSaldoTotal() {
        let total = 0;
        contas.forEach(c => { if (c.tipo === 'normal' && c.incluirNoTotal) total += calcularSaldoConta(c.id); else if (c.tipo === 'credito') total -= calcularFaturaAtual(c.id); });
        return total;
    }
    function calcularSaldoProjetado() {
        // Saldo de hoje + só o que ainda vai entrar/sair até o fim do mês (sem dupla contagem).
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const fimDoMes = new Date(anoAtual, mesAtual + 1, 0);
        let saldo = 0;
        contas.forEach(c => { if (c.tipo === 'normal' && c.incluirNoTotal) { let s = c.saldoInicial || 0; transacoes.forEach(t => { const d = new Date(t.data + 'T00:00:00'); if (d <= hoje && t.contaId === c.id) { if (t.tipo === 'despesa') s -= t.valor; else if (t.tipo === 'receita' && t.recebido !== false) s += t.valor; } }); saldo += s; } });
        transacoes.forEach(t => {
            const data = new Date(t.data + 'T00:00:00');
            if (data > hoje && data <= fimDoMes) { if (t.tipo === 'receita' && t.recebido === false) saldo += t.valor; else if (t.tipo === 'despesa') saldo -= t.valor; }
        });
        return saldo;
    }
    function calcularReceitasMes() { return transacoes.filter(t => t.tipo === 'receita' && !t.transferencia && (() => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual && t.recebido !== false; })()).reduce((s, t) => s + (Number(t.valor) || 0), 0); }
    function calcularDespesasMes() { return transacoes.filter(t => t.tipo === 'despesa' && !t.transferencia && (() => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })()).reduce((s, t) => s + (Number(t.valor) || 0), 0); }
    function calcularGastosPorCategoria() {
        const gastos = {};
        transacoes.filter(t => t.tipo === 'despesa' && !t.transferencia && new Date(t.data + 'T00:00:00').getMonth() === mesAtual && new Date(t.data + 'T00:00:00').getFullYear() === anoAtual).forEach(t => gastos[t.categoria] = (gastos[t.categoria] || 0) + (Number(t.valor) || 0));
        return gastos;
    }
    function calcularReceitasPorCategoria() {
        const receitas = {};
        transacoes.filter(t => t.tipo === 'receita' && !t.transferencia && t.recebido !== false && new Date(t.data + 'T00:00:00').getMonth() === mesAtual && new Date(t.data + 'T00:00:00').getFullYear() === anoAtual).forEach(t => receitas[t.categoria] = (receitas[t.categoria] || 0) + (Number(t.valor) || 0));
        return receitas;
    }
    // Despesas por categoria: rosca com % + lista ordenada com valor, % e barra.
    // A lista é a legenda do gráfico e funciona mesmo offline (sem Chart.js);
    // tocar numa categoria abre as transações do mês já filtradas por ela.
    const CORES_CATEGORIAS = ['#f97316', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#94a3b8', '#ef4444', '#14b8a6'];
    function corDaCategoria(nome, indice) {
        const cat = categorias.find(c => c.nome === nome);
        return (cat && cat.cor) || CORES_CATEGORIAS[indice % CORES_CATEGORIAS.length];
    }
    function renderizarDespesasPorCategoria() {
        const canvas = getEl('grafico-categorias'); const vazio = getEl('empty-despesas');
        const lista = getEl('categorias-lista'); const resumo = getEl('categorias-resumo');
        if (!canvas || !vazio || !lista || !resumo) return;
        const gastos = calcularGastosPorCategoria();
        const entradas = Object.keys(gastos)
            .map((nome, i) => ({ nome, valor: Math.round((Number(gastos[nome]) || 0) * 100) / 100, cor: corDaCategoria(nome, i) }))
            .filter(e => e.valor > 0)
            .sort((a, b) => b.valor - a.valor);
        const total = entradas.reduce((s, e) => s + e.valor, 0);
        if (total === 0) {
            canvas.style.display = 'none'; lista.innerHTML = ''; resumo.textContent = '';
            vazio.style.display = 'block';
            vazio.querySelector('p').textContent = '📊 Nenhuma despesa este mês.';
            if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
            return;
        }
        vazio.style.display = 'none';
        let html = '';
        entradas.forEach((e, i) => {
            const pct = Math.round((e.valor / total) * 100);
            const borda = i < entradas.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div data-categoria-filtro="' + escapar(e.nome) + '" style="display:flex;align-items:center;gap:10px;padding:9px 0;' + borda + 'cursor:pointer;" title="Ver transações de ' + escapar(e.nome) + '">'
                + '<span style="width:12px;height:12px;border-radius:50%;background:' + e.cor + ';flex-shrink:0;"></span>'
                + '<div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(e.nome) + '</span><span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(e.valor) + '</span></div>'
                + '<div style="height:6px;background:#f3f4f6;border-radius:3px;margin-top:5px;overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:' + e.cor + ';border-radius:3px;"></div></div>'
                + '<div style="font-size:13px;color:#6b7280;margin-top:3px;">' + pct + '% das despesas do mês</div></div></div>';
        });
        lista.innerHTML = html;
        const maior = entradas[0];
        const pctMaior = Math.round((maior.valor / total) * 100);
        resumo.textContent = entradas.length === 1
            ? 'Tudo em ' + maior.nome + ': ' + formatarMoeda(maior.valor) + '.'
            : '🏆 ' + maior.nome + ' é a maior fatia: ' + formatarMoeda(maior.valor) + ' (' + pctMaior + '% das despesas). Toque numa categoria para ver os gastos dela.';
        if (typeof Chart === 'undefined') {
            canvas.style.display = 'none';
            if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
            resumo.textContent += ' (Gráfico em rosca indisponível offline.)';
            return;
        }
        canvas.style.display = 'block';
        if (chartInstance) chartInstance.destroy();
        chartInstance = new Chart(canvas, { type: 'doughnut', data: { labels: entradas.map(e => e.nome), datasets: [{ data: entradas.map(e => e.valor), backgroundColor: entradas.map(e => e.cor) }] }, options: { responsive: true, cutout: '55%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + formatarMoeda(ctx.parsed) + ' (' + Math.round((ctx.parsed / total) * 100) + '%)' } } } } });
    }
    // Receitas por categoria: espelho do card de despesas — rosca com % +
    // lista ordenada com valor, % e barra. A lista é a legenda do gráfico e
    // funciona mesmo offline (sem Chart.js); tocar numa categoria abre as
    // transações dela já filtradas, só com receitas (data-tipo-filtro).
    function renderizarReceitasPorCategoria() {
        const canvas = getEl('grafico-receitas'); const vazio = getEl('empty-receitas');
        const lista = getEl('receitas-lista'); const resumo = getEl('receitas-resumo');
        if (!canvas || !vazio || !lista || !resumo) return;
        const receitas = calcularReceitasPorCategoria();
        const entradas = Object.keys(receitas)
            .map((nome, i) => ({ nome, valor: Math.round((Number(receitas[nome]) || 0) * 100) / 100, cor: corDaCategoria(nome, i) }))
            .filter(e => e.valor > 0)
            .sort((a, b) => b.valor - a.valor);
        const total = entradas.reduce((s, e) => s + e.valor, 0);
        if (total === 0) {
            canvas.style.display = 'none'; lista.innerHTML = ''; resumo.textContent = '';
            vazio.style.display = 'block';
            vazio.querySelector('p').textContent = '📈 Nenhuma receita este mês.';
            if (receitasChartInstance) { receitasChartInstance.destroy(); receitasChartInstance = null; }
            return;
        }
        vazio.style.display = 'none';
        let html = '';
        entradas.forEach((e, i) => {
            const pct = Math.round((e.valor / total) * 100);
            const borda = i < entradas.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div data-categoria-filtro="' + escapar(e.nome) + '" data-tipo-filtro="receita" style="display:flex;align-items:center;gap:10px;padding:9px 0;' + borda + 'cursor:pointer;" title="Ver receitas de ' + escapar(e.nome) + '">'
                + '<span style="width:12px;height:12px;border-radius:50%;background:' + e.cor + ';flex-shrink:0;"></span>'
                + '<div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(e.nome) + '</span><span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(e.valor) + '</span></div>'
                + '<div style="height:6px;background:#f3f4f6;border-radius:3px;margin-top:5px;overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:' + e.cor + ';border-radius:3px;"></div></div>'
                + '<div style="font-size:13px;color:#6b7280;margin-top:3px;">' + pct + '% das receitas do mês</div></div></div>';
        });
        lista.innerHTML = html;
        const maior = entradas[0];
        const pctMaior = Math.round((maior.valor / total) * 100);
        resumo.textContent = entradas.length === 1
            ? 'Tudo de ' + maior.nome + ': ' + formatarMoeda(maior.valor) + '.'
            : '🏆 ' + maior.nome + ' é a maior fonte: ' + formatarMoeda(maior.valor) + ' (' + pctMaior + '% das receitas). Toque numa categoria para ver as receitas dela.';
        if (typeof Chart === 'undefined') {
            canvas.style.display = 'none';
            if (receitasChartInstance) { receitasChartInstance.destroy(); receitasChartInstance = null; }
            resumo.textContent += ' (Gráfico em rosca indisponível offline.)';
            return;
        }
        canvas.style.display = 'block';
        if (receitasChartInstance) receitasChartInstance.destroy();
        receitasChartInstance = new Chart(canvas, { type: 'doughnut', data: { labels: entradas.map(e => e.nome), datasets: [{ data: entradas.map(e => e.valor), backgroundColor: entradas.map(e => e.cor) }] }, options: { responsive: true, cutout: '55%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + formatarMoeda(ctx.parsed) + ' (' + Math.round((ctx.parsed / total) * 100) + '%)' } } } } });
    }
    // Orçamentos do mês no dashboard: o que foi definido no Planejamento,
    // com o gasto do mês exibido, barra de progresso e alerta ao estourar.
    // Ordenado do mais crítico para o mais tranquilo; tocar numa categoria
    // abre as transações dela já filtradas (reusa data-categoria-filtro).
    // ---------- ROLLOVER DE ORÇAMENTO (ideia 28) ----------
    // Na virada do mês, o que sobrou de cada categoria no mês passado é
    // somado ao limite deste mês. A base escolhida pelo usuário fica
    // guardada em preferencias.orcamentoBase, para o limite não inflar
    // mês a mês: todo mês o limite volta para base + sobra do mês anterior.
    function sincronizarBaseOrcamentos() { preferencias.orcamentoBase = Object.assign({}, orcamentos); }
    function aplicarRolloverOrcamento() {
        const hoje = new Date();
        const ref = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0');
        if (!preferencias.ultimoMesOrcamento) { preferencias.ultimoMesOrcamento = ref; salvarLocal(); return; }
        if (preferencias.ultimoMesOrcamento === ref) return;
        if (!preferencias.orcamentoBase || typeof preferencias.orcamentoBase !== 'object') preferencias.orcamentoBase = Object.assign({}, orcamentos);
        const base = preferencias.orcamentoBase;
        const anterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
        const gastosAnt = calcularGastosPorCategoriaMes(anterior.getMonth(), anterior.getFullYear());
        let rolou = 0;
        Object.keys(orcamentos).forEach(nome => {
            const limiteEfetivo = Number(orcamentos[nome]) || 0;
            const sobra = limiteEfetivo - (Number(gastosAnt[nome]) || 0);
            const baseCat = Number(base[nome]) > 0 ? Number(base[nome]) : limiteEfetivo;
            if (sobra > 0) { orcamentos[nome] = Math.round((baseCat + sobra) * 100) / 100; rolou += sobra; }
            else orcamentos[nome] = baseCat;
        });
        preferencias.ultimoMesOrcamento = ref;
        if (rolou > 0) {
            preferencias.ultimoRollover = { mes: ref, valor: Math.round(rolou * 100) / 100 };
            const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
            toast('↩️ ' + formatarMoeda(rolou) + ' que sobraram em ' + meses[anterior.getMonth()] + ' foram para os orçamentos deste mês.');
        } else preferencias.ultimoRollover = null;
        salvarLocal();
    }
    function renderizarOrcamentosMes() {
        const conteudo = getEl('orcamentos-mes-conteudo'); if (!conteudo) return;
        const gastos = calcularGastosPorCategoria();
        const planejadas = categorias.filter(c => orcamentos[c.nome]);
        if (planejadas.length === 0 && !orcamentoTotal) {
            conteudo.innerHTML = '<div class="empty-state"><p>📝 Nenhum orçamento definido ainda.</p><button id="btn-orcamentos-definir-vazio" class="btn-outline">DEFINIR ORÇAMENTOS</button></div>';
            const b = getEl('btn-orcamentos-definir-vazio'); if (b) b.addEventListener('click', () => abrirModalPlanejamento());
            return;
        }
        // Teto geral do mês (ideia 26): gasto total do mês contra o teto.
        let htmlTotal = '';
        const gastoTotalMes = calcularDespesasMes();
        if (orcamentoTotal > 0) {
            const pctTotal = (gastoTotalMes / orcamentoTotal) * 100;
            const alertaTotal = pctTotal >= 100 ? '🔴 100% — estourou!' : (pctTotal >= 80 ? '🟡 80% — quase no limite' : (pctTotal >= 50 ? '🔵 50% do limite' : ''));
            htmlTotal = '<div style="padding:10px 0;border-bottom:1px solid #f3f4f6;">'
                + '<div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:700;">💰 Orçamento total do mês</span><span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(gastoTotalMes) + ' / ' + formatarMoeda(orcamentoTotal) + '</span></div>'
                + '<div class="limite-barra-container" style="margin:8px 0 4px;"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(pctTotal, 100) + '%;background:' + (gastoTotalMes > orcamentoTotal ? '#dc2626' : (pctTotal >= 80 ? '#d97706' : '#059669')) + ';"></div></div></div>'
                + '<div style="font-size:13px;display:flex;justify-content:space-between;gap:8px;"><span>' + Math.round(pctTotal) + '% do teto' + (alertaTotal ? ' • ' + alertaTotal : '') + '</span><span style="color:' + (gastoTotalMes > orcamentoTotal ? '#dc2626' : '#059669') + ';font-weight:700;">' + (gastoTotalMes > orcamentoTotal ? '⚠️ ' + formatarMoeda(gastoTotalMes - orcamentoTotal) + ' acima do teto' : 'Faltam ' + formatarMoeda(orcamentoTotal - gastoTotalMes)) + '</span></div></div>';
        }
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const itens = planejadas.map(cat => {
            const limite = Number(orcamentos[cat.nome]) || 0;
            const gasto = Math.round((Number(gastos[cat.nome]) || 0) * 100) / 100;
            const pct = limite > 0 ? (gasto / limite) * 100 : 0;
            return { nome: cat.nome, cor: cat.cor || '#059669', limite, gasto, pct };
        }).sort((a, b) => b.pct - a.pct);
        const totalGasto = itens.reduce((s, i) => s + i.gasto, 0);
        const totalLimite = itens.reduce((s, i) => s + i.limite, 0);
        const estourados = itens.filter(i => i.gasto > i.limite).length;
        const perto = itens.filter(i => i.gasto <= i.limite && i.pct >= 80).length;
        const metade = itens.filter(i => i.pct >= 50 && i.pct < 80).length;
        let html = '';
        itens.forEach((item, idx) => {
            const pctArred = Math.round(item.pct);
            const corBarra = item.gasto > item.limite ? '#dc2626' : (item.pct >= 80 ? '#d97706' : '#059669');
            // Alertas de orçamento (ideia 31): 50%, 80% e 100% do limite.
            const alerta = item.pct >= 100 ? '🔴 100% — estourou!' : (item.pct >= 80 ? '🟡 80% — quase no limite' : (item.pct >= 50 ? '🔵 50% do limite' : ''));
            const status = item.gasto > item.limite
                ? '<span style="color:#dc2626;font-weight:700;">⚠️ ' + formatarMoeda(item.gasto - item.limite) + ' acima do limite</span>'
                : (item.gasto === item.limite
                    ? '<span style="color:#d97706;font-weight:700;">No limite</span>'
                    : '<span style="color:#059669;">Faltam ' + formatarMoeda(item.limite - item.gasto) + '</span>');
            const borda = idx < itens.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div data-categoria-filtro="' + escapar(item.nome) + '" style="padding:10px 0;' + borda + 'cursor:pointer;" title="Ver transações de ' + escapar(item.nome) + '">'
                + '<div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:600;"><span style="color:' + item.cor + ';">●</span> ' + escapar(item.nome) + '</span><span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(item.gasto) + ' / ' + formatarMoeda(item.limite) + '</span></div>'
                + '<div class="limite-barra-container" style="margin:8px 0 4px;"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(item.pct, 100) + '%;background:' + corBarra + ';"></div></div></div>'
                + '<div style="font-size:13px;display:flex;justify-content:space-between;gap:8px;"><span>' + pctArred + '% do limite' + (alerta ? ' • ' + alerta : '') + '</span>' + status + '</div>'
                + '<div style="display:flex;gap:8px;margin-top:6px;"><span style="font-size:12px;color:#6b7280;align-self:center;">Ajuste rápido:</span>'
                + '<button type="button" data-orc-ajuste="' + escapar(item.nome) + '|-10" style="width:auto;margin:0;padding:4px 10px;font-size:12px;background:#f3f4f6;color:#374151;border-radius:12px;">− R$ 10</button>'
                + '<button type="button" data-orc-ajuste="' + escapar(item.nome) + '|10" style="width:auto;margin:0;padding:4px 10px;font-size:12px;background:#f3f4f6;color:#374151;border-radius:12px;">+ R$ 10</button></div></div>';
        });
        let resumo = '';
        if (planejadas.length === 0) resumo = 'Gasto ' + formatarMoeda(gastoTotalMes) + ' de ' + formatarMoeda(orcamentoTotal) + ' em ' + meses[mesAtual] + '.';
        else if (estourados === 0 && perto === 0 && metade === 0) resumo = '✅ Todos os orçamentos dentro do limite. ';
        else {
            if (estourados > 0) resumo += '🔴 ' + estourados + ' de ' + itens.length + ' estourado(s). ';
            if (perto > 0) resumo += '🟡 ' + perto + ' perto do limite (80%). ';
            if (metade > 0) resumo += '🔵 ' + metade + ' na metade do limite (50%). ';
        }
        if (planejadas.length > 0) resumo += 'Gasto ' + formatarMoeda(totalGasto) + ' de ' + formatarMoeda(totalLimite) + ' em ' + meses[mesAtual] + '.';
        // Rollover (ideia 28): mostra o que rolou do mês passado.
        let linhaRollover = '';
        if (preferencias.ultimoRollover && preferencias.ultimoRollover.mes === (anoAtual + '-' + String(mesAtual + 1).padStart(2, '0'))) linhaRollover = '<p style="margin:8px 0 0;font-size:14px;text-align:center;">↩️ ' + formatarMoeda(preferencias.ultimoRollover.valor) + ' do mês passado rolaram para os orçamentos deste mês.</p>';
        // Orçamento semanal (ideia 29): o teto (ou a soma das categorias)
        // dividido pelas semanas do mês, contra o gasto da semana atual.
        let linhaSemanal = '';
        const hojeReal = new Date();
        if (totalLimite > 0 && mesAtual === hojeReal.getMonth() && anoAtual === hojeReal.getFullYear()) {
            const diasMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
            const primeiroDia = new Date(anoAtual, mesAtual, 1).getDay();
            const semanas = Math.ceil((primeiroDia + diasMes) / 7);
            const tetoSemanal = orcamentoTotal > 0 ? orcamentoTotal : totalLimite;
            const porSemana = tetoSemanal / semanas;
            const semanaIdx = Math.floor((hojeReal.getDate() + primeiroDia - 1) / 7) + 1;
            const inicioDia = Math.max(1, (semanaIdx - 1) * 7 - primeiroDia + 1);
            const fimDia = Math.min(diasMes, semanaIdx * 7 - primeiroDia);
            let gastoSemana = 0;
            transacoes.forEach(t => { if (t.tipo !== 'despesa' || t.transferencia) return; const d = new Date((t.data || '') + 'T00:00:00'); if (!isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual && d.getDate() >= inicioDia && d.getDate() <= fimDia) gastoSemana += Number(t.valor) || 0; });
            const sobraSemana = porSemana - gastoSemana;
            linhaSemanal = '<p style="margin:8px 0 0;font-size:14px;text-align:center;">📅 Semana ' + semanaIdx + ' de ' + semanas + ' (' + inicioDia + ' a ' + fimDia + '): gastou ' + formatarMoeda(gastoSemana) + ' de ' + formatarMoeda(porSemana) + ' por semana' + (sobraSemana >= 0 ? ' — sobram ' + formatarMoeda(sobraSemana) + ' nesta semana.' : ' — <span style="color:#dc2626;font-weight:700;">estourou em ' + formatarMoeda(-sobraSemana) + ' nesta semana.</span>') + '</p>';
        }
        conteudo.innerHTML = htmlTotal + html + '<p style="margin:12px 0 0;font-size:14px;text-align:center;">' + resumo + '</p>' + linhaRollover + linhaSemanal;
    }
    // ---------- REGRA 50-30-20 (ideia 27) ----------
    // Divide a renda do mês exibido em 50% necessidades, 30% desejos e 20%
    // economia, e compara com o gasto real. Necessidades: Alimentação,
    // Contas, Transporte, Saúde e Educação; o resto das despesas conta como
    // desejo; economia é o que sobrou da renda (receitas recebidas − despesas).
    const CATEGORIAS_NECESSIDADES = ['Alimentação', 'Contas', 'Transporte', 'Saúde', 'Educação'];
    function renderizarRegra503020() {
        const conteudo = getEl('regra-503020-conteudo'); if (!conteudo) return;
        const receitas = calcularReceitasMes();
        if (!(receitas > 0)) {
            conteudo.innerHTML = '<div class="empty-state"><p>⚖️ Sem receitas neste mês para aplicar a regra.</p><p style="font-size:14px;color:#6b7280;">A regra 50-30-20 divide a renda em 50% necessidades, 30% desejos e 20% economia.</p></div>';
            return;
        }
        const gastos = calcularGastosPorCategoria();
        let necessidades = 0, desejos = 0;
        Object.keys(gastos).forEach(nome => {
            if (CATEGORIAS_NECESSIDADES.indexOf(nome) >= 0) necessidades += Number(gastos[nome]) || 0;
            else desejos += Number(gastos[nome]) || 0;
        });
        const economia = Math.max(0, receitas - necessidades - desejos);
        const grupos = [
            { nome: 'Necessidades', icone: '🏠', ideal: 50, valor: necessidades, cor: '#2563eb' },
            { nome: 'Desejos', icone: '🎉', ideal: 30, valor: desejos, cor: '#d97706' },
            { nome: 'Economia', icone: '💰', ideal: 20, valor: economia, cor: '#059669' }
        ];
        let html = '<p style="font-size:14px;color:#6b7280;margin:0 0 12px;">Renda do mês: <strong style="color:#111827;">' + formatarMoeda(receitas) + '</strong></p>';
        grupos.forEach(g => {
            const pctReal = (g.valor / receitas) * 100;
            // Economia acima dos 20% é vitória, não problema: só Necessidades
            // e Desejos acima do ideal contam como alerta.
            const acima = pctReal > g.ideal;
            const ehEconomia = g.nome === 'Economia';
            const status = acima
                ? (ehEconomia
                    ? '<span style="color:#059669;font-weight:700;">🎉 ' + Math.round(pctReal - g.ideal) + '% acima da meta de economia!</span>'
                    : '<span style="color:#dc2626;font-weight:700;">▲ ' + Math.round(pctReal - g.ideal) + '% acima do ideal</span>')
                : '<span style="color:#059669;">✓ dentro do ideal</span>';
            html += '<div style="padding:10px 0;border-bottom:1px solid #f3f4f6;">'
                + '<div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:600;">' + g.icone + ' ' + g.nome + ' <span style="color:#6b7280;font-weight:400;">(ideal ' + g.ideal + '%)</span></span><span style="font-weight:700;">' + formatarMoeda(g.valor) + ' • ' + Math.round(pctReal) + '%</span></div>'
                + '<div class="limite-barra-container" style="margin:8px 0 4px;"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(pctReal, 100) + '%;background:' + ((acima && !ehEconomia) ? '#dc2626' : g.cor) + ';"></div></div></div>'
                + '<div style="font-size:13px;">' + status + '</div></div>';
        });
        const fora = grupos.filter(g => g.nome !== 'Economia' && (g.valor / receitas) * 100 > g.ideal);
        const resumo = fora.length === 0
            ? '✅ Dentro da regra 50-30-20 este mês!'
            : '⚠️ Acima do ideal: ' + fora.map(g => g.nome + ' (' + Math.round((g.valor / receitas) * 100) + '% em vez de ' + g.ideal + '%)').join(', ') + '.';
        conteudo.innerHTML = html + '<p style="margin:12px 0 0;font-size:14px;text-align:center;">' + resumo + '</p>';
    }
    // ---------- SIMULADOR DE INVESTIMENTOS (ideias 77, 78 e 79) ----------
    // Juros compostos, comparador Caixinha (100% do CDI) × poupança e
    // projeção da caixinha com CDI editável. Valores brutos (sem IR) e
    // estimativas — a taxa muda com o tempo, nada aqui é promessa de ganho.
    function calcularJurosCompostos(inicial, aporte, taxaMes, meses) {
        const i = (Number(taxaMes) || 0) / 100;
        const f = Math.pow(1 + i, Math.max(0, Math.floor(Number(meses) || 0)));
        const fv = inicial * f + (i === 0 ? aporte * meses : aporte * ((f - 1) / i));
        const investido = inicial + aporte * meses;
        return { final: fv, investido, juros: fv - investido };
    }
    function taxaMensalDeAnual(taxaAno) { return (Math.pow(1 + (Number(taxaAno) || 0) / 100, 1 / 12) - 1) * 100; }
    function renderizarSimuladorInvestimentos() {
        const conteudo = getEl('sim-invest-conteudo'); if (!conteudo) return;
        const s = simInvest;
        let html = '<h4 style="margin:0 0 8px;">🧮 Juros compostos</h4>'
            + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">'
            + '<label style="font-size:13px;color:#6b7280;">Valor inicial (R$)<input type="number" id="sim-inicial" min="0" step="0.01" value="' + s.inicial + '" style="margin-top:4px;"></label>'
            + '<label style="font-size:13px;color:#6b7280;">Aporte mensal (R$)<input type="number" id="sim-aporte" min="0" step="0.01" value="' + s.aporte + '" style="margin-top:4px;"></label>'
            + '<label style="font-size:13px;color:#6b7280;">Taxa (% ao mês)<input type="number" id="sim-taxa" min="0" step="0.01" value="' + s.taxaMes + '" style="margin-top:4px;"></label>'
            + '<label style="font-size:13px;color:#6b7280;">Meses<input type="number" id="sim-meses" min="1" max="600" step="1" value="' + s.meses + '" style="margin-top:4px;"></label></div>'
            + '<button type="button" class="btn-acao destaque" data-sim-calcular style="width:100%;margin-top:10px;">Calcular</button>'
            + '<div id="sim-resultado" style="margin-top:10px;font-size:14px;">' + (s.resultadoSim || 'Simule quanto seu dinheiro vira com o tempo.') + '</div>'
            + '<hr style="margin:16px 0;"><h4 style="margin:0 0 8px;">⚖️ Caixinha × poupança</h4>'
            + '<p style="font-size:13px;color:#6b7280;margin:0 0 8px;">Mesmo valor, mesmo prazo: Caixinha a 100% do CDI contra a poupança (0,5% ao mês, estimativa).</p>'
            + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">'
            + '<label style="font-size:13px;color:#6b7280;">Valor (R$)<input type="number" id="comp-valor" min="0" step="0.01" value="' + s.compValor + '" style="margin-top:4px;"></label>'
            + '<label style="font-size:13px;color:#6b7280;">Meses<input type="number" id="comp-meses" min="1" max="600" step="1" value="' + s.compMeses + '" style="margin-top:4px;"></label></div>'
            + '<label style="font-size:13px;color:#6b7280;display:block;margin-top:8px;">CDI (% ao ano)<input type="number" id="comp-cdi" min="0" step="0.01" value="' + s.cdiAno + '" style="margin-top:4px;"></label>'
            + '<button type="button" class="btn-acao destaque" data-sim-comparar style="width:100%;margin-top:10px;">Comparar</button>'
            + '<div id="comp-resultado" style="margin-top:10px;font-size:14px;">' + (s.resultadoComp || 'Descubra quanto você deixa de ganhar na poupança.') + '</div>'
            + '<hr style="margin:16px 0;"><h4 style="margin:0 0 8px;">🔮 Projeção da caixinha</h4>'
            + '<p style="font-size:13px;color:#6b7280;margin:0 0 8px;">Projeta o valor guardado na meta com aportes mensais e o CDI que você escolher.</p>'
            + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">'
            + '<label style="font-size:13px;color:#6b7280;">Aporte mensal (R$)<input type="number" id="proj-aporte" min="0" step="0.01" value="' + s.projAporte + '" style="margin-top:4px;"></label>'
            + '<label style="font-size:13px;color:#6b7280;">Meses<input type="number" id="proj-meses" min="1" max="120" step="1" value="' + s.projMeses + '" style="margin-top:4px;"></label></div>'
            + '<label style="font-size:13px;color:#6b7280;display:block;margin-top:8px;">CDI (% ao ano)<input type="number" id="proj-cdi" min="0" step="0.01" value="' + s.cdiAno + '" style="margin-top:4px;"></label>'
            + '<button type="button" class="btn-acao destaque" data-sim-projetar style="width:100%;margin-top:10px;">Projetar</button>'
            + '<div id="proj-resultado" style="margin-top:10px;font-size:14px;">' + (s.resultadoProj || 'Veja onde sua caixinha chega com aportes e rendimento.') + '</div>'
            + '<p style="font-size:12px;color:#6b7280;margin:12px 0 0;">Valores brutos, sem desconto de IR — uma estimativa, não uma promessa.</p>';
        conteudo.innerHTML = html;
        const ler = (id) => { const el = getEl(id); return el ? Number(el.value) || 0 : 0; };
        ['sim-inicial', 'sim-aporte', 'sim-taxa', 'sim-meses'].forEach(id => { const el = getEl(id); if (el) el.addEventListener('input', () => { simInvest.inicial = ler('sim-inicial'); simInvest.aporte = ler('sim-aporte'); simInvest.taxaMes = ler('sim-taxa'); simInvest.meses = Math.max(1, Math.floor(ler('sim-meses')) || 12); }); });
        ['comp-valor', 'comp-meses', 'comp-cdi'].forEach(id => { const el = getEl(id); if (el) el.addEventListener('input', () => { simInvest.compValor = ler('comp-valor'); simInvest.compMeses = Math.max(1, Math.floor(ler('comp-meses')) || 12); simInvest.cdiAno = ler('comp-cdi'); const outro = getEl('proj-cdi'); if (outro && id === 'comp-cdi') outro.value = String(simInvest.cdiAno); }); });
        ['proj-aporte', 'proj-meses', 'proj-cdi'].forEach(id => { const el = getEl(id); if (el) el.addEventListener('input', () => { simInvest.projAporte = ler('proj-aporte'); simInvest.projMeses = Math.max(1, Math.floor(ler('proj-meses')) || 12); simInvest.cdiAno = ler('proj-cdi'); const outro = getEl('comp-cdi'); if (outro && id === 'proj-cdi') outro.value = String(simInvest.cdiAno); }); });
        const btnCalc = conteudo.querySelector('[data-sim-calcular]');
        if (btnCalc) btnCalc.addEventListener('click', () => {
            const r = calcularJurosCompostos(simInvest.inicial, simInvest.aporte, simInvest.taxaMes, simInvest.meses);
            simInvest.resultadoSim = 'Em ' + simInvest.meses + ' meses: <strong>' + formatarMoeda(r.final) + '</strong><br>Você investe ' + formatarMoeda(r.investido) + ' e ganha ' + formatarMoeda(r.juros) + ' de juros.';
            const el = getEl('sim-resultado'); if (el) el.innerHTML = simInvest.resultadoSim;
        });
        const btnComp = conteudo.querySelector('[data-sim-comparar]');
        if (btnComp) btnComp.addEventListener('click', () => {
            const txCDI = taxaMensalDeAnual(simInvest.cdiAno);
            const cx = calcularJurosCompostos(simInvest.compValor, 0, txCDI, simInvest.compMeses);
            const pp = calcularJurosCompostos(simInvest.compValor, 0, 0.5, simInvest.compMeses);
            const dif = cx.final - pp.final;
            simInvest.resultadoComp = 'Caixinha (100% do CDI): <strong>' + formatarMoeda(cx.final) + '</strong> (+' + formatarMoeda(cx.juros) + ')<br>Poupança (0,5% a.m.): <strong>' + formatarMoeda(pp.final) + '</strong> (+' + formatarMoeda(pp.juros) + ')<br>' + (dif > 0 ? 'Na caixinha você ganha <strong>' + formatarMoeda(dif) + ' a mais</strong> em ' + simInvest.compMeses + ' meses.' : 'No prazo escolhido a diferença é mínima.');
            const el = getEl('comp-resultado'); if (el) el.innerHTML = simInvest.resultadoComp;
        });
        const btnProj = conteudo.querySelector('[data-sim-projetar]');
        if (btnProj) btnProj.addEventListener('click', () => {
            const guardado = (metaEconomia && Number(metaEconomia.guardado)) || 0;
            const txCDI = taxaMensalDeAnual(simInvest.cdiAno);
            const r = calcularJurosCompostos(guardado, simInvest.projAporte, txCDI, simInvest.projMeses);
            let linhas = '';
            for (let m = 1; m <= Math.min(simInvest.projMeses, 12); m++) {
                const parcial = calcularJurosCompostos(guardado, simInvest.projAporte, txCDI, m);
                linhas += '<div style="display:flex;justify-content:space-between;"><span>Mês ' + m + '</span><span>' + formatarMoeda(parcial.final) + '</span></div>';
            }
            simInvest.resultadoProj = 'Hoje você tem <strong>' + formatarMoeda(guardado) + '</strong> guardado.<br>Em ' + simInvest.projMeses + ' meses, com ' + formatarMoeda(simInvest.projAporte) + '/mês a ' + simInvest.cdiAno + '% de CDI ao ano: <strong>' + formatarMoeda(r.final) + '</strong> (' + formatarMoeda(r.juros) + ' de rendimento).<div style="margin-top:8px;font-size:13px;">' + linhas + '</div>';
            const el = getEl('proj-resultado'); if (el) el.innerHTML = simInvest.resultadoProj;
        });
    }
    // ---------- CARTEIRA DE INVESTIMENTOS (ideias 80, 81 e 82) ----------
    // Valor atual é uma ESTIMATIVA: cada aplicação/aporte rende pela taxa
    // anual informada, contando meses cheios até hoje. O IR é regressivo
    // (22,5% até 180 dias; 20% até 360; 17,5% até 720; 15% depois) e LCI/LCA
    // são isentas. Os investimentos NÃO entram no saldo do app — só um
    // acompanhamento, separado das contas.
    function mesesCheiosEntre(dataISO, ref) {
        const d = new Date((dataISO || '') + 'T00:00:00'); if (isNaN(d)) return 0;
        let meses = (ref.getFullYear() - d.getFullYear()) * 12 + (ref.getMonth() - d.getMonth());
        if (ref.getDate() < d.getDate()) meses--;
        return Math.max(0, meses);
    }
    function diasEntre(dataISO, ref) {
        const d = new Date((dataISO || '') + 'T00:00:00'); if (isNaN(d)) return 0;
        return Math.max(0, Math.floor((ref - d) / 86400000));
    }
    function aliquotaIRInvestimento(inv, ref) {
        if (inv.tipo === 'LCI' || inv.tipo === 'LCA') return 0; // Isentas de IR
        const dias = diasEntre(inv.data, ref);
        if (dias <= 180) return 0.225;
        if (dias <= 360) return 0.20;
        if (dias <= 720) return 0.175;
        return 0.15;
    }
    function valorAtualInvestimento(inv, ref) {
        const txMes = taxaMensalDeAnual(inv.taxaAno || 0) / 100;
        const crescer = (valor, data) => valor * Math.pow(1 + txMes, mesesCheiosEntre(data, ref));
        let atual = crescer(Number(inv.valorInicial) || 0, inv.data);
        (inv.aportes || []).forEach(a => { atual += crescer(Number(a.valor) || 0, a.data); });
        return atual;
    }
    function resumoInvestimento(inv, ref) {
        const investido = (Number(inv.valorInicial) || 0) + (inv.aportes || []).reduce((s, a) => s + (Number(a.valor) || 0), 0);
        const atual = valorAtualInvestimento(inv, ref);
        const rendimento = atual - investido;
        const aliquota = aliquotaIRInvestimento(inv, ref);
        const ir = rendimento > 0 ? rendimento * aliquota : 0;
        return { investido, atual, rendimento, aliquota, ir, liquido: atual - ir };
    }
    function renderizarInvestimentos() {
        const conteudo = getEl('investimentos-conteudo'); if (!conteudo) return;
        const hoje = new Date();
        if (investimentos.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>💼 Nenhum investimento registrado.</p><p style="font-size:14px;color:#6b7280;">Cadastre CDB, Tesouro, LCI/LCA, fundos e ações para acompanhar quanto já renderam — e quanto o IR levaria no resgate.</p><button class="btn-acao destaque" data-invest-novo>Adicionar investimento</button></div>';
            return;
        }
        const resumos = investimentos.map(inv => ({ inv, r: resumoInvestimento(inv, hoje) }));
        const totInvestido = resumos.reduce((s, x) => s + x.r.investido, 0);
        const totAtual = resumos.reduce((s, x) => s + x.r.atual, 0);
        const totRend = totAtual - totInvestido;
        const totIR = resumos.reduce((s, x) => s + x.r.ir, 0);
        let html = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">'
            + '<div><div style="font-size:13px;color:#6b7280;">Investido</div><div style="font-weight:700;">' + formatarMoeda(totInvestido) + '</div></div>'
            + '<div><div style="font-size:13px;color:#6b7280;">Valor atual (est.)</div><div style="font-weight:700;">' + formatarMoeda(totAtual) + '</div></div>'
            + '<div><div style="font-size:13px;color:#6b7280;">Rendimento</div><div style="font-weight:700;color:' + (totRend >= 0 ? '#059669' : '#dc2626') + ';">' + formatarMoeda(totRend) + '</div></div>'
            + '<div><div style="font-size:13px;color:#6b7280;">IR estimado no resgate</div><div style="font-weight:700;color:#dc2626;">− ' + formatarMoeda(totIR) + '</div></div></div>'
            + '<p style="font-size:14px;text-align:center;margin:0 0 12px;">Líquido estimado: <strong>' + formatarMoeda(totAtual - totIR) + '</strong></p>'
            + '<button class="btn-acao destaque" data-invest-novo style="width:100%;margin-bottom:12px;">+ Adicionar investimento</button>';
        resumos.forEach(({ inv, r }) => {
            const dias = diasEntre(inv.data, hoje);
            const irTxt = r.aliquota === 0 ? 'Isento de IR' : 'IR ' + (r.aliquota * 100).toLocaleString('pt-BR') + '% (' + dias + ' dias)';
            html += '<div style="padding:12px 0;border-top:1px solid #f3f4f6;">'
                + '<div style="display:flex;justify-content:space-between;gap:8px;"><strong>' + escapar(inv.nome) + '</strong><span style="font-weight:700;">' + formatarMoeda(r.atual) + '</span></div>'
                + '<div style="font-size:13px;color:#6b7280;">' + escapar(inv.tipo) + ' • ' + (inv.taxaAno ? inv.taxaAno + '% a.a.' : 'sem taxa informada') + ' • desde ' + (inv.data ? new Date(inv.data + 'T00:00:00').toLocaleDateString('pt-BR') : '—') + '</div>'
                + '<div style="font-size:13px;margin-top:4px;">Investido ' + formatarMoeda(r.investido) + ' • Rendimento ' + formatarMoeda(r.rendimento) + ' • ' + irTxt + (r.ir > 0 ? ' • IR ' + formatarMoeda(r.ir) : '') + '</div>'
                + '<div style="display:flex;gap:8px;margin-top:8px;"><button class="btn-acao" data-invest-aporte="' + escapar(inv.id) + '" style="flex:1;">+ Aporte</button><button class="btn-acao" data-invest-excluir="' + escapar(inv.id) + '" style="flex:1;background:#fee2e2;color:#991b1b;">Excluir</button></div></div>';
        });
        html += '<p style="font-size:12px;color:#6b7280;margin:12px 0 0;">Estimativa pela taxa informada — o valor real pode ser diferente. Os investimentos não entram no saldo do app.</p>';
        conteudo.innerHTML = html;
    }
    function abrirModalInvestimento() {
        getEl('inv-nome').value = '';
        getEl('inv-tipo').value = 'CDB';
        getEl('inv-valor').value = '';
        getEl('inv-data').valueAsDate = new Date();
        getEl('inv-taxa').value = '';
        abrirModal(getEl('modal-investimento'));
    }
    function salvarInvestimento() {
        const nome = getEl('inv-nome').value.trim();
        if (!nome) { toast('Dê um nome ao investimento (ex.: CDB Nubank).'); return; }
        const valor = converterMoedaParaFloat(getEl('inv-valor').value);
        if (!valor || valor <= 0) { toast('Digite o valor aplicado.'); return; }
        const data = getEl('inv-data').value || new Date().toISOString().slice(0, 10);
        const taxa = Math.max(0, Number(getEl('inv-taxa').value) || 0);
        investimentos.push({ id: gerarId(), nome, tipo: getEl('inv-tipo').value || 'Outro', valorInicial: Math.round(valor * 100) / 100, data, taxaAno: taxa, aportes: [] });
        salvarLocal(); fecharModal(getEl('modal-investimento')); renderizarInvestimentos(); toast('Investimento adicionado! 💼');
    }
    function abrirModalAporteInvestimento(invId) {
        const inv = investimentos.find(x => x.id === invId); if (!inv) return;
        aporteInvestimentoId = inv.id;
        getEl('aporte-invest-resumo').textContent = '"' + inv.nome + '" — ' + inv.tipo;
        getEl('aporte-invest-valor').value = '';
        getEl('aporte-invest-data').valueAsDate = new Date();
        abrirModal(getEl('modal-aporte-invest'));
    }
    function salvarAporteInvestimento() {
        const inv = investimentos.find(x => x.id === aporteInvestimentoId); if (!inv) { fecharModal(getEl('modal-aporte-invest')); return; }
        const valor = converterMoedaParaFloat(getEl('aporte-invest-valor').value);
        if (!valor || valor <= 0) { toast('Digite o valor do aporte.'); return; }
        const data = getEl('aporte-invest-data').value || new Date().toISOString().slice(0, 10);
        inv.aportes = Array.isArray(inv.aportes) ? inv.aportes : [];
        inv.aportes.push({ valor: Math.round(valor * 100) / 100, data });
        salvarLocal(); fecharModal(getEl('modal-aporte-invest')); aporteInvestimentoId = null; renderizarInvestimentos(); toast('Aporte registrado! 💰');
    }
    function excluirInvestimento(invId) {
        const inv = investimentos.find(x => x.id === invId); if (!inv) return;
        if (!confirm('Excluir o investimento "' + inv.nome + '"?')) return;
        investimentos = investimentos.filter(x => x.id !== invId);
        salvarLocal(); renderizarInvestimentos(); toast('Investimento excluído.');
    }
    // Evolução dos últimos 6 meses, terminando no mês exibido no dashboard.
    // ---------- FLUXO DE CAIXA E PATRIMÔNIO (ideias 48+49) ----------
    // Patrimônio no fim de um mês: saldo em contas + investimentos
    // estimados − dívidas (faturas dos cartões e parcelas de empréstimos
    // pegos com vencimento depois do fim do mês). A meta de economia não
    // entra: ela é um pedaço virtual do saldo em contas, não dinheiro à
    // parte. Transferências entre contas se anulam na soma.
    function calcularPatrimonioMes(mes, ano) {
        const fimMes = new Date(ano, mes + 1, 0);
        const fimISO = isoLocal(fimMes);
        let saldoContas = 0;
        contas.filter(c => c.tipo === 'normal').forEach(c => {
            let s = Number(c.saldoInicial) || 0;
            transacoes.forEach(t => {
                if (t.contaId !== c.id || !t.data || t.data > fimISO) return;
                if (t.tipo === 'despesa') s -= Number(t.valor) || 0;
                else if (t.tipo === 'receita' && t.recebido !== false) s += Number(t.valor) || 0;
            });
            saldoContas += s;
        });
        let inv = 0;
        investimentos.forEach(i => { if (!i.data || i.data <= fimISO) inv += valorAtualInvestimento(i, fimMes); });
        let dividas = 0;
        contas.filter(c => c.tipo === 'credito').forEach(cartao => { dividas += faturaCartaoMes(cartao.id, mes, ano); });
        emprestimos.filter(e => e.tipo === 'peguei').forEach(e => {
            (e.parcelas || []).forEach(p => { if (p && p.status !== 'pago' && p.vencimento && p.vencimento > fimISO) dividas += Number(p.valor) || 0; });
        });
        const arred = v => Math.round(v * 100) / 100;
        return { total: arred(saldoContas + inv - dividas), saldoContas: arred(saldoContas), investimentos: arred(inv), dividas: arred(dividas) };
    }
    // Fluxo de caixa dos próximos 30 dias: parte do saldo em contas de
    // hoje e projeta dia a dia com o que já está agendado — contas a pagar
    // e receber, parcelas de empréstimos e a próxima fatura do cartão.
    function calcularFluxoCaixa() {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const hojeISO = isoLocal(hoje);
        const fim = new Date(hoje); fim.setDate(fim.getDate() + 30);
        const fimISO = isoLocal(fim);
        let saldo = 0;
        contas.filter(c => c.tipo === 'normal' && c.incluirNoTotal !== false).forEach(c => {
            let s = Number(c.saldoInicial) || 0;
            transacoes.forEach(t => {
                if (t.contaId !== c.id) return;
                const d = new Date((t.data || '') + 'T00:00:00');
                if (isNaN(d) || d > hoje) return;
                if (t.tipo === 'despesa') s -= Number(t.valor) || 0;
                else if (t.tipo === 'receita' && t.recebido !== false) s += Number(t.valor) || 0;
            });
            saldo += s;
        });
        saldo = Math.round(saldo * 100) / 100;
        const movs = [];
        const add = (data, nome, valor) => { if (data >= hojeISO && data <= fimISO && valor !== 0) movs.push({ data, nome, valor }); };
        contasPagarReceber.forEach(c => { if (!c.pago && c.vencimento) add(c.vencimento, c.descricao + ' (' + (c.forma || 'conta') + ')', c.tipo === 'pagar' ? -Number(c.valor) : Number(c.valor)); });
        emprestimos.forEach(e => { (e.parcelas || []).forEach(p => { if (p && p.status !== 'pago' && p.vencimento) add(p.vencimento, 'Parcela ' + (p.numero || '') + 'ª — ' + (e.nome || 'Empréstimo'), e.tipo === 'emprestei' ? Number(p.valor) : -Number(p.valor)); }); });
        contas.filter(c => c.tipo === 'credito').forEach(cartao => {
            const venc = proximoVencimentoCartao(cartao.diaVencimento);
            const fat = faturaCartaoMes(cartao.id, hoje.getMonth(), hoje.getFullYear());
            if (fat > 0) add(isoLocal(venc), 'Fatura ' + (cartao.nome || 'Cartão'), -fat);
        });
        movs.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
        const porDia = {};
        movs.forEach(m => { (porDia[m.data] = porDia[m.data] || []).push(m); });
        let correndo = saldo;
        let menor = { saldo, data: hojeISO };
        const linhas = Object.keys(porDia).sort().map(data => {
            const totalDia = porDia[data].reduce((s, m) => s + m.valor, 0);
            correndo = Math.round((correndo + totalDia) * 100) / 100;
            if (correndo < menor.saldo) menor = { saldo: correndo, data };
            return { data, itens: porDia[data], totalDia, saldoApos: correndo };
        });
        return { saldoInicial: saldo, linhas, menor };
    }
    function renderizarFluxoCaixa() {
        const conteudo = getEl('fluxo-caixa-conteudo'); if (!conteudo) return;
        const fx = calcularFluxoCaixa();
        let html = '<p style="font-size:14px;margin:0 0 10px;">Saldo em contas hoje: <strong>' + formatarMoeda(fx.saldoInicial) + '</strong></p>';
        if (fx.linhas.length === 0) {
            html += '<div class="empty-state"><p>🎉 Nenhum compromisso agendado nos próximos 30 dias.</p></div>';
        } else {
            const dataMenor = new Date(fx.menor.data + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
            html += '<p style="font-size:14px;margin:0 0 10px;">Menor saldo previsto: <strong style="color:' + (fx.menor.saldo < 0 ? '#dc2626' : '#059669') + ';">' + formatarMoeda(fx.menor.saldo) + ' em ' + dataMenor + '</strong></p>';
            if (fx.menor.saldo < 0) html += '<p style="font-size:14px;color:#dc2626;font-weight:700;margin:0 0 10px;">⚠️ O saldo fica negativo em ' + dataMenor + ' — antecipe uma receita ou adie um gasto.</p>';
            const visiveis = fx.linhas.slice(0, 8);
            visiveis.forEach(l => {
                const dataBR = new Date(l.data + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                html += '<div style="padding:8px 0;border-bottom:1px solid #f3f4f6;">'
                    + '<div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:600;">' + dataBR + ' — ' + l.itens.map(i => escapar(i.nome)).join(', ') + '</span><span style="font-weight:700;color:' + (l.totalDia < 0 ? '#dc2626' : '#059669') + ';flex-shrink:0;">' + (l.totalDia < 0 ? '− ' : '+ ') + formatarMoeda(Math.abs(l.totalDia)) + '</span></div>'
                    + '<div style="font-size:13px;color:#6b7280;">Saldo após: <strong style="color:' + (l.saldoApos < 0 ? '#dc2626' : '#374151') + ';">' + formatarMoeda(l.saldoApos) + '</strong></div></div>';
            });
            if (fx.linhas.length > visiveis.length) html += '<p style="margin:10px 0 0;font-size:13px;color:#6b7280;text-align:center;">+ ' + (fx.linhas.length - visiveis.length) + ' outro(s) dia(s) com movimento.</p>';
        }
        conteudo.innerHTML = html;
    }
    function calcularEvolucaoMensal() {
        const mesesAbrev = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
        const labels = []; const receitas = []; const despesas = []; const patrimonio = [];
        for (let i = 5; i >= 0; i--) {
            const ref = new Date(anoAtual, mesAtual - i, 1);
            const m = ref.getMonth(); const a = ref.getFullYear();
            labels.push(mesesAbrev[m] + '/' + String(a).slice(2));
            let r = 0, d = 0;
            transacoes.forEach(t => {
                const dt = new Date((t.data || '') + 'T00:00:00');
                if (isNaN(dt) || dt.getMonth() !== m || dt.getFullYear() !== a) return;
                if (t.tipo === 'receita' && !t.transferencia && t.recebido !== false) r += Number(t.valor) || 0;
                else if (t.tipo === 'despesa' && !t.transferencia) d += Number(t.valor) || 0;
            });
            receitas.push(Math.round(r * 100) / 100);
            despesas.push(Math.round(d * 100) / 100);
            patrimonio.push(calcularPatrimonioMes(m, a).total);
        }
        return { labels, receitas, despesas, patrimonio };
    }
    function renderizarEvolucaoMensal() {
        const canvas = getEl('grafico-evolucao'); const vazio = getEl('empty-evolucao'); const resumo = getEl('evolucao-resumo');
        if (!canvas || !vazio || !resumo) return;
        const ev = calcularEvolucaoMensal();
        const totalReceitas = ev.receitas.reduce((s, v) => s + v, 0);
        const totalDespesas = ev.despesas.reduce((s, v) => s + v, 0);
        const saldoPeriodo = Math.round((totalReceitas - totalDespesas) * 100) / 100;
        if (totalReceitas === 0 && totalDespesas === 0) {
            resumo.textContent = '';
            canvas.style.display = 'none'; vazio.style.display = 'block';
            vazio.querySelector('p').textContent = '📈 Sem movimentações nos últimos 6 meses.';
            if (evolucaoChartInstance) { evolucaoChartInstance.destroy(); evolucaoChartInstance = null; }
            return;
        }
        if (saldoPeriodo > 0) { resumo.textContent = '💰 Você economizou ' + formatarMoeda(saldoPeriodo) + ' nos últimos 6 meses.'; resumo.style.color = '#059669'; }
        else if (saldoPeriodo < 0) { resumo.textContent = '⚠️ Você gastou ' + formatarMoeda(Math.abs(saldoPeriodo)) + ' a mais do que ganhou nos últimos 6 meses.'; resumo.style.color = '#dc2626'; }
        else { resumo.textContent = '⚖️ Receitas e despesas empatadas nos últimos 6 meses.'; resumo.style.color = '#6b7280'; }
        const patHoje = calcularPatrimonioMes(mesAtual, anoAtual);
        resumo.textContent += ' Patrimônio: ' + formatarMoeda(patHoje.total) + ' (contas ' + formatarMoeda(patHoje.saldoContas) + ' + investimentos ' + formatarMoeda(patHoje.investimentos) + ' − dívidas ' + formatarMoeda(patHoje.dividas) + ').';
        if (typeof Chart === 'undefined') {
            canvas.style.display = 'none'; vazio.style.display = 'block';
            vazio.querySelector('p').textContent = '📈 O gráfico precisa de internet para carregar.';
            return;
        }
        canvas.style.display = 'block'; vazio.style.display = 'none';
        if (evolucaoChartInstance) evolucaoChartInstance.destroy();
        const escuro = document.body.classList.contains('dark-theme');
        const corTextoGrafico = escuro ? '#b0bec5' : '#666666';
        evolucaoChartInstance = new Chart(canvas, { type: 'line', data: { labels: ev.labels, datasets: [
            { label: 'Receitas', data: ev.receitas, borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.15)', fill: true, tension: 0.35, pointRadius: 3 },
            { label: 'Despesas', data: ev.despesas, borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.08)', fill: true, tension: 0.35, pointRadius: 3 },
            { label: 'Patrimônio', data: ev.patrimonio, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.10)', fill: false, tension: 0.35, pointRadius: 3, yAxisID: 'y1' }
        ] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: corTextoGrafico } }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.dataset.label + ': ' + formatarMoeda(ctx.parsed.y) } } }, scales: { y: { ticks: { color: corTextoGrafico, callback: (v) => 'R$ ' + Number(v).toLocaleString('pt-BR') }, grid: { color: escuro ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' } }, y1: { position: 'right', ticks: { color: corTextoGrafico, callback: (v) => 'R$ ' + Number(v).toLocaleString('pt-BR') }, grid: { display: false } }, x: { ticks: { color: corTextoGrafico }, grid: { display: false } } } } });
    }

    // ---------- PAINEL (v3.76.0) ----------
    // Dashboard do mês inteiro numa só tela, sem rolar os 47 cartões da
    // Principal. Só agrega o que já existe: nenhum cálculo novo de soma ou
    // filtro aqui — receitas/despesas (calcularReceitasMes/DespesasMes),
    // gasto por dia (calcularGastoDiario), evolução de 6 meses
    // (calcularEvolucaoMensal), gastos por categoria
    // (calcularGastosPorCategoria), vencimentos (calcularProximosVencimentos)
    // e maiores despesas (despesasMesOrdenadas). Metas e orçamentos usam os
    // mesmos dados e os mesmos limites de status do resto do app. Os
    // gráficos só são (re)criados com a tela visível — canvas escondido
    // nasce com tamanho zero — e são destruídos ao sair, como os demais.
    function renderizarPainel() {
        const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        const visivel = !!(getEl('tela-painel') && getEl('tela-painel').classList.contains('ativa'));
        const escuro = document.body.classList.contains('dark-theme');
        const corTextoGrafico = escuro ? '#b0bec5' : '#666666';
        const corGrade = escuro ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';

        // Herói (layout de referência): dinheiro total, mês e a variação do
        // mês contra o anterior, com a linha verde do saldo (mesma conta da
        // sparkline da Principal — evolução acumulada dos últimos 6 meses).
        const olhoHeroi = getEl('painel-btn-olho');
        if (olhoHeroi) olhoHeroi.textContent = document.body.classList.contains('valores-ocultos') ? '🙈' : '👁️';
        const elTotal = getEl('painel-saldo-total'); if (elTotal) elTotal.textContent = formatarMoeda(calcularSaldoTotal());
        const elDelta = getEl('painel-delta-mes');
        if (elDelta) {
            const tot = calcularTotaisMes(mesAtual, anoAtual);
            const saldoMesHeroi = Math.round((tot.receitas - tot.despesas) * 100) / 100;
            const mAnt = mesAtual === 0 ? 11 : mesAtual - 1; const aAnt = mesAtual === 0 ? anoAtual - 1 : anoAtual;
            const totAnt = calcularTotaisMes(mAnt, aAnt);
            const saldoAnt = Math.round((totAnt.receitas - totAnt.despesas) * 100) / 100;
            const delta = Math.round((saldoMesHeroi - saldoAnt) * 100) / 100;
            if (tot.receitas === 0 && tot.despesas === 0 && totAnt.receitas === 0 && totAnt.despesas === 0) { elDelta.textContent = ''; }
            else if (delta > 0) { elDelta.textContent = '↗ ' + formatarMoeda(delta) + ' este mês vs. ' + meses[mAnt]; elDelta.style.color = '#4ade80'; }
            else if (delta < 0) { elDelta.textContent = '↘ ' + formatarMoeda(Math.abs(delta)) + ' este mês vs. ' + meses[mAnt]; elDelta.style.color = '#f87171'; }
            else { elDelta.textContent = '➡️ Igual ao mês anterior (' + meses[mAnt] + ')'; elDelta.style.color = '#9ca3af'; }
        }
        const canvasSaldo = getEl('grafico-painel-saldo');
        if (canvasSaldo) {
            const evSaldo = calcularEvolucaoMensal();
            const totalRecSaldo = evSaldo.receitas.reduce((s, v) => s + v, 0);
            const totalDesSaldo = evSaldo.despesas.reduce((s, v) => s + v, 0);
            if ((totalRecSaldo === 0 && totalDesSaldo === 0) || typeof Chart === 'undefined' || !visivel) {
                canvasSaldo.style.display = 'none';
                if (painelSaldoChartInstance) { painelSaldoChartInstance.destroy(); painelSaldoChartInstance = null; }
            } else {
                let acumulado = 0;
                const saldoAcumulado = evSaldo.receitas.map((r, i) => { acumulado = Math.round((acumulado + r - evSaldo.despesas[i]) * 100) / 100; return acumulado; });
                canvasSaldo.style.display = 'block';
                if (painelSaldoChartInstance) painelSaldoChartInstance.destroy();
                painelSaldoChartInstance = new Chart(canvasSaldo, { type: 'line', data: { labels: evSaldo.labels, datasets: [
                    { data: saldoAcumulado, borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.25)', fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2 }
                ] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + formatarMoeda(ctx.parsed.y) } } }, scales: { x: { display: false }, y: { display: false } }, events: ['mousemove', 'mouseout', 'click', 'touchstart', 'touchmove'] } });
            }
        }

        // Resumo do mês em números grandes (mesma soma da Principal).
        const receitas = calcularReceitasMes();
        const despesas = calcularDespesasMes();
        const saldoMes = Math.round((receitas - despesas) * 100) / 100;
        const elRec = getEl('painel-receitas'); if (elRec) elRec.textContent = formatarMoeda(receitas);
        const elDes = getEl('painel-despesas'); if (elDes) elDes.textContent = formatarMoeda(despesas);
        const elSal = getEl('painel-saldo'); if (elSal) { elSal.textContent = formatarMoeda(saldoMes); elSal.style.color = saldoMes < 0 ? '#dc2626' : 'var(--accent,#820AD1)'; }
        const frase = getEl('painel-resumo-frase');
        if (frase) {
            frase.textContent = (receitas === 0 && despesas === 0)
                ? 'Nenhum lançamento em ' + meses[mesAtual] + ' ainda — toque em “＋ Nova transação” acima para começar.'
                : (saldoMes >= 0 ? '💰 Você economizou ' + formatarMoeda(saldoMes) + ' em ' + meses[mesAtual] + '.' : '⚠️ Você gastou ' + formatarMoeda(Math.abs(saldoMes)) + ' a mais do que ganhou em ' + meses[mesAtual] + '.');
        }

        // Barras receitas x despesas dos últimos 6 meses.
        const canvasEv = getEl('grafico-painel-evolucao'); const vazioEv = getEl('empty-painel-evolucao'); const resumoEv = getEl('painel-evolucao-resumo');
        if (canvasEv && vazioEv && resumoEv) {
            const ev = calcularEvolucaoMensal();
            const totalRec = ev.receitas.reduce((s, v) => s + v, 0);
            const totalDes = ev.despesas.reduce((s, v) => s + v, 0);
            const saldoPeriodo = Math.round((totalRec - totalDes) * 100) / 100;
            resumoEv.textContent = (totalRec === 0 && totalDes === 0) ? '' : (saldoPeriodo > 0 ? '💰 Você economizou ' + formatarMoeda(saldoPeriodo) + ' nos últimos 6 meses.' : (saldoPeriodo < 0 ? '⚠️ Você gastou ' + formatarMoeda(Math.abs(saldoPeriodo)) + ' a mais do que ganhou nos últimos 6 meses.' : '⚖️ Receitas e despesas empatadas nos últimos 6 meses.'));
            resumoEv.style.color = saldoPeriodo > 0 ? '#059669' : (saldoPeriodo < 0 ? '#dc2626' : '#6b7280');
            if (totalRec === 0 && totalDes === 0) {
                canvasEv.style.display = 'none'; vazioEv.style.display = 'block';
                vazioEv.querySelector('p').textContent = '📈 Sem movimentações nos últimos 6 meses.';
                if (painelEvolucaoChartInstance) { painelEvolucaoChartInstance.destroy(); painelEvolucaoChartInstance = null; }
            } else if (typeof Chart === 'undefined') {
                canvasEv.style.display = 'none'; vazioEv.style.display = 'block';
                vazioEv.querySelector('p').textContent = '📈 O gráfico precisa de internet para carregar.';
                if (painelEvolucaoChartInstance) { painelEvolucaoChartInstance.destroy(); painelEvolucaoChartInstance = null; }
            } else if (visivel) {
                canvasEv.style.display = 'block'; vazioEv.style.display = 'none';
                if (painelEvolucaoChartInstance) painelEvolucaoChartInstance.destroy();
                painelEvolucaoChartInstance = new Chart(canvasEv, { type: 'bar', data: { labels: ev.labels, datasets: [
                    { label: 'Receitas', data: ev.receitas, backgroundColor: '#10b981' },
                    { label: 'Despesas', data: ev.despesas, backgroundColor: '#ef4444' }
                ] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: corTextoGrafico } }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.dataset.label + ': ' + formatarMoeda(ctx.parsed.y) } } }, scales: { y: { ticks: { color: corTextoGrafico, callback: (v) => 'R$ ' + Number(v).toLocaleString('pt-BR') }, grid: { color: corGrade } }, x: { ticks: { color: corTextoGrafico }, grid: { display: false } } } } });
            } else if (painelEvolucaoChartInstance) { painelEvolucaoChartInstance.destroy(); painelEvolucaoChartInstance = null; }
        }

        // Média diária no card de evolução (mesmo cálculo do card da
        // Principal — quanto pode gastar por dia no mês atual, média gasta
        // nos meses passados).
        const g = calcularGastoDiario();
        const elDia = getEl('painel-por-dia'); const elDiaRot = getEl('painel-media-rotulo');
        if (elDia && elDiaRot) {
            if (g.modo === 'passado') {
                elDia.textContent = formatarMoeda(g.despesas === 0 ? 0 : g.valor);
                elDiaRot.textContent = g.despesas === 0 ? 'Média diária (sem despesas)' : 'Média diária';
            } else if (g.projetado <= 0) {
                elDia.textContent = formatarMoeda(0);
                elDiaRot.textContent = 'Pode gastar por dia (sem folga)';
            } else {
                elDia.textContent = formatarMoeda(g.valor);
                elDiaRot.textContent = g.modo === 'atual' ? 'Pode gastar por dia (' + g.dias + ' dias restantes)' : 'Pode gastar por dia';
            }
        }

        // Rosca de gastos por categoria do mês atual + legenda clicável.
        const canvasCat = getEl('grafico-painel-categorias'); const vazioCat = getEl('empty-painel-categorias'); const listaCat = getEl('painel-categorias-lista');
        if (canvasCat && vazioCat && listaCat) {
            const gastos = calcularGastosPorCategoria();
            const itens = Object.keys(gastos).map((nome, i) => ({ nome, valor: Math.round((Number(gastos[nome]) || 0) * 100) / 100, cor: corDaCategoria(nome, i) })).sort((a, b) => b.valor - a.valor);
            const total = itens.reduce((s, x) => s + x.valor, 0);
            if (itens.length === 0 || total === 0) {
                canvasCat.style.display = 'none'; vazioCat.style.display = 'block';
                listaCat.innerHTML = '';
                if (painelCategoriasChartInstance) { painelCategoriasChartInstance.destroy(); painelCategoriasChartInstance = null; }
            } else if (typeof Chart === 'undefined') {
                canvasCat.style.display = 'none'; vazioCat.style.display = 'block';
                vazioCat.querySelector('p').textContent = '🍕 O gráfico precisa de internet para carregar — a lista abaixo já mostra tudo.';
                if (painelCategoriasChartInstance) { painelCategoriasChartInstance.destroy(); painelCategoriasChartInstance = null; }
            } else if (visivel) {
                canvasCat.style.display = 'block'; vazioCat.style.display = 'none';
                if (painelCategoriasChartInstance) painelCategoriasChartInstance.destroy();
                painelCategoriasChartInstance = new Chart(canvasCat, { type: 'doughnut', data: { labels: itens.map(x => x.nome), datasets: [{ data: itens.map(x => x.valor), backgroundColor: itens.map(x => x.cor), borderWidth: 2, borderColor: escuro ? '#1f2937' : '#ffffff' }] }, options: { responsive: true, cutout: '55%', plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + formatarMoeda(ctx.parsed) + ' (' + Math.round(ctx.parsed / total * 100) + '%)' } } } } });
            } else if (painelCategoriasChartInstance) { painelCategoriasChartInstance.destroy(); painelCategoriasChartInstance = null; }
            listaCat.innerHTML = itens.slice(0, 4).map(x => {
                const pct = total > 0 ? Math.round(x.valor / total * 100) : 0;
                return '<div data-categoria-filtro="' + escapar(x.nome) + '" style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #f3f4f6;cursor:pointer;" title="Ver transações de ' + escapar(x.nome) + '">'
                    + '<span style="color:' + x.cor + ';font-size:16px;">●</span>'
                    + '<span style="flex:1;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(x.nome) + '</span>'
                    + '<span style="font-size:13px;color:#6b7280;">' + pct + '%</span>'
                    + '<strong>' + formatarMoeda(x.valor) + '</strong></div>';
            }).join('') + (itens.length > 4 ? '<p style="margin:8px 0 0;font-size:13px;color:#6b7280;text-align:center;">e mais ' + (itens.length - 4) + ' categoria(s).</p>' : '')
            + (itens.length ? '<p style="margin:12px 0 0;font-size:13px;color:#6b7280;text-align:center;">🏆 ' + escapar(itens[0].nome) + ' é a maior fatia: ' + formatarMoeda(itens[0].valor) + ' (' + Math.round(itens[0].valor / total * 100) + '% das despesas).</p>' : '');
        }

        // Transações recentes do mês (layout de referência): as 3 últimas,
        // com valor em verde (+) ou vermelho (−); tocar abre para editar.
        const transBox = getEl('painel-transacoes-conteudo');
        if (transBox) {
            const doMes = transacoes
                .filter(t => !t.transferencia && (() => { const d = new Date((t.data || '') + 'T00:00:00'); return !isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })())
                .sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')) || String(b.id || '').localeCompare(String(a.id || '')));
            if (doMes.length === 0) {
                transBox.innerHTML = '<div class="empty-state"><p>💳 Nenhuma transação este mês.</p><p style="font-size:14px;color:#6b7280;">Toque em “＋ Nova transação” para lançar a primeira.</p></div>';
            } else {
                transBox.innerHTML = doMes.slice(0, 3).map((t, i) => {
                    const valor = Number(t.valor) || 0;
                    const ehReceita = t.tipo === 'receita';
                    const dataFmt = (() => { const d = new Date((t.data || '') + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); })();
                    const borda = i < Math.min(3, doMes.length) - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
                    return '<div data-editar-transacao="' + escapar(t.id) + '" style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + 'cursor:pointer;" title="Editar">'
                        + '<span style="font-size:22px;">' + (ehReceita ? '💰' : '🛒') + '</span>'
                        + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(t.descricao || t.categoria || (ehReceita ? 'Receita' : 'Despesa')) + '</div>'
                        + '<div style="font-size:13px;color:#6b7280;">' + escapar(t.categoria || '') + (dataFmt ? ' • ' + dataFmt : '') + '</div></div>'
                        + '<div style="font-weight:700;color:' + (ehReceita ? '#059669' : '#dc2626') + ';flex-shrink:0;">' + (ehReceita ? '+' : '−') + ' ' + formatarMoeda(valor) + '</div></div>';
                }).join('') + (doMes.length > 3 ? '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">+ ' + (doMes.length - 3) + ' outra(s) transação(ões) neste mês.</p>' : '');
            }
        }

        // Metas com barra de progresso — caixinha em destaque, depois as extras.
        const metasBox = getEl('painel-metas-conteudo');
        if (metasBox) {
            const todasMetas = [];
            if (metaEconomia && Number(metaEconomia.alvo) > 0) todasMetas.push({ nome: metaEconomia.nome || 'Caixinha', alvo: Number(metaEconomia.alvo) || 0, guardado: Math.max(0, Number(metaEconomia.guardado) || 0), principal: true });
            (Array.isArray(metasExtras) ? metasExtras : []).forEach(m => { const n = normalizarMeta(m); if (n && n.alvo > 0) todasMetas.push({ nome: n.nome, alvo: n.alvo, guardado: n.guardado, principal: false }); });
            if (todasMetas.length === 0) {
                metasBox.innerHTML = '<div class="empty-state"><p>🎯 Nenhuma meta definida.</p><p style="font-size:14px;color:#6b7280;">Defina um objetivo — uma viagem, a reserva de emergência, a caixinha — e acompanhe quanto falta.</p><button class="btn-acao destaque" data-acao-meta="criar" style="margin-top:12px;">＋ Criar minha meta</button></div>';
            } else {
                metasBox.innerHTML = todasMetas.map((m, idx) => {
                    const pct = m.alvo > 0 ? Math.min(100, Math.round(m.guardado / m.alvo * 100)) : 0;
                    const falta = Math.max(0, Math.round((m.alvo - m.guardado) * 100) / 100);
                    const alcancada = m.guardado >= m.alvo;
                    return '<div style="' + (idx > 0 ? 'margin-top:16px;padding-top:16px;border-top:1px solid #e5e7eb;' : '') + '">'
                        + '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;"><strong style="font-size:17px;">' + (m.principal ? '🎯 ' : '') + escapar(m.nome) + (m.principal ? ' <span style="font-size:12px;background:#f3e8ff;color:#6b21a8;border-radius:8px;padding:2px 6px;">Caixinha</span>' : '') + '</strong><span style="font-size:14px;color:#6b7280;">' + pct + '%</span></div>'
                        + '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:15px;"><span>' + formatarMoeda(m.guardado) + ' guardados</span><span style="color:#6b7280;">de ' + formatarMoeda(m.alvo) + '</span></div>'
                        + '<div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + pct + '%;background:' + (alcancada ? '#f59e0b' : 'var(--accent,#820AD1)') + ';"></div></div></div>'
                        + '<p style="margin:8px 0 0;font-size:14px;text-align:center;font-weight:600;">' + (alcancada ? '🎉 Meta alcançada! Parabéns!' : 'Faltam <span style="color:#dc2626;">' + formatarMoeda(falta) + '</span> para a meta') + '</p></div>';
                }).join('');
            }
        }

        // Orçamentos do mês com status — mesmos limites do card da Principal.
        const orcBox = getEl('painel-orcamentos-conteudo');
        if (orcBox) {
            const gastos = calcularGastosPorCategoria();
            const itens = categorias.filter(c => orcamentos[c.nome]).map(cat => {
                const limite = Number(orcamentos[cat.nome]) || 0;
                const gasto = Math.round((Number(gastos[cat.nome]) || 0) * 100) / 100;
                return { nome: cat.nome, cor: cat.cor || '#059669', limite, gasto, pct: limite > 0 ? (gasto / limite) * 100 : 0 };
            }).sort((a, b) => b.pct - a.pct);
            const gastoTotalMes = calcularDespesasMes();
            if (itens.length === 0 && !orcamentoTotal) {
                orcBox.innerHTML = '<div class="empty-state"><p>📝 Nenhum orçamento definido ainda.</p><button id="painel-btn-definir-orcamentos" class="btn-outline">DEFINIR ORÇAMENTOS</button></div>';
                const b = getEl('painel-btn-definir-orcamentos'); if (b) b.addEventListener('click', () => abrirModalPlanejamento());
            } else {
                let html = '';
                if (orcamentoTotal > 0) {
                    const pctTotal = (gastoTotalMes / orcamentoTotal) * 100;
                    const statusTotal = gastoTotalMes > orcamentoTotal ? '🔴 Estourado' : (pctTotal >= 80 ? '🟡 Perto do limite' : '✅ Dentro do limite');
                    html += '<div style="padding:10px 0;border-bottom:1px solid #f3f4f6;">'
                        + '<div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:700;">💰 Orçamento total do mês</span><span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(gastoTotalMes) + ' / ' + formatarMoeda(orcamentoTotal) + '</span></div>'
                        + '<div class="limite-barra-container" style="margin:8px 0 4px;"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(pctTotal, 100) + '%;background:' + (gastoTotalMes > orcamentoTotal ? '#dc2626' : (pctTotal >= 80 ? '#d97706' : '#059669')) + ';"></div></div></div>'
                        + '<div style="font-size:13px;display:flex;justify-content:space-between;gap:8px;"><span>' + Math.round(pctTotal) + '% do teto</span><span style="font-weight:700;">' + statusTotal + '</span></div></div>';
                }
                itens.forEach((item, idx) => {
                    const status = item.gasto > item.limite ? '🔴 Estourado' : (item.pct >= 80 ? '🟡 Perto do limite' : '✅ Dentro do limite');
                    const corBarra = item.gasto > item.limite ? '#dc2626' : (item.pct >= 80 ? '#d97706' : '#059669');
                    const borda = idx < itens.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
                    html += '<div data-categoria-filtro="' + escapar(item.nome) + '" style="padding:10px 0;' + borda + 'cursor:pointer;" title="Ver transações de ' + escapar(item.nome) + '">'
                        + '<div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:600;"><span style="color:' + item.cor + ';">●</span> ' + escapar(item.nome) + '</span><span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(item.gasto) + ' / ' + formatarMoeda(item.limite) + '</span></div>'
                        + '<div class="limite-barra-container" style="margin:8px 0 4px;"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(item.pct, 100) + '%;background:' + corBarra + ';"></div></div></div>'
                        + '<div style="font-size:13px;display:flex;justify-content:space-between;gap:8px;"><span>' + Math.round(item.pct) + '% do limite</span><span style="font-weight:700;">' + status + '</span></div></div>';
                });
                const estourados = itens.filter(i => i.gasto > i.limite).length;
                const perto = itens.filter(i => i.gasto <= i.limite && i.pct >= 80).length;
                let resumoOrc = '';
                if (itens.length === 0) resumoOrc = 'Gasto ' + formatarMoeda(gastoTotalMes) + ' de ' + formatarMoeda(orcamentoTotal) + ' em ' + meses[mesAtual] + '.';
                else if (estourados === 0 && perto === 0) resumoOrc = '✅ Todos os orçamentos dentro do limite.';
                else { if (estourados > 0) resumoOrc += '🔴 ' + estourados + ' de ' + itens.length + ' estourado(s). '; if (perto > 0) resumoOrc += '🟡 ' + perto + ' perto do limite (80%).'; }
                html += '<p style="margin:12px 0 0;font-size:14px;text-align:center;">' + resumoOrc + '</p>';
                orcBox.innerHTML = html;
            }
        }

        // Próximos vencimentos nos próximos 7 dias (a partir de hoje — não
        // segue a navegação de mês, como o card da Principal).
        const vencBox = getEl('painel-vencimentos-conteudo');
        if (vencBox) {
            const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
            const limite7 = new Date(hoje); limite7.setDate(limite7.getDate() + 7);
            const itens = calcularProximosVencimentos().filter(x => x.data && x.data <= limite7);
            if (itens.length === 0) {
                vencBox.innerHTML = '<div class="empty-state"><p>🎉 Nenhum vencimento nos próximos 7 dias.</p></div>';
            } else {
                vencBox.innerHTML = itens.map((item, i) => {
                    const rotulo = rotuloVencimento(item.data);
                    const borda = i < itens.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
                    const icone = item.tipo === 'cartao' ? '💳' : (item.aPagar ? '📤' : '📥');
                    return '<div data-vencimento="' + item.tipo + ':' + escapar(item.id) + '" style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + 'cursor:pointer;" title="Abrir">'
                        + '<span style="font-size:22px;">' + icone + '</span>'
                        + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(item.nome) + '</div>'
                        + '<div style="font-size:13px;font-weight:600;color:' + (rotulo.urgente ? '#dc2626' : '#6b7280') + ';">' + rotulo.texto + '</div></div>'
                        + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;">' + formatarMoeda(item.valor) + '</div>'
                        + '<div style="font-size:13px;color:#6b7280;">' + item.rotuloValor + '</div></div></div>';
                }).join('');
            }
        }

        // As 3 maiores despesas do mês.
        const maioresBox = getEl('painel-maiores-conteudo');
        if (maioresBox) {
            const despesasMes = despesasMesOrdenadas();
            if (despesasMes.length === 0) {
                maioresBox.innerHTML = '<div class="empty-state"><p>💸 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Seus maiores gastos vão aparecer aqui.</p></div>';
            } else {
                const total = despesasMes.reduce((s, t) => s + (Number(t.valor) || 0), 0);
                const top = despesasMes.slice(0, 3);
                const medalhas = ['🥇', '🥈', '🥉'];
                maioresBox.innerHTML = top.map((t, i) => {
                    const valor = Number(t.valor) || 0;
                    const pct = total > 0 ? Math.round((valor / total) * 100) : 0;
                    const dataFmt = (() => { const d = new Date((t.data || '') + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); })();
                    const borda = i < top.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
                    return '<div data-maior-gasto style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + 'cursor:pointer;" title="Ver transações do mês">'
                        + '<span style="font-size:22px;">' + medalhas[i] + '</span>'
                        + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(t.descricao || t.categoria || 'Despesa') + '</div>'
                        + '<div style="font-size:13px;color:#6b7280;">' + escapar(t.categoria || '') + (dataFmt ? ' • ' + dataFmt : '') + '</div></div>'
                        + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;color:#dc2626;">' + formatarMoeda(valor) + '</div>'
                        + '<div style="font-size:13px;color:#6b7280;">' + pct + '% do mês</div></div></div>';
                }).join('');
            }
        }
    }

    // Mini-gráfico do saldo no cartão principal, estilo Zeno: linha verde da
    // evolução do saldo nos últimos 6 meses. Sem nenhum ícone no valor.
    function renderizarSparklineSaldo() {
        const canvas = getEl('grafico-saldo-sparkline');
        if (!canvas) return;
        const ev = calcularEvolucaoMensal();
        const totalReceitas = ev.receitas.reduce((s, v) => s + v, 0);
        const totalDespesas = ev.despesas.reduce((s, v) => s + v, 0);
        if ((totalReceitas === 0 && totalDespesas === 0) || typeof Chart === 'undefined') {
            canvas.style.display = 'none';
            if (sparklineChartInstance) { sparklineChartInstance.destroy(); sparklineChartInstance = null; }
            return;
        }
        let acumulado = 0;
        const saldoAcumulado = ev.receitas.map((r, i) => { acumulado = Math.round((acumulado + r - ev.despesas[i]) * 100) / 100; return acumulado; });
        canvas.style.display = 'block';
        if (sparklineChartInstance) sparklineChartInstance.destroy();
        sparklineChartInstance = new Chart(canvas, { type: 'line', data: { labels: ev.labels, datasets: [
            { data: saldoAcumulado, borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.25)', fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2 }
        ] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.label + ': ' + formatarMoeda(ctx.parsed.y) } } }, scales: { x: { display: false }, y: { display: false } }, events: ['mousemove', 'mouseout', 'click', 'touchstart', 'touchmove'] } });
    }

    // ---------- PROJEÇÃO DA META (ritmo de economia dos últimos meses) ----------
    // Estima em quantos meses a meta será alcançada, pela economia média
    // (receitas recebidas − despesas) dos últimos 6 meses com movimentação
    // (meses vazios não entram na média). Sempre relativo a hoje, não ao mês
    // exibido no dashboard (como os vencimentos): a meta não depende da
    // navegação de mês.
    function calcularPrevisaoMeta(falta) {
        const hoje = new Date();
        const economias = [];
        for (let i = 0; i < 6; i++) {
            const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
            const m = ref.getMonth(); const a = ref.getFullYear();
            let r = 0, d = 0;
            transacoes.forEach(t => {
                const dt = new Date((t.data || '') + 'T00:00:00');
                if (isNaN(dt) || dt.getMonth() !== m || dt.getFullYear() !== a) return;
                if (t.tipo === 'receita' && !t.transferencia && t.recebido !== false) r += Number(t.valor) || 0;
                else if (t.tipo === 'despesa' && !t.transferencia) d += Number(t.valor) || 0;
            });
            if (r > 0 || d > 0) economias.push(Math.round((r - d) * 100) / 100);
        }
        if (economias.length === 0) return { tipo: 'sem-dados' };
        const media = Math.round((economias.reduce((s, v) => s + v, 0) / economias.length) * 100) / 100;
        if (!(media > 0)) return { tipo: 'sem-economia', media, meses: economias.length };
        const mesesNecessarios = Math.ceil(falta / media);
        if (mesesNecessarios > 120) return { tipo: 'longo-demais', media, meses: economias.length, mesesNecessarios };
        const alvo = new Date(hoje.getFullYear(), hoje.getMonth() + mesesNecessarios, 1);
        const mesAno = String(alvo.getMonth() + 1).padStart(2, '0') + '/' + alvo.getFullYear();
        return { tipo: 'ok', media, meses: economias.length, mesesNecessarios, mesAno };
    }
    function linhaPrevisaoMeta(falta) {
        const p = calcularPrevisaoMeta(falta);
        const estilo = 'margin:8px 0 0;font-size:14px;color:#6b7280;text-align:center;';
        if (p.tipo === 'sem-dados') return '';
        if (p.tipo === 'sem-economia') {
            const porMes = Math.ceil((falta / 6) * 100) / 100;
            return '<p style="' + estilo + '">⚠️ No ritmo atual você não está economizando — guarde ' + formatarMoeda(porMes) + '/mês para bater a meta em 6 meses.</p>';
        }
        if (p.tipo === 'longo-demais') return '<p style="' + estilo + '">📈 No seu ritmo (economia média de ' + formatarMoeda(p.media) + '/mês), levaria mais de 10 anos — tente guardar um pouco mais por mês.</p>';
        const mesesTxt = p.mesesNecessarios === 1 ? '1 mês' : p.mesesNecessarios + ' meses';
        return '<p style="' + estilo + '">📈 No seu ritmo (economia média de ' + formatarMoeda(p.media) + '/mês), você bate a meta em ~' + mesesTxt + ' — por volta de ' + p.mesAno + '.</p>';
    }

    // ---------- META DE ECONOMIA (uma meta por vez, guardada no banco local) ----------
    // ---------- METAS DE ECONOMIA (ideias 14, 17, 21, 22, 23, 24, 83) ----------
    // A meta principal continua sendo metaEconomia (tudo que já existia usa
    // ela); as extras vivem em metasExtras. Cada meta pode ter foto,
    // recompensa, trava de saque, prazo longo e histórico de aportes/saques.
    function normalizarMeta(m) {
        if (!m || typeof m !== 'object') return null;
        return {
            id: m.id || gerarId(),
            nome: String(m.nome || 'Minha meta'),
            alvo: Math.round((Number(m.alvo) || 0) * 100) / 100,
            guardado: Math.max(0, Math.round((Number(m.guardado) || 0) * 100) / 100),
            criadoEm: m.criadoEm || new Date().toISOString(),
            foto: typeof m.foto === 'string' ? m.foto : '',
            recompensa: typeof m.recompensa === 'string' ? m.recompensa : '',
            travada: m.travada === true,
            prazoLongo: m.prazoLongo === true,
            historico: Array.isArray(m.historico) ? m.historico.filter(h => h && (h.tipo === 'aporte' || h.tipo === 'saque') && Number(h.valor) > 0).map(h => ({ tipo: h.tipo, valor: Number(h.valor), data: h.data || '', motivo: typeof h.motivo === 'string' ? h.motivo : '' })).slice(-100) : []
        };
    }
    function buscarMeta(id) {
        if (id === 'principal' || id == null) return metaEconomia;
        return metasExtras.find(m => m.id === id) || null;
    }
    function registrarMovimentoMeta(meta, tipo, valor, motivo) {
        if (!meta) return;
        meta.historico = Array.isArray(meta.historico) ? meta.historico : [];
        meta.historico.push({ tipo, valor: Math.round(Number(valor) * 100) / 100, data: new Date().toISOString().slice(0, 10), motivo: motivo || '' });
        if (meta.historico.length > 100) meta.historico = meta.historico.slice(-100);
    }
    function blocoMeta(meta, id, ehPrincipal) {
        const alvo = Number(meta.alvo) || 0;
        const guardado = Math.max(0, Number(meta.guardado) || 0);
        const pct = alvo > 0 ? Math.min(100, Math.round((guardado / alvo) * 100)) : 0;
        const falta = Math.max(0, Math.round((alvo - guardado) * 100) / 100);
        const alcancada = guardado >= alvo;
        const status = alcancada
            ? '<p style="margin:12px 0 0;font-size:15px;font-weight:700;color:#059669;text-align:center;">🎉 Meta alcançada! Parabéns!</p>' + (meta.recompensa ? '<p style="margin:6px 0 0;font-size:14px;text-align:center;">🎁 Sua recompensa: <strong>' + escapar(meta.recompensa) + '</strong></p>' : '')
            : '<p style="margin:12px 0 0;font-size:15px;font-weight:600;text-align:center;">Faltam <span style="color:#dc2626;">' + formatarMoeda(falta) + '</span> para a meta</p>';
        const previsao = (ehPrincipal && !alcancada) ? linhaPrevisaoMeta(falta) : '';
        const rendimentoMes = guardado * (taxaMensalDeAnual(13.65) / 100);
        let blocoPlano = '';
        if (ehPrincipal && !alcancada) {
            let textoAporte = 'Escolha uma data para ver quanto guardar por mês.';
            if (metaDataAlvo) {
                const alvoD = new Date(metaDataAlvo + 'T00:00:00');
                const hoje = new Date();
                if (!isNaN(alvoD) && alvoD <= hoje) textoAporte = 'A data já passou — escolha uma data futura.';
                else if (!isNaN(alvoD)) {
                    const meses = Math.max(1, mesesCheiosEntre(hoje.toISOString().slice(0, 10), alvoD));
                    textoAporte = 'Guarde <strong>' + formatarMoeda(falta / meses) + ' por mês</strong> para bater a meta até ' + alvoD.toLocaleDateString('pt-BR') + ' (' + meses + (meses === 1 ? ' mês' : ' meses') + ').';
                }
            }
            blocoPlano = '<div style="margin-top:14px;padding-top:12px;border-top:1px solid #f3f4f6;">'
                + '<div style="font-size:14px;">💰 Rendimento estimado este mês: <strong>' + formatarMoeda(rendimentoMes) + '</strong> <span style="color:#6b7280;">(caixinha a 100% do CDI)</span></div>'
                + '<label style="font-size:13px;color:#6b7280;display:block;margin-top:10px;">Quero bater a meta até:<input type="date" id="meta-data-alvo" value="' + escapar(metaDataAlvo) + '" style="margin-top:4px;"></label>'
                + '<div id="meta-aporte-sugerido" style="font-size:14px;margin-top:8px;">' + textoAporte + '</div></div>';
        } else if (!ehPrincipal) {
            blocoPlano = '<div style="font-size:14px;margin-top:10px;">💰 Rendimento estimado este mês: <strong>' + formatarMoeda(rendimentoMes) + '</strong> <span style="color:#6b7280;">(100% do CDI)</span></div>';
        }
        let historicoHtml = '';
        const hist = (meta.historico || []).slice(-3).reverse();
        if (hist.length) {
            historicoHtml = '<div style="margin-top:12px;"><div style="font-size:13px;color:#6b7280;margin-bottom:4px;">Últimos movimentos</div>'
                + hist.map(h => '<div style="display:flex;justify-content:space-between;font-size:13px;padding:3px 0;"><span>' + (h.tipo === 'aporte' ? '＋ ' : '− ') + (h.data ? new Date(h.data + 'T00:00:00').toLocaleDateString('pt-BR') : '') + (h.motivo ? ' • ' + escapar(h.motivo) : '') + '</span><strong style="color:' + (h.tipo === 'aporte' ? '#059669' : '#dc2626') + ';">' + (h.tipo === 'aporte' ? '+' : '−') + ' ' + formatarMoeda(h.valor) + '</strong></div>').join('') + '</div>';
        }
        const badges = (meta.travada ? ' <span title="Saque travado">🔒</span>' : '') + (meta.prazoLongo ? ' <span style="font-size:12px;background:#dbeafe;color:#1e40af;border-radius:8px;padding:2px 6px;">Longo prazo</span>' : '');
        return '<div style="' + (ehPrincipal ? '' : 'margin-top:16px;padding-top:16px;border-top:1px solid #e5e7eb;') + '">'
            + (meta.foto ? '<img src="' + escapar(meta.foto) + '" alt="" style="width:100%;height:110px;object-fit:cover;border-radius:12px;margin-bottom:10px;" onerror="this.style.display=\'none\'">' : '')
            + '<div style="display:flex;justify-content:space-between;align-items:baseline;"><strong style="font-size:17px;">' + escapar(meta.nome || 'Minha meta') + badges + '</strong><span style="font-size:14px;color:#6b7280;">' + pct + '%</span></div>'
            + '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:15px;"><span>' + formatarMoeda(guardado) + ' guardados</span><span style="color:#6b7280;">de ' + formatarMoeda(alvo) + '</span></div>'
            + '<div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + pct + '%;background:' + (alcancada ? '#f59e0b' : 'var(--accent,#820AD1)') + ';"></div></div></div>'
            + status
            + previsao
            + blocoPlano
            + historicoHtml
            + '<div style="display:flex;gap:8px;margin-top:14px;"><button class="btn-acao destaque" data-acao-meta="adicionar" data-meta-id="' + escapar(id) + '" style="flex:2;">＋ Guardar</button><button class="btn-acao" data-acao-meta="sacar" data-meta-id="' + escapar(id) + '" style="flex:1;">Sacar</button><button class="btn-acao" data-acao-meta="editar" data-meta-id="' + escapar(id) + '" style="flex:1;">Editar</button><button class="btn-acao" data-acao-meta="excluir" data-meta-id="' + escapar(id) + '" style="flex:1;background:#fee2e2;color:#dc2626;">Excluir</button></div></div>';
    }
    function renderizarMetaEconomia() {
        const conteudo = getEl('meta-conteudo'); const linkEditar = getEl('meta-editar-link');
        if (!conteudo) return;
        if (!metaEconomia || !(Number(metaEconomia.alvo) > 0)) {
            if (linkEditar) linkEditar.style.display = 'none';
            conteudo.innerHTML = '<div class="empty-state"><p>🎯 Nenhuma meta definida.</p><p style="font-size:14px;color:#6b7280;">Defina um objetivo — uma viagem, a reserva de emergência, a caixinha — e acompanhe quanto falta.</p><button class="btn-acao destaque" data-acao-meta="criar" style="margin-top:12px;">＋ Criar minha meta</button></div>';
            return;
        }
        if (linkEditar) linkEditar.style.display = '';
        let html = blocoMeta(metaEconomia, 'principal', true);
        metasExtras.forEach(m => { html += blocoMeta(m, m.id, false); });
        html += '<button class="btn-acao" data-acao-meta="criar-extra" style="width:100%;margin-top:16px;">＋ Nova meta</button>';
        conteudo.innerHTML = html;
        const inputDataAlvo = getEl('meta-data-alvo');
        if (inputDataAlvo) inputDataAlvo.addEventListener('change', () => { metaDataAlvo = inputDataAlvo.value; renderizarMetaEconomia(); });
    }
    function abrirModalMeta(modo, metaId) {
        modoMeta = modo || 'criar';
        metaEditandoId = metaId || null;
        if (modoMeta === 'adicionar' && !buscarMeta(metaEditandoId)) return;
        const titulo = getEl('meta-modal-titulo'); const campos = getEl('meta-campos-nome-alvo');
        const labelGuardado = getEl('meta-guardado-label'); const btnSalvar = getEl('salvar-meta');
        const inputNome = getEl('meta-nome'); const inputAlvo = getEl('meta-alvo'); const inputGuardado = getEl('meta-guardado');
        if (modoMeta === 'adicionar') {
            titulo.textContent = '💰 Guardar valor';
            campos.style.display = 'none';
            labelGuardado.textContent = 'Quanto você guardou agora?';
            inputGuardado.value = '';
            btnSalvar.textContent = 'Guardar';
        } else {
            const meta = modoMeta === 'editar' ? buscarMeta(metaEditandoId) : null;
            titulo.textContent = modoMeta === 'editar' ? '✏️ Editar meta' : (metaEditandoId === 'nova-extra' ? '🎯 Nova meta' : '🎯 Nova meta de economia');
            campos.style.display = 'block';
            labelGuardado.textContent = 'Quanto você já guardou?';
            inputNome.value = meta ? (meta.nome || '') : '';
            inputAlvo.value = meta ? (Number(meta.alvo) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
            inputGuardado.value = meta ? (Number(meta.guardado) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
            getEl('meta-foto').value = meta ? (meta.foto || '') : '';
            getEl('meta-recompensa').value = meta ? (meta.recompensa || '') : '';
            getEl('meta-travada').checked = meta ? !!meta.travada : false;
            getEl('meta-prazo-longo').checked = meta ? !!meta.prazoLongo : false;
            btnSalvar.textContent = 'Salvar meta';
        }
        abrirModal(getEl('modal-meta'));
        setTimeout(() => { const foco = modoMeta === 'adicionar' ? inputGuardado : inputNome; if (foco) foco.focus(); }, 350);
    }
    function abrirModalSaqueMeta(metaId) {
        const meta = buscarMeta(metaId); if (!meta) return;
        metaSaqueId = metaId;
        getEl('saque-meta-resumo').textContent = '"' + (meta.nome || 'Meta') + '" — ' + formatarMoeda(meta.guardado) + ' guardados.' + (meta.travada ? ' Esta meta está travada.' : '');
        getEl('saque-meta-valor').value = '';
        getEl('saque-meta-motivo').value = 'Emergência';
        abrirModal(getEl('modal-saque-meta'));
    }
    function salvarSaqueMeta() {
        const meta = buscarMeta(metaSaqueId); if (!meta) { fecharModal(getEl('modal-saque-meta')); return; }
        const valor = converterMoedaParaFloat(getEl('saque-meta-valor').value);
        if (!valor || valor <= 0) { toast('Digite um valor válido para sacar.'); return; }
        if (valor > Number(meta.guardado)) { toast('Você só tem ' + formatarMoeda(meta.guardado) + ' guardado nessa meta.'); return; }
        const motivo = getEl('saque-meta-motivo').value || 'Outro';
        if (meta.travada && !confirm('Esta meta está travada para saques. Sacar ' + formatarMoeda(valor) + ' mesmo assim?')) return;
        meta.guardado = Math.round(((Number(meta.guardado) || 0) - valor) * 100) / 100;
        registrarMovimentoMeta(meta, 'saque', valor, motivo);
        salvarLocal(); fecharModal(getEl('modal-saque-meta')); metaSaqueId = null; renderizarMetaEconomia();
        toast('Saque de ' + formatarMoeda(valor) + ' registrado (' + motivo + ').');
    }

    // ---------- MAIORES GASTOS DO MÊS (top 3, segue o mês do dashboard) ----------
    // ---------- ALERTA DE GASTOS ACIMA DO NORMAL ----------
    // Compara o gasto do mês exibido em cada categoria com a média mensal
    // gasta nela nos 3 meses anteriores (só os meses em que a categoria teve
    // despesa entram na média). Vermelho quando está 30% ou mais acima,
    // verde quando está 30% ou mais abaixo. Tocar numa linha abre as
    // transações da categoria já filtradas (reusa data-categoria-filtro).
    function calcularGastosPorCategoriaMes(mes, ano) {
        const gastos = {};
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa' || t.transferencia) return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mes || d.getFullYear() !== ano) return;
            gastos[t.categoria] = (gastos[t.categoria] || 0) + (Number(t.valor) || 0);
        });
        return gastos;
    }
    function renderizarAlertaGastos() {
        const conteudo = getEl('alerta-gastos-conteudo');
        if (!conteudo) return;
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const gastosMes = calcularGastosPorCategoria();
        const nomes = Object.keys(gastosMes).filter(n => (Number(gastosMes[n]) || 0) > 0);
        if (nomes.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>💸 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Seus gastos acima do normal vão aparecer aqui.</p></div>';
            return;
        }
        const anteriores = [];
        for (let i = 1; i <= 3; i++) {
            const ref = new Date(anoAtual, mesAtual - i, 1);
            anteriores.push(calcularGastosPorCategoriaMes(ref.getMonth(), ref.getFullYear()));
        }
        let algumaComHistorico = false;
        const itens = [];
        nomes.forEach(nome => {
            const atual = Math.round((Number(gastosMes[nome]) || 0) * 100) / 100;
            const hist = anteriores.map(g => Number(g[nome]) || 0).filter(v => v > 0);
            if (hist.length === 0) return;
            algumaComHistorico = true;
            const media = Math.round((hist.reduce((s, v) => s + v, 0) / hist.length) * 100) / 100;
            if (media <= 0) return;
            const pct = Math.round(((atual - media) / media) * 100);
            if (pct >= 30 || pct <= -30) itens.push({ nome, atual, media, pct });
        });
        if (!algumaComHistorico) {
            conteudo.innerHTML = '<div class="empty-state"><p>📊 Sem histórico suficiente para comparar.</p><p style="font-size:14px;color:#6b7280;">Lance despesas em meses anteriores para comparar aqui.</p></div>';
            return;
        }
        itens.sort((a, b) => b.pct - a.pct);
        const acima = itens.filter(i => i.pct >= 30).length;
        const mostrar = itens.slice(0, 5);
        let html = '';
        mostrar.forEach((item, idx) => {
            const ehAcima = item.pct >= 30;
            const cor = ehAcima ? '#dc2626' : '#059669';
            const icone = ehAcima ? '⚠️' : '👍';
            const frase = Math.abs(item.pct) + (ehAcima ? '% acima da média' : '% abaixo da média');
            const borda = idx < mostrar.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div data-categoria-filtro="' + escapar(item.nome) + '" style="display:flex;align-items:center;gap:10px;padding:10px 0;' + borda + 'cursor:pointer;" title="Ver transações de ' + escapar(item.nome) + '">'
                + '<span style="font-size:20px;">' + icone + '</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(item.nome) + '</div>'
                + '<div style="font-size:13px;color:' + cor + ';font-weight:600;">' + frase + ' (' + formatarMoeda(item.media) + '/mês)</div></div>'
                + '<div style="font-weight:700;flex-shrink:0;color:' + cor + ';">' + formatarMoeda(item.atual) + '</div></div>';
        });
        if (itens.length > 5) html += '<p style="margin:8px 0 0;font-size:14px;color:#6b7280;text-align:center;">+ ' + (itens.length - 5) + ' outros</p>';
        const resumo = acima > 0
            ? (acima === 1 ? '1 categoria acima do normal em ' : acima + ' categorias acima do normal em ') + meses[mesAtual] + '.'
            : '✅ Nenhuma categoria acima do normal em ' + meses[mesAtual] + '.';
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + resumo + '</p>';
        conteudo.innerHTML = html;
    }

    // ---------- DESAFIO DA SEMANA (sempre relativo a HOJE, não ao mês exibido) ----------
    // Toda segunda nasce um desafio novo: a categoria com maior gasto nos
    // últimos 28 dias (só despesas), com meta de 80% da média semanal dela
    // (total ÷ 4 × 0,8), arredondada para baixo em múltiplo de R$ 5, mínimo
    // de R$ 10,00. No domingo, se o gasto da semana ficou dentro da meta, a
    // semana entra no placar (uma só vez, pela chave ISO "AAAA-WSs").
    // Nada é lançado ou alterado no banco além desse registro da semana.
    function isoLocal(d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
    function chaveSemanaISO(data) {
        const d = new Date(data.getFullYear(), data.getMonth(), data.getDate());
        const dia = (d.getDay() + 6) % 7; // segunda=0 ... domingo=6
        d.setDate(d.getDate() - dia + 3); // quinta da semana: define o ano ISO
        const anoISO = d.getFullYear();
        const jan4 = new Date(anoISO, 0, 4);
        const diaJan4 = (jan4.getDay() + 6) % 7;
        jan4.setDate(jan4.getDate() - diaJan4 + 3); // quinta da semana 1
        const semana = 1 + Math.round((d - jan4) / (7 * 24 * 60 * 60 * 1000));
        return anoISO + '-W' + String(semana).padStart(2, '0');
    }
    function calcularDesafioSemanal(hoje) {
        const hojeISO = isoLocal(hoje);
        const dow = (hoje.getDay() + 6) % 7; // 0 = segunda
        const segunda = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dow);
        const domingo = new Date(segunda.getFullYear(), segunda.getMonth(), segunda.getDate() + 6);
        const inicio28 = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 27);
        const inicio28ISO = isoLocal(inicio28);
        const segundaISO = isoLocal(segunda);
        const domingoISO = isoLocal(domingo);
        const totais = {};
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa' || !t.data) return;
            if (t.data >= inicio28ISO && t.data <= hojeISO) totais[t.categoria] = (totais[t.categoria] || 0) + (Number(t.valor) || 0);
        });
        let categoria = null, total = 0;
        Object.keys(totais).forEach(nome => { if (totais[nome] > total) { total = totais[nome]; categoria = nome; } });
        if (!categoria) return null;
        let meta = Math.floor(((total / 4) * 0.8) / 5) * 5;
        if (meta < 10) meta = 10;
        let gasto = 0;
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa' || !t.data || t.categoria !== categoria) return;
            if (t.data >= segundaISO && t.data <= hojeISO) gasto += Number(t.valor) || 0;
        });
        gasto = Math.round(gasto * 100) / 100;
        const ehDomingo = hoje.getDay() === 0;
        return { categoria, meta, gasto, segundaISO, domingoISO, chaveSemana: chaveSemanaISO(hoje), ehDomingo, cumprido: ehDomingo && gasto <= meta };
    }
    // ---------- GAMIFICAÇÃO (ideias 61+62+63+64+67+69) ----------
    // Sequência de registros, desafios de 7/30 dias, medalhas, degraus da
    // meta, pontos e nível — tudo calculado dos dados, sem cadastro extra.
    // A medalha é registrada na primeira vez que o marco aparece.
    function diasComRegistro() {
        const dias = new Set();
        transacoes.forEach(t => { if (t.data) dias.add(t.data); });
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        let atual = 0;
        const cursor = new Date(hoje);
        if (!dias.has(isoLocal(cursor))) cursor.setDate(cursor.getDate() - 1);
        while (dias.has(isoLocal(cursor))) { atual++; cursor.setDate(cursor.getDate() - 1); }
        const ordenados = Array.from(dias).sort();
        let recorde = 0, corrida = 0, anterior = null;
        ordenados.forEach(d => {
            if (anterior) { const diff = Math.round((new Date(d + 'T00:00:00') - new Date(anterior + 'T00:00:00')) / 86400000); corrida = diff === 1 ? corrida + 1 : 1; }
            else corrida = 1;
            if (corrida > recorde) recorde = corrida;
            anterior = d;
        });
        return { atual, recorde, totalDias: dias.size };
    }
    function ehDelivery(t) {
        const s = normalizarTexto((t.descricao || '') + ' ' + (t.subcategoria || '') + ' ' + (t.categoria || ''));
        return /delivery|ifood|rappi|uber ?eats|ubereats/.test(s);
    }
    function diasSemDelivery() {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        let ultimo = null;
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa' || !ehDelivery(t) || !t.data) return;
            if (!ultimo || t.data > ultimo) ultimo = t.data;
        });
        if (!ultimo) return 999;
        return Math.max(0, Math.round((hoje - new Date(ultimo + 'T00:00:00')) / 86400000));
    }
    function aportesUltimos30Dias() {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const inicio = new Date(hoje); inicio.setDate(inicio.getDate() - 29);
        const iniISO = isoLocal(inicio);
        let total = 0, qtd = 0;
        const somar = h => (h || []).forEach(m => { if (m.tipo === 'aporte' && m.data && m.data >= iniISO) { total += Number(m.valor) || 0; qtd++; } });
        somar(metaEconomia && metaEconomia.historico);
        metasExtras.forEach(m => somar(m.historico));
        return { total: Math.round(total * 100) / 100, qtd };
    }
    function progressoMeta() {
        if (!metaEconomia || !(Number(metaEconomia.alvo) > 0)) return 0;
        return Math.min(100, Math.round((Number(metaEconomia.guardado) || 0) / Number(metaEconomia.alvo) * 100));
    }
    const MEDALHAS = [
        { id: 'primeiro-registro', icone: '📝', nome: 'Primeiro registro', desc: 'Fez o primeiro lançamento', teste: () => transacoes.length > 0 },
        { id: 'registro-7d', icone: '🔥', nome: '7 dias registrando', desc: 'Registrou gastos 7 dias seguidos', teste: () => diasComRegistro().atual >= 7 },
        { id: 'registro-30d', icone: '📅', nome: '30 dias registrando', desc: 'Registrou gastos 30 dias seguidos', teste: () => diasComRegistro().atual >= 30 },
        { id: 'sem-gastar-7d', icone: '🚫', nome: '7 dias sem gastar', desc: 'Passou 7 dias sem nenhuma despesa', teste: () => { const h = new Date(); h.setHours(0, 0, 0, 0); return calcularSequenciaSemGastar(h).atual >= 7; } },
        { id: 'caixinha-500', icone: '🪙', nome: 'R$ 500 guardados', desc: 'Guardou R$ 500 na meta', teste: () => (Number(metaEconomia.guardado) || 0) >= 500 },
        { id: 'caixinha-1000', icone: '💰', nome: 'R$ 1.000 guardados', desc: 'Guardou R$ 1.000 na meta', teste: () => (Number(metaEconomia.guardado) || 0) >= 1000 },
        { id: 'meta-25', icone: '🎯', nome: 'Meta 25%', desc: 'Chegou a 25% da meta', teste: () => progressoMeta() >= 25 },
        { id: 'meta-50', icone: '🎯', nome: 'Meta 50%', desc: 'Chegou à metade da meta', teste: () => progressoMeta() >= 50 },
        { id: 'meta-75', icone: '🎯', nome: 'Meta 75%', desc: 'Chegou a 75% da meta', teste: () => progressoMeta() >= 75 },
        { id: 'meta-100', icone: '🏆', nome: 'Meta batida!', desc: 'Alcançou 100% da meta', teste: () => progressoMeta() >= 100 },
        { id: 'desafio-7d-delivery', icone: '🍔', nome: '7 dias sem delivery', desc: 'Passou 7 dias sem pedir delivery', teste: () => diasSemDelivery() >= 7 },
        { id: 'desafio-30d-10dia', icone: '💪', nome: 'R$ 10 por dia', desc: 'Guardou R$ 300 em 30 dias', teste: () => aportesUltimos30Dias().total >= 300 }
    ];
    function verificarConquistas() {
        const novas = [];
        MEDALHAS.forEach(m => {
            if (conquistas.some(c => c.id === m.id)) return;
            let ok = false;
            try { ok = !!m.teste(); } catch (e) { ok = false; }
            if (ok) { conquistas.push({ id: m.id, data: new Date().toISOString().slice(0, 10) }); novas.push(m); }
        });
        if (novas.length > 0) { salvarLocal(); toast('🏅 Nova medalha: ' + novas[0].nome + (novas.length > 1 ? ' (+' + (novas.length - 1) + ')' : '') + '!'); }
        return novas;
    }
    const NIVEIS = [
        { min: 0, nome: 'Iniciante' },
        { min: 100, nome: 'Organizado' },
        { min: 300, nome: 'Poupador' },
        { min: 600, nome: 'Investidor' },
        { min: 1000, nome: 'Mestre do dinheiro' }
    ];
    function calcularPontos() {
        const reg = diasComRegistro();
        let qtdAportes = 0;
        const contar = h => (h || []).forEach(m => { if (m.tipo === 'aporte') qtdAportes++; });
        contar(metaEconomia && metaEconomia.historico);
        metasExtras.forEach(m => contar(m.historico));
        let marcos = 0;
        ['meta-25', 'meta-50', 'meta-75', 'meta-100'].forEach(id => { if (conquistas.some(c => c.id === id)) marcos++; });
        let desafios = 0;
        ['desafio-7d-delivery', 'desafio-30d-10dia'].forEach(id => { if (conquistas.some(c => c.id === id)) desafios++; });
        let mesesNoOrcamento = 0;
        const hoje = new Date();
        for (let i = 0; i < 6; i++) {
            const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
            const gastos = calcularGastosPorCategoriaMes(ref.getMonth(), ref.getFullYear());
            const cats = Object.keys(orcamentos).filter(n => Number(orcamentos[n]) > 0);
            if (cats.length === 0) continue;
            if (cats.every(n => (Number(gastos[n]) || 0) <= Number(orcamentos[n]))) mesesNoOrcamento++;
        }
        const detalhe = { registros: reg.totalDias * 5, aportes: qtdAportes * 10, marcos: marcos * 50, desafios: desafios * 100, orcamento: mesesNoOrcamento * 20, quiz: (Number(preferencias.quizCertas) || 0) * 5 };
        const total = detalhe.registros + detalhe.aportes + detalhe.marcos + detalhe.desafios + detalhe.orcamento + detalhe.quiz;
        let nivelIdx = 0;
        NIVEIS.forEach((n, i) => { if (total >= n.min) nivelIdx = i; });
        const atual = NIVEIS[nivelIdx];
        const proximo = NIVEIS[nivelIdx + 1] || null;
        const paraProximo = proximo ? Math.max(0, proximo.min - total) : 0;
        const pct = proximo ? Math.min(100, Math.round((total - atual.min) / (proximo.min - atual.min) * 100)) : 100;
        return { total, nivelIdx, nivel: atual.nome, proximo: proximo ? proximo.nome : null, paraProximo, pct, detalhe, mesesNoOrcamento };
    }
    function renderizarGamificacao() {
        const conteudo = getEl('gamificacao-conteudo'); if (!conteudo) return;
        const novas = verificarConquistas();
        const reg = diasComRegistro();
        const semGastar = (() => { const h = new Date(); h.setHours(0, 0, 0, 0); return calcularSequenciaSemGastar(h); })();
        const dDelivery = diasSemDelivery();
        const ap30 = aportesUltimos30Dias();
        const pts = calcularPontos();
        let degraus = '';
        if (metaEconomia && Number(metaEconomia.alvo) > 0) {
            const alvo = Number(metaEconomia.alvo);
            const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
            const degrauValor = alvo / 10;
            const degrauAtual = guardado >= alvo ? 10 : Math.floor(guardado / degrauValor) + 1;
            const faltaProx = guardado >= alvo ? 0 : Math.round((degrauAtual * degrauValor - guardado) * 100) / 100;
            let blocos = '';
            for (let i = 1; i <= 10; i++) {
                const cheio = guardado >= i * degrauValor;
                const atual = !cheio && i === degrauAtual;
                blocos += '<span title="Degrau ' + i + ' — ' + formatarMoeda(i * degrauValor) + '" style="flex:1;height:16px;border-radius:4px;background:' + (cheio ? '#059669' : (atual ? '#fbbf24' : '#e5e7eb')) + ';"></span>';
            }
            degraus = '<div style="margin:12px 0 4px;"><div style="font-size:14px;font-weight:700;margin-bottom:6px;">🪜 Degraus da meta "' + escapar(metaEconomia.nome || 'Minha meta') + '" — degrau ' + degrauAtual + ' de 10</div><div style="display:flex;gap:3px;">' + blocos + '</div><div style="font-size:13px;color:#6b7280;margin-top:4px;">' + (guardado >= alvo ? '🎉 Meta batida!' : 'Faltam ' + formatarMoeda(faltaProx) + ' para o próximo degrau (' + formatarMoeda(degrauAtual * degrauValor) + ').') + '</div></div>';
        }
        const desafioDelivery = dDelivery >= 7
            ? '✅ 7 dias sem delivery — desafio cumprido!'
            : '🍔 ' + dDelivery + ' dia(s) sem delivery — faltam ' + (7 - dDelivery) + ' para o desafio de 7 dias.';
        const desafioAporte = ap30.total >= 300
            ? '✅ R$ 10 por dia — guardou ' + formatarMoeda(ap30.total) + ' nos últimos 30 dias!'
            : '💰 Guardou ' + formatarMoeda(ap30.total) + ' nos últimos 30 dias — faltam ' + formatarMoeda(300 - ap30.total) + ' para o desafio (R$ 10/dia).';
        const medalhasHtml = MEDALHAS.map(m => {
            const tem = conquistas.find(c => c.id === m.id);
            return '<div title="' + escapar(m.desc + (tem ? ' — conquistada em ' + new Date(tem.data + 'T00:00:00').toLocaleDateString('pt-BR') : ' — ainda não conquistada')) + '" style="text-align:center;padding:8px 2px;border:1px solid #f3f4f6;border-radius:10px;' + (tem ? '' : 'opacity:0.45;filter:grayscale(1);') + '"><div style="font-size:26px;">' + m.icone + '</div><div style="font-size:11px;font-weight:700;margin-top:2px;">' + escapar(m.nome) + '</div></div>';
        }).join('');
        conteudo.innerHTML = ''
            + '<div style="text-align:center;padding:6px 0 2px;"><div style="font-size:22px;font-weight:800;">🏆 Nível ' + (pts.nivelIdx + 1) + ' — ' + escapar(pts.nivel) + '</div><div style="font-size:14px;color:#6b7280;">' + pts.total + ' pontos' + (pts.proximo ? ' • faltam ' + pts.paraProximo + ' para ' + escapar(pts.proximo) : ' • nível máximo!') + '</div>'
            + '<div class="limite-barra-container" style="margin:8px 0 2px;"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + pts.pct + '%;"></div></div></div></div>'
            + '<p style="font-size:13px;color:#6b7280;text-align:center;margin:6px 0 0;">' + pts.detalhe.registros + ' por registros • ' + pts.detalhe.aportes + ' por aportes • ' + pts.detalhe.marcos + ' por marcos da meta • ' + pts.detalhe.desafios + ' por desafios • ' + pts.detalhe.orcamento + ' por meses no orçamento • ' + pts.detalhe.quiz + ' por quiz</p>'
            + '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">'
            + '<div style="flex:1;min-width:140px;background:#fff7ed;border-radius:10px;padding:10px;text-align:center;"><div style="font-size:22px;">🔥</div><div style="font-weight:800;">' + reg.atual + ' dia(s)</div><div style="font-size:12px;color:#6b7280;">seguidos registrando (recorde: ' + reg.recorde + ')</div></div>'
            + '<div style="flex:1;min-width:140px;background:#f0fdf4;border-radius:10px;padding:10px;text-align:center;"><div style="font-size:22px;">🚫</div><div style="font-weight:800;">' + semGastar.atual + ' dia(s)</div><div style="font-size:12px;color:#6b7280;">seguidos sem gastar (recorde: ' + semGastar.recorde + ')</div></div></div>'
            + '<p style="font-size:14px;margin:12px 0 4px;">' + desafioDelivery + '</p>'
            + '<p style="font-size:14px;margin:0;">' + desafioAporte + '</p>'
            + degraus
            + (novas.length > 0 ? '<p style="font-size:14px;font-weight:700;color:#059669;margin:12px 0 0;">🎉 ' + escapar(novas.map(n => n.nome).join(', ')) + ' — medalha(s) nova(s)!</p>' : '')
            + '<div style="font-size:14px;font-weight:700;margin:14px 0 8px;">🏅 Medalhas (' + conquistas.length + '/' + MEDALHAS.length + ')</div>'
            + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">' + medalhasHtml + '</div>';
    }
    // ---------- QUIZ E DICA DO DIA (ideias 65+66) ----------
    // Uma dica prática por dia (gira com a data) e um quiz curto de
    // educação financeira — cada acerto vale 5 pontos na gamificação.
    const DICAS_DINHEIRO = [
        'Revise suas assinaturas todo mês: cancele o que você não usa.',
        'Compare preços antes de comprar — 5 minutos podem economizar muito.',
        'Espere 24h antes de uma compra por impulso.',
        'Guarde primeiro, gaste depois: separe o valor assim que receber.',
        'Anote cada gasto, até o cafezinho — os pequenos somam no fim do mês.',
        'Use a regra 50-30-20 como bússola do mês.',
        'Evite pagar só o mínimo da fatura: o rotativo é o juro mais caro que existe.',
        'Tenha uma reserva para imprevistos — comece com R$ 100.',
        'Negocie dívidas antes que os juros cresçam.',
        'Cozinhe em casa alguns dias: delivery todo dia pesa no mês.',
        'Defina um valor fixo de lazer por semana e não passe dele.',
        'Venda o que não usa: vira dinheiro parado em coisa útil.',
        'Antes de parcelar, pergunte: cabe no mês que vem também?',
        'Confira o extrato toda semana — erro de cobrança aparece.',
        'Prefira pagar à vista quando tiver desconto.',
        'Guarde o troco: R$ 5 por dia viram R$ 150 no mês.',
        'Liste os gastos fixos do mês e veja o que dá para cortar.',
        'Um dia sem gastar por semana já muda o mês.',
        'Compare o preço por quilo ou litro, não só o preço da embalagem.',
        'Comemore cada degrau da meta — motivação também é economia.'
    ];
    const QUIZ_PERGUNTAS = [
        { p: 'O que é o CDI?', ops: ['A taxa de referência dos investimentos de renda fixa', 'Um tipo de conta corrente', 'Um imposto sobre compras'], certa: 0, exp: 'O CDI é a taxa que os bancos usam entre si — e a base do rendimento de CDBs e da caixinha do Nubank.' },
        { p: 'Quanto rende a poupança por mês, aproximadamente?', ops: ['0,5% ao mês', '5% ao mês', '1% ao dia'], certa: 0, exp: 'A poupança rende cerca de 0,5% ao mês (quando a Selic está acima de 8,5% ao ano) — menos que o CDI.' },
        { p: 'O que é juro composto?', ops: ['Juros só sobre o valor inicial', 'Juros sobre juros — o rendimento rende também', 'A taxa de abertura de conta'], certa: 1, exp: 'No juro composto, o rendimento de um mês passa a render no mês seguinte. É assim que o dinheiro cresce com o tempo.' },
        { p: 'Pagar só o mínimo da fatura do cartão é...', ops: ['O melhor jeito de usar o cartão', 'Um jeito de cair no rotativo, o juro mais caro', 'Sem custo nenhum'], certa: 1, exp: 'O restante da fatura entra no crédito rotativo, com juros que passam de 400% ao ano. Pague o total quando puder.' },
        { p: 'O que é uma reserva de emergência?', ops: ['Dinheiro guardado para imprevistos', 'O limite do cartão de crédito', 'Dinheiro separado para festas'], certa: 0, exp: 'É o dinheiro para o imprevisto — um conserto, um mês sem renda. O ideal é ter de 3 a 6 meses de gastos guardados.' },
        { p: 'Na regra 50-30-20, os 50% são para...', ops: ['Desejos e lazer', 'Necessidades: moradia, contas, comida', 'Investimentos'], certa: 1, exp: '50% para necessidades, 30% para desejos e 20% para economia e investimentos.' },
        { p: 'O que é o IPCA?', ops: ['O índice oficial da inflação no Brasil', 'A taxa de juros do cartão', 'Um tipo de imposto de renda'], certa: 0, exp: 'O IPCA mede a inflação — quanto os preços sobem. Se o seu dinheiro rende menos que o IPCA, ele perde valor.' },
        { p: 'O Tesouro Selic rende...', ops: ['Acompanhando a taxa Selic', 'Um valor fixo para sempre', 'Só em dólar'], certa: 0, exp: 'O Tesouro Selic acompanha a taxa básica de juros — é um dos investimentos mais seguros do país.' },
        { p: 'O que fazer primeiro ao receber o salário?', ops: ['Gastar com lazer', 'Separar uma parte para guardar', 'Pedir aumento do limite do cartão'], certa: 1, exp: 'Quem guarda primeiro não depende do que sobra no fim do mês — e no fim do mês quase nunca sobra.' },
        { p: 'Uma dívida no cartão com juros altos: o melhor é...', ops: ['Ignorar e esperar passar', 'Negociar e quitar o quanto antes', 'Fazer outra dívida para pagar esta'], certa: 1, exp: 'Juro de cartão cresce rápido: negociar e quitar primeiro a dívida mais cara economiza muito dinheiro.' }
    ];
    let dicaOffset = 0;
    let quizIndice = -1;
    let quizRespondida = false;
    let quizAcertou = false;
    let quizEscolha = -1;
    function diaDoAno() { const agora = new Date(); const inicioAno = new Date(agora.getFullYear(), 0, 0); return Math.floor((agora - inicioAno) / 86400000); }
    function dicaDoDia() { return DICAS_DINHEIRO[(diaDoAno() + dicaOffset) % DICAS_DINHEIRO.length]; }
    function renderizarAprendizado() {
        const conteudo = getEl('aprendizado-conteudo'); if (!conteudo) return;
        if (quizIndice < 0) quizIndice = diaDoAno() % QUIZ_PERGUNTAS.length;
        const q = QUIZ_PERGUNTAS[quizIndice];
        const certas = Number(preferencias.quizCertas) || 0;
        const respondidas = Number(preferencias.quizRespondidas) || 0;
        let html = '<div style="background:#f0fdf4;border-radius:10px;padding:12px;margin-bottom:12px;"><div style="font-size:14px;font-weight:700;margin-bottom:4px;">💡 Dica do dia</div><div style="font-size:15px;">' + escapar(dicaDoDia()) + '</div><button data-outra-dica style="width:auto;margin:8px 0 0;padding:6px 12px;font-size:13px;background:#059669;">↻ Outra dica</button></div>';
        html += '<div style="font-size:14px;font-weight:700;margin-bottom:6px;">🧠 Quiz rápido — vale 5 pontos por acerto</div>';
        html += '<p style="font-size:15px;margin:0 0 10px;">' + escapar(q.p) + '</p>';
        q.ops.forEach((op, i) => {
            let estilo = 'width:100%;text-align:left;margin:0 0 8px;padding:10px 12px;font-size:14px;background:#f3f4f6;color:#374151;';
            if (quizRespondida) {
                if (i === q.certa) estilo = 'width:100%;text-align:left;margin:0 0 8px;padding:10px 12px;font-size:14px;background:#d1fae5;color:#065f46;font-weight:700;';
                else if (i === quizEscolha) estilo = 'width:100%;text-align:left;margin:0 0 8px;padding:10px 12px;font-size:14px;background:#fee2e2;color:#991b1b;';
            }
            html += '<button data-quiz-opcao="' + i + '" style="' + estilo + '">' + escapar(op) + '</button>';
        });
        if (quizRespondida) {
            html += '<p style="font-size:14px;margin:4px 0;">' + (quizAcertou ? '✅ Acertou! ' : '❌ Não foi dessa vez. ') + escapar(q.exp) + '</p>'
                + '<button data-quiz-proxima style="width:auto;padding:8px 14px;font-size:13px;background:#059669;">Próxima pergunta →</button>';
        }
        html += '<p style="font-size:13px;color:#6b7280;margin:10px 0 0;">Você acertou ' + certas + ' de ' + respondidas + ' perguntas.</p>';
        conteudo.innerHTML = html;
    }
    function responderQuiz(i) {
        if (quizRespondida) return;
        const q = QUIZ_PERGUNTAS[quizIndice];
        quizEscolha = i;
        quizRespondida = true;
        quizAcertou = i === q.certa;
        preferencias.quizRespondidas = (Number(preferencias.quizRespondidas) || 0) + 1;
        if (quizAcertou) preferencias.quizCertas = (Number(preferencias.quizCertas) || 0) + 1;
        salvarLocal();
        renderizarAprendizado();
        renderizarGamificacao();
    }
    // ---------- CONTAS DIVIDIDAS E ACERTO POR PIX (ideias 70+71) ----------
    // Um gasto dividido em partes iguais entre os participantes. O saldo
    // mostra quem deve a quem (só o que envolve você) e o acerto gera o
    // valor exato + a chave Pix salva da pessoa para copiar.
    let acertoAberto = '';
    function calcularPartes(split) {
        const n = split.participantes.length;
        const totalCentavos = Math.round(Number(split.valor) * 100);
        const base = Math.floor(totalCentavos / n);
        const resto = totalCentavos - base * n;
        return split.participantes.map((nome, i) => ({ nome, valor: (base + (i === 0 ? resto : 0)) / 100 }));
    }
    function saldosDivididos() {
        const saldos = {};
        const detalhes = [];
        contasDivididas.forEach(split => {
            const partes = calcularPartes(split);
            partes.forEach(p => {
                if (p.nome === split.pagador) return;
                if ((split.quitados || []).includes(p.nome)) return;
                if (split.pagador === 'Eu') {
                    saldos[p.nome] = Math.round(((saldos[p.nome] || 0) + p.valor) * 100) / 100;
                    detalhes.push({ split, pessoa: p.nome, valor: p.valor, sentido: 'me-deve' });
                } else if (p.nome === 'Eu') {
                    saldos[split.pagador] = Math.round(((saldos[split.pagador] || 0) - p.valor) * 100) / 100;
                    detalhes.push({ split, pessoa: split.pagador, valor: p.valor, sentido: 'devo' });
                }
            });
        });
        return { saldos, detalhes };
    }
    function renderizarContasDivididas() {
        const conteudo = getEl('divididas-conteudo'); if (!conteudo) return;
        const { saldos, detalhes } = saldosDivididos();
        const pessoas = Object.keys(saldos).filter(n => Math.abs(saldos[n]) >= 0.01);
        let html = '';
        if (pessoas.length > 0) {
            html += '<div style="background:#f0fdf4;border-radius:10px;padding:12px;margin-bottom:12px;">'
                + pessoas.map(n => '<div style="font-size:15px;margin:2px 0;">' + (saldos[n] > 0 ? '💰 <strong>' + escapar(n) + '</strong> te deve <strong>' + formatarMoeda(saldos[n]) + '</strong>' : '💸 Você deve <strong>' + formatarMoeda(-saldos[n]) + '</strong> a <strong>' + escapar(n) + '</strong>') + '</div>').join('')
                + '</div>';
        }
        const contasNormais = contas.filter(c => c.tipo === 'normal');
        html += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">'
            + '<input id="div-descricao" type="text" placeholder="O que foi? Ex.: Churrasco" style="grid-column:1/3;">'
            + '<input id="div-valor" type="number" min="0.01" step="0.01" placeholder="Valor total (R$)">'
            + '<input id="div-data" type="date" value="' + isoLocal(new Date()) + '">'
            + '<input id="div-pagador" type="text" placeholder="Quem pagou? (Eu)" value="Eu">'
            + '<select id="div-conta">' + contasNormais.map(c => '<option value="' + c.id + '">' + escapar(c.nome) + '</option>').join('') + '</select>'
            + '<input id="div-participantes" type="text" placeholder="Participantes, separados por vírgula: Eu, Maria, João" style="grid-column:1/3;">'
            + '</div>'
            + '<button data-dividir-adicionar style="width:100%;background:#059669;">➕ Dividir este gasto</button>';
        if (contasDivididas.length > 0) {
            html += '<div style="margin-top:14px;">' + contasDivididas.slice().sort((a, b) => b.data.localeCompare(a.data)).map(split => {
                const partes = calcularPartes(split);
                const linhas = partes.map(p => {
                    const quitado = (split.quitados || []).includes(p.nome);
                    // Quem acerta com quem: se eu paguei, cada um acerta comigo;
                    // se outro pagou, a minha parte acerta com quem pagou.
                    let alvo = null;
                    if (p.nome !== split.pagador && !quitado) {
                        if (split.pagador === 'Eu') alvo = { pessoa: p.nome, sentido: 'me-deve' };
                        else if (p.nome === 'Eu') alvo = { pessoa: split.pagador, sentido: 'devo' };
                    }
                    let acao = '';
                    if (alvo) {
                        const det = { pessoa: alvo.pessoa, sentido: alvo.sentido, valor: p.valor };
                        const aberto = acertoAberto === split.id + '|' + alvo.pessoa;
                        acao = ' <button data-acerto-pessoa="' + split.id + '|' + escapar(alvo.pessoa) + '" style="width:auto;padding:2px 8px;font-size:12px;background:#059669;">Acertar no Pix</button>';
                        if (aberto) {
                            const chaves = (preferencias.chavesPix || {});
                            acao += '<div style="background:#f9fafb;border-radius:8px;padding:8px;margin-top:6px;font-size:13px;">'
                                + '<div style="margin-bottom:6px;">' + (det.sentido === 'me-deve' ? '<strong>' + escapar(det.pessoa) + '</strong> te deve <strong>' + formatarMoeda(det.valor) + '</strong>' : 'Você deve <strong>' + formatarMoeda(det.valor) + '</strong> a <strong>' + escapar(det.pessoa) + '</strong>') + '</div>'
                                + '<div style="display:flex;gap:6px;margin-bottom:6px;"><input data-chave-pix-input="' + escapar(det.pessoa) + '" type="text" placeholder="Chave Pix de ' + escapar(det.pessoa) + ' (CPF, e-mail, telefone...)" value="' + escapar(chaves[det.pessoa] || '') + '" style="flex:1;"><button data-salvar-chave="' + escapar(det.pessoa) + '" style="width:auto;padding:6px 10px;font-size:12px;">Salvar chave</button></div>'
                                + '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button data-copiar-valor="' + det.valor + '" style="width:auto;padding:6px 10px;font-size:12px;">📋 Copiar valor</button><button data-copiar-chave="' + escapar(det.pessoa) + '" style="width:auto;padding:6px 10px;font-size:12px;">📋 Copiar chave Pix</button><button data-quitar-pessoa="' + split.id + '|' + escapar(det.pessoa) + '" style="width:auto;padding:6px 10px;font-size:12px;background:#059669;">✅ Marcar como pago</button></div>'
                                + '</div>';
                        }
                    }
                    return '<div style="font-size:13px;margin:2px 0;">' + escapar(p.nome) + ': ' + formatarMoeda(p.valor) + (p.nome === split.pagador ? ' (pagou)' : quitado ? ' — ✅ quitado' : ' — pendente') + acao + '</div>';
                }).join('');
                return '<div style="border-top:1px solid #f3f4f6;padding:10px 0;"><div style="display:flex;justify-content:space-between;align-items:center;"><strong>' + escapar(split.descricao) + '</strong><span style="font-size:13px;color:#6b7280;">' + new Date(split.data + 'T00:00:00').toLocaleDateString('pt-BR') + ' • ' + formatarMoeda(Number(split.valor)) + '</span></div>'
                    + '<div style="font-size:13px;color:#6b7280;">Pagou: ' + escapar(split.pagador) + '</div>' + linhas
                    + '<button data-excluir-divisao="' + split.id + '" style="width:auto;padding:2px 8px;font-size:12px;background:transparent;color:#dc2626;margin-top:4px;">🗑️ Excluir divisão</button></div>';
            }).join('') + '</div>';
        }
        conteudo.innerHTML = html;
    }
    function quitarDivisao(splitId, pessoa) {
        const split = contasDivididas.find(s => s.id === splitId); if (!split) return;
        const parte = calcularPartes(split).find(p => p.nome === pessoa); if (!parte) return;
        const det = saldosDivididos().detalhes.find(d => d.split.id === splitId && d.pessoa === pessoa); if (!det) return;
        const contaId = split.contaId && contas.some(c => c.id === split.contaId) ? split.contaId : (contas.find(c => c.tipo === 'normal') || {}).id;
        transacoes.push({
            id: gerarId(), tipo: det.sentido === 'me-deve' ? 'receita' : 'despesa', valor: parte.valor,
            categoria: 'Outros', descricao: 'Acerto Pix — ' + split.descricao + ' (' + pessoa + ')',
            data: isoLocal(new Date()), contaId, recebido: true
        });
        if (!Array.isArray(split.quitados)) split.quitados = [];
        // Quem fica quitado é quem devia: no caso "me devem", a pessoa; no
        // caso "eu devo", a minha parte (o credor é quem recebe).
        split.quitados.push(det.sentido === 'me-deve' ? pessoa : 'Eu');
        acertoAberto = '';
        salvarLocal();
        atualizarTudo();
        toast('Acerto registrado: ' + formatarMoeda(parte.valor) + (det.sentido === 'me-deve' ? ' recebido de ' : ' pago a ') + pessoa + '.');
    }
    // ---------- CASA X PESSOAL E MODO CASAL (ideias 72+76) ----------
    // Cada lançamento tem um escopo: 'pessoal' (só meu), 'casa' (gasto
    // comum da casa) ou 'privado' (pessoal que não se detalha no resumo
    // da casa — aparece só o total). Lançamentos antigos são 'pessoal'.
    const ESCOPOS = { pessoal: '👤 Pessoal', casa: '🏠 Da casa', privado: '🔒 Privado' };
    function escopoDe(t) { return ['pessoal', 'casa', 'privado'].includes(t.escopo) ? t.escopo : 'pessoal'; }
    function renderizarCasaPessoal() {
        const conteudo = getEl('casa-pessoal-conteudo'); if (!conteudo) return;
        const doMes = transacoes.filter(t => t.tipo === 'despesa' && !t.transferencia && (() => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })());
        const tot = { casa: 0, pessoal: 0, privado: 0 };
        const qtd = { casa: 0, pessoal: 0, privado: 0 };
        doMes.forEach(t => { const e = escopoDe(t); tot[e] += Number(t.valor) || 0; qtd[e]++; });
        const total = tot.casa + tot.pessoal + tot.privado;
        const pct = v => total > 0 ? Math.round(v / total * 100) : 0;
        const barra = total > 0
            ? '<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin:10px 0;">'
                + '<div title="Da casa" style="width:' + pct(tot.casa) + '%;background:#059669;"></div>'
                + '<div title="Pessoal" style="width:' + pct(tot.pessoal) + '%;background:#2563eb;"></div>'
                + '<div title="Privado" style="width:' + pct(tot.privado) + '%;background:#9ca3af;"></div></div>'
            : '';
        conteudo.innerHTML = ''
            + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
            + '<div style="flex:1;min-width:120px;background:#f0fdf4;border-radius:10px;padding:10px;text-align:center;"><div style="font-size:20px;">🏠</div><div style="font-weight:800;">' + formatarMoeda(tot.casa) + '</div><div style="font-size:12px;color:#6b7280;">Da casa • ' + qtd.casa + ' lançamento(s)</div></div>'
            + '<div style="flex:1;min-width:120px;background:#eff6ff;border-radius:10px;padding:10px;text-align:center;"><div style="font-size:20px;">👤</div><div style="font-weight:800;">' + formatarMoeda(tot.pessoal) + '</div><div style="font-size:12px;color:#6b7280;">Pessoal • ' + qtd.pessoal + ' lançamento(s)</div></div>'
            + '<div style="flex:1;min-width:120px;background:#f9fafb;border-radius:10px;padding:10px;text-align:center;"><div style="font-size:20px;">🔒</div><div style="font-weight:800;">' + formatarMoeda(tot.privado) + '</div><div style="font-size:12px;color:#6b7280;">Privado • ' + qtd.privado + ' lançamento(s)</div></div></div>'
            + barra
            + '<p style="font-size:13px;color:#6b7280;margin:6px 0 0;">Gastos do mês: ' + formatarMoeda(total) + ' (' + pct(tot.casa) + '% casa • ' + pct(tot.pessoal) + '% pessoal • ' + pct(tot.privado) + '% privado). O privado aparece só no total, sem detalhar cada gasto — marque o escopo no formulário ao lançar.</p>';
    }
    // ---------- FAMÍLIA E GRUPOS (ideias 73+74+75) ----------
    // Mesada dos filhos (carteirinha com meta própria), lista de compras
    // do mercado (compartilha por WhatsApp e vira lançamento) e vaquinha
    // em grupo com meta comum. Tudo local, sem conta de ninguém.
    function saldoMesada(m) {
        let saldo = 0, guardado = 0;
        (m.historico || []).forEach(h => {
            if (h.tipo === 'mesada') saldo += Number(h.valor) || 0;
            else if (h.tipo === 'gasto') saldo -= Number(h.valor) || 0;
            else if (h.tipo === 'aporte') { saldo -= Number(h.valor) || 0; guardado += Number(h.valor) || 0; }
        });
        return { saldo: Math.round(saldo * 100) / 100, guardado: Math.round(guardado * 100) / 100 };
    }
    function textoListaCompras() {
        if (listaCompras.length === 0) return '🛒 Lista de compras: (vazia)';
        const linhas = listaCompras.map(i => (i.comprado ? '☑ ' : '☐ ') + i.nome + (Number(i.qtd) > 1 ? ' (' + i.qtd + 'x)' : '') + (Number(i.preco) > 0 ? ' — ' + formatarMoeda(Number(i.preco) * (Number(i.qtd) || 1)) : ''));
        const total = listaCompras.reduce((s, i) => s + (Number(i.preco) || 0) * (Number(i.qtd) || 1), 0);
        return '🛒 Lista de compras:\n' + linhas.join('\n') + '\nTotal estimado: ' + formatarMoeda(total);
    }
    function renderizarFamilia() {
        const conteudo = getEl('familia-conteudo'); if (!conteudo) return;
        let html = '<div style="font-size:15px;font-weight:800;margin-bottom:8px;">👧 Mesada dos filhos</div>';
        html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">'
            + '<input id="mesada-nome" type="text" placeholder="Nome do filho(a)" style="flex:1;min-width:110px;margin:0;">'
            + '<input id="mesada-valor" type="number" min="0" step="0.01" placeholder="Mesada (R$)" style="width:120px;margin:0;">'
            + '<input id="mesada-meta-nome" type="text" placeholder="Meta (ex.: bicicleta)" style="flex:1;min-width:110px;margin:0;">'
            + '<input id="mesada-meta-valor" type="number" min="0" step="0.01" placeholder="Valor da meta (R$)" style="width:130px;margin:0;">'
            + '<button data-mesada-nova style="width:auto;padding:8px 14px;background:#059669;">➕ Criar carteirinha</button></div>';
        if (mesadas.length === 0) html += '<p style="font-size:13px;color:#6b7280;margin:0 0 12px;">Nenhuma carteirinha ainda.</p>';
        mesadas.forEach(m => {
            const s = saldoMesada(m);
            const pctMeta = Number(m.metaValor) > 0 ? Math.min(100, Math.round(s.guardado / Number(m.metaValor) * 100)) : 0;
            html += '<div style="border:1px solid #f3f4f6;border-radius:10px;padding:10px;margin-bottom:10px;">'
                + '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>' + escapar(m.nome) + '</strong><span style="font-size:13px;color:#6b7280;">Mesada: ' + formatarMoeda(Number(m.mesada) || 0) + '</span></div>'
                + '<div style="font-size:14px;margin:4px 0;">Saldo: <strong>' + formatarMoeda(s.saldo) + '</strong>' + (m.metaNome ? ' • 🎯 ' + escapar(m.metaNome) + ': ' + formatarMoeda(s.guardado) + ' de ' + formatarMoeda(Number(m.metaValor) || 0) + ' (' + pctMeta + '%)' : '') + '</div>'
                + (Number(m.metaValor) > 0 ? '<div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + pctMeta + '%;"></div></div></div>' : '')
                + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">'
                + '<button data-dar-mesada="' + m.id + '" style="width:auto;padding:6px 10px;font-size:12px;">💰 Dar mesada</button>'
                + '<input data-mesada-desc="' + m.id + '" type="text" placeholder="O quê? (gasto ou guardar)" style="flex:1;min-width:120px;margin:0;">'
                + '<input data-mesada-valor="' + m.id + '" type="number" min="0.01" step="0.01" placeholder="R$" style="width:90px;margin:0;">'
                + '<button data-mesada-gasto="' + m.id + '" style="width:auto;padding:6px 10px;font-size:12px;">🛒 Gasto</button>'
                + '<button data-mesada-guardar="' + m.id + '" style="width:auto;padding:6px 10px;font-size:12px;background:#059669;">🎯 Guardar p/ meta</button>'
                + '<button data-excluir-mesada="' + m.id + '" style="width:auto;padding:6px 10px;font-size:12px;background:transparent;color:#dc2626;">🗑️</button>'
                + '</div></div>';
        });
        html += '<div style="font-size:15px;font-weight:800;margin:14px 0 8px;">🛒 Lista de compras</div>';
        html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">'
            + '<input id="lista-item" type="text" placeholder="Item (ex.: Arroz)" style="flex:1;min-width:120px;margin:0;">'
            + '<input id="lista-qtd" type="number" min="1" step="1" value="1" style="width:70px;margin:0;">'
            + '<input id="lista-preco" type="number" min="0" step="0.01" placeholder="Preço (R$)" style="width:110px;margin:0;">'
            + '<button data-lista-adicionar style="width:auto;padding:8px 14px;background:#059669;">➕ Adicionar</button></div>';
        if (listaCompras.length > 0) {
            html += listaCompras.map(i => '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #f9fafb;"><label style="display:flex;align-items:center;gap:8px;flex:1;cursor:pointer;margin:0;"><input type="checkbox" data-lista-toggle="' + i.id + '"' + (i.comprado ? ' checked' : '') + ' style="width:18px;height:18px;"><span style="font-size:14px;' + (i.comprado ? 'text-decoration:line-through;color:#9ca3af;' : '') + '">' + escapar(i.nome) + (Number(i.qtd) > 1 ? ' (' + i.qtd + 'x)' : '') + (Number(i.preco) > 0 ? ' — ' + formatarMoeda(Number(i.preco) * (Number(i.qtd) || 1)) : '') + '</span></label><button data-lista-excluir="' + i.id + '" style="width:auto;margin:0;padding:2px 8px;font-size:12px;background:transparent;color:#dc2626;">✕</button></div>').join('');
            const total = listaCompras.reduce((s, i) => s + (Number(i.preco) || 0) * (Number(i.qtd) || 1), 0);
            const comprados = listaCompras.filter(i => i.comprado);
            const totalComprado = comprados.reduce((s, i) => s + (Number(i.preco) || 0) * (Number(i.qtd) || 1), 0);
            html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center;"><span style="font-size:14px;">Total estimado: <strong>' + formatarMoeda(total) + '</strong></span>'
                + '<a href="https://wa.me/?text=' + encodeURIComponent(textoListaCompras()) + '" target="_blank" rel="noopener" style="text-decoration:none;"><button type="button" style="width:auto;padding:8px 12px;font-size:13px;background:#25d366;">📱 Compartilhar no WhatsApp</button></a>'
                + '<button data-lista-whats style="width:auto;padding:8px 12px;font-size:13px;">📋 Copiar lista</button>'
                + (comprados.length > 0 ? '<button data-lista-registrar style="width:auto;padding:8px 12px;font-size:13px;background:#059669;">💰 Registrar compra (' + formatarMoeda(totalComprado) + ') no extrato</button>' : '')
                + '</div>';
        } else html += '<p style="font-size:13px;color:#6b7280;margin:0 0 12px;">Lista vazia — adicione os itens do mercado.</p>';
        html += '<div style="font-size:15px;font-weight:800;margin:14px 0 8px;">🎉 Vaquinha / viagem em grupo</div>';
        html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">'
            + '<input id="vaquinha-nome" type="text" placeholder="Para o quê? (ex.: Viagem Ubajara)" style="flex:1;min-width:140px;margin:0;">'
            + '<input id="vaquinha-meta" type="number" min="0.01" step="0.01" placeholder="Meta total (R$)" style="width:130px;margin:0;">'
            + '<input id="vaquinha-participantes" type="text" placeholder="Quem participa? Eu, Maria, João" style="flex:1;min-width:140px;margin:0;">'
            + '<button data-vaquinha-nova style="width:auto;padding:8px 14px;background:#059669;">➕ Criar vaquinha</button></div>';
        if (vaquinhas.length === 0) html += '<p style="font-size:13px;color:#6b7280;margin:0;">Nenhuma vaquinha ainda.</p>';
        vaquinhas.forEach(v => {
            const arrecadado = (v.contribuicoes || []).reduce((s, c) => s + (Number(c.valor) || 0), 0);
            const pct = Math.min(100, Math.round(arrecadado / Number(v.meta) * 100));
            const porPessoa = Number(v.meta) / Math.max(1, v.participantes.length);
            const porPessoaPago = {};
            (v.contribuicoes || []).forEach(c => { porPessoaPago[c.nome] = (porPessoaPago[c.nome] || 0) + (Number(c.valor) || 0); });
            html += '<div style="border:1px solid #f3f4f6;border-radius:10px;padding:10px;margin-bottom:10px;">'
                + '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>' + escapar(v.nome) + '</strong><button data-excluir-vaquinha="' + v.id + '" style="width:auto;padding:2px 8px;font-size:12px;background:transparent;color:#dc2626;">🗑️</button></div>'
                + '<div style="font-size:14px;margin:4px 0;">Arrecadado: <strong>' + formatarMoeda(arrecadado) + '</strong> de ' + formatarMoeda(Number(v.meta)) + ' (' + pct + '%) — faltam ' + formatarMoeda(Math.max(0, Number(v.meta) - arrecadado)) + '</div>'
                + '<div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + pct + '%;"></div></div></div>'
                + v.participantes.map(n => '<div style="font-size:13px;margin:2px 0;">' + escapar(n) + ': ' + formatarMoeda(porPessoaPago[n] || 0) + ' de ' + formatarMoeda(porPessoa) + (porPessoaPago[n] >= porPessoa ? ' ✅' : ' (faltam ' + formatarMoeda(Math.max(0, porPessoa - (porPessoaPago[n] || 0))) + ')') + '</div>').join('')
                + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">'
                + '<select data-vaquinha-quem="' + v.id + '" style="margin:0;">' + v.participantes.map(n => '<option value="' + escapar(n) + '">' + escapar(n) + '</option>').join('') + '</select>'
                + '<input data-vaquinha-valor="' + v.id + '" type="number" min="0.01" step="0.01" placeholder="Valor (R$)" style="width:110px;margin:0;">'
                + '<button data-vaquinha-aporte="' + v.id + '" style="width:auto;padding:6px 10px;font-size:12px;background:#059669;">➕ Registrar o que pagou</button>'
                + '</div></div>';
        });
        conteudo.innerHTML = html;
    }
    // ---------- PIN LOCAL (ideia 93) ----------
    // O PIN protege a abertura do app contra curiosos. Só o resumo do PIN
    // fica guardado no aparelho (nunca o PIN em si) e nada é enviado para
    // servidores. Não é criptografia forte — é uma trava local.
    let pinDesbloqueado = false;
    function hashPin(pin) { let h = 5381; const s = 'meu-dinheiro-pin:' + String(pin); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'h' + h.toString(16); }
    function pinAtivo() { return typeof preferencias.pinHash === 'string' && preferencias.pinHash.length > 0; }
    function mostrarBloqueio() { const t = getEl('tela-bloqueio'); if (t) { t.style.display = 'flex'; const inp = getEl('pin-desbloqueio'); if (inp) { inp.value = ''; try { inp.focus(); } catch (e) {} } const err = getEl('pin-erro'); if (err) err.style.display = 'none'; } }
    function esconderBloqueio() { const t = getEl('tela-bloqueio'); if (t) t.style.display = 'none'; }
    function tentarDesbloquear() {
        const inp = getEl('pin-desbloqueio'); if (!inp) return;
        if (hashPin(inp.value.trim()) === preferencias.pinHash) { pinDesbloqueado = true; esconderBloqueio(); toast('Bem-vindo de volta!'); }
        else { const err = getEl('pin-erro'); if (err) err.style.display = 'block'; inp.value = ''; }
    }
    function renderizarPinArea() {
        const area = getEl('pin-area'); if (!area) return;
        if (!pinAtivo()) {
            area.innerHTML = '<p style="font-size:14px;">Proteja a abertura do app com um PIN de 4 dígitos. Ele fica guardado só no aparelho.</p><div style="display:flex;gap:8px;"><input id="pin-novo" type="password" inputmode="numeric" maxlength="4" placeholder="PIN de 4 dígitos" style="flex:1;margin:0;text-align:center;letter-spacing:8px;"><button data-pin-ativar style="width:auto;padding:10px 16px;background:#059669;">Ativar PIN</button></div><p style="font-size:12px;color:#6b7280;margin:8px 0 0;">O PIN protege contra curiosos — não é uma criptografia forte.</p>';
        } else {
            area.innerHTML = '<p style="font-size:14px;">✅ PIN ativo. O app pede o PIN ao abrir.</p><div style="display:flex;gap:8px;flex-wrap:wrap;"><input id="pin-atual" type="password" inputmode="numeric" maxlength="4" placeholder="PIN atual" style="flex:1;min-width:100px;margin:0;text-align:center;letter-spacing:8px;"><input id="pin-novo" type="password" inputmode="numeric" maxlength="4" placeholder="Novo PIN" style="flex:1;min-width:100px;margin:0;text-align:center;letter-spacing:8px;"></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;"><button data-pin-trocar style="width:auto;padding:8px 14px;background:#059669;">Trocar PIN</button><button data-pin-remover style="width:auto;padding:8px 14px;">Remover PIN</button><button data-pin-bloquear style="width:auto;padding:8px 14px;">🔒 Bloquear agora</button></div>';
        }
    }
    // ---------- ACESSO RÁPIDO E ACESSIBILIDADE (ideias 88+89+90+92) ----------
    // Calculadora embutida no campo de valor, busca global, atalhos de
    // teclado (N, B, 1–4, Esc) e fonte grande. Atalhos do PWA ficam no
    // manifest.json e abrem o app com ?novo=1 ou ?tela=transacoes.
    let calcExpr = '';
    function avaliarExpressao(expr) {
        const limpo = String(expr || '').replace(/,/g, '.').replace(/[^0-9.+-]/g, '');
        const tokens = limpo.match(/\d+(?:\.\d+)?|[+-]/g);
        if (!tokens || tokens.length === 0) return null;
        if (/[+-]/.test(tokens[tokens.length - 1])) return null;
        let acc = parseFloat(tokens[0]);
        if (isNaN(acc)) return null;
        for (let i = 1; i < tokens.length; i += 2) {
            const n = parseFloat(tokens[i + 1]);
            if (isNaN(n)) return null;
            acc = tokens[i] === '+' ? acc + n : acc - n;
        }
        if (!isFinite(acc)) return null;
        return Math.round(acc * 100) / 100;
    }
    function renderizarCalc() { const d = getEl('calc-expr'); if (d) d.textContent = calcExpr ? calcExpr + ' =' : ''; }
    function renderizarBuscaGlobal(termo) {
        const res = getEl('busca-global-resultados'); if (!res) return;
        const t = normalizarTexto(termo || '');
        if (t.length < 2) { res.innerHTML = ''; return; }
        const hits = [];
        transacoes.slice().sort((a, b) => new Date(b.data) - new Date(a.data)).forEach(tr => {
            const conta = contas.find(c => c.id === tr.contaId);
            const alvo = normalizarTexto([(tr.descricao || ''), tr.categoria, (tr.subcategoria || ''), conta ? conta.nome : '', (tr.observacao || '')].join(' '));
            if (alvo.includes(t) && hits.length < 5) hits.push({ tipo: 'transacao', id: tr.id, icone: tr.tipo === 'receita' ? '📈' : '📉', titulo: tr.descricao || tr.categoria, detalhe: new Date(tr.data + 'T00:00:00').toLocaleDateString('pt-BR') + ' • ' + formatarMoeda(tr.valor) });
        });
        contas.forEach(c => { if (normalizarTexto(c.nome).includes(t)) hits.push({ tipo: 'conta', id: c.id, icone: '🏦', titulo: c.nome, detalhe: c.tipo === 'credito' ? 'Cartão de crédito' : 'Conta' }); });
        const metas = [];
        if (metaEconomia && Number(metaEconomia.alvo) > 0) metas.push(metaEconomia);
        metasExtras.forEach(m => metas.push(m));
        metas.forEach(m => { if (normalizarTexto(m.nome || '').includes(t)) hits.push({ tipo: 'meta', id: m.id || '', icone: '🎯', titulo: m.nome, detalhe: formatarMoeda(Number(m.guardado) || 0) + ' de ' + formatarMoeda(Number(m.alvo) || 0) }); });
        if (hits.length === 0) { res.innerHTML = '<p style="font-size:13px;color:#6b7280;margin:6px 0;">Nada encontrado para “' + escapar(termo.trim()) + '”.</p>'; return; }
        res.innerHTML = '<div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;margin-top:6px;overflow:hidden;">' + hits.map(h => {
            const acao = h.tipo === 'meta' ? '' : ' data-busca-ir="' + h.tipo + ':' + h.id + '" style="cursor:pointer;"';
            return '<div' + acao + ' style="display:flex;gap:8px;align-items:center;padding:10px 12px;border-top:1px solid #f3f4f6;"><span style="font-size:18px;">' + h.icone + '</span><span style="flex:1;"><strong style="font-size:14px;">' + escapar(h.titulo) + '</strong><br><span style="font-size:12px;color:#6b7280;">' + escapar(h.detalhe) + '</span></span><span style="font-size:12px;color:#9ca3af;">' + (h.tipo === 'transacao' ? 'lançamento' : h.tipo === 'conta' ? 'conta' : 'meta') + '</span></div>';
        }).join('') + '</div>';
    }
    // ---------- AUTOMAÇÃO DO MÊS (ideias 6+96+98+100) ----------
    // Lançamentos fixos mensais são criados sozinhos no mês, o filtro por
    // tag usa as etiquetas do formulário, o "posso gastar?" responde em
    // uma frase e os vazamentos apontam onde cortar.
    function aplicarLancamentosRecorrentes() {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const ano = hoje.getFullYear(), mes = hoje.getMonth();
        const inicioMes = isoLocal(new Date(ano, mes, 1));
        const fimMes = isoLocal(new Date(ano, mes + 1, 0));
        let criados = 0;
        transacoes.filter(t => t.repetir === 'mensal' && !t.transferencia && !t.parcelaGrupo).forEach(orig => {
            const dOrig = new Date(orig.data + 'T00:00:00');
            if (isNaN(dOrig) || orig.data >= inicioMes) return;
            const dia = Math.min(dOrig.getDate(), new Date(ano, mes + 1, 0).getDate());
            const iso = isoLocal(new Date(ano, mes, dia));
            const existe = transacoes.some(t => t.descricao === orig.descricao && Number(t.valor) === Number(orig.valor) && t.contaId === orig.contaId && t.data >= inicioMes && t.data <= fimMes);
            if (existe) return;
            transacoes.push({ id: gerarId(), tipo: orig.tipo, valor: orig.valor, categoria: orig.categoria, subcategoria: orig.subcategoria || '', descricao: orig.descricao, data: iso, recebido: orig.tipo === 'receita' ? orig.recebido !== false : true, contaId: orig.contaId, receitaFixa: !!orig.receitaFixa, repetir: 'mensal', observacao: orig.observacao || '', tags: Array.isArray(orig.tags) ? orig.tags.slice() : [], lembrar: false, comprovante: '', audio: false, escopo: escopoDe(orig) });
            criados++;
        });
        if (criados > 0) { salvarLocal(); toast('🔁 ' + criados + ' lançamento(s) fixo(s) criado(s) para este mês. Confira e ajuste se precisar.'); }
        return criados;
    }
    let pgValor = '', pgCategoria = '', possoGastarResposta = '';
    function renderizarPossoGastar() {
        const conteudo = getEl('posso-gastar-conteudo'); if (!conteudo) return;
        conteudo.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">'
            + '<input id="pg-valor" type="text" inputmode="decimal" class="moeda" placeholder="Valor (R$)" value="' + escapar(pgValor) + '" style="flex:1;min-width:110px;margin:0;">'
            + '<select id="pg-categoria" style="flex:1;min-width:130px;margin:0;"><option value="">Sem categoria</option>' + categorias.map(c => '<option value="' + escapar(c.nome) + '"' + (pgCategoria === c.nome ? ' selected' : '') + '>' + escapar(c.nome) + '</option>').join('') + '</select>'
            + '<button data-posso-gastar style="width:auto;padding:10px 16px;background:#059669;">Posso gastar?</button></div>'
            + (possoGastarResposta ? '<p id="posso-gastar-resposta" style="font-size:15px;margin:10px 0 0;">' + escapar(possoGastarResposta) + '</p>' : '');
    }
    function responderPossoGastar() {
        pgValor = (getEl('pg-valor').value || '').trim();
        pgCategoria = (getEl('pg-categoria').value || '').trim();
        const valor = converterMoedaParaFloat(pgValor);
        if (!(valor > 0)) { possoGastarResposta = 'Digite um valor para eu responder.'; renderizarPossoGastar(); return; }
        const hoje = new Date();
        const diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
        const diasRestantes = Math.max(1, diasNoMes - hoje.getDate() + 1);
        const aPagar = contasPagarReceber.filter(c => c.tipo === 'pagar' && !c.pago && c.vencimento && (() => { const d = new Date(c.vencimento + 'T00:00:00'); return d.getMonth() === hoje.getMonth() && d.getFullYear() === hoje.getFullYear(); })()).reduce((s, c) => s + (Number(c.valor) || 0), 0);
        const disponivel = Math.max(0, Math.round((calcularSaldoTotal() - aPagar) * 100) / 100);
        const limiteDiario = Math.round((disponivel / diasRestantes) * 100) / 100;
        if (pgCategoria) {
            const gastos = calcularGastosPorCategoriaMes(hoje.getMonth(), hoje.getFullYear());
            const limite = Number(orcamentos[pgCategoria]) || 0;
            if (limite > 0) {
                const restante = Math.round((limite - (Number(gastos[pgCategoria]) || 0)) * 100) / 100;
                possoGastarResposta = valor <= restante
                    ? '✅ Pode! Ainda restam ' + formatarMoeda(restante) + ' no orçamento de ' + pgCategoria + ' este mês.'
                    : '❌ Melhor não: só restam ' + formatarMoeda(Math.max(0, restante)) + ' no orçamento de ' + pgCategoria + ' — faltariam ' + formatarMoeda(Math.round((valor - restante) * 100) / 100) + '.';
                renderizarPossoGastar();
                return;
            }
        }
        if (valor <= limiteDiario) possoGastarResposta = '✅ Pode gastar ' + formatarMoeda(valor) + ' hoje — cabe no seu limite diário de ' + formatarMoeda(limiteDiario) + '.';
        else if (valor <= disponivel) possoGastarResposta = '⚠️ Dá para gastar, mas passa do limite diário (' + formatarMoeda(limiteDiario) + '/dia) — vai apertar os próximos ' + diasRestantes + ' dias.';
        else possoGastarResposta = '❌ Não dá: o disponível até o fim do mês é ' + formatarMoeda(disponivel) + '.';
        renderizarPossoGastar();
    }
    function renderizarVazamentos() {
        const conteudo = getEl('vazamentos-conteudo'); if (!conteudo) return;
        const hoje = new Date();
        const mesAnt = hoje.getMonth() === 0 ? 11 : hoje.getMonth() - 1;
        const anoAnt = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
        const este = calcularGastosPorCategoriaMes(hoje.getMonth(), hoje.getFullYear());
        const passado = calcularGastosPorCategoriaMes(mesAnt, anoAnt);
        const crescimentos = Object.keys(este).map(cat => ({ cat, este: este[cat], ant: passado[cat] || 0, diff: Math.round((este[cat] - (passado[cat] || 0)) * 100) / 100 })).filter(x => x.diff > 0.009 && x.este > 0).sort((a, b) => b.diff - a.diff).slice(0, 3);
        if (crescimentos.length === 0) { conteudo.innerHTML = '<p style="font-size:14px;margin:0;">Nenhuma categoria cresceu em relação ao mês passado. 👏</p>'; return; }
        const total = crescimentos.reduce((s, x) => s + x.diff, 0);
        conteudo.innerHTML = crescimentos.map(x => '<p style="font-size:14px;margin:8px 0;">📈 <strong>' + escapar(x.cat) + '</strong> subiu de ' + formatarMoeda(x.ant) + ' para ' + formatarMoeda(x.este) + ' (+' + formatarMoeda(x.diff) + '). Cortar ' + formatarMoeda(x.diff) + ' volta ao nível do mês passado.</p>').join('')
            + '<p style="font-size:14px;font-weight:700;margin:10px 0 0;">💡 Dá para economizar até ' + formatarMoeda(Math.round(total * 100) / 100) + ' voltando aos níveis do mês passado.</p>';
    }
    // ---------- SOBRA DO MÊS E RESERVA DE EMERGÊNCIA (ideias 19+20) ----------
    // A sobra do orçamento vai para a meta com um toque (uma vez por mês) e
    // a reserva ideal é calculada como 3 a 6 meses do gasto mensal médio.
    function calcularSobraMes() {
        const totais = calcularTotaisMes(mesAtual, anoAtual);
        const gastosCat = calcularGastosPorCategoriaMes(mesAtual, anoAtual);
        const catsComOrc = Object.keys(orcamentos).filter(n => Number(orcamentos[n]) > 0);
        let sobraOrc = null;
        if (catsComOrc.length > 0) {
            const limiteTotal = catsComOrc.reduce((s, n) => s + Number(orcamentos[n]), 0);
            const gastoOrc = catsComOrc.reduce((s, n) => s + (Number(gastosCat[n]) || 0), 0);
            sobraOrc = Math.round((limiteTotal - gastoOrc) * 100) / 100;
        }
        const sobraMes = Math.round((totais.receitas - totais.despesas) * 100) / 100;
        const sobra = sobraOrc !== null ? sobraOrc : sobraMes;
        return { sobraOrc, sobraMes, sobra, mesChave: anoAtual + '-' + String(mesAtual + 1).padStart(2, '0') };
    }
    function renderizarSobraMes() {
        const conteudo = getEl('sobra-conteudo'); if (!conteudo) return;
        const s = calcularSobraMes();
        const jaEnviada = preferencias.sobraEnviadaMes === s.mesChave;
        let html = '';
        if (s.sobraOrc !== null) html += '<p style="font-size:15px;margin:0 0 6px;">💰 Sobrou <strong>' + formatarMoeda(Math.max(0, s.sobraOrc)) + '</strong> do orçamento este mês.</p>';
        html += '<p style="font-size:14px;color:#6b7280;margin:0 0 10px;">Receitas menos despesas do mês: <strong>' + formatarMoeda(s.sobraMes) + '</strong>. A sobra parada na conta quase sempre vira gasto — na meta, vira progresso.</p>';
        if (jaEnviada) html += '<p style="font-size:14px;font-weight:700;color:#059669;margin:0;">✅ A sobra deste mês já foi para a meta.</p>';
        else if (s.sobra > 0) html += '<button data-enviar-sobra style="width:100%;background:#059669;">➡️ Mandar ' + formatarMoeda(s.sobra) + ' para a meta</button>';
        else html += '<p style="font-size:14px;margin:0;">Não sobrou nada do orçamento este mês.</p>';
        conteudo.innerHTML = html;
    }
    function renderizarReserva() {
        const conteudo = getEl('reserva-conteudo'); if (!conteudo) return;
        const hoje = new Date();
        let soma = 0;
        for (let i = 0; i < 3; i++) {
            const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
            soma += calcularTotaisMes(ref.getMonth(), ref.getFullYear()).despesas;
        }
        const gastoMensal = Math.round((soma / 3) * 100) / 100;
        if (!(gastoMensal > 0)) { conteudo.innerHTML = '<p style="font-size:14px;margin:0;">Registre gastos para calcular sua reserva ideal (3 a 6 meses de gasto).</p>'; return; }
        const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
        const reserva3 = Math.round(soma * 100) / 100;
        const reserva6 = Math.round(soma * 2 * 100) / 100;
        const cobertura = Math.round((guardado / gastoMensal) * 10) / 10;
        const coberturaTxt = cobertura.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
        conteudo.innerHTML = ''
            + '<p style="font-size:14px;margin:0 0 8px;">Com base na média dos últimos 3 meses, você gasta <strong>' + formatarMoeda(gastoMensal) + '/mês</strong>.</p>'
            + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
            + '<div style="flex:1;min-width:120px;background:#f0fdf4;border-radius:10px;padding:10px;text-align:center;"><div style="font-size:20px;">🛡️</div><div style="font-weight:800;">' + formatarMoeda(reserva3) + '</div><div style="font-size:12px;color:#6b7280;">Reserva de 3 meses</div></div>'
            + '<div style="flex:1;min-width:120px;background:#eff6ff;border-radius:10px;padding:10px;text-align:center;"><div style="font-size:20px;">🏰</div><div style="font-weight:800;">' + formatarMoeda(reserva6) + '</div><div style="font-size:12px;color:#6b7280;">Reserva de 6 meses</div></div></div>'
            + '<p style="font-size:14px;margin:10px 0;">Você já tem <strong>' + formatarMoeda(guardado) + '</strong> guardado — <strong>' + coberturaTxt + ' mês(es)</strong> de cobertura.</p>'
            + '<div style="display:flex;gap:6px;flex-wrap:wrap;"><button data-reserva-meta="3" style="width:auto;padding:8px 12px;font-size:13px;background:#059669;">Usar 3 meses como meta</button><button data-reserva-meta="6" style="width:auto;padding:8px 12px;font-size:13px;">Usar 6 meses como meta</button></div>'
            + '<p style="font-size:12px;color:#6b7280;margin:8px 0 0;">Sua meta atual é ' + formatarMoeda(Number(metaEconomia.alvo) || 0) + '.</p>';
    }
    function renderizarDesafioSemanal() {
        const conteudo = getEl('desafio-semanal-conteudo');
        if (!conteudo) return;
        const hoje = new Date();
        const desafio = calcularDesafioSemanal(hoje);
        if (!desafio) {
            const placarVazio = desafiosCumpridos.length > 0
                ? '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">🏆 Desafios cumpridos: ' + desafiosCumpridos.length + '</p>' : '';
            conteudo.innerHTML = '<div class="empty-state"><p>📊 Sem gastos recentes para criar um desafio.</p><p style="font-size:14px;color:#6b7280;">Lance despesas e, na próxima segunda, um desafio aparece aqui.</p></div>' + placarVazio;
            return;
        }
        // No domingo, gasto dentro da meta fecha a semana como cumprida (uma só vez).
        if (desafio.cumprido && desafiosCumpridos.indexOf(desafio.chaveSemana) === -1) {
            desafiosCumpridos.push(desafio.chaveSemana);
            salvarLocal();
        }
        const pct = desafio.meta > 0 ? Math.min(Math.round((desafio.gasto / desafio.meta) * 100), 100) : 0;
        const estourou = desafio.gasto > desafio.meta;
        const corBarra = estourou ? '#dc2626' : '#059669';
        const fmtDia = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
        let status;
        if (desafio.cumprido) status = '<span style="color:#059669;font-weight:700;">🎉 Desafio cumprido! Você gastou ' + formatarMoeda(desafio.gasto) + ' de ' + formatarMoeda(desafio.meta) + '.</span>';
        else if (desafio.gasto === 0) status = '<span style="color:#059669;font-weight:600;">Nenhum gasto com ' + escapar(desafio.categoria) + ' esta semana. Continue assim!</span>';
        else if (estourou) status = '<span style="color:#dc2626;font-weight:700;">⚠️ ' + formatarMoeda(desafio.gasto - desafio.meta) + ' acima do desafio</span>';
        else status = '<span>Você já gastou ' + formatarMoeda(desafio.gasto) + ' de ' + formatarMoeda(desafio.meta) + '</span>';
        const placar = desafiosCumpridos.length > 0
            ? '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">🏆 Desafios cumpridos: ' + desafiosCumpridos.length + '</p>' : '';
        conteudo.innerHTML = '<div data-categoria-filtro="' + escapar(desafio.categoria) + '" style="cursor:pointer;" title="Ver transações de ' + escapar(desafio.categoria) + '">'
            + '<div style="font-weight:700;font-size:15px;">Gaste no máximo ' + formatarMoeda(desafio.meta) + ' com ' + escapar(desafio.categoria) + ' esta semana</div>'
            + '<div style="font-size:13px;color:#6b7280;margin-top:2px;">Semana de ' + fmtDia(desafio.segundaISO) + ' a ' + fmtDia(desafio.domingoISO) + ' • baseado nos seus gastos dos últimos 28 dias</div>'
            + '<div class="limite-barra-container" style="margin:10px 0 6px;"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + pct + '%;background:' + corBarra + ';"></div></div></div>'
            + '<div style="font-size:14px;">' + status + '</div></div>'
            + placar;
    }

    // ---------- 🐷 PORQUINHO CONSULTOR (segue o mês do dashboard) ----------
    // Uma dica por vez, por prioridade: 1) orçamento estourado, 2) gasto
    // repetido miúdo (mesma descrição 3+ vezes no mês), 3) ritmo de gasto
    // acima do seguro por dia, 4) meta de economia perto (faltam até
    // R$ 100,00), 5) tudo sob controle. Só lê os dados — nunca lança,
    // altera ou apaga transações. Receitas não recebidas não entram nas
    // contas (convenção do app). Textos vindos dos dados são escapados.
    function calcularDicaPorquinho() {
        const totais = calcularTotaisMes(mesAtual, anoAtual);
        const receitas = totais.receitas, despesas = totais.despesas;
        if (receitas === 0 && despesas === 0) return { tipo: 'vazio' };
        // 1) Orçamento estourado: a categoria com o maior excesso vence.
        // Orçamento de categoria excluída é ignorado (como no card de orçamentos).
        const gastos = calcularGastosPorCategoria();
        let pior = null;
        Object.keys(orcamentos).forEach(nome => {
            if (!categorias.some(c => c.nome === nome)) return;
            const limite = Number(orcamentos[nome]) || 0;
            const gasto = Math.round((Number(gastos[nome]) || 0) * 100) / 100;
            if (limite > 0 && gasto > limite) {
                const excesso = Math.round((gasto - limite) * 100) / 100;
                if (!pior || excesso > pior.excesso) pior = { nome, limite, gasto, excesso };
            }
        });
        if (pior) return { tipo: 'orcamento', categoria: pior.nome, gasto: pior.gasto, limite: pior.limite, excesso: pior.excesso };
        // 2) Gasto repetido miúdo: mesma descrição (sem acento/maiúscula) 3+
        // vezes entre as despesas do mês. Vence quem aparece mais vezes;
        // em empate, o maior total. A descrição exibida é a da primeira
        // ocorrência, com a grafia original.
        const repetido = calcularGastoRepetidoMes();
        if (repetido) return { tipo: 'repetido', descricao: repetido.descricao, vezes: repetido.vezes, total: repetido.total };
        // 3) Ritmo de gasto acima do seguro: só faz sentido no mês atual —
        // média gasta por dia até hoje vs. valor seguro por dia do card
        // "Quanto posso gastar por dia" (saldo projetado ÷ dias restantes).
        // Valor seguro negativo não é um limite exibível, então não dispara.
        const g = calcularGastoDiario();
        if (g.modo === 'atual' && g.valor > 0 && despesas > 0) {
            const diasDecorridos = new Date().getDate();
            const mediaDia = Math.round((despesas / diasDecorridos) * 100) / 100;
            if (mediaDia > g.valor) return { tipo: 'ritmo', mediaDia, seguro: g.valor };
        }
        // 4) Meta de economia perto: faltam até R$ 100,00 (e ainda falta algo).
        if (metaEconomia && Number(metaEconomia.alvo) > 0) {
            const alvo = Number(metaEconomia.alvo) || 0;
            const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
            const falta = Math.round((alvo - guardado) * 100) / 100;
            if (falta > 0 && falta <= 100) return { tipo: 'meta', falta, alvo, nome: metaEconomia.nome || 'a meta' };
        }
        // 5) Tudo sob controle.
        return { tipo: 'ok', receitas, despesas };
    }
    function renderizarPorquinhoConsultor() {
        const conteudo = getEl('porquinho-conteudo');
        if (!conteudo) return;
        const dica = calcularDicaPorquinho();
        let html = '';
        if (dica.tipo === 'vazio') {
            html = '<p style="margin:0;font-size:15px;">🐷 Sem gastos neste mês ainda. Lance a primeira transação e eu dou uma olhada!</p>';
        } else if (dica.tipo === 'orcamento') {
            html = '<div data-categoria-filtro="' + escapar(dica.categoria) + '" style="cursor:pointer;" title="Ver transações de ' + escapar(dica.categoria) + '">'
                + '<p style="margin:0;font-size:15px;">🐷 Opa! ' + escapar(dica.categoria) + ' já passou ' + formatarMoeda(dica.excesso) + ' do limite. Que tal segurar os próximos lanches?</p>'
                + '<p style="margin:8px 0 0;font-size:13px;color:#6b7280;">Toque para ver as transações de ' + escapar(dica.categoria) + '.</p></div>';
        } else if (dica.tipo === 'repetido') {
            html = '<div data-busca-porquinho="' + escapar(dica.descricao) + '" style="cursor:pointer;" title="Ver as compras de ' + escapar(dica.descricao) + '">'
                + '<p style="margin:0;font-size:15px;">🐷 Você comprou ' + escapar(dica.descricao) + ' ' + dica.vezes + ' vezes este mês — ' + formatarMoeda(dica.total) + ' no total. É o lanche de sempre, né?</p>'
                + '<p style="margin:8px 0 0;font-size:13px;color:#6b7280;">Toque para ver essas compras.</p></div>';
        } else if (dica.tipo === 'ritmo') {
            html = '<p style="margin:0;font-size:15px;">🐷 Você está gastando ' + formatarMoeda(dica.mediaDia) + '/dia, acima dos ' + formatarMoeda(dica.seguro) + ' seguros. Devagar com os gastos!</p>';
        } else if (dica.tipo === 'meta') {
            html = '<p style="margin:0;font-size:15px;">🐷 Faltam só ' + formatarMoeda(dica.falta) + ' para ' + escapar(dica.nome) + ' chegar aos ' + formatarMoeda(dica.alvo) + '! Quase lá!</p>';
        } else {
            html = '<p style="margin:0;font-size:15px;">🐷 Tudo sob controle este mês! Receitas ' + formatarMoeda(dica.receitas) + ', despesas ' + formatarMoeda(dica.despesas) + ' — continue assim!</p>';
        }
        conteudo.innerHTML = html;
    }

    // ---------- ✂️ SIMULADOR: E SE EU CORTASSE...? (segue o mês do dashboard) ----------
    // Gasto repetido do mês, com a mesma regra do porquinho: mesma descrição
    // (sem acento/maiúscula) 3+ vezes entre as despesas do mês exibido.
    // Vence quem aparece mais vezes; em empate, o maior total. A descrição
    // exibida é a da primeira ocorrência, com a grafia original. Devolve
    // null quando nada se repete 3+ vezes.
    function calcularGastoRepetidoMes() {
        const porDescricao = {};
        transacoes.forEach(t => {
            const d = new Date((t.data || '') + 'T00:00:00');
            if (t.tipo !== 'despesa' || isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual) return;
            const chave = normalizarTexto(t.descricao || t.categoria || '');
            if (!chave) return;
            if (!porDescricao[chave]) porDescricao[chave] = { descricao: t.descricao || t.categoria || '', vezes: 0, total: 0 };
            porDescricao[chave].vezes++;
            porDescricao[chave].total = Math.round((porDescricao[chave].total + (Number(t.valor) || 0)) * 100) / 100;
        });
        let repetido = null;
        Object.keys(porDescricao).forEach(k => {
            const e = porDescricao[k];
            if (e.vezes >= 3 && (!repetido || e.vezes > repetido.vezes || (e.vezes === repetido.vezes && e.total > repetido.total))) repetido = e;
        });
        return repetido;
    }
    // Candidato do simulador: o gasto repetido do mês; se nada se repetir,
    // o maior gasto único do mês. Só lê os dados — nunca lança, altera ou
    // apaga nada.
    function calcularSimuladorCorte() {
        const despesasMes = transacoes.filter(t => {
            if (t.tipo !== 'despesa') return false;
            const d = new Date((t.data || '') + 'T00:00:00');
            return !isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual;
        });
        if (despesasMes.length === 0) return { tipo: 'vazio' };
        const repetido = calcularGastoRepetidoMes();
        if (repetido) return { tipo: 'candidato', descricao: repetido.descricao, vezes: repetido.vezes, total: repetido.total, origem: 'repetido' };
        let maior = null;
        despesasMes.forEach(t => {
            const v = Number(t.valor) || 0;
            if (!maior || v > maior.valor) maior = { descricao: t.descricao || t.categoria || 'Despesa', valor: v };
        });
        return { tipo: 'candidato', descricao: maior.descricao, vezes: 1, total: Math.round(maior.valor * 100) / 100, origem: 'maior' };
    }
    function renderizarSimuladorCorte() {
        const conteudo = getEl('simulador-corte-conteudo');
        if (!conteudo) return;
        const sim = calcularSimuladorCorte();
        if (sim.tipo === 'vazio') {
            conteudo.innerHTML = '<div class="empty-state"><p>✂️ Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Quando tiver gastos, eu simulo quanto você economizaria cortando o lanche de sempre.</p></div>';
            return;
        }
        const metade = modoSimuladorCorte === 'metade';
        const economiaMes = Math.round((metade ? sim.total / 2 : sim.total) * 100) / 100;
        const economia3 = Math.round(economiaMes * 3 * 100) / 100;
        const economiaAno = Math.round(economiaMes * 12 * 100) / 100;
        const rotuloOrigem = sim.origem === 'repetido'
            ? sim.vezes + (sim.vezes === 1 ? ' vez' : ' vezes') + ' este mês'
            : 'maior gasto do mês';
        const linhaMeta = (() => {
            if (!metaEconomia || !(Number(metaEconomia.alvo) > 0)) return '';
            const alvo = Number(metaEconomia.alvo) || 0;
            const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
            const falta = Math.round((alvo - guardado) * 100) / 100;
            if (falta <= 0) return '';
            const nome = escapar(metaEconomia.nome || 'a meta');
            if (economiaAno >= falta) return '<p style="margin:12px 0 0;font-size:15px;font-weight:700;color:#059669;text-align:center;">🎉 Em 1 ano, isso cobre os ' + formatarMoeda(falta) + ' que faltam para ' + nome + '!</p>';
            const pct = Math.round((economiaAno / falta) * 100);
            return '<p style="margin:12px 0 0;font-size:15px;font-weight:600;text-align:center;">Em 1 ano, isso é ' + pct + '% do que falta para ' + nome + '.</p>';
        })();
        const botaoModo = (modo, rotulo) => '<button class="btn-acao' + (modoSimuladorCorte === modo ? ' destaque' : '') + '" data-modo-simulador="' + modo + '" style="flex:1;">' + rotulo + '</button>';
        conteudo.innerHTML = '<div data-busca-porquinho="' + escapar(sim.descricao) + '" style="cursor:pointer;" title="Ver as compras de ' + escapar(sim.descricao) + '">'
            + '<p style="margin:0;font-size:15px;">✂️ <strong>' + escapar(sim.descricao) + '</strong> — ' + escapar(rotuloOrigem) + ' • <strong>' + formatarMoeda(sim.total) + '</strong> no total.</p>'
            + '<p style="margin:8px 0 0;font-size:13px;color:#6b7280;">Toque para ver essas compras.</p></div>'
            + '<div style="display:flex;gap:8px;margin-top:14px;">' + botaoModo('tudo', '✂️ Cortar tudo') + botaoModo('metade', '✂️ Cortar pela metade') + '</div>'
            + '<div style="margin-top:14px;">'
            + '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f3f4f6;"><span>Neste mês</span><strong style="color:#059669;">' + formatarMoeda(economiaMes) + '</strong></div>'
            + '<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f3f4f6;"><span>Em 3 meses</span><strong style="color:#059669;">' + formatarMoeda(economia3) + '</strong></div>'
            + '<div style="display:flex;justify-content:space-between;padding:7px 0;"><span>Em 1 ano</span><strong style="color:#059669;">' + formatarMoeda(economiaAno) + '</strong></div>'
            + '</div>'
            + linhaMeta
            + '<p style="margin:12px 0 0;font-size:13px;color:#6b7280;text-align:center;">Só uma simulação — nada é lançado ou apagado.</p>';
    }

    // ---------- COFRINHO DE TROCO (arredonda os gastos e guarda a diferença) ----------
    // Para cada despesa do mês exibido, calcula quanto faltaria para chegar à
    // próxima nota de R$ 5 ou R$ 10 (a base é escolhida no card): uma coxinha
    // de R$ 7,50 vira R$ 10,00 e o troco é R$ 2,50. Gastos já redondos não têm
    // troco; receitas não entram. O botão "Guardar troco na meta" soma o troco
    // do mês ao valor guardado da meta de economia (se houver) — só quando o
    // usuário toca; nada é descontado sozinho. Só lê as despesas; não cria,
    // altera ou apaga transações.
    function calcularTrocoMes() {
        const base = baseTroco === 5 ? 5 : 10;
        const porDescricao = {};
        let total = 0, quantidade = 0, despesas = 0;
        transacoes.forEach(t => {
            const d = new Date((t.data || '') + 'T00:00:00');
            if (t.tipo !== 'despesa' || isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual) return;
            despesas++;
            const valor = Number(t.valor) || 0;
            if (valor <= 0) return;
            const troco = Math.round((Math.ceil(valor / base) * base - valor) * 100) / 100;
            if (troco <= 0) return;
            total = Math.round((total + troco) * 100) / 100;
            quantidade++;
            const chave = normalizarTexto(t.descricao || t.categoria || '');
            if (!chave) return;
            if (!porDescricao[chave]) porDescricao[chave] = { descricao: t.descricao || t.categoria || '', vezes: 0, troco: 0 };
            porDescricao[chave].vezes++;
            porDescricao[chave].troco = Math.round((porDescricao[chave].troco + troco) * 100) / 100;
        });
        const top = Object.keys(porDescricao).map(k => porDescricao[k])
            .sort((a, b) => (b.troco - a.troco) || (b.vezes - a.vezes) || normalizarTexto(a.descricao).localeCompare(normalizarTexto(b.descricao)))
            .slice(0, 3);
        return { base, total, quantidade, despesas, top };
    }
    function renderizarCofrinhoTroco() {
        const conteudo = getEl('cofrinho-troco-conteudo');
        if (!conteudo) return;
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const troco = calcularTrocoMes();
        if (troco.despesas === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>🪙 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Quando tiver gastos, eu mostro quanto você juntaria guardando o troco de cada um.</p></div>';
            return;
        }
        const botaoBase = (base, rotulo) => '<button class="btn-acao' + (troco.base === base ? ' destaque' : '') + '" data-base-troco="' + base + '" style="flex:1;">' + rotulo + '</button>';
        let html = '<div style="display:flex;gap:8px;">' + botaoBase(5, 'Arredondar p/ R$ 5') + botaoBase(10, 'Arredondar p/ R$ 10') + '</div>';
        if (troco.total <= 0) {
            html += '<p style="margin:14px 0 0;font-size:15px;font-weight:600;text-align:center;">✅ Seus gastos já são redondos — troco de R$ 0,00 em ' + meses[mesAtual] + '.</p>'
                + '<p style="margin:8px 0 0;font-size:13px;color:#6b7280;text-align:center;">Nenhum gasto precisou de arredondamento na base de R$ ' + troco.base + '.</p>';
            conteudo.innerHTML = html;
            return;
        }
        const ano = Math.round(troco.total * 12 * 100) / 100;
        const linhaMeta = (() => {
            if (!metaEconomia || !(Number(metaEconomia.alvo) > 0)) return '';
            const alvo = Number(metaEconomia.alvo) || 0;
            const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
            const falta = Math.round((alvo - guardado) * 100) / 100;
            if (falta <= 0) return '';
            const nome = escapar(metaEconomia.nome || 'a meta');
            if (ano >= falta) return '<p style="margin:12px 0 0;font-size:15px;font-weight:700;color:#059669;text-align:center;">🎉 Em 1 ano, isso cobre os ' + formatarMoeda(falta) + ' que faltam para ' + nome + '!</p>';
            const pct = Math.round((ano / falta) * 100);
            return '<p style="margin:12px 0 0;font-size:15px;font-weight:600;text-align:center;">Em 1 ano, isso é ' + pct + '% do que falta para ' + nome + '.</p>';
        })();
        const rotuloQtd = troco.quantidade === 1 ? '1 gasto arredondado' : troco.quantidade + ' gastos arredondados';
        html += '<p style="margin:14px 0 0;font-size:15px;">🪙 Guardando o troco de cada gasto de ' + meses[mesAtual] + ', você juntaria <strong style="color:#059669;">' + formatarMoeda(troco.total) + '</strong> — ' + rotuloQtd + '.</p>';
        html += '<div style="margin-top:12px;">';
        troco.top.forEach((g, idx) => {
            const borda = idx < troco.top.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            const vezes = g.vezes === 1 ? '1 gasto' : g.vezes + ' gastos';
            html += '<div style="display:flex;justify-content:space-between;padding:7px 0;' + borda + '"><span>' + escapar(g.descricao) + ' <span style="color:#6b7280;font-size:13px;">(' + vezes + ')</span></span><strong style="color:#059669;">' + formatarMoeda(g.troco) + '</strong></div>';
        });
        html += '</div>';
        html += '<div style="display:flex;justify-content:space-between;padding:7px 0;margin-top:6px;"><span>Em 1 ano, guardando todo mês</span><strong style="color:#059669;">' + formatarMoeda(ano) + '</strong></div>';
        html += linhaMeta;
        if (metaEconomia && Number(metaEconomia.alvo) > 0) {
            html += '<button class="btn-acao destaque" data-guardar-troco style="width:100%;margin-top:14px;">🪙 Guardar ' + formatarMoeda(troco.total) + ' de troco na meta</button>';
        } else {
            html += '<p style="margin:14px 0 0;font-size:14px;color:#6b7280;text-align:center;">Crie uma meta de economia para guardar o troco nela.</p>';
        }
        html += '<p style="margin:12px 0 0;font-size:13px;color:#6b7280;text-align:center;">Só uma simulação — nada é guardado sozinho. O troco só vai para a meta quando você toca no botão.</p>';
        conteudo.innerHTML = html;
    }
    function guardarTrocoNaMeta() {
        if (!metaEconomia || !(Number(metaEconomia.alvo) > 0)) { toast('Crie uma meta de economia primeiro.'); return; }
        const troco = calcularTrocoMes();
        if (troco.total <= 0) { toast('Nenhum troco para guardar neste mês.'); return; }
        metaEconomia.guardado = Math.round(((Number(metaEconomia.guardado) || 0) + troco.total) * 100) / 100;
        registrarMovimentoMeta(metaEconomia, 'aporte', troco.total, 'Troco');
        salvarLocal();
        renderizarMetaEconomia(); renderizarCofrinhoTroco();
        toast(metaEconomia.guardado >= metaEconomia.alvo
            ? '🎉 Meta alcançada! Parabéns!'
            : formatarMoeda(troco.total) + ' de troco guardado na ' + (metaEconomia.nome || 'meta') + '! 🪙');
    }

    // Despesas do mês exibido, da maior para a menor — usada pelo card de
    // maiores gastos da Principal e pelo Painel (v3.76.0).
    function despesasMesOrdenadas() {
        return transacoes
            .filter(t => t.tipo === 'despesa' && !t.transferencia && (() => { const d = new Date((t.data || '') + 'T00:00:00'); return !isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })())
            .sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0));
    }
    function renderizarMaioresGastos() {
        const conteudo = getEl('maiores-gastos-conteudo');
        if (!conteudo) return;
        const despesasMes = despesasMesOrdenadas();
        if (despesasMes.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>💸 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Seus maiores gastos vão aparecer aqui.</p></div>';
            return;
        }
        const total = despesasMes.reduce((s, t) => s + (Number(t.valor) || 0), 0);
        const top = despesasMes.slice(0, 3);
        const medalhas = ['🥇', '🥈', '🥉'];
        let html = '';
        top.forEach((t, i) => {
            const valor = Number(t.valor) || 0;
            const pct = total > 0 ? Math.round((valor / total) * 100) : 0;
            const dataFmt = (() => { const d = new Date((t.data || '') + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); })();
            const desc = escapar(t.descricao || t.categoria || 'Despesa');
            const borda = i < top.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div data-maior-gasto style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + 'cursor:pointer;" title="Ver transações do mês">'
                + '<span style="font-size:22px;">' + medalhas[i] + '</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + desc + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + escapar(t.categoria || '') + (dataFmt ? ' • ' + dataFmt : '') + '</div></div>'
                + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;color:#dc2626;">' + formatarMoeda(valor) + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + pct + '% do mês</div></div></div>';
        });
        const somaTop = top.reduce((s, t) => s + (Number(t.valor) || 0), 0);
        const pctTop = total > 0 ? Math.round((somaTop / total) * 100) : 0;
        const rotulo = top.length === 1 ? 'O maior gasto' : 'Os ' + top.length + ' maiores gastos';
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + rotulo + ' soma' + (top.length === 1 ? '' : 'm') + ' ' + formatarMoeda(somaTop) + ' — ' + pctTop + '% das despesas do mês. Toque num gasto para ver as transações.</p>';
        conteudo.innerHTML = html;
    }
    // ---------- GASTOS POR ESTABELECIMENTO (ideia 10) ----------
    // Agrupa as despesas do mês pela descrição (o "estabelecimento": iFood,
    // Mercado ABC, Uber...) e mostra os 5 maiores. Toque abre as transações
    // filtradas por aquele nome. Transferências não entram.
    function renderizarGastosPorEstabelecimento() {
        const conteudo = getEl('estabelecimentos-conteudo'); if (!conteudo) return;
        const porEstab = {};
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa' || t.transferencia) return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual) return;
            const chave = normalizarTexto(t.descricao || t.categoria || 'Sem descrição');
            if (!porEstab[chave]) porEstab[chave] = { nome: (t.descricao || t.categoria || 'Sem descrição'), total: 0, vezes: 0 };
            porEstab[chave].total += Number(t.valor) || 0;
            porEstab[chave].vezes++;
        });
        const lista = Object.values(porEstab).sort((a, b) => b.total - a.total);
        if (lista.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>🏪 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Os lugares onde você mais gasta vão aparecer aqui.</p></div>';
            return;
        }
        const total = lista.reduce((s, x) => s + x.total, 0);
        let html = '';
        lista.slice(0, 5).forEach((x, i) => {
            const pct = total > 0 ? Math.round((x.total / total) * 100) : 0;
            const borda = i < Math.min(lista.length, 5) - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div data-busca-porquinho="' + escapar(x.nome) + '" style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + 'cursor:pointer;" title="Ver transações de ' + escapar(x.nome) + '">'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(x.nome) + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + (x.vezes === 1 ? '1 gasto' : x.vezes + ' gastos') + '</div></div>'
                + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;color:#dc2626;">' + formatarMoeda(x.total) + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + pct + '% do mês</div></div></div>';
        });
        conteudo.innerHTML = html;
    }

    // ---------- COMPARAÇÃO COM O MÊS ANTERIOR (segue o mês do dashboard) ----------
    function calcularTotaisMes(mes, ano) {
        let receitas = 0, despesas = 0;
        transacoes.forEach(t => {
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mes || d.getFullYear() !== ano) return;
            if (t.tipo === 'receita' && !t.transferencia && t.recebido !== false) receitas += Number(t.valor) || 0;
            else if (t.tipo === 'despesa' && !t.transferencia) despesas += Number(t.valor) || 0;
        });
        return { receitas: Math.round(receitas * 100) / 100, despesas: Math.round(despesas * 100) / 100 };
    }
    function linhaComparacao(icone, rotulo, atual, anterior, bomQuandoCai) {
        const delta = Math.round((atual - anterior) * 100) / 100;
        let variacao;
        if (delta === 0) variacao = '➡️ igual ao mês anterior';
        else if (anterior === 0) variacao = (delta > 0 ? '⬆️' : '⬇️') + ' ' + formatarMoeda(Math.abs(delta)) + ' (sem registro no mês anterior)';
        else variacao = (delta > 0 ? '⬆️ ' : '⬇️ ') + formatarMoeda(Math.abs(delta)) + ' (' + Math.round(Math.abs(delta) / anterior * 100) + '%)';
        const bom = delta === 0 ? null : (bomQuandoCai ? delta < 0 : delta > 0);
        const cor = bom === null ? '#6b7280' : bom ? '#059669' : '#dc2626';
        return '<div style="display:flex;align-items:center;gap:12px;padding:10px 0;">'
            + '<span style="font-size:22px;">' + icone + '</span>'
            + '<div style="flex:1;"><div style="font-weight:600;">' + rotulo + '</div>'
            + '<div style="font-size:13px;font-weight:600;color:' + cor + ';">' + variacao + '</div></div>'
            + '<div style="font-weight:700;font-size:16px;">' + formatarMoeda(atual) + '</div></div>';
    }
    function renderizarComparacaoMes() {
        const conteudo = getEl('comparacao-conteudo');
        if (!conteudo) return;
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const mesAnt = mesAtual === 0 ? 11 : mesAtual - 1;
        const anoAnt = mesAtual === 0 ? anoAtual - 1 : anoAtual;
        const nomeMesAnt = meses[mesAnt];
        const atual = calcularTotaisMes(mesAtual, anoAtual);
        const anterior = calcularTotaisMes(mesAnt, anoAnt);
        if (atual.receitas === 0 && atual.despesas === 0 && anterior.receitas === 0 && anterior.despesas === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>📊 Sem dados para comparar.</p><p style="font-size:14px;color:#6b7280;">Lance transações em dois meses seguidos para ver a comparação aqui.</p></div>';
            return;
        }
        const deltaDesp = Math.round((atual.despesas - anterior.despesas) * 100) / 100;
        const deltaRec = Math.round((atual.receitas - anterior.receitas) * 100) / 100;
        let resumo;
        if (anterior.despesas === 0 && atual.despesas > 0) resumo = '🆕 Primeiro mês com despesas registradas — não havia gastos em ' + nomeMesAnt + '.';
        else if (deltaDesp < 0) resumo = '👏 Você gastou ' + formatarMoeda(Math.abs(deltaDesp)) + ' a menos que em ' + nomeMesAnt + '.';
        else if (deltaDesp > 0) resumo = '⚠️ Você gastou ' + formatarMoeda(deltaDesp) + ' a mais que em ' + nomeMesAnt + '.';
        else if (atual.despesas > 0) resumo = '⚖️ Mesmo valor de despesas que em ' + nomeMesAnt + '.';
        else resumo = '💸 Sem despesas neste mês nem em ' + nomeMesAnt + '.';
        if (deltaRec !== 0) resumo += ' Receitas ' + (deltaRec > 0 ? 'subiram ' : 'caíram ') + formatarMoeda(Math.abs(deltaRec)) + ' em relação a ' + nomeMesAnt + '.';
        conteudo.innerHTML = linhaComparacao('📉', 'Despesas', atual.despesas, anterior.despesas, true)
            + '<div style="border-top:1px solid #f3f4f6;"></div>'
            + linhaComparacao('📈', 'Receitas', atual.receitas, anterior.receitas, false)
            + '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + resumo + '</p>';
    }

    // ---------- RESUMO DO ANO (segue o ano do mês do dashboard) ----------
    // Totais do ano, médias por mês com movimento, melhor/pior mês e um
    // mini-gráfico de barras com o resultado (receitas − despesas) de cada
    // mês. Tocar numa barra abre aquele mês no dashboard.
    function calcularResumoAno(ano) {
        const porMes = [];
        let receitas = 0, despesas = 0, mesesComMovimento = 0;
        for (let m = 0; m < 12; m++) {
            const t = calcularTotaisMes(m, ano);
            const resultado = Math.round((t.receitas - t.despesas) * 100) / 100;
            porMes.push({ mes: m, receitas: t.receitas, despesas: t.despesas, resultado });
            receitas += t.receitas; despesas += t.despesas;
            if (t.receitas !== 0 || t.despesas !== 0) mesesComMovimento++;
        }
        receitas = Math.round(receitas * 100) / 100;
        despesas = Math.round(despesas * 100) / 100;
        return { ano, porMes, receitas, despesas, resultado: Math.round((receitas - despesas) * 100) / 100, mesesComMovimento };
    }
    function fraseResultado(resultado) {
        if (resultado > 0) return 'economizou ' + formatarMoeda(resultado);
        if (resultado < 0) return 'gastou ' + formatarMoeda(Math.abs(resultado)) + ' a mais do que ganhou';
        return 'receitas e despesas empatadas';
    }
    function renderizarResumoAno() {
        const conteudo = getEl('resumo-ano-conteudo');
        if (!conteudo) return;
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const abrev = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
        const r = calcularResumoAno(anoAtual);
        if (r.mesesComMovimento === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>📅 Sem movimentações em ' + r.ano + '.</p><p style="font-size:14px;color:#6b7280;">Lance transações para ver o resumo do ano aqui.</p></div>';
            return;
        }
        const comMovimento = r.porMes.filter(p => p.receitas !== 0 || p.despesas !== 0);
        let melhor = comMovimento[0], pior = comMovimento[0];
        comMovimento.forEach(p => { if (p.resultado > melhor.resultado) melhor = p; if (p.resultado < pior.resultado) pior = p; });
        const mediaReceitas = Math.round((r.receitas / r.mesesComMovimento) * 100) / 100;
        const mediaDespesas = Math.round((r.despesas / r.mesesComMovimento) * 100) / 100;
        const mediaResultado = Math.round((r.resultado / r.mesesComMovimento) * 100) / 100;
        const corResultado = r.resultado > 0 ? '#059669' : r.resultado < 0 ? '#dc2626' : '#6b7280';
        const maxAbs = Math.max.apply(null, r.porMes.map(p => Math.abs(p.resultado)).concat([0]));
        let barras = '';
        r.porMes.forEach(p => {
            const altura = maxAbs > 0 ? Math.max(4, Math.round(Math.abs(p.resultado) / maxAbs * 52)) : 4;
            const cor = p.resultado > 0 ? '#059669' : p.resultado < 0 ? '#dc2626' : '#d1d5db';
            const temMovimento = p.receitas !== 0 || p.despesas !== 0;
            barras += '<div data-ir-mes="' + p.mes + '" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;min-width:0;" title="Ver ' + meses[p.mes] + ' — ' + (temMovimento ? fraseResultado(p.resultado) : 'sem movimento') + '">'
                + '<div style="height:52px;display:flex;align-items:flex-end;"><div style="width:14px;max-width:100%;height:' + altura + 'px;background:' + cor + ';border-radius:3px 3px 0 0;"></div></div>'
                + '<span style="font-size:11px;color:#6b7280;">' + abrev[p.mes] + '</span></div>';
        });
        let destaques;
        if (r.mesesComMovimento === 1) {
            destaques = '<p style="margin:10px 0 0;font-size:14px;">📅 Só ' + meses[melhor.mes] + ' teve movimento — ' + fraseResultado(melhor.resultado) + '.</p>';
        } else {
            destaques = '<p style="margin:10px 0 0;font-size:14px;">🏆 Melhor mês: <strong>' + meses[melhor.mes] + '</strong> — ' + fraseResultado(melhor.resultado) + '.</p>'
                + '<p style="margin:6px 0 0;font-size:14px;">📉 Pior mês: <strong>' + meses[pior.mes] + '</strong> — ' + fraseResultado(pior.resultado) + '.</p>';
        }
        let resumo;
        if (r.resultado > 0) resumo = '💰 Em ' + r.ano + ' você economizou ' + formatarMoeda(r.resultado) + ' — média de ' + formatarMoeda(mediaResultado) + ' por mês.';
        else if (r.resultado < 0) resumo = '⚠️ Em ' + r.ano + ' você gastou ' + formatarMoeda(Math.abs(r.resultado)) + ' a mais do que ganhou — média de ' + formatarMoeda(Math.abs(mediaResultado)) + ' por mês.';
        else resumo = '⚖️ Em ' + r.ano + ' receitas e despesas empataram.';
        conteudo.innerHTML = '<div style="display:flex;justify-content:space-between;gap:8px;text-align:center;">'
            + '<div style="flex:1;"><div style="font-size:13px;color:#6b7280;">Receitas</div><div style="font-weight:700;color:#059669;">' + formatarMoeda(r.receitas) + '</div></div>'
            + '<div style="flex:1;"><div style="font-size:13px;color:#6b7280;">Despesas</div><div style="font-weight:700;color:#dc2626;">' + formatarMoeda(r.despesas) + '</div></div>'
            + '<div style="flex:1;"><div style="font-size:13px;color:#6b7280;">Resultado</div><div style="font-weight:700;color:' + corResultado + ';">' + formatarMoeda(r.resultado) + '</div></div></div>'
            + '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">Média por mês com movimento: receitas ' + formatarMoeda(mediaReceitas) + ' • despesas ' + formatarMoeda(mediaDespesas) + ' • resultado ' + formatarMoeda(mediaResultado) + '</p>'
            + '<div style="display:flex;gap:2px;margin-top:14px;">' + barras + '</div>'
            + destaques
            + '<p style="margin:12px 0 0;font-size:15px;font-weight:600;text-align:center;color:' + corResultado + ';">' + resumo + '</p>';
    }

    // ---------- QUANTO POSSO GASTAR POR DIA (segue o mês do dashboard) ----------
    // Mês atual: saldo projetado no fim do mês / dias restantes (inclui hoje).
    // Mês passado: média real gasta por dia (despesas do mês / dias do mês).
    // Mês futuro: saldo projetado no fim do mês / dias do mês.
    function calcularGastoDiario() {
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
        const ehMesAtual = mesAtual === hoje.getMonth() && anoAtual === hoje.getFullYear();
        const ehFuturo = anoAtual > hoje.getFullYear() || (anoAtual === hoje.getFullYear() && mesAtual > hoje.getMonth());
        const nomeMes = meses[mesAtual];
        if (ehMesAtual) {
            const diasRestantes = diasNoMes - hoje.getDate() + 1;
            const projetado = Math.round(calcularSaldoProjetado() * 100) / 100;
            return { modo: 'atual', valor: Math.round((projetado / diasRestantes) * 100) / 100, dias: diasRestantes, projetado, nomeMes, ano: anoAtual };
        }
        if (ehFuturo) {
            const projetado = Math.round(calcularSaldoProjetado() * 100) / 100;
            return { modo: 'futuro', valor: Math.round((projetado / diasNoMes) * 100) / 100, dias: diasNoMes, projetado, nomeMes, ano: anoAtual };
        }
        const despesas = calcularTotaisMes(mesAtual, anoAtual).despesas;
        return { modo: 'passado', valor: Math.round((despesas / diasNoMes) * 100) / 100, dias: diasNoMes, despesas, nomeMes, ano: anoAtual };
    }
    function renderizarGastoDiario() {
        const conteudo = getEl('gasto-diario-conteudo');
        if (!conteudo) return;
        const g = calcularGastoDiario();
        if (g.modo === 'passado') {
            if (g.despesas === 0) {
                conteudo.innerHTML = '<div class="empty-state"><p>💰 Sem despesas em ' + g.nomeMes + '.</p><p style="font-size:14px;color:#6b7280;">Nada para calcular aqui.</p></div>';
                return;
            }
            conteudo.innerHTML = '<div style="text-align:center;padding:8px 0 4px;">'
                + '<div style="font-size:32px;font-weight:800;color:#059669;">' + formatarMoeda(g.valor) + '</div>'
                + '<div style="font-size:15px;color:#374151;margin-top:4px;">por dia, em média, em ' + g.nomeMes + ' de ' + g.ano + '</div></div>'
                + '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">Despesas de ' + formatarMoeda(g.despesas) + ' divididas pelos ' + g.dias + ' dias do mês.</p>';
            return;
        }
        const rotuloPeriodo = g.modo === 'atual'
            ? (g.dias === 1 ? 'Hoje é o último dia do mês' : 'por dia até o fim de ' + g.nomeMes + ' (' + g.dias + ' dias restantes)')
            : 'por dia em ' + g.nomeMes + ' de ' + g.ano;
        if (g.projetado <= 0) {
            conteudo.innerHTML = '<div style="text-align:center;padding:8px 0 4px;">'
                + '<div style="font-size:32px;font-weight:800;color:#dc2626;">' + formatarMoeda(Math.max(0, g.valor)) + '</div>'
                + '<div style="font-size:15px;color:#374151;margin-top:4px;">' + rotuloPeriodo + '</div></div>'
                + '<p style="margin:12px 0 0;font-size:14px;color:#dc2626;text-align:center;">⚠️ O saldo projetado para o fim do mês está ' + (g.projetado === 0 ? 'zerado' : 'negativo (' + formatarMoeda(g.projetado) + ')') + ' — segure os gastos.</p>';
            return;
        }
        conteudo.innerHTML = '<div style="text-align:center;padding:8px 0 4px;">'
            + '<div style="font-size:32px;font-weight:800;color:#059669;">' + formatarMoeda(g.valor) + '</div>'
            + '<div style="font-size:15px;color:#374151;margin-top:4px;">' + rotuloPeriodo + '</div></div>'
            + '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">Com o saldo projetado de ' + formatarMoeda(g.projetado) + ' no fim do mês, dá para gastar isso por dia sem estourar.</p>';
    }

    // ---------- 🔮 SALDO NO FIM DO MÊS (segue o mês do dashboard) ----------
    // Previsão de como o mês termina, em 3 modos:
    // - mês atual: saldo projetado de hoje + fixas que ainda faltam lançar
    //   (receitas somam, despesas subtraem) - ritmo do dia a dia (média de
    //   gasto por dia até hoje x dias que ainda restam depois de hoje).
    //   É uma estimativa: o valor muda conforme novos lançamentos.
    // - mês passado: resultado real (receitas recebidas - despesas do mês).
    // - mês futuro: saldo projetado + fixas pendentes daquele mês, sem
    //   estimar ritmo (o mês ainda não começou).
    // Só lê os dados — nunca lança, altera ou apaga nada. Receitas não
    // recebidas não entram no resultado do mês passado (convenção do app).
    function calcularPrevisaoFimMes() {
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
        const ehMesAtual = mesAtual === hoje.getMonth() && anoAtual === hoje.getFullYear();
        const ehFuturo = anoAtual > hoje.getFullYear() || (anoAtual === hoje.getFullYear() && mesAtual > hoje.getMonth());
        const nomeMes = meses[mesAtual];
        const arredondar = v => Math.round(v * 100) / 100;
        if (!ehMesAtual && !ehFuturo) {
            const totais = calcularTotaisMes(mesAtual, anoAtual);
            return { modo: 'passado', resultado: arredondar(totais.receitas - totais.despesas), receitas: totais.receitas, despesas: totais.despesas, nomeMes, ano: anoAtual };
        }
        const base = arredondar(calcularSaldoProjetado());
        const fixas = calcularFixasPendentes().pendentes;
        let receitasFixas = 0, despesasFixas = 0;
        fixas.forEach(t => { if (t.tipo === 'receita') receitasFixas += Number(t.valor) || 0; else despesasFixas += Number(t.valor) || 0; });
        receitasFixas = arredondar(receitasFixas); despesasFixas = arredondar(despesasFixas);
        if (ehFuturo) {
            return { modo: 'futuro', previsao: arredondar(base + receitasFixas - despesasFixas), base, receitasFixas, despesasFixas, nomeMes, ano: anoAtual };
        }
        let despesasAteHoje = 0;
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa') return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual || d > hoje) return;
            despesasAteHoje += Number(t.valor) || 0;
        });
        const diasDecorridos = hoje.getDate();
        const mediaDiaria = arredondar(despesasAteHoje / diasDecorridos);
        const diasAposHoje = diasNoMes - hoje.getDate();
        const gastoPrevisto = arredondar(mediaDiaria * diasAposHoje);
        return { modo: 'atual', previsao: arredondar(base + receitasFixas - despesasFixas - gastoPrevisto), base, receitasFixas, despesasFixas, mediaDiaria, diasAposHoje, gastoPrevisto, despesasAteHoje: arredondar(despesasAteHoje), nomeMes, ano: anoAtual };
    }
    function linhaPrevisao(icone, rotulo, valor, cor) {
        return '<div style="display:flex;justify-content:space-between;gap:8px;font-size:14px;padding:5px 0;"><span>' + icone + ' ' + rotulo + '</span><span style="font-weight:700;color:' + (cor || '#374151') + ';white-space:nowrap;">' + valor + '</span></div>';
    }
    function renderizarPrevisaoFimMes() {
        const conteudo = getEl('previsao-fim-mes-conteudo');
        if (!conteudo) return;
        const p = calcularPrevisaoFimMes();
        if (p.modo === 'passado') {
            const cor = p.resultado >= 0 ? '#059669' : '#dc2626';
            const veredito = p.resultado > 0
                ? 'Você terminou ' + p.nomeMes + ' sobrando ' + formatarMoeda(p.resultado) + '. 🎉'
                : p.resultado < 0
                    ? 'Você terminou ' + p.nomeMes + ' no vermelho: ' + formatarMoeda(p.resultado) + '.'
                    : 'Você terminou ' + p.nomeMes + ' zerado.';
            conteudo.innerHTML = '<div style="text-align:center;padding:8px 0 4px;">'
                + '<div style="font-size:32px;font-weight:800;color:' + cor + ';">' + formatarMoeda(p.resultado) + '</div>'
                + '<div style="font-size:15px;color:#374151;margin-top:4px;">resultado de ' + p.nomeMes + ' de ' + p.ano + '</div></div>'
                + linhaPrevisao('📈', 'Receitas recebidas', formatarMoeda(p.receitas), '#059669')
                + linhaPrevisao('📉', 'Despesas', '− ' + formatarMoeda(p.despesas), '#dc2626')
                + '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + veredito + '</p>';
            return;
        }
        const cor = p.previsao >= 0 ? '#059669' : '#dc2626';
        const rotulo = p.modo === 'atual' ? 'previsão para o fim de ' + p.nomeMes : 'previsão para ' + p.nomeMes + ' de ' + p.ano;
        let html = '<div style="text-align:center;padding:8px 0 4px;">'
            + '<div style="font-size:32px;font-weight:800;color:' + cor + ';">' + formatarMoeda(p.previsao) + '</div>'
            + '<div style="font-size:15px;color:#374151;margin-top:4px;">' + rotulo + '</div></div>';
        html += linhaPrevisao('💰', 'Saldo projetado hoje', formatarMoeda(p.base));
        if (p.receitasFixas > 0 || p.despesasFixas > 0) {
            const partes = [];
            if (p.receitasFixas > 0) partes.push('+ ' + formatarMoeda(p.receitasFixas));
            if (p.despesasFixas > 0) partes.push('− ' + formatarMoeda(p.despesasFixas));
            html += linhaPrevisao('🔁', 'Fixas que faltam lançar', partes.join('  '));
        } else {
            html += linhaPrevisao('🔁', 'Fixas que faltam lançar', 'nenhuma', '#6b7280');
        }
        let rodape;
        if (p.modo === 'atual') {
            if (p.despesasAteHoje > 0) {
                html += linhaPrevisao('📈', 'Ritmo: ' + formatarMoeda(p.mediaDiaria) + '/dia × ' + p.diasAposHoje + (p.diasAposHoje === 1 ? ' dia' : ' dias'), '− ' + formatarMoeda(p.gastoPrevisto), '#dc2626');
            } else {
                html += linhaPrevisao('📈', 'Ritmo do dia a dia', 'sem gastos até aqui', '#6b7280');
            }
            rodape = p.previsao > 0
                ? '🎉 Se mantiver o ritmo, você termina ' + p.nomeMes + ' com ' + formatarMoeda(p.previsao) + '.'
                : p.previsao < 0
                    ? '⚠️ Se mantiver o ritmo, você termina ' + p.nomeMes + ' com ' + formatarMoeda(p.previsao) + ' — segure os gastos.'
                    : 'Você termina ' + p.nomeMes + ' zerado, se mantiver o ritmo.';
            rodape += ' É uma estimativa — muda conforme você lança gastos e receitas.';
        } else {
            rodape = p.previsao < 0
                ? '⚠️ Previsão negativa para ' + p.nomeMes + ' — revise as fixas do mês.'
                : 'Previsão só com o que já está marcado e as fixas — o mês ainda nem começou.';
        }
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + rodape + '</p>';
        conteudo.innerHTML = html;
    }

    // ---------- CALENDÁRIO DE GASTOS DO MÊS (segue o mês do dashboard) ----------
    // Grade do mês exibido: cada dia com despesa ganha um fundo vermelho cuja
    // intensidade acompanha o valor gasto (o dia mais caro é o mais forte);
    // dia só com receita ganha um fundo verde claro com um pontinho; hoje tem
    // contorno. Tocar num dia com movimentação abre a tela Transações
    // filtrada naquele dia (filtroDiaTransacao). Receita não recebida não
    // entra no total do dia (convenção do app).
    function calcularCalendarioMes() {
        const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
        const primeiroDiaSemana = new Date(anoAtual, mesAtual, 1).getDay();
        const porDia = {};
        transacoes.forEach(t => {
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual) return;
            if (t.transferencia) return; // transferência não é receita nem despesa
            if (t.tipo === 'receita' && t.recebido === false) return; // não recebida não conta
            const dia = d.getDate();
            if (!porDia[dia]) porDia[dia] = { despesas: 0, receitas: 0, qtd: 0 };
            if (t.tipo === 'receita') porDia[dia].receitas += Number(t.valor) || 0;
            else porDia[dia].despesas += Number(t.valor) || 0;
            porDia[dia].qtd++;
        });
        let maxDespesa = 0; let maiorDia = 0;
        Object.keys(porDia).forEach(k => { if (porDia[k].despesas > maxDespesa) { maxDespesa = porDia[k].despesas; maiorDia = Number(k); } });
        const hoje = new Date();
        const ehMesAtual = hoje.getMonth() === mesAtual && hoje.getFullYear() === anoAtual;
        const ehMesFuturo = anoAtual > hoje.getFullYear() || (anoAtual === hoje.getFullYear() && mesAtual > hoje.getMonth());
        const ultimoDiaContado = ehMesFuturo ? 0 : (ehMesAtual ? hoje.getDate() : diasNoMes);
        let diasSemGasto = 0;
        for (let dia = 1; dia <= ultimoDiaContado; dia++) { if (!porDia[dia] || porDia[dia].despesas === 0) diasSemGasto++; }
        return { diasNoMes, primeiroDiaSemana, porDia, maxDespesa, maiorDia, diasSemGasto, ehMesAtual, hojeDia: hoje.getDate() };
    }
    function renderizarCalendarioMes() {
        const conteudo = getEl('calendario-conteudo');
        if (!conteudo) return;
        const c = calcularCalendarioMes();
        const nomeMes = new Date(anoAtual, mesAtual, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
        if (Object.keys(c.porDia).length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>📆 Nenhuma movimentação em ' + nomeMes + '.</p><p style="font-size:14px;color:#6b7280;">Lance uma receita ou despesa para ver o calendário.</p></div>';
            return;
        }
        let html = '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;">';
        ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(d => { html += '<div style="font-size:12px;font-weight:700;color:#6b7280;padding:4px 0;">' + d + '</div>'; });
        for (let i = 0; i < c.primeiroDiaSemana; i++) html += '<div></div>';
        for (let dia = 1; dia <= c.diasNoMes; dia++) {
            const info = c.porDia[dia];
            const iso = anoAtual + '-' + String(mesAtual + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
            const ehHoje = c.ehMesAtual && dia === c.hojeDia;
            const ehFuturo = c.ehMesAtual && dia > c.hojeDia;
            let estilo = 'padding:7px 0 6px;border-radius:8px;font-size:14px;';
            let titulo = dia + '/' + (mesAtual + 1) + ': sem movimentação.';
            let extra = '';
            if (info) {
                const partes = [];
                if (info.despesas > 0) partes.push('despesas ' + formatarMoeda(info.despesas));
                if (info.receitas > 0) partes.push('receitas ' + formatarMoeda(info.receitas));
                titulo = dia + '/' + (mesAtual + 1) + ': ' + partes.join(' • ') + ' (' + info.qtd + (info.qtd === 1 ? ' transação' : ' transações') + '). Toque para ver o dia.';
                if (info.despesas > 0) {
                    const intensidade = 0.10 + 0.55 * (info.despesas / (c.maxDespesa || 1));
                    estilo += 'background:rgba(220,38,38,' + intensidade.toFixed(2) + ');font-weight:700;cursor:pointer;';
                } else {
                    estilo += 'background:#ecfdf5;cursor:pointer;';
                    extra = '<div style="font-size:9px;line-height:1;color:#059669;margin-top:1px;">●</div>';
                }
            }
            if (ehHoje) estilo += 'outline:2px solid #059669;outline-offset:-2px;';
            if (ehFuturo) estilo += 'opacity:0.4;';
            html += '<div' + (info ? ' data-dia-calendario="' + iso + '"' : '') + ' style="' + estilo + '" title="' + escapar(titulo) + '">' + dia + extra + '</div>';
        }
        html += '</div>';
        let resumo = '';
        if (c.maiorDia > 0) resumo = '💸 Dia que mais gastou: ' + String(c.maiorDia).padStart(2, '0') + '/' + String(mesAtual + 1).padStart(2, '0') + ' — ' + formatarMoeda(c.maxDespesa) + '.';
        if (c.diasSemGasto > 0) resumo += (resumo ? ' ' : '') + '🟢 ' + c.diasSemGasto + (c.diasSemGasto === 1 ? ' dia sem gastar' : ' dias sem gastar') + ' neste mês.';
        if (!resumo) resumo = 'Sem despesas neste mês — só entradas. 🎉';
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + resumo + '</p>';
        conteudo.innerHTML = html;
    }

    // ---------- 🔥 SEQUÊNCIA SEM GASTAR (sempre relativo a hoje) ----------
    // Dias seguidos sem nenhuma despesa, contados de hoje para trás, mais o
    // recorde (maior sequência já registrada). Só despesas quebram a
    // sequência — receitas não. Gastos com data futura não contam (só dias
    // até hoje entram), e a janela começa na primeira transação registrada:
    // dias anteriores ao uso do app não contam, porque não foram
    // acompanhados. Só lê os dados — nunca lança, altera ou apaga nada.
    function formatarDataCurta(iso) {
        if (!iso || typeof iso !== 'string') return '';
        const partes = iso.split('-');
        return partes.length === 3 ? partes[2] + '/' + partes[1] : iso;
    }
    function calcularSequenciaSemGastar(hoje) {
        const diasComDespesa = new Set();
        let primeiraData = null;
        transacoes.forEach(t => {
            if (!t.data) return;
            const d = new Date(t.data + 'T00:00:00');
            if (isNaN(d)) return;
            if (!primeiraData || d < primeiraData) primeiraData = d;
            if (t.tipo === 'despesa' && !t.transferencia && d <= hoje) diasComDespesa.add(isoLocal(d));
        });
        if (!primeiraData) return { temDados: false, atual: 0, recorde: 0, recordeInicio: null, recordeFim: null };
        const inicio = new Date(primeiraData.getFullYear(), primeiraData.getMonth(), primeiraData.getDate());
        const fim = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
        // Sequência atual: volta de hoje para trás enquanto não houver despesa.
        let atual = 0;
        const cursor = new Date(fim);
        while (cursor >= inicio && !diasComDespesa.has(isoLocal(cursor))) { atual++; cursor.setDate(cursor.getDate() - 1); }
        // Recorde: maior corrida de dias sem despesa entre o início e hoje.
        let recorde = 0, recordeInicio = null, recordeFim = null, corrida = 0, corridaInicio = null;
        const dia = new Date(inicio);
        while (dia <= fim) {
            if (!diasComDespesa.has(isoLocal(dia))) {
                if (corrida === 0) corridaInicio = new Date(dia);
                corrida++;
                if (corrida > recorde) { recorde = corrida; recordeInicio = corridaInicio; recordeFim = new Date(dia); }
            } else corrida = 0;
            dia.setDate(dia.getDate() + 1);
        }
        return { temDados: true, atual, recorde, recordeInicio: recordeInicio ? isoLocal(recordeInicio) : null, recordeFim: recordeFim ? isoLocal(recordeFim) : null };
    }
    function renderizarSequenciaSemGastar() {
        const el = getEl('sequencia-conteudo');
        if (!el) return;
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const s = calcularSequenciaSemGastar(hoje);
        if (!s.temDados) {
            el.innerHTML = '<div class="empty-state"><p>🔥 Nenhuma sequência ainda.</p><p style="font-size:14px;color:#6b7280;">Lance seus gastos e comece sua sequência sem gastar!</p></div>';
            return;
        }
        const plural = n => n === 1 ? 'dia' : 'dias';
        let html = '<div style="text-align:center;padding:8px 0 4px;">';
        html += '<div style="font-size:42px;font-weight:800;line-height:1;color:' + (s.atual > 0 ? '#ea580c' : '#6b7280') + ';">' + (s.atual > 0 ? '🔥 ' : '') + s.atual + '</div>';
        html += '<div style="font-size:14px;color:#6b7280;margin-top:4px;">' + plural(s.atual) + ' seguidos sem gastar</div></div>';
        let msg = '';
        if (s.atual === 0) msg = 'Você gastou hoje — amanhã é um novo dia para recomeçar! 💪';
        else if (s.atual === 1) msg = 'Bom começo! Um dia sem gastar já conta. 🎉';
        else if (s.atual >= s.recorde) msg = '🏆 Você está no seu recorde! Segure mais um dia para superá-lo!';
        else msg = 'Continue assim! Faltam ' + (s.recorde - s.atual) + ' ' + plural(s.recorde - s.atual) + ' para bater seu recorde de ' + s.recorde + ' ' + plural(s.recorde) + '.';
        html += '<p style="margin:10px 0 0;font-size:14px;color:#374151;text-align:center;">' + msg + '</p>';
        if (s.recorde > 0) {
            html += '<p style="margin:8px 0 0;font-size:13px;color:#6b7280;text-align:center;">🏆 Recorde: ' + s.recorde + ' ' + plural(s.recorde) + ' (' + formatarDataCurta(s.recordeInicio) + ' a ' + formatarDataCurta(s.recordeFim) + ')</p>';
        }
        el.innerHTML = html;
    }

    // ---------- 🗓️ GASTOS POR DIA DA SEMANA (segue o mês do dashboard) ----------
    // Soma as despesas do mês exibido por dia da semana (segunda a domingo):
    // barras com o valor de cada dia, o dia campeão em destaque com 👑 e o
    // peso do fim de semana no resumo. Só lê os dados — nunca lança, altera
    // ou apaga nada. Só despesas contam; receitas (recebidas ou não) não
    // entram. Os nomes dos dias são constantes do código, nunca vêm dos
    // dados, então não há texto de usuário para escapar aqui.
    const DIAS_SEMANA = [
        { curto: 'seg', nome: 'segunda-feira', em: 'às segundas-feiras' },
        { curto: 'ter', nome: 'terça-feira', em: 'às terças-feiras' },
        { curto: 'qua', nome: 'quarta-feira', em: 'às quartas-feiras' },
        { curto: 'qui', nome: 'quinta-feira', em: 'às quintas-feiras' },
        { curto: 'sex', nome: 'sexta-feira', em: 'às sextas-feiras' },
        { curto: 'sáb', nome: 'sábado', em: 'aos sábados' },
        { curto: 'dom', nome: 'domingo', em: 'aos domingos' }
    ];
    function calcularGastosPorDiaSemana() {
        const porDia = DIAS_SEMANA.map(() => ({ total: 0, qtd: 0 }));
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa') return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual) return;
            const idx = (d.getDay() + 6) % 7; // domingo (0) vira 6; segunda (1) vira 0
            porDia[idx].total = Math.round((porDia[idx].total + (Number(t.valor) || 0)) * 100) / 100;
            porDia[idx].qtd++;
        });
        const total = Math.round(porDia.reduce((s, p) => s + p.total, 0) * 100) / 100;
        // Empate no maior valor: vence o primeiro dia na ordem seg→dom.
        let maxIdx = 0;
        porDia.forEach((p, i) => { if (p.total > porDia[maxIdx].total) maxIdx = i; });
        // Quantas vezes o dia campeão cai no mês exibido (para a média por dia).
        const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
        let ocorrenciasMax = 0;
        for (let dia = 1; dia <= diasNoMes; dia++) {
            if ((new Date(anoAtual, mesAtual, dia).getDay() + 6) % 7 === maxIdx) ocorrenciasMax++;
        }
        const fimSemana = Math.round((porDia[5].total + porDia[6].total) * 100) / 100;
        return { porDia, total, maxIdx, ocorrenciasMax, fimSemana };
    }
    function renderizarGastosPorDiaSemana() {
        const conteudo = getEl('dia-semana-conteudo');
        if (!conteudo) return;
        const c = calcularGastosPorDiaSemana();
        if (c.total <= 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>💸 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Seus gastos por dia da semana vão aparecer aqui.</p></div>';
            return;
        }
        const max = c.porDia[c.maxIdx].total;
        let html = '<div style="display:flex;align-items:flex-end;gap:4px;">';
        c.porDia.forEach((p, i) => {
            const ehMax = i === c.maxIdx;
            const altura = p.total > 0 ? Math.max(4, Math.round((p.total / max) * 84)) : 2;
            const cor = p.total > 0 ? (ehMax ? '#dc2626' : 'rgba(220,38,38,' + (0.30 + 0.60 * (p.total / max)).toFixed(2) + ')') : '#e5e7eb';
            const titulo = DIAS_SEMANA[i].curto + ': ' + formatarMoeda(p.total) + ' em ' + p.qtd + (p.qtd === 1 ? ' compra' : ' compras') + '.';
            html += '<div style="flex:1;min-width:0;text-align:center;">'
                + '<div style="font-size:12px;line-height:1;height:14px;">' + (ehMax ? '👑' : '') + '</div>'
                + '<div style="font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;">' + formatarMoedaCurto(p.total) + '</div>'
                + '<div style="display:flex;align-items:flex-end;justify-content:center;height:88px;margin-top:4px;"><div title="' + titulo + '" style="width:70%;height:' + altura + 'px;background:' + cor + ';border-radius:4px 4px 0 0;"></div></div>'
                + '<div style="font-size:12px;font-weight:' + (ehMax ? '700' : '400') + ';color:#6b7280;margin-top:4px;">' + DIAS_SEMANA[i].curto + '</div></div>';
        });
        html += '</div>';
        const m = c.porDia[c.maxIdx];
        const mediaMax = c.ocorrenciasMax > 0 ? Math.round((m.total / c.ocorrenciasMax) * 100) / 100 : 0;
        const pctFds = c.total > 0 ? Math.round((c.fimSemana / c.total) * 100) : 0;
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">💸 Você gasta mais ' + DIAS_SEMANA[c.maxIdx].em + ': ' + formatarMoeda(m.total) + ' em ' + m.qtd + (m.qtd === 1 ? ' compra' : ' compras') + ' (média de ' + formatarMoeda(mediaMax) + ' por ' + DIAS_SEMANA[c.maxIdx].nome + ').</p>'
            + '<p style="margin:6px 0 0;font-size:14px;color:#6b7280;text-align:center;">🎉 Fim de semana (sáb + dom): ' + formatarMoeda(c.fimSemana) + ' — ' + pctFds + '% das despesas do mês.</p>';
        conteudo.innerHTML = html;
    }

    // ---------- 📊 GASTOS POR SEMANA DO MÊS (segue o mês do dashboard) ----------
    // Divide as despesas do mês exibido em semanas fixas (1–7, 8–14, 15–21,
    // 22–28 e 29 até o último dia): barras com o valor de cada semana, a
    // mais cara em destaque com 👑 e a semana atual marcada com "esta
    // semana" quando o mês exibido é o mês de hoje. Tocar numa semana abre
    // a tela Transações filtrada àquele intervalo, só despesas. Só lê os
    // dados — nunca lança, altera ou apaga nada. Só despesas contam;
    // receitas (recebidas ou não) não entram. Os rótulos são constantes do
    // código, nunca vêm dos dados, então não há texto de usuário para
    // escapar aqui.
    function calcularGastosPorSemanaMes() {
        const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
        const faixas = [
            { inicio: 1, fim: 7 },
            { inicio: 8, fim: 14 },
            { inicio: 15, fim: 21 },
            { inicio: 22, fim: 28 }
        ];
        if (diasNoMes >= 29) faixas.push({ inicio: 29, fim: diasNoMes });
        const porSemana = faixas.map(f => ({ inicio: f.inicio, fim: f.fim, total: 0, qtd: 0 }));
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa') return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual) return;
            const idx = Math.min(porSemana.length - 1, Math.floor((d.getDate() - 1) / 7));
            porSemana[idx].total = Math.round((porSemana[idx].total + (Number(t.valor) || 0)) * 100) / 100;
            porSemana[idx].qtd++;
        });
        const total = Math.round(porSemana.reduce((s, p) => s + p.total, 0) * 100) / 100;
        // Empate na semana mais cara: vence a primeira.
        let maxIdx = 0;
        porSemana.forEach((p, i) => { if (p.total > porSemana[maxIdx].total) maxIdx = i; });
        // Semana que contém hoje, só quando o mês exibido é o mês atual.
        const hoje = new Date();
        const semanaAtual = (hoje.getMonth() === mesAtual && hoje.getFullYear() === anoAtual)
            ? Math.min(porSemana.length - 1, Math.floor((hoje.getDate() - 1) / 7)) : -1;
        return { porSemana, total, maxIdx, semanaAtual };
    }
    function renderizarGastosPorSemanaMes() {
        const conteudo = getEl('semanas-mes-conteudo');
        if (!conteudo) return;
        const c = calcularGastosPorSemanaMes();
        if (c.total <= 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>💸 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Seus gastos por semana vão aparecer aqui.</p></div>';
            return;
        }
        const max = c.porSemana[c.maxIdx].total;
        const iso = (dia) => anoAtual + '-' + String(mesAtual + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
        let html = '<div style="display:flex;align-items:flex-end;gap:4px;">';
        c.porSemana.forEach((p, i) => {
            const ehMax = i === c.maxIdx;
            const ehAtual = i === c.semanaAtual;
            const altura = p.total > 0 ? Math.max(4, Math.round((p.total / max) * 84)) : 2;
            const cor = p.total > 0 ? (ehMax ? '#dc2626' : 'rgba(220,38,38,' + (0.30 + 0.60 * (p.total / max)).toFixed(2) + ')') : '#e5e7eb';
            const titulo = 'Semana ' + (i + 1) + ' (' + p.inicio + '–' + p.fim + '): ' + formatarMoeda(p.total) + ' em ' + p.qtd + (p.qtd === 1 ? ' compra' : ' compras') + '. Toque para ver as despesas.';
            html += '<div data-semana-filtro="' + (i + 1) + '" data-inicio="' + iso(p.inicio) + '" data-fim="' + iso(p.fim) + '" style="flex:1;min-width:0;text-align:center;cursor:pointer;' + (ehAtual ? 'outline:2px solid #059669;outline-offset:2px;border-radius:8px;' : '') + '" title="' + titulo + '">'
                + '<div style="font-size:12px;line-height:1;height:14px;">' + (ehMax ? '👑' : '') + '</div>'
                + '<div style="font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;">' + formatarMoedaCurto(p.total) + '</div>'
                + '<div style="display:flex;align-items:flex-end;justify-content:center;height:88px;margin-top:4px;"><div style="width:70%;height:' + altura + 'px;background:' + cor + ';border-radius:4px 4px 0 0;"></div></div>'
                + '<div style="font-size:12px;font-weight:' + (ehMax ? '700' : '400') + ';color:#6b7280;margin-top:4px;">Sem ' + (i + 1) + '</div>'
                + '<div style="font-size:11px;color:#9ca3af;">(' + p.inicio + '–' + p.fim + ')</div>'
                + (ehAtual ? '<div style="font-size:10px;font-weight:700;color:#059669;">esta semana</div>' : '<div style="font-size:10px;height:13px;"></div>')
                + '</div>';
        });
        html += '</div>';
        const m = c.porSemana[c.maxIdx];
        const pctMax = c.total > 0 ? Math.round((m.total / c.total) * 100) : 0;
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">📊 A semana mais cara foi a ' + (c.maxIdx + 1) + 'ª (' + m.inicio + ' a ' + m.fim + '), com ' + formatarMoeda(m.total) + ' (' + pctMax + '% das despesas do mês).</p>';
        if (c.semanaAtual >= 0) {
            const atual = c.porSemana[c.semanaAtual];
            html += '<p style="margin:6px 0 0;font-size:14px;color:#6b7280;text-align:center;">🗓️ Nesta semana você já gastou ' + formatarMoeda(atual.total) + '.</p>';
        }
        conteudo.innerHTML = html;
    }

    // ---------- PREÇO SUBIU? (segue o mês do dashboard) ----------
    // Para cada descrição comprada no mês exibido, compara o valor mais
    // recente do mês com o valor mais recente de um mês anterior: se ficou
    // mais caro, mostra quanto subiu (R$ e %) e quanto isso pesa no mês
    // (diferença × vezes que o item foi comprado no mês). Descrições iguais
    // sem acento e sem maiúsculas contam como o mesmo item; sem descrição
    // não dá para comparar, então o lançamento é ignorado. Só lê os dados
    // — nunca lança, altera ou apaga nada. Tocar num item abre a tela
    // Transações já filtrada por ele (reusa data-busca-porquinho); o botão
    // 📊 de cada linha abre o histórico de preço do item, mês a mês, até o
    // mês exibido (valor mais recente de cada mês, quantidade de compras e
    // variação contra o mês anterior) — só um aberto por vez, e trocar de
    // mês fecha o histórico (atualizarTudo zera historicoPrecoAberto).
    function calcularPrecosSubiram() {
        const chaveMes = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        const mesExibido = anoAtual + '-' + String(mesAtual + 1).padStart(2, '0');
        const grupos = {};
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa') return;
            const desc = String(t.descricao || '').trim();
            if (!desc) return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d)) return;
            const chave = normalizarTexto(desc);
            if (!grupos[chave]) grupos[chave] = { ocorrencias: [] };
            grupos[chave].ocorrencias.push({ valor: Number(t.valor) || 0, data: t.data, mes: chaveMes(d), desc });
        });
        const aumentos = [];
        let comparaveis = 0;
        Object.values(grupos).forEach(g => {
            const noMes = g.ocorrencias.filter(o => o.mes === mesExibido).sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0);
            if (noMes.length === 0) return;
            const anteriores = g.ocorrencias.filter(o => o.mes < mesExibido).sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0);
            if (anteriores.length === 0) return;
            comparaveis++;
            const atual = noMes[noMes.length - 1];
            const anterior = anteriores[anteriores.length - 1];
            if (atual.valor <= anterior.valor) return;
            const diff = Math.round((atual.valor - anterior.valor) * 100) / 100;
            const pct = anterior.valor > 0 ? Math.round((diff / anterior.valor) * 100) : null;
            const extraMes = Math.round(diff * noMes.length * 100) / 100;
            aumentos.push({ nome: atual.desc, anterior: anterior.valor, atual: atual.valor, dataAtual: atual.data, dataAnterior: anterior.data, qtdMes: noMes.length, diff, pct, extraMes });
        });
        aumentos.sort((a, b) => b.extraMes - a.extraMes || (b.pct || 0) - (a.pct || 0) || a.nome.localeCompare(b.nome));
        const totalExtra = Math.round(aumentos.reduce((s, a) => s + a.extraMes, 0) * 100) / 100;
        return { aumentos, totalExtra, comparaveis };
    }
    // Histórico de preço de um item (chave normalizada): uma entrada por
    // mês em que foi comprado, até o mês exibido inclusive, em ordem
    // cronológica — preço mais recente do mês e quantidade de compras.
    // Mesma regra de agrupamento do card (normalizarTexto) e só despesas.
    function calcularHistoricoPreco(chave) {
        const chaveMes = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        const mesExibido = anoAtual + '-' + String(mesAtual + 1).padStart(2, '0');
        const mesesCurto = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
        const porMes = {};
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa') return;
            const desc = String(t.descricao || '').trim();
            if (!desc || normalizarTexto(desc) !== chave) return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d)) return;
            const m = chaveMes(d);
            if (m > mesExibido) return;
            if (!porMes[m]) porMes[m] = [];
            porMes[m].push({ valor: Number(t.valor) || 0, data: t.data });
        });
        return Object.keys(porMes).sort().map(m => {
            const lista = porMes[m].sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0);
            const partes = m.split('-');
            return { mes: m, rotulo: mesesCurto[parseInt(partes[1], 10) - 1] + '/' + partes[0], preco: lista[lista.length - 1].valor, qtd: lista.length };
        });
    }
    function renderizarPrecosSubiram() {
        const conteudo = getEl('precos-subiram-conteudo');
        if (!conteudo) return;
        const c = calcularPrecosSubiram();
        if (c.comparaveis === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>🔍 Ainda sem comparações de preço.</p><p style="font-size:14px;color:#6b7280;">Quando você comprar o mesmo item em outro mês, o preço aparece aqui.</p></div>';
            return;
        }
        if (c.aumentos.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>✅ Nenhum preço subiu.</p><p style="font-size:14px;color:#6b7280;">Os itens que você compra todo mês estão no mesmo preço — ou mais baratos.</p></div>';
            return;
        }
        const fmtDia = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
        const top = c.aumentos.slice(0, 5);
        let html = '';
        top.forEach((a, i) => {
            const borda = i < top.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            const selo = a.pct === null ? 'era grátis' : '+' + a.pct + '%';
            const chave = normalizarTexto(a.nome);
            const aberto = historicoPrecoAberto === chave;
            html += '<div style="' + borda + '">'
                + '<div data-busca-porquinho="' + escapar(a.nome) + '" style="display:flex;align-items:center;gap:10px;padding:10px 0;cursor:pointer;" title="Ver transações de ' + escapar(a.nome) + '">'
                + '<div style="min-width:0;flex:1;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(a.nome) + '</div>'
                + '<div style="font-size:12px;color:#6b7280;">em ' + fmtDia(a.dataAtual) + ' (antes ' + fmtDia(a.dataAnterior) + ')' + (a.qtdMes > 1 ? ' • ' + a.qtdMes + '× neste mês' : '') + '</div></div>'
                + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;">' + formatarMoeda(a.anterior) + ' → ' + formatarMoeda(a.atual) + '</div>'
                + '<div style="font-size:12px;font-weight:700;color:#dc2626;">' + selo + ' • +' + formatarMoeda(a.extraMes) + '/mês</div></div>'
                + '<button data-historico-preco="' + escapar(chave) + '" style="flex-shrink:0;background:none;border:none;font-size:16px;cursor:pointer;padding:4px;" title="Ver histórico de preço de ' + escapar(a.nome) + '">' + (aberto ? '📊 ▲' : '📊') + '</button>'
                + '</div>';
            if (aberto) {
                const hist = calcularHistoricoPreco(chave);
                const maxPreco = Math.max.apply(null, hist.map(h => h.preco).concat([0]));
                html += '<div style="padding:2px 0 10px 0;">'
                    + '<div style="font-size:12px;font-weight:700;color:#6b7280;margin:2px 0 4px;">📊 Histórico de preço</div>';
                hist.forEach((h, j) => {
                    const larg = maxPreco > 0 ? Math.max(Math.round(h.preco / maxPreco * 100), 2) : 2;
                    let variacao;
                    if (j === 0) variacao = '<span style="color:#6b7280;">—</span>';
                    else {
                        const ant = hist[j - 1].preco;
                        if (h.preco === ant) variacao = '<span style="color:#6b7280;">—</span>';
                        else if (ant === 0) variacao = '<span style="color:#dc2626;font-weight:700;">era grátis</span>';
                        else {
                            const p = Math.round((h.preco - ant) / ant * 100);
                            variacao = h.preco > ant
                                ? '<span style="color:#dc2626;font-weight:700;">▲ +' + p + '%</span>'
                                : '<span style="color:#059669;font-weight:700;">▼ −' + Math.abs(p) + '%</span>';
                        }
                    }
                    html += '<div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13px;">'
                        + '<span style="width:62px;flex-shrink:0;color:#6b7280;">' + h.rotulo + '</span>'
                        + '<span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(h.preco) + '</span>'
                        + '<span style="color:#6b7280;flex-shrink:0;">' + h.qtd + '×</span>'
                        + '<span style="flex:1;height:8px;background:#f3f4f6;border-radius:4px;overflow:hidden;"><span style="display:block;height:100%;width:' + larg + '%;background:#059669;border-radius:4px;"></span></span>'
                        + '<span style="flex-shrink:0;">' + variacao + '</span></div>';
                });
                html += '</div>';
            }
            html += '</div>';
        });
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">💸 Esses aumentos custam ' + formatarMoeda(c.totalExtra) + ' a mais neste mês.</p>';
        if (c.aumentos.length > 5) html += '<p style="margin:6px 0 0;font-size:13px;color:#6b7280;text-align:center;">E mais ' + (c.aumentos.length - 5) + ' aumento(s) menor(es).</p>';
        conteudo.innerHTML = html;
    }

    // ---------- GASTOS POR CONTA (segue o mês do dashboard) ----------
    // Soma as despesas do mês exibido por conta (inclui cartões de crédito)
    // e mostra de onde o dinheiro saiu: barra com a fatia de cada conta no
    // total de despesas, valor e quantidade de compras. Tocar numa conta
    // abre a tela Transações já filtrada por ela (só as despesas do mês).
    // Transações cuja conta foi excluída aparecem agrupadas como "Conta
    // removida" — sem clique, porque o filtro por conta não aceita uma conta
    // que não existe mais. Só lê os dados, não lança/altera/apaga nada.
    function calcularGastosPorConta() {
        const porConta = {};
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa') return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mesAtual || d.getFullYear() !== anoAtual) return;
            const conta = contas.find(c => c.id === t.contaId);
            const chave = conta ? conta.id : 'removida';
            if (!porConta[chave]) porConta[chave] = { contaId: conta ? conta.id : null, nome: conta ? (conta.nome || 'Conta') : 'Conta removida', tipo: conta ? conta.tipo : 'removida', total: 0, qtd: 0 };
            porConta[chave].total = Math.round((porConta[chave].total + (Number(t.valor) || 0)) * 100) / 100;
            porConta[chave].qtd++;
        });
        const lista = Object.values(porConta).sort((a, b) => b.total - a.total || (a.nome || '').localeCompare(b.nome || ''));
        const total = Math.round(lista.reduce((s, p) => s + p.total, 0) * 100) / 100;
        return { lista, total };
    }
    function renderizarGastosPorConta() {
        const conteudo = getEl('gastos-conta-conteudo');
        if (!conteudo) return;
        const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        const nomeMes = meses[mesAtual];
        const r = calcularGastosPorConta();
        if (r.total <= 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>💸 Nenhuma despesa este mês.</p><p style="font-size:14px;color:#6b7280;">Seus gastos por conta vão aparecer aqui.</p></div>';
            return;
        }
        let html = '';
        r.lista.forEach((p, i) => {
            const pct = Math.round((p.total / r.total) * 100);
            const contaDoGasto = p.contaId ? contas.find(c => c.id === p.contaId) : null;
            const icone = p.tipo === 'removida' ? '🗑️' : iconeContaHTML(contaDoGasto || { nome: p.nome, tipo: p.tipo });
            const borda = i < r.lista.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            const clicavel = p.contaId ? ' data-conta-filtro="' + escapar(p.contaId) + '" style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + 'cursor:pointer;" title="Ver despesas desta conta"' : ' style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + '"';
            html += '<div' + clicavel + '>'
                + '<span style="font-size:22px;display:flex;align-items:center;">' + icone + '</span>'
                + '<div style="flex:1;min-width:0;"><div style="display:flex;justify-content:space-between;gap:8px;"><span style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(p.nome) + '</span><span style="font-weight:700;flex-shrink:0;">' + formatarMoeda(p.total) + '</span></div>'
                + '<div style="height:8px;background:#f3f4f6;border-radius:4px;margin-top:6px;overflow:hidden;"><div style="height:100%;width:' + Math.max(pct, 2) + '%;background:' + (p.tipo === 'credito' ? '#3b82f6' : '#059669') + ';border-radius:4px;"></div></div>'
                + '<div style="font-size:13px;color:#6b7280;margin-top:4px;">' + pct + '% das despesas • ' + p.qtd + (p.qtd === 1 ? ' compra' : ' compras') + '</div></div></div>';
        });
        const maior = r.lista[0];
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">💸 Maior saída em ' + nomeMes + ': ' + escapar(maior.nome) + ' — ' + formatarMoeda(maior.total) + ' (' + Math.round((maior.total / r.total) * 100) + '% das despesas).</p>';
        conteudo.innerHTML = html;
    }

    // ---------- PRÓXIMOS VENCIMENTOS (sempre em relação a hoje, não ao mês exibido) ----------
    // Junta o próximo vencimento de cada cartão de crédito (com a fatura do mês
    // atual, seguindo a convenção do app) e as parcelas de empréstimos vencidas
    // ou a vencer nos próximos 30 dias. Tocar num item abre o cartão ou a
    // seção de empréstimos.
    function proximoVencimentoCartao(diaVencimento) {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        let dia = parseInt(diaVencimento, 10);
        if (!dia || dia < 1) dia = 10;
        if (dia > 31) dia = 31;
        let ano = hoje.getFullYear(); let mes = hoje.getMonth();
        let data = new Date(ano, mes, Math.min(dia, new Date(ano, mes + 1, 0).getDate()));
        if (data < hoje) {
            if (mes === 11) { mes = 0; ano += 1; } else { mes += 1; }
            data = new Date(ano, mes, Math.min(dia, new Date(ano, mes + 1, 0).getDate()));
        }
        return data;
    }
    function faturaCartaoMes(cartaoId, mes, ano) {
        return transacoes.filter(t => t.tipo === 'despesa' && t.contaId === cartaoId && (() => { const d = new Date((t.data || '') + 'T00:00:00'); return !isNaN(d) && d.getMonth() === mes && d.getFullYear() === ano; })()).reduce((s, t) => s + (Number(t.valor) || 0), 0);
    }
    function calcularProximosVencimentos() {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const limite = new Date(hoje); limite.setDate(limite.getDate() + 30);
        const itens = [];
        contas.filter(c => c.tipo === 'credito').forEach(cartao => {
            const data = proximoVencimentoCartao(cartao.diaVencimento);
            const fatura = Math.round(faturaCartaoMes(cartao.id, hoje.getMonth(), hoje.getFullYear()) * 100) / 100;
            itens.push({ tipo: 'cartao', id: cartao.id, nome: cartao.nome || 'Cartão', rotuloValor: 'Fatura', valor: fatura, data, aPagar: true });
        });
        emprestimos.forEach(e => {
            (e.parcelas || []).forEach((p, i) => {
                if (!p || p.status === 'pago' || !p.vencimento) return;
                const data = new Date(p.vencimento + 'T00:00:00');
                if (isNaN(data) || data > limite) return;
                const aReceber = e.tipo === 'emprestei';
                itens.push({ tipo: 'emprestimo', id: e.id, nome: 'Parcela ' + (p.numero || (i + 1)) + 'ª — ' + (e.nome || 'Empréstimo'), rotuloValor: aReceber ? 'A receber' : 'A pagar', valor: Math.round((Number(p.valor) || 0) * 100) / 100, data, aPagar: !aReceber });
            });
        });
        itens.sort((a, b) => a.data - b.data || (a.tipo === 'cartao' ? -1 : 1));
        return itens;
    }
    function rotuloVencimento(data) {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const diff = Math.round((data - hoje) / 86400000);
        const dataFmt = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        if (diff === 0) return { texto: 'Vence hoje • ' + dataFmt, urgente: true };
        if (diff === 1) return { texto: 'Vence amanhã • ' + dataFmt, urgente: true };
        if (diff < 0) return { texto: 'Vencida há ' + Math.abs(diff) + (Math.abs(diff) === 1 ? ' dia' : ' dias') + ' • ' + dataFmt, urgente: true };
        return { texto: 'Vence em ' + diff + ' dias • ' + dataFmt, urgente: diff <= 7 };
    }
    function renderizarVencimentos() {
        const conteudo = getEl('vencimentos-conteudo');
        if (!conteudo) return;
        const itens = calcularProximosVencimentos();
        if (itens.length === 0) {
            const temFonte = contas.some(c => c.tipo === 'credito') || emprestimos.length > 0;
            conteudo.innerHTML = '<div class="empty-state"><p>🎉 Nenhum vencimento nos próximos 30 dias.</p>' + (temFonte ? '' : '<p style="font-size:14px;color:#6b7280;">Cadastre um cartão ou um empréstimo para ver os vencimentos aqui.</p>') + '</div>' + renderizarCalendarioVencimentos();
            return;
        }
        const visiveis = itens.slice(0, 5);
        let html = '';
        visiveis.forEach((item, i) => {
            const rotulo = rotuloVencimento(item.data);
            const borda = i < visiveis.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            const icone = item.tipo === 'cartao' ? '💳' : (item.aPagar ? '📤' : '📥');
            html += '<div data-vencimento="' + item.tipo + ':' + escapar(item.id) + '" style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + 'cursor:pointer;" title="Abrir">'
                + '<span style="font-size:22px;">' + icone + '</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(item.nome) + '</div>'
                + '<div style="font-size:13px;font-weight:600;color:' + (rotulo.urgente ? '#dc2626' : '#6b7280') + ';">' + rotulo.texto + '</div></div>'
                + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;">' + formatarMoeda(item.valor) + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + item.rotuloValor + '</div></div></div>';
        });
        if (itens.length > visiveis.length) {
            html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">+ ' + (itens.length - visiveis.length) + ' outro(s) vencimento(s) por vir.</p>';
        }
        const totalPagar = Math.round(itens.filter(x => x.aPagar).reduce((s, x) => s + x.valor, 0) * 100) / 100;
        const totalReceber = Math.round(itens.filter(x => !x.aPagar).reduce((s, x) => s + x.valor, 0) * 100) / 100;
        let resumo = '';
        if (totalPagar > 0) resumo += '💰 Total a pagar nos próximos vencimentos: ' + formatarMoeda(totalPagar) + '.';
        if (totalReceber > 0) resumo += (resumo ? ' ' : '') + '📥 A receber: ' + formatarMoeda(totalReceber) + '.';
        if (resumo) html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + resumo + '</p>';
        conteudo.innerHTML = html + renderizarCalendarioVencimentos();
    }
    // ---------- CALENDÁRIO DE VENCIMENTOS (ideia 35) ----------
    // Grade do mês exibido com o total a pagar (vermelho) e a receber
    // (verde) em cada dia: fatura do cartão, parcelas de empréstimo e
    // contas a pagar/receber pendentes. O detalhe aparece no título do dia.
    function itensVencimentoMes(mes, ano) {
        const porDia = {};
        const add = (dia, item) => { if (dia < 1) return; (porDia[dia] = porDia[dia] || []).push(item); };
        const diasMes = new Date(ano, mes + 1, 0).getDate();
        contas.filter(c => c.tipo === 'credito').forEach(cartao => {
            const dia = Math.min(parseInt(cartao.diaVencimento, 10) || 10, diasMes);
            const fatura = faturaCartaoMes(cartao.id, mes, ano);
            if (fatura > 0) add(dia, { nome: 'Fatura ' + (cartao.nome || 'Cartão'), valor: fatura, aPagar: true });
        });
        emprestimos.forEach(e => {
            (e.parcelas || []).forEach((p, i) => {
                if (!p || p.status === 'pago' || !p.vencimento) return;
                const d = new Date(p.vencimento + 'T00:00:00');
                if (!isNaN(d) && d.getMonth() === mes && d.getFullYear() === ano) add(d.getDate(), { nome: 'Parcela ' + (p.numero || (i + 1)) + 'ª — ' + (e.nome || 'Empréstimo'), valor: Number(p.valor) || 0, aPagar: e.tipo !== 'emprestei' });
            });
        });
        contasPagarReceber.forEach(c => {
            if (c.pago || !c.vencimento) return;
            const d = new Date(c.vencimento + 'T00:00:00');
            if (!isNaN(d) && d.getMonth() === mes && d.getFullYear() === ano) add(d.getDate(), { nome: c.descricao, valor: Number(c.valor) || 0, aPagar: c.tipo === 'pagar' });
        });
        return porDia;
    }
    function renderizarCalendarioVencimentos() {
        const diasMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
        const primeiroDia = new Date(anoAtual, mesAtual, 1).getDay();
        const porDia = itensVencimentoMes(mesAtual, anoAtual);
        const hoje = new Date();
        const ehMesAtual = mesAtual === hoje.getMonth() && anoAtual === hoje.getFullYear();
        const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        let celulas = '';
        ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].forEach(d => { celulas += '<div style="text-align:center;font-size:11px;font-weight:700;color:#6b7280;padding:4px 0;">' + d + '</div>'; });
        for (let i = 0; i < primeiroDia; i++) celulas += '<div></div>';
        for (let dia = 1; dia <= diasMes; dia++) {
            const itens = porDia[dia] || [];
            const totalPagar = itens.filter(i => i.aPagar).reduce((s, i) => s + i.valor, 0);
            const totalReceber = itens.filter(i => !i.aPagar).reduce((s, i) => s + i.valor, 0);
            const ehHoje = ehMesAtual && dia === hoje.getDate();
            const titulo = itens.map(i => (i.aPagar ? 'A pagar: ' : 'A receber: ') + i.nome + ' — ' + formatarMoeda(i.valor)).join(' | ');
            celulas += '<div title="' + escapar(titulo) + '" style="min-height:44px;border:1px solid #f3f4f6;border-radius:8px;padding:3px 4px;font-size:12px;' + (ehHoje ? 'background:#dcfce7;border-color:#059669;' : '') + '">'
                + '<div style="font-weight:700;">' + dia + '</div>'
                + (totalPagar > 0 ? '<div style="color:#dc2626;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">−' + formatarMoeda(totalPagar) + '</div>' : '')
                + (totalReceber > 0 ? '<div style="color:#059669;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">+' + formatarMoeda(totalReceber) + '</div>' : '')
                + '</div>';
        }
        return '<div style="margin-top:14px;border-top:1px solid #f3f4f6;padding-top:12px;"><div style="font-size:14px;font-weight:700;margin-bottom:8px;">🗓️ Calendário de vencimentos — ' + meses[mesAtual] + ' ' + anoAtual + '</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;">' + celulas + '</div><p style="font-size:12px;color:#6b7280;margin:8px 0 0;">Vermelho = a pagar • Verde = a receber.</p></div>';
    }
    // ---------- CONTAS A PAGAR E RECEBER (ideias 37+42) ----------
    // Visão única do que vai sair e do que vai entrar, com vencimento,
    // forma (boleto, Pix...) e recorrência mensal: ao quitar uma conta
    // mensal, o próximo mês já é agendado sozinho.
    function renderizarContasPagarReceber() {
        const conteudo = getEl('contas-pagar-receber-conteudo'); if (!conteudo) return;
        const pendentes = contasPagarReceber.filter(c => !c.pago).sort((a, b) => (a.vencimento || '') < (b.vencimento || '') ? -1 : 1);
        const pagasMes = contasPagarReceber.filter(c => c.pago && c.dataPagamento && (() => { const d = new Date(c.dataPagamento + 'T00:00:00'); return !isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })());
        const totalPagar = pendentes.filter(c => c.tipo === 'pagar').reduce((s, c) => s + Number(c.valor), 0);
        const totalReceber = pendentes.filter(c => c.tipo === 'receber').reduce((s, c) => s + Number(c.valor), 0);
        let html = '<div style="display:flex;gap:12px;font-size:14px;margin-bottom:10px;flex-wrap:wrap;"><span style="color:#dc2626;font-weight:700;">📤 A pagar: ' + formatarMoeda(totalPagar) + '</span><span style="color:#059669;font-weight:700;">📥 A receber: ' + formatarMoeda(totalReceber) + '</span></div>';
        if (pendentes.length === 0) html += '<div class="empty-state"><p>🎉 Nada pendente por aqui.</p><p style="font-size:14px;color:#6b7280;">Toque em "+ Nova" para agendar uma conta.</p></div>';
        pendentes.forEach(c => {
            const rotulo = c.vencimento ? rotuloVencimento(new Date(c.vencimento + 'T00:00:00')) : { texto: 'Sem vencimento', urgente: false };
            const icone = c.tipo === 'pagar' ? '📤' : '📥';
            html += '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #f3f4f6;">'
                + '<span style="font-size:20px;">' + icone + '</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(c.descricao) + '</div>'
                + '<div style="font-size:13px;color:' + (rotulo.urgente ? '#dc2626' : '#6b7280') + ';font-weight:600;">' + rotulo.texto + ' • ' + escapar(c.forma || 'Outro') + (c.recorrencia === 'mensal' ? ' • 🔁 mensal' : '') + ' • ' + escapar(c.categoria || '') + '</div></div>'
                + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;">' + formatarMoeda(c.valor) + '</div>'
                + '<button data-quitar-conta="' + c.id + '" style="width:auto;margin:4px 0 0;padding:6px 10px;font-size:12px;background:' + (c.tipo === 'pagar' ? '#dc2626' : '#059669') + ';color:#fff;">' + (c.tipo === 'pagar' ? 'Pagar' : 'Receber') + '</button></div>'
                + '<button data-excluir-conta-pr="' + c.id + '" style="width:auto;margin:0;padding:6px 8px;font-size:12px;background:#fee2e2;color:#dc2626;">🗑️</button></div>';
        });
        if (pagasMes.length > 0) {
            const totPagas = pagasMes.reduce((s, c) => s + Number(c.valor), 0);
            html += '<p style="margin:10px 0 0;font-size:13px;color:#6b7280;text-align:center;">✅ ' + pagasMes.length + ' quitada(s) neste mês — ' + formatarMoeda(totPagas) + '</p>';
        }
        conteudo.innerHTML = html;
    }
    function abrirModalContaPagarReceber() {
        getEl('cpr-descricao').value = '';
        getEl('cpr-valor').value = '';
        getEl('cpr-vencimento').value = new Date().toISOString().slice(0, 10);
        getEl('cpr-tipo').value = 'pagar';
        getEl('cpr-forma').value = 'Boleto';
        getEl('cpr-recorrencia').value = 'nunca';
        getEl('cpr-categoria').innerHTML = categorias.map(c => '<option value="' + escapar(c.nome) + '">' + escapar(c.nome) + '</option>').join('');
        getEl('cpr-conta').innerHTML = contas.map(c => '<option value="' + c.id + '">' + escapar(c.nome) + (c.tipo === 'credito' ? ' (cartão)' : '') + '</option>').join('');
        abrirModal(getEl('modal-conta-pagar-receber'));
    }
    function salvarContaPagarReceber() {
        const descricao = getEl('cpr-descricao').value.trim();
        const valor = converterMoedaParaFloat(getEl('cpr-valor').value);
        const vencimento = getEl('cpr-vencimento').value;
        if (!descricao) { toast('Digite a descrição da conta.'); return; }
        if (!valor || valor <= 0) { toast('Digite um valor válido.'); return; }
        if (!vencimento) { toast('Escolha o vencimento.'); return; }
        contasPagarReceber.push({ id: gerarId(), descricao, tipo: getEl('cpr-tipo').value === 'receber' ? 'receber' : 'pagar', valor: Math.round(valor * 100) / 100, vencimento, categoria: getEl('cpr-categoria').value || 'Contas', contaId: getEl('cpr-conta').value || '', forma: getEl('cpr-forma').value || 'Outro', recorrencia: getEl('cpr-recorrencia').value === 'mensal' ? 'mensal' : 'nunca', pago: false, dataPagamento: null, criadoEm: new Date().toISOString() });
        salvarLocal(); fecharModal(getEl('modal-conta-pagar-receber')); atualizarTudo();
        toast('Conta agendada!');
    }
    async function quitarContaPagarReceber(id) {
        const c = contasPagarReceber.find(x => x.id === id); if (!c || c.pago) return;
        const hoje = new Date().toISOString().slice(0, 10);
        const contaId = c.contaId || (contas.find(x => x.tipo === 'normal') || {}).id || '';
        const nova = { id: gerarId(), tipo: c.tipo === 'pagar' ? 'despesa' : 'receita', valor: Number(c.valor), categoria: c.categoria || 'Contas', descricao: c.descricao, data: hoje, recebido: true, contaId, receitaFixa: false, repetir: 'nunca', observacao: (c.forma || '') + ' — conta ' + (c.tipo === 'pagar' ? 'paga' : 'recebida'), tags: [], lembrar: false, comprovante: '', audio: false };
        transacoes.push(nova);
        c.pago = true; c.dataPagamento = hoje;
        if (c.recorrencia === 'mensal' && c.vencimento) {
            const d = new Date(c.vencimento + 'T00:00:00');
            const prox = new Date(d.getFullYear(), d.getMonth() + 1, 1);
            const dia = Math.min(d.getDate(), new Date(prox.getFullYear(), prox.getMonth() + 1, 0).getDate());
            const vencProx = prox.getFullYear() + '-' + String(prox.getMonth() + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
            contasPagarReceber.push({ id: gerarId(), descricao: c.descricao, tipo: c.tipo, valor: c.valor, vencimento: vencProx, categoria: c.categoria, contaId: c.contaId, forma: c.forma, recorrencia: 'mensal', pago: false, dataPagamento: null, criadoEm: new Date().toISOString() });
        }
        salvarLocal();
        try { await salvarFirebase('transacoes', nova); } catch (e) {}
        atualizarTudo();
        toast(c.tipo === 'pagar' ? 'Conta paga e lançada!' : 'Recebimento lançado!');
    }

    // ---------- DÍVIDAS COM ORDEM DE QUITAÇÃO (ideia 41) ----------
    // Junta as dívidas (empréstimos pegos + fatura do cartão) com valor
    // restante, juros e próxima parcela, e ordena pela estratégia
    // escolhida: avalanche (maior juro primeiro) ou bola de neve (menor
    // valor primeiro). A estratégia fica salva nas preferências.
    function calcularDividas() {
        const dividas = [];
        emprestimos.filter(e => e.tipo === 'peguei').forEach(e => {
            const pendentes = (e.parcelas || []).filter(p => p && p.status !== 'pago');
            const restante = pendentes.reduce((s, p) => s + (Number(p.valor) || 0), 0);
            if (restante <= 0) return;
            dividas.push({ nome: e.nome || 'Empréstimo', restante: Math.round(restante * 100) / 100, juros: Number(e.juros) || 0, parcela: pendentes.length ? (Number(pendentes[0].valor) || 0) : 0, origem: 'emprestimo' });
        });
        contas.filter(c => c.tipo === 'credito').forEach(cartao => {
            const fatura = calcularFaturaAtual(cartao.id);
            if (fatura > 0) dividas.push({ nome: 'Fatura ' + (cartao.nome || 'Cartão'), restante: Math.round(fatura * 100) / 100, juros: null, parcela: Math.round(fatura * 100) / 100, origem: 'cartao' });
        });
        return dividas;
    }
    function renderizarOrdemQuitacao() {
        const conteudo = getEl('ordem-quitacao-conteudo'); if (!conteudo) return;
        const estrategia = preferencias.estrategiaDividas === 'bola-neve' ? 'bola-neve' : 'avalanche';
        const dividas = calcularDividas();
        let html = '<div style="display:flex;gap:8px;margin-bottom:12px;">'
            + '<button data-estrategia-dividas="avalanche" style="flex:1;margin:0;padding:8px 6px;font-size:13px;background:' + (estrategia === 'avalanche' ? '#059669' : '#f3f4f6') + ';color:' + (estrategia === 'avalanche' ? '#fff' : '#374151') + ';">🏔️ Maior juro</button>'
            + '<button data-estrategia-dividas="bola-neve" style="flex:1;margin:0;padding:8px 6px;font-size:13px;background:' + (estrategia === 'bola-neve' ? '#059669' : '#f3f4f6') + ';color:' + (estrategia === 'bola-neve' ? '#fff' : '#374151') + ';">⛄ Menor valor</button></div>';
        if (dividas.length === 0) {
            conteudo.innerHTML = html + '<div class="empty-state"><p>🎉 Nenhuma dívida pendente.</p></div>';
            return;
        }
        const ordenadas = dividas.slice().sort((a, b) => {
            if (estrategia === 'bola-neve') return a.restante - b.restante;
            const ja = a.juros == null ? -1 : a.juros, jb = b.juros == null ? -1 : b.juros;
            return jb - ja || b.restante - a.restante;
        });
        const total = ordenadas.reduce((s, d) => s + d.restante, 0);
        html += '<p style="font-size:14px;margin:0 0 10px;">Total em dívidas: <strong>' + formatarMoeda(total) + '</strong> • ' + ordenadas.length + ' dívida(s) • ' + (estrategia === 'avalanche' ? 'Quite primeiro a de maior juro.' : 'Quite primeiro a menor — vitória rápida.') + '</p>';
        ordenadas.forEach((d, i) => {
            html += '<div style="display:flex;align-items:center;gap:10px;padding:10px 0;' + (i < ordenadas.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '') + '">'
                + '<span style="font-size:18px;font-weight:800;color:#059669;min-width:28px;">' + (i + 1) + 'º</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;">' + escapar(d.nome) + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">Juros: ' + (d.juros == null ? 'não informado' : String(d.juros).replace('.', ',') + '% a.m.') + ' • Próxima parcela: ' + formatarMoeda(d.parcela) + '</div></div>'
                + '<div style="font-weight:700;flex-shrink:0;">' + formatarMoeda(d.restante) + '</div></div>';
        });
        conteudo.innerHTML = html;
    }
    // Uma transação é "fixa" quando foi marcada como receita fixa ou tem
    // repetição diferente de "nunca". O card mostra as fixas de meses
    // anteriores que ainda não foram lançadas no mês exibido, com um botão
    // "Lançar" que cria a transação no mês exibido, no mesmo dia do mês
    // da ocorrência mais recente (limitado aos dias do mês). Nada é criado
    // sozinho: só lança quando o usuário toca no botão. Comprovante e
    // áudio não são copiados — são arquivos da transação original.
    // Uma fixa conta como lançada se já existe no mês exibido outra
    // transação da mesma família (descrição, tipo, conta e categoria),
    // mesmo com valor diferente — evita duplicar quando o valor mudou.
    function chaveFamiliaFixa(t) {
        return [normalizarTexto(t.descricao || t.categoria || ''), t.tipo || '', t.contaId || '', t.categoria || ''].join('|');
    }
    function ehFixa(t) {
        return !!t.receitaFixa || (t.repetir && t.repetir !== 'nunca');
    }
    function calcularFixasPendentes() {
        const inicioMes = new Date(anoAtual, mesAtual, 1);
        const fimMes = new Date(anoAtual, mesAtual + 1, 0, 23, 59, 59, 999);
        const lancadasNoMes = new Set();
        transacoes.forEach(t => {
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d < inicioMes || d > fimMes) return;
            lancadasNoMes.add(chaveFamiliaFixa(t));
        });
        // Ocorrência mais recente de cada família de fixa ANTES do mês exibido.
        const ultimas = {};
        transacoes.forEach(t => {
            if (!ehFixa(t)) return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d >= inicioMes) return;
            const chave = chaveFamiliaFixa(t);
            if (!ultimas[chave] || d > ultimas[chave]._data) ultimas[chave] = Object.assign({}, t, { _data: d });
        });
        const familias = Object.keys(ultimas);
        const pendentes = familias
            .filter(chave => !lancadasNoMes.has(chave))
            .map(chave => ultimas[chave])
            .sort((a, b) => (a._data.getDate() - b._data.getDate()) || normalizarTexto(a.descricao || '').localeCompare(normalizarTexto(b.descricao || '')));
        return { pendentes, totalFixas: familias.length, lancadas: familias.length - pendentes.length };
    }
    function renderizarFixasMes() {
        const conteudo = getEl('fixas-conteudo');
        if (!conteudo) return;
        const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        const nomeMes = meses[mesAtual];
        const r = calcularFixasPendentes();
        if (r.totalFixas === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>🔁 Nenhuma transação fixa cadastrada.</p><p style="font-size:14px;color:#6b7280;">Marque "Receita fixa" ao lançar uma receita ou despesa que se repete todo mês — ela vai aparecer aqui para você lançar com um toque.</p></div>';
            return;
        }
        if (r.pendentes.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>✅ Todas as fixas de ' + nomeMes + ' já foram lançadas.</p><p style="font-size:14px;color:#6b7280;">' + r.lancadas + (r.lancadas === 1 ? ' fixa' : ' fixas') + ' no mês.</p></div>';
            return;
        }
        let html = '';
        r.pendentes.forEach((t, i) => {
            const conta = contas.find(c => c.id === t.contaId);
            const dia = t._data.getDate();
            const icone = t.tipo === 'receita' ? '📈' : '📉';
            const cor = t.tipo === 'receita' ? '#059669' : '#dc2626';
            const desc = escapar(t.descricao || t.categoria || (t.tipo === 'receita' ? 'Receita' : 'Despesa'));
            const borda = i < r.pendentes.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + '">'
                + '<span style="font-size:22px;">' + icone + '</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + desc + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + escapar(t.categoria || '') + ' • ' + escapar(conta ? conta.nome : 'Conta') + ' • todo dia ' + dia + '</div></div>'
                + '<div style="text-align:right;flex-shrink:0;"><div style="font-weight:700;color:' + cor + ';">' + formatarMoeda(Number(t.valor) || 0) + '</div></div>'
                + '<button class="btn-acao destaque" data-lancar-fixa="' + t.id + '" style="width:auto;margin:0;padding:8px 14px;font-size:13px;">Lançar</button></div>';
        });
        const totDesp = Math.round(r.pendentes.filter(t => t.tipo === 'despesa').reduce((s, t) => s + (Number(t.valor) || 0), 0) * 100) / 100;
        const totRec = Math.round(r.pendentes.filter(t => t.tipo === 'receita').reduce((s, t) => s + (Number(t.valor) || 0), 0) * 100) / 100;
        let resumo = 'Falta lançar ' + r.pendentes.length + (r.pendentes.length === 1 ? ' fixa' : ' fixas') + ' em ' + nomeMes + '.';
        if (totDesp > 0) resumo += ' Despesas: ' + formatarMoeda(totDesp) + '.';
        if (totRec > 0) resumo += ' Receitas: ' + formatarMoeda(totRec) + '.';
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">' + resumo + '</p>';
        conteudo.innerHTML = html;
    }
    function lancarFixaMes(origemId) {
        const origem = transacoes.find(t => t.id === origemId);
        if (!origem) return;
        const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        const diasNoMes = new Date(anoAtual, mesAtual + 1, 0).getDate();
        const diaOrigem = new Date((origem.data || '') + 'T00:00:00').getDate();
        const dia = Math.min(isNaN(diaOrigem) ? 1 : diaOrigem, diasNoMes);
        const data = anoAtual + '-' + String(mesAtual + 1).padStart(2, '0') + '-' + String(dia).padStart(2, '0');
        const nova = {
            id: gerarId(), tipo: origem.tipo, valor: Number(origem.valor) || 0,
            categoria: origem.categoria, descricao: origem.descricao, data,
            recebido: origem.recebido !== false, contaId: origem.contaId,
            receitaFixa: !!origem.receitaFixa, repetir: origem.repetir || 'nunca',
            observacao: origem.observacao || '', tags: Array.isArray(origem.tags) ? origem.tags.slice() : [],
            lembrar: !!origem.lembrar, comprovante: '', audio: false
        };
        transacoes.push(nova);
        salvarLocal(); salvarFirebase('transacoes', nova);
        atualizarTudo();
        toast('"' + (nova.descricao || nova.categoria || 'Fixa') + '" lançada em ' + meses[mesAtual] + '!');
    }

    // ---------- 🔁 GASTOS RECORRENTES DETECTADOS (segue o mês do dashboard) ----------
    // Detecta despesas que se repetem em 2+ meses com a MESMA descrição
    // (sem acento/maiúscula, mesma regra do porquinho) e o MESMO valor —
    // assinaturas e contas fixas que ainda não foram marcadas como fixas.
    // Só considera meses até o mês exibido; a ocorrência mais recente de
    // cada grupo vira a representante. "Marcar como fixa" marca essa
    // ocorrência (receitaFixa + repetir mensal) e o gasto some daqui e
    // passa a aparecer no card "Fixas do mês". Só lê os dados — o render
    // nunca lança, altera ou apaga nada.
    function calcularRecorrentesDetectados() {
        const fimMes = new Date(anoAtual, mesAtual + 1, 0, 23, 59, 59, 999);
        const mesesComDespesa = new Set();
        const grupos = {};
        transacoes.forEach(t => {
            if (t.tipo !== 'despesa') return;
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d > fimMes) return;
            mesesComDespesa.add(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
            const descNorm = normalizarTexto(t.descricao || t.categoria || '');
            if (!descNorm) return;
            const chave = descNorm + '|' + (Number(t.valor) || 0).toFixed(2);
            if (!grupos[chave]) grupos[chave] = { descricao: t.descricao || t.categoria || '', categoria: t.categoria || '', contaId: t.contaId || '', valor: Math.round((Number(t.valor) || 0) * 100) / 100, meses: new Set(), ocorrencias: 0, fixa: false, ultima: null, ultimaData: null };
            const g = grupos[chave];
            g.meses.add(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
            g.ocorrencias++;
            if (ehFixa(t)) g.fixa = true;
            if (!g.ultimaData || d > g.ultimaData) { g.ultima = t; g.ultimaData = d; }
        });
        const detectados = Object.keys(grupos)
            .map(k => grupos[k])
            .filter(g => g.meses.size >= 2 && !g.fixa)
            .sort((a, b) => (b.valor - a.valor) || (b.meses.size - a.meses.size) || normalizarTexto(a.descricao).localeCompare(normalizarTexto(b.descricao)));
        const totalMensal = Math.round(detectados.reduce((s, g) => s + g.valor, 0) * 100) / 100;
        return { grupos: detectados, mesesComDespesa: mesesComDespesa.size, totalMensal };
    }
    function renderizarRecorrentesDetectados() {
        const conteudo = getEl('recorrentes-conteudo');
        if (!conteudo) return;
        const mesesAbrev = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
        const r = calcularRecorrentesDetectados();
        if (r.mesesComDespesa === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>🔁 Nenhuma despesa registrada ainda.</p><p style="font-size:14px;color:#6b7280;">Quando um gasto aparecer em 2 meses com o mesmo valor, ele aparece aqui para você marcar como fixo.</p></div>';
            return;
        }
        if (r.mesesComDespesa < 2) {
            conteudo.innerHTML = '<div class="empty-state"><p>📊 Sem histórico suficiente para detectar recorrências.</p><p style="font-size:14px;color:#6b7280;">Preciso de gastos em pelo menos 2 meses diferentes — volte aqui no mês que vem.</p></div>';
            return;
        }
        if (r.grupos.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>✅ Nenhum gasto recorrente sem marcar.</p><p style="font-size:14px;color:#6b7280;">Seus gastos fixos já estão marcados — ou nenhum gasto se repetiu com o mesmo valor em 2 meses.</p></div>';
            return;
        }
        const LIMITE = 5;
        const visiveis = expandirRecorrentes ? r.grupos : r.grupos.slice(0, LIMITE);
        let html = '';
        visiveis.forEach((g, i) => {
            const conta = contas.find(c => c.id === g.contaId);
            const mesesOrdenados = [...g.meses].sort();
            const ultimos3 = mesesOrdenados.slice(-3).map(m => mesesAbrev[Number(m.split('-')[1]) - 1]);
            const rotuloMeses = ultimos3.join(', ') + ' • ' + g.meses.size + (g.meses.size === 1 ? ' mês' : ' meses');
            const desc = escapar(g.descricao);
            const borda = i < visiveis.length - 1 ? 'border-bottom:1px solid #f3f4f6;' : '';
            html += '<div style="display:flex;align-items:center;gap:12px;padding:10px 0;' + borda + '">'
                + '<div data-busca-porquinho="' + desc + '" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer;" title="Ver as compras de ' + desc + '">'
                + '<span style="font-size:22px;">📉</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + desc + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + escapar(g.categoria || '') + ' • ' + escapar(conta ? conta.nome : 'Conta') + ' • ' + escapar(rotuloMeses) + '</div></div>'
                + '<div style="font-weight:700;color:#dc2626;flex-shrink:0;">' + formatarMoeda(g.valor) + '</div></div>'
                + '<button class="btn-acao destaque" data-marcar-fixa="' + g.ultima.id + '" style="width:auto;margin:0;padding:8px 12px;font-size:13px;white-space:nowrap;">📌 Marcar como fixa</button></div>';
        });
        const extras = r.grupos.length - LIMITE;
        if (extras > 0 && !expandirRecorrentes) html += '<p data-expandir-recorrentes style="margin:12px 0 0;font-size:14px;color:#059669;text-align:center;cursor:pointer;font-weight:600;" title="Ver todos os gastos recorrentes">+ ' + extras + ' outro' + (extras === 1 ? '' : 's') + ' recorrente' + (extras === 1 ? '' : 's') + '. Toque para ver todos.</p>';
        if (extras > 0 && expandirRecorrentes) html += '<p data-recolher-recorrentes style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;cursor:pointer;" title="Mostrar só os 5 maiores">Mostrar menos ↑</p>';
        html += '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">💰 Custo mensal total: <strong>' + formatarMoeda(r.totalMensal) + '</strong> — ' + r.grupos.length + (r.grupos.length === 1 ? ' gasto' : ' gastos') + ' que se repete' + (r.grupos.length === 1 ? '' : 'm') + ' todo mês. Toque num gasto para ver as compras.</p>';
        conteudo.innerHTML = html;
    }
    function marcarRecorrenteComoFixa(origemId) {
        const origem = transacoes.find(t => t.id === origemId);
        if (!origem || origem.tipo !== 'despesa') return;
        origem.receitaFixa = true;
        origem.repetir = 'mensal';
        salvarLocal(); salvarFirebase('transacoes', origem);
        atualizarTudo();
        toast('"' + (origem.descricao || origem.categoria || 'Gasto') + '" marcado como fixo! Vai aparecer em Fixas do mês.');
    }

    // ---------- REPETIR ÚLTIMO GASTO (um toque, sem abrir a lista) ----------
    // Mostra a despesa mais recente (qualquer mês) e repete ela com a data de
    // hoje: mesmo valor, conta, categoria, descrição, tags e "recebido".
    // Comprovante e áudio não são copiados (pertencem à transação original).
    // Sem nenhuma despesa, o card fica escondido.
    function renderizarRepetirUltimoGasto() {
        const card = getEl('card-repetir-gasto');
        const conteudo = getEl('repetir-gasto-conteudo');
        if (!card || !conteudo) return;
        const despesas = transacoes.filter(t => t.tipo === 'despesa' && !t.transferencia && !isNaN(new Date((t.data || '') + 'T00:00:00')));
        if (despesas.length === 0) { card.style.display = 'none'; conteudo.innerHTML = ''; return; }
        card.style.display = '';
        despesas.sort((a, b) => new Date(b.data) - new Date(a.data));
        const t = despesas[0];
        const conta = contas.find(c => c.id === t.contaId);
        const d = new Date((t.data || '') + 'T00:00:00');
        const dataFmt = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
        const desc = escapar(t.descricao || t.categoria || 'Despesa');
        conteudo.innerHTML = '<div style="display:flex;align-items:center;gap:12px;">'
            + '<span style="font-size:22px;">📉</span>'
            + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + desc + '</div>'
            + '<div style="font-size:13px;color:#6b7280;">' + escapar(t.categoria || '') + ' • ' + escapar(conta ? conta.nome : 'Conta') + ' • ' + dataFmt + '</div></div>'
            + '<div style="font-weight:700;color:#dc2626;flex-shrink:0;">' + formatarMoeda(Number(t.valor) || 0) + '</div>'
            + '<button class="btn-acao destaque" data-repetir-gasto="' + t.id + '" style="width:auto;margin:0;padding:8px 14px;font-size:13px;white-space:nowrap;">🔁 Repetir hoje</button></div>'
            + '<p style="margin:12px 0 0;font-size:14px;color:#6b7280;text-align:center;">Um toque lança o mesmo gasto com a data de hoje.</p>';
    }
    function repetirUltimoGasto(origemId) {
        const origem = transacoes.find(t => t.id === origemId);
        if (!origem || origem.tipo !== 'despesa') return;
        const hoje = new Date();
        const data = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
        const nova = {
            id: gerarId(), tipo: 'despesa', valor: Number(origem.valor) || 0,
            categoria: origem.categoria, descricao: origem.descricao, data,
            recebido: origem.recebido !== false, contaId: origem.contaId,
            receitaFixa: !!origem.receitaFixa, repetir: origem.repetir || 'nunca',
            observacao: origem.observacao || '', tags: Array.isArray(origem.tags) ? origem.tags.slice() : [],
            lembrar: !!origem.lembrar, comprovante: '', audio: false
        };
        transacoes.push(nova);
        salvarLocal(); salvarFirebase('transacoes', nova);
        atualizarTudo();
        toast('"' + (nova.descricao || nova.categoria || 'Gasto') + '" repetido hoje! ⚡');
    }

    // ---------- LANÇAMENTOS RÁPIDOS (atalhos de sempre, um toque lança hoje) ----------
    // Diferente de "Repetir último gasto" (só a despesa mais recente), aqui o
    // usuário salva os lançamentos de sempre — ex.: Coxinha R$ 7,50 no cartão —
    // e lança cada um com um toque, sempre com a data de hoje. Nada é lançado
    // sozinho: o atalho só vira transação quando o usuário toca em "Lançar".
    function renderizarAtalhos() {
        const conteudo = getEl('atalhos-conteudo');
        if (!conteudo) return;
        if (atalhos.length === 0) {
            conteudo.innerHTML = '<div class="empty-state"><p>⚡ Nenhum atalho ainda.</p><p style="font-size:14px;color:#6b7280;">Salve os gastos de sempre — ex.: Coxinha R$ 7,50 no cartão — e lance com um toque, sempre com a data de hoje.</p><button class="btn-acao destaque" data-acao-atalho="criar" style="margin-top:12px;">＋ Novo atalho</button></div>';
            return;
        }
        let html = '';
        atalhos.forEach(a => {
            const conta = contas.find(c => c.id === a.contaId);
            const corValor = a.tipo === 'receita' ? '#059669' : '#dc2626';
            const icone = a.tipo === 'receita' ? '📈' : '📉';
            html += '<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid #f3f4f6;">'
                + '<span style="font-size:22px;">' + icone + '</span>'
                + '<div style="flex:1;min-width:0;"><div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(a.descricao) + '</div>'
                + '<div style="font-size:13px;color:#6b7280;">' + escapar(a.categoria) + ' • ' + escapar(conta ? conta.nome : 'Conta removida') + '</div></div>'
                + '<div style="font-weight:700;color:' + corValor + ';flex-shrink:0;">' + formatarMoeda(a.valor) + '</div>'
                + '<button class="btn-acao destaque" data-lancar-atalho="' + escapar(a.id) + '" style="width:auto;margin:0;padding:8px 14px;font-size:13px;white-space:nowrap;"' + (conta ? '' : ' disabled') + '>Lançar</button>'
                + '<button data-excluir-atalho="' + escapar(a.id) + '" style="width:auto;margin:0;padding:8px 10px;font-size:13px;background:#fee2e2;color:#dc2626;" title="Excluir atalho">✕</button></div>';
        });
        html += '<button class="btn-acao destaque" data-acao-atalho="criar" style="margin-top:12px;width:100%;">＋ Novo atalho</button>';
        conteudo.innerHTML = html;
    }
    function abrirModalAtalho() {
        const selConta = getEl('atalho-conta'); const selCat = getEl('atalho-categoria');
        if (selConta) {
            selConta.innerHTML = contas.map(c => '<option value="' + escapar(c.id) + '">' + escapar(c.nome) + (c.tipo === 'credito' ? ' (cartão)' : '') + '</option>').join('');
            if (contas.length) selConta.value = contas[0].id;
        }
        if (selCat) {
            selCat.innerHTML = categorias.map(c => '<option value="' + escapar(c.nome) + '">' + escapar(c.nome) + '</option>').join('');
            selCat.value = categorias.some(c => c.nome === 'Alimentação') ? 'Alimentação' : (categorias[0] ? categorias[0].nome : '');
        }
        getEl('atalho-descricao').value = '';
        getEl('atalho-valor').value = '';
        const selTipo = getEl('atalho-tipo'); if (selTipo) selTipo.value = 'despesa';
        abrirModal(getEl('modal-atalho'));
        setTimeout(() => { const f = getEl('atalho-descricao'); if (f) f.focus(); }, 350);
    }
    function lancarAtalho(atalhoId) {
        const a = atalhos.find(x => x.id === atalhoId);
        if (!a) return;
        const conta = contas.find(c => c.id === a.contaId);
        if (!conta) { toast('A conta desse atalho foi removida. Exclua o atalho e crie outro.'); return; }
        const hoje = new Date();
        const data = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');
        const nova = {
            id: gerarId(), tipo: a.tipo, valor: Number(a.valor) || 0,
            categoria: a.categoria, descricao: a.descricao, data,
            recebido: true, contaId: a.contaId,
            receitaFixa: false, repetir: 'nunca',
            observacao: '', tags: [], lembrar: false, comprovante: '', audio: false
        };
        transacoes.push(nova);
        salvarLocal(); salvarFirebase('transacoes', nova);
        atualizarTudo();
        toast('"' + (nova.descricao || nova.categoria || 'Lançamento') + '" lançado hoje! ⚡');
    }

    // ---------- COMPARTILHAR RESUMO DO MÊS (texto pronto p/ WhatsApp) ----------
    // Monta o texto do mês exibido no dashboard: receitas, despesas, resultado,
    // maior gasto e progresso da meta (se houver). Nada é enviado sozinho:
    // o texto só sai do aparelho quando o usuário confirma no compartilhamento.
    function gerarTextoResumoMes() {
        const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
        const totais = calcularTotaisMes(mesAtual, anoAtual);
        const resultado = Math.round((totais.receitas - totais.despesas) * 100) / 100;
        const despesasMes = transacoes
            .filter(t => t.tipo === 'despesa' && !t.transferencia && (() => { const d = new Date((t.data || '') + 'T00:00:00'); return !isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })())
            .sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0));
        const linhas = ['💰 Meu resumo de ' + meses[mesAtual] + ' de ' + anoAtual, ''];
        if (totais.receitas === 0 && totais.despesas === 0) {
            linhas.push('Sem movimentações neste mês.');
        } else {
            linhas.push('📈 Receitas: ' + formatarMoeda(totais.receitas));
            linhas.push('📉 Despesas: ' + formatarMoeda(totais.despesas));
            linhas.push(resultado >= 0
                ? '✅ Resultado: sobraram ' + formatarMoeda(resultado)
                : '⚠️ Resultado: gastei ' + formatarMoeda(Math.abs(resultado)) + ' a mais do que ganhei');
            if (despesasMes.length > 0) {
                const maior = despesasMes[0];
                linhas.push('💸 Maior gasto: ' + (maior.descricao || maior.categoria || 'Despesa') + ' — ' + formatarMoeda(Number(maior.valor) || 0) + (maior.categoria ? ' (' + maior.categoria + ')' : ''));
                const gastosCat = calcularGastosPorCategoria();
                const maiorCat = Object.keys(gastosCat).sort((a, b) => (Number(gastosCat[b]) || 0) - (Number(gastosCat[a]) || 0))[0];
                if (maiorCat) linhas.push('🏷️ Maior categoria: ' + maiorCat + ' — ' + formatarMoeda(Number(gastosCat[maiorCat]) || 0));
            }
            const ant = new Date(anoAtual, mesAtual - 1, 1);
            const totaisAnt = calcularTotaisMes(ant.getMonth(), ant.getFullYear());
            if (totaisAnt.despesas > 0) {
                const diff = Math.round((totais.despesas - totaisAnt.despesas) * 100) / 100;
                const pct = Math.round(Math.abs(diff) / totaisAnt.despesas * 100);
                linhas.push('📊 Em ' + meses[ant.getMonth()] + ' você gastou ' + formatarMoeda(totaisAnt.despesas) + ' — neste mês, ' + formatarMoeda(Math.abs(diff)) + ' (' + pct + '%) ' + (diff > 0 ? 'a mais' : (diff < 0 ? 'a menos' : 'igual')));
            }
        }
        if (metaEconomia && Number(metaEconomia.alvo) > 0) {
            const alvo = Number(metaEconomia.alvo) || 0;
            const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
            const pct = alvo > 0 ? Math.min(100, Math.round((guardado / alvo) * 100)) : 0;
            const nomeMeta = metaEconomia.nome || 'Minha meta';
            linhas.push(guardado >= alvo
                ? '🎉 Meta "' + nomeMeta + '" alcançada! ' + formatarMoeda(guardado) + ' de ' + formatarMoeda(alvo) + ' (' + pct + '%)'
                : '🎯 Meta "' + nomeMeta + '": ' + formatarMoeda(guardado) + ' de ' + formatarMoeda(alvo) + ' (' + pct + '%) — faltam ' + formatarMoeda(Math.max(0, Math.round((alvo - guardado) * 100) / 100)));
        }
        linhas.push('', 'Feito com 💰 Meu Dinheiro');
        return linhas.join('\n');
    }
    function copiarTexto(texto) {
        if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(texto);
        return new Promise((resolve, reject) => {
            try {
                const ta = document.createElement('textarea');
                ta.value = texto; ta.style.position = 'fixed'; ta.style.opacity = '0';
                document.body.appendChild(ta); ta.select();
                const ok = document.execCommand('copy');
                document.body.removeChild(ta);
                ok ? resolve() : reject(new Error('copy falhou'));
            } catch (e) { reject(e); }
        });
    }
    async function compartilharResumoMes() {
        const texto = gerarTextoResumoMes();
        if (navigator.share) {
            try { await navigator.share({ title: 'Resumo do mês — Meu Dinheiro', text: texto }); toast('Resumo compartilhado! 📤'); return; }
            catch (e) { if (e && e.name === 'AbortError') return; /* compartilhar falhou/cancelado: cai para copiar */ }
        }
        try { await copiarTexto(texto); toast('Resumo copiado! Cole no WhatsApp 📋'); }
        catch (e) { toast('Não consegui compartilhar nem copiar o resumo.'); }
    }

    // ---------- RESUMO SEMANAL (ideia 97) ----------
    // Semana de domingo a sábado: total gasto, maior categoria, progresso
    // da meta e comparação com a semana passada. No domingo, o card ganha
    // o selo de "dia de revisar a semana".
    function isoLocal(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function intervaloSemana(inicioISO) {
        const inicio = new Date(inicioISO + 'T00:00:00');
        const fim = new Date(inicio); fim.setDate(inicio.getDate() + 6);
        return { inicio: isoLocal(inicio), fim: isoLocal(fim) };
    }
    function gastosSemana(inicioISO) {
        const { inicio, fim } = intervaloSemana(inicioISO);
        const lista = transacoes.filter(t => t.tipo === 'despesa' && !t.transferencia && (t.data || '') >= inicio && (t.data || '') <= fim);
        const total = lista.reduce((s, t) => s + (Number(t.valor) || 0), 0);
        const porCat = {};
        lista.forEach(t => { porCat[t.categoria || 'Outros'] = (porCat[t.categoria || 'Outros'] || 0) + (Number(t.valor) || 0); });
        const maiorCat = Object.keys(porCat).sort((a, b) => porCat[b] - porCat[a])[0];
        return { total, maiorCat, maiorCatValor: maiorCat ? porCat[maiorCat] : 0, qtd: lista.length };
    }
    function gerarTextoResumoSemana() {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        const inicioSemana = new Date(hoje); inicioSemana.setDate(hoje.getDate() - hoje.getDay());
        const { inicio, fim } = intervaloSemana(isoLocal(inicioSemana));
        const sem = gastosSemana(inicio);
        const ant = new Date(inicioSemana); ant.setDate(ant.getDate() - 7);
        const semAnt = gastosSemana(isoLocal(ant));
        const fmt = d => new Date(d + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        const linhas = ['📅 Resumo da semana (' + fmt(inicio) + ' a ' + fmt(fim) + ')', ''];
        if (sem.qtd === 0) linhas.push('Sem gastos nesta semana. 🎉');
        else {
            linhas.push('📉 Você gastou ' + formatarMoeda(sem.total) + ' em ' + sem.qtd + ' gasto(s)');
            if (sem.maiorCat) linhas.push('🏷️ Maior categoria: ' + sem.maiorCat + ' — ' + formatarMoeda(sem.maiorCatValor));
            if (semAnt.total > 0) {
                const diff = Math.round((sem.total - semAnt.total) * 100) / 100;
                linhas.push(diff > 0 ? '📊 ' + formatarMoeda(diff) + ' a mais que na semana passada' : (diff < 0 ? '📊 ' + formatarMoeda(Math.abs(diff)) + ' a menos que na semana passada' : '📊 Igual à semana passada'));
            }
        }
        if (metaEconomia && Number(metaEconomia.alvo) > 0) {
            const alvo = Number(metaEconomia.alvo) || 0;
            const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
            const pct = alvo > 0 ? Math.min(100, Math.round((guardado / alvo) * 100)) : 0;
            linhas.push('🎯 Meta "' + (metaEconomia.nome || 'Minha meta') + '": ' + pct + '% (' + formatarMoeda(guardado) + ' de ' + formatarMoeda(alvo) + ')');
        }
        linhas.push('', 'Feito com 💰 Meu Dinheiro');
        return linhas.join('\n');
    }
    async function compartilharResumoSemana() {
        const texto = gerarTextoResumoSemana();
        if (navigator.share) {
            try { await navigator.share({ title: 'Resumo da semana — Meu Dinheiro', text: texto }); toast('Resumo compartilhado! 📤'); return; }
            catch (e) { if (e && e.name === 'AbortError') return; }
        }
        try { await copiarTexto(texto); toast('Resumo copiado! Cole no WhatsApp 📋'); }
        catch (e) { toast('Não consegui compartilhar nem copiar o resumo.'); }
    }
    function renderizarResumoMesTexto() {
        const conteudo = getEl('resumo-mes-texto-conteudo'); if (!conteudo) return;
        const linhas = gerarTextoResumoMes().split('\n');
        conteudo.innerHTML = linhas.map(l => l ? '<p style="margin:4px 0;font-size:15px;">' + escapar(l) + '</p>' : '').join('')
            + '<button data-compartilhar-resumo="mes" style="width:auto;margin-top:10px;padding:8px 14px;font-size:13px;background:#059669;">📤 Compartilhar este resumo</button>';
    }
    function renderizarResumoSemana() {
        const conteudo = getEl('resumo-semana-conteudo'); if (!conteudo) return;
        const hoje = new Date();
        const ehDomingo = hoje.getDay() === 0;
        const linhas = gerarTextoResumoSemana().split('\n');
        conteudo.innerHTML = (ehDomingo ? '<p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#059669;">📅 Hoje é domingo — dia de revisar a semana!</p>' : '')
            + linhas.map(l => l ? '<p style="margin:4px 0;font-size:15px;">' + escapar(l) + '</p>' : '').join('')
            + '<button data-compartilhar-resumo="semana" style="width:auto;margin-top:10px;padding:8px 14px;font-size:13px;background:#059669;">📤 Compartilhar este resumo</button>';
    }

    // ---------- RENDERIZAÇÕES ----------
    function atualizarCabecalho() {
        const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
        getEl('mes-atual-titulo').textContent = meses[mesAtual];
        getEl('mes-transacoes-titulo').textContent = meses[mesAtual] + ' ' + anoAtual;
        const selMesPainel = getEl('painel-mes-select'); if (selMesPainel) selMesPainel.value = String(mesAtual);
        document.querySelectorAll('.mes-chip').forEach(chip => chip.classList.toggle('ativo', parseInt(chip.dataset.mes) === mesAtual));
    }
    // ---------- ÍCONES DE BANCOS (v3.75.0) ----------
    // Fonte: logos-bancos-br (GitHub rzmt/logos-bancos-br) — logos de bancos
    // brasileiros, fintechs e cooperativas em PNG e SVG, por ISPB, a partir da
    // lista do Banco Central e dos logos do Open Finance (versão pinada 0.8.6).
    // Os 16 bancos mais comuns vão embutidos em assets/bancos/ (offline); os
    // demais carregam do CDN jsDelivr, sempre com fallback para a inicial.
    const BANCOS_CDN_VERSAO = '0.8.6';
    const BANCOS_TOPO = [
        { ispb: '18236120', compe: '260', nome: 'Nubank', apelidos: ['nubank', 'nu'] },
        { ispb: '00360305', compe: '104', nome: 'Caixa', apelidos: ['caixa', 'caixa economica', 'cef'] },
        { ispb: '00000000', compe: '001', nome: 'Banco do Brasil', apelidos: ['banco do brasil', 'bb'] },
        { ispb: '60746948', compe: '237', nome: 'Bradesco', apelidos: ['bradesco'] },
        { ispb: '60701190', compe: '341', nome: 'Itaú', apelidos: ['itau', 'itau unibanco'] },
        { ispb: '90400888', compe: '033', nome: 'Santander', apelidos: ['santander'] },
        { ispb: '00416968', compe: '077', nome: 'Inter', apelidos: ['inter', 'banco inter'] },
        { ispb: '30306294', compe: '208', nome: 'BTG Pactual', apelidos: ['btg', 'btg pactual'] },
        { ispb: '31872495', compe: '336', nome: 'C6 Bank', apelidos: ['c6', 'c6 bank'] },
        { ispb: '10573521', compe: '323', nome: 'Mercado Pago', apelidos: ['mercado pago'] },
        { ispb: '22896431', compe: '380', nome: 'PicPay', apelidos: ['picpay'] },
        { ispb: '20855875', compe: '536', nome: 'Neon', apelidos: ['neon'] },
        { ispb: '92894922', compe: '212', nome: 'Banco Original', apelidos: ['original', 'banco original'] },
        { ispb: '58160789', compe: '422', nome: 'Safra', apelidos: ['safra', 'banco safra'] },
        { ispb: '02038232', compe: '756', nome: 'Sicoob', apelidos: ['sicoob'] },
        { ispb: '01181521', compe: '748', nome: 'Sicredi', apelidos: ['sicredi'] },
        { ispb: '92702067', compe: '041', nome: 'Banrisul', apelidos: ['banrisul'] },
        { ispb: '07237373', compe: '004', nome: 'Banco do Nordeste', apelidos: ['banco do nordeste', 'bnb'] },
        { ispb: '02332886', compe: '102', nome: 'XP Investimentos', apelidos: ['xp', 'xp investimentos'] },
        { ispb: '08561701', compe: '290', nome: 'PagBank', apelidos: ['pagbank', 'pagseguro'] },
        { ispb: '16501555', compe: '197', nome: 'Stone', apelidos: ['stone'] },
        { ispb: '10664513', compe: '121', nome: 'Agibank', apelidos: ['agibank', 'agi'] },
        { ispb: '59285411', compe: '623', nome: 'Banco Pan', apelidos: ['pan', 'banco pan'] },
        { ispb: '61186680', compe: '318', nome: 'BMG', apelidos: ['bmg', 'banco bmg'] },
        { ispb: '62232889', compe: '707', nome: 'Daycoval', apelidos: ['daycoval'] },
        { ispb: '62144175', compe: '643', nome: 'Pine', apelidos: ['pine', 'banco pine'] },
        { ispb: '60889128', compe: '637', nome: 'Sofisa', apelidos: ['sofisa', 'banco sofisa'] },
        { ispb: '27098060', compe: '335', nome: 'Digio', apelidos: ['digio', 'banco digio'] },
        { ispb: '71027866', compe: '218', nome: 'BS2', apelidos: ['bs2', 'banco bs2'], soPng: true },
        { ispb: '08357240', compe: '368', nome: 'Banco Carrefour', apelidos: ['carrefour', 'banco carrefour'] },
        { ispb: '00000208', compe: '070', nome: 'BRB', apelidos: ['brb', 'banco de brasilia'] },
        { ispb: '28127603', compe: '021', nome: 'Banestes', apelidos: ['banestes'] },
        { ispb: '04913711', compe: '037', nome: 'Banpará', apelidos: ['banpara'] },
        { ispb: '37880206', compe: '403', nome: 'Cora', apelidos: ['cora'] },
        { ispb: '19540550', compe: '461', nome: 'Asaas', apelidos: ['asaas'] },
        { ispb: '18189547', compe: '542', nome: 'InfinitePay', apelidos: ['infinitepay', 'infinite pay'] },
        { ispb: '10440482', compe: '703', nome: 'Getnet', apelidos: ['getnet'] },
        { ispb: '13009717', compe: '047', nome: 'Banese', apelidos: ['banese'] },
        { ispb: '01858774', compe: '413', nome: 'BV', apelidos: ['bv'] },
        { ispb: '59588111', compe: '655', nome: 'Banco Votorantim', apelidos: ['banco votorantim', 'votorantim'] },
        { ispb: '04902979', compe: '003', nome: 'Banco da Amazônia', apelidos: ['banco da amazonia', 'amazonia', 'basa'] }
    ];
    // ISPBs com o SVG embutido em assets/bancos/ (offline).
    const BANCOS_LOCAIS = ['18236120', '00360305', '00000000', '60746948', '60701190', '90400888', '00416968', '30306294', '31872495', '10573521', '22896431', '20855875', '92894922', '58160789', '02038232', '01181521'];
    let bancoSelecionado = null; // ISPB escolhido no seletor do modal de contas
    let bancosIndiceCompleto = null; // cache em memória do cdn-index (busca completa)
    function urlLogoBancoCDN(ispb, formato) {
        formato = formato || 'svg';
        const topo = BANCOS_TOPO.find(b => b.ispb === ispb);
        if (topo && topo.soPng) formato = 'png';
        return 'https://cdn.jsdelivr.net/gh/rzmt/logos-bancos-br@' + BANCOS_CDN_VERSAO + '/logos/' + formato + '/' + ispb + '.' + formato;
    }
    function urlLogoBanco(ispb, formato) {
        formato = formato || 'svg';
        if (formato === 'svg' && BANCOS_LOCAIS.includes(ispb)) return 'assets/bancos/' + ispb + '.svg';
        return urlLogoBancoCDN(ispb, formato);
    }
    function detectarBancoPorNome(nome) {
        const n = normalizarTexto(nome).replace(/[^a-z0-9]+/g, ' ').trim();
        if (!n) return null;
        const palavras = n.split(' ');
        for (const b of BANCOS_TOPO) {
            for (const a of b.apelidos) {
                const al = normalizarTexto(a).replace(/[^a-z0-9]+/g, ' ').trim();
                if (!al) continue;
                if (n === al || palavras.includes(al) || (al.includes(' ') && n.includes(al))) return b;
            }
        }
        return null;
    }
    function detectarBanco(conta) {
        if (!conta) return null;
        if (conta.banco) {
            const b = BANCOS_TOPO.find(x => x.ispb === String(conta.banco));
            if (b) return b;
            return { ispb: String(conta.banco), compe: conta.compe || '', nome: conta.nome || 'Banco' };
        }
        return detectarBancoPorNome(conta.nome);
    }
    function logoBancoHTML(conta, tamanho) {
        const banco = detectarBanco(conta);
        if (!banco) return null;
        const t = tamanho || 40;
        const passo = BANCOS_LOCAIS.includes(banco.ispb) ? 'svg-local' : 'svg-cdn';
        return '<img class="logo-banco-img" src="' + urlLogoBanco(banco.ispb) + '" data-ispb="' + banco.ispb + '" data-passo="' + passo + '" alt="' + escapar(banco.nome) + '" loading="lazy" style="width:' + t + 'px;height:' + t + 'px;">';
    }
    function iconeContaHTML(conta, tamanho) {
        const nome = (conta && conta.nome) || '';
        const logo = logoBancoHTML(conta, tamanho || 40);
        if (logo) return logo;
        if (normalizarTexto(nome).includes('carteira')) return '<span style="font-size:24px;">💰</span>';
        if (conta && conta.tipo === 'credito') return '<span style="font-size:24px;">💳</span>';
        const inicial = (nome.trim().charAt(0) || 'B').toUpperCase();
        return '<span class="conta-inicial">' + escapar(inicial) + '</span>';
    }
    function renderizarIconeConta(contaOuNome) {
        // Compat: antes recebia só o nome; agora aceita a conta inteira.
        const conta = (contaOuNome && typeof contaOuNome === 'object') ? contaOuNome : { nome: contaOuNome };
        return iconeContaHTML(conta);
    }
    function renderizarDashboard() {
        getEl('saldo-total-valor').textContent = formatarMoeda(calcularSaldoTotal());
        getEl('saldo-projetado-valor').textContent = formatarMoeda(calcularSaldoProjetado());
        getEl('total-receitas-mes').textContent = formatarMoeda(calcularReceitasMes());
        getEl('total-despesas-mes').textContent = formatarMoeda(calcularDespesasMes());
        const contasNormais = contas.filter(c => c.tipo === 'normal');
        const lista = getEl('lista-contas-resumo'); lista.innerHTML = '';
        contasNormais.forEach(c => {
            const saldo = calcularSaldoConta(c.id);
            const div = document.createElement('div'); div.className = 'conta-item';
            const conferido = c.ultimaConciliacao ? ' • ✓ conferido em ' + new Date(c.ultimaConciliacao + 'T00:00:00').toLocaleDateString('pt-BR') : '';
            div.innerHTML = '<div class="conta-info"><div class="conta-icone">' + renderizarIconeConta(c) + '</div><div class="conta-detalhes"><div class="nome">' + escapar(c.nome) + '</div><div class="subtitulo">' + (c.incluirNoTotal ? 'Incluída' : 'Não incluída') + conferido + '</div></div></div><div class="conta-saldo" style="text-align:right;">' + formatarMoeda(saldo) + '<br><button class="btn-conciliar" style="width:auto;background:none;border:none;color:#059669;font-size:13px;font-weight:700;cursor:pointer;padding:2px 0;">✓ Conferir</button></div>';
            div.addEventListener('click', () => abrirModalContas(c.id));
            div.querySelector('.btn-conciliar').addEventListener('click', (e) => { e.stopPropagation(); abrirConciliacao(c.id); });
            lista.appendChild(div);
        });
        const totalNormal = contasNormais.reduce((s, c) => s + calcularSaldoConta(c.id), 0);
        getEl('total-contas-resumo').innerHTML = '<span>Total</span> <span style="font-weight:700;">' + formatarMoeda(totalNormal) + '</span>';
        const cartoes = contas.filter(c => c.tipo === 'credito');
        const cartoesContainer = getEl('cartoes-resumo-container'); cartoesContainer.innerHTML = '';
        if (cartoes.length === 0) {
            cartoesContainer.innerHTML = '<div class="empty-state"><p>💳 Nenhum cartão cadastrado.</p><button id="btn-adicionar-cartao-vazio" class="btn-outline">ADICIONAR</button></div>';
            const b = getEl('btn-adicionar-cartao-vazio'); if (b) b.addEventListener('click', () => abrirModalContas(null, 'credito'));
        } else {
            cartoes.forEach(cartao => {
                const fatura = calcularFaturaAtual(cartao.id);
                const disponivel = (cartao.limite || 0) - fatura;
                const percentual = cartao.limite > 0 ? (fatura / cartao.limite) * 100 : 0;
                const melhorDia = (cartao.diaFechamento || 1) + 1 > 31 ? 1 : (cartao.diaFechamento || 1) + 1;
                const div = document.createElement('div'); div.className = 'cartao-resumo-item';
                div.innerHTML = '<div class="cartao-resumo-header"><span style="display:flex;align-items:center;gap:8px;">' + iconeContaHTML(cartao, 28) + '<strong>' + escapar(cartao.nome) + '</strong></span><span>' + formatarMoeda(fatura) + '</span></div><div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(percentual, 100) + '%;"></div></div></div><div style="font-size:14px;">Limite: ' + formatarMoeda(cartao.limite) + ' | Disponível: ' + formatarMoeda(disponivel) + '</div><div class="cartao-datas"><span>📅 Vence dia ' + (cartao.diaVencimento || 10) + '</span><span class="melhor-dia-compra">✨ Melhor dia: ' + melhorDia + '</span></div>';
                cartoesContainer.appendChild(div);
            });
        }
        renderizarDespesasPorCategoria();
        renderizarReceitasPorCategoria();
        renderizarOrcamentosMes();
        renderizarRegra503020();
        renderizarSimuladorInvestimentos();
        renderizarInvestimentos();
        renderizarMaioresGastos();
        renderizarGastosPorEstabelecimento();
        renderizarGastosPorConta();
        renderizarAlertaGastos();
        renderizarDesafioSemanal();
        renderizarComparacaoMes();
        renderizarGastoDiario();
        renderizarPrevisaoFimMes();
        renderizarCalendarioMes();
        renderizarSequenciaSemGastar();
        renderizarGastosPorDiaSemana();
        renderizarGastosPorSemanaMes();
        renderizarContasPagarReceber();
        renderizarOrdemQuitacao();
        renderizarResumoMesTexto();
        renderizarResumoSemana();
        renderizarFluxoCaixa();
        renderizarGamificacao();
        renderizarAprendizado();
        renderizarContasDivididas();
        renderizarCasaPessoal();
        renderizarFamilia();
        renderizarPossoGastar();
        renderizarVazamentos();
        renderizarSobraMes();
        renderizarReserva();
        renderizarPrecosSubiram();
        renderizarVencimentos();
        renderizarFixasMes();
        renderizarRecorrentesDetectados();
        renderizarRepetirUltimoGasto();
        renderizarAtalhos();
        renderizarEvolucaoMensal();
        renderizarResumoAno();
        renderizarSparklineSaldo();
        renderizarMetaEconomia();
        renderizarCofrinhoTroco();
        renderizarPorquinhoConsultor();
        renderizarSimuladorCorte();
    }
    // Filtros da tela Transações: o seletor de conta espelha a variável de
    // estado (fonte da verdade); conta excluída volta para "Todas as contas".
    function preencherFiltroContaTransacoes() {
        const sel = getEl('filtro-conta-transacoes'); if (!sel) return;
        sel.innerHTML = '<option value="">Todas as contas</option>' + contas.map(c => '<option value="' + c.id + '">' + escapar(c.nome) + (c.tipo === 'credito' ? ' (cartão)' : '') + '</option>').join('');
        sel.value = contas.some(c => c.id === filtroContaTransacao) ? filtroContaTransacao : '';
        filtroContaTransacao = sel.value;
    }
    function atualizarChipsFiltroTipo() {
        document.querySelectorAll('[data-filtro-tipo]').forEach(ch => ch.classList.toggle('ativo', ch.dataset.filtroTipo === filtroTipoTransacao));
    }
    function renderizarChipsTags(transMes) {
        const cont = getEl('chips-tags'); if (!cont) return;
        const tags = [];
        transMes.forEach(t => (t.tags || []).forEach(tag => { if (tag && !tags.includes(tag)) tags.push(tag); }));
        if (tags.length === 0) { cont.innerHTML = ''; return; }
        cont.innerHTML = '<span style="font-size:13px;color:#6b7280;margin-right:4px;">🏷️ Tags:</span>'
            + '<button type="button" class="filtro-chip' + (filtroTagTransacao === '' ? ' ativo' : '') + '" data-filtro-tag="">Todas</button>'
            + tags.map(tag => '<button type="button" class="filtro-chip' + (filtroTagTransacao === tag ? ' ativo' : '') + '" data-filtro-tag="' + escapar(tag) + '">' + escapar(tag) + '</button>').join('');
    }
    function renderizarTransacoesAgrupadas() {
        const container = getEl('grupos-transacoes'); const empty = getEl('empty-transacoes');
        const info = getEl('busca-transacoes-info');
        preencherFiltroContaTransacoes();
        atualizarChipsFiltroTipo();
        const transMes = transacoes.filter(t => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual; }).sort((a, b) => new Date(b.data) - new Date(a.data));
        renderizarChipsTags(transMes);
        // Filtros: tipo (chips) + conta (seletor) + busca (texto) + dia (calendário) + semana (card "Gastos por semana do mês") — combinam entre si. Dia e semana nunca estão ativos ao mesmo tempo: cada um limpa o outro ao ser aplicado.
        let filtradas = transMes;
        if (filtroDiaTransacao) filtradas = filtradas.filter(t => t.data === filtroDiaTransacao);
        if (filtroSemanaTransacao) filtradas = filtradas.filter(t => t.data >= filtroSemanaTransacao.inicio && t.data <= filtroSemanaTransacao.fim);
        if (filtroTipoTransacao !== 'todas') filtradas = filtradas.filter(t => t.tipo === filtroTipoTransacao);
        if (filtroTagTransacao) filtradas = filtradas.filter(t => (t.tags || []).includes(filtroTagTransacao));
        if (filtroContaTransacao) filtradas = filtradas.filter(t => t.contaId === filtroContaTransacao);
        const termo = normalizarTexto(buscaTransacoes);
        if (termo) {
            filtradas = filtradas.filter(t => {
                const conta = contas.find(c => c.id === t.contaId);
                const alvo = normalizarTexto([(t.descricao || ''), t.categoria, (t.subcategoria || ''), conta ? conta.nome : '', (t.observacao || ''), (t.tags || []).join(' ')].join(' '));
                return alvo.includes(termo);
            });
        }
        const diaFmt = filtroDiaTransacao ? new Date(filtroDiaTransacao + 'T00:00:00').toLocaleDateString('pt-BR') : '';
        let semanaFmt = '';
        if (filtroSemanaTransacao) {
            const ini = new Date(filtroSemanaTransacao.inicio + 'T00:00:00');
            const fim = new Date(filtroSemanaTransacao.fim + 'T00:00:00');
            const num = Math.floor((ini.getDate() - 1) / 7) + 1;
            semanaFmt = 'Semana ' + num + ': ' + ini.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' a ' + fim.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        }
        const filtrosAtivos = termo || filtroTipoTransacao !== 'todas' || filtroTagTransacao || filtroContaTransacao || filtroDiaTransacao || filtroSemanaTransacao;
        const limparBtn = '<button data-limpar-busca style="width:auto;margin:0;padding:4px 10px;font-size:12px;background:#f3f4f6;color:#374151;">✕ Limpar filtros</button>';
        if (transMes.length === 0) { container.innerHTML = ''; empty.innerHTML = '<p>📭 Nenhuma transação.</p>'; empty.style.display = 'block'; if (info) info.style.display = 'none'; return; }
        if (filtradas.length === 0) { container.innerHTML = ''; empty.innerHTML = filtroDiaTransacao ? '<p>🔍 Nenhuma transação em ' + diaFmt + ' com esses filtros.</p>' : (filtroSemanaTransacao ? '<p>🔍 Nenhuma transação na ' + semanaFmt + ' com esses filtros.</p>' : (termo ? '<p>🔍 Nenhuma transação encontrada para “' + escapar(buscaTransacoes.trim()) + '”.</p>' : '<p>🔍 Nenhuma transação com esses filtros neste mês.</p>')); empty.style.display = 'block'; if (info) { info.style.display = 'block'; info.innerHTML = (filtroDiaTransacao ? 'Nenhum resultado em ' + diaFmt + '. ' : (filtroSemanaTransacao ? 'Nenhum resultado na ' + semanaFmt + '. ' : 'Nenhum resultado neste mês. ')) + limparBtn; } return; }
        empty.style.display = 'none';
        if (info) {
            if (filtrosAtivos) {
                // Totais do que está exibido; receita só conta quando recebida (convenção do app).
                const rec = filtradas.filter(t => t.tipo === 'receita' && !t.transferencia && t.recebido !== false).reduce((s, t) => s + (Number(t.valor) || 0), 0);
                const des = filtradas.filter(t => t.tipo !== 'receita' && !t.transferencia).reduce((s, t) => s + (Number(t.valor) || 0), 0);
                info.style.display = 'block';
                info.innerHTML = (diaFmt ? 'Dia ' + diaFmt + ' • ' : '') + (semanaFmt ? semanaFmt + ' • ' : '') + filtradas.length + ' transação(ões)' + (termo ? ' para “' + escapar(buscaTransacoes.trim()) + '”' : '') + ' • Receitas ' + formatarMoeda(rec) + ' • Despesas ' + formatarMoeda(des) + ' ' + limparBtn;
            }
            else info.style.display = 'none';
        }
        const grupos = {};
        filtradas.forEach(t => { const data = new Date(t.data + 'T00:00:00'); const key = data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }); if (!grupos[key]) grupos[key] = []; grupos[key].push(t); });
        let html = '';
        for (let data in grupos) {
            html += '<div class="grupo-transacoes"><div class="grupo-data">' + escapar(data) + '</div>';
            grupos[data].forEach(t => {
                const conta = contas.find(c => c.id === t.contaId);
                const icone = t.tipo === 'receita' ? '📈' : '📉'; const prefixo = t.tipo === 'receita' ? '+' : '-'; const desc = (t.transferencia ? '🔄 ' : '') + (t.descricao || t.categoria);
                html += '<div class="transacao-item"><div class="transacao-icone">' + icone + '</div><div class="transacao-info"><div class="transacao-descricao">' + escapar(desc) + '</div><div class="transacao-conta">' + escapar(conta ? conta.nome : 'Conta') + ' • ' + escapar(t.categoria) + (t.subcategoria ? ' • ' + escapar(t.subcategoria) : '') + (escopoDe(t) === 'casa' ? ' • 🏠 casa' : escopoDe(t) === 'privado' ? ' • 🔒 privado' : '') + (t.comprovante ? (String(t.comprovante).indexOf('data:') === 0 ? ' • <button type="button" data-ver-comprovante="' + t.id + '" style="width:auto;margin:0;padding:0;background:none;border:none;color:#2563eb;font-size:13px;cursor:pointer;">📎 ver comprovante</button>' : ' • 📎 comprovante') : '') + (t.audio ? ' • 🎤 áudio' : '') + '</div></div><div class="transacao-valor ' + (t.tipo === 'receita' ? 'receita' : 'despesa') + '">' + prefixo + ' ' + formatarMoeda(t.valor) + '</div><div style="display:flex;flex-direction:column;gap:4px;margin-left:8px;"><button class="btn-mini" data-editar-transacao="' + t.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;" title="Editar">✏️</button><button class="btn-mini" data-duplicar-transacao="' + t.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;" title="Duplicar">📋</button>' + (t.tipo === 'receita' ? '' : '<button class="btn-mini" data-parcelar-transacao="' + t.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;" title="Parcelar em N×">🧾</button>') + '<button class="btn-mini" data-excluir-transacao="' + t.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;background:#fee2e2;color:#dc2626;" title="Excluir">🗑️</button></div></div>';
            });
            html += '</div>';
        }
        container.innerHTML = html;
    }
    function renderizarEmprestimos() {
        const container = getEl('lista-emprestimos'); const empty = getEl('empty-emprestimos');
        if (emprestimos.length === 0) { container.innerHTML = ''; empty.style.display = 'block'; getEl('total-emprestado').textContent = formatarMoeda(0); getEl('total-a-receber').textContent = formatarMoeda(0); return; }
        empty.style.display = 'none';
        let html = ''; let totalEmp = 0, totalRec = 0;
        emprestimos.forEach(e => {
            const valor = e.valorPrincipal || 0;
            const pendentes = (e.parcelas || []).filter(p => p.status !== 'pago');
            if (e.tipo === 'emprestei') { totalEmp += valor; totalRec += pendentes.reduce((s, p) => s + (Number(p.valor) || 0), 0); }
            html += '<div class="emprestimo-item"><div><strong>' + escapar(e.nome) + '</strong><br><small>' + pendentes.length + ' parcela(s) pendente(s)</small><br>' + (e.parcelas || []).map((p, i) => '<button data-pagar-parcela="' + e.id + ':' + i + '" style="width:auto;margin:4px 4px 0 0;padding:6px 10px;font-size:12px;background:' + (p.status === 'pago' ? '#d1fae5;color:#065f46' : '#f3f4f6;color:#374151') + ';">' + p.numero + 'ª ' + (p.status === 'pago' ? '✅ paga' : '⏳ ' + formatarMoeda(p.valor)) + '</button>').join('') + '</div><div style="text-align:right;color:' + (e.tipo === 'emprestei' ? '#10b981' : '#dc2626') + ';">' + (e.tipo === 'emprestei' ? '+ ' : '- ') + formatarMoeda(valor) + '<br><button data-excluir-emprestimo="' + e.id + '" style="width:auto;margin:6px 0 0;padding:6px 10px;font-size:12px;background:#fee2e2;color:#dc2626;">🗑️ Excluir</button></div></div>';
        });
        container.innerHTML = html;
        getEl('total-emprestado').textContent = formatarMoeda(totalEmp);
        getEl('total-a-receber').textContent = formatarMoeda(totalRec);
    }
    // ---------- RELATÓRIO COM FILTROS (ideias 50+51) ----------
    // Qualquer intervalo de datas, tipo e categorias: totais, gasto por
    // categoria e a lista filtrada. O PDF sai pela impressão do navegador
    // (em "Salvar como PDF") e o CSV baixa só o que está filtrado.
    let relatorioFiltros = { inicio: '', fim: '', tipo: '', categorias: [] };
    function filtrarRelatorio() {
        const inicio = relatorioFiltros.inicio || (anoAtual + '-' + String(mesAtual + 1).padStart(2, '0') + '-01');
        const fim = relatorioFiltros.fim || isoLocal(new Date(anoAtual, mesAtual + 1, 0));
        return transacoes.filter(t => {
            if (t.transferencia) return false;
            if (!t.data || t.data < inicio || t.data > fim) return false;
            if (relatorioFiltros.tipo && t.tipo !== relatorioFiltros.tipo) return false;
            if (relatorioFiltros.categorias.length > 0 && !relatorioFiltros.categorias.includes(t.categoria)) return false;
            return true;
        }).sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
    }
    function renderizarRelatorio() {
        const resultado = getEl('relatorio-resultado'); if (!resultado) return;
        if (!relatorioFiltros.inicio) relatorioFiltros.inicio = anoAtual + '-' + String(mesAtual + 1).padStart(2, '0') + '-01';
        if (!relatorioFiltros.fim) relatorioFiltros.fim = isoLocal(new Date(anoAtual, mesAtual + 1, 0));
        const inpI = getEl('relatorio-inicio'); if (inpI && inpI.value !== relatorioFiltros.inicio) inpI.value = relatorioFiltros.inicio;
        const inpF = getEl('relatorio-fim'); if (inpF && inpF.value !== relatorioFiltros.fim) inpF.value = relatorioFiltros.fim;
        const selT = getEl('relatorio-tipo'); if (selT) selT.value = relatorioFiltros.tipo || '';
        const chips = getEl('relatorio-categorias');
        if (chips) {
            const ativas = relatorioFiltros.categorias;
            chips.innerHTML = '<button data-rel-categoria="__todas" style="width:auto;margin:0;padding:6px 12px;font-size:13px;background:' + (ativas.length === 0 ? '#059669' : '#f3f4f6') + ';color:' + (ativas.length === 0 ? '#fff' : '#374151') + ';">Todas</button>'
                + categorias.map(c => { const on = ativas.length === 0 || ativas.includes(c.nome); return '<button data-rel-categoria="' + escapar(c.nome) + '" style="width:auto;margin:0;padding:6px 12px;font-size:13px;background:' + (on ? (c.cor || '#059669') : '#f3f4f6') + ';color:' + (on ? '#fff' : '#374151') + ';">' + escapar(c.nome) + '</button>'; }).join('');
        }
        const lista = filtrarRelatorio();
        const receitas = lista.filter(t => t.tipo === 'receita').reduce((s, t) => s + (Number(t.valor) || 0), 0);
        const despesas = lista.filter(t => t.tipo === 'despesa').reduce((s, t) => s + (Number(t.valor) || 0), 0);
        const porCat = {};
        lista.filter(t => t.tipo === 'despesa').forEach(t => { porCat[t.categoria || 'Outros'] = (porCat[t.categoria || 'Outros'] || 0) + (Number(t.valor) || 0); });
        const catsOrdenadas = Object.keys(porCat).sort((a, b) => porCat[b] - porCat[a]);
        const maiorCat = catsOrdenadas.length ? porCat[catsOrdenadas[0]] : 0;
        let html = '<div style="display:flex;gap:12px;flex-wrap:wrap;font-size:14px;margin-bottom:10px;">'
            + '<span style="color:#059669;font-weight:700;">📈 Receitas: ' + formatarMoeda(receitas) + '</span>'
            + '<span style="color:#dc2626;font-weight:700;">📉 Despesas: ' + formatarMoeda(despesas) + '</span>'
            + '<span style="font-weight:700;">Resultado: ' + formatarMoeda(receitas - despesas) + '</span></div>';
        if (catsOrdenadas.length > 0) {
            html += '<div style="margin-bottom:10px;">' + catsOrdenadas.slice(0, 6).map(nome => {
                const cat = categorias.find(c => c.nome === nome);
                const pct = maiorCat > 0 ? Math.round(porCat[nome] / maiorCat * 100) : 0;
                return '<div style="display:flex;align-items:center;gap:8px;font-size:13px;margin:4px 0;"><span style="width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(nome) + '</span><span style="flex:1;background:#f3f4f6;border-radius:6px;height:10px;"><span style="display:block;height:10px;border-radius:6px;background:' + (cat && cat.cor ? cat.cor : '#059669') + ';width:' + pct + '%;"></span></span><strong style="min-width:90px;text-align:right;">' + formatarMoeda(porCat[nome]) + '</strong></div>';
            }).join('') + '</div>';
        }
        if (lista.length === 0) html += '<div class="empty-state"><p>📄 Nada neste filtro.</p></div>';
        else {
            const visiveis = lista.slice(-50).reverse();
            html += '<div style="max-height:300px;overflow-y:auto;">' + visiveis.map(t => {
                const d = new Date((t.data || '') + 'T00:00:00');
                const dataBR = isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                return '<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid #f3f4f6;font-size:14px;"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + dataBR + ' • ' + escapar(t.descricao || t.categoria || '') + ' <small style="color:#6b7280;">(' + escapar(t.categoria || '') + ')</small></span><span style="font-weight:700;flex-shrink:0;color:' + (t.tipo === 'receita' ? '#059669' : '#dc2626') + ';">' + (t.tipo === 'receita' ? '+' : '−') + ' ' + formatarMoeda(Number(t.valor) || 0) + '</span></div>';
            }).join('') + '</div>';
            if (lista.length > 50) html += '<p style="margin:8px 0 0;font-size:13px;color:#6b7280;text-align:center;">Mostrando as 50 mais recentes de ' + lista.length + '.</p>';
        }
        resultado.innerHTML = html;
    }
    function gerarHTMLRelatorio() {
        const lista = filtrarRelatorio();
        const receitas = lista.filter(t => t.tipo === 'receita').reduce((s, t) => s + (Number(t.valor) || 0), 0);
        const despesas = lista.filter(t => t.tipo === 'despesa').reduce((s, t) => s + (Number(t.valor) || 0), 0);
        const fmt = d => { const x = new Date((d || '') + 'T00:00:00'); return isNaN(x) ? '' : x.toLocaleDateString('pt-BR'); };
        const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const linhas = lista.map(t => '<tr><td>' + fmt(t.data) + '</td><td>' + esc(t.descricao || '') + '</td><td>' + esc(t.categoria || '') + '</td><td>' + (t.tipo === 'receita' ? 'Receita' : 'Despesa') + '</td><td style="text-align:right;">' + formatarMoeda(Number(t.valor) || 0) + '</td></tr>').join('');
        return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório — Meu Dinheiro</title><style>body{font-family:sans-serif;margin:24px;color:#111;}h1{font-size:20px;}table{width:100%;border-collapse:collapse;margin-top:12px;}th,td{border-bottom:1px solid #ddd;padding:6px 4px;font-size:13px;text-align:left;}th{background:#f3f4f6;}</style></head><body>'
            + '<h1>💰 Relatório — Meu Dinheiro</h1>'
            + '<p>Período: ' + fmt(relatorioFiltros.inicio) + ' a ' + fmt(relatorioFiltros.fim) + ' • Tipo: ' + (relatorioFiltros.tipo === 'receita' ? 'Receitas' : relatorioFiltros.tipo === 'despesa' ? 'Despesas' : 'Todas') + ' • Categorias: ' + (relatorioFiltros.categorias.length ? relatorioFiltros.categorias.map(esc).join(', ') : 'Todas') + '</p>'
            + '<p><strong>Receitas:</strong> ' + formatarMoeda(receitas) + ' &nbsp; <strong>Despesas:</strong> ' + formatarMoeda(despesas) + ' &nbsp; <strong>Resultado:</strong> ' + formatarMoeda(receitas - despesas) + '</p>'
            + '<table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th style="text-align:right;">Valor</th></tr></thead><tbody>' + linhas + '</tbody></table>'
            + '<p style="color:#666;font-size:12px;">Gerado pelo Meu Dinheiro.</p></body></html>';
    }
    function imprimirRelatorio() {
        let win = null;
        try { win = window.open('', '_blank'); } catch (e) { win = null; }
        if (!win || !win.document) { toast('Não consegui abrir a janela de impressão. Permita pop-ups e tente de novo.'); return; }
        win.document.write(gerarHTMLRelatorio());
        win.document.close();
        win.focus();
        try { win.print(); } catch (e) {}
    }
    function exportarRelatorioCSV() {
        const lista = filtrarRelatorio();
        if (lista.length === 0) { toast('Nada neste filtro para exportar.'); return; }
        let csv = 'Data,Tipo,Categoria,Subcategoria,Descrição,Conta,Valor (R$)\n';
        lista.forEach(t => {
            const conta = contas.find(c => c.id === t.contaId); const nomeConta = conta ? conta.nome : 'Conta';
            const valor = t.tipo === 'despesa' ? -t.valor : t.valor;
            const desc = '"' + String(t.descricao || '').replace(/"/g, '""') + '"';
            csv += t.data + ',' + t.tipo + ',' + t.categoria + ',' + (t.subcategoria || '') + ',' + desc + ',' + nomeConta + ',' + Number(valor).toFixed(2).replace('.', ',') + '\n';
        });
        baixarArquivo('relatorio-' + relatorioFiltros.inicio + '_a_' + relatorioFiltros.fim + '.csv', '\ufeff' + csv, 'text/csv;charset=utf-8;');
        toast('Relatório exportado em CSV!');
    }
    function renderizarPlanejamento() {
        renderizarRelatorio();
        const container = getEl('planejamento-container'); const gastos = calcularGastosPorCategoria();
        const categoriasPlanejadas = categorias.filter(c => orcamentos[c.nome]);
        if (categoriasPlanejadas.length === 0) { container.innerHTML = '<div class="empty-state"><p>📝 Nenhum orçamento definido.</p></div>'; return; }
        let html = '';
        categoriasPlanejadas.forEach(cat => {
            const limite = orcamentos[cat.nome]; const gasto = gastos[cat.nome] || 0; const percentual = limite > 0 ? (gasto / limite) * 100 : 0;
            html += '<div class="orcamento-item"><div class="orcamento-header"><span>' + escapar(cat.nome) + '</span><span>' + formatarMoeda(gasto) + ' / ' + formatarMoeda(limite) + '</span></div><div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(percentual, 100) + '%;background:' + (percentual > 100 ? '#dc2626' : 'var(--accent,#820AD1)') + ';"></div></div></div><button data-remover-orcamento="' + escapar(cat.nome) + '" style="width:auto;margin:4px 0 0;padding:6px 10px;font-size:12px;background:#fee2e2;color:#dc2626;">Remover orçamento</button></div>';
        });
        container.innerHTML = html;
        if (typeof Chart === 'undefined') return;
        if (planejamentoChartInstance) planejamentoChartInstance.destroy();
        const ctx = getEl('grafico-planejamento'); if (!ctx) return;
        planejamentoChartInstance = new Chart(ctx.getContext('2d'), { type: 'bar', data: { labels: categoriasPlanejadas.map(c => c.nome), datasets: [{ label: 'Gasto', data: categoriasPlanejadas.map(c => gastos[c.nome] || 0), backgroundColor: '#f97316' }, { label: 'Limite', data: categoriasPlanejadas.map(c => orcamentos[c.nome]), backgroundColor: '#3b82f6' }] }, options: { responsive: true } });
    }
    function atualizarTudo() { historicoPrecoAberto = null; atualizarCabecalho(); renderizarDashboard(); renderizarPainel(); renderizarTransacoesAgrupadas(); renderizarEmprestimos(); if (getEl('tela-planejamento').classList.contains('ativa')) renderizarPlanejamento(); }
    function abrirModal(modalOverlay) { if (!modalOverlay) return; modalOverlay.style.display = 'flex'; setTimeout(() => modalOverlay.classList.add('ativo'), 10); }
    function fecharModal(modalOverlay) { if (!modalOverlay) return; modalOverlay.classList.remove('ativo'); setTimeout(() => { modalOverlay.style.display = 'none'; }, 300); }

    // ---------- SEÇÕES DA TELA PRINCIPAL (v3.74.0) ----------
    // Só organização visual: os cartões continuam os mesmos, só passam a
    // viver dentro de <section> na Principal. O estado aberto/fechado fica
    // em preferencias.secoes e persiste no banco local (meu-dinheiro-db-v1).
    // O colapso é por estado (renderização condicional, como no nativo) —
    // sem animação de altura, que seria gambiarra só de web.
    const SECOES_PADRAO = { 'no-momento': true, metas: true, orcamentos: true, contas: true, analises: false, investimentos: false, familia: false, aprendizado: false };
    function estadoSecoes() { if (!preferencias.secoes || typeof preferencias.secoes !== 'object') preferencias.secoes = Object.assign({}, SECOES_PADRAO); return preferencias.secoes; }
    function aplicarSecoes() {
        const estados = estadoSecoes();
        document.querySelectorAll('.secao[data-secao]').forEach(sec => {
            const chave = sec.dataset.secao;
            const aberta = estados[chave] === undefined ? true : !!estados[chave];
            sec.classList.toggle('fechada', !aberta);
            const btn = sec.querySelector('.secao-titulo');
            if (btn) btn.setAttribute('aria-expanded', aberta ? 'true' : 'false');
        });
    }
    function alternarSecao(chave) { const estados = estadoSecoes(); estados[chave] = !(estados[chave] === undefined ? true : !!estados[chave]); salvarLocal(); aplicarSecoes(); }
    function abrirSecao(chave) { const estados = estadoSecoes(); if (!estados[chave]) { estados[chave] = true; salvarLocal(); aplicarSecoes(); } }
    function preencherSelectContas() {
        const sel = getEl('modal-conta'); if (!sel) return;
        const atual = sel.value;
        sel.innerHTML = '<option value="">Selecione a conta...</option>' + contas.map(c => '<option value="' + c.id + '">' + escapar(c.nome) + (c.tipo === 'credito' ? ' (cartão)' : '') + '</option>').join('');
        if (atual && contas.some(c => c.id === atual)) sel.value = atual;
    }
    function renderizarChipsCategorias() {
        const container = getEl('categorias-chips-container'); if (!container) return;
        container.innerHTML = '';
        categorias.forEach(cat => {
            const chip = document.createElement('span'); chip.className = 'categoria-chip' + (categoriaSelecionada === cat.nome ? ' ativo' : '');
            chip.innerHTML = '<span style="color:' + (cat.cor || '#059669') + ';">●</span> ' + escapar(cat.nome);
            chip.addEventListener('click', () => { categoriaSelecionada = cat.nome; categoriaEscolhidaManual = true; renderizarChipsCategorias(); });
            container.appendChild(chip);
        });
        atualizarListaSubcategorias();
        if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) {} }
    }
    // Subcategorias (ideia 5): sugere as subcategorias já usadas na
    // categoria escolhida, para não criar "Mercado", "mercado" e "MERCADO".
    function atualizarListaSubcategorias() {
        const dl = getEl('lista-subcategorias'); if (!dl) return;
        const vistas = {};
        transacoes.forEach(t => { if (t.categoria === categoriaSelecionada && (t.subcategoria || '').trim()) vistas[t.subcategoria.trim()] = true; });
        dl.innerHTML = Object.keys(vistas).sort().map(s => '<option value="' + escapar(s) + '">').join('');
    }
    function abrirModalContas(contaId, tipoForcado) {
        editandoContaId = contaId || null;
        renderizarListaContasModal();
        const conta = contaId ? contas.find(c => c.id === contaId) : null;
        getEl('nova-conta-nome').value = conta ? conta.nome : '';
        bancoSelecionado = conta ? (conta.banco || (detectarBancoPorNome(conta.nome) || {}).ispb || null) : null;
        const buscaBanco = getEl('buscar-banco'); if (buscaBanco) buscaBanco.value = '';
        renderizarBancoPicker('');
        atualizarPreviewBanco();
        const tipo = tipoForcado || (conta ? conta.tipo : 'normal');
        document.querySelector('input[name="tipo-conta"][value="' + tipo + '"]').checked = true;
        atualizarCamposTipoConta();
        if (conta && conta.tipo === 'normal') { getEl('nova-conta-saldo-inicial').value = (conta.saldoInicial || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); getEl('nova-conta-incluir-total').checked = conta.incluirNoTotal !== false; }
        if (conta && conta.tipo === 'credito') { getEl('cartao-limite').value = (conta.limite || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); getEl('cartao-dia-fechamento').value = conta.diaFechamento || 1; getEl('cartao-dia-vencimento').value = conta.diaVencimento || 10; }
        getEl('btn-criar-conta').textContent = conta ? 'Salvar alterações' : 'Criar Conta';
        abrirModal(getEl('modal-contas'));
    }
    function atualizarCamposTipoConta() {
        const tipo = document.querySelector('input[name="tipo-conta"]:checked');
        const v = tipo ? tipo.value : 'normal';
        getEl('campos-conta-normal').style.display = v === 'normal' ? 'block' : 'none';
        getEl('campos-cartao-credito').style.display = v === 'credito' ? 'block' : 'none';
    }
    function renderizarListaContasModal() {
        const ul = getEl('lista-contas-modal'); if (!ul) return; ul.innerHTML = '';
        contas.forEach(c => {
            const li = document.createElement('li');
            li.innerHTML = '<span style="display:flex;align-items:center;gap:10px;min-width:0;">' + iconeContaHTML(c, 32) + '<span>' + escapar(c.nome) + ' • ' + (c.tipo === 'credito' ? 'Cartão' : 'Conta') + '</span></span><span><button data-editar-conta="' + c.id + '" style="width:auto;margin:0 4px 0 0;padding:6px 10px;font-size:13px;">✏️</button><button data-excluir-conta="' + c.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;background:#fee2e2;color:#dc2626;">🗑️</button></span>';
            ul.appendChild(li);
        });
    }
    // Seletor de banco (v3.75.0): grade com os bancos mais comuns + busca na
    // base completa (cdn-index do logos-bancos-br, baixado sob demanda).
    function renderizarBancoPicker(filtro) {
        const grid = getEl('banco-picker'); if (!grid) return;
        const q = normalizarTexto(filtro || '').replace(/[^a-z0-9]+/g, ' ').trim();
        const palavras = q ? q.split(' ') : [];
        const lista = BANCOS_TOPO.filter(b => {
            if (!q) return true;
            const alvo = normalizarTexto(b.nome + ' ' + b.apelidos.join(' ') + ' ' + (b.compe || '')).replace(/[^a-z0-9]+/g, ' ');
            return palavras.every(p => alvo.includes(p));
        });
        let html = lista.map(b => {
            const sel = bancoSelecionado === b.ispb ? ' selecionado' : '';
            const logo = logoBancoHTML({ nome: b.nome, banco: b.ispb }, 40);
            return '<button type="button" class="banco-picker-item' + sel + '" data-banco-ispb="' + b.ispb + '" data-banco-nome="' + escapar(b.nome) + '">' + logo + '<span>' + escapar(b.nome) + '</span></button>';
        }).join('');
        if (!lista.length) html = '<p style="grid-column:1/-1;font-size:13px;color:#6b7280;margin:4px 0;">Nenhum banco comum com esse nome. ' + (q.length >= 2 ? 'Tentando buscar na base completa…' : 'Digite pelo menos 2 letras para buscar na base completa.') + '</p>';
        html += '<button type="button" class="banco-picker-item" data-banco-ispb="" data-banco-nome=""><span style="font-size:22px;">🏦</span><span>Outro / sem banco</span></button>';
        grid.innerHTML = html;
        grid.querySelectorAll('[data-banco-ispb]').forEach(btn => {
            btn.addEventListener('click', () => {
                bancoSelecionado = btn.dataset.bancoIspb || null;
                const nomeInput = getEl('nova-conta-nome');
                if (bancoSelecionado && nomeInput && !nomeInput.value.trim()) nomeInput.value = btn.dataset.bancoNome;
                atualizarPreviewBanco();
                renderizarBancoPicker(getEl('buscar-banco') ? getEl('buscar-banco').value : '');
            });
        });
        if (q.length >= 2 && !lista.length) buscarBancoNaBaseCompleta(q);
    }
    async function buscarBancoNaBaseCompleta(q) {
        const grid = getEl('banco-picker'); if (!grid) return;
        try {
            if (!bancosIndiceCompleto) {
                const res = await fetch('https://cdn.jsdelivr.net/gh/rzmt/logos-bancos-br@' + BANCOS_CDN_VERSAO + '/data/cdn-index.min.json');
                if (!res.ok) throw new Error('HTTP ' + res.status);
                bancosIndiceCompleto = await res.json();
            }
            const inst = (bancosIndiceCompleto && bancosIndiceCompleto.institutions) || {};
            // Evita misturar resultados de uma busca antiga com o texto atual.
            const buscaAtual = getEl('buscar-banco');
            if (!buscaAtual || normalizarTexto(buscaAtual.value).replace(/[^a-z0-9]+/g, ' ').trim() !== q) return;
            const achados = [];
            for (const ispb in inst) {
                const e = inst[ispb]; if (!e || e[2] !== 3) continue; // só quem tem logo
                const nome = e[1] || '';
                const alvo = normalizarTexto(nome).replace(/[^a-z0-9]+/g, ' ');
                if (q.split(' ').every(p => alvo.includes(p))) achados.push({ ispb: e[3] || ispb, nome });
                if (achados.length >= 12) break;
            }
            if (!achados.length) { grid.innerHTML += '<p style="grid-column:1/-1;font-size:13px;color:#6b7280;">Nada na base completa para "' + escapar(q) + '".</p>'; return; }
            const extras = achados.map(b => {
                const logo = '<img class="logo-banco-img" src="' + urlLogoBanco(b.ispb) + '" data-ispb="' + b.ispb + '" data-passo="svg-cdn" alt="' + escapar(b.nome) + '" loading="lazy" style="width:40px;height:40px;">';
                return '<button type="button" class="banco-picker-item" data-banco-ispb="' + b.ispb + '" data-banco-nome="' + escapar(b.nome) + '">' + logo + '<span>' + escapar(b.nome) + '</span></button>';
            }).join('');
            grid.innerHTML += extras;
            grid.querySelectorAll('[data-banco-ispb]').forEach(btn => {
                btn.addEventListener('click', () => {
                    bancoSelecionado = btn.dataset.bancoIspb || null;
                    const nomeInput = getEl('nova-conta-nome');
                    if (bancoSelecionado && nomeInput && !nomeInput.value.trim()) nomeInput.value = btn.dataset.bancoNome;
                    atualizarPreviewBanco();
                });
            });
        } catch (e) {
            grid.innerHTML += '<p style="grid-column:1/-1;font-size:13px;color:#6b7280;">Sem conexão para buscar na base completa — os bancos principais estão acima.</p>';
        }
    }
    function atualizarPreviewBanco() {
        const prev = getEl('banco-escolhido-preview'); if (!prev) return;
        const nome = (getEl('nova-conta-nome') || {}).value || '';
        const conta = { nome, banco: bancoSelecionado || undefined };
        const banco = detectarBanco(conta);
        if (!banco) { prev.innerHTML = '<span style="font-size:13px;color:#6b7280;">Sem logo — vai aparecer a inicial da conta.</span>'; return; }
        prev.innerHTML = '<span style="display:flex;align-items:center;gap:10px;">' + logoBancoHTML(conta, 36) + '<span style="font-size:14px;"><strong>' + escapar(banco.nome) + '</strong>' + (banco.compe ? ' • código ' + escapar(banco.compe) : '') + '</span></span>';
    }
    // Duplicar transação: abre o modal já preenchido com os dados da
    // original, mas como uma transação NOVA (sem id de edição) e com a
    // data de hoje. Comprovante e áudio não são copiados — são arquivos
    // da transação original, não dados guardados no app.
    function abrirModalTransacao(transacaoId, duplicar, tipoInicial) {
        editandoTransacaoId = duplicar ? null : (transacaoId || null);
        duplicandoTransacao = !!duplicar;
        categoriaEscolhidaManual = false; // Sugestão volta a valer até o usuário tocar num chip.
        const t = transacaoId ? transacoes.find(x => x.id === transacaoId) : null;
        if (t && t.transferencia) { toast('Transferências são um par: exclua as duas pernas na lista e crie uma nova.'); return; }
        preencherSelectContas(); renderizarChipsCategorias();
        if (t) {
            tipoTransacaoAtual = t.tipo; categoriaSelecionada = t.categoria || 'Alimentação';
            getEl('modal-titulo').textContent = duplicar
                ? (t.tipo === 'receita' ? 'Nova receita' : 'Nova despesa')
                : (t.tipo === 'receita' ? 'Editar receita' : 'Editar despesa');
            getEl('modal-valor').value = (Number(t.valor) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            getEl('modal-conta').value = t.contaId || '';
            if (duplicar) getEl('modal-data').valueAsDate = new Date(); else getEl('modal-data').value = t.data || '';
            getEl('modal-descricao').value = t.descricao || ''; getEl('modal-observacao').value = t.observacao || '';
            getEl('modal-tags').value = (t.tags || []).join(', '); getEl('modal-repetir').value = t.repetir || 'nunca';
            getEl('modal-subcategoria').value = t.subcategoria || '';
            getEl('modal-receita-fixa').checked = !!t.receitaFixa; getEl('modal-lembrar').checked = !!t.lembrar;
            getEl('modal-recebido').checked = t.recebido !== false;
            getEl('modal-escopo').value = escopoDe(t);
            comprovanteNome = duplicar ? '' : (t.comprovante && String(t.comprovante).indexOf('data:') === 0 ? 'Comprovante anexado' : (t.comprovante || '')); comprovanteDados = duplicar ? '' : (t.comprovante && String(t.comprovante).indexOf('data:') === 0 ? t.comprovante : ''); audioGravado = duplicar ? false : !!t.audio;
        } else {
            tipoTransacaoAtual = tipoInicial === 'despesa' ? 'despesa' : 'receita'; categoriaSelecionada = 'Alimentação';
            getEl('modal-titulo').textContent = tipoTransacaoAtual === 'despesa' ? 'Nova despesa' : 'Nova receita';
            getEl('modal-valor').value = ''; getEl('modal-descricao').value = ''; getEl('modal-observacao').value = ''; getEl('modal-tags').value = ''; getEl('modal-subcategoria').value = '';
            getEl('modal-repetir').value = 'nunca'; getEl('modal-receita-fixa').checked = false; getEl('modal-lembrar').checked = false; getEl('modal-recebido').checked = true;
            getEl('modal-escopo').value = 'pessoal';
            getEl('modal-data').valueAsDate = new Date(); comprovanteNome = ''; comprovanteDados = ''; audioGravado = false;
        }
        getEl('comprovante-nome').textContent = comprovanteNome || '';
        getEl('audio-gravado-info').style.display = audioGravado ? 'block' : 'none';
        getEl('tipo-receita-btn').classList.toggle('ativo', tipoTransacaoAtual === 'receita');
        getEl('tipo-despesa-btn').classList.toggle('ativo', tipoTransacaoAtual === 'despesa');
        renderizarChipsCategorias(); abrirModal(getEl('modal-transacao'));
    }
    function abrirModalPlanejamento() {
        const c = getEl('orcamentos-container'); c.innerHTML = '';
        const divTot = document.createElement('div'); divTot.style.marginBottom = '12px';
        divTot.innerHTML = '<label style="font-size:14px;font-weight:700;">💰 Orçamento total do mês (teto geral)</label><input type="text" class="moeda" id="orcamento-total-input" value="' + (orcamentoTotal ? Number(orcamentoTotal).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0,00') + '">';
        c.appendChild(divTot);
        categorias.forEach(cat => {
            const div = document.createElement('div'); div.style.marginBottom = '12px';
            div.innerHTML = '<label style="font-size:14px;">' + escapar(cat.nome) + '</label><input type="text" class="moeda orcamento-input" data-categoria="' + escapar(cat.nome) + '" value="' + (orcamentos[cat.nome] ? Number(orcamentos[cat.nome]).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0,00') + '">';
            c.appendChild(div);
        });
        configurarMascaras(); abrirModal(getEl('modal-planejamento'));
    }
    function renderizarListaCategoriasModal() {
        const el = getEl('lista-categorias-modal'); if (!el) return; el.innerHTML = '';
        categorias.forEach(cat => {
            const div = document.createElement('div'); div.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #eee;';
            div.innerHTML = '<span><span style="color:' + (cat.cor || '#059669') + ';">●</span> ' + escapar(cat.nome) + '</span><button data-excluir-categoria="' + escapar(cat.nome) + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;background:#fee2e2;color:#dc2626;">🗑️</button>';
            el.appendChild(div);
        });
    }

    // ---------- 🧾 PARCELAR COMPRA ----------
    // Divide uma despesa em N parcelas mensais (2 a 12): o valor é
    // repartido em centavos (o resto vai para a última parcela) e cada
    // parcela cai no mesmo dia dos meses seguintes (dia 31 vira 28 em
    // fevereiro). As parcelas ficam ligadas pelo campo parcelaGrupo e a
    // descrição ganha "(i/N)". A original sai e entram as N parcelas;
    // comprovante e áudio não são copiados — são da compra original.
    function calcularParcelas(valorTotal, vezes, dataInicialISO) {
        const totalCentavos = Math.round((Number(valorTotal) || 0) * 100);
        const base = Math.floor(totalCentavos / vezes);
        const resto = totalCentavos - base * vezes;
        const baseData = new Date((dataInicialISO || '') + 'T00:00:00');
        const dia = isNaN(baseData) ? 1 : baseData.getDate();
        const ano0 = isNaN(baseData) ? anoAtual : baseData.getFullYear();
        const mes0 = isNaN(baseData) ? mesAtual : baseData.getMonth();
        const parcelas = [];
        for (let i = 0; i < vezes; i++) {
            const alvo = new Date(ano0, mes0 + i, 1);
            const diasNoMes = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
            const d = Math.min(dia, diasNoMes);
            const data = alvo.getFullYear() + '-' + String(alvo.getMonth() + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            parcelas.push({ valor: (i === vezes - 1 ? base + resto : base) / 100, data });
        }
        return parcelas;
    }
    function abrirModalParcelar(transacaoId) {
        const t = transacoes.find(x => x.id === transacaoId);
        if (!t) return;
        if (t.tipo !== 'despesa' || t.transferencia) { toast(t.transferencia ? 'Transferências não podem ser parceladas.' : 'Só dá para parcelar despesas.'); return; }
        if (t.parcelaGrupo) { toast('Essa parcela já faz parte de um parcelamento.'); return; }
        parcelarAlvoId = t.id;
        const conta = contas.find(c => c.id === t.contaId);
        getEl('parcelar-resumo').textContent = '"' + (t.descricao || t.categoria || 'Despesa') + '" — ' + formatarMoeda(t.valor) + ' • ' + (conta ? conta.nome : 'Conta') + ' • ' + new Date((t.data || '') + 'T00:00:00').toLocaleDateString('pt-BR');
        getEl('parcelar-vezes').value = '3';
        atualizarPreviaParcelar();
        abrirModal(getEl('modal-parcelar'));
    }
    function atualizarPreviaParcelar() {
        const t = transacoes.find(x => x.id === parcelarAlvoId);
        const previa = getEl('parcelar-previa'); if (!previa) return;
        if (!t) { previa.textContent = ''; return; }
        const vezes = parseInt(getEl('parcelar-vezes').value, 10) || 3;
        const parcelas = calcularParcelas(t.valor, vezes, t.data);
        const mesesAbrev = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
        const mesesTxt = parcelas.map(p => mesesAbrev[Number(p.data.slice(5, 7)) - 1] + '/' + p.data.slice(0, 4));
        const valores = parcelas.map(p => p.valor);
        let texto;
        if (valores.every(v => v === valores[0])) texto = vezes + ' × ' + formatarMoeda(valores[0]);
        else {
            const grupos = [];
            valores.forEach(v => { const g = grupos.find(x => x.valor === v); if (g) g.qtd++; else grupos.push({ valor: v, qtd: 1 }); });
            texto = grupos.map(g => g.qtd + ' × ' + formatarMoeda(g.valor)).join(' + ');
        }
        texto += ' — ' + (vezes <= 3 ? mesesTxt.join(', ') : mesesTxt[0] + ' a ' + mesesTxt[mesesTxt.length - 1]);
        previa.textContent = texto;
    }
    async function confirmarParcelamento() {
        const t = transacoes.find(x => x.id === parcelarAlvoId);
        if (!t) { fecharModal(getEl('modal-parcelar')); return; }
        const vezes = parseInt(getEl('parcelar-vezes').value, 10);
        if (!vezes || vezes < 2 || vezes > 12) { toast('Escolha de 2 a 12 parcelas.'); return; }
        if (t.tipo !== 'despesa' || t.parcelaGrupo) { fecharModal(getEl('modal-parcelar')); toast('Não dá para parcelar essa transação.'); return; }
        const parcelas = calcularParcelas(t.valor, vezes, t.data);
        const grupoId = gerarId();
        const baseDesc = t.descricao || t.categoria || 'Despesa';
        transacoes = transacoes.filter(x => x.id !== t.id);
        for (let i = 0; i < vezes; i++) {
            const nova = {
                id: gerarId(), tipo: 'despesa', valor: parcelas[i].valor,
                categoria: t.categoria, descricao: baseDesc + ' (' + (i + 1) + '/' + vezes + ')',
                data: parcelas[i].data, recebido: true, contaId: t.contaId,
                receitaFixa: false, repetir: 'nunca',
                observacao: t.observacao || '', tags: Array.isArray(t.tags) ? t.tags.slice() : [],
                lembrar: false, comprovante: '', audio: false,
                parcelaGrupo: grupoId, parcelaIndice: i + 1, parcelaTotal: vezes
            };
            transacoes.push(nova);
            await salvarFirebase('transacoes', nova);
        }
        salvarLocal(); fecharModal(getEl('modal-parcelar')); parcelarAlvoId = null; atualizarTudo();
        toast('Compra parcelada em ' + vezes + '×!');
    }

    // ---------- TRANSFERÊNCIA ENTRE CONTAS (ideia 12) ----------
    // Cria duas pernas ligadas pelo mesmo grupo: uma despesa na origem e uma
    // receita no destino, marcadas com transferencia: true. As pernas movem
    // os saldos, mas NÃO contam como receita/despesa do mês (os agregados
    // filtram t.transferencia) nem como gasto em nenhum card.
    function atualizarLogosTransferencia() {
        const o = contas.find(c => c.id === (getEl('transf-origem') || {}).value);
        const d = contas.find(c => c.id === (getEl('transf-destino') || {}).value);
        const lo = getEl('transf-origem-logo'); if (lo) lo.innerHTML = o ? iconeContaHTML(o, 32) : '';
        const ld = getEl('transf-destino-logo'); if (ld) ld.innerHTML = d ? iconeContaHTML(d, 32) : '';
    }
    function abrirModalTransferencia() {
        const normais = contas.filter(c => c.tipo === 'normal');
        if (normais.length < 2) { toast('Você precisa de pelo menos 2 contas para transferir.'); return; }
        const opts = normais.map(c => '<option value="' + c.id + '">' + escapar(c.nome) + '</option>').join('');
        getEl('transf-origem').innerHTML = opts;
        getEl('transf-destino').innerHTML = opts;
        getEl('transf-destino').selectedIndex = 1;
        atualizarLogosTransferencia();
        getEl('transf-valor').value = '';
        getEl('transf-data').valueAsDate = new Date();
        getEl('transf-descricao').value = '';
        abrirModal(getEl('modal-transferencia'));
    }
    function salvarTransferencia() {
        const origemId = getEl('transf-origem').value;
        const destinoId = getEl('transf-destino').value;
        const origem = contas.find(c => c.id === origemId);
        const destino = contas.find(c => c.id === destinoId);
        if (!origem || !destino || origem.tipo !== 'normal' || destino.tipo !== 'normal') { toast('Escolha duas contas válidas.'); return; }
        if (origemId === destinoId) { toast('A conta de origem e a de destino precisam ser diferentes.'); return; }
        const valor = converterMoedaParaFloat(getEl('transf-valor').value);
        if (!valor || valor <= 0) { toast('Digite um valor válido para transferir.'); return; }
        const data = getEl('transf-data').value || new Date().toISOString().slice(0, 10);
        const desc = getEl('transf-descricao').value.trim();
        const grupo = gerarId();
        const base = { categoria: 'Transferência', data, recebido: true, receitaFixa: false, repetir: 'nunca', observacao: '', tags: [], lembrar: false, comprovante: '', audio: false, transferencia: true, transferenciaGrupo: grupo };
        transacoes.push(Object.assign({ id: gerarId(), tipo: 'despesa', valor: Math.round(valor * 100) / 100, contaId: origemId, descricao: desc || ('Transferência para ' + destino.nome) }, base));
        transacoes.push(Object.assign({ id: gerarId(), tipo: 'receita', valor: Math.round(valor * 100) / 100, contaId: destinoId, descricao: desc || ('Transferência de ' + origem.nome) }, base));
        salvarLocal(); fecharModal(getEl('modal-transferencia')); atualizarTudo();
        toast('Transferência de ' + formatarMoeda(valor) + ' feita: ' + origem.nome + ' → ' + destino.nome + '. 🔄');
    }
    // ---------- VER COMPROVANTE (ideia 8) ----------
    function verComprovante(id) {
        const t = transacoes.find(x => x.id === id); if (!t || !t.comprovante) return;
        if (String(t.comprovante).indexOf('data:') !== 0) { toast('Esse comprovante só tem o nome do arquivo (foi anexado antes da atualização).'); return; }
        const ehImg = String(t.comprovante).indexOf('data:image/') === 0;
        const corpo = getEl('comprovante-viewer-conteudo');
        corpo.innerHTML = ehImg
            ? '<img src="' + t.comprovante + '" alt="Comprovante" style="max-width:100%;border-radius:12px;">'
            : '<embed src="' + t.comprovante + '" type="application/pdf" style="width:100%;height:60vh;">';
        const baixar = getEl('comprovante-viewer-baixar');
        baixar.href = t.comprovante;
        baixar.download = 'comprovante' + (ehImg ? '.jpg' : '.pdf');
        getEl('comprovante-viewer-titulo').textContent = '📎 ' + (t.descricao || t.categoria || 'Comprovante');
        abrirModal(getEl('modal-comprovante'));
    }
    // ---------- BACKUP E EXPORTAÇÃO ----------
    function baixarArquivo(nome, conteudo, tipo) {
        const blob = new Blob([conteudo], { type: tipo }); const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    }
    function exportarBackup() {
        const backup = { versao: APP_VERSION, data: new Date().toISOString(), contas, transacoes, emprestimos, orcamentos, categorias, preferencias, metaEconomia, atalhos, regrasCategoria, desafiosCumpridos, conquistas, investimentos, metasExtras, contasDivididas, mesadas, listaCompras, vaquinhas };
        baixarArquivo('meu-dinheiro-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(backup, null, 2), 'application/json');
        toast('Backup exportado com sucesso!');
    }
    function importarBackup(event) {
        const file = event.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const backup = JSON.parse(e.target.result);
                if (!backup.contas || !backup.transacoes) throw new Error('Arquivo inválido');
                if (confirm('Importar backup substituirá todos os dados atuais. Continuar?')) {
                    contas = backup.contas; transacoes = backup.transacoes; emprestimos = backup.emprestimos || []; orcamentos = backup.orcamentos || {};
                    if (backup.categorias) categorias = backup.categorias; if (backup.preferencias) preferencias = Object.assign(preferencias, backup.preferencias);
                    if (backup.metaEconomia) metaEconomia = normalizarMeta(backup.metaEconomia);
                    if (Array.isArray(backup.metasExtras)) metasExtras = backup.metasExtras.map(normalizarMeta).filter(m => m && Number(m.alvo) > 0);
                    if (Array.isArray(backup.atalhos)) atalhos = backup.atalhos.map(normalizarAtalho).filter(Boolean);
                    if (Array.isArray(backup.regrasCategoria)) regrasCategoria = backup.regrasCategoria.filter(r => r && typeof r.palavra === 'string' && typeof r.categoria === 'string').slice(0, 300);
                    if (Array.isArray(backup.desafiosCumpridos)) desafiosCumpridos = backup.desafiosCumpridos.filter(s => typeof s === 'string');
                    if (Array.isArray(backup.conquistas)) conquistas = backup.conquistas.filter(c => c && typeof c.id === 'string');
                    if (Array.isArray(backup.contasDivididas)) contasDivididas = backup.contasDivididas.filter(c => c && typeof c.descricao === 'string' && Number(c.valor) > 0 && Array.isArray(c.participantes));
                    if (Array.isArray(backup.mesadas)) mesadas = backup.mesadas.filter(m => m && typeof m.nome === 'string');
                    if (Array.isArray(backup.listaCompras)) listaCompras = backup.listaCompras.filter(i => i && typeof i.nome === 'string');
                    if (Array.isArray(backup.vaquinhas)) vaquinhas = backup.vaquinhas.filter(v => v && typeof v.nome === 'string' && Number(v.meta) > 0);
                    if (Array.isArray(backup.investimentos)) investimentos = backup.investimentos.filter(inv => inv && typeof inv.nome === 'string' && Number(inv.valorInicial) > 0).map(inv => ({ id: inv.id || gerarId(), nome: inv.nome, tipo: inv.tipo || 'Outro', valorInicial: Number(inv.valorInicial), data: inv.data || '', taxaAno: Number(inv.taxaAno) || 0, aportes: Array.isArray(inv.aportes) ? inv.aportes.filter(a => a && Number(a.valor) > 0).map(a => ({ valor: Number(a.valor), data: a.data || '' })) : [] }));
                    salvarLocal(); aplicarPreferencias(); location.reload();
                }
            } catch (error) { toast('Arquivo de backup inválido.'); }
            event.target.value = '';
        };
        reader.readAsText(file);
    }
    function exportarParaCSV() {
        if (transacoes.length === 0) { toast('Nenhuma transação para exportar.'); return; }
        let csv = 'Data,Tipo,Categoria,Subcategoria,Descrição,Conta,Valor (R$)\n';
        transacoes.slice().sort((a, b) => new Date(b.data) - new Date(a.data)).forEach(t => {
            const conta = contas.find(c => c.id === t.contaId); const nomeConta = conta ? conta.nome : 'Conta';
            const valor = t.tipo === 'despesa' ? -t.valor : t.valor;
            const desc = '"' + String(t.descricao || '').replace(/"/g, '""') + '"';
            csv += t.data + ',' + t.tipo + ',' + t.categoria + ',' + (t.subcategoria || '') + ',' + desc + ',' + nomeConta + ',' + Number(valor).toFixed(2).replace('.', ',') + '\n';
        });
        baixarArquivo('meu-dinheiro-' + (mesAtual + 1) + '-' + anoAtual + '.csv', '\ufeff' + csv, 'text/csv;charset=utf-8;');
        toast('Planilha exportada!');
    }

    // ---------- IMPORTAR EXTRATO CSV (NUBANK) ----------
    // Formatos aceitos (detectados pelo cabeçalho):
    //  - Fatura do cartão Nubank: date,category,title,amount
    //    (ex.: 2026-12-01,supermercado,Mercado ABC,89.90 — valor positivo = despesa)
    //  - Extrato da conta Nubank: Data;Valor;Identificador;Descrição
    //    (ex.: 01/12/2026;-15,90;;Pagamento de boleto — negativo = despesa)
    //  - CSV exportado por este app: Data,Tipo,Categoria,Descrição,Conta,Valor (R$)
    // Nada é importado sem a prévia: o usuário vê cada linha, desmarca o que
    // não quer e escolhe a conta de destino antes de confirmar.
    function dividirCSV(texto, sep) {
        const linhas = []; let linha = [], campo = '', aspas = false;
        for (let i = 0; i < texto.length; i++) {
            const ch = texto[i];
            if (aspas) {
                if (ch === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false; }
                else campo += ch;
            } else if (ch === '"') aspas = true;
            else if (ch === sep) { linha.push(campo); campo = ''; }
            else if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && texto[i + 1] === '\n') i++;
                linha.push(campo); campo = '';
                if (linha.some(c => c.trim() !== '')) linhas.push(linha);
                linha = [];
            } else campo += ch;
        }
        if (campo !== '' || linha.length) { linha.push(campo); if (linha.some(c => c.trim() !== '')) linhas.push(linha); }
        return linhas;
    }
    function cabecalhoTem(cab, nome) {
        return cab.some(x => { const n = normalizarTexto(x).trim(); return n === nome || n.indexOf(nome + ' ') === 0 || n.indexOf(nome + '(') === 0; });
    }
    function detectarFormatoCSV(cabecalho) {
        if (cabecalhoTem(cabecalho, 'date') && cabecalhoTem(cabecalho, 'amount')) return 'fatura';
        if (cabecalhoTem(cabecalho, 'data') && cabecalhoTem(cabecalho, 'tipo') && cabecalhoTem(cabecalho, 'valor')) return 'proprio';
        if (cabecalhoTem(cabecalho, 'data') && cabecalhoTem(cabecalho, 'valor')) return 'extrato';
        return null;
    }
    function indiceColunaCSV(cabecalho, nome) {
        for (let i = 0; i < cabecalho.length; i++) {
            const n = normalizarTexto(cabecalho[i]).trim();
            if (n === nome || n.indexOf(nome + ' ') === 0 || n.indexOf(nome + '(') === 0) return i;
        }
        return -1;
    }
    // Valor com ponto decimal (89.90), vírgula decimal (15,90 ou 1.234,56)
    // ou sinal de menos — sempre devolve o número com sinal, ou null.
    function parseValorCSV(s) {
        let v = String(s == null ? '' : s).trim().replace(/[^\d,.\-]/g, '');
        if (!v || v === '-') return null;
        const negativo = v.charAt(0) === '-';
        v = v.replace(/-/g, '');
        if (v.indexOf(',') >= 0 && v.indexOf('.') >= 0) v = v.replace(/\./g, '').replace(',', '.');
        else if (v.indexOf(',') >= 0) v = v.replace(',', '.');
        const n = parseFloat(v);
        if (!n || n <= 0) return null;
        return negativo ? -n : n;
    }
    // Aceita 2026-12-01 (fatura/próprio) e 01/12/2026 (extrato); devolve
    // 'YYYY-MM-DD' ou '' quando a data é inválida.
    function parseDataCSV(s) {
        s = String(s == null ? '' : s).trim();
        let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (m) {
            const d = new Date(+m[1], +m[2] - 1, +m[3]);
            if (isNaN(d) || d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return '';
            return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
        m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (m) {
            const d = new Date(+m[3], +m[2] - 1, +m[1]);
            if (isNaN(d) || d.getFullYear() !== +m[3] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[1]) return '';
            return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
        return '';
    }
    // Categoria da fatura (ex.: supermercado, transporte) para uma categoria
    // do app; null quando não há correspondência — aí vale a categoria padrão.
    function mapearCategoriaCSV(slug) {
        const n = normalizarTexto(slug || '').trim();
        if (!n) return null;
        const porNome = categorias.find(c => normalizarTexto(c.nome) === n);
        if (porNome) return porNome.nome;
        const mapa = { alimentacao: 'Alimentação', restaurante: 'Alimentação', supermercado: 'Alimentação', mercado: 'Alimentação', lanche: 'Alimentação', transporte: 'Transporte', uber: 'Transporte', taxi: 'Transporte', lazer: 'Lazer', entretenimento: 'Lazer', streaming: 'Lazer', jogos: 'Lazer', contas: 'Contas', servicos: 'Contas', assinatura: 'Contas', casa: 'Contas', saude: 'Saúde', farmacia: 'Saúde', educacao: 'Educação', curso: 'Educação', salario: 'Salário', rendimento: 'Salário', freelance: 'Freelance', trabalho: 'Freelance' };
        const nome = mapa[n];
        if (nome && categorias.some(c => c.nome === nome)) return nome;
        return null;
    }
    // ---------- CATEGORIZAÇÃO INTELIGENTE (ideias 55, 56 e 99) ----------
    // Sugere a categoria pela descrição e aprende com o usuário: quando um
    // gasto é lançado (à mão ou por importação) com uma categoria, o app
    // guarda a palavra principal da descrição ligada a ela — na próxima vez
    // que a palavra aparecer, a categoria vem pronta. Ordem da sugestão:
    // 1) mesma descrição já lançada antes; 2) regra aprendida; 3) mapa fixo.
    const PALAVRAS_IGNORADAS_CATEGORIA = new Set(['de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'para', 'pra', 'com', 'por', 'pagamento', 'pagto', 'compra', 'loja', 'estabelecimento', 'ltda', 'eireli', 'me', 'sa', 's', 'a', 'o', 'e', 'se', 'um', 'uma', 'os', 'as', 'ao', 'aos', 'pela', 'pelo', 'pelos', 'pelas', 'sem', 'sob', 'sobre', 'entre', 'ate', 'via', 'debito', 'credito']);
    const MAPA_PALAVRAS_CATEGORIA = { ifood: 'Alimentação', rappi: 'Alimentação', ubereats: 'Alimentação', mercado: 'Alimentação', supermercado: 'Alimentação', padaria: 'Alimentação', restaurante: 'Alimentação', lanche: 'Alimentação', lanchonete: 'Alimentação', acougue: 'Alimentação', hortifruti: 'Alimentação', marmita: 'Alimentação', uber: 'Transporte', taxi: 'Transporte', combustivel: 'Transporte', gasolina: 'Transporte', passagem: 'Transporte', metro: 'Transporte', onibus: 'Transporte', estacionamento: 'Transporte', netflix: 'Lazer', spotify: 'Lazer', deezer: 'Lazer', disney: 'Lazer', hbo: 'Lazer', prime: 'Lazer', cinema: 'Lazer', show: 'Lazer', jogo: 'Lazer', steam: 'Lazer', playstation: 'Lazer', xbox: 'Lazer', academia: 'Saúde', smartfit: 'Saúde', farmacia: 'Saúde', drogasil: 'Saúde', medico: 'Saúde', dentista: 'Saúde', hospital: 'Saúde', exame: 'Saúde', escola: 'Educação', curso: 'Educação', faculdade: 'Educação', livro: 'Educação', aluguel: 'Contas', condominio: 'Contas', energia: 'Contas', luz: 'Contas', agua: 'Contas', internet: 'Contas', telefone: 'Contas', claro: 'Contas', vivo: 'Contas', tim: 'Contas', enel: 'Contas', streaming: 'Lazer', assinatura: 'Contas', salario: 'Salário', freelance: 'Freelance' };
    function extrairPalavraChave(descricao) {
        const tokens = normalizarTexto(descricao || '').split(/[^a-z0-9]+/).filter(t => t.length >= 3 && !PALAVRAS_IGNORADAS_CATEGORIA.has(t));
        return tokens.length ? tokens[0] : '';
    }
    function sugerirCategoria(descricao, tipo) {
        const norm = normalizarTexto(descricao || '').trim();
        if (!norm) return null;
        for (let i = transacoes.length - 1; i >= 0; i--) {
            const t = transacoes[i];
            if (t.tipo === tipo && normalizarTexto(t.descricao || '').trim() === norm && categorias.some(c => c.nome === t.categoria)) return t.categoria;
        }
        const tokens = norm.split(/[^a-z0-9]+/).filter(Boolean);
        let melhor = null;
        regrasCategoria.forEach(r => {
            if (!r.palavra || !categorias.some(c => c.nome === r.categoria)) return;
            if (tokens.indexOf(r.palavra) >= 0 && (!melhor || r.palavra.length > melhor.palavra.length)) melhor = r;
        });
        if (melhor) return melhor.categoria;
        for (const tk of tokens) {
            const nome = MAPA_PALAVRAS_CATEGORIA[tk];
            if (nome && categorias.some(c => c.nome === nome)) return nome;
        }
        return null;
    }
    // ---------- LANÇAMENTO POR TEXTO LIVRE (ideia 9) ----------
    // "coxinha 15 no nubank" → despesa de R$ 15,00, "Coxinha", conta Nubank,
    // categoria sugerida (Alimentação). "recebi salário 2500" → receita.
    // O texto só PREENCHE o modal — nada é salvo sem o usuário conferir e
    // tocar em Salvar.
    function interpretarTextoLivre(texto) {
        const original = String(texto || '').trim();
        if (!original) return null;
        const norm = normalizarTexto(original);
        const mValor = norm.match(/(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:,\d{1,2})?(?![\d.])|\d+\.\d{1,2})/);
        if (!mValor) return { erro: 'Não achei nenhum valor no texto. Tente "coxinha 15 no nubank".' };
        // O token pode vir em pt-BR ("12,50" / "1.234,56") ou com ponto decimal
        // ("39.90"): milhar tem sempre 3 dígitos depois do ponto.
        let valor;
        if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(mValor[0])) valor = parseFloat(mValor[0].replace(/\./g, '').replace(',', '.'));
        else if (mValor[0].includes(',')) valor = parseFloat(mValor[0].replace(/\./g, '').replace(',', '.'));
        else valor = parseFloat(mValor[0]);
        if (!valor || valor <= 0 || isNaN(valor)) return { erro: 'Não achei nenhum valor no texto. Tente "coxinha 15 no nubank".' };
        const ehReceita = /\b(recebi|recebimento|ganhei|salario|pagamento recebido|entrou|recebido)\b/.test(norm);
        const tipo = ehReceita ? 'receita' : 'despesa';
        // Conta: procura "no/na <nome da conta>" ou o nome da conta no texto.
        let contaId = null;
        const normais = contas.filter(c => c.tipo === 'normal');
        const porNome = contas.slice().sort((a, b) => (b.nome || '').length - (a.nome || '').length);
        for (const c of porNome) {
            if (normalizarTexto(c.nome || '').trim() && norm.includes(normalizarTexto(c.nome))) { contaId = c.id; break; }
        }
        // "carteira"/"dinheiro" sem conta com esse nome = a primeira conta normal.
        if (!contaId && /\b(carteira|dinheiro)\b/.test(norm) && normais.length) contaId = normais[0].id;
        if (!contaId && normais.length) contaId = normais[0].id;
        // Descrição: tira o valor, as palavras da conta e as palavras de
        // receita, comparando tudo sem acento (token a token).
        const stopwords = new Set(['no', 'na', 'em', 'de', 'do', 'da', 'com', 'por', 'pra', 'para', 'cartao', 'carteira', 'dinheiro', 'recebi', 'recebimento', 'ganhei', 'pagamento', 'recebido', 'entrou']);
        const contaPalavras = new Set();
        if (contaId) { const conta = contas.find(c => c.id === contaId); if (conta) normalizarTexto(conta.nome).split(/[^a-z0-9]+/).forEach(w => { if (w) contaPalavras.add(w); }); }
        const valorNorm = normalizarTexto(mValor[0]);
        const palavras = original.split(/\s+/).filter(p => {
            const np = normalizarTexto(p);
            if (np === valorNorm) return false;
            if (contaPalavras.has(np)) return false;
            if (stopwords.has(np)) return false;
            return true;
        });
        let desc = palavras.join(' ').trim();
        if (!desc) desc = tipo === 'receita' ? 'Receita' : 'Despesa';
        desc = desc.charAt(0).toUpperCase() + desc.slice(1);
        const categoria = sugerirCategoria(desc, tipo) || (tipo === 'receita' ? 'Salário' : 'Alimentação');
        return { valor, tipo, contaId, descricao: desc, categoria };
    }
    function preencherDoTextoLivre() {
        const texto = getEl('texto-livre').value;
        const res = interpretarTextoLivre(texto);
        const saida = getEl('texto-livre-resultado');
        if (!res) { if (saida) saida.textContent = 'Digite algo, como "coxinha 15 no nubank".'; return; }
        if (res.erro) { if (saida) saida.textContent = res.erro; return; }
        tipoTransacaoAtual = res.tipo;
        getEl('modal-titulo').textContent = res.tipo === 'receita' ? 'Nova receita' : 'Nova despesa';
        getEl('tipo-receita-btn').classList.toggle('ativo', res.tipo === 'receita');
        getEl('tipo-despesa-btn').classList.toggle('ativo', res.tipo === 'despesa');
        const l = getEl('modal-recebido').closest('label'); if (l) l.style.display = res.tipo === 'receita' ? 'flex' : 'none';
        getEl('modal-valor').value = res.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        getEl('modal-descricao').value = res.descricao;
        if (res.contaId) getEl('modal-conta').value = res.contaId;
        getEl('modal-data').valueAsDate = new Date();
        categoriaSelecionada = res.categoria;
        categoriaEscolhidaManual = false;
        renderizarChipsCategorias();
        if (saida) {
            const conta = contas.find(c => c.id === res.contaId);
            saida.textContent = 'Entendi: ' + (res.tipo === 'receita' ? 'receita' : 'despesa') + ' de ' + formatarMoeda(res.valor) + ' — ' + res.descricao + (conta ? ' — ' + conta.nome : '') + ' — ' + res.categoria + '. Confira e toque em Salvar.';
        }
    }
    function aprenderRegra(descricao, categoria) {
        if (!categoria || !categorias.some(c => c.nome === categoria)) return;
        const palavra = extrairPalavraChave(descricao);
        if (!palavra) return;
        const existente = regrasCategoria.find(r => r.palavra === palavra);
        if (existente) { existente.categoria = categoria; existente.acertos = (existente.acertos || 0) + 1; }
        else { regrasCategoria.push({ palavra, categoria, acertos: 1 }); if (regrasCategoria.length > 300) regrasCategoria.splice(0, regrasCategoria.length - 300); }
    }
    function normalizarLinhaCSV(campos, formato, col, categoriaPadrao) {
        const pegar = (nome) => { const i = col[nome]; return i == null || i < 0 ? '' : String(campos[i] || '').trim(); };
        let data = '', descricao = '', categoria = categoriaPadrao, usouPadrao = false, sugerida = false, valorNum = null, tipo = 'despesa', contaId = null;
        if (formato === 'fatura') {
            data = parseDataCSV(pegar('date'));
            descricao = pegar('title');
            valorNum = parseValorCSV(pegar('amount'));
            if (valorNum != null) valorNum = Math.abs(valorNum);
            const mapeada = mapearCategoriaCSV(pegar('category'));
            if (mapeada) categoria = mapeada;
            else { const sug = sugerirCategoria(pegar('title'), 'despesa'); if (sug) { categoria = sug; sugerida = true; } else usouPadrao = true; }
            tipo = 'despesa';
        } else if (formato === 'extrato') {
            data = parseDataCSV(pegar('data'));
            descricao = pegar('descricao');
            const v = parseValorCSV(pegar('valor'));
            if (v == null) return null;
            tipo = v < 0 ? 'despesa' : 'receita';
            valorNum = Math.abs(v);
            const sug = sugerirCategoria(descricao, tipo);
            if (sug) { categoria = sug; sugerida = true; } else usouPadrao = true;
        } else { // proprio
            data = parseDataCSV(pegar('data'));
            const tipoTxt = normalizarTexto(pegar('tipo'));
            if (tipoTxt === 'receita') tipo = 'receita';
            else if (tipoTxt === 'despesa') tipo = 'despesa';
            else return null; // transferência ou tipo desconhecido: ignorada
            descricao = pegar('descricao');
            categoria = pegar('categoria') || categoriaPadrao;
            if (!pegar('categoria')) usouPadrao = true;
            // O valor com vírgula decimal pode ter virado 2 campos no CSV do
            // próprio app (7,50 sem aspas): junta tudo a partir da coluna Valor.
            const idxValor = col['valor'];
            valorNum = parseValorCSV(idxValor < 0 ? '' : campos.slice(idxValor).join(','));
            const nomeConta = pegar('conta');
            if (nomeConta) { const achada = contas.find(c => normalizarTexto(c.nome) === normalizarTexto(nomeConta)); if (achada) contaId = achada.id; }
        }
        if (!data || !descricao || valorNum == null || valorNum <= 0) return null;
        return { data, descricao, categoria, usouPadrao, sugerida, valor: Math.round(valorNum * 100) / 100, tipo, contaId };
    }
    function chaveItemCSV(item) { return item.data + '|' + item.valor.toFixed(2) + '|' + normalizarTexto(item.descricao); }
    function ehDuplicadaCSV(item, vistas) {
        if (vistas.has(chaveItemCSV(item))) return true;
        return transacoes.some(t => t.data === item.data && Math.abs(Number(t.valor) - item.valor) < 0.005 && normalizarTexto(t.descricao || '') === normalizarTexto(item.descricao));
    }
    // Aviso de lançamento duplicado: mesmo tipo, descrição (sem acento/
    // maiúscula), valor, conta e data de uma transação que já existe.
    // Só vale para lançamentos novos feitos à mão — atalhos, "Repetir
    // último gasto", duplicar e lançar fixas são relançamentos intencionais
    // e não passam por aqui; editar também não avisa.
    function encontrarTransacaoDuplicada(dados) {
        const desc = normalizarTexto((dados.descricao || '').trim());
        return transacoes.find(t => t.tipo === dados.tipo
            && normalizarTexto((t.descricao || '').trim()) === desc
            && Math.round((Number(t.valor) || 0) * 100) === Math.round((Number(dados.valor) || 0) * 100)
            && t.contaId === dados.contaId && t.data === dados.data) || null;
    }
    // ---------- IMPORTAR OFX (ideia 54) e COLAR EXTRATO (ideia 60) ----------
    // OFX é o formato que os bancos exportam (Itaú, Bradesco, BB, Caixa...):
    // blocos <STMTTRN> com <TRNTYPE>, <DTPOSTED>, <TRNAMT> e <NAME>/<MEMO>.
    // O resultado cai na mesma prévia do CSV, com dedupe e categoria sugerida.
    function parseOFX(texto) {
        const blocos = texto.match(/<STMTTRN>[\s\S]*?(?=<STMTTRN>|<\/BANKTRANLIST>)/gi) || [];
        const categoriaPadrao = (categorias[0] && categorias[0].nome) || 'Alimentação';
        const vistas = new Set(); let ignoradas = 0;
        const itens = [];
        const pegar = (bloco, tag) => { const m = bloco.match(new RegExp('<' + tag + '>([^<\\r\\n]*)', 'i')); return m ? m[1].trim() : ''; };
        blocos.forEach(bloco => {
            const amt = parseValorCSV(pegar(bloco, 'TRNAMT'));
            if (amt == null) { ignoradas++; return; }
            const dtRaw = pegar(bloco, 'DTPOSTED').replace(/[^0-9]/g, '').slice(0, 8);
            let data = '';
            if (/^\d{8}$/.test(dtRaw)) data = dtRaw.slice(0, 4) + '-' + dtRaw.slice(4, 6) + '-' + dtRaw.slice(6, 8);
            if (!data) { ignoradas++; return; }
            const tipo = (pegar(bloco, 'TRNTYPE').toUpperCase() === 'CREDIT' || amt > 0) ? 'receita' : 'despesa';
            const descricao = (pegar(bloco, 'NAME') || pegar(bloco, 'MEMO') || 'Transação').trim();
            const sug = sugerirCategoria(descricao, tipo);
            const item = { tipo, valor: Math.abs(amt), categoria: sug || categoriaPadrao, descricao, data, sugerida: !!sug, usouPadrao: !sug };
            item.duplicada = ehDuplicadaCSV(item, vistas);
            vistas.add(chaveItemCSV(item));
            item.selecionada = !item.duplicada;
            itens.push(item);
        });
        return { itens, ignoradas };
    }
    // Uma linha colada por vez: "05/12 Mercado 120,50" / "Mercado 120,50" /
    // "05/12/2026 - Mercado - R$ 120,50". A data (se houver) sai primeiro,
    // o valor é o último número da linha e o resto vira a descrição.
    function parseLinhaExtrato(linha) {
        const original = String(linha || '').trim();
        if (!original) return null;
        let resto = original;
        let data = '';
        const mData = resto.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
        if (mData) {
            const ano = mData[3] ? (mData[3].length === 2 ? 2000 + Number(mData[3]) : Number(mData[3])) : anoAtual;
            const d = new Date(ano, Number(mData[2]) - 1, Number(mData[1]));
            if (!isNaN(d) && d.getFullYear() === ano && d.getMonth() === Number(mData[2]) - 1 && d.getDate() === Number(mData[1])) data = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            resto = resto.replace(mData[0], ' ');
        }
        if (!data) data = new Date().toISOString().slice(0, 10);
        const nums = resto.match(/-?\s*\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|-?\s*\d+(?:,\d{1,2})?(?![\d.])|-?\s*\d+\.\d{1,2}/g) || [];
        if (!nums.length) return null;
        const valor = parseValorCSV(nums[nums.length - 1]);
        if (valor == null) return null;
        resto = resto.replace(nums[nums.length - 1], ' ');
        const norm = normalizarTexto(resto);
        const tipo = (/\b(receb|salario|credito|deposito|pix recebido|estorno)\b/.test(norm) || valor > 0 && /\b(recebimento|entrada)\b/.test(norm)) ? 'receita' : 'despesa';
        let desc = resto.replace(/R\$/gi, ' ').replace(/[-–—•|]+/g, ' ').replace(/\s+/g, ' ').trim();
        if (!desc) desc = tipo === 'receita' ? 'Receita' : 'Despesa';
        desc = desc.charAt(0).toUpperCase() + desc.slice(1);
        return { tipo, valor: Math.abs(valor), descricao: desc, data };
    }
    function lerTextoColado() {
        const texto = getEl('colar-extrato-texto').value;
        if (!texto || !texto.trim()) { toast('Cole o extrato no campo primeiro.'); return; }
        const categoriaPadrao = (categorias[0] && categorias[0].nome) || 'Alimentação';
        const vistas = new Set(); let ignoradas = 0;
        const itens = [];
        texto.split(/\r?\n/).forEach(linha => {
            const p = parseLinhaExtrato(linha);
            if (!p) { if (linha.trim()) ignoradas++; return; }
            const sug = sugerirCategoria(p.descricao, p.tipo);
            const item = { tipo: p.tipo, valor: p.valor, categoria: sug || categoriaPadrao, descricao: p.descricao, data: p.data, sugerida: !!sug, usouPadrao: !sug };
            item.duplicada = ehDuplicadaCSV(item, vistas);
            vistas.add(chaveItemCSV(item));
            item.selecionada = !item.duplicada;
            itens.push(item);
        });
        if (itens.length === 0) { toast('Não achei nenhuma linha válida. Uma por linha, como "05/12 Mercado 120,50".'); return; }
        importacaoCSV = { arquivo: 'texto colado', formato: 'colado', itens, ignoradas };
        fecharModal(getEl('modal-colar-extrato'));
        renderizarPreviaCSV();
        abrirModal(getEl('modal-importar-csv'));
    }
    // ---------- CONCILIAÇÃO DE SALDO (ideia 59) ----------
    // Compara o saldo do app com o saldo real do banco: se houver diferença,
    // o ajuste move o saldo inicial da conta (não cria lançamento no mês) e a
    // conferência fica no histórico da conta, com data e valores.
    function abrirConciliacao(contaId) {
        const c = contas.find(x => x.id === contaId); if (!c || c.tipo !== 'normal') return;
        contaConciliandoId = contaId; conciliacaoDiff = null;
        getEl('conciliacao-conta').textContent = c.nome;
        getEl('conciliacao-saldo-app').textContent = formatarMoeda(calcularSaldoConta(c.id));
        getEl('conciliacao-saldo-real').value = '';
        getEl('conciliacao-resultado').innerHTML = '';
        getEl('conciliacao-ajustar').style.display = 'none';
        getEl('conciliacao-registrar').style.display = 'none';
        getEl('conciliacao-verificar').style.display = 'block';
        const hist = (c.historicoConciliacao || []).slice(-3).reverse();
        getEl('conciliacao-historico').innerHTML = hist.length ? '<strong>Últimas conferências:</strong><br>' + hist.map(h => '• ' + new Date(h.data + 'T00:00:00').toLocaleDateString('pt-BR') + ' — app ' + formatarMoeda(h.saldoApp) + ' • real ' + formatarMoeda(h.saldoReal) + ' • dif. ' + formatarMoeda(Math.abs(h.diferenca))).join('<br>') : '';
        abrirModal(getEl('modal-conciliacao'));
    }
    function conferirSaldoReal() {
        const c = contas.find(x => x.id === contaConciliandoId); if (!c) return;
        const raw = getEl('conciliacao-saldo-real').value.trim();
        if (!raw) { toast('Digite o saldo real da conta (o que está no app do banco).'); return; }
        const real = converterMoedaParaFloat(raw);
        if (isNaN(real)) { toast('Digite um valor válido.'); return; }
        const app = calcularSaldoConta(c.id);
        conciliacaoDiff = Math.round((real - app) * 100) / 100;
        const res = getEl('conciliacao-resultado');
        if (conciliacaoDiff === 0) {
            res.innerHTML = '<p style="color:#059669;font-weight:700;">✅ O saldo bate! Nada a ajustar.</p>';
            getEl('conciliacao-ajustar').style.display = 'none';
        } else {
            res.innerHTML = '<p style="color:#dc2626;font-weight:700;">⚠️ Diferença de ' + formatarMoeda(Math.abs(conciliacaoDiff)) + ' — o app está ' + (conciliacaoDiff > 0 ? 'abaixo' : 'acima') + ' do saldo real.</p><p style="font-size:14px;color:#6b7280;">Ajustar move o saldo inicial da conta, sem criar lançamento no mês.</p>';
            const btnA = getEl('conciliacao-ajustar');
            btnA.style.display = 'block';
            btnA.textContent = 'Ajustar saldo em ' + (conciliacaoDiff > 0 ? '+' : '−') + ' ' + formatarMoeda(Math.abs(conciliacaoDiff));
        }
        const btnR = getEl('conciliacao-registrar');
        btnR.style.display = 'block';
        btnR.textContent = conciliacaoDiff === 0 ? 'Registrar conferência' : 'Registrar sem ajustar';
    }
    function registrarConciliacao(ajustar) {
        const c = contas.find(x => x.id === contaConciliandoId); if (!c) return;
        const real = converterMoedaParaFloat(getEl('conciliacao-saldo-real').value);
        if (isNaN(real)) { toast('Digite o saldo real da conta.'); return; }
        const app = calcularSaldoConta(c.id);
        const hoje = new Date().toISOString().slice(0, 10);
        if (ajustar && conciliacaoDiff) c.saldoInicial = Math.round(((Number(c.saldoInicial) || 0) + conciliacaoDiff) * 100) / 100;
        c.ultimaConciliacao = hoje; c.saldoConferido = real;
        c.historicoConciliacao = (c.historicoConciliacao || []).concat([{ data: hoje, saldoApp: app, saldoReal: real, diferenca: conciliacaoDiff || 0 }]).slice(-20);
        salvarLocal(); fecharModal(getEl('modal-conciliacao')); atualizarTudo();
        toast(ajustar ? 'Saldo ajustado e conferência registrada!' : 'Conferência registrada!');
    }
    function lerArquivoCSV(event) {
        const file = event.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                let texto = String(e.target.result || '');
                if (texto.charCodeAt(0) === 0xFEFF) texto = texto.slice(1);
                // OFX (ideia 54): arquivo de extrato do banco, não CSV.
                if (texto.indexOf('<OFX>') >= 0 || texto.indexOf('OFXHEADER') === 0) {
                    const parsed = parseOFX(texto);
                    if (parsed.itens.length === 0) { toast('Não achei transações nesse OFX.'); return; }
                    importacaoCSV = { arquivo: file.name, formato: 'ofx', itens: parsed.itens, ignoradas: parsed.ignoradas };
                    renderizarPreviaCSV();
                    abrirModal(getEl('modal-importar-csv'));
                    return;
                }
                const primeiraLinha = texto.split(/\r?\n/).find(l => l.trim() !== '') || '';
                const sep = ((primeiraLinha.match(/;/g) || []).length > (primeiraLinha.match(/,/g) || []).length) ? ';' : ',';
                const linhas = dividirCSV(texto, sep);
                if (linhas.length < 2) { toast('Esse CSV não tem linhas para importar.'); return; }
                const cabecalho = linhas[0].map(c => c.trim());
                const formato = detectarFormatoCSV(cabecalho);
                if (!formato) { toast('Não reconheci esse CSV. Exporte a fatura ou o extrato do Nubank e tente de novo.'); return; }
                const col = {};
                ['date', 'category', 'title', 'amount', 'data', 'valor', 'identificador', 'descricao', 'tipo', 'categoria', 'conta'].forEach(nome => { col[nome] = indiceColunaCSV(cabecalho, nome); });
                const categoriaPadrao = (categorias[0] && categorias[0].nome) || 'Alimentação';
                const vistas = new Set(); let ignoradas = 0;
                const itens = [];
                for (let i = 1; i < linhas.length; i++) {
                    const item = normalizarLinhaCSV(linhas[i], formato, col, categoriaPadrao);
                    if (!item) { ignoradas++; continue; }
                    item.duplicada = ehDuplicadaCSV(item, vistas);
                    vistas.add(chaveItemCSV(item));
                    item.selecionada = !item.duplicada;
                    itens.push(item);
                }
                if (itens.length === 0) { toast('Nenhuma linha válida para importar nesse CSV.'); return; }
                importacaoCSV = { arquivo: file.name, formato, itens, ignoradas };
                renderizarPreviaCSV();
                abrirModal(getEl('modal-importar-csv'));
            } catch (err) { toast('Não consegui ler esse arquivo CSV.'); }
            event.target.value = '';
        };
        reader.readAsText(file);
    }
    function renderizarPreviaCSV() {
        if (!importacaoCSV) return;
        const nomeFormato = { fatura: 'fatura do cartão Nubank', extrato: 'extrato da conta Nubank', proprio: 'exportação do Meu Dinheiro', ofx: 'arquivo OFX do banco', colado: 'texto colado' }[importacaoCSV.formato] || 'CSV';
        getEl('importar-csv-info').textContent = 'Arquivo: ' + importacaoCSV.arquivo + ' • Formato: ' + nomeFormato + (importacaoCSV.ignoradas ? ' • ' + importacaoCSV.ignoradas + ' linha(s) ignorada(s) (inválida ou transferência).' : '');
        const selConta = getEl('importar-csv-conta');
        const contaAtual = selConta.value;
        selConta.innerHTML = contas.map(c => '<option value="' + c.id + '">' + escapar(c.nome) + (c.tipo === 'credito' ? ' (cartão)' : '') + '</option>').join('');
        if (contaAtual && contas.some(c => c.id === contaAtual)) selConta.value = contaAtual;
        else if (importacaoCSV.formato === 'fatura') { const cartao = contas.find(c => c.tipo === 'credito'); if (cartao) selConta.value = cartao.id; }
        const selCat = getEl('importar-csv-categoria');
        const catAtual = selCat.value;
        selCat.innerHTML = categorias.map(c => '<option value="' + escapar(c.nome) + '">' + escapar(c.nome) + '</option>').join('');
        if (catAtual && categorias.some(c => c.nome === catAtual)) selCat.value = catAtual;
        getEl('importar-csv-lista').innerHTML = importacaoCSV.itens.map((item, i) => {
            const dataBR = new Date(item.data + 'T00:00:00').toLocaleDateString('pt-BR');
            return '<label style="display:flex;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #f3f4f6;cursor:pointer;">'
                + '<input type="checkbox" data-importar-csv-item="' + i + '"' + (item.selecionada ? ' checked' : '') + ' style="width:auto;margin:0;">'
                + '<span style="flex:1;min-width:0;"><span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapar(item.descricao) + '</span>'
                + '<small style="color:#6b7280;">' + dataBR + ' • ' + escapar(item.categoria) + (item.sugerida ? ' • 💡 sugerida' : '') + (item.duplicada ? ' • 🔁 já existe' : '') + '</small></span>'
                + '<span style="white-space:nowrap;font-weight:600;color:' + (item.tipo === 'receita' ? '#059669' : '#dc2626') + ';">' + (item.tipo === 'receita' ? '+' : '−') + ' ' + formatarMoeda(item.valor) + '</span></label>';
        }).join('');
        atualizarResumoCSV();
    }
    function atualizarResumoCSV() {
        if (!importacaoCSV) return;
        const sel = importacaoCSV.itens.filter(i => i.selecionada);
        const novas = sel.filter(i => !i.duplicada).length;
        const dupSel = sel.filter(i => i.duplicada).length;
        const dup = importacaoCSV.itens.filter(i => i.duplicada).length;
        const total = sel.reduce((s, i) => s + (i.tipo === 'receita' ? i.valor : -i.valor), 0);
        getEl('importar-csv-resumo').innerHTML = '<strong>' + sel.length + ' selecionada(s)</strong> — ' + novas + ' nova(s)'
            + (dup ? ', ' + dup + ' duplicada(s) já desmarcada(s)' : '')
            + (dupSel ? ' (' + dupSel + ' duplicada(s) marcada(s) à mão)' : '')
            + ' • Total: ' + (total < 0 ? '− ' : '') + formatarMoeda(Math.abs(total));
        const btn = getEl('importar-csv-confirmar');
        btn.textContent = sel.length ? 'Importar ' + sel.length + ' transação(ões)' : 'Importar';
        btn.disabled = sel.length === 0;
        btn.style.opacity = sel.length === 0 ? '0.5' : '1';
    }
    async function confirmarImportacaoCSV() {
        if (!importacaoCSV) return;
        const contaId = getEl('importar-csv-conta').value;
        if (!contaId) { toast('Selecione uma conta de destino.'); return; }
        const selecionadas = importacaoCSV.itens.filter(i => i.selecionada);
        if (selecionadas.length === 0) { toast('Marque pelo menos uma transação.'); return; }
        const categoriaPadrao = getEl('importar-csv-categoria').value || (categorias[0] && categorias[0].nome) || 'Alimentação';
        let criadas = 0;
        for (const item of selecionadas) {
            const categoriaFinal = item.usouPadrao ? categoriaPadrao : item.categoria;
            // Aprende com a importação: a categoria final dessa descrição
            // vira regra (reforça a sugestão ou registra a do arquivo).
            if (!item.usouPadrao || item.sugerida) aprenderRegra(item.descricao, categoriaFinal);
            const nova = { id: gerarId(), tipo: item.tipo, valor: item.valor, categoria: categoriaFinal, descricao: item.descricao, data: item.data, recebido: true, contaId: item.contaId || contaId, receitaFixa: false, repetir: 'nunca', observacao: '', tags: [], lembrar: false, comprovante: '', audio: false };
            transacoes.push(nova); criadas++;
            await salvarFirebase('transacoes', nova);
        }
        salvarLocal(); fecharModal(getEl('modal-importar-csv')); importacaoCSV = null; atualizarTudo();
        toast(criadas === 1 ? '1 transação importada!' : criadas + ' transações importadas!');
    }

    // ---------- LISTENERS ----------
    function configurarListeners() {
        // Meta de economia
        getEl('salvar-meta').addEventListener('click', () => {
            if (modoMeta === 'adicionar') {
                const meta = buscarMeta(metaEditandoId);
                if (!meta) return;
                const valor = converterMoedaParaFloat(getEl('meta-guardado').value);
                if (!valor || valor <= 0) { toast('Digite um valor válido para guardar.'); return; }
                meta.guardado = Math.round(((Number(meta.guardado) || 0) + valor) * 100) / 100;
                registrarMovimentoMeta(meta, 'aporte', valor, '');
                salvarLocal(); fecharModal(getEl('modal-meta')); renderizarMetaEconomia();
                toast(meta.guardado >= meta.alvo ? '🎉 Meta alcançada! Parabéns!' : 'Valor guardado! Faltam ' + formatarMoeda(Math.max(0, meta.alvo - meta.guardado)) + '.');
                return;
            }
            const nome = getEl('meta-nome').value.trim() || 'Minha meta';
            const alvo = converterMoedaParaFloat(getEl('meta-alvo').value);
            const guardado = Math.max(0, converterMoedaParaFloat(getEl('meta-guardado').value));
            if (!alvo || alvo <= 0) { toast('Digite o valor da meta.'); return; }
            const foto = getEl('meta-foto').value.trim();
            const recompensa = getEl('meta-recompensa').value.trim();
            const travada = getEl('meta-travada').checked;
            const prazoLongo = getEl('meta-prazo-longo').checked;
            if (modoMeta === 'editar' && metaEditandoId) {
                const meta = buscarMeta(metaEditandoId);
                if (!meta) return;
                meta.nome = nome; meta.alvo = Math.round(alvo * 100) / 100; meta.guardado = Math.round(guardado * 100) / 100;
                meta.foto = foto; meta.recompensa = recompensa; meta.travada = travada; meta.prazoLongo = prazoLongo;
            } else if (metaEditandoId === 'nova-extra') {
                metasExtras.push(normalizarMeta({ nome, alvo: Math.round(alvo * 100) / 100, guardado: Math.round(guardado * 100) / 100, criadoEm: new Date().toISOString(), foto, recompensa, travada, prazoLongo, historico: [] }));
            } else {
                metaEconomia = normalizarMeta({ nome, alvo: Math.round(alvo * 100) / 100, guardado: Math.round(guardado * 100) / 100, criadoEm: (metaEconomia && metaEconomia.criadoEm) || new Date().toISOString(), foto, recompensa, travada, prazoLongo, historico: (metaEconomia && metaEconomia.historico) || [] });
            }
            salvarLocal(); fecharModal(getEl('modal-meta')); renderizarMetaEconomia(); toast('Meta salva!');
        });
        const btnSaqueMeta = getEl('salvar-saque-meta'); if (btnSaqueMeta) btnSaqueMeta.addEventListener('click', salvarSaqueMeta);
        // Transferência entre contas (ideia 12)
        const linkTransferir = getEl('transferir-conta-link'); if (linkTransferir) linkTransferir.addEventListener('click', (e) => { e.preventDefault(); abrirModalTransferencia(); });
        const btnTransferir = getEl('salvar-transferencia'); if (btnTransferir) btnTransferir.addEventListener('click', salvarTransferencia);
        const linkMetaEditar = getEl('meta-editar-link'); if (linkMetaEditar) linkMetaEditar.addEventListener('click', (e) => { e.preventDefault(); abrirModalMeta('editar'); });
        // Lançamentos rápidos: criar atalho no modal
        getEl('salvar-atalho').addEventListener('click', () => {
            const descricao = getEl('atalho-descricao').value.trim();
            if (!descricao) { toast('Dê um nome ao atalho (ex.: Coxinha).'); return; }
            const valor = converterMoedaParaFloat(getEl('atalho-valor').value);
            if (!valor || valor <= 0) { toast('Digite um valor válido.'); return; }
            const contaId = getEl('atalho-conta').value;
            if (!contaId || !contas.some(c => c.id === contaId)) { toast('Selecione uma conta.'); return; }
            const categoria = getEl('atalho-categoria').value || 'Alimentação';
            const tipo = getEl('atalho-tipo').value === 'receita' ? 'receita' : 'despesa';
            atalhos.push({ id: gerarId(), descricao, valor: Math.round(valor * 100) / 100, tipo, contaId, categoria });
            salvarLocal(); fecharModal(getEl('modal-atalho')); renderizarAtalhos(); toast('Atalho criado! Toque em "Lançar" para registrar. ⚡');
        });
        getEl('fab-adicionar').addEventListener('click', () => abrirModalTransacao(null));
        // Painel (v3.76.0): herói (olho + seletor de mês), ações em destaque,
        // "Ver todas" e os atalhos do fim da tela.
        const btnOlhoPainel = getEl('painel-btn-olho');
        if (btnOlhoPainel) btnOlhoPainel.addEventListener('click', () => { const olho = getEl('btn-ocultar-valores'); if (olho) olho.click(); btnOlhoPainel.textContent = document.body.classList.contains('valores-ocultos') ? '🙈' : '👁️'; });
        const btnPainelMesAnt = getEl('painel-mes-anterior'); if (btnPainelMesAnt) btnPainelMesAnt.addEventListener('click', () => navegarMes(-1));
        const btnPainelMesProx = getEl('painel-mes-proximo'); if (btnPainelMesProx) btnPainelMesProx.addEventListener('click', () => navegarMes(1));
        const selPainelMes = getEl('painel-mes-select');
        if (selPainelMes) selPainelMes.addEventListener('change', () => { filtroDiaTransacao = ''; filtroSemanaTransacao = null; mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual = parseInt(selPainelMes.value, 10) || 0; atualizarTudo(); });
        const btnPainelAcaoNova = getEl('painel-acao-nova'); if (btnPainelAcaoNova) btnPainelAcaoNova.addEventListener('click', () => abrirModalTransacao(null));
        const btnPainelAcaoRel = getEl('painel-acao-relatorios'); if (btnPainelAcaoRel) btnPainelAcaoRel.addEventListener('click', () => { const item = document.querySelector('.menu-item[data-tela="planejamento"]'); if (item) item.click(); });
        const linkPainelCat = getEl('painel-categorias-ver');
        if (linkPainelCat) linkPainelCat.addEventListener('click', (e) => { e.preventDefault(); const item = document.querySelector('.menu-item[data-tela="principal"]'); if (item) item.click(); const card = getEl('card-despesas-categoria'); if (card && typeof card.scrollIntoView === 'function') card.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        const linkPainelTrans = getEl('painel-transacoes-ver');
        if (linkPainelTrans) linkPainelTrans.addEventListener('click', (e) => { e.preventDefault(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); });
        // Atalhos do Painel (v3.76.0): nova transação, extrato e Principal.
        const btnPainelNovo = getEl('painel-nova-transacao'); if (btnPainelNovo) btnPainelNovo.addEventListener('click', () => abrirModalTransacao(null));
        const btnPainelExtrato = getEl('painel-ver-extrato'); if (btnPainelExtrato) btnPainelExtrato.addEventListener('click', () => { const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); });
        const btnPainelPrincipal = getEl('painel-ir-principal'); if (btnPainelPrincipal) btnPainelPrincipal.addEventListener('click', () => { const item = document.querySelector('.menu-item[data-tela="principal"]'); if (item) item.click(); });
        const linkPainelMetas = getEl('painel-metas-ver'); if (linkPainelMetas) linkPainelMetas.addEventListener('click', (e) => { e.preventDefault(); const item = document.querySelector('.menu-item[data-tela="principal"]'); if (item) item.click(); const card = getEl('card-meta'); if (card && typeof card.scrollIntoView === 'function') card.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        // Ações rápidas estilo banco (v3.73.0): só atalhos para funções que já
        // existem — Pix e Pagar abrem o lançamento como despesa (Pix já com a
        // descrição preenchida), Depositar como receita, Transferir abre a
        // transferência entre contas. Nada de funcionalidade nova.
        const btnOlho = getEl('btn-ocultar-valores');
        if (btnOlho) btnOlho.addEventListener('click', () => {
            const ocultos = document.body.classList.toggle('valores-ocultos');
            btnOlho.textContent = ocultos ? '🙈' : '👁️';
            btnOlho.setAttribute('aria-label', ocultos ? 'Mostrar valores' : 'Ocultar valores');
        });
        const acaoPix = getEl('acao-pix');
        if (acaoPix) acaoPix.addEventListener('click', () => { abrirModalTransacao(null, false, 'despesa'); getEl('modal-descricao').value = 'Pix'; getEl('modal-valor').focus(); });
        const acaoPagar = getEl('acao-pagar');
        if (acaoPagar) acaoPagar.addEventListener('click', () => { abrirModalTransacao(null, false, 'despesa'); getEl('modal-valor').focus(); });
        const acaoDepositar = getEl('acao-depositar');
        if (acaoDepositar) acaoDepositar.addEventListener('click', () => { abrirModalTransacao(null, false, 'receita'); getEl('modal-descricao').value = 'Depósito'; getEl('modal-valor').focus(); });
        const acaoTransferir = getEl('acao-transferir');
        if (acaoTransferir) acaoTransferir.addEventListener('click', () => abrirModalTransferencia());
        // Parcelar compra: prévia ao trocar o nº de vezes + confirmar
        const parcelarSel = getEl('parcelar-vezes'); if (parcelarSel) parcelarSel.addEventListener('change', atualizarPreviaParcelar);
        const btnParcelar = getEl('confirmar-parcelar'); if (btnParcelar) btnParcelar.addEventListener('click', () => { confirmarParcelamento(); });
        // Investimentos (ideias 80–82): salvar novo investimento e aporte
        const btnSalvarInv = getEl('salvar-investimento'); if (btnSalvarInv) btnSalvarInv.addEventListener('click', salvarInvestimento);
        const btnSalvarAporteInv = getEl('salvar-aporte-invest'); if (btnSalvarAporteInv) btnSalvarAporteInv.addEventListener('click', salvarAporteInvestimento);
        // Busca de transações (filtra ao digitar; vale para o mês exibido)
        const buscaInput = getEl('busca-transacoes'); if (buscaInput) buscaInput.addEventListener('input', () => { buscaTransacoes = buscaInput.value; renderizarTransacoesAgrupadas(); });
        // Filtros da tela Transações: chips de tipo + seletor de conta (combinam com a busca)
        document.querySelectorAll('[data-filtro-tipo]').forEach(ch => ch.addEventListener('click', () => { filtroTipoTransacao = ch.dataset.filtroTipo; renderizarTransacoesAgrupadas(); }));
        const filtroContaSel = getEl('filtro-conta-transacoes'); if (filtroContaSel) filtroContaSel.addEventListener('change', () => { filtroContaTransacao = filtroContaSel.value; renderizarTransacoesAgrupadas(); });
        // Compartilhar resumo do mês (navigator.share ou copiar p/ WhatsApp)
        const btnCompartilhar = getEl('btn-compartilhar-resumo'); if (btnCompartilhar) btnCompartilhar.addEventListener('click', compartilharResumoMes);
        getEl('toggle-emprestimos').addEventListener('click', () => { const content = getEl('emprestimos-content'); const icon = getEl('emprestimo-toggle-icon'); const aberto = content.style.display === 'none'; content.style.display = aberto ? 'block' : 'none'; icon.textContent = aberto ? '▲' : '▼'; });
        getEl('btn-adicionar-emprestimo').addEventListener('click', () => { getEl('emp-data').valueAsDate = new Date(); abrirModal(getEl('modal-emprestimo')); });
        document.querySelectorAll('[id^="fechar-modal"]').forEach(btn => btn.addEventListener('click', () => fecharModal(btn.closest('.modal-overlay'))));
        // Bottom sheet fecha tocando no fundo escurecido (padrão de app nativo).
        document.querySelectorAll('.modal-overlay').forEach(ov => ov.addEventListener('click', (e) => { if (e.target === ov) fecharModal(ov); }));
        // Seções recolhíveis da tela Principal (v3.74.0).
        document.querySelectorAll('.secao-titulo').forEach(btn => btn.addEventListener('click', () => { const sec = btn.closest('.secao'); if (sec) alternarSecao(sec.dataset.secao); }));
        const btnFecharContas = getEl('btn-fechar-modal'); if (btnFecharContas) btnFecharContas.addEventListener('click', () => fecharModal(getEl('modal-contas')));
        document.querySelectorAll('input[name="tipo-conta"]').forEach(r => r.addEventListener('change', atualizarCamposTipoConta));
        getEl('salvar-emprestimo').addEventListener('click', async () => {
            const nome = getEl('emp-nome').value.trim(); const tipo = getEl('emp-tipo').value;
            const valor = converterMoedaParaFloat(getEl('emp-valor').value); const juros = parseFloat(getEl('emp-juros').value) || 0;
            const parcelas = parseInt(getEl('emp-parcelas').value) || 1; const dataInicio = getEl('emp-data').value;
            if (!nome || !valor || !dataInicio) { toast('Preencha todos os campos do empréstimo.'); return; }
            const valorComJuros = valor * (1 + juros / 100); const valorParcela = valorComJuros / parcelas; const parcelasArray = [];
            for (let i = 0; i < parcelas; i++) { const venc = new Date(dataInicio + 'T00:00:00'); venc.setMonth(venc.getMonth() + i); parcelasArray.push({ numero: i + 1, valor: valorParcela, vencimento: venc.toISOString().split('T')[0], status: 'pendente' }); }
            const novo = { id: gerarId(), nome, tipo, valorPrincipal: valor, juros, parcelas: parcelasArray };
            emprestimos.push(novo); salvarLocal(); await salvarFirebase('emprestimos', novo); renderizarEmprestimos(); fecharModal(getEl('modal-emprestimo')); toast('Empréstimo criado!');
        });
        getEl('adicionar-conta-principal').addEventListener('click', (e) => { e.preventDefault(); abrirModalContas(null, 'normal'); });
        // Contas a pagar e receber (ideias 37+42)
        const linkCpr = getEl('nova-conta-pagar-receber'); if (linkCpr) linkCpr.addEventListener('click', (e) => { e.preventDefault(); abrirModalContaPagarReceber(); });
        const btnCpr = getEl('salvar-conta-pagar-receber'); if (btnCpr) btnCpr.addEventListener('click', salvarContaPagarReceber);
        const verTodas = getEl('ver-todas-contas'); if (verTodas) verTodas.addEventListener('click', (e) => { e.preventDefault(); abrirModalContas(null, 'normal'); });
        const addCartao = getEl('adicionar-cartao-link'); if (addCartao) addCartao.addEventListener('click', (e) => { e.preventDefault(); abrirModalContas(null, 'credito'); });
        getEl('btn-criar-conta').addEventListener('click', async () => {
            const nome = getEl('nova-conta-nome').value.trim(); if (!nome) { toast('Digite um nome para a conta.'); return; }
            const tipo = (document.querySelector('input[name="tipo-conta"]:checked') || {}).value || 'normal';
            if (editandoContaId) {
                const conta = contas.find(c => c.id === editandoContaId); if (!conta) return;
                conta.nome = nome; conta.tipo = tipo;
                conta.banco = bancoSelecionado || (detectarBancoPorNome(nome) || {}).ispb || '';
                if (tipo === 'normal') { conta.saldoInicial = converterMoedaParaFloat(getEl('nova-conta-saldo-inicial').value); conta.incluirNoTotal = getEl('nova-conta-incluir-total').checked; delete conta.limite; }
                else { conta.limite = converterMoedaParaFloat(getEl('cartao-limite').value); conta.diaFechamento = parseInt(getEl('cartao-dia-fechamento').value) || 1; conta.diaVencimento = parseInt(getEl('cartao-dia-vencimento').value) || 10; }
                toast('Conta atualizada!');
            } else {
                let nova = { id: gerarId(), nome, tipo, banco: bancoSelecionado || (detectarBancoPorNome(nome) || {}).ispb || '' };
                if (tipo === 'normal') { nova.saldoInicial = converterMoedaParaFloat(getEl('nova-conta-saldo-inicial').value); nova.incluirNoTotal = getEl('nova-conta-incluir-total').checked; }
                else { nova.limite = converterMoedaParaFloat(getEl('cartao-limite').value); nova.diaFechamento = parseInt(getEl('cartao-dia-fechamento').value) || 1; nova.diaVencimento = parseInt(getEl('cartao-dia-vencimento').value) || 10; }
                contas.push(nova); await salvarFirebase('contas', nova); toast('Conta criada!');
            }
            salvarLocal(); fecharModal(getEl('modal-contas')); atualizarTudo();
        });
        // Logos de bancos (v3.75.0): se a imagem do logo falhar (offline sem o
        // arquivo local ou sem o logo no CDN), tenta o PNG; se falhar de novo,
        // troca pela inicial colorida — nunca deixa imagem quebrada.
        document.addEventListener('error', (e) => {
            const img = e.target;
            if (!img || img.tagName !== 'IMG' || !img.classList.contains('logo-banco-img')) return;
            const ispb = img.dataset.ispb; if (!ispb) return;
            const passo = img.dataset.passo || 'svg-cdn';
            if (passo === 'svg-local') { img.dataset.passo = 'svg-cdn'; img.src = urlLogoBancoCDN(ispb, 'svg'); }
            else if (passo === 'svg-cdn') { img.dataset.passo = 'png-cdn'; img.src = urlLogoBancoCDN(ispb, 'png'); }
            else {
                const span = document.createElement('span');
                span.className = 'conta-inicial';
                span.textContent = (img.alt || 'B').trim().charAt(0).toUpperCase();
                img.replaceWith(span);
            }
        }, true);
        // Busca do seletor de banco + detecção ao digitar o nome da conta.
        const buscaBancoInput = getEl('buscar-banco');
        if (buscaBancoInput) buscaBancoInput.addEventListener('input', () => renderizarBancoPicker(buscaBancoInput.value));
        const nomeContaInput = getEl('nova-conta-nome');
        if (nomeContaInput) nomeContaInput.addEventListener('input', () => { if (!bancoSelecionado) atualizarPreviewBanco(); });
        // Logos na transferência: atualizam quando troca a conta de origem/destino.
        const selOrigem = getEl('transf-origem'); if (selOrigem) selOrigem.addEventListener('change', atualizarLogosTransferencia);
        const selDestino = getEl('transf-destino'); if (selDestino) selDestino.addEventListener('change', atualizarLogosTransferencia);
        // Sugestão de categoria ao digitar a descrição (ideias 55/99):
        // só vale enquanto o usuário não tocou num chip de categoria.
        getEl('modal-descricao').addEventListener('change', () => {
            if (categoriaEscolhidaManual) return;
            const sug = sugerirCategoria(getEl('modal-descricao').value.trim(), tipoTransacaoAtual);
            if (sug && sug !== categoriaSelecionada && categorias.some(c => c.nome === sug)) {
                categoriaSelecionada = sug; renderizarChipsCategorias();
                toast('Categoria sugerida: ' + sug + ' 💡');
            }
        });
        getEl('salvar-transacao-modal').addEventListener('click', async () => {
            const contaId = getEl('modal-conta').value; if (!contaId) { toast('Selecione uma conta.'); return; }
            const valor = converterMoedaParaFloat(getEl('modal-valor').value); if (!valor) { toast('Digite um valor válido.'); return; }
            const data = getEl('modal-data').value; if (!data) { toast('Escolha uma data.'); return; }
            const descricao = getEl('modal-descricao').value.trim() || (tipoTransacaoAtual === 'receita' ? 'Receita' : 'Despesa');
            const dados = { tipo: tipoTransacaoAtual, valor, categoria: categoriaSelecionada, subcategoria: getEl('modal-subcategoria').value.trim(), descricao, data, recebido: tipoTransacaoAtual === 'receita' ? getEl('modal-recebido').checked : true, contaId, receitaFixa: getEl('modal-receita-fixa').checked, repetir: getEl('modal-repetir').value, observacao: getEl('modal-observacao').value.trim(), tags: getEl('modal-tags').value.split(',').map(s => s.trim()).filter(Boolean), lembrar: getEl('modal-lembrar').checked, comprovante: comprovanteDados || comprovanteNome || '', audio: audioGravado, escopo: getEl('modal-escopo').value || 'pessoal' };
            aprenderRegra(dados.descricao, dados.categoria); // O app aprende a categoria dessa descrição.
            // Lançamento novo igual a um que já existe: pergunta antes de
            // salvar, para não lançar a mesma coxinha duas vezes sem querer.
            // Cancelar não salva nada e deixa o modal aberto para ajustar.
            if (!editandoTransacaoId && !duplicandoTransacao) {
                const dup = encontrarTransacaoDuplicada(dados);
                if (dup) {
                    const contaDup = contas.find(c => c.id === dup.contaId);
                    const dataDup = new Date(dup.data + 'T00:00:00').toLocaleDateString('pt-BR');
                    if (!confirm('⚠️ Você já lançou "' + dados.descricao + '" — ' + formatarMoeda(dados.valor) + ' na conta ' + (contaDup ? contaDup.nome : 'Conta') + ' em ' + dataDup + '. Lançar de novo mesmo assim?')) return;
                }
            }
            duplicandoTransacao = false;
            if (editandoTransacaoId) { const t = transacoes.find(x => x.id === editandoTransacaoId); if (t) Object.assign(t, dados); toast('Transação atualizada!'); }
            else { const nova = Object.assign({ id: gerarId() }, dados); transacoes.push(nova); await salvarFirebase('transacoes', nova); toast('Transação salva!'); }
            salvarLocal(); fecharModal(getEl('modal-transacao')); atualizarTudo();
        });
        const btnFecharTransacao = getEl('fechar-modal-transacao-btn'); if (btnFecharTransacao) btnFecharTransacao.addEventListener('click', () => fecharModal(getEl('modal-transacao')));
        const btnInterpretar = getEl('btn-interpretar-texto'); if (btnInterpretar) btnInterpretar.addEventListener('click', preencherDoTextoLivre);
        const inputTextoLivre = getEl('texto-livre'); if (inputTextoLivre) inputTextoLivre.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); preencherDoTextoLivre(); } });
        const btnFecharTransacaoX = getEl('fechar-modal-transacao'); if (btnFecharTransacaoX) btnFecharTransacaoX.addEventListener('click', () => fecharModal(getEl('modal-transacao')));
        // Delegação: editar/excluir nas listas dinâmicas
        document.addEventListener('click', (e) => {
            // Investimentos (ideias 80–82): novo, aporte e exclusão.
            const vcp = e.target.closest('[data-ver-comprovante]'); if (vcp) { verComprovante(vcp.dataset.verComprovante); return; }
            const invN = e.target.closest('[data-invest-novo]'); if (invN) { abrirModalInvestimento(); return; }
            const invA = e.target.closest('[data-invest-aporte]'); if (invA) { abrirModalAporteInvestimento(invA.dataset.investAporte); return; }
            const invX = e.target.closest('[data-invest-excluir]'); if (invX) { excluirInvestimento(invX.dataset.investExcluir); return; }
            const mg = e.target.closest('[data-maior-gasto]'); if (mg) { const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            // Ajuste rápido do orçamento (ideia 32): ± R$ 10 no teto da categoria.
            const oa = e.target.closest('[data-orc-ajuste]'); if (oa) { const partes = oa.dataset.orcAjuste.split('|'); const nomeOrc = partes[0]; const delta = Number(partes[1]) || 0; const atual = Number(orcamentos[nomeOrc]) || 0; const novo = Math.max(0, Math.round((atual + delta) * 100) / 100); if (novo === 0) delete orcamentos[nomeOrc]; else orcamentos[nomeOrc] = novo; sincronizarBaseOrcamentos(); salvarLocal(); renderizarOrcamentosMes(); if (getEl('tela-planejamento') && getEl('tela-planejamento').classList.contains('ativa')) renderizarPlanejamento(); toast('Orçamento de ' + nomeOrc + ' ajustado para ' + formatarMoeda(orcamentos[nomeOrc] || 0) + '.'); return; }
            const ms = e.target.closest('[data-modo-simulador]'); if (ms) { modoSimuladorCorte = ms.dataset.modoSimulador; renderizarSimuladorCorte(); return; }
            const bt = e.target.closest('[data-base-troco]'); if (bt) { baseTroco = parseInt(bt.dataset.baseTroco, 10) === 5 ? 5 : 10; renderizarCofrinhoTroco(); return; }
            const gt = e.target.closest('[data-guardar-troco]'); if (gt) { guardarTrocoNaMeta(); return; }
            const mf = e.target.closest('[data-marcar-fixa]'); if (mf) { marcarRecorrenteComoFixa(mf.dataset.marcarFixa); return; }
            const er = e.target.closest('[data-expandir-recorrentes]'); if (er) { expandirRecorrentes = true; renderizarRecorrentesDetectados(); return; }
            const rr = e.target.closest('[data-recolher-recorrentes]'); if (rr) { expandirRecorrentes = false; renderizarRecorrentesDetectados(); return; }
            const irM = e.target.closest('[data-ir-mes]'); if (irM) { mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual = parseInt(irM.dataset.irMes, 10); atualizarTudo(); return; }
            const vc = e.target.closest('[data-vencimento]'); if (vc) { const partes = vc.dataset.vencimento.split(':'); if (partes[0] === 'cartao') { abrirModalContas(partes[1]); } else { abrirSecao('familia'); const content = getEl('emprestimos-content'); if (content) content.style.display = 'block'; const ic = getEl('emprestimo-toggle-icon'); if (ic) ic.textContent = '▲'; const alvo = getEl('toggle-emprestimos'); if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
            const hp = e.target.closest('[data-historico-preco]'); if (hp) { const chave = hp.dataset.historicoPreco; historicoPrecoAberto = (historicoPrecoAberto === chave) ? null : chave; renderizarPrecosSubiram(); return; }
            const bp = e.target.closest('[data-busca-porquinho]'); if (bp) { buscaTransacoes = bp.dataset.buscaPorquinho; filtroTipoTransacao = 'todas'; filtroContaTransacao = ''; filtroDiaTransacao = ''; filtroSemanaTransacao = null; const inp = getEl('busca-transacoes'); if (inp) inp.value = buscaTransacoes; renderizarTransacoesAgrupadas(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            const cf = e.target.closest('[data-categoria-filtro]'); if (cf) { buscaTransacoes = cf.dataset.categoriaFiltro; filtroTipoTransacao = cf.dataset.tipoFiltro || 'todas'; filtroContaTransacao = ''; filtroDiaTransacao = ''; filtroSemanaTransacao = null; const inp = getEl('busca-transacoes'); if (inp) inp.value = buscaTransacoes; renderizarTransacoesAgrupadas(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            const ct = e.target.closest('[data-conta-filtro]'); if (ct) { filtroContaTransacao = ct.dataset.contaFiltro; filtroTipoTransacao = 'despesa'; buscaTransacoes = ''; filtroDiaTransacao = ''; filtroSemanaTransacao = null; const inp = getEl('busca-transacoes'); if (inp) inp.value = ''; renderizarTransacoesAgrupadas(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            const dc = e.target.closest('[data-dia-calendario]'); if (dc) { filtroDiaTransacao = dc.dataset.diaCalendario; filtroSemanaTransacao = null; buscaTransacoes = ''; filtroTipoTransacao = 'todas'; filtroContaTransacao = ''; const inp = getEl('busca-transacoes'); if (inp) inp.value = ''; renderizarTransacoesAgrupadas(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            const sm = e.target.closest('[data-semana-filtro]'); if (sm) { filtroSemanaTransacao = { inicio: sm.dataset.inicio, fim: sm.dataset.fim }; filtroDiaTransacao = ''; buscaTransacoes = ''; filtroTipoTransacao = 'despesa'; filtroContaTransacao = ''; const inp = getEl('busca-transacoes'); if (inp) inp.value = ''; renderizarTransacoesAgrupadas(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            const lb = e.target.closest('[data-limpar-busca]'); if (lb) { buscaTransacoes = ''; filtroTipoTransacao = 'todas'; filtroTagTransacao = ''; filtroContaTransacao = ''; filtroDiaTransacao = ''; filtroSemanaTransacao = null; const inp = getEl('busca-transacoes'); if (inp) inp.value = ''; renderizarTransacoesAgrupadas(); return; }
            const ftg = e.target.closest('[data-filtro-tag]'); if (ftg) { filtroTagTransacao = ftg.dataset.filtroTag || ''; renderizarTransacoesAgrupadas(); return; }
            const pgs = e.target.closest('[data-posso-gastar]'); if (pgs) { responderPossoGastar(); return; }
            const es = e.target.closest('[data-enviar-sobra]'); if (es) {
                const s = calcularSobraMes();
                if (preferencias.sobraEnviadaMes === s.mesChave) { toast('A sobra deste mês já foi enviada para a meta.'); return; }
                if (!(s.sobra > 0)) { toast('Não sobrou nada para enviar.'); return; }
                if (!metaEconomia || !(Number(metaEconomia.alvo) > 0)) { toast('Crie uma meta de economia primeiro.'); return; }
                metaEconomia.guardado = Math.round(((Number(metaEconomia.guardado) || 0) + s.sobra) * 100) / 100;
                registrarMovimentoMeta(metaEconomia, 'aporte', s.sobra, 'Sobra do mês');
                preferencias.sobraEnviadaMes = s.mesChave;
                salvarLocal(); atualizarTudo();
                toast(metaEconomia.guardado >= metaEconomia.alvo ? '🎉 Meta alcançada com a sobra! Parabéns!' : 'Sobra de ' + formatarMoeda(s.sobra) + ' enviada para a meta! 🎯');
                return;
            }
            const rm = e.target.closest('[data-reserva-meta]'); if (rm) {
                const meses = Number(rm.dataset.reservaMeta) || 3;
                const hoje = new Date();
                let soma = 0;
                for (let i = 0; i < 3; i++) { const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1); soma += calcularTotaisMes(ref.getMonth(), ref.getFullYear()).despesas; }
                const gastoMensal = Math.round((soma / 3) * 100) / 100;
                if (!(gastoMensal > 0)) { toast('Sem gastos para calcular a reserva.'); return; }
                const alvo = Math.round((soma * meses / 3) * 100) / 100;
                if (!confirm('Definir a meta principal como ' + formatarMoeda(alvo) + ' (' + meses + ' meses de gasto)?')) return;
                metaEconomia.alvo = alvo;
                salvarLocal(); atualizarTudo();
                toast('Meta atualizada para ' + formatarMoeda(alvo) + ' — sua reserva de ' + meses + ' meses!');
                return;
            }
            const acMeta = e.target.closest('[data-acao-meta]'); if (acMeta) { const a = acMeta.dataset.acaoMeta; const id = acMeta.dataset.metaId || 'principal';
                if (a === 'criar') abrirModalMeta('criar');
                else if (a === 'criar-extra') abrirModalMeta('criar-extra', 'nova-extra');
                else if (a === 'adicionar') abrirModalMeta('adicionar', id);
                else if (a === 'sacar') abrirModalSaqueMeta(id);
                else if (a === 'editar') abrirModalMeta('editar', id);
                else if (a === 'excluir') { const meta = buscarMeta(id); if (!meta) return; if (confirm('Excluir a meta "' + (meta.nome || 'Meta') + '"?')) { if (id === 'principal') metaEconomia = null; else metasExtras = metasExtras.filter(m => m.id !== id); salvarLocal(); renderizarMetaEconomia(); toast('Meta excluída.'); } }
                return; }
            const lf = e.target.closest('[data-lancar-fixa]'); if (lf) { lancarFixaMes(lf.dataset.lancarFixa); return; }
            const rg = e.target.closest('[data-repetir-gasto]'); if (rg) { repetirUltimoGasto(rg.dataset.repetirGasto); return; }
            const la = e.target.closest('[data-lancar-atalho]'); if (la) { lancarAtalho(la.dataset.lancarAtalho); return; }
            const ea = e.target.closest('[data-excluir-atalho]'); if (ea) { if (confirm('Excluir este atalho? As transações já lançadas não são apagadas.')) { atalhos = atalhos.filter(a => a.id !== ea.dataset.excluirAtalho); salvarLocal(); renderizarAtalhos(); toast('Atalho excluído.'); } return; }
            const acA = e.target.closest('[data-acao-atalho]'); if (acA && acA.dataset.acaoAtalho === 'criar') { abrirModalAtalho(); return; }
            const edT = e.target.closest('[data-editar-transacao]'); if (edT) { abrirModalTransacao(edT.dataset.editarTransacao); return; }
            const dupT = e.target.closest('[data-duplicar-transacao]'); if (dupT) { const alvoDup = transacoes.find(x => x.id === dupT.dataset.duplicarTransacao); if (alvoDup && alvoDup.transferencia) { toast('Transferências não podem ser duplicadas — crie uma nova transferência.'); return; } abrirModalTransacao(dupT.dataset.duplicarTransacao, true); toast('Transação duplicada — ajuste e salve.'); return; }
            const pcT = e.target.closest('[data-parcelar-transacao]'); if (pcT) { abrirModalParcelar(pcT.dataset.parcelarTransacao); return; }
            const exT = e.target.closest('[data-excluir-transacao]'); if (exT) { const id = exT.dataset.excluirTransacao; const alvo = transacoes.find(t => t.id === id); if (alvo && alvo.transferencia) { if (confirm('Excluir a transferência (as duas pernas)?')) { transacoes = transacoes.filter(t => t.transferenciaGrupo !== alvo.transferenciaGrupo); salvarLocal(); atualizarTudo(); toast('Transferência excluída.'); } return; } if (confirm('Excluir esta transação?')) { const indice = transacoes.findIndex(t => t.id === id); transacoes = transacoes.filter(t => t.id !== id); salvarLocal(); atualizarTudo(); if (alvo) { if (timerDesfazer) { clearTimeout(timerDesfazer); timerDesfazer = null; } transacaoExcluida = { transacao: alvo, indice }; timerDesfazer = setTimeout(() => { transacaoExcluida = null; timerDesfazer = null; }, 8000); toastComAcao('Transação excluída.', '↩️ Desfazer', desfazerExclusaoTransacao); } else { toast('Transação excluída.'); } } return; }
            const edC = e.target.closest('[data-editar-conta]'); if (edC) { abrirModalContas(edC.dataset.editarConta); return; }
            const exC = e.target.closest('[data-excluir-conta]'); if (exC) { if (confirm('Excluir esta conta? As transações dela ficam sem conta.')) { contas = contas.filter(c => c.id !== exC.dataset.excluirConta); salvarLocal(); renderizarListaContasModal(); atualizarTudo(); toast('Conta excluída.'); } return; }
            const exE = e.target.closest('[data-excluir-emprestimo]'); if (exE) { if (confirm('Excluir este empréstimo?')) { emprestimos = emprestimos.filter(x => x.id !== exE.dataset.excluirEmprestimo); salvarLocal(); renderizarEmprestimos(); toast('Empréstimo excluído.'); } return; }
            const pg = e.target.closest('[data-pagar-parcela]'); if (pg) { const [empId, idx] = pg.dataset.pagarParcela.split(':'); const emp = emprestimos.find(x => x.id === empId); if (emp && emp.parcelas[+idx]) { emp.parcelas[+idx].status = emp.parcelas[+idx].status === 'pago' ? 'pendente' : 'pago'; salvarLocal(); renderizarEmprestimos(); toast('Parcela atualizada!'); } return; }
            const qc = e.target.closest('[data-quitar-conta]'); if (qc) { quitarContaPagarReceber(qc.dataset.quitarConta); return; }
            const ed = e.target.closest('[data-estrategia-dividas]'); if (ed) { preferencias.estrategiaDividas = ed.dataset.estrategiaDividas === 'bola-neve' ? 'bola-neve' : 'avalanche'; salvarLocal(); renderizarOrdemQuitacao(); return; }
            const cp = e.target.closest('[data-compartilhar-resumo]'); if (cp) { if (cp.dataset.compartilharResumo === 'semana') compartilharResumoSemana(); else compartilharResumoMes(); return; }
            const rc = e.target.closest('[data-rel-categoria]'); if (rc) { const nome = rc.dataset.relCategoria; if (nome === '__todas') relatorioFiltros.categorias = []; else if (relatorioFiltros.categorias.length === 0) relatorioFiltros.categorias = [nome]; else if (relatorioFiltros.categorias.includes(nome)) relatorioFiltros.categorias = relatorioFiltros.categorias.filter(n => n !== nome); else relatorioFiltros.categorias = relatorioFiltros.categorias.concat([nome]); renderizarRelatorio(); return; }
            const od = e.target.closest('[data-outra-dica]'); if (od) { dicaOffset = (dicaOffset + 1) % DICAS_DINHEIRO.length; renderizarAprendizado(); return; }
            const qo = e.target.closest('[data-quiz-opcao]'); if (qo) { responderQuiz(Number(qo.dataset.quizOpcao)); return; }
            const qp = e.target.closest('[data-quiz-proxima]'); if (qp) { quizIndice = (quizIndice + 1) % QUIZ_PERGUNTAS.length; quizRespondida = false; quizAcertou = false; quizEscolha = -1; renderizarAprendizado(); return; }
            const dv = e.target.closest('[data-dividir-adicionar]'); if (dv) {
                const descricao = (getEl('div-descricao').value || '').trim();
                const valor = converterMoedaParaFloat(getEl('div-valor').value);
                const data = getEl('div-data').value || isoLocal(new Date());
                const pagador = (getEl('div-pagador').value || 'Eu').trim() || 'Eu';
                let participantes = (getEl('div-participantes').value || '').split(',').map(s => s.trim()).filter(Boolean);
                participantes = participantes.filter((n, i) => participantes.indexOf(n) === i);
                if (!descricao) { toast('Informe o que foi dividido.'); return; }
                if (!(valor > 0)) { toast('Informe o valor total.'); return; }
                if (participantes.length < 2) { toast('Informe pelo menos 2 participantes, separados por vírgula.'); return; }
                if (!participantes.includes(pagador)) participantes.push(pagador);
                contasDivididas.push({ id: gerarId(), descricao, valor, data, pagador, participantes, contaId: getEl('div-conta').value, quitados: [] });
                salvarLocal(); renderizarContasDivididas(); toast('Gasto dividido entre ' + participantes.length + ' pessoas.');
                return;
            }
            const ap = e.target.closest('[data-acerto-pessoa]'); if (ap) { const chave = ap.dataset.acertoPessoa; acertoAberto = acertoAberto === chave ? '' : chave; renderizarContasDivididas(); return; }
            const cv = e.target.closest('[data-copiar-valor]'); if (cv) { copiarTexto(Number(cv.dataset.copiarValor).toFixed(2)); toast('Valor copiado: ' + formatarMoeda(Number(cv.dataset.copiarValor)) + '.'); return; }
            const cc = e.target.closest('[data-copiar-chave]'); if (cc) { const chave = ((preferencias.chavesPix || {})[cc.dataset.copiarChave] || ''); if (!chave) { toast('Nenhuma chave Pix salva para essa pessoa.'); return; } copiarTexto(chave); toast('Chave Pix copiada.'); return; }
            const sc = e.target.closest('[data-salvar-chave]'); if (sc) { const nome = sc.dataset.salvarChave; const input = document.querySelector('[data-chave-pix-input="' + nome.replace(/"/g, '\\"') + '"]'); const chave = (input ? input.value : '').trim(); if (!chave) { toast('Digite a chave Pix primeiro.'); return; } if (!preferencias.chavesPix) preferencias.chavesPix = {}; preferencias.chavesPix[nome] = chave; salvarLocal(); toast('Chave Pix de ' + nome + ' salva.'); return; }
            const qt = e.target.closest('[data-quitar-pessoa]'); if (qt) { const [splitId, pessoa] = qt.dataset.quitarPessoa.split('|'); if (confirm('Confirmar o acerto com ' + pessoa + '? Isso lança o valor na conta.')) quitarDivisao(splitId, pessoa); return; }
            const exd = e.target.closest('[data-excluir-divisao]'); if (exd) { if (confirm('Excluir esta divisão? Os acertos já lançados ficam no extrato.')) { contasDivididas = contasDivididas.filter(s => s.id !== exd.dataset.excluirDivisao); salvarLocal(); renderizarContasDivididas(); } return; }
            // Família e grupos (ideias 73+74+75)
            const msn = e.target.closest('[data-mesada-nova]'); if (msn) {
                const nome = (getEl('mesada-nome').value || '').trim();
                const valor = converterMoedaParaFloat(getEl('mesada-valor').value);
                const metaNome = (getEl('mesada-meta-nome').value || '').trim();
                const metaValor = converterMoedaParaFloat(getEl('mesada-meta-valor').value);
                if (!nome) { toast('Informe o nome.'); return; }
                mesadas.push({ id: gerarId(), nome, mesada: valor || 0, metaNome, metaValor: metaValor || 0, historico: [] });
                salvarLocal(); renderizarFamilia(); toast('Carteirinha de ' + nome + ' criada!');
                return;
            }
            const dms = e.target.closest('[data-dar-mesada]'); if (dms) {
                const m = mesadas.find(x => x.id === dms.dataset.darMesada); if (!m) return;
                if (!(Number(m.mesada) > 0)) { toast('Essa carteirinha não tem valor de mesada.'); return; }
                if (!Array.isArray(m.historico)) m.historico = [];
                m.historico.push({ tipo: 'mesada', valor: Number(m.mesada), data: isoLocal(new Date()), descricao: 'Mesada' });
                salvarLocal(); renderizarFamilia(); toast('Mesada de ' + formatarMoeda(Number(m.mesada)) + ' dada a ' + m.nome + '.');
                return;
            }
            const mgs = e.target.closest('[data-mesada-gasto]'); if (mgs) {
                const m = mesadas.find(x => x.id === mgs.dataset.mesadaGasto); if (!m) return;
                const desc = ((document.querySelector('[data-mesada-desc="' + m.id + '"]') || {}).value || '').trim();
                const valor = converterMoedaParaFloat((document.querySelector('[data-mesada-valor="' + m.id + '"]') || {}).value);
                if (!desc || !(valor > 0)) { toast('Informe o que foi e o valor.'); return; }
                if (valor > saldoMesada(m).saldo) { toast('Saldo insuficiente na carteirinha.'); return; }
                if (!Array.isArray(m.historico)) m.historico = [];
                m.historico.push({ tipo: 'gasto', valor, data: isoLocal(new Date()), descricao: desc });
                salvarLocal(); renderizarFamilia(); toast('Gasto de ' + formatarMoeda(valor) + ' registrado para ' + m.nome + '.');
                return;
            }
            const mgg = e.target.closest('[data-mesada-guardar]'); if (mgg) {
                const m = mesadas.find(x => x.id === mgg.dataset.mesadaGuardar); if (!m) return;
                const desc = ((document.querySelector('[data-mesada-desc="' + m.id + '"]') || {}).value || '').trim();
                const valor = converterMoedaParaFloat((document.querySelector('[data-mesada-valor="' + m.id + '"]') || {}).value);
                if (!(valor > 0)) { toast('Informe o valor a guardar.'); return; }
                if (valor > saldoMesada(m).saldo) { toast('Saldo insuficiente na carteirinha.'); return; }
                if (!Array.isArray(m.historico)) m.historico = [];
                m.historico.push({ tipo: 'aporte', valor, data: isoLocal(new Date()), descricao: desc || ('Guardar para ' + (m.metaNome || 'a meta')) });
                salvarLocal(); renderizarFamilia(); toast(formatarMoeda(valor) + ' guardado para a meta de ' + m.nome + '!');
                return;
            }
            const exm = e.target.closest('[data-excluir-mesada]'); if (exm) { if (confirm('Excluir esta carteirinha? O histórico dela será apagado.')) { mesadas = mesadas.filter(x => x.id !== exm.dataset.excluirMesada); salvarLocal(); renderizarFamilia(); } return; }
            const lad = e.target.closest('[data-lista-adicionar]'); if (lad) {
                const nome = (getEl('lista-item').value || '').trim();
                const qtd = parseInt(getEl('lista-qtd').value) || 1;
                const preco = converterMoedaParaFloat(getEl('lista-preco').value);
                if (!nome) { toast('Informe o item.'); return; }
                listaCompras.push({ id: gerarId(), nome, qtd: Math.max(1, qtd), preco: preco || 0, comprado: false });
                getEl('lista-item').value = ''; getEl('lista-preco').value = '';
                salvarLocal(); renderizarFamilia();
                return;
            }
            const ltg = e.target.closest('[data-lista-toggle]'); if (ltg) { const item = listaCompras.find(i => i.id === ltg.dataset.listaToggle); if (item) { item.comprado = ltg.checked; salvarLocal(); renderizarFamilia(); } return; }
            const lex = e.target.closest('[data-lista-excluir]'); if (lex) { listaCompras = listaCompras.filter(i => i.id !== lex.dataset.listaExcluir); salvarLocal(); renderizarFamilia(); return; }
            const lwh = e.target.closest('[data-lista-whats]'); if (lwh) { copiarTexto(textoListaCompras()); toast('Lista copiada — cole no WhatsApp.'); return; }
            const lrg = e.target.closest('[data-lista-registrar]'); if (lrg) {
                const comprados = listaCompras.filter(i => i.comprado);
                if (comprados.length === 0) { toast('Marque os itens comprados primeiro.'); return; }
                const total = comprados.reduce((s, i) => s + (Number(i.preco) || 0) * (Number(i.qtd) || 1), 0);
                const contaId = (contas.find(c => c.tipo === 'normal') || {}).id;
                transacoes.push({ id: gerarId(), tipo: 'despesa', valor: Math.round(total * 100) / 100, categoria: 'Alimentação', descricao: 'Mercado — lista de compras (' + comprados.length + ' itens)', data: isoLocal(new Date()), contaId, recebido: true, escopo: 'casa' });
                listaCompras = listaCompras.filter(i => !i.comprado);
                salvarLocal(); atualizarTudo(); toast('Compra de ' + formatarMoeda(total) + ' registrada no extrato.');
                return;
            }
            const vqn = e.target.closest('[data-vaquinha-nova]'); if (vqn) {
                const nome = (getEl('vaquinha-nome').value || '').trim();
                const meta = converterMoedaParaFloat(getEl('vaquinha-meta').value);
                let participantes = (getEl('vaquinha-participantes').value || '').split(',').map(s => s.trim()).filter(Boolean);
                participantes = participantes.filter((n, i) => participantes.indexOf(n) === i);
                if (!nome) { toast('Informe para o quê é a vaquinha.'); return; }
                if (!(meta > 0)) { toast('Informe a meta total.'); return; }
                if (participantes.length < 2) { toast('Informe pelo menos 2 participantes, separados por vírgula.'); return; }
                vaquinhas.push({ id: gerarId(), nome, meta, participantes, contribuicoes: [] });
                salvarLocal(); renderizarFamilia(); toast('Vaquinha "' + nome + '" criada!');
                return;
            }
            const vqa = e.target.closest('[data-vaquinha-aporte]'); if (vqa) {
                const v = vaquinhas.find(x => x.id === vqa.dataset.vaquinhaAporte); if (!v) return;
                const quem = (document.querySelector('[data-vaquinha-quem="' + v.id + '"]') || {}).value;
                const valor = converterMoedaParaFloat((document.querySelector('[data-vaquinha-valor="' + v.id + '"]') || {}).value);
                if (!quem || !(valor > 0)) { toast('Escolha quem pagou e o valor.'); return; }
                if (!Array.isArray(v.contribuicoes)) v.contribuicoes = [];
                v.contribuicoes.push({ nome: quem, valor, data: isoLocal(new Date()) });
                salvarLocal(); renderizarFamilia(); toast('Contribuição de ' + formatarMoeda(valor) + ' registrada para ' + quem + '.');
                return;
            }
            const evq = e.target.closest('[data-excluir-vaquinha]'); if (evq) { if (confirm('Excluir esta vaquinha? As contribuições registradas serão apagadas.')) { vaquinhas = vaquinhas.filter(x => x.id !== evq.dataset.excluirVaquinha); salvarLocal(); renderizarFamilia(); } return; }
            // PIN local (ideia 93)
            const pa = e.target.closest('[data-pin-ativar]'); if (pa) {
                const pin = (getEl('pin-novo').value || '').trim();
                if (!/^\d{4}$/.test(pin)) { toast('O PIN precisa ter 4 dígitos.'); return; }
                preferencias.pinHash = hashPin(pin); salvarLocal(); renderizarPinArea(); toast('PIN ativado! O app vai pedir o PIN ao abrir.');
                return;
            }
            const pt = e.target.closest('[data-pin-trocar]'); if (pt) {
                const atual = (getEl('pin-atual').value || '').trim();
                const novo = (getEl('pin-novo').value || '').trim();
                if (hashPin(atual) !== preferencias.pinHash) { toast('PIN atual incorreto.'); return; }
                if (!/^\d{4}$/.test(novo)) { toast('O novo PIN precisa ter 4 dígitos.'); return; }
                preferencias.pinHash = hashPin(novo); salvarLocal(); renderizarPinArea(); toast('PIN trocado!');
                return;
            }
            const pr = e.target.closest('[data-pin-remover]'); if (pr) {
                const atual = (getEl('pin-atual').value || '').trim();
                if (hashPin(atual) !== preferencias.pinHash) { toast('PIN atual incorreto.'); return; }
                if (!confirm('Remover o PIN? O app vai abrir sem pedir senha.')) return;
                delete preferencias.pinHash; salvarLocal(); renderizarPinArea(); toast('PIN removido.');
                return;
            }
            const pb = e.target.closest('[data-pin-bloquear]'); if (pb) { pinDesbloqueado = false; mostrarBloqueio(); return; }
            // Calculadora embutida no valor (ideia 89)
            const ctg = e.target.closest('[data-calc-toggle]'); if (ctg) { const p = getEl('calculadora-teclas'); if (p) p.style.display = p.style.display === 'none' ? 'block' : 'none'; return; }
            const ck = e.target.closest('[data-calc]'); if (ck) {
                const tecla = ck.dataset.calc;
                if (tecla === 'C') calcExpr = '';
                else if (tecla === '⌫') calcExpr = calcExpr.slice(0, -1);
                else if (tecla === '=') {
                    const res = avaliarExpressao(calcExpr);
                    if (res !== null) { getEl('modal-valor').value = res.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); calcExpr = ''; }
                    else toast('Expressão inválida.');
                } else if (/[+-]/.test(tecla)) {
                    if (calcExpr.length > 0 && !/[+-]$/.test(calcExpr)) calcExpr += tecla;
                    else if (calcExpr.length > 0) calcExpr = calcExpr.slice(0, -1) + tecla;
                } else if (tecla === '.') {
                    const partes = calcExpr.split(/[+-]/); const ultimo = partes[partes.length - 1];
                    if (ultimo.indexOf('.') === -1 && ultimo.indexOf(',') === -1) calcExpr += calcExpr.length === 0 || /[+-]$/.test(calcExpr) ? '0.' : '.';
                } else calcExpr += tecla;
                renderizarCalc();
                return;
            }
            // Busca global (ideia 92)
            const bi = e.target.closest('[data-busca-ir]'); if (bi) {
                const [tipo, id] = bi.dataset.buscaIr.split(':');
                const inp = getEl('busca-global'); if (inp) inp.value = '';
                renderizarBuscaGlobal('');
                if (tipo === 'transacao') abrirModalTransacao(id);
                else if (tipo === 'conta') { filtroContaTransacao = id; filtroTipoTransacao = 'todas'; buscaTransacoes = ''; filtroDiaTransacao = ''; filtroSemanaTransacao = null; renderizarTransacoesAgrupadas(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); }
                return;
            }
            const xc = e.target.closest('[data-excluir-conta-pr]'); if (xc) { if (confirm('Excluir esta conta agendada?')) { contasPagarReceber = contasPagarReceber.filter(x => x.id !== xc.dataset.excluirContaPr); salvarLocal(); atualizarTudo(); toast('Conta excluída.'); } return; }
            const exCat = e.target.closest('[data-excluir-categoria]'); if (exCat) { const nome = exCat.dataset.excluirCategoria; if (categorias.length <= 1) { toast('Deixe pelo menos uma categoria.'); return; } categorias = categorias.filter(c => c.nome !== nome); if (categoriaSelecionada === nome) categoriaSelecionada = categorias[0].nome; salvarLocal(); renderizarListaCategoriasModal(); renderizarChipsCategorias(); return; }
            const rmOrc = e.target.closest('[data-remover-orcamento]'); if (rmOrc) { delete orcamentos[rmOrc.dataset.removerOrcamento]; if (preferencias.orcamentoBase) delete preferencias.orcamentoBase[rmOrc.dataset.removerOrcamento]; salvarLocal(); renderizarPlanejamento(); toast('Orçamento removido.'); return; }
        });
        document.querySelectorAll('.menu-item').forEach(item => item.addEventListener('click', () => {
            const tela = item.dataset.tela;
            document.querySelectorAll('.tela').forEach(t => t.classList.remove('ativa'));
            getEl('tela-' + tela).classList.add('ativa');
            document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('ativo')); item.classList.add('ativo');
            if (tela === 'planejamento') renderizarPlanejamento();
            if (tela === 'painel') renderizarPainel();
        }));
        getEl('tipo-receita-btn').addEventListener('click', () => { tipoTransacaoAtual = 'receita'; getEl('modal-titulo').textContent = editandoTransacaoId ? 'Editar receita' : 'Nova receita'; getEl('tipo-receita-btn').classList.add('ativo'); getEl('tipo-despesa-btn').classList.remove('ativo'); const l = getEl('modal-recebido').closest('label'); if (l) l.style.display = 'flex'; });
        getEl('tipo-despesa-btn').addEventListener('click', () => { tipoTransacaoAtual = 'despesa'; getEl('modal-titulo').textContent = editandoTransacaoId ? 'Editar despesa' : 'Nova despesa'; getEl('tipo-despesa-btn').classList.add('ativo'); getEl('tipo-receita-btn').classList.remove('ativo'); const l = getEl('modal-recebido').closest('label'); if (l) l.style.display = 'none'; });
        const chkFixa = getEl('modal-receita-fixa'); if (chkFixa) chkFixa.addEventListener('change', () => { getEl('repetir-container').style.display = chkFixa.checked ? 'block' : 'none'; });
        // Meses
        getEl('btn-toggle-meses').addEventListener('click', (e) => { e.stopPropagation(); const dd = getEl('meses-dropdown'); dd.style.display = dd.style.display === 'none' ? 'block' : 'none'; });
        document.addEventListener('click', (e) => { const dd = getEl('meses-dropdown'); const btn = getEl('btn-toggle-meses'); if (dd && btn && !btn.contains(e.target) && !dd.contains(e.target)) dd.style.display = 'none'; });
        document.querySelectorAll('.mes-chip').forEach(chip => chip.addEventListener('click', () => { filtroDiaTransacao = ''; filtroSemanaTransacao = null; mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual = parseInt(chip.dataset.mes); atualizarTudo(); getEl('meses-dropdown').style.display = 'none'; }));
        getEl('btn-cancelar-mes').addEventListener('click', () => { filtroDiaTransacao = ''; filtroSemanaTransacao = null; mesAtual = mesAnteriorSelecao; anoAtual = anoAnteriorSelecao; atualizarTudo(); getEl('meses-dropdown').style.display = 'none'; });
        getEl('btn-mes-atual').addEventListener('click', () => { filtroDiaTransacao = ''; filtroSemanaTransacao = null; const hoje = new Date(); mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual = hoje.getMonth(); anoAtual = hoje.getFullYear(); atualizarTudo(); getEl('meses-dropdown').style.display = 'none'; });
        getEl('btn-limpar-tudo').addEventListener('click', () => { if (confirm('Apagar TODOS os dados permanentemente?')) { try { localStorage.removeItem(DB_KEY); } catch (e) {} localStorage.clear(); location.reload(); } });
        // Perfil: ações por data-acao (o que antes estava morto)
        document.querySelectorAll('.opcao-item[data-acao]').forEach(item => item.addEventListener('click', () => {
            const acao = item.dataset.acao;
            if (acao === 'exportar-excel') exportarParaCSV();
            else if (acao === 'backup-exportar') exportarBackup();
            else if (acao === 'backup-importar') getEl('input-importar-backup').click();
            else if (acao === 'termos') abrirModal(getEl('modal-termos'));
            else if (acao === 'sobre') { /* tratado abaixo */ }
        }));
        getEl('input-importar-backup').addEventListener('change', importarBackup);
        // Importar extrato CSV (Nubank): botão na tela Transações + prévia
        const btnCsv = getEl('btn-importar-csv'); if (btnCsv) btnCsv.addEventListener('click', () => getEl('input-importar-csv').click());
        getEl('input-importar-csv').addEventListener('change', lerArquivoCSV);
        // Colar extrato em texto (ideia 60)
        const btnColar = getEl('btn-colar-extrato'); if (btnColar) btnColar.addEventListener('click', () => { getEl('colar-extrato-texto').value = ''; abrirModal(getEl('modal-colar-extrato')); });
        const btnLerColado = getEl('colar-extrato-ler'); if (btnLerColado) btnLerColado.addEventListener('click', lerTextoColado);
        // Relatório com filtros (ideias 50+51)
        const relI = getEl('relatorio-inicio'); if (relI) relI.addEventListener('change', () => { relatorioFiltros.inicio = relI.value; renderizarRelatorio(); });
        const relF = getEl('relatorio-fim'); if (relF) relF.addEventListener('change', () => { relatorioFiltros.fim = relF.value; renderizarRelatorio(); });
        const relT = getEl('relatorio-tipo'); if (relT) relT.addEventListener('change', () => { relatorioFiltros.tipo = relT.value; renderizarRelatorio(); });
        const btnRelPrint = getEl('relatorio-imprimir'); if (btnRelPrint) btnRelPrint.addEventListener('click', imprimirRelatorio);
        const btnRelCsv = getEl('relatorio-csv'); if (btnRelCsv) btnRelCsv.addEventListener('click', exportarRelatorioCSV);
        // Conciliação de saldo (ideia 59)
        const btnConcVer = getEl('conciliacao-verificar'); if (btnConcVer) btnConcVer.addEventListener('click', conferirSaldoReal);
        const btnConcAju = getEl('conciliacao-ajustar'); if (btnConcAju) btnConcAju.addEventListener('click', () => registrarConciliacao(true));
        const btnConcReg = getEl('conciliacao-registrar'); if (btnConcReg) btnConcReg.addEventListener('click', () => registrarConciliacao(false));
        getEl('importar-csv-confirmar').addEventListener('click', confirmarImportacaoCSV);
        const btnFecharCsv = getEl('fechar-modal-importar-csv'); if (btnFecharCsv) btnFecharCsv.addEventListener('click', () => fecharModal(getEl('modal-importar-csv')));
        const btnCancCsv = getEl('importar-csv-cancelar'); if (btnCancCsv) btnCancCsv.addEventListener('click', () => fecharModal(getEl('modal-importar-csv')));
        getEl('importar-csv-lista').addEventListener('change', (e) => {
            const cb = e.target.closest('[data-importar-csv-item]'); if (!cb || !importacaoCSV) return;
            importacaoCSV.itens[+cb.dataset.importarCsvItem].selecionada = cb.checked;
            atualizarResumoCSV();
        });
        const linkMarcarCsv = getEl('importar-csv-marcar-todas'); if (linkMarcarCsv) linkMarcarCsv.addEventListener('click', (e) => { e.preventDefault(); if (!importacaoCSV) return; importacaoCSV.itens.forEach(i => { i.selecionada = true; }); renderizarPreviaCSV(); });
        const linkDesmarcarCsv = getEl('importar-csv-desmarcar-todas'); if (linkDesmarcarCsv) linkDesmarcarCsv.addEventListener('click', (e) => { e.preventDefault(); if (!importacaoCSV) return; importacaoCSV.itens.forEach(i => { i.selecionada = false; }); renderizarPreviaCSV(); });
        getEl('importar-csv-categoria').addEventListener('change', () => {
            if (!importacaoCSV) return;
            const v = getEl('importar-csv-categoria').value;
            importacaoCSV.itens.forEach(i => { if (i.usouPadrao) i.categoria = v; });
            renderizarPreviaCSV();
        });
        const itemSobre = getEl('item-sobre'); if (itemSobre) { itemSobre.innerHTML = 'ℹ️ Sobre (v' + APP_VERSION + ')'; itemSobre.addEventListener('click', () => toast('Meu Dinheiro v' + APP_VERSION + ' — por Victor Rodrigues')); }
        // Planejamento
        const btnDef = getEl('btn-definir-planejamento'); if (btnDef) btnDef.addEventListener('click', (e) => { e.preventDefault(); abrirModalPlanejamento(); });
        const linkOrc = getEl('orcamentos-definir-link'); if (linkOrc) linkOrc.addEventListener('click', (e) => { e.preventDefault(); abrirModalPlanejamento(); });
        getEl('salvar-planejamento').addEventListener('click', () => {
            document.querySelectorAll('.orcamento-input').forEach(inp => { const v = converterMoedaParaFloat(inp.value); if (v > 0) orcamentos[inp.dataset.categoria] = v; else delete orcamentos[inp.dataset.categoria]; });
            const totEl = getEl('orcamento-total-input'); if (totEl) { const tot = converterMoedaParaFloat(totEl.value); orcamentoTotal = tot > 0 ? tot : 0; }
            sincronizarBaseOrcamentos();
            salvarLocal(); fecharModal(getEl('modal-planejamento')); renderizarPlanejamento(); renderizarOrcamentosMes(); toast('Orçamentos salvos!');
        });
        // Categorias
        const linkCat = getEl('gerenciar-categorias-link'); if (linkCat) linkCat.addEventListener('click', (e) => { e.preventDefault(); renderizarListaCategoriasModal(); abrirModal(getEl('modal-categorias')); });
        getEl('btn-criar-categoria').addEventListener('click', () => {
            const nome = getEl('nova-categoria-nome').value.trim(); if (!nome) { toast('Digite o nome da categoria.'); return; }
            if (categorias.some(c => c.nome.toLowerCase() === nome.toLowerCase())) { toast('Essa categoria já existe.'); return; }
            categorias.push({ nome, icone: 'tag', cor: getEl('nova-categoria-cor').value || '#059669' });
            salvarLocal(); getEl('nova-categoria-nome').value = ''; renderizarListaCategoriasModal(); renderizarChipsCategorias(); toast('Categoria criada!');
        });
        // Áudio (MediaRecorder)
        const btnAudio = getEl('btn-gravar-audio'); if (btnAudio) btnAudio.addEventListener('click', async () => {
            try {
                if (mediaRecorder && mediaRecorder.state === 'recording') { mediaRecorder.stop(); btnAudio.textContent = '🎤'; return; }
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                mediaRecorder = new MediaRecorder(stream);
                mediaRecorder.onstop = () => { audioGravado = true; getEl('audio-gravado-info').style.display = 'block'; stream.getTracks().forEach(t => t.stop()); toast('Áudio gravado!'); };
                mediaRecorder.start(); btnAudio.textContent = '⏹️'; toast('Gravando... toque de novo para parar.');
            } catch (e) { toast('Não consegui acessar o microfone.'); }
        });
        // Comprovante
        const btnAnexo = getEl('btn-anexar-comprovante'); if (btnAnexo) btnAnexo.addEventListener('click', () => getEl('input-comprovante').click());
        getEl('input-comprovante').addEventListener('change', (e) => {
            const f = e.target.files[0]; if (!f) return;
            comprovanteNome = f.name; comprovanteDados = '';
            getEl('comprovante-nome').textContent = f.name;
            if (f.type && f.type.indexOf('image/') === 0) {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    comprovanteDados = String(ev.target.result || '');
                    // Tenta reduzir a foto p/ no máx. 800px (JPEG 0.8) para não
                    // estourar o banco local; se o aparelho não conseguir, fica
                    // a foto original mesmo.
                    try {
                        const img = new Image();
                        img.onload = () => {
                            try {
                                const escala = Math.min(1, 800 / Math.max(img.width || 1, img.height || 1));
                                const canvas = document.createElement('canvas');
                                canvas.width = Math.max(1, Math.round(img.width * escala));
                                canvas.height = Math.max(1, Math.round(img.height * escala));
                                const ctx = canvas.getContext('2d');
                                if (ctx) { ctx.drawImage(img, 0, 0, canvas.width, canvas.height); comprovanteDados = canvas.toDataURL('image/jpeg', 0.8); }
                            } catch (err) { /* fica a foto original */ }
                        };
                        img.src = ev.target.result;
                    } catch (err) { /* fica a foto original */ }
                    toast('Comprovante anexado: ' + f.name);
                };
                reader.readAsDataURL(f);
            } else if (f.type === 'application/pdf') {
                if (f.size > 2 * 1024 * 1024) { toast('PDF muito grande (limite 2 MB) — só o nome foi guardado.'); return; }
                const reader = new FileReader();
                reader.onload = (ev) => { comprovanteDados = String(ev.target.result || ''); toast('Comprovante anexado: ' + f.name); };
                reader.readAsDataURL(f);
            } else {
                toast('Comprovante anexado: ' + f.name + ' (só o nome foi guardado).');
            }
        });
        // Aparência
        const selTema = getEl('select-tema'); if (selTema) selTema.addEventListener('change', () => { preferencias.tema = selTema.value; salvarLocal(); aplicarPreferencias(); toast('Tema atualizado!'); });
        const selFonte = getEl('select-fonte'); if (selFonte) selFonte.addEventListener('change', () => { preferencias.fonte = selFonte.value; salvarLocal(); aplicarPreferencias(); toast('Tamanho da fonte atualizado!'); });
        const buscaGlobal = getEl('busca-global'); if (buscaGlobal) buscaGlobal.addEventListener('input', (e) => renderizarBuscaGlobal(e.target.value));
        // Atalhos de teclado (ideia 92): N novo lançamento, B buscar,
        // 1–4 trocar de tela, Esc fechar modais. Não disparam digitando.
        document.addEventListener('keydown', (e) => {
            const alvo = e.target;
            const digitando = alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'SELECT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable);
            if (e.key === 'Escape') { document.querySelectorAll('.modal-overlay.ativo').forEach(m => fecharModal(m)); return; }
            if (digitando || e.ctrlKey || e.metaKey || e.altKey) return;
            const telas = ['principal', 'painel', 'transacoes', 'planejamento', 'perfil'];
            if (e.key >= '1' && e.key <= '5') { const item = document.querySelector('.menu-item[data-tela="' + telas[Number(e.key) - 1] + '"]'); if (item) item.click(); }
            else if (e.key === 'n' || e.key === 'N') { abrirModalTransacao(); }
            else if (e.key === 'b' || e.key === 'B') { const b = getEl('busca-global'); if (b) { b.focus(); e.preventDefault(); } }
        });
        const btnDesbloquear = getEl('btn-desbloquear'); if (btnDesbloquear) btnDesbloquear.addEventListener('click', tentarDesbloquear);
        const pinInput = getEl('pin-desbloqueio'); if (pinInput) pinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tentarDesbloquear(); });
        document.querySelectorAll('.paleta-btn').forEach(b => b.addEventListener('click', () => { preferencias.paleta = b.dataset.paleta; preferencias.cor = b.dataset.cor; salvarLocal(); aplicarPreferencias(); toast('Cor atualizada!'); }));
        const btnTema = getEl('btn-toggle-tema'); if (btnTema) btnTema.addEventListener('click', () => { preferencias.tema = document.body.classList.contains('dark-theme') ? 'claro' : 'escuro'; salvarLocal(); aplicarPreferencias(); });
        if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (preferencias.tema === 'auto') aplicarPreferencias(); });
    }

    // ---------- INICIALIZAÇÃO ----------
    function navegarMes(delta) { filtroDiaTransacao = ''; filtroSemanaTransacao = null; mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual += delta; if (mesAtual < 0) { mesAtual = 11; anoAtual--; } else if (mesAtual > 11) { mesAtual = 0; anoAtual++; } atualizarTudo(); }
    async function init() {
        carregarLocal(); aplicarLancamentosRecorrentes(); aplicarRolloverOrcamento(); configurarMascaras(); atualizarCabecalho(); renderizarDashboard(); renderizarTransacoesAgrupadas(); renderizarEmprestimos(); configurarListeners(); aplicarSecoes();
        renderizarPinArea();
        if (pinAtivo()) mostrarBloqueio();
        // Atalhos do PWA (ideia 88): ?novo=1 abre o lançamento, ?tela=
        // abre direto numa tela (usado pelos atalhos da tela inicial).
        try {
            const params = new URLSearchParams(window.location.search);
            const telaParam = params.get('tela');
            if (telaParam && ['principal', 'painel', 'transacoes', 'planejamento', 'perfil'].includes(telaParam)) { const item = document.querySelector('.menu-item[data-tela="' + telaParam + '"]'); if (item) item.click(); }
            if (params.get('novo') === '1') abrirModalTransacao();
        } catch (e) {}
        getEl('btn-login-google').addEventListener('click', async () => { if (fb && fb.loginComGoogle) { try { await fb.loginComGoogle(); } catch (e) { toast('Login do Google indisponível offline.'); } } else toast('Login do Google indisponível offline. Use o modo local.'); });
        getEl('btn-logout').addEventListener('click', async () => { if (fb && fb.logout) await fb.logout(); });
        getEl('mes-anterior-seta').addEventListener('click', () => navegarMes(-1));
        getEl('mes-proximo-seta').addEventListener('click', () => navegarMes(1));
        getEl('mes-transacoes-anterior').addEventListener('click', () => navegarMes(-1));
        getEl('mes-transacoes-proximo').addEventListener('click', () => navegarMes(1));
        // PWA: registra o service worker sem quebrar se falhar / offline
        if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) { try { await navigator.serviceWorker.register('sw.js'); } catch (e) { console.warn('Service worker:', e); } }
        carregarFirebaseOpcional();
    }
    init();
})();
