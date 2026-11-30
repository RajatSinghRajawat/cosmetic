import {
  Customer,
  ERPState,
  Product,
  ProductBatch,
  Supplier,
} from "./types";

export const TODAY_ISO = "2026-11-27";

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(safe);
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(dateA).getTime();
  const b = new Date(dateB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function getProductTotalStock(product: Product): number {
  return product.batches.reduce((sum, b) => sum + Math.max(0, b.qty), 0);
}

export function getEarliestExpiryBatch(product: Product): ProductBatch | undefined {
  const available = product.batches.filter((b) => b.qty > 0);
  if (available.length === 0) return product.batches[0];
  return [...available].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
}

export function getCustomerOutstanding(state: ERPState, customer: Customer): number {
  const invoiceDue = state.sales
    .filter((s) => s.customerId === customer.id)
    .reduce((sum, s) => sum + Math.max(0, s.grandTotal - s.paidAmount), 0);
  const receipts = state.payments
    .filter((p) => p.type === "receipt" && p.partyId === customer.id)
    .reduce((sum, p) => sum + p.amount, 0);
  return Math.max(0, customer.openingBalance + invoiceDue - receipts);
}

export function getSupplierPayable(state: ERPState, supplier: Supplier): number {
  const purchaseDue = state.purchases
    .filter((p) => p.supplierId === supplier.id)
    .reduce((sum, p) => {
      const sign = p.isReturn ? -1 : 1;
      return sum + sign * Math.max(0, p.grandTotal - p.paidAmount);
    }, 0);
  const paymentsMade = state.payments
    .filter((p) => p.type === "payment" && p.partyId === supplier.id)
    .reduce((sum, p) => sum + p.amount, 0);
  return Math.max(0, supplier.openingPayable + purchaseDue - paymentsMade);
}

export function buildWhatsAppBillUrl(
  mobile: string,
  shopName: string,
  invoiceNo: string,
  date: string,
  grandTotal: number,
  paidAmount: number,
  dueBalance: number,
  upiId: string
): string {
  const cleanPhone = mobile.replace(/\D/g, "");
  const phoneWithCode = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const text = [
    `*${shopName}*`,
    `GST Invoice: *${invoiceNo}*`,
    `Date: ${date}`,
    `Bill Total: ${formatINR(grandTotal)}`,
    `Paid: ${formatINR(paidAmount)}`,
    `Balance Due: *${formatINR(dueBalance)}*`,
    dueBalance > 0 ? `Pay via UPI: ${upiId}` : `Status: PAID`,
    `Thank you for your business!`,
  ].join("\n");
  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppReminderUrl(
  mobile: string,
  shopName: string,
  customerName: string,
  parlourName: string,
  outstanding: number,
  upiId: string
): string {
  const cleanPhone = mobile.replace(/\D/g, "");
  const phoneWithCode = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const text = [
    `Namaste ${customerName} (${parlourName}),`,
    `Gentle payment reminder from *${shopName}*.`,
    `Your pending Udhaar balance is *${formatINR(outstanding)}*.`,
    `Please pay via UPI: ${upiId} or Cash/Bank.`,
    `Thank you!`,
  ].join("\n");
  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppPaymentAlertUrl(
  mobile: string,
  shopName: string,
  partyName: string,
  amount: number,
  mode: string,
  remainingBalance: number
): string {
  const cleanPhone = mobile.replace(/\D/g, "");
  const phoneWithCode = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const text = [
    `*Payment Received - ${shopName}*`,
    `Dear ${partyName},`,
    `We have received *${formatINR(amount)}* via ${mode.toUpperCase()}.`,
    `Remaining Balance: *${formatINR(remainingBalance)}*`,
    `Thank you!`,
  ].join("\n");
  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(text)}`;
}
