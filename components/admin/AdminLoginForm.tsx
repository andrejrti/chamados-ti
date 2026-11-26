'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { loginAdminAction, type LoginActionState } from '@/app/admin/actions';
import LoginBackdrop from '@/components/LoginBackdrop';

interface AdminLoginFormProps {
  redirectTo?: string;
}

const INITIAL_STATE: LoginActionState = { error: null };

export default function AdminLoginForm({
  redirectTo = '/admin',
}: AdminLoginFormProps) {
  const [state, formAction, isPending] = useActionState(
    loginAdminAction,
    INITIAL_STATE
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <LoginBackdrop>
      <div className="w-full overflow-hidden rounded-2xl border border-white/20 bg-white/95 backdrop-blur-md shadow-2xl shadow-black/50">
        <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 via-blue-600 to-indigo-600" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-white shadow-md">
              <ShieldCheck className="h-6 w-6 text-blue-400" />
            </div>
            <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
              Acesso da Equipe de TI
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Informe a senha administrativa para acessar o painel de gestão de
              chamados.
            </p>
          </div>

          {state.error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{state.error}</span>
            </div>
          )}

          <form action={formAction} className="mt-6 space-y-4">
            <input type="hidden" name="redirectTo" value={redirectTo} />

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Senha de acesso
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  autoComplete="current-password"
                  placeholder="Digite a senha do painel"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Validando acesso...</span>
                </>
              ) : (
                <span>Entrar no Painel</span>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-blue-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Voltar para o Portal do Cliente</span>
            </Link>
          </div>
        </div>
      </div>
    </LoginBackdrop>
  );
}
