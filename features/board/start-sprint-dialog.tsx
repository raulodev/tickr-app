"use client";

import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState } from "react";
import { useTranslations } from "next-intl";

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
import {
  getBoardControllerGetBoardQueryKey,
  useBoardControllerStartSprint,
} from "@/generated/api";
import { ApiErrorResponseDto } from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

interface Props {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StartSprintDialog({ projectId, open, onOpenChange }: Props) {
  const t = useTranslations("board");
  const queryClient = useQueryClient();
  const [weeks, setWeeks] = useState("2");
  const [carryOver, setCarryOver] = useState(true);
  const { mutateAsync, isPending } = useBoardControllerStartSprint();

  const weekItems = [1, 2, 3, 4].map((value) => ({
    value: String(value),
    label: t("sprint.weeksOption", { count: value }),
  }));

  async function onSubmit() {
    try {
      const board = await mutateAsync({
        projectId,
        data: { durationWeeks: Number(weeks), carryOver },
      });

      queryClient.setQueryData(
        getBoardControllerGetBoardQueryKey(projectId),
        board,
      );

      toast.add({
        type: "success",
        description: t("sprint.success", { number: board.sprint?.number ?? 1 }),
      });

      onOpenChange(false);
      setCarryOver(true);
      setWeeks("2");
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
            <DialogTitle>{t("sprint.startTitle")}</DialogTitle>
            <DialogDescription>{t("sprint.startDescription")}</DialogDescription>
          </DialogHeader>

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
            <Button type="submit" disabled={isPending}>
              {t("sprint.submit")}
              {isPending && <Spinner data-icon="inline-start" />}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
