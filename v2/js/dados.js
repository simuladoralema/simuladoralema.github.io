// =============================================================================
// DADOS — tudo que muda com o tempo (reajustes, tabelas de IR, FEPA...) fica
// AQUI. Para atualizar valores, em geral você só mexe neste arquivo.
// =============================================================================

// ---- Vencimento-base (cargo de maior nível, nível 1) ------------------------
const base2024 = 17789.66;
const base2025 = base2024 * 1.217 * 1.04;
const base2026 = base2025 * 1.061 * 1.04 * 1.01;
const base2027 = base2026 * 1.05 * 1.04;

// ---- Fator do Adicional de Qualificação (AQ) --------------------------------
const aq2025 = 1.19;
const aq2026 = aq2025 * 1.04 * 1.01;
const aq2027 = aq2026 * 1.04;

// ---- Períodos (aparecem no seletor "Período") --------------------------------
// base: vencimento-base | aq: fator do AQ | fg: [sem, FG-1, FG-2]
// ticket: valor do ticket | gratLeg: tem Grat. Legislativa? | irRegra: tabela do IR
// novoPCCV: usa a proposta de 12 níveis (A1..D3) em vez dos 10 níveis (A1..C4)
// Para criar um período novo, copie um bloco e use o próximo número.
export const PERIODOS = {
  1: { rotulo: 'Anterior (até abril/2025)', base: base2024, aq: 1, fg: [0, 1439.25, 0], ticket: 1400, gratLeg: true, irRegra: 'antiga', novoPCCV: false },
  2: { rotulo: '2025 (até abril/2026)', base: base2025, aq: aq2025, fg: [0, 1945.86, 1496.82], ticket: 1400, gratLeg: true, irRegra: 'nova', novoPCCV: false },
  3: { rotulo: '2026 (2025 + 6,1% + 5%)', base: base2026, aq: aq2026, fg: [0, 2023.70, 1556.69], ticket: 1500, gratLeg: true, irRegra: 'nova', novoPCCV: false },
  4: { rotulo: '2027 (a partir de maio/2027: 2026 + 5% + 5%)', base: base2027, aq: aq2027, fg: [0, 2104.64, 1618.96], ticket: 1500, gratLeg: false, irRegra: 'nova', novoPCCV: true },
};
export const PERIODO_PADRAO = 3;

// ---- Cargos ------------------------------------------------------------------
// correl: proporção do vencimento-base | nome2: nome na proposta de 2027
export const CARGOS = [
  { id: -1, nome: 'Auxiliar Legislativo Operacional', nome2: 'Auxiliar Legislativo', correl: 0.096243475 },
  { id: 0, nome: 'Assistente Legislativo Administrativa', nome2: 'Técnico Legislativo', correl: 0.2341963333 },
  { id: 1, nome: 'Técnico de Gestão Administrativa', nome2: 'Analista Legislativo', correl: 0.51129858 },
  { id: 2, nome: 'Consultor Legislativo Especial', nome2: 'Consultor Legislativo', correl: 1 },
];

// ---- Níveis -------------------------------------------------------------------
export const NIVEIS = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'C4'];
export const NIVEIS_CONSULTOR = 9; // Consultor (até 2026) vai só até C3
export const PADROES = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'D1', 'D2', 'D3'];
export const PASSO_NIVEL = 1.025; // cada nível = +2,5%
export const PASSO_PCCV = 0.03; // proposta 2027: +3% por padrão...
export const PASSO_PCCV_CLASSE = 0.05; // ...e +5% ao mudar de classe
export const MUDA_CLASSE_APOS = [3, 6, 9]; // A3→B1, B3→C1, C3→D1

// Tempo de serviço mínimo (anos) para cada nível, em ordem (nível 1, 2, 3...).
export const TEMPO_NIVEL = [0, 3, 5.5, 8, 10.5, 13, 15.5, 18, 20.5, 23];
export const TEMPO_PADRAO = [0, 3, 5, 7, 10, 12, 14, 17, 19, 21, 24, 26];

// ---- Adicional de Qualificação (valores base, antes do fator aq) -------------
export const QUALI = [
  { id: 0, nome: 'Exigência mínima', valor: 0 },
  { id: 1, nome: 'Graduação', valor: 350 },
  { id: 2, nome: 'Especialização', valor: 550 },
  { id: 3, nome: 'Mestrado', valor: 750 },
  { id: 4, nome: 'Doutorado', valor: 950 },
];
export const VALOR_CURSO = 200; // por curso (máx. 3)
// Quais títulos existem para cada cargo/período:
export function qualiDisponiveis(periodo, cargo) {
  if (cargo >= 1) return QUALI.filter((q) => q.id !== 1); // Técnico de Gestão e Consultor não têm "Graduação"
  return periodo <= 1 ? QUALI.filter((q) => q.id <= 1) : QUALI;
}

// ---- Outros adicionais --------------------------------------------------------
export const SAUDE = [ // auxílio saúde por faixa etária
  { faixa: '0-18', valor: 100 }, { faixa: '19-25', valor: 200 }, { faixa: '26-35', valor: 300 },
  { faixa: '36-45', valor: 510.22 }, { faixa: '46+', valor: 800 },
];
export const RISCO = [ // insalubridade / periculosidade (% do vencimento)
  { id: 'nenhum', nome: 'Nenhum', pct: 0 },
  { id: 'i20', nome: 'Insalubridade (20%)', pct: 0.2 },
  { id: 'i30', nome: 'Insalubridade (30%)', pct: 0.3 },
  { id: 'i40', nome: 'Insalubridade (40%)', pct: 0.4 },
  { id: 'p30', nome: 'Periculosidade (30%)', pct: 0.3 },
];
export const GRAT_LEG = 0.05; // sobre (vencimento + quinquênio)
export const SINDICATO = { nao: 0, sim: 0.01, sim2: 0.015 };
export const FUNBEN = { titular: 0.03, porDependente: 0.01 };
// Valor já pago na 1ª parcela do 13º de 2025 (usado só no período 2)
export const DECIMO_1A_PARCELA_2025 = 6044.01;

// ---- Imposto de Renda ----------------------------------------------------------
// Faixas: [limite superior, alíquota, parcela a deduzir]
export const IR = {
  descontoSimplificado: 607.2,
  porDependente: 189.59,
  antiga: [
    [2228.65, 0, 0], [2826.65, 0.075, 169.44], [3751.05, 0.15, 381.44],
    [4664.68, 0.225, 662.77], [Infinity, 0.275, 896.0],
  ],
  nova: [
    [2428.8, 0, 0], [2826.65, 0.075, 182.16], [3751.05, 0.15, 394.16],
    [4664.68, 0.225, 675.49], [Infinity, 0.275, 908.73],
  ],
  isencaoAte: 5000, // renda bruta até aqui: isento
  reducaoAte: 7350, // entre isencaoAte e este valor: há redução
  reducaoConst: 978.62,
  reducaoCoef: 0.133145, // redução = const − coef × renda bruta
};

// ---- Previdência (FEPA) ----------------------------------------------------------
export const FEPA = {
  faixas: [ // [limite superior, alíquota]
    [1621.0, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14],
    [14514.3, 0.145], [29028.57, 0.165], [56605.73, 0.19],
  ],
  acima: 0.22,
};
