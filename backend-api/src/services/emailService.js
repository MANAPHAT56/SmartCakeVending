import { Resend } from 'resend';
import { logger } from '../lib/logger.js';

let resendClient = null;

function getResendClient() {
  if (resendClient) return resendClient;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn('emailService.no_api_key', 'RESEND_API_KEY is not configured');
    return null;
  }
  resendClient = new Resend(apiKey);
  return resendClient;
}

function getRecipientEmails() {
  const emailsRaw = process.env.PAYOUT_NOTIFICATION_EMAILS;
  if (!emailsRaw) return [];
  return emailsRaw.split(',').map((e) => e.trim()).filter((e) => e.length > 0);
}

function formatAmount(amount, currency) {
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'decimal',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatter.format(amount)} ${currency.toUpperCase()}`;
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function generatePayoutEmailHtml(type, payoutData) {
  const isPaid = type === 'payout.paid';
  
  const headerColor = isPaid ? '#4FBF60' : '#D63838'; // Emerald vs Red
  const icon = isPaid ? '✅' : '⚠️';
  const titleText = isPaid ? 'เงินเข้าบัญชีแล้ว' : 'การโอนเงินล้มเหลว';
  
  const amountStr = formatAmount(payoutData.amount, payoutData.currency);
  const dateStr = formatDate(payoutData.arrivalDate);
  const payoutUrl = `https://dashboard.stripe.com/payouts/${payoutData.payoutId}`;

  const failureMessageHtml = !isPaid && payoutData.failureMessage 
    ? `
      <tr>
        <td style="padding-bottom: 12px;">
          <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFECEC; border-left: 4px solid #D63838; padding: 12px; border-radius: 4px;">
            <tr>
              <td style="font-size: 14px; color: #D63838; font-family: Arial, sans-serif;">
                <strong>สาเหตุ:</strong> ${payoutData.failureMessage}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    ` : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${titleText}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F7F9FA; font-family: Arial, Helvetica, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #F7F9FA; padding: 20px 0;">
    <tr>
      <td align="center">
        <!-- Main Container -->
        <table width="100%" max-width="600" cellpadding="0" cellspacing="0" border="0" style="background-color: #FFFFFF; max-width: 600px; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); margin: 0 auto;">
          
          <!-- Header -->
          <tr>
            <td align="center" style="background-color: ${headerColor}; padding: 30px 20px;">
              <h1 style="margin: 0; color: #FFFFFF; font-size: 24px; font-weight: bold;">
                ${icon} ${titleText}
              </h1>
            </td>
          </tr>
          
          <!-- Body -->
          <tr>
            <td style="padding: 30px 40px;">
              
              <!-- Amount Highlight -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" style="padding-bottom: 25px; border-bottom: 1px solid #EAEAEA;">
                    <p style="margin: 0; font-size: 14px; color: #666666; text-transform: uppercase; letter-spacing: 1px;">จำนวนเงิน</p>
                    <h2 style="margin: 5px 0 0 0; font-size: 36px; color: #333333;">${amountStr}</h2>
                  </td>
                </tr>
              </table>

              <!-- Details Table -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 25px;">
                ${failureMessageHtml}
                <tr>
                  <td width="40%" style="padding: 10px 0; font-size: 14px; color: #666666; border-bottom: 1px solid #F0F0F0;">วันที่โอน:</td>
                  <td width="60%" style="padding: 10px 0; font-size: 14px; color: #333333; font-weight: bold; border-bottom: 1px solid #F0F0F0; text-align: right;">${dateStr}</td>
                </tr>
                <tr>
                  <td width="40%" style="padding: 10px 0; font-size: 14px; color: #666666; border-bottom: 1px solid #F0F0F0;">Payout ID:</td>
                  <td width="60%" style="padding: 10px 0; font-size: 14px; color: #333333; font-weight: bold; border-bottom: 1px solid #F0F0F0; text-align: right;">${payoutData.payoutId}</td>
                </tr>
                <tr>
                  <td width="40%" style="padding: 10px 0; font-size: 14px; color: #666666; border-bottom: 1px solid #F0F0F0;">วิธีการโอน:</td>
                  <td width="60%" style="padding: 10px 0; font-size: 14px; color: #333333; font-weight: bold; border-bottom: 1px solid #F0F0F0; text-align: right;">${payoutData.method}</td>
                </tr>
                <tr>
                  <td width="40%" style="padding: 10px 0; font-size: 14px; color: #666666; border-bottom: 1px solid #F0F0F0;">สถานะ:</td>
                  <td width="60%" style="padding: 10px 0; font-size: 14px; color: ${headerColor}; font-weight: bold; border-bottom: 1px solid #F0F0F0; text-align: right; text-transform: uppercase;">${payoutData.status}</td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 35px;">
                <tr>
                  <td align="center">
                    <a href="${payoutUrl}" target="_blank" style="display: inline-block; padding: 14px 28px; background-color: #000000; color: #FFFFFF; text-decoration: none; font-size: 16px; font-weight: bold; border-radius: 6px;">
                      ดูรายละเอียดใน Stripe
                    </a>
                  </td>
                </tr>
              </table>
              
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #F9F9F9; padding: 20px; border-top: 1px solid #EAEAEA;">
              <p style="margin: 0; font-size: 12px; color: #999999;">
                อีเมลฉบับนี้ส่งโดยอัตโนมัติจากระบบ กรุณาอย่าตอบกลับ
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
}

export async function sendPayoutNotificationEmail(type, payoutData) {
  try {
    const recipients = getRecipientEmails();
    if (recipients.length === 0) {
      logger.info('emailService.payout_notification.skipped', 'No payout notification emails configured');
      return false;
    }

    const resend = getResendClient();
    if (!resend) return false;

    const isPaid = type === 'payout.paid';
    const amountStr = formatAmount(payoutData.amount, payoutData.currency);
    const subject = isPaid 
      ? `✅ เงินเข้าบัญชีแล้ว - ${amountStr}` 
      : `⚠️ การโอนเงินล้มเหลว - Payout ${payoutData.payoutId}`;

    const html = generatePayoutEmailHtml(type, payoutData);

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM || 'CakeBin System <noreply@banklongcake.co>',
      to: recipients,
      subject: subject,
      html: html,
    });

    if (error) {
      logger.error('emailService.payout_notification.failed', 'Failed to send payout email', { error });
      return false;
    }

    logger.info('emailService.payout_notification.success', 'Payout email sent successfully', { 
      message_id: data?.id,
      recipients 
    });
    return true;
  } catch (err) {
    logger.error('emailService.payout_notification.error', 'Exception during email send', { message: err.message });
    return false;
  }
}
