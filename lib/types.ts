export type SaleType = "wholesale" | "retail";
export type PaymentMode = "cash" | "upi" | "bank" | "credit";
export type TaxType = "cgst_sgst" | "igst";
export type ExpenseCategory =
  | "Rent"
  | "Salary"
  | "Petrol"
  | "Transport"
  | "Food"
  | "Event Expense"
  | "Other";

export interface ShopSettings {
  shopName: string;
  tagline: string;
  gstin: string;
  phone: string;
  address: string;
  state: string;
  upiId: string;
  invoicePrefix: string;
}

export interface ProductBatch {
  id: string;
  batchNo: string;
  expiryDate: string; // YYYY-MM-DD
  qty: number;
  purchaseRate: number;
  mrp: number;
  wholesaleRate: number;
  retailRate: number;
  receivedDate: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string; // Company / Brand name e.g., Lakme, L'Oreal, Lotus, Sugar, Mamaearth
  category: string;
  hsnCode: string;
  gstRate: number; // 5, 12, 18, 28
  barcode: string;
  unit: string; // pcs, box, bottle, kit
  minStockAlert: number;
  scheme?: {
    buyQty: number;
    freeQty: number;
    label: string; // e.g., "Buy 10 Get 2"
  };
  batches: ProductBatch[];
}

export interface Customer {
  id: string;
  name: string;
  parlourName: string;
  mobile: string;
  address: string;
  state: string;
  gstin?: string;
  customerType: "beautician" | "parlour" | "retailer" | "walkin";
  creditLimit: number; // e.g. 10000 or 20000
  creditDays: number; // e.g. 15
  openingBalance: number; // positive = receivable (udhaar)
  createdAt: string;
}

export interface Supplier {
  id: string;
  companyName: string;
  contactPerson: string;
  mobile: string;
  address: string;
  state: string;
  gstin: string;
  creditDays: number; // 7, 15, 30
  openingPayable: number;
  createdAt: string;
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  brand: string;
  hsnCode: string;
  batchId: string;
  batchNo: string;
  expiryDate: string;
  qty: number;
  freeQty: number; // from scheme
  rate: number; // selling rate per unit (excl. or incl. handled cleanly: taxable rate)
  purchaseRate: number; // cost per unit for profit calculation
  discountPercent: number;
  gstRate: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
}

export interface SalesInvoice {
  id: string;
  invoiceNo: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  saleType: SaleType;
  taxType: TaxType;
  customerId: string;
  customerName: string;
  parlourName: string;
  customerMobile: string;
  salesman: string;
  items: InvoiceItem[];
  subTotal: number;
  totalDiscount: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  grandTotal: number;
  paidAmount: number;
  paymentMode: PaymentMode;
  dueDate: string;
  notes?: string;
}

export interface PurchaseItem {
  productId: string;
  productName: string;
  brand: string;
  hsnCode: string;
  batchNo: string;
  expiryDate: string;
  qty: number;
  freeQty: number;
  purchaseRate: number;
  mrp: number;
  wholesaleRate: number;
  retailRate: number;
  gstRate: number;
  taxableAmount: number;
  gstAmount: number;
  totalAmount: number;
}

export interface PurchaseEntry {
  id: string;
  billNo: string;
  date: string;
  supplierId: string;
  supplierName: string;
  items: PurchaseItem[];
  subTotal: number;
  totalGst: number;
  grandTotal: number;
  paidAmount: number;
  paymentMode: PaymentMode;
  dueDate: string;
  isReturn?: boolean;
  notes?: string;
}

export interface PaymentTransaction {
  id: string;
  date: string;
  type: "receipt" | "payment"; // receipt = from customer, payment = to supplier
  partyId: string;
  partyName: string;
  amount: number;
  mode: "cash" | "upi" | "bank";
  referenceNo?: string;
  notes?: string;
}

export interface ExpenseEntry {
  id: string;
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  mode: "cash" | "upi" | "bank";
}

export interface CashClosingEntry {
  id: string;
  date: string;
  openingCash: number;
  cashReceipts: number;
  cashPayments: number;
  expectedCash: number;
  physicalCash: number;
  mismatch: number; // physical - expected
  notes?: string;
}

export interface ERPState {
  settings: ShopSettings;
  products: Product[];
  customers: Customer[];
  suppliers: Supplier[];
  sales: SalesInvoice[];
  purchases: PurchaseEntry[];
  payments: PaymentTransaction[];
  expenses: ExpenseEntry[];
  cashClosings: CashClosingEntry[];
}
