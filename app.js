// Meu Dinheiro v3.20.0 — lógica central. Firebase é opcional e carregado
// dinamicamente; sem ele o app funciona 100% offline com o banco local.
(function(){
    "use strict";
    const APP_VERSION = '3.21.0';
    const DB_KEY = 'meu-dinheiro-db-v1';
    console.log('Meu Dinheiro v' + APP_VERSION);

    // ---------- ESTADO ----------
    let contas = [];
    let transacoes = [];
    let emprestimos = [];
    let orcamentos = {};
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
    let preferencias = { tema: 'auto', paleta: 'verde', cor: '#059669' };
    let mesAtual = new Date().getMonth();
    let anoAtual = new Date().getFullYear();
    let categoriaSelecionada = 'Alimentação';
    let tipoTransacaoAtual = 'receita';
    let editandoTransacaoId = null;
    let editandoContaId = null;
    let comprovanteNome = '';
    let audioGravado = false;
    let mediaRecorder = null;
    let chartInstance = null;
    let planejamentoChartInstance = null;
    let evolucaoChartInstance = null;
    let sparklineChartInstance = null;
    let metaEconomia = null;
    let atalhos = []; // Lançamentos rápidos: { id, descricao, valor, tipo, contaId, categoria }
    let buscaTransacoes = '';
    let modoMeta = 'criar';
    let currentUser = null;
    let usandoFirebase = false;
    let fb = null; // { db, auth, loginComGoogle, logout, observarAuth, handleRedirectResult, collection, addDoc, getDocs, query, where, orderBy }
    let anoAnteriorSelecao = anoAtual;
    let mesAnteriorSelecao = mesAtual;

    const getEl = (id) => document.getElementById(id);
    const formatarMoeda = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
        el.textContent = msg; el.style.opacity = '1'; el.style.transform = 'translateX(-50%) translateY(0)';
        clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(-50%) translateY(20px)'; }, 2600);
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
                    orcamentos = db.orcamentos && typeof db.orcamentos === 'object' ? db.orcamentos : {};
                    if (Array.isArray(db.categorias) && db.categorias.length) categorias = db.categorias;
                    if (db.preferencias) preferencias = Object.assign({ tema: 'auto', paleta: 'verde', cor: '#059669' }, db.preferencias);
                    if (db.metaEconomia && typeof db.metaEconomia === 'object' && Number(db.metaEconomia.alvo) > 0) metaEconomia = db.metaEconomia;
                    if (Array.isArray(db.atalhos)) { const antes = db.atalhos.length; atalhos = db.atalhos.map(normalizarAtalho).filter(Boolean); if (atalhos.length !== antes) salvarLocal(); }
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
        aplicarPreferencias();
    }
    function salvarLocal() {
        try {
            localStorage.setItem(DB_KEY, JSON.stringify({ versao: APP_VERSION, contas, transacoes, emprestimos, orcamentos, categorias, preferencias, metaEconomia, atalhos, atualizadoEm: new Date().toISOString() }));
        } catch (e) { console.warn('Salvar local:', e); toast('Não consegui salvar os dados no aparelho.'); }
    }

    // ---------- APARÊNCIA: tema + cores ----------
    const PALETAS = { verde: '#059669', azul: '#2563eb', roxo: '#7c3aed', rosa: '#db2777', laranja: '#ea580c' };
    function aplicarPreferencias() {
        const cor = PALETAS[preferencias.paleta] || preferencias.cor || '#059669';
        preferencias.cor = cor;
        document.documentElement.style.setProperty('--accent', cor);
        const modo = preferencias.tema === 'escuro' || (preferencias.tema === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.body.classList.toggle('dark-theme', !!modo);
        const sel = getEl('select-tema'); if (sel) sel.value = preferencias.tema || 'auto';
        document.querySelectorAll('.paleta-btn').forEach(b => { b.textContent = b.dataset.paleta === preferencias.paleta ? '✓' : ''; });
        // Os gráficos guardam as cores de quando foram desenhados: redesenha com
        // as cores do tema atual (texto claro no escuro, escuro no claro).
        if (typeof renderizarEvolucaoMensal === 'function') { renderizarEvolucaoMensal(); renderizarDespesasPorCategoria(); renderizarSparklineSaldo(); }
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
    function calcularReceitasMes() { return transacoes.filter(t => t.tipo === 'receita' && (() => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual && t.recebido !== false; })()).reduce((s, t) => s + (Number(t.valor) || 0), 0); }
    function calcularDespesasMes() { return transacoes.filter(t => t.tipo === 'despesa' && (() => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })()).reduce((s, t) => s + (Number(t.valor) || 0), 0); }
    function calcularGastosPorCategoria() {
        const gastos = {};
        transacoes.filter(t => t.tipo === 'despesa' && new Date(t.data + 'T00:00:00').getMonth() === mesAtual && new Date(t.data + 'T00:00:00').getFullYear() === anoAtual).forEach(t => gastos[t.categoria] = (gastos[t.categoria] || 0) + (Number(t.valor) || 0));
        return gastos;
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
    // Evolução dos últimos 6 meses, terminando no mês exibido no dashboard.
    function calcularEvolucaoMensal() {
        const mesesAbrev = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
        const labels = []; const receitas = []; const despesas = [];
        for (let i = 5; i >= 0; i--) {
            const ref = new Date(anoAtual, mesAtual - i, 1);
            const m = ref.getMonth(); const a = ref.getFullYear();
            labels.push(mesesAbrev[m] + '/' + String(a).slice(2));
            let r = 0, d = 0;
            transacoes.forEach(t => {
                const dt = new Date((t.data || '') + 'T00:00:00');
                if (isNaN(dt) || dt.getMonth() !== m || dt.getFullYear() !== a) return;
                if (t.tipo === 'receita' && t.recebido !== false) r += Number(t.valor) || 0;
                else if (t.tipo === 'despesa') d += Number(t.valor) || 0;
            });
            receitas.push(Math.round(r * 100) / 100);
            despesas.push(Math.round(d * 100) / 100);
        }
        return { labels, receitas, despesas };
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
            { label: 'Despesas', data: ev.despesas, borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.08)', fill: true, tension: 0.35, pointRadius: 3 }
        ] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { color: corTextoGrafico } }, tooltip: { callbacks: { label: (ctx) => ' ' + ctx.dataset.label + ': ' + formatarMoeda(ctx.parsed.y) } } }, scales: { y: { ticks: { color: corTextoGrafico, callback: (v) => 'R$ ' + Number(v).toLocaleString('pt-BR') }, grid: { color: escuro ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' } }, x: { ticks: { color: corTextoGrafico }, grid: { display: false } } } } });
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

    // ---------- PREVISÃO DA META (ritmo de economia dos últimos meses) ----------
    // Estima em quantos meses a meta será alcançada, pela economia média
    // (receitas recebidas − despesas) dos últimos 3 meses com movimentação.
    // Sempre relativo a hoje, não ao mês exibido no dashboard (como os
    // vencimentos): a meta não depende da navegação de mês.
    function calcularPrevisaoMeta(falta) {
        const MESES_EXTENSO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        const hoje = new Date();
        const economias = [];
        for (let i = 0; i < 6 && economias.length < 3; i++) {
            const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
            const m = ref.getMonth(); const a = ref.getFullYear();
            let r = 0, d = 0;
            transacoes.forEach(t => {
                const dt = new Date((t.data || '') + 'T00:00:00');
                if (isNaN(dt) || dt.getMonth() !== m || dt.getFullYear() !== a) return;
                if (t.tipo === 'receita' && t.recebido !== false) r += Number(t.valor) || 0;
                else if (t.tipo === 'despesa') d += Number(t.valor) || 0;
            });
            if (r > 0 || d > 0) economias.push(Math.round((r - d) * 100) / 100);
        }
        if (economias.length === 0) return { tipo: 'sem-dados' };
        const media = Math.round((economias.reduce((s, v) => s + v, 0) / economias.length) * 100) / 100;
        if (!(media > 0)) return { tipo: 'sem-economia', media, meses: economias.length };
        const mesesNecessarios = Math.ceil(falta / media);
        if (mesesNecessarios > 120) return { tipo: 'longo-demais', media, meses: economias.length, mesesNecessarios };
        const alvo = new Date(hoje.getFullYear(), hoje.getMonth() + mesesNecessarios, 1);
        return { tipo: 'ok', media, meses: economias.length, mesesNecessarios, mesAlvo: MESES_EXTENSO[alvo.getMonth()] + ' de ' + alvo.getFullYear() };
    }
    function linhaPrevisaoMeta(falta) {
        const p = calcularPrevisaoMeta(falta);
        const estilo = 'margin:8px 0 0;font-size:14px;color:#6b7280;text-align:center;';
        if (p.tipo === 'sem-dados') return '<p style="' + estilo + '">🔮 Lance suas receitas e despesas para ver aqui quando a meta será alcançada.</p>';
        if (p.tipo === 'sem-economia') return '<p style="' + estilo + '">🔮 Sem economia ' + (p.meses === 1 ? 'no último mês' : 'nos últimos ' + p.meses + ' meses') + ' para prever — quando sobrar algum valor, a previsão aparece aqui.</p>';
        if (p.tipo === 'longo-demais') return '<p style="' + estilo + '">🔮 No seu ritmo (economia média de ' + formatarMoeda(p.media) + '/mês), levaria mais de 10 anos — tente guardar um pouco mais por mês.</p>';
        const mesesTxt = p.mesesNecessarios === 1 ? '1 mês' : p.mesesNecessarios + ' meses';
        const baseTxt = p.meses === 1 ? 'no último mês' : 'nos últimos ' + p.meses + ' meses';
        return '<p style="' + estilo + '">🔮 No seu ritmo (economia média de ' + formatarMoeda(p.media) + '/mês ' + baseTxt + '), você chega lá em ~' + mesesTxt + ' — em ' + p.mesAlvo + '.</p>';
    }

    // ---------- META DE ECONOMIA (uma meta por vez, guardada no banco local) ----------
    function renderizarMetaEconomia() {
        const conteudo = getEl('meta-conteudo'); const linkEditar = getEl('meta-editar-link');
        if (!conteudo) return;
        if (!metaEconomia || !(Number(metaEconomia.alvo) > 0)) {
            if (linkEditar) linkEditar.style.display = 'none';
            conteudo.innerHTML = '<div class="empty-state"><p>🎯 Nenhuma meta definida.</p><p style="font-size:14px;color:#6b7280;">Defina um objetivo — uma viagem, a reserva de emergência, a caixinha — e acompanhe quanto falta.</p><button class="btn-acao destaque" data-acao-meta="criar" style="margin-top:12px;">＋ Criar minha meta</button></div>';
            return;
        }
        if (linkEditar) linkEditar.style.display = '';
        const alvo = Number(metaEconomia.alvo) || 0;
        const guardado = Math.max(0, Number(metaEconomia.guardado) || 0);
        const pct = alvo > 0 ? Math.min(100, Math.round((guardado / alvo) * 100)) : 0;
        const falta = Math.max(0, Math.round((alvo - guardado) * 100) / 100);
        const alcancada = guardado >= alvo;
        const status = alcancada
            ? '<p style="margin:12px 0 0;font-size:15px;font-weight:700;color:#059669;text-align:center;">🎉 Meta alcançada! Parabéns!</p>'
            : '<p style="margin:12px 0 0;font-size:15px;font-weight:600;text-align:center;">Faltam <span style="color:#dc2626;">' + formatarMoeda(falta) + '</span> para a meta</p>';
        const previsao = alcancada ? '' : linhaPrevisaoMeta(falta);
        conteudo.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:baseline;"><strong style="font-size:17px;">' + escapar(metaEconomia.nome || 'Minha meta') + '</strong><span style="font-size:14px;color:#6b7280;">' + pct + '%</span></div>'
            + '<div style="display:flex;justify-content:space-between;margin-top:8px;font-size:15px;"><span>' + formatarMoeda(guardado) + ' guardados</span><span style="color:#6b7280;">de ' + formatarMoeda(alvo) + '</span></div>'
            + '<div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + pct + '%;background:' + (alcancada ? '#f59e0b' : 'var(--accent,#059669)') + ';"></div></div></div>'
            + status
            + previsao
            + '<div style="display:flex;gap:8px;margin-top:14px;"><button class="btn-acao destaque" data-acao-meta="adicionar" style="flex:2;">＋ Guardar valor</button><button class="btn-acao" data-acao-meta="excluir" style="flex:1;background:#fee2e2;color:#dc2626;">Excluir</button></div>';
    }
    function abrirModalMeta(modo) {
        modoMeta = modo || 'criar';
        if (modoMeta === 'adicionar' && !metaEconomia) return;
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
            titulo.textContent = modoMeta === 'editar' ? '✏️ Editar meta' : '🎯 Nova meta de economia';
            campos.style.display = 'block';
            labelGuardado.textContent = 'Quanto você já guardou?';
            inputNome.value = metaEconomia ? (metaEconomia.nome || '') : '';
            inputAlvo.value = metaEconomia ? (Number(metaEconomia.alvo) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
            inputGuardado.value = metaEconomia ? (Number(metaEconomia.guardado) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
            btnSalvar.textContent = 'Salvar meta';
        }
        abrirModal(getEl('modal-meta'));
        setTimeout(() => { const foco = modoMeta === 'adicionar' ? inputGuardado : inputNome; if (foco) foco.focus(); }, 350);
    }

    // ---------- MAIORES GASTOS DO MÊS (top 3, segue o mês do dashboard) ----------
    function renderizarMaioresGastos() {
        const conteudo = getEl('maiores-gastos-conteudo');
        if (!conteudo) return;
        const despesasMes = transacoes
            .filter(t => t.tipo === 'despesa' && (() => { const d = new Date((t.data || '') + 'T00:00:00'); return !isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })())
            .sort((a, b) => (Number(b.valor) || 0) - (Number(a.valor) || 0));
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

    // ---------- COMPARAÇÃO COM O MÊS ANTERIOR (segue o mês do dashboard) ----------
    function calcularTotaisMes(mes, ano) {
        let receitas = 0, despesas = 0;
        transacoes.forEach(t => {
            const d = new Date((t.data || '') + 'T00:00:00');
            if (isNaN(d) || d.getMonth() !== mes || d.getFullYear() !== ano) return;
            if (t.tipo === 'receita' && t.recebido !== false) receitas += Number(t.valor) || 0;
            else if (t.tipo === 'despesa') despesas += Number(t.valor) || 0;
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
            conteudo.innerHTML = '<div class="empty-state"><p>🎉 Nenhum vencimento nos próximos 30 dias.</p>' + (temFonte ? '' : '<p style="font-size:14px;color:#6b7280;">Cadastre um cartão ou um empréstimo para ver os vencimentos aqui.</p>') + '</div>';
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
        conteudo.innerHTML = html;
    }

    // ---------- FIXAS DO MÊS (segue o mês do dashboard) ----------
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

    // ---------- REPETIR ÚLTIMO GASTO (um toque, sem abrir a lista) ----------
    // Mostra a despesa mais recente (qualquer mês) e repete ela com a data de
    // hoje: mesmo valor, conta, categoria, descrição, tags e "recebido".
    // Comprovante e áudio não são copiados (pertencem à transação original).
    // Sem nenhuma despesa, o card fica escondido.
    function renderizarRepetirUltimoGasto() {
        const card = getEl('card-repetir-gasto');
        const conteudo = getEl('repetir-gasto-conteudo');
        if (!card || !conteudo) return;
        const despesas = transacoes.filter(t => t.tipo === 'despesa' && !isNaN(new Date((t.data || '') + 'T00:00:00')));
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
            .filter(t => t.tipo === 'despesa' && (() => { const d = new Date((t.data || '') + 'T00:00:00'); return !isNaN(d) && d.getMonth() === mesAtual && d.getFullYear() === anoAtual; })())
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

    // ---------- RENDERIZAÇÕES ----------
    function atualizarCabecalho() {
        const meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
        getEl('mes-atual-titulo').textContent = meses[mesAtual];
        getEl('mes-transacoes-titulo').textContent = meses[mesAtual] + ' ' + anoAtual;
        document.querySelectorAll('.mes-chip').forEach(chip => chip.classList.toggle('ativo', parseInt(chip.dataset.mes) === mesAtual));
    }
    function renderizarIconeConta(nome) {
        const n = (nome || '').toLowerCase();
        if (n.includes('nubank')) return '<i class="ibb-nubank" style="font-size:24px;"></i>';
        if (n.includes('inter')) return '<i class="ibb-inter" style="font-size:24px;"></i>';
        if (n.includes('carteira')) return '<span style="font-size:24px;">💰</span>';
        return '<span style="font-size:24px;">🏦</span>';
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
            div.innerHTML = '<div class="conta-info"><div class="conta-icone">' + renderizarIconeConta(c.nome) + '</div><div class="conta-detalhes"><div class="nome">' + escapar(c.nome) + '</div><div class="subtitulo">' + (c.incluirNoTotal ? 'Incluída' : 'Não incluída') + '</div></div></div><div class="conta-saldo">' + formatarMoeda(saldo) + '</div>';
            div.addEventListener('click', () => abrirModalContas(c.id));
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
                div.innerHTML = '<div class="cartao-resumo-header"><strong>' + escapar(cartao.nome) + '</strong><span>' + formatarMoeda(fatura) + '</span></div><div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(percentual, 100) + '%;"></div></div></div><div style="font-size:14px;">Limite: ' + formatarMoeda(cartao.limite) + ' | Disponível: ' + formatarMoeda(disponivel) + '</div><div class="cartao-datas"><span>📅 Vence dia ' + (cartao.diaVencimento || 10) + '</span><span class="melhor-dia-compra">✨ Melhor dia: ' + melhorDia + '</span></div>';
                cartoesContainer.appendChild(div);
            });
        }
        renderizarDespesasPorCategoria();
        renderizarMaioresGastos();
        renderizarComparacaoMes();
        renderizarGastoDiario();
        renderizarVencimentos();
        renderizarFixasMes();
        renderizarRepetirUltimoGasto();
        renderizarAtalhos();
        renderizarEvolucaoMensal();
        renderizarSparklineSaldo();
        renderizarMetaEconomia();
    }
    function renderizarTransacoesAgrupadas() {
        const container = getEl('grupos-transacoes'); const empty = getEl('empty-transacoes');
        const info = getEl('busca-transacoes-info');
        const transMes = transacoes.filter(t => { const d = new Date(t.data + 'T00:00:00'); return d.getMonth() === mesAtual && d.getFullYear() === anoAtual; }).sort((a, b) => new Date(b.data) - new Date(a.data));
        // Busca: descrição, categoria, conta ou observação — sem acento, sem maiúscula.
        const termo = normalizarTexto(buscaTransacoes);
        let filtradas = transMes;
        if (termo) {
            filtradas = transMes.filter(t => {
                const conta = contas.find(c => c.id === t.contaId);
                const alvo = normalizarTexto([(t.descricao || ''), t.categoria, conta ? conta.nome : '', (t.observacao || '')].join(' '));
                return alvo.includes(termo);
            });
        }
        const limparBtn = '<button data-limpar-busca style="width:auto;margin:0;padding:4px 10px;font-size:12px;background:#f3f4f6;color:#374151;">✕ Limpar busca</button>';
        if (transMes.length === 0) { container.innerHTML = ''; empty.innerHTML = '<p>📭 Nenhuma transação.</p>'; empty.style.display = 'block'; if (info) info.style.display = 'none'; return; }
        if (filtradas.length === 0) { container.innerHTML = ''; empty.innerHTML = '<p>🔍 Nenhuma transação encontrada para “' + escapar(buscaTransacoes.trim()) + '”.</p>'; empty.style.display = 'block'; if (info) { info.style.display = 'block'; info.innerHTML = 'Nenhum resultado neste mês. ' + limparBtn; } return; }
        empty.style.display = 'none';
        if (info) {
            if (termo) { info.style.display = 'block'; info.innerHTML = filtradas.length + ' resultado(s) para “' + escapar(buscaTransacoes.trim()) + '”. ' + limparBtn; }
            else info.style.display = 'none';
        }
        const grupos = {};
        filtradas.forEach(t => { const data = new Date(t.data + 'T00:00:00'); const key = data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' }); if (!grupos[key]) grupos[key] = []; grupos[key].push(t); });
        let html = '';
        for (let data in grupos) {
            html += '<div class="grupo-transacoes"><div class="grupo-data">' + escapar(data) + '</div>';
            grupos[data].forEach(t => {
                const conta = contas.find(c => c.id === t.contaId);
                const icone = t.tipo === 'receita' ? '📈' : '📉'; const prefixo = t.tipo === 'receita' ? '+' : '-'; const desc = t.descricao || t.categoria;
                html += '<div class="transacao-item"><div class="transacao-icone">' + icone + '</div><div class="transacao-info"><div class="transacao-descricao">' + escapar(desc) + '</div><div class="transacao-conta">' + escapar(conta ? conta.nome : 'Conta') + ' • ' + escapar(t.categoria) + (t.comprovante ? ' • 📎 comprovante' : '') + (t.audio ? ' • 🎤 áudio' : '') + '</div></div><div class="transacao-valor ' + (t.tipo === 'receita' ? 'receita' : 'despesa') + '">' + prefixo + ' ' + formatarMoeda(t.valor) + '</div><div style="display:flex;flex-direction:column;gap:4px;margin-left:8px;"><button class="btn-mini" data-editar-transacao="' + t.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;" title="Editar">✏️</button><button class="btn-mini" data-duplicar-transacao="' + t.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;" title="Duplicar">📋</button><button class="btn-mini" data-excluir-transacao="' + t.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;background:#fee2e2;color:#dc2626;" title="Excluir">🗑️</button></div></div>';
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
    function renderizarPlanejamento() {
        const container = getEl('planejamento-container'); const gastos = calcularGastosPorCategoria();
        const categoriasPlanejadas = categorias.filter(c => orcamentos[c.nome]);
        if (categoriasPlanejadas.length === 0) { container.innerHTML = '<div class="empty-state"><p>📝 Nenhum orçamento definido.</p></div>'; return; }
        let html = '';
        categoriasPlanejadas.forEach(cat => {
            const limite = orcamentos[cat.nome]; const gasto = gastos[cat.nome] || 0; const percentual = limite > 0 ? (gasto / limite) * 100 : 0;
            html += '<div class="orcamento-item"><div class="orcamento-header"><span>' + escapar(cat.nome) + '</span><span>' + formatarMoeda(gasto) + ' / ' + formatarMoeda(limite) + '</span></div><div class="limite-barra-container"><div class="limite-barra"><div class="limite-barra-preenchida" style="width:' + Math.min(percentual, 100) + '%;background:' + (percentual > 100 ? '#dc2626' : 'var(--accent,#059669)') + ';"></div></div></div><button data-remover-orcamento="' + escapar(cat.nome) + '" style="width:auto;margin:4px 0 0;padding:6px 10px;font-size:12px;background:#fee2e2;color:#dc2626;">Remover orçamento</button></div>';
        });
        container.innerHTML = html;
        if (typeof Chart === 'undefined') return;
        if (planejamentoChartInstance) planejamentoChartInstance.destroy();
        const ctx = getEl('grafico-planejamento'); if (!ctx) return;
        planejamentoChartInstance = new Chart(ctx.getContext('2d'), { type: 'bar', data: { labels: categoriasPlanejadas.map(c => c.nome), datasets: [{ label: 'Gasto', data: categoriasPlanejadas.map(c => gastos[c.nome] || 0), backgroundColor: '#f97316' }, { label: 'Limite', data: categoriasPlanejadas.map(c => orcamentos[c.nome]), backgroundColor: '#3b82f6' }] }, options: { responsive: true } });
    }
    function atualizarTudo() { atualizarCabecalho(); renderizarDashboard(); renderizarTransacoesAgrupadas(); renderizarEmprestimos(); if (getEl('tela-planejamento').classList.contains('ativa')) renderizarPlanejamento(); }
    function abrirModal(modalOverlay) { if (!modalOverlay) return; modalOverlay.style.display = 'flex'; setTimeout(() => modalOverlay.classList.add('ativo'), 10); }
    function fecharModal(modalOverlay) { if (!modalOverlay) return; modalOverlay.classList.remove('ativo'); setTimeout(() => { modalOverlay.style.display = 'none'; }, 300); }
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
            chip.addEventListener('click', () => { categoriaSelecionada = cat.nome; renderizarChipsCategorias(); });
            container.appendChild(chip);
        });
        if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) {} }
    }
    function abrirModalContas(contaId, tipoForcado) {
        editandoContaId = contaId || null;
        renderizarListaContasModal();
        const conta = contaId ? contas.find(c => c.id === contaId) : null;
        getEl('nova-conta-nome').value = conta ? conta.nome : '';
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
            li.innerHTML = '<span>' + escapar(c.nome) + ' • ' + (c.tipo === 'credito' ? 'Cartão' : 'Conta') + '</span><span><button data-editar-conta="' + c.id + '" style="width:auto;margin:0 4px 0 0;padding:6px 10px;font-size:13px;">✏️</button><button data-excluir-conta="' + c.id + '" style="width:auto;margin:0;padding:6px 10px;font-size:13px;background:#fee2e2;color:#dc2626;">🗑️</button></span>';
            ul.appendChild(li);
        });
    }
    // Duplicar transação: abre o modal já preenchido com os dados da
    // original, mas como uma transação NOVA (sem id de edição) e com a
    // data de hoje. Comprovante e áudio não são copiados — são arquivos
    // da transação original, não dados guardados no app.
    function abrirModalTransacao(transacaoId, duplicar) {
        editandoTransacaoId = duplicar ? null : (transacaoId || null);
        const t = transacaoId ? transacoes.find(x => x.id === transacaoId) : null;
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
            getEl('modal-receita-fixa').checked = !!t.receitaFixa; getEl('modal-lembrar').checked = !!t.lembrar;
            getEl('modal-recebido').checked = t.recebido !== false;
            comprovanteNome = duplicar ? '' : (t.comprovante || ''); audioGravado = duplicar ? false : !!t.audio;
        } else {
            tipoTransacaoAtual = 'receita'; categoriaSelecionada = 'Alimentação';
            getEl('modal-titulo').textContent = 'Nova receita';
            getEl('modal-valor').value = ''; getEl('modal-descricao').value = ''; getEl('modal-observacao').value = ''; getEl('modal-tags').value = '';
            getEl('modal-repetir').value = 'nunca'; getEl('modal-receita-fixa').checked = false; getEl('modal-lembrar').checked = false; getEl('modal-recebido').checked = true;
            getEl('modal-data').valueAsDate = new Date(); comprovanteNome = ''; audioGravado = false;
        }
        getEl('comprovante-nome').textContent = comprovanteNome || '';
        getEl('audio-gravado-info').style.display = audioGravado ? 'block' : 'none';
        getEl('tipo-receita-btn').classList.toggle('ativo', tipoTransacaoAtual === 'receita');
        getEl('tipo-despesa-btn').classList.toggle('ativo', tipoTransacaoAtual === 'despesa');
        renderizarChipsCategorias(); abrirModal(getEl('modal-transacao'));
    }
    function abrirModalPlanejamento() {
        const c = getEl('orcamentos-container'); c.innerHTML = '';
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

    // ---------- BACKUP E EXPORTAÇÃO ----------
    function baixarArquivo(nome, conteudo, tipo) {
        const blob = new Blob([conteudo], { type: tipo }); const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    }
    function exportarBackup() {
        const backup = { versao: APP_VERSION, data: new Date().toISOString(), contas, transacoes, emprestimos, orcamentos, categorias, preferencias, metaEconomia, atalhos };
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
                    if (backup.metaEconomia) metaEconomia = backup.metaEconomia;
                    if (Array.isArray(backup.atalhos)) atalhos = backup.atalhos.map(normalizarAtalho).filter(Boolean);
                    salvarLocal(); aplicarPreferencias(); location.reload();
                }
            } catch (error) { toast('Arquivo de backup inválido.'); }
            event.target.value = '';
        };
        reader.readAsText(file);
    }
    function exportarParaCSV() {
        if (transacoes.length === 0) { toast('Nenhuma transação para exportar.'); return; }
        let csv = 'Data,Tipo,Categoria,Descrição,Conta,Valor (R$)\n';
        transacoes.slice().sort((a, b) => new Date(b.data) - new Date(a.data)).forEach(t => {
            const conta = contas.find(c => c.id === t.contaId); const nomeConta = conta ? conta.nome : 'Conta';
            const valor = t.tipo === 'despesa' ? -t.valor : t.valor;
            const desc = '"' + String(t.descricao || '').replace(/"/g, '""') + '"';
            csv += t.data + ',' + t.tipo + ',' + t.categoria + ',' + desc + ',' + nomeConta + ',' + Number(valor).toFixed(2).replace('.', ',') + '\n';
        });
        baixarArquivo('meu-dinheiro-' + (mesAtual + 1) + '-' + anoAtual + '.csv', '\ufeff' + csv, 'text/csv;charset=utf-8;');
        toast('Planilha exportada!');
    }

    // ---------- LISTENERS ----------
    function configurarListeners() {
        // Meta de economia
        getEl('salvar-meta').addEventListener('click', () => {
            if (modoMeta === 'adicionar') {
                if (!metaEconomia) return;
                const valor = converterMoedaParaFloat(getEl('meta-guardado').value);
                if (!valor || valor <= 0) { toast('Digite um valor válido para guardar.'); return; }
                metaEconomia.guardado = Math.round(((Number(metaEconomia.guardado) || 0) + valor) * 100) / 100;
                salvarLocal(); fecharModal(getEl('modal-meta')); renderizarMetaEconomia();
                toast(metaEconomia.guardado >= metaEconomia.alvo ? '🎉 Meta alcançada! Parabéns!' : 'Valor guardado! Faltam ' + formatarMoeda(Math.max(0, metaEconomia.alvo - metaEconomia.guardado)) + '.');
                return;
            }
            const nome = getEl('meta-nome').value.trim() || 'Minha meta';
            const alvo = converterMoedaParaFloat(getEl('meta-alvo').value);
            const guardado = Math.max(0, converterMoedaParaFloat(getEl('meta-guardado').value));
            if (!alvo || alvo <= 0) { toast('Digite o valor da meta.'); return; }
            metaEconomia = { nome, alvo: Math.round(alvo * 100) / 100, guardado: Math.round(guardado * 100) / 100, criadoEm: (metaEconomia && metaEconomia.criadoEm) || new Date().toISOString() };
            salvarLocal(); fecharModal(getEl('modal-meta')); renderizarMetaEconomia(); toast('Meta salva!');
        });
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
        // Busca de transações (filtra ao digitar; vale para o mês exibido)
        const buscaInput = getEl('busca-transacoes'); if (buscaInput) buscaInput.addEventListener('input', () => { buscaTransacoes = buscaInput.value; renderizarTransacoesAgrupadas(); });
        // Compartilhar resumo do mês (navigator.share ou copiar p/ WhatsApp)
        const btnCompartilhar = getEl('btn-compartilhar-resumo'); if (btnCompartilhar) btnCompartilhar.addEventListener('click', compartilharResumoMes);
        getEl('toggle-emprestimos').addEventListener('click', () => { const content = getEl('emprestimos-content'); const icon = getEl('emprestimo-toggle-icon'); const aberto = content.style.display === 'none'; content.style.display = aberto ? 'block' : 'none'; icon.textContent = aberto ? '▲' : '▼'; });
        getEl('btn-adicionar-emprestimo').addEventListener('click', () => { getEl('emp-data').valueAsDate = new Date(); abrirModal(getEl('modal-emprestimo')); });
        document.querySelectorAll('[id^="fechar-modal"]').forEach(btn => btn.addEventListener('click', () => fecharModal(btn.closest('.modal-overlay'))));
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
        const verTodas = getEl('ver-todas-contas'); if (verTodas) verTodas.addEventListener('click', (e) => { e.preventDefault(); abrirModalContas(null, 'normal'); });
        const addCartao = getEl('adicionar-cartao-link'); if (addCartao) addCartao.addEventListener('click', (e) => { e.preventDefault(); abrirModalContas(null, 'credito'); });
        getEl('btn-criar-conta').addEventListener('click', async () => {
            const nome = getEl('nova-conta-nome').value.trim(); if (!nome) { toast('Digite um nome para a conta.'); return; }
            const tipo = (document.querySelector('input[name="tipo-conta"]:checked') || {}).value || 'normal';
            if (editandoContaId) {
                const conta = contas.find(c => c.id === editandoContaId); if (!conta) return;
                conta.nome = nome; conta.tipo = tipo;
                if (tipo === 'normal') { conta.saldoInicial = converterMoedaParaFloat(getEl('nova-conta-saldo-inicial').value); conta.incluirNoTotal = getEl('nova-conta-incluir-total').checked; delete conta.limite; }
                else { conta.limite = converterMoedaParaFloat(getEl('cartao-limite').value); conta.diaFechamento = parseInt(getEl('cartao-dia-fechamento').value) || 1; conta.diaVencimento = parseInt(getEl('cartao-dia-vencimento').value) || 10; }
                toast('Conta atualizada!');
            } else {
                let nova = { id: gerarId(), nome, tipo };
                if (tipo === 'normal') { nova.saldoInicial = converterMoedaParaFloat(getEl('nova-conta-saldo-inicial').value); nova.incluirNoTotal = getEl('nova-conta-incluir-total').checked; }
                else { nova.limite = converterMoedaParaFloat(getEl('cartao-limite').value); nova.diaFechamento = parseInt(getEl('cartao-dia-fechamento').value) || 1; nova.diaVencimento = parseInt(getEl('cartao-dia-vencimento').value) || 10; }
                contas.push(nova); await salvarFirebase('contas', nova); toast('Conta criada!');
            }
            salvarLocal(); fecharModal(getEl('modal-contas')); atualizarTudo();
        });
        getEl('salvar-transacao-modal').addEventListener('click', async () => {
            const contaId = getEl('modal-conta').value; if (!contaId) { toast('Selecione uma conta.'); return; }
            const valor = converterMoedaParaFloat(getEl('modal-valor').value); if (!valor) { toast('Digite um valor válido.'); return; }
            const data = getEl('modal-data').value; if (!data) { toast('Escolha uma data.'); return; }
            const descricao = getEl('modal-descricao').value.trim() || (tipoTransacaoAtual === 'receita' ? 'Receita' : 'Despesa');
            const dados = { tipo: tipoTransacaoAtual, valor, categoria: categoriaSelecionada, descricao, data, recebido: tipoTransacaoAtual === 'receita' ? getEl('modal-recebido').checked : true, contaId, receitaFixa: getEl('modal-receita-fixa').checked, repetir: getEl('modal-repetir').value, observacao: getEl('modal-observacao').value.trim(), tags: getEl('modal-tags').value.split(',').map(s => s.trim()).filter(Boolean), lembrar: getEl('modal-lembrar').checked, comprovante: comprovanteNome || '', audio: audioGravado };
            if (editandoTransacaoId) { const t = transacoes.find(x => x.id === editandoTransacaoId); if (t) Object.assign(t, dados); toast('Transação atualizada!'); }
            else { const nova = Object.assign({ id: gerarId() }, dados); transacoes.push(nova); await salvarFirebase('transacoes', nova); toast('Transação salva!'); }
            salvarLocal(); fecharModal(getEl('modal-transacao')); atualizarTudo();
        });
        const btnFecharTransacao = getEl('fechar-modal-transacao-btn'); if (btnFecharTransacao) btnFecharTransacao.addEventListener('click', () => fecharModal(getEl('modal-transacao')));
        const btnFecharTransacaoX = getEl('fechar-modal-transacao'); if (btnFecharTransacaoX) btnFecharTransacaoX.addEventListener('click', () => fecharModal(getEl('modal-transacao')));
        // Delegação: editar/excluir nas listas dinâmicas
        document.addEventListener('click', (e) => {
            const mg = e.target.closest('[data-maior-gasto]'); if (mg) { const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            const vc = e.target.closest('[data-vencimento]'); if (vc) { const partes = vc.dataset.vencimento.split(':'); if (partes[0] === 'cartao') { abrirModalContas(partes[1]); } else { const content = getEl('emprestimos-content'); if (content) content.style.display = 'block'; const ic = getEl('emprestimo-toggle-icon'); if (ic) ic.textContent = '▲'; const alvo = getEl('toggle-emprestimos'); if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
            const cf = e.target.closest('[data-categoria-filtro]'); if (cf) { buscaTransacoes = cf.dataset.categoriaFiltro; const inp = getEl('busca-transacoes'); if (inp) inp.value = buscaTransacoes; renderizarTransacoesAgrupadas(); const item = document.querySelector('.menu-item[data-tela="transacoes"]'); if (item) item.click(); return; }
            const lb = e.target.closest('[data-limpar-busca]'); if (lb) { buscaTransacoes = ''; const inp = getEl('busca-transacoes'); if (inp) inp.value = ''; renderizarTransacoesAgrupadas(); return; }
            const acMeta = e.target.closest('[data-acao-meta]'); if (acMeta) { const a = acMeta.dataset.acaoMeta; if (a === 'criar') abrirModalMeta('criar'); else if (a === 'adicionar') abrirModalMeta('adicionar'); else if (a === 'excluir') { if (confirm('Excluir esta meta de economia?')) { metaEconomia = null; salvarLocal(); renderizarMetaEconomia(); toast('Meta excluída.'); } } return; }
            const lf = e.target.closest('[data-lancar-fixa]'); if (lf) { lancarFixaMes(lf.dataset.lancarFixa); return; }
            const rg = e.target.closest('[data-repetir-gasto]'); if (rg) { repetirUltimoGasto(rg.dataset.repetirGasto); return; }
            const la = e.target.closest('[data-lancar-atalho]'); if (la) { lancarAtalho(la.dataset.lancarAtalho); return; }
            const ea = e.target.closest('[data-excluir-atalho]'); if (ea) { if (confirm('Excluir este atalho? As transações já lançadas não são apagadas.')) { atalhos = atalhos.filter(a => a.id !== ea.dataset.excluirAtalho); salvarLocal(); renderizarAtalhos(); toast('Atalho excluído.'); } return; }
            const acA = e.target.closest('[data-acao-atalho]'); if (acA && acA.dataset.acaoAtalho === 'criar') { abrirModalAtalho(); return; }
            const edT = e.target.closest('[data-editar-transacao]'); if (edT) { abrirModalTransacao(edT.dataset.editarTransacao); return; }
            const dupT = e.target.closest('[data-duplicar-transacao]'); if (dupT) { abrirModalTransacao(dupT.dataset.duplicarTransacao, true); toast('Transação duplicada — ajuste e salve.'); return; }
            const exT = e.target.closest('[data-excluir-transacao]'); if (exT) { if (confirm('Excluir esta transação?')) { transacoes = transacoes.filter(t => t.id !== exT.dataset.excluirTransacao); salvarLocal(); atualizarTudo(); toast('Transação excluída.'); } return; }
            const edC = e.target.closest('[data-editar-conta]'); if (edC) { abrirModalContas(edC.dataset.editarConta); return; }
            const exC = e.target.closest('[data-excluir-conta]'); if (exC) { if (confirm('Excluir esta conta? As transações dela ficam sem conta.')) { contas = contas.filter(c => c.id !== exC.dataset.excluirConta); salvarLocal(); renderizarListaContasModal(); atualizarTudo(); toast('Conta excluída.'); } return; }
            const exE = e.target.closest('[data-excluir-emprestimo]'); if (exE) { if (confirm('Excluir este empréstimo?')) { emprestimos = emprestimos.filter(x => x.id !== exE.dataset.excluirEmprestimo); salvarLocal(); renderizarEmprestimos(); toast('Empréstimo excluído.'); } return; }
            const pg = e.target.closest('[data-pagar-parcela]'); if (pg) { const [empId, idx] = pg.dataset.pagarParcela.split(':'); const emp = emprestimos.find(x => x.id === empId); if (emp && emp.parcelas[+idx]) { emp.parcelas[+idx].status = emp.parcelas[+idx].status === 'pago' ? 'pendente' : 'pago'; salvarLocal(); renderizarEmprestimos(); toast('Parcela atualizada!'); } return; }
            const exCat = e.target.closest('[data-excluir-categoria]'); if (exCat) { const nome = exCat.dataset.excluirCategoria; if (categorias.length <= 1) { toast('Deixe pelo menos uma categoria.'); return; } categorias = categorias.filter(c => c.nome !== nome); if (categoriaSelecionada === nome) categoriaSelecionada = categorias[0].nome; salvarLocal(); renderizarListaCategoriasModal(); renderizarChipsCategorias(); return; }
            const rmOrc = e.target.closest('[data-remover-orcamento]'); if (rmOrc) { delete orcamentos[rmOrc.dataset.removerOrcamento]; salvarLocal(); renderizarPlanejamento(); toast('Orçamento removido.'); return; }
        });
        document.querySelectorAll('.menu-item').forEach(item => item.addEventListener('click', () => {
            const tela = item.dataset.tela;
            document.querySelectorAll('.tela').forEach(t => t.classList.remove('ativa'));
            getEl('tela-' + tela).classList.add('ativa');
            document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('ativo')); item.classList.add('ativo');
            if (tela === 'planejamento') renderizarPlanejamento();
        }));
        getEl('tipo-receita-btn').addEventListener('click', () => { tipoTransacaoAtual = 'receita'; getEl('modal-titulo').textContent = editandoTransacaoId ? 'Editar receita' : 'Nova receita'; getEl('tipo-receita-btn').classList.add('ativo'); getEl('tipo-despesa-btn').classList.remove('ativo'); const l = getEl('modal-recebido').closest('label'); if (l) l.style.display = 'flex'; });
        getEl('tipo-despesa-btn').addEventListener('click', () => { tipoTransacaoAtual = 'despesa'; getEl('modal-titulo').textContent = editandoTransacaoId ? 'Editar despesa' : 'Nova despesa'; getEl('tipo-despesa-btn').classList.add('ativo'); getEl('tipo-receita-btn').classList.remove('ativo'); const l = getEl('modal-recebido').closest('label'); if (l) l.style.display = 'none'; });
        const chkFixa = getEl('modal-receita-fixa'); if (chkFixa) chkFixa.addEventListener('change', () => { getEl('repetir-container').style.display = chkFixa.checked ? 'block' : 'none'; });
        // Meses
        getEl('btn-toggle-meses').addEventListener('click', (e) => { e.stopPropagation(); const dd = getEl('meses-dropdown'); dd.style.display = dd.style.display === 'none' ? 'block' : 'none'; });
        document.addEventListener('click', (e) => { const dd = getEl('meses-dropdown'); const btn = getEl('btn-toggle-meses'); if (dd && btn && !btn.contains(e.target) && !dd.contains(e.target)) dd.style.display = 'none'; });
        document.querySelectorAll('.mes-chip').forEach(chip => chip.addEventListener('click', () => { mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual = parseInt(chip.dataset.mes); atualizarTudo(); getEl('meses-dropdown').style.display = 'none'; }));
        getEl('btn-cancelar-mes').addEventListener('click', () => { mesAtual = mesAnteriorSelecao; anoAtual = anoAnteriorSelecao; atualizarTudo(); getEl('meses-dropdown').style.display = 'none'; });
        getEl('btn-mes-atual').addEventListener('click', () => { const hoje = new Date(); mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual = hoje.getMonth(); anoAtual = hoje.getFullYear(); atualizarTudo(); getEl('meses-dropdown').style.display = 'none'; });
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
        const itemSobre = getEl('item-sobre'); if (itemSobre) { itemSobre.innerHTML = 'ℹ️ Sobre (v' + APP_VERSION + ')'; itemSobre.addEventListener('click', () => toast('Meu Dinheiro v' + APP_VERSION + ' — por Victor Rodrigues')); }
        // Planejamento
        const btnDef = getEl('btn-definir-planejamento'); if (btnDef) btnDef.addEventListener('click', (e) => { e.preventDefault(); abrirModalPlanejamento(); });
        getEl('salvar-planejamento').addEventListener('click', () => {
            document.querySelectorAll('.orcamento-input').forEach(inp => { const v = converterMoedaParaFloat(inp.value); if (v > 0) orcamentos[inp.dataset.categoria] = v; else delete orcamentos[inp.dataset.categoria]; });
            salvarLocal(); fecharModal(getEl('modal-planejamento')); renderizarPlanejamento(); toast('Orçamentos salvos!');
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
        getEl('input-comprovante').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) { comprovanteNome = f.name; getEl('comprovante-nome').textContent = f.name; toast('Comprovante anexado: ' + f.name); } });
        // Aparência
        const selTema = getEl('select-tema'); if (selTema) selTema.addEventListener('change', () => { preferencias.tema = selTema.value; salvarLocal(); aplicarPreferencias(); toast('Tema atualizado!'); });
        document.querySelectorAll('.paleta-btn').forEach(b => b.addEventListener('click', () => { preferencias.paleta = b.dataset.paleta; preferencias.cor = b.dataset.cor; salvarLocal(); aplicarPreferencias(); toast('Cor atualizada!'); }));
        const btnTema = getEl('btn-toggle-tema'); if (btnTema) btnTema.addEventListener('click', () => { preferencias.tema = document.body.classList.contains('dark-theme') ? 'claro' : 'escuro'; salvarLocal(); aplicarPreferencias(); });
        if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (preferencias.tema === 'auto') aplicarPreferencias(); });
    }

    // ---------- INICIALIZAÇÃO ----------
    function navegarMes(delta) { mesAnteriorSelecao = mesAtual; anoAnteriorSelecao = anoAtual; mesAtual += delta; if (mesAtual < 0) { mesAtual = 11; anoAtual--; } else if (mesAtual > 11) { mesAtual = 0; anoAtual++; } atualizarTudo(); }
    async function init() {
        carregarLocal(); configurarMascaras(); atualizarCabecalho(); renderizarDashboard(); renderizarTransacoesAgrupadas(); renderizarEmprestimos(); configurarListeners();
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
