import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  json,
} from "drizzle-orm/mysql-core";

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Events ───────────────────────────────────────────────────────────────────
export const events = mysqlTable("events", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  eventDate: timestamp("eventDate"),
  location: varchar("location", { length: 500 }),
  guestCount: int("guestCount").default(0),
  totalBudget: decimal("totalBudget", { precision: 10, scale: 2 }).default("0"),
  birthdayPersonName: varchar("birthdayPersonName", { length: 255 }),
  birthdayPersonAge: int("birthdayPersonAge"),
  theme: varchar("theme", { length: 255 }),
  status: mysqlEnum("status", ["planning", "confirmed", "completed", "cancelled"]).default("planning").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

// ─── Budget Categories ────────────────────────────────────────────────────────
export const budgetCategories = mysqlTable("budget_categories", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  allocatedAmount: decimal("allocatedAmount", { precision: 10, scale: 2 }).default("0").notNull(),
  spentAmount: decimal("spentAmount", { precision: 10, scale: 2 }).default("0").notNull(),
  color: varchar("color", { length: 20 }).default("#6366f1"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BudgetCategory = typeof budgetCategories.$inferSelect;

// ─── Budget Expenses ──────────────────────────────────────────────────────────
export const budgetExpenses = mysqlTable("budget_expenses", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  categoryId: int("categoryId"),
  description: varchar("description", { length: 500 }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  vendor: varchar("vendor", { length: 255 }),
  receiptUrl: text("receiptUrl"),
  paidAt: timestamp("paidAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BudgetExpense = typeof budgetExpenses.$inferSelect;

// ─── Vendors ──────────────────────────────────────────────────────────────────
export const vendors = mysqlTable("vendors", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }),
  contactName: varchar("contactName", { length: 255 }),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 50 }),
  website: varchar("website", { length: 500 }),
  quoteAmount: decimal("quoteAmount", { precision: 10, scale: 2 }),
  finalAmount: decimal("finalAmount", { precision: 10, scale: 2 }),
  depositAmount: decimal("depositAmount", { precision: 10, scale: 2 }),
  depositPaid: boolean("depositPaid").default(false),
  bookingStatus: mysqlEnum("bookingStatus", ["researching", "contacted", "quoted", "booked", "confirmed", "cancelled"]).default("researching").notNull(),
  notes: text("notes"),
  contractUrl: text("contractUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Vendor = typeof vendors.$inferSelect;

// ─── Logistics Tasks ──────────────────────────────────────────────────────────
export const logisticsTasks = mysqlTable("logistics_tasks", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  dueDate: timestamp("dueDate"),
  assignedTo: varchar("assignedTo", { length: 255 }),
  category: varchar("category", { length: 100 }),
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium").notNull(),
  completed: boolean("completed").default(false).notNull(),
  completedAt: timestamp("completedAt"),
  reminderDate: timestamp("reminderDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LogisticsTask = typeof logisticsTasks.$inferSelect;

// ─── Guests ───────────────────────────────────────────────────────────────────
export const guests = mysqlTable("guests", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 50 }),
  rsvpStatus: mysqlEnum("rsvpStatus", ["pending", "attending", "declined", "maybe"]).default("pending").notNull(),
  plusOne: boolean("plusOne").default(false),
  plusOneName: varchar("plusOneName", { length: 255 }),
  dietaryRestrictions: text("dietaryRestrictions"),
  allergies: text("allergies"),
  tableNumber: int("tableNumber"),
  notes: text("notes"),
  invitationSentAt: timestamp("invitationSentAt"),
  respondedAt: timestamp("respondedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Guest = typeof guests.$inferSelect;

// ─── Messages ─────────────────────────────────────────────────────────────────
export const messages = mysqlTable("messages", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  senderId: int("senderId"),
  senderName: varchar("senderName", { length: 255 }),
  recipientType: mysqlEnum("recipientType", ["all_guests", "specific_guest", "vendor", "team"]).default("all_guests").notNull(),
  recipientId: int("recipientId"),
  subject: varchar("subject", { length: 500 }),
  content: text("content").notNull(),
  messageType: mysqlEnum("messageType", ["announcement", "reminder", "invitation", "update", "direct"]).default("announcement").notNull(),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;

// ─── Party Themes ─────────────────────────────────────────────────────────────
export const partyThemes = mysqlTable("party_themes", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  themeName: varchar("themeName", { length: 255 }).notNull(),
  description: text("description"),
  colorPalette: json("colorPalette"),
  decorationSuggestions: json("decorationSuggestions"),
  activitySuggestions: json("activitySuggestions"),
  foodSuggestions: json("foodSuggestions"),
  imageUrl: text("imageUrl"),
  isSelected: boolean("isSelected").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PartyTheme = typeof partyThemes.$inferSelect;

// ─── Party Flow Schedules ─────────────────────────────────────────────────────
export const partyFlowSchedules = mysqlTable("party_flow_schedules", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  scheduleItems: json("scheduleItems").notNull(),
  notes: text("notes"),
  isActive: boolean("isActive").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PartyFlowSchedule = typeof partyFlowSchedules.$inferSelect;

// ─── Gift Registry ────────────────────────────────────────────────────────────
export const giftRegistry = mysqlTable("gift_registry", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("eventId").notNull(),
  itemName: varchar("itemName", { length: 500 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }),
  estimatedPrice: decimal("estimatedPrice", { precision: 10, scale: 2 }),
  productUrl: text("productUrl"),
  imageUrl: text("imageUrl"),
  priority: mysqlEnum("priority", ["low", "medium", "high"]).default("medium").notNull(),
  status: mysqlEnum("status", ["available", "reserved", "purchased"]).default("available").notNull(),
  reservedBy: varchar("reservedBy", { length: 255 }),
  reservedByEmail: varchar("reservedByEmail", { length: 320 }),
  notes: text("notes"),
  isAiSuggested: boolean("isAiSuggested").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GiftRegistryItem = typeof giftRegistry.$inferSelect;
