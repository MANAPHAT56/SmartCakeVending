import * as machineService from '../services/machineService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';

export async function getMachineById(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const result = await machineService.getMachineById(machineId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
