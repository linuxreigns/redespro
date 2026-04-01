import type { Express, Request, Response } from "express";
import crypto from "crypto";

/**
 * Webhook Handler para WooCommerce
 * Procesa eventos de suscripciones para sincronizar con nuestra BD
 * 
 * Eventos soportados:
 * - subscription_created
 * - subscription_renewed
 * - subscription_cancelled
 * - subscription_expired
 * - subscription_on-hold
 */

interface WooCommerceWebhookPayload {
  id: number;
  status: string;
  customer_id: number;
  billing_period: string;
  start_date: string;
  end_date: string;
  next_payment_date?: string;
  cancelled_date?: string;
  expired_date?: string;
  line_items?: Array<{
    product_id: number;
    name: string;
  }>;
}

export function registerWooCommerceWebhookRoutes(app: Express) {
  // Verify webhook signature
  function verifyWebhookSignature(req: Request): boolean {
    const signature = req.headers['x-wc-webhook-signature'] as string;
    const payload = JSON.stringify(req.body);
    const secret = process.env.WC_WEBHOOK_SECRET;

    if (!secret || !signature) {
      console.error('[WooCommerce Webhook] Missing signature or secret');
      return false;
    }

    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(payload);
    const digest = hmac.digest('base64');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(digest)
    );
  }

  // Map WooCommerce product IDs to internal plan names
  function getPlanFromProduct(productId: number): string {
    const PLAN_MAP: Record<number, string> = {
      3387: 'emprende', // Starter Mensual
      3389: 'crece',    // Pro Mensual
      3390: 'emprende', // Starter Anual
      3391: 'crece',    // Pro Anual
      // Agrega más según tus productos
    };

    return PLAN_MAP[productId] || 'emprende';
  }

  // Map WooCommerce status to internal status
  function mapStatus(wooStatus: string): string {
    const statusMap: Record<string, string> = {
      'active': 'active',
      'pending': 'pending',
      'on-hold': 'on_hold',
      'cancelled': 'cancelled',
      'expired': 'expired',
      'switched': 'active',
    };

    return statusMap[wooStatus] || 'pending';
  }

  // Process subscription event
  async function processSubscriptionEvent(
    event: string,
    payload: WooCommerceWebhookPayload
  ) {
    console.log(`[WooCommerce Webhook] Processing ${event} for subscription ${payload.id}`);

    try {
      // Aquí deberías actualizar tu BD local si tienes caché de suscripciones
      // Opcional, ya que la información principal vive en WooCommerce
      
      // Ejemplo:
      // await db.update(subscriptions).set({
      //   status: mapStatus(payload.status),
      //   currentPeriodEnd: payload.end_date ? new Date(payload.end_date) : undefined,
      //   cancelledAt: payload.cancelled_date ? new Date(payload.cancelled_date) : undefined,
      //   endedAt: payload.expired_date ? new Date(payload.expired_date) : undefined,
      // }).where(eq(subscriptions.wooSubscriptionId, payload.id.toString()));

      console.log(`[WooCommerce Webhook] Successfully processed ${event}`);
    } catch (error) {
      console.error(`[WooCommerce Webhook] Error processing ${event}:`, error);
      throw error;
    }
  }

  // Main webhook endpoint
  app.post("/api/webhooks/woocommerce", async (req: Request, res: Response) => {
    const topic = req.headers['x-wc-webhook-topic'] as string;
    const event = topic?.split('/').pop();

    console.log(`[WooCommerce Webhook] Received event: ${event}`);

    // Verify signature
    if (!verifyWebhookSignature(req)) {
      console.error('[WooCommerce Webhook] Invalid signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const payload = req.body as WooCommerceWebhookPayload;

    try {
      switch (event) {
        case 'created':
          await processSubscriptionEvent('subscription_created', payload);
          break;

        case 'updated':
          await processSubscriptionEvent('subscription_updated', payload);
          break;

        case 'cancelled':
          await processSubscriptionEvent('subscription_cancelled', payload);
          break;

        case 'expired':
          await processSubscriptionEvent('subscription_expired', payload);
          break;

        case 'renewed':
          await processSubscriptionEvent('subscription_renewed', payload);
          break;

        case 'switched':
          await processSubscriptionEvent('subscription_switched', payload);
          break;

        default:
          console.log(`[WooCommerce Webhook] Unhandled event: ${event}`);
      }

      res.json({ received: true });
    } catch (error: any) {
      console.error('[WooCommerce Webhook] Processing error:', error);
      res.status(500).json({ error: 'Processing failed' });
    }
  });

  // Test endpoint
  app.get("/api/webhooks/woocommerce/test", (req: Request, res: Response) => {
    res.json({
      status: 'ok',
      message: 'WooCommerce webhook endpoint is working',
      timestamp: new Date().toISOString(),
    });
  });
}
