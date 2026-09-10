// Tipos globales para el puente de anuncios recompensados de AppCreator24/Android.
// En la app Android, el WebView inyecta window.Android.showRewarded() y, al
// completar el vídeo, invoca window.onRewardedCompleted().

interface AndroidRewardedBridge {
  /** Lanza el anuncio recompensado nativo. */
  showRewarded?: () => void;
}

interface Window {
  /** Puente nativo inyectado por AppCreator24 (ausente en navegador web). */
  Android?: AndroidRewardedBridge;
  /** Callback global que Android ejecuta cuando el vídeo termina con recompensa. */
  onRewardedCompleted?: (() => void) | undefined;
}
