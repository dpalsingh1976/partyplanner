import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  deleteGuest,
  getEventById,
  getGuests,
  markInvitationSent,
  upsertGuest,
} from "../db";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const guestsRouter = router({
  list: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getGuests(input.eventId);
    }),

  upsert: protectedProcedure
    .input(
      z.object({
        id: z.number().optional(),
        eventId: z.number(),
        name: z.string().min(1),
        email: z.string().email().optional().or(z.literal("")),
        phone: z.string().optional(),
        rsvpStatus: z.enum(["pending", "attending", "declined", "maybe"]).optional(),
        plusOne: z.boolean().optional(),
        plusOneName: z.string().optional(),
        dietaryRestrictions: z.string().optional(),
        allergies: z.string().optional(),
        tableNumber: z.number().int().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return upsertGuest(input);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deleteGuest(input.id);
    }),

  markInvitationSent: protectedProcedure
    .input(z.object({ guestId: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return markInvitationSent(input.guestId);
    }),

  bulkUpdateRsvp: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
        guestIds: z.array(z.number()),
        rsvpStatus: z.enum(["pending", "attending", "declined", "maybe"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      for (const id of input.guestIds) {
        await upsertGuest({ id, eventId: input.eventId, name: "", rsvpStatus: input.rsvpStatus });
      }
      return { updated: input.guestIds.length };
    }),
});
