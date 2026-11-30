import { useState } from 'react';
import type { ReactElement } from 'react';
import { DashboardLayout } from './components/templates/DashboardLayout';
import { LeadsPage } from './pages/LeadsPage';
import { KanbanPage } from './pages/KanbanPage';
import { ClientesPage } from './pages/ClientesPage';
import { ContratosPage } from './pages/ContratosPage';
import { ProjetosPage } from './pages/ProjetosPage';

// Navegação provisória por estado. A biblioteca de rotas depende da aprovação do ADR 0005.
const pages: Record<string, ReactElement> = {
  '/leads': <LeadsPage />,
  '/kanban': <KanbanPage />,
  '/clientes': <ClientesPage />,
  '/contratos': <ContratosPage />,
  '/projetos': <ProjetosPage />,
};

export default function App() {
  const [activePath, setActivePath] = useState('/leads');

  return (
    <DashboardLayout activePath={activePath} onNavigate={setActivePath}>
      {pages[activePath]}
    </DashboardLayout>
  );
}
