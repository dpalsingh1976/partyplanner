import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { createMessage, getEventById, getMessages } from "../db";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const communicationRouter = router({
  list: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getMessages(input.eventId);
    }),

  send: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
        recipientType: z.enum(["all_guests", "specific_guest", "vendor", "team"]),
        recipientId: z.number().optional(),
        subject: z.string().optional(),
        content: z.string().min(1),
        messageType: z.enum(["announcement", "reminder", "invitation", "update", "direct"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return createMessage({
        ...input,
        senderId: ctx.user.id,
        senderName: ctx.user.name ?? "Host",
      });
    }),
});
