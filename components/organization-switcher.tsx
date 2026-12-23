"use client";

import {
  ChevronsUpDown,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

import { DeleteTenantDialog } from "@/features/tenant/delete-tenant-dialog";
import { RenameTenantDialog } from "@/features/tenant/rename-tenant-dialog";
import { TenantDialog } from "@/features/tenant/tenant-dialog";

import { toast } from "@/components/ui/toast";
import { setAuthCookies } from "@/lib/cookies";
import {
  getTenantControllerListQueryKey,
  useAuthControllerMe,
  useAuthControllerSwitchTenant,
  useTenantControllerList,
  useTenantControllerSetPinned,
} from "@/generated/api";
import type {
  ApiErrorResponseDto,
  AuthUserResponseDto,
  TenantOrganizationResponseDto,
} from "@/generated/api/model";
import logo from "@/public/logo.webp";
import { useAppStore } from "@/stores/app";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { signOut, useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const EMPTY_TENANT: TenantOrganizationResponseDto = {
  id: "",
  name: "",
  role: "ADMIN",
  slug: "",
  pinned: false,
};

/**
 * Mientras se refrescan `me` y `tenants` tras cambiar de organización el
 * `tenantId` puede no existir todavía en la lista, así que siempre se
 * devuelve un tenant válido (vacío) en lugar de `undefined`.
 */
const activeTenant = (
  tenants: TenantOrganizationResponseDto[] | undefined,
  me: AuthUserResponseDto | undefined,
): TenantOrganizationResponseDto => {
  if (!tenants || !me) return EMPTY_TENANT;

  return tenants.find((item) => item.id === me.tenantId) ?? EMPTY_TENANT;
};

export function OrganizationSwitcher() {
  const t = useTranslations("OrganizationSwitcher");
  const router = useRouter();
  const { isMobile } = useSidebar();
  const [isTenantDialogOpen, setIsTenantDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const queryClient = useQueryClient();
  const { data: tenants, refetch: refetchTenants } = useTenantControllerList();
  const { data: me } = useAuthControllerMe();
  const { mutateAsync } = useAuthControllerSwitchTenant();
  const { mutateAsync: setPinned } = useTenantControllerSetPinned();
  const { data: session } = useSession();
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);

  const currentTenant = activeTenant(tenants, me);

  // Mantiene el usuario compartido en el store alineado con `me` y la sesión
  // (también se actualiza al cambiar de organización, porque `me` cambia).
  useEffect(() => {
    if (!me) return;

    setCurrentUser({
      id: me.sub,
      tenantId: me.tenantId,
      role: me.role,
      name: session?.user?.name ?? null,
      email: session?.user?.email ?? null,
      image: session?.user?.image ?? null,
    });
  }, [me, session, setCurrentUser]);

  async function onChangeTenant(tenantId: string) {
    if (tenantId === currentTenant.id) return;

    try {
      const result = await mutateAsync({
        data: {
          tenantId: tenantId,
        },
      });

      // Guardar el nuevo access token (el tenantId viaja dentro del JWT).
      setAuthCookies(result.access_token);

      // Los datos cacheados (me, organizaciones y el resto de la página actual)
      // pertenecen al tenant anterior: se invalidan todas las queries para que
      // se vuelvan a pedir al backend con el nuevo token.
      await queryClient.invalidateQueries();
      router.refresh();
    } catch (error) {
      if (!isAxiosError<ApiErrorResponseDto>(error)) throw error;

      toast.add({
        type: "error",
        description: t("switchFailed"),
        priority: "high",
      });
    }
  }

  async function onTogglePin(tenant: TenantOrganizationResponseDto) {
    try {
      await setPinned({
        tenantId: tenant.id,
        data: { pinned: !tenant.pinned },
      });

      await queryClient.invalidateQueries({
        queryKey: getTenantControllerListQueryKey(),
      });
    } catch (error) {
      if (!isAxiosError<ApiErrorResponseDto>(error)) throw error;

      toast.add({
        type: "error",
        description: t("pinFailed"),
        priority: "high",
      });
    }
  }

  async function onTenantDeleted(accessToken: string | null) {
    if (accessToken) {
      // La organización actual ya no existe: el token nuevo apunta a la
      // siguiente organización del usuario.
      setAuthCookies(accessToken);
      await queryClient.invalidateQueries();
      router.refresh();
      return;
    }

    // El usuario se quedó sin organizaciones: al iniciar sesión se crea una nueva.
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger className="w-full">
            <SidebarMenuButton size="lg">
              <div className="flex aspect-square size-10 items-center justify-center rounded-lg text-sidebar-primary-foreground">
                <Image src={logo} width={40} height={40} alt="Tick Logo" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">
                  {currentTenant.name}
                </span>
                <span className="truncate text-xs">
                  {t(currentTenant.role)}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuItem className="text-xs text-muted-foreground">
              {t("organizations")}
            </DropdownMenuItem>

            {tenants?.map((item) => (
              <div key={item.id} className="flex items-center gap-1">
                <DropdownMenuItem
                  className="flex-1 gap-2 p-2"
                  onClick={() => onChangeTenant(item.id)}
                >
                  <span className="truncate">{item.name}</span>
                </DropdownMenuItem>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t(
                    item.pinned ? "unpinAction" : "pinAction",
                    { name: item.name },
                  )}
                  aria-pressed={item.pinned}
                  onClick={() => void onTogglePin(item)}
                >
                  {item.pinned ? (
                    <Pin aria-hidden className="fill-current text-primary" />
                  ) : (
                    <PinOff aria-hidden />
                  )}
                </Button>
              </div>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2 p-2"
              onClick={() => setIsTenantDialogOpen(true)}
            >
              <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                <Plus className="size-4" />
              </div>
              <div className="font-medium text-muted-foreground">
                {t("addOrg")}
              </div>
            </DropdownMenuItem>
            {currentTenant.id && currentTenant.role === "ADMIN" && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="gap-2 p-2"
                  onClick={() => setIsRenameDialogOpen(true)}
                >
                  <Pencil className="size-4" aria-hidden />
                  {t("renameOrg")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="gap-2 p-2"
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash2 className="size-4 text-destructive" aria-hidden />
                  {t("deleteOrg")}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <TenantDialog
          open={isTenantDialogOpen}
          onOpenChange={setIsTenantDialogOpen}
          onTenantCreated={async () => {
            await refetchTenants();
          }}
        />
        {isRenameDialogOpen && (
          <RenameTenantDialog
            key={currentTenant.id}
            open={isRenameDialogOpen}
            onOpenChange={setIsRenameDialogOpen}
            tenant={currentTenant}
            onTenantRenamed={() => {
              void queryClient.invalidateQueries();
              router.refresh();
            }}
          />
        )}
        {isDeleteDialogOpen && (
          <DeleteTenantDialog
            open={isDeleteDialogOpen}
            onOpenChange={setIsDeleteDialogOpen}
            tenantName={currentTenant.name}
            onTenantDeleted={onTenantDeleted}
          />
        )}
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
