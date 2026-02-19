
export enum Status {
  PENDING = 'Pendiente',
  QUOTED = 'Cotizado',
  CONFIRMED = 'Confirmado',
  COMPLETED = 'Completado',
  CANCELLED = 'Cancelado'
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes?: string;
}

export interface ServiceVariation {
  id: string;
  name: string;
  priceModifier: number;
}

export interface ServiceAddOn {
  id: string;
  name: string;
  price: number;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  variations: ServiceVariation[];
  addOns: ServiceAddOn[];
}

export interface LineItem {
  serviceName: string;
  variationName?: string;
  addOnNames: string[];
  totalPrice: number;
}

export interface Appointment {
  id: string;
  clientId: string;
  date: string;
  status: Status;
  lineItems: LineItem[];
  subtotal: number;
  tax: number;
  total: number;
  invoiceNumber?: string;
  notes?: string;
  // Marketing tracking
  reviewSent?: boolean;
  followUpSent?: boolean;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  date: string;
  category: 'Materiales' | 'Renta' | 'Marketing' | 'Gasolina' | 'Otros';
}

export interface DashboardStats {
  monthlyRevenue: number;
  totalExpenses: number;
  netProfit: number;
  projectedRevenue: number;
  totalAppointments: number;
  pendingQuotes: number;
}

export interface CompanySettings {
  name: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  reviewLink?: string;
  representative: string;
  logo?: string;
}
