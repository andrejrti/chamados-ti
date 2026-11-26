'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
  Tag,
  User,
} from 'lucide-react';
import {
  PRIORIDADE_STYLES,
  STATUS_STYLES,
  formatDateTime,
  formatProtocolo,
} from '@/lib/constants';
import type { ChamadoComComentarios, Comentario } from '@/lib/types';
import { validateCreateComentario } from '@/lib/validation';

interface TicketCardProps {
  chamado: ChamadoComComentarios;
  onCommentAdded: (chamadoId: string, comentario: Comentario) => void;
}

export default function TicketCard({
  chamado,
  onCommentAdded,
}: TicketCardProps) {
  const [autor, setAutor] = useState(chamado.solicitante);
  const [mensagem, setMensagem] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replySuccess, setReplySuccess] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const statusStyle = STATUS_STYLES[chamado.status];
  const prioridadeStyle = PRIORIDADE_STYLES[chamado.prioridade];
  const isConcluido = chamado.status === 'Concluído';

  async function handleReplySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReplyError(null);
    setReplySuccess(false);

    const validation = validateCreateComentario({ autor, mensagem });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSending(true);

    try {
      const response = await fetch(`/api/chamados/${chamado.id}/comentarios`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.data),
      });

      if (response.status === 401) {
        window.location.reload();
        return;
      }

      const payload = (await response.json()) as {
        comentario?: Comentario;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.comentario) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        setReplyError(
          payload.error ?? 'Não foi possível enviar sua réplica.'
        );
        return;
      }

      onCommentAdded(chamado.id, payload.comentario);
      setMensagem('');
      setReplySuccess(true);
      window.setTimeout(() => setReplySuccess(false), 3000);
    } catch {
      setReplyError(
        'Erro de conexão ao enviar a réplica. Tente novamente.'
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <article
      className={`rounded-2xl border shadow-sm overflow-hidden ${statusStyle.cardBg}`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
              {formatProtocolo(chamado.protocolo)}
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
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${prioridadeStyle.badge}`}
            >
              Prioridade: {chamado.prioridade}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <CalendarClock className="h-3.5 w-3.5" />
            {formatDateTime(chamado.criado_em)}
          </span>
        </div>

        <h3 className="mt-4 text-base sm:text-lg font-semibold text-slate-900 break-words">
          {chamado.titulo}
        </h3>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-slate-400" />
            {chamado.solicitante} ({chamado.email})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-slate-400" />
            {chamado.departamento}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-slate-400" />
            {chamado.categoria}
          </span>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200/60 whitespace-pre-wrap break-words leading-relaxed">
          {chamado.descricao}
        </div>

        <p className="mt-2.5 text-xs text-slate-500">
          Situação atual: <span className="font-medium">{statusStyle.description}</span>
        </p>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/60 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <MessageSquare className="h-4 w-4 text-blue-600" />
          <span>Respostas da TI e Atualizações</span>
          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-medium text-slate-700">
            {chamado.comentarios.length}
          </span>
        </div>

        {chamado.comentarios.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-3.5 text-xs sm:text-sm text-slate-500">
            Ainda não há respostas registradas neste chamado. Caso precise
            adicionar novas informações, utilize o campo abaixo.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {chamado.comentarios.map((comentario) => {
              const isSupport = comentario.autor === 'Suporte TI';
              return (
                <li
                  key={comentario.id}
                  className={`rounded-xl border p-3.5 sm:p-4 shadow-2xs ${
                    isSupport
                      ? 'border-blue-200/80 bg-blue-50/40'
                      : 'border-slate-200/80 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {isSupport ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">
                        <ShieldCheck className="h-3 w-3" />
                        {comentario.autor}
                      </span>
                    ) : (
                      <span className="text-xs sm:text-sm font-semibold text-slate-900">
                        {comentario.autor}
                      </span>
                    )}
                    <span className="text-xs text-slate-400">
                      {formatDateTime(comentario.criado_em)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 whitespace-pre-wrap break-words leading-relaxed">
                    {comentario.mensagem}
                  </p>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-5 border-t border-slate-200/70 pt-5">
          {isConcluido ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm text-slate-600">
              <Lock className="h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Este chamado foi marcado como <strong>Concluído</strong> e não
                aceita novas réplicas. Se o problema persistir, abra um novo
                chamado.
              </span>
            </div>
          ) : (
            <form onSubmit={handleReplySubmit} noValidate className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Enviar réplica ou informação adicional
                </span>
                {replySuccess && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Réplica adicionada!
                  </span>
                )}
              </div>

              {replyError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{replyError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor={`autor-${chamado.id}`}
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Seu nome
                </label>
                <input
                  id={`autor-${chamado.id}`}
                  type="text"
                  value={autor}
                  onChange={(e) => {
                    setAutor(e.target.value);
                    if (fieldErrors.autor) {
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.autor;
                        return next;
                      });
                    }
                  }}
                  placeholder={chamado.solicitante}
                  className="w-full sm:max-w-xs rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                {fieldErrors.autor && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.autor}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`mensagem-${chamado.id}`}
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Mensagem
                </label>
                <textarea
                  id={`mensagem-${chamado.id}`}
                  rows={3}
                  maxLength={2000}
                  value={mensagem}
                  onChange={(e) => {
                    setMensagem(e.target.value);
                    if (fieldErrors.mensagem) {
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.mensagem;
                        return next;
                      });
                    }
                  }}
                  placeholder="Escreva uma atualização ou resposta para a equipe de TI..."
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                    fieldErrors.mensagem
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-300 focus:border-blue-600'
                  }`}
                />
                {fieldErrors.mensagem && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.mensagem}
                  </p>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Enviando...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Enviar réplica</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </article>
  );
}
