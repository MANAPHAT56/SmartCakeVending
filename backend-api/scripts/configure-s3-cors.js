import { PutBucketCorsCommand, S3Client } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';
import { existsSync } from 'fs';
import { resolve } from 'path';

for (const envFile of ['.env', '../.env.development', '../.env']) {
  const envPath = resolve(process.cwd(), envFile);
  if (existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const bucket = process.env.AWS_S3_BUCKET;
const region = process.env.AWS_REGION || 'auto';

if (!bucket) {
  throw new Error('AWS_S3_BUCKET is not configured');
}

const origins = (process.env.AWS_S3_CORS_ALLOWED_ORIGINS ?? process.env.CORS_ORIGIN ?? 'http://localhost:5174')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const client = new S3Client({
  region: process.env.AWS_REGION || 'auto',
  endpoint: process.env.AWS_S3_ENDPOINT,
  forcePathStyle: process.env.AWS_S3_FORCE_PATH_STYLE === 'true',
  credentials: process.env.AWS_ACCESS_KEY_ID
    ? {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      }
    : undefined,
});

await client.send(
  new PutBucketCorsCommand({
    Bucket: bucket,
    CORSConfiguration: {
      CORSRules: [
        {
          AllowedOrigins: origins,
          AllowedMethods: ['GET', 'PUT', 'HEAD', 'OPTIONS'],
          AllowedHeaders: ['*'],
          ExposeHeaders: ['ETag'],
          MaxAgeSeconds: 3000,
        },
      ],
    },
  }),
);

console.log(`Updated CORS for s3://${bucket}`);
console.log(`Allowed origins: ${origins.join(', ')}`);

