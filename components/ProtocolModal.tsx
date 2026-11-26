'use client';

import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Search, X } from 'lucide-react';
import { formatProtocolo } from '@/lib/constants';
import type { Chamado } from '@/lib/types';

interface ProtocolModalProps {
  chamado: Chamado;
  onClose: () => void;
  onTrack: () => void;
}

export default function ProtocolModal({
  chamado,
  onClose,
  onTrack,
}: ProtocolModalProps) {
  const [copied, setCopied] = useState(false);
  const protocoloFormatado = formatProtocolo(chamado.protocolo);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(protocoloFormatado);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback caso o navegador restrinja acesso à área de transferência
      setCopied(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="protocol-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white p-6 sm:p-7 shadow-xl ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar janela de confirmação"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <h2
            id="protocol-modal-title"
            className="mt-4 text-xl font-semibold text-slate-900"
          >
            Chamado aberto com sucesso!
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Nossa equipe de TI já recebeu sua solicitação. Use o protocolo abaixo
            para acompanhar o andamento:
          </p>

          <div className="mt-5 w-full rounded-xl border border-blue-200 bg-blue-50/70 p-4">
            <span className="text-xs font-medium uppercase tracking-wider text-blue-700">
              Número do Protocolo
            </span>
            <div className="mt-1.5 flex items-center justify-center gap-3">
              <span className="font-mono text-3xl font-bold tracking-tight text-blue-900">
                {protocoloFormatado}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 shadow-2xs transition-colors hover:bg-blue-50 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-4 w-full rounded-xl bg-slate-50 px-4 py-3 text-left text-xs text-slate-600 space-y-1">
            <p className="truncate">
              <span className="font-medium text-slate-800">Assunto:</span>{' '}
              {chamado.titulo}
            </p>
            <p>
              <span className="font-medium text-slate-800">Categoria:</span>{' '}
              {chamado.categoria} •{' '}
              <span className="font-medium text-slate-800">Prioridade:</span>{' '}
              {chamado.prioridade}
            </p>
          </div>

          <div className="mt-6 flex w-full flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onTrack}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>Acompanhar este chamado</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Abrir outro
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
