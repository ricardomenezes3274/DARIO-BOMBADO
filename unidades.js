'use strict';

/* ============================================================
   UNIDADES: Modo EUA (lbs, mph, milhas) e Modo Brasil (kg, km/h, km)
   Por dentro tudo é salvo em lbs, mph e milhas, sem arredondar.
   Só o que aparece na tela é convertido.
   ============================================================ */
const KG_POR_LB = 0.45359237, KM_POR_MI = 1.609344;

const br = () => D.modo === 'br';
const uCarga = () => (br() ? 'kg' : 'lbs');
const uVel = () => (br() ? 'km/h' : 'mph');
const uDist = () => (br() ? 'km' : 'mi');

const telaCarga = (lbs) => (br() ? lbs * KG_POR_LB : lbs);
const telaVel = (mph) => (br() ? mph * KM_POR_MI : mph);   // também serve para distância
const baseCarga = (v) => (br() ? v / KG_POR_LB : v);
const baseVel = (v) => (br() ? v / KM_POR_MI : v);

// "Redondo" = tem no máximo 2 casas, ou seja, foi digitado nesta unidade
const redondo = (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;

// Carga digitada nesta unidade aparece como foi digitada.
// Carga convertida é arredondada (2,5 lbs ou 1 kg) e traz o valor exato junto.
function cargaNaTela(lbs) {
  const x = telaCarga(lbs);
  if (redondo(x)) return { v: Math.round(x * 100) / 100, exato: null };
  const passo = br() ? 1 : 2.5, r = Math.round(x / passo) * passo;
  return r ? { v: r, exato: x } : { v: r1(x), exato: null };
}
function txtCarga(lbs) {
  const c = cargaNaTela(lbs);
  return `${fmt(c.v, 2)} ${uCarga()}${c.exato === null ? '' : ` <i class="exato">(${fmt(c.exato)})</i>`}`;
}
const txtVel = (mph) => { const t = telaVel(mph).toFixed(1); return `${br() ? t.replace('.', ',') : t} ${uVel()}`; };
const txtDist = (mi) => `${fmt(telaVel(mi), telaVel(mi) < 100 ? 2 : 0)} ${uDist()}`;

/* Compara duas cargas em lbs: positivo se b é maior que a, 0 se é a mesma.
   Uma carga anotada em kg e outra em lbs nunca batem certinho, então
   diferenças menores que o arredondamento contam como a mesma carga. */
function comparaCarga(a, b) {
  const d = b - a, outraUnidade = redondo(a) !== redondo(b);
  return Math.abs(d) < (outraUnidade ? 1.25 : 0.01) ? 0 : d;
}
// Mesma ideia para as velocidades da esteira
const comparaVel = (a, b) => (Math.abs(b - a) < 0.05 ? 0 : b - a);

function cartaoUnidades() {
  const op = (v, nome, det) => `<button data-a="modo" data-v="${v}" aria-pressed="${D.modo === v}"><b>${nome}</b><small>${det}</small></button>`;
  return `<section class="card"><h2>🌎 Unidades</h2><p class="suave">O histórico e os gráficos são convertidos, nada se perde.</p>
    <div class="abas dupla">${op('eua', 'Modo EUA', 'lbs, mph, milhas')}${op('br', 'Modo Brasil', 'kg, km/h, km')}</div></section>`;
}
