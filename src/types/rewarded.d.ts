// Callback global usado por el juego clásico (public/juego/index.html) para
// recibir la señal de que la pausa publicitaria simulada ha terminado.
// El flujo actual no utiliza puentes nativos ni SDK de Unity Ads.

interface AndroidAdBridge {
  showRewarded?: () => void;
  showInterstitial?: () => void;
}

interface Window {
  /** Se invoca cuando finaliza la cuenta atrás de la recompensa. */
  onRewardedCompleted?: (() => void) | undefined;
  /** Puente nativo opcional del contenedor Android. */
  Android?: AndroidAdBridge | undefined;
}
