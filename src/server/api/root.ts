import { postRouter } from "@/server/api/routers/post";
import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { commuteRouter } from "@/server/api/routers/commute";
import { logsRouter } from "@/server/api/routers/logs";
import { chatbotRouter } from "@/server/api/routers/chatbot";
import { statisticalRouter } from "@/server/api/routers/statistical";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  post: postRouter,
  commute: commuteRouter,
  logs: logsRouter,
  statistical: statisticalRouter,
  chatbot: chatbotRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.post.all();
 *       ^? Post[]
 */
export const createCaller = createCallerFactory(appRouter);
