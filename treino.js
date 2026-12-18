'use strict';

/* ============================================================
   4. LÓGICA DO TREINO
   ============================================================ */
// Junta os exercícios em blocos: um bi-set vira um bloco de 2
function blocos(itens) {
  const r = [];
  let b = [];
  itens.forEach((e, i) => {
    b.push(e);
    if (!e.bi || i === itens.length - 1) { r.push(b); b = []; }
  });
  return r;
}

// Cor e ícone de cada treino
const VISUAL = {
  sup1: ['#7c4df0', '💪'], sup2: ['#d9337f', '🏋️'], inf1: ['#3f66ee', '🦵'], inf2: ['#0b8796', '🦿'],
  moderada: ['#d9540f', '🏃'], intensa: ['#d9540f', '⚡'], leve: ['#d9540f', '👟'],
};
function icone(nome) {
  const n = simples(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/biceps|triceps|rosca/.test(n)) return '💪';
  if (/abdominal|elevacao de pernas|prancha/.test(n)) return '🎯';
  if (/leg|cadeira|pantur|hip|agacha|perna/.test(n)) return '🦵';
  if (/puxada|remada|serrote/.test(n)) return '🚣';
  if (/lateral|shoulder|encolhimento|ombro/.test(n)) return '🙆';
  return '🏋️';
}

const cargaMax = (series) => series.reduce((m, s) => Math.max(m, s.lbs ?? 0), 0);
// Quanto a maior carga mudou em relação à vez anterior (0 se não dá para comparar)
function mudouCarga(series, antes) {
  const a = antes ? cargaMax(antes.series) : 0, b = cargaMax(series);
  return a && b ? comparaCarga(a, b) : 0;
}
const seloCarga = (d) => (d ? `<span class="selo ${d > 0 ? 'bom' : 'ruim'}">${d > 0 ? '▲ +' : '▼ −'}${fmt(telaCarga(Math.abs(d)))} ${uCarga()}</span>` : '');

// Última vez que este exercício foi feito (em qualquer treino).
// Com "antesDe", olha só o que veio antes daquele registro.
function ultimaVez(e, antesDe) {
  let melhor = null;
  for (const h of D.historico) {
    if (antesDe && (h === antesDe || h.data > antesDe.data)) continue;
    if (h.tipo !== 'treino' || (melhor && h.data < melhor.data)) continue;
    const x = h.exs.find((y) => y.id === e.id) || h.exs.find((y) => simples(y.nome) === simples(e.nome));
    if (x && x.series.length) melhor = { data: h.data, ...x };
  }
  return melhor;
}

// Séries do exercício: o que já foi mexido hoje, ou o que foi feito da última vez
function seriesDe(tid, e) {
  const hoje = D.rascunhos[tid]?.exs[e.id] || [];
  const antes = ultimaVez(e)?.series || [];
  return Array.from({ length: e.series }, (_, i) => {
    if (hoje[i]) return hoje[i];
    const a = antes[i] || antes.at(-1);
    return { lbs: a ? a.lbs : null, reps: a ? a.reps : null, ok: false };
  });
}

const rascunho = (tid) => (D.rascunhos[tid] ||= novoRascunho());

// Exercícios do treino de hoje, já com as substituições
function itensDe(tid) {
  const r = D.rascunhos[tid], corta = ehProva(r?.data || iso()) ? 1 : 0; // modo prova: 1 série a menos
  return D.treinos[tid].itens.map((x) => {
    const e = corta ? { ...x, series: Math.max(1, x.series - corta) } : x;
    const a = r?.trocas[e.id];
    return a ? { ...e, id: a, nome: r.alts[a].nome, orig: e.id, subst: e.nome } : e;
  });
}
const acharEx = (tid, eid) => itensDe(tid).find((x) => x.id === eid);

function mexer(tid, eid, fn) {
  const e = acharEx(tid, eid);
  const s = seriesDe(tid, e).map((x) => ({ ...x }));
  fn(s, e);
  rascunho(tid).exs[eid] = s;
  salvar();
}

const bateuTopo = (e, s) => s.length >= e.series && s.every((x) => x.ok && x.reps !== null && x.reps >= e.max);
const temCheck = (tid) => Object.values(D.rascunhos[tid]?.exs || {}).some((s) => s.some((x) => x.ok));

async function finalizar(tid) {
  const t = D.treinos[tid];
  const data = D.rascunhos[tid]?.data || iso();
  let faltam = 0;
  const exs = [];
  const r = rascunho(tid);
  for (const e of itensDe(tid)) {
    // séries feitas antes de trocar de máquina também contam
    const base = e.orig || e.id;
    const outros = [base, ...Object.keys(r.alts).filter((k) => r.alts[k].base === base)].filter((k) => k !== e.id);
    let antes = 0;
    for (const k of outros) {
      const s = (r.exs[k] || []).filter((x) => x.ok);
      antes += s.length;
      if (s.length) exs.push({ id: k, nome: k === base ? e.subst : r.alts[k].nome, sub: k === base ? '' : e.subst || e.nome, topo: false, esforco: r.esforco[k] || null, nota: (r.notas[k] || '').trim(), series: s });
    }
    const s = seriesDe(tid, e);
    const feitas = s.filter((x) => x.ok);
    faltam += Math.max(0, s.length - feitas.length - antes);
    if (feitas.length) exs.push({ id: e.id, nome: e.nome, sub: e.subst || '', topo: bateuTopo(e, s), esforco: r.esforco[e.id] || null, nota: (r.notas[e.id] || '').trim(), series: feitas });
  }
  if (!exs.length) return avisar('Marque pelo menos uma série antes de finalizar.');
  if (faltam && !(await perguntar('Finalizar assim?', `${faltam === 1 ? 'Falta 1 série' : `Faltam ${faltam} séries`} sem check. Só as marcadas vão para o histórico.`, 'Finalizar'))) return;

  const antes = D.rascunhos[tid], seq = sequencias();
  const h = { id: novoId(), data, tipo: 'treino', ref: tid, nome: t.nome, resumo: '', nota: (r.nota || '').trim(), corrida: null, exs };
  D.historico.push(h);
  delete D.rascunhos[tid];
  if (!salvar()) { D.historico.pop(); D.rascunhos[tid] = antes; return; }
  pararTimer();
  desenhar(true);
  comemorar(seq, `${t.nome} finalizado!`, resumoTreino(h));
}

// Reabrir um treino finalizado: o histórico volta a ser rascunho
function rascunhoDoHistorico(h) {
  const r = { ...novoRascunho(), data: h.data, nota: h.nota };
  for (const e of h.exs) {
    if (e.esforco) r.esforco[e.id] = e.esforco;
    if (e.nota) r.notas[e.id] = e.nota;
    r.exs[e.id] = e.series.map((s) => ({ ...s, ok: true }));
    if (e.sub) {
      const base = e.id.split(':')[1];
      r.alts[e.id] = { base, nome: e.nome };
      r.trocas[base] = e.id;
    } else delete r.trocas[e.id];
  }
  return r;
}

/* ---------- Esforço e notas ---------- */
const ESFORCOS = ['', 'muito leve', 'leve', 'na medida', 'pesado', 'no limite'];
const notasAbertas = new Set(); // exercícios com o campo de nota aberto

// Todas as vezes que o exercício foi feito, da mais antiga para a mais nova
function sessoesDe(e, antesDe) {
  return D.historico.filter((h) => h.tipo === 'treino' && !(antesDe && (h === antesDe || h.data > antesDe.data)))
    .map((h) => ({ data: h.data, ...(h.exs.find((y) => y.id === e.id) || h.exs.find((y) => simples(y.nome) === simples(e.nome))) }))
    .filter((x) => x.series).sort((a, b) => a.data.localeCompare(b.data));
}
const foiLeve = (x) => !!x?.esforco && x.esforco <= 2;

// Ficou leve (1 ou 2) por duas sessões seguidas?
function leveDuasVezes(e, esforcoHoje) {
  const s = sessoesDe(e);
  return esforcoHoje ? foiLeve({ esforco: esforcoHoje }) && foiLeve(s.at(-1)) : foiLeve(s.at(-1)) && foiLeve(s.at(-2));
}

function linhaEsforco(no, valor) {
  return `<div class="esforco"><span>Esforço${valor ? `: <b>${ESFORCOS[valor]}</b>` : ''}</span><div>${[1, 2, 3, 4, 5].map((n) => `<button class="e${n}" data-a="esforco" data-v="${n}" ${no} aria-pressed="${valor === n}" aria-label="Esforço ${n}, ${ESFORCOS[n]}">${n}</button>`).join('')}</div></div>`;
}
const seloEsforco = (n) => (n ? `<i class="selo-e e${n}">esforço ${n}</i>` : '');

// Linhas verdes e vermelhas mostradas depois do treino
function resumoTreino(h) {
  const linhas = h.exs.map((e) => [e, mudouCarga(e.series, ultimaVez(e, h))]).filter((x) => x[1])
    .map(([e, d]) => `<div class="linha-res">${esc(e.nome)}${seloCarga(d)}</div>`);
  for (const p of recordesDoTreino(h)) linhas.unshift(`<div class="linha-res">🏆 ${esc(p.nome)}<span class="selo ouro">${txtMarca(p)}</span></div>`);
  const topo = h.exs.filter((e) => e.topo).map((e) => esc(e.nome));
  if (topo.length) linhas.push(`<div class="sobe">🎯 Bateu o topo! Sobe a carga na próxima: ${topo.join(', ')}.</div>`);
  const leve = h.exs.filter((e) => !e.topo && foiLeve(e) && foiLeve(sessoesDe(e, h).at(-1))).map((e) => esc(e.nome));
  if (leve.length) linhas.push(`<div class="sobe">🪶 Leve por duas vezes seguidas. Sobe a carga: ${leve.join(', ')}.</div>`);
  return linhas;
}

const feitoHoje = (id) => D.historico.find((h) => h.ref === id && h.data === iso());

/* ============================================================
   5. TELA 1: TREINO DO DIA
   ============================================================ */
const nomeDe = (id) => (D.treinos[id] || D.corridas[id]).nome;

// Lembra do backup a cada 2 semanas
function lembreteBackup() {
  const hoje = iso(), ref = D.ultimoBackup || [...D.historico, ...D.corpo].map((x) => x.data).sort()[0];
  if (!ref || diaNum(hoje) - diaNum(ref) < 14 || D.lembrarDepois > hoje) return '';
  return `<section class="card alerta"><h2>💾 Hora do backup</h2><p class="suave">${D.ultimoBackup ? `O último foi em ${dataBR(D.ultimoBackup)}.` : 'Você ainda não fez nenhum.'} ${syncLigado() && lerConta() ? 'Seus dados já estão na nuvem, mas uma cópia extra é bom.' : 'Seus dados existem só neste celular.'}</p>
    <div class="grade dois"><button class="btn forte" data-a="exportar">Exportar</button><button class="btn" data-a="backup-depois">Depois</button></div></section>`;
}

function telaTreino() {
  const agora = new Date(), dia = agora.getDay(), hoje = iso();
  if (escolha && escolha.data !== hoje) escolha = null;
  const itens = escolha ? escolha.ids.map((id) => ({ id })) : agenda(hoje);

  let h = painelStreak() + bannerProva() + lembreteBackup() + `<header class="topo hoje-cab"><div><p class="suave">${DIAS[dia]}, ${agora.getDate()} de ${agora.toLocaleDateString('pt-BR', { month: 'long' })}</p>
    <h1>${escolha ? 'Treino trocado' : itens.length ? 'Treino de hoje' : 'Descanso'}</h1></div><button class="btn" data-a="trocar">🔁 Trocar</button></header>`;

  // Treinos começados em outro dia e nunca finalizados
  for (const tid in D.rascunhos) {
    if (D.rascunhos[tid].data === hoje) continue;
    if (!temCheck(tid)) { delete D.rascunhos[tid]; continue; }
    h += `<section class="card alerta"><h2>${esc(nomeDe(tid))} de ${dataBR(D.rascunhos[tid].data)} não foi finalizado</h2>
      <p class="suave" style="margin:6px 0 12px">Salve as séries marcadas naquele dia ou descarte.</p>
      <button class="btn ok" data-a="finalizar" data-t="${tid}">Salvar no histórico</button>
      <button class="btn perigo" data-a="descartar" data-t="${tid}">Descartar</button></section>`;
  }

  if (!itens.length) {
    let i = 1;
    while (!agenda(somaDias(hoje, i)).length) i++;
    const px = somaDias(hoje, i);
    h += `<section class="card folga"><span>😴</span><h2>Dia de descanso</h2><p class="suave">O músculo cresce agora. Próximo: ${DIAS[diaSemana(px)]}, ${esc(nomesData(px))} (${agenda(px)[0].hora}).</p></section>`;
  }

  for (const it of itens) h += `<div style="--cor:${VISUAL[it.id][0]}">${D.corridas[it.id] ? cartaoCorrida(it.id, it.hora) : parteTreino(it.id, it.hora)}</div>`;
  return h + `<div class="grade dois" style="margin-top:20px"><button class="btn" data-a="aba" data-v="historico">📖 Histórico</button><button class="btn" data-a="compartilhar">📤 Compartilhar</button></div>`;
}

// Faixa colorida no topo de cada treino ou corrida
const faixaTopo = (id, direita, extra = '') => `<header class="banner"><span class="b-ico" aria-hidden="true">${VISUAL[id][1]}</span><h2>${esc(nomeDe(id))}</h2><span>${direita}</span>${extra}</header>`;

function parteTreino(tid, hora) {
  const t = D.treinos[tid], r = D.rascunhos[tid];
  if (r && r.data !== iso()) return ''; // o aviso lá em cima cuida disso
  const feito = !r && feitoHoje(tid);
  const todas = itensDe(tid).flatMap((e) => seriesDe(tid, e)), prontas = todas.filter((x) => x.ok).length;
  const titulo = faixaTopo(tid, hora || '', feito || !todas.length ? '' : `<div class="prog"><i style="width:${(prontas / todas.length) * 100}%"></i></div><small>${prontas} de ${todas.length} séries</small>`);

  if (feito) {
    return titulo + `<section class="card feito"><h2>✅ Treino finalizado</h2>${resumoTreino(feito).join('')}
      <button class="btn" data-a="reabrir" data-v="${esc(feito.id)}" style="margin-top:12px">Reabrir e corrigir</button></section>`;
  }
  if (!t.itens.length) return titulo + `<section class="card"><p>Este treino está vazio. Adicione exercícios na tela Editar.</p></section>`;

  return titulo + `<div class="descanso"><span>Descanso entre séries</span>
      <button data-a="descanso" data-v="-15" aria-label="Diminuir descanso">−</button><b>${D.descanso} s</b>
      <button data-a="descanso" data-v="15" aria-label="Aumentar descanso">+</button></div>`
    + blocos(itensDe(tid)).map((b) => `<section class="card">${b.length > 1 ? '<span class="etiqueta">Bi-set: alterne os dois e descanse depois</span>' : ''}${b.map((e) => cartaoEx(tid, e)).join('')}</section>`).join('')
    + `<label class="nota-treino">📝 Nota do treino<input type="text" maxlength="200" autocomplete="off" data-c="nota" data-t="${tid}" value="${esc(r?.nota || '')}" placeholder="ex.: dormi mal"></label><button class="btn forte" data-a="finalizar" data-t="${tid}">Finalizar treino</button>`;
}

function cartaoEx(tid, e) {
  const s = seriesDe(tid, e), ant = ultimaVez(e);
  const faixa = e.min === e.max ? e.min : `${e.min}-${e.max}`;
  let aviso = '';
  if (bateuTopo(e, s)) aviso = '🎯 Bateu o topo em todas: sobe a carga na próxima!';
  else if (ant?.topo && !s.some((x) => x.ok)) aviso = '🚀 Você bateu o topo da última vez: sobe a carga hoje.';
  const esf = D.rascunhos[tid]?.esforco[e.id] || null, nota = D.rascunhos[tid]?.notas[e.id] || '';
  if (!aviso && leveDuasVezes(e, esf)) aviso = esf ? '🪶 Leve por duas vezes seguidas: sobe a carga na próxima!' : '🪶 Ficou leve nas duas últimas vezes: sobe a carga hoje.';
  const no = `data-t="${tid}" data-e="${esc(e.id)}"`;
  return `<div class="ex"><div class="ex-cab"><span class="ico" aria-hidden="true">${icone(e.nome)}</span><div><h2>${esc(e.nome)}</h2>
    ${e.subst ? `<p class="trocado">🔄 no lugar de ${esc(e.subst)}</p>` : ''}<p class="suave">${e.obs ? esc(e.obs) + ' · ' : ''}${ant ? 'última vez: ' + dataBR(ant.data).slice(0, 5) : 'primeira vez'} ${seloCarga(mudouCarga(s.filter((x) => x.ok), ant))}${temRecorde(e, s) ? ' <span class="selo ouro">🏆 Recorde</span>' : ''}</p></div><span class="faixa">${e.series} × ${faixa}</span></div>
    <div class="serie cab" aria-hidden="true"><span></span><div>${uCarga()}</div><div>reps</div><div>feito</div></div>
    ${s.map((x, i) => { const cg = x.lbs === null ? null : cargaNaTela(x.lbs); return `<div class="serie ${x.ok ? 'ok' : ''}"><span>${i + 1}</span>
      <div class="carga"><input type="text" inputmode="decimal" maxlength="6" autocomplete="off" data-c="lbs" ${no} data-i="${i}" value="${cg ? fmt(cg.v, 2).replace('.', '') : ''}" placeholder="0" aria-label="${esc(e.nome)}, carga em ${uCarga()} da série ${i + 1}">${cg && cg.exato !== null ? `<small>${fmt(cg.exato)}</small>` : ''}</div>
      <div class="reps"><button data-a="reps" data-v="-1" ${no} data-i="${i}" aria-label="Menos uma rep">−</button>
        <input type="text" inputmode="numeric" maxlength="3" autocomplete="off" data-c="reps" ${no} data-i="${i}" value="${x.reps ?? ''}" placeholder="${e.min}" aria-label="${esc(e.nome)}, reps da série ${i + 1}">
        <button data-a="reps" data-v="1" ${no} data-i="${i}" aria-label="Mais uma rep">+</button></div>
      <button class="check" data-a="check" ${no} data-i="${i}" aria-pressed="${x.ok}" aria-label="${esc(e.nome)}, série ${i + 1} feita"><svg viewBox="0 0 24 24"><path d="M5 13l5 5L19 7"/></svg></button></div>`; }).join('')}
    ${aviso ? `<div class="sobe">${aviso}</div>` : ''}${linhaEsforco(no, esf)}${nota || notasAbertas.has(e.id) ? `<input class="campo-nota" type="text" maxlength="200" autocomplete="off" data-c="nota" ${no} value="${esc(nota)}" placeholder="ex.: ombro incomodou" aria-label="Nota de ${esc(e.nome)}">` : ''}<div class="pe">${nota || notasAbertas.has(e.id) ? '' : `<button data-a="nota" ${no}>📝 Nota</button>`}<button data-a="ocupada" ${no}>🔄 ${e.subst ? 'Trocar de novo' : 'Máquina ocupada'}</button></div></div>`;
}

// Troféu grande que aparece e some sozinho
function mostrarTrofeu(nome, s) {
  document.querySelector('.trofeu')?.remove();
  const d = document.createElement('div');
  d.className = 'trofeu';
  d.setAttribute('role', 'status');
  d.innerHTML = `<span>🏆</span><b>Novo recorde!</b><p>${esc(nome)}<br>${txtMarca({ lbs: s.lbs || 0, reps: s.reps || 0 })}</p>`;
  document.body.append(d);
  setTimeout(() => d.remove(), 2600);
}

function marcarSerie(tid, eid, i) {
  let marcou = false, semReps = false;
  mexer(tid, eid, (s) => {
    if (!s[i].ok && !s[i].reps) { semReps = true; return; }
    s[i].ok = marcou = !s[i].ok;
    // na primeira vez, a próxima série já vem com o que você acabou de fazer
    const p = s[i + 1];
    if (marcou && p && !p.ok && p.reps === null) { p.reps = s[i].reps; p.lbs ??= s[i].lbs; }
  });
  if (semReps) {
    avisar('Coloque quantas reps você fez.');
    return document.querySelector(`input[data-c=reps][data-e="${CSS.escape(eid)}"][data-i="${i}"]`)?.focus();
  }
  desenhar();
  if (!marcou) return;
  const bt = document.querySelector(`.check[data-e="${CSS.escape(eid)}"][data-i="${i}"]`), cx = bt.getBoundingClientRect();
  bt.classList.add('pulo');
  bt.closest('.serie').classList.add('brilho');
  const exer = acharEx(tid, eid), topo = bateuTopo(exer, seriesDe(tid, exer));
  const pr = bateuAgora(exer, seriesDe(tid, exer), i);
  confete(cx.left + cx.width / 2, cx.top + cx.height / 2, pr ? 60 : topo ? 30 : 10, pr ? 230 : topo ? 130 : 55);
  navigator.vibrate?.(pr ? [60, 40, 60, 40, 160] : topo ? [40, 50, 40] : 35);
  if (pr) mostrarTrofeu(exer.nome, seriesDe(tid, exer)[i]);
  // No bi-set o descanso só começa quando a mesma série dos dois estiver feita
  const bloco = blocos(itensDe(tid)).find((b) => b.some((e) => e.id === eid));
  const falta = bloco.find((e) => i < e.series && !seriesDe(tid, e)[i].ok);
  if (falta) { if (!pr) avisar(`Agora: ${falta.nome}`); }
  else iniciarTimer();
}

function telaHistorico() {
  const prs = new Set(recordesEntre("0000", "9999").map((p) => `${p.hid}|${simples(p.nome)}`)), nomes = nomesAtuais();
  const lista = [...D.historico].reverse().sort((a, b) => b.data.localeCompare(a.data));
  return `<header class="topo"><h1>Histórico</h1></header>
    <button class="btn" data-a="aba" data-v="treino" style="margin-bottom:14px">Voltar ao treino</button>`
    + (lista.map((h) => `<section class="card hist"><details><summary><span class="ico">${VISUAL[h.ref]?.[1] || '🏋️'}</span><strong>${esc(h.nome)}</strong><span>${DIAS[meioDia(h.data).getDay()].slice(0, 3)}, ${dataBR(h.data)}</span></summary>
        ${h.tipo === 'corrida' ? `<p>${h.corrida ? `${textoCorrida(h.corrida)}<small>Distância: ${txtDist(contasCorrida(h.corrida).dist)}</small>` : esc(h.resumo)}</p>` : h.exs.map((e) => `<p>${esc(e.nome)}${prs.has(`${h.id}|${simples(nomes[e.id] || e.nome)}`) ? ' 🏆' : ''}${e.topo ? ' 🎯' : ''}${e.sub ? `<i class="trocado">🔄 no lugar de ${esc(e.sub)}</i>` : ''}<small>${e.series.map((s) => `${s.lbs ? txtCarga(s.lbs) : 'sem carga'} × ${s.reps ?? 0}`).join(' · ')}</small>${seloEsforco(e.esforco)}${e.nota ? `<span class="nota">📝 ${esc(e.nota)}</span>` : ''}</p>`).join('')}${h.nota ? `<p class="nota">📝 ${esc(h.nota)}</p>` : ''}
        <button class="btn perigo" data-a="apagar-hist" data-v="${esc(h.id)}">Apagar</button></details></section>`).join('')
      || '<section class="card"><p>Nada por aqui ainda. Finalize um treino e ele aparece nesta lista.</p></section>');
}

