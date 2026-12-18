'use strict';

/* ============================================================
   1. DADOS PADRÃO (treinos, corridas e semana)
   ============================================================ */
const CHAVE = 'meu-treino-dados';        // onde tudo fica salvo no celular
const CHAVE_TIMER = 'meu-treino-timer';
const ALTURA_M = 1.86;
const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// bi: true = faz bi-set com o exercício logo abaixo
const ex = (id, nome, series, min, max, extra = {}) => ({ id, nome, series, min, max, obs: '', bi: false, ...extra });

function dadosPadrao() {
  return {
    versao: 1,
    modo: 'eua',     // 'eua' ou 'br': só muda o que aparece na tela
    descanso: 90,
    ultimoBackup: '',
    lembrarDepois: '',
    congelados: [],  // dias congelados, ex.: '2026-12-18'
    treinos: {
      sup1: { nome: 'Superior 1', itens: [
        ex('s1a', 'Supino inclinado halteres', 3, 6, 10),
        ex('s1b', 'Chest press', 3, 8, 10),
        ex('s1c', 'Puxada alta', 3, 8, 12),
        ex('s1d', 'Remada pegada neutra', 3, 8, 12),
        ex('s1e', 'Elevação lateral', 3, 12, 15),
        ex('s1f', 'Bíceps polia', 2, 10, 12, { bi: true }),
        ex('s1g', 'Tríceps polia', 2, 10, 12),
      ] },
      sup2: { nome: 'Superior 2', itens: [
        ex('s2a', 'Supino reto', 3, 6, 10),
        ex('s2b', 'Crossover', 3, 10, 15),
        ex('s2c', 'Remada serrote', 3, 8, 12, { obs: 'cada lado' }),
        ex('s2d', 'Shoulder press', 2, 8, 10),
        ex('s2e', 'Elevação lateral', 3, 12, 15, { bi: true }),
        ex('s2f', 'Encolhimento halteres', 3, 12, 15),
        ex('s2g', 'Bíceps', 2, 10, 12),
      ] },
      inf1: { nome: 'Inferior 1', itens: [
        ex('i1a', 'Leg press', 3, 8, 12),
        ex('i1b', 'Cadeira flexora', 3, 10, 12),
        ex('i1c', 'Cadeira extensora', 2, 10, 12),
        ex('i1d', 'Panturrilha em pé', 4, 10, 15),
        ex('i1e', 'Abdominal polia/máquina', 3, 10, 15),
      ] },
      inf2: { nome: 'Inferior 2', itens: [
        ex('i2a', 'Seated leg press', 3, 10, 12),
        ex('i2b', 'Cadeira flexora', 2, 10, 12),
        ex('i2c', 'Hip adduction', 2, 12, 12),
        ex('i2d', 'Hip abduction', 2, 12, 12),
        ex('i2e', 'Panturrilha sentado', 4, 12, 15),
        ex('i2f', 'Elevação de pernas', 3, 10, 15),
      ] },
    },
    corridas: {
      moderada: { nome: 'Corrida moderada', voltas: 3, corMin: 10, corVel: 6, andMin: 2, andVel: 3.8 },
      intensa: { nome: 'Corrida intensa', voltas: 4, corMin: 5, corVel: 7, andMin: 2, andVel: 3.8 },
      leve: { nome: 'Corrida leve', voltas: 3, corMin: 8, corVel: 5.5, andMin: 2, andVel: 3.8 },
    },
    historico: [],   // treinos e corridas feitos
    corpo: [],       // { data, peso, cintura }
    resumoVisto: '', // última semana cujo resumo abriu sozinho
    medalhas: {},    // medalha: data em que foi conquistada
    provas: [],      // segundas-feiras das semanas em modo prova
    alternativas: {}, // exercícios alternativos que você criou, por músculo
    rascunhos: {},   // treino em andamento, ainda não finalizado
  };
}

// Modo prova: a semana mínima (cada exercício também perde 1 série)
const SEMANA_PROVA = {
  1: [{ id: 'inf1', hora: '16:00' }],
  2: [{ id: 'moderada', hora: 'manhã' }, { id: 'sup1', hora: '16:00' }],
  5: [{ id: 'leve', hora: '6:45' }, { id: 'sup2', hora: '15:30' }],
};

// 0 = domingo ... 6 = sábado
const SEMANA = {
  0: [],
  1: [{ id: 'inf1', hora: '16:00' }],
  2: [{ id: 'moderada', hora: 'manhã' }, { id: 'sup1', hora: '16:00' }],
  3: [{ id: 'intensa', hora: '7:00' }],
  4: [{ id: 'inf2', hora: '17:15' }],
  5: [{ id: 'leve', hora: '6:45' }, { id: 'sup2', hora: '15:30' }],
  6: [],
};

/* ============================================================
   2. FERRAMENTAS
   ============================================================ */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const novoId = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const simples = (s) => s.trim().toLowerCase();

// aceita "82,5" e "82.5"; devolve null se não for número
function num(v) {
  const t = String(v ?? '').trim().replace(',', '.');
  return /^\d+(\.\d*)?$|^\.\d+$/.test(t) ? parseFloat(t) : null;
}
const limita = (n, a, b) => Math.min(b, Math.max(a, n));
const fmt = (n, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });
const comSinal = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
const r1 = (n) => Math.round(n * 10) / 10;

function iso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const meioDia = (s) => new Date(s + 'T12:00:00');
const diaNum = (s) => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);
const dataBR = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const dataCurta = (s) => `${+s.slice(8, 10)} ${MESES[+s.slice(5, 7) - 1]}`;
const relogio = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const dataValida = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(meioDia(s)) && iso(meioDia(s)) === s;

/* ============================================================
   3. SALVAR E CARREGAR
   ============================================================ */
const esforcoOk = (v) => ([1, 2, 3, 4, 5].includes(v) ? v : null);

// Confere e limpa os dados (usado ao abrir o app e ao importar um backup)
function conferir(d) {
  if (!d || typeof d !== 'object' || !d.treinos || !d.corridas || !Array.isArray(d.historico) || !Array.isArray(d.corpo)) {
    throw new Error('Este arquivo não é um backup do Dario Bombado.');
  }
  const p = dadosPadrao();
  const n = (v, a, b, pad) => (typeof v === 'number' && isFinite(v) ? limita(v, a, b) : pad);
  const serie = (s) => ({ lbs: n(s?.lbs, 0, 9999, null), reps: n(s?.reps, 0, 999, null), ok: !!s?.ok });

  for (const id in p.treinos) {
    const itens = d.treinos[id]?.itens;
    if (!Array.isArray(itens)) continue;
    p.treinos[id].itens = itens.map((e) => {
      const min = Math.round(n(e.min, 1, 100, 8));
      return {
        id: String(e.id || novoId()), nome: String(e.nome || 'Exercício'), obs: String(e.obs || ''), bi: !!e.bi,
        series: Math.round(n(e.series, 1, 10, 3)), min, max: Math.round(n(e.max, min, 100, min)),
      };
    });
    if (p.treinos[id].itens.length) p.treinos[id].itens.at(-1).bi = false;
  }
  for (const id in p.corridas) {
    const c = p.corridas[id], o = d.corridas[id] || {};
    c.voltas = Math.round(n(o.voltas, 1, 30, c.voltas));
    c.corMin = n(o.corMin, 0.5, 180, c.corMin);
    c.corVel = n(o.corVel, 0.5, 20, c.corVel);
    c.andMin = n(o.andMin, 0, 60, c.andMin);
    c.andVel = n(o.andVel, 0.5, 20, c.andVel);
  }
  p.historico = d.historico.filter((h) => h && dataValida(h.data)).map((h) => ({
    id: String(h.id || novoId()), data: h.data, tipo: h.tipo === 'corrida' ? 'corrida' : 'treino',
    ref: String(h.ref || ''), nome: String(h.nome || ''), resumo: String(h.resumo || ''), nota: String(h.nota || ''),
    corrida: h.tipo === 'corrida' ? conferirCorrida(h.corrida, h.resumo) : null,
    exs: (Array.isArray(h.exs) ? h.exs : []).map((e) => ({
      id: String(e.id || ''), nome: String(e.nome || ''), sub: String(e.sub || ''), topo: !!e.topo, esforco: esforcoOk(e.esforco), nota: String(e.nota || ''),
      series: (Array.isArray(e.series) ? e.series : []).map(serie),
    })),
  }));
  p.corpo = d.corpo.filter((c) => c && dataValida(c.data))
    .map((c) => ({ data: c.data, peso: n(c.peso, 30, 300, null), cintura: n(c.cintura, 40, 200, null) }))
    .filter((c) => c.peso !== null || c.cintura !== null);
  p.corpo.sort((a, b) => a.data.localeCompare(b.data));
  for (const id in d.rascunhos || {}) {
    const r = d.rascunhos[id];
    if (!p.treinos[id] || !r || !dataValida(r.data)) continue;
    const q = p.rascunhos[id] = { ...novoRascunho(), data: r.data };
    for (const a in r.alts || {}) q.alts[a] = { base: String(r.alts[a]?.base), nome: String(r.alts[a]?.nome) };
    for (const a in r.esforco || {}) if (esforcoOk(r.esforco[a])) q.esforco[a] = r.esforco[a];
    for (const a in r.notas || {}) if (r.notas[a]) q.notas[a] = String(r.notas[a]);
    q.nota = String(r.nota || '');
    for (const a in r.trocas || {}) if (q.alts[r.trocas[a]]) q.trocas[a] = r.trocas[a];
    for (const e in r.exs || {}) if (Array.isArray(r.exs[e])) p.rascunhos[id].exs[e] = r.exs[e].map(serie);
  }
  for (const k in d.alternativas || {}) if (Array.isArray(d.alternativas[k])) p.alternativas[k] = d.alternativas[k].map(String).filter(Boolean);
  p.descanso = n(d.descanso, 15, 600, 90);
  p.modo = d.modo === 'br' ? 'br' : 'eua';
  p.congelados = [...new Set((Array.isArray(d.congelados) ? d.congelados : []).filter(dataValida))];
  p.resumoVisto = dataValida(d.resumoVisto) ? d.resumoVisto : '';
  for (const m of MEDALHAS) if (dataValida(d.medalhas?.[m.id])) p.medalhas[m.id] = d.medalhas[m.id];
  p.provas = [...new Set((Array.isArray(d.provas) ? d.provas : []).filter((x) => dataValida(x) && segundaDe(x) === x))];
  p.lembrarDepois = dataValida(d.lembrarDepois) ? d.lembrarDepois : '';
  p.ultimoBackup = dataValida(d.ultimoBackup) ? d.ultimoBackup : '';
  return p;
}

function carregar() {
  const txt = localStorage.getItem(CHAVE);
  if (!txt) return dadosPadrao();
  try {
    return conferir(JSON.parse(txt));
  } catch (e) {
    localStorage.setItem(CHAVE + '-com-erro', txt); // não joga fora o que não conseguiu ler
    localStorage.removeItem(CHAVE); localStorage.removeItem(CHAVE + '-sync'); // com a conta conectada, baixa tudo da nuvem de novo
    return dadosPadrao();
  }
}

function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(D));
    depoisDeSalvar();
    return true;
  } catch (e) {
    avisar('Não consegui salvar! Exporte um backup em Ajustes.');
    return false;
  }
}

// Anotações de um treino em andamento
const novoRascunho = () => ({ data: iso(), exs: {}, trocas: {}, alts: {}, esforco: {}, notas: {}, nota: '' });

let D = carregar();
let aba = 'treino';        // treino | historico | evolucao | corpo | editar | ajustes
let editando = 'sup1';
let escolha = null;        // treino trocado na mão: { data, ids, nome }
let diaMostrado = iso();

// A lógica do treino e a tela 1 ficam no arquivo treino.js

/* ============================================================
   6. TELA 2: EDITAR TREINOS E CORRIDAS
   ============================================================ */
const contaPlano = (id) => { const x = contasCorrida(D.corridas[id]); return `Total: ${fmt(x.total)} min, ${txtDist(x.dist)}. Sem caminhada, coloque 0 em Andar.`; };

function telaEditar() {
  const opcoes = { ...Object.fromEntries(Object.entries(D.treinos).map(([k, t]) => [k, t.nome])), corridas: 'Corridas' };
  let h = `<header class="topo"><h1>Editar treinos</h1><p class="suave">As mudanças são salvas na hora.</p></header>
    <div class="abas">${Object.entries(opcoes).map(([k, n]) => `<button data-a="editar" data-v="${k}" aria-pressed="${k === editando}">${esc(n)}</button>`).join('')}</div>`;

  if (editando === 'corridas') {
    const campo = (id, c, nome, modo = 'decimal') => `<label>${nome}<input type="text" inputmode="${modo}" maxlength="5" data-c="corrida" data-v="${id}" data-k="${c}" value="${textoCampo(c, D.corridas[id][c])}"></label>`;
    return h + Object.entries(D.corridas).map(([id, c]) => `<section class="card"><h2>${esc(c.nome)}</h2>
      <div class="grade">${campo(id, 'voltas', 'Repetições', 'numeric')}${campo(id, 'corMin', 'Correr (min)')}${campo(id, 'andMin', 'Andar (min)')}</div>
      <div class="grade dois">${campo(id, 'corVel', `Correndo (${uVel()})`)}${campo(id, 'andVel', `Andando (${uVel()})`)}</div><p class="suave" style="margin-top:12px" id="conta-${id}">${contaPlano(id)}</p></section>`).join('');
  }

  const itens = D.treinos[editando].itens, bl = blocos(itens);
  h += itens.map((e, i) => {
    const b = bl.findIndex((x) => x.includes(e));
    const at = `data-e="${esc(e.id)}"`;
    const campo = (k, nome) => `<label>${nome}<input type="text" inputmode="numeric" maxlength="3" data-c="exnum" ${at} data-k="${k}" value="${e[k]}"></label>`;
    return `<section class="card">
      <label>Exercício ${i + 1}<input type="text" maxlength="60" data-c="extexto" ${at} data-k="nome" value="${esc(e.nome)}"></label>
      <div class="grade">${campo('series', 'Séries')}${campo('min', 'Reps mín.')}${campo('max', 'Reps máx.')}</div>
      <label style="margin-top:12px">Observação<input type="text" maxlength="80" data-c="extexto" ${at} data-k="obs" value="${esc(e.obs)}" placeholder="ex.: cada lado"></label>
      ${i < itens.length - 1 ? `<label class="liga"><input type="checkbox" data-c="exbi" ${at} ${e.bi ? 'checked' : ''}> Bi-set com o exercício de baixo</label>` : ''}
      <div class="acoes"><button class="btn" data-a="mover" data-v="-1" ${at} ${b === 0 ? 'disabled' : ''}>↑ Subir</button>
        <button class="btn" data-a="mover" data-v="1" ${at} ${b === bl.length - 1 ? 'disabled' : ''}>↓ Descer</button>
        <button class="btn perigo" data-a="remover" ${at}>Remover</button></div></section>`;
  }).join('');
  return h + `<button class="btn forte" data-a="adicionar">Adicionar exercício</button>`;
}

function mover(eid, dir) {
  const t = D.treinos[editando], bl = blocos(t.itens); // um bi-set anda junto
  const i = bl.findIndex((b) => b.some((e) => e.id === eid)), j = i + dir;
  if (j < 0 || j >= bl.length) return;
  [bl[i], bl[j]] = [bl[j], bl[i]];
  t.itens = bl.flat();
  salvar(); desenhar();
  document.querySelector(`input[data-e="${CSS.escape(eid)}"]`)?.closest('.card').scrollIntoView({ block: 'center' });
}

async function remover(eid) {
  const t = D.treinos[editando], i = t.itens.findIndex((e) => e.id === eid);
  if (!(await perguntar('Remover exercício?', `${t.itens[i].nome} sai do ${t.nome}. O histórico dele continua guardado.`, 'Remover'))) return;
  if (!t.itens[i].bi && i > 0) t.itens[i - 1].bi = false; // desfaz o bi-set que terminava nele
  t.itens.splice(i, 1);
  if (D.rascunhos[editando]) delete D.rascunhos[editando].exs[eid];
  salvar(); desenhar();
}

/* ============================================================
   7. TELA 3: CORPO
   ============================================================ */
// Quanto a medida muda por mês (reta que melhor passa pelos pontos)
function ritmo(pts) {
  const xs = pts.map((p) => diaNum(p.data)), mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = pts.reduce((a, p) => a + p.v, 0) / pts.length;
  let a = 0, b = 0;
  pts.forEach((p, i) => { a += (xs[i] - mx) * (p.v - my); b += (xs[i] - mx) ** 2; });
  return b ? r1((a / b) * 30.44) : 0;
}

// Pontos recentes: volta pelo menos `min` dias, e no ideal `janela` dias
function recentes(pts, min, janela) {
  if (pts.length < 2) return null;
  const fim = diaNum(pts.at(-1).data);
  let r = pts.filter((p) => fim - diaNum(p.data) <= janela);
  if (fim - diaNum(r[0].data) < min) {
    const antes = pts.filter((p) => fim - diaNum(p.data) >= min).at(-1);
    if (!antes) return null;
    r = [antes, ...r];
  }
  return r;
}

function recado() {
  const peso = D.corpo.filter((c) => c.peso !== null).map((c) => ({ data: c.data, v: c.peso }));
  const cint = D.corpo.filter((c) => c.cintura !== null).map((c) => ({ data: c.data, v: c.cintura }));
  const pj = recentes(peso, 14, 35), cj = recentes(cint, 14, 35), p3 = recentes(peso, 21, 21);
  const rp = pj && ritmo(pj), rc = cj && ritmo(cj), r3 = p3 && ritmo(p3);
  const nums = [rp !== null && `peso ${comSinal(rp)} kg/mês`, rc !== null && `cintura ${comSinal(rc)} cm/mês`].filter(Boolean).join(', ');
  const ritmoTxt = nums ? `Ritmo recente: ${nums}.` : '';

  if (rc !== null && rc >= 1) return { c: 'ruim', i: '🚨', t: 'Cuidado, reduz um pouco a comida', s: `Sua cintura está subindo rápido. ${ritmoTxt}` };
  if (r3 !== null && Math.abs(r3) < 0.3) return { c: 'alerta', t: 'Come um pouco mais', s: `Seu peso está parado há 3 semanas. ${ritmoTxt}` };
  if (rp === null) return { c: '', t: 'Continue registrando', s: 'Com medidas separadas por pelo menos 2 semanas eu já consigo avaliar seu ritmo.' };
  if (rp < 0) return { c: 'alerta', t: 'Come um pouco mais', s: `Seu peso está caindo. ${ritmoTxt}` };
  if (rp < 0.5) return { c: '', t: 'Subindo devagar', s: `A meta é 0,5 a 1 kg por mês. ${ritmoTxt}` };
  if (rp > 1) return { c: 'alerta', t: 'Peso subindo rápido', s: `Passou de 1 kg por mês: fique de olho na cintura. ${ritmoTxt}` };
  if (rc === null) return { c: '', t: 'Peso no ritmo certo', s: `Registre a cintura também, para saber se está estável. ${ritmoTxt}` };
  return { c: 'bom', i: '✅', t: 'No caminho certo', s: ritmoTxt };
}

// Último valor de cada mês comparado com o último do mês anterior
function porMes() {
  const meses = [...new Set(D.corpo.map((c) => c.data.slice(0, 7)))];
  const ant = {};
  return meses.map((m) => {
    const l = { m };
    for (const k of ['peso', 'cintura']) {
      const v = D.corpo.filter((c) => c.data.startsWith(m) && c[k] !== null).map((c) => c[k]);
      if (!v.length) continue;
      l[k] = v.at(-1);
      l['d' + k] = ant[k] !== undefined ? r1(l[k] - ant[k]) : v.length > 1 ? r1(l[k] - v[0]) : null;
      ant[k] = l[k];
    }
    return l;
  }).reverse();
}

function telaCorpo() {
  const ult = (k) => D.corpo.filter((c) => c[k] !== null).at(-1)?.[k];
  const p = ult('peso'), c = ult('cintura'), r = recado();
  const delta = (v, un) => (v === null || v === undefined ? '' : `<small>${comSinal(v)} ${un}</small>`);
  return `<header class="topo"><h1>Corpo</h1><p class="suave">Altura 186 cm</p></header>
    <section class="card numeros"><div><span>Peso</span><b>${p ? fmt(p) : '–'}</b><span>kg</span></div>
      <div><span>Cintura</span><b>${c ? fmt(c) : '–'}</b><span>cm</span></div>
      <div><span>IMC</span><b>${p ? fmt(p / ALTURA_M ** 2) : '–'}</b><span>kg/m²</span></div></section>
    <section class="card ${r.c}"><p class="recado">${r.i || (r.c === 'alerta' ? '⚠️' : '📌')} ${r.t}</p><p class="suave">${r.s}</p></section>
    <section class="card"><h2>Novo registro</h2>
      <div class="grade dois"><label>Peso (kg)<input id="c-peso" type="text" inputmode="decimal" maxlength="6" autocomplete="off" placeholder="${p ? fmt(p) : 'ex.: 80,5'}"></label>
      <label>Cintura no umbigo (cm)<input id="c-cintura" type="text" inputmode="decimal" maxlength="6" autocomplete="off" placeholder="${c ? fmt(c) : 'ex.: 85'}"></label></div>
      <label style="margin:12px 0">Data<input id="c-data" type="date" value="${iso()}" max="${iso()}"></label>
      <button class="btn forte" data-a="salvar-corpo">Salvar registro</button></section>
    ${D.corpo.length ? cartaoMedida('peso') + cartaoMedida('cintura') + `
    <section class="card"><h2>Variação por mês</h2><table><thead><tr><th>Mês</th><th>Peso</th><th>Cintura</th></tr></thead><tbody>
      ${porMes().map((l) => `<tr><td>${MESES[+l.m.slice(5) - 1]}/${l.m.slice(0, 4)}</td><td>${l.peso ? fmt(l.peso) + ' kg' : '–'}${delta(l.dpeso, 'kg')}</td><td>${l.cintura ? fmt(l.cintura) + ' cm' : '–'}${delta(l.dcintura, 'cm')}</td></tr>`).join('')}</tbody></table></section>
    <section class="card"><details><summary>Todos os registros<span>${D.corpo.length}</span></summary><table><thead><tr><th>Data</th><th>Peso</th><th>Cintura</th><th></th></tr></thead><tbody>
      ${[...D.corpo].reverse().map((x) => `<tr><td>${dataBR(x.data)}</td><td>${x.peso === null ? '–' : fmt(x.peso)}</td><td>${x.cintura === null ? '–' : fmt(x.cintura)}</td><td><button class="x" data-a="apagar-corpo" data-v="${x.data}" aria-label="Apagar registro de ${dataBR(x.data)}">✕</button></td></tr>`).join('')}</tbody></table></details></section>` : ''}`;
}

function salvarCorpo() {
  const tp = $('#c-peso').value.trim(), tc = $('#c-cintura').value.trim(), data = $('#c-data').value;
  const peso = num(tp), cintura = num(tc);
  if (!tp && !tc) return avisar('Preencha o peso, a cintura ou os dois.');
  if (tp && (peso === null || peso < 30 || peso > 300)) return avisar('Confira o peso: use kg, entre 30 e 300.');
  if (tc && (cintura === null || cintura < 40 || cintura > 200)) return avisar('Confira a cintura: use cm, entre 40 e 200.');
  if (!dataValida(data) || data > iso()) return avisar('Escolha uma data de hoje ou anterior.');
  let r = D.corpo.find((c) => c.data === data);
  if (!r) D.corpo.push(r = { data, peso: null, cintura: null });
  if (tp) r.peso = peso;
  if (tc) r.cintura = cintura;
  D.corpo.sort((a, b) => a.data.localeCompare(b.data));
  if (!salvar()) return;
  desenhar(true);
  avisar('Registro salvo!', recado().c === 'bom' ? 'bom' : '');
}

/* ============================================================
   8. TELA 4: AJUSTES E BACKUP
   ============================================================ */
function telaAjustes() {
  return `<header class="topo"><h1>Ajustes</h1></header>${cartaoConta()}${cartaoUnidades()}
    <section class="card"><h2>💾 Backup</h2>
      <p class="suave" style="margin:6px 0 14px">${syncLigado() && lerConta() ? 'Com a conta conectada, seus dados já ficam na nuvem. O backup é uma segurança extra.' : 'Seus dados ficam só neste celular. Se você limpar os dados do navegador ou trocar de aparelho, eles somem. Exporte uma vez por semana e guarde no Google Drive.'}</p>
      <p style="margin-bottom:12px">Último backup: ${D.ultimoBackup ? dataBR(D.ultimoBackup) : 'nunca'}</p>
      <button class="btn forte" data-a="exportar">Exportar dados</button>
      <button class="btn" data-a="importar">Importar backup</button>
      <input id="arquivo" type="file" accept=".json,application/json" hidden></section>
    ${cartaoProva()}<section class="card"><h2>⏱️ Descanso padrão</h2><div class="descanso" style="margin:12px 0 0"><span>Começa a cada série marcada</span>
      <button data-a="descanso" data-v="-15" aria-label="Diminuir descanso">−</button><b>${D.descanso} s</b>
      <button data-a="descanso" data-v="15" aria-label="Aumentar descanso">+</button></div></section>
    <section class="card"><h2>📲 Instalar no celular</h2>${instalado() ? '<p class="suave">O app já está instalado neste aparelho.</p>'
    : pedidoInstalar ? '<button class="btn forte" data-a="instalar" style="margin-top:12px">Instalar app</button>'
      : TEXTO_INSTALAR}</section>
    <p class="suave" style="text-align:center">Versão ${self.VERSAO}</p><button class="btn centro" data-a="procurar-versao">🔄 Procurar atualização</button>`;
}

// O Chrome avisa quando o app pode ser instalado; guardamos o pedido para o botão
let pedidoInstalar = null;
const instalado = () => matchMedia('(display-mode: standalone)').matches;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalar = e; if (aba === 'ajustes') desenhar(); });
addEventListener('appinstalled', () => { pedidoInstalar = null; avisar('App instalado!', 'bom'); if (aba === 'ajustes') desenhar(); });

function exportar() {
  D.ultimoBackup = iso();
  salvar();
  guardarArquivo(`meu-treino-${iso()}.json`, JSON.stringify(D, null, 2));
  desenhar();
  avisar('Backup baixado. Guarde no Google Drive!', 'bom');
}

async function importar(arquivo) {
  let novo;
  try {
    novo = conferir(JSON.parse(await arquivo.text()));
  } catch (e) {
    return avisar('Este arquivo não é um backup válido. Nada foi alterado.');
  }
  if (!(await perguntar('Substituir seus dados?', `O backup tem ${novo.historico.length} treinos/corridas e ${novo.corpo.length} registros do corpo.\nTudo que está no app agora será trocado por ele${syncLigado() && lerConta() ? ', também nos seus outros celulares' : ''}.`, 'Importar'))) return;
  const antes = D;
  D = novo;
  if (!salvar()) { D = antes; return; }
  desenhar(true);
  avisar('Backup importado!', 'bom');
  festaMedalhas();
}

/* ============================================================
   9. TIMER DE DESCANSO
   ============================================================ */
let timer = null, som = null, trava = null;

function iniciarTimer() {
  timer = { fim: Date.now() + D.descanso * 1000, total: D.descanso };
  // o navegador só libera som depois de um toque, por isso preparamos aqui
  try { som ||= new AudioContext(); som.resume(); } catch (e) { /* sem som */ }
  guardarTimer();
  manterTela();
  tique();
}
function guardarTimer() { try { localStorage.setItem(CHAVE_TIMER, JSON.stringify(timer)); } catch (e) { /* tudo bem */ } }

function pararTimer() {
  timer = null;
  localStorage.removeItem(CHAVE_TIMER);
  trava?.release().catch(() => {});
  trava = null;
  $('#timer').hidden = true;
}

// Deixa a tela acesa durante o descanso, para o aviso tocar
async function manterTela() {
  if (trava || !navigator.wakeLock) return;
  try {
    const t = await navigator.wakeLock.request('screen');
    if (!timer) return t.release();
    trava = t;
    t.addEventListener('release', () => { if (trava === t) trava = null; });
  } catch (e) { /* bateria fraca ou sem suporte */ }
}

function tique() {
  if (!timer) return;
  const resta = Math.ceil((timer.fim - Date.now()) / 1000);
  if (resta < -8) return pararTimer();
  const cx = $('#timer');
  cx.hidden = false;
  cx.classList.toggle('fim', resta <= 0);
  $('#timer-num').textContent = resta > 0 ? relogio(resta) : 'Bora!';
  $('#timer-barra').style.transform = `scaleX(${limita(resta / timer.total, 0, 1)})`;
  if (resta <= 0 && !timer.tocou) {
    timer.tocou = true;
    guardarTimer();
    navigator.vibrate?.([400, 150, 400, 150, 400]);
    if (som?.state === 'running') for (let i = 0; i < 3; i++) {
      const o = som.createOscillator(), g = som.createGain(), t = som.currentTime + i * 0.35;
      o.frequency.value = 880; g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g).connect(som.destination); o.start(t); o.stop(t + 0.3);
    }
  }
}
setInterval(tique, 250);

/* ============================================================
   10. AVISOS, DIÁLOGOS E DESENHO DA TELA
   ============================================================ */
let relogioAviso;
function avisar(txt, tipo = '') {
  const a = $('#aviso');
  a.textContent = txt;
  a.className = 'ver ' + tipo; // '' | bom | gelo
  clearTimeout(relogioAviso);
  relogioAviso = setTimeout(() => a.classList.remove('ver'), 2800);
}

// Abre uma janela e devolve o valor do botão tocado (ou '' se cancelar)
function abrirDialogo(html) {
  const d = $('#dialogo');
  d.innerHTML = html;
  d.showModal();
  d.scrollTop = 0;
  return new Promise((ok) => {
    const responder = (v) => { if (d.open) d.close(); ok(v); };
    d.onclick = (e) => {
      const b = e.target.closest('button[data-r]');
      if (b) responder(b.dataset.r);
      else if (e.target === d) responder('');
    };
    d.oncancel = () => ok(''); // botão "voltar" do Android
  });
}
const perguntar = async (titulo, texto, sim) => (await abrirDialogo(`<h2>${esc(titulo)}</h2><p>${esc(texto)}</p>
  <button class="btn forte centro" data-r="sim">${esc(sim)}</button><button class="btn centro" data-r="">Cancelar</button>`)) === 'sim';

async function trocar() {
  const op = (v, nome, det = '') => `<button class="btn" data-r="${v}">${esc(nome)}<small>${esc(det)}</small></button>`;
  const hoje = iso(), dias = [0, 1, 2, 3, 4, 5, 6].map((i) => somaDias(segundaDe(hoje), i)).filter((d) => agenda(d).length);
  const r = await abrirDialogo(`<h2>Qual treino você vai fazer?</h2>
    ${op('hoje', 'O de hoje', nomesData(hoje))}
    <p class="sep">O treino de outro dia</p>${dias.map((d) => op('dia' + d, DIAS[diaSemana(d)], nomesData(d))).join('')}
    <p class="sep">Só um treino</p>${[...Object.keys(D.treinos), ...Object.keys(D.corridas)].map((id) => op(id, nomeDe(id))).join('')}
    <button class="btn centro" data-r="" style="margin-top:20px">Cancelar</button>`);
  if (!r) return;
  if (r === 'hoje') escolha = null;
  else escolha = { data: hoje, ids: r.startsWith('dia') ? agenda(r.slice(3)).map((x) => x.id) : [r] };
  desenhar(true);
}
const ABA_MAE = { historico: 'treino', recordes: 'evolucao', medalhas: 'evolucao', resumos: 'evolucao' }; // telas sem botão próprio
const TELAS = { treino: telaTreino, historico: telaHistorico, evolucao: telaEvolucao, recordes: telaRecordes, medalhas: telaMedalhas, resumos: telaResumos, editar: telaEditar, corpo: telaCorpo, ajustes: telaAjustes };
function desenhar(proTopo) {
  const y = scrollY;
  diaMostrado = iso();
  $('#app').innerHTML = TELAS[aba]();
  document.querySelectorAll('#nav button').forEach((b) => {
    if (b.dataset.v === (ABA_MAE[aba] || aba)) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  scrollTo(0, proTopo ? 0 : y);
  publicarComum(); // deixa o treino do dia e o peso para o Dario Fit
}

/* ============================================================
   11. O QUE CADA BOTÃO FAZ (data-a="...")
   ============================================================ */
const ACOES = {
  modo: (d) => { D.modo = d.v; salvar(); desenhar(); avisar(d.v === 'br' ? 'Modo Brasil: kg, km/h e km' : 'Modo EUA: lbs, mph e milhas', 'bom'); },
  aba: (d) => { aba = d.v; desenhar(true); },
  trocar,
  check: (d) => marcarSerie(d.t, d.e, +d.i),
  reps: (d) => {
    mexer(d.t, d.e, (s, e) => { const x = s[d.i]; x.reps = x.reps === null ? e.min : limita(x.reps + +d.v, 0, 999); });
    desenhar();
  },
  finalizar: (d) => finalizar(d.t),
  descartar: async (d) => {
    if (!(await perguntar('Descartar treino?', 'As séries marcadas naquele dia serão apagadas.', 'Descartar'))) return;
    delete D.rascunhos[d.t]; salvar(); desenhar();
  },
  reabrir: (d) => {
    const i = D.historico.findIndex((h) => h.id === d.v), h = D.historico[i];
    D.historico.splice(i, 1);
    D.rascunhos[h.ref] = rascunhoDoHistorico(h);
    salvar(); desenhar(); avisar('Corrija e finalize de novo.');
  },
  corrida: (d) => registrarCorrida(d.v),
  passo: passoCorrida,
  esforco: (d) => {
    const r = rascunho(d.t), v = +d.v;
    if (r.esforco[d.e] === v) delete r.esforco[d.e]; else r.esforco[d.e] = v;
    salvar(); desenhar();
  },
  nota: (d) => {
    notasAbertas.add(d.e); desenhar();
    document.querySelector(`input[data-c=nota][data-e="${CSS.escape(d.e)}"]`).focus();
  },
  ocupada: (d) => maquinaOcupada(d.t, d.e),
  metrica: (d) => { metrica = d.v; desenhar(); },
  evaba: (d) => { abaEv = d.v; desenhar(true); },
  descanso: (d) => { D.descanso = limita(D.descanso + +d.v, 15, 600); salvar(); desenhar(); },
  'timer-mais': (d) => {
    if (!timer) return;
    timer.fim = Math.max(Date.now(), timer.fim) + d.v * 1000;
    timer.total = Math.max(timer.total, (timer.fim - Date.now()) / 1000);
    timer.tocou = false;
    guardarTimer(); tique();
  },
  'timer-pular': pararTimer,
  'apagar-hist': async (d) => {
    if (!(await perguntar('Apagar do histórico?', 'Não dá para desfazer.', 'Apagar'))) return;
    D.historico = D.historico.filter((h) => h.id !== d.v); salvar(); desenhar();
  },
  editar: (d) => { editando = d.v; desenhar(true); },
  mover: (d) => mover(d.e, +d.v),
  remover: (d) => remover(d.e),
  adicionar: () => {
    const e = ex(novoId(), 'Novo exercício', 3, 8, 12);
    D.treinos[editando].itens.push(e); salvar(); desenhar();
    const campo = document.querySelector(`input[data-e="${e.id}"]`);
    campo.focus(); campo.select();
  },
  'salvar-corpo': salvarCorpo,
  'apagar-corpo': async (d) => {
    if (!(await perguntar('Apagar registro?', `Registro de ${dataBR(d.v)}. Não dá para desfazer.`, 'Apagar'))) return;
    D.corpo = D.corpo.filter((c) => c.data !== d.v); salvar(); desenhar();
  },
  congelar,
  prova: modoProva,
  compartilhar: () => compartilhar(),
  'compartilhar-semana': () => { const s = $('#resumo').dataset.semana; $('#resumo').close(); compartilhar('semana', s); },
  'enviar-imagem': enviarImagem,
  'baixar-imagem': baixarImagem,
  'abrir-resumo': (d) => abrirResumo(d.v),
  'fechar-resumo': () => $('#resumo').close(),
  'proxima-tela': proximaTela,
  instalar: async () => {
    const p = pedidoInstalar;
    pedidoInstalar = null;
    await p?.prompt();
    desenhar();
  },
  'backup-depois': () => { D.lembrarDepois = somaDias(iso(), 3); salvar(); desenhar(); },
  'procurar-versao': procurarVersao,
  'trocar-versao': () => registro?.waiting?.postMessage('trocar'),
  'sync-agora': () => sincronizar(),
  'sair-conta': sairConta,
  exportar,
  importar: () => $('#arquivo').click(),
};

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]');
  if (b) ACOES[b.dataset.a](b.dataset);
});

// Tocar num campo numérico seleciona tudo: é só digitar por cima
document.addEventListener('focusin', (ev) => { if (ev.target.matches('input[inputmode]')) ev.target.select(); });

// Carga e reps são salvas enquanto você digita
document.addEventListener('input', (ev) => {
  const c = ev.target, d = c.dataset;
  if (d.c === 'fcorrida') return atualizarFormCorrida();
  if (d.c === 'nota') { // nota do exercício, ou do treino quando não tem data-e
    const r = rascunho(d.t);
    if (!d.e) r.nota = c.value;
    else if (c.value.trim()) r.notas[d.e] = c.value;
    else delete r.notas[d.e];
    return salvar();
  }
  if (d.c !== 'lbs' && d.c !== 'reps') return;
  let v = num(c.value);
  if (c.value.trim() && v === null) return;
  if (d.c === 'reps' && v !== null) v = Math.round(v);
  if (d.c === 'lbs' && v !== null) v = baseCarga(v);
  if (d.c === 'lbs') c.nextElementSibling?.remove(); // o valor exato antigo não vale mais
  mexer(d.t, d.e, (s) => {
    const velho = s[d.i][d.c];
    s[d.i][d.c] = v;
    // mudou a carga? as séries seguintes que tinham a mesma carga acompanham
    if (d.c === 'lbs') for (let j = +d.i + 1; j < s.length; j++) {
      if (s[j].ok || s[j].lbs !== velho) continue;
      s[j].lbs = v;
      const campo = document.querySelector(`input[data-c=lbs][data-e="${CSS.escape(d.e)}"][data-i="${j}"]`);
      if (campo) { campo.value = c.value; campo.nextElementSibling?.remove(); }
    }
  });
});

document.addEventListener('change', (ev) => {
  const c = ev.target, d = c.dataset;
  if (c.id === 'arquivo') { const f = c.files[0]; c.value = ''; if (f) importar(f); return; }
  if (d.c === 'lbs' || d.c === 'reps') {
    if (c.value.trim() && num(c.value) === null) { avisar('Use só números.'); desenhar(); }
    return;
  }
  if (d.c === 'corrida') {
    const r = D.corridas[d.v];
    let v = num(c.value);
    if (v !== null && c.value !== textoCampo(d.k, r[d.k])) {
      if (d.k.endsWith('Vel')) v = baseVel(v);
      r[d.k] = limita(d.k === 'voltas' ? Math.round(v) : v, ...LIMITES_CORRIDA[d.k]);
    }
    c.value = textoCampo(d.k, r[d.k]);
    $(`#conta-${d.v}`).textContent = contaPlano(d.v);
    return salvar();
  }
  const e = d.e && D.treinos[editando]?.itens.find((x) => x.id === d.e);
  if (!e) return;
  if (d.c === 'exnum') {
    const v = num(c.value);
    if (v !== null) e[d.k] = limita(Math.round(v), 1, d.k === 'series' ? 10 : 100);
    if (e.min > e.max) e[d.k === 'min' ? 'max' : 'min'] = e[d.k];
    for (const k of ['series', 'min', 'max']) document.querySelector(`input[data-e="${CSS.escape(e.id)}"][data-k=${k}]`).value = e[k];
    salvar();
  } else if (d.c === 'extexto') {
    e[d.k] = c.value.trim() || (d.k === 'nome' ? e.nome : '');
    c.value = e[d.k];
    salvar();
  } else if (d.c === 'exbi') {
    e.bi = c.checked; salvar(); desenhar();
  }
});

document.addEventListener('pointermove', lerGrafico);
document.addEventListener('pointerdown', lerGrafico);

// Voltou para o app: confere se virou o dia e se o timer ainda está valendo
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (diaMostrado !== iso()) { desenhar(true); if (!$('#dialogo').open) resumoAutomatico(); }
  if (timer) { manterTela(); tique(); }
  registro?.update().catch(() => {}); // voltou para o app: vê se saiu versão nova
});

/* ============================================================
   12. LIGAR TUDO
   ============================================================ */
try { timer = JSON.parse(localStorage.getItem(CHAVE_TIMER)); } catch (e) { timer = null; }
desenhar(true);
tique();
festaMedalhas().then(resumoAutomatico);
navigator.storage?.persist?.().catch(() => {}); // pede ao Android para não apagar os dados sozinho

/* ---------- Versão nova do app (seus dados não são tocados) ---------- */
let registro = null;
function mostrarVersaoNova() { $('#nova').hidden = false; }
// Avisa quando a versão nova terminar de baixar
function acompanhar(w) {
  w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) mostrarVersaoNova(); });
}
async function procurarVersao() {
  if (!registro) return avisar('Abra o app pelo endereço dele para atualizar.');
  avisar('Procurando...');
  try { await registro.update(); } catch (e) { return avisar('Sem internet agora. Tente de novo depois.'); }
  if (registro.waiting) return mostrarVersaoNova();
  avisar(registro.installing ? 'Baixando a versão nova...' : `Você já está na mais nova (${self.VERSAO}).`, 'bom');
}
if ('serviceWorker' in navigator) {
  const tinha = !!navigator.serviceWorker.controller;
  let recarregando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinha || recarregando) return; // primeira instalação: nada a trocar
    recarregando = true;
    const d = document.querySelector('dialog[open]'); // não interrompe uma janela aberta
    if (d) d.addEventListener('close', () => location.reload(), { once: true });
    else location.reload();
  });
  // updateViaCache none: sempre confere a versão direto no site
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    registro = r;
    if (r.waiting) r.waiting.postMessage('trocar'); // já estava baixada: troca logo ao abrir
    acompanhar(r.installing);
    r.addEventListener('updatefound', () => acompanhar(r.installing));
  }).catch(() => {});
}
