/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Expense } from "../types";
import { Plus, Search, Trash, TrendingDown, CreditCard, DollarSign, ListFilter, Save, X } from "lucide-react";

interface ExpensesTrackerProps {
  expenses: Expense[];
  onAddExpense: (exp: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

export default function ExpensesTracker({ expenses, onAddExpense, onDeleteExpense }: ExpensesTrackerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);

  // Form Fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Software & SaaS");
  const [amount, setAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState("Corporate Card");
  const [remarks, setRemarks] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || amount <= 0) return;

    onAddExpense({
      id: `exp-${Date.now()}`,
      date: new Date().toISOString().split("T")[0],
      title,
      category,
      amount,
      paymentMode,
      remarks
    });

    // Reset Form
    setTitle("");
    setAmount(0);
    setRemarks("");
    setShowModal(false);
  };

  // Compute category wise breakdown totals
  const categoryTotals = expenses.reduce((acc: { [key: string]: number }, cur) => {
    acc[cur.category] = (acc[cur.category] || 0) + cur.amount;
    return acc;
  }, {});

  const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);

  const filteredExpenses = expenses.filter(e => 
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.paymentMode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* High-level category summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Aggregate Expenses</span>
            <h3 className="text-2xl font-extrabold text-emerald-400 mt-1">₹{totalExpense.toFixed(2)}</h3>
            <p className="text-[10px] text-slate-400 mt-1">This billing month</p>
          </div>
          <div className="bg-slate-800 p-3 rounded-xl border border-slate-700">
            <TrendingDown className="h-6 w-6 text-emerald-400" />
          </div>
        </div>

        {/* Dynamic breakdown categories */}
        {Object.entries(categoryTotals).slice(0, 3).map(([cat, amt]) => (
          <div key={cat} className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
            <div className="overflow-hidden">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block truncate">{cat}</span>
              <h3 className="text-xl font-bold text-slate-800 mt-1 truncate">₹{amt.toFixed(2)}</h3>
              <p className="text-[10px] text-slate-500 mt-1">{(amt / totalExpense * 100).toFixed(0)}% of total cost</p>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 shrink-0">
              <CreditCard className="h-5 w-5 text-slate-500" />
            </div>
          </div>
        ))}
      </div>

      {/* Action panel & search */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search expense titles, categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-lg w-full bg-slate-50 focus:bg-white focus:outline-emerald-500 text-slate-800 font-medium"
          />
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-bold transition shadow-xs ml-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Log Expense Outflow</span>
        </button>
      </div>

      {/* Expense log table */}
      {filteredExpenses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <TrendingDown className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h4 className="text-slate-800 font-bold">No Expense Logs Registered</h4>
          <p className="text-slate-500 text-xs mt-1 font-medium">Log Rent, SaaS subscriptions, hardware leases to track company balance sheets.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Expense Outflow Details</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-center">Date Logged</th>
                  <th className="py-3 px-4 text-center">Settlement Mode</th>
                  <th className="py-3 px-4 text-right">Amount Outflow</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-bold text-slate-800">{exp.title}</p>
                      {exp.remarks && <p className="text-[11px] text-slate-400 mt-0.5">{exp.remarks}</p>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded text-[10px] font-bold">
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-slate-500 font-semibold">{exp.date}</td>
                    <td className="py-3.5 px-4 text-center text-slate-500 font-medium">{exp.paymentMode}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-rose-600">₹{exp.amount.toFixed(2)}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          if (confirm("Are you sure you want to delete this expense record?")) {
                            onDeleteExpense(exp.id);
                          }
                        }}
                        className="text-rose-500 hover:text-rose-700 p-1 hover:bg-rose-50 rounded transition"
                        title="Delete log"
                      >
                        <Trash className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Log Expense Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <span className="font-bold text-sm">Log Capital Expense Outflow</span>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Expense Header *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 font-semibold focus:outline-emerald-500"
                  placeholder="e.g. AWS Production Infrastructure Hosting"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Classification Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
                  >
                    <option value="Software & SaaS">Software & SaaS</option>
                    <option value="Rent & Facilities">Rent & Facilities</option>
                    <option value="Client Entertaining">Client Entertaining</option>
                    <option value="Advertising & Marketing">Advertising & Marketing</option>
                    <option value="Hardware Procurement">Hardware Procurement</option>
                    <option value="General Utilities">General Utilities</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Settlement Method</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
                  >
                    <option value="Corporate Card">Corporate Card</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="UPI Pay">UPI Scanner</option>
                    <option value="Cash Drawer">Cash Ledger</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Outflow Amount (₹) *</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={amount || ""}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 font-extrabold focus:outline-emerald-500 text-rose-600"
                  placeholder="₹12500.00"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Explanatory Remarks</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                  placeholder="Details for accountant auditing..."
                />
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs bg-rose-600 text-white rounded-lg hover:bg-rose-700 font-bold flex items-center space-x-1 shadow-sm"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Log Outflow</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
