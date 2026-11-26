import { Suspense } from 'react';
import type { Metadata } from 'next';
import AdminLoadingShell from '@/components/admin/AdminLoadingShell';
import AdminLoginForm from '@/components/admin/AdminLoginForm';
import AdminMotivosClient from '@/components/admin/AdminMotivosClient';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getAdminMotivos } from '@/lib/admin-queries';

export const metadata: Metadata = {
  title: 'Motivos de Chamado | Painel de TI',
  description:
    'Cadastro, edição e controle de motivos pré-cadastrados para abertura de chamados.',
};

async function AdminMotivosContent() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLoginForm redirectTo="/admin/motivos" />;
  }

  const motivos = await getAdminMotivos();
  return <AdminMotivosClient motivos={motivos} />;
}

export default function AdminMotivosPage() {
  return (
    <Suspense fallback={<AdminLoadingShell />}>
      <AdminMotivosContent />
    </Suspense>
  );
}
