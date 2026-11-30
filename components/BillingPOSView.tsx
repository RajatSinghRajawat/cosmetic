"use client";

import React, { useMemo, useState } from "react";
import { useERP } from "@/lib/erp-context";
import {
  addDays,
  buildWhatsAppBillUrl,
  formatINR,
  getCustomerOutstanding,
  getEarliestExpiryBatch,
  getProductTotalStock,
  TODAY_ISO,
} from "@/lib/erp-utils";
import {
  InvoiceItem,
  PaymentMode,
  Product,
  SalesInvoice,
  SaleType,
} from "@/lib/types";
import { IconBarcode, IconPrinter, IconWhatsApp } from "./Icons";

export function BillingPOSView() {
  const { state, createSale } = useERP();

  const [viewMode, setViewMode] = useState<"new_bill" | "bills_list">("new_bill");
  const [saleType, setSaleType] = useState<SaleType>("wholesale");
  const [customerId, setCustomerId] = useState<string>(
    state.customers[0]?.id ?? ""
  );
  const [salesman, setSalesman] = useState("Rahul");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [selectedProdId, setSelectedProdId] = useState<string>(
    state.products[0]?.id ?? ""
  );
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("cash");
  const [paidAmountInput, setPaidAmountInput] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<SalesInvoice | null>(null);

  const selectedCustomer = state.customers.find((c) => c.id === customerId);
  const taxType =
    selectedCustomer &&
    selectedCustomer.state.trim().toLowerCase() !==
      state.settings.state.trim().toLowerCase()
      ? "igst"
      : "cgst_sgst";

  const recalcItem = (
    item: InvoiceItem,
    currentTaxType: "cgst_sgst" | "igst",
    product?: Product
  ): InvoiceItem => {
    const scheme = product?.scheme;
    const autoFree =
      scheme && scheme.buyQty > 0
        ? Math.floor(item.qty / scheme.buyQty) * scheme.freeQty
        : item.freeQty;

    const gross = item.qty * item.rate;
    const disc = (gross * item.discountPercent) / 100;
    const taxable = Math.max(0, gross - disc);
    const gstTotal = (taxable * item.gstRate) / 100;
    const cgst = currentTaxType === "cgst_sgst" ? gstTotal / 2 : 0;
    const sgst = currentTaxType === "cgst_sgst" ? gstTotal / 2 : 0;
    const igst = currentTaxType === "igst" ? gstTotal : 0;

    return {
      ...item,
      freeQty: autoFree,
      taxableAmount: Number(taxable.toFixed(2)),
      cgst: Number(cgst.toFixed(2)),
      sgst: Number(sgst.toFixed(2)),
      igst: Number(igst.toFixed(2)),
      totalAmount: Number((taxable + gstTotal).toFixed(2)),
    };
  };

  const addProductToBill = (product: Product) => {
    const batch = getEarliestExpiryBatch(product);
    if (!batch || batch.qty <= 0) {
      setMsg(`Out of stock: ${product.name}`);
      return;
    }

    const rate = saleType === "wholesale" ? batch.wholesaleRate : batch.retailRate;
    setItems((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === product.id && i.batchId === batch.id
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        const updated = { ...next[existingIdx], qty: next[existingIdx].qty + 1 };
        next[existingIdx] = recalcItem(updated, taxType, product);
        return next;
      }
      const newItem = recalcItem(
        {
          productId: product.id,
          productName: product.name,
          brand: product.brand,
          hsnCode: product.hsnCode,
          batchId: batch.id,
          batchNo: batch.batchNo,
          expiryDate: batch.expiryDate,
          qty: 1,
          freeQty: 0,
          rate,
          purchaseRate: batch.purchaseRate,
          discountPercent: 0,
          gstRate: product.gstRate,
          taxableAmount: 0,
          cgst: 0,
          sgst: 0,
          igst: 0,
          totalAmount: 0,
        },
        taxType,
        product
      );
      return [...prev, newItem];
    });
    setMsg(`Added: ${product.name}`);
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    const match = state.products.find(
      (p) =>
        p.barcode === code ||
        p.name.toLowerCase().includes(code.toLowerCase())
    );
    if (match) {
      addProductToBill(match);
      setBarcodeInput("");
    } else {
      setMsg(`Barcode "${code}" not found`);
    }
  };

  const handleAddSelectedProduct = () => {
    const prod = state.products.find((p) => p.id === selectedProdId);
    if (prod) addProductToBill(prod);
  };

  const handleSaleTypeChange = (nextType: SaleType) => {
    setSaleType(nextType);
    setItems((prev) =>
      prev.map((item) => {
        const prod = state.products.find((p) => p.id === item.productId);
        const batch = prod?.batches.find((b) => b.id === item.batchId);
        if (!batch) return item;
        const rate =
          nextType === "wholesale" ? batch.wholesaleRate : batch.retailRate;
        return recalcItem({ ...item, rate }, taxType, prod);
      })
    );
  };

  const updateItemField = (
    idx: number,
    field: "qty" | "rate" | "discountPercent" | "freeQty",
    val: number
  ) => {
    setItems((prev) => {
      const next = [...prev];
      const target = { ...next[idx], [field]: Math.max(0, val) };
      const prod = state.products.find((p) => p.id === target.productId);
      if (field === "freeQty") {
        const gross = target.qty * target.rate;
        const disc = (gross * target.discountPercent) / 100;
        const taxable = Math.max(0, gross - disc);
        const gstTotal = (taxable * target.gstRate) / 100;
        next[idx] = {
          ...target,
          taxableAmount: Number(taxable.toFixed(2)),
          cgst: taxType === "cgst_sgst" ? Number((gstTotal / 2).toFixed(2)) : 0,
          sgst: taxType === "cgst_sgst" ? Number((gstTotal / 2).toFixed(2)) : 0,
          igst: taxType === "igst" ? Number(gstTotal.toFixed(2)) : 0,
          totalAmount: Number((taxable + gstTotal).toFixed(2)),
        };
      } else {
        next[idx] = recalcItem(target, taxType, prod);
      }
      return next;
    });
  };

  const totals = useMemo(() => {
    const subTotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
    const totalDiscount = items.reduce(
      (s, i) => s + (i.qty * i.rate * i.discountPercent) / 100,
      0
    );
    const totalCgst = items.reduce((s, i) => s + i.cgst, 0);
    const totalSgst = items.reduce((s, i) => s + i.sgst, 0);
    const totalIgst = items.reduce((s, i) => s + i.igst, 0);
    const grandTotal = items.reduce((s, i) => s + i.totalAmount, 0);
    return {
      subTotal: Number(subTotal.toFixed(2)),
      totalDiscount: Number(totalDiscount.toFixed(2)),
      totalCgst: Number(totalCgst.toFixed(2)),
      totalSgst: Number(totalSgst.toFixed(2)),
      totalIgst: Number(totalIgst.toFixed(2)),
      grandTotal: Number(grandTotal.toFixed(2)),
    };
  }, [items]);

  const paidAmount =
    paymentMode === "credit"
      ? 0
      : paidAmountInput !== ""
      ? Math.min(totals.grandTotal, Math.max(0, Number(paidAmountInput) || 0))
      : totals.grandTotal;

  const newUdhaar = Math.max(0, totals.grandTotal - paidAmount);
  const currentOutstanding = selectedCustomer
    ? getCustomerOutstanding(state, selectedCustomer)
    : 0;
  const projectedOutstanding = currentOutstanding + newUdhaar;
  const creditLimitExceeded =
    selectedCustomer &&
    selectedCustomer.creditLimit > 0 &&
    projectedOutstanding > selectedCustomer.creditLimit;

  const handleGenerateBill = () => {
    if (!selectedCustomer || items.length === 0) return;
    const saved = createSale({
      date: TODAY_ISO,
      saleType,
      taxType,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      parlourName: selectedCustomer.parlourName,
      customerMobile: selectedCustomer.mobile,
      salesman,
      items,
      subTotal: totals.subTotal,
      totalDiscount: totals.totalDiscount,
      totalCgst: totals.totalCgst,
      totalSgst: totals.totalSgst,
      totalIgst: totals.totalIgst,
      grandTotal: totals.grandTotal,
      paidAmount,
      paymentMode,
      dueDate: addDays(TODAY_ISO, selectedCustomer.creditDays),
      notes,
    });
    setItems([]);
    setPaidAmountInput("");
    setNotes("");
    setActiveInvoice(saved);
  };

  return (
    <div className="space-y-4 w-full">
      {/* Segmented Header */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900">
            GST Billing &amp; POS
          </h1>
          <p className="text-xs text-slate-500">
            Wholesale / Retail invoicing with barcode, schemes &amp; GST
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg bg-slate-100 border border-slate-200/70">
          <button
            onClick={() => setViewMode("new_bill")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition cursor-pointer ${
              viewMode === "new_bill"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            + New Bill
          </button>
          <button
            onClick={() => setViewMode("bills_list")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition cursor-pointer ${
              viewMode === "bills_list"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            All Bills ({state.sales.length})
          </button>
        </div>
      </div>

      {viewMode === "new_bill" && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-5">
          {/* Step 1: Customer & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                1. Bill Type
              </label>
              <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 border border-slate-200/60">
                <button
                  type="button"
                  onClick={() => handleSaleTypeChange("wholesale")}
                  className={`py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                    saleType === "wholesale"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Wholesale
                </button>
                <button
                  type="button"
                  onClick={() => handleSaleTypeChange("retail")}
                  className={`py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                    saleType === "retail"
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  Retail
                </button>
              </div>
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                2. Customer / Parlour
              </label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
              >
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parlourName} ({c.name})
                  </option>
                ))}
              </select>
              {selectedCustomer && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Udhaar: <strong className="text-slate-700">{formatINR(currentOutstanding)}</strong> / Limit:{" "}
                  {formatINR(selectedCustomer.creditLimit)} •{" "}
                  <span className="font-semibold text-slate-700">
                    {taxType === "cgst_sgst" ? "CGST+SGST" : "IGST"}
                  </span>
                </p>
              )}
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                3. Salesman
              </label>
              <select
                value={salesman}
                onChange={(e) => setSalesman(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
              >
                <option value="Rahul">Rahul</option>
                <option value="Deepak">Deepak</option>
                <option value="Self">Self</option>
              </select>
            </div>
          </div>

          {creditLimitExceeded && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-semibold">
              Warning: Customer credit limit ({formatINR(selectedCustomer?.creditLimit ?? 0)}) will be exceeded!
            </div>
          )}

          {/* Step 2: Barcode & Select Product */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pb-4 border-b border-slate-100">
            <form onSubmit={handleBarcodeSubmit} className="flex gap-2 min-w-0">
              <div className="relative flex-1 min-w-0">
                <IconBarcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scan Barcode (e.g. 8901030712345)"
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 shrink-0 whitespace-nowrap cursor-pointer"
              >
                Scan
              </button>
            </form>

            <div className="flex gap-2 min-w-0">
              <select
                value={selectedProdId}
                onChange={(e) => setSelectedProdId(e.target.value)}
                className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
              >
                {state.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Stock: {getProductTotalStock(p)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddSelectedProduct}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 shadow-2xs shrink-0 whitespace-nowrap cursor-pointer"
              >
                + Add Item
              </button>
            </div>
          </div>

          {msg && (
            <div className="text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 flex justify-between items-center">
              <span>{msg}</span>
              <button
                onClick={() => setMsg(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Step 3: Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {items.map((item, idx) => (
              <div
                key={`${item.productId}-${item.batchId}`}
                className="border border-slate-200 rounded-xl p-3 space-y-2 text-xs bg-slate-50/40"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {item.productName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Batch {item.batchNo} • Exp {item.expiryDate} • GST{" "}
                      {item.gstRate}%
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-slate-400 hover:text-rose-600 px-1"
                  >
                    ✕
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Qty</label>
                    <input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) =>
                        updateItemField(idx, "qty", Number(e.target.value))
                      }
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Free</label>
                    <input
                      type="number"
                      min={0}
                      value={item.freeQty}
                      onChange={(e) =>
                        updateItemField(idx, "freeQty", Number(e.target.value))
                      }
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Rate</label>
                    <input
                      type="number"
                      min={0}
                      value={item.rate}
                      onChange={(e) =>
                        updateItemField(idx, "rate", Number(e.target.value))
                      }
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-right"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500 mb-0.5">Disc%</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={item.discountPercent}
                      onChange={(e) =>
                        updateItemField(
                          idx,
                          "discountPercent",
                          Number(e.target.value)
                        )
                      }
                      className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-lg text-center"
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center pt-1.5 border-t border-slate-200/70">
                  <span className="text-slate-500">Item Total</span>
                  <span className="font-bold text-sm text-slate-900 tabular-nums">
                    {formatINR(item.totalAmount)}
                  </span>
                </div>
              </div>
            ))}
            {items.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-8 border border-dashed border-slate-200 rounded-xl">
                No items added yet. Scan barcode or select an item above.
              </p>
            )}
          </div>

          {/* Step 3: Desktop Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50/90 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="p-3 font-semibold">Product (Batch / Exp)</th>
                  <th className="p-3 font-semibold w-20">Qty</th>
                  <th className="p-3 font-semibold w-20">Free</th>
                  <th className="p-3 font-semibold w-24">Rate</th>
                  <th className="p-3 font-semibold w-20">Disc%</th>
                  <th className="p-3 font-semibold text-right">Total</th>
                  <th className="p-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => (
                  <tr key={`${item.productId}-${item.batchId}`} className="hover:bg-slate-50/50">
                    <td className="p-3">
                      <p className="font-semibold text-slate-900 text-[13px]">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Batch {item.batchNo} • Exp {item.expiryDate} • GST{" "}
                        {item.gstRate}%
                      </p>
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) =>
                          updateItemField(idx, "qty", Number(e.target.value))
                        }
                        className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg text-center"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        value={item.freeQty}
                        onChange={(e) =>
                          updateItemField(idx, "freeQty", Number(e.target.value))
                        }
                        className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg text-center"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        value={item.rate}
                        onChange={(e) =>
                          updateItemField(idx, "rate", Number(e.target.value))
                        }
                        className="w-20 px-2 py-1.5 border border-slate-200 rounded-lg text-right"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.discountPercent}
                        onChange={(e) =>
                          updateItemField(
                            idx,
                            "discountPercent",
                            Number(e.target.value)
                          )
                        }
                        className="w-16 px-2 py-1.5 border border-slate-200 rounded-lg text-center"
                      />
                    </td>
                    <td className="p-3 text-right font-semibold text-slate-900 tabular-nums text-[13px]">
                      {formatINR(item.totalAmount)}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() =>
                          setItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No items added yet. Scan barcode or select an item above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Step 4: Payment & Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1.5">
                  Payment Mode
                </label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="bank">Bank / NEFT</option>
                  <option value="credit">Credit (Udhaar)</option>
                </select>
              </div>
              {paymentMode !== "credit" && (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1.5">
                    Paid Amount (blank = full)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    placeholder={String(totals.grandTotal)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                  />
                </div>
              )}
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Bill notes (optional)"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
              />
            </div>

            <div className="bg-slate-50/70 border border-slate-200/90 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Sub Total</span>
                <span className="tabular-nums">{formatINR(totals.subTotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount</span>
                <span className="tabular-nums">-{formatINR(totals.totalDiscount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{taxType === "cgst_sgst" ? "CGST + SGST" : "IGST"}</span>
                <span className="tabular-nums">
                  {formatINR(
                    totals.totalCgst + totals.totalSgst + totals.totalIgst
                  )}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total</span>
                <span className="tabular-nums">{formatINR(totals.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-rose-600 font-semibold">
                <span>Udhaar Balance</span>
                <span className="tabular-nums">{formatINR(newUdhaar)}</span>
              </div>
              <button
                onClick={handleGenerateBill}
                disabled={items.length === 0}
                className="w-full mt-2 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-40 transition shadow-xs cursor-pointer"
              >
                Save &amp; Print GST Bill
              </button>
            </div>
          </div>
        </div>
      )}

      {viewMode === "bills_list" && (
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {state.sales.map((inv) => {
              const due = Math.max(0, inv.grandTotal - inv.paidAmount);
              return (
                <div key={inv.id} className="py-3 space-y-2 text-xs">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-mono font-bold text-slate-900">
                        {inv.invoiceNo}
                      </p>
                      <p className="font-medium text-slate-800">
                        {inv.parlourName}
                      </p>
                      <p className="text-slate-500">{inv.date}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm text-slate-900 tabular-nums">
                        {formatINR(inv.grandTotal)}
                      </p>
                      <p className={due > 0 ? "text-rose-600 font-semibold" : "text-emerald-700 font-semibold"}>
                        {due > 0 ? `Due ${formatINR(due)}` : "PAID"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setActiveInvoice(inv)}
                      className="flex-1 py-1.5 border border-slate-200 rounded-lg font-medium hover:bg-slate-50"
                    >
                      Print
                    </button>
                    <a
                      href={buildWhatsAppBillUrl(
                        inv.customerMobile,
                        state.settings.shopName,
                        inv.invoiceNo,
                        inv.date,
                        inv.grandTotal,
                        inv.paidAmount,
                        due,
                        state.settings.upiId
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 border border-slate-200 rounded-lg font-medium text-center hover:bg-slate-50"
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50/90 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Bill No</th>
                  <th className="py-2.5 px-3 font-semibold">Date</th>
                  <th className="py-2.5 px-3 font-semibold">Customer</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Paid</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.sales.map((inv) => {
                  const due = Math.max(0, inv.grandTotal - inv.paidAmount);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-900">
                        {inv.invoiceNo}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{inv.date}</td>
                      <td className="py-2.5 px-3">
                        <p className="font-medium text-slate-900">
                          {inv.parlourName}
                        </p>
                        <p className="text-xs text-slate-500">{inv.customerName}</p>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(inv.grandTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {formatINR(inv.paidAmount)}
                        {due > 0 && (
                          <span className="block text-xs text-rose-600 font-semibold">
                            Due {formatINR(due)}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => setActiveInvoice(inv)}
                          className="px-2.5 py-1 border border-slate-200 text-xs font-medium rounded-lg hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <IconPrinter className="w-3.5 h-3.5" /> Print
                        </button>
                        <a
                          href={buildWhatsAppBillUrl(
                            inv.customerMobile,
                            state.settings.shopName,
                            inv.invoiceNo,
                            inv.date,
                            inv.grandTotal,
                            inv.paidAmount,
                            due,
                            state.settings.upiId
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 border border-slate-200 text-xs font-medium rounded-lg hover:bg-slate-50 inline-flex items-center gap-1"
                        >
                          <IconWhatsApp className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex justify-between items-start border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  {state.settings.shopName}
                </h3>
                <p className="text-xs text-slate-500">{state.settings.address}</p>
                <p className="text-xs text-slate-600">
                  GSTIN: {state.settings.gstin} • Ph: {state.settings.phone}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-slate-700">TAX INVOICE</p>
                <p className="text-sm font-mono font-bold">
                  {activeInvoice.invoiceNo}
                </p>
                <p className="text-xs text-slate-500">{activeInvoice.date}</p>
              </div>
            </div>

            <div className="text-xs text-slate-700 flex flex-wrap justify-between gap-2 bg-slate-50 p-3 rounded-lg">
              <div>
                <strong>Bill To:</strong> {activeInvoice.parlourName} (
                {activeInvoice.customerName})
              </div>
              <div>
                <strong>Salesman:</strong> {activeInvoice.salesman}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border border-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-2">Item &amp; HSN</th>
                    <th className="p-2">Batch/Exp</th>
                    <th className="p-2 text-right">Qty+Free</th>
                    <th className="p-2 text-right">Rate</th>
                    <th className="p-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {activeInvoice.items.map((it, idx) => (
                    <tr key={idx}>
                      <td className="p-2">
                        {it.productName} (HSN {it.hsnCode})
                      </td>
                      <td className="p-2">
                        {it.batchNo} / {it.expiryDate}
                      </td>
                      <td className="p-2 text-right">
                        {it.qty} {it.freeQty > 0 ? `+ ${it.freeQty} free` : ""}
                      </td>
                      <td className="p-2 text-right">{formatINR(it.rate)}</td>
                      <td className="p-2 text-right font-semibold">
                        {formatINR(it.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-right text-xs space-y-1">
              <p>
                {activeInvoice.taxType === "cgst_sgst"
                  ? `CGST: ${formatINR(activeInvoice.totalCgst)} | SGST: ${formatINR(
                      activeInvoice.totalSgst
                    )}`
                  : `IGST: ${formatINR(activeInvoice.totalIgst)}`}
              </p>
              <p className="text-base font-bold">
                Total: {formatINR(activeInvoice.grandTotal)}
              </p>
              <p>
                Paid: {formatINR(activeInvoice.paidAmount)} | Due:{" "}
                {formatINR(
                  Math.max(0, activeInvoice.grandTotal - activeInvoice.paidAmount)
                )}
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-200 print:hidden">
              <a
                href={buildWhatsAppBillUrl(
                  activeInvoice.customerMobile,
                  state.settings.shopName,
                  activeInvoice.invoiceNo,
                  activeInvoice.date,
                  activeInvoice.grandTotal,
                  activeInvoice.paidAmount,
                  Math.max(0, activeInvoice.grandTotal - activeInvoice.paidAmount),
                  state.settings.upiId
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <IconWhatsApp className="w-3.5 h-3.5 text-emerald-600" /> Send on WhatsApp
              </a>
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <IconPrinter className="w-3.5 h-3.5" /> Print
              </button>
              <button
                onClick={() => setActiveInvoice(null)}
                className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
