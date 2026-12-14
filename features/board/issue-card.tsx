"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "cn";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { BoardCardDto, IssuePriority } from "@/generated/api/model";

const PRIORITY_STYLES: Record<IssuePriority, string> = {
  [IssuePriority.LOW]: "bg-muted text-muted-foreground",
  [IssuePriority.MEDIUM]: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  [IssuePriority.HIGH]: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  [IssuePriority.URGENT]: "bg-red-500/15 text-red-600 dark:text-red-400",
};

interface ViewProps {
  issue: BoardCardDto;
  overlay?: boolean;
}

/** Contenido de la tarjeta; también se usa en el DragOverlay. */
export function IssueCardView({ issue, overlay }: ViewProps) {
  const t = useTranslations("board");
  const tIssues = useTranslations("issues");

  return (
    <div
      className={cn(
        "rounded-lg border bg-card p-3 text-sm shadow-xs",
        overlay && "rotate-2 shadow-lg",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground">
          {issue.key}
        </span>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
            PRIORITY_STYLES[issue.priority],
          )}
        >
          {tIssues(`priority.${issue.priority}`)}
        </span>
      </div>

      <p className="mt-1 font-medium whitespace-normal break-all">
        {issue.title}
      </p>

      <p className="mt-2 truncate text-xs text-muted-foreground">
        {issue.assignee
          ? (issue.assignee.name ?? issue.assignee.email)
          : t("card.unassigned")}
      </p>
    </div>
  );
}

interface Props {
  issue: BoardCardDto;
  onOpen?: (issue: BoardCardDto) => void;
}

/** Movimiento máximo, en píxeles, para tratar el gesto como un clic. */
const CLICK_TOLERANCE = 4;

export function IssueCard({ issue, onOpen }: Props) {
  const t = useTranslations("board");
  const pressStart = useRef<{ x: number; y: number } | null>(null);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: issue.id, data: { status: issue.status } });

  // Arrastrar y soltar también dispara un clic: se descarta si el puntero se movió.
  function handleClick(event: React.MouseEvent) {
    const start = pressStart.current;
    pressStart.current = null;
    if (!onOpen) return;
    if (
      start &&
      Math.hypot(event.clientX - start.x, event.clientY - start.y) >
        CLICK_TOLERANCE
    )
      return;
    onOpen(issue);
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      title={onOpen ? t("card.open", { key: issue.key }) : undefined}
      onPointerDownCapture={(event) => {
        pressStart.current = { x: event.clientX, y: event.clientY };
      }}
      onClick={handleClick}
      className={cn(
        "cursor-grab touch-none outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isDragging && "opacity-40",
      )}
      {...attributes}
      {...listeners}
    >
      <IssueCardView issue={issue} />
    </div>
  );
}
