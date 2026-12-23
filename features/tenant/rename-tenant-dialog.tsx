"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DialogRootChangeEventDetails } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useTenantControllerRename } from "@/generated/api";
import {
  ApiErrorResponseDto,
  TenantOrganizationResponseDto,
} from "@/generated/api/model";
import { getMessageError } from "@/lib/utils";

const schema = z.object({
  name: z.string().trim().min(2),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (
    open: boolean,
    eventDetails?: DialogRootChangeEventDetails,
  ) => void;
  tenant: Pick<TenantOrganizationResponseDto, "id" | "name">;
  onTenantRenamed?: () => void;
}

export function RenameTenantDialog({
  open,
  onOpenChange,
  tenant,
  onTenantRenamed,
}: Props) {
  const t = useTranslations("tenant");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: tenant.name },
  });
  const { mutateAsync, isPending } = useTenantControllerRename();

  async function onSubmit(values: FormValues) {
    try {
      await mutateAsync({ data: { name: values.name } });

      toast.add({
        type: "success",
        description: t("rename.success"),
      });

      if (onTenantRenamed) {
        onTenantRenamed();
      }

      onOpenChange(false);
    } catch (error: unknown) {
      if (!isAxiosError<ApiErrorResponseDto>(error)) {
        throw error;
      }

      toast.add({
        type: "error",
        description: getMessageError(error?.response?.data, t("rename.failed")),
        priority: "high",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{t("rename.title")}</DialogTitle>
            <DialogDescription>{t("rename.description")}</DialogDescription>
          </DialogHeader>
          <Input
            id="tenant-name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "tenant-name-error" : undefined}
            placeholder={t("fields.name")}
            {...register("name")}
          />
          {errors.name && (
            <p
              id="tenant-name-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {t("validation.nameMin")}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              {t("rename.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting || isPending}>
              {t("rename.submit")}
              {isPending && <Spinner data-icon="inline-start" />}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
