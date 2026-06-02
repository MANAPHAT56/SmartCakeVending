/**
 * Build immutable product snapshot fields for Transaction rows.
 * @param {import('@prisma/client').Product} product
 * @param {number} [quantity=1]
 */
export function buildTransactionSnapshot(product, quantity = 1) {
  return {
    productName: product.name,
    productImageUrl: product.imageUrl ?? null,
    unitPrice: product.price,
    quantity: quantity >= 1 ? quantity : 1,
  };
}
