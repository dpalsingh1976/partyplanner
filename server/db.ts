import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  budgetCategories,
  budgetExpenses,
  events,
  giftRegistry,
  guests,
  logisticsTasks,
  messages,
  partyFlowSchedules,
  partyThemes,
  users,
  vendors,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Events ───────────────────────────────────────────────────────────────────
export async function getEventsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(events).where(eq(events.userId, userId)).orderBy(desc(events.createdAt));
}

export async function getEventById(id: number, userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), eq(events.userId, userId)))
    .limit(1);
  return result[0];
}

export async function createEvent(data: {
  userId: number;
  title: string;
  description?: string;
  eventDate?: Date;
  location?: string;
  guestCount?: number;
  totalBudget?: string;
  birthdayPersonName?: string;
  birthdayPersonAge?: number;
  theme?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(events).values(data).$returningId();
  return result;
}

export async function updateEvent(
  id: number,
  userId: number,
  data: Partial<{
    title: string;
    description: string;
    eventDate: Date;
    location: string;
    guestCount: number;
    totalBudget: string;
    birthdayPersonName: string;
    birthdayPersonAge: number;
    theme: string;
    status: "planning" | "confirmed" | "completed" | "cancelled";
  }>
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(events).set(data).where(and(eq(events.id, id), eq(events.userId, userId)));
}

export async function deleteEvent(id: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(events).where(and(eq(events.id, id), eq(events.userId, userId)));
}

// ─── Budget ───────────────────────────────────────────────────────────────────
export async function getBudgetCategories(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(budgetCategories).where(eq(budgetCategories.eventId, eventId));
}

export async function upsertBudgetCategory(data: {
  id?: number;
  eventId: number;
  name: string;
  allocatedAmount: string;
  color?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  if (data.id) {
    await db
      .update(budgetCategories)
      .set({ name: data.name, allocatedAmount: data.allocatedAmount, color: data.color })
      .where(eq(budgetCategories.id, data.id));
    return data.id;
  }
  const [result] = await db.insert(budgetCategories).values(data).$returningId();
  return result.id;
}

export async function deleteBudgetCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(budgetCategories).where(eq(budgetCategories.id, id));
}

export async function getBudgetExpenses(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(budgetExpenses).where(eq(budgetExpenses.eventId, eventId)).orderBy(desc(budgetExpenses.createdAt));
}

export async function addBudgetExpense(data: {
  eventId: number;
  categoryId?: number;
  description: string;
  amount: string;
  vendor?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(budgetExpenses).values(data).$returningId();
  // Update spent amount on category
  if (data.categoryId) {
    await db
      .update(budgetCategories)
      .set({ spentAmount: sql`spentAmount + ${data.amount}` })
      .where(eq(budgetCategories.id, data.categoryId));
  }
  return result.id;
}

export async function deleteBudgetExpense(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [expense] = await db.select().from(budgetExpenses).where(eq(budgetExpenses.id, id)).limit(1);
  if (expense?.categoryId) {
    await db
      .update(budgetCategories)
      .set({ spentAmount: sql`GREATEST(0, spentAmount - ${expense.amount})` })
      .where(eq(budgetCategories.id, expense.categoryId));
  }
  await db.delete(budgetExpenses).where(eq(budgetExpenses.id, id));
}

// ─── Vendors ──────────────────────────────────────────────────────────────────
export async function getVendors(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(vendors).where(eq(vendors.eventId, eventId)).orderBy(desc(vendors.createdAt));
}

export async function upsertVendor(data: {
  id?: number;
  eventId: number;
  name: string;
  category?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  website?: string;
  quoteAmount?: string;
  finalAmount?: string;
  depositAmount?: string;
  depositPaid?: boolean;
  bookingStatus?: "researching" | "contacted" | "quoted" | "booked" | "confirmed" | "cancelled";
  notes?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  if (data.id) {
    const { id, ...rest } = data;
    await db.update(vendors).set(rest).where(eq(vendors.id, id));
    return id;
  }
  const [result] = await db.insert(vendors).values(data).$returningId();
  return result.id;
}

export async function deleteVendor(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(vendors).where(eq(vendors.id, id));
}

// ─── Logistics Tasks ──────────────────────────────────────────────────────────
export async function getLogisticsTasks(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(logisticsTasks).where(eq(logisticsTasks.eventId, eventId)).orderBy(logisticsTasks.dueDate);
}

export async function upsertLogisticsTask(data: {
  id?: number;
  eventId: number;
  title: string;
  description?: string;
  dueDate?: Date;
  assignedTo?: string;
  category?: string;
  priority?: "low" | "medium" | "high" | "urgent";
  completed?: boolean;
  reminderDate?: Date;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  if (data.id) {
    const { id, ...rest } = data;
    const updateData: Record<string, unknown> = { ...rest };
    if (rest.completed) updateData.completedAt = new Date();
    else updateData.completedAt = null;
    await db.update(logisticsTasks).set(updateData).where(eq(logisticsTasks.id, id));
    return id;
  }
  const [result] = await db.insert(logisticsTasks).values(data).$returningId();
  return result.id;
}

export async function deleteLogisticsTask(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(logisticsTasks).where(eq(logisticsTasks.id, id));
}

// ─── Guests ───────────────────────────────────────────────────────────────────
export async function getGuests(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(guests).where(eq(guests.eventId, eventId)).orderBy(guests.name);
}

export async function upsertGuest(data: {
  id?: number;
  eventId: number;
  name: string;
  email?: string;
  phone?: string;
  rsvpStatus?: "pending" | "attending" | "declined" | "maybe";
  plusOne?: boolean;
  plusOneName?: string;
  dietaryRestrictions?: string;
  allergies?: string;
  tableNumber?: number;
  notes?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  if (data.id) {
    const { id, ...rest } = data;
    const updateData: Record<string, unknown> = { ...rest };
    if (rest.rsvpStatus && rest.rsvpStatus !== "pending") updateData.respondedAt = new Date();
    await db.update(guests).set(updateData).where(eq(guests.id, id));
    return id;
  }
  const [result] = await db.insert(guests).values(data).$returningId();
  return result.id;
}

export async function deleteGuest(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(guests).where(eq(guests.id, id));
}

export async function markInvitationSent(guestId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(guests).set({ invitationSentAt: new Date() }).where(eq(guests.id, guestId));
}

// ─── Messages ─────────────────────────────────────────────────────────────────
export async function getMessages(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(messages).where(eq(messages.eventId, eventId)).orderBy(desc(messages.createdAt));
}

export async function createMessage(data: {
  eventId: number;
  senderId?: number;
  senderName?: string;
  recipientType: "all_guests" | "specific_guest" | "vendor" | "team";
  recipientId?: number;
  subject?: string;
  content: string;
  messageType: "announcement" | "reminder" | "invitation" | "update" | "direct";
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(messages).values(data).$returningId();
  return result.id;
}

// ─── Party Themes ─────────────────────────────────────────────────────────────
export async function getPartyThemes(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(partyThemes).where(eq(partyThemes.eventId, eventId)).orderBy(desc(partyThemes.createdAt));
}

export async function savePartyTheme(data: {
  eventId: number;
  themeName: string;
  description?: string;
  colorPalette?: unknown;
  decorationSuggestions?: unknown;
  activitySuggestions?: unknown;
  foodSuggestions?: unknown;
  imageUrl?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(partyThemes).values(data).$returningId();
  return result.id;
}

export async function selectPartyTheme(id: number, eventId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(partyThemes).set({ isSelected: false }).where(eq(partyThemes.eventId, eventId));
  await db.update(partyThemes).set({ isSelected: true }).where(eq(partyThemes.id, id));
}

export async function deletePartyTheme(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(partyThemes).where(eq(partyThemes.id, id));
}

// ─── Party Flow ───────────────────────────────────────────────────────────────
export async function getPartyFlowSchedules(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(partyFlowSchedules).where(eq(partyFlowSchedules.eventId, eventId)).orderBy(desc(partyFlowSchedules.createdAt));
}

export async function savePartyFlowSchedule(data: {
  eventId: number;
  title: string;
  scheduleItems: unknown;
  notes?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [result] = await db.insert(partyFlowSchedules).values(data).$returningId();
  return result.id;
}

export async function deletePartyFlowSchedule(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(partyFlowSchedules).where(eq(partyFlowSchedules.id, id));
}

// ─── Gift Registry ────────────────────────────────────────────────────────────
export async function getGiftRegistry(eventId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(giftRegistry).where(eq(giftRegistry.eventId, eventId)).orderBy(giftRegistry.priority);
}

export async function upsertGiftItem(data: {
  id?: number;
  eventId: number;
  itemName: string;
  description?: string;
  category?: string;
  estimatedPrice?: string;
  productUrl?: string;
  priority?: "low" | "medium" | "high";
  status?: "available" | "reserved" | "purchased";
  reservedBy?: string;
  reservedByEmail?: string;
  notes?: string;
  isAiSuggested?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  if (data.id) {
    const { id, ...rest } = data;
    await db.update(giftRegistry).set(rest).where(eq(giftRegistry.id, id));
    return id;
  }
  const [result] = await db.insert(giftRegistry).values(data).$returningId();
  return result.id;
}

export async function deleteGiftItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(giftRegistry).where(eq(giftRegistry.id, id));
}
