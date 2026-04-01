import { Resend } from "resend";
import { db } from "../db";
import { userNotifications, notificationPreferences, type NotificationType, type NotificationCategory } from "../../shared/models/notifications";
import { eq, and, desc } from "drizzle-orm";

/**
 * Notification Service — Servicio de notificaciones
 * 
 * Gestiona notificaciones in-app y por email para los usuarios.
 */

// Initialize Resend (email service)
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const EMAIL_FROM = process.env.EMAIL_FROM || "Redes Pro <onboarding@resend.dev>";

interface NotificationOptions {
  userId: string;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
  metadata?: Record<string, any>;
  sendEmail?: boolean;
  sendPush?: boolean;
}

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export class NotificationService {
  /**
   * Crea y envía una notificación
   */
  async sendNotification(options: NotificationOptions): Promise<void> {
    const {
      userId,
      type,
      category,
      title,
      message,
      actionUrl,
      actionLabel,
      metadata,
      sendEmail = false,
      sendPush = false,
    } = options;

    // Crear notificación in-app
    await this.createInAppNotification({
      userId,
      type,
      category,
      title,
      message,
      actionUrl,
      actionLabel,
      metadata,
      sentViaEmail: sendEmail,
      sentViaPush: sendPush,
    });

    // Enviar email si está habilitado
    if (sendEmail && resend) {
      await this.sendEmailNotification(userId, type, title, message, actionUrl, actionLabel);
    }

    // TODO: Implementar push notifications cuando esté disponible PWA
    if (sendPush) {
      console.log("[NotificationService] Push notifications pending implementation");
    }
  }

  /**
   * Crea una notificación in-app
   */
  private async createInAppNotification(data: {
    userId: string;
    type: NotificationType;
    category: NotificationCategory;
    title: string;
    message: string;
    actionUrl?: string;
    actionLabel?: string;
    metadata?: Record<string, any>;
    sentViaEmail?: boolean;
    sentViaPush?: boolean;
  }): Promise<void> {
    try {
      await db.insert(userNotifications).values({
        userId: data.userId,
        type: data.type,
        category: data.category,
        title: data.title,
        message: data.message,
        actionUrl: data.actionUrl,
        actionLabel: data.actionLabel,
        metadata: data.metadata,
        sentViaEmail: data.sentViaEmail || false,
        sentViaPush: data.sentViaPush || false,
      });
    } catch (error) {
      console.error("[NotificationService] Error creating in-app notification:", error);
    }
  }

  /**
   * Envía notificación por email
   */
  private async sendEmailNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    actionUrl?: string,
    actionLabel?: string
  ): Promise<void> {
    try {
      // Obtener email del usuario (necesitamos importar users table)
      const { users } = await import("../../shared/models/auth");
      const [user] = await db
        .select({ email: users.email, firstName: users.firstName })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user?.email) {
        console.warn("[NotificationService] User email not found:", userId);
        return;
      }

      const template = this.getEmailTemplate(type, title, message, actionUrl, actionLabel, user.firstName || "usuario");

      await resend?.emails.send({
        from: EMAIL_FROM,
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });

      console.log(`[NotificationService] Email sent to ${user.email} for notification type: ${type}`);
    } catch (error) {
      console.error("[NotificationService] Error sending email:", error);
    }
  }

  /**
   * Obtiene plantilla de email según tipo de notificación
   */
  private getEmailTemplate(
    type: NotificationType,
    title: string,
    message: string,
    actionUrl?: string,
    actionLabel?: string,
    userName?: string
  ): EmailTemplate {
    const baseSubject = title;
    
    const actionButtonHtml = actionUrl && actionLabel
      ? `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
          <tr>
            <td align="center" style="border-radius: 6px;" bgcolor="#1e3a8a">
              <a href="${actionUrl}" target="_blank" style="font-size: 16px; font-family: Helvetica, Arial, sans-serif; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 6px; border: 1px solid #1e3a8a; display: inline-block; font-weight: bold;">
                ${actionLabel}
              </a>
            </td>
          </tr>
        </table>`
      : "";

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>${baseSubject}</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f3f4f6;">
          <table role="presentation" style="width: 100%; border-collapse: collapse;">
            <tr>
              <td align="center" style="padding: 40px 0;">
                <table role="presentation" style="width: 600px; border-collapse: collapse; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                  <tr>
                    <td style="background-color: #1e3a8a; padding: 30px; text-align: center;">
                      <h1 style="margin: 0; color: #ffffff; font-size: 24px;">${userName ? `¡Hola, ${userName}!` : "¡Hola!"}</h1>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 40px 30px;">
                      <h2 style="margin: 0 0 20px 0; color: #1f2937; font-size: 20px;">${title}</h2>
                      <p style="margin: 0 0 20px 0; color: #4b5563; font-size: 16px; line-height: 1.6;">${message}</p>
                      ${actionButtonHtml}
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #f9fafb; padding: 20px 30px; text-align: center; border-top: 1px solid #e5e7eb;">
                      <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">Redes Pro — Tu asistente de marketing con IA</p>
                      <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                        <a href="https://redespro.com/configuracion/notificaciones" style="color: #6b7280; text-decoration: underline;">Configurar notificaciones</a>
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    const text = `
      ${userName ? `¡Hola, ${userName}!` : "¡Hola!"}
      
      ${title}
      
      ${message}
      
      ${actionUrl ? `${actionLabel}: ${actionUrl}` : ""}
      
      ---
      Redes Pro — Tu asistente de marketing con IA
      Configurar notificaciones: https://redespro.com/configuracion/notificaciones
    `;

    return {
      subject: `[Redes Pro] ${baseSubject}`,
      html,
      text,
    };
  }

  /**
   * Obtiene notificaciones de un usuario
   */
  async getUserNotifications(
    userId: string,
    options?: {
      limit?: number;
      unreadOnly?: boolean;
      category?: NotificationCategory;
    }
  ): Promise<any[]> {
    const { limit = 50, unreadOnly = false, category } = options || {};

    let query = db
      .select()
      .from(userNotifications)
      .where(eq(userNotifications.userId, userId));

    if (unreadOnly) {
      query = db
        .select()
        .from(userNotifications)
        .where(
          and(
            eq(userNotifications.userId, userId),
            eq(userNotifications.isRead, false)
          )
        );
    }

    if (category) {
      query = db
        .select()
        .from(userNotifications)
        .where(
          and(
            eq(userNotifications.userId, userId),
            eq(userNotifications.category, category)
          )
        );
    }

    const notifications = await query
      .orderBy(desc(userNotifications.createdAt))
      .limit(limit);

    return notifications;
  }

  /**
   * Marca notificación como leída
   */
  async markAsRead(notificationId: string, userId: string): Promise<void> {
    try {
      await db
        .update(userNotifications)
        .set({
          isRead: true,
          readAt: new Date(),
        })
        .where(
          and(
            eq(userNotifications.id, notificationId),
            eq(userNotifications.userId, userId)
          )
        );
    } catch (error) {
      console.error("[NotificationService] Error marking notification as read:", error);
    }
  }

  /**
   * Marca todas las notificaciones como leídas
   */
  async markAllAsRead(userId: string): Promise<void> {
    try {
      await db
        .update(userNotifications)
        .set({
          isRead: true,
          readAt: new Date(),
        })
        .where(
          and(
            eq(userNotifications.userId, userId),
            eq(userNotifications.isRead, false)
          )
        );
    } catch (error) {
      console.error("[NotificationService] Error marking all as read:", error);
    }
  }

  /**
   * Archiva una notificación
   */
  async archiveNotification(notificationId: string, userId: string): Promise<void> {
    try {
      await db
        .update(userNotifications)
        .set({
          isArchived: true,
          archivedAt: new Date(),
        })
        .where(
          and(
            eq(userNotifications.id, notificationId),
            eq(userNotifications.userId, userId)
          )
        );
    } catch (error) {
      console.error("[NotificationService] Error archiving notification:", error);
    }
  }

  /**
   * Obtiene preferencias de notificación de un usuario
   */
  async getPreferences(userId: string): Promise<any | null> {
    try {
      const [prefs] = await db
        .select()
        .from(notificationPreferences)
        .where(eq(notificationPreferences.userId, userId))
        .limit(1);

      return prefs || null;
    } catch (error) {
      console.error("[NotificationService] Error getting preferences:", error);
      return null;
    }
  }

  /**
   * Actualiza preferencias de notificación
   */
  async updatePreferences(
    userId: string,
    preferences: Partial<{
      emailEnabled: boolean;
      pushEnabled: boolean;
      marketingPostsPublished: boolean;
      marketingCampaigns: boolean;
      marketingTips: boolean;
      performanceReports: boolean;
      performanceAlerts: boolean;
      performanceMilestones: boolean;
      systemUpdates: boolean;
      systemSecurity: boolean;
      systemBilling: boolean;
      reminderPostScheduled: boolean;
      reminderStrategyReview: boolean;
      reminderIncompleteSetup: boolean;
      digestFrequency: string;
    }>
  ): Promise<void> {
    try {
      const existing = await this.getPreferences(userId);

      if (existing) {
        await db
          .update(notificationPreferences)
          .set({
            ...preferences,
            updatedAt: new Date(),
          })
          .where(eq(notificationPreferences.userId, userId));
      } else {
        await db.insert(notificationPreferences).values({
          userId,
          ...preferences,
        });
      }
    } catch (error) {
      console.error("[NotificationService] Error updating preferences:", error);
    }
  }

  /**
   * Verifica si el usuario quiere recibir un tipo específico de notificación
   */
  async shouldSendNotification(
    userId: string,
    type: NotificationType,
    channel: "email" | "push" | "in-app"
  ): Promise<boolean> {
    const prefs = await this.getPreferences(userId);

    if (!prefs) {
      // Si no hay preferencias, permitir por defecto
      return channel === "in-app" || channel === "email";
    }

    // Verificar canal
    if (channel === "email" && !prefs.emailEnabled) return false;
    if (channel === "push" && !prefs.pushEnabled) return false;

    // Verificar tipo específico
    const typeMapping: Record<string, keyof typeof prefs> = {
      // Marketing
      post_published: "marketingPostsPublished",
      campaign_started: "marketingCampaigns",
      campaign_ended: "marketingCampaigns",
      content_idea_ready: "marketingPostsPublished",
      strategy_generated: "marketingPostsPublished",
      
      // Performance
      weekly_report_ready: "performanceReports",
      monthly_report_ready: "performanceReports",
      milestone_reached: "performanceMilestones",
      performance_alert: "performanceAlerts",
      optimization_ready: "performanceReports",
      
      // System
      welcome: "systemUpdates",
      onboarding_complete: "systemUpdates",
      subscription_renewed: "systemBilling",
      subscription_expiring: "systemBilling",
      feature_announcement: "systemUpdates",
      security_alert: "systemSecurity",
      
      // Reminder
      post_scheduled_reminder: "reminderPostScheduled",
      strategy_review_reminder: "reminderStrategyReview",
      incomplete_setup_reminder: "reminderIncompleteSetup",
      connect_social_reminder: "reminderIncompleteSetup",
    };

    const prefKey = typeMapping[type];
    if (prefKey && typeof prefs[prefKey] === "boolean") {
      return prefs[prefKey] as boolean;
    }

    return true;
  }
}

// Singleton instance
export const notificationService = new NotificationService();
