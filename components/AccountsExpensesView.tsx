"use client";

import React, { useState } from "react";
import { useERP } from "@/lib/erp-context";
import { formatINR, TODAY_ISO } from "@/lib/erp-utils";
import { ExpenseCategory } from "@/lib/types";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Rent",
  "Salary",
  "Petrol",
  "Transport",
  "Food",
  "Event Expense",
  "Other",
];

export function AccountsExpensesView() {
  const { state, addExpense, addCashClosing } = useERP();
  const [tab, setTab] = useState<"expenses" | "cashbook" | "bank_upi" | "closing">(
    "expenses"
  );

  const [expCategory, setExpCategory] = useState<ExpenseCategory>("Petrol");
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expMode, setExpMode] = useState<"cash" | "upi" | "bank">("cash");

  const latestClosing = state.cashClosings[0];
  const openingCash = latestClosing?.physicalCash ?? 12000;
  const todaysCashIn =
    state.sales
      .filter((s) => s.date === TODAY_ISO && s.paymentMode === "cash")
      .reduce((s, inv) => s + inv.paidAmount, 0) +
    state.payments
      .filter(
        (p) => p.date === TODAY_ISO && p.type === "receipt" && p.mode === "cash"
      )
      .reduce((s, p) => s + p.amount, 0);
  const todaysCashOut =
    state.expenses
      .filter((e) => e.date === TODAY_ISO && e.mode === "cash")
      .reduce((s, e) => s + e.amount, 0) +
    state.payments
      .filter(
        (p) => p.date === TODAY_ISO && p.type === "payment" && p.mode === "cash"
      )
      .reduce((s, p) => s + p.amount, 0);

  const expectedCash = openingCash + todaysCashIn - todaysCashOut;
  const [physicalCashInput, setPhysicalCashInput] = useState(
    String(expectedCash)
  );
  const [closingNotes, setClosingNotes] = useState("");

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount) || 0;
    if (amt <= 0) return;
    addExpense({
      date: TODAY_ISO,
      category: expCategory,
      description: expDesc.trim() || expCategory,
      amount: amt,
      mode: expMode,
    });
    setExpDesc("");
    setExpAmount("");
  };

  const handleSaveClosing = (e: React.FormEvent) => {
    e.preventDefault();
    const physical = Number(physicalCashInput) || 0;
    addCashClosing({
      date: TODAY_ISO,
      openingCash,
      cashReceipts: todaysCashIn,
      cashPayments: todaysCashOut,
      expectedCash,
      physicalCash: physical,
      mismatch: physical - expectedCash,
      notes: closingNotes,
    });
    setClosingNotes("");
  };

  const allEntries = [
    ...state.sales
      .filter((s) => s.paidAmount > 0 && s.paymentMode !== "credit")
      .map((s) => ({
        id: `s-${s.id}`,
        date: s.date,
        label: `Sale ${s.invoiceNo} - ${s.parlourName}`,
        mode: s.paymentMode,
        inAmt: s.paidAmount,
        outAmt: 0,
      })),
    ...state.payments.map((p) => ({
      id: `p-${p.id}`,
      date: p.date,
      label:
        p.type === "receipt"
          ? `Receipt: ${p.partyName}`
          : `Paid: ${p.partyName}`,
      mode: p.mode,
      inAmt: p.type === "receipt" ? p.amount : 0,
      outAmt: p.type === "payment" ? p.amount : 0,
    })),
    ...state.expenses.map((e) => ({
      id: `e-${e.id}`,
      date: e.date,
      label: `${e.category}: ${e.description}`,
      mode: e.mode,
      inAmt: 0,
      outAmt: e.amount,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const cashEntries = allEntries.filter((e) => e.mode === "cash");
  const bankUpiEntries = allEntries.filter(
    (e) => e.mode === "upi" || e.mode === "bank"
  );

  return (
    <div className="space-y-4 w-full">
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900">
            Cash, Bank, UPI &amp; Expenses
          </h1>
          <p className="text-xs text-slate-500">
            Daily expenses, cash book, bank/UPI ledger &amp; cash closing
          </p>
        </div>
        <div className="inline-flex flex-wrap p-1 rounded-lg bg-slate-100 border border-slate-200/70 gap-0.5">
          {(
            [
              ["expenses", "Daily Expense"],
              ["cashbook", "Cash Book"],
              ["bank_upi", "Bank & UPI"],
              ["closing", "Cash Closing"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                tab === id
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "expenses" && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddExpense}
            className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900">Add Daily Expense</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <select
                value={expCategory}
                onChange={(e) =>
                  setExpCategory(e.target.value as ExpenseCategory)
                }
                className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                required
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Description (e.g. Petrol, Rent)"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                required
                type="number"
                min={1}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="Amount (₹)"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <div className="flex gap-2">
                <select
                  value={expMode}
                  onChange={(e) =>
                    setExpMode(e.target.value as "cash" | "upi" | "bank")
                  }
                  className="flex-1 px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank">Bank</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 text-white font-semibold rounded-lg shrink-0 cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </form>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold">Category</th>
                    <th className="py-2.5 px-3 font-semibold">Description</th>
                    <th className="py-2.5 px-3 font-semibold">Mode</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.expenses.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 text-xs text-slate-500">{e.date}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                          {e.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{e.description}</td>
                      <td className="py-2.5 px-3 text-xs uppercase text-slate-500">
                        {e.mode}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(e.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "cashbook" && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Particulars</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Cash In</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Cash Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cashEntries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-xs text-slate-500">{e.date}</td>
                    <td className="py-2.5 px-3">{e.label}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 font-medium tabular-nums">
                      {e.inAmt > 0 ? formatINR(e.inAmt) : "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-600 font-medium tabular-nums">
                      {e.outAmt > 0 ? formatINR(e.outAmt) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "bank_upi" && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Particulars</th>
                  <th className="py-2.5 px-3 font-semibold">Mode</th>
                  <th className="py-2.5 px-3 font-semibold text-right">In (+)</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Out (-)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bankUpiEntries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 text-xs text-slate-500">{e.date}</td>
                    <td className="py-2.5 px-3">{e.label}</td>
                    <td className="py-2.5 px-3 text-xs uppercase text-slate-500">
                      {e.mode}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 font-medium tabular-nums">
                      {e.inAmt > 0 ? formatINR(e.inAmt) : "—"}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-600 font-medium tabular-nums">
                      {e.outAmt > 0 ? formatINR(e.outAmt) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "closing" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleSaveClosing}
            className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3 text-sm"
          >
            <h2 className="font-bold text-slate-900">
              Daily Cash Closing ({TODAY_ISO})
            </h2>
            <div className="text-xs space-y-1.5 text-slate-600 bg-slate-50 p-3 rounded-lg">
              <div className="flex justify-between">
                <span>Opening Cash</span>
                <span className="font-semibold">{formatINR(openingCash)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>+ Cash Receipts</span>
                <span className="font-semibold">{formatINR(todaysCashIn)}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>- Cash Expenses/Paid</span>
                <span className="font-semibold">{formatINR(todaysCashOut)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Expected Cash</span>
                <span>{formatINR(expectedCash)}</span>
              </div>
            </div>
            <input
              type="number"
              required
              value={physicalCashInput}
              onChange={(e) => setPhysicalCashInput(e.target.value)}
              placeholder="Physical Counted Cash"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <p className="text-xs font-semibold text-slate-700">
              Mismatch: {formatINR((Number(physicalCashInput) || 0) - expectedCash)}
            </p>
            <input
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              placeholder="Notes"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Save Cash Closing
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Cash Mismatch History
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Expected</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Physical</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Mismatch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.cashClosings.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 px-3 text-xs">{c.date}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(c.expectedCash)}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(c.physicalCash)}</td>
                      <td
                        className={`py-2.5 px-3 text-right font-semibold tabular-nums ${
                          c.mismatch === 0 ? "text-emerald-700" : "text-rose-600"
                        }`}
                      >
                        {formatINR(c.mismatch)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
