const SERVICE = 'vending-backend-api';

const LOKI_ENABLED = process.env.LOKI_ENABLED !== 'false';
const LOKI_URL = (process.env.LOKI_URL ?? 'http://127.0.0.1:3100').replace(/\/$/, '');
const LOKI_JOB = process.env.LOKI_JOB ?? SERVICE;
const LOKI_TENANT_ID = process.env.LOKI_TENANT_ID ?? '';

function nowNs() {
  return `${Date.now()}000000`;
}

function writeStdout(level, category, event, message, meta = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: SERVICE,
    category,
    event,
    message,
    ...meta,
  };

  const line = JSON.stringify(entry);

  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

async function pushToLoki(level, category, event, message, meta = {}) {
  if (!LOKI_ENABLED) {
    return;
  }

  const stream = {
    job: LOKI_JOB,
    service: SERVICE,
    level,
    category,
    event,
  };

  const payload = {
    streams: [
      {
        stream,
        values: [
          [
            nowNs(),
            JSON.stringify({
              message,
              ...meta,
            }),
          ],
        ],
      },
    ],
  };

  const headers = {
    'Content-Type': 'application/json',
  };

  if (LOKI_TENANT_ID) {
    headers['X-Scope-OrgID'] = LOKI_TENANT_ID;
  }

  const username = process.env.LOKI_USERNAME;
  const password = process.env.LOKI_PASSWORD;

  if (username && password) {
    const token = Buffer.from(`${username}:${password}`).toString('base64');
    headers.Authorization = `Basic ${token}`;
  }

  const response = await fetch(`${LOKI_URL}/loki/api/v1/push`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Loki push failed (${response.status}): ${body}`);
  }
}

function emit(level, category, event, message, meta = {}) {
  writeStdout(level, category, event, message, meta);

  pushToLoki(level, category, event, message, meta).catch((err) => {
    writeStdout('error', 'logging', 'loki.push_failed', 'Failed to push log to Loki', {
      target_event: event,
      target_category: category,
      error: err.message,
    });
  });
}

export function logApiAccess({
  method,
  path,
  statusCode,
  durationMs,
  clientIp = null,
  userAgent = null,
}) {
  emit('info', 'api_access', 'api.request', 'API request completed', {
    method,
    path,
    status_code: statusCode,
    duration_ms: durationMs,
    client_ip: clientIp,
    user_agent: userAgent,
  });
}

export function logWebhookEvent(level, event, message, meta = {}) {
  emit(level, 'webhook', event, message, meta);
}

export function logMqttError(event, message, meta = {}) {
  emit('error', 'mqtt', event, message, meta);
}

export function logMqttInfo(event, message, meta = {}) {
  emit('info', 'mqtt', event, message, meta);
}

export function logApplication(level, event, message, meta = {}) {
  emit(level, 'application', event, message, meta);
}

export const loggingService = {
  logApiAccess,
  logWebhookEvent,
  logMqttError,
  logMqttInfo,
  logApplication,
  isLokiEnabled: () => LOKI_ENABLED,
};
