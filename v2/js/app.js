// =============================================================================
// APP — monta a tela, lê os campos, chama calcular() e mostra os resultados.
// Para ADICIONAR UM CAMPO: 1) inclua-o em GRUPOS abaixo, 2) valor inicial em
// PADRAO, 3) use-o em calculo.js. A tela e o salvamento se ajustam sozinhos.
// =============================================================================
import * as D from './dados.js';
import { calcular, sugerirPorTempo } from './calculo.js';

const CHAVE = 'simulador-alema-v2';
const dinheiro = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

// Valores iniciais de uma simulação (botão "Zerar")
const PADRAO = {
  periodo: D.PERIODO_PADRAO, cargo: 1, tempo: 0, nivel: 1, quinquenio: 0, reajuste: 0, fg: 0, grat: true,
  decimo: false, parcela: 1, ticket: false, sind: 'nao', depIR: 0, funben: false, depFunben: 0,
  quali: 0, cursos: 0, ferias: false, saude: false, idade: 0, insa: 'nenhum',
  rt0: 0, rt0ir: false, rt0fepa: false, rt1: 0, rt1ir: false, rt1fepa: false,
  rt2: 0, rt2ir: false, rt2fepa: false, isento: 0, descontos: 0,
};

// Campos da tela. t: sel (lista) | num (número) | chk (liga/desliga)
// ops: opções da lista [valor, texto] | s: mostra o valor calculado ao lado
// se: só aparece quando a função devolver true | extra: caixas na mesma linha
const periodoDe = (e) => D.PERIODOS[e.periodo];
const trib = (i) => ({
  k: 'rt' + i, rot: i === 0 ? 'Tributáveis' : '', t: 'num', un: 'R$', step: 0.01, max: 20000,
  extra: [{ k: `rt${i}ir`, rot: 'IR' }, { k: `rt${i}fepa`, rot: 'FEPA' }],
});
const GRUPOS = [
  { titulo: 'Carreira', campos: [
    { k: 'periodo', rot: 'Período', t: 'sel', ops: () => Object.entries(D.PERIODOS).map(([id, p]) => [id, p.rotulo]) },
    { k: 'cargo', rot: 'Cargo', t: 'sel', ops: (e) => D.CARGOS.map((c) => [c.id, periodoDe(e).novoPCCV ? c.nome2 : c.nome]) },
    { k: 'tempo', rot: 'Tempo de serviço', un: 'anos', t: 'num', step: 0.5, max: 100, dica: 'Preenche nível e quinquênio sozinho' },
    { k: 'nivel', rot: 'Classe/nível', t: 'sel', ops: (e) => {
      if (periodoDe(e).novoPCCV) return D.PADROES.map((n, i) => [i + 1, n]);
      const total = Number(e.cargo) === 2 ? D.NIVEIS_CONSULTOR : D.NIVEIS.length;
      return D.NIVEIS.slice(0, total).map((n, i) => [i + 1, n]);
    } },
    { k: 'quinquenio', rot: 'Quinquênio', un: '%', t: 'num', step: 5, max: 35 },
    { k: 'reajuste', rot: 'Reajuste', un: '%', t: 'num', step: 0.5, max: 200 },
    { k: 'fg', rot: 'Função gratificada', t: 'sel', s: 'fg', ops: () => [[0, 'Não'], [1, 'FG-1'], [2, 'FG-2']] },
    { k: 'grat', rot: 'Grat. Legislativa', t: 'chk', s: 'grat', se: (e) => periodoDe(e).gratLeg },
    { k: 'decimo', rot: '13º salário', t: 'chk', s: 'decimo', extra: [] },
    { k: 'parcela', rot: 'Parcela do 13º', t: 'sel', ops: () => [[1, '1ª parcela'], [2, '2ª parcela']], se: (e) => e.decimo },
    { k: 'ticket', rot: 'Ticket alimentação', t: 'chk', s: 'ticket' },
    { k: 'sind', rot: 'Sindicato', t: 'sel', s: 'sindicato', ops: () => [['nao', 'Não filiado'], ['sim', 'Filiado (1%)'], ['sim2', 'Filiado (1,5%)']] },
    { k: 'depIR', rot: 'Dependentes no IR', t: 'num', step: 1, max: 20, s: 'depIR' },
    { k: 'funben', rot: 'Funben', t: 'chk', s: 'funbenTit' },
    { k: 'depFunben', rot: 'Dependentes no Funben', t: 'num', step: 1, max: 20, s: 'funbenDeps', se: (e) => e.funben },
  ] },
  { titulo: 'Auxílios e adicionais', campos: [
    { k: 'quali', rot: 'Qualificação (AQ-I a AQ-IV)', t: 'sel', s: 'aqdiploma', ops: (e) => D.qualiDisponiveis(Number(e.periodo), Number(e.cargo)).map((q) => [q.id, q.nome]) },
    { k: 'cursos', rot: 'Cursos de capacitação (AQ-V)', t: 'num', step: 1, max: 3, s: 'aqcursos' },
    { k: 'ferias', rot: '1/3 de férias', t: 'chk', s: 'ferias' },
    { k: 'saude', rot: 'Auxílio saúde', t: 'chk', s: 'saude' },
    { k: 'idade', rot: 'Faixa etária', t: 'sel', ops: () => D.SAUDE.map((x, i) => [i, x.faixa]), se: (e) => e.saude },
    { k: 'insa', rot: 'Adicional de risco', t: 'sel', s: 'insal', ops: () => D.RISCO.map((r) => [r.id, r.nome]) },
  ] },
  { titulo: 'Outros rendimentos e descontos', campos: [
    { nota: 'Use para consignado, aluguel no contracheque, GECC e similares.' },
    trib(0), trib(1), trib(2),
    { k: 'isento', rot: 'Isentos', t: 'num', un: 'R$', step: 0.01, max: 20000 },
    { k: 'descontos', rot: 'Descontos em folha', t: 'num', un: 'R$', step: 0.01, max: 10000 },
  ] },
];
const CAMPOS = GRUPOS.flatMap((g) => g.campos).filter((c) => c.k);
const SELETORES = CAMPOS.filter((c) => c.t === 'sel');

// Linhas do resumo: [rótulo, campo do resultado, aparece quando]
const RESUMO = [
  //['Vencimento', 'vencimento'], ['Adicionais', 'adicionais'], ['Outros', 'outros'], 
  ['Bruto', 'bruto'],
  //['FEPA', 'fepa'], ['IRRF', 'irrf'], 
  ['Descontos', 'descontos'],
  ['Com 13º', 'comDecimo', (e) => e.decimo], ['Com ticket', 'comTicket', (e) => e.ticket],
];
const DETALHES = [
  ['Rendimentos', (r) => [
    ['Vencimento', r.vencimento], ['Quinquênio', r.quinquenio], ['Função gratificada', r.fg],
    ['Grat. Legislativa', r.grat], ['Insal./Pericul.', r.insal], ['Qualificação (AQ)', r.qualificacao],
    ['Auxílio saúde', r.saude], ['1/3 de férias', r.ferias],
    ['Outros isentos', r.outrosIsentos], ['Outros tributáveis', r.outros - r.outrosIsentos],
    ['Ticket (fora do bruto)', r.ticket], ['13º (parcela)', r.decimo],
  ]],
  ['Descontos', (r) => [
    ['FEPA', r.fepa, true], ['IRRF', r.irrf, true], ['Sindicato', r.sindicato], ['Funben', r.funben],
    ['Outros descontos', r.outrosDescontos],
  ]],
  ['Bases de cálculo', (r) => [
    ['Base IRRF (após deduções)', r.baseIR, true], ['Deduções do IR', r.deducoesIR, true], ['Base FEPA', r.baseFepa, true],
  ]],
];

// ---------------------------------------------------------------- montagem
const opt = ([v, t]) => `<option value="${v}">${t}</option>`;
function controle(c) {
  const un = c.un ? `<span class="un">${c.un}</span>` : '';
  if (c.t === 'sel') return `<select data-k="${c.k}"></select>`;
  if (c.t === 'chk') return `<input type="checkbox" class="chave" data-k="${c.k}" aria-label="${c.rot}">`;
  return `${un}<input type="number" inputmode="decimal" data-k="${c.k}" min="0" max="${c.max}" step="${c.step}" aria-label="${c.rot || 'Valor'}">`;
}
function campoHTML(c) {
  if (c.nota) return `<p class="nota">${c.nota}</p>`;
  const extras = (c.extra || []).map((x) => `<label class="mini"><input type="checkbox" data-k="${x.k}">${x.rot}</label>`).join('');
  const saida = c.s ? '<output class="saida"></output>' : '';
  const dica = c.dica ? `<small>${c.dica}</small>` : '';
  return `<div class="campo ${c.t}" data-campo="${c.k}"><label><span>${c.rot}${dica}</span></label>
    <div class="ctl">${controle(c)}${extras}${saida}</div></div>`;
}
function montarSim(n) {
  const sec = document.createElement('section');
  sec.className = 'sim';
  sec.dataset.n = n;
  sec.innerHTML = `
    <div class="sim-topo"><h2>Simulação ${n}</h2><button type="button" class="leve" data-acao="zerar">Zerar</button></div>
    <div class="resultado">
      <p class="rotulo">Líquido</p><p class="liquido" data-r="liquido"></p>
      <div class="linhas"></div>
      <details class="detalhes"><summary>Detalhamento</summary><div class="det"></div></details>
    </div>
    <form onsubmit="return false">${GRUPOS.map((g, i) =>
      `<details class="grupo" ${i < 2 ? 'open' : ''}><summary>${g.titulo}</summary>${g.campos.map(campoHTML).join('')}</details>`).join('')}</form>`;
  return sec;
}

// ---------------------------------------------------------------- estado
const formDe = (sec) => sec.querySelector('form');
function ler(sec) {
  const e = {};
  formDe(sec).querySelectorAll('[data-k]').forEach((el) => { e[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
  return e;
}
function escrever(sec, e) {
  formDe(sec).querySelectorAll('[data-k]').forEach((el) => {
    if (!(el.dataset.k in e)) return;
    if (el.type === 'checkbox') el.checked = !!e[el.dataset.k]; else el.value = e[el.dataset.k];
  });
}
// Atualiza listas que dependem de outros campos (cargo, nível, qualificação...)
function sincronizar(sec, e) {
  const form = formDe(sec);
  for (const c of SELETORES) {
    if (!c.ops) continue;
    const el = form.querySelector(`select[data-k="${c.k}"]`);
    const ops = c.ops(e).map(([v, t]) => [String(v), t]);
    const assinatura = JSON.stringify(ops);
    if (el.dataset.sig !== assinatura) { el.innerHTML = ops.map(opt).join(''); el.dataset.sig = assinatura; }
    const atual = String(e[c.k]);
    const valido = ops.find(([v]) => v === atual) || ops.filter(([v]) => Number(v) <= Number(atual)).pop() || ops[0];
    el.value = valido[0];
    e[c.k] = valido[0];
  }
  for (const c of CAMPOS) if (c.se) form.querySelector(`[data-campo="${c.k}"]`).hidden = !c.se(e);
}

// ---------------------------------------------------------------- tela
const sims = {};
const resultados = {};
function pintar(sec, e, r) {
  sec.querySelectorAll('[data-r="liquido"]').forEach((el) => { el.textContent = dinheiro(r.liquido); });
  sec.querySelectorAll('[data-campo]').forEach((div) => {
    const c = CAMPOS.find((x) => x.k === div.dataset.campo);
    const out = div.querySelector('.saida');
    if (out && c.s) out.textContent = dinheiro(r[c.s]);
  });
  sec.querySelector('.linhas').innerHTML = RESUMO.filter(([, , quando]) => !quando || quando(e))
    .map(([rot, k]) => `<div><span>${rot}</span><b>${dinheiro(r[k])}</b></div>`).join('');
  sec.querySelector('.det').innerHTML = DETALHES.map(([titulo, itens]) =>
    `<h4>${titulo}</h4>` + itens(r).filter(([, v, sempre]) => sempre || v > 0)
      .map(([rot, v]) => `<div><span>${rot}</span><b>${dinheiro(v)}</b></div>`).join('')).join('');
}
function comparar() {
  const [a, b] = [resultados[1]?.liquido ?? 0, resultados[2]?.liquido ?? 0];
  const dif = b - a;
  document.getElementById('liq1').textContent = dinheiro(a);
  document.getElementById('liq2').textContent = dinheiro(b);
  const dEl = document.getElementById('dif');
  dEl.textContent = (dif > 0 ? '+' : '') + dinheiro(dif);
  dEl.className = dif > 0 ? 'pos' : dif < 0 ? 'neg' : '';
  document.getElementById('difPct').textContent = a ? `${(dif / a * 100).toFixed(2).replace('.', ',')}% (Líq. 2 = ${(b / a * 100).toFixed(0)}% do 1)` : '—';
}
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify({ 1: ler(sims[1]), 2: ler(sims[2]) })); } catch { /* sem armazenamento: tudo bem */ }
}
function atualizar(n, origem) {
  const sec = sims[n];
  const e = ler(sec);
  sincronizar(sec, e);
  if (origem === 'tempo' && e.tempo !== '') {
    Object.assign(e, sugerirPorTempo(Number(e.periodo), Number(e.cargo), parseFloat(e.tempo)));
    escrever(sec, e);
    sincronizar(sec, e);
  }
  const r = calcular(e);
  resultados[n] = r;
  pintar(sec, e, r);
  comparar();
  salvar();
}
function definir(n, e) { escrever(sims[n], e); sincronizar(sims[n], e); escrever(sims[n], e); atualizar(n); }

// ---------------------------------------------------------------- início
function iniciar() {
  let salvo = {};
  try { salvo = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch { /* ignora */ }
  const main = document.getElementById('sims');
  for (const n of [1, 2]) {
    sims[n] = montarSim(n);
    main.append(sims[n]);
    sims[n].addEventListener('input', (ev) => ev.target.dataset.k && atualizar(n, ev.target.dataset.k));
    sims[n].querySelector('[data-acao="zerar"]').addEventListener('click', () => definir(n, { ...PADRAO }));
    definir(n, { ...PADRAO, ...(salvo[n] || {}) });
  }
  document.getElementById('ferramentas').addEventListener('click', (ev) => {
    const acao = ev.target.dataset.acao;
    if (!acao) return;
    const [a, b] = [ler(sims[1]), ler(sims[2])];
    if (acao === 'baixo') definir(2, a);
    if (acao === 'cima') definir(1, b);
    if (acao === 'inverter') { definir(1, b); definir(2, a); }
  });
  document.querySelectorAll('.abas button').forEach((bt) => bt.addEventListener('click', () => {
    document.body.dataset.sim = bt.dataset.sim;
    document.querySelectorAll('.abas button').forEach((x) => x.setAttribute('aria-pressed', x === bt));
  }));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
iniciar();
