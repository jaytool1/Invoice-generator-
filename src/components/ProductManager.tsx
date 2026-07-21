/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Product } from "../types";
import { Plus, Search, Trash, Edit, ShoppingBag, Barcode, HelpCircle, Save, X } from "lucide-react";

interface ProductManagerProps {
  products: Product[];
  onSaveProduct: (prod: Product) => void;
  onDeleteProduct: (id: string) => void;
}

export default function ProductManager({ products, onSaveProduct, onDeleteProduct }: ProductManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Form Fields
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [rate, setRate] = useState<number>(0);
  const [gstPercentage, setGstPercentage] = useState<number>(18);
  const [description, setDescription] = useState("");
  const [stock, setStock] = useState<number>(100);

  const handleEdit = (prod: Product) => {
    setEditingProd(prod);
    setId(prod.id);
    setName(prod.name);
    setSku(prod.sku);
    setHsnCode(prod.hsnCode);
    setUnit(prod.unit);
    setRate(prod.rate);
    setGstPercentage(prod.gstPercentage);
    setDescription(prod.description);
    setStock(prod.stock);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingProd(null);
    setId(`prod-${Date.now()}`);
    setName("");
    setSku("");
    setHsnCode("");
    setUnit("pcs");
    setRate(0);
    setGstPercentage(18);
    setDescription("");
    setStock(10);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || rate <= 0) {
      alert("Please ensure product name is set and rate is positive.");
      return;
    }

    onSaveProduct({
      id,
      name,
      sku: sku || `SKU-${name.substring(0,3).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
      hsnCode,
      unit,
      rate,
      gstPercentage,
      description,
      stock
    });

    setShowModal(false);
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.hsnCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Action Header bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search catalog by product name, SKU code, HSN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-lg w-full bg-slate-50 focus:bg-white focus:outline-emerald-500 text-slate-800 font-medium"
          />
        </div>

        <button
          onClick={handleAddNew}
          className="flex items-center space-x-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-bold transition shadow-xs ml-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Catalog Item</span>
        </button>
      </div>

      {/* Catalog items table */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ShoppingBag className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h4 className="text-slate-800 font-bold">No Products Found</h4>
          <p className="text-slate-500 text-xs mt-1">Try adding a new software service, retainer, or commercial commodity line.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Item Details</th>
                  <th className="py-3 px-4">SKU / Code</th>
                  <th className="py-3 px-4">HSN / SAC</th>
                  <th className="py-3 px-4">Unit Type</th>
                  <th className="py-3 px-4 text-right">Base Rate (₹)</th>
                  <th className="py-3 px-4 text-right">Standard GST</th>
                  <th className="py-3 px-4 text-center">Stock Level</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredProducts.map((prod) => (
                  <tr key={prod.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="font-bold text-slate-800">{prod.name}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate leading-normal">{prod.description}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-600">{prod.sku}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">{prod.hsnCode || "N/A"}</td>
                    <td className="py-3.5 px-4 text-slate-500 capitalize">{prod.unit}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-800">₹{prod.rate.toFixed(2)}</td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-600">{prod.gstPercentage}%</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        prod.stock > 10 
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                          : "bg-amber-50 text-amber-700 border border-amber-100"
                      }`}>
                        {prod.stock} {prod.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex justify-end space-x-1.5">
                        <button
                          onClick={() => handleEdit(prod)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-600 transition"
                          title="Edit details"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm("Are you sure you want to remove this item from catalog?")) {
                              onDeleteProduct(prod.id);
                            }
                          }}
                          className="p-1 hover:bg-rose-50 rounded text-rose-500 transition"
                          title="Remove item"
                        >
                          <Trash className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit product modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <span className="font-bold text-sm">{editingProd ? "Edit Product Specs" : "Add New Catalog Item"}</span>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Product / Retainer Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-semibold"
                  placeholder="E.g. Full-stack Developer Monthly Retainer"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">SKU / Code (Optional)</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-mono"
                    placeholder="e.g. CONSULT-FSD-01"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">HSN / SAC Code</label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-mono"
                    placeholder="e.g. 998311"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Default Unit Type</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                  >
                    <option value="pcs">Pcs (Pieces)</option>
                    <option value="hours">Hours</option>
                    <option value="months">Months</option>
                    <option value="days">Days</option>
                    <option value="packs">Packs</option>
                    <option value="kg">Kgs (Kilograms)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Stock Level / Quantity</label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Base Price / Rate (₹) *</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={rate || ""}
                    onChange={(e) => setRate(Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-extrabold"
                    placeholder="2500.00"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Standard GST %</label>
                  <select
                    value={gstPercentage}
                    onChange={(e) => setGstPercentage(Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                  >
                    <option value="0">0% Excluded</option>
                    <option value="5">5% (GST)</option>
                    <option value="12">12% (GST)</option>
                    <option value="18">18% (GST)</option>
                    <option value="28">28% (GST)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Brief Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                  placeholder="Provide features or services outline..."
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
                  className="px-5 py-2 text-xs bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-bold flex items-center space-x-1"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Product</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
