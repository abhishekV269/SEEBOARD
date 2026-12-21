// Purpose: Root landing page redirecting to the authenticated tenant dashboard or login.
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    redirect(`/${session.tenantSlug}/dashboard`);
  }
  redirect("/login");
}
