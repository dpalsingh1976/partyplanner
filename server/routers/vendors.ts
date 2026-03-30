import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { deleteVendor, getEventById, getVendors, upsertVendor } from "../db";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const vendorsRouter = router({
  list: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getVendors(input.eventId);
    }),

  upsert: protectedProcedure
    .input(
      z.object({
        id: z.number().optional(),
        eventId: z.number(),
        name: z.string().min(1),
        category: z.string().optional(),
        contactName: z.string().optional(),
        email: z.string().email().optional().or(z.literal("")),
        phone: z.string().optional(),
        website: z.string().optional(),
        quoteAmount: z.string().optional(),
        finalAmount: z.string().optional(),
        depositAmount: z.string().optional(),
        depositPaid: z.boolean().optional(),
        bookingStatus: z
          .enum(["researching", "contacted", "quoted", "booked", "confirmed", "cancelled"])
          .optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return upsertVendor(input);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deleteVendor(input.id);
    }),
});
