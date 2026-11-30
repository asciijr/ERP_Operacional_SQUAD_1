import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardLayout } from './DashboardLayout';

describe('DashboardLayout', () => {
  it('exibe os itens do menu e o conteúdo recebido', () => {
    render(
      <DashboardLayout activePath="/leads" onNavigate={vi.fn()}>
        <p>conteúdo da página</p>
      </DashboardLayout>,
    );

    for (const label of ['Leads', 'Kanban', 'Clientes', 'Contratos', 'Projetos']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument();
    }
    expect(screen.getByText('conteúdo da página')).toBeInTheDocument();
  });

  it('marca o item ativo e usa o nome dele como título', () => {
    render(
      <DashboardLayout activePath="/kanban" onNavigate={vi.fn()}>
        <p />
      </DashboardLayout>,
    );

    expect(screen.getByRole('link', { name: 'Kanban' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Leads' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('heading', { level: 1, name: 'Kanban' })).toBeInTheDocument();
  });

  it('chama onNavigate com o caminho do item clicado', async () => {
    const onNavigate = vi.fn();
    render(
      <DashboardLayout activePath="/leads" onNavigate={onNavigate}>
        <p />
      </DashboardLayout>,
    );

    await userEvent.click(screen.getByRole('link', { name: 'Clientes' }));
    expect(onNavigate).toHaveBeenCalledWith('/clientes');
  });
});
