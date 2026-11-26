'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  FileSearch,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { STATUS_CHAMADO, STATUS_STYLES, formatProtocolo } from '@/lib/constants';
import type {
  ChamadoComComentarios,
  ClienteSession,
  Comentario,
  StatusChamado,
} from '@/lib/types';
import TicketCard from './TicketCard';

interface TicketLookupProps {
  cliente: ClienteSession;
  highlightProtocolo?: number | null;
}

type StatusFilter = 'Todos' | StatusChamado;

async function fetchClientTickets(): Promise<{
  chamados?: ChamadoComComentarios[];
  error?: string;
}> {
  try {
    const response = await fetch('/api/chamados', { cache: 'no-store' });
    if (response.status === 401) {
      window.location.reload();
      return { error: 'Sessão expirada. Redirecionando para o login...' };
    }
    const payload = (await response.json()) as {
      chamados?: ChamadoComComentarios[];
      error?: string;
    };

    if (!response.ok) {
      return {
        error:
          payload.error ?? 'Não foi possível carregar os chamados no momento.',
      };
    }

    return { chamados: payload.chamados ?? [] };
  } catch {
    return {
      error:
        'Erro de conexão ao carregar chamados. Verifique sua internet e tente novamente.',
    };
  }
}

export default function TicketLookup({
  cliente,
  highlightProtocolo = null,
}: TicketLookupProps) {
  const [chamados, setChamados] = useState<ChamadoComComentarios[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    fetchClientTickets().then((result) => {
      if (cancelled) return;
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setChamados(result.chamados ?? []);
      }
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRefresh() {
    setIsLoading(true);
    setError(null);
    const result = await fetchClientTickets();
    if (result.error) {
      setError(result.error);
    } else {
      setChamados(result.chamados ?? []);
    }
    setIsLoading(false);
  }

  function handleCommentAdded(chamadoId: string, comentario: Comentario) {
    setChamados((prev) =>
      prev.map((item) =>
        item.id === chamadoId
          ? { ...item, comentarios: [...item.comentarios, comentario] }
          : item
      )
    );
  }

  const filteredChamados = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const numericTerm = term.replace(/^#/, '');

    return chamados.filter((chamado) => {
      if (statusFilter !== 'Todos' && chamado.status !== statusFilter) {
        return false;
      }
      if (!term) return true;

      const proto = formatProtocolo(chamado.protocolo).toLowerCase();
      return (
        proto.includes(term) ||
        String(chamado.protocolo) === numericTerm ||
        chamado.titulo.toLowerCase().includes(term) ||
        chamado.solicitante.toLowerCase().includes(term) ||
        chamado.departamento.toLowerCase().includes(term) ||
        chamado.categoria.toLowerCase().includes(term)
      );
    });
  }, [chamados, searchTerm, statusFilter]);

  const statusTabs: StatusFilter[] = ['Todos', ...STATUS_CHAMADO];

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="meus-chamados-heading"
        className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              id="meus-chamados-heading"
              className="text-lg font-semibold text-slate-900"
            >
              Meus Chamados — {cliente.nome}
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Acompanhe o status, visualize as respostas da TI e envie réplicas
              quando necessário.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 self-start sm:self-auto cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-blue-600' : ''}`}
            />
            <span>Atualizar</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {statusTabs.map((tab) => {
              const isActive = statusFilter === tab;
              const count =
                tab === 'Todos'
                  ? chamados.length
                  : chamados.filter((c) => c.status === tab).length;

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                  }`}
                >
                  <span>{tab === 'Todos' ? 'Todos' : STATUS_STYLES[tab].label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72 md:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por #protocolo ou assunto..."
              aria-label="Filtrar meus chamados"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {isLoading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-2xs">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            Carregando seus chamados...
          </p>
        </div>
      )}

      {!isLoading && !error && chamados.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
          <FileSearch className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Nenhum chamado aberto para {cliente.nome}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Use a aba &ldquo;Abrir Chamado&rdquo; para registrar sua primeira
            solicitação à equipe de TI.
          </p>
        </div>
      )}

      {!isLoading &&
        !error &&
        chamados.length > 0 &&
        filteredChamados.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-2xs">
            <FileSearch className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Nenhum chamado corresponde ao filtro selecionado
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Altere o status ou limpe o campo de busca para ver todos os
              chamados.
            </p>
          </div>
        )}

      {!isLoading && filteredChamados.length > 0 && (
        <div className="space-y-5">
          {filteredChamados.map((chamado) => {
            const isHighlighted = highlightProtocolo === chamado.protocolo;
            return (
              <div
                key={chamado.id}
                className={
                  isHighlighted
                    ? 'rounded-2xl ring-2 ring-blue-500/40 ring-offset-2 ring-offset-slate-50'
                    : undefined
                }
              >
                <TicketCard
                  chamado={chamado}
                  onCommentAdded={handleCommentAdded}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
