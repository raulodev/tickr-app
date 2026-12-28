"use client";

import {
  Archive,
  ArchiveRestore,
  CircleDot,
  LayoutDashboard,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isAxiosError } from "axios";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
} from "@/components/ui/menubar";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { toast } from "@/components/ui/toast";
import { DeleteProjectDialog } from "@/features/projects/delete-project-dialog";
import { ProjectDialog } from "@/features/projects/project-dialog";
import {
  useProjectControllerArchive,
  useProjectControllerList,
  useProjectControllerUnarchive,
} from "@/generated/api";
import {
  ApiErrorResponseDto,
  ProjectResponseDto,
  Role,
} from "@/generated/api/model";

import { getPageItems, getMessageError } from "@/lib/utils";
import { PAGE_SIZE } from "@/lib/constants";
import { useAppStore } from "@/stores/app";

export function ListProjects() {
  const t = useTranslations("projects");
  const format = useFormatter();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [showArchived, setShowArchived] = useState(false);
  const { currentUser } = useAppStore();
  const isAdmin = currentUser?.role === Role.ADMIN;
  const { data, isPending, isError, refetch } = useProjectControllerList({
    page,
    limit: PAGE_SIZE,
    ...(showArchived ? { includeArchived: true } : {}),
  });
  const { mutateAsync: archiveProject, isPending: isArchiving } =
    useProjectControllerArchive();
  const { mutateAsync: unarchiveProject, isPending: isUnarchiving } =
    useProjectControllerUnarchive();
  const [deletedProject, setDeletedProject] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [editedProject, setEditedProject] = useState<ProjectResponseDto | null>(
    null,
  );

  async function setArchived(project: ProjectResponseDto, archived: boolean) {
    if (isArchiving || isUnarchiving) return;

    try {
      if (archived) {
        await archiveProject({ id: project.id });
      } else {
        await unarchiveProject({ id: project.id });
      }

      toast.add({
        type: "success",
        description: t(archived ? "archive.success" : "unarchive.success", {
          name: project.name,
        }),
      });

      refetch();
    } catch (error: unknown) {
      if (!isAxiosError<ApiErrorResponseDto>(error)) {
        throw error;
      }

      toast.add({
        type: "error",
        description: getMessageError(
          error?.response?.data,
          t(archived ? "archive.failed" : "unarchive.failed"),
        ),
        priority: "high",
      });
    }
  }

  if (isPending) {
    return <p className="text-sm text-muted-foreground">{t("loading")}</p>;
  }

  if (isError) {
    return <p className="text-sm text-muted-foreground">{t("error")}</p>;
  }

  const projects = data?.data ?? [];
  const meta = data?.meta;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          type="button"
          variant={showArchived ? "secondary" : "outline"}
          size="sm"
          aria-pressed={showArchived}
          onClick={() => {
            setShowArchived((current) => !current);
            setPage(1);
          }}
        >
          <Archive className="size-4" aria-hidden />
          {showArchived ? t("hideArchived") : t("showArchived")}
        </Button>
      </div>

      {projects.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <li key={project.id}>
              <Card
                className={
                  project.archivedAt
                    ? "relative h-full bg-muted/30"
                    : "relative h-full"
                }
              >
                <Link
                  href={`/dashboard/projects/${project.id}/issues`}
                  aria-label={t("viewIssues", { name: project.name })}
                  className="absolute inset-0 z-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                {isAdmin && (
                  <div className="absolute top-4 right-4 z-10">
                    <Menubar className="h-auto border-0 p-0">
                      <MenubarMenu>
                        <MenubarTrigger
                          className="size-7 justify-center p-0 text-muted-foreground"
                          aria-label={t("actions")}
                        >
                          <MoreHorizontal className="size-4" aria-hidden />
                        </MenubarTrigger>
                        <MenubarContent align="end" className="w-auto min-w-40">
                          <MenubarItem
                            onClick={() =>
                              router.push(
                                `/dashboard/projects/${project.id}/board`,
                              )
                            }
                          >
                            <LayoutDashboard aria-hidden />
                            {t("board")}
                          </MenubarItem>
                          <MenubarItem onClick={() => setEditedProject(project)}>
                            <Pencil aria-hidden />
                            {t("dialog.edit.title")}
                          </MenubarItem>
                          {project.archivedAt ? (
                            <MenubarItem
                              onClick={() => setArchived(project, false)}
                            >
                              <ArchiveRestore aria-hidden />
                              {t("unarchive.action")}
                            </MenubarItem>
                          ) : (
                            <MenubarItem
                              onClick={() => setArchived(project, true)}
                            >
                              <Archive aria-hidden />
                              {t("archive.action")}
                            </MenubarItem>
                          )}
                          <MenubarItem
                            variant="destructive"
                            onClick={() =>
                              setDeletedProject({
                                id: project.id,
                                name: project.name,
                              })
                            }
                          >
                            <Trash2 aria-hidden />
                            {t("remove.action")}
                          </MenubarItem>
                        </MenubarContent>
                      </MenubarMenu>
                    </Menubar>
                  </div>
                )}
                <CardHeader className="pr-14">
                  <CardTitle className="flex flex-wrap items-center gap-2 group-hover/card:underline">
                    {project.name}
                    {project.archivedAt && (
                      <span className="rounded-md border bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                        {t("archived")}
                      </span>
                    )}
                  </CardTitle>
                  <CardDescription>
                    {t("createdAt", {
                      date: format.dateTime(new Date(project.createdAt), {
                        dateStyle: "medium",
                      }),
                    })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex items-center gap-1.5 text-muted-foreground">
                  <CircleDot className="size-4" aria-hidden />
                  {t("issues", { count: project.issueCounter })}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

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

      <ProjectDialog
        open={editedProject !== null}
        project={editedProject ?? undefined}
        onOpenChange={(open) => {
          if (!open) {
            setEditedProject(null);
          }
        }}
        onProjectUpdated={() => {
          refetch();
        }}
      />

      <DeleteProjectDialog
        open={deletedProject !== null}
        projectId={deletedProject?.id ?? ""}
        projectName={deletedProject?.name}
        onOpenChange={(open) => {
          if (!open) {
            setDeletedProject(null);
          }
        }}
        onProjectDeleted={() => {
          refetch();
        }}
      />
    </div>
  );
}
