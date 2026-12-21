// Purpose: Login page under (auth) route group rendering calm white-theme LoginForm.
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/login-form";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await getSession();
  if (session) {
    redirect(`/${session.tenantSlug}/dashboard`);
  }

  const { callbackUrl } = await searchParams;

  return (
    <main className="min-h-screen bg-surface px-4 pb-16 pt-4 sm:px-6">
      <LoginForm callbackUrl={callbackUrl} />
    </main>
  );
}
