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
  id: number;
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

export type MachineSlotsResponse = {
  machine: {
    id: number;
    name: string;
    location: string;
    status: string;
    is_online: boolean;
  };
  slots: ApiSlot[];
};
