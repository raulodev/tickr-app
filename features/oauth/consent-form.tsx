"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { axiosInstance } from "@/lib/api/axios-instance";
import { CheckIcon, XIcon } from "lucide-react";
import { signIn, useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

interface AuthorizationContext {
  clientId: string;
  clientName: string;
  clientHost?: string | null;
  redirectUri: string;
  scope: string;
  scopes: string[];
  resource: string;
}

interface LoadResult {
  query: string;
  context?: AuthorizationContext;
  error?: string;
}

export function ConsentForm() {
  const t = useTranslations("oauth.consent");
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const [loaded, setLoaded] = useState<LoadResult | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status !== "authenticated" || !query) return;
    let active = true;
    axiosInstance
      .get<AuthorizationContext>(`/api/oauth/authorize?${query}`)
      .then((response) => {
        if (active) setLoaded({ query, context: response.data });
      })
      .catch(() => {
        if (active) setLoaded({ query, error: t("invalid") });
      });
    return () => {
      active = false;
    };
  }, [query, status, t]);

  const current = loaded?.query === query ? loaded : null;
  const context = current?.context ?? null;
  const invalid = status === "authenticated" && query ? current?.error : null;

  const decide = async (decision: "approve" | "deny") => {
    setSubmitting(true);
    setActionError(null);
    try {
      const params = Object.fromEntries(new URLSearchParams(query).entries());
      const response = await axiosInstance.post<{ redirectTo: string }>(
        "/api/oauth/authorize",
        { ...params, decision },
      );
      window.location.assign(response.data.redirectTo);
    } catch {
      setActionError(t("error"));
      setSubmitting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Spinner />
        <span>{t("loading")}</span>
      </div>
    );
  }

  if (status !== "authenticated" || !session?.user?.email) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("signInHint")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            className="w-full"
            onClick={() =>
              void signIn("github", {
                callbackUrl: `${window.location.pathname}${window.location.search}`,
              })
            }
          >
            {t("signIn")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (invalid) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{invalid}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!context) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground">
        <Spinner />
        <span>{t("loading")}</span>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>
          {t("description", { client: context.clientName })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {t("signedInAs", { email: session.user.email })}
        </p>
        <dl className="space-y-2 text-sm">
          {context.clientHost && (
            <div>
              <dt className="font-medium">{t("clientHostLabel")}</dt>
              <dd className="break-all text-muted-foreground">
                {context.clientHost}
              </dd>
            </div>
          )}
          <div>
            <dt className="font-medium">{t("scopeLabel")}</dt>
            <dd className="text-muted-foreground">
              {context.scopes.includes("mcp")
                ? t("scopeMcp")
                : context.scope}
            </dd>
          </div>
          <div>
            <dt className="font-medium">{t("resourceLabel")}</dt>
            <dd className="break-all text-muted-foreground">
              {context.resource}
            </dd>
          </div>
        </dl>
        {actionError && (
          <p className="text-sm text-destructive">{actionError}</p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={submitting}
            onClick={() => void decide("deny")}
          >
            <XIcon aria-hidden />
            {t("deny")}
          </Button>
          <Button
            type="button"
            disabled={submitting}
            onClick={() => void decide("approve")}
          >
            <CheckIcon aria-hidden />
            {t("approve")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
