import { buildPublicImageUrl, normalizeImageKey } from './imageUrl.js';

export function formatProductPublic(product) {
  return {
    id: product.id,
    name: product.name,
    price: Number(product.price),
    image_url: buildPublicImageUrl(product.imageUrl ?? product.image_url),
    description: product.description,
    sales_count: product.salesCount ?? 0,
    total_revenue: Number(product.totalRevenue ?? 0),
    is_deleted: product.isDeleted ?? false,
    deleted_at: product.deletedAt ?? null,
  };
}

export function normalizeProductImageKey(imageUrlOrKey) {
  return normalizeImageKey(imageUrlOrKey);
}

const SORTABLE_PRODUCT_FIELDS = new Set(['sales_count', 'total_revenue', 'created_at', 'price', 'name']);

export function resolveProductOrderBy(sortBy = 'created_at', sortOrder = 'desc') {
  const field = SORTABLE_PRODUCT_FIELDS.has(sortBy) ? sortBy : 'created_at';
  const direction = sortOrder === 'asc' ? 'asc' : 'desc';

  const prismaField =
    field === 'sales_count'
      ? 'salesCount'
      : field === 'total_revenue'
        ? 'totalRevenue'
        : field === 'created_at'
          ? 'createdAt'
          : field;

  return { [prismaField]: direction };
}

