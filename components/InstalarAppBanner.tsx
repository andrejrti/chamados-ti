'use client';

import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Download,
  Loader2,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function syncSubscriptionWithServer(
  subscription: PushSubscription
): Promise<boolean> {
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    return false;
  }

  const response = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      endpoint: json.endpoint,
      keys: {
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      },
    }),
  });

  if (response.status === 401) {
    window.location.reload();
    return false;
  }

  return response.ok;
}

export default function InstalarAppBanner() {
  const [mounted, setMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIosModal, setShowIosModal] = useState(false);

  const [pushSupported, setPushSupported] = useState(false);
  const [pushStatus, setPushStatus] = useState<
    'idle' | 'active' | 'denied' | 'loading'
  >('idle');
  const [pushError, setPushError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      if (!cancelled) {
        setDeferredPrompt(event as BeforeInstallPromptEvent);
      }
    }

    function handleAppInstalled() {
      if (!cancelled) {
        setIsStandalone(true);
        setDeferredPrompt(null);
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    async function initPwaAndPush() {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
      const ios =
        /iPad|iPhone|iPod/.test(navigator.userAgent) &&
        !('MSStream' in window);
      const canPush =
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        'Notification' in window;

      let nextPushStatus: 'idle' | 'active' | 'denied' = 'idle';

      if ('serviceWorker' in navigator) {
        try {
          const registration = await navigator.serviceWorker.register('/sw.js', {
            scope: '/',
          });

          if (canPush) {
            if (Notification.permission === 'denied') {
              nextPushStatus = 'denied';
            } else {
              const existingSub =
                await registration.pushManager.getSubscription();
              if (existingSub && Notification.permission === 'granted') {
                await syncSubscriptionWithServer(existingSub).catch(() => false);
                nextPushStatus = 'active';
              }
            }
          }
        } catch (err) {
          console.error('[PWA] Erro ao registrar Service Worker:', err);
        }
      }

      if (cancelled) return;
      setIsStandalone(standalone);
      setIsIos(ios);
      setPushSupported(canPush);
      setPushStatus(nextPushStatus);
      setMounted(true);
    }

    void initPwaAndPush();

    return () => {
      cancelled = true;
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsStandalone(true);
    }
    setDeferredPrompt(null);
  }

  async function handleEnablePush() {
    setPushError(null);
    const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      setPushError(
        'Chave pública VAPID não configurada no servidor.'
      );
      return;
    }

    setPushStatus('loading');

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setPushStatus(permission === 'denied' ? 'denied' : 'idle');
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const saved = await syncSubscriptionWithServer(subscription);
      if (!saved) {
        setPushStatus('idle');
        setPushError('Não foi possível salvar a assinatura de notificações.');
        return;
      }

      setPushStatus('active');
    } catch (err) {
      console.error('[PWA Push] Erro ao ativar notificações:', err);
      setPushStatus('idle');
      setPushError(
        isIos && !isStandalone
          ? 'No iPhone, instale o app na Tela de Início primeiro para ativar as notificações.'
          : 'Não foi possível ativar as notificações neste dispositivo.'
      );
    }
  }

  if (!mounted || dismissed) {
    return null;
  }

  const showInstallAndroid = !isStandalone && deferredPrompt !== null;
  const showInstallIos = !isStandalone && isIos;
  const showInstallAction = showInstallAndroid || showInstallIos;
  const showPushAction = pushSupported && pushStatus !== 'active';

  // Se já está instalado em modo standalone e notificações já estão ativas, não polui a tela
  if (!showInstallAction && !showPushAction) {
    return null;
  }

  return (
    <>
      <div className="mb-5 rounded-2xl border border-blue-200/90 bg-gradient-to-r from-blue-50 via-white to-sky-50 p-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-2xs">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">
                {!isStandalone
                  ? 'Instale o App e receba alertas no celular'
                  : 'Receba alertas em tempo real no celular'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {pushStatus === 'denied'
                  ? 'As notificações foram bloqueadas nas configurações do navegador.'
                  : 'Saiba na hora quando a equipe de TI responder ou atualizar seu chamado.'}
              </p>
              {pushError && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {pushError}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {showInstallAndroid && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-blue-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Baixar App</span>
              </button>
            )}

            {showInstallIos && (
              <button
                type="button"
                onClick={() => setShowIosModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-blue-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Instalar no iPhone</span>
              </button>
            )}

            {pushSupported && pushStatus === 'idle' && (
              <button
                type="button"
                onClick={handleEnablePush}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Ativar Notificações no Celular</span>
              </button>
            )}

            {pushSupported && pushStatus === 'loading' && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Ativando...</span>
              </span>
            )}

            {pushSupported && pushStatus === 'active' && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Notificações ativas</span>
              </span>
            )}

            {pushSupported && pushStatus === 'denied' && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
                <BellOff className="h-3.5 w-3.5" />
                <span>Bloqueado</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Fechar aviso de instalação"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal de instruções para iOS / Safari */}
      {showIosModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => setShowIosModal(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl ring-1 ring-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowIosModal(false)}
              aria-label="Fechar instruções"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <h3
              id="ios-install-title"
              className="text-lg font-semibold text-slate-900"
            >
              Instalar no iPhone / iPad
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Siga estes 3 passos no Safari para adicionar o Helpdesk TI à sua
              tela inicial e habilitar alertas push:
            </p>

            <ol className="mt-4 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  1
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Toque no botão <strong>Compartilhar</strong>{' '}
                  <Share className="inline h-4 w-4 text-blue-600" /> na barra
                  do Safari.
                </span>
              </li>

              <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  2
                </span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  Role para baixo e toque em{' '}
                  <strong>Adicionar à Tela de Início</strong>{' '}
                  <PlusSquare className="inline h-4 w-4 text-blue-600" />.
                </span>
              </li>

              <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  3
                </span>
                <span>
                  Confirme em <strong>Adicionar</strong>, abra o ícone criado na
                  tela inicial e toque em{' '}
                  <strong>Ativar Notificações no Celular</strong>.
                </span>
              </li>
            </ol>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
