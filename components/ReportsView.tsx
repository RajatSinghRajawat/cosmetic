"use client";

import React, { useState } from "react";
import { useERP } from "@/lib/erp-context";
import {
  daysBetween,
  formatINR,
  getCustomerOutstanding,
  getProductTotalStock,
  getSupplierPayable,
  TODAY_ISO,
} from "@/lib/erp-utils";

type ReportKey =
  | "daily_sales"
  | "outstanding"
  | "supplier_payable"
  | "stock_movement"
  | "product_profit"
  | "brand_profit"
  | "schemes"
  | "salesman"
  | "gst"
  | "pnl_balance";

export function ReportsView() {
  const { state } = useERP();
  const [report, setReport] = useState<ReportKey>("daily_sales");

  const todaysSales = state.sales.filter((s) => s.date === TODAY_ISO);
  const todaysSalesSum = todaysSales.reduce((s, i) => s + i.grandTotal, 0);
  const todaysCollectionSum =
    todaysSales.reduce((s, i) => s + i.paidAmount, 0) +
    state.payments
      .filter((p) => p.date === TODAY_ISO && p.type === "receipt")
      .reduce((s, p) => s + p.amount, 0);

  const productStats = state.products.map((p) => {
    const soldItems = state.sales.flatMap((inv) =>
      inv.items
        .filter((it) => it.productId === p.id)
        .map((it) => ({ ...it, date: inv.date }))
    );
    const soldQty = soldItems.reduce((s, it) => s + it.qty, 0);
    const freeGiven = soldItems.reduce((s, it) => s + it.freeQty, 0);
    const revenue = soldItems.reduce((s, it) => s + it.taxableAmount, 0);
    const costOfSold = soldItems.reduce(
      (s, it) => s + it.purchaseRate * (it.qty + it.freeQty),
      0
    );
    const profit = revenue - costOfSold;
    const stockQty = getProductTotalStock(p);
    const stockCost = p.batches.reduce((s, b) => s + b.qty * b.purchaseRate, 0);
    const lastSoldDate =
      soldItems[0]?.date ?? p.batches[0]?.receivedDate ?? TODAY_ISO;
    const daysUnsold = daysBetween(lastSoldDate, TODAY_ISO);
    const b0 = p.batches[0];
    const marginPct =
      b0 && b0.wholesaleRate > 0
        ? Math.round(((b0.wholesaleRate - b0.purchaseRate) / b0.wholesaleRate) * 100)
        : 0;
    return {
      product: p,
      soldQty,
      freeGiven,
      profit,
      stockQty,
      stockCost,
      daysUnsold,
      marginPct,
    };
  });

  const brandProfitMap: Record<
    string,
    { revenue: number; profit: number; units: number }
  > = {};
  for (const inv of state.sales) {
    for (const it of inv.items) {
      if (!brandProfitMap[it.brand]) {
        brandProfitMap[it.brand] = { revenue: 0, profit: 0, units: 0 };
      }
      brandProfitMap[it.brand].revenue += it.taxableAmount;
      brandProfitMap[it.brand].profit +=
        it.taxableAmount - it.purchaseRate * (it.qty + it.freeQty);
      brandProfitMap[it.brand].units += it.qty;
    }
  }

  const salesmanMap: Record<string, { bills: number; total: number }> = {};
  for (const inv of state.sales) {
    if (!salesmanMap[inv.salesman]) {
      salesmanMap[inv.salesman] = { bills: 0, total: 0 };
    }
    salesmanMap[inv.salesman].bills += 1;
    salesmanMap[inv.salesman].total += inv.grandTotal;
  }

  const totalSalesTaxable = state.sales.reduce(
    (s, inv) => s + inv.subTotal - inv.totalDiscount,
    0
  );
  const totalCogs = state.sales.reduce(
    (s, inv) =>
      s +
      inv.items.reduce(
        (is, it) => is + it.purchaseRate * (it.qty + it.freeQty),
        0
      ),
    0
  );
  const grossProfit = totalSalesTaxable - totalCogs;
  const totalExpenses = state.expenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = grossProfit - totalExpenses;

  const outputCgst = state.sales.reduce((s, i) => s + i.totalCgst, 0);
  const outputSgst = state.sales.reduce((s, i) => s + i.totalSgst, 0);
  const outputIgst = state.sales.reduce((s, i) => s + i.totalIgst, 0);
  const inputGst = state.purchases
    .filter((p) => !p.isReturn)
    .reduce((s, p) => s + p.totalGst, 0);

  const totalStockValuation = productStats.reduce((s, x) => s + x.stockCost, 0);
  const totalReceivables = state.customers.reduce(
    (s, c) => s + getCustomerOutstanding(state, c),
    0
  );
  const totalPayables = state.suppliers.reduce(
    (s, sup) => s + getSupplierPayable(state, sup),
    0
  );
  const latestCash = state.cashClosings[0]?.physicalCash ?? 12000;

  return (
    <div className="space-y-4 w-full">
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900">
            Reports &amp; Business Intelligence
          </h1>
          <p className="text-xs text-slate-500">
            Select a report below to view live sales, stock, profit, GST &amp; P&amp;L
          </p>
        </div>
        <select
          value={report}
          onChange={(e) => setReport(e.target.value as ReportKey)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white font-medium focus:outline-none focus:ring-2 focus:ring-slate-900/10"
        >
          <option value="daily_sales">1. Daily Sales &amp; Collection</option>
          <option value="outstanding">2. Customer Outstanding (Udhaar)</option>
          <option value="supplier_payable">3. Supplier Payable</option>
          <option value="stock_movement">
            4. Fast / Slow / Dead Stock &amp; Valuation
          </option>
          <option value="product_profit">5. Product Margin &amp; Profit</option>
          <option value="brand_profit">6. Company / Brand Profit</option>
          <option value="schemes">7. Scheme Report (Free Items)</option>
          <option value="salesman">8. Salesman &amp; Expense Report</option>
          <option value="gst">9. GST Report (CGST / SGST / IGST)</option>
          <option value="pnl_balance">10. Profit &amp; Loss + Balance Sheet</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {report === "daily_sales" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50">
                <p className="text-xs text-slate-500">Aaj Ki Sale (Today)</p>
                <p className="text-xl font-bold tabular-nums mt-1">{formatINR(todaysSalesSum)}</p>
              </div>
              <div className="p-4 border border-slate-200 rounded-xl bg-emerald-50/40">
                <p className="text-xs text-slate-500">Aaj Ka Collection</p>
                <p className="text-xl font-bold text-emerald-700 tabular-nums mt-1">
                  {formatINR(todaysCollectionSum)}
                </p>
              </div>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Bill No</th>
                    <th className="py-2.5 px-3 font-semibold">Customer</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todaysSales.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2.5 px-3 font-mono text-xs">{inv.invoiceNo}</td>
                      <td className="py-2.5 px-3">{inv.parlourName}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(inv.grandTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(inv.paidAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {report === "outstanding" && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Customer / Parlour</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Udhaar Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 px-3">
                      {c.parlourName} ({c.name})
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      {formatINR(getCustomerOutstanding(state, c))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {report === "supplier_payable" && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Company / Supplier</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.suppliers.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-3">{s.companyName}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                      {formatINR(getSupplierPayable(state, s))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {report === "stock_movement" && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-2 rounded-lg inline-block">
              Total Stock Cost Valuation: {formatINR(totalStockValuation)}
            </p>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Product</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Sold</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Stock</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Days Unsold</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productStats
                    .sort((a, b) => b.soldQty - a.soldQty)
                    .map((x) => (
                      <tr key={x.product.id}>
                        <td className="py-2.5 px-3">{x.product.name}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{x.soldQty}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{x.stockQty}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{x.daysUnsold}d</td>
                        <td className="py-2.5 px-3 text-right text-xs font-semibold">
                          <span
                            className={`px-2 py-0.5 rounded-md ${
                              x.soldQty >= 5
                                ? "bg-emerald-50 text-emerald-700"
                                : x.soldQty > 0
                                ? "bg-amber-50 text-amber-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {x.soldQty >= 5
                              ? "Fast"
                              : x.soldQty > 0
                              ? "Slow"
                              : "Dead Stock"}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {report === "product_profit" && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Product</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Margin %</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productStats.map((x) => (
                  <tr key={x.product.id}>
                    <td className="py-2.5 px-3">{x.product.name}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{x.marginPct}%</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 tabular-nums">
                      {formatINR(x.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {report === "brand_profit" && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Brand / Company</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Units</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Revenue</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {Object.entries(brandProfitMap).map(([brand, d]) => (
                  <tr key={brand}>
                    <td className="py-2.5 px-3 font-medium">{brand}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{d.units}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(d.revenue)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-emerald-700 tabular-nums">
                      {formatINR(d.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {report === "schemes" && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Product</th>
                  <th className="py-2.5 px-3 font-semibold">Scheme</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Free Given</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {productStats
                  .filter((x) => x.freeGiven > 0 || x.product.scheme)
                  .map((x) => (
                    <tr key={x.product.id}>
                      <td className="py-2.5 px-3">{x.product.name}</td>
                      <td className="py-2.5 px-3 text-xs text-slate-500">
                        {x.product.scheme?.label ?? "Manual"}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {x.freeGiven} {x.product.unit}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {report === "salesman" && (
          <div className="space-y-4 text-sm">
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Salesman</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Bills</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.entries(salesmanMap).map(([name, d]) => (
                    <tr key={name}>
                      <td className="py-2.5 px-3 font-medium">{name}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{d.bills}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(d.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-2 rounded-lg inline-block">
              Total Shop Expenses: {formatINR(totalExpenses)}
            </p>
          </div>
        )}

        {report === "gst" && (
          <div className="max-w-sm space-y-2 text-sm bg-slate-50/60 p-4 rounded-xl border border-slate-200">
            <div className="flex justify-between">
              <span>Output CGST</span>
              <span className="tabular-nums">{formatINR(outputCgst)}</span>
            </div>
            <div className="flex justify-between">
              <span>Output SGST</span>
              <span className="tabular-nums">{formatINR(outputSgst)}</span>
            </div>
            <div className="flex justify-between">
              <span>Output IGST</span>
              <span className="tabular-nums">{formatINR(outputIgst)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Input GST (ITC)</span>
              <span className="tabular-nums">-{formatINR(inputGst)}</span>
            </div>
            <div className="flex justify-between font-bold border-t border-slate-200 pt-2">
              <span>Net GST Payable</span>
              <span className="tabular-nums">
                {formatINR(
                  Math.max(0, outputCgst + outputSgst + outputIgst - inputGst)
                )}
              </span>
            </div>
          </div>
        )}

        {report === "pnl_balance" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div className="space-y-2 bg-slate-50/60 p-4 rounded-xl border border-slate-200">
              <h3 className="font-bold text-slate-900">Profit &amp; Loss</h3>
              <div className="flex justify-between">
                <span>Net Sales</span>
                <span className="tabular-nums">{formatINR(totalSalesTaxable)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cost of Goods</span>
                <span className="tabular-nums">-{formatINR(totalCogs)}</span>
              </div>
              <div className="flex justify-between">
                <span>Expenses</span>
                <span className="tabular-nums">-{formatINR(totalExpenses)}</span>
              </div>
              <div className="flex justify-between font-bold border-t border-slate-200 pt-2">
                <span>Net Profit</span>
                <span className="text-emerald-700 tabular-nums">{formatINR(netProfit)}</span>
              </div>
            </div>

            <div className="space-y-2 bg-slate-50/60 p-4 rounded-xl border border-slate-200">
              <h3 className="font-bold text-slate-900">Balance Sheet</h3>
              <div className="flex justify-between">
                <span>Stock Value</span>
                <span className="tabular-nums">{formatINR(totalStockValuation)}</span>
              </div>
              <div className="flex justify-between">
                <span>Customer Udhaar</span>
                <span className="tabular-nums">{formatINR(totalReceivables)}</span>
              </div>
              <div className="flex justify-between">
                <span>Cash in Hand</span>
                <span className="tabular-nums">{formatINR(latestCash)}</span>
              </div>
              <div className="flex justify-between">
                <span>Supplier Payable</span>
                <span className="tabular-nums">-{formatINR(totalPayables)}</span>
              </div>
              <div className="flex justify-between font-bold border-t border-slate-200 pt-2">
                <span>Net Capital</span>
                <span className="tabular-nums">
                  {formatINR(
                    totalStockValuation +
                      totalReceivables +
                      latestCash -
                      totalPayables
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
