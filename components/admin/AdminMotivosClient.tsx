'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  PlusCircle,
  Power,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import {
  createMotivoAction,
  deleteMotivoAction,
  toggleMotivoAtivoAction,
  updateMotivoAction,
} from '@/app/admin/motivos/actions';
import { formatDateTime } from '@/lib/constants';
import type { MotivoAdmin } from '@/lib/types';
import { validateMotivoInput } from '@/lib/validation';

interface AdminMotivosClientProps {
  motivos: MotivoAdmin[];
}

export default function AdminMotivosClient({
  motivos: initialMotivos,
}: AdminMotivosClientProps) {
  const [motivos, setMotivos] = useState<MotivoAdmin[]>(initialMotivos);
  const [searchTerm, setSearchTerm] = useState('');

  // Create form state
  const [nome, setNome] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Action feedback & per-item loading
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Edit modal state
  const [editTarget, setEditTarget] = useState<MotivoAdmin | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<MotivoAdmin | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredMotivos = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return motivos;
    return motivos.filter((m) => m.nome.toLowerCase().includes(term));
  }, [motivos, searchTerm]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);
    setCreateSuccess(null);

    const validation = validateMotivoInput({
      nome,
      categoria: null,
      prioridade_padrao: 'Média',
    });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsCreating(true);

    const result = await createMotivoAction(validation.data);
    setIsCreating(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      }
      setCreateError(result.error);
      return;
    }

    setMotivos((prev) => [result.motivo, ...prev]);
    setNome('');
    setCreateSuccess(`Motivo "${result.motivo.nome}" cadastrado com sucesso!`);
    window.setTimeout(() => setCreateSuccess(null), 4000);
  }

  async function handleToggleAtivo(motivo: MotivoAdmin) {
    setActionFeedback(null);
    setTogglingId(motivo.id);

    const nextAtivo = !motivo.ativo;
    const result = await toggleMotivoAtivoAction(motivo.id, nextAtivo);
    setTogglingId(null);

    if (!result.ok) {
      setActionFeedback({ type: 'error', message: result.error });
      return;
    }

    setMotivos((prev) =>
      prev.map((m) =>
        m.id === motivo.id ? { ...m, ativo: result.ativo } : m
      )
    );
    setActionFeedback({
      type: 'success',
      message: result.ativo
        ? `Motivo "${motivo.nome}" ativado.`
        : `Motivo "${motivo.nome}" desativado.`,
    });
    window.setTimeout(() => setActionFeedback(null), 3500);
  }

  function openEditModal(motivo: MotivoAdmin) {
    setEditTarget(motivo);
    setEditNome(motivo.nome);
    setEditError(null);
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editTarget) return;

    setEditError(null);
    const validation = validateMotivoInput({
      nome: editNome,
      categoria: null,
      prioridade_padrao: editTarget.prioridade_padrao || 'Média',
    });
    if (!validation.valid) {
      setEditError(
        Object.values(validation.errors)[0] ?? 'Verifique os campos.'
      );
      return;
    }

    setIsSavingEdit(true);
    const result = await updateMotivoAction(editTarget.id, validation.data);
    setIsSavingEdit(false);

    if (!result.ok) {
      setEditError(result.error);
      return;
    }

    setMotivos((prev) =>
      prev.map((m) =>
        m.id === editTarget.id
          ? {
              ...m,
              nome: result.motivo.nome,
              categoria: result.motivo.categoria,
              prioridade_padrao: result.motivo.prioridade_padrao,
            }
          : m
      )
    );
    setEditTarget(null);
    setActionFeedback({
      type: 'success',
      message: `Motivo "${result.motivo.nome}" atualizado.`,
    });
    window.setTimeout(() => setActionFeedback(null), 3500);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    const result = await deleteMotivoAction(deleteTarget.id);
    setIsDeleting(false);

    if (!result.ok) {
      setActionFeedback({ type: 'error', message: result.error });
      setDeleteTarget(null);
      return;
    }

    const removedName = deleteTarget.nome;
    setMotivos((prev) => prev.filter((m) => m.id !== deleteTarget.id));
    setDeleteTarget(null);
    setActionFeedback({
      type: 'success',
      message: `Motivo "${removedName}" excluído.`,
    });
    window.setTimeout(() => setActionFeedback(null), 3500);
  }

  return (
    <main className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
      {/* Formulário rápido compacto no topo */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:px-4 sm:py-3 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <PlusCircle className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-semibold text-slate-900">
            Cadastrar Novo Motivo
          </h2>
        </div>

        {createError && (
          <div
            role="alert"
            className="mt-2.5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <span>{createError}</span>
          </div>
        )}

        {createSuccess && (
          <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{createSuccess}</span>
          </div>
        )}

        <form
          onSubmit={handleCreate}
          noValidate
          className="mt-2.5 flex flex-col sm:flex-row sm:items-end gap-2.5"
        >
          <div className="flex-1 min-w-0">
            <label
              htmlFor="motivo-nome"
              className="mb-0.5 block text-[11px] font-medium text-slate-700"
            >
              Nome do motivo <span className="text-rose-500">*</span>
            </label>
            <input
              id="motivo-nome"
              type="text"
              placeholder="Ex.: Sem internet, Impressora não liga"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                if (fieldErrors.nome) {
                  setFieldErrors((p) => ({ ...p, nome: '' }));
                }
              }}
              className={`w-full rounded-lg border bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                fieldErrors.nome
                  ? 'border-rose-400 focus:border-rose-500'
                  : 'border-slate-300 focus:border-blue-600'
              }`}
            />
            {fieldErrors.nome && (
              <p className="mt-0.5 text-[11px] text-rose-600">
                {fieldErrors.nome}
              </p>
            )}
          </div>

          <div className="sm:w-40 shrink-0">
            <button
              type="submit"
              disabled={isCreating}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Adicionar</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Lista / Tabela */}
      <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Motivos Cadastrados
            </h2>
            <div className="relative w-full sm:w-72 md:w-80">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrar motivos..."
                aria-label="Filtrar motivos"
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          {actionFeedback && (
            <div
              role={actionFeedback.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                actionFeedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {actionFeedback.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span>{actionFeedback.message}</span>
            </div>
          )}
        </div>

        {filteredMotivos.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Tags className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              Nenhum motivo encontrado
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Cadastre um motivo acima para disponibilizá-lo na abertura de
              chamados.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 pl-5 pr-3">Motivo</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Chamados</th>
                    <th className="py-3 px-3">Criado em</th>
                    <th className="py-3 pl-3 pr-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredMotivos.map((motivo) => (
                    <tr
                      key={motivo.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="py-3.5 pl-5 pr-3 font-medium text-slate-900">
                        {motivo.nome}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            motivo.ativo
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                              : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
                          }`}
                        >
                          {motivo.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600">
                        {motivo.total_chamados}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-xs text-slate-500">
                        {formatDateTime(motivo.criado_em)}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(motivo)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5 text-slate-500" />
                            <span>Editar</span>
                          </button>

                          <button
                            type="button"
                            disabled={togglingId === motivo.id}
                            onClick={() => handleToggleAtivo(motivo)}
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer ${
                              motivo.ativo
                                ? 'border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100'
                                : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            {togglingId === motivo.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Power className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {motivo.ativo ? 'Desativar' : 'Ativar'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(motivo)}
                            aria-label={`Excluir motivo ${motivo.nome}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {filteredMotivos.map((motivo) => (
                <li key={motivo.id} className="p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {motivo.nome}
                      </p>
                      <p className="text-xs text-slate-500">
                        {motivo.total_chamados} chamado(s)
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        motivo.ativo
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                          : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
                      }`}
                    >
                      {motivo.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(motivo)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Editar</span>
                      </button>

                      <button
                        type="button"
                        disabled={togglingId === motivo.id}
                        onClick={() => handleToggleAtivo(motivo)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>{motivo.ativo ? 'Desativar' : 'Ativar'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(motivo)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Excluir</span>
                      </button>
                    </div>
                  </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Modal de edição */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-motivo-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setEditTarget(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              aria-label="Fechar modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3
              id="edit-motivo-title"
              className="text-lg font-semibold text-slate-900"
            >
              Editar Motivo
            </h3>

            {editError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="edit-motivo-nome"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Nome do motivo
                </label>
                <input
                  id="edit-motivo-nome"
                  type="text"
                  autoFocus
                  value={editNome}
                  onChange={(e) => setEditNome(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {isSavingEdit ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <span>Salvar alterações</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-motivo-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="delete-motivo-title"
              className="text-lg font-semibold text-slate-900"
            >
              Excluir motivo?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Tem certeza que deseja excluir o motivo{' '}
              <strong className="text-slate-900">{deleteTarget.nome}</strong>?
              Chamados antigos que usaram este motivo serão preservados.
            </p>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Excluindo...</span>
                  </>
                ) : (
                  <span>Excluir Motivo</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
