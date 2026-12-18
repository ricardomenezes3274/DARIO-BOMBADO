'use strict';

/* ============================================================
   CONQUISTAS E MEDALHAS
   O progresso é calculado do histórico. A data em que cada uma
   foi conquistada fica salva em D.medalhas e não se perde.
   ============================================================ */
const MEDALHAS = [
  { id: 'dias7', ico: '🥉', nome: '7 dias seguidos', meta: 7, un: 'dias', v: (s) => s.dias, cor: '#b4602a' },
  { id: 'dias30', ico: '🥈', nome: '30 dias seguidos', meta: 30, un: 'dias', v: (s) => s.dias, cor: '#6b7a99' },
  { id: 'dias100', ico: '🥇', nome: '100 dias seguidos', meta: 100, un: 'dias', v: (s) => s.dias, cor: '#b07a00' },
  { id: 'semana1', ico: '💙', nome: 'Primeira semana perfeita', meta: 1, un: 'semana', v: (s) => s.semanas, cor: '#1877d8' },
  { id: 'semana4', ico: '💙💙', nome: '4 semanas perfeitas seguidas', meta: 4, un: 'semanas', v: (s) => s.semanas, cor: '#1257b0' },
  { id: 'prova', ico: '🎓', nome: 'Sobrevivente', det: 'Uma semana inteira no modo prova sem quebrar a streak', meta: 1, un: 'semana', v: (s) => s.provas, cor: '#6a3fd4' },
  { id: 'km100', ico: '🏃', nome: '100 km corridos', meta: 100, un: 'km', v: (s) => s.km, cor: '#d9540f' },
  { id: 'km500', ico: '🏃', nome: '500 km corridos', meta: 500, un: 'km', v: (s) => s.km, cor: '#b8321f' },
  { id: 'pr10', ico: '🏆', nome: '10 recordes pessoais', meta: 10, un: 'recordes', v: (s) => s.prs, cor: '#8f6a00' },
  { id: 'pr50', ico: '🏆', nome: '50 recordes pessoais', meta: 50, un: 'recordes', v: (s) => s.prs, cor: '#a3470a' },
  { id: 'treino1', ico: '💪', nome: 'Primeiro treino', meta: 1, un: 'treino', v: (s) => s.treinos, cor: '#0b8796' },
  { id: 'treino50', ico: '💪', nome: '50 treinos', meta: 50, un: 'treinos', v: (s) => s.treinos, cor: '#0f7d4c' },
  { id: 'treino100', ico: '💪', nome: '100 treinos', meta: 100, un: 'treinos', v: (s) => s.treinos, cor: '#c02d72' },
];

// Semanas em modo prova cumpridas até o fim, sem nenhum dia perdido
function provasCumpridas() {
  const b = base();
  return D.provas.filter((seg) => {
    const dias = [0, 1, 2, 3, 4, 5, 6].map((i) => estadoDia(somaDias(seg, i), b)).filter((e) => e !== 'descanso');
    return dias.includes('feito') && dias.every((e) => e === 'feito' || e === 'congelado');
  }).length;
}

function numerosMedalhas() {
  const s = sequencias();
  return {
    dias: s.recDia, semanas: s.recSem, provas: provasCumpridas(), prs: totalRecordes(),
    km: distTotal(corridasFeitas()) * KM_POR_MI, treinos: D.historico.filter((h) => h.tipo === 'treino').length,
  };
}

// Marca as que acabaram de ser conquistadas e devolve a lista delas
function novasMedalhas() {
  const n = numerosMedalhas(), novas = MEDALHAS.filter((m) => !D.medalhas[m.id] && m.v(n) >= m.meta);
  for (const m of novas) D.medalhas[m.id] = iso();
  if (novas.length) salvar();
  return novas;
}

const discoMedalha = (m, ganha) => `<div class="medalha ${ganha ? 'ganha' : ''}" style="--cor:${m.cor}"><span aria-hidden="true">${m.ico}</span></div>`;

async function festaMedalhas() {
  const novas = novasMedalhas();
  if (!novas.length) return;
  desenhar();
  const p = abrirDialogo(`<div class="festa"><h2>${novas.length === 1 ? 'Medalha desbloqueada!' : `${novas.length} medalhas desbloqueadas!`}</h2>
    <div class="medalhas-novas">${novas.map((m, i) => `<div style="animation-delay:${i * 0.15}s">${discoMedalha(m, true)}<b>${m.nome}</b></div>`).join('')}</div>
    <button class="btn forte centro" data-r="ok">Boa!</button></div>`);
  navigator.vibrate?.([80, 60, 80, 60, 200]);
  confete(innerWidth / 2, innerHeight / 2, 70, 260, $('#dialogo'));
  await p;
}

function telaMedalhas() {
  const n = numerosMedalhas(), ganhas = MEDALHAS.filter((m) => D.medalhas[m.id]).length;
  return `<header class="topo"><h1>🏅 Medalhas</h1><p class="suave">${ganhas} de ${MEDALHAS.length} conquistadas</p></header>
    <button class="btn" data-a="aba" data-v="evolucao" style="margin-bottom:14px">Voltar</button>
    <div class="estante">${MEDALHAS.map((m) => {
    const g = D.medalhas[m.id], v = Math.min(m.v(n), m.meta);
    return `<section class="card ${g ? '' : 'presa'}">${discoMedalha(m, g)}<b>${m.nome}</b>${m.det ? `<small>${m.det}</small>` : ''}
      ${g ? `<small class="quando">${dataBR(g)}</small>` : `<div class="barra"><i style="width:${(v / m.meta) * 100}%"></i></div><small>${fmt(Math.floor(v * 10) / 10)}/${m.meta} ${m.un}</small>`}</section>`;
  }).join('')}</div>`;
}
