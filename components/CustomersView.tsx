"use client";

import React, { useState } from "react";
import { useERP } from "@/lib/erp-context";
import {
  buildWhatsAppPaymentAlertUrl,
  buildWhatsAppReminderUrl,
  daysBetween,
  formatINR,
  getCustomerOutstanding,
  TODAY_ISO,
} from "@/lib/erp-utils";
import { Customer } from "@/lib/types";
import { IconWhatsApp } from "./Icons";

export function CustomersView() {
  const { state, addCustomer, recordPayment } = useERP();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedCust, setSelectedCust] = useState<Customer | null>(null);
  const [collectModalCust, setCollectModalCust] = useState<Customer | null>(null);
  const [collectAmount, setCollectAmount] = useState("");
  const [collectMode, setCollectMode] = useState<"cash" | "upi" | "bank">("upi");
  const [lastReceiptAlert, setLastReceiptAlert] = useState<{
    customer: Customer;
    amount: number;
    mode: string;
    remaining: number;
  } | null>(null);

  const [name, setName] = useState("");
  const [parlourName, setParlourName] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [custState, setCustState] = useState("Uttar Pradesh");
  const [creditLimit, setCreditLimit] = useState(15000);
  const [creditDays, setCreditDays] = useState(15);

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mobile.trim()) return;
    addCustomer({
      name: name.trim(),
      parlourName: parlourName.trim() || name.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      state: custState,
      customerType: "parlour",
      creditLimit,
      creditDays,
      openingBalance: 0,
    });
    setName("");
    setParlourName("");
    setMobile("");
    setAddress("");
    setShowAdd(false);
  };

  const handleCollectPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectModalCust) return;
    const amt = Number(collectAmount) || 0;
    if (amt <= 0) return;

    const prevBal = getCustomerOutstanding(state, collectModalCust);
    recordPayment({
      date: TODAY_ISO,
      type: "receipt",
      partyId: collectModalCust.id,
      partyName: `${collectModalCust.name} (${collectModalCust.parlourName})`,
      amount: amt,
      mode: collectMode,
      notes: "Udhaar collection",
    });

    setLastReceiptAlert({
      customer: collectModalCust,
      amount: amt,
      mode: collectMode,
      remaining: Math.max(0, prevBal - amt),
    });
    setCollectAmount("");
    setCollectModalCust(null);
  };

  return (
    <div className="space-y-4 w-full">
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900">
            Customers / Beauticians (Udhaar)
          </h1>
          <p className="text-xs text-slate-500">
            Credit limits, purchase history, profit &amp; WhatsApp reminders
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 shrink-0 whitespace-nowrap cursor-pointer"
        >
          + Add Customer
        </button>
      </div>

      {lastReceiptAlert && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
          <span>
            Received <strong>{formatINR(lastReceiptAlert.amount)}</strong> from{" "}
            {lastReceiptAlert.customer.parlourName}. Remaining:{" "}
            <strong>{formatINR(lastReceiptAlert.remaining)}</strong>
          </span>
          <div className="flex gap-2">
            <a
              href={buildWhatsAppPaymentAlertUrl(
                lastReceiptAlert.customer.mobile,
                state.settings.shopName,
                lastReceiptAlert.customer.name,
                lastReceiptAlert.amount,
                lastReceiptAlert.mode,
                lastReceiptAlert.remaining
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-white border border-emerald-300 rounded-lg font-semibold hover:bg-emerald-100 inline-flex items-center gap-1"
            >
              <IconWhatsApp className="w-3.5 h-3.5 text-emerald-600" /> Send WhatsApp Alert
            </a>
            <button
              onClick={() => setLastReceiptAlert(null)}
              className="text-emerald-700 cursor-pointer px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {state.customers.map((c) => {
            const outstanding = getCustomerOutstanding(state, c);
            return (
              <div key={c.id} className="py-3 space-y-2 text-xs">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">
                      {c.parlourName}
                    </p>
                    <p className="text-slate-500">
                      {c.name} • {c.mobile}
                    </p>
                    <p className="text-slate-400">
                      Limit: {formatINR(c.creditLimit)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Udhaar</p>
                    <p
                      className={`font-bold text-sm tabular-nums ${
                        outstanding > 0 ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {formatINR(outstanding)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCollectModalCust(c)}
                    className="flex-1 py-1.5 bg-slate-900 text-white rounded-lg font-semibold"
                  >
                    Collect
                  </button>
                  <button
                    onClick={() => setSelectedCust(c)}
                    className="flex-1 py-1.5 border border-slate-200 rounded-lg font-medium"
                  >
                    History
                  </button>
                  {outstanding > 0 && (
                    <a
                      href={buildWhatsAppReminderUrl(
                        c.mobile,
                        state.settings.shopName,
                        c.name,
                        c.parlourName,
                        outstanding,
                        state.settings.upiId
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 border border-slate-200 rounded-lg font-medium text-center"
                    >
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Parlour / Customer</th>
                <th className="py-2.5 px-3 font-semibold">Favorite Brand / Profit</th>
                <th className="py-2.5 px-3 font-semibold text-right">Limit</th>
                <th className="py-2.5 px-3 font-semibold text-right">Udhaar</th>
                <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.customers.map((c) => {
                const outstanding = getCustomerOutstanding(state, c);
                const custSales = state.sales.filter((s) => s.customerId === c.id);
                let profit = 0;
                const brandMap: Record<string, number> = {};
                for (const inv of custSales) {
                  for (const item of inv.items) {
                    profit += (item.rate - item.purchaseRate) * item.qty;
                    brandMap[item.brand] =
                      (brandMap[item.brand] || 0) + item.totalAmount;
                  }
                }
                const topBrand =
                  Object.entries(brandMap).sort((a, b) => b[1] - a[1])[0]?.[0] ??
                  "—";
                const lastDate = custSales[0]?.date ?? c.createdAt;
                const inactive = daysBetween(lastDate, TODAY_ISO) > 30;

                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <p className="font-medium text-slate-900">
                        {c.parlourName}{" "}
                        {inactive && (
                          <span className="ml-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px]">
                            Inactive
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {c.name} • {c.mobile}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">
                      Brand: <strong className="text-slate-800">{topBrand}</strong>
                      <br />
                      Profit: {formatINR(profit)}
                    </td>
                    <td className="py-3 px-3 text-right text-xs text-slate-600 tabular-nums">
                      {formatINR(c.creditLimit)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold tabular-nums ${
                        outstanding > 0 ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {formatINR(outstanding)}
                    </td>
                    <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => setCollectModalCust(c)}
                        className="px-2.5 py-1 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Collect
                      </button>
                      <button
                        onClick={() => setSelectedCust(c)}
                        className="px-2.5 py-1 border border-slate-200 text-xs font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        History
                      </button>
                      {outstanding > 0 && (
                        <a
                          href={buildWhatsAppReminderUrl(
                            c.mobile,
                            state.settings.shopName,
                            c.name,
                            c.parlourName,
                            outstanding,
                            state.settings.upiId
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 border border-slate-200 text-xs font-medium rounded-lg hover:bg-slate-50 inline-flex items-center gap-1"
                        >
                          <IconWhatsApp className="w-3.5 h-3.5 text-emerald-600" /> Remind
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collect Payment Modal */}
      {collectModalCust && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCollectPayment}
            className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 border border-slate-200 shadow-xl"
          >
            <h3 className="font-bold text-slate-900">
              Collect Payment: {collectModalCust.parlourName}
            </h3>
            <p className="text-xs text-slate-500">
              Udhaar: {formatINR(getCustomerOutstanding(state, collectModalCust))}
            </p>
            <input
              type="number"
              required
              min={1}
              value={collectAmount}
              onChange={(e) => setCollectAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <select
              value={collectMode}
              onChange={(e) =>
                setCollectMode(e.target.value as "cash" | "upi" | "bank")
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
              <option value="bank">Bank / NEFT</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCollectModalCust(null)}
                className="px-3 py-2 border border-slate-200 text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* History Modal */}
      {selectedCust && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 border border-slate-200 shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900">
                {selectedCust.parlourName} - Bills
              </h3>
              <button
                onClick={() => setSelectedCust(null)}
                className="text-slate-500 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {state.sales
                .filter((s) => s.customerId === selectedCust.id)
                .map((inv) => (
                  <div key={inv.id} className="py-2 flex justify-between">
                    <div>
                      <p className="font-mono font-semibold">{inv.invoiceNo}</p>
                      <p className="text-slate-500">{inv.date}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatINR(inv.grandTotal)}</p>
                      <p className="text-slate-500">
                        Paid {formatINR(inv.paidAmount)}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCustomer}
            className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 border border-slate-200 shadow-xl text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">Add Customer</h3>
            <input
              required
              value={parlourName}
              onChange={(e) => setParlourName(e.target.value)}
              placeholder="Parlour / Shop Name"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Customer / Beautician Name"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <input
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="Mobile Number"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                value={custState}
                onChange={(e) => setCustState(e.target.value)}
                placeholder="State"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={creditLimit}
                onChange={(e) => setCreditLimit(Number(e.target.value))}
                placeholder="Credit Limit"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                value={creditDays}
                onChange={(e) => setCreditDays(Number(e.target.value))}
                placeholder="Credit Days"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-3 py-2 border border-slate-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white font-semibold rounded-lg cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
