import { describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// ─── Mock DB helpers ──────────────────────────────────────────────────────────
vi.mock("./db", () => ({
  getDb: vi.fn().mockResolvedValue(null),
  upsertUser: vi.fn().mockResolvedValue(undefined),
  getUserByOpenId: vi.fn().mockResolvedValue(undefined),
  // Events
  getEventsByUser: vi.fn().mockResolvedValue([]),
  getEventById: vi.fn().mockResolvedValue({
    id: 1,
    userId: 1,
    title: "Test Party",
    status: "planning",
    birthdayPersonName: "Emma",
    birthdayPersonAge: 7,
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  createEvent: vi.fn().mockResolvedValue(1),
  updateEvent: vi.fn().mockResolvedValue(undefined),
  deleteEvent: vi.fn().mockResolvedValue(undefined),
  // Budget
  getBudgetCategories: vi.fn().mockResolvedValue([]),
  upsertBudgetCategory: vi.fn().mockResolvedValue(1),
  deleteBudgetCategory: vi.fn().mockResolvedValue(undefined),
  getBudgetExpenses: vi.fn().mockResolvedValue([]),
  addBudgetExpense: vi.fn().mockResolvedValue(1),
  deleteBudgetExpense: vi.fn().mockResolvedValue(undefined),
  // Vendors
  getVendors: vi.fn().mockResolvedValue([]),
  upsertVendor: vi.fn().mockResolvedValue(1),
  deleteVendor: vi.fn().mockResolvedValue(undefined),
  // Logistics
  getLogisticsTasks: vi.fn().mockResolvedValue([]),
  upsertLogisticsTask: vi.fn().mockResolvedValue(1),
  deleteLogisticsTask: vi.fn().mockResolvedValue(undefined),
  // Guests
  getGuests: vi.fn().mockResolvedValue([]),
  upsertGuest: vi.fn().mockResolvedValue(1),
  deleteGuest: vi.fn().mockResolvedValue(undefined),
  markInvitationSent: vi.fn().mockResolvedValue(undefined),
  // Communication
  getMessages: vi.fn().mockResolvedValue([]),
  createMessage: vi.fn().mockResolvedValue(1),
  // Themes
  getPartyThemes: vi.fn().mockResolvedValue([]),
  savePartyTheme: vi.fn().mockResolvedValue(1),
  selectPartyTheme: vi.fn().mockResolvedValue(undefined),
  deletePartyTheme: vi.fn().mockResolvedValue(undefined),
  // Party Flow
  getPartyFlowSchedules: vi.fn().mockResolvedValue([]),
  savePartyFlowSchedule: vi.fn().mockResolvedValue(1),
  deletePartyFlowSchedule: vi.fn().mockResolvedValue(undefined),
  // Gifts
  getGiftRegistry: vi.fn().mockResolvedValue([]),
  upsertGiftItem: vi.fn().mockResolvedValue(1),
  deleteGiftItem: vi.fn().mockResolvedValue(undefined),
}));

// ─── Mock LLM ─────────────────────────────────────────────────────────────────
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [
      {
        message: {
          content: JSON.stringify({
            themeName: "Enchanted Forest",
            description: "A magical woodland theme",
            colorPalette: [{ name: "Forest Green", hex: "#2d6a4f", usage: "primary" }],
            decorationSuggestions: ["Fairy lights"],
            activitySuggestions: ["Scavenger hunt"],
            foodSuggestions: ["Acorn cupcakes"],
            gifts: [{ itemName: "LEGO Set", description: "Fun toy", category: "toys", estimatedPrice: "45.00", priority: "high", notes: "" }],
            title: "Test Schedule",
            scheduleItems: [{ time: "14:00", duration: 30, activity: "Arrival", description: "Guests arrive", type: "arrival", energyLevel: "low", notes: "" }],
            notes: "Great schedule",
          }),
        },
      },
    ],
  }),
}));

// ─── Test context factory ─────────────────────────────────────────────────────
function createAuthContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user-openid",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

// ─── auth.logout ──────────────────────────────────────────────────────────────
describe("auth.logout", () => {
  it("returns success and clears cookie", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.logout();
    expect(result).toEqual({ success: true });
    expect(ctx.res.clearCookie).toHaveBeenCalledTimes(1);
  });
});

// ─── auth.me ──────────────────────────────────────────────────────────────────
describe("auth.me", () => {
  it("returns current user when authenticated", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result?.id).toBe(1);
    expect(result?.email).toBe("test@example.com");
  });

  it("returns null when unauthenticated", async () => {
    const ctx: TrpcContext = {
      user: null,
      req: { protocol: "https", headers: {} } as TrpcContext["req"],
      res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
    };
    const caller = appRouter.createCaller(ctx);
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });
});

// ─── events ───────────────────────────────────────────────────────────────────
describe("events.list", () => {
  it("returns empty array when no events", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.events.list();
    expect(Array.isArray(result)).toBe(true);
    expect(result).toHaveLength(0);
  });
});

describe("events.get", () => {
  it("returns event for valid id owned by user", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.events.get({ id: 1 });
    expect(result?.id).toBe(1);
    expect(result?.title).toBe("Test Party");
  });
});

describe("events.create", () => {
  it("creates an event and returns its id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.events.create({ title: "Birthday Bash" });
    expect(typeof result).toBe("number");
  });
});

// ─── budget ───────────────────────────────────────────────────────────────────
describe("budget.getCategories", () => {
  it("returns empty array for event with no budget categories", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.budget.getCategories({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("budget.getExpenses", () => {
  it("returns empty array for event with no expenses", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.budget.getExpenses({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── vendors ──────────────────────────────────────────────────────────────────
describe("vendors.list", () => {
  it("returns empty array for event with no vendors", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.vendors.list({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("vendors.upsert", () => {
  it("creates a vendor and returns id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.vendors.upsert({ eventId: 1, name: "Cake Shop", category: "food" });
    expect(typeof result).toBe("number");
  });
});

// ─── logistics ────────────────────────────────────────────────────────────────
describe("logistics.list", () => {
  it("returns empty array for event with no tasks", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.logistics.list({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("logistics.upsert", () => {
  it("creates a task and returns id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.logistics.upsert({ eventId: 1, title: "Book venue", priority: "high" });
    expect(typeof result).toBe("number");
  });
});

// ─── communication ────────────────────────────────────────────────────────────
describe("communication.list", () => {
  it("returns empty array for event with no messages", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.communication.list({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── guests ───────────────────────────────────────────────────────────────────
describe("guests.list", () => {
  it("returns empty array for event with no guests", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.guests.list({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("guests.upsert", () => {
  it("creates a guest and returns id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.guests.upsert({ eventId: 1, name: "Alice Smith", email: "alice@example.com" });
    expect(typeof result).toBe("number");
  });
});

// ─── gifts ────────────────────────────────────────────────────────────────────
describe("gifts.list", () => {
  it("returns empty array for event with no gifts", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.gifts.list({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("gifts.upsert", () => {
  it("creates a gift item and returns id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.gifts.upsert({ eventId: 1, itemName: "LEGO Set", category: "toys" });
    expect(typeof result).toBe("number");
  });
});

// ─── partyFlow ────────────────────────────────────────────────────────────────
describe("partyFlow.list", () => {
  it("returns empty array for event with no schedules", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.partyFlow.list({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── themes ───────────────────────────────────────────────────────────────────
describe("themes.list", () => {
  it("returns empty array for event with no themes", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.themes.list({ eventId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

// ─── system.health ────────────────────────────────────────────────────────────
describe("system.health", () => {
  it("returns ok: true", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.system.health({ timestamp: Date.now() });
    expect(result).toEqual({ ok: true });
  });
});
