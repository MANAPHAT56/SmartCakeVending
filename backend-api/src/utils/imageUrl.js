const IMAGE_URL_BASE =  process.env.AWS_S3_PUBLIC_URL_BASE
  || 'https://images.banklongcake.co';

function normalizeImageKey(imageUrlOrKey) {
  if (!imageUrlOrKey) return null;
  if (typeof imageUrlOrKey !== 'string') return null;

  const trimmed = imageUrlOrKey.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      return url.pathname.replace(/^\//, '');
    } catch (_) {
      return trimmed.replace(/^\//, '');
    }
  }

  const firstSegment = trimmed.split('/')[0];
  const looksLikeHost = firstSegment.includes('.') && trimmed.includes('/');
  if (looksLikeHost) {
    try {
      const corrected = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
      const url = new URL(corrected);
      return url.pathname.replace(/^\//, '');
    } catch (error) {
      return trimmed.replace(/^\//, '');
    }
  }

  return trimmed.replace(/^\//, '');
}

function buildPublicImageUrl(imageKeyOrUrl) {
  if (!imageKeyOrUrl) return null;
  if (typeof imageKeyOrUrl !== 'string') return null;

  const trimmed = imageKeyOrUrl.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const firstSegment = trimmed.split('/')[0];
  const looksLikeHost = firstSegment.includes('.') && trimmed.includes('/');
  if (looksLikeHost) {
    try {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
      return url.toString();
    } catch (error) {
      return `${IMAGE_URL_BASE.replace(/\/$/, '')}/${trimmed.replace(/^\//, '')}`;
    }
  }

  return `${IMAGE_URL_BASE.replace(/\/$/, '')}/${trimmed.replace(/^\//, '')}`;
}

export { buildPublicImageUrl, normalizeImageKey };
<<<<<<< HEAD
=======

>>>>>>> 6ccd1a8 (juju)
