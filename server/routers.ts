import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { eventsRouter } from "./routers/events";
import { budgetRouter } from "./routers/budget";
import { vendorsRouter } from "./routers/vendors";
import { logisticsRouter } from "./routers/logistics";
import { guestsRouter } from "./routers/guests";
import { communicationRouter } from "./routers/communication";
import { themesRouter } from "./routers/themes";
import { partyFlowRouter } from "./routers/partyFlow";
import { giftsRouter } from "./routers/gifts";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  events: eventsRouter,
  budget: budgetRouter,
  vendors: vendorsRouter,
  logistics: logisticsRouter,
  guests: guestsRouter,
  communication: communicationRouter,
  themes: themesRouter,
  partyFlow: partyFlowRouter,
  gifts: giftsRouter,
});

export type AppRouter = typeof appRouter;
