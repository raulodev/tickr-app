"use client";

import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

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
import { IssueDescriptionEditor } from "@/features/issues/issue-description-editor";
import {
  getProjectControllerFindOneQueryKey,
  useProjectControllerRemoveReadme,
  useProjectControllerUpdateReadme,
} from "@/generated/api";
import { ApiErrorResponseDto } from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

// Replica el aspecto de un README de GitHub dentro del panel del proyecto.
const README_CLASSES =
  "text-sm leading-relaxed outline-none [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] [&_h1]:mb-3 [&_h1]:border-b [&_h1]:border-border [&_h1]:pb-2 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:border-b [&_h2]:border-border [&_h2]:pb-1 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_hr]:my-4 [&_hr]:border-border [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-md [&_li[data-checked]]:flex [&_li[data-checked]]:items-start [&_li[data-checked]]:gap-2 [&_li[data-checked]>div]:flex-1 [&_li[data-checked]>label]:mt-1 [&_li[data-checked]>label]:flex [&_li[data-checked]>label]:h-5 [&_li[data-checked]>label]:items-center [&_li[data-checked]_input]:size-3.5 [&_li[data-checked]_input]:cursor-pointer [&_li[data-checked]_input]:accent-primary [&_li[data-checked=true]>div]:text-muted-foreground [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_ul[data-type=taskList]]:my-2 [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-1 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6";

function ReadmeMarkdown({ content }: { content: string }) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: false,
    content,
    contentType: "markdown",
    extensions: [
      StarterKit,
      TaskList,
      TaskItem,
      Image.configure({ allowBase64: true }),
      Markdown,
    ],
    editorProps: {
      attributes: { class: README_CLASSES },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (content === editor.getMarkdown()) return;

    editor.commands.setContent(content, { contentType: "markdown" });
  }, [editor, content]);

  return <EditorContent editor={editor} />;
}

interface ReadmeDialogProps {
  projectId: string;
  readme: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ProjectReadmeDialog({
  projectId,
  readme,
  open,
  onOpenChange,
}: ReadmeDialogProps) {
  const t = useTranslations("projects.readme.dialog");
  const queryClient = useQueryClient();
  const [content, setContent] = useState(readme ?? "");
  const [prevOpen, setPrevOpen] = useState(open);
  const { mutateAsync, isPending } = useProjectControllerUpdateReadme();
  const hasReadme = Boolean(readme?.trim());

  // Al abrir el diálogo se carga la nota actual sin un efecto.
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setContent(readme ?? "");
    }
  }

  async function onSubmit() {
    try {
      await mutateAsync({ id: projectId, data: { readme: content } });
      await queryClient.invalidateQueries({
        queryKey: getProjectControllerFindOneQueryKey(projectId),
      });

      toast.add({
        type: "success",
        description: hasReadme ? t("updated") : t("created"),
      });

      onOpenChange(false);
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{hasReadme ? t("editTitle") : t("createTitle")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <IssueDescriptionEditor
          value={content}
          onChange={setContent}
          disabled={isPending}
          className="max-h-96 overflow-y-auto"
        />

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={isPending || content.trim().length === 0}
            onClick={onSubmit}
          >
            {t("save")}
            {isPending && <Spinner data-icon="inline-end" />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface Props {
  projectId: string;
  readme?: string | null;
}

export function ProjectReadme({ projectId, readme }: Props) {
  const t = useTranslations("projects.readme");
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { mutateAsync: removeReadme, isPending: isRemoving } =
    useProjectControllerRemoveReadme();
  const hasReadme = Boolean(readme?.trim());

  async function onDelete() {
    try {
      await removeReadme({ id: projectId });
      await queryClient.invalidateQueries({
        queryKey: getProjectControllerFindOneQueryKey(projectId),
      });

      toast.add({ type: "success", description: t("delete.success") });
      setDeleteOpen(false);
    } catch (error: unknown) {
      if (!isAxiosError<ApiErrorResponseDto>(error)) {
        throw error;
      }

      toast.add({
        type: "error",
        description: getMessageError(error?.response?.data, t("delete.failed")),
        priority: "high",
      });
    }
  }

  if (!hasReadme) {
    return (
      <>
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed bg-muted/20 px-4 py-4">
          <div className="flex items-start gap-3">
            <BookOpen
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <div>
              <p className="text-sm font-medium">{t("empty")}</p>
              <p className="text-xs text-muted-foreground">{t("emptyHint")}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
          >
            <Plus aria-hidden />
            {t("add")}
          </Button>
        </section>

        <ProjectReadmeDialog
          projectId={projectId}
          readme={null}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      </>
    );
  }

  return (
    <>
      <section className="overflow-hidden rounded-xl border bg-card">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <BookOpen className="size-4" aria-hidden />
            {t("label")}
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => setEditOpen(true)}
            >
              <Pencil aria-hidden />
              {t("edit")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 aria-hidden />
              {t("remove")}
            </Button>
          </div>
        </header>

        <div className="px-4 py-4 sm:px-6">
          <ReadmeMarkdown content={readme ?? ""} />
        </div>
      </section>

      <ProjectReadmeDialog
        projectId={projectId}
        readme={readme ?? null}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("delete.title")}</DialogTitle>
            <DialogDescription>{t("delete.description")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              disabled={isRemoving}
              onClick={() => setDeleteOpen(false)}
            >
              {t("delete.cancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isRemoving}
              onClick={onDelete}
            >
              {t("delete.confirm")}
              {isRemoving && <Spinner data-icon="inline-end" />}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
