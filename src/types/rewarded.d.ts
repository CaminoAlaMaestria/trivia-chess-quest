// Tipos globales para el puente de anuncios recompensados de AppCreator24/Android.
// El WebView puede inyectar el puente con cualquiera de estos nombres:
// window.showRewarded(), window.Android.showRewarded() o window.JSBridge.showRewarded().
// Al completar el vídeo, Android invoca window.onRewardedCompleted().

interface AndroidRewardedBridge {
  /** Lanza el anuncio recompensado nativo. */
  showRewarded?: () => void;
}

interface Window {
  /** Puente global directo (algunas plantillas de AppCreator24). */
  showRewarded?: () => void;
  /** Puente nativo inyectado como window.Android. */
  Android?: AndroidRewardedBridge;
  /** Puente nativo inyectado como window.JSBridge. */
  JSBridge?: AndroidRewardedBridge;
  /** Callback global que Android ejecuta cuando el vídeo termina con recompensa. */
  onRewardedCompleted?: (() => void) | undefined;
}
