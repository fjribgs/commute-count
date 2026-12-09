import { Suspense } from "react";
import ChatInterface from "@/app/_components/chatbot/chat-interface";
import ChatbotHeaderSection from "@/app/_components/chatbot/header-section";
import PageBreadcrumb from "@/components/page-breadcrumb";
import { api, HydrateClient } from "@/trpc/server";

export const dynamic = "force-dynamic";

export default async function ChatbotPage() {
  void api.chatbot.getHistory.prefetch();
  void api.statistical.getDeepAnalysis.prefetch();

  return (
    <HydrateClient>
      <div className="space-y-6">
        <PageBreadcrumb
          items={[
            {
              title: "Chatbot",
              href: "/chatbot",
            },
          ]}
        />

        <Suspense
          fallback={
            <div className="h-14 animate-pulse rounded-xl bg-slate-100" />
          }
        >
          <ChatbotHeaderSection />
        </Suspense>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="h-155 animate-pulse rounded-2xl border border-slate-200/80 bg-white lg:col-span-8" />
              <div className="h-72 animate-pulse rounded-2xl border border-slate-200/80 bg-white lg:col-span-4" />
            </div>
          }
        >
          <ChatInterface />
        </Suspense>
      </div>
    </HydrateClient>
  );
}
