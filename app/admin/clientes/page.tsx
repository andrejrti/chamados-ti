import { Suspense } from 'react';
import type { Metadata } from 'next';
import AdminClientesClient from '@/components/admin/AdminClientesClient';
import AdminLoadingShell from '@/components/admin/AdminLoadingShell';
import AdminLoginForm from '@/components/admin/AdminLoginForm';
import { isAdminAuthenticated } from '@/lib/admin-auth';
import { getAdminClientes } from '@/lib/admin-queries';

export const metadata: Metadata = {
  title: 'Gestão de Clientes | Painel de TI',
  description:
    'Cadastro, ativação e redefinição de senha de empresas e setores clientes.',
};

async function AdminClientesContent() {
  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLoginForm redirectTo="/admin/clientes" />;
  }

  const clientes = await getAdminClientes();
  return <AdminClientesClient clientes={clientes} />;
}

export default function AdminClientesPage() {
  return (
    <Suspense fallback={<AdminLoadingShell />}>
      <AdminClientesContent />
    </Suspense>
  );
}
