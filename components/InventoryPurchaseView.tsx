"use client";

import React, { useState } from "react";
import { useERP } from "@/lib/erp-context";
import {
  addDays,
  daysBetween,
  formatINR,
  getProductTotalStock,
  TODAY_ISO,
} from "@/lib/erp-utils";
import { PaymentMode, PurchaseItem } from "@/lib/types";

export function InventoryPurchaseView({
  mode = "stock",
}: {
  mode?: "stock" | "purchase" | "schemes";
}) {
  const { state, addProduct, createPurchase, updateProductScheme } = useERP();
  const [search, setSearch] = useState("");
  const [showAddProduct, setShowAddProduct] = useState(false);

  // Add Product Form
  const [pName, setPName] = useState("");
  const [pBrand, setPBrand] = useState("Lakme");
  const [pGst, setPGst] = useState(18);
  const [pBarcode, setPBarcode] = useState("");
  const [pBatchNo, setPBatchNo] = useState("B-1001");
  const [pExpiry, setPExpiry] = useState("2027-12-31");
  const [pQty, setPQty] = useState(20);
  const [pCost, setPCost] = useState(200);
  const [pWholesale, setPWholesale] = useState(270);
  const [pRetail, setPRetail] = useState(350);
  const [pMrp, setPMrp] = useState(399);

  // Purchase Entry Form
  const [supplierId, setSupplierId] = useState(state.suppliers[0]?.id ?? "");
  const [billNo, setBillNo] = useState("");
  const [isReturn, setIsReturn] = useState(false);
  const [purPaymentMode, setPurPaymentMode] = useState<PaymentMode>("credit");
  const [purPaid, setPurPaid] = useState("");
  const [purProductId, setPurProductId] = useState(state.products[0]?.id ?? "");
  const [purBatchNo, setPurBatchNo] = useState("NEW-2611");
  const [purExpiry, setPurExpiry] = useState("2028-06-30");
  const [purQty, setPurQty] = useState(10);
  const [purFreeQty, setPurFreeQty] = useState(2);
  const [purRate, setPurRate] = useState(280);
  const [purItems, setPurItems] = useState<PurchaseItem[]>([]);

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    addProduct({
      name: pName.trim(),
      brand: pBrand.trim(),
      category: "Cosmetics",
      hsnCode: "33049990",
      gstRate: pGst,
      barcode: pBarcode.trim() || String(Date.now()).slice(-13),
      unit: "pcs",
      minStockAlert: 10,
      batches: [
        {
          id: `b-${Date.now()}`,
          batchNo: pBatchNo,
          expiryDate: pExpiry,
          qty: pQty,
          purchaseRate: pCost,
          mrp: pMrp,
          wholesaleRate: pWholesale,
          retailRate: pRetail,
          receivedDate: TODAY_ISO,
        },
      ],
    });
    setPName("");
    setPBarcode("");
    setShowAddProduct(false);
  };

  const handleAddPurchaseItem = () => {
    const prod = state.products.find((p) => p.id === purProductId);
    if (!prod || purQty <= 0) return;
    const latestBatch = prod.batches[0];
    const taxable = purQty * purRate;
    const gstAmount = (taxable * prod.gstRate) / 100;
    const newItem: PurchaseItem = {
      productId: prod.id,
      productName: prod.name,
      brand: prod.brand,
      hsnCode: prod.hsnCode,
      batchNo: purBatchNo.trim() || "B-NEW",
      expiryDate: purExpiry,
      qty: purQty,
      freeQty: purFreeQty,
      purchaseRate: purRate,
      mrp: latestBatch?.mrp ?? purRate * 1.8,
      wholesaleRate: latestBatch?.wholesaleRate ?? purRate * 1.3,
      retailRate: latestBatch?.retailRate ?? purRate * 1.6,
      gstRate: prod.gstRate,
      taxableAmount: Number(taxable.toFixed(2)),
      gstAmount: Number(gstAmount.toFixed(2)),
      totalAmount: Number((taxable + gstAmount).toFixed(2)),
    };
    setPurItems((prev) => [...prev, newItem]);
  };

  const handleSavePurchase = () => {
    const sup = state.suppliers.find((s) => s.id === supplierId);
    if (!sup || purItems.length === 0) return;
    const subTotal = purItems.reduce((s, i) => s + i.taxableAmount, 0);
    const totalGst = purItems.reduce((s, i) => s + i.gstAmount, 0);
    const grandTotal = purItems.reduce((s, i) => s + i.totalAmount, 0);
    const paidAmount =
      purPaymentMode === "credit"
        ? 0
        : purPaid !== ""
        ? Math.min(grandTotal, Number(purPaid) || 0)
        : grandTotal;

    createPurchase({
      billNo: billNo.trim() || `PB-${Date.now().toString().slice(-4)}`,
      date: TODAY_ISO,
      supplierId: sup.id,
      supplierName: sup.companyName,
      items: purItems,
      subTotal: Number(subTotal.toFixed(2)),
      totalGst: Number(totalGst.toFixed(2)),
      grandTotal: Number(grandTotal.toFixed(2)),
      paidAmount,
      paymentMode: purPaymentMode,
      dueDate: addDays(TODAY_ISO, sup.creditDays),
      isReturn,
    });
    setPurItems([]);
    setBillNo("");
    setPurPaid("");
  };

  const filtered = state.products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode.includes(search)
  );

  return (
    <div className="space-y-4 w-full">
      {/* MODE 1: STOCK & EXPIRY */}
      {mode === "stock" && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900">
                Stock, Batch &amp; Expiry
              </h1>
              <p className="text-xs text-slate-500">
                Track available stock, batch numbers, expiry dates &amp; valuation
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or barcode..."
                className="flex-1 min-w-0 px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
              <button
                onClick={() => setShowAddProduct(true)}
                className="px-3.5 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
              >
                + Add Product
              </button>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {filtered.map((p) => {
              const totalQty = getProductTotalStock(p);
              const firstBatch = p.batches[0];
              return (
                <div key={p.id} className="py-3 space-y-1 text-xs">
                  <div className="flex justify-between items-start gap-2">
                    <p className="font-semibold text-sm text-slate-900">{p.name}</p>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold shrink-0">
                      {totalQty} {p.unit}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    {p.brand} • {p.barcode} • W: {formatINR(firstBatch?.wholesaleRate ?? 0)} / R:{" "}
                    {formatINR(firstBatch?.retailRate ?? 0)}
                  </p>
                  {p.batches.map((b) => {
                    const near = daysBetween(TODAY_ISO, b.expiryDate) <= 60;
                    return (
                      <p
                        key={b.id}
                        className={near ? "text-rose-600 font-semibold" : "text-slate-600"}
                      >
                        Batch {b.batchNo} • Exp {b.expiryDate} ({b.qty})
                      </p>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Product / Barcode</th>
                  <th className="py-2.5 px-3 font-semibold">Batches &amp; Expiry</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Stock</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Wholesale / Retail</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Cost Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => {
                  const totalQty = getProductTotalStock(p);
                  const costValue = p.batches.reduce(
                    (s, b) => s + b.qty * b.purchaseRate,
                    0
                  );
                  const firstBatch = p.batches[0];
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.brand} • {p.barcode} • GST {p.gstRate}%
                        </p>
                      </td>
                      <td className="py-2.5 px-3 text-xs space-y-1">
                        {p.batches.map((b) => {
                          const near = daysBetween(TODAY_ISO, b.expiryDate) <= 60;
                          return (
                            <div
                              key={b.id}
                              className={`inline-block mr-1.5 px-2 py-0.5 rounded-md ${
                                near
                                  ? "bg-rose-50 text-rose-700 font-semibold ring-1 ring-rose-200"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {b.batchNo} • {b.expiryDate} ({b.qty})
                            </div>
                          );
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {totalQty} {p.unit}
                      </td>
                      <td className="py-2.5 px-3 text-right text-xs text-slate-700 tabular-nums">
                        W: {formatINR(firstBatch?.wholesaleRate ?? 0)}
                        <br />
                        R: {formatINR(firstBatch?.retailRate ?? 0)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(costValue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODE 2: PURCHASE ENTRY */}
      {mode === "purchase" && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-base sm:text-lg font-bold text-slate-900">
                  {isReturn ? "Purchase Return Form" : "Purchase Entry Form"}
                </h1>
                <p className="text-xs text-slate-500">
                  Add company purchase bills with batch, expiry &amp; free scheme qty
                </p>
              </div>
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isReturn}
                  onChange={(e) => setIsReturn(e.target.checked)}
                />
                Purchase Return
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Supplier / Company
                </label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {state.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Supplier Bill No
                </label>
                <input
                  type="text"
                  value={billNo}
                  onChange={(e) => setBillNo(e.target.value)}
                  placeholder="e.g. HUL-9955"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Payment Mode
                </label>
                <select
                  value={purPaymentMode}
                  onChange={(e) =>
                    setPurPaymentMode(e.target.value as PaymentMode)
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  <option value="credit">Credit (Udhaar)</option>
                  <option value="bank">Bank / NEFT</option>
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-3 border-t border-slate-100 items-end bg-slate-50/60 p-3 rounded-xl">
              <div className="sm:col-span-2 min-w-0">
                <label className="block text-xs font-medium text-slate-600 mb-1">Product</label>
                <select
                  value={purProductId}
                  onChange={(e) => setPurProductId(e.target.value)}
                  className="w-full min-w-0 px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {state.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Batch</label>
                <input
                  type="text"
                  value={purBatchNo}
                  onChange={(e) => setPurBatchNo(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Expiry</label>
                <input
                  type="date"
                  value={purExpiry}
                  onChange={(e) => setPurExpiry(e.target.value)}
                  className="w-full px-2 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Qty + Free
                </label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    min={1}
                    value={purQty}
                    onChange={(e) => setPurQty(Number(e.target.value))}
                    className="w-1/2 px-2 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                  <input
                    type="number"
                    min={0}
                    value={purFreeQty}
                    onChange={(e) => setPurFreeQty(Number(e.target.value))}
                    className="w-1/2 px-2 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
              </div>
              <div className="flex gap-2 items-end">
                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Rate</label>
                  <input
                    type="number"
                    min={0}
                    value={purRate}
                    onChange={(e) => setPurRate(Number(e.target.value))}
                    className="w-full px-2 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddPurchaseItem}
                  className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg shrink-0 whitespace-nowrap cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>

            {purItems.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Product</th>
                        <th className="p-2.5">Batch / Exp</th>
                        <th className="p-2.5 text-right">Qty (+Free)</th>
                        <th className="p-2.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purItems.map((it, i) => (
                        <tr key={i}>
                          <td className="p-2.5 font-medium">{it.productName}</td>
                          <td className="p-2.5">
                            {it.batchNo} / {it.expiryDate}
                          </td>
                          <td className="p-2.5 text-right">
                            {it.qty} {it.freeQty > 0 ? `+${it.freeQty}` : ""}
                          </td>
                          <td className="p-2.5 text-right font-semibold tabular-nums">
                            {formatINR(it.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  {purPaymentMode !== "credit" && (
                    <input
                      type="number"
                      value={purPaid}
                      onChange={(e) => setPurPaid(e.target.value)}
                      placeholder="Paid amount"
                      className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                    />
                  )}
                  <button
                    onClick={handleSavePurchase}
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Save Purchase
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-sm font-bold text-slate-900 mb-3">
              Purchase History
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Bill No</th>
                    <th className="py-2.5 px-3 font-semibold">Date</th>
                    <th className="py-2.5 px-3 font-semibold">Supplier</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.purchases.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold">
                        {p.billNo} {p.isReturn ? "(RETURN)" : ""}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{p.date}</td>
                      <td className="py-2.5 px-3 font-medium">{p.supplierName}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(p.grandTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(p.paidAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: SCHEMES */}
      {mode === "schemes" && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-4">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900">
              Scheme Management (Buy X Get Y Free)
            </h1>
            <p className="text-xs text-slate-500">
              Set automatic free item schemes applied during GST billing
            </p>
          </div>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4">
            {state.products.map((p) => (
              <div
                key={p.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-sm text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">
                    {p.brand} • Scheme:{" "}
                    <span className={p.scheme ? "font-semibold text-slate-800" : ""}>
                      {p.scheme ? p.scheme.label : "None"}
                    </span>
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    onClick={() =>
                      updateProductScheme(p.id, {
                        buyQty: 10,
                        freeQty: 2,
                        label: "Buy 10 Get 2",
                      })
                    }
                    className="px-3 py-1.5 border border-slate-200 text-xs font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    10+2
                  </button>
                  <button
                    onClick={() =>
                      updateProductScheme(p.id, {
                        buyQty: 6,
                        freeQty: 1,
                        label: "Buy 6 Get 1",
                      })
                    }
                    className="px-3 py-1.5 border border-slate-200 text-xs font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    6+1
                  </button>
                  {p.scheme && (
                    <button
                      onClick={() => updateProductScheme(p.id, undefined)}
                      className="px-3 py-1.5 border border-slate-200 text-xs text-slate-500 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Simple Add Product Modal */}
      {showAddProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleAddProduct}
            className="bg-white rounded-xl max-w-md w-full p-5 space-y-3 border border-slate-200 shadow-xl text-xs"
          >
            <h3 className="text-base font-bold text-slate-900">Add Product</h3>
            <input
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Product Name"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={pBrand}
                onChange={(e) => setPBrand(e.target.value)}
                placeholder="Brand"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                value={pBarcode}
                onChange={(e) => setPBarcode(e.target.value)}
                placeholder="Barcode"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={pBatchNo}
                onChange={(e) => setPBatchNo(e.target.value)}
                placeholder="Batch No"
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
              <input
                type="date"
                value={pExpiry}
                onChange={(e) => setPExpiry(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={pQty}
                onChange={(e) => setPQty(Number(e.target.value))}
                placeholder="Qty"
                className="px-2 py-2 border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                value={pCost}
                onChange={(e) => setPCost(Number(e.target.value))}
                placeholder="Cost"
                className="px-2 py-2 border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                value={pWholesale}
                onChange={(e) => setPWholesale(Number(e.target.value))}
                placeholder="Wholesale"
                className="px-2 py-2 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={pRetail}
                onChange={(e) => setPRetail(Number(e.target.value))}
                placeholder="Retail"
                className="px-2 py-2 border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                value={pMrp}
                onChange={(e) => setPMrp(Number(e.target.value))}
                placeholder="MRP"
                className="px-2 py-2 border border-slate-200 rounded-lg"
              />
              <select
                value={pGst}
                onChange={(e) => setPGst(Number(e.target.value))}
                className="px-2 py-2 border border-slate-200 rounded-lg bg-white"
              >
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST</option>
                <option value={28}>28% GST</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddProduct(false)}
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
