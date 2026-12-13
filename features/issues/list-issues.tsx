"use client";

import {
  History,
  MessageSquare,
  Pencil,
  Search,
  Trash2,
  UserRound,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IssueCommentsDialog } from "@/features/issues/comment-dialog";
import { DeleteIssueDialog } from "@/features/issues/delete-issue-dialog";
import { IssueDialog } from "@/features/issues/issue-dialog";
import {
  ISSUE_LABELS,
  IssueLabelBadge,
} from "@/features/issues/issue-label-badge";
import { IssueHistoryDialog } from "@/features/issues/issue-history-dialog";
import { useAuthControllerMe, useIssueControllerList } from "@/generated/api";
import {
  IssueLabel,
  IssueListItemDto,
  IssuePriority,
  IssueStatus,
} from "@/generated/api/model";
import { PAGE_SIZE } from "@/lib/constants";
import { getPageItems } from "@/lib/utils";

const STATUS_STYLES: Record<IssueStatus, string> = {
  [IssueStatus.OPEN]: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  [IssueStatus.IN_PROGRESS]:
    "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  [IssueStatus.TO_VERIFY]:
    "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  [IssueStatus.DONE]:
    "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
};

const STATUS_LABELS: Record<IssueStatus, string> = {
  [IssueStatus.OPEN]: "status.OPEN",
  [IssueStatus.IN_PROGRESS]: "status.IN_PROGRESS",
  [IssueStatus.TO_VERIFY]: "status.TO_VERIFY",
  [IssueStatus.DONE]: "status.DONE",
};

const PRIORITY_STYLES: Record<IssuePriority, string> = {
  [IssuePriority.LOW]: "bg-muted text-muted-foreground",
  [IssuePriority.MEDIUM]: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  [IssuePriority.HIGH]: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  [IssuePriority.URGENT]: "bg-red-500/15 text-red-600 dark:text-red-400",
};

const PRIORITY_LABELS: Record<IssuePriority, string> = {
  [IssuePriority.LOW]: "priority.LOW",
  [IssuePriority.MEDIUM]: "priority.MEDIUM",
  [IssuePriority.HIGH]: "priority.HIGH",
  [IssuePriority.URGENT]: "priority.URGENT",
};

const columns = 9;

/** Valor del selector cuando no hay filtro aplicado. */
const ALL = "all";
const SEARCH_DELAY = 300;

interface Props {
  projectId: string;
}

export function ListIssues({ projectId }: Props) {
  const t = useTranslations("issues");
  const format = useFormatter();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [page, setPage] = useState(1);

  // La URL es la fuente de verdad de la búsqueda y los filtros.
  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const priority = searchParams.get("priority") ?? "";
  const label = searchParams.get("label") ?? "";
  const mine = searchParams.get("mine") === "1";
  const [search, setSearch] = useState(q);
  const [prevQ, setPrevQ] = useState(q);

  // Si la URL cambia por navegación, el input se ajusta durante el render.
  if (q !== prevQ) {
    setPrevQ(q);
    setSearch(q);
  }
  const [editedIssue, setEditedIssue] = useState<IssueListItemDto | null>(null);
  const [deletedIssue, setDeletedIssue] = useState<IssueListItemDto | null>(
    null,
  );
  const [historyIssue, setHistoryIssue] = useState<IssueListItemDto | null>(
    null,
  );
  const [commentsIssue, setCommentsIssue] = useState<IssueListItemDto | null>(
    null,
  );
  const updateFilters = useCallback(
    (changes: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(changes)) {
        if (value) {
          params.set(key, value);
        } else {
          params.delete(key);
        }
      }

      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
      setPage(1);
    },
    [pathname, router, searchParams],
  );

  // Espera a que el usuario deje de escribir para actualizar la URL.
  useEffect(() => {
    const value = search.trim();

    if (value === q) return;

    const timer = setTimeout(() => {
      updateFilters({ q: value });
    }, SEARCH_DELAY);

    return () => clearTimeout(timer);
  }, [search, q, updateFilters]);

  const { data: me } = useAuthControllerMe();
  const { data, isPending, isError } = useIssueControllerList({
    page,
    limit: PAGE_SIZE,
    projectId,
    assigneeId: mine ? me?.sub : undefined,
    q: q || undefined,
    status: status || undefined,
    priority: priority || undefined,
    label: ISSUE_LABELS.some((item) => item === label)
      ? (label as IssueLabel)
      : undefined,
  });

  const statusItems = [
    { value: ALL, label: t("filters.all") },
    { value: IssueStatus.OPEN, label: t("status.OPEN") },
    { value: IssueStatus.IN_PROGRESS, label: t("status.IN_PROGRESS") },
    { value: IssueStatus.TO_VERIFY, label: t("status.TO_VERIFY") },
    { value: IssueStatus.DONE, label: t("status.DONE") },
  ];

  const priorityItems = [
    { value: ALL, label: t("filters.all") },
    { value: IssuePriority.LOW, label: t("priority.LOW") },
    { value: IssuePriority.MEDIUM, label: t("priority.MEDIUM") },
    { value: IssuePriority.HIGH, label: t("priority.HIGH") },
    { value: IssuePriority.URGENT, label: t("priority.URGENT") },
  ];

  const labelItems = [
    { value: ALL, label: t("filters.all") },
    ...ISSUE_LABELS.map((item) => ({
      value: item,
      label: t(`labels.${item}`),
    })),
  ];

  const statusValue = statusItems.some((item) => item.value === status)
    ? status
    : ALL;
  const priorityValue = priorityItems.some((item) => item.value === priority)
    ? priority
    : ALL;
  const labelValue = labelItems.some((item) => item.value === label)
    ? label
    : ALL;

  const issues = data?.data ?? [];
  const meta = data?.meta;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("filters.searchPlaceholder")}
            aria-label={t("filters.search")}
            autoComplete="off"
            className="pl-8"
          />
        </div>

        <Select
          items={statusItems}
          value={statusValue}
          onValueChange={(value) => {
            if (value) {
              updateFilters({ status: value === ALL ? "" : value });
            }
          }}
        >
          <SelectTrigger aria-label={t("filters.status")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {statusItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={priorityItems}
          value={priorityValue}
          onValueChange={(value) => {
            if (value) {
              updateFilters({ priority: value === ALL ? "" : value });
            }
          }}
        >
          <SelectTrigger aria-label={t("filters.priority")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {priorityItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={labelItems}
          value={labelValue}
          onValueChange={(value) => {
            if (value) {
              updateFilters({ label: value === ALL ? "" : value });
            }
          }}
        >
          <SelectTrigger aria-label={t("filters.label")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {labelItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant={mine ? "default" : "outline"}
          aria-pressed={mine}
          onClick={() => updateFilters({ mine: mine ? "" : "1" })}
        >
          <UserRound aria-hidden />
          {t("filters.mine")}
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("columns.key")}</TableHead>
            <TableHead>{t("columns.title")}</TableHead>
            <TableHead>{t("columns.labels")}</TableHead>
            <TableHead>{t("columns.status")}</TableHead>
            <TableHead>{t("columns.priority")}</TableHead>
            <TableHead>{t("columns.reporter")}</TableHead>
            <TableHead>{t("columns.assignee")}</TableHead>
            <TableHead className="text-right">
              {t("columns.createdAt")}
            </TableHead>
            <TableHead className="w-0">
              <span className="sr-only">{t("columns.actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isPending && (
            <TableRow>
              <TableCell colSpan={columns} className="text-muted-foreground">
                {t("loading")}
              </TableCell>
            </TableRow>
          )}

          {isError && (
            <TableRow>
              <TableCell colSpan={columns} className="text-muted-foreground">
                {t("error")}
              </TableCell>
            </TableRow>
          )}

          {!isPending && !isError && issues.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns} className="text-muted-foreground">
                {mine ? t("emptyMine") : t("empty")}
              </TableCell>
            </TableRow>
          )}

          {!isPending &&
            !isError &&
            issues.map((issue) => (
              <TableRow key={issue.id}>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {issue.key}
                </TableCell>
                <TableCell className="font-medium whitespace-normal">
                  {issue.title}
                </TableCell>
                <TableCell className="whitespace-normal">
                  {issue.labels.length > 0 && (
                    <span className="flex flex-wrap gap-1">
                      {issue.labels.map((label) => (
                        <IssueLabelBadge key={label} label={label} />
                      ))}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[issue.status]}`}
                  >
                    {t(STATUS_LABELS[issue.status])}
                  </span>
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[issue.priority]}`}
                  >
                    {t(PRIORITY_LABELS[issue.priority])}
                  </span>
                </TableCell>
                <TableCell className="whitespace-normal text-muted-foreground">
                  {issue.reporter.name ?? issue.reporter.email}
                </TableCell>
                <TableCell className="whitespace-normal">
                  {issue.assignee ? (
                    (issue.assignee.name ?? issue.assignee.email)
                  ) : (
                    <span className="text-muted-foreground">
                      {t("unassigned")}
                    </span>
                  )}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {format.dateTime(new Date(issue.createdAt), {
                    dateStyle: "medium",
                  })}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground"
                      aria-label={t("comments.action", { key: issue.key })}
                      onClick={() => setCommentsIssue(issue)}
                    >
                      <MessageSquare aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground"
                      aria-label={t("history.action", { key: issue.key })}
                      onClick={() => setHistoryIssue(issue)}
                    >
                      <History aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("edit.action", { key: issue.key })}
                      onClick={() => setEditedIssue(issue)}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={t("remove.action", { key: issue.key })}
                      onClick={() => setDeletedIssue(issue)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>

      {meta && totalPages > 1 && (
        <Pagination className="mt-6" aria-label={t("pagination.label")}>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                text={t("pagination.previous")}
                aria-disabled={page === 1}
                tabIndex={page === 1 ? -1 : undefined}
                className={
                  page === 1 ? "pointer-events-none opacity-50" : undefined
                }
                onClick={(event) => {
                  event.preventDefault();
                  if (page > 1) {
                    setPage(page - 1);
                  }
                }}
              />
            </PaginationItem>

            {getPageItems(page, totalPages).map((item, index) =>
              item === "ellipsis" ? (
                <PaginationItem key={`ellipsis-${index}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationLink
                    href="#"
                    isActive={item === page}
                    aria-label={t("pagination.page", { page: item })}
                    onClick={(event) => {
                      event.preventDefault();
                      setPage(item);
                    }}
                  >
                    {item}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}

            <PaginationItem>
              <PaginationNext
                href="#"
                text={t("pagination.next")}
                aria-disabled={page === totalPages}
                tabIndex={page === totalPages ? -1 : undefined}
                className={
                  page === totalPages
                    ? "pointer-events-none opacity-50"
                    : undefined
                }
                onClick={(event) => {
                  event.preventDefault();
                  if (page < totalPages) {
                    setPage(page + 1);
                  }
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}

      <IssueDialog
        key={editedIssue?.id ?? "new"}
        projectId={projectId}
        issue={editedIssue ?? undefined}
        open={editedIssue !== null}
        onOpenChange={(open) => {
          if (!open) {
            setEditedIssue(null);
          }
        }}
      />

      {commentsIssue !== null && (
        <IssueCommentsDialog
          key={commentsIssue.id}
          issue={commentsIssue}
          open
          onOpenChange={(open) => {
            if (!open) {
              setCommentsIssue(null);
            }
          }}
        />
      )}

      {historyIssue !== null && (
        <IssueHistoryDialog
          key={historyIssue.id}
          issue={historyIssue}
          open
          onOpenChange={(open) => {
            if (!open) {
              setHistoryIssue(null);
            }
          }}
        />
      )}

      <DeleteIssueDialog
        issueId={deletedIssue?.id ?? ""}
        issueKey={deletedIssue?.key}
        open={deletedIssue !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeletedIssue(null);
          }
        }}
        onIssueDeleted={() => {
          // Si se borró el último issue de la página, vuelve a la anterior.
          if (issues.length === 1 && page > 1) {
            setPage(page - 1);
          }
        }}
      />
    </>
  );
}
