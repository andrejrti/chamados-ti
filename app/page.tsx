import { Suspense } from 'react';
import Link from 'next/link';
import ClientLoginForm from '@/components/ClientLoginForm';
import PortalClient from '@/components/PortalClient';
import PortalLoadingShell from '@/components/PortalLoadingShell';
import { getCurrentClient } from '@/lib/client-auth';
import { getActiveMotivos } from '@/lib/motivos';

async function HomePageContent({
  searchParams,
}: {
  searchParams: Promise<{ protocolo?: string }>;
}) {
  const cliente = await getCurrentClient();
  if (!cliente) {
    return <ClientLoginForm />;
  }

  const [motivos, sp] = await Promise.all([getActiveMotivos(), searchParams]);
  const parsedProto = sp.protocolo ? Number.parseInt(sp.protocolo, 10) : NaN;
  const initialProtocolo =
    Number.isInteger(parsedProto) && parsedProto > 0 ? parsedProto : null;

  return (
    <>
      <PortalClient
        key={cliente.id}
        cliente={cliente}
        motivos={motivos}
        initialProtocolo={initialProtocolo}
      />
      <footer className="mt-auto border-t border-slate-200/80 bg-white/80 py-4">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>Central de Suporte &amp; Helpdesk de TI</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <p>
              Guarde sempre o número de #protocolo para acompanhar seu
              atendimento.
            </p>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              •
            </span>
            <Link
              href="/admin"
              className="font-medium text-slate-600 hover:text-blue-600 transition-colors"
            >
              Acesso TI (/admin)
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ protocolo?: string }>;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100/90">
      <Suspense fallback={<PortalLoadingShell />}>
        <HomePageContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
