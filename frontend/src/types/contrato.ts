export type StatusContrato = 'ABERTO' | 'EM_ANDAMENTO' | 'FINALIZADO';

export interface Contrato {
  id: string;
  clienteId: string;
  clienteNome: string;
  titulo: string;
  descricao: string;
  valor: number;
  dataInicio: string;
  dataFechamento?: string;
  status: StatusContrato;
}

export interface CriarContratoDTO {
  clienteId: string;
  clienteNome: string;
  titulo: string;
  descricao: string;
  valor: number;
  dataInicio: string;
}
