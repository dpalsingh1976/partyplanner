import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  deletePartyTheme,
  getEventById,
  getPartyThemes,
  savePartyTheme,
  selectPartyTheme,
} from "../db";
import { invokeLLM } from "../_core/llm";
import { generateImage } from "../_core/imageGeneration";
import { TRPCError } from "@trpc/server";

const verifyEventOwner = async (eventId: number, userId: number) => {
  const event = await getEventById(eventId, userId);
  if (!event) throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
  return event;
};

export const themesRouter = router({
  list: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .query(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return getPartyThemes(input.eventId);
    }),

  generate: protectedProcedure
    .input(
      z.object({
        eventId: z.number(),
        preferences: z.string().min(1),
        ageGroup: z.string().optional(),
        guestCount: z.number().optional(),
        budget: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);

      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content:
              "You are a creative party theme designer. Generate a detailed, unique birthday party theme based on user preferences. Return JSON only.",
          },
          {
            role: "user",
            content: `Design a birthday party theme with these details:
- Preferences/Description: ${input.preferences}
- Age Group: ${input.ageGroup ?? "general"}
- Guest Count: ${input.guestCount ?? "unknown"}
- Budget Level: ${input.budget ?? "moderate"}

Return a single theme design as JSON with this structure:
{
  "themeName": "Creative theme name",
  "description": "2-3 sentence vivid description",
  "colorPalette": [{"name": "color name", "hex": "#XXXXXX", "usage": "where to use this color"}],
  "decorationSuggestions": ["decoration 1", "decoration 2", ...],
  "activitySuggestions": ["activity 1", "activity 2", ...],
  "foodSuggestions": ["food item 1", "food item 2", ...],
  "imagePrompt": "Detailed prompt for generating a party scene image"
}`,
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "party_theme",
            strict: true,
            schema: {
              type: "object",
              properties: {
                themeName: { type: "string" },
                description: { type: "string" },
                colorPalette: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      hex: { type: "string" },
                      usage: { type: "string" },
                    },
                    required: ["name", "hex", "usage"],
                    additionalProperties: false,
                  },
                },
                decorationSuggestions: { type: "array", items: { type: "string" } },
                activitySuggestions: { type: "array", items: { type: "string" } },
                foodSuggestions: { type: "array", items: { type: "string" } },
                imagePrompt: { type: "string" },
              },
              required: [
                "themeName",
                "description",
                "colorPalette",
                "decorationSuggestions",
                "activitySuggestions",
                "foodSuggestions",
                "imagePrompt",
              ],
              additionalProperties: false,
            },
          },
        },
      });

      const rawContent = response.choices[0]?.message?.content;
      const content = typeof rawContent === "string" ? rawContent : null;
      if (!content) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "AI response empty" });
      const theme = JSON.parse(content) as {
        themeName: string;
        description: string;
        colorPalette: Array<{ name: string; hex: string; usage: string }>;
        decorationSuggestions: string[];
        activitySuggestions: string[];
        foodSuggestions: string[];
        imagePrompt: string;
      };

      // Generate theme image
      let imageUrl: string | undefined;
      try {
        const imgResult = await generateImage({
          prompt: `${theme.imagePrompt}. Birthday party scene, vibrant, festive, high quality, professional photography style.`,
        });
        imageUrl = imgResult.url;
      } catch {
        // Image generation is optional
      }

      const id = await savePartyTheme({
        eventId: input.eventId,
        themeName: theme.themeName,
        description: theme.description,
        colorPalette: theme.colorPalette,
        decorationSuggestions: theme.decorationSuggestions,
        activitySuggestions: theme.activitySuggestions,
        foodSuggestions: theme.foodSuggestions,
        imageUrl,
      });

      return { id, ...theme, imageUrl };
    }),

  select: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return selectPartyTheme(input.id, input.eventId);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await verifyEventOwner(input.eventId, ctx.user.id);
      return deletePartyTheme(input.id);
    }),
});
