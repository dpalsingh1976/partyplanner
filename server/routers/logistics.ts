import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  deleteLogisticsTask,
  getEventById,
  getLogisticsTasks,
  upsertLogisticsTask,
} from "../db";
import { invokeLLM } from "../_core/llm";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const logisticsRouter = router({
  list: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getLogisticsTasks(input.eventId);
    }),

  upsert: protectedProcedure
    .input(
      z.object({
        id: z.number().optional(),
        eventId: z.number(),
        title: z.string().min(1),
        description: z.string().optional(),
        dueDate: z.date().optional(),
        assignedTo: z.string().optional(),
        category: z.string().optional(),
        priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
        completed: z.boolean().optional(),
        reminderDate: z.date().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return upsertLogisticsTask(input);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deleteLogisticsTask(input.id);
    }),

  generateTimeline: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
        eventDate: z.string(),
        guestCount: z.number().optional(),
        theme: z.string().optional(),
        location: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "You are a professional party planning assistant. Generate a comprehensive logistics timeline for a birthday party. Return JSON only.",
          },
          {
            role: "user",
            content: `Generate a detailed logistics task timeline for a birthday party with these details:
- Event Date: ${input.eventDate}
- Guest Count: ${input.guestCount ?? "unknown"}
- Theme: ${input.theme ?? "general"}
- Location: ${input.location ?? "TBD"}

Return a JSON array of tasks with this structure:
[{
  "title": "Task name",
  "description": "Detailed description",
  "category": "venue|catering|decorations|entertainment|invitations|logistics|day-of",
  "priority": "low|medium|high|urgent",
  "daysBeforeEvent": number (negative means days before, 0 means day of),
  "assignedTo": "Host|Vendor|Caterer|etc"
}]

Include 15-20 tasks covering all aspects from 8 weeks before to day-of.`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "timeline_tasks",
            strict: true,
            schema: {
              type: "object",
              properties: {
                tasks: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      description: { type: "string" },
                      category: { type: "string" },
                      priority: { type: "string" },
                      daysBeforeEvent: { type: "number" },
                      assignedTo: { type: "string" },
                    },
                    required: ["title", "description", "category", "priority", "daysBeforeEvent", "assignedTo"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["tasks"],
              additionalProperties: false,
            },
          },
        },
      });

      const rawContent = response.choices[0]?.message?.content;
      const content = typeof rawContent === "string" ? rawContent : null;
      if (!content) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "AI response empty" });
      const parsed = JSON.parse(content) as { tasks: Array<{ title: string; description: string; category: string; priority: string; daysBeforeEvent: number; assignedTo: string }> };
      const eventDate = new Date(input.eventDate);
      const tasks = parsed.tasks;

      // Insert all generated tasks
      for (const task of tasks) {
        const dueDate = new Date(eventDate);
        dueDate.setDate(dueDate.getDate() + task.daysBeforeEvent);
        await upsertLogisticsTask({
          eventId: input.eventId,
          title: task.title,
          description: task.description,
          category: task.category,
          priority: task.priority as "low" | "medium" | "high" | "urgent",
          dueDate,
          assignedTo: task.assignedTo,
        });
      }

      return { count: tasks.length };
    }),
});
