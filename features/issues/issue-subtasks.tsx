"use client";

import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { cn } from "cn";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  getSubtaskControllerListQueryKey,
  useSubtaskControllerCreate,
  useSubtaskControllerList,
  useSubtaskControllerRemove,
  useSubtaskControllerUpdate,
} from "@/generated/api";
import { ApiErrorResponseDto } from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

interface Props {
  issueId: string;
}

export function IssueSubtasks({ issueId }: Props) {
  const t = useTranslations("issues.subtasks");
  const queryClient = useQueryClient();
  const [newContent, setNewContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");

  const {
    data: subtasks,
    isPending,
    isError,
  } = useSubtaskControllerList(issueId);
  const { mutateAsync: createSubtask, isPending: isCreating } =
    useSubtaskControllerCreate();
  const { mutateAsync: updateSubtask, isPending: isUpdating } =
    useSubtaskControllerUpdate();
  const { mutateAsync: removeSubtask, isPending: isRemoving } =
    useSubtaskControllerRemove();
  const isBusy = isCreating || isUpdating || isRemoving;

  function invalidate() {
    return queryClient.invalidateQueries({
      queryKey: getSubtaskControllerListQueryKey(issueId),
    });
  }

  function showError(error: unknown, fallback: string) {
    if (!isAxiosError<ApiErrorResponseDto>(error)) {
      throw error;
    }

    toast.add({
      type: "error",
      description: getMessageError(error.response?.data, fallback),
      priority: "high",
    });
  }

  async function handleCreate() {
    const content = newContent.trim();
    if (!content) return;

    try {
      await createSubtask({ issueId, data: { content } });
      setNewContent("");
      toast.add({ type: "success", description: t("created") });
      await invalidate();
    } catch (error: unknown) {
      showError(error, t("failed"));
    }
  }

  async function handleToggle(id: string, completed: boolean) {
    try {
      await updateSubtask({ id, data: { completed } });
      await invalidate();
    } catch (error: unknown) {
      showError(error, t("failed"));
    }
  }

  function startEditing(id: string, content: string) {
    setEditingId(id);
    setEditingContent(content);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditingContent("");
  }

  async function handleUpdate(id: string) {
    const content = editingContent.trim();
    if (!content) return;

    try {
      await updateSubtask({ id, data: { content } });
      toast.add({ type: "success", description: t("updated") });
      cancelEditing();
      await invalidate();
    } catch (error: unknown) {
      showError(error, t("failed"));
    }
  }

  async function handleRemove(id: string) {
    try {
      await removeSubtask({ id });
      toast.add({ type: "success", description: t("removed") });
      if (editingId === id) cancelEditing();
      await invalidate();
    } catch (error: unknown) {
      showError(error, t("removeFailed"));
    }
  }

  return (
    <section className="space-y-2" aria-labelledby="issue-subtasks-label">
      <p id="issue-subtasks-label" className="text-sm text-muted-foreground">
        {t("title")}
      </p>

      {isPending && (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      )}

      {isError && (
        <p className="text-sm text-muted-foreground">{t("error")}</p>
      )}

      {!isPending && !isError && (subtasks?.length ?? 0) === 0 && (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      )}

      {!isPending && !isError && (
        <ul className="space-y-1">
          {(subtasks ?? []).map((subtask) => {
            const isEditing = editingId === subtask.id;

            return (
              <li key={subtask.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={subtask.completed}
                  disabled={isBusy || isEditing}
                  aria-label={t("toggle", { content: subtask.content })}
                  className="size-4 shrink-0 cursor-pointer accent-primary"
                  onChange={(event) =>
                    void handleToggle(subtask.id, event.target.checked)
                  }
                />

                {isEditing ? (
                  <>
                    <Input
                      autoFocus
                      value={editingContent}
                      aria-label={t("editLabel")}
                      disabled={isUpdating}
                      onChange={(event) =>
                        setEditingContent(event.target.value)
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void handleUpdate(subtask.id);
                        } else if (event.key === "Escape") {
                          cancelEditing();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("save")}
                      disabled={isUpdating || editingContent.trim().length === 0}
                      onClick={() => void handleUpdate(subtask.id)}
                    >
                      <Check aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("cancel")}
                      disabled={isUpdating}
                      onClick={cancelEditing}
                    >
                      <X aria-hidden />
                    </Button>
                  </>
                ) : (
                  <>
                    <span
                      className={cn(
                        "flex-1 text-sm wrap-break-word",
                        subtask.completed &&
                          "text-muted-foreground line-through",
                      )}
                    >
                      {subtask.content}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("edit", { content: subtask.content })}
                        disabled={isBusy}
                        onClick={() =>
                          startEditing(subtask.id, subtask.content)
                        }
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={t("remove", {
                          content: subtask.content,
                        })}
                        disabled={isBusy}
                        onClick={() => void handleRemove(subtask.id)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </span>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-center gap-2">
        <Input
          value={newContent}
          placeholder={t("placeholder")}
          aria-label={t("placeholder")}
          autoComplete="off"
          disabled={isBusy}
          onChange={(event) => setNewContent(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void handleCreate();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={isBusy || newContent.trim().length === 0}
          onClick={() => void handleCreate()}
        >
          {t("add")}
          {isCreating && <Spinner data-icon="inline-start" />}
        </Button>
      </div>
    </section>
  );
}
