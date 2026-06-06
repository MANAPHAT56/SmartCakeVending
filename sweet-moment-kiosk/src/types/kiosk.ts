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

export type MachineSlotsResponse = {
  machine: {
    machine_uuid: string;
    name: string;
    location: string;
    status: string;
    is_online: boolean;
  };
  slots: ApiSlot[];
};

export type KioskProduct = {
  id: number;
  slotNumber: number;
  name: string;
  price: number;
  imageUrl: string;
  description: string;
  ingredients: string;
  storage: string;
  freshness: string;
  available: boolean;
  stockQuantity: number;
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
