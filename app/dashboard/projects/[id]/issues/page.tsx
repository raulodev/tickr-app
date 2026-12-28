"use client";

import { ArrowLeft, LayoutDashboard, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useState } from "react";

import { Button } from "@/components/ui/button";
import { IssueDialog } from "@/features/issues/issue-dialog";
import { ListIssues } from "@/features/issues/list-issues";
import { ProjectReadme } from "@/features/projects/project-readme";
import { useProjectControllerFindOne } from "@/generated/api";

export default function ProjectIssues() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations("issues");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: project } = useProjectControllerFindOne(id);


  return (
    <div className="space-y-4">
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t("back")}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-heading text-lg font-medium">
          {project ? t("projectTitle", { name: project.name }) : t("title")}
        </h1>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            render={<Link href={`/dashboard/projects/${id}/board`} />}
          >
            <LayoutDashboard aria-hidden />
            {t("board")}
          </Button>
          <Button type="button" onClick={() => setIsDialogOpen(true)}>
            <Plus aria-hidden />
            {t("add")}
          </Button>
        </div>
      </div>

      {project && <ProjectReadme projectId={id} readme={project.readme} />}

      <Suspense
        fallback={<p className="text-muted-foreground">{t("loading")}</p>}
      >
        <ListIssues projectId={id} />
      </Suspense>

      <IssueDialog
        projectId={id}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </div>
  );
}
