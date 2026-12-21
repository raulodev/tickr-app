"use client";

import { CalendarDays, CircleDot } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBoardsControllerList } from "@/generated/api";
import { SprintState } from "@/generated/api/model";

const STATE_KEYS = {
  [SprintState.PLANNED]: "planned",
  [SprintState.ACTIVE]: "active",
  [SprintState.COMPLETED]: "completed",
} as const;

export function ListBoards() {
  const t = useTranslations("boards");
  const { data, isPending, isError } = useBoardsControllerList();

  if (isPending) {
    return <p className="text-sm text-muted-foreground">{t("loading")}</p>;
  }

  if (isError) {
    return <p className="text-sm text-muted-foreground">{t("error")}</p>;
  }

  const boards = data ?? [];

  if (boards.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {boards.map((board) => (
        <li key={board.id}>
          <Card className="relative h-full">
            <Link
              href={`/dashboard/projects/${board.project.id}/board`}
              aria-label={t("open", { name: board.project.name })}
              className="absolute inset-0 z-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <CardHeader>
              <CardTitle>{board.project.name}</CardTitle>
              <CardDescription className="font-mono">
                {board.project.key}
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto flex flex-col gap-1.5 text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-4" aria-hidden />
                {board.sprint
                  ? t("sprint", {
                      name: board.sprint.name,
                      state: t(STATE_KEYS[board.sprint.state]),
                    })
                  : t("noSprint")}
              </span>
              <span className="flex items-center gap-1.5">
                <CircleDot className="size-4" aria-hidden />
                {t("issues", { count: board.totalCards })}
              </span>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}
