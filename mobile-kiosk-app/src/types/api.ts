export type ApiProduct = {
  id: number;
  name: string;
  price: number;
  image_url: string | null;
  description: string | null;
};

export type ApiSlot = {
  id: number | null;
  slot_number: number;
  stock_quantity: number;
  product: ApiProduct | null;
};

export type MobileTransaction = {
  transaction_id: number;
  machine_uuid: string | null;
  slot_number: number;
  amount: number;
  payment_status: string;
  product_id: number;
  product_name: string;
  product_image_url: string | null;
  unit_price: number;
  quantity: number;
  created_at: string;
  updated_at: string;
};

export type MobileMachine = {
  machine_uuid: string;
  name: string;
  location: string;
  status: string;
  is_online: boolean;
};

export type MobileSessionResponse = {
  transaction: MobileTransaction;
  machine: MobileMachine;
  slots: ApiSlot[];
};

export type CheckoutResult = {
  transaction_id: number;
  payment_intent_id?: string;
  client_secret?: string;
  amount: number;
  currency: string;
  payment_status: string;
  qr_url?: string;
  promptpay: {
    image_url_png: string | null;
    image_url_svg: string | null;
    data: string | null;
  } | null;
  product: {
    id: number;
    name: string;
    price: number;
    image_url: string | null;
  };
};

export type Cake = {
  id: string;
  productId: number;
  slotNumber: number;
  name: string;
  tagline: string;
  price: number;
  image: string;
  description: string;
  storage: string;
  stockQuantity: number;
  available: boolean;
};
