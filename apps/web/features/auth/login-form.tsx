// Purpose: Calm single-column login form matching the arched SEEBOARD header and collapsible demo accounts dropdown.
"use client";

import { useActionState, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Button,
  DemoAccountsDropdown,
  WordmarkHeader,
  type DemoAccountItem,
} from "@seeboard/ui";
import { usePreferences } from "@/features/preferences/preferences-provider";
import { formatMessage } from "@/i18n/format";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/auth/demo-accounts";
import { loginAction, type LoginFormState } from "./actions";

const initialState: LoginFormState = { error: null };

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const { locale, dict, onToggleLocale } = usePreferences();
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  function fillDemoAccount(email: string) {
    if (emailRef.current && passwordRef.current) {
      emailRef.current.value = email;
      passwordRef.current.value = DEMO_PASSWORD;
      flushSync(() => {
        setLiveAnnouncement(formatMessage(dict.login.demoFilledLive, { email }));
      });
      formRef.current?.requestSubmit();
    }
  }

  const demoItems: DemoAccountItem[] = DEMO_ACCOUNTS.map((account) => ({
    id: account.userId,
    tenantName: account.tenantName,
    email: account.email,
    roleLabel: dict.roles[account.role],
    roleTone:
      account.role === "admin"
        ? "accent"
        : account.role === "manager"
          ? "info"
          : "neutral",
  }));

  return (
    <div className="mx-auto flex w-full flex-col items-center">
      <div className="flex w-full justify-end">
        <Button
          variant="ghost"
          onClick={onToggleLocale}
          aria-label={dict.shell.switchLanguageAria}
        >
          {dict.shell.languageButtonLabel}
        </Button>
      </div>

      <div className="mt-4 flex w-full max-w-[360px] flex-col gap-7 sm:mt-8">
        <WordmarkHeader
          wordmark={dict.appName}
          wordmarkLang={locale === "hi" ? "en" : undefined}
          tagline={dict.login.subtitle}
        />

        <form ref={formRef} action={formAction} className="flex flex-col gap-5" noValidate>
          {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="sr-only">
              {dict.login.workEmail}
            </label>
            <input
              ref={emailRef}
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={dict.login.emailPlaceholder}
              aria-invalid={state.error ? "true" : undefined}
              aria-describedby={state.error ? "login-error" : undefined}
              className="min-h-touch rounded-control border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="sr-only">
              {dict.login.password}
            </label>
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder={dict.login.passwordPlaceholder}
              aria-invalid={state.error ? "true" : undefined}
              aria-describedby={state.error ? "login-error" : undefined}
              className="min-h-touch rounded-control border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          {state.error && (
            <p
              id="login-error"
              role="alert"
              className="rounded-control bg-danger-bg px-3 py-2 text-sm font-medium text-danger-fg"
            >
              {dict.login[state.error]}
            </p>
          )}

          <Button type="submit" variant="primary" loading={pending} className="w-full">
            {dict.login.signIn}
          </Button>
        </form>

        <DemoAccountsDropdown
          title={dict.login.demoHeading}
          hint={formatMessage(dict.login.demoPasswordHint, { password: DEMO_PASSWORD })}
          items={demoItems}
          onSelect={fillDemoAccount}
          seedLang={locale === "hi" ? "en" : undefined}
          liveAnnouncement={liveAnnouncement}
        />
      </div>
    </div>
  );
}
