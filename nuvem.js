'use strict';

// Endereço do seu projeto no Firebase. Estes dois valores são públicos por natureza:
// quem protege os dados é o seu login, junto com as regras do banco.
// Vazio = sincronização desligada.
const NUVEM = { projeto: 'dario-apps-daf0b', chave: 'AIzaSyBx_gF8eLXoqD8bF3-4QpHI_EMjqnAo9Hw' };

// Como os dados deste app viram registros na nuvem (usado por sync.js)
const MOLDE = {
  nome: 'treino',
  chave: 'meu-treino-dados',   // o mesmo valor de CHAVE
  outro: ['../DARIO-FIT/', '../fit/'],
  listas: { historico: 'id', corpo: 'data' },
  mapas: ['treinos', 'corridas', 'medalhas', 'alternativas', 'rascunhos'],
  conjuntos: ['congelados', 'provas'],
  campos: ['modo', 'descanso', 'resumoVisto'],
  // O resumo que o Dario Fit lê também viaja, para ele acertar sem você abrir este app
  depois: async (uid, token) => {
    publicarComum();
    const c = lerJson(CHAVE_COMUM), n = lerNotas(uid);
    if (!c || !n) return;
    delete c.ultimaAtualizacao;
    const h = resumoDe(c);
    if (n.comum === h) return;
    await pedir(`${URL_BANCO()}:commit`, { writes: [escrita(uid, 'comum', c, Date.now(), false)] }, token);
    const m = lerNotas(uid);
    if (m) { m.comum = h; guardarNotas(m); }
  },
};
