import { Save } from 'lucide-react';
import { useState } from 'react';

const STATUSES = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'];

function valueOf(machine, key, fallback = '') {
  if (!machine) return fallback;
  if (machine[key] !== undefined) return machine[key] ?? fallback;
  return machine.telemetry?.[key] ?? fallback;
}

export default function MachineForm({ initialMachine, submitting, submitLabel = 'Save', onSubmit }) {
  const [initial] = useState(() => ({
    name: valueOf(initialMachine, 'name'),
    location: valueOf(initialMachine, 'location'),
    status: valueOf(initialMachine, 'service_status', 'ACTIVE'),
    province: valueOf(initialMachine, 'province'),
    firmware_version: valueOf(initialMachine, 'firmware_version'),
    hardware_version: valueOf(initialMachine, 'hardware_version'),
    carrier: valueOf(initialMachine, 'carrier'),
    signal_type: valueOf(initialMachine, 'signal_type'),
    latitude: valueOf(initialMachine, 'latitude'),
    longitude: valueOf(initialMachine, 'longitude'),
  }));
  const [form, setForm] = useState(initial);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      name: form.name,
      location: form.location,
      status: form.status,
      telemetry: {
        province: form.province,
        firmware_version: form.firmware_version,
        hardware_version: form.hardware_version,
        carrier: form.carrier,
        signal_type: form.signal_type,
        latitude: form.latitude === '' ? null : form.latitude,
        longitude: form.longitude === '' ? null : form.longitude,
      },
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-cb-secondary/70 bg-white p-5 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-cb-ink">
          Machine name
          <input className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2" value={form.name} onChange={(e) => update('name', e.target.value)} required />
        </label>
        <label className="text-sm font-medium text-cb-ink">
          Service status
          <select className="mt-1 w-full rounded-lg border-2 border-cb-secondary bg-white px-3 py-2" value={form.status} onChange={(e) => update('status', e.target.value)}>
            {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <label className="sm:col-span-2 text-sm font-medium text-cb-ink">
          Location
          <input className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2" value={form.location} onChange={(e) => update('location', e.target.value)} required />
        </label>
        {[
          ['province', 'Province'],
          ['firmware_version', 'Firmware version'],
          ['hardware_version', 'Hardware version'],
          ['carrier', 'Carrier'],
          ['signal_type', 'Signal type'],
          ['latitude', 'Latitude'],
          ['longitude', 'Longitude'],
        ].map(([field, label]) => (
          <label key={field} className="text-sm font-medium text-cb-ink">
            {label}
            <input className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2" value={form[field]} onChange={(e) => update(field, e.target.value)} />
          </label>
        ))}
      </div>
      <div className="mt-5 flex justify-end">
        <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
          <Save size={16} />
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
