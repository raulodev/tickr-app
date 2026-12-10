"use client";

import { useTranslations } from "next-intl";

import { IssueLabel } from "@/generated/api/model";

/** Catálogo cerrado de etiquetas, en el orden en que se muestran. */
export const ISSUE_LABELS = [
  IssueLabel.BUG,
  IssueLabel.FEATURE,
  IssueLabel.DOCUMENTATION,
  IssueLabel.ENHANCEMENT,
  IssueLabel.QUESTION,
  IssueLabel.DESIGN,
  IssueLabel.PERFORMANCE,
  IssueLabel.SECURITY,
  IssueLabel.CHORE,
] as const;

export const LABEL_STYLES: Record<IssueLabel, string> = {
  [IssueLabel.BUG]: "bg-red-500/15 text-red-600 dark:text-red-400",
  [IssueLabel.FEATURE]: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  [IssueLabel.DOCUMENTATION]:
    "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  [IssueLabel.ENHANCEMENT]:
    "bg-teal-500/15 text-teal-600 dark:text-teal-400",
  [IssueLabel.QUESTION]: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  [IssueLabel.DESIGN]: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
  [IssueLabel.PERFORMANCE]:
    "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  [IssueLabel.SECURITY]: "bg-rose-500/15 text-rose-700 dark:text-rose-400",
  [IssueLabel.CHORE]: "bg-muted text-muted-foreground",
};

export function IssueLabelBadge({ label }: { label: IssueLabel }) {
  const t = useTranslations("issues");

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${LABEL_STYLES[label]}`}
    >
      {t(`labels.${label}`)}
    </span>
  );
}
