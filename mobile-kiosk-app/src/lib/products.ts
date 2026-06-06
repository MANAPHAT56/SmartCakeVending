import type { ApiProduct } from "@/types/api";
import type { Cake } from "@/types/cake";

function firstSentence(text: string) {
  const part = text.split(/[.。!?\n]/)[0]?.trim();
  return part && part.length > 0 ? part.slice(0, 100) : "";
}

export function normalizeApiProduct(raw: Record<string, unknown>): ApiProduct {
  return {
    id: Number(raw.id),
    name: String(raw.name ?? ""),
    price: Number(raw.price),
    image_url: (raw.image_url ?? raw.imageUrl ?? null) as string | null,
    description: (raw.description ?? null) as string | null,
    sales_count: Number(raw.sales_count ?? raw.salesCount ?? 0),
    total_revenue: Number(raw.total_revenue ?? raw.totalRevenue ?? 0),
  };
}

export function productToCake(product: ApiProduct): Cake {
  const description = product.description?.trim() ?? "";
  return {
    id: String(product.id),
    productId: product.id,
    name: product.name,
    tagline: firstSentence(description) || "เบเกอรีพรีเมียมจาก บ้านกล่องเค้ก",
    price: product.price,
    image: product.image_url?.trim() ?? "",
    description,
    storage: "เก็บในตู้เย็น 2–8°C แนะนำทานภายใน 24 ชั่วโมง",
    salesCount: product.sales_count,
    totalRevenue: product.total_revenue,
  };
}

export function productsToCakes(products: ApiProduct[]): Cake[] {
  return products.map(productToCake);
}

export function findCakeById(cakes: Cake[], id: string) {
  return cakes.find((c) => c.id === id);
}

// import type { ApiSlot, Cake, MobileTransaction } from "@/types/api";

// function firstSentence(text: string) {
//   const part = text.split(/[.!?\n]/)[0]?.trim();
//   return part && part.length > 0 ? part.slice(0, 96) : "";
// }

// export function slotToCake(slot: ApiSlot): Cake | null {
//   if (!slot.product) return null;

//   const description = slot.product.description?.trim() ?? "";

//   return {
//     id: String(slot.product.id),
//     productId: slot.product.id,
//     slotNumber: slot.slot_number,
//     name: slot.product.name,
//     tagline: firstSentence(description) || "Fresh cake from this kiosk",
//     price: Number(slot.product.price),
//     image: slot.product.image_url?.trim() ?? "",
//     description,
//     storage: "Keep refrigerated 2-8°C. Best enjoyed within 24 hours.",
//     stockQuantity: slot.stock_quantity,
//     available: slot.stock_quantity > 0,
//   };
// }

// export function slotsToCakes(slots: ApiSlot[]) {
//   return slots.map(slotToCake).filter((cake): cake is Cake => cake != null);
// }

// export function transactionToCake(transaction: MobileTransaction): Cake {
//   return {
//     id: String(transaction.product_id),
//     productId: transaction.product_id,
//     slotNumber: transaction.slot_number,
//     name: transaction.product_name,
//     tagline: "Selected from the kiosk",
//     price: Number(transaction.unit_price || transaction.amount),
//     image: transaction.product_image_url?.trim() ?? "",
//     description: "",
//     storage: "Keep refrigerated 2-8°C. Pick up from the kiosk after payment.",
//     stockQuantity: 1,
//     available: true,
//   };
// }

// export function findCakeForSlot(cakes: Cake[], slotNumber: number) {
//   return cakes.find((cake) => cake.slotNumber === slotNumber);
// }
