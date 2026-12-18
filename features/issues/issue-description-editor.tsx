"use client";

import Image from "@tiptap/extension-image";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Markdown } from "@tiptap/markdown";
import {
  EditorContent,
  useEditor,
  useEditorState,
  type Editor,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "cn";

// Límites para no superar el máximo de 2.000.000 caracteres del backend.
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_BYTES = 900 * 1024;
const MAX_DIMENSION = 1600;
const MAX_DATA_URL_LENGTH = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 64;

const IMAGE_TYPES = "image/png,image/jpeg,image/webp,image/gif";

// Marcas markdown que indican que el texto pegado debe renderizarse.
const MARKDOWN_PATTERN =
  /(^|\n)\s{0,3}(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```|~~~)|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|`[^`\n]+`|!?\[[^\]\n]*\]\([^)\s]+\)|(^|\n)\s*([-*_]\s*){3,}(\n|$)/;

function getImageFiles(files: FileList | null | undefined) {
  return Array.from(files ?? []).filter((file) =>
    file.type.startsWith("image/"),
  );
}

/** Reduce la imagen y la devuelve como data URL para guardarla en la base de datos. */
async function imageToDataUrl(file: File) {
  const bitmap = await createImageBitmap(file);

  try {
    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("no-canvas");

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.8);
  } finally {
    bitmap.close();
  }
}

interface Props {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function IssueDescriptionEditor({
  value,
  onChange,
  disabled = false,
  className,
}: Props) {
  const t = useTranslations("issues.dialog.editor");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  const insertFileRef = useRef<(file: File) => void>(() => {});
  const editorRef = useRef<Editor | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    content: value,
    contentType: "markdown",
    extensions: [
      StarterKit,
      TaskList,
      TaskItem,
      Image.configure({ allowBase64: true }),
      Markdown,
      TaskItem.configure({
        nested: true,
      }),
    ],
    editorProps: {
      attributes: {
        class:
          "min-h-40 w-full px-3 py-2 text-sm outline-none [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_h2]:mt-2 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:mt-2 [&_h3]:font-semibold [&_img]:my-2 [&_img]:max-w-full [&_img]:rounded-md [&_li[data-checked]]:flex [&_li[data-checked]]:items-start [&_li[data-checked]]:gap-2 [&_li[data-checked]>div]:flex-1 [&_li[data-checked]>label]:mt-1 [&_li[data-checked]>label]:flex [&_li[data-checked]>label]:h-5 [&_li[data-checked]>label]:items-center [&_li[data-checked]_input]:size-3.5 [&_li[data-checked]_input]:cursor-pointer [&_li[data-checked]_input]:accent-primary [&_li[data-checked=true]>div]:text-muted-foreground [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_pre]:rounded [&_pre]:bg-muted [&_pre]:p-2 [&_ul[data-type=taskList]]:my-1 [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5",
        "aria-multiline": "true",
      },
      handlePaste: (_view, event) => {
        const files = getImageFiles(event.clipboardData?.files);
        if (files.length > 0) {
          event.preventDefault();
          for (const file of files) insertFileRef.current(file);
          return true;
        }

        const clipboard = event.clipboardData;
        if (!clipboard) return false;

        const editor = editorRef.current;
        if (!editor) return false;

        // Si el texto copiado es markdown, se renderiza aunque el portapapeles
        // traiga HTML (por ejemplo, al copiar desde un chat o un visor).
        const text = clipboard.getData("text/plain");
        if (text && MARKDOWN_PATTERN.test(text)) {
          event.preventDefault();
          editor.commands.insertContent(text, { contentType: "markdown" });
          return true;
        }

        // En los demás casos TipTap pega el HTML si existe, o el texto plano.
        return false;
      },
      handleDrop: (_view, event) => {
        const files = getImageFiles(event.dataTransfer?.files);
        if (files.length === 0) return false;

        event.preventDefault();
        for (const file of files) insertFileRef.current(file);
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      onChangeRef.current(editor.getMarkdown());
    },
  });

  const insertFile = useCallback(
    async (file: File) => {
      if (file.size > MAX_FILE_BYTES) {
        toast.add({ type: "error", description: t("imageTooLarge") });
        return;
      }

      try {
        const src = await imageToDataUrl(file);

        if (src.length > MAX_DATA_URL_LENGTH) {
          toast.add({
            type: "error",
            description: t("imageTooLargeAfterResize"),
          });
          return;
        }

        editor?.chain().focus().setImage({ src, alt: file.name }).run();
      } catch {
        toast.add({ type: "error", description: t("imageInvalid") });
      }
    },
    [editor, t],
  );

  useEffect(() => {
    insertFileRef.current = insertFile;
  }, [insertFile]);

  useEffect(() => {
    editorRef.current = editor ?? null;
  }, [editor]);

  // Sincroniza el contenido cuando el formulario se llena o se limpia.
  useEffect(() => {
    if (!editor) return;
    if (value === editor.getMarkdown()) return;

    editor.commands.setContent(value, { contentType: "markdown" });
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;

    const dom = editor.view.dom;
    dom.setAttribute("aria-label", t("label"));
    dom.setAttribute("role", "textbox");
  }, [editor, t]);

  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      strike: editor?.isActive("strike") ?? false,
      code: editor?.isActive("code") ?? false,
      heading: editor?.isActive("heading", { level: 2 }) ?? false,
      bulletList: editor?.isActive("bulletList") ?? false,
      orderedList: editor?.isActive("orderedList") ?? false,
      quote: editor?.isActive("blockquote") ?? false,
      link: editor?.isActive("link") ?? false,
      canUndo: editor?.can().undo() ?? false,
      canRedo: editor?.can().redo() ?? false,
    }),
  });

  const isDisabled = disabled || !editor;

  function handleLink() {
    if (!editor) return;

    const previous = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt(t("linkPrompt"), previous ?? "https://");

    if (href === null) return;

    const chain = editor.chain().focus().extendMarkRange("link");

    if (href.trim()) {
      chain.setLink({ href: href.trim() }).run();
    } else {
      chain.unsetLink().run();
    }
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "opacity-50",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border p-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("bold")}
          aria-pressed={state?.bold ?? false}
          className={cn(state?.bold && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("italic")}
          aria-pressed={state?.italic ?? false}
          className={cn(state?.italic && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("strike")}
          aria-pressed={state?.strike ?? false}
          className={cn(state?.strike && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("code")}
          aria-pressed={state?.code ?? false}
          className={cn(state?.code && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() => editor?.chain().focus().toggleCode().run()}
        >
          <Code aria-hidden />
        </Button>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden />

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("heading")}
          aria-pressed={state?.heading ?? false}
          className={cn(state?.heading && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          <Heading2 aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("bulletList")}
          aria-pressed={state?.bulletList ?? false}
          className={cn(state?.bulletList && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("orderedList")}
          aria-pressed={state?.orderedList ?? false}
          className={cn(state?.orderedList && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("quote")}
          aria-pressed={state?.quote ?? false}
          className={cn(state?.quote && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote aria-hidden />
        </Button>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden />

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("link")}
          aria-pressed={state?.link ?? false}
          className={cn(state?.link && "bg-muted text-foreground")}
          disabled={isDisabled}
          onClick={handleLink}
        >
          <Link2 aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("image")}
          disabled={isDisabled}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus aria-hidden />
        </Button>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden />

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("undo")}
          disabled={isDisabled || !state?.canUndo}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("redo")}
          disabled={isDisabled || !state?.canRedo}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 aria-hidden />
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept={IMAGE_TYPES}
          multiple
          hidden
          onChange={(event) => {
            const files = getImageFiles(event.target.files);
            for (const file of files) void insertFile(file);
            event.target.value = "";
          }}
        />
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
