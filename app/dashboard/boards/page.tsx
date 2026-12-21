"use client";

import { useTranslations } from "next-intl";

import { ListBoards } from "@/features/board/list-boards";

export default function Boards() {
  const t = useTranslations("boards");

  return (
    <div className="space-y-4">
      <h1 className="font-heading text-lg font-medium">{t("title")}</h1>
      <ListBoards />
    </div>
  );
}
