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
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";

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

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("status.title")}</CardDescription>
            <CardTitle className="text-2xl">{data.issues.total}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <Table>
              <TableBody>
                {statusItems.map((item) => (
                  <TableRow key={item.key}>
                    <TableCell className="font-medium">
                      {t(`status.${item.key}`)}
                    </TableCell>
                    <TableCell>
                      {item.key === "completionRate"
                        ? t("percent", { value: value(item.value) })
                        : value(item.value)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("risk.urgent")}
                  </TableCell>
                  <TableCell>{data.risk.urgentOpen}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("risk.unassigned")}
                  </TableCell>
                  <TableCell>{data.risk.unassignedOpen}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("risk.stalled", { days: data.window.stalledDays })}
                  </TableCell>
                  <TableCell>{data.risk.stalledOpen}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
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
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("flow.created")}
                  </TableCell>
                  <TableCell>{data.flow.created}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("flow.closed")}
                  </TableCell>
                  <TableCell>{data.flow.closed}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">{t("flow.net")}</TableCell>
                  <TableCell>{data.flow.net}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="gap-1">
            <CardDescription>{t("timing.title")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <Table>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("timing.resolution")}
                  </TableCell>
                  <TableCell>
                    {data.timing.avgResolutionHours === null
                      ? "—"
                      : t("hours", { value: data.timing.avgResolutionHours })}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("timing.inProgress")}
                  </TableCell>
                  <TableCell>
                    {data.timing.avgTimeInProgressHours === null
                      ? "—"
                      : t("hours", {
                          value: data.timing.avgTimeInProgressHours,
                        })}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("timing.backlog")}
                  </TableCell>
                  <TableCell>
                    {data.timing.avgBacklogAgeDays === null
                      ? "—"
                      : t("days", { value: data.timing.avgBacklogAgeDays })}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    {t("timing.oldest")}
                  </TableCell>
                  <TableCell>
                    {data.timing.oldestOpenAgeDays === null
                      ? "—"
                      : t("days", { value: data.timing.oldestOpenAgeDays })}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardHeader className="gap-1">
            <CardDescription>{t("projects.title")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.workload.byProject.length === 0 ? (
              <p className="text-muted-foreground">{t("projects.empty")}</p>
            ) : (
              <Table>
                <TableBody>
                  {data.workload.byProject.slice(0, 5).map((project) => (
                    <TableRow key={project.projectId}>
                      <TableCell className="font-medium">
                        {project.name}
                      </TableCell>
                      <TableCell>
                        {t("projects.counts", {
                          open:
                            project.open +
                            project.inProgress +
                            project.toVerify,
                          total: project.total,
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
