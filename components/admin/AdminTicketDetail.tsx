'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Keyboard,
  Laptop,
  Loader2,
  Mail,
  MessageSquare,
  Monitor,
  MonitorSmartphone,
  Mouse,
  Save,
  Send,
  ShieldCheck,
  Tag,
  Tags,
  User,
} from 'lucide-react';
import {
  addAdminCommentAction,
  updateChamadoAction,
} from '@/app/admin/actions';
import {
  PRIORIDADES,
  PRIORIDADE_STYLES,
  STATUS_CHAMADO,
  STATUS_STYLES,
  formatDateTime,
  formatProtocolo,
} from '@/lib/constants';
import type {
  ChamadoComComentarios,
  Comentario,
  Prioridade,
  StatusChamado,
} from '@/lib/types';

interface AdminTicketDetailProps {
  chamado: ChamadoComComentarios;
}

export default function AdminTicketDetail({
  chamado: initialChamado,
}: AdminTicketDetailProps) {
  const [status, setStatus] = useState<StatusChamado>(initialChamado.status);
  const [prioridade, setPrioridade] = useState<Prioridade>(
    initialChamado.prioridade
  );
  const [savedStatus, setSavedStatus] = useState<StatusChamado>(
    initialChamado.status
  );
  const [savedPrioridade, setSavedPrioridade] = useState<Prioridade>(
    initialChamado.prioridade
  );
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [metaSaved, setMetaSaved] = useState(false);

  const [comentarios, setComentarios] = useState<Comentario[]>(
    initialChamado.comentarios
  );
  const [mensagem, setMensagem] = useState('');
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [commentSaved, setCommentSaved] = useState(false);
  const [copiedAnydesk, setCopiedAnydesk] = useState(false);

  async function handleCopyAnydesk(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedAnydesk(true);
      window.setTimeout(() => setCopiedAnydesk(false), 2000);
    } catch {
      setCopiedAnydesk(false);
    }
  }

  const statusStyle = STATUS_STYLES[savedStatus];
  const prioridadeStyle = PRIORIDADE_STYLES[savedPrioridade];
  const hasMetaChanges =
    status !== savedStatus || prioridade !== savedPrioridade;

  async function handleSaveMeta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMetaError(null);
    setMetaSaved(false);
    setIsSavingMeta(true);

    const result = await updateChamadoAction(initialChamado.id, {
      status,
      prioridade,
    });

    setIsSavingMeta(false);

    if (!result.ok) {
      setMetaError(result.error);
      return;
    }

    setSavedStatus(result.chamado.status);
    setSavedPrioridade(result.chamado.prioridade);
    setStatus(result.chamado.status);
    setPrioridade(result.chamado.prioridade);
    setMetaSaved(true);
    window.setTimeout(() => setMetaSaved(false), 3000);
  }

  async function handleAddComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCommentError(null);
    setCommentSaved(false);

    if (mensagem.trim().length < 2) {
      setCommentError('Escreva uma resposta com pelo menos 2 caracteres.');
      return;
    }

    setIsSendingComment(true);
    const result = await addAdminCommentAction(initialChamado.id, mensagem);
    setIsSendingComment(false);

    if (!result.ok) {
      setCommentError(result.error);
      return;
    }

    setComentarios((prev) => [...prev, result.comentario]);
    setMensagem('');
    setCommentSaved(true);
    window.setTimeout(() => setCommentSaved(false), 3000);
  }

  return (
    <main className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Voltar para lista de chamados</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna principal: Detalhes + Histórico/Chat */}
          <div className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-6">
            <section
              className={`rounded-2xl border p-5 sm:p-6 shadow-sm ${statusStyle.cardBg}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {formatProtocolo(initialChamado.protocolo)}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${statusStyle.badge}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                      aria-hidden="true"
                    />
                    {statusStyle.label}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${prioridadeStyle.badge}`}
                  >
                    Prioridade: {savedPrioridade}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5" />
                  Aberto em {formatDateTime(initialChamado.criado_em)}
                </span>
              </div>

              <h2 className="mt-4 text-lg sm:text-xl font-semibold text-slate-900 break-words">
                {initialChamado.titulo}
              </h2>

              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200/60 whitespace-pre-wrap break-words leading-relaxed">
                {initialChamado.descricao}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Histórico de Atendimento
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                    {comentarios.length}
                  </span>
                </div>
              </div>

              {comentarios.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-sm text-slate-500">
                  Nenhuma resposta registrada até o momento. Envie a primeira
                  atualização abaixo.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {comentarios.map((comentario) => {
                    const isSupport = comentario.autor === 'Suporte TI';
                    return (
                      <li
                        key={comentario.id}
                        className={`rounded-xl border p-4 ${
                          isSupport
                            ? 'border-blue-200/80 bg-blue-50/40'
                            : 'border-slate-200/80 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {isSupport ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
                                <ShieldCheck className="h-3 w-3" />
                                {comentario.autor}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-900">
                                <User className="h-3.5 w-3.5 text-slate-400" />
                                {comentario.autor}
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-400">
                            {formatDateTime(comentario.criado_em)}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {comentario.mensagem}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}

              <form
                onSubmit={handleAddComment}
                noValidate
                className="mt-6 border-t border-slate-100 pt-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="admin-reply"
                    className="text-sm font-semibold text-slate-800"
                  >
                    Adicionar resposta como{' '}
                    <span className="text-blue-700">Suporte TI</span>
                  </label>
                  {commentSaved && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resposta enviada!
                    </span>
                  )}
                </div>

                {commentError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{commentError}</span>
                  </div>
                )}

                <textarea
                  id="admin-reply"
                  rows={4}
                  maxLength={2000}
                  value={mensagem}
                  onChange={(e) => {
                    setMensagem(e.target.value);
                    if (commentError) setCommentError(null);
                  }}
                  placeholder="Escreva a atualização, orientação técnica ou solução aplicada. Esta mensagem ficará visível para o colaborador na consulta de protocolo."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 resize-y focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">
                    {mensagem.length}/2000
                  </span>

                  <button
                    type="submit"
                    disabled={isSendingComment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                  >
                    {isSendingComment ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Enviando...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Enviar Resposta</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </section>
          </div>

          {/* Barra lateral: Controles + Solicitante */}
          <aside className="lg:col-span-4 xl:col-span-3 min-w-0 space-y-6">
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-slate-900">
                Status e Prioridade
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Atualize o estágio do atendimento ou reclassifique a urgência.
              </p>

              {metaError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{metaError}</span>
                </div>
              )}

              {metaSaved && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>Alterações salvas com sucesso!</span>
                </div>
              )}

              <form onSubmit={handleSaveMeta} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="ticket-status"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    Status do Chamado
                  </label>
                  <select
                    id="ticket-status"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value as StatusChamado);
                      setMetaSaved(false);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {STATUS_CHAMADO.map((item) => (
                      <option key={item} value={item}>
                        {STATUS_STYLES[item].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ticket-prioridade"
                    className="mb-1.5 block text-xs font-medium text-slate-700"
                  >
                    Prioridade
                  </label>
                  <select
                    id="ticket-prioridade"
                    value={prioridade}
                    onChange={(e) => {
                      setPrioridade(e.target.value as Prioridade);
                      setMetaSaved(false);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {PRIORIDADES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSavingMeta || !hasMetaChanges}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {isSavingMeta ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Salvar alterações</span>
                    </>
                  )}
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-3.5">
              <h3 className="text-sm font-semibold text-slate-900">
                Dados do Solicitante
              </h3>

              <dl className="space-y-3 text-sm">
                {initialChamado.cliente_nome && (
                  <div className="flex items-start gap-2.5">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <div>
                      <dt className="text-xs text-slate-500">
                        Cliente / Empresa
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {initialChamado.cliente_nome}
                      </dd>
                    </div>
                  </div>
                )}

                {initialChamado.cliente_anydesk && (
                  <div className="flex items-start gap-2.5">
                    <MonitorSmartphone className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div className="min-w-0 flex-1">
                      <dt className="text-xs text-slate-500">AnyDesk</dt>
                      <dd className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-900">
                          {initialChamado.cliente_anydesk}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyAnydesk(
                              initialChamado.cliente_anydesk ?? ''
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {copiedAnydesk ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-700">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </dd>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-xs text-slate-500">Colaborador</dt>
                    <dd className="font-medium text-slate-900">
                      {initialChamado.solicitante}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <dt className="text-xs text-slate-500">E-mail</dt>
                    <dd className="truncate">
                      <a
                        href={`mailto:${initialChamado.email}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {initialChamado.email}
                      </a>
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-xs text-slate-500">Departamento</dt>
                    <dd className="font-medium text-slate-900">
                      {initialChamado.departamento}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Tag className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <div>
                    <dt className="text-xs text-slate-500">Categoria</dt>
                    <dd className="font-medium text-slate-900">
                      {initialChamado.categoria}
                    </dd>
                  </div>
                </div>

                {initialChamado.motivo_nome && (
                  <div className="flex items-start gap-2.5">
                    <Tags className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div>
                      <dt className="text-xs text-slate-500">Motivo</dt>
                      <dd className="font-medium text-slate-900">
                        {initialChamado.motivo_nome}
                      </dd>
                    </div>
                  </div>
                )}
              </dl>
            </section>

            {initialChamado.cliente_computadores &&
            initialChamado.cliente_computadores.length > 0 ? (
              <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-blue-600" />
                  <h3 className="text-sm font-semibold text-slate-900">
                    Computadores do Cliente
                  </h3>
                </div>

                <div className="space-y-3">
                  {initialChamado.cliente_computadores.map((comp, idx) => {
                    const isSameSetor =
                      Boolean(comp.setor) &&
                      comp.setor?.trim().toLowerCase() ===
                        initialChamado.departamento.trim().toLowerCase();

                    const equipItems = (
                      [
                        {
                          label: 'Gabinete',
                          icon: Cpu,
                          pat: comp.gabinete_patrimonio,
                          sn: comp.gabinete_numero_serie,
                        },
                        {
                          label: 'Monitor',
                          icon: Monitor,
                          pat: comp.monitor_patrimonio,
                          sn: comp.monitor_numero_serie,
                        },
                        {
                          label: 'Teclado',
                          icon: Keyboard,
                          pat: comp.teclado_patrimonio,
                          sn: comp.teclado_numero_serie,
                        },
                        {
                          label: 'Mouse',
                          icon: Mouse,
                          pat: comp.mouse_patrimonio,
                          sn: comp.mouse_numero_serie,
                        },
                      ] as const
                    ).filter((item) => item.pat || item.sn);

                    return (
                      <div
                        key={comp.id}
                        className={`rounded-xl border p-3 text-xs space-y-2 ${
                          isSameSetor
                            ? 'border-blue-300 bg-blue-50/40'
                            : 'border-slate-200/80 bg-slate-50/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                            Computador #{idx + 1}
                          </span>
                          {comp.setor && (
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                isSameSetor
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200'
                              }`}
                            >
                              Setor: {comp.setor}
                            </span>
                          )}
                        </div>

                        {equipItems.length > 0 && (
                          <div className="space-y-1.5">
                            {equipItems.map((item) => {
                              const Icon = item.icon;
                              return (
                                <div
                                  key={item.label}
                                  className="rounded-lg border border-slate-200/70 bg-white p-2"
                                >
                                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                                    <Icon className="h-3.5 w-3.5 text-slate-500" />
                                    <span>{item.label}</span>
                                  </div>
                                  <div className="mt-0.5 space-y-0.5 text-slate-600">
                                    {item.pat && (
                                      <p>
                                        Patrimônio:{' '}
                                        <span className="font-mono font-medium text-slate-900">
                                          {item.pat}
                                        </span>
                                      </p>
                                    )}
                                    {item.sn && (
                                      <p>
                                        Nº de Série:{' '}
                                        <span className="font-mono font-medium text-slate-900">
                                          {item.sn}
                                        </span>
                                      </p>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : (
              initialChamado.cliente_equipamentos && (
                <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <Laptop className="h-4 w-4 text-blue-600" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Equipamentos do Cliente
                    </h3>
                  </div>

                  <div className="space-y-2.5">
                    {(
                      [
                        {
                          label: 'Gabinete',
                          icon: Cpu,
                          pat: initialChamado.cliente_equipamentos
                            .gabinete_patrimonio,
                          sn: initialChamado.cliente_equipamentos
                            .gabinete_numero_serie,
                        },
                        {
                          label: 'Monitor',
                          icon: Monitor,
                          pat: initialChamado.cliente_equipamentos
                            .monitor_patrimonio,
                          sn: initialChamado.cliente_equipamentos
                            .monitor_numero_serie,
                        },
                        {
                          label: 'Teclado',
                          icon: Keyboard,
                          pat: initialChamado.cliente_equipamentos
                            .teclado_patrimonio,
                          sn: initialChamado.cliente_equipamentos
                            .teclado_numero_serie,
                        },
                        {
                          label: 'Mouse',
                          icon: Mouse,
                          pat: initialChamado.cliente_equipamentos
                            .mouse_patrimonio,
                          sn: initialChamado.cliente_equipamentos
                            .mouse_numero_serie,
                        },
                      ] as const
                    ).map((item) => {
                      if (!item.pat && !item.sn) return null;
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.label}
                          className="rounded-xl border border-slate-200/80 bg-slate-50 p-3 text-xs"
                        >
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            <Icon className="h-3.5 w-3.5 text-slate-500" />
                            <span>{item.label}</span>
                          </div>
                          <div className="mt-1 space-y-0.5 text-slate-600">
                            {item.pat && (
                              <p>
                                Patrimônio:{' '}
                                <span className="font-mono font-medium text-slate-900">
                                  {item.pat}
                                </span>
                              </p>
                            )}
                            {item.sn && (
                              <p>
                                Nº de Série:{' '}
                                <span className="font-mono font-medium text-slate-900">
                                  {item.sn}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )
            )}
          </aside>
        </div>
      </main>
  );
}
