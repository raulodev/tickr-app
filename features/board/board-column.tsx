"use client";

import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "cn";
import { useTranslations } from "next-intl";

import { BoardCardDto, BoardColumnDto, IssueStatus } from "@/generated/api/model";
import { IssueCard } from "@/features/board/issue-card";

const ACTIVE_STATUSES = new Set<IssueStatus>([
  IssueStatus.IN_PROGRESS,
  IssueStatus.TO_VERIFY,
]);

interface Props {
  column: BoardColumnDto;
  wipAlert: boolean;
  onOpenIssue?: (issue: BoardCardDto) => void;
}

export function BoardColumn({ column, wipAlert, onOpenIssue }: Props) {
  const t = useTranslations("board");
  const tIssues = useTranslations("issues");
  const { setNodeRef, isOver } = useDroppable({
    id: column.status,
    data: { status: column.status },
  });
  const active = ACTIVE_STATUSES.has(column.status);

  return (
    <section className="flex w-full min-w-64 flex-1 flex-col gap-2">
      <header className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-medium">
          {tIssues(`status.${column.status}`)}
        </h2>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
            active && wipAlert
              ? "bg-destructive/15 text-destructive"
              : "bg-muted text-muted-foreground",
          )}
        >
          {column.count}
        </span>
      </header>

      <SortableContext
        items={column.cards.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        <div
          ref={setNodeRef}
          className={cn(
            "flex min-h-24 flex-1 flex-col gap-2 rounded-xl border border-dashed p-2 transition-colors",
            isOver ? "border-primary/40 bg-muted/60" : "bg-muted/20",
          )}
        >
          {column.cards.map((card) => (
            <IssueCard key={card.id} issue={card} onOpen={onOpenIssue} />
          ))}

          {column.cards.length === 0 && (
            <p className="px-1 py-2 text-xs text-muted-foreground">
              {t("columnEmpty")}
            </p>
          )}
        </div>
      </SortableContext>
    </section>
  );
}
