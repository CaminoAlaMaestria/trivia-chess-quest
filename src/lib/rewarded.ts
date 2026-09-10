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
      const showRewarded = window.Android?.showRewarded;
      if (typeof showRewarded === "function") {
        showRewarded.call(window.Android);
        return "native" as const;
      }
      // Entorno web/local: simular la entrega de la recompensa.
      const msg = sim ?? simMessage;
      if (msg) toast.info(msg);
      window.setTimeout(() => {
        window.onRewardedCompleted?.();
      }, 1200);
      return "simulated" as const;
    },
    [simMessage],
  );

  return { requestReward };
}
