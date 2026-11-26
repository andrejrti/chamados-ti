import { Suspense } from 'react';
import type { Metadata } from 'next';
import AdminDashboard from '@/components/admin/AdminDashboard';
import AdminLoadingShell from '@/components/admin/AdminLoadingShell';
import AdminLoginForm from '@/components/admin/AdminLoginForm';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getAdminTicketsAndMetrics } from '@/lib/admin-queries';

export const metadata: Metadata = {
  title: 'Painel de Gestão de TI | Helpdesk',
  description:
    'Painel administrativo para triagem, acompanhamento e atendimento de chamados de TI.',
};

async function AdminPageContent() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLoginForm redirectTo="/admin" />;
  }

  const { chamados, metrics } = await getAdminTicketsAndMetrics();
  return <AdminDashboard chamados={chamados} metrics={metrics} />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoadingShell />}>
      <AdminPageContent />
    </Suspense>
  );
}
