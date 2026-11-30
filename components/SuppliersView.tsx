"use client";

import React, { useState } from "react";
import { useERP } from "@/lib/erp-context";
import { formatINR, getSupplierPayable, TODAY_ISO } from "@/lib/erp-utils";
import { Supplier } from "@/lib/types";

export function SuppliersView() {
  const { state, addSupplier, recordPayment } = useERP();
  const [showAdd, setShowAdd] = useState(false);
  const [payModalSup, setPayModalSup] = useState<Supplier | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState<"bank" | "upi" | "cash">("bank");

  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [mobile, setMobile] = useState("");
  const [gstin, setGstin] = useState("");
  const [creditDays, setCreditDays] = useState(15);

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    addSupplier({
      companyName: companyName.trim(),
      contactPerson: contactPerson.trim(),
      mobile: mobile.trim(),
      address: "",
      state: state.settings.state,
      gstin: gstin.trim(),
      creditDays,
      openingPayable: 0,
    });
    setCompanyName("");
    setContactPerson("");
    setMobile("");
    setGstin("");
    setShowAdd(false);
  };

  const handlePaySupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalSup) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) return;

    recordPayment({
      date: TODAY_ISO,
      type: "payment",
      partyId: payModalSup.id,
      partyName: payModalSup.companyName,
      amount: amt,
      mode: payMode,
      notes: "Supplier bill payment",
    });
    setPayAmount("");
    setPayModalSup(null);
  };

  return (
    <div className="space-y-4 w-full">
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900">
            Suppliers / Companies
          </h1>
          <p className="text-xs text-slate-500">
            Manage distributor payables, credit days &amp; company purchases
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 shrink-0 whitespace-nowrap cursor-pointer"
        >
          + Add Supplier
        </button>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {state.suppliers.map((s) => {
            const payable = getSupplierPayable(state, s);
            return (
              <div key={s.id} className="py-3 space-y-2 text-xs">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">
                      {s.companyName}
                    </p>
                    <p className="text-slate-500">
                      {s.contactPerson} • {s.creditDays} Days Credit
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Payable</p>
                    <p
                      className={`font-bold text-sm tabular-nums ${
                        payable > 0 ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {formatINR(payable)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setPayModalSup(s)}
                  className="w-full py-1.5 bg-slate-900 text-white rounded-lg font-semibold"
                >
                  Pay Supplier
                </button>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Company Name</th>
                <th className="py-2.5 px-3 font-semibold">Credit Terms</th>
                <th className="py-2.5 px-3 font-semibold text-right">Total Bought</th>
                <th className="py-2.5 px-3 font-semibold text-right">Payable</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.suppliers.map((s) => {
                const payable = getSupplierPayable(state, s);
                const supPurchases = state.purchases.filter(
                  (p) => p.supplierId === s.id
                );
                const totalBought = supPurchases
                  .filter((p) => !p.isReturn)
                  .reduce((sum, p) => sum + p.grandTotal, 0);

                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <p className="font-medium text-slate-900">{s.companyName}</p>
                      <p className="text-xs text-slate-500">
                        {s.contactPerson} • {s.mobile}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                        {s.creditDays} Days
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">
                      {formatINR(totalBought)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-semibold tabular-nums ${
                        payable > 0 ? "text-rose-600" : "text-emerald-700"
                      }`}
                    >
                      {formatINR(payable)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setPayModalSup(s)}
                        className="px-3 py-1 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        Pay
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {payModalSup && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handlePaySupplier}
            className="bg-white rounded-xl max-w-sm w-full p-5 space-y-3 border border-slate-200 shadow-xl"
          >
            <h3 className="font-bold text-slate-900">
              Pay: {payModalSup.companyName}
            </h3>
            <p className="text-xs text-slate-500">
              Payable: {formatINR(getSupplierPayable(state, payModalSup))}
            </p>
            <input
              type="number"
              required
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <select
              value={payMode}
              onChange={(e) =>
                setPayMode(e.target.value as "bank" | "upi" | "cash")
              }
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="bank">Bank / NEFT</option>
              <option value="upi">UPI</option>
              <option value="cash">Cash</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayModalSup(null)}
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

      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleAddSupplier}
            className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 border border-slate-200 shadow-xl text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">Add Supplier</h3>
            <input
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Company Name"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <input
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Contact Person"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <input
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="Mobile"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="GSTIN"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <select
                value={creditDays}
                onChange={(e) => setCreditDays(Number(e.target.value))}
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value={7}>7 Days</option>
                <option value={15}>15 Days</option>
                <option value={30}>30 Days</option>
              </select>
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
