'use strict';

/* ============================================================
   GRÁFICOS E TELA DE EVOLUÇÃO
   Desenhados em SVG pelo próprio app, para funcionarem sem internet.
   ============================================================ */
const G = { L: 340, A: 180, e: 40, d: 14, t: 14, b: 26 }; // largura, altura e margens
const GRAFS = {}; // pontos de cada gráfico na tela, para ler com o dedo

const COR = { bom: '#22d07a', ruim: '#ff5a67', igual: '#9aa0c3', peso: '#338ced', cintura: '#e76624' };

/* pts: [{ data, v }] em ordem de data
   faixa: true desenha a faixa ideal de ganho (0,5 a 1 kg por mês)
   sobeDesce: true pinta cada trecho de verde (subiu) ou vermelho (caiu) */
function graficoLinha(chave, nome, pts, un, { cor = COR.igual, faixa = false, sobeDesce = false, compara = (a, b) => b.v - a.v } = {}) {
  pts = pts.map((p) => ({ ...p }));
  const x0 = diaNum(pts[0].data), x1 = diaNum(pts.at(-1).data), meses = (x1 - x0) / 30.44, v0 = pts[0].v;
  const vs = pts.map((p) => p.v);
  if (faixa) vs.push(v0 + meses);
  const min = Math.min(...vs), max = Math.max(...vs);
  const passo = [0.5, 1, 2, 5, 10, 20, 50, 100, 200].find((p) => Math.ceil(max / p) - Math.floor(min / p) <= 4) || 500;
  let y0 = Math.floor(min / passo) * passo, y1 = Math.ceil(max / passo) * passo;
  if (y0 === y1) { y0 = Math.max(0, y0 - passo); y1 += passo; }
  const X = (n) => G.e + ((n - x0) / (x1 - x0)) * (G.L - G.e - G.d);
  const Y = (v) => G.t + (1 - (v - y0) / (y1 - y0)) * (G.A - G.t - G.b);
  pts.forEach((p) => { p.x = X(diaNum(p.data)); p.y = Y(p.v); });
  GRAFS[chave] = { pts, un };

  const u = pts.at(-1), fim = G.L - G.d;
  const xy = (p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  const corDe = (a, b) => { const d = compara(a, b); return d > 0 ? COR.bom : d < 0 ? COR.ruim : COR.igual; };
  let grade = '';
  for (let v = y0; v <= y1 + 1e-6; v += passo) grade += `<line class="grade-l" x1="${G.e}" x2="${fim}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${G.e - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  const linha = sobeDesce
    ? pts.slice(1).map((p, i) => `<polyline points="${xy(pts[i])} ${xy(p)}" stroke="${corDe(pts[i], p)}"/>`).join('')
    : `<polyline points="${pts.map(xy).join(' ')}" stroke="${cor}"/>`;
  const corFim = sobeDesce ? corDe(pts.at(-2), u) : cor;

  return `<div class="graf-cab"><span class="suave">${nome}</span><span class="suave" id="leitura-${chave}">${leitura(u, un)}</span></div>
    <svg class="graf" viewBox="0 0 ${G.L} ${G.A}" data-graf="${chave}" role="img" aria-label="${nome}: de ${fmt(v0)} para ${fmt(u.v)} ${un}, entre ${dataBR(pts[0].data)} e ${dataBR(u.data)}.">
      ${faixa ? `<polygon class="faixa-ideal" points="${G.e},${Y(v0)} ${fim},${Y(v0 + meses)} ${fim},${Y(v0 + meses / 2)}"/>` : ''}${grade}
      <text x="${G.e}" y="${G.A - 6}">${dataCurta(pts[0].data)}</text><text x="${fim}" y="${G.A - 6}" text-anchor="end">${dataCurta(u.data)}</text>
      <line class="mira" y1="${G.t}" y2="${G.A - G.b}" x1="${u.x}" x2="${u.x}" visibility="hidden"/>
      <g fill="none" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${linha}</g>
      <circle class="ponto" cx="${u.x}" cy="${u.y}" r="5.5" fill="${corFim}"/></svg>
    ${faixa ? '<p class="legenda"><i class="l-faixa"></i>Faixa ideal: ganhar de 0,5 a 1 kg por mês</p>' : ''}
    ${sobeDesce ? `<p class="legenda"><i style="background:${COR.bom}"></i>subiu<i style="background:${COR.ruim}"></i>caiu<i style="background:${COR.igual}"></i>igual</p>` : ''}`;
}
const leitura = (p, un) => `${dataBR(p.data)}: <b>${fmt(p.v)} ${un}</b>`;

// Passar o dedo no gráfico mostra o valor daquele dia
function lerGrafico(ev) {
  const svg = ev.target.closest?.('.graf[data-graf]');
  if (!svg) return;
  const { pts, un } = GRAFS[svg.dataset.graf], caixa = svg.getBoundingClientRect();
  const x = ((ev.clientX - caixa.left) / caixa.width) * G.L;
  const p = pts.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  const mira = svg.querySelector('.mira'), ponto = svg.querySelector('.ponto');
  mira.setAttribute('x1', p.x); mira.setAttribute('x2', p.x); mira.setAttribute('visibility', 'visible');
  ponto.setAttribute('cx', p.x); ponto.setAttribute('cy', p.y);
  $(`#leitura-${svg.dataset.graf}`).innerHTML = leitura(p, un);
}

/* ---------- Peso e cintura (últimos 6 meses) ---------- */
function cartaoMedida(k) {
  const peso = k === 'peso', nome = peso ? 'Peso' : 'Cintura', un = peso ? 'kg' : 'cm';
  const todos = D.corpo.filter((c) => c[k] !== null).map((c) => ({ data: c.data, v: c[k] }));
  const pts = todos.length ? todos.filter((p) => diaNum(todos.at(-1).data) - diaNum(p.data) <= 183) : [];
  return `<section class="card"><h2>${peso ? '⚖️' : '📏'} ${nome}</h2>${pts.length < 2
    ? '<p class="suave">O gráfico aparece a partir de 2 registros na tela Corpo.</p>'
    : graficoLinha(k, pts.length < todos.length ? 'Últimos 6 meses' : 'Desde o começo', pts, un, { cor: COR[k], faixa: peso })}</section>`;
}

/* ---------- Consistência: últimas 8 semanas ---------- */
function cartaoConsistencia() {
  const esta = segundaDe(iso());
  const sem = Array.from({ length: 8 }, (_, i) => {
    const ini = somaDias(esta, (i - 7) * 7), fim = somaDias(ini, 6);
    return { ini, meta: metaSemana(ini), n: D.historico.filter((h) => h.data >= ini && h.data <= fim).length };
  });
  const teto = Math.max(...sem.map((s) => Math.max(s.n, s.meta))), base0 = G.A - G.b, alt = base0 - 24, larg = (G.L - 8) / 8;
  const Y = (n) => base0 - (n / teto) * alt;
  return `<section class="card"><h2>📅 Consistência</h2><p class="suave">Treinos e corridas por semana. Nesta, a meta é ${sem[7].meta}.</p>
    <svg class="graf" viewBox="0 0 ${G.L} ${G.A}" role="img" aria-label="Últimas 8 semanas: ${sem.map((s) => `${dataCurta(s.ini)}, ${s.n} de ${s.meta}`).join('; ')}.">
      <line class="grade-l" x1="4" x2="${G.L - 4}" y1="${base0}" y2="${base0}"/>
      ${sem.map((s, i) => {
    const x = 4 + i * larg + 7, w = larg - 14, y = Y(s.n), cx = x + w / 2, m = Y(s.meta);
    return `${s.n ? `<path d="M${x} ${base0}V${y + 5}q0-5 5-5h${w - 10}q5 0 5 5V${base0}z" fill="${s.n >= s.meta ? COR.bom : '#8b6cf5'}"/>` : ''}
        <line class="meta-l" x1="${x - 5}" x2="${x + w + 5}" y1="${m}" y2="${m}"/>
        <text class="num" x="${cx}" y="${Math.abs(y - 6 - m) < 14 && s.n < s.meta ? y + 16 : y - 6}" text-anchor="middle">${s.n}</text><text x="${cx}" y="${G.A - 8}" text-anchor="middle">${i === 7 ? 'agora' : dataBR(s.ini).slice(0, 5)}</text>`;
  }).join('')}</svg>
    <p class="legenda"><i style="background:${COR.bom}"></i>meta batida<i style="background:#8b6cf5"></i>abaixo<i class="l-meta"></i>meta</p></section>`;
}
/* ---------- Carga de cada exercício ---------- */
function evolucaoExercicios() {
  const nomeAtual = {}, grupos = new Map();
  for (const t of Object.values(D.treinos)) for (const e of t.itens) {
    nomeAtual[e.id] = e.nome;
    if (!grupos.has(simples(e.nome))) grupos.set(simples(e.nome), { nome: e.nome, dias: {} });
  }
  for (const h of D.historico) for (const e of h.exs) {
    const nome = nomeAtual[e.id] || e.nome, k = simples(nome);
    if (!grupos.has(k)) grupos.set(k, { nome, dias: {} });
    const d = (grupos.get(k).dias[h.data] ||= { lbs: 0, reps: 0 });
    for (const s of e.series) { d.lbs = Math.max(d.lbs, s.lbs ?? 0); d.reps = Math.max(d.reps, s.reps ?? 0); }
  }
  return [...grupos.values()].map((g) => {
    const datas = Object.keys(g.dias).sort(), comCarga = datas.some((d) => g.dias[d].lbs > 0);
    const k = comCarga ? 'lbs' : 'reps'; // sem carga (peso do corpo): acompanha as reps
    return { nome: g.nome, un: k, pts: datas.map((data) => ({ data, base: g.dias[data][k], v: k === 'lbs' ? r1(telaCarga(g.dias[data][k])) : g.dias[data][k] })).filter((p) => p.v > 0) };
  });
}

let abaEv = 'geral'; // geral | cargas | corridas | corpo
function telaEvolucao() {
  const exs = evolucaoExercicios(), com = exs.filter((e) => e.pts.length), sem = exs.filter((e) => !e.pts.length);
  const aberto = com.findIndex((e) => e.pts.length > 1);
  const s = sequencias(), treinos = D.historico.length;
  const topo = `<header class="topo"><h1>Evolução</h1></header><div class="abas quatro">${Object.entries({ geral: 'Geral', cargas: 'Cargas', corridas: 'Corridas', corpo: 'Corpo' }).map(([k, n]) => `<button data-a="evaba" data-v="${k}" aria-pressed="${k === abaEv}">${n}</button>`).join('')}</div>`;
  if (abaEv === 'corridas') return topo + evolucaoCorridas();
  if (abaEv === 'corpo') return topo + cartaoMedida('peso') + cartaoMedida('cintura');
  if (abaEv === 'geral') return topo + `
    <section class="tres"><div style="--cor:#7c4df0"><b>${treinos}</b><span>${treinos === 1 ? 'treino feito' : 'treinos feitos'}</span></div>
      <div style="--cor:#d9600a"><b>${s.recDia}</b><span>recorde de dias</span></div><div style="--cor:#1877d8"><b>${s.recSem}</b><span>recorde de semanas</span></div></section>
    <div class="atalhos"><button data-a="aba" data-v="recordes" style="--cor:#9a6a00"><span>🏆</span>Recordes</button><button data-a="aba" data-v="medalhas" style="--cor:#0f7d4c"><span>🏅</span>Medalhas</button><button data-a="aba" data-v="resumos" style="--cor:#b3246b"><span>🎬</span>Resumos</button></div>
    ${cartaoConsistencia()}`;
  return topo + `${com.map((e, i) => {
    const peso = e.un === 'lbs', a = e.pts[0], b = e.pts.at(-1), un = peso ? uCarga() : 'reps';
    const compara = (x, y) => (peso ? comparaCarga(x.base, y.base) : y.v - x.v), d = compara(a, b);
    return `<section class="card"><details ${i === aberto ? 'open' : ''}><summary><span class="ico">${icone(e.nome)}</span><strong>${esc(e.nome)}</strong>
        <em class="${d > 0 ? 'sobe-t' : d < 0 ? 'cai-t' : ''}"><b>${peso ? txtCarga(b.base) : `${b.v} reps`}</b>${e.pts.length > 1 ? `<small>${d > 0 ? '▲ ' : d < 0 ? '▼ ' : ''}${d ? comSinal(r1(b.v - a.v)) : 'igual'}</small>` : ''}</em></summary>
        ${e.pts.length > 1 ? graficoLinha('ex' + i, e.un === 'lbs' ? 'Maior carga do dia' : 'Mais reps do dia', e.pts, un, { sobeDesce: true, compara }) : '<p class="suave">O gráfico aparece no segundo treino deste exercício.</p>'}</details></section>`;
  }).join('')}
    ${sem.length ? `<p class="suave" style="margin:0 4px 20px">${com.length ? 'Ainda sem registro' : 'Finalize um treino e a evolução aparece aqui. Exercícios'}: ${sem.map((e) => esc(e.nome)).join(', ')}.</p>` : ''}`;
}
