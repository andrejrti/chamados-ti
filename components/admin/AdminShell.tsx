'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  BellRing,
  Building2,
  Inbox,
  LogOut,
  Menu,
  ShieldCheck,
  Tags,
  Volume2,
  X,
} from 'lucide-react';
import { logoutAdminAction } from '@/app/admin/actions';
import {
  getAudioUnlocked,
  playNotificationChime,
  subscribeAudioState,
} from '@/lib/notification-sound';
import MonitorChamados from './MonitorChamados';

interface AdminShellProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  {
    href: '/admin',
    label: 'Chamados',
    icon: Inbox,
    match: (pathname: string) =>
      pathname === '/admin' || pathname.startsWith('/admin/chamado'),
  },
  {
    href: '/admin/clientes',
    label: 'Clientes',
    icon: Building2,
    match: (pathname: string) => pathname.startsWith('/admin/clientes'),
  },
  {
    href: '/admin/motivos',
    label: 'Motivos',
    icon: Tags,
    match: (pathname: string) => pathname.startsWith('/admin/motivos'),
  },
] as const;

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/admin/clientes')) {
    return 'Gestão de Clientes';
  }
  if (pathname.startsWith('/admin/motivos')) {
    return 'Motivos de Chamado';
  }
  if (pathname.startsWith('/admin/chamado')) {
    return 'Detalhes do Chamado';
  }
  return 'Painel de Chamados';
}

export default function AdminShell({ children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const audioUnlocked = useSyncExternalStore(
    subscribeAudioState,
    getAudioUnlocked,
    () => false
  );
  const [audioFeedback, setAudioFeedback] = useState(false);

  async function handleTestAudio() {
    const ok = await playNotificationChime();
    if (ok) {
      setAudioFeedback(true);
      window.setTimeout(() => setAudioFeedback(false), 1800);
    }
  }

  const pageTitle = getPageTitle(pathname);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-5 py-4">
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 group"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-600/30">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">
              Painel de TI
            </p>
            <p className="text-[11px] text-slate-400">Helpdesk Corporativo</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Fechar menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        aria-label="Navegação administrativa"
        className="flex-1 space-y-1.5 px-3 py-5"
      >
        <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Gerenciamento
        </p>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.match(pathname);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-white' : 'text-slate-400'
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-3.5 space-y-2">
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between rounded-xl border border-slate-700/80 bg-slate-800/60 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <span>Portal do Cliente</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
        </Link>

        <form action={logoutAdminAction}>
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sair do Painel</span>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100/90">
      {/* Sidebar fixa no desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 border-r border-slate-800 bg-slate-900">
        {sidebarContent}
      </aside>

      {/* Drawer lateral no mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu administrativo"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-slate-900 shadow-2xl border-r border-slate-800">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Área principal */}
      <div className="lg:pl-64 min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200/90 bg-white/95 backdrop-blur-md shadow-2xs">
          <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Abrir menu de navegação"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                  {pageTitle}
                </h1>
                <p className="hidden sm:block text-xs text-slate-500">
                  Triagem, atendimento, clientes e motivos
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTestAudio}
                title={
                  audioUnlocked
                    ? 'Áudio de notificações ativo — clique para testar o som'
                    : 'Ativar e testar o som de alerta para novos chamados'
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  audioFeedback
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : audioUnlocked
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100'
                      : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                {audioUnlocked ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <BellRing className="h-3.5 w-3.5" />
                )}
                <span>
                  {audioFeedback
                    ? 'Som OK!'
                    : audioUnlocked
                      ? 'Testar Som'
                      : 'Ativar Áudio'}
                </span>
              </button>

              <Link
                href="/"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <span>Portal</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
              </Link>

              <form action={logoutAdminAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sair</span>
                </button>
              </form>
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col">{children}</div>
      </div>

      <MonitorChamados />
    </div>
  );
}
