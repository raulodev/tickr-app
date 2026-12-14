"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { CalendarDays, Plus, UserRound } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { BacklogDialog } from "@/features/board/backlog-dialog";
import { BoardColumn } from "@/features/board/board-column";
import { IssueCardView } from "@/features/board/issue-card";
import { SprintSwitcher } from "@/features/board/sprint-switcher";
import { StartSprintDialog } from "@/features/board/start-sprint-dialog";
import { IssueDialog } from "@/features/issues/issue-dialog";
import {
  getBoardControllerGetBoardQueryKey,
  getIssueControllerListQueryKey,
  useAuthControllerMe,
  useBoardControllerGetBoard,
  useBoardControllerMoveIssue,
} from "@/generated/api";
import {
  ApiErrorResponseDto,
  BoardCardDto,
  BoardResponseDto,
  IssueStatus,
  SprintState,
} from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

const STATUSES: IssueStatus[] = [
  IssueStatus.OPEN,
  IssueStatus.IN_PROGRESS,
  IssueStatus.TO_VERIFY,
  IssueStatus.DONE,
];

const WIP_WARNING = 8;

/** Reemplaza la tarjeta en el tablero, sin esperar al backend. */
function moveCard(
  board: BoardResponseDto,
  issueId: string,
  status: IssueStatus,
  position: number,
): BoardResponseDto {
  const card = board.columns
    .flatMap((column) => column.cards)
    .find((item) => item.id === issueId);
  if (!card) return board;

  const columns = board.columns.map((column) => ({
    ...column,
    cards: column.cards.filter((item) => item.id !== issueId),
  }));

  const target = columns.find((column) => column.status === status);
  if (!target) return board;

  const index = Math.min(position, target.cards.length);
  target.cards.splice(index, 0, { ...card, status });

  const nextColumns = columns.map((column) => ({
    ...column,
    count: column.cards.length,
    cards: column.cards.map((item, itemIndex) => ({
      ...item,
      position: itemIndex,
    })),
  }));

  // El WIP mide el sprint completo: se ajusta con la diferencia, no con la vista.
  const isActive = (value: IssueStatus) =>
    value === IssueStatus.IN_PROGRESS || value === IssueStatus.TO_VERIFY;
  const wipCount =
    board.wip.count +
    (isActive(status) ? 1 : 0) -
    (isActive(card.status) ? 1 : 0);

  return {
    ...board,
    columns: nextColumns,
    wip: {
      ...board.wip,
      count: wipCount,
      nearLimit: wipCount >= WIP_WARNING,
      atLimit: wipCount >= board.wipLimit,
    },
  };
}

const dayString = (date: Date) => date.toISOString().slice(0, 10);

interface Props {
  projectId: string;
}

export function AgileBoard({ projectId }: Props) {
  const t = useTranslations("board");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Sin "?sprint=" la API abre el sprint que contiene la fecha de hoy.
  const requestedId = searchParams.get("sprint") ?? undefined;
  const mineOnly = searchParams.get("mine") === "1";
  const { data: me } = useAuthControllerMe();
  const assigneeId = mineOnly ? me?.sub : undefined;
  const params =
    requestedId || assigneeId
      ? {
          ...(requestedId ? { sprintId: requestedId } : {}),
          ...(assigneeId ? { assigneeId } : {}),
        }
      : undefined;
  const queryKey = getBoardControllerGetBoardQueryKey(projectId, params);
  const { data, isPending, isError } = useBoardControllerGetBoard(
    projectId,
    params,
  );
  const { mutate } = useBoardControllerMoveIssue();

  const [activeId, setActiveId] = useState<string | null>(null);
  const [sprintOpen, setSprintOpen] = useState(false);
  const [backlogOpen, setBacklogOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [openedCard, setOpenedCard] = useState<BoardCardDto | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function selectSprint(sprintId: string) {
    const next = new URLSearchParams(searchParams.toString());
    next.set("sprint", sprintId);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  function toggleMine() {
    const next = new URLSearchParams(searchParams.toString());
    if (mineOnly) {
      next.delete("mine");
    } else {
      next.set("mine", "1");
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const activeCard = activeId
    ? data?.columns
        .flatMap((column) => column.cards)
        .find((card) => card.id === activeId)
    : undefined;

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);

    if (!over || !data || !data.sprint) return;

    const sprint = data.sprint;
    if (sprint.state === SprintState.COMPLETED) return;

    const issueId = String(active.id);
    const from = data.columns.find((column) =>
      column.cards.some((card) => card.id === issueId),
    );
    if (!from) return;

    const overId = String(over.id);
    const targetStatus = STATUSES.includes(overId as IssueStatus)
      ? (overId as IssueStatus)
      : data.columns.find((column) =>
          column.cards.some((card) => card.id === overId),
        )?.status;
    if (!targetStatus) return;

    const target = data.columns.find(
      (column) => column.status === targetStatus,
    );
    if (!target) return;

    let position: number;
    if (from.status === targetStatus) {
      const fromIndex = from.cards.findIndex((card) => card.id === issueId);
      const overIndex = from.cards.findIndex((card) => card.id === overId);
      if (overIndex < 0 || fromIndex === overIndex) return;
      position = overIndex;
    } else if (overId === targetStatus) {
      position = target.cards.length;
    } else {
      position = target.cards.findIndex((card) => card.id === overId);
      if (position < 0) return;
    }

    // La vista filtrada no tiene el orden real: se manda la posición guardada.
    const last = target.cards.at(-1);
    const targetCard = target.cards[position];
    const apiPosition =
      overId === targetStatus
        ? last?.position !== undefined
          ? last.position + 1
          : target.cards.length
        : (targetCard?.position ?? position);

    const snapshot = data;
    const next = moveCard(snapshot, issueId, targetStatus, position);
    if (next === snapshot) return;

    queryClient.setQueryData(queryKey, next);

    mutate(
      {
        projectId,
        issueId,
        data: { sprintId: sprint.id, status: targetStatus, position: apiPosition },
      },
      {
        onSuccess: () => {
          // La respuesta no trae el filtro: se vuelve a pedir la vista actual.
          queryClient.invalidateQueries({
            queryKey: getBoardControllerGetBoardQueryKey(projectId),
          });

          queryClient.invalidateQueries({
            queryKey: getIssueControllerListQueryKey(),
          });
        },
        onError: (error) => {
          queryClient.setQueryData(queryKey, snapshot);
          toast.add({
            type: "error",
            description: getMessageError(
              isAxiosError<ApiErrorResponseDto>(error)
                ? error.response?.data
                : undefined,
              t("moveFailed"),
            ),
            priority: "high",
          });
        },
      },
    );
  }

  if (isPending) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Spinner />
        {t("loading")}
      </p>
    );
  }

  if (isError || !data) {
    return <p className="text-sm text-muted-foreground">{t("error")}</p>;
  }

  const { sprint, wip, columns, backlog, sprints, totalCards } = data;
  const readOnly = sprint?.state === SprintState.COMPLETED;

  const today = dayString(new Date());
  const lastEnd = sprints.at(-1)?.endsAt;
  const nextStart = lastEnd ? dayString(new Date(lastEnd)) : today;
  const defaultStart = nextStart > today ? nextStart : today;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-48 flex-1 space-y-1">
          {sprints.length > 0 ? (
            <SprintSwitcher
              sprints={sprints}
              selectedId={sprint?.id ?? null}
              onSelect={selectSprint}
            />
          ) : (
            <p className="text-sm font-medium">{t("noSprint")}</p>
          )}
          {sprint && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden />
              {t("sprint.dates", {
                start: format.dateTime(new Date(sprint.startsAt), {
                  dateStyle: "medium",
                }),
                end: format.dateTime(new Date(sprint.endsAt), {
                  dateStyle: "medium",
                }),
              })}
              {" · "}
              {t("sprint.weeksOption", { count: sprint.durationWeeks })}
            </p>
          )}
        </div>

        <span
          role="status"
          title={
            wip.atLimit
              ? t("wip.at")
              : wip.nearLimit
                ? t("wip.near")
                : undefined
          }
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
            wip.atLimit
              ? "bg-destructive/15 text-destructive"
              : wip.nearLimit
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                : "bg-muted text-muted-foreground"
          }`}
        >
          {t("wip.label")}
          <span className="font-mono">
            {t("wip.counter", { count: wip.count, limit: wip.limit })}
          </span>
        </span>

        <Button
          type="button"
          variant={mineOnly ? "default" : "outline"}
          aria-pressed={mineOnly}
          onClick={toggleMine}
        >
          <UserRound aria-hidden />
          {t("mine")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!sprint || readOnly}
          onClick={() => setBacklogOpen(true)}
        >
          {t("backlog.action")}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSprintOpen(true)}
        >
          {t("sprint.create")}
        </Button>
        <Button type="button" onClick={() => setIssueOpen(true)}>
          <Plus aria-hidden />
          {t("newIssue")}
        </Button>
      </div>

      {readOnly && (
        <p className="text-sm text-muted-foreground">{t("sprint.readOnly")}</p>
      )}

      {sprint && totalCards === 0 && (
        <p className="text-sm text-muted-foreground">
          {mineOnly ? t("emptyMine") : t("empty")}
        </p>
      )}

      <DndContext
        sensors={readOnly ? [] : sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          {columns.map((column) => (
            <BoardColumn
              key={column.status}
              column={column}
              wipAlert={wip.atLimit}
              onOpenIssue={setOpenedCard}
            />
          ))}
        </div>

        <DragOverlay>
          {activeCard ? <IssueCardView issue={activeCard} overlay /> : null}
        </DragOverlay>
      </DndContext>

      <StartSprintDialog
        projectId={projectId}
        defaultStart={defaultStart}
        open={sprintOpen}
        onOpenChange={setSprintOpen}
        onCreated={selectSprint}
      />

      <BacklogDialog
        projectId={projectId}
        sprintId={sprint?.id ?? ""}
        backlog={backlog}
        open={backlogOpen}
        onOpenChange={setBacklogOpen}
      />

      <IssueDialog
        projectId={projectId}
        open={issueOpen}
        onOpenChange={setIssueOpen}
      />

      <IssueDialog
        key={openedCard?.id ?? "closed"}
        projectId={projectId}
        issue={openedCard ?? undefined}
        open={openedCard !== null}
        onOpenChange={(open) => {
          if (!open) {
            setOpenedCard(null);
          }
        }}
      />
    </div>
  );
}
