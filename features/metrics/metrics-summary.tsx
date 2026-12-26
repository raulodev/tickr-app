"use client";

import {
  CircleAlert,
  CircleCheck,
  CircleDot,
  Clock,
  Flame,
  FolderKanban,
  Timer,
  TrendingDown,
  TrendingUp,
  UserX,
} from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "cn";
import { useMetricsControllerSummary } from "@/generated/api";

const WINDOW_DAYS = 7;
const STALLED_DAYS = 7;

const STATUS_STYLES = {
  open: { dot: "bg-blue-500", bar: "bg-blue-500" },
  inProgress: { dot: "bg-amber-500", bar: "bg-amber-500" },
  toVerify: { dot: "bg-violet-500", bar: "bg-violet-500" },
  closed: { dot: "bg-emerald-500", bar: "bg-emerald-500" },
} as const;

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone,
  children,
}: {
  icon: typeof CircleDot;
  label: string;
  value: string | number;
  hint?: string;
  tone: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="transition duration-200 hover:-translate-y-0.5 hover:ring-foreground/20">
      <CardHeader className="gap-2">
        <div className="flex items-center justify-between gap-2">
          <CardDescription>{label}</CardDescription>
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg",
              tone,
            )}
            aria-hidden
          >
            <Icon className="size-4" />
          </span>
        </div>
        <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      {(hint || children) && (
        <CardContent className="space-y-2">
          {children}
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </CardContent>
      )}
    </Card>
  );
}

function LoadingState() {
  const t = useTranslations("dashboard.metrics");

  return (
    <div className="space-y-4" role="status">
      <span className="sr-only">{t("loading")}</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-56 rounded-xl" />
        ))}
        <Skeleton className="h-44 rounded-xl sm:col-span-2" />
      </div>
    </div>
  );
}

export function MetricsSummary() {
  const t = useTranslations("dashboard.metrics");
  const { data, isPending, isError, refetch } = useMetricsControllerSummary({
    days: WINDOW_DAYS,
    stalledDays: STALLED_DAYS,
  });

  if (isPending) {
    return <LoadingState />;
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <span
            className="flex size-10 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-red-400"
            aria-hidden
          >
            <CircleAlert className="size-5" />
          </span>
          <p className="text-sm text-muted-foreground">{t("error")}</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            {t("retry")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const value = (input: number | null) => (input === null ? "—" : input);
  const total = data.issues.total;
  const active =
    data.issues.open + data.issues.inProgress + data.issues.toVerify;
  const share = (count: number) => (total > 0 ? (count / total) * 100 : 0);

  const statusItems = [
    { key: "open", value: data.issues.open },
    { key: "inProgress", value: data.issues.inProgress },
    { key: "toVerify", value: data.issues.toVerify },
    { key: "closed", value: data.issues.closed },
  ] as const;

  const riskItems = [
    {
      key: "urgent",
      value: data.risk.urgentOpen,
      icon: Flame,
      tone: "bg-red-500/15 text-red-600 dark:text-red-400",
      label: t("risk.urgent"),
    },
    {
      key: "unassigned",
      value: data.risk.unassignedOpen,
      icon: UserX,
      tone: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
      label: t("risk.unassigned"),
    },
    {
      key: "stalled",
      value: data.risk.stalledOpen,
      icon: Clock,
      tone: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
      label: t("risk.stalled", { days: data.window.stalledDays }),
    },
  ] as const;

  const flowMax = Math.max(data.flow.created, data.flow.closed, 1);
  const flowItems = [
    { key: "created", value: data.flow.created, color: "bg-blue-500" },
    { key: "closed", value: data.flow.closed, color: "bg-emerald-500" },
  ] as const;

  const timingItems = [
    {
      key: "resolution",
      value:
        data.timing.avgResolutionHours === null
          ? "—"
          : t("hours", { value: data.timing.avgResolutionHours }),
      icon: Timer,
    },
    {
      key: "inProgress",
      value:
        data.timing.avgTimeInProgressHours === null
          ? "—"
          : t("hours", { value: data.timing.avgTimeInProgressHours }),
      icon: TrendingUp,
    },
    {
      key: "backlog",
      value:
        data.timing.avgBacklogAgeDays === null
          ? "—"
          : t("days", { value: data.timing.avgBacklogAgeDays }),
      icon: Clock,
    },
    {
      key: "oldest",
      value:
        data.timing.oldestOpenAgeDays === null
          ? "—"
          : t("days", { value: data.timing.oldestOpenAgeDays }),
      icon: CircleAlert,
    },
  ] as const;

  const completionRate = data.issues.completionRate;

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-heading text-lg font-medium">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("subtitle", { days: data.window.days })}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={CircleDot}
          label={t("kpi.total")}
          value={total}
          hint={t("projects.counts", { open: active, total })}
          tone="bg-blue-500/15 text-blue-600 dark:text-blue-400"
        />

        <StatCard
          icon={CircleCheck}
          label={t("status.completionRate")}
          value={t("percent", { value: value(completionRate) })}
          tone="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
        >
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
              style={{ width: `${completionRate ?? 0}%` }}
            />
          </div>
        </StatCard>

        <StatCard
          icon={data.flow.net >= 0 ? TrendingUp : TrendingDown}
          label={t("flow.net")}
          value={data.flow.net > 0 ? `+${data.flow.net}` : data.flow.net}
          hint={t("flow.title", { days: data.window.days })}
          tone={
            data.flow.net > 0
              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
              : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
          }
        />

        <StatCard
          icon={Timer}
          label={t("timing.resolution")}
          value={
            data.timing.avgResolutionHours === null
              ? "—"
              : t("hours", { value: data.timing.avgResolutionHours })
          }
          hint={t("timing.oldest")}
          tone="bg-violet-500/15 text-violet-600 dark:text-violet-400"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("status.title")}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">{total}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
              {statusItems.map((item) => (
                <div
                  key={item.key}
                  className={cn(
                    "h-full transition-[width] duration-500",
                    STATUS_STYLES[item.key].bar,
                  )}
                  style={{ width: `${share(item.value)}%` }}
                />
              ))}
            </div>

            <ul className="space-y-2 text-sm">
              {statusItems.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        STATUS_STYLES[item.key].dot,
                      )}
                      aria-hidden
                    />
                    <span>{t(`status.${item.key}`)}</span>
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    <span className="font-medium text-foreground">
                      {item.value}
                    </span>
                    <span className="ml-2 text-xs">
                      {t("percent", {
                        value: Math.round(share(item.value)),
                      })}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("risk.title")}</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {data.risk.urgentOpen + data.risk.unassignedOpen}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {riskItems.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/30 px-3 py-2"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-md",
                        item.tone,
                      )}
                      aria-hidden
                    >
                      <item.icon className="size-3.5" />
                    </span>
                    <span>{item.label}</span>
                  </span>
                  <span className="font-medium tabular-nums">{item.value}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>
              {t("flow.title", { days: data.window.days })}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {flowItems.map((item) => (
              <div key={item.key} className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span>{t(`flow.${item.key}`)}</span>
                  <span className="font-medium tabular-nums">{item.value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-500",
                      item.color,
                    )}
                    style={{ width: `${(item.value / flowMax) * 100}%` }}
                  />
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-sm">
              <span className="font-medium">{t("flow.net")}</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                  data.flow.net > 0
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                )}
              >
                {data.flow.net > 0
                  ? `+${data.flow.net}`
                  : data.flow.net}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("timing.title")}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-3">
              {timingItems.map((item) => (
                <div
                  key={item.key}
                  className="rounded-lg border border-border/60 bg-muted/30 p-3"
                >
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <item.icon className="size-3.5 shrink-0" aria-hidden />
                    <span>{t(`timing.${item.key}`)}</span>
                  </dt>
                  <dd className="mt-1.5 font-heading text-lg font-medium tabular-nums">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardHeader className="gap-1">
            <CardDescription>{t("projects.title")}</CardDescription>
          </CardHeader>
          <CardContent>
            {data.workload.byProject.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
                <FolderKanban className="size-5" aria-hidden />
                <p>{t("projects.empty")}</p>
              </div>
            ) : (
              <ul className="space-y-3 text-sm">
                {data.workload.byProject.slice(0, 5).map((project) => (
                  <li key={project.projectId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-medium">
                          {project.name}
                        </span>
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {project.key}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {t("projects.counts", {
                          open:
                            project.open + project.inProgress + project.toVerify,
                          total: project.total,
                        })}
                      </span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-full bg-muted">
                      {(
                        ["open", "inProgress", "toVerify", "closed"] as const
                      ).map((key) => (
                        <div
                          key={key}
                          className={cn(
                            "h-full transition-[width] duration-500",
                            STATUS_STYLES[key].bar,
                          )}
                          style={{
                            width: `${project.total > 0 ? (project[key] / project.total) * 100 : 0}%`,
                          }}
                        />
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
