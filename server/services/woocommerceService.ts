import WooCommerceRestApi from "@woocommerce/woocommerce-rest-api";
import { PLAN_MAP } from "../../shared/models/auth";

/**
 * WooCommerce Service — Integración con API REST de WooCommerce
 * Gestiona suscripciones y verificación de planes
 */

interface WooCommerceConfig {
  url: string;
  consumerKey: string;
  consumerSecret: string;
  version: "wc/v3";
}

class WooCommerceService {
  private api: WooCommerceRestApi | null = null;
  private initialized = false;
  private lastErrorLogged = 0;
  private lastErrorMessage = "";

  /**
   * Inicializar conexión con WooCommerce
   */
  init() {
    if (this.initialized) return;

    const url = process.env.WC_STORE_URL;
    const consumerKey = process.env.WC_CONSUMER_KEY;
    const consumerSecret = process.env.WC_CONSUMER_SECRET;
    const version: WooCommerceConfig["version"] = 'wc/v3';

    if (!url || !consumerKey || !consumerSecret) {
      console.warn('[WooCommerce] Missing configuration. Subscriptions disabled.');
      return;
    }

    this.api = new WooCommerceRestApi({
      url,
      consumerKey,
      consumerSecret,
      version,
    });

    this.initialized = true;
    console.log('[WooCommerce] Connected to:', url);
  }

  /**
   * Obtener suscripción de usuario por email
   */
  async getSubscriptionByUserEmail(email: string) {
    if (!this.api) {
      throw new Error('WooCommerce not initialized');
    }

    try {
      // Buscar usuario por email
      const customersResponse = await this.api.get('customers', {
        email,
        per_page: 1,
      });

      const customers = customersResponse.data as any[];
      if (!customers || customers.length === 0) {
        return null;
      }

      const customerId = customers[0].id;

      // Buscar suscripciones del cliente
      const subscriptionsResponse = await this.api.get('subscriptions', {
        customer: customerId,
        per_page: 1,
        orderby: 'date',
        order: 'desc',
      });

      const subscriptions = subscriptionsResponse.data as any[];
      if (!subscriptions || subscriptions.length === 0) {
        return null;
      }

      const subscription = subscriptions[0];

      // Mapear estado de WooCommerce a nuestro formato
      const statusMap: Record<string, string> = {
        'active': 'active',
        'pending': 'pending',
        'on-hold': 'on_hold',
        'cancelled': 'cancelled',
        'expired': 'expired',
      };

      // Mapear producto a plan
      const plan = this.getPlanFromProduct(subscription.line_items?.[0]?.product_id);

      return {
        id: subscription.id.toString(),
        wooSubscriptionId: subscription.id.toString(),
        wooCustomerId: customerId.toString(),
        plan,
        status: statusMap[subscription.status] || 'pending',
        billingCycle: this.getBillingCycle(subscription.billing_period),
        currentPeriodStart: subscription.start_date ? new Date(subscription.start_date) : undefined,
        currentPeriodEnd: subscription.end_date ? new Date(subscription.end_date) : undefined,
        nextPaymentDate: subscription.next_payment_date ? new Date(subscription.next_payment_date) : undefined,
        cancelledAt: subscription.cancelled_date ? new Date(subscription.cancelled_date) : undefined,
        endedAt: subscription.expired_date ? new Date(subscription.expired_date) : undefined,
        raw: subscription,
      };
    } catch (error: any) {
      const errMsg = error.response?.data?.code || error.message || "unknown";
      const now = Date.now();
      if (errMsg !== this.lastErrorMessage || now - this.lastErrorLogged > 30000) {
        console.warn(`[WooCommerce] API error: ${errMsg}`);
        this.lastErrorLogged = now;
        this.lastErrorMessage = errMsg;
      }
      return null;
    }
  }

  /**
   * Obtener suscripción por ID de WooCommerce
   */
  async getSubscriptionByWooId(wooSubscriptionId: string) {
    if (!this.api) {
      throw new Error('WooCommerce not initialized');
    }

    try {
      const response = await this.api.get(`subscriptions/${wooSubscriptionId}`);
      const subscription = response.data as any;

      const statusMap: Record<string, string> = {
        'active': 'active',
        'pending': 'pending',
        'on-hold': 'on_hold',
        'cancelled': 'cancelled',
        'expired': 'expired',
      };

      const plan = this.getPlanFromProduct(subscription.line_items?.[0]?.product_id);

      return {
        id: subscription.id.toString(),
        wooSubscriptionId: subscription.id.toString(),
        wooCustomerId: subscription.customer_id.toString(),
        plan,
        status: statusMap[subscription.status] || 'pending',
        billingCycle: this.getBillingCycle(subscription.billing_period),
        currentPeriodStart: subscription.start_date ? new Date(subscription.start_date) : undefined,
        currentPeriodEnd: subscription.end_date ? new Date(subscription.end_date) : undefined,
        nextPaymentDate: subscription.next_payment_date ? new Date(subscription.next_payment_date) : undefined,
        raw: subscription,
      };
    } catch (error: any) {
      const errMsg = error.response?.data?.code || error.message || "unknown";
      const now = Date.now();
      if (errMsg !== this.lastErrorMessage || now - this.lastErrorLogged > 30000) {
        console.warn(`[WooCommerce] API error: ${errMsg}`);
        this.lastErrorLogged = now;
        this.lastErrorMessage = errMsg;
      }
      return null;
    }
  }

  /**
   * Obtener todos los planes disponibles (productos de WooCommerce)
   */
  async getAvailablePlans() {
    if (!this.api) {
      throw new Error('WooCommerce not initialized');
    }

    try {
      // Obtener productos marcados como suscripciones
      const response = await this.api.get('products', {
        type: 'subscription',
        per_page: 100,
      });

      const products = response.data as any[];

      return products.map((product) => ({
        id: product.id.toString(),
        name: product.name,
        description: product.description,
        price: product.price,
        regularPrice: product.regular_price,
        salePrice: product.sale_price,
        billingPeriod: product.subscription_period?.[0] || 'month',
        billingInterval: product.subscription_period_interval || 1,
        trialLength: product.subscription_trial_length || 0,
        trialPeriod: product.subscription_trial_period || 'day',
        signUpFee: product.sign_up_fee,
        oneTimeShipping: product.one_time_shipping,
        downloadable: product.downloadable,
        virtual: product.virtual,
        catalogVisibility: product.catalog_visibility,
        inStock: product.in_stock,
        images: product.images,
        categories: product.categories,
        tags: product.tags,
        attributes: product.attributes,
        raw: product,
      }));
    } catch (error: any) {
      const errMsg = error.response?.data?.code || error.message || "unknown";
      const now = Date.now();
      if (errMsg !== this.lastErrorMessage || now - this.lastErrorLogged > 30000) {
        console.warn(`[WooCommerce] Plans error: ${errMsg}`);
        this.lastErrorLogged = now;
        this.lastErrorMessage = errMsg;
      }
      return [];
    }
  }

  /**
   * Mapear ID de producto a plan interno
   * Uses the canonical PLAN_MAP from shared/models/auth.ts
   */
  private getPlanFromProduct(productId: number): string {
    const planEntry = PLAN_MAP[productId as keyof typeof PLAN_MAP];
    if (!planEntry) {
      console.warn(`[WooCommerce] Unknown product ID: ${productId}, defaulting to 'emprende'`);
      return 'emprende';
    }
    return planEntry.plan;
  }

  /**
   * Obtener ciclo de billing desde WooCommerce
   */
  private getBillingCycle(period: string): string {
    const cycleMap: Record<string, string> = {
      'day': 'daily',
      'week': 'weekly',
      'month': 'monthly',
      'year': 'annual',
    };
    return cycleMap[period] || 'monthly';
  }

  /**
   * Verificar si una suscripción está activa
   */
  isActiveSubscription(subscription: any): boolean {
    return subscription?.status === 'active';
  }

  /**
   * Obtener plan desde una suscripción
   */
  getPlanFromSubscription(subscription: any): string {
    const productId = subscription.line_items?.[0]?.product_id;
    return this.getPlanFromProduct(productId);
  }
}

// Singleton instance
export const wooCommerceService = new WooCommerceService();

// Initialize on module load
wooCommerceService.init();
