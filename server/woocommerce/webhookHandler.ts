import type { Request, Response } from "express";
import crypto from "crypto";
import { db } from "../db";
import { users, wooSubscriptions as subscriptions, webhookEvents, PLAN_MAP } from "../../shared/models/auth";
import { eq, or } from "drizzle-orm";

const WC_WEBHOOK_SECRET = process.env.WC_WEBHOOK_SECRET;

interface WooCommerceLineItem {
  product_id: number;
  name: string;
  quantity: number;
  total: string;
}

interface WooCommerceBilling {
  email: string;
  first_name: string;
  last_name: string;
}

interface WooCommerceOrder {
  id: number;
  status: string;
  customer_id: number;
  billing: WooCommerceBilling;
  line_items: WooCommerceLineItem[];
  date_created: string;
  date_paid: string | null;
  total: string;
  currency: string;
  meta_data?: Array<{ key: string; value: string }>;
}

function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  if (!WC_WEBHOOK_SECRET) {
    console.warn("WC_WEBHOOK_SECRET not configured, skipping signature verification");
    return true;
  }
  
  if (!signature) {
    console.error("Missing X-WC-Webhook-Signature header");
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", WC_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("base64");
  
  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  } catch {
    return false;
  }
}

function mapOrderStatusToSubscriptionStatus(orderStatus: string): "active" | "pending" | "on_hold" | "cancelled" | "expired" {
  switch (orderStatus) {
    case "completed":
    case "processing":
      return "active";
    case "pending":
      return "pending";
    case "on-hold":
      return "on_hold";
    case "cancelled":
    case "refunded":
      return "cancelled";
    case "failed":
      return "expired";
    default:
      return "pending";
  }
}

function calculatePeriodEnd(startDate: Date, interval: "monthly" | "annual"): Date {
  const endDate = new Date(startDate);
  if (interval === "monthly") {
    endDate.setMonth(endDate.getMonth() + 1);
  } else {
    endDate.setFullYear(endDate.getFullYear() + 1);
  }
  return endDate;
}

async function findOrCreateUser(order: WooCommerceOrder): Promise<string | null> {
  const email = order.billing.email?.toLowerCase();
  
  if (!email) {
    console.error("No email found in order billing");
    return null;
  }

  let existingUser = await db.select().from(users).where(
    or(
      eq(users.email, email),
      eq(users.wooCustomerId, order.customer_id)
    )
  ).limit(1);

  if (existingUser.length > 0) {
    if (!existingUser[0].wooCustomerId && order.customer_id) {
      await db.update(users)
        .set({ wooCustomerId: order.customer_id, updatedAt: new Date() })
        .where(eq(users.id, existingUser[0].id));
    }
    return existingUser[0].id;
  }

  const [newUser] = await db.insert(users).values({
    email: email,
    firstName: order.billing.first_name,
    lastName: order.billing.last_name,
    wooCustomerId: order.customer_id,
  }).returning();

  return newUser?.id || null;
}

async function processOrderUpdate(order: WooCommerceOrder): Promise<void> {
  const productItem = order.line_items.find(item => 
    Object.keys(PLAN_MAP).map(Number).includes(item.product_id)
  );

  if (!productItem) {
    console.log("No subscription product found in order", order.id);
    return;
  }

  const planConfig = PLAN_MAP[productItem.product_id as keyof typeof PLAN_MAP];
  if (!planConfig) {
    console.log("Unknown product ID:", productItem.product_id);
    return;
  }

  const subscriptionStatus = mapOrderStatusToSubscriptionStatus(order.status);
  
  const existingSubscription = await db.select()
    .from(subscriptions)
    .where(eq(subscriptions.wooOrderId, order.id))
    .limit(1);

  if (existingSubscription.length > 0) {
    const updateData: Record<string, any> = {
      status: subscriptionStatus,
      updatedAt: new Date(),
    };

    if (subscriptionStatus === "cancelled") {
      updateData.canceledAt = new Date();
    }

    if ((order.status === "completed" || order.status === "processing") && order.date_paid) {
      const periodStart = new Date(order.date_paid);
      const periodEnd = calculatePeriodEnd(periodStart, planConfig.interval as "monthly" | "annual");
      updateData.currentPeriodStart = periodStart;
      updateData.currentPeriodEnd = periodEnd;
    }

    await db.update(subscriptions)
      .set(updateData)
      .where(eq(subscriptions.id, existingSubscription[0].id));
    
    console.log(`Updated subscription ${existingSubscription[0].id} to status ${subscriptionStatus} for order ${order.id}`);
  } else {
    if (order.status !== "completed" && order.status !== "processing") {
      console.log(`Skipping new subscription creation for non-paid order ${order.id} with status ${order.status}`);
      return;
    }

    const userId = await findOrCreateUser(order);
    if (!userId) {
      console.error("Could not find or create user for order", order.id);
      return;
    }

    const periodStart = order.date_paid ? new Date(order.date_paid) : new Date();
    const periodEnd = calculatePeriodEnd(periodStart, planConfig.interval as "monthly" | "annual");

    const [newSubscription] = await db.insert(subscriptions).values({
      userId,
      wooOrderId: order.id,
      wooCustomerId: order.customer_id,
      plan: planConfig.plan as "starter" | "pro",
      interval: planConfig.interval as "monthly" | "annual",
      status: subscriptionStatus,
      priceAmount: Math.round(parseFloat(order.total) * 100),
      currency: order.currency,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      metadata: { productId: productItem.product_id, productName: productItem.name },
    }).returning();

    console.log(`Created subscription ${newSubscription?.id} for order ${order.id}`);
  }
}

async function checkIdempotency(eventId: string): Promise<boolean> {
  const existing = await db.select()
    .from(webhookEvents)
    .where(eq(webhookEvents.eventId, eventId))
    .limit(1);
  
  return existing.length > 0;
}

async function recordWebhookEvent(eventId: string, eventType: string, payloadHash: string): Promise<void> {
  await db.insert(webhookEvents).values({
    eventId,
    eventType,
    payloadHash,
  }).onConflictDoNothing();
}

export async function handleWooCommerceWebhook(req: Request, res: Response): Promise<void> {
  try {
    const rawBody = req.body as Buffer;
    const signature = req.headers["x-wc-webhook-signature"] as string;
    const deliveryId = req.headers["x-wc-webhook-delivery-id"] as string;
    const topic = req.headers["x-wc-webhook-topic"] as string;

    if (WC_WEBHOOK_SECRET) {
      if (!verifyWebhookSignature(rawBody, signature)) {
        console.error("Invalid webhook signature");
        res.status(401).json({ error: "Invalid signature" });
        return;
      }
    }

    if (deliveryId) {
      const alreadyProcessed = await checkIdempotency(deliveryId);
      if (alreadyProcessed) {
        console.log(`Webhook ${deliveryId} already processed, skipping`);
        res.status(200).json({ message: "Already processed" });
        return;
      }
    }

    const order = JSON.parse(rawBody.toString()) as WooCommerceOrder;

    if (topic === "order.updated" || topic === "order.created") {
      await processOrderUpdate(order);
    }

    if (deliveryId) {
      const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
      await recordWebhookEvent(deliveryId, topic || "unknown", payloadHash);
    }

    res.status(200).json({ message: "Webhook processed successfully" });
  } catch (error) {
    console.error("Error processing WooCommerce webhook:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
