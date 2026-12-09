import AppLayout from "@/layouts/app-layout";
import { Toaster } from "sonner";
import { BreadcrumbProvider } from "@/hooks/use-breadcrumb";

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <BreadcrumbProvider>
      <AppLayout>
        <Toaster
          position='top-right'
          theme='light'
        />
        {children}
      </AppLayout>
    </BreadcrumbProvider>
  );
}
