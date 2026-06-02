import { Save } from 'lucide-react';
import { useState } from 'react';

const STATUSES = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'];

const THAI_PROVINCES = [
  'กรุงเทพมหานคร',
  'กระบี่',
  'กาญจนบุรี',
  'กาฬสินธุ์',
  'กำแพงเพชร',
  'ขอนแก่น',
  'จันทบุรี',
  'ฉะเชิงเทรา',
  'ชลบุรี',
  'ชัยนาท',
  'ชัยภูมิ',
  'ชุมพร',
  'เชียงราย',
  'เชียงใหม่',
  'ตรัง',
  'ตราด',
  'ตาก',
  'นครนายก',
  'นครปฐม',
  'นครพนม',
  'นครราชสีมา',
  'นครศรีธรรมราช',
  'นครสวรรค์',
  'นนทบุรี',
  'นราธิวาส',
  'น่าน',
  'บึงกาฬ',
  'บุรีรัมย์',
  'ปทุมธานี',
  'ประจวบคีรีขันธ์',
  'ปราจีนบุรี',
  'ปัตตานี',
  'พระนครศรีอยุธยา',
  'พังงา',
  'พัทลุง',
  'พิจิตร',
  'พิษณุโลก',
  'เพชรบุรี',
  'เพชรบูรณ์',
  'แพร่',
  'พะเยา',
  'ภูเก็ต',
  'มหาสารคาม',
  'มุกดาหาร',
  'แม่ฮ่องสอน',
  'ยะลา',
  'ยโสธร',
  'ร้อยเอ็ด',
  'ระนอง',
  'ระยอง',
  'ราชบุรี',
  'ลพบุรี',
  'ลำปาง',
  'ลำพูน',
  'เลย',
  'ศรีสะเกษ',
  'สกลนคร',
  'สงขลา',
  'สตูล',
  'สมุทรปราการ',
  'สมุทรสงคราม',
  'สมุทรสาคร',
  'สระแก้ว',
  'สระบุรี',
  'สิงห์บุรี',
  'สุโขทัย',
  'สุพรรณบุรี',
  'สุราษฎร์ธานี',
  'สุรินทร์',
  'หนองคาย',
  'หนองบัวลำภู',
  'อ่างทอง',
  'อำนาจเจริญ',
  'อุดรธานี',
  'อุตรดิตถ์',
  'อุทัยธานี',
  'อุบลราชธานี',
];

function valueOf(machine, key, fallback = '') {
  if (!machine) return fallback;
  if (machine[key] !== undefined) return machine[key] ?? fallback;
  return machine.telemetry?.[key] ?? fallback;
}

export default function MachineForm({
  initialMachine,
  submitting,
  submitLabel = 'Save',
  onSubmit,
}) {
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
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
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
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
      },
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-cb-secondary/70 bg-white p-5 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-cb-ink">
          Machine name
          <input
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            required
          />
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Service status
          <select
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary bg-white px-3 py-2"
            value={form.status}
            onChange={(e) => update('status', e.target.value)}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>

        <label className="sm:col-span-2 text-sm font-medium text-cb-ink">
          Location
          <input
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.location}
            onChange={(e) => update('location', e.target.value)}
            required
          />
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Province
          <select
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary bg-white px-3 py-2"
            value={form.province}
            onChange={(e) => update('province', e.target.value)}
          >
            <option value="">เลือกจังหวัด</option>
            {THAI_PROVINCES.map((province) => (
              <option key={province} value={province}>
                {province}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Firmware version
          <input
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.firmware_version}
            onChange={(e) => update('firmware_version', e.target.value)}
          />
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Hardware version
          <input
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.hardware_version}
            onChange={(e) => update('hardware_version', e.target.value)}
          />
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Carrier
          <input
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.carrier}
            onChange={(e) => update('carrier', e.target.value)}
          />
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Signal type
          <input
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.signal_type}
            onChange={(e) => update('signal_type', e.target.value)}
          />
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Latitude
          <input
            type="number"
            step="any"
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.latitude}
            onChange={(e) => update('latitude', e.target.value)}
          />
        </label>

        <label className="text-sm font-medium text-cb-ink">
          Longitude
          <input
            type="number"
            step="any"
            className="mt-1 w-full rounded-lg border-2 border-cb-secondary px-3 py-2"
            value={form.longitude}
            onChange={(e) => update('longitude', e.target.value)}
          />
        </label>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          <Save size={16} />
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}