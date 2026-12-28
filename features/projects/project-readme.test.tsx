import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { AxiosError } from "axios";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProjectReadme } from "./project-readme";

const mocks = vi.hoisted(() => ({
  updateReadme: vi.fn(),
  removeReadme: vi.fn(),
  toastAdd: vi.fn(),
}));

vi.mock("@/generated/api", () => ({
  getProjectControllerFindOneQueryKey: (id: string) => [
    `/api/projects/${id}`,
  ],
  useProjectControllerUpdateReadme: () => ({
    mutateAsync: mocks.updateReadme,
    isPending: false,
  }),
  useProjectControllerRemoveReadme: () => ({
    mutateAsync: mocks.removeReadme,
    isPending: false,
  }),
}));

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string) =>
    `${namespace}.${key}`,
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: mocks.toastAdd },
}));

// The markdown viewer uses TipTap; render the source content instead.
vi.mock("@tiptap/react", () => ({
  useEditor: ({ content }: { content: string }) => ({
    getMarkdown: () => content,
    commands: { setContent: vi.fn() },
  }),
  EditorContent: ({ editor }: { editor: { getMarkdown: () => string } }) => (
    <div data-testid="markdown">{editor.getMarkdown()}</div>
  ),
}));

// The markdown editor is replaced by a plain textarea for the form tests.
vi.mock("@/features/issues/issue-description-editor", () => ({
  IssueDescriptionEditor: ({
    value,
    onChange,
  }: {
    value: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-label="markdown-editor"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

function renderProjectReadme(readme?: string | null) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ProjectReadme projectId="project-1" readme={readme} />
    </QueryClientProvider>,
  );
}

describe("ProjectReadme", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateReadme.mockResolvedValue({ readme: "## Note" });
    mocks.removeReadme.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
  });

  it("shows the empty state and saves a new note", async () => {
    const user = userEvent.setup();
    renderProjectReadme(null);

    expect(screen.getByText("projects.readme.empty")).toBeTruthy();

    await user.click(
      screen.getByRole("button", { name: "projects.readme.add" }),
    );
    const editor = await screen.findByLabelText("markdown-editor");
    await user.type(editor, "## New note");
    await user.click(
      screen.getByRole("button", { name: "projects.readme.dialog.save" }),
    );

    await waitFor(() => {
      expect(mocks.updateReadme).toHaveBeenCalledWith({
        id: "project-1",
        data: { readme: "## New note" },
      });
    });
    expect(mocks.toastAdd).toHaveBeenCalledWith({
      type: "success",
      description: "projects.readme.dialog.created",
    });
  });

  it("renders the note above the issues with the readme header", () => {
    renderProjectReadme("# Hello\n\nSome text");

    expect(screen.getByText("projects.readme.label")).toBeTruthy();
    expect(screen.getByTestId("markdown").textContent).toBe(
      "# Hello\n\nSome text",
    );
    expect(
      screen.getByRole("button", { name: "projects.readme.edit" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "projects.readme.remove" }),
    ).toBeTruthy();
  });

  it("edits an existing note", async () => {
    const user = userEvent.setup();
    renderProjectReadme("Old note");

    await user.click(
      screen.getByRole("button", { name: "projects.readme.edit" }),
    );
    const editor = await screen.findByLabelText("markdown-editor");
    expect((editor as HTMLTextAreaElement).value).toBe("Old note");

    await user.clear(editor);
    await user.type(editor, "New note");
    await user.click(
      screen.getByRole("button", { name: "projects.readme.dialog.save" }),
    );

    await waitFor(() => {
      expect(mocks.updateReadme).toHaveBeenCalledWith({
        id: "project-1",
        data: { readme: "New note" },
      });
    });
    expect(mocks.toastAdd).toHaveBeenCalledWith({
      type: "success",
      description: "projects.readme.dialog.updated",
    });
  });

  it("deletes the note after confirmation", async () => {
    const user = userEvent.setup();
    renderProjectReadme("Old note");

    await user.click(
      screen.getByRole("button", { name: "projects.readme.remove" }),
    );
    await user.click(
      await screen.findByRole("button", {
        name: "projects.readme.delete.confirm",
      }),
    );

    await waitFor(() => {
      expect(mocks.removeReadme).toHaveBeenCalledWith({ id: "project-1" });
    });
    expect(mocks.toastAdd).toHaveBeenCalledWith({
      type: "success",
      description: "projects.readme.delete.success",
    });
  });

  it("shows the API error message when saving fails", async () => {
    const user = userEvent.setup();
    mocks.updateReadme.mockRejectedValue(
      new AxiosError("Bad request", "400", undefined, undefined, {
        data: { message: "The note must be text" },
      } as never),
    );

    renderProjectReadme(null);
    await user.click(
      screen.getByRole("button", { name: "projects.readme.add" }),
    );
    await user.type(await screen.findByLabelText("markdown-editor"), "Hi");
    await user.click(
      screen.getByRole("button", { name: "projects.readme.dialog.save" }),
    );

    await waitFor(() => {
      expect(mocks.toastAdd).toHaveBeenCalledWith({
        type: "error",
        description: "The note must be text",
        priority: "high",
      });
    });
  });
});
