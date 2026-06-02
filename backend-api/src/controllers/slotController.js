import * as slotService from '../services/slotService.js';
import { resolveMachineRef } from '../utils/resolveMachine.js';
import { success } from '../utils/apiResponse.js';

export async function getSlotsByMachineId(req, res, next) {
  try {
    const { id: machineId } = await resolveMachineRef(req.params.machineId);
    const result = await slotService.getMachineSlotsWithProducts(machineId);
    return success(res, result);
  } catch (err) {
    next(err);
  }
}
