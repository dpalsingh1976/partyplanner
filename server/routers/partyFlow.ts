import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  deletePartyFlowSchedule,
  getEventById,
  getPartyFlowSchedules,
  savePartyFlowSchedule,
} from "../db";
import { invokeLLM } from "../_core/llm";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const partyFlowRouter = router({
  list: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getPartyFlowSchedules(input.eventId);
    }),

  generate: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
        startTime: z.string(),
        durationHours: z.number().min(1).max(12),
        ageGroup: z.string(),
        guestCount: z.number(),
        theme: z.string().optional(),
        includeActivities: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);

      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "You are an expert party planner who creates detailed, minute-by-minute party schedules. Return JSON only.",
          },
          {
            role: "user",
            content: `Create a detailed party flow schedule for a birthday party:
- Start Time: ${input.startTime}
- Duration: ${input.durationHours} hours
- Age Group: ${input.ageGroup}
- Guest Count: ${input.guestCount}
- Theme: ${input.theme ?? "general"}
- Requested Activities: ${input.includeActivities?.join(", ") ?? "none specified"}

Generate a minute-by-minute schedule that:
1. Maintains energy levels appropriate for the age group
2. Prevents lulls or overstimulation
3. Includes transitions between activities
4. Accounts for food/cake time
5. Has a natural flow from arrival to departure

Return JSON with this structure:
{
  "title": "Schedule title",
  "scheduleItems": [
    {
      "time": "HH:MM",
      "duration": number (minutes),
      "activity": "Activity name",
      "description": "What happens",
      "type": "arrival|activity|food|cake|games|opening_gifts|wind_down|departure",
      "energyLevel": "low|medium|high",
      "notes": "Tips for this segment"
    }
  ],
  "notes": "Overall schedule notes and tips"
}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "party_schedule",
            strict: true,
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                scheduleItems: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      time: { type: "string" },
                      duration: { type: "number" },
                      activity: { type: "string" },
                      description: { type: "string" },
                      type: { type: "string" },
                      energyLevel: { type: "string" },
                      notes: { type: "string" },
                    },
                    required: ["time", "duration", "activity", "description", "type", "energyLevel", "notes"],
                    additionalProperties: false,
                  },
                },
                notes: { type: "string" },
              },
              required: ["title", "scheduleItems", "notes"],
              additionalProperties: false,
            },
          },
        },
      });

      const rawContent = response.choices[0]?.message?.content;
      const content = typeof rawContent === "string" ? rawContent : null;
      if (!content) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "AI response empty" });
      const schedule = JSON.parse(content) as {
        title: string;
        scheduleItems: Array<{
          time: string;
          duration: number;
          activity: string;
          description: string;
          type: string;
          energyLevel: string;
          notes: string;
        }>;
        notes: string;
      };

      const id = await savePartyFlowSchedule({
        eventId: input.eventId,
        title: schedule.title,
        scheduleItems: schedule.scheduleItems,
        notes: schedule.notes,
      });

      return { id, ...schedule };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deletePartyFlowSchedule(input.id);
    }),
});
