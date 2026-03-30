import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEventsByUser,
  updateEvent,
} from "../db";

export const eventsRouter = router({
  list: protectedProcedure.query(({ ctx }) => getEventsByUser(ctx.user.id)),

  get: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ ctx, input }) => getEventById(input.id, ctx.user.id)),

  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        eventDate: z.date().optional(),
        location: z.string().optional(),
        guestCount: z.number().int().min(0).optional(),
        totalBudget: z.string().optional(),
        birthdayPersonName: z.string().optional(),
        birthdayPersonAge: z.number().int().min(0).optional(),
        theme: z.string().optional(),
      })
    )
    .mutation(({ ctx, input }) => createEvent({ userId: ctx.user.id, ...input })),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        eventDate: z.date().optional(),
        location: z.string().optional(),
        guestCount: z.number().int().min(0).optional(),
        totalBudget: z.string().optional(),
        birthdayPersonName: z.string().optional(),
        birthdayPersonAge: z.number().int().min(0).optional(),
        theme: z.string().optional(),
        status: z.enum(["planning", "confirmed", "completed", "cancelled"]).optional(),
      })
    )
    .mutation(({ ctx, input }) => {
      const { id, ...data } = input;
      return updateEvent(id, ctx.user.id, data);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ ctx, input }) => deleteEvent(input.id, ctx.user.id)),
});
