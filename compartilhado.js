'use strict';

/* ============================================================
   CONEXÃO COM O DARIO FIT
   Deixa um resumo numa chave separada do localStorage, que o app
   de dieta lê. Aqui só se escreve: nada volta para os seus dados.
   ============================================================ */
const CHAVE_COMUM = 'dario_shared';

function publicarComum() {
  try {
    const hoje = iso(), b = base();
    const pesos = D.corpo.filter((c) => c.peso !== null).map((c) => ({ data: c.data, v: c.peso })), ult = pesos.at(-1), rec = recentes(pesos, 14, 35);
    const doDia = (data) => {
      const prog = agenda(data).map((x) => x.id);
      // num dia de descanso em que você treinou, vale o que foi feito
      const feitos = ['treino', 'corrida'].flatMap((t) => [...(b.porDia[data]?.[t] || [])]).filter((id) => D.treinos[id] || D.corridas[id]);
      const ids = data === hoje && escolha?.data === hoje ? escolha.ids : prog.length ? prog : feitos;
      const tipos = ids.map(tipoDe);
      return { tipo: ['treino', 'corrida'].filter((t) => tipos.includes(t)).join('+') || 'descanso', nome: ids.map(nomeDe).join(' + ') || 'Descanso', prova: ehProva(data) };
    };
    // agenda da semana passada e das próximas 4, para a dieta acertar mesmo sem abrir este app
    const dias = {};
    for (let i = -7; i <= 28; i++) { const d = somaDias(hoje, i); dias[d] = doDia(d); }
    localStorage.setItem(CHAVE_COMUM, JSON.stringify({
      pesoAtualKg: ult ? ult.v : null, pesoData: ult ? ult.data : '', ritmoKgMes: rec ? ritmo(rec) : null,
      alturaCm: Math.round(ALTURA_M * 100), ultimaAtualizacao: new Date().toISOString(),
      hojeTipo: dias[hoje].tipo, hojeNome: dias[hoje].nome, modoProva: ehProva(hoje), streakDiaria: sequencias().dia, dias,
    }));
  } catch (e) { /* o app de treino funciona igual sem isso */ }
}
