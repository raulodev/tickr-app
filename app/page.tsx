"use client";

import {
  ArrowRight,
  Bot,
  Building2,
  ChartColumn,
  Check,
  CircleDot,
  FolderKanban,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  SquareKanban,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { signIn, useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import logo from "@/public/logo.webp";

import { GithubIcon } from "@/components/icons/github-icon";
import { LanguageSwitcher } from "@/components/language-switcher/language-switcher";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURES = [
  { key: "projects", icon: FolderKanban },
  { key: "access", icon: ShieldCheck },
  { key: "issues", icon: CircleDot },
  { key: "boards", icon: SquareKanban },
  { key: "metrics", icon: ChartColumn },
  { key: "members", icon: Building2 },
] as const;

const MCP_POINTS = ["oauth", "clients", "permissions", "confirm"] as const;

const MCP_TOOLS = ["read", "write", "prompt"] as const;

const MCP_ENDPOINT = `${(process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "")}/mcp`;

const STEPS = ["signIn", "project", "invite", "assistant"] as const;

const POINTS = ["work", "mcp", "github", "free"] as const;

const ISSUES = [
  { key: "login", column: "todo", code: "TICK-24" },
  { key: "board", column: "todo", code: "TICK-31" },
  { key: "sprint", column: "progress", code: "TICK-18" },
  { key: "comments", column: "progress", code: "TICK-27" },
  { key: "history", column: "done", code: "TICK-12" },
] as const;

const COLUMNS = ["todo", "progress", "done"] as const;

function Backdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-190 overflow-hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,var(--muted),transparent_70%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] mask-[radial-gradient(60%_45%_at_50%_0%,black,transparent)] bg-size-[64px_64px] opacity-50" />
    </div>
  );
}

function BoardPreview() {
  const t = useTranslations("landing.preview");

  return (
    <div className="rounded-2xl bg-card/70 p-1.5 shadow-2xl ring-1 ring-foreground/10 backdrop-blur">
      <div className="flex items-center gap-2 border-b border-border/60 px-3 py-2">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-muted-foreground/30" />
          <span className="size-2 rounded-full bg-muted-foreground/30" />
          <span className="size-2 rounded-full bg-muted-foreground/30" />
        </span>
        <span className="ml-1 text-xs text-muted-foreground">{t("title")}</span>
      </div>

      <div className="grid grid-cols-3 gap-2 p-2 sm:gap-3 sm:p-3">
        {COLUMNS.map((column) => {
          const issues = ISSUES.filter((issue) => issue.column === column);

          return (
            <div key={column} className="min-w-0 space-y-2">
              <div className="flex items-center gap-1.5 px-1">
                <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
                <span className="truncate text-[11px] font-medium sm:text-xs">
                  {t(`columns.${column}`)}
                </span>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {issues.length}
                </span>
              </div>

              {issues.map((issue) => (
                <div
                  key={issue.code}
                  className="rounded-lg bg-background p-2 ring-1 ring-foreground/10 sm:p-3"
                >
                  <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {issue.code}
                  </span>
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug sm:mt-2 sm:text-xs">
                    {t(`issues.${issue.key}`)}
                  </p>
                  <div className="mt-2 flex items-center justify-between sm:mt-3">
                    <span className="size-4 rounded-full bg-muted sm:size-5" />
                    <span className="h-1.5 w-8 rounded-full bg-muted sm:w-10" />
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function McpPreview() {
  const t = useTranslations("landing.mcp.preview");

  return (
    <div className="rounded-2xl bg-card/70 p-1.5 shadow-2xl ring-1 ring-foreground/10 backdrop-blur">
      <div className="flex items-center gap-2 border-b border-border/60 px-3 py-2">
        <Bot className="size-3.5 text-muted-foreground" aria-hidden />
        <span className="text-xs text-muted-foreground">{t("title")}</span>
      </div>

      <div className="space-y-3 p-3 sm:p-4">
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-xs text-primary-foreground sm:text-sm">
          {t("prompt")}
        </p>

        <ul className="space-y-2 text-xs text-muted-foreground sm:text-sm">
          <li className="flex items-center gap-2">
            <Check className="size-3.5 shrink-0 text-emerald-500" aria-hidden />
            <span>{t("step1")}</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="size-3.5 shrink-0 text-emerald-500" aria-hidden />
            <span>{t("step2")}</span>
          </li>
          <li className="flex items-center gap-2">
            <Check className="size-3.5 shrink-0 text-emerald-500" aria-hidden />
            <span className="font-mono text-foreground">{t("step3")}</span>
          </li>
        </ul>

        <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2">
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {t("confirmed")}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {t("result")}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const t = useTranslations("landing");
  const { data: session } = useSession();
  const isSignedIn = Boolean(session?.user);

  return (
    <main className="relative flex min-h-dvh flex-col overflow-x-clip">
      <Backdrop />

      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src={logo}
              alt=""
              width={28}
              height={28}
              className="size-7 object-contain"
              priority
            />
            <span className="font-heading text-base font-medium">Tickr</span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="w-28 sm:w-40">
              <LanguageSwitcher />
            </div>
            <ModeToggle />
            {isSignedIn ? (
              <Button nativeButton={false} render={<Link href="/dashboard" />}>
                <LayoutDashboard aria-hidden />
                <span className="max-sm:sr-only">{t("nav.dashboard")}</span>
              </Button>
            ) : (
              <Button onClick={() => signIn("github")}>
                <GithubIcon aria-hidden />
                <span className="max-sm:sr-only">{t("nav.login")}</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-3xl px-6 pt-20 pb-14 text-center sm:pt-28">
        <span className="inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
          <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
          {t("hero.badge")}
        </span>

        <h1 className="mt-6 font-heading text-4xl font-medium tracking-tight text-balance sm:text-6xl">
          {t("hero.title")}
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base text-balance text-muted-foreground sm:text-lg">
          {t("hero.description")}
        </p>

        <div className="mt-8 flex flex-col items-center gap-3">
          {isSignedIn ? (
            <Button
              size="lg"
              className="h-11 px-5"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              <LayoutDashboard aria-hidden />
              {t("hero.dashboard")}
            </Button>
          ) : (
            <Button
              size="lg"
              className="h-11 px-5"
              onClick={() => signIn("github")}
            >
              <GithubIcon aria-hidden />
              {t("hero.signIn")}
              <ArrowRight aria-hidden />
            </Button>
          )}
          <span className="text-xs text-muted-foreground">
            {t("hero.note")}
          </span>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pb-24 sm:px-6">
        <BoardPreview />
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <div className="mb-10 max-w-xl space-y-2">
            <h2 className="font-heading text-2xl font-medium sm:text-3xl">
              {t("features.title")}
            </h2>
            <p className="text-muted-foreground">{t("features.description")}</p>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ key, icon: Icon }) => (
              <li key={key}>
                <Card className="h-full transition duration-200 hover:-translate-y-0.5 hover:ring-foreground/20">
                  <CardHeader>
                    <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-foreground/10">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <CardTitle>{t(`features.${key}.title`)}</CardTitle>
                    <CardDescription>
                      {t(`features.${key}.description`)}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs text-muted-foreground">
                <Sparkles className="size-3.5" aria-hidden />
                {t("mcp.badge")}
              </span>
              <h2 className="font-heading text-2xl font-medium text-balance sm:text-3xl">
                {t("mcp.title")}
              </h2>
              <p className="text-muted-foreground">{t("mcp.description")}</p>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2">
              {MCP_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-emerald-500"
                    aria-hidden
                  />
                  <span>{t(`mcp.points.${point}`)}</span>
                </li>
              ))}
            </ul>

            <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
              <h3 className="text-sm font-medium">{t("mcp.toolsTitle")}</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {MCP_TOOLS.map((tool) => (
                  <li key={tool} className="flex items-start gap-2">
                    <span
                      className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/50"
                      aria-hidden
                    />
                    <span>{t(`mcp.tools.${tool}`)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                <span>{t("mcp.endpointLabel")}</span>
                <code className="rounded bg-background px-2 py-0.5 font-mono text-foreground ring-1 ring-foreground/10">
                  {MCP_ENDPOINT}
                </code>
              </div>
            </div>
          </div>

          <McpPreview />
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <div className="mb-10 max-w-xl space-y-2">
            <h2 className="font-heading text-2xl font-medium sm:text-3xl">
              {t("steps.title")}
            </h2>
            <p className="text-muted-foreground">{t("steps.description")}</p>
          </div>

          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <li key={step} className="relative flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full border font-mono text-sm text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-medium">
                    {t(`steps.${step}.title`)}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {t(`steps.${step}.description`)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-20">
        <div className="flex flex-col items-center gap-6 rounded-2xl border bg-muted/30 px-6 py-14 text-center">
          <div className="space-y-3">
            <h2 className="font-heading text-2xl font-medium text-balance sm:text-3xl">
              {t("cta.title")}
            </h2>
            <p className="mx-auto max-w-md text-muted-foreground">
              {t("cta.description")}
            </p>
          </div>

          {isSignedIn ? (
            <Button
              size="lg"
              className="h-11 px-5"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              <LayoutDashboard aria-hidden />
              {t("hero.dashboard")}
            </Button>
          ) : (
            <Button
              size="lg"
              className="h-11 px-5"
              onClick={() => signIn("github")}
            >
              <GithubIcon aria-hidden />
              {t("cta.action")}
            </Button>
          )}

          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <Check className="size-3.5" aria-hidden />
                {t(`cta.points.${point}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="mt-auto border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Image
              src={logo}
              alt=""
              width={20}
              height={20}
              className="size-5"
            />
            <span>{t("footer.tagline")}</span>
          </div>
          <span>&copy; {new Date().getFullYear()} Tickr</span>
        </div>
      </footer>
    </main>
  );
}
