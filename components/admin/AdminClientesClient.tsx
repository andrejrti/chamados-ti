'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  Keyboard,
  Laptop,
  Loader2,
  Monitor,
  MonitorSmartphone,
  Mouse,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createClienteAction,
  deleteClienteAction,
  updateClienteAction,
  updateClienteEquipamentosAction,
} from '@/app/admin/clientes/actions';
import { DEPARTAMENTOS_SUGERIDOS, formatDateTime } from '@/lib/constants';
import type {
  ClienteAdmin,
  ComputadorCliente,
  EquipamentosCliente,
} from '@/lib/types';
import {
  validateCreateCliente,
  validateUpdateCliente,
  validateUpdateClienteEquipamentos,
} from '@/lib/validation';

interface AdminClientesClientProps {
  clientes: ClienteAdmin[];
}

interface EquipamentoFormState {
  gabinete_patrimonio: string;
  gabinete_numero_serie: string;
  monitor_patrimonio: string;
  monitor_numero_serie: string;
  teclado_patrimonio: string;
  teclado_numero_serie: string;
  mouse_patrimonio: string;
  mouse_numero_serie: string;
}

interface ComputadorFormState extends EquipamentoFormState {
  tempId: string;
  setor: string;
}

let nextComputadorSeq = 1;

function createEmptyComputador(): ComputadorFormState {
  const seq = nextComputadorSeq;
  nextComputadorSeq += 1;
  return {
    tempId: `comp-${seq}`,
    setor: '',
    gabinete_patrimonio: '',
    gabinete_numero_serie: '',
    monitor_patrimonio: '',
    monitor_numero_serie: '',
    teclado_patrimonio: '',
    teclado_numero_serie: '',
    mouse_patrimonio: '',
    mouse_numero_serie: '',
  };
}

const EQUIPAMENTO_GROUPS: {
  label: string;
  icon: typeof Cpu;
  patrimonioKey: keyof EquipamentoFormState;
  serieKey: keyof EquipamentoFormState;
}[] = [
  {
    label: 'Gabinete',
    icon: Cpu,
    patrimonioKey: 'gabinete_patrimonio',
    serieKey: 'gabinete_numero_serie',
  },
  {
    label: 'Monitor',
    icon: Monitor,
    patrimonioKey: 'monitor_patrimonio',
    serieKey: 'monitor_numero_serie',
  },
  {
    label: 'Teclado',
    icon: Keyboard,
    patrimonioKey: 'teclado_patrimonio',
    serieKey: 'teclado_numero_serie',
  },
  {
    label: 'Mouse',
    icon: Mouse,
    patrimonioKey: 'mouse_patrimonio',
    serieKey: 'mouse_numero_serie',
  },
];

const PRIMARY_EQUIPAMENTO_GROUPS = EQUIPAMENTO_GROUPS.slice(0, 2);

function toComputadoresFormState(
  computadores: ComputadorCliente[]
): ComputadorFormState[] {
  if (computadores.length === 0) {
    return [createEmptyComputador()];
  }
  return computadores.map((comp) => {
    const empty = createEmptyComputador();
    return {
      tempId: comp.id || empty.tempId,
      setor: comp.setor ?? '',
      gabinete_patrimonio: comp.gabinete_patrimonio ?? '',
      gabinete_numero_serie: comp.gabinete_numero_serie ?? '',
      monitor_patrimonio: comp.monitor_patrimonio ?? '',
      monitor_numero_serie: comp.monitor_numero_serie ?? '',
      teclado_patrimonio: comp.teclado_patrimonio ?? '',
      teclado_numero_serie: comp.teclado_numero_serie ?? '',
      mouse_patrimonio: comp.mouse_patrimonio ?? '',
      mouse_numero_serie: comp.mouse_numero_serie ?? '',
    };
  });
}

function hasAnyEquipamento(item: EquipamentosCliente): boolean {
  return EQUIPAMENTO_GROUPS.some(
    (g) => Boolean(item[g.patrimonioKey]) || Boolean(item[g.serieKey])
  );
}

function toPayloadComputadores(list: ComputadorFormState[]) {
  return list.map((item) => ({
    setor: item.setor.trim() || null,
    gabinete_patrimonio: item.gabinete_patrimonio.trim() || null,
    gabinete_numero_serie: item.gabinete_numero_serie.trim() || null,
    monitor_patrimonio: item.monitor_patrimonio.trim() || null,
    monitor_numero_serie: item.monitor_numero_serie.trim() || null,
    teclado_patrimonio: item.teclado_patrimonio.trim() || null,
    teclado_numero_serie: item.teclado_numero_serie.trim() || null,
    mouse_patrimonio: item.mouse_patrimonio.trim() || null,
    mouse_numero_serie: item.mouse_numero_serie.trim() || null,
  }));
}

interface ComputadoresFieldsListProps {
  computadores: ComputadorFormState[];
  onChange: (next: ComputadorFormState[]) => void;
  idPrefix: string;
  fieldErrors?: Record<string, string>;
  columnsClassName?: string;
  groups?: typeof EQUIPAMENTO_GROUPS;
}

function ComputadoresFieldsList({
  computadores,
  onChange,
  idPrefix,
  fieldErrors = {},
  columnsClassName = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5',
  groups = EQUIPAMENTO_GROUPS,
}: ComputadoresFieldsListProps) {
  function handleAdd() {
    onChange([...computadores, createEmptyComputador()]);
  }

  function handleRemove(tempId: string) {
    if (computadores.length <= 1) {
      onChange([createEmptyComputador()]);
      return;
    }
    onChange(computadores.filter((item) => item.tempId !== tempId));
  }

  function handleUpdateField(
    tempId: string,
    key: keyof ComputadorFormState,
    value: string
  ) {
    onChange(
      computadores.map((item) =>
        item.tempId === tempId ? { ...item, [key]: value } : item
      )
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
          <Laptop className="h-3.5 w-3.5 text-blue-600" />
          <span>Computadores e Equipamentos (Opcional)</span>
          <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
            {computadores.length}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-100 cursor-pointer"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Adicionar Computador</span>
        </button>
      </div>

      <div className="space-y-2">
        {computadores.map((comp, index) => {
          const setorErr = fieldErrors[`computadores.${index}.setor`];
          return (
            <div
              key={comp.tempId}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 space-y-2"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 pb-2">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                  <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white shrink-0">
                    Computador #{index + 1}
                  </span>

                  <div className="flex-1 min-w-[200px] max-w-md">
                    <label
                      htmlFor={`${idPrefix}-setor-${comp.tempId}`}
                      className="sr-only"
                    >
                      Setor do Computador #{index + 1}
                    </label>
                    <input
                      id={`${idPrefix}-setor-${comp.tempId}`}
                      type="text"
                      list="setores-computadores"
                      placeholder="Setor (ex.: Recepção, Financeiro, Sala 02)"
                      value={comp.setor}
                      onChange={(e) =>
                        handleUpdateField(comp.tempId, 'setor', e.target.value)
                      }
                      className={`w-full rounded-lg border bg-white px-2.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                        setorErr
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                    {setorErr && (
                      <p className="mt-0.5 text-[11px] text-rose-600">
                        {setorErr}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemove(comp.tempId)}
                  className="inline-flex items-center gap-1 self-start sm:self-auto rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-medium text-rose-700 transition-colors hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{computadores.length > 1 ? 'Remover' : 'Limpar'}</span>
                </button>
              </div>

              <div className={columnsClassName}>
                {groups.map((group) => {
                  const Icon = group.icon;
                  const patErr =
                    fieldErrors[`computadores.${index}.${group.patrimonioKey}`];
                  const snErr =
                    fieldErrors[`computadores.${index}.${group.serieKey}`];

                  return (
                    <div
                      key={group.label}
                      className="rounded-lg border border-slate-200/80 bg-white p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <Icon className="h-3.5 w-3.5 text-slate-500" />
                        <span>{group.label}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`${idPrefix}-${comp.tempId}-${group.patrimonioKey}`}
                            className="mb-0.5 block text-[11px] font-medium text-slate-600"
                          >
                            Patrimônio
                          </label>
                          <input
                            id={`${idPrefix}-${comp.tempId}-${group.patrimonioKey}`}
                            type="text"
                            placeholder="Ex.: PAT-001"
                            value={comp[group.patrimonioKey]}
                            onChange={(e) =>
                              handleUpdateField(
                                comp.tempId,
                                group.patrimonioKey,
                                e.target.value
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                          {patErr && (
                            <p className="mt-0.5 text-[11px] text-rose-600">
                              {patErr}
                            </p>
                          )}
                        </div>
                        <div>
                          <label
                            htmlFor={`${idPrefix}-${comp.tempId}-${group.serieKey}`}
                            className="mb-0.5 block text-[11px] font-medium text-slate-600"
                          >
                            Número de Série
                          </label>
                          <input
                            id={`${idPrefix}-${comp.tempId}-${group.serieKey}`}
                            type="text"
                            placeholder="Ex.: SN-123456"
                            value={comp[group.serieKey]}
                            onChange={(e) =>
                              handleUpdateField(
                                comp.tempId,
                                group.serieKey,
                                e.target.value
                              )
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                          {snErr && (
                            <p className="mt-0.5 text-[11px] text-rose-600">
                              {snErr}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminClientesClient({
  clientes: initialClientes,
}: AdminClientesClientProps) {
  const [clientes, setClientes] = useState<ClienteAdmin[]>(initialClientes);
  const [searchTerm, setSearchTerm] = useState('');

  // Create form state
  const [nome, setNome] = useState('');
  const [emailLogin, setEmailLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [anydesk, setAnydesk] = useState('');
  const [computadores, setComputadores] = useState<ComputadorFormState[]>(() => [
    createEmptyComputador(),
  ]);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Action feedback
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Edit client modal state (todas as informações)
  const [editTarget, setEditTarget] = useState<ClienteAdmin | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editEmailLogin, setEditEmailLogin] = useState('');
  const [editNovaSenha, setEditNovaSenha] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editClienteAnydesk, setEditClienteAnydesk] = useState('');
  const [editAtivo, setEditAtivo] = useState(true);
  const [editClienteComputadores, setEditClienteComputadores] = useState<
    ComputadorFormState[]
  >([]);
  const [editClienteErrors, setEditClienteErrors] = useState<
    Record<string, string>
  >({});
  const [editClienteError, setEditClienteError] = useState<string | null>(null);
  const [isSavingCliente, setIsSavingCliente] = useState(false);

  // Delete client modal state
  const [deleteTarget, setDeleteTarget] = useState<ClienteAdmin | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit equipment modal state
  const [equipTarget, setEquipTarget] = useState<ClienteAdmin | null>(null);
  const [editAnydesk, setEditAnydesk] = useState('');
  const [editComputadores, setEditComputadores] = useState<
    ComputadorFormState[]
  >([]);
  const [editFieldErrors, setEditFieldErrors] = useState<
    Record<string, string>
  >({});
  const [editEquipError, setEditEquipError] = useState<string | null>(null);
  const [isSavingEquip, setIsSavingEquip] = useState(false);

  const filteredClientes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return clientes;
    return clientes.filter((c) => {
      const legacyMatch = EQUIPAMENTO_GROUPS.some(
        (g) =>
          (c[g.patrimonioKey]?.toLowerCase().includes(term) ?? false) ||
          (c[g.serieKey]?.toLowerCase().includes(term) ?? false)
      );
      const compMatch = c.computadores.some(
        (comp) =>
          (comp.setor?.toLowerCase().includes(term) ?? false) ||
          EQUIPAMENTO_GROUPS.some(
            (g) =>
              (comp[g.patrimonioKey]?.toLowerCase().includes(term) ?? false) ||
              (comp[g.serieKey]?.toLowerCase().includes(term) ?? false)
          )
      );
      return (
        c.nome.toLowerCase().includes(term) ||
        c.email_login.toLowerCase().includes(term) ||
        (c.anydesk?.toLowerCase().includes(term) ?? false) ||
        legacyMatch ||
        compMatch
      );
    });
  }, [clientes, searchTerm]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateError(null);
    setCreateSuccess(null);

    const payloadComputadores = toPayloadComputadores(computadores);

    const validation = validateCreateCliente({
      nome,
      email_login: emailLogin,
      senha,
      anydesk,
      computadores: payloadComputadores,
    });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsCreating(true);

    const result = await createClienteAction(validation.data);
    setIsCreating(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setFieldErrors(result.fieldErrors);
      }
      setCreateError(result.error);
      return;
    }

    setClientes((prev) => [result.cliente, ...prev]);
    setNome('');
    setEmailLogin('');
    setSenha('');
    setAnydesk('');
    setComputadores([createEmptyComputador()]);
    setCreateSuccess(
      `Cliente "${result.cliente.nome}" cadastrado com sucesso!`
    );
    window.setTimeout(() => setCreateSuccess(null), 4000);
  }

  function openEditModal(cliente: ClienteAdmin) {
    setEditTarget(cliente);
    setEditNome(cliente.nome);
    setEditEmailLogin(cliente.email_login);
    setEditNovaSenha('');
    setShowEditPassword(false);
    setEditClienteAnydesk(cliente.anydesk ?? '');
    setEditAtivo(cliente.ativo);
    setEditClienteComputadores(toComputadoresFormState(cliente.computadores));
    setEditClienteErrors({});
    setEditClienteError(null);
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editTarget) return;

    setEditClienteError(null);
    setEditClienteErrors({});

    const payloadComputadores = toPayloadComputadores(editClienteComputadores);

    const validation = validateUpdateCliente({
      nome: editNome,
      email_login: editEmailLogin,
      anydesk: editClienteAnydesk,
      ativo: editAtivo,
      nova_senha: editNovaSenha,
      computadores: payloadComputadores,
    });
    if (!validation.valid) {
      setEditClienteErrors(validation.errors);
      const firstErr = Object.values(validation.errors)[0];
      if (firstErr) setEditClienteError(firstErr);
      return;
    }

    setIsSavingCliente(true);
    const result = await updateClienteAction(editTarget.id, validation.data);
    setIsSavingCliente(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setEditClienteErrors(result.fieldErrors);
      }
      setEditClienteError(result.error);
      return;
    }

    setClientes((prev) =>
      prev.map((c) =>
        c.id === result.cliente.id
          ? {
              ...c,
              nome: result.cliente.nome,
              email_login: result.cliente.email_login,
              anydesk: result.cliente.anydesk,
              ativo: result.cliente.ativo,
              gabinete_patrimonio: result.cliente.gabinete_patrimonio,
              gabinete_numero_serie: result.cliente.gabinete_numero_serie,
              monitor_patrimonio: result.cliente.monitor_patrimonio,
              monitor_numero_serie: result.cliente.monitor_numero_serie,
              teclado_patrimonio: result.cliente.teclado_patrimonio,
              teclado_numero_serie: result.cliente.teclado_numero_serie,
              mouse_patrimonio: result.cliente.mouse_patrimonio,
              mouse_numero_serie: result.cliente.mouse_numero_serie,
              computadores: result.cliente.computadores,
            }
          : c
      )
    );
    setEditTarget(null);
    setActionFeedback({
      type: 'success',
      message: `Todas as alterações de "${result.cliente.nome}" foram salvas.`,
    });
    window.setTimeout(() => setActionFeedback(null), 4000);
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    const result = await deleteClienteAction(deleteTarget.id);
    setIsDeleting(false);

    if (!result.ok) {
      setActionFeedback({ type: 'error', message: result.error });
      setDeleteTarget(null);
      return;
    }

    const removedName = deleteTarget.nome;
    setClientes((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    setDeleteTarget(null);
    setActionFeedback({
      type: 'success',
      message: `Cliente "${removedName}" excluído com sucesso.`,
    });
    window.setTimeout(() => setActionFeedback(null), 4000);
  }

  async function handleSaveEquipamentos(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!equipTarget) return;

    setEditEquipError(null);
    setEditFieldErrors({});
    const payloadComputadores = toPayloadComputadores(editComputadores);

    const validation = validateUpdateClienteEquipamentos({
      anydesk: editAnydesk,
      computadores: payloadComputadores,
    });
    if (!validation.valid) {
      setEditFieldErrors(validation.errors);
      const firstErr =
        Object.values(validation.errors)[0] ?? 'Dados inválidos.';
      setEditEquipError(firstErr);
      return;
    }

    setIsSavingEquip(true);
    const result = await updateClienteEquipamentosAction(
      equipTarget.id,
      validation.data
    );
    setIsSavingEquip(false);

    if (!result.ok) {
      if (result.fieldErrors) {
        setEditFieldErrors(result.fieldErrors);
      }
      setEditEquipError(result.error);
      return;
    }

    const updatedName = equipTarget.nome;
    const firstComp = result.computadores[0];
    setClientes((prev) =>
      prev.map((c) =>
        c.id === equipTarget.id
          ? {
              ...c,
              anydesk: result.anydesk,
              computadores: result.computadores,
              gabinete_patrimonio: firstComp?.gabinete_patrimonio ?? null,
              gabinete_numero_serie: firstComp?.gabinete_numero_serie ?? null,
              monitor_patrimonio: firstComp?.monitor_patrimonio ?? null,
              monitor_numero_serie: firstComp?.monitor_numero_serie ?? null,
              teclado_patrimonio: firstComp?.teclado_patrimonio ?? null,
              teclado_numero_serie: firstComp?.teclado_numero_serie ?? null,
              mouse_patrimonio: firstComp?.mouse_patrimonio ?? null,
              mouse_numero_serie: firstComp?.mouse_numero_serie ?? null,
            }
          : c
      )
    );
    setEquipTarget(null);
    setActionFeedback({
      type: 'success',
      message: `Computadores e equipamentos de "${updatedName}" atualizados.`,
    });
    window.setTimeout(() => setActionFeedback(null), 4000);
  }

  return (
    <>
      <datalist id="setores-computadores">
        {DEPARTAMENTOS_SUGERIDOS.map((dep) => (
          <option key={dep} value={dep} />
        ))}
      </datalist>

      <main className="w-full px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
        <div className="space-y-3.5">
          {/* Formulário de cadastro */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:px-4 sm:py-3 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
              <PlusCircle className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Cadastrar Novo Cliente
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

            <form onSubmit={handleCreate} noValidate className="mt-2.5 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                <div>
                  <label
                    htmlFor="cliente-nome"
                    className="mb-0.5 block text-[11px] font-medium text-slate-700"
                  >
                    Nome do Cliente / Empresa{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="cliente-nome"
                    type="text"
                    placeholder="Ex.: Pousada Sol ou Secretaria de Saúde"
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

                <div>
                  <label
                    htmlFor="cliente-email"
                    className="mb-0.5 block text-[11px] font-medium text-slate-700"
                  >
                    E-mail ou Usuário de Login{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="cliente-email"
                    type="text"
                    autoComplete="off"
                    placeholder="Ex.: contato@pousadasol.com.br"
                    value={emailLogin}
                    onChange={(e) => {
                      setEmailLogin(e.target.value);
                      if (fieldErrors.email_login) {
                        setFieldErrors((p) => ({ ...p, email_login: '' }));
                      }
                    }}
                    className={`w-full rounded-lg border bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      fieldErrors.email_login
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-300 focus:border-blue-600'
                    }`}
                  />
                  {fieldErrors.email_login && (
                    <p className="mt-0.5 text-[11px] text-rose-600">
                      {fieldErrors.email_login}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cliente-senha"
                    className="mb-0.5 block text-[11px] font-medium text-slate-700"
                  >
                    Senha de Acesso <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="cliente-senha"
                      type={showCreatePassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Mínimo de 6 caracteres"
                      value={senha}
                      onChange={(e) => {
                        setSenha(e.target.value);
                        if (fieldErrors.senha) {
                          setFieldErrors((p) => ({ ...p, senha: '' }));
                        }
                      }}
                      className={`w-full rounded-lg border bg-white py-1.5 pl-3 pr-9 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                        fieldErrors.senha
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePassword((p) => !p)}
                      aria-label={
                        showCreatePassword ? 'Ocultar senha' : 'Mostrar senha'
                      }
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                    >
                      {showCreatePassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.senha && (
                    <p className="mt-0.5 text-[11px] text-rose-600">
                      {fieldErrors.senha}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cliente-anydesk"
                    className="mb-0.5 block text-[11px] font-medium text-slate-700"
                  >
                    AnyDesk (opcional)
                  </label>
                  <div className="relative">
                    <MonitorSmartphone
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="cliente-anydesk"
                      type="text"
                      placeholder="Ex.: 123 456 789"
                      value={anydesk}
                      onChange={(e) => {
                        setAnydesk(e.target.value);
                        if (fieldErrors.anydesk) {
                          setFieldErrors((p) => ({ ...p, anydesk: '' }));
                        }
                      }}
                      className={`w-full rounded-lg border bg-white py-1.5 pl-8 pr-3 font-mono text-xs sm:text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                        fieldErrors.anydesk
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                  </div>
                  {fieldErrors.anydesk && (
                    <p className="mt-0.5 text-[11px] text-rose-600">
                      {fieldErrors.anydesk}
                    </p>
                  )}
                </div>
              </div>

              {/* Computadores e Equipamentos */}
              <div className="border-t border-slate-100 pt-2.5">
                <ComputadoresFieldsList
                  computadores={computadores}
                  onChange={setComputadores}
                  idPrefix="create"
                  fieldErrors={fieldErrors}
                  groups={PRIMARY_EQUIPAMENTO_GROUPS}
                  columnsClassName="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                />
              </div>

              <div className="flex justify-end pt-0.5">
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Cadastrando...</span>
                    </>
                  ) : (
                    <>
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>Cadastrar Cliente</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>

          {/* Listagem de clientes */}
          <section className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-2.5 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Clientes Cadastrados
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                    {filteredClientes.length} exibido(s)
                  </span>
                </div>

                <div className="relative w-full sm:w-80 md:w-96">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filtrar por empresa, login, setor ou patrimônio..."
                    aria-label="Filtrar clientes"
                    className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              {actionFeedback && (
                <div
                  role={actionFeedback.type === 'error' ? 'alert' : 'status'}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                    actionFeedback.type === 'error'
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {actionFeedback.type === 'error' ? (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  )}
                  <span>{actionFeedback.message}</span>
                </div>
              )}
            </div>

            {filteredClientes.length === 0 ? (
              <div className="px-6 py-8 text-center">
                <Building2 className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  Nenhum cliente encontrado
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Cadastre o primeiro cliente no formulário acima para liberar o
                  acesso ao portal.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredClientes.map((cliente) => (
                  <li
                    key={cliente.id}
                    className="px-4 py-2.5 space-y-2 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">
                            {cliente.nome}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              cliente.ativo
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                                : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                cliente.ativo ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            {cliente.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                          {cliente.computadores.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 ring-1 ring-inset ring-blue-200/70">
                              <Laptop className="h-3 w-3" />
                              {cliente.computadores.length} PC(s)
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                          <span className="font-mono text-slate-700">
                            {cliente.email_login}
                          </span>
                          {cliente.anydesk && (
                            <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-800 ring-1 ring-inset ring-rose-200/70">
                              <MonitorSmartphone className="h-3 w-3 text-rose-600" />
                              <span>AnyDesk:</span>
                              <span className="font-mono font-semibold">
                                {cliente.anydesk}
                              </span>
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            {cliente.total_chamados} chamado(s) • Cadastrado em{' '}
                            {formatDateTime(cliente.criado_em)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEquipTarget(cliente);
                            setEditAnydesk(cliente.anydesk ?? '');
                            setEditComputadores(
                              toComputadoresFormState(cliente.computadores)
                            );
                            setEditFieldErrors({});
                            setEditEquipError(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
                        >
                          <Laptop className="h-3.5 w-3.5 text-blue-600" />
                          <span>Equipamentos</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(cliente)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5 text-slate-500" />
                          <span>Editar</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cliente)}
                          aria-label={`Excluir cliente ${cliente.nome}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Excluir</span>
                        </button>
                      </div>
                    </div>

                    {cliente.computadores.length > 0 ? (
                      <div className="space-y-1.5 pt-0.5">
                        {cliente.computadores.map((comp, idx) => (
                          <div
                            key={comp.id}
                            className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-white">
                                Computador #{idx + 1}
                              </span>
                              {comp.setor && (
                                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
                                  Setor: {comp.setor}
                                </span>
                              )}
                            </div>

                            {hasAnyEquipamento(comp) && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-1.5">
                                {EQUIPAMENTO_GROUPS.map((group) => {
                                  const pat = comp[group.patrimonioKey];
                                  const sn = comp[group.serieKey];
                                  if (!pat && !sn) return null;
                                  const Icon = group.icon;

                                  return (
                                    <div
                                      key={group.label}
                                      className="flex items-start gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2 py-1 text-[11px]"
                                    >
                                      <Icon className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                                      <div className="min-w-0">
                                        <span className="font-semibold text-slate-800">
                                          {group.label}
                                        </span>
                                        <div className="text-[10px] text-slate-600 space-x-2">
                                          {pat && (
                                            <span>
                                              Pat.:{' '}
                                              <strong className="font-mono text-slate-800">
                                                {pat}
                                              </strong>
                                            </span>
                                          )}
                                          {sn && (
                                            <span>
                                              S/N:{' '}
                                              <strong className="font-mono text-slate-800">
                                                {sn}
                                              </strong>
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      hasAnyEquipamento(cliente) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 pt-1">
                          {EQUIPAMENTO_GROUPS.map((group) => {
                            const pat = cliente[group.patrimonioKey];
                            const sn = cliente[group.serieKey];
                            if (!pat && !sn) return null;
                            const Icon = group.icon;

                            return (
                              <div
                                key={group.label}
                                className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs"
                              >
                                <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <div className="min-w-0">
                                  <span className="font-semibold text-slate-800">
                                    {group.label}
                                  </span>
                                  <div className="text-[11px] text-slate-600 space-x-2">
                                    {pat && (
                                      <span>
                                        Pat.:{' '}
                                        <strong className="font-mono text-slate-800">
                                          {pat}
                                        </strong>
                                      </span>
                                    )}
                                    {sn && (
                                      <span>
                                        S/N:{' '}
                                        <strong className="font-mono text-slate-800">
                                          {sn}
                                        </strong>
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      {/* Modal de Edição de Equipamentos */}
      {equipTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-equip-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setEquipTarget(null)}
        >
          <div
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEquipTarget(null)}
              aria-label="Fechar modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3
              id="edit-equip-title"
              className="text-lg font-semibold text-slate-900"
            >
              Computadores e Equipamentos do Cliente
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Gerencie os computadores por setor, patrimônio, número de série e
              AnyDesk de{' '}
              <strong className="text-slate-800">{equipTarget.nome}</strong>.
            </p>

            {editEquipError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{editEquipError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEquipamentos} className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5">
                <label
                  htmlFor="edit-anydesk"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"
                >
                  <MonitorSmartphone className="h-4 w-4 text-rose-600" />
                  <span>AnyDesk</span>
                </label>
                <input
                  id="edit-anydesk"
                  type="text"
                  value={editAnydesk}
                  onChange={(e) => setEditAnydesk(e.target.value)}
                  placeholder="Ex.: 123 456 789"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <ComputadoresFieldsList
                computadores={editComputadores}
                onChange={setEditComputadores}
                idPrefix="edit"
                fieldErrors={editFieldErrors}
                columnsClassName="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEquipTarget(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEquip}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {isSavingEquip ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <span>Salvar Equipamentos</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Completo de Edição do Cliente */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-cliente-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setEditTarget(null)}
        >
          <div
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-xl ring-1 ring-slate-200"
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
              id="edit-cliente-title"
              className="text-lg font-semibold text-slate-900"
            >
              Editar Cliente
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Edite todas as informações de{' '}
              <strong className="text-slate-800">{editTarget.nome}</strong>,
              incluindo acesso, senha, status e computadores por setor.
            </p>

            {editClienteError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{editClienteError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} noValidate className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="edit-cliente-nome"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Nome do Cliente / Empresa{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-cliente-nome"
                    type="text"
                    autoFocus
                    value={editNome}
                    onChange={(e) => {
                      setEditNome(e.target.value);
                      if (editClienteErrors.nome) {
                        setEditClienteErrors((p) => ({ ...p, nome: '' }));
                      }
                    }}
                    className={`w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      editClienteErrors.nome
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-300 focus:border-blue-600'
                    }`}
                  />
                  {editClienteErrors.nome && (
                    <p className="mt-1 text-xs text-rose-600">
                      {editClienteErrors.nome}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-cliente-email"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    E-mail ou Usuário de Login{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="edit-cliente-email"
                    type="text"
                    value={editEmailLogin}
                    onChange={(e) => {
                      setEditEmailLogin(e.target.value);
                      if (editClienteErrors.email_login) {
                        setEditClienteErrors((p) => ({ ...p, email_login: '' }));
                      }
                    }}
                    className={`w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                      editClienteErrors.email_login
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-300 focus:border-blue-600'
                    }`}
                  />
                  {editClienteErrors.email_login && (
                    <p className="mt-1 text-xs text-rose-600">
                      {editClienteErrors.email_login}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-cliente-senha"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Nova Senha (opcional)
                  </label>
                  <div className="relative">
                    <input
                      id="edit-cliente-senha"
                      type={showEditPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={editNovaSenha}
                      onChange={(e) => {
                        setEditNovaSenha(e.target.value);
                        if (editClienteErrors.nova_senha) {
                          setEditClienteErrors((p) => ({ ...p, nova_senha: '' }));
                        }
                      }}
                      placeholder="Deixe vazio para manter"
                      className={`w-full rounded-xl border bg-white py-2 pl-3 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                        editClienteErrors.nova_senha
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword((p) => !p)}
                      aria-label={
                        showEditPassword ? 'Ocultar senha' : 'Mostrar senha'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                    >
                      {showEditPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {editClienteErrors.nova_senha && (
                    <p className="mt-1 text-xs text-rose-600">
                      {editClienteErrors.nova_senha}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-cliente-anydesk"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    AnyDesk (opcional)
                  </label>
                  <div className="relative">
                    <MonitorSmartphone
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="edit-cliente-anydesk"
                      type="text"
                      value={editClienteAnydesk}
                      onChange={(e) => {
                        setEditClienteAnydesk(e.target.value);
                        if (editClienteErrors.anydesk) {
                          setEditClienteErrors((p) => ({ ...p, anydesk: '' }));
                        }
                      }}
                      placeholder="Ex.: 123 456 789"
                      className={`w-full rounded-xl border bg-white py-2 pl-9 pr-3 font-mono text-sm text-slate-900 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                        editClienteErrors.anydesk
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-300 focus:border-blue-600'
                      }`}
                    />
                  </div>
                  {editClienteErrors.anydesk && (
                    <p className="mt-1 text-xs text-rose-600">
                      {editClienteErrors.anydesk}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-cliente-ativo"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Status de Acesso
                  </label>
                  <select
                    id="edit-cliente-ativo"
                    value={editAtivo ? 'true' : 'false'}
                    onChange={(e) => setEditAtivo(e.target.value === 'true')}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="true">Ativo (Acesso liberado)</option>
                    <option value="false">Inativo (Acesso bloqueado)</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <ComputadoresFieldsList
                  computadores={editClienteComputadores}
                  onChange={setEditClienteComputadores}
                  idPrefix="edit-all"
                  fieldErrors={editClienteErrors}
                  columnsClassName="grid grid-cols-1 sm:grid-cols-2 gap-2"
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
                  disabled={isSavingCliente}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {isSavingCliente ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <span>Salvar todas as alterações</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-cliente-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="delete-cliente-title"
              className="text-lg font-semibold text-slate-900"
            >
              Excluir cliente?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Tem certeza que deseja excluir{' '}
              <strong className="text-slate-900">{deleteTarget.nome}</strong> (
              <span className="font-mono text-xs">
                {deleteTarget.email_login}
              </span>
              )? Os computadores e inscrições de notificação vinculados serão
              removidos; os chamados antigos permanecem registrados no
              histórico.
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
                  <span>Excluir cliente</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
