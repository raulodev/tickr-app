"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DialogRootChangeEventDetails } from "@base-ui/react/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { IssueDescriptionEditor } from "@/features/issues/issue-description-editor";
import { IssueSubtasks } from "@/features/issues/issue-subtasks";
import {
  ISSUE_LABELS,
  IssueLabelBadge,
} from "@/features/issues/issue-label-badge";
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
  getIssueControllerListQueryKey,
  getProjectControllerListQueryKey,
  getIssueControllerHistoryQueryKey,
  getIssueControllerFindOneQueryKey,
  getBoardControllerGetBoardQueryKey,
  useIssueControllerCreate,
  useIssueControllerFindOne,
  useIssueControllerUpdate,
  useTenantControllerListMembers,
} from "@/generated/api";
import {
  ApiErrorResponseDto,
  IssueLabel,
  IssuePriority,
  IssueResponseDto,
  IssueStatus,
  UpdateIssueDto,
} from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";
import { useAppStore } from "@/stores/app";

const schema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim(),
  status: z.enum([
    IssueStatus.OPEN,
    IssueStatus.IN_PROGRESS,
    IssueStatus.TO_VERIFY,
    IssueStatus.DONE,
  ]),
  priority: z.enum([
    IssuePriority.LOW,
    IssuePriority.MEDIUM,
    IssuePriority.HIGH,
    IssuePriority.URGENT,
  ]),
  labels: z.array(
    z.enum([
      IssueLabel.BUG,
      IssueLabel.FEATURE,
      IssueLabel.DOCUMENTATION,
      IssueLabel.ENHANCEMENT,
      IssueLabel.QUESTION,
      IssueLabel.DESIGN,
      IssueLabel.PERFORMANCE,
      IssueLabel.SECURITY,
      IssueLabel.CHORE,
    ]),
  ),
  assigneeId: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (
    open: boolean,
    eventDetails?: DialogRootChangeEventDetails,
  ) => void;
  projectId: string;
  /** Si se recibe un issue, el diálogo lo actualiza en lugar de crear uno. */
  issue?: Pick<IssueResponseDto, "id" | "key">;
}

export function IssueDialog({ open, onOpenChange, projectId, issue }: Props) {
  const t = useTranslations("issues");
  const queryClient = useQueryClient();
  const { currentUser } = useAppStore();
  const { data: members } = useTenantControllerListMembers();
  const { mutateAsync: createIssue, isPending: isCreating } =
    useIssueControllerCreate();
  const { mutateAsync: updateIssue, isPending: isUpdating } =
    useIssueControllerUpdate();
  const isEditing = Boolean(issue?.id);
  const isPending = isEditing ? isUpdating : isCreating;
  // La lista no trae la descripción: se carga el issue completo al editar.
  const { data: detail, isPending: isLoadingDetail } =
    useIssueControllerFindOne(issue?.id ?? "", {
      query: { enabled: open && isEditing },
    });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      status: IssueStatus.OPEN,
      priority: IssuePriority.MEDIUM,
      labels: [],
      assigneeId: "",
    },
  });

  const defaultAssigneeId = currentUser?.id ?? "";

  // Al abrir, el formulario se llena con el issue a editar o queda vacío para
  // crear uno nuevo. Al crear el issue se asigna al usuario actual, ya que el
  // backend exige un responsable.
  useEffect(() => {
    if (!open) return;
    if (isEditing && !detail) return;

    reset(
      detail
        ? {
            title: detail.title,
            description: detail.description ?? "",
            status: detail.status,
            priority: detail.priority,
            labels: detail.labels,
            assigneeId: detail.assigneeId ?? defaultAssigneeId,
          }
        : {
            title: "",
            description: "",
            status: IssueStatus.OPEN,
            priority: IssuePriority.MEDIUM,
            labels: [],
            assigneeId: defaultAssigneeId,
          },
    );
  }, [open, detail, isEditing, defaultAssigneeId, reset]);

  const statusItems = [
    { value: IssueStatus.OPEN, label: t("status.OPEN") },
    { value: IssueStatus.IN_PROGRESS, label: t("status.IN_PROGRESS") },
    { value: IssueStatus.TO_VERIFY, label: t("status.TO_VERIFY") },
    { value: IssueStatus.DONE, label: t("status.DONE") },
  ];

  const priorityItems = [
    { value: IssuePriority.LOW, label: t("priority.LOW") },
    { value: IssuePriority.MEDIUM, label: t("priority.MEDIUM") },
    { value: IssuePriority.HIGH, label: t("priority.HIGH") },
    { value: IssuePriority.URGENT, label: t("priority.URGENT") },
  ];

  const assigneeItems = (members ?? []).map((member) => ({
    value: member.userId,
    label: member.email,
  }));

  function handleOpenChange(
    nextOpen: boolean,
    eventDetails?: DialogRootChangeEventDetails,
  ) {
    if (!nextOpen) {
      reset({
        title: "",
        description: "",
        status: IssueStatus.OPEN,
        priority: IssuePriority.MEDIUM,
        labels: [],
        assigneeId: defaultAssigneeId,
      });
    }

    onOpenChange(nextOpen, eventDetails);
  }

  async function onSubmit(values: FormValues) {
    try {
      if (issue?.id) {
        // El spec describe `description` y `assigneeId` como objetos porque son
        // nullable; el backend espera el string (o null) directamente.
        const data = {
          title: values.title,
          description: values.description,
          status: values.status,
          priority: values.priority,
          labels: values.labels,
          assigneeId: values.assigneeId,
        } as unknown as UpdateIssueDto;

        const updated = await updateIssue({ id: issue.id, data });

        toast.add({
          type: "success",
          description: t("dialog.edit.success", { key: updated.key }),
        });

        queryClient.invalidateQueries({
          queryKey: getIssueControllerFindOneQueryKey(issue.id),
        });

        queryClient.invalidateQueries({
          queryKey: getIssueControllerListQueryKey(),
        });

        queryClient.invalidateQueries({
          queryKey: getIssueControllerHistoryQueryKey(issue.id),
        });

        queryClient.invalidateQueries({
          queryKey: getBoardControllerGetBoardQueryKey(projectId),
        });

        handleOpenChange(false);
        return;
      }

      const created = await createIssue({
        data: {
          projectId,
          title: values.title,
          description: values.description,
          priority: values.priority,
          labels: values.labels,
          assigneeId: values.assigneeId,
        },
      });

      toast.add({
        type: "success",
        description: t("dialog.success", { key: created.key }),
      });

      queryClient.invalidateQueries({
        queryKey: getIssueControllerListQueryKey(),
      });
      queryClient.invalidateQueries({
        queryKey: getProjectControllerListQueryKey(),
      });

      queryClient.invalidateQueries({
        queryKey: getBoardControllerGetBoardQueryKey(projectId),
      });

      handleOpenChange(false);
    } catch (error: unknown) {
      if (!isAxiosError<ApiErrorResponseDto>(error)) {
        throw error;
      }

      toast.add({
        type: "error",
        description: getMessageError(
          error?.response?.data,
          t(isEditing ? "dialog.edit.failed" : "dialog.failed"),
        ),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {t(isEditing ? "dialog.edit.title" : "dialog.title")}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? t("dialog.edit.description", { key: issue?.key ?? "" })
                : t("dialog.description")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Input
              id="issue-title"
              autoComplete="off"
              placeholder={t("dialog.titlePlaceholder")}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "issue-title-error" : undefined}
              disabled={isPending}
              {...register("title")}
            />
            {errors.title && (
              <p
                id="issue-title-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {t("dialog.validation.title")}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <IssueDescriptionEditor
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isPending || (isEditing && isLoadingDetail)}
                />
              )}
            />
          </div>

          {isEditing && issue?.id && (
            <IssueSubtasks key={issue.id} issueId={issue.id} />
          )}

          {isEditing && (
            <div className="space-y-2">
              <p
                id="issue-status-label"
                className="text-sm text-muted-foreground"
              >
                {t("dialog.status")}
              </p>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select
                    items={statusItems}
                    value={field.value}
                    onValueChange={(value) => {
                      if (value) {
                        field.onChange(value);
                      }
                    }}
                    disabled={isPending}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-labelledby="issue-status-label"
                    >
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
                )}
              />
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="space-y-2">
              <p
                id="issue-priority-label"
                className="text-sm text-muted-foreground"
              >
                {t("dialog.priority")}
              </p>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select
                    items={priorityItems}
                    value={field.value}
                    onValueChange={(value) => {
                      if (value) {
                        field.onChange(value);
                      }
                    }}
                    disabled={isPending}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-labelledby="issue-priority-label"
                    >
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
                )}
              />
            </div>

            <div className="space-y-2">
              <p
                id="issue-assignee-label"
                className="text-sm text-muted-foreground"
              >
                {t("dialog.assignee")}
              </p>
              <Controller
                control={control}
                name="assigneeId"
                render={({ field }) => (
                  <Select
                    items={assigneeItems}
                    value={field.value}
                    onValueChange={(value) => {
                      if (value) {
                        field.onChange(value);
                      }
                    }}
                    disabled={isPending}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-labelledby="issue-assignee-label"
                      aria-invalid={Boolean(errors.assigneeId)}
                    >
                      <SelectValue
                        placeholder={t("dialog.assigneePlaceholder")}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {assigneeItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.assigneeId && (
                <p role="alert" className="text-sm text-destructive">
                  {t("dialog.validation.assignee")}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p
              id="issue-labels-label"
              className="text-sm text-muted-foreground"
            >
              {t("dialog.labels")}
            </p>
            <Controller
              control={control}
              name="labels"
              render={({ field }) => (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        className="h-auto min-h-9 w-full justify-between font-normal"
                        aria-labelledby="issue-labels-label"
                        disabled={isPending || (isEditing && isLoadingDetail)}
                      />
                    }
                  >
                    {field.value.length > 0 ? (
                      <span className="flex flex-wrap gap-1">
                        {field.value.map((label) => (
                          <IssueLabelBadge key={label} label={label} />
                        ))}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {t("dialog.labelsPlaceholder")}
                      </span>
                    )}
                    <ChevronDown className="size-4 opacity-50" aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-(--anchor-width)">
                    {ISSUE_LABELS.map((label) => (
                      <DropdownMenuCheckboxItem
                        key={label}
                        checked={field.value.includes(label)}
                        onCheckedChange={(checked) => {
                          field.onChange(
                            checked
                              ? [...field.value, label]
                              : field.value.filter((value) => value !== label),
                          );
                        }}
                      >
                        <IssueLabelBadge label={label} />
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              {t("dialog.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting || isPending || (isEditing && isLoadingDetail)
              }
            >
              {t(isEditing ? "dialog.edit.submit" : "dialog.submit")}
              {isPending && <Spinner data-icon="inline-start" />}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
