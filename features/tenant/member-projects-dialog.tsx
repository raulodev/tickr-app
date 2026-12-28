"use client";

import { DialogRootChangeEventDetails } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  getTenantControllerGetMemberProjectsQueryKey,
  useProjectControllerList,
  useTenantControllerGetMemberProjects,
  useTenantControllerSetMemberProjects,
} from "@/generated/api";
import {
  ApiErrorResponseDto,
  TenantMemberResponseDto,
} from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

const ALL_PROJECTS_LIMIT = 100;

interface Props {
  open: boolean;
  onOpenChange: (
    open: boolean,
    eventDetails?: DialogRootChangeEventDetails,
  ) => void;
  member: TenantMemberResponseDto;
  onMemberProjectsUpdated?: () => void;
}

export function MemberProjectsDialog({
  open,
  onOpenChange,
  member,
  onMemberProjectsUpdated,
}: Props) {
  const t = useTranslations("tenant.members.projects");
  const [override, setOverride] = useState<string[] | null>(null);
  const { data: projects, isPending: isLoadingProjects } =
    useProjectControllerList(
      // Project access is managed for every project, archived ones included.
      { page: 1, limit: ALL_PROJECTS_LIMIT, includeArchived: true },
      { query: { enabled: open } },
    );
  const {
    data: assigned,
    isPending: isLoadingAssigned,
    isError: isAssignedError,
  } = useTenantControllerGetMemberProjects(member.userId, {
    query: { enabled: open },
  });
  const { mutateAsync: setMemberProjects, isPending: isSaving } =
    useTenantControllerSetMemberProjects();
  const queryClient = useQueryClient();

  const isLoading = isLoadingProjects || isLoadingAssigned;
  const displayName = member.name ?? member.email;

  const selected = override ?? assigned?.projectIds ?? [];

  function toggleProject(projectId: string) {
    setOverride(
      selected.includes(projectId)
        ? selected.filter((id) => id !== projectId)
        : [...selected, projectId],
    );
  }

  function handleOpenChange(
    nextOpen: boolean,
    eventDetails?: DialogRootChangeEventDetails,
  ) {
    if (!nextOpen) {
      setOverride(null);
    }
    onOpenChange(nextOpen, eventDetails);
  }

  async function onSave() {
    try {
      await setMemberProjects({
        userId: member.userId,
        data: { projectIds: selected },
      });

      toast.add({
        type: "success",
        description: t("success", { name: displayName }),
      });

      queryClient.invalidateQueries({
        queryKey: getTenantControllerGetMemberProjectsQueryKey(member.userId),
      });

      if (onMemberProjectsUpdated) {
        onMemberProjectsUpdated();
      }

      handleOpenChange(false);
    } catch (error: unknown) {
      if (!isAxiosError<ApiErrorResponseDto>(error)) {
        throw error;
      }

      toast.add({
        type: "error",
        description: getMessageError(error?.response?.data, t("failed")),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <div className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
            <DialogDescription>
              {t("description", { name: displayName })}
            </DialogDescription>
          </DialogHeader>

          {isLoading && (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          )}

          {!isLoading && isAssignedError && (
            <p className="text-sm text-muted-foreground">{t("error")}</p>
          )}

          {!isLoading && !isAssignedError && projects?.data.length === 0 && (
            <p className="text-sm text-muted-foreground">{t("empty")}</p>
          )}

          {!isLoading &&
            !isAssignedError &&
            projects &&
            projects.data.length > 0 && (
              <ul className="max-h-64 space-y-2 overflow-y-auto">
                {projects.data.map((project) => (
                  <li key={project.id}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={selected.includes(project.id)}
                        onChange={() => toggleProject(project.id)}
                        disabled={isSaving}
                      />
                      <span className="font-medium">{project.name}</span>
                      {project.archivedAt && (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {t("archived")}
                        </span>
                      )}
                      <span className="ml-auto font-mono text-xs text-muted-foreground">
                        {project.key}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}

          <DialogFooter>
            <Button
              type="button"
              disabled={isSaving}
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={isLoading || isAssignedError || isSaving}
              onClick={onSave}
            >
              {t("save")}
              {isSaving && <Spinner data-icon="inline-start" />}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
