import { StrictMode } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContratosPage } from './ContratosPage';

const USER_ID = '1b2c3d4e-0000-4000-8000-000000000100';

const leads = [
  { id: 'lead-1', contactName: 'Contato Um', client: { id: 'c1', name: 'Ação Exemplo' } },
  { id: 'lead-2', contactName: 'Contato Dois', client: { id: 'c2', name: 'Beta Exemplo' } },
  { id: 'lead-3', contactName: 'Contato Três', client: { id: 'c3', name: 'Gama Exemplo' } },
];

const draft = {
  id: 'contract-1',
  leadId: 'lead-1',
  value: '15000.5',
  driveUrl: 'https://drive.exemplo.com/um',
  status: 'DRAFT',
  finalizedById: null,
  finalizedAt: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};
const finalized = {
  ...draft,
  id: 'contract-2',
  leadId: 'lead-2',
  status: 'FINALIZED',
  finalizedById: USER_ID,
  finalizedAt: '2026-12-02T12:00:00.000Z',
  updatedAt: '2026-12-02T12:00:00.000Z',
};

type Handler = (body: unknown, query: URLSearchParams) => { status?: number; body: unknown };
let routes: Record<string, Handler>;
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const { pathname, searchParams } = new URL(url);
  const handler = routes[`${init?.method ?? 'GET'} ${pathname}`];
  if (!handler) throw new Error(`Rota sem mock: ${init?.method ?? 'GET'} ${pathname}`);
  const { status = 200, body } = handler(
    init?.body ? JSON.parse(String(init.body)) : undefined,
    searchParams,
  );
  return new Response(JSON.stringify(body), { status });
});

const page = (data: unknown[]) => ({ data, page: 1, pageSize: 100, total: data.length });

async function renderPage() {
  // StrictMode como no main.tsx: ele repete os efeitos na montagem
  render(
    <StrictMode>
      <ContratosPage />
    </StrictMode>,
  );
  await screen.findByRole('button', { name: 'Novo contrato' });
}

const openContract = (clientName: string) =>
  userEvent.click(screen.getByRole('button', { name: new RegExp(clientName) }));

beforeEach(() => {
  routes = {
    'GET /contracts': () => ({ body: page([draft, finalized]) }),
    'GET /leads': () => ({ body: leads }),
    'GET /contracts/contract-1': () => ({ body: draft }),
  };
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('VITE_DEV_USER_ID', USER_ID);
  // O jsdom não implementa a abertura do <dialog>
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('ContratosPage', () => {
  it('lista os contratos e filtra por cliente sem diferenciar acentos', async () => {
    await renderPage();
    expect(screen.getByText('Beta Exemplo')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Filtrar por cliente'), 'acao');

    expect(screen.getByText('Ação Exemplo')).toBeInTheDocument();
    expect(screen.queryByText('Beta Exemplo')).not.toBeInTheDocument();
  });

  it('busca todas as páginas da listagem', async () => {
    routes['GET /contracts'] = (_body, query) => ({
      body: { data: query.get('page') === '1' ? [draft] : [draft, finalized], total: 101 },
    });
    await renderPage();

    // O item repetido entre as páginas aparece uma vez só
    expect(screen.getAllByText('Ação Exemplo')).toHaveLength(1);
    expect(screen.getByText('Beta Exemplo')).toBeInTheDocument();
  });

  it('cadastra contrato oferecendo só leads sem contrato', async () => {
    const onCreate = vi.fn();
    routes['POST /contracts'] = (body) => {
      onCreate(body);
      return { status: 201, body: { ...draft, id: 'contract-3', leadId: 'lead-3' } };
    };
    await renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Novo contrato' }));

    const leadSelect = screen.getByLabelText('Lead');
    // "Selecione o lead" + o único lead livre
    expect(within(leadSelect).getAllByRole('option')).toHaveLength(2);
    await userEvent.selectOptions(leadSelect, 'lead-3');
    await userEvent.type(screen.getByLabelText('Valor (R$)'), '2500.75');
    await userEvent.type(
      screen.getByLabelText('Link do documento no Drive'),
      'https://drive.exemplo.com/tres',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar contrato' }));

    expect(await screen.findByRole('heading', { name: 'Gama Exemplo' })).toBeInTheDocument();
    expect(onCreate).toHaveBeenCalledWith({
      leadId: 'lead-3',
      value: 2500.75,
      driveUrl: 'https://drive.exemplo.com/tres',
    });
  });

  it('salva só o campo alterado e exige salvar antes de formalizar', async () => {
    const onUpdate = vi.fn();
    routes['PATCH /contracts/contract-1'] = (body) => {
      onUpdate(body);
      return { body: { ...draft, value: '20000', updatedAt: '2026-12-03T12:00:00.000Z' } };
    };
    await renderPage();
    await openContract('Ação Exemplo');

    const valueInput = screen.getByLabelText('Valor (R$)');
    await userEvent.clear(valueInput);
    await userEvent.type(valueInput, '20000');
    expect(screen.getByRole('button', { name: 'Formalizar fechamento' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Formalizar fechamento' })).toBeEnabled(),
    );
    expect(onUpdate).toHaveBeenCalledWith({ value: 20000 });
  });

  it('formaliza após confirmação e passa para somente leitura', async () => {
    const onFinalize = vi.fn();
    routes['POST /contracts/contract-1/finalize'] = (body) => {
      onFinalize(body);
      return { body: { ...finalized, id: draft.id, leadId: draft.leadId } };
    };
    await renderPage();
    await openContract('Ação Exemplo');
    await userEvent.click(screen.getByRole('button', { name: 'Formalizar fechamento' }));
    expect(onFinalize).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar fechamento' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Somente leitura');
    expect(onFinalize).toHaveBeenCalledWith({ finalizedById: USER_ID });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('contrato finalizado não oferece edição nem fechamento', async () => {
    await renderPage();
    await openContract('Beta Exemplo');

    expect(screen.getByLabelText('Valor (R$)')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Link do documento no Drive')).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: 'Salvar alterações' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Formalizar fechamento' })).not.toBeInTheDocument();
  });

  it('em conflito, mostra a mensagem da API e recarrega o estado real', async () => {
    await renderPage();
    await openContract('Ação Exemplo');
    routes['POST /contracts/contract-1/finalize'] = () => ({
      status: 409,
      body: { statusCode: 409, message: 'Contrato já finalizado.' },
    });
    routes['GET /contracts'] = () => ({
      body: page([{ ...finalized, id: draft.id, leadId: draft.leadId }]),
    });

    await userEvent.click(screen.getByRole('button', { name: 'Formalizar fechamento' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar fechamento' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Contrato já finalizado.');
    expect(await screen.findByRole('status')).toHaveTextContent('Somente leitura');
  });

  it('não finaliza um contrato que mudou depois de aberto na tela', async () => {
    await renderPage();
    await openContract('Ação Exemplo');
    const changed = { ...draft, value: '99999', updatedAt: '2026-12-03T12:00:00.000Z' };
    routes['GET /contracts/contract-1'] = () => ({ body: changed });
    routes['GET /contracts'] = () => ({ body: page([changed, finalized]) });

    // Sem rota de finalize no mock: se a tela chamasse, a mensagem seria outra
    await userEvent.click(screen.getByRole('button', { name: 'Formalizar fechamento' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar fechamento' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('alterado por outra pessoa');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveFocus());
    expect(screen.getByLabelText('Valor (R$)')).toHaveValue(99999);
  });

  it('pede confirmação antes de descartar alterações não salvas', async () => {
    await renderPage();
    await openContract('Ação Exemplo');
    await userEvent.type(screen.getByLabelText('Link do documento no Drive'), '-v2');

    await openContract('Beta Exemplo');
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByLabelText('Link do documento no Drive')).toHaveValue(`${draft.driveUrl}-v2`);

    await openContract('Beta Exemplo');
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(screen.getByRole('heading', { name: 'Beta Exemplo' })).toBeInTheDocument();
  });

  it('não chama a API de fechamento sem usuário identificado', async () => {
    vi.stubEnv('VITE_DEV_USER_ID', '');
    await renderPage();
    await openContract('Ação Exemplo');
    await userEvent.click(screen.getByRole('button', { name: 'Formalizar fechamento' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar fechamento' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Usuário não identificado');
    expect(fetchMock.mock.calls.every(([, init]) => init?.method !== 'POST')).toBe(true);
  });

  it('não transforma em link um endereço que não seja http(s)', async () => {
    routes['GET /contracts'] = () => ({
      body: page([{ ...draft, driveUrl: 'javascript:alert(1)' }]),
    });
    await renderPage();
    await openContract('Ação Exemplo');

    expect(screen.queryByRole('link', { name: 'Abrir documento' })).not.toBeInTheDocument();
  });

  it('avisa quando a listagem falha e permite tentar de novo', async () => {
    routes['GET /contracts'] = () => ({ status: 500, body: { message: 'Internal server error' } });
    await renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os contratos.');
    expect(screen.queryByText('Nenhum contrato encontrado.')).not.toBeInTheDocument();

    routes['GET /contracts'] = () => ({ body: page([draft]) });
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByText('Ação Exemplo')).toBeInTheDocument();
  });
});
