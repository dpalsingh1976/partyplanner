import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  deleteGiftItem,
  getEventById,
  getGiftRegistry,
  upsertGiftItem,
} from "../db";
import { invokeLLM } from "../_core/llm";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const giftsRouter = router({
  list: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getGiftRegistry(input.eventId);
    }),

  upsert: protectedProcedure
    .input(
      z.object({
        id: z.number().optional(),
        eventId: z.number(),
        itemName: z.string().min(1),
        description: z.string().optional(),
        category: z.string().optional(),
        estimatedPrice: z.string().optional(),
        productUrl: z.string().optional(),
        priority: z.enum(["low", "medium", "high"]).optional(),
        status: z.enum(["available", "reserved", "purchased"]).optional(),
        reservedBy: z.string().optional(),
        reservedByEmail: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return upsertGiftItem(input);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deleteGiftItem(input.id);
    }),

  generateSuggestions: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
        recipientName: z.string(),
        age: z.number().optional(),
        interests: z.string(),
        budgetRange: z.string().optional(),
        guestRelationships: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);

      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "You are a thoughtful gift curator who suggests personalized, practical gifts. Return JSON only.",
          },
          {
            role: "user",
            content: `Generate personalized gift suggestions for a birthday registry:
- Recipient: ${input.recipientName}
- Age: ${input.age ?? "unknown"}
- Interests/Hobbies: ${input.interests}
- Budget Range: ${input.budgetRange ?? "$20-$100"}
- Guest Relationships: ${input.guestRelationships ?? "mixed"}

Generate 10 diverse gift suggestions across different price points and categories.
Avoid duplicate gifts by varying categories.

Return JSON:
{
  "gifts": [
    {
      "itemName": "Gift name",
      "description": "Why this is a great gift",
      "category": "toys|books|experiences|clothing|tech|games|art|sports|other",
      "estimatedPrice": "XX.XX",
      "priority": "low|medium|high",
      "notes": "Purchasing tips or personalization ideas"
    }
  ]
}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "gift_suggestions",
            strict: true,
            schema: {
              type: "object",
              properties: {
                gifts: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      itemName: { type: "string" },
                      description: { type: "string" },
                      category: { type: "string" },
                      estimatedPrice: { type: "string" },
                      priority: { type: "string" },
                      notes: { type: "string" },
                    },
                    required: ["itemName", "description", "category", "estimatedPrice", "priority", "notes"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["gifts"],
              additionalProperties: false,
            },
          },
        },
      });

      const rawContent = response.choices[0]?.message?.content;
      const content = typeof rawContent === "string" ? rawContent : null;
      if (!content) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "AI response empty" });
      const parsed = JSON.parse(content) as {
        gifts: Array<{
          itemName: string;
          description: string;
          category: string;
          estimatedPrice: string;
          priority: string;
          notes: string;
        }>;
      };

      // Save all suggestions to registry
      const ids: number[] = [];
      for (const gift of parsed.gifts) {
        const id = await upsertGiftItem({
          eventId: input.eventId,
          itemName: gift.itemName,
          description: gift.description,
          category: gift.category,
          estimatedPrice: gift.estimatedPrice,
          priority: gift.priority as "low" | "medium" | "high",
          notes: gift.notes,
          isAiSuggested: true,
        });
        ids.push(id);
      }

      return { count: parsed.gifts.length, ids };
    }),
});
