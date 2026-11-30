"use client";

import React from "react";
import { useERP } from "@/lib/erp-context";
import {
  buildWhatsAppReminderUrl,
  daysBetween,
  formatINR,
  getCustomerOutstanding,
  getProductTotalStock,
  getSupplierPayable,
  TODAY_ISO,
} from "@/lib/erp-utils";
import {
  IconAlert,
  IconReceipt,
  IconTruck,
  IconUsers,
  IconWallet,
  IconWhatsApp,
} from "./Icons";

export type NavTab =
  | "dashboard"
  | "billing"
  | "stock"
  | "purchase"
  | "schemes"
  | "customers"
  | "suppliers"
  | "accounts"
  | "reports";

export function DashboardView({ onNavigate }: { onNavigate: (tab: NavTab) => void }) {
  const { state } = useERP();

  const todaysSales = state.sales.filter((s) => s.date === TODAY_ISO);
  const todaysSaleTotal = todaysSales.reduce((s, inv) => s + inv.grandTotal, 0);

  const todaysCollection =
    todaysSales.reduce((s, inv) => s + inv.paidAmount, 0) +
    state.payments
      .filter((p) => p.type === "receipt" && p.date === TODAY_ISO)
      .reduce((s, p) => s + p.amount, 0);

  const totalReceivable = state.customers.reduce(
    (sum, c) => sum + getCustomerOutstanding(state, c),
    0
  );
  const totalPayable = state.suppliers.reduce(
    (sum, s) => sum + getSupplierPayable(state, s),
    0
  );

  const totalStockCost = state.products.reduce(
    (sum, p) => sum + p.batches.reduce((bs, b) => bs + b.qty * b.purchaseRate, 0),
    0
  );

  const lowStock = state.products.filter(
    (p) => getProductTotalStock(p) <= p.minStockAlert
  );

  const nearExpiry = state.products.flatMap((p) =>
    p.batches
      .filter((b) => b.qty > 0 && daysBetween(TODAY_ISO, b.expiryDate) <= 45)
      .map((b) => ({
        name: p.name,
        batchNo: b.batchNo,
        expiryDate: b.expiryDate,
        qty: b.qty,
      }))
  );

  const overdueCustomers = state.customers
    .map((c) => {
      const outstanding = getCustomerOutstanding(state, c);
      const overdueInv = state.sales.find(
        (s) =>
          s.customerId === c.id &&
          s.grandTotal - s.paidAmount > 0 &&
          s.dueDate < TODAY_ISO
      );
      return { customer: c, outstanding, overdueInv };
    })
    .filter((x) => x.outstanding > 0 && x.overdueInv);

  return (
    <div className="space-y-5 w-full">
      {/* Modern KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          onClick={() => onNavigate("reports")}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Aaj Ki Sale</p>
            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
              <IconReceipt className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatINR(todaysSaleTotal)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {todaysSales.length} GST bills today
          </p>
        </div>

        <div
          onClick={() => onNavigate("accounts")}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Aaj Ka Collection</p>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <IconWallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-700 mt-2 tabular-nums">
            {formatINR(todaysCollection)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Cash + UPI + Bank</p>
        </div>

        <div
          onClick={() => onNavigate("customers")}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Customer Udhaar</p>
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
              <IconUsers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-rose-600 mt-2 tabular-nums">
            {formatINR(totalReceivable)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            {overdueCustomers.length} overdue reminders
          </p>
        </div>

        <div
          onClick={() => onNavigate("suppliers")}
          className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Supplier Payable</p>
            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
              <IconTruck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatINR(totalPayable)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Stock Cost: {formatINR(totalStockCost)}
          </p>
        </div>
      </div>

      {/* 2-Column Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex justify-between items-center pb-3 mb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <IconAlert className="w-4 h-4 text-amber-600" />
              Expiry &amp; Low Stock Alerts
            </h2>
            <button
              onClick={() => onNavigate("stock")}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              View Stock →
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {nearExpiry.map((b, i) => (
              <div key={i} className="py-2.5 flex justify-between items-center gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{b.name}</p>
                  <p className="text-xs text-rose-600 mt-0.5">
                    Batch {b.batchNo} • Expiry: {b.expiryDate}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 ring-1 ring-rose-200 text-xs font-semibold shrink-0">
                  {b.qty} left
                </span>
              </div>
            ))}
            {lowStock.map((p) => (
              <div key={p.id} className="py-2.5 flex justify-between items-center gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{p.name}</p>
                  <p className="text-xs text-amber-700 mt-0.5">Low stock alert</p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 ring-1 ring-amber-200 text-xs font-semibold shrink-0">
                  {getProductTotalStock(p)} {p.unit}
                </span>
              </div>
            ))}
            {nearExpiry.length === 0 && lowStock.length === 0 && (
              <p className="text-xs text-slate-400 py-5 text-center">
                All stock &amp; expiry dates are healthy.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex justify-between items-center pb-3 mb-2 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <IconWhatsApp className="w-4 h-4 text-emerald-600" />
              Overdue Customer Payments
            </h2>
            <button
              onClick={() => onNavigate("customers")}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              All Customers →
            </button>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {overdueCustomers.map(({ customer, outstanding, overdueInv }) => (
              <div
                key={customer.id}
                className="py-2.5 flex justify-between items-center gap-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {customer.parlourName}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {customer.name} • Due: {overdueInv?.dueDate} •{" "}
                    <span className="text-rose-600 font-semibold">
                      {formatINR(outstanding)}
                    </span>
                  </p>
                </div>
                <a
                  href={buildWhatsAppReminderUrl(
                    customer.mobile,
                    state.settings.shopName,
                    customer.name,
                    customer.parlourName,
                    outstanding,
                    state.settings.upiId
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-slate-200 bg-white text-slate-800 text-xs font-medium rounded-lg hover:bg-slate-50 shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 shadow-2xs"
                >
                  <IconWhatsApp className="w-3.5 h-3.5 text-emerald-600" />
                  Remind
                </a>
              </div>
            ))}
            {overdueCustomers.length === 0 && (
              <p className="text-xs text-slate-400 py-5 text-center">
                No overdue customer payments.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Full-Width Recent GST Bills */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex justify-between items-center pb-3 mb-2 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">Recent GST Bills</h2>
          <button
            onClick={() => onNavigate("billing")}
            className="text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            + Create New Bill
          </button>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {state.sales.slice(0, 5).map((inv) => {
            const due = Math.max(0, inv.grandTotal - inv.paidAmount);
            return (
              <div key={inv.id} className="py-2.5 flex justify-between items-center text-xs">
                <div className="min-w-0 pr-2">
                  <p className="font-mono font-bold text-slate-900">{inv.invoiceNo}</p>
                  <p className="font-medium text-slate-700 truncate">{inv.parlourName}</p>
                  <p className="text-slate-400">{inv.date}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-sm text-slate-900 tabular-nums">
                    {formatINR(inv.grandTotal)}
                  </p>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                      due > 0
                        ? "bg-rose-50 text-rose-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {due > 0 ? `Due ${formatINR(due)}` : "PAID"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50/80 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Bill No</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 px-3 font-semibold">Customer / Parlour</th>
                <th className="py-2.5 px-3 font-semibold">Type</th>
                <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                <th className="py-2.5 px-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.sales.slice(0, 6).map((inv) => {
                const due = Math.max(0, inv.grandTotal - inv.paidAmount);
                return (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-900">
                      {inv.invoiceNo}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{inv.date}</td>
                    <td className="py-2.5 px-3 text-slate-900 font-medium">
                      {inv.parlourName}{" "}
                      <span className="text-slate-400 font-normal">
                        ({inv.customerName})
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium uppercase">
                        {inv.saleType}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      {formatINR(inv.grandTotal)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                          due > 0
                            ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
                            : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        }`}
                      >
                        {due > 0 ? `Due ${formatINR(due)}` : "PAID"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
