'use client';

import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertCircle,
  AppWindow,
  Building2,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  Monitor,
  Send,
  Tags,
  Wifi,
} from 'lucide-react';
import {
  CATEGORIAS,
  DEPARTAMENTOS_SUGERIDOS,
  PRIORIDADES,
  PRIORIDADE_STYLES,
} from '@/lib/constants';
import type {
  Categoria,
  Chamado,
  ClienteSession,
  Motivo,
  Prioridade,
} from '@/lib/types';
import { validateCreateChamado } from '@/lib/validation';

interface TicketFormProps {
  cliente: ClienteSession;
  motivos: Motivo[];
  onSuccess: (chamado: Chamado) => void;
}

interface FormValues {
  solicitante: string;
  departamento: string;
  motivo_id: string;
  categoria: Categoria | '';
  prioridade: Prioridade;
  titulo: string;
  descricao: string;
}

const OUTRO_MOTIVO_VALUE = '__OUTRO__';

const INITIAL_VALUES: FormValues = {
  solicitante: '',
  departamento: '',
  motivo_id: '',
  categoria: '',
  prioridade: 'Média',
  titulo: '',
  descricao: '',
};

const CATEGORIA_ICONS: Record<Categoria, ReactNode> = {
  Hardware: <Monitor className="h-4 w-4" />,
  Software: <AppWindow className="h-4 w-4" />,
  'Rede/Internet': <Wifi className="h-4 w-4" />,
  'Acessos/Senhas': <KeyRound className="h-4 w-4" />,
  Outros: <HelpCircle className="h-4 w-4" />,
};

export default function TicketForm({
  cliente,
  motivos,
  onSuccess,
}: TicketFormProps) {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [selectedMotivoOption, setSelectedMotivoOption] = useState<string>('');
  const lastAutoTituloRef = useRef<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) {
      setSubmitError(null);
    }
  }

  function handleMotivoChange(optionValue: string) {
    setSelectedMotivoOption(optionValue);
    if (submitError) setSubmitError(null);

    if (!optionValue || optionValue === OUTRO_MOTIVO_VALUE) {
      setValues((prev) => {
        const shouldClearTitulo =
          lastAutoTituloRef.current !== null &&
          prev.titulo === lastAutoTituloRef.current;
        lastAutoTituloRef.current = null;
        return {
          ...prev,
          motivo_id: '',
          titulo: shouldClearTitulo ? '' : prev.titulo,
        };
      });
      return;
    }

    const found = motivos.find((m) => m.id === optionValue);
    if (!found) return;

    setValues((prev) => {
      const canOverwriteTitulo =
        prev.titulo.trim() === '' || prev.titulo === lastAutoTituloRef.current;
      const nextTitulo = canOverwriteTitulo ? found.nome : prev.titulo;
      if (canOverwriteTitulo) {
        lastAutoTituloRef.current = found.nome;
      }

      return {
        ...prev,
        motivo_id: found.id,
        titulo: nextTitulo,
      };
    });

    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.motivo_id;
      delete next.titulo;
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const payloadToValidate = {
      ...values,
      motivo_id:
        values.motivo_id && values.motivo_id !== OUTRO_MOTIVO_VALUE
          ? values.motivo_id
          : null,
    };

    const validation = validateCreateChamado(payloadToValidate);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/chamados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validation.data),
      });

      if (response.status === 401) {
        window.location.reload();
        return;
      }

      const payload = (await response.json()) as {
        chamado?: Chamado;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.chamado) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        setSubmitError(
          payload.error ?? 'Não foi possível abrir o chamado. Tente novamente.'
        );
        return;
      }

      setValues(INITIAL_VALUES);
      setSelectedMotivoOption('');
      lastAutoTituloRef.current = null;
      onSuccess(payload.chamado);
    } catch {
      setSubmitError(
        'Erro de conexão ao enviar o chamado. Verifique sua internet e tente novamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBaseClass =
    'w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20';

  function borderClass(field: string) {
    return fieldErrors[field]
      ? 'border-rose-400 focus:border-rose-500'
      : 'border-slate-300 focus:border-blue-600';
  }

  return (
    <section
      aria-labelledby="abrir-chamado-heading"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="mb-5 border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2
            id="abrir-chamado-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Abrir novo chamado de suporte
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Preencha os detalhes abaixo. Você receberá um número de{' '}
            <span className="font-medium text-slate-700">#protocolo</span> para
            acompanhar o atendimento.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700 self-start sm:self-auto">
          <Building2 className="h-4 w-4 text-blue-600 shrink-0" />
          <div className="leading-tight">
            <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Cliente / Unidade
            </span>
            <span className="font-semibold text-slate-900">{cliente.nome}</span>
          </div>
          <Lock className="h-3.5 w-3.5 text-slate-400 ml-1" />
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="solicitante"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Nome do solicitante <span className="text-rose-500">*</span>
            </label>
            <input
              id="solicitante"
              name="solicitante"
              type="text"
              autoComplete="name"
              placeholder="Quem está abrindo o chamado?"
              value={values.solicitante}
              onChange={(e) => updateField('solicitante', e.target.value)}
              aria-invalid={Boolean(fieldErrors.solicitante)}
              className={`${inputBaseClass} ${borderClass('solicitante')}`}
            />
            {fieldErrors.solicitante && (
              <p className="mt-1.5 text-xs text-rose-600">
                {fieldErrors.solicitante}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="departamento"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Setor / Departamento <span className="text-rose-500">*</span>
            </label>
            <input
              id="departamento"
              name="departamento"
              type="text"
              list="departamentos-sugeridos"
              placeholder="Ex.: Recepção, Financeiro, Enfermagem"
              value={values.departamento}
              onChange={(e) => updateField('departamento', e.target.value)}
              aria-invalid={Boolean(fieldErrors.departamento)}
              className={`${inputBaseClass} ${borderClass('departamento')}`}
            />
            <datalist id="departamentos-sugeridos">
              {DEPARTAMENTOS_SUGERIDOS.map((dep) => (
                <option key={dep} value={dep} />
              ))}
            </datalist>
            {fieldErrors.departamento && (
              <p className="mt-1.5 text-xs text-rose-600">
                {fieldErrors.departamento}
              </p>
            )}
          </div>
        </div>

        {/* Motivo do chamado */}
        <div>
          <label
            htmlFor="motivo-select"
            className="mb-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700"
          >
            <Tags className="h-4 w-4 text-blue-600" />
            <span>Motivo do chamado</span>
          </label>
          <select
            id="motivo-select"
            value={selectedMotivoOption}
            onChange={(e) => handleMotivoChange(e.target.value)}
            className={`${inputBaseClass} ${borderClass('motivo_id')}`}
          >
            <option value="">
              Selecione um motivo frequente (ou &ldquo;Outro motivo&rdquo;)...
            </option>
            {motivos.map((motivo) => (
              <option key={motivo.id} value={motivo.id}>
                {motivo.nome}
              </option>
            ))}
            <option value={OUTRO_MOTIVO_VALUE}>Outro motivo</option>
          </select>
          {fieldErrors.motivo_id && (
            <p className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.motivo_id}
            </p>
          )}
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            Prioridade <span className="text-rose-500">*</span>
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRIORIDADES.map((prioridade) => {
              const isSelected = values.prioridade === prioridade;
              const style = PRIORIDADE_STYLES[prioridade];

              return (
                <button
                  key={prioridade}
                  type="button"
                  onClick={() => updateField('prioridade', prioridade)}
                  aria-pressed={isSelected}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? style.pillActive
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${style.dot}`}
                    aria-hidden="true"
                  />
                  <span>{prioridade}</span>
                </button>
              );
            })}
          </div>
          {fieldErrors.prioridade && (
            <p className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.prioridade}
            </p>
          )}
        </div>

        <div>
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Categoria do problema <span className="text-rose-500">*</span>
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {CATEGORIAS.map((categoria) => {
              const isSelected = values.categoria === categoria;
              return (
                <button
                  key={categoria}
                  type="button"
                  onClick={() => updateField('categoria', categoria)}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={isSelected ? 'text-blue-600' : 'text-slate-400'}
                  >
                    {CATEGORIA_ICONS[categoria]}
                  </span>
                  <span className="truncate">{categoria}</span>
                </button>
              );
            })}
          </div>
          {fieldErrors.categoria && (
            <p className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.categoria}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="titulo"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Assunto / Título resumido <span className="text-rose-500">*</span>
          </label>
          <input
            id="titulo"
            name="titulo"
            type="text"
            placeholder="Ex.: Sem acesso ao sistema ERP após troca de senha"
            value={values.titulo}
            onChange={(e) => updateField('titulo', e.target.value)}
            aria-invalid={Boolean(fieldErrors.titulo)}
            className={`${inputBaseClass} ${borderClass('titulo')}`}
          />
          {fieldErrors.titulo && (
            <p className="mt-1.5 text-xs text-rose-600">{fieldErrors.titulo}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="descricao"
              className="block text-sm font-medium text-slate-700"
            >
              Descrição detalhada <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-slate-400">
              {values.descricao.length}/4000
            </span>
          </div>
          <textarea
            id="descricao"
            name="descricao"
            rows={4}
            maxLength={4000}
            placeholder="Explique o que está acontecendo, mensagens de erro exibidas, equipamento afetado ou desde quando o problema ocorre..."
            value={values.descricao}
            onChange={(e) => updateField('descricao', e.target.value)}
            aria-invalid={Boolean(fieldErrors.descricao)}
            className={`${inputBaseClass} resize-y ${borderClass('descricao')}`}
          />
          {fieldErrors.descricao && (
            <p className="mt-1.5 text-xs text-rose-600">
              {fieldErrors.descricao}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
          <p className="text-xs text-slate-500">
            Campos marcados com <span className="text-rose-500">*</span> são
            obrigatórios.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Registrando chamado...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                <span>Enviar Chamado</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
