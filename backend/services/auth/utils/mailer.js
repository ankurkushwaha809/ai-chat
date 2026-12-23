import nodemailer from "nodemailer";

const createTransporter = () => {
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

  if (!user || !pass) {
    return null;
  }

  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000
    });
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000
  });
};

const buildEmailLayout = ({ preheader, badge, heading, bodyHtml }) => `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    <title>${heading}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</span>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(15,23,42,0.05);">
            <tr>
              <td style="height:4px;background:linear-gradient(90deg,#4f46e5,#7c3aed,#06b6d4);"></td>
            </tr>
            <tr>
              <td style="padding:28px 32px 12px 32px;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);width:32px;height:32px;border-radius:8px;text-align:center;vertical-align:middle;color:#ffffff;font-weight:700;font-size:15px;">S</td>
                    <td style="padding-left:10px;font-size:17px;font-weight:700;color:#0f172a;letter-spacing:-0.02em;">SmartChat</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 0 32px;">
                <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#eef2ff;color:#4f46e5;font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;">${badge}</span>
                <h1 style="margin:14px 0 8px 0;font-size:22px;font-weight:700;color:#0f172a;letter-spacing:-0.02em;">${heading}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 28px 32px;font-size:14.5px;line-height:1.65;color:#475569;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8;text-align:center;">
                This is an automated security email from <strong style="color:#64748b;">SmartChat</strong>.<br />
                If you did not request this, you can safely ignore this message.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

const buildOtpBox = (otp) => `
<div style="margin:22px 0;padding:18px;border-radius:12px;background-color:#f8fafc;border:1px dashed #cbd5e1;text-align:center;">
  <div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin-bottom:8px;">One-Time Verification Code</div>
  <div style="font-size:32px;font-weight:700;letter-spacing:10px;color:#4f46e5;font-family:'Courier New',monospace;">${otp}</div>
  <div style="font-size:12px;color:#94a3b8;margin-top:8px;">Valid for <strong>10 minutes</strong>. Do not share this code with anyone.</div>
</div>
`;

const parseFromAddress = (from) => {
  const match = String(from || "").match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].replace(/^["']|["']$/g, "").trim() || "SmartChat", email: match[2].trim() };
  }
  return { name: "SmartChat", email: String(from || "").trim() };
};

const sendViaBrevo = async ({ from, to, subject, html }) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return null;

  const sender = parseFromAddress(from);
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json"
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      htmlContent: html
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Brevo API error (${res.status}): ${errText || res.statusText}`);
  }

  return { sent: true, devMode: false, provider: "brevo" };
};

const sendViaResend = async ({ from, to, subject, html }) => {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ from, to: [to], subject, html })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Resend API error (${res.status}): ${errText || res.statusText}`);
  }

  return { sent: true, devMode: false, provider: "resend" };
};

const sendMail = async ({ to, subject, html, fallbackNote }) => {
  const from =
    process.env.SMTP_FROM ||
    `"SmartChat" <${process.env.SMTP_USER || process.env.EMAIL_USER || "no-reply@smartchat.local"}>`;

  // Prefer HTTP email APIs (HTTPS port 443) so email works on hosts like Render Free tier
  // where outbound SMTP ports (25/465/587) are blocked.
  if (process.env.BREVO_API_KEY) {
    return sendViaBrevo({ from, to, subject, html });
  }

  if (process.env.RESEND_API_KEY) {
    return sendViaResend({ from, to, subject, html });
  }

  const transporter = createTransporter();

  if (!transporter) {
    console.warn(`[MAILER DEV MODE] SMTP not configured. ${fallbackNote || subject} -> ${to}`);
    return { sent: false, devMode: true };
  }

  await transporter.sendMail({ from, to, subject, html });
  return { sent: true, devMode: false, provider: "smtp" };
};

export const sendSignupOtpEmail = (to, name, otp) =>
  sendMail({
    to,
    subject: `${otp} is your SmartChat verification code`,
    fallbackNote: `Signup OTP for ${to}: ${otp}`,
    html: buildEmailLayout({
      preheader: `Your SmartChat verification code is ${otp}`,
      badge: "Email Verification",
      heading: "Verify your email address",
      bodyHtml: `
        <p style="margin:0 0 12px 0;">Hi <strong style="color:#0f172a;">${name || "there"}</strong>,</p>
        <p style="margin:0;">Welcome to SmartChat! Use the verification code below to complete your account registration:</p>
        ${buildOtpBox(otp)}
        <p style="margin:0;font-size:13px;color:#64748b;">Once verified, you'll have full access to AI chat, coding, live web search, PDF analysis, and presentations.</p>
      `
    })
  });

export const sendPasswordResetOtpEmail = (to, name, otp) =>
  sendMail({
    to,
    subject: `${otp} is your SmartChat password reset code`,
    fallbackNote: `Password reset OTP for ${to}: ${otp}`,
    html: buildEmailLayout({
      preheader: `Your SmartChat password reset code is ${otp}`,
      badge: "Password Reset",
      heading: "Reset your password",
      bodyHtml: `
        <p style="margin:0 0 12px 0;">Hi <strong style="color:#0f172a;">${name || "there"}</strong>,</p>
        <p style="margin:0;">We received a request to reset your SmartChat password. Enter the code below to choose a new password:</p>
        ${buildOtpBox(otp)}
        <p style="margin:0;font-size:13px;color:#64748b;">If you didn't request a password reset, your account is safe and no changes were made.</p>
      `
    })
  });

export const sendWelcomeEmail = (to, name) =>
  sendMail({
    to,
    subject: "Welcome to SmartChat! Your account is ready",
    fallbackNote: `Welcome email to ${to}`,
    html: buildEmailLayout({
      preheader: "Your SmartChat account has been verified and is ready to use.",
      badge: "Account Verified",
      heading: "Welcome aboard, " + (name || "friend") + "!",
      bodyHtml: `
        <p style="margin:0 0 12px 0;">Your email has been verified and your <strong style="color:#0f172a;">SmartChat</strong> account is now active.</p>
        <p style="margin:0 0 12px 0;">Here's what you can do right away:</p>
        <ul style="margin:0 0 16px 0;padding-left:20px;color:#334155;">
          <li>Ask anything with fast AI chat &amp; live web search</li>
          <li>Generate &amp; preview code artifacts</li>
          <li>Upload PDFs for instant summaries &amp; ATS scoring</li>
          <li>Create professional PowerPoint presentations</li>
        </ul>
        <p style="margin:0;font-size:13px;color:#64748b;">Happy building,<br /><strong style="color:#0f172a;">The SmartChat Team</strong></p>
      `
    })
  });

export const sendLoginAlertEmail = (to, name) => {
  const timestamp = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata"
  }).format(new Date());

  return sendMail({
    to,
    subject: "New sign-in to your SmartChat account",
    fallbackNote: `Login alert for ${to} at ${timestamp}`,
    html: buildEmailLayout({
      preheader: `New sign-in detected on your SmartChat account at ${timestamp} IST.`,
      badge: "Security Notice",
      heading: "New sign-in detected",
      bodyHtml: `
        <p style="margin:0 0 12px 0;">Hi <strong style="color:#0f172a;">${name || "there"}</strong>,</p>
        <p style="margin:0 0 16px 0;">We noticed a successful sign-in to your SmartChat account:</p>
        <div style="margin:0 0 18px 0;padding:14px 16px;border-radius:10px;background-color:#f8fafc;border:1px solid #e2e8f0;font-size:13px;color:#334155;">
          <div><strong>Account:</strong> ${to}</div>
          <div style="margin-top:4px;"><strong>Time:</strong> ${timestamp} IST</div>
        </div>
        <p style="margin:0;font-size:13px;color:#64748b;">If this was you, no action is needed. If not, please reset your password immediately.</p>
      `
    })
  });
};
