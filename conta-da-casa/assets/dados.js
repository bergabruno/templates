/* Conta da Casa: dados de exemplo. Único lugar com dados. Nenhum total aqui. */
(function (g) {
  var CC = g.CC = g.CC || {};

  CC.HOJE = '2027-01-07'; // quinta-feira

  function res(id, imovel, entrada, saida, hospede, canal, diarias, limpeza, taxa, recebidaEm) {
    return { id: id, imovel: imovel, entrada: entrada, saida: saida, hospede: hospede, canal: canal,
      diarias: diarias, limpeza: limpeza, taxa: taxa, recebidaEm: recebidaEm || null };
  }
  function desp(id, imovel, categoria, descricao, valor, data, pagaPor, ocorrencia) {
    return { id: id, imovel: imovel, categoria: categoria, descricao: descricao, valor: valor,
      data: data, pagaPor: pagaPor, ocorrencia: ocorrencia || null };
  }

  CC.dados = {
    pessoas: {
      helena: { id: 'helena', nome: 'Helena Prado', primeiro: 'Helena', iniciais: 'HP', papel: 'dono', rotulo: 'dona' },
      caio: { id: 'caio', nome: 'Caio Menezes', primeiro: 'Caio', iniciais: 'CM', papel: 'gerenciador', rotulo: 'gerenciador' },
      livia: { id: 'livia', nome: 'Lívia Rocha', primeiro: 'Lívia', iniciais: 'LR', papel: 'ambos', rotulo: 'dona e gerenciadora' },
      otavio: { id: 'otavio', nome: 'Otávio Lemos', primeiro: 'Otávio', iniciais: 'OL', papel: 'dono', rotulo: 'dono' }
    },

    /* adm: quem administra (null = o próprio dono). comissao em % sobre as diárias. */
    imoveis: [
      { id: 'mirante', apelido: 'Mirante 204', dono: 'helena', adm: 'caio', comissao: 20, tipo: 'temporada' },
      { id: 'jardim', apelido: 'Jardim 31', dono: 'helena', adm: 'caio', comissao: 20, tipo: 'temporada' },
      { id: 'cais', apelido: 'Cais 08', dono: 'helena', adm: null, comissao: 0, tipo: 'anual',
        contrato: { valor: 2400, diaVencimento: 5 } },
      { id: 'patio', apelido: 'Pátio 22', dono: 'otavio', adm: 'caio', comissao: 20, tipo: 'temporada' },
      { id: 'quintal', apelido: 'Quintal 7', dono: 'otavio', adm: 'livia', comissao: 18, tipo: 'temporada' },
      { id: 'varanda', apelido: 'Varanda 15', dono: 'livia', adm: null, comissao: 0, tipo: 'temporada' }
    ],

    /* Combinado entre dono e gerenciador. limpeza: quem fica com a taxa de limpeza. */
    vinculos: [
      { id: 'helena-caio', dono: 'helena', gerenciador: 'caio', comissao: 20, diaRepasse: 10,
        limpeza: 'gerenciador', limiteGasto: 300, imoveis: ['mirante', 'jardim'], situacao: 'ativo' },
      { id: 'otavio-caio', dono: 'otavio', gerenciador: 'caio', comissao: 20, diaRepasse: 10,
        limpeza: 'gerenciador', limiteGasto: 300, imoveis: ['patio'], situacao: 'ativo' },
      { id: 'otavio-livia', dono: 'otavio', gerenciador: 'livia', comissao: 18, diaRepasse: 10,
        limpeza: 'gerenciador', limiteGasto: 300, imoveis: ['quintal'], situacao: 'ativo' }
    ],

    /* diarias / limpeza / taxa da plataforma. recebidaEm null = ainda não recebida. */
    reservas: [
      res('r1', 'mirante', '2026-12-04', '2026-12-08', 'Bia', 'Airbnb', 1600, 160, 240, '2026-12-05'),
      res('r2', 'mirante', '2026-12-26', '2027-01-02', 'Davi', 'WhatsApp', 4200, 160, 0, '2026-12-26'),
      res('r3', 'jardim', '2026-12-11', '2026-12-14', 'Nina', 'Booking', 1050, 140, 150, '2026-12-11'),
      res('r4', 'jardim', '2026-12-18', '2026-12-23', 'Ugo', 'Indicação', 1900, 140, 0, '2026-12-18'),
      res('r5', 'mirante', '2027-01-05', '2027-01-09', 'Iara', 'Airbnb', 2000, 160, 300, '2027-01-06'),
      res('r6', 'mirante', '2027-01-15', '2027-01-20', 'Léo', 'WhatsApp', 2500, 160, 0, null),
      res('r7', 'jardim', '2027-01-07', '2027-01-10', 'Téo', 'Booking', 1200, 140, 180, null),
      res('r8', 'jardim', '2027-01-22', '2027-01-25', 'Mel', 'Indicação', 1050, 140, 0, null),
      res('r9', 'patio', '2027-01-02', '2027-01-07', 'Rui', 'WhatsApp', 2250, 150, 0, '2027-01-02'),
      res('r10', 'patio', '2026-12-12', '2026-12-17', 'Gil', 'Airbnb', 1500, 150, 225, '2026-12-13'),
      res('r11', 'quintal', '2026-12-20', '2026-12-24', 'Noa', 'WhatsApp', 1000, 120, 0, '2026-12-20'),
      res('r12', 'quintal', '2027-01-07', '2027-01-11', 'Sol', 'Airbnb', 1200, 120, 180, null),
      res('r13', 'varanda', '2026-12-27', '2026-12-31', 'Eva', 'Indicação', 1800, 130, 0, '2026-12-27'),
      res('r14', 'varanda', '2027-01-14', '2027-01-18', 'Ravi', 'WhatsApp', 1400, 130, 0, null)
    ],

    /* Aluguel do contrato anual. */
    parcelas: [
      { id: 'p1', imovel: 'cais', vencimento: '2026-12-05', valor: 2400, recebidaEm: '2026-12-05' },
      { id: 'p2', imovel: 'cais', vencimento: '2027-01-05', valor: 2400, recebidaEm: '2027-01-05' }
    ],

    /* pagaPor 'gerenciador' desconta do repasse; 'dono' sai do bolso do dono. */
    despesas: [
      desp('d1', 'mirante', 'Manutenção', 'Chuveiro', 180, '2026-12-10', 'gerenciador', 'o3'),
      desp('d2', 'cais', 'IPTU', 'IPTU', 210, '2026-12-10', 'dono'),
      desp('d3', 'cais', 'Condomínio', 'Condomínio', 480, '2026-12-10', 'dono'),
      desp('d4', 'mirante', 'Manutenção', 'Lâmpadas', 60, '2027-01-06', 'gerenciador'),
      desp('d5', 'cais', 'Condomínio', 'Condomínio', 480, '2027-01-06', 'dono'),
      desp('d6', 'varanda', 'Limpeza', 'Limpeza', 130, '2026-12-28', 'dono')
    ],

    ocorrencias: [
      { id: 'o1', imovel: 'mirante', item: 'Chuveiro', data: '2026-10-15', descricao: 'Chuveiro parou de esquentar.', despesa: null },
      { id: 'o2', imovel: 'mirante', item: 'Chuveiro', data: '2026-11-20', descricao: 'Chuveiro parou de esquentar de novo.', despesa: null },
      { id: 'o3', imovel: 'mirante', item: 'Chuveiro', data: '2026-12-10', descricao: 'Chuveiro queimou. Foi trocado.', despesa: 'd1' }
    ],

    /* Envio e conferência dos fechamentos em cada situação. id = mês-gerenciador-dono. */
    fechamentos: {
      primeiro: {},
      andamento: {
        '2026-12-livia-otavio': { enviadoEm: '2027-01-04' }
      },
      fechado: {
        '2026-12-caio-helena': { enviadoEm: '2027-01-05', conferidoEm: '2027-01-06', repasseEm: '2027-01-07' },
        '2026-12-caio-otavio': { enviadoEm: '2027-01-05', conferidoEm: '2027-01-06', repasseEm: '2027-01-07' },
        '2026-12-livia-otavio': { enviadoEm: '2027-01-05', conferidoEm: '2027-01-06', repasseEm: '2027-01-07' }
      }
    },

    situacoes: [
      { id: 'primeiro', nome: 'Primeiro uso', texto: 'Tudo vazio, com o próximo passo de cada pessoa.' },
      { id: 'andamento', nome: 'Mês em andamento', texto: 'Janeiro correndo. Dezembro pronto, ainda não enviado.' },
      { id: 'fechado', nome: 'Mês fechado', texto: 'Dezembro enviado, conferido e com repasse recebido.' }
    ],

    canais: ['Airbnb', 'Booking', 'WhatsApp', 'Indicação', 'Outro'],
    categorias: ['Manutenção', 'Limpeza', 'Condomínio', 'IPTU', 'Luz e água', 'Internet', 'Outra']
  };
})(typeof window !== 'undefined' ? window : globalThis);
