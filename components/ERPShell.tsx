"use client";

import React, { useState } from "react";
import { ERPProvider, useERP } from "@/lib/erp-context";
import { TODAY_ISO } from "@/lib/erp-utils";
import { DashboardView, NavTab } from "./DashboardView";
import { BillingPOSView } from "./BillingPOSView";
import { InventoryPurchaseView } from "./InventoryPurchaseView";
import { CustomersView } from "./CustomersView";
import { SuppliersView } from "./SuppliersView";
import { AccountsExpensesView } from "./AccountsExpensesView";
import { ReportsView } from "./ReportsView";
import {
  IconBuilding,
  IconChart,
  IconDashboard,
  IconGift,
  IconPackage,
  IconPlus,
  IconReceipt,
  IconTruck,
  IconUsers,
  IconWallet,
} from "./Icons";

type NavGroup = {
  group: string;
  items: {
    id: NavTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    group: "Core",
    items: [
      { id: "dashboard", label: "Dashboard", shortLabel: "Home", icon: IconDashboard },
      { id: "billing", label: "GST Billing (POS)", shortLabel: "Bill", icon: IconReceipt },
    ],
  },
  {
    group: "Inventory",
    items: [
      { id: "stock", label: "Stock & Expiry", shortLabel: "Stock", icon: IconPackage },
      { id: "purchase", label: "Purchase & Return", shortLabel: "Purchase", icon: IconTruck },
      { id: "schemes", label: "Schemes (Free)", shortLabel: "Scheme", icon: IconGift },
    ],
  },
  {
    group: "Parties",
    items: [
      { id: "customers", label: "Customers (Udhaar)", shortLabel: "Udhaar", icon: IconUsers },
      { id: "suppliers", label: "Suppliers (Company)", shortLabel: "Company", icon: IconBuilding },
    ],
  },
  {
    group: "Finance",
    items: [
      { id: "accounts", label: "Cash, Bank & Expense", shortLabel: "Cash", icon: IconWallet },
      { id: "reports", label: "Reports (GST / P&L)", shortLabel: "Reports", icon: IconChart },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function ERPShellInner() {
  const { state, resetDemoData } = useERP();
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const selectTab = (id: NavTab) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  const activeItem = ALL_NAV_ITEMS.find((i) => i.id === activeTab);

  return (
    <div className="min-h-screen w-full bg-slate-50/70 text-slate-900 flex flex-col md:flex-row">
      {/* Modern Collapsible White Desktop Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200/90 transition-all duration-200 z-30 print:hidden ${
          sidebarCollapsed ? "md:w-[72px]" : "md:w-64"
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
              S
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight truncate">
                  Shopter ERP
                </h2>
                <p className="text-[11px] text-slate-500 truncate">
                  Cosmetic Billing
                </p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 text-xs font-bold cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? "»" : "«"}
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="p-2.5 space-y-4 flex-1 overflow-y-auto">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group} className="space-y-1">
              {!sidebarCollapsed && (
                <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {grp.group}
                </p>
              )}
              {grp.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectTab(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center ${
                      sidebarCollapsed ? "justify-center px-2" : "gap-2.5 px-3"
                    } py-2 rounded-lg text-[13px] font-medium transition-all cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Shop Footer Card */}
        {!sidebarCollapsed && (
          <div className="p-3 m-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px]">
            <p className="font-semibold text-slate-800 truncate">
              {state.settings.shopName}
            </p>
            <p className="text-slate-500 truncate mt-0.5">
              GSTIN: {state.settings.gstin}
            </p>
          </div>
        )}
      </aside>

      {/* Mobile Sticky Top Header */}
      <header className="md:hidden bg-white/95 backdrop-blur-xs border-b border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2 sticky top-0 z-30 print:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            className="px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg text-xs font-semibold text-slate-800 shadow-2xs shrink-0"
          >
            ☰
          </button>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
              Shopter ERP
            </p>
            <h2 className="text-sm font-bold text-slate-900 truncate mt-0.5">
              {activeItem?.label}
            </h2>
          </div>
        </div>
        <button
          onClick={() => selectTab("billing")}
          className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-2xs shrink-0 whitespace-nowrap inline-flex items-center gap-1"
        >
          <IconPlus className="w-3.5 h-3.5" /> New Bill
        </button>
      </header>

      {/* Mobile Slide-Over Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex">
          <div className="w-72 max-w-[82vw] bg-white h-full p-4 flex flex-col border-r border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
                  S
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Shopter ERP
                  </h2>
                  <p className="text-[11px] text-slate-500">All Modules</p>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 text-sm"
              >
                ✕
              </button>
            </div>
            <nav className="space-y-4 flex-1 overflow-y-auto">
              {NAV_GROUPS.map((grp) => (
                <div key={grp.group} className="space-y-1">
                  <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {grp.group}
                  </p>
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => selectTab(item.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                          active
                            ? "bg-slate-900 text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Full-Width Main Workspace */}
      <div
        className={`flex-1 flex flex-col min-w-0 w-full transition-all duration-200 ${
          sidebarCollapsed ? "md:pl-[72px]" : "md:pl-64"
        }`}
      >
        {/* Modern Full-Width Desktop Top Bar */}
        <header className="hidden md:flex h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 px-6 items-center justify-between gap-4 sticky top-0 z-20 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-sm font-bold text-slate-900 whitespace-nowrap">
              {activeItem?.label}
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-medium text-slate-500 truncate">
              {state.settings.shopName}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium whitespace-nowrap">
              {TODAY_ISO}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => selectTab("billing")}
              className="px-3.5 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 shadow-2xs whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
            >
              <IconPlus className="w-3.5 h-3.5" /> New Sale Bill
            </button>
            <button
              onClick={() => selectTab("purchase")}
              className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              + Purchase
            </button>
            <button
              onClick={() => selectTab("accounts")}
              className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              + Expense
            </button>
            <button
              onClick={resetDemoData}
              className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-400 hover:text-slate-700 text-xs rounded-lg hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Reset
            </button>
          </div>
        </header>

        {/* 100% Full-Width Content */}
        <main className="flex-1 w-full p-3 sm:p-5 lg:p-6 pb-24 md:pb-8">
          {activeTab === "dashboard" && <DashboardView onNavigate={selectTab} />}
          {activeTab === "billing" && <BillingPOSView />}
          {activeTab === "stock" && <InventoryPurchaseView mode="stock" />}
          {activeTab === "purchase" && <InventoryPurchaseView mode="purchase" />}
          {activeTab === "schemes" && <InventoryPurchaseView mode="schemes" />}
          {activeTab === "customers" && <CustomersView />}
          {activeTab === "suppliers" && <SuppliersView />}
          {activeTab === "accounts" && <AccountsExpensesView />}
          {activeTab === "reports" && <ReportsView />}
        </main>
      </div>

      {/* Modern Mobile Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-xs border-t border-slate-200 flex justify-around py-1.5 px-1 z-40 print:hidden">
        {ALL_NAV_ITEMS.filter((i) =>
          ["dashboard", "billing", "stock", "customers", "reports"].includes(
            i.id
          )
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => selectTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-medium transition ${
                active
                  ? "text-slate-900 bg-slate-100 font-semibold"
                  : "text-slate-500"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function ERPShell() {
  return (
    <ERPProvider>
      <ERPShellInner />
    </ERPProvider>
  );
}
