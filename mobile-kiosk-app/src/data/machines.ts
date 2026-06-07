import strawberry from "@/assets/cake-strawberry.jpg";
import chocolate from "@/assets/cake-chocolate.jpg";
import matcha from "@/assets/cake-matcha.jpg";
import mango from "@/assets/cake-mango.jpg";
import blueberry from "@/assets/cake-blueberry.jpg";
import tiramisu from "@/assets/cake-tiramisu.jpg";
import cupcake from "@/assets/cake-cupcake.jpg";
import macaron from "@/assets/cake-macaron.jpg";

export type MachineProduct = {
  id: string;
  slot: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  image: string;
};

export type Machine = {
  id: string;
  name: string;
  location: string;
  status: "online" | "offline" | "maintenance";
  products: MachineProduct[];
};

const allImages = [strawberry, chocolate, matcha, mango, blueberry, tiramisu, cupcake, macaron];
const names = [
  "สตรอว์เบอร์รี่ ช็อตเค้ก",
  "ช็อกโกแลต ดริป",
  "มัทฉะ อาซูกิ",
  "มะม่วงมูส",
  "บลูเบอร์รี่ ชีสเค้ก",
  "ทีรามิสุ",
  "คัพเค้กวานิลลา",
  "มาการอง โรส",
  "เครปเค้กใบเตย",
  "บราวนี่ฟัดจ์",
  "ชีสทาร์ตญี่ปุ่น",
  "โรลเค้กส้ม",
  "พุดดิ้งคาราเมล",
  "โดนัทกลาเซ่",
  "คุกกี้ช็อกชิพ",
];
const descs = [
  "เค้กชิฟฟ่อนเนื้อนุ่ม ครีมสดฮอกไกโด พร้อมสตรอว์เบอร์รี่สด",
  "เค้กช็อกโกแลตเข้มข้น 3 ชั้น ราดกานาชเงางาม",
  "มัทฉะอุจิแท้ ครีมสดและถั่วแดงหวานละมุน",
  "มูสมะม่วงสุกหอม บนฐานอัลมอนด์กรอบ",
];

export const machines: Record<string, Machine> = {
  "123": {
    id: "123",
    name: "ตู้เค้ก อาคาร A",
    location: "ชั้น 1 ใกล้ลิฟต์",
    status: "online",
    products: Array.from({ length: 18 }).map((_, i) => ({
      id: `123-${i + 1}`,
      slot: `A${String(i + 1).padStart(2, "0")}`,
      name: names[i % names.length],
      description: descs[i % descs.length],
      price: 49 + (i % 6) * 20,
      stock: Math.max(0, ((i * 7) % 20) - 1),
      image: allImages[i % allImages.length],
    })),
  },
  "456": {
    id: "456",
    name: "ตู้เค้ก สยามสแควร์",
    location: "Siam Square Soi 7",
    status: "online",
    products: Array.from({ length: 10 }).map((_, i) => ({
      id: `456-${i + 1}`,
      slot: `B${String(i + 1).padStart(2, "0")}`,
      name: names[(i + 2) % names.length],
      description: descs[i % descs.length],
      price: 59 + (i % 5) * 15,
      stock: ((i * 5) % 15) + 1,
      image: allImages[(i + 3) % allImages.length],
    })),
  },
  "789": {
    id: "789",
    name: "ตู้เค้ก ทองหล่อ",
    location: "Thonglor 10",
    status: "maintenance",
    products: [],
  },
};

export const getMachine = (id: string): Machine | undefined => {
  if (machines[id]) return machines[id];
  // Generate fallback machine for any scanned ID
  return {
    id,
    name: `ตู้เค้ก #${id}`,
    location: "ตู้จำหน่าย บ้านกล่องเค้ก",
    status: "online",
    products: Array.from({ length: 14 }).map((_, i) => ({
      id: `${id}-${i + 1}`,
      slot: `C${String(i + 1).padStart(2, "0")}`,
      name: names[i % names.length],
      description: descs[i % descs.length],
      price: 49 + (i % 6) * 20,
      stock: ((i * 3) % 18) + 1,
      image: allImages[i % allImages.length],
    })),
  };
};

export const statusLabel: Record<Machine["status"], { th: string; cls: string }> = {
  online: { th: "พร้อมใช้งาน", cls: "bg-success/15 text-success border-success/30" },
  offline: { th: "ออฟไลน์", cls: "bg-destructive/15 text-destructive border-destructive/30" },
  maintenance: { th: "ปิดปรับปรุง", cls: "bg-accent/15 text-accent border-accent/30" },
};
