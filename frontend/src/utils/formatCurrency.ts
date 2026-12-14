/** Formata um decimal da API (string) em reais. */
export const formatCurrency = (value: string) =>
  Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
