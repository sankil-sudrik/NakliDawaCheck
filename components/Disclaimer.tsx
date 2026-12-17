"use client";

import { useI18n } from "@/lib/i18n";

export function Disclaimer() {
  const { t } = useI18n();
  return <p className="px-4 pb-6 pt-5 text-center text-xs leading-5 text-ink-3">{t("disclaimer")}</p>;
}
