'use strict';

/* ============================================================
   COMPARTILHAR: desenha uma imagem 1080x1920 (formato story)
   A imagem é feita no celular. Peso e cintura nunca aparecem nela.
   ============================================================ */
const FOGO1 = 'M32 2c4 12 18 18 18 36a18 18 0 0 1-36 0c0-8 4-13 8-17 0 6 2 9 5 10C25 20 26 10 32 2z';
const FOGO2 = 'M32 29c3 6 10 10 10 17a10 10 0 0 1-20 0c0-7 7-11 10-17z';
const cargaSimples = (lbs) => `${fmt(cargaNaTela(lbs).v, 2)} ${uCarga()}`;
const marcaSimples = (p) => (p.lbs ? `${cargaSimples(p.lbs)} × ${p.reps}` : `${p.reps} reps`);

function desenharStory(tipo, seg) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 1080; c.height = 1920;
  const texto = (t, px, py, tam, { peso = 700, cor = '#fff', lado = 'left', max = 900 } = {}) => {
    x.textAlign = lado; x.fillStyle = cor;
    // diminui a letra até caber; se ainda assim não couber, corta
    do { x.font = `${peso} ${tam}px system-ui, Roboto, "Segoe UI", sans-serif`; } while (x.measureText(t).width > max && (tam -= 2) > 30);
    while (x.measureText(t).width > max && t.length > 2) t = t.slice(0, -2).trimEnd() + '…';
    x.fillText(t, px, py);
  };
  const caixa = (px, py, w, h, r, cor) => { x.fillStyle = cor; x.beginPath(); x.roundRect(px, py, w, h, r); x.fill(); };
  const grad = (y0, y1, ...cores) => { const g = x.createLinearGradient(0, y0, 300, y1); cores.forEach((k, i) => g.addColorStop(i / (cores.length - 1), k)); return g; };

  // fundo
  x.fillStyle = grad(0, 1920, '#4a22b8', '#1a1440', '#a3225f');
  x.fillRect(0, 0, 1080, 1920);
  const s = tipo === 'semana' ? dadosSemana(seg) : null, hoje = iso();
  texto('DARIO BOMBADO', 90, 190, 76, { peso: 900 });
  texto(s ? `Semana de ${intervaloSemana(seg)}` : `${DIAS[diaSemana(hoje)]}, ${dataBR(hoje)}`, 90, 250, 40, { peso: 600, cor: '#ddd3ff' });

  // streaks
  const q = s ? s.seq : sequencias();
  const streak = (px, n, nome, cores, f1, f2) => {
    caixa(px, 310, 435, 520, 60, n ? grad(310, 830, ...cores) : '#2a2d4a');
    x.save(); x.translate(px + 217 - 32 * 3.9, 340); x.scale(3.9, 3.9);
    x.fillStyle = n ? f1 : '#555a7c'; x.fill(new Path2D(FOGO1));
    x.fillStyle = n ? f2 : '#747a9f'; x.fill(new Path2D(FOGO2)); x.restore();
    texto(String(n), px + 217, 735, 170, { peso: 900, lado: 'center', max: 390 });
    texto(nome, px + 217, 795, 40, { lado: 'center', max: 390 });
  };
  streak(90, q.dia, q.dia === 1 ? 'dia seguido' : 'dias seguidos', ['#a8420a', '#5c1f10'], '#ff8a1f', '#ffd84a');
  streak(555, q.sem, q.sem === 1 ? 'semana perfeita' : 'semanas perfeitas', ['#0f62c4', '#16357a'], '#2f9bff', '#a5e4ff');

  // treino do dia ou resumo da semana
  caixa(90, 880, 900, 440, 50, '#0000004d');
  let linhas;
  if (s) {
    texto('Resumo da semana', 140, 960, 48, { peso: 900 });
    linhas = [['Treinos', `${s.treino.feitos}/${s.treino.meta}`], ['Corridas', `${s.corrida.feitos}/${s.corrida.meta}`], ['Distância', txtDist(s.dist)], ['Cargas que subiram', String(s.subiu.length)], ['Recordes', String(s.prs.length)]];
  } else {
    const feitos = D.historico.filter((h) => h.data === hoje);
    texto(feitos.map((h) => h.nome).join(' + '), 140, 960, 48, { peso: 900, max: 800 });
    linhas = feitos.flatMap((h) => (h.corrida
      ? [[`${h.nome}, ${fmt(contasCorrida(h.corrida).total)} min`, txtDist(contasCorrida(h.corrida).dist)]]
      : h.exs.map((e) => { const m = melhorSerie(e.series); return [e.nome, marcaSimples({ lbs: m.lbs || 0, reps: m.reps || 0 })]; })));
    if (linhas.length > 5) linhas = [...linhas.slice(0, 4), [`e mais ${linhas.length - 4}`, '']];
  }
  linhas.forEach(([a, b], i) => {
    const y = 1030 + i * 62;
    texto(a, 140, y, 38, { peso: 600, max: b ? 520 : 800 });
    if (b) texto(b, 940, y, 38, { peso: 800, lado: 'right', max: 270, cor: '#7df0b5' });
  });

  // recordes recentes: os da semana, ou os últimos 30 dias
  const prs = (s ? s.prs : recordesEntre(somaDias(hoje, -30), hoje)).slice(0, 4);
  caixa(90, 1360, 900, 390, 50, '#ffd23f');
  texto('🏆 Recordes recentes', 140, 1445, 48, { peso: 900, cor: '#2b1f00' });
  if (!prs.length) texto('O próximo está chegando!', 140, 1530, 40, { peso: 600, cor: '#4a3700' });
  prs.forEach((p, i) => {
    const y = 1520 + i * 62;
    texto(p.nome, 140, y, 38, { peso: 600, cor: '#2b1f00', max: 500 });
    texto(marcaSimples(p), 940, y, 38, { peso: 800, cor: '#2b1f00', lado: 'right', max: 290 });
  });
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}

let imagemPronta = null; // { blob, url, nome }
async function compartilhar(tipo, seg = segundaDe(iso())) {
  const treinou = D.historico.some((h) => h.data === iso());
  tipo ||= treinou ? 'treino' : 'semana';
  const blob = await desenharStory(tipo, seg);
  if (!blob) return avisar('Não consegui criar a imagem. Tente de novo.');
  if (imagemPronta) URL.revokeObjectURL(imagemPronta.url);
  imagemPronta = { blob, url: URL.createObjectURL(blob), nome: `dario-bombado-${tipo}-${iso()}.png` };
  const r = await abrirDialogo(`<h2>📤 Compartilhar</h2>
    <img class="story" src="${imagemPronta.url}" width="1080" height="1920" alt="Imagem com suas streaks, ${tipo === 'treino' ? 'o treino de hoje' : 'o resumo da semana'} e recordes recentes">
    ${treinou ? `<div class="abas dupla"><button data-r="treino" aria-pressed="${tipo === 'treino'}">Treino de hoje</button><button data-r="semana" aria-pressed="${tipo === 'semana'}">Semana</button></div>` : ''}
    <button class="btn forte centro" data-a="enviar-imagem">Compartilhar</button><button class="btn centro" data-a="baixar-imagem">Baixar imagem</button>
    <button class="btn centro" data-r="">Fechar</button>`);
  if (r) compartilhar(r, seg);
}

function baixarImagem() {
  const a = Object.assign(document.createElement('a'), { href: imagemPronta.url, download: imagemPronta.nome });
  document.body.append(a); a.click(); a.remove();
  avisarNoDialogo('Imagem baixada. Está na Galeria ou em Downloads.');
}
// O aviso normal fica atrás da janela aberta; este aparece dentro dela
function avisarNoDialogo(txt) {
  const d = $('#dialogo');
  d.querySelector('.aviso-d')?.remove();
  d.querySelector('h2').insertAdjacentHTML('afterend', `<p class="aviso-d" role="status">${esc(txt)}</p>`);
  d.scrollTop = 0;
}

// Abre o compartilhamento do Android (WhatsApp, Instagram...). Se não der, baixa.
async function enviarImagem() {
  const f = new File([imagemPronta.blob], imagemPronta.nome, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  baixarImagem();
}
