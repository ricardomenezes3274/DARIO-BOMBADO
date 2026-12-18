'use strict';

/* ============================================================
   CORRIDAS: cartão do dia, registro do que foi feito e evolução
   Uma corrida é { voltas, corMin, corVel, andMin, andVel }
   com velocidades em mph (a tela converte).
   ============================================================ */
const META_DIRETO = 30; // minutos correndo sem parar (corrida leve)
const LIMITES_CORRIDA = { voltas: [1, 30], corMin: [0.5, 180], corVel: [0.5, 20], andMin: [0, 60], andVel: [0.5, 20] };
const NOMES_CORRIDA = { voltas: 'Repetições', corMin: 'Correr (min)', corVel: 'Veloc. correndo', andMin: 'Andar (min)', andVel: 'Veloc. andando' };

// Contas de uma corrida (distância em milhas, incluindo a caminhada)
function contasCorrida(c) {
  return {
    dist: (c.voltas * (c.corMin * c.corVel + c.andMin * c.andVel)) / 60,
    total: c.voltas * (c.corMin + c.andMin),
    correndo: c.voltas * c.corMin,
    direto: c.andMin ? c.corMin : c.voltas * c.corMin, // maior trecho sem caminhar
  };
}

const textoCorrida = (c) => (c.andMin
  ? `${c.voltas}x (${fmt(c.corMin)} min a ${txtVel(c.corVel)} + ${fmt(c.andMin)} min andando a ${txtVel(c.andVel)})`
  : `${fmt(c.voltas * c.corMin)} min direto a ${txtVel(c.corVel)}`);

// Confere os números de uma corrida salva. Os registros da versão 2.0 só tinham o texto.
function conferirCorrida(c, resumo) {
  if (!c) {
    const m = /^(\d+)x \(([\d,]+) min a ([\d.]+) mph \+ ([\d,]+) min andando a ([\d.]+) mph\)/.exec(resumo || '');
    if (!m) return null;
    c = { voltas: +m[1], corMin: num(m[2]), corVel: num(m[3]), andMin: num(m[4]), andVel: num(m[5]) };
  }
  const r = {};
  for (const k in LIMITES_CORRIDA) {
    if (typeof c[k] !== 'number' || !isFinite(c[k])) return null;
    r[k] = limita(c[k], ...LIMITES_CORRIDA[k]);
  }
  return r;
}

const corridasFeitas = (ref) => D.historico.filter((h) => h.corrida && (!ref || h.ref === ref)).sort((a, b) => a.data.localeCompare(b.data));
const distTotal = (lista) => lista.reduce((s, h) => s + contasCorrida(h.corrida).dist, 0);
const melhorDireto = () => Math.max(0, ...corridasFeitas('leve').map((h) => contasCorrida(h.corrida).direto));

/* ---------- Cartão na tela do dia ---------- */
function cartaoCorrida(id, hora) {
  const feita = feitoHoje(id), c = feita?.corrida || D.corridas[id], x = contasCorrida(c);
  let li = '';
  if (!c.andMin) li = `<li><span>Correr ${fmt(x.correndo)} min direto</span><b>${txtVel(c.corVel)}</b></li>`;
  else for (let i = 1; i <= c.voltas; i++) {
    li += `<li><span>${i}. Correr ${fmt(c.corMin)} min</span><b>${txtVel(c.corVel)}</b></li>`;
    li += `<li class="anda"><span>Andar ${fmt(c.andMin)} min</span><span>${txtVel(c.andVel)}</span></li>`;
  }
  return faixaTopo(id, `${fmt(x.total)} min${hora ? '<br>' + hora : ''}`, `<small>Distância: ${txtDist(x.dist)}</small>`) + `<section class="card ${feita ? 'feito' : ''}">
    <ul class="intervalos">${li}</ul>${id === 'leve' ? barraDireto(feita ? 0 : x.direto) : ''}${feita?.nota ? `<p class="nota">📝 ${esc(feita.nota)}</p>` : ''}
    <button class="btn ${feita ? 'ok' : 'forte'}" data-a="corrida" data-v="${id}" aria-pressed="${!!feita}">${feita ? '✓ Corrida feita' : 'Marcar corrida como feita'}</button></section>`;
}

// Progresso da corrida leve até 30 min sem caminhar
function barraDireto(hoje = 0) {
  const m = melhorDireto(), ok = m >= META_DIRETO, falta = META_DIRETO - m;
  return `<div class="direto ${ok ? 'ok' : ''}"><div><b>${ok ? '🎉 30 min direto, conseguiu!' : 'Rumo aos 30 min direto'}</b><span>${fmt(Math.min(m, META_DIRETO))}/${META_DIRETO} min</span></div>
    <div class="barra"><i style="width:${Math.min(100, (m / META_DIRETO) * 100)}%"></i></div>
    ${ok ? '' : `<small>${m ? `Seu maior trecho sem caminhar foi de ${fmt(m)} min. Faltam ${fmt(falta)}.` : `Hoje: ${fmt(hoje)} min por vez.`}</small>`}</div>`;
}

/* ---------- Registrar como foi ---------- */
function campoPasso(k, v, passo, casas) {
  return `<div class="passo"><span>${NOMES_CORRIDA[k]}${k.endsWith('Vel') ? ` (${uVel()})` : ''}</span><div>
    <button data-a="passo" data-k="${k}" data-v="${-passo}" aria-label="Diminuir ${NOMES_CORRIDA[k]}">−</button>
    <input id="f-${k}" type="text" inputmode="decimal" maxlength="5" autocomplete="off" data-c="fcorrida" data-casas="${casas}" value="${v}" aria-label="${NOMES_CORRIDA[k]}">
    <button data-a="passo" data-k="${k}" data-v="${passo}" aria-label="Aumentar ${NOMES_CORRIDA[k]}">+</button></div></div>`;
}
const textoCampo = (k, v) => (k.endsWith('Vel') ? telaVel(v).toFixed(1).replace('.', ',') : fmt(v, 2));

let formBase = null; // corrida usada para preencher a janela
function lerFormCorrida() {
  const r = {};
  for (const k in LIMITES_CORRIDA) {
    const t = $(`#f-${k}`).value;
    if (t === textoCampo(k, formBase[k])) { r[k] = formBase[k]; continue; } // não mexeu: mantém o valor exato
    let v = num(t);
    if (v === null) return null;
    if (k.endsWith('Vel')) v = baseVel(v);
    if (k === 'voltas') v = Math.round(v);
    r[k] = limita(v, ...LIMITES_CORRIDA[k]);
  }
  return r;
}
function atualizarFormCorrida() {
  const c = lerFormCorrida();
  $('#f-conta').textContent = c ? `${fmt(contasCorrida(c).total)} min · ${txtDist(contasCorrida(c).dist)}` : 'Use só números';
}
function passoCorrida(d) {
  const c = $(`#f-${d.k}`), v = num(c.value) ?? 0, [a, b] = LIMITES_CORRIDA[d.k], vel = d.k.endsWith('Vel');
  const n = limita(Math.round((v + +d.v) * 10) / 10, vel ? telaVel(a) : a, vel ? telaVel(b) : b);
  c.value = vel ? n.toFixed(1).replace('.', ',') : fmt(n, 2);
  atualizarFormCorrida();
}

async function registrarCorrida(id) {
  const feita = feitoHoje(id);
  formBase = feita?.corrida || D.corridas[id];
  const x = contasCorrida(formBase);
  const promessa = abrirDialogo(`<h2>${VISUAL[id][1]} ${esc(nomeDe(id))}</h2><p>Foi como o planejado? Se fez diferente, ajuste antes de salvar.</p>
    ${campoPasso('voltas', textoCampo('voltas', formBase.voltas), 1, 0)}${campoPasso('corMin', textoCampo('corMin', formBase.corMin), 1, 1)}${campoPasso('corVel', textoCampo('corVel', formBase.corVel), 0.1, 1)}
    ${campoPasso('andMin', textoCampo('andMin', formBase.andMin), 0.5, 1)}${campoPasso('andVel', textoCampo('andVel', formBase.andVel), 0.1, 1)}
    <label>Nota<input type="text" id="f-nota" maxlength="200" autocomplete="off" value="${esc(feita?.nota || '')}" placeholder="ex.: ventou, joelho incomodou"></label>
    <p id="f-conta" class="conta">${fmt(x.total)} min · ${txtDist(x.dist)}</p>
    <button class="btn forte centro" data-r="salvar">${feita ? 'Salvar mudanças' : 'Salvar corrida'}</button>
    ${feita ? '<button class="btn perigo centro" data-r="apagar">Desmarcar corrida</button>' : ''}<button class="btn centro" data-r="">Cancelar</button>`);
  const r = await promessa;
  if (r === 'apagar') {
    D.historico = D.historico.filter((h) => h !== feita);
    if (salvar()) { desenhar(); avisar('Corrida desmarcada.'); }
    return;
  }
  if (r !== 'salvar') return;
  const c = lerFormCorrida(), nota = $('#f-nota').value.trim();
  if (!c) return avisar('Use só números na corrida. Nada foi salvo.');
  const seq = sequencias(), antesDireto = melhorDireto();
  if (feita) Object.assign(feita, { corrida: c, nota });
  else D.historico.push({ id: novoId(), data: iso(), tipo: 'corrida', ref: id, nome: nomeDe(id), resumo: '', nota, corrida: c, exs: [] });
  if (!salvar()) return;
  desenhar();
  if (feita) { avisar('Corrida atualizada.', 'bom'); return festaMedalhas(); }
  const itens = [`<div class="linha-res">Distância<span class="selo bom">${txtDist(contasCorrida(c).dist)}</span></div>`];
  if (id === 'leve' && antesDireto && melhorDireto() > antesDireto) itens.push(`<div class="sobe">${melhorDireto() >= META_DIRETO ? '🎉 Você correu 30 minutos direto!' : `Novo maior trecho sem caminhar: ${fmt(melhorDireto())} min.`}</div>`);
  await comemorar(seq, `${nomeDe(id)} feita!`, itens);
}

/* ---------- Evolução ---------- */
let metrica = 'vel';
const METRICAS = {
  vel: { nome: 'Velocidade', un: uVel, v: (c) => r1(telaVel(c.corVel)), compara: (a, b) => comparaVel(a.c.corVel, b.c.corVel) },
  tempo: { nome: 'Tempo', un: () => 'min', v: (c) => contasCorrida(c).correndo, compara: (a, b) => b.v - a.v },
  dist: { nome: 'Distância', un: uDist, v: (c) => Math.round(telaVel(contasCorrida(c).dist) * 100) / 100, compara: (a, b) => comparaVel(contasCorrida(a.c).dist, contasCorrida(b.c).dist) },
};

function evolucaoCorridas() {
  const hoje = iso(), todas = corridasFeitas(), M = METRICAS[metrica];
  const mes = todas.filter((h) => h.data.slice(0, 7) === hoje.slice(0, 7)), ano = todas.filter((h) => h.data.slice(0, 4) === hoje.slice(0, 4));
  return `<section class="tres dois"><div style="--cor:#d9540f"><b>${fmt(telaVel(distTotal(mes)), 1)}</b><span>${uDist()} em ${MESES[+hoje.slice(5, 7) - 1]}</span></div>
      <div style="--cor:#7c4df0"><b>${fmt(telaVel(distTotal(ano)), 1)}</b><span>${uDist()} em ${hoje.slice(0, 4)}</span></div></section>
    <section class="card">${barraDireto(contasCorrida(D.corridas.leve).direto)}</section>
    <div class="abas tres-abas">${Object.entries(METRICAS).map(([k, m]) => `<button data-a="metrica" data-v="${k}" aria-pressed="${k === metrica}">${m.nome}</button>`).join('')}</div>
    ${Object.keys(D.corridas).map((id) => {
    const dias = {};
    for (const h of corridasFeitas(id)) dias[h.data] = h.corrida;
    const pts = Object.keys(dias).sort().map((data) => ({ data, c: dias[data], v: M.v(dias[data]) }));
    return `<section class="card"><h2>${VISUAL[id][1]} ${esc(nomeDe(id))}</h2>${pts.length < 2
      ? `<p class="suave">${pts.length ? `${dataBR(pts[0].data)}: ${fmt(pts[0].v, 2)} ${M.un()}. ` : ''}O gráfico aparece a partir de 2 corridas.</p>`
      : graficoLinha('cor-' + id, metrica === 'tempo' ? 'Minutos correndo' : metrica === 'vel' ? 'Velocidade correndo' : 'Distância total', pts, M.un(), { sobeDesce: true, compara: M.compara })}</section>`;
  }).join('')}
    <p class="suave" style="margin:0 4px">A distância inclui os trechos de caminhada.</p>`;
}
