'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  BellRing,
  Building2,
  Inbox,
  LogOut,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { logoutAdminAction } from '@/app/admin/actions';
import {
  getAudioUnlocked,
  playNotificationChime,
  subscribeAudioState,
} from '@/lib/notification-sound';

export default function AdminHeader() {
  const pathname = usePathname();
  const isClientes = pathname.startsWith('/admin/clientes');
  const isChamados = !isClientes;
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

  return (
    <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-sm sticky top-0 z-20">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm transition-colors group-hover:bg-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900">
                Painel de Gestão de TI
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Triagem, atendimento e gestão de clientes
              </p>
            </div>
          </Link>

          <nav
            aria-label="Menu do painel administrativo"
            className="inline-flex items-center rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/70"
          >
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-all ${
                isChamados
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Inbox className="h-3.5 w-3.5 text-blue-600" />
              <span>Chamados</span>
            </Link>

            <Link
              href="/admin/clientes"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-all ${
                isClientes
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 text-blue-600" />
              <span>Clientes</span>
            </Link>
          </nav>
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
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              audioFeedback
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : audioUnlocked
                  ? 'border-emerald-200 bg-emerald-50/60 text-emerald-700 hover:bg-emerald-100/80'
                  : 'border-amber-200 bg-amber-50/80 text-amber-800 hover:bg-amber-100'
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <span>Portal do Colaborador</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
          </Link>

          <form action={logoutAdminAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs sm:text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
