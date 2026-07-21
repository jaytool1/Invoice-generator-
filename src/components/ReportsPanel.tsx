/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Invoice, TaxType, InvoiceStatus } from "../types";
import { BarChart3, TrendingUp, Calendar, Users, FileSpreadsheet, Percent, AlertCircle } from "lucide-react";

interface ReportsPanelProps {
  invoices: Invoice[];
}

export default function ReportsPanel({ invoices }: ReportsPanelProps) {
  const [filterPeriod, setFilterPeriod] = useState<string>("All Time");

  // Calculate high-level statistics
  const paidInvoices = invoices.filter(inv => inv.status === InvoiceStatus.PAID);
  const pendingInvoices = invoices.filter(inv => inv.status === InvoiceStatus.PENDING);
  
  const totalRevenue = paidInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
  const totalPending = pendingInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);

  // Calculate GST breakdowns
  let totalCGST = 0;
  let totalSGST = 0;
  let totalIGST = 0;

  paidInvoices.forEach(inv => {
    if (inv.taxType === TaxType.GST) {
      inv.items.forEach(item => {
        totalCGST += item.cgst;
        totalSGST += item.sgst;
        totalIGST += item.igst;
      });
    }
  });

  const totalTaxes = totalCGST + totalSGST + totalIGST;

  // Customer-wise breakdown revenue
  const customerRevenue: { [key: string]: { total: number; count: number; name: string } } = {};
  paidInvoices.forEach(inv => {
    const custId = inv.customer.id;
    if (!customerRevenue[custId]) {
      customerRevenue[custId] = { total: 0, count: 0, name: inv.customer.name };
    }
    customerRevenue[custId].total += inv.grandTotal;
    customerRevenue[custId].count += 1;
  });

  // Product-wise sales quantities
  const productSales: { [key: string]: { total: number; qty: number; name: string } } = {};
  paidInvoices.forEach(inv => {
    inv.items.forEach(item => {
      const pName = item.name.split("-")[0].trim();
      if (!productSales[pName]) {
        productSales[pName] = { total: 0, qty: 0, name: pName };
      }
      productSales[pName].total += item.total;
      productSales[pName].qty += item.quantity;
    });
  });

  // Month-wise analytics breakdown
  const monthlyRevenue: { [key: string]: number } = {};
  paidInvoices.forEach(inv => {
    // inv.date is in format YYYY-MM-DD
    const month = inv.date.substring(0, 7); // "YYYY-MM"
    monthlyRevenue[month] = (monthlyRevenue[month] || 0) + inv.grandTotal;
  });

  // Convert monthly items to array for charting
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const currentYearMonthlyData = months.map((m, idx) => {
    const paddedMonth = String(idx + 1).padStart(2, "0");
    const key = `2026-${paddedMonth}`;
    return {
      monthName: m,
      value: monthlyRevenue[key] || 0
    };
  });

  const maxMonthValue = Math.max(...currentYearMonthlyData.map(d => d.value), 1);

  return (
    <div className="space-y-6">
      {/* Filters and Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-800">Tax Reports & Revenue Ledger</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">Aggregate ledger summary of business transactions, collected GST liabilities, and product performance.</p>
        </div>

        <div className="flex items-center space-x-2">
          <Calendar className="h-4 w-4 text-slate-400" />
          <select
            value={filterPeriod}
            onChange={(e) => setFilterPeriod(e.target.value)}
            className="text-xs border border-slate-200 bg-white px-2.5 py-1.5 rounded-lg text-slate-700 font-bold focus:outline-emerald-500"
          >
            <option value="All Time">All Financial Years</option>
            <option value="FY2026">FY 2026-27</option>
            <option value="FY2025">FY 2025-26</option>
          </select>
        </div>
      </div>

      {/* Bento Grid Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Revenue */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Net Realised Revenue</span>
            <TrendingUp className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <h4 className="text-2xl font-extrabold text-slate-800">₹{totalRevenue.toFixed(2)}</h4>
            <p className="text-[10px] text-slate-500 mt-1">From {paidInvoices.length} settled billing invoices</p>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5">
            <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: "85%" }}></div>
          </div>
        </div>

        {/* Card 2: Taxes */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">GST Liability Settled</span>
            <Percent className="h-5 w-5 text-indigo-500" />
          </div>
          <div>
            <h4 className="text-2xl font-extrabold text-slate-800">₹{totalTaxes.toFixed(2)}</h4>
            <p className="text-[10px] text-slate-500 mt-1">CGST + SGST + IGST liabilities</p>
          </div>
          <div className="grid grid-cols-3 gap-1 text-[9px] text-slate-500 pt-1">
            <div>
              <p className="font-bold text-slate-700">₹{totalCGST.toFixed(0)}</p>
              <p>CGST (Central)</p>
            </div>
            <div>
              <p className="font-bold text-slate-700">₹{totalSGST.toFixed(0)}</p>
              <p>SGST (State)</p>
            </div>
            <div>
              <p className="font-bold text-slate-700">₹{totalIGST.toFixed(0)}</p>
              <p>IGST (Interstate)</p>
            </div>
          </div>
        </div>

        {/* Card 3: Receivables */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pending Receivables</span>
            <AlertCircle className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <h4 className="text-2xl font-extrabold text-slate-800">₹{totalPending.toFixed(2)}</h4>
            <p className="text-[10px] text-slate-500 mt-1">Over {pendingInvoices.length} outstanding accounts</p>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5">
            <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: "45%" }}></div>
          </div>
        </div>
      </div>

      {/* Main Revenue Chart & Detailed Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Monthly Bar Chart */}
        <div className="md:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">Revenue Breakdown (FY 2026)</h4>
            <BarChart3 className="h-4.5 w-4.5 text-slate-400" />
          </div>

          <div className="h-64 flex items-end justify-between gap-2.5 pt-6 border-b border-slate-100 pb-2">
            {currentYearMonthlyData.map((d) => {
              const heightPercentage = (d.value / maxMonthValue) * 100;
              return (
                <div key={d.monthName} className="flex-1 flex flex-col items-center h-full group justify-end">
                  {/* Hover tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 bg-slate-900 text-white text-[9px] font-bold px-1.5 py-0.5 rounded mb-1 absolute transition transform -translate-y-12 pointer-events-none shadow">
                    ₹{d.value.toFixed(0)}
                  </div>
                  <div 
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      d.value > 0 ? "bg-emerald-500 group-hover:bg-emerald-600" : "bg-slate-100"
                    }`}
                    style={{ height: d.value > 0 ? `${Math.max(heightPercentage, 3)}%` : "4px" }}
                  />
                  <span className="text-[9px] text-slate-400 font-bold mt-2 font-mono">{d.monthName}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-end space-x-4 text-[9px] text-slate-400 font-bold uppercase">
            <div className="flex items-center space-x-1">
              <div className="w-2.5 h-2.5 bg-emerald-500 rounded"></div>
              <span>Realised Sales (₹)</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2.5 h-2.5 bg-slate-100 rounded"></div>
              <span>No transactions</span>
            </div>
          </div>
        </div>

        {/* Top Performers ledger */}
        <div className="md:col-span-4 space-y-6">
          {/* Top Customers list */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <h4 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Top client revenue contributions</h4>
            <div className="space-y-3.5 max-h-48 overflow-y-auto pr-1">
              {Object.values(customerRevenue)
                .sort((a,b) => b.total - a.total)
                .slice(0, 4)
                .map((cust, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs">
                    <div className="overflow-hidden mr-2">
                      <p className="font-bold text-slate-800 truncate">{cust.name}</p>
                      <p className="text-[10px] text-slate-400">{cust.count} settled transactions</p>
                    </div>
                    <span className="font-extrabold text-slate-900 shrink-0">₹{cust.total.toFixed(0)}</span>
                  </div>
                ))}
              {Object.keys(customerRevenue).length === 0 && (
                <p className="text-[11px] text-slate-400 text-center py-4">No settled client records found.</p>
              )}
            </div>
          </div>

          {/* Top Products/Services catalog breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <h4 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Product Catalog metrics</h4>
            <div className="space-y-3.5 max-h-48 overflow-y-auto pr-1">
              {Object.values(productSales)
                .sort((a,b) => b.total - a.total)
                .slice(0, 4)
                .map((prod, idx) => (
                  <div key={idx} className="flex justify-between items-center text-xs">
                    <div className="overflow-hidden mr-2">
                      <p className="font-bold text-slate-800 truncate">{prod.name}</p>
                      <p className="text-[10px] text-slate-400">{prod.qty} units shipped</p>
                    </div>
                    <span className="font-extrabold text-slate-900 shrink-0">₹{prod.total.toFixed(0)}</span>
                  </div>
                ))}
              {Object.keys(productSales).length === 0 && (
                <p className="text-[11px] text-slate-400 text-center py-4">No item catalog statistics found.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
