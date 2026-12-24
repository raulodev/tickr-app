import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ConsentForm } from "@/features/oauth/consent-form";

export default async function OAuthConsentPage() {
  const t = await getTranslations("oauth.consent");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        }
      >
        <ConsentForm />
      </Suspense>
    </main>
  );
}
