// =============================================================================
// CÁLCULO — funções puras: recebem os campos preenchidos e devolvem os valores.
// Não mexem na tela. Se uma REGRA mudar (não só um valor), é aqui.
// =============================================================================
import * as D from './dados.js';

const num = (v) => parseFloat(v) || 0;
const arred = (v) => Math.round(v * 100) / 100;
const trunca = (v) => Math.floor(v * 100 + 1e-9) / 100;

export function calcularFepa(base) {
  let total = 0, anterior = 0;
  for (const [teto, aliq] of D.FEPA.faixas) {
    if (base > anterior) total += trunca((Math.min(base, teto) - anterior) * aliq);
    anterior = teto;
  }
  if (base > anterior) total += trunca((base - anterior) * D.FEPA.acima);
  return trunca(total);
}

export function calcularIR(regra, rendaBruta, deducoes) {
  const liquida = rendaBruta - deducoes;
  const imposto = (tabela) => {
    const [, aliq, deduzir] = tabela.find(([limite]) => liquida <= limite);
    return liquida * aliq - deduzir;
  };
  if (regra === 'antiga') return arred(imposto(D.IR.antiga));
  if (rendaBruta <= D.IR.isencaoAte) return 0;
  if (rendaBruta > D.IR.reducaoAte) return arred(liquida * 0.275 - 908.73);
  const reducao = D.IR.reducaoConst - D.IR.reducaoCoef * rendaBruta;
  return arred(Math.max(0, imposto(D.IR.nova) - reducao));
}

// Proposta 2027: +3% por padrão, +5% quando muda de classe.
function vencimentoPCCV(base, nivel, correl) {
  let valor = base * correl;
  for (let n = 1; n < nivel; n++) {
    valor += valor * (D.MUDA_CLASSE_APOS.includes(n) ? D.PASSO_PCCV_CLASSE : D.PASSO_PCCV);
  }
  return valor;
}

// Dado o tempo de serviço, devolve { nivel, quinquenio } sugeridos.
export function sugerirPorTempo(periodo, cargo, tempo) {
  const tabela = D.PERIODOS[periodo].novoPCCV ? D.TEMPO_PADRAO : D.TEMPO_NIVEL;
  let nivel = tabela.filter((min) => tempo >= min).length;
  if (!D.PERIODOS[periodo].novoPCCV && cargo === 2) nivel = Math.min(nivel, D.NIVEIS_CONSULTOR);
  return { nivel: Math.max(1, nivel), quinquenio: Math.min(35, Math.floor(tempo / 5) * 5) };
}

export function calcular(e) {
  const periodo = D.PERIODOS[e.periodo];
  const cargo = D.CARGOS.find((c) => c.id === Number(e.cargo));
  const nivel = num(e.nivel) || 1;

  // --- Vencimento ---
  let vencimento = periodo.novoPCCV
    ? vencimentoPCCV(periodo.base, nivel, cargo.correl)
    : cargo.correl * Math.ceil(periodo.base * Math.pow(D.PASSO_NIVEL, nivel - 1) * 100) / 100;
  vencimento *= 1 + num(e.reajuste) / 100;

  const fg = periodo.fg[num(e.fg)] || 0;
  const quinquenio = (num(e.quinquenio) / 100) * vencimento;
  const grat = periodo.gratLeg && e.grat ? (vencimento + quinquenio) * D.GRAT_LEG : 0;
  const insal = (D.RISCO.find((r) => r.id === e.insa)?.pct || 0) * vencimento;
  const saude = e.saude ? D.SAUDE[num(e.idade)].valor : 0;

  // --- Qualificação ---
  const aqdiploma = (D.QUALI.find((q) => q.id === num(e.quali))?.valor || 0) * periodo.aq;
  const aqcursos = num(e.cursos) * D.VALOR_CURSO * periodo.aq;
  const qualificacao = aqdiploma + aqcursos;

  const adicionais = qualificacao + grat + insal + quinquenio + saude;
  const remuneracao = vencimento + adicionais + fg;

  // --- Outros rendimentos ---
  const rt = [0, 1, 2].map((i) => ({ v: num(e['rt' + i]), ir: !!e['rt' + i + 'ir'], fepa: !!e['rt' + i + 'fepa'] }));
  const outrosTrib = rt.reduce((s, r) => s + r.v, 0);
  const outrosIsentos = num(e.isento);
  const ferias = e.ferias ? remuneracao / 3 : 0;
  const outrosTribIR = rt.filter((r) => r.ir).reduce((s, r) => s + r.v, 0) + ferias;
  const outrosTribFepa = rt.filter((r) => r.fepa).reduce((s, r) => s + r.v, 0);

  // --- Descontos ---
  const sindicato = vencimento * (D.SINDICATO[e.sind] || 0);
  const baseFepa = remuneracao - grat - saude + outrosTribFepa;
  const fepa = calcularFepa(baseFepa);
  const depIR = arred(num(e.depIR) * D.IR.porDependente);

  const funbenTit = e.funben ? vencimento * D.FUNBEN.titular : 0;
  const funbenDeps = e.funben ? vencimento * arred(num(e.depFunben) * D.FUNBEN.porDependente) : 0;
  const funben = funbenTit + funbenDeps;

  const deducoesIR = Math.max(fepa + funben + depIR + saude, D.IR.descontoSimplificado);
  const baseIRBruta = remuneracao + outrosTribIR;
  const irrf = calcularIR(periodo.irRegra, baseIRBruta, deducoesIR);
  const outrosDescontos = num(e.descontos);
  const descontos = irrf + funben + fepa + sindicato + outrosDescontos;

  // --- Totais ---
  const bruto = remuneracao + outrosTrib + outrosIsentos + ferias;
  const liquido = bruto - descontos;
  const ticket = e.ticket ? periodo.ticket : 0;

  let decimo = 0;
  if (e.decimo) {
    if (num(e.parcela) === 1) decimo = remuneracao / 2;
    else if (num(e.periodo) === 2) decimo = remuneracao - descontos - D.DECIMO_1A_PARCELA_2025;
    else decimo = remuneracao / 2 - descontos;
  }

  return {
    vencimento, fg, quinquenio, grat, insal, saude, aqdiploma, aqcursos, qualificacao, adicionais,
    ferias, ticket, outros: outrosTrib + outrosIsentos, outrosIsentos, outrosTribIR,
    sindicato, baseFepa, fepa, depIR, funbenTit, funbenDeps, funben, deducoesIR,
    baseIRBruta, baseIR: baseIRBruta - deducoesIR, irrf, outrosDescontos, descontos,
    bruto, liquido, decimo, comDecimo: liquido + decimo, comTicket: liquido + ticket + decimo,
  };
}
