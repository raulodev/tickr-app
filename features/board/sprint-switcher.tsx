"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BoardSprintDto } from "@/generated/api/model";

interface Props {
  sprints: BoardSprintDto[];
  selectedId: string | null;
  onSelect: (sprintId: string) => void;
}

/** Navega entre todos los sprints del tablero, sin importar las fechas. */
export function SprintSwitcher({ sprints, selectedId, onSelect }: Props) {
  const t = useTranslations("board");
  const index = sprints.findIndex((sprint) => sprint.id === selectedId);
  const previous = index > 0 ? sprints[index - 1] : null;
  const next =
    index >= 0 && index < sprints.length - 1 ? sprints[index + 1] : null;

  const items = sprints.map((sprint) => ({
    value: sprint.id,
    label: t("sprint.option", {
      number: sprint.number,
      state: t(`sprint.state.${sprint.state}`),
    }),
  }));

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={t("sprint.previous")}
        disabled={!previous}
        onClick={() => {
          if (previous) onSelect(previous.id);
        }}
      >
        <ChevronLeft aria-hidden />
      </Button>

      <Select
        items={items}
        value={selectedId ?? undefined}
        onValueChange={(value) => {
          if (value) onSelect(value);
        }}
      >
        <SelectTrigger aria-label={t("sprint.select")} className="min-w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={t("sprint.next")}
        disabled={!next}
        onClick={() => {
          if (next) onSelect(next.id);
        }}
      >
        <ChevronRight aria-hidden />
      </Button>
    </div>
  );
}
