"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { INITIAL_ERP_STATE } from "./seed";
import {
  CashClosingEntry,
  Customer,
  ERPState,
  ExpenseEntry,
  PaymentTransaction,
  Product,
  PurchaseEntry,
  SalesInvoice,
  ShopSettings,
  Supplier,
} from "./types";

const STORAGE_KEY = "shringar_cosmetic_erp_v1";

interface ERPContextValue {
  state: ERPState;
  hydrated: boolean;
  createSale: (invoice: Omit<SalesInvoice, "id" | "invoiceNo" | "createdAt">) => SalesInvoice;
  addProduct: (product: Omit<Product, "id">) => Product;
  updateProductScheme: (
    productId: string,
    scheme?: { buyQty: number; freeQty: number; label: string }
  ) => void;
  createPurchase: (purchase: Omit<PurchaseEntry, "id">) => PurchaseEntry;
  addCustomer: (customer: Omit<Customer, "id" | "createdAt">) => Customer;
  addSupplier: (supplier: Omit<Supplier, "id" | "createdAt">) => Supplier;
  recordPayment: (payment: Omit<PaymentTransaction, "id">) => PaymentTransaction;
  addExpense: (expense: Omit<ExpenseEntry, "id">) => ExpenseEntry;
  addCashClosing: (closing: Omit<CashClosingEntry, "id">) => CashClosingEntry;
  updateSettings: (settings: ShopSettings) => void;
  resetDemoData: () => void;
}

const ERPContext = createContext<ERPContextValue | null>(null);

export function ERPProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ERPState>(INITIAL_ERP_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as ERPState;
          if (parsed && Array.isArray(parsed.products) && parsed.settings) {
            setState(parsed);
          }
        }
      } catch {
        // Fall back to initial seed
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state, hydrated]);

  const createSale: ERPContextValue["createSale"] = (invoiceInput) => {
    const nextNum = state.sales.length + 1001;
    const newInvoice: SalesInvoice = {
      ...invoiceInput,
      id: `inv-${Date.now()}`,
      invoiceNo: `${state.settings.invoicePrefix}-${nextNum}`,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => {
      const updatedProducts = prev.products.map((prod) => {
        const matchingItems = newInvoice.items.filter((i) => i.productId === prod.id);
        if (matchingItems.length === 0) return prod;

        const updatedBatches = prod.batches.map((batch) => {
          const batchItems = matchingItems.filter((i) => i.batchId === batch.id);
          if (batchItems.length === 0) return batch;
          const totalDeduct = batchItems.reduce((s, i) => s + i.qty + i.freeQty, 0);
          return { ...batch, qty: Math.max(0, batch.qty - totalDeduct) };
        });

        return { ...prod, batches: updatedBatches };
      });

      return {
        ...prev,
        products: updatedProducts,
        sales: [newInvoice, ...prev.sales],
      };
    });

    return newInvoice;
  };

  const addProduct: ERPContextValue["addProduct"] = (productInput) => {
    const newProduct: Product = {
      ...productInput,
      id: `prod-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      products: [newProduct, ...prev.products],
    }));
    return newProduct;
  };

  const updateProductScheme: ERPContextValue["updateProductScheme"] = (
    productId,
    scheme
  ) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, scheme } : p
      ),
    }));
  };

  const createPurchase: ERPContextValue["createPurchase"] = (purchaseInput) => {
    const newPurchase: PurchaseEntry = {
      ...purchaseInput,
      id: `pur-${Date.now()}`,
    };

    setState((prev) => {
      const updatedProducts = prev.products.map((prod) => {
        const items = newPurchase.items.filter((i) => i.productId === prod.id);
        if (items.length === 0) return prod;

        const batches = [...prod.batches];
        for (const item of items) {
          const totalUnits = item.qty + item.freeQty;
          const existingIdx = batches.findIndex(
            (b) => b.batchNo.toLowerCase() === item.batchNo.toLowerCase()
          );

          if (newPurchase.isReturn) {
            if (existingIdx >= 0) {
              batches[existingIdx] = {
                ...batches[existingIdx],
                qty: Math.max(0, batches[existingIdx].qty - totalUnits),
              };
            }
          } else if (existingIdx >= 0) {
            batches[existingIdx] = {
              ...batches[existingIdx],
              qty: batches[existingIdx].qty + totalUnits,
              purchaseRate: item.purchaseRate,
              mrp: item.mrp,
              wholesaleRate: item.wholesaleRate,
              retailRate: item.retailRate,
              expiryDate: item.expiryDate,
            };
          } else {
            batches.push({
              id: `b-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              batchNo: item.batchNo,
              expiryDate: item.expiryDate,
              qty: totalUnits,
              purchaseRate: item.purchaseRate,
              mrp: item.mrp,
              wholesaleRate: item.wholesaleRate,
              retailRate: item.retailRate,
              receivedDate: newPurchase.date,
            });
          }
        }
        return { ...prod, batches };
      });

      return {
        ...prev,
        products: updatedProducts,
        purchases: [newPurchase, ...prev.purchases],
      };
    });

    return newPurchase;
  };

  const addCustomer: ERPContextValue["addCustomer"] = (customerInput) => {
    const newCustomer: Customer = {
      ...customerInput,
      id: `cust-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      customers: [newCustomer, ...prev.customers],
    }));
    return newCustomer;
  };

  const addSupplier: ERPContextValue["addSupplier"] = (supplierInput) => {
    const newSupplier: Supplier = {
      ...supplierInput,
      id: `sup-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      suppliers: [newSupplier, ...prev.suppliers],
    }));
    return newSupplier;
  };

  const recordPayment: ERPContextValue["recordPayment"] = (paymentInput) => {
    const newPayment: PaymentTransaction = {
      ...paymentInput,
      id: `pay-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      payments: [newPayment, ...prev.payments],
    }));
    return newPayment;
  };

  const addExpense: ERPContextValue["addExpense"] = (expenseInput) => {
    const newExpense: ExpenseEntry = {
      ...expenseInput,
      id: `exp-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      expenses: [newExpense, ...prev.expenses],
    }));
    return newExpense;
  };

  const addCashClosing: ERPContextValue["addCashClosing"] = (closingInput) => {
    const newClosing: CashClosingEntry = {
      ...closingInput,
      id: `cc-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      cashClosings: [newClosing, ...prev.cashClosings],
    }));
    return newClosing;
  };

  const updateSettings: ERPContextValue["updateSettings"] = (settings) => {
    setState((prev) => ({ ...prev, settings }));
  };

  const resetDemoData = () => {
    setState(INITIAL_ERP_STATE);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ERP_STATE));
    } catch {
      // ignore
    }
  };

  return (
    <ERPContext.Provider
      value={{
        state,
        hydrated,
        createSale,
        addProduct,
        updateProductScheme,
        createPurchase,
        addCustomer,
        addSupplier,
        recordPayment,
        addExpense,
        addCashClosing,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </ERPContext.Provider>
  );
}

export function useERP() {
  const ctx = useContext(ERPContext);
  if (!ctx) throw new Error("useERP must be used within ERPProvider");
  return ctx;
}
