import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";

interface RewardedOptions {
  /** Acción a realizar cuando el usuario gana la recompensa (nuevo intento, etc.). */
  onReward: () => void;
  /** Mensaje del toast de éxito al otorgar la recompensa. */
  grantedMessage: string;
  /** Mensaje mostrado mientras se simula el anuncio en entorno web (opcional). */
  simMessage?: string;
}

/**
 * Integra anuncios recompensados (Rewarded Video) de AppCreator24/Android.
 *
 * - `requestReward()` llama a `window.Android.showRewarded()` si el puente
 *   nativo existe; en un navegador normal simula la recompensa a los ~1,2 s
 *   para poder probar el flujo.
 * - Registra `window.onRewardedCompleted` y lo limpia al desmontar.
 */
export function useRewardedAd({ onReward, grantedMessage, simMessage }: RewardedOptions) {
  const onRewardRef = useRef(onReward);
  const grantedRef = useRef(grantedMessage);
  onRewardRef.current = onReward;
  grantedRef.current = grantedMessage;

  useEffect(() => {
    window.onRewardedCompleted = () => {
      toast.success(grantedRef.current);
      onRewardRef.current();
    };
    return () => {
      Reflect.set(window, "onRewardedCompleted", undefined);
    };
  }, []);

  const requestReward = useCallback(
    (sim?: string) => {
      // 1) SDK web de Unity Ads (funciona en web y WebView).
      if (typeof window.UnityAds?.show === "function") {
        window.UnityAds.show("BP_Rewarded_Android", {
          onComplete: () => window.onRewardedCompleted?.(),
          onFailed: (error: unknown) => {
            console.error("Error al mostrar anuncio de Unity:", error);
            toast.error("No se pudo cargar el vídeo. Inténtalo de nuevo.");
          },
        });
        return "unity" as const;
      }
      // 2) Prueba todos los puentes nativos que puede inyectar AppCreator24.
      const openNative = () => {
        const win = window as unknown as Record<string, unknown>;
        if (typeof win["showRewarded"] === "function") {
          (win["showRewarded"] as () => void)();
          return true;
        }
        if (typeof window.Android?.showRewarded === "function") {
          window.Android.showRewarded();
          return true;
        }
        const jsb = win["JSBridge"] as { showRewarded?: () => void } | undefined;
        if (typeof jsb?.showRewarded === "function") {
          jsb.showRewarded();
          return true;
        }
        return false;
      };
      if (openNative()) return "native" as const;
      // El WebView a veces inyecta el puente con retraso: reintentar una vez.
      window.setTimeout(() => {
        if (openNative()) return;
        // 3) Entorno web/local: simular la entrega de la recompensa.
        const msg = sim ?? simMessage;
        if (msg) toast.info(msg);
        window.setTimeout(() => {
          window.onRewardedCompleted?.();
        }, 1200);
      }, 600);
      return "pending" as const;
    },
    [simMessage],
  );

  return { requestReward };
}
