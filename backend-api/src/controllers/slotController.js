import * as slotService from '../services/slotService.js';
import { success } from '../utils/apiResponse.js';

export async function getSlotsByMachineId(req, res, next) {
  try {
    const machineId = Number.parseInt(req.params.machineId, 10);

    if (Number.isNaN(machineId) || machineId < 1) {
      const err = new Error('Invalid machine id');
      err.statusCode = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    const result = await slotService.getMachineSlotsWithProducts(machineId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
