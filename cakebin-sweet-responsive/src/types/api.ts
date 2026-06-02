export type ApiProduct = {
  id: number;
  name: string;
  price: number;
  image_url: string | null;
  description: string | null;
  sales_count?: number;
  total_revenue?: number;
};

export type ApiTransaction = {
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

export type ApiSlot = {
  id: number | null;
  slot_number: number;
  stock_quantity: number;
  product: ApiProduct | null;
};

export type ProductsListResponse = {
  data: ApiProduct[];
  meta: {
    total: number;
    currentPage: number;
    totalPages: number;
    limit: number;
  };
};

export type Machine = {
  machine_uuid: string;
  name: string;
  location: string;
  service_status: string;
  connection_status: string;
  operational_state: string;
  last_seen_at: string | null;
};

export type MachinesListResponse = {
  machines: Machine[];
};

export type MachineSlotsMachine = {
  machine_uuid: string;
  name: string;
  location: string;
  status: string;
  is_online: boolean;
};

export type MachineSlotsResponse = {
  machine: MachineSlotsMachine;
  slots: ApiSlot[];
};
