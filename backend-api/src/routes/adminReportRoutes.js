import express from 'express';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';
import ExcelJS from 'exceljs';
import { reconcileStripePayouts } from '../workers/stripePayoutWorker.js';

const router = express.Router();

function formatReportTimestamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

router.get('/stripe-payouts/download', requireAdmin, async (req, res, next) => {
  try {
    await reconcileStripePayouts();
    const payouts = await prisma.stripePayout.findMany({
      orderBy: { arrivalDate: 'desc' }
    });

    if (payouts.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Stripe Payouts');

    worksheet.columns = [
      { header: 'Payout ID', key: 'stripePayoutId', width: 35 },
      { header: 'Arrival Date', key: 'arrivalDate', width: 15 },
      { header: 'Amount', key: 'amount', width: 15 },
      { header: 'Currency', key: 'currency', width: 10 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Method', key: 'method', width: 15 },
    ];
    worksheet.getRow(1).font = { bold: true };

    let totalPaid = 0;
    for (const payout of payouts) {
      const amount = Number(payout.amount);
      worksheet.addRow({
        stripePayoutId: payout.stripePayoutId,
        arrivalDate: payout.arrivalDate.toISOString().split('T')[0],
        amount,
        currency: payout.currency.toUpperCase(),
        status: payout.status,
        method: payout.method,
      });

      if (payout.status === 'paid') {
        totalPaid += amount;
      }
    }

    worksheet.addRow({});
    const totalRow = worksheet.addRow({
      stripePayoutId: 'TOTAL (Paid)',
      amount: totalPaid,
    });
    totalRow.font = { bold: true };

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="stripe_payouts_report_${formatReportTimestamp()}.xlsx"`,
    );
    res.send(Buffer.from(buffer));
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
    res.json({ success: true, data: { data: payouts } });
  } catch (error) {
    next(createError(error.message, 500, 'REPORT_VIEW_ERROR'));
  }
});

export default router;
