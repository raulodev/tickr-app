"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";

import { AgileBoard } from "@/features/board/agile-board";
import { useProjectControllerFindOne } from "@/generated/api";

export default function ProjectBoard() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations("board");
  const { data: project } = useProjectControllerFindOne(id);

  return (
    <div className="space-y-4">
      <Link
        href={`/dashboard/projects/${id}/issues`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t("backIssues")}
      </Link>

      <h1 className="font-heading text-lg font-medium">
        {project ? t("projectTitle", { name: project.name }) : t("title")}
      </h1>

      <Suspense fallback={<p className="text-muted-foreground">{t("loading")}</p>}>
        <AgileBoard projectId={id} />
      </Suspense>
    </div>
  );
}
