import { success } from '../utils/apiResponse.js';
import * as registrationService from '../services/machineRegistrationService.js';
import { signKioskCookie, kioskCookieOptions } from '../middleware/kioskAuthMiddleware.js';

export async function listRegistrationCodes(req, res, next) {
  try {
    const { status, page, limit } = req.query;
    return success(res, await registrationService.listRegistrationCodes({
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    }));
  } catch (err) {
    next(err);
  }
}

export async function createRegistrationCode(req, res, next) {
  try {
    return success(res, {
      code: await registrationService.createRegistrationCode(req.user.id),
    }, 201);
  } catch (err) {
    next(err);
  }
}

export async function deleteRegistrationCode(req, res, next) {
  try {
    return success(res, await registrationService.deleteRegistrationCode(req.params.id));
  } catch (err) {
    next(err);
  }
}

export async function listRegistrationRequests(req, res, next) {
  try {
    return success(res, {
      data: await registrationService.listRegistrationRequests({ status: req.query.status }),
    });
  } catch (err) {
    next(err);
  }
}

export async function getRegistrationRequest(req, res, next) {
  try {
    return success(res, {
      request: await registrationService.getRegistrationRequest(req.params.id),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicRegistrationRequestStatus(req, res, next) {
  try {
    return success(res, {
      request: await registrationService.getPublicRegistrationRequestStatus(req.params.id),
    });
  } catch (err) {
    next(err);
  }
}

export async function createRegistrationRequest(req, res, next) {
  try {
    return success(res, {
      request: await registrationService.createRegistrationRequest(req.body),
    }, 201);
  } catch (err) {
    next(err);
  }
}

export async function approveRegistrationRequest(req, res, next) {
  try {
    return success(res, {
      request: await registrationService.approveRegistrationRequest(req.params.id, req.user.id),
    });
  } catch (err) {
    next(err);
  }
}

export async function rejectRegistrationRequest(req, res, next) {
  try {
    return success(res, {
      request: await registrationService.rejectRegistrationRequest(req.params.id, req.user.id),
    });
  } catch (err) {
    next(err);
  }
}

export async function kioskLogin(req, res, next) {
  try {
    const machine = await registrationService.validateKioskLogin(req.body);
    res.cookie('kiosk_auth', signKioskCookie(machine), kioskCookieOptions());
    return success(res, {
      machine: {
        machine_uuid: machine.uuid,
        name: machine.name,
        registration_status: machine.registrationStatus,
      },
    });
  } catch (err) {
    next(err);
  }
}
