'use strict';

/* ============================================================
   RESUMO SEMANAL (estilo "Wrapped")
   Abre sozinho uma vez, no domingo ou na segunda. Os antigos são
   montados do histórico, então todas as semanas ficam disponíveis.
   ============================================================ */
function dadosSemana(seg) {
  const fim = somaDias(seg, 6), dentro = (x) => x >= seg && x <= fim;
  const feitos = D.historico.filter((h) => dentro(h.data));
  const prog = [0, 1, 2, 3, 4, 5, 6].flatMap((i) => agenda(somaDias(seg, i)).map((x) => tipoDe(x.id)));
  const conta = (t) => ({ feitos: feitos.filter((h) => h.tipo === t).length, meta: prog.filter((x) => x === t).length });

  // carga de cada exercício na semana, contra a última vez antes dela
  const nomes = nomesAtuais(), cargas = {};
  for (const h of [...D.historico].sort((a, b) => a.data.localeCompare(b.data))) {
    if (h.data > fim) continue;
    for (const e of h.exs) {
      const nome = nomes[e.id] || e.nome, c = cargaMax(e.series), x = (cargas[simples(nome)] ||= { nome, antes: 0, depois: 0 });
      if (c) x[h.data < seg ? 'antes' : 'depois'] = c;
    }
  }
  const mud = Object.values(cargas).filter((x) => x.antes && x.depois).map((x) => ({ ...x, d: comparaCarga(x.antes, x.depois) })).filter((x) => x.d);

  const pesos = D.corpo.filter((c) => c.peso !== null && c.data <= fim), na = pesos.filter((c) => c.data >= seg);
  const ant = pesos.filter((c) => c.data < seg).at(-1) || (na.length > 1 ? na[0] : null);
  return {
    seg, fim, total: feitos.length, treino: conta('treino'), corrida: conta('corrida'), prova: ehProva(seg), seq: sequencias(fim),
    subiu: mud.filter((x) => x.d > 0).sort((a, b) => b.d - a.d), caiu: mud.filter((x) => x.d < 0).sort((a, b) => a.d - b.d),
    prs: recordesEntre(seg, fim), medalhas: MEDALHAS.filter((m) => D.medalhas[m.id] && dentro(D.medalhas[m.id])),
    dist: distTotal(feitos.filter((h) => h.corrida)),
    peso: na.length ? { v: na.at(-1).peso, d: ant ? r1(na.at(-1).peso - ant.peso) : null } : null,
  };
}

/* ---------- As telas ---------- */
function telasResumo(s) {
  const t = (cor, html) => `<section class="tela" style="--cor:${cor}"><div>${html}</div></section>`;
  const a = (i, html) => `<div class="entra" style="--i:${i}">${html}</div>`; // aparece em sequência
  const lista = (xs, classe, seta) => xs.slice(0, 4).map((x) => `<li class="${classe}"><span>${esc(x.nome)}</span><b>${seta}${fmt(telaCarga(Math.abs(x.d)))} ${uCarga()}</b></li>`).join('');
  const tudo = s.treino.feitos >= s.treino.meta && s.corrida.feitos >= s.corrida.meta;
  const placar = (ico, nome, x) => `<div class="placar ${x.feitos >= x.meta ? 'ok' : ''}"><span>${ico}</span><b>${x.feitos}<small>/${x.meta}</small></b><p>${nome}</p></div>`;
  const pl = (n, um, v) => `${n} ${n === 1 ? um : v}`;
  return [
    t('#6a3fd4', a(0, '<p class="mega">💪</p>') + a(1, '<h2>Sua semana no treino</h2>') + a(2, `<p>${intervaloSemana(s.seg)}${s.prova ? ' · 📚 modo prova' : ''}</p>`) + a(3, '<p class="dica">Passe para o lado →</p>')),
    t(tudo ? '#0b7a47' : '#c2410c', a(0, `<h2>${tudo ? 'Você cumpriu tudo!' : s.total ? 'Você apareceu!' : 'Semana parada'}</h2>`) + a(1, `<div class="placares">${placar('🏋️', 'treinos', s.treino)}${placar('🏃', 'corridas', s.corrida)}</div>`) + a(2, `<p>${tudo ? 'Semana completa, do jeito que foi planejada.' : 'A próxima semana começa do zero. Bora fechar todas.'}</p>`)),
    t('#1b2347', a(0, '<h2>Suas streaks</h2>') + a(1, `<div class="streaks"><div class="streak dia ${s.seq.dia ? 'on' : ''}">${fogo('dia', s.seq.dia)}<b>${s.seq.dia}</b><span>${s.seq.dia === 1 ? 'dia seguido' : 'dias seguidos'}</span></div><div class="streak sem ${s.seq.sem ? 'on' : ''}">${fogo('sem', s.seq.sem)}<b>${s.seq.sem}</b><span>${s.seq.sem === 1 ? 'semana perfeita' : 'semanas perfeitas'}</span></div></div>`)),
    t('#10405c', a(0, '<h2>Suas cargas</h2>') + (s.subiu.length || s.caiu.length
      ? a(1, `<ul class="mudancas">${lista(s.subiu, 'sobe-l', '▲ +')}${lista(s.caiu, 'cai-l', '▼ −')}</ul>`) + a(2, `<p>${pl(s.subiu.length, 'subiu', 'subiram')}, ${pl(s.caiu.length, 'caiu', 'caíram')}</p>`)
      : a(1, '<p class="mega">⚖️</p>') + a(2, '<p>Nenhuma carga mudou nesta semana.</p>'))),
    t('#946200', a(0, '<h2>Recordes e medalhas</h2>') + (s.prs.length || s.medalhas.length
      ? a(1, `<ul class="mudancas">${s.prs.slice(0, s.medalhas.length ? 3 : 5).map((p) => `<li><span>🏆 ${esc(p.nome)}</span><b>${txtMarca(p)}</b></li>`).join('')}</ul>${s.prs.length > (s.medalhas.length ? 3 : 5) ? `<p>e mais ${s.prs.length - (s.medalhas.length ? 3 : 5)}</p>` : ''}`) + a(2, `<div class="medalhas-novas">${s.medalhas.slice(0, 4).map((m) => `<div>${discoMedalha(m, true)}<b>${m.nome}</b></div>`).join('')}</div>`)
      : a(1, '<p class="mega">🎯</p>') + a(2, '<p>Nenhum recorde desta vez. O próximo está perto.</p>'))),
    t('#b83a0d', a(0, '<h2>Você percorreu</h2>') + a(1, `<p class="numerao">${fmt(telaVel(s.dist), 1)}</p><p>${br() ? 'quilômetros' : 'milhas'}</p>`)
      + (s.peso ? a(2, `<div class="peso-sem">⚖️ ${fmt(s.peso.v)} kg${s.peso.d === null ? '' : ` <b>${s.peso.d ? comSinal(s.peso.d) : 'igual:'} ${s.peso.d ? 'kg' : 'sem mudança'}</b>`}</div>`) : a(2, '<p>Sem registro de peso nesta semana.</p>'))),
    t('#b3246b', a(0, '<p class="mega">🚀</p>') + a(1, `<h2>${tudo ? 'Que semana!' : 'Semana nova, chance nova!'}</h2>`) + a(2, '<button class="btn claro" data-a="compartilhar-semana">📤 Compartilhar</button><button class="btn claro" data-a="fechar-resumo">Fechar</button>')),
  ];
}

function abrirResumo(seg) {
  document.querySelector('#resumo')?.remove();
  const d = document.createElement('dialog'), telas = telasResumo(dadosSemana(seg));
  d.id = 'resumo';
  d.dataset.semana = seg;
  d.setAttribute('aria-label', 'Resumo da semana');
  d.innerHTML = `<div class="pontos">${telas.map(() => '<i></i>').join('')}</div><button class="fecha" data-a="fechar-resumo" aria-label="Fechar resumo">✕</button>
    <div class="trilho" tabindex="0">${telas.join('')}</div><button class="proxima" data-a="proxima-tela" aria-label="Próxima tela">→</button>`;
  document.body.append(d);
  d.showModal();
  const trilho = d.querySelector('.trilho'), pontos = [...d.querySelectorAll('.pontos i')];
  const olho = new IntersectionObserver((vistos) => {
    for (const v of vistos) {
      v.target.classList.toggle('ativa', v.isIntersecting);
      if (!v.isIntersecting) continue;
      const n = [...trilho.children].indexOf(v.target);
      pontos.forEach((p, i) => p.classList.toggle('on', i <= n));
      d.querySelector('.proxima').hidden = n === telas.length - 1;
    }
  }, { root: trilho, threshold: 0.6 });
  [...trilho.children].forEach((x) => olho.observe(x));
  return new Promise((ok) => d.addEventListener('close', () => { olho.disconnect(); d.remove(); ok(); }));
}
function proximaTela() {
  const t = $('#resumo .trilho');
  t.scrollTo({ left: (Math.round(t.scrollLeft / t.clientWidth) + 1) * t.clientWidth, behavior: semAnimacao() ? 'auto' : 'smooth' });
}

// No domingo mostra a semana que está acabando; na segunda, a que passou
async function resumoAutomatico() {
  const hoje = iso(), dia = diaSemana(hoje);
  if (dia > 1 || $('#resumo')) return;
  const seg = dia === 0 ? segundaDe(hoje) : somaDias(hoje, -7);
  if (D.resumoVisto >= seg || !D.historico.some((h) => h.data >= seg && h.data <= somaDias(seg, 6))) return;
  D.resumoVisto = seg;
  salvar();
  await abrirResumo(seg);
}

function telaResumos() {
  const ini = base().inicio, semanas = [];
  if (ini) for (let s = segundaDe(iso()); s >= segundaDe(ini); s = somaDias(s, -7)) {
    const n = D.historico.filter((h) => h.data >= s && h.data <= somaDias(s, 6)).length;
    if (n) semanas.push({ s, n, meta: metaSemana(s) });
  }
  return `<header class="topo"><h1>🎬 Resumos</h1><p class="suave">O da semana abre sozinho no domingo ou na segunda.</p></header>
    <button class="btn" data-a="aba" data-v="evolucao" style="margin-bottom:14px">Voltar</button>
    ${semanas.map((x) => `<button class="card linha-sem ${x.n >= x.meta ? 'feito' : ''}" data-a="abrir-resumo" data-v="${x.s}"><span><b>${intervaloSemana(x.s)}</b><small>${x.s === segundaDe(iso()) ? 'semana atual, até agora' : x.s.slice(0, 4)}${ehProva(x.s) ? ' · 📚 modo prova' : ''}</small></span><em>${x.n}/${x.meta}</em></button>`).join('') || '<section class="card"><p>Seu primeiro resumo aparece depois da primeira semana de treino.</p></section>'}`;
}
