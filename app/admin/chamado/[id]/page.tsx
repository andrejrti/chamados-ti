import { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AdminLoadingShell from '@/components/admin/AdminLoadingShell';
import AdminLoginForm from '@/components/admin/AdminLoginForm';
import AdminTicketDetail from '@/components/admin/AdminTicketDetail';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getChamadoByIdWithComments } from '@/lib/admin-queries';

export const metadata: Metadata = {
  title: 'Detalhes do Chamado | Painel de TI',
  description:
    'Visualização detalhada, alteração de status/prioridade e histórico de atendimento.',
};

interface AdminTicketContentProps {
  params: Promise<{ id: string }>;
}

async function AdminTicketContent({ params }: AdminTicketContentProps) {
  const { id } = await params;

  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLoginForm redirectTo={`/admin/chamado/${id}`} />;
  }

  const chamado = await getChamadoByIdWithComments(id);
  if (!chamado) {
    notFound();
  }

  return <AdminTicketDetail chamado={chamado} />;
}

export default function AdminChamadoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminLoadingShell />}>
      <AdminTicketContent params={params} />
    </Suspense>
  );
}
