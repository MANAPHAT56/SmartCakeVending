import * as machineService from '../services/machineService.js';
import { success } from '../utils/apiResponse.js';

export async function listMachines(req, res, next) {
  try {
    const result = await machineService.listMachines();
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
