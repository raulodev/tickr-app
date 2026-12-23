"use client";

import { DialogRootChangeEventDetails } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { useTranslations } from "next-intl";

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
import { useTenantControllerRemove } from "@/generated/api";
import { ApiErrorResponseDto } from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (
    open: boolean,
    eventDetails?: DialogRootChangeEventDetails,
  ) => void;
  tenantName: string;
  onTenantDeleted?: (accessToken: string | null) => void | Promise<void>;
}

export function DeleteTenantDialog({
  open,
  onOpenChange,
  tenantName,
  onTenantDeleted,
}: Props) {
  const t = useTranslations("tenant.delete");
  const { mutateAsync, isPending } = useTenantControllerRemove();

  async function onConfirm() {
    try {
      const result = await mutateAsync();

      toast.add({
        type: "success",
        description: t("success"),
      });

      onOpenChange(false);

      if (onTenantDeleted) {
        await onTenantDeleted(result.access_token);
      }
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
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {t("description", { name: tenantName })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={onConfirm}
          >
            {t("confirm")}
            {isPending && <Spinner data-icon="inline-start" />}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
