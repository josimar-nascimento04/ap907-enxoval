import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { NoAccess } from "@/components/no-access";
import { getCategories, getContext } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { homeId, email } = await getContext();
  if (!homeId) return <NoAccess email={email} />;
  const categories = await getCategories();
  return (
    <Suspense>
      <AppShell categories={categories} email={email}>
        {children}
      </AppShell>
    </Suspense>
  );
}
