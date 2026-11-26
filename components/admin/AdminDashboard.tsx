'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Filter,
  Flame,
  Inbox,
  MessageSquare,
  PackageSearch,
  RefreshCw,
  Search,
  Wrench,
} from 'lucide-react';
import {
  PRIORIDADES,
  PRIORIDADE_STYLES,
  STATUS_CHAMADO,
  STATUS_STYLES,
  formatDateTime,
  formatProtocolo,
} from '@/lib/constants';
import type {
  AdminMetrics,
  ChamadoResumoAdmin,
  Prioridade,
  StatusChamado,
} from '@/lib/types';

interface AdminDashboardProps {
  chamados: ChamadoResumoAdmin[];
  metrics: AdminMetrics;
}

type StatusFilter = 'Todos' | StatusChamado;
type PrioridadeFilter = 'Todas' | Prioridade;

export default function AdminDashboard({
  chamados,
  metrics,
}: AdminDashboardProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Todos');
  const [prioridadeFilter, setPrioridadeFilter] =
    useState<PrioridadeFilter>('Todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const filteredChamados = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    const numericSearch = normalizedSearch.replace(/^#/, '');

    return chamados.filter((chamado) => {
      if (statusFilter !== 'Todos' && chamado.status !== statusFilter) {
        return false;
      }

      if (
        prioridadeFilter !== 'Todas' &&
        chamado.prioridade !== prioridadeFilter
      ) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const protocoloFormatted = formatProtocolo(chamado.protocolo).toLowerCase();
      const protocoloRaw = String(chamado.protocolo);

      return (
        protocoloFormatted.includes(normalizedSearch) ||
        protocoloRaw === numericSearch ||
        chamado.titulo.toLowerCase().includes(normalizedSearch) ||
        (chamado.cliente_nome?.toLowerCase().includes(normalizedSearch) ??
          false) ||
        chamado.solicitante.toLowerCase().includes(normalizedSearch) ||
        chamado.email.toLowerCase().includes(normalizedSearch) ||
        chamado.departamento.toLowerCase().includes(normalizedSearch) ||
        chamado.categoria.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [chamados, prioridadeFilter, searchTerm, statusFilter]);

  function handleRefresh() {
    setIsRefreshing(true);
    router.refresh();
    window.setTimeout(() => setIsRefreshing(false), 600);
  }

  const metricCards = [
    {
      label: 'Total de Chamados',
      value: metrics.total,
      icon: Inbox,
      cardClass:
        'bg-gradient-to-br from-slate-800 to-slate-950 text-white shadow-md shadow-slate-900/15',
      labelClass: 'text-slate-300',
      iconWrap: 'bg-white/10 text-white ring-1 ring-white/15',
      filterValue: 'Todos' as StatusFilter,
    },
    {
      label: 'Aguardando Atendimento',
      value: metrics.abertos,
      icon: Clock,
      cardClass:
        'bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-md shadow-rose-600/20',
      labelClass: 'text-rose-100',
      iconWrap: 'bg-white/15 text-white ring-1 ring-white/20',
      filterValue: 'Aberto' as StatusFilter,
    },
    {
      label: 'Atendidos',
      value: metrics.emAndamento,
      icon: Wrench,
      cardClass:
        'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20',
      labelClass: 'text-blue-100',
      iconWrap: 'bg-white/15 text-white ring-1 ring-white/20',
      filterValue: 'Em Andamento' as StatusFilter,
    },
    {
      label: 'Aguardando Peça',
      value: metrics.aguardandoPeca,
      icon: PackageSearch,
      cardClass:
        'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20',
      labelClass: 'text-amber-50',
      iconWrap: 'bg-white/15 text-white ring-1 ring-white/20',
      filterValue: 'Aguardando Peça' as StatusFilter,
    },
    {
      label: 'Concluídos',
      value: metrics.concluidos,
      icon: CheckCircle2,
      cardClass:
        'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20',
      labelClass: 'text-emerald-50',
      iconWrap: 'bg-white/15 text-white ring-1 ring-white/20',
      filterValue: 'Concluído' as StatusFilter,
    },
  ];

  const statusTabs: StatusFilter[] = ['Todos', ...STATUS_CHAMADO];

  return (
    <main className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
      {/* Cards de métricas com cores de fundo */}
      <section
        aria-label="Métricas de atendimento"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4"
      >
        {metricCards.map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.filterValue;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatusFilter(card.filterValue)}
              className={`rounded-2xl p-5 flex items-center justify-between gap-4 text-left transition-transform hover:-translate-y-0.5 cursor-pointer ${card.cardClass} ${
                isSelected ? 'ring-2 ring-slate-900/30 ring-offset-2 ring-offset-slate-100' : ''
              }`}
            >
              <div className="min-w-0">
                <p className={`text-xs font-semibold truncate ${card.labelClass}`}>
                  {card.label}
                </p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconWrap}`}
              >
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </section>

      {/* Painel de Chamados + Legenda de Cores */}
      <section
        aria-label="Filtros e listagem de chamados"
        className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden"
      >
        <div className="border-b border-slate-200/80 bg-slate-50/70 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Legenda:
            </span>
            {STATUS_CHAMADO.map((st) => {
              const style = STATUS_STYLES[st];
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) => (prev === st ? 'Todos' : st))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${style.legendChip} ${
                    active ? 'ring-2 ring-slate-900/20 shadow-2xs' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${style.dot}`}
                    aria-hidden="true"
                  />
                  <span>{style.label}</span>
                </button>
              );
            })}
          </div>

          {metrics.urgentesPendentes > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow-2xs">
              <Flame className="h-3.5 w-3.5" />
              <span>{metrics.urgentesPendentes} urgente(s) pendente(s)</span>
            </span>
          )}
        </div>

        <div className="border-b border-slate-100 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {statusTabs.map((tab) => {
                const isActive = statusFilter === tab;
                const count =
                  tab === 'Todos'
                    ? chamados.length
                    : chamados.filter((c) => c.status === tab).length;
                const label =
                  tab === 'Todos' ? 'Todos' : STATUS_STYLES[tab].label;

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
                    <span>{label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    isRefreshing ? 'animate-spin text-blue-600' : ''
                  }`}
                />
                <span>Atualizar</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-3">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por #protocolo, cliente, assunto, solicitante, e-mail ou setor..."
                aria-label="Buscar chamados"
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="relative">
              <Filter
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                value={prioridadeFilter}
                onChange={(e) =>
                  setPrioridadeFilter(e.target.value as PrioridadeFilter)
                }
                aria-label="Filtrar por prioridade"
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="Todas">Todas as prioridades</option>
                {PRIORIDADES.map((prioridade) => (
                  <option key={prioridade} value={prioridade}>
                    Prioridade: {prioridade}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {filteredChamados.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Inbox className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Nenhum chamado encontrado com os filtros atuais
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ajuste o status, a prioridade ou o termo de busca para visualizar
              outros registros.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table com cor de fundo conforme legenda */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3 pl-5 pr-3">Protocolo</th>
                    <th className="py-3 px-3">Cliente / Solicitante</th>
                    <th className="py-3 px-3">Assunto / Categoria</th>
                    <th className="py-3 px-3">Prioridade</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Abertura</th>
                    <th className="py-3 pl-3 pr-5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 text-sm">
                  {filteredChamados.map((chamado) => {
                    const statusStyle = STATUS_STYLES[chamado.status];
                    const prioridadeStyle =
                      PRIORIDADE_STYLES[chamado.prioridade];

                    return (
                      <tr
                        key={chamado.id}
                        className={`transition-colors ${statusStyle.rowBg}`}
                      >
                        <td className="py-3.5 pl-4 pr-3 whitespace-nowrap">
                          <Link
                            href={`/admin/chamado/${chamado.id}`}
                            className="inline-flex items-center rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white hover:bg-blue-600 transition-colors"
                          >
                            {formatProtocolo(chamado.protocolo)}
                          </Link>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <Link
                            href={`/admin/chamado/${chamado.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-700"
                          >
                            {chamado.cliente_nome ?? chamado.solicitante}
                          </Link>
                          <p className="text-xs text-slate-600">
                            {chamado.cliente_nome
                              ? `${chamado.solicitante} • ${chamado.departamento}`
                              : chamado.departamento}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 min-w-[220px]">
                          <Link
                            href={`/admin/chamado/${chamado.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-700 line-clamp-1 break-words"
                          >
                            {chamado.titulo}
                          </Link>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-600">
                            <span>{chamado.categoria}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 font-medium">
                              <MessageSquare className="h-3 w-3" />
                              {chamado.total_comentarios}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${prioridadeStyle.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${prioridadeStyle.dot}`}
                              aria-hidden="true"
                            />
                            {chamado.prioridade}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${statusStyle.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                              aria-hidden="true"
                            />
                            {statusStyle.label}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap text-xs font-medium text-slate-600">
                          {formatDateTime(chamado.criado_em)}
                        </td>

                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <Link
                            href={`/admin/chamado/${chamado.id}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:border-blue-400 hover:bg-blue-600 hover:text-white"
                          >
                            <span>Gerenciar</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards com cor de fundo conforme legenda */}
            <ul className="divide-y divide-slate-200/70 md:hidden">
              {filteredChamados.map((chamado) => {
                const statusStyle = STATUS_STYLES[chamado.status];
                const prioridadeStyle = PRIORIDADE_STYLES[chamado.prioridade];

                return (
                  <li key={chamado.id} className={`p-4 ${statusStyle.rowBg}`}>
                    <Link
                      href={`/admin/chamado/${chamado.id}`}
                      className="block space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {formatProtocolo(chamado.protocolo)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${prioridadeStyle.badge}`}
                          >
                            {chamado.prioridade}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusStyle.badge}`}
                          >
                            {statusStyle.label}
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {chamado.cliente_nome ?? chamado.solicitante}
                        </p>
                        <p className="text-xs text-slate-600">
                          {chamado.cliente_nome
                            ? `${chamado.solicitante} • ${chamado.departamento}`
                            : chamado.departamento}
                        </p>
                      </div>

                      <p className="text-sm font-semibold text-slate-800 break-words">
                        {chamado.titulo}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span>
                          {chamado.categoria} • {chamado.total_comentarios} resp.
                        </span>
                        <span>{formatDateTime(chamado.criado_em)}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
