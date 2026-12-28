import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PAGE_SIZE } from "@/lib/constants";
import { ListProjects } from "./list-projects";

const mocks = vi.hoisted(() => ({
  listParams: vi.fn(),
  listResponse: {
    data: [] as unknown[],
    meta: { total: 0, page: 1, limit: 9 },
  },
  archive: vi.fn(),
  unarchive: vi.fn(),
  refetch: vi.fn(),
  toastAdd: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/generated/api", () => ({
  useProjectControllerList: (params: unknown) => {
    mocks.listParams(params);
    return {
      data: mocks.listResponse,
      isPending: false,
      isError: false,
      refetch: mocks.refetch,
    };
  },
  useProjectControllerArchive: () => ({
    mutateAsync: mocks.archive,
    isPending: false,
  }),
  useProjectControllerUnarchive: () => ({
    mutateAsync: mocks.unarchive,
    isPending: false,
  }),
}));

vi.mock("@/stores/app", () => ({
  useAppStore: () => ({ currentUser: { role: "ADMIN" } }),
}));

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string) =>
    `${namespace}.${key}`,
  useFormatter: () => ({ dateTime: () => "date" }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/ui/toast", () => ({
  toast: { add: mocks.toastAdd },
}));

vi.mock("@/components/ui/menubar", () => ({
  Menubar: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  MenubarMenu: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  MenubarTrigger: ({
    children,
    ...props
  }: { children: ReactNode } & Record<string, unknown>) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
  MenubarContent: ({ children }: { children: ReactNode }) => (
    <div>{children}</div>
  ),
  MenubarItem: ({
    children,
    onClick,
  }: {
    children: ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock("@/features/projects/project-dialog", () => ({
  ProjectDialog: () => null,
}));

vi.mock("@/features/projects/delete-project-dialog", () => ({
  DeleteProjectDialog: () => null,
}));

const activeProject = {
  id: "project-1",
  tenantId: "tenant-1",
  name: "Tickr",
  key: "TKR",
  createdAt: "2026-01-01T00:00:00.000Z",
  issueCounter: 3,
  archivedAt: null,
};

const archivedProject = {
  ...activeProject,
  id: "project-2",
  name: "Old project",
  key: "OLD",
  archivedAt: "2026-12-01T00:00:00.000Z",
};

function respond(data: unknown[]) {
  mocks.listResponse = {
    data,
    meta: { total: data.length, page: 1, limit: PAGE_SIZE },
  };
}

describe("ListProjects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    respond([]);
    mocks.archive.mockResolvedValue(archivedProject);
    mocks.unarchive.mockResolvedValue(activeProject);
  });

  afterEach(() => {
    cleanup();
  });

  it("hides archived projects by default and requests them when toggled", async () => {
    const user = userEvent.setup();
    respond([activeProject]);
    render(<ListProjects />);

    expect(mocks.listParams).toHaveBeenLastCalledWith({
      page: 1,
      limit: PAGE_SIZE,
    });
    const toggle = screen.getByRole("button", {
      name: "projects.showArchived",
    });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");

    respond([activeProject, archivedProject]);
    await user.click(toggle);

    await waitFor(() => {
      expect(mocks.listParams).toHaveBeenLastCalledWith({
        page: 1,
        limit: PAGE_SIZE,
        includeArchived: true,
      });
    });
    expect(
      screen
        .getByRole("button", { name: "projects.hideArchived" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(screen.getByText("projects.archived")).toBeTruthy();
  });

  it("archives an active project from the actions menu", async () => {
    const user = userEvent.setup();
    respond([activeProject]);
    render(<ListProjects />);

    await user.click(
      screen.getByRole("button", { name: "projects.archive.action" }),
    );

    await waitFor(() => {
      expect(mocks.archive).toHaveBeenCalledWith({ id: "project-1" });
    });
    expect(mocks.toastAdd).toHaveBeenCalledWith({
      type: "success",
      description: "projects.archive.success",
    });
    expect(mocks.refetch).toHaveBeenCalled();
  });

  it("restores an archived project from the actions menu", async () => {
    const user = userEvent.setup();
    respond([archivedProject]);
    render(<ListProjects />);

    await user.click(
      screen.getByRole("button", { name: "projects.unarchive.action" }),
    );

    await waitFor(() => {
      expect(mocks.unarchive).toHaveBeenCalledWith({ id: "project-2" });
    });
    expect(mocks.toastAdd).toHaveBeenCalledWith({
      type: "success",
      description: "projects.unarchive.success",
    });
    expect(mocks.refetch).toHaveBeenCalled();
  });
});
