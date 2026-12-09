import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-layout/app-sidebar";
import { AppHeader } from "@/components/app-layout/app-header";
import { NavigationLoaderProvider } from "@/components/navigation-loader";
import { api, HydrateClient } from "@/trpc/server";

export interface BreadcrumbItem {
  title: string;
  href?: string;
}

interface AppLayoutProps {
  children: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
}

export default async function AppLayout({ children }: AppLayoutProps) {
  void api.commute.getActiveContext.prefetch();

  return (
    <HydrateClient>
      <NavigationLoaderProvider>
        <SidebarProvider>
          <AppSidebar />

          <SidebarInset className="min-w-0">
            <AppHeader />
            <main className="min-h-[92vh] bg-[#F8FAFC] p-4 sm:p-6">
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </NavigationLoaderProvider>
    </HydrateClient>
  );
}
