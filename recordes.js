'use strict';

/* ============================================================
   RECORDES PESSOAIS (PR)
   Recorde = maior carga, ou mais reps com a mesma carga do recorde.
   A primeira vez de um exercício é o ponto de partida, não conta.
   Tudo é calculado do histórico.
   ============================================================ */
// A série b é melhor que a série a?
function supera(a, b) {
  const d = comparaCarga(a.lbs || 0, b.lbs || 0);
  return d > 0 || (d === 0 && (b.reps || 0) > (a.reps || 0));
}
const melhorSerie = (series) => series.reduce((a, b) => (supera(a, b) ? b : a));

// Nome atual de cada exercício (se você renomear, o histórico acompanha)
function nomesAtuais() {
  const r = {};
  for (const t of Object.values(D.treinos)) for (const e of t.itens) r[e.id] = e.nome;
  return r;
}

// Map: exercício -> { nome, atual, lista: [{ lbs, reps, data, hid }] }
function recordes() {
  const nomes = nomesAtuais(), r = new Map();
  const feitos = D.historico.filter((h) => h.tipo === 'treino').sort((a, b) => a.data.localeCompare(b.data));
  for (const h of feitos) for (const e of h.exs) {
    if (!e.series.length) continue;
    const nome = nomes[e.id] || e.nome, k = simples(nome), m = melhorSerie(e.series);
    const novo = { lbs: m.lbs || 0, reps: m.reps || 0, data: h.data, hid: h.id };
    const x = r.get(k);
    if (!x) r.set(k, { nome, atual: novo, lista: [novo] });
    else if (supera(x.atual, novo)) { x.atual = novo; x.lista.push(novo); }
  }
  return r;
}
const totalRecordes = (r = recordes()) => [...r.values()].reduce((n, x) => n + x.lista.length - 1, 0);

// Recordes batidos entre duas datas, do mais novo para o mais antigo
function recordesEntre(ini, fim) {
  return [...recordes().values()].flatMap((x) => x.lista.slice(1).map((p) => ({ nome: x.nome, ...p })))
    .filter((p) => p.data >= ini && p.data <= fim).sort((a, b) => b.data.localeCompare(a.data));
}
const recordesDoTreino = (h) => recordesEntre(h.data, h.data).filter((p) => p.hid === h.id);

const txtMarca = (p) => `${p.lbs ? `${txtCarga(p.lbs)} × ` : ''}${p.reps}${p.lbs ? '' : ' reps'}`;

// Recorde que valia antes do treino de hoje
const recordeAtual = (e) => recordes().get(simples(e.nome))?.atual;
const temRecorde = (e, series) => { const r = recordeAtual(e), ok = series.filter((x) => x.ok); return !!r && ok.length > 0 && supera(r, melhorSerie(ok)); };

// Esta série acabou de bater o recorde? (não repete para séries iguais)
function bateuAgora(e, series, i) {
  const r = recordeAtual(e);
  return !!r && supera(r, series[i]) && series.every((x, j) => j === i || !x.ok || supera(x, series[i]));
}

function telaRecordes() {
  const lista = [...recordes().values()].sort((a, b) => b.atual.data.localeCompare(a.atual.data) || a.nome.localeCompare(b.nome)), total = totalRecordes();
  return `<header class="topo"><h1>🏆 Recordes</h1><p class="suave">${total} ${total === 1 ? 'recorde batido' : 'recordes batidos'} até agora</p></header>
    <button class="btn" data-a="aba" data-v="evolucao" style="margin-bottom:14px">Voltar</button>
    ${lista.map((x, i) => {
    const n = x.lista.length - 1, peso = x.atual.lbs > 0;
    const pts = [];
    for (const p of x.lista) { // dois recordes no mesmo dia: fica o último
      if (pts.at(-1)?.data === p.data) pts.pop();
      pts.push({ data: p.data, base: p.lbs, v: peso ? r1(telaCarga(p.lbs)) : p.reps });
    }
    return `<section class="card"><details><summary><span class="ico">${icone(x.nome)}</span><strong>${esc(x.nome)}<small>${n ? '🏆 ' : ''}${dataBR(x.atual.data)}</small></strong><em><b>${txtMarca(x.atual)}</b></em></summary>
      ${pts.length > 1 ? graficoLinha('pr' + i, 'Evolução do recorde', pts, peso ? uCarga() : 'reps', { sobeDesce: true, compara: (a, b) => (peso ? comparaCarga(a.base, b.base) : b.v - a.v) }) : ''}
      ${[...x.lista].reverse().map((p, j) => `<div class="linha-res">${j === n ? 'Primeira vez' : `🏆 ${dataBR(p.data)}`}<span>${txtMarca(p)}</span></div>`).join('')}</details></section>`;
  }).join('') || '<section class="card"><p>Finalize seu primeiro treino para criar suas marcas. Depois é só bater!</p></section>'}`;
}
