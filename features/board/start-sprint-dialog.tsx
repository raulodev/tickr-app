"use client";

import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { CalendarDays } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useBoardControllerCreateSprint } from "@/generated/api";
import { ApiErrorResponseDto } from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

interface Props {
  projectId: string;
  defaultStart: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (sprintId: string) => void;
}

export function StartSprintDialog({
  projectId,
  defaultStart,
  open,
  onOpenChange,
  onCreated,
}: Props) {
  const t = useTranslations("board");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const [startDate, setStartDate] = useState(defaultStart);
  const [weeks, setWeeks] = useState("2");
  const [carryOver, setCarryOver] = useState(true);
  const [wasOpen, setWasOpen] = useState(open);
  const { mutateAsync, isPending } = useBoardControllerCreateSprint();

  // Cada apertura vuelve a proponer la fecha siguiente y el sprint previo.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setStartDate(defaultStart);
      setWeeks("2");
      setCarryOver(true);
    }
  }

  const weekItems = [1, 2, 3, 4].map((value) => ({
    value: String(value),
    label: t("sprint.weeksOption", { count: value }),
  }));

  const endPreview = startDate
    ? new Date(
        new Date(`${startDate}T00:00:00Z`).getTime() +
          Number(weeks) * WEEK_MS,
      )
    : null;

  async function onSubmit() {
    try {
      const board = await mutateAsync({
        projectId,
        data: {
          startsAt: startDate,
          durationWeeks: Number(weeks),
          carryOver,
        },
      });

      const created = board.sprints.at(-1);

      await queryClient.invalidateQueries({
        queryKey: [`/api/projects/${projectId}/board`],
      });

      toast.add({
        type: "success",
        description: t("sprint.success", { number: created?.number ?? 1 }),
      });

      onOpenChange(false);
      if (created) onCreated(created.id);
    } catch (error: unknown) {
      toast.add({
        type: "error",
        description: getMessageError(
          isAxiosError<ApiErrorResponseDto>(error)
            ? error.response?.data
            : undefined,
          t("sprint.failed"),
        ),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>{t("sprint.createTitle")}</DialogTitle>
            <DialogDescription>
              {t("sprint.createDescription")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <label
              htmlFor="sprint-start-date"
              className="text-sm text-muted-foreground"
            >
              {t("sprint.startDate")}
            </label>
            <input
              id="sprint-start-date"
              type="date"
              required
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              disabled={isPending}
              className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
            />
          </div>

          <div className="space-y-2">
            <p id="sprint-weeks-label" className="text-sm text-muted-foreground">
              {t("sprint.duration")}
            </p>
            <Select
              items={weekItems}
              value={weeks}
              onValueChange={(value) => {
                if (value) setWeeks(value);
              }}
              disabled={isPending}
            >
              <SelectTrigger
                className="w-full"
                aria-labelledby="sprint-weeks-label"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {weekItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {endPreview && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden />
              {t("sprint.endDate", {
                date: format.dateTime(endPreview, { dateStyle: "medium" }),
              })}
            </p>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={carryOver}
              onChange={(event) => setCarryOver(event.target.checked)}
              disabled={isPending}
            />
            {t("sprint.carryOver")}
          </label>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              {t("sprint.cancel")}
            </Button>
            <Button type="submit" disabled={isPending || !startDate}>
              {t("sprint.submit")}
              {isPending && <Spinner data-icon="inline-start" />}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
