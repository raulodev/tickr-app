"use client";

import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";

import { MetricsSummary } from "@/features/metrics/metrics-summary";

export default function Dashboard() {
  const { data } = useSession();
  const t = useTranslations("dashboard");

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-xl font-medium">
        {t("home.welcome", {
          name: data?.user?.name ?? data?.user?.email ?? "",
        })}
      </h1>
      <MetricsSummary />
    </div>
  );
}
