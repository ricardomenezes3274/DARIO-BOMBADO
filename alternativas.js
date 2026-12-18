'use strict';

/* ============================================================
   MÁQUINA OCUPADA: alternativas que trabalham o mesmo músculo
   Para mudar as sugestões, edite as listas abaixo.
   ============================================================ */
const semAcento = (s) => simples(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// [músculo, como reconhecer o exercício pelo nome, alternativas]
const MUSCULOS = [
  ['Abdômen', /abdominal|elevacao de pernas|prancha/, ['Abdominal polia/máquina', 'Elevação de pernas', 'Abdominal infra no banco', 'Prancha com peso', 'Abdominal no solo']],
  ['Posterior de coxa', /flexora|stiff|posterior/, ['Cadeira flexora', 'Mesa flexora', 'Flexora em pé', 'Stiff com halteres']],
  ['Extensora', /extensora/, ['Cadeira extensora', 'Extensora unilateral', 'Agachamento sissy', 'Afundo com halteres']],
  ['Adutores', /adduction|adutor/, ['Hip adduction', 'Adução na polia', 'Agachamento sumô']],
  ['Glúteo médio', /abduction|abdutor/, ['Hip abduction', 'Abdução na polia', 'Abdução com elástico']],
  ['Panturrilha', /pantur/, ['Panturrilha em pé', 'Panturrilha sentado', 'Panturrilha no leg press', 'Panturrilha no smith']],
  ['Quadríceps e glúteo', /leg press|hack|agacha|afundo|bulgaro/, ['Leg press', 'Seated leg press', 'Hack', 'Agachamento no smith', 'Agachamento livre', 'Agachamento búlgaro']],
  ['Trapézio', /encolhimento|trapezio/, ['Encolhimento halteres', 'Encolhimento com barra', 'Encolhimento no smith', 'Encolhimento na polia']],
  ['Ombro lateral', /lateral/, ['Elevação lateral', 'Elevação lateral na polia', 'Elevação lateral máquina', 'Remada alta']],
  ['Ombro', /shoulder|desenvolvimento|arnold|ombro/, ['Shoulder press', 'Desenvolvimento halteres', 'Desenvolvimento no smith', 'Desenvolvimento Arnold']],
  ['Bíceps', /biceps|rosca/, ['Bíceps', 'Bíceps polia', 'Rosca direta', 'Rosca alternada', 'Rosca martelo', 'Rosca Scott']],
  ['Tríceps', /triceps|mergulho/, ['Tríceps polia', 'Tríceps corda', 'Tríceps francês', 'Tríceps testa', 'Mergulho máquina']],
  ['Peito isolado', /crossover|crucifixo|peck/, ['Crossover', 'Peck deck', 'Crucifixo halteres', 'Crucifixo inclinado']],
  ['Peito', /supino|chest|flexao/, ['Chest press', 'Supino máquina', 'Supino halteres', 'Supino reto', 'Supino inclinado halteres', 'Supino no smith', 'Flexão de braço']],
  ['Costas (puxada)', /puxada|barra fixa|pulldown/, ['Puxada alta', 'Puxada triângulo', 'Puxada supinada', 'Barra fixa assistida', 'Pulldown na polia']],
  ['Costas (remada)', /remada|serrote/, ['Remada pegada neutra', 'Remada serrote', 'Remada baixa polia', 'Remada máquina', 'Remada curvada']],
];
const musculoDe = (nome) => MUSCULOS.find((m) => m[1].test(semAcento(nome)));

// As personalizadas ficam guardadas por músculo (ou pelo nome, se o app não reconhecer)
const chaveAlternativa = (nome) => musculoDe(nome)?.[0] || simples(nome);

function alternativasDe(tid, e) {
  const orig = e.subst || e.nome, usados = new Set([simples(orig), ...itensDe(tid).map((x) => simples(x.nome))]);
  const minhas = D.alternativas[chaveAlternativa(orig)] || [];
  const lista = [...(musculoDe(orig)?.[2] || []), ...minhas];
  return lista.filter((n, i) => !usados.has(simples(n)) && lista.findIndex((x) => simples(x) === simples(n)) === i)
    .map((nome) => ({ nome, minha: minhas.includes(nome) }));
}

async function maquinaOcupada(tid, eid) {
  const e = acharEx(tid, eid), orig = e.subst || e.nome, k = chaveAlternativa(orig), m = musculoDe(orig);
  const lista = alternativasDe(tid, e);
  const r = await abrirDialogo(`<h2>🔄 ${esc(orig)} ocupado?</h2><p>${m ? `Alternativas para ${esc(m[0].toLowerCase())}. ` : ''}O histórico da alternativa fica separado.</p>
    ${e.subst ? `<button class="btn ok centro" data-r="voltar">Voltar para ${esc(orig)}</button>` : ''}
    ${lista.map((a, i) => {
    const u = ultimaVez({ id: '', nome: a.nome }), c = u ? cargaMax(u.series) : 0;
    return `<div class="alt"><button class="btn" data-r="u${i}"><span>${icone(a.nome)} ${esc(a.nome)}</span><small>${c ? txtCarga(c) : u ? 'já feito' : ''}</small></button>${a.minha ? `<button class="x" data-r="x${i}" aria-label="Apagar ${esc(a.nome)} da lista">✕</button>` : ''}</div>`;
  }).join('')}
    <label>Outra alternativa<input type="text" id="alt-nova" maxlength="60" autocomplete="off" placeholder="ex.: Supino articulado"></label>
    <button class="btn forte centro" data-r="nova">Adicionar e usar</button>
    <button class="btn centro" data-r="">Cancelar</button>`);
  if (!r) return;
  if (r[0] === 'x') {
    const nome = lista[+r.slice(1)].nome;
    D.alternativas[k] = D.alternativas[k].filter((n) => n !== nome);
    salvar();
    return maquinaOcupada(tid, eid);
  }
  const base = e.orig || e.id, d = rascunho(tid);
  if (r === 'voltar') delete d.trocas[base];
  else {
    const nome = r === 'nova' ? $('#alt-nova').value.trim() : lista[+r.slice(1)].nome;
    if (!nome) return avisar('Escreva o nome da alternativa.');
    if (itensDe(tid).some((x) => simples(x.nome) === simples(nome)) || simples(nome) === simples(orig)) return avisar('Esse exercício já está no treino de hoje.');
    if (r === 'nova' && !lista.some((a) => simples(a.nome) === simples(nome))) (D.alternativas[k] ||= []).push(nome);
    const id = `alt:${base}:${semAcento(nome)}`;
    d.alts[id] = { base, nome };
    d.trocas[base] = id;
  }
  if (!salvar()) return;
  desenhar();
  avisar(r === 'voltar' ? `De volta ao ${orig}.` : `Hoje: ${acharEx(tid, d.trocas[base]).nome}`, 'bom');
}
