import React, { useEffect, useState } from 'react';
import type { Contrato, CriarContratoDTO } from '../types/contrato';
import { contratoService } from '../services/contratoService';

export function ContratosPage() {
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [filtroCliente, setFiltroCliente] = useState<string>('');
  const [contratoSelecionado, setContratoSelecionado] = useState<Contrato | null>(null);
  const [modoCadastro, setModoCadastro] = useState<boolean>(false);
  const [confirmDialogAberto, setConfirmDialogAberto] = useState<boolean>(false);
  const [carregando, setCarregando] = useState<boolean>(false);
  const [erro, setErro] = useState<string | null>(null);

  const [formData, setFormData] = useState<CriarContratoDTO>({
    clienteId: '',
    clienteNome: '',
    titulo: '',
    descricao: '',
    valor: 0,
    dataInicio: '',
  });

  const isSomenteLeitura = !modoCadastro && contratoSelecionado?.status === 'FINALIZADO';

  useEffect(() => {
    carregarContratos();
  }, [filtroCliente]);

  async function carregarContratos() {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await contratoService.listarPorCliente(filtroCliente);
      setContratos(lista);
    } catch {
      setErro('N�o foi poss�vel carregar a lista de contratos.');
    } finally {
      setCarregando(false);
    }
  }

  function handleAbrirCadastro() {
    setContratoSelecionado(null);
    setModoCadastro(true);
    setErro(null);
    setFormData({
      clienteId: '',
      clienteNome: '',
      titulo: '',
      descricao: '',
      valor: 0,
      dataInicio: new Date().toISOString().split('T')[0],
    });
  }

  function handleSelecionarContrato(contrato: Contrato) {
    setModoCadastro(false);
    setContratoSelecionado(contrato);
    setErro(null);
    setFormData({
      clienteId: contrato.clienteId,
      clienteNome: contrato.clienteNome,
      titulo: contrato.titulo,
      descricao: contrato.descricao,
      valor: contrato.valor,
      dataInicio: contrato.dataInicio,
    });
  }

  async function handleSalvarContrato(e: React.FormEvent) {
    e.preventDefault();
    if (isSomenteLeitura) return;

    setErro(null);
    try {
      const criado = await contratoService.criar(formData);
      setContratos((prev) => [criado, ...prev]);
      setModoCadastro(false);
      setContratoSelecionado(criado);
    } catch {
      setErro('Erro ao cadastrar contrato. Verifica os dados e tenta novamente.');
    }
  }

  async function handleConfirmarFechamento() {
    if (!contratoSelecionado || isSomenteLeitura) return;

    setErro(null);
    try {
      const finalizado = await contratoService.formalizarFechamento(contratoSelecionado.id);
      setContratos((prev) => prev.map((item) => (item.id === finalizado.id ? finalizado : item)));
      setContratoSelecionado(finalizado);
      setConfirmDialogAberto(false);
    } catch {
      setErro('Erro ao formalizar o fechamento do contrato.');
      setConfirmDialogAberto(false);
    }
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
        }}
      >
        <h1>Contratos e Fechamento</h1>
        <button
          type="button"
          onClick={handleAbrirCadastro}
          style={{
            padding: '10px 16px',
            backgroundColor: '#2563eb',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          + Novo Contrato
        </button>
      </header>

      {erro && (
        <div
          role="alert"
          style={{
            padding: '12px',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            borderRadius: '6px',
            marginBottom: '16px',
          }}
        >
          {erro}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.6fr',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        <section
          style={{
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '16px',
            backgroundColor: '#fff',
          }}
        >
          <h2 style={{ fontSize: '1.1rem', marginBottom: '12px' }}>Contratos por Cliente</h2>

          <div style={{ marginBottom: '16px' }}>
            <label
              htmlFor="filtro-cliente"
              style={{ display: 'block', fontSize: '0.875rem', marginBottom: '4px' }}
            >
              Filtrar por cliente (Nome ou ID):
            </label>
            <input
              id="filtro-cliente"
              type="text"
              value={filtroCliente}
              onChange={(e) => setFiltroCliente(e.target.value)}
              placeholder="Ex: Empresa Alfa ou CLI-001"
              style={{
                width: '100%',
                padding: '8px 10px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {carregando ? (
            <p>A carregar contratos...</p>
          ) : contratos.length === 0 ? (
            <p style={{ color: '#6b7280' }}>Nenhum contrato encontrado.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {contratos.map((contrato) => {
                const selecionado = !modoCadastro && contratoSelecionado?.id === contrato.id;
                const finalizado = contrato.status === 'FINALIZADO';

                return (
                  <li
                    key={contrato.id}
                    onClick={() => handleSelecionarContrato(contrato)}
                    style={{
                      padding: '12px',
                      border: selecionado ? '2px solid #2563eb' : '1px solid #e5e7eb',
                      borderRadius: '6px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      backgroundColor: selecionado ? '#eff6ff' : '#fafafa',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '4px',
                      }}
                    >
                      <strong>{contrato.titulo}</strong>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontWeight: 600,
                          backgroundColor: finalizado ? '#d1fae5' : '#fef3c7',
                          color: finalizado ? '#065f46' : '#92400e',
                        }}
                      >
                        {contrato.status}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#374151' }}>
                      Cliente: {contrato.clienteNome} ({contrato.clienteId})
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '4px' }}>
                      Valor: R${' '}
                      {contrato.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section
          style={{
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '20px',
            backgroundColor: '#fff',
          }}
        >
          {!modoCadastro && !contratoSelecionado ? (
            <p style={{ color: '#6b7280', textAlign: 'center', padding: '32px 0' }}>
              Seleciona um contrato na listagem ao lado para ver os detalhes ou clica em{' '}
              <strong>+ Novo Contrato</strong>.
            </p>
          ) : (
            <form onSubmit={handleSalvarContrato}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px',
                  gap: '12px',
                }}
              >
                <h2 style={{ fontSize: '1.2rem', margin: 0 }}>
                  {modoCadastro ? 'Novo Contrato' : 'Detalhes do Contrato'}
                </h2>

                {!modoCadastro && contratoSelecionado && !isSomenteLeitura && (
                  <button
                    type="button"
                    onClick={() => setConfirmDialogAberto(true)}
                    style={{
                      padding: '8px 14px',
                      backgroundColor: '#16a34a',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    Formalizar fechamento
                  </button>
                )}
              </div>

              {isSomenteLeitura && (
                <div
                  role="status"
                  style={{
                    padding: '10px 14px',
                    backgroundColor: '#f3f4f6',
                    borderLeft: '4px solid #4b5563',
                    color: '#1f2937',
                    marginBottom: '16px',
                    fontSize: '0.9rem',
                  }}
                >
                  Contrato finalizado em{' '}
                  <strong>{contratoSelecionado?.dataFechamento || 'data registada'}</strong>.
                  Exibi��o <strong>somente para leitura</strong>.
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
                  <div>
                    <label
                      htmlFor="clienteId"
                      style={{ display: 'block', fontSize: '0.875rem', marginBottom: '4px' }}
                    >
                      ID do Cliente *
                    </label>
                    <input
                      id="clienteId"
                      type="text"
                      required
                      readOnly={isSomenteLeitura}
                      disabled={isSomenteLeitura}
                      value={formData.clienteId}
                      onChange={(e) => setFormData({ ...formData, clienteId: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="clienteNome"
                      style={{ display: 'block', fontSize: '0.875rem', marginBottom: '4px' }}
                    >
                      Nome do Cliente *
                    </label>
                    <input
                      id="clienteNome"
                      type="text"
                      required
                      readOnly={isSomenteLeitura}
                      disabled={isSomenteLeitura}
                      value={formData.clienteNome}
                      onChange={(e) => setFormData({ ...formData, clienteNome: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="titulo"
                    style={{ display: 'block', fontSize: '0.875rem', marginBottom: '4px' }}
                  >
                    T�tulo do Contrato *
                  </label>
                  <input
                    id="titulo"
                    type="text"
                    required
                    readOnly={isSomenteLeitura}
                    disabled={isSomenteLeitura}
                    value={formData.titulo}
                    onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label
                      htmlFor="valor"
                      style={{ display: 'block', fontSize: '0.875rem', marginBottom: '4px' }}
                    >
                      Valor (R$) *
                    </label>
                    <input
                      id="valor"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      readOnly={isSomenteLeitura}
                      disabled={isSomenteLeitura}
                      value={formData.valor}
                      onChange={(e) => setFormData({ ...formData, valor: Number(e.target.value) })}
                      style={{
                        width: '100%',
                        padding: '8px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="dataInicio"
                      style={{ display: 'block', fontSize: '0.875rem', marginBottom: '4px' }}
                    >
                      Data de In�cio *
                    </label>
                    <input
                      id="dataInicio"
                      type="date"
                      required
                      readOnly={isSomenteLeitura}
                      disabled={isSomenteLeitura}
                      value={formData.dataInicio}
                      onChange={(e) => setFormData({ ...formData, dataInicio: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '8px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="descricao"
                    style={{ display: 'block', fontSize: '0.875rem', marginBottom: '4px' }}
                  >
                    Descri��o / Objeto do Contrato
                  </label>
                  <textarea
                    id="descricao"
                    rows={4}
                    readOnly={isSomenteLeitura}
                    disabled={isSomenteLeitura}
                    value={formData.descricao}
                    onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                {modoCadastro && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: '8px',
                      marginTop: '8px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setModoCadastro(false)}
                      style={{
                        padding: '8px 16px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        backgroundColor: '#fff',
                        cursor: 'pointer',
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '8px 16px',
                        border: 'none',
                        borderRadius: '6px',
                        backgroundColor: '#2563eb',
                        color: '#fff',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Cadastrar Contrato
                    </button>
                  </div>
                )}
              </div>
            </form>
          )}
        </section>
      </div>

      {confirmDialogAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
          }}
        >
          <div
            style={{
              backgroundColor: '#fff',
              padding: '24px',
              borderRadius: '8px',
              maxWidth: '420px',
              width: '90%',
              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
            }}
          >
            <h3 id="confirm-dialog-title" style={{ marginTop: 0 }}>
              Confirmar Fechamento do Contrato
            </h3>
            <p style={{ color: '#374151', lineHeight: 1.5 }}>
              Tens a certeza que desejas formalizar o fechamento do contrato{' '}
              <strong>{contratoSelecionado?.titulo}</strong>? Ap�s finalizado, o contrato passar� a
              ser exibido <strong>somente para leitura</strong> e n�o poder� mais ser alterado.
            </p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                marginTop: '20px',
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmDialogAberto(false)}
                style={{
                  padding: '8px 14px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  backgroundColor: '#fff',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarFechamento}
                style={{
                  padding: '8px 14px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: '#16a34a',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Confirmar fechamento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ContratosPage;
