import express from 'express';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';
import { google } from 'googleapis';
import { reconcileStripePayouts, exportPayoutsToExcel } from '../workers/stripePayoutWorker.js';

const router = express.Router();

function getGoogleDriveAuth() {
  const credentialsRaw = process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS;
  if (!credentialsRaw) throw new Error('GOOGLE_SERVICE_ACCOUNT_CREDENTIALS is not set');

  let credentials;
  try {
    credentials = JSON.parse(credentialsRaw);
  } catch (e) {
    credentials = JSON.parse(Buffer.from(credentialsRaw, 'base64').toString('utf8'));
  }

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
  });

  return google.drive({ version: 'v3', auth });
}

router.get('/stripe-payouts/download', requireAdmin, async (req, res, next) => {
  try {
    await reconcileStripePayouts();
    await exportPayoutsToExcel();
    const meta = await prisma.reportMeta.findFirst({
      where: { reportType: 'stripe_payouts' },
      orderBy: { generatedAt: 'desc' }
    });

    if (!meta || !meta.driveFileId) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const drive = getGoogleDriveAuth();
    const driveRes = await drive.files.get(
      { fileId: meta.driveFileId, alt: 'media' },
      { responseType: 'stream' }
    );

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="stripe_payouts_report.xlsx"');

    driveRes.data
      .on('end', () => {})
      .on('error', err => {
        console.error('Error downloading file.', err);
        res.status(500).end();
      })
      .pipe(res);
  } catch (error) {
    next(createError(error.message, 500, 'REPORT_DOWNLOAD_ERROR'));
  }
});

router.get('/stripe-payouts/view', requireAdmin, async (req, res, next) => {
  try {
    await reconcileStripePayouts();
    const payouts = await prisma.stripePayout.findMany({
      orderBy: { arrivalDate: 'desc' }
    });
    res.json({ success: true, data: payouts });
  } catch (error) {
    next(createError(error.message, 500, 'REPORT_VIEW_ERROR'));
  }
});

export default router;
