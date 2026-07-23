import fs from 'fs';
import path from 'path';
import os from 'os';
import ExcelJS from 'exceljs';
import { google } from 'googleapis';
import { getStripe } from '../config/stripe.js';
import { prisma } from '../lib/prisma.js';
import { logger } from '../lib/logger.js';

const GOOGLE_DRIVE_FOLDER_ID = '1diCG-uJmq8K2vXn5SfJhCeup6FqLlLKl';
const FILE_NAME = 'stripe_payouts_report.xlsx';

function getGoogleDriveAuth() {
  const credentialsRaw = process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS;
  if (!credentialsRaw) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_CREDENTIALS is not set in environment');
  }

  let credentials;
  try {
    // Try parsing as JSON first
    credentials = JSON.parse(credentialsRaw);
  } catch (e) {
    // If it fails, try parsing as base64
    credentials = JSON.parse(Buffer.from(credentialsRaw, 'base64').toString('utf8'));
  }

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/drive.file'],
  });

  return google.drive({ version: 'v3', auth });
}

export async function reconcileStripePayouts() {
  logger.info('stripePayoutWorker.reconcileStripePayouts.start', 'Starting Stripe Payouts reconciliation');
  try {
    const stripe = getStripe();
    
    // Fetch payouts from the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const createdQuery = { gte: Math.floor(thirtyDaysAgo.getTime() / 1000) };

    let hasMore = true;
    let startingAfter = undefined;
    let totalChecked = 0;
    let totalUpserted = 0;

    while (hasMore) {
      const payouts = await stripe.payouts.list({
        limit: 100,
        starting_after: startingAfter,
        created: createdQuery
      });

      for (const payout of payouts.data) {
        totalChecked++;
        const dbPayout = await prisma.stripePayout.findUnique({
          where: { stripePayoutId: payout.id }
        });

        const isMissing = !dbPayout;
        const statusMismatch = dbPayout && dbPayout.status !== payout.status;

        if (isMissing || statusMismatch) {
          await prisma.stripePayout.upsert({
            where: { stripePayoutId: payout.id },
            update: {
              amount: payout.amount / 100,
              currency: payout.currency,
              arrivalDate: new Date(payout.arrival_date * 1000),
              status: payout.status,
              method: payout.method,
              syncedAt: new Date()
            },
            create: {
              stripePayoutId: payout.id,
              amount: payout.amount / 100,
              currency: payout.currency,
              arrivalDate: new Date(payout.arrival_date * 1000),
              status: payout.status,
              method: payout.method,
              createdAtStripe: new Date(payout.created * 1000)
            }
          });
          totalUpserted++;
          logger.info('stripePayoutWorker.reconcileStripePayouts.upserted', `Reconciled payout ${payout.id}`, { isMissing, statusMismatch });
        }
      }

      hasMore = payouts.has_more;
      if (hasMore && payouts.data.length > 0) {
        startingAfter = payouts.data[payouts.data.length - 1].id;
      }
    }

    logger.info('stripePayoutWorker.reconcileStripePayouts.success', `Successfully reconciled. Checked: ${totalChecked}, Upserted: ${totalUpserted}`);
    return true;
  } catch (error) {
    logger.error('stripePayoutWorker.reconcileStripePayouts.failed', error.message, { stack: error.stack });
    return false;
  }
}

export async function exportPayoutsToExcel() {
  logger.info('stripePayoutWorker.exportPayoutsToExcel.start', 'Starting Excel export for Stripe Payouts');
  let tempFilePath = '';
  
  try {
    tempFilePath = path.join(os.tmpdir(), `${Date.now()}_${FILE_NAME}`);

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
      filename: tempFilePath,
      useStyles: true,
      useSharedStrings: true
    });
    const worksheet = workbook.addWorksheet('Stripe Payouts');

    worksheet.columns = [
      { header: 'Payout ID', key: 'id', width: 35 },
      { header: 'Arrival Date', key: 'date', width: 15 },
      { header: 'Amount', key: 'amount', width: 15 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Method', key: 'method', width: 15 }
    ];
    worksheet.getRow(1).font = { bold: true };

    let totalPaid = 0;
    let skip = 0;
    const batchSize = 1000;
    let hasMore = true;

    while (hasMore) {
      const payouts = await prisma.stripePayout.findMany({
        orderBy: { arrivalDate: 'desc' },
        skip,
        take: batchSize
      });

      if (payouts.length === 0) {
        hasMore = false;
        break;
      }

      for (const p of payouts) {
        const row = worksheet.addRow({
          id: { 
            text: p.stripePayoutId, 
            hyperlink: `https://dashboard.stripe.com/payouts/${p.stripePayoutId}` 
          },
          date: p.arrivalDate.toISOString().split('T')[0],
          amount: Number(p.amount),
          currency: p.currency.toUpperCase(),
          status: p.status,
          method: p.method
        });
        row.commit();

        if (p.status === 'paid') {
          totalPaid += Number(p.amount);
        }
      }

      skip += batchSize;
    }

    worksheet.addRow([]).commit();
    const summaryRow = worksheet.addRow({
      id: 'TOTAL (Paid)',
      amount: totalPaid
    });
    summaryRow.font = { bold: true };
    summaryRow.commit();
    
    worksheet.commit();
    await workbook.commit();

    const drive = getGoogleDriveAuth();
    
    const res = await drive.files.list({
      q: `name='${FILE_NAME}' and '${GOOGLE_DRIVE_FOLDER_ID}' in parents and trashed=false`,
      fields: 'files(id, webViewLink)',
      spaces: 'drive',
    });

    const existingFile = res.data.files.length > 0 ? res.data.files[0] : null;
    let fileId;

    const media = {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      body: fs.createReadStream(tempFilePath),
    };

    if (existingFile) {
      fileId = existingFile.id;
      logger.info('stripePayoutWorker.exportPayoutsToExcel.updating', `Updating existing file: ${fileId}`);
      await drive.files.update({
        fileId: fileId,
        media: media,
        fields: 'id'
      });
    } else {
      logger.info('stripePayoutWorker.exportPayoutsToExcel.creating', 'Creating new file');
      const createRes = await drive.files.create({
        requestBody: {
          name: FILE_NAME,
          parents: [GOOGLE_DRIVE_FOLDER_ID],
        },
        media: media,
        fields: 'id, webViewLink'
      });
      fileId = createRes.data.id;
    }

    const meta = await prisma.reportMeta.findFirst({
      where: { reportType: 'stripe_payouts' }
    });

    if (meta) {
      await prisma.reportMeta.update({
        where: { id: meta.id },
        data: { driveFileId: fileId, generatedAt: new Date() }
      });
    } else {
      await prisma.reportMeta.create({
        data: {
          reportType: 'stripe_payouts',
          driveFileId: fileId,
          generatedAt: new Date()
        }
      });
    }

    logger.info('stripePayoutWorker.exportPayoutsToExcel.success', 'Excel report successfully uploaded and metadata saved');

  } catch (error) {
    logger.error('stripePayoutWorker.exportPayoutsToExcel.failed', error.message, { stack: error.stack });
  } finally {
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  }
}
