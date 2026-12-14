"use client";

import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Plus } from "lucide-react";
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
import { toast } from "@/components/ui/toast";
import {
  getBoardControllerGetBoardQueryKey,
  useBoardControllerAddIssue,
} from "@/generated/api";
import { ApiErrorResponseDto, BoardCardDto } from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

interface Props {
  projectId: string;
  sprintId: string;
  backlog: BoardCardDto[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BacklogDialog({
  projectId,
  sprintId,
  backlog,
  open,
  onOpenChange,
}: Props) {
  const t = useTranslations("board");
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useBoardControllerAddIssue();

  async function onAdd(issue: BoardCardDto) {
    try {
      await mutateAsync({
        projectId,
        data: { issueId: issue.id, sprintId },
      });

      // La clave incluye los filtros: se invalida el tablero completo.
      await queryClient.invalidateQueries({
        queryKey: getBoardControllerGetBoardQueryKey(projectId),
      });

      toast.add({
        type: "success",
        description: t("backlog.success", { key: issue.key }),
      });
    } catch (error: unknown) {
      toast.add({
        type: "error",
        description: getMessageError(
          isAxiosError<ApiErrorResponseDto>(error)
            ? error.response?.data
            : undefined,
          t("backlog.failed"),
        ),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("backlog.title")}</DialogTitle>
          <DialogDescription>{t("backlog.description")}</DialogDescription>
        </DialogHeader>

        {backlog.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("backlog.empty")}</p>
        ) : (
          <ul className="space-y-2">
            {backlog.map((issue) => (
              <li
                key={issue.id}
                className="flex items-center justify-between gap-2 rounded-lg border p-2"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted-foreground">
                    {issue.key}
                  </p>
                  <p className="text-sm break-all">{issue.title}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={t("backlog.addAction", { key: issue.key })}
                  disabled={isPending}
                  onClick={() => onAdd(issue)}
                >
                  <Plus aria-hidden />
                  {t("backlog.add")}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t("backlog.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
