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
export async function getMachineById(req, res, next) {
  try {
    const machineId = Number.parseInt(req.params.machineId, 10);

    if (Number.isNaN(machineId) || machineId < 1) {
      const err = new Error('Invalid machine id');
      err.statusCode = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const result = await machineService.getMachineById(machineId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}