import * as analyticsService from '../services/analyticsService.js';
import { success } from '../utils/apiResponse.js';

export async function getTopProducts(req, res, next) {
  try {
    const result = await analyticsService.getTopProducts({
      limit: req.query.limit,
      startDate: req.query.start_date,
      endDate: req.query.end_date,
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function getProductSales(req, res, next) {
  try {
    const result = await analyticsService.getProductSales({
      productId: req.query.product_id,
      startDate: req.query.start_date,
      endDate: req.query.end_date,
      page: req.query.page,
      limit: req.query.limit,
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}

export async function getRevenue(req, res, next) {
  try {
    const result = await analyticsService.getRevenue({
      startDate: req.query.start_date,
      endDate: req.query.end_date,
      groupBy: req.query.group_by,
    });
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
