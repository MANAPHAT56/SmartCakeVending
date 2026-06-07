import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';
import { createError } from '../utils/errors.js';

let s3Client;

function getS3Client() {
  if (!s3Client) {
    const region = process.env.AWS_REGION || (process.env.AWS_S3_ENDPOINT ? 'auto' : undefined);
    if (!region) {
      throw createError('AWS_REGION is not configured', 500, 'S3_CONFIG_ERROR');
    }

    s3Client = new S3Client({
      region,
      endpoint: process.env.AWS_S3_ENDPOINT,
      forcePathStyle: process.env.AWS_S3_FORCE_PATH_STYLE === 'true',
      credentials: process.env.AWS_ACCESS_KEY_ID
        ? {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
          }
        : undefined,
    });
  }

  return s3Client;
}

function getBucket() {
  const bucket = process.env.AWS_S3_BUCKET;
  if (!bucket) {
    throw createError('AWS_S3_BUCKET is not configured', 500, 'S3_CONFIG_ERROR');
  }
  return bucket;
}

function buildPublicUrl(key) {
  const base = process.env.AWS_S3_PUBLIC_URL_BASE;
  if (base) {
    return `${base.replace(/\/$/, '')}/${key}`;
  }

  const endpoint = process.env.AWS_S3_ENDPOINT;
  const bucket = getBucket();

  if (endpoint) {
    return `${endpoint.replace(/\/$/, '')}/${bucket}/${key}`;
  }

  const region = process.env.AWS_REGION;
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

function sanitizeFileName(fileName) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

export async function createPresignedUpload({ fileName, contentType }) {
  if (!fileName || !contentType) {
    throw createError('file_name and content_type are required', 400, 'VALIDATION_ERROR');
  }

  const bucket = getBucket();
  const key = `products/${randomUUID()}-${sanitizeFileName(fileName)}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, {
    expiresIn: Number.parseInt(process.env.AWS_S3_PRESIGN_EXPIRES_SEC ?? '300', 10),
  });

  return {
    upload_url: uploadUrl,
    key,
    public_url: buildPublicUrl(key),
    expires_in: Number.parseInt(process.env.AWS_S3_PRESIGN_EXPIRES_SEC ?? '300', 10),
  };
}

