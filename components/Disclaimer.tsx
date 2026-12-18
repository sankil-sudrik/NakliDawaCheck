"use client";

import { useI18n } from "@/lib/i18n";

export function Disclaimer() {
  const { t } = useI18n();
  return <p className="px-6 pb-6 pt-4 text-center text-xs leading-4 text-ink-3">{t("disclaimer")}</p>;
}
