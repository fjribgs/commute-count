"use client";

import { createContext, useContext, useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import Loader from "@/components/loader";

interface NavigationLoaderContextType {
  startLoading: () => void;
  stopLoading: () => void;
  finishWithToast: (message: string) => void;
}

const NavigationLoaderContext = createContext<NavigationLoaderContextType | null>(null);

export function NavigationLoaderProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const pendingToastRef = useRef<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    setLoading(false);
  }, [pathname]);

  useEffect(() => {
    if (!loading && pendingToastRef.current) {
      const { message, type } = pendingToastRef.current;
      if (type === "error") {
        toast.error(message);
      } else {
        toast.success(message);
      }
      pendingToastRef.current = null;
    }
  }, [loading]);

  const startLoading = () => setLoading(true);
  const stopLoading = () => setLoading(false);

  const finishWithToast = (
    message: string,
    type: "success" | "error" = "success",
  ) => {
    pendingToastRef.current = { message, type };
    if (!loading) {
      if (type === "error") {
        toast.error(message);
      } else {
        toast.success(message);
      }
      pendingToastRef.current = null;
    }
  };

  return (
    <NavigationLoaderContext.Provider
      value={{ startLoading, stopLoading, finishWithToast }}
    >
      {children}

      {loading && (
        <div className="fixed inset-0 z-9999 flex items-center justify-center bg-white/80 backdrop-blur-sm">
          <Loader />
        </div>
      )}
    </NavigationLoaderContext.Provider>
  );
}

export function useNavigationLoader() {
  const context = useContext(NavigationLoaderContext);

  if (!context) {
    throw new Error(
      "useNavigationLoader must be used within NavigationLoaderProvider",
    );
  }

  return context;
}
