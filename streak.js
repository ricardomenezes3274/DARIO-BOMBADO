'use strict';

/* ============================================================
   STREAKS: dias seguidos, semanas perfeitas e congelamento
   Nada disso é salvo: é sempre calculado a partir do histórico.
   ============================================================ */
const CONGELAMENTOS_POR_MES = 1;

const somaDias = (s, n) => { const d = meioDia(s); d.setDate(d.getDate() + n); return iso(d); };
const diaSemana = (s) => meioDia(s).getDay();
const segundaDe = (s) => somaDias(s, -((diaSemana(s) + 6) % 7));

// O que está programado para uma data: semana normal ou modo prova
const ehProva = (data) => D.provas.includes(segundaDe(data));
const agenda = (data) => (ehProva(data) ? SEMANA_PROVA : SEMANA)[diaSemana(data)] || [];
const metaSemana = (seg) => [0, 1, 2, 3, 4, 5, 6].reduce((n, i) => n + agenda(somaDias(seg, i)).length, 0);
const nomesData = (data) => agenda(data).map((x) => nomeDe(x.id)).join(' + ') || 'Descanso';
const tipoDe = (id) => (D.corridas[id] ? 'corrida' : 'treino');

// Junta o histórico por dia e descobre quando você começou a usar o app
function base() {
  const porDia = {};
  for (const h of D.historico) (porDia[h.data] ||= { treino: new Set(), corrida: new Set() })[h.tipo].add(h.ref);
  return { porDia, inicio: [...Object.keys(porDia), ...D.congelados].sort()[0] || null };
}

// O que ainda falta fazer no dia: ['treino', 'corrida'], só um deles ou []
// Trocar por outro treino vale: conta a quantidade de treinos e de corridas.
function falta(data, b = base()) {
  const f = b.porDia[data];
  return ['treino', 'corrida'].filter((t) => (f ? f[t].size : 0) < agenda(data).filter((x) => tipoDe(x.id) === t).length);
}

// descanso | feito | congelado | futuro | hoje | antes | perdido
function estadoDia(data, b = base()) {
  if (!agenda(data).length) return 'descanso';
  if (!falta(data, b).length) return 'feito';
  if (D.congelados.includes(data)) return 'congelado';
  const hoje = iso();
  if (data > hoje) return 'futuro';
  if (data === hoje) return 'hoje';
  return !b.inicio || data < b.inicio ? 'antes' : 'perdido';
}

// Anda semana por semana, do começo até hoje (ou até outra data)
function sequencias(ate = iso()) {
  const b = base(), r = { dia: 0, recDia: 0, sem: 0, recSem: 0 };
  if (!b.inicio) return r;
  for (let seg = segundaDe(b.inicio); seg <= ate; seg = somaDias(seg, 7)) {
    const dias = [0, 1, 2, 3, 4, 5, 6].map((i) => estadoDia(somaDias(seg, i), b)).filter((e) => e !== 'descanso');
    for (const e of dias) {
      if (e === 'feito') r.recDia = Math.max(r.recDia, ++r.dia);
      else if (e === 'perdido') r.dia = 0;
    }
    if (dias.includes('perdido')) r.sem = 0;
    else if (dias.length && dias.every((e) => e === 'feito')) r.recSem = Math.max(r.recSem, ++r.sem);
    // semana com dia congelado, ou ainda em andamento: não soma e não zera
  }
  return r;
}

// Se você treinar num dia congelado, o congelamento volta para você
function congelamentosLivres(data = iso(), b = base()) {
  const usados = D.congelados.filter((c) => c.slice(0, 7) === data.slice(0, 7) && estadoDia(c, b) === 'congelado').length;
  return Math.max(0, CONGELAMENTOS_POR_MES - usados);
}

/* ---------- Topo da tela inicial ---------- */
const fogo = (tipo, aceso) => `<svg class="fogo ${tipo} ${aceso ? 'aceso' : ''}" viewBox="8 0 48 58" aria-hidden="true">
  <path class="f1" d="M32 2c4 12 18 18 18 36a18 18 0 0 1-36 0c0-8 4-13 8-17 0 6 2 9 5 10C25 20 26 10 32 2z"/>
  <path class="f2" d="M32 29c3 6 10 10 10 17a10 10 0 0 1-20 0c0-7 7-11 10-17z"/></svg>`;

function painelStreak() {
  const b = base(), s = sequencias(), hoje = iso(), seg = segundaDe(hoje), est = estadoDia(hoje, b), livres = congelamentosLivres(hoje, b);
  const pl = (n, um, varios) => (n === 1 ? um : varios);
  const faltaTxt = { treino: 'o treino', corrida: 'a corrida' };
  const recadoDia = {
    feito: 'Dia cumprido! O fogo continua aceso.',
    descanso: 'Hoje é descanso e sua streak está segura.',
    congelado: 'Dia congelado. Se cuida e volta amanhã.',
    hoje: `Falta ${falta(hoje, b).map((t) => faltaTxt[t]).join(' e ')} para ${s.dia ? `chegar a ${s.dia + 1} ${pl(s.dia + 1, 'dia', 'dias')}` : 'acender o fogo'}.`,
  }[est];
  const nomes = { feito: 'feito', perdido: 'perdido', congelado: 'congelado', descanso: 'descanso', futuro: 'ainda vem', hoje: 'hoje, falta fazer', antes: 'antes de começar' };
  const sinal = { feito: '✓', perdido: '✕', congelado: '❄' };

  return `<section class="streaks">
    <div class="streak dia ${s.dia ? 'on' : ''}">${fogo('dia', s.dia)}<b>${s.dia}</b><span>${pl(s.dia, 'dia seguido', 'dias seguidos')}</span><small>🏆 Recorde: ${s.recDia}</small></div>
    <div class="streak sem ${s.sem ? 'on' : ''}">${fogo('sem', s.sem)}<b>${s.sem}</b><span>${pl(s.sem, 'semana perfeita', 'semanas perfeitas')}</span><small>🏆 Recorde: ${s.recSem}</small></div></section>
  <section class="card semana"><ol>${[1, 2, 3, 4, 5, 6, 0].map((d, i) => {
    const data = somaDias(seg, i), e = estadoDia(data, b);
    return `<li class="${data === hoje ? 'agora' : ''}"><span aria-hidden="true">${'DSTQQSS'[d]}</span><i class="bola ${e}" role="img" aria-label="${DIAS[d]}: ${nomes[e]}">${sinal[e] || ''}</i></li>`;
  }).join('')}</ol>
    <p class="recado-dia">${recadoDia}</p>
    <button class="gelo" data-a="congelar"><span>❄️</span><span><b>${livres} ${pl(livres, 'congelamento disponível', 'congelamentos disponíveis')}</b><small>${livres ? 'Ficou doente? Toque para usar.' : 'Volta no mês que vem. Toque para ver.'}</small></span></button></section>`;
}

/* ---------- Usar o congelamento ---------- */
async function congelar() {
  const b = base(), hoje = iso();
  const dias = Array.from({ length: 8 }, (_, i) => somaDias(hoje, -i)).map((data) => ({ data, e: estadoDia(data, b) }));
  const nome = (d) => (d === hoje ? 'Hoje' : `${DIAS[diaSemana(d)]}, ${dataBR(d).slice(0, 5)}`);
  const podem = dias.filter((x) => (x.e === 'hoje' || x.e === 'perdido') && congelamentosLivres(x.data, b));
  const gelados = dias.filter((x) => x.e === 'congelado');
  const r = await abrirDialogo(`<h2>❄️ Congelar um dia</h2>
    <p>Você tem ${CONGELAMENTOS_POR_MES} por mês. O dia congelado não quebra nenhuma streak, mas também não soma. Vale para hoje e para os últimos 7 dias.</p>
    ${podem.map((x) => `<button class="btn azul" data-r="+${x.data}">Congelar ${nome(x.data)}<small>${x.e === 'perdido' ? 'perdido' : ''}</small></button>`).join('')}
    ${gelados.map((x) => `<button class="btn" data-r="-${x.data}">Descongelar ${nome(x.data)}</button>`).join('')}
    ${podem.length || gelados.length ? '' : '<p><b>Nenhum dia para congelar agora.</b></p>'}
    <button class="btn centro" data-r="">Fechar</button>`);
  if (!r) return;
  const data = r.slice(1);
  D.congelados = r[0] === '+' ? [...D.congelados, data] : D.congelados.filter((c) => c !== data);
  if (!salvar()) return;
  desenhar();
  avisar(r[0] === '+' ? 'Dia congelado. Sua streak está protegida!' : 'Dia descongelado.', r[0] === '+' ? 'gelo' : '');
}

/* ---------- Modo prova ---------- */
const intervaloSemana = (seg) => `${dataBR(seg).slice(0, 5)} a ${dataBR(somaDias(seg, 6)).slice(0, 5)}`;
const provasAtivas = () => D.provas.filter((s) => s >= segundaDe(iso())).sort();

function cartaoProva() {
  const at = provasAtivas();
  return `<section class="card ${at.length ? 'prova' : ''}"><h2>📚 Modo prova</h2>
    <p class="suave" style="margin-bottom:12px">${at.length ? `Ativo na semana de ${at.map(intervaloSemana).join(' e de ')}. Depois volta ao normal sozinho.`
    : 'Semana mínima para época de prova: Inferior 1, Superior 1 e Superior 2 com 1 série a menos por exercício, mais as corridas moderada e leve.'}</p>
    <button class="btn" data-a="prova">${at.length ? 'Mudar' : 'Ativar por uma semana'}</button></section>`;
}
const bannerProva = () => (ehProva(iso()) ? `<button class="prova-aviso" data-a="prova"><span>📚</span><span><b>Modo prova até domingo</b><small>Semana mínima. Cumpriu, a streak continua.</small></span></button>` : '');

async function modoProva() {
  const esta = segundaDe(iso()), prox = somaDias(esta, 7);
  const op = (s, nome) => (D.provas.includes(s)
    ? `<button class="btn perigo" data-r="${s}">Desativar ${nome}<small>${intervaloSemana(s)}</small></button>`
    : `<button class="btn azul" data-r="${s}">Ativar ${nome}<small>${intervaloSemana(s)}</small></button>`);
  const s = await abrirDialogo(`<h2>📚 Modo prova</h2><p>Segunda: Inferior 1. Terça: corrida moderada e Superior 1. Sexta: corrida leve e Superior 2. Quarta e quinta viram descanso. Cada exercício perde 1 série.</p>
    ${op(esta, 'nesta semana')}${op(prox, 'na próxima semana')}<button class="btn centro" data-r="">Fechar</button>`);
  if (!s) return;
  const liga = !D.provas.includes(s);
  D.provas = liga ? [...D.provas, s] : D.provas.filter((x) => x !== s);
  if (!salvar()) return;
  desenhar();
  avisar(liga ? 'Modo prova ativado. Boa prova!' : 'Modo prova desativado.', liga ? 'bom' : '');
}

/* ---------- Festa ---------- */
const semAnimacao = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Solta papeizinhos a partir de um ponto da tela
function confete(x, y, quantos, forca, dentro = document.body) {
  if (semAnimacao()) return;
  const cores = ['#22d07a', '#ff8a1f', '#38a9ff', '#ec4899', '#ffd23f', '#9b7bff'];
  for (let i = 0; i < quantos; i++) {
    const p = document.createElement('i'), a = Math.random() * Math.PI * 2, f = forca * (0.4 + Math.random() * 0.6);
    p.className = 'papel';
    p.style.cssText = `left:${x}px;top:${y}px;background:${cores[i % cores.length]}`;
    dentro.append(p);
    const dx = Math.cos(a) * f, dy = Math.sin(a) * f;
    p.animate([
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${f * 2}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx * 1.15}px,${dy + forca * 0.7}px) rotate(${f * 4}deg)`, opacity: 0 },
    ], { duration: 500 + forca * 4, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => p.remove();
  }
}

// Janela que abre ao finalizar um treino ou completar uma corrida
async function comemorar(antes, titulo, itens = []) {
  const s = sequencias(), subiuDia = s.dia > antes.dia, subiuSem = s.sem > antes.sem;
  const placar = (tipo, de, ate, txt, rec) => `<div class="streak ${tipo} on grande">${fogo(tipo, true)}<b data-ate="${ate}">${de}</b><span>${txt}</span>${rec ? '<small>🏆 Novo recorde!</small>' : ''}</div>`;
  const resta = estadoDia(iso()) === 'hoje' ? falta(iso()).map((t) => (t === 'treino' ? 'o treino' : 'a corrida')).join(' e ') : '';
  const pronto = abrirDialogo(`<div class="festa"><h2>${esc(titulo)}</h2>
    ${subiuDia || subiuSem ? `<div class="streaks">${subiuDia ? placar('dia', antes.dia, s.dia, s.dia === 1 ? 'dia seguido' : 'dias seguidos', s.recDia > antes.recDia) : ''}${subiuSem ? placar('sem', antes.sem, s.sem, s.sem === 1 ? 'semana perfeita' : 'semanas perfeitas', s.recSem > antes.recSem) : ''}</div>` : ''}
    ${itens.join('')}${resta ? `<p>Agora falta ${resta} para fechar o dia.</p>` : ''}
    <button class="btn forte centro" data-r="ok">Continuar</button></div>`);
  navigator.vibrate?.([60, 60, 120]);
  const d = $('#dialogo');
  confete(innerWidth / 2, innerHeight / 2, 46, 230, d);
  setTimeout(() => d.querySelectorAll('[data-ate]').forEach((n) => { n.textContent = n.dataset.ate; n.classList.add('pulo'); }), 500);
  await pronto;
  await festaMedalhas();
}
