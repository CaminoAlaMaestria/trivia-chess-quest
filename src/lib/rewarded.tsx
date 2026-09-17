import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

interface RewardedAdModalProps {
  /** Controla si el modal de recompensa está visible. */
  open: boolean;
  /** Se ejecuta cuando termina la cuenta atrás y se otorga el intento extra. */
  onReward: () => void;
  /** Se ejecuta cuando el modal se cierra (manualmente o automáticamente). */
  onClose?: () => void;
  /** Título del modal durante la carga. */
  loadingMessage?: string;
  /** Subtítulo explicativo. */
  waitMessage?: string;
  /** Texto del área publicitaria simulada. */
  placeholderMessage?: string;
  /** Mensaje del toast de éxito al otorgar la recompensa. */
  grantedMessage?: string;
  /** Texto del botón de cerrar (siempre deshabilitado durante la cuenta atrás). */
  closeLabel?: string;
}

/**
 * Intenta lanzar el anuncio nativo del contenedor Android.
 * Devuelve true si el puente existe (la recompensa llegará por
 * `window.onRewardedCompleted`), false para usar el modal web.
 */
export function showNativeAd(onReward: () => void): boolean {
  if (typeof window === "undefined") return false;
  const bridge = window.Android;
  const launch = bridge?.showRewarded ?? bridge?.showInterstitial;
  if (!bridge || typeof launch !== "function") return false;
  try {
    window.onRewardedCompleted = () => {
      window.onRewardedCompleted = undefined;
      onReward();
    };
    launch.call(bridge);
    return true;
  } catch (error) {
    console.warn("Anuncio nativo no disponible", error);
    window.onRewardedCompleted = undefined;
    return false;
  }
}

/**
 * Modal de recompensa web: muestra una pausa publicitaria simulada de 15 s.
 *
 * - No utiliza puentes nativos ni el SDK de Unity Ads: funciona directamente
 *   en cualquier navegador o WebView.
 * - Al finalizar la cuenta atrés cierra el modal, notifica con un toast y
 *   ejecuta `onReward` para conceder el nuevo intento.
 */
export function RewardedAdModal({
  open,
  onReward,
  onClose,
  loadingMessage,
  waitMessage,
  placeholderMessage,
  grantedMessage,
  closeLabel,
}: RewardedAdModalProps) {
  const [left, setLeft] = useState(15);
  const [progress, setProgress] = useState(100);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!open) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setLeft(15);
      setProgress(100);
      return;
    }

    const total = 15;
    const end = Date.now() + total * 1000;

    intervalRef.current = setInterval(() => {
      const remaining = Math.max(0, end - Date.now());
      const seconds = Math.ceil(remaining / 1000);
      setLeft(seconds);
      setProgress((remaining / (total * 1000)) * 100);

      if (remaining <= 0) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        onClose?.();
        if (grantedMessage) toast.success(grantedMessage);
        onReward();
      }
    }, 250);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [open, onReward, onClose, grantedMessage]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02100f]/95 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#f4ead8]/20 bg-gradient-to-b from-[#12363a] to-[#0b2528] p-6 text-center shadow-2xl">
        <h2 className="text-xl font-bold text-[#f4ead8]">
          📺 {loadingMessage || "Pausa publicitaria"}
        </h2>
        <p className="mt-2 text-sm text-[#f4ead8]/80">
          {waitMessage || "Espera mientras se reproduce la pausa publicitaria"}
        </p>

        <div className="mx-auto mt-5 flex aspect-video max-w-[340px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-[#ffffff33] bg-gradient-to-br from-[#0d2c2f] via-[#12363a] to-[#0b2528] shadow-[inset_0_0_40px_#00000055,0_8px_24px_#00000055]">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e0a63c] text-xl text-[#25150a] shadow-lg">
            ▶
          </div>
          <span className="px-3 text-sm font-bold text-[#f4ead8]/90">
            {placeholderMessage || "Espacio publicitario del club"}
          </span>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#ffffff22]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7ff0ac] to-[#e0a63c] transition-all duration-200 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="min-w-[44px] text-right font-bold text-[#f4ead8]">
            {left}s
          </span>
        </div>
        <button
          type="button"
          disabled
          className="mt-6 rounded-lg border border-[#e0a63c] px-4 py-2 font-bold text-[#e0a63c] opacity-50"
        >
          {closeLabel || "Cerrar"}
        </button>
      </div>
    </div>
  );
}
