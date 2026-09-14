import { useEffect, useState } from "react";

import { useI18n } from "../lib/i18n";

const ROTATION_MS = 6500;

export function TopAdBanner() {
  const { t } = useI18n();
  const [promotion, setPromotion] = useState(0);

  const promotions = [t("ad.promo.club"), t("ad.promo.tournament"), t("ad.promo.training")];

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPromotion((current) => (current + 1) % promotions.length);
    }, ROTATION_MS);
    return () => window.clearInterval(interval);
  }, [promotions.length]);

  return (
    <aside
      aria-label={t("ad.label")}
      className="fixed inset-x-0 top-0 z-[100] h-16 border-b border-ad-border bg-ad-surface px-2 shadow-sm"
    >
      <div
        id="top-ad-slot"
        data-ad-slot="top-banner"
        data-ad-formats="320x50,responsive"
        className="mx-auto flex h-full w-full max-w-4xl items-center justify-center gap-3 overflow-hidden"
      >
        <span className="shrink-0 border border-ad-border bg-ad-label px-1.5 py-0.5 text-[9px] font-bold uppercase text-ad-muted">
          {t("ad.label")}
        </span>
        <p aria-live="polite" className="min-w-0 truncate text-center text-sm font-bold text-ad-foreground sm:text-base">
          {promotions[promotion]}
        </p>
        <span aria-hidden="true" className="shrink-0 text-lg text-ad-accent">
          ♞
        </span>
      </div>
    </aside>
  );
}