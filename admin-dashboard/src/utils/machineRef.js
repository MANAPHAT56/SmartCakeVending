/** SSE / live state key — prefer public uuid from enriched payloads. */
export function sseMachineKey(data) {
  return data.machine_uuid ?? (data.machineId != null ? String(data.machineId) : '');
}

export function machinePath(machine) {
  return machine.machine_uuid;
}
