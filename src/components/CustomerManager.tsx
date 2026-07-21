/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Customer } from "../types";
import { Plus, Search, Trash, Edit, FileDown, Upload, X, Check, Save, Users } from "lucide-react";

interface CustomerManagerProps {
  customers: Customer[];
  onSaveCustomer: (cust: Customer) => void;
  onDeleteCustomer: (id: string) => void;
}

export default function CustomerManager({ customers, onSaveCustomer, onDeleteCustomer }: CustomerManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingCust, setEditingCust] = useState<Customer | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form Fields
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [gstin, setGstin] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("India");

  const handleEdit = (cust: Customer) => {
    setEditingCust(cust);
    setId(cust.id);
    setName(cust.name);
    setGstin(cust.gstin);
    setPhone(cust.phone);
    setEmail(cust.email);
    setAddress(cust.address);
    setState(cust.state);
    setCountry(cust.country);
    setShowAddModal(true);
  };

  const handleAddNew = () => {
    setEditingCust(null);
    setId(`cust-${Date.now()}`);
    setName("");
    setGstin("");
    setPhone("");
    setEmail("");
    setAddress("");
    setState("Maharashtra (27)");
    setCountry("India");
    setShowAddModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    onSaveCustomer({
      id,
      name,
      gstin,
      phone,
      email,
      address,
      state,
      country
    });

    setShowAddModal(false);
  };

  // Export Customers database to CSV file
  const handleExportCSV = () => {
    if (customers.length === 0) {
      alert("No customer records to export.");
      return;
    }

    const headers = ["ID", "Name", "GSTIN", "Email", "Phone", "Address", "State", "Country"];
    const rows = customers.map(c => [
      c.id,
      `"${c.name.replace(/"/g, '""')}"`,
      c.gstin,
      c.email,
      c.phone,
      `"${c.address.replace(/"/g, '""')}"`,
      c.state,
      c.country
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `customer_directory_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Import Customers database from CSV file
  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split("\n");
        if (lines.length <= 1) return;

        let importCount = 0;
        // Parse CSV lines skipping header
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          // Simple CSV line parser taking quotes into account
          const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
          if (matches && matches.length >= 2) {
            const parsedName = matches[1].replace(/"/g, "").trim();
            const parsedGst = matches[2]?.replace(/"/g, "").trim() || "";
            const parsedEmail = matches[3]?.replace(/"/g, "").trim() || "";
            const parsedPhone = matches[4]?.replace(/"/g, "").trim() || "";
            const parsedAddress = matches[5]?.replace(/"/g, "").trim() || "";
            const parsedState = matches[6]?.replace(/"/g, "").trim() || "Delhi (07)";
            const parsedCountry = matches[7]?.replace(/"/g, "").trim() || "India";

            onSaveCustomer({
              id: `cust-imported-${Date.now()}-${i}`,
              name: parsedName,
              gstin: parsedGst,
              email: parsedEmail,
              phone: parsedPhone,
              address: parsedAddress,
              state: parsedState,
              country: parsedCountry
            });
            importCount++;
          }
        }
        alert(`Successfully imported ${importCount} customer profiles!`);
      } catch (err) {
        alert("Error parsing CSV. Please check formatting headers: ID, Name, GSTIN, Email, Phone, Address, State, Country.");
      }
    };
    reader.readAsText(file);
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.gstin.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Search and action headers */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search customers by name, GSTIN, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-lg w-full bg-slate-50 focus:bg-white focus:outline-emerald-500 text-slate-800 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <label className="flex items-center space-x-1 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs px-3 py-2 rounded-lg font-bold cursor-pointer transition">
            <Upload className="h-3.5 w-3.5" />
            <span>Import CSV</span>
            <input 
              type="file" 
              accept=".csv" 
              onChange={handleImportCSV} 
              className="hidden" 
            />
          </label>

          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs px-3 py-2 rounded-lg font-bold transition"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleAddNew}
            className="flex items-center space-x-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-bold transition shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Grid displays customers */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h4 className="text-slate-800 font-bold">No Customers Found</h4>
          <p className="text-slate-500 text-xs mt-1">Try refining search parameters or register a new customer profile.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {filteredCustomers.map((cust) => (
            <div 
              key={cust.id} 
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-slate-800 leading-snug">{cust.name}</h4>
                  <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded">
                    {cust.state.split("(")[1]?.replace(")", "") || "GST"}
                  </span>
                </div>
                
                <div className="text-xs text-slate-500 space-y-1">
                  <p className="truncate">Email: <strong className="text-slate-700">{cust.email || "N/A"}</strong></p>
                  <p>Phone: <strong className="text-slate-700">{cust.phone || "N/A"}</strong></p>
                  {cust.gstin && (
                    <p className="font-mono mt-1 text-[11px] bg-slate-50 p-1 rounded border border-slate-100 w-fit">
                      GSTIN: <strong className="text-slate-800 font-bold">{cust.gstin}</strong>
                    </p>
                  )}
                  <p className="text-[11px] leading-relaxed pt-1.5 border-t border-slate-50 text-slate-400 font-sans">
                    {cust.address}
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-50 mt-auto">
                <button
                  onClick={() => handleEdit(cust)}
                  className="flex items-center space-x-1 text-xs text-slate-600 hover:text-slate-800 hover:bg-slate-50 px-2.5 py-1.5 rounded-md border border-slate-200 transition font-semibold"
                >
                  <Edit className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this customer?")) {
                      onDeleteCustomer(cust.id);
                    }
                  }}
                  className="flex items-center space-x-1 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-md border border-rose-100 transition font-semibold"
                >
                  <Trash className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <span className="font-bold text-sm">{editingCust ? "Edit Customer Details" : "Register New Customer"}</span>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Company / Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-semibold"
                    placeholder="Enter corporate business name"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Customer Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                    placeholder="E.g. billing@company.com"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Customer Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                    placeholder="+91 99999 00000"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Billing / Office Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                    placeholder="Building, street name, city, code"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-mono font-bold"
                    placeholder="E.g. 27AAAAA1111A1Z1"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">State / Code</label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                  >
                    <option value="Delhi (07)">Delhi (07)</option>
                    <option value="Maharashtra (27)">Maharashtra (27)</option>
                    <option value="Karnataka (29)">Karnataka (29)</option>
                    <option value="Uttar Pradesh (09)">Uttar Pradesh (09)</option>
                    <option value="Haryana (06)">Haryana (06)</option>
                    <option value="Tamil Nadu (33)">Tamil Nadu (33)</option>
                    <option value="Gujarat (24)">Gujarat (24)</option>
                    <option value="Telangana (36)">Telangana (36)</option>
                    <option value="Outside India">Outside India</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-bold flex items-center space-x-1"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
