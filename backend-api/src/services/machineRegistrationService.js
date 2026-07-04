import crypto from 'crypto';
import { prisma } from '../lib/prisma.js';
import { createError } from '../utils/errors.js';
import { formatMachineAdmin } from '../utils/resolveMachine.js';

const CODE_TTL_HOURS = 24;

function normalizeCode(code) {
  return String(code ?? '').trim().toUpperCase();
}

function generateCodeValue() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const chars = Array.from({ length: 8 }, () => alphabet[crypto.randomInt(alphabet.length)]);
  return `${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

// Worker `expireRegistrationCodesWorker.js` sync สถานะ EXPIRED ลง DB ทุก 5 นาทีอยู่แล้ว
// ฟังก์ชันนี้เก็บไว้เป็น safety net เผื่อโค้ดหมดอายุไปแล้วแต่ worker รอบล่าสุดยังมาไม่ถึง
function isExpired(code) {
  return code.status === 'ACTIVE' && code.expiresAt.getTime() <= Date.now();
}

function formatCode(code) {
  const status = isExpired(code) ? 'EXPIRED' : code.status;
  return {
    id: code.id,
    code: code.code,
    status,
    expires_at: code.expiresAt,
    used_at: code.usedAt,
    created_at: code.createdAt,
    creator: code.creator ? { id: code.creator.id, email: code.creator.email } : null,
  };
}

function formatRequest(request) {
  return {
    id: request.id,
    status: request.status,
    machine_id: request.machineId,
    machine_uuid: request.machine?.uuid ?? null,
    machine_name: request.machineName,
    location: request.location,
    province: request.province,
    latitude: request.latitude == null ? null : Number(request.latitude),
    longitude: request.longitude == null ? null : Number(request.longitude),
    requested_by: request.requestedBy,
    reviewed_at: request.reviewedAt,
    created_at: request.createdAt,
    updated_at: request.updatedAt,
    code: request.code ? formatCode(request.code) : null,
    machine: request.machine ? formatMachineAdmin(request.machine) : null,
    approver: request.approver ? { id: request.approver.id, email: request.approver.email } : null,
  };
}

// registrationService.js
//
// หมายเหตุ: filter ตรง ๆ กับ column `status` ได้แล้ว เพราะ
// `expireRegistrationCodesWorker.js` (รันทุก 5 นาที ผ่าน node-cron) จะคอย
// อัปเดต ACTIVE ที่หมดอายุให้กลายเป็น EXPIRED ใน DB ให้เองอยู่แล้ว
// ไม่ต้องคำนวณสดตอน query อีกต่อไป
export async function listRegistrationCodes({ status, page = 1, limit = 20 } = {}) {
  const skip = (page - 1) * limit;

  const where =
    status && status !== 'ALL' && typeof status === 'string'
      ? { status }
      : {};

  const [rows, total] = await Promise.all([
    prisma.machineRegistrationCode.findMany({
      where,
      include: { creator: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.machineRegistrationCode.count({ where }),
  ]);

  return {
    data: rows.map(formatCode),
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
}

export async function createRegistrationCode(userId) {
  const expiresAt = new Date(Date.now() + CODE_TTL_HOURS * 60 * 60 * 1000);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const row = await prisma.machineRegistrationCode.create({
        data: {
          code: generateCodeValue(),
          expiresAt,
          createdById: userId,
        },
        include: { creator: { select: { id: true, email: true } } },
      });
      return formatCode(row);
    } catch (err) {
      if (err.code !== 'P2002') throw err;
    }
  }

  throw createError('Unable to generate unique registration code', 500, 'CODE_GENERATION_FAILED');
}

export async function deleteRegistrationCode(id) {
  const codeId = Number.parseInt(id, 10);
  if (!Number.isInteger(codeId) || codeId < 1) {
    throw createError('Invalid registration code id', 400, 'VALIDATION_ERROR');
  }

  await prisma.machineRegistrationCode.delete({ where: { id: codeId } });
  return { id: codeId };
}

export async function listRegistrationRequests({ status } = {}) {
  const rows = await prisma.machineRegistrationRequest.findMany({
    where: status && status !== 'ALL' ? { status } : {},
    include: {
      code: true,
      machine: true,
      approver: { select: { id: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return rows.map(formatRequest);
}

export async function getRegistrationRequest(id) {
  const requestId = Number.parseInt(id, 10);
  if (!Number.isInteger(requestId) || requestId < 1) {
    throw createError('Invalid registration request id', 400, 'VALIDATION_ERROR');
  }

  const row = await prisma.machineRegistrationRequest.findUnique({
    where: { id: requestId },
    include: {
      code: true,
      machine: true,
      approver: { select: { id: true, email: true } },
    },
  });

  if (!row) throw createError('Registration request not found', 404, 'REQUEST_NOT_FOUND');
  return formatRequest(row);
}

export async function getPublicRegistrationRequestStatus(id) {
  const requestId = Number.parseInt(id, 10);
  if (!Number.isInteger(requestId) || requestId < 1) {
    throw createError('Invalid registration request id', 400, 'VALIDATION_ERROR');
  }

  const row = await prisma.machineRegistrationRequest.findUnique({
    where: { id: requestId },
    include: { machine: true },
  });

  if (!row) throw createError('Registration request not found', 404, 'REQUEST_NOT_FOUND');

  return {
    id: row.id,
    status: row.status,
    machine_uuid: row.machine.uuid,
    registration_status: row.machine.registrationStatus,
    kiosk_secret: row.status === 'APPROVED' ? row.machine.kioskSecret : null,
  };
}

export async function createRegistrationRequest(payload) {
  const codeValue = normalizeCode(payload.registration_code ?? payload.code);
  if (!codeValue) throw createError('registration_code is required', 400, 'VALIDATION_ERROR');

  const machineUuid = String(payload.machine_uuid ?? payload.machineUuid ?? '').trim();
  if (!machineUuid) throw createError('machine_uuid is required', 400, 'VALIDATION_ERROR');

  const code = await prisma.machineRegistrationCode.findUnique({ where: { code: codeValue } });
  if (!code) throw createError('Registration code not found', 404, 'CODE_NOT_FOUND');
  if (isExpired(code)) {
    await prisma.machineRegistrationCode.update({ where: { id: code.id }, data: { status: 'EXPIRED' } });
    throw createError('Registration code expired', 409, 'CODE_EXPIRED');
  }
  if (code.status !== 'ACTIVE') {
    throw createError('Registration code is not active', 409, 'CODE_NOT_ACTIVE');
  }

  const machine = await prisma.machine.findUnique({ where: { uuid: machineUuid } });
  if (!machine) throw createError('Machine not found', 404, 'MACHINE_NOT_FOUND');
  if (machine.registrationStatus === 'REGISTERED') {
    throw createError('Machine is already registered', 409, 'MACHINE_ALREADY_REGISTERED');
  }

  const existingPending = await prisma.machineRegistrationRequest.findFirst({
    where: { machineId: machine.id, status: 'PENDING' },
  });
  if (existingPending) return getRegistrationRequest(existingPending.id);

  const row = await prisma.machineRegistrationRequest.create({
    data: {
      machineId: machine.id,
      codeId: code.id,
      machineName: String(payload.machine_name ?? payload.machineName ?? machine.name).trim(),
      location: String(payload.location ?? machine.location).trim(),
      province: payload.province ? String(payload.province).trim() : machine.province,
      latitude: payload.latitude ?? machine.latitude,
      longitude: payload.longitude ?? machine.longitude,
      requestedBy: payload.requested_by ?? payload.requestedBy ?? 'kiosk',
    },
    include: {
      code: true,
      machine: true,
      approver: { select: { id: true, email: true } },
    },
  });

  return formatRequest(row);
}

export async function approveRegistrationRequest(id, userId) {
  const requestId = Number.parseInt(id, 10);
  if (!Number.isInteger(requestId) || requestId < 1) {
    throw createError('Invalid registration request id', 400, 'VALIDATION_ERROR');
  }

  const kioskSecret = crypto.randomUUID();

  const result = await prisma.$transaction(async (tx) => {
    const request = await tx.machineRegistrationRequest.findUnique({
      where: { id: requestId },
      include: { code: true, machine: true },
    });

    if (!request) throw createError('Registration request not found', 404, 'REQUEST_NOT_FOUND');
    if (request.status !== 'PENDING') {
      throw createError('Registration request is already reviewed', 409, 'REQUEST_NOT_PENDING');
    }
    if (request.code.status !== 'ACTIVE' || request.code.expiresAt.getTime() <= Date.now()) {
      throw createError('Registration code is not active', 409, 'CODE_NOT_ACTIVE');
    }

    await tx.machine.update({
      where: { id: request.machineId },
      data: {
        registrationStatus: 'REGISTERED',
        kioskSecret,
        name: request.machineName,
        location: request.location,
        province: request.province,
        latitude: request.latitude,
        longitude: request.longitude,
      },
    });

    await tx.machineRegistrationCode.update({
      where: { id: request.codeId },
      data: { status: 'USED', usedAt: new Date() },
    });

    return tx.machineRegistrationRequest.update({
      where: { id: requestId },
      data: { status: 'APPROVED', reviewedById: userId, reviewedAt: new Date() },
      include: {
        code: true,
        machine: true,
        approver: { select: { id: true, email: true } },
      },
    });
  });

  return { ...formatRequest(result), kiosk_secret: kioskSecret };
}

export async function rejectRegistrationRequest(id, userId) {
  const requestId = Number.parseInt(id, 10);
  if (!Number.isInteger(requestId) || requestId < 1) {
    throw createError('Invalid registration request id', 400, 'VALIDATION_ERROR');
  }

  const row = await prisma.machineRegistrationRequest.update({
    where: { id: requestId },
    data: { status: 'REJECTED', reviewedById: userId, reviewedAt: new Date() },
    include: {
      code: true,
      machine: true,
      approver: { select: { id: true, email: true } },
    },
  });

  return formatRequest(row);
}

export async function validateKioskLogin({ machineUuid, kioskSecret }) {
  const machine = await prisma.machine.findUnique({
    where: { uuid: String(machineUuid ?? '').trim() },
  });

  if (!machine || machine.registrationStatus !== 'REGISTERED' || !machine.kioskSecret) {
    throw createError('Invalid kiosk credentials', 401, 'KIOSK_AUTH_INVALID');
  }

  if (machine.kioskSecret !== String(kioskSecret ?? '').trim()) {
    throw createError('Invalid kiosk credentials', 401, 'KIOSK_AUTH_INVALID');
  }

  return machine;
}