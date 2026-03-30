import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  addBudgetExpense,
  deleteBudgetCategory,
  deleteBudgetExpense,
  getBudgetCategories,
  getBudgetExpenses,
  getEventById,
  upsertBudgetCategory,
} from "../db";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const budgetRouter = router({
  getCategories: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getBudgetCategories(input.eventId);
    }),

  upsertCategory: protectedProcedure
    .input(
      z.object({
        id: z.number().optional(),
        eventId: z.number(),
        name: z.string().min(1),
        allocatedAmount: z.string(),
        color: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return upsertBudgetCategory(input);
    }),

  deleteCategory: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deleteBudgetCategory(input.id);
    }),

  getExpenses: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getBudgetExpenses(input.eventId);
    }),

  addExpense: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
        categoryId: z.number().optional(),
        description: z.string().min(1),
        amount: z.string(),
        vendor: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return addBudgetExpense(input);
    }),

  deleteExpense: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deleteBudgetExpense(input.id);
    }),
});
