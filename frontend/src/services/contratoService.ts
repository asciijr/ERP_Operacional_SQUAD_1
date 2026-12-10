import type { Contrato, CriarContratoDTO } from '../types/contrato';

let contratosMock: Contrato[] = [
  {
    id: '1',
    clienteId: 'CLI-001',
    clienteNome: 'Empresa Alfa Ltda',
    titulo: 'Desenvolvimento Portal Web',
    descricao: 'Implementa��o do sistema institucional e �rea do cliente.',
    valor: 15000,
    dataInicio: '2026-11-01',
    status: 'EM_ANDAMENTO',
  },
  {
    id: '2',
    clienteId: 'CLI-002',
    clienteNome: 'Tech Beta S.A.',
    titulo: 'Consultoria de Arquitetura',
    descricao: 'Auditoria e migra��o de infraestrutura cloud.',
    valor: 8500,
    dataInicio: '2026-10-15',
    dataFechamento: '2026-11-20',
    status: 'FINALIZADO',
  },
];

export const contratoService = {
  async listarPorCliente(filtroCliente?: string): Promise<Contrato[]> {
    if (!filtroCliente?.trim()) {
      return [...contratosMock];
    }

    const termo = filtroCliente.toLowerCase();
    return contratosMock.filter(
      (c) =>
        c.clienteNome.toLowerCase().includes(termo) || c.clienteId.toLowerCase().includes(termo),
    );
  },

  async buscarPorId(id: string): Promise<Contrato | undefined> {
    return contratosMock.find((c) => c.id === id);
  },

  async criar(payload: CriarContratoDTO): Promise<Contrato> {
    const novoContrato: Contrato = {
      id: String(Date.now()),
      ...payload,
      status: 'ABERTO',
    };
    contratosMock = [novoContrato, ...contratosMock];
    return novoContrato;
  },

  async formalizarFechamento(contratoId: string): Promise<Contrato> {
    const index = contratosMock.findIndex((c) => c.id === contratoId);
    if (index === -1) {
      throw new Error('Contrato n�o encontrado.');
    }

    const contratoAtualizado: Contrato = {
      ...contratosMock[index],
      status: 'FINALIZADO',
      dataFechamento: new Date().toISOString().split('T')[0],
    };

    contratosMock[index] = contratoAtualizado;
    return contratoAtualizado;
  },
};
