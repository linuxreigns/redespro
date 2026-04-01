import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const FROM_EMAIL = process.env.EMAIL_FROM || "Redes Pro <onboarding@resend.dev>";

export interface EmailService {
  sendVerificationEmail(to: string, token: string, firstName?: string | null): Promise<void>;
  sendPasswordResetEmail(to: string, token: string, firstName?: string | null): Promise<void>;
  sendWelcomeEmail(to: string, firstName?: string | null): Promise<void>;
}

function getBaseUrl(): string {
  return process.env.PUBLIC_DOMAIN || `http://localhost:${process.env.PORT || 5000}`;
}

export const emailService: EmailService = {
  async sendVerificationEmail(to: string, token: string, firstName?: string | null): Promise<void> {
    if (!resend) {
      console.warn("[Email] Resend not configured, skipping verification email");
      console.log(`[Email] Verification token for ${to}: ${token}`);
      return;
    }

    const verificationUrl = `${getBaseUrl()}/api/auth/verify-email?token=${token}`;
    const name = firstName || "usuario";

    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: [to],
        subject: "Verifica tu email - Redes Pro",
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Verifica tu email</title>
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0; font-size: 28px;">¡Bienvenido a Redes Pro!</h1>
              </div>
              <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                <h2 style="color: #333; margin-top: 0;">Hola ${name},</h2>
                <p>Gracias por registrarte en Redes Pro. Para completar tu registro, por favor verifica tu email haciendo clic en el botón de abajo:</p>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${verificationUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Verificar mi email</a>
                </div>
                <p>O copia y pega este enlace en tu navegador:</p>
                <p style="background: #f0f0f0; padding: 10px; border-radius: 5px; word-break: break-all; font-size: 14px;">${verificationUrl}</p>
                <p style="color: #666; font-size: 14px; margin-top: 30px;">Este enlace expirará en 24 horas.</p>
                <p style="color: #666; font-size: 14px;">Si no creaste esta cuenta, puedes ignorar este email.</p>
              </div>
              <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
                <p>© ${new Date().getFullYear()} Redes Pro. Todos los derechos reservados.</p>
              </div>
            </body>
          </html>
        `,
        text: `
          ¡Bienvenido a Redes Pro!
          
          Hola ${name},
          
          Gracias por registrarte en Redes Pro. Para completar tu registro, por favor verifica tu email haciendo clic en el siguiente enlace:
          
          ${verificationUrl}
          
          Este enlace expirará en 24 horas.
          
          Si no creaste esta cuenta, puedes ignorar este email.
          
          © ${new Date().getFullYear()} Redes Pro
        `,
      });

      console.log(`[Email] Verification email sent to ${to}`);
    } catch (error) {
      console.error("[Email] Error sending verification email:", error);
      throw new Error("Error al enviar email de verificación");
    }
  },

  async sendPasswordResetEmail(to: string, token: string, firstName?: string | null): Promise<void> {
    if (!resend) {
      console.warn("[Email] Resend not configured, skipping password reset email");
      console.log(`[Email] Password reset token for ${to}: ${token}`);
      return;
    }

    const resetUrl = `${getBaseUrl()}/api/auth/reset-password?token=${token}`;
    const name = firstName || "usuario";

    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: [to],
        subject: "Restablecer tu contraseña - Redes Pro",
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Restablecer contraseña</title>
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0; font-size: 28px;">Restablecer contraseña</h1>
              </div>
              <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                <h2 style="color: #333; margin-top: 0;">Hola ${name},</h2>
                <p>Recibimos una solicitud para restablecer tu contraseña. Haz clic en el botón de abajo para crear una nueva contraseña:</p>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${resetUrl}" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Restablecer contraseña</a>
                </div>
                <p>O copia y pega este enlace en tu navegador:</p>
                <p style="background: #f0f0f0; padding: 10px; border-radius: 5px; word-break: break-all; font-size: 14px;">${resetUrl}</p>
                <p style="color: #666; font-size: 14px; margin-top: 30px;">Este enlace expirará en 1 hora.</p>
                <p style="color: #666; font-size: 14px;">Si no solicitaste este cambio, puedes ignorar este email. Tu contraseña no será modificada.</p>
              </div>
              <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
                <p>© ${new Date().getFullYear()} Redes Pro. Todos los derechos reservados.</p>
              </div>
            </body>
          </html>
        `,
        text: `
          Restablecer contraseña
          
          Hola ${name},
          
          Recibimos una solicitud para restablecer tu contraseña. Haz clic en el siguiente enlace para crear una nueva contraseña:
          
          ${resetUrl}
          
          Este enlace expirará en 1 hora.
          
          Si no solicitaste este cambio, puedes ignorar este email.
          
          © ${new Date().getFullYear()} Redes Pro
        `,
      });

      console.log(`[Email] Password reset email sent to ${to}`);
    } catch (error) {
      console.error("[Email] Error sending password reset email:", error);
      throw new Error("Error al enviar email de restablecimiento");
    }
  },

  async sendWelcomeEmail(to: string, firstName?: string | null): Promise<void> {
    if (!resend) {
      console.warn("[Email] Resend not configured, skipping welcome email");
      return;
    }

    const name = firstName || "usuario";
    const dashboardUrl = `${getBaseUrl()}/dashboard`;

    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: [to],
        subject: "¡Tu cuenta está lista! - Redes Pro",
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>¡Bienvenido!</title>
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
              <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0; font-size: 28px;">¡Todo listo!</h1>
              </div>
              <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                <h2 style="color: #333; margin-top: 0;">¡Hola ${name}!</h2>
                <p>Tu email ha sido verificado exitosamente. Ya puedes comenzar a usar Redes Pro para gestionar tus redes sociales.</p>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${dashboardUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Ir al Dashboard</a>
                </div>
                <h3 style="color: #333; margin-top: 30px;">¿Qué puedes hacer ahora?</h3>
                <ul style="color: #666;">
                  <li>Conectar tus cuentas de Instagram y Facebook</li>
                  <li>Generar contenido con IA</li>
                  <li>Programar publicaciones</li>
                  <li>Ver análisis y métricas</li>
                </ul>
                <p style="color: #666; font-size: 14px; margin-top: 30px;">Tienes 30 días de prueba gratuita. ¡Aprovecha al máximo tu periodo de prueba!</p>
              </div>
              <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
                <p>© ${new Date().getFullYear()} Redes Pro. Todos los derechos reservados.</p>
              </div>
            </body>
          </html>
        `,
        text: `
          ¡Todo listo!
          
          ¡Hola ${name}!
          
          Tu email ha sido verificado exitosamente. Ya puedes comenzar a usar Redes Pro.
          
          Visita tu dashboard: ${dashboardUrl}
          
          ¡Tienes 30 días de prueba gratuita!
          
          © ${new Date().getFullYear()} Redes Pro
        `,
      });

      console.log(`[Email] Welcome email sent to ${to}`);
    } catch (error) {
      console.error("[Email] Error sending welcome email:", error);
    }
  },
};
