"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useMetricsControllerSummary } from "@/generated/api";

const WINDOW_DAYS = 7;
const STALLED_DAYS = 7;

export function MetricsSummary() {
  const t = useTranslations("dashboard.metrics");
  const { data, isPending, isError, refetch } = useMetricsControllerSummary({
    days: WINDOW_DAYS,
    stalledDays: STALLED_DAYS,
  });

  if (isPending) {
    return <p className="text-muted-foreground">{t("loading")}</p>;
  }

  if (isError) {
    return (
      <div className="space-y-2">
        <p className="text-muted-foreground">{t("error")}</p>
        <Button type="button" variant="outline" onClick={() => refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  const value = (input: number | null) => (input === null ? "—" : input);

  const statusItems = [
    { key: "open", value: data.issues.open },
    { key: "inProgress", value: data.issues.inProgress },
    { key: "toVerify", value: data.issues.toVerify },
    { key: "closed", value: data.issues.closed },
    { key: "completionRate", value: data.issues.completionRate },
  ] as const;

  return (
    <section className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t("subtitle", { days: data.window.days })}
      </p>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("status.title")}</CardDescription>
            <CardTitle className="text-2xl">{data.issues.total}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {statusItems.map((item) => (
              <div key={item.key} className="flex justify-between gap-2">
                <span className="text-muted-foreground">
                  {t(`status.${item.key}`)}
                </span>
                <span className="font-medium">
                  {item.key === "completionRate"
                    ? t("percent", { value: value(item.value) })
                    : value(item.value)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("risk.title")}</CardDescription>
            <CardTitle className="text-2xl">
              {data.risk.urgentOpen + data.risk.unassignedOpen}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">{t("risk.urgent")}</span>
              <span className="font-medium">{data.risk.urgentOpen}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                {t("risk.unassigned")}
              </span>
              <span className="font-medium">{data.risk.unassignedOpen}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                {t("risk.stalled", { days: data.window.stalledDays })}
              </span>
              <span className="font-medium">{data.risk.stalledOpen}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>
              {t("flow.title", { days: data.window.days })}
            </CardDescription>
            <CardTitle className="text-2xl">
              {data.flow.net > 0 ? `+${data.flow.net}` : data.flow.net}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">{t("flow.created")}</span>
              <span className="font-medium">{data.flow.created}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">{t("flow.closed")}</span>
              <span className="font-medium">{data.flow.closed}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">{t("flow.net")}</span>
              <span className="font-medium">{data.flow.net}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("timing.title")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                {t("timing.resolution")}
              </span>
              <span className="font-medium">
                {data.timing.avgResolutionHours === null
                  ? "—"
                  : t("hours", { value: data.timing.avgResolutionHours })}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                {t("timing.inProgress")}
              </span>
              <span className="font-medium">
                {data.timing.avgTimeInProgressHours === null
                  ? "—"
                  : t("hours", { value: data.timing.avgTimeInProgressHours })}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                {t("timing.backlog")}
              </span>
              <span className="font-medium">
                {data.timing.avgBacklogAgeDays === null
                  ? "—"
                  : t("days", { value: data.timing.avgBacklogAgeDays })}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">
                {t("timing.oldest")}
              </span>
              <span className="font-medium">
                {data.timing.oldestOpenAgeDays === null
                  ? "—"
                  : t("days", { value: data.timing.oldestOpenAgeDays })}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-1 sm:col-span-2">
          <CardHeader className="gap-1">
            <CardDescription>{t("projects.title")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.workload.byProject.length === 0 && (
              <p className="text-muted-foreground">{t("projects.empty")}</p>
            )}
            {data.workload.byProject.slice(0, 5).map((project) => (
              <div
                key={project.projectId}
                className="flex justify-between gap-2"
              >
                <span className="truncate">{project.name}</span>
                <span className="shrink-0 text-muted-foreground">
                  {t("projects.counts", {
                    open:
                      project.open + project.inProgress + project.toVerify,
                    total: project.total,
                  })}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
