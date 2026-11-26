'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BellRing,
  Building2,
  Loader2,
  User,
  VolumeX,
  X,
} from 'lucide-react';
import { atenderChamadoAction } from '@/app/admin/actions';
import { PRIORIDADE_STYLES, formatProtocolo } from '@/lib/constants';
import {
  startRingingBell,
  stopRingingBell,
} from '@/lib/notification-sound';
import type { NovoChamadoAlerta } from '@/lib/types';

const POLL_INTERVAL_MS = 10_000;
const MAX_VISIBLE_TOASTS = 3;

export default function MonitorChamados() {
  const router = useRouter();
  const ultimoProtocoloRef = useRef<number | null>(null);
  const [toasts, setToasts] = useState<NovoChamadoAlerta[]>([]);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [attendingId, setAttendingId] = useState<string | null>(null);

  // Mantém a campainha tocando enquanto houver chamados aguardando atendimento no alerta
  useEffect(() => {
    if (toasts.length > 0) {
      startRingingBell((played) => {
        setAudioBlocked(!played);
      });
    } else {
      stopRingingBell();
    }

    return () => {
      stopRingingBell();
    };
  }, [toasts.length]);

  useEffect(() => {
    let cancelled = false;
    let intervalId: number | null = null;

    async function checkLatestTicket() {
      try {
        const response = await fetch('/api/admin/novos-chamados', {
          cache: 'no-store',
        });

        if (cancelled) return;

        if (response.status === 401) {
          if (intervalId !== null) {
            window.clearInterval(intervalId);
            intervalId = null;
          }
          stopRingingBell();
          return;
        }

        if (!response.ok) return;

        const payload = (await response.json()) as {
          chamado?: NovoChamadoAlerta | null;
          abertosIds?: string[];
        };
        if (cancelled) return;

        const latest = payload.chamado ?? null;
        const openSet = new Set(payload.abertosIds ?? []);

        // Primeira carga: apenas registra o protocolo conhecido sem disparar alerta
        if (ultimoProtocoloRef.current === null) {
          ultimoProtocoloRef.current = latest ? latest.protocolo : 0;
          return;
        }

        const isNewTicket =
          latest !== null &&
          latest.protocolo > ultimoProtocoloRef.current &&
          openSet.has(latest.id);

        if (latest && latest.protocolo > ultimoProtocoloRef.current) {
          ultimoProtocoloRef.current = latest.protocolo;
        }

        setToasts((prev) => {
          // Silencia automaticamente alertas de chamados que já foram atendidos (saíram de "Aberto")
          const stillOpen = prev.filter((item) => openSet.has(item.id));
          if (!isNewTicket || !latest) {
            return stillOpen;
          }
          const withoutDup = stillOpen.filter((item) => item.id !== latest.id);
          return [latest, ...withoutDup].slice(0, MAX_VISIBLE_TOASTS);
        });

        if (isNewTicket) {
          router.refresh();
        }
      } catch {
        // Falha transitória de rede: aguarda o próximo ciclo de polling
      }
    }

    void checkLatestTicket();
    intervalId = window.setInterval(checkLatestTicket, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [router]);

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleAtenderChamado(toast: NovoChamadoAlerta) {
    setAttendingId(toast.id);
    // Para a campainha imediatamente para este alerta e marca como "Em Andamento"
    dismissToast(toast.id);
    await atenderChamadoAction(toast.id);
    setAttendingId(null);
    router.push(`/admin/chamado/${toast.id}`);
    router.refresh();
  }

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notificações de novos chamados"
      className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3"
    >
      {toasts.map((toast) => {
        const prioridadeStyle = PRIORIDADE_STYLES[toast.prioridade];
        const isAttending = attendingId === toast.id;

        return (
          <div
            key={toast.id}
            role="status"
            className="rounded-2xl border border-blue-200/90 bg-white p-4 shadow-xl shadow-slate-900/10 ring-1 ring-slate-200/60"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                  </span>
                  <BellRing className="h-3 w-3 animate-bounce" />
                  <span>Novo Chamado {formatProtocolo(toast.protocolo)}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${prioridadeStyle.badge}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${prioridadeStyle.dot}`}
                    aria-hidden="true"
                  />
                  {toast.prioridade}
                </span>
              </div>

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Fechar notificação"
                className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Origem do chamado em destaque */}
            <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                <span className="truncate">
                  {toast.cliente_nome ?? 'Cliente não vinculado'}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-600">
                <User className="h-3 w-3 shrink-0 text-slate-400" />
                <span className="truncate">
                  {toast.departamento} • {toast.solicitante}
                </span>
              </div>
            </div>

            <p className="mt-2.5 text-sm font-medium text-slate-900 line-clamp-2 break-words">
              {toast.titulo}
            </p>

            {audioBlocked && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-700">
                <VolumeX className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Clique em &ldquo;Ativar Áudio&rdquo; no topo para ouvir a
                  campainha.
                </span>
              </p>
            )}

            <div className="mt-3.5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                Fechar
              </button>

              <button
                type="button"
                disabled={isAttending}
                onClick={() => handleAtenderChamado(toast)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white shadow-2xs transition-colors hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {isAttending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>ATENDENDO...</span>
                  </>
                ) : (
                  <>
                    <span>ATENDER CHAMADO</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
