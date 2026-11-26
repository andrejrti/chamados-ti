'use client';

import { useState } from 'react';
import {
  Building2,
  ClipboardList,
  Headset,
  LogOut,
  PlusCircle,
} from 'lucide-react';
import { logoutClientAction } from '@/app/actions/client-auth';
import type { Chamado, ClienteSession, Motivo } from '@/lib/types';
import InstalarAppBanner from './InstalarAppBanner';
import ProtocolModal from './ProtocolModal';
import TicketForm from './TicketForm';
import TicketLookup from './TicketLookup';

type ActiveTab = 'abrir' | 'consultar';

interface PortalClientProps {
  cliente: ClienteSession;
  motivos: Motivo[];
  initialProtocolo?: number | null;
}

export default function PortalClient({
  cliente,
  motivos,
  initialProtocolo = null,
}: PortalClientProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>(
    initialProtocolo ? 'consultar' : 'abrir'
  );
  const [createdChamado, setCreatedChamado] = useState<Chamado | null>(null);
  const [lookupNonce, setLookupNonce] = useState(0);
  const [highlightProtocolo, setHighlightProtocolo] = useState<number | null>(
    initialProtocolo
  );
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      if (
        typeof window !== 'undefined' &&
        'serviceWorker' in navigator &&
        'PushManager' in window
      ) {
        const registration = await navigator.serviceWorker.getRegistration('/');
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) {
          await fetch('/api/push/subscribe', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          }).catch(() => undefined);
          await subscription.unsubscribe().catch(() => false);
        }
      }
    } catch {
      // Não bloqueia o encerramento da sessão em caso de falha ao remover push
    }

    await logoutClientAction();
  }

  function handleTicketCreated(chamado: Chamado) {
    setCreatedChamado(chamado);
  }

  function handleTrackTicket(protocolo: number) {
    setCreatedChamado(null);
    setHighlightProtocolo(protocolo);
    setLookupNonce((n) => n + 1);
    setActiveTab('consultar');
  }

  return (
    <>
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xs sticky top-0 z-20">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20">
                <Headset className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                  Central de Chamados de TI
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700 ring-1 ring-inset ring-blue-200/70 max-w-full">
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">{cliente.nome}</span>
                  </span>
                  <span className="hidden xl:inline text-slate-400">•</span>
                  <span className="hidden xl:inline font-mono text-[11px] text-slate-400 truncate">
                    {cliente.email_login}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="lg:hidden shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3">
            <nav
              aria-label="Navegação do portal"
              className="grid w-full lg:w-auto grid-cols-2 rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/70"
            >
              <button
                type="button"
                onClick={() => setActiveTab('abrir')}
                aria-pressed={activeTab === 'abrir'}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  activeTab === 'abrir'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusCircle className="h-4 w-4 text-blue-600" />
                <span>Abrir Chamado</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHighlightProtocolo(null);
                  setLookupNonce((n) => n + 1);
                  setActiveTab('consultar');
                }}
                aria-pressed={activeTab === 'consultar'}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  activeTab === 'consultar'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ClipboardList className="h-4 w-4 text-blue-600" />
                <span>Meus Chamados</span>
              </button>
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="hidden lg:inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <InstalarAppBanner key={cliente.id} />

        {activeTab === 'abrir' ? (
          <TicketForm
            cliente={cliente}
            motivos={motivos}
            onSuccess={handleTicketCreated}
          />
        ) : (
          <TicketLookup
            key={`${cliente.id}-${lookupNonce}`}
            cliente={cliente}
            highlightProtocolo={highlightProtocolo}
          />
        )}
      </main>

      {createdChamado && (
        <ProtocolModal
          chamado={createdChamado}
          onClose={() => setCreatedChamado(null)}
          onTrack={() => handleTrackTicket(createdChamado.protocolo)}
        />
      )}
    </>
  );
}
