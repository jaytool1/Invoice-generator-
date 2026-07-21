/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Invoice, InvoiceItem, Customer, Product, InvoiceStatus, TaxType, DocType, BusinessProfile } from "../types";
import { MockStore, calculateInvoiceItemTotals } from "../utils/mockStore";
import { Plus, Trash, Search, Cpu, Sparkles, AlertCircle, Check, Loader2, Save } from "lucide-react";

interface InvoiceCreatorProps {
  onSave: (invoice: Invoice) => void;
  onCancel: () => void;
  initialInvoice?: Invoice | null;
  businessProfile: BusinessProfile;
  watermarkDefault?: boolean;
}

export default function InvoiceCreator({ onSave, onCancel, initialInvoice, businessProfile, watermarkDefault = false }: InvoiceCreatorProps) {
  // Load initial database list
  const [customersList, setCustomersList] = useState<Customer[]>([]);
  const [productsList, setProductsList] = useState<Product[]>([]);

  // Form Fields
  const [invoiceId, setInvoiceId] = useState("");
  const [docType, setDocType] = useState<DocType>(DocType.INVOICE);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [date, setDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<InvoiceStatus>(InvoiceStatus.DRAFT);
  const [selectedCurrency, setSelectedCurrency] = useState("INR");
  const [currencySymbol, setCurrencySymbol] = useState("₹");
  const [taxType, setTaxType] = useState<TaxType>(TaxType.GST);
  const [paymentMethod, setPaymentMethod] = useState("Bank Transfer");
  const [notes, setNotes] = useState("Thank you for your business!");
  const [terms, setTerms] = useState("Please pay within 15 days of receiving this invoice.");
  const [watermark, setWatermark] = useState(watermarkDefault);

  // Selected Customer Details
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerGSTIN, setCustomerGSTIN] = useState("");
  const [customerState, setCustomerState] = useState("");
  const [customerCountry, setCustomerCountry] = useState("India");

  // Autocomplete query states
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [focusedItemIndex, setFocusedItemIndex] = useState<number | null>(null);

  // Items List
  const [items, setItems] = useState<InvoiceItem[]>([]);

  // AI loading indicators
  const [generatingDescIdx, setGeneratingDescIdx] = useState<number | null>(null);
  const [suggestingGstIdx, setSuggestingGstIdx] = useState<number | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Currency symbols mapping
  const currencySymbols: { [key: string]: string } = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
    AED: "AED ",
    SAR: "SR "
  };

  useEffect(() => {
    setCustomersList(MockStore.getCustomers());
    setProductsList(MockStore.getProducts());

    if (initialInvoice) {
      // Load details for editing
      setInvoiceId(initialInvoice.id);
      setDocType(initialInvoice.docType);
      setInvoiceNumber(initialInvoice.number);
      setDate(initialInvoice.date);
      setDueDate(initialInvoice.dueDate);
      setStatus(initialInvoice.status);
      setSelectedCurrency(initialInvoice.currency);
      setCurrencySymbol(initialInvoice.currencySymbol);
      setTaxType(initialInvoice.taxType);
      setPaymentMethod(initialInvoice.paymentMethod);
      setNotes(initialInvoice.notes);
      setTerms(initialInvoice.terms);
      setWatermark(initialInvoice.watermark);

      // Customer fields
      setCustomerName(initialInvoice.customer.name);
      setCustomerEmail(initialInvoice.customer.email);
      setCustomerPhone(initialInvoice.customer.phone);
      setCustomerAddress(initialInvoice.customer.address);
      setCustomerGSTIN(initialInvoice.customer.gstin);
      setCustomerState(initialInvoice.customer.state);
      setCustomerCountry(initialInvoice.customer.country);

      // Items
      setItems(initialInvoice.items);
    } else {
      // Set default details for creation
      const today = new Date().toISOString().split("T")[0];
      const due = new Date();
      due.setDate(due.getDate() + 15);
      const dueStr = due.toISOString().split("T")[0];

      setInvoiceId(`inv-${Date.now()}`);
      setDate(today);
      setDueDate(dueStr);

      // Create a sequential mock invoice number
      const existingInvoices = MockStore.getInvoices();
      const numPad = String(existingInvoices.length + 1).padStart(5, "0");
      setInvoiceNumber(`INV-2026-${numPad}`);

      // Add a single blank item line by default
      handleAddItem();
    }
  }, [initialInvoice]);

  // Handle currency swap
  const handleCurrencyChange = (curr: string) => {
    setSelectedCurrency(curr);
    setCurrencySymbol(currencySymbols[curr] || "$");
  };

  // Duplicate detection - trigger when invoice number changes
  useEffect(() => {
    if (!invoiceNumber) return;
    const existing = MockStore.getInvoices();
    const isDuplicate = existing.some(inv => inv.number === invoiceNumber && inv.id !== invoiceId);
    if (isDuplicate) {
      setDuplicateWarning(`Invoice number "${invoiceNumber}" is already in use by another invoice. Re-generating unique ID is recommended.`);
    } else {
      setDuplicateWarning(null);
    }
  }, [invoiceNumber, invoiceId]);

  // Check state to see if transaction is Interstate
  const isInterstateCheck = () => {
    if (!customerState) return false;
    const supplierState = businessProfile.address.toLowerCase();
    const clientState = customerState.toLowerCase();
    
    // Simple state string match
    // E.g. If both contain "delhi" or both contain "uttar pradesh" etc
    const states = ["delhi", "maharashtra", "karnataka", "haryana", "uttar pradesh", "tamil nadu", "gujarat", "telangana"];
    for (const st of states) {
      if (supplierState.includes(st) && clientState.includes(st)) {
        return false; // Intrastate (local)
      }
    }
    return true; // Interstate (different states)
  };

  // Add Item Line
  const handleAddItem = (product?: Product) => {
    const newItem: InvoiceItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      productId: product?.id || "",
      name: product?.name || "",
      sku: product?.sku || "",
      hsnCode: product?.hsnCode || "",
      quantity: 1,
      rate: product?.rate || 0,
      discountPercentage: 0,
      gstPercentage: product?.gstPercentage || 18,
      cgst: 0,
      sgst: 0,
      igst: 0,
      subtotal: 0,
      total: 0
    };

    // Calculate totals for default values
    const calcs = calculateInvoiceItemTotals(
      newItem.rate,
      newItem.quantity,
      newItem.discountPercentage,
      newItem.gstPercentage,
      isInterstateCheck()
    );

    newItem.subtotal = calcs.subtotal;
    newItem.cgst = calcs.cgst;
    newItem.sgst = calcs.sgst;
    newItem.igst = calcs.igst;
    newItem.total = calcs.total;

    setItems([...items, newItem]);
  };

  // Remove Item Line
  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      alert("At least one invoice line item is required.");
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  // Update line item property
  const handleUpdateItemField = (index: number, field: keyof InvoiceItem, value: any) => {
    const updatedItems = [...items];
    const item = { ...updatedItems[index], [field]: value };

    // Trigger recalculation if amount-affecting fields are updated
    if (field === "rate" || field === "quantity" || field === "discountPercentage" || field === "gstPercentage") {
      const rate = field === "rate" ? Number(value) : item.rate;
      const qty = field === "quantity" ? Number(value) : item.quantity;
      const disc = field === "discountPercentage" ? Number(value) : item.discountPercentage;
      const gst = field === "gstPercentage" ? Number(value) : item.gstPercentage;

      const calcs = calculateInvoiceItemTotals(rate, qty, disc, gst, isInterstateCheck());
      item.subtotal = calcs.subtotal;
      item.cgst = calcs.cgst;
      item.sgst = calcs.sgst;
      item.igst = calcs.igst;
      item.total = calcs.total;
    }

    updatedItems[index] = item;
    setItems(updatedItems);
  };

  // Auto-suggest CGST/SGST/IGST rates on Customer State update
  useEffect(() => {
    const isInterstate = isInterstateCheck();
    const updatedItems = items.map(item => {
      const calcs = calculateInvoiceItemTotals(
        item.rate,
        item.quantity,
        item.discountPercentage,
        item.gstPercentage,
        isInterstate
      );
      return {
        ...item,
        cgst: calcs.cgst,
        sgst: calcs.sgst,
        igst: calcs.igst,
        total: calcs.total
      };
    });
    setItems(updatedItems);
  }, [customerState]);

  // Select Customer from dropdown
  const handleSelectCustomer = (cust: Customer) => {
    setCustomerName(cust.name);
    setCustomerEmail(cust.email);
    setCustomerPhone(cust.phone);
    setCustomerAddress(cust.address);
    setCustomerGSTIN(cust.gstin);
    setCustomerState(cust.state);
    setCustomerCountry(cust.country);
    setCustomerSearchQuery("");
    setShowCustomerDropdown(false);
  };

  // Select Product for specific line item row
  const handleSelectProduct = (index: number, prod: Product) => {
    const updatedItems = [...items];
    const isInterstate = isInterstateCheck();
    
    const calcs = calculateInvoiceItemTotals(
      prod.rate,
      1,
      0,
      prod.gstPercentage,
      isInterstate
    );

    updatedItems[index] = {
      ...updatedItems[index],
      productId: prod.id,
      name: prod.name,
      sku: prod.sku,
      hsnCode: prod.hsnCode,
      rate: prod.rate,
      gstPercentage: prod.gstPercentage,
      quantity: 1,
      discountPercentage: 0,
      subtotal: calcs.subtotal,
      cgst: calcs.cgst,
      sgst: calcs.sgst,
      igst: calcs.igst,
      total: calcs.total
    };

    setItems(updatedItems);
    setFocusedItemIndex(null);
    setProductSearchQuery("");
  };

  // AI Trigger: Generate a professional product/service description
  const handleAIGenerateDescription = async (index: number) => {
    const item = items[index];
    if (!item.name) {
      alert("Please enter a line item title first before asking AI to generate details.");
      return;
    }

    setGeneratingDescIdx(index);
    try {
      const response = await fetch("/api/ai/description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: item.name, details: item.sku })
      });
      const data = await response.json();
      if (data.description) {
        // Append or set the item name with details
        const updatedName = `${item.name} - ${data.description}`;
        handleUpdateItemField(index, "name", updatedName);
      }
    } catch (e) {
      console.error("AI Description Error: ", e);
    } finally {
      setGeneratingDescIdx(null);
    }
  };

  // AI Trigger: Auto tax/GST Rate suggestion
  const handleAISuggestTax = async (index: number) => {
    const item = items[index];
    if (!item.name) {
      alert("Please enter an item title first to suggest tax rates.");
      return;
    }

    setSuggestingGstIdx(index);
    try {
      const response = await fetch("/api/ai/suggest-gst", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productName: item.name })
      });
      const data = await response.json();
      if (data) {
        const updatedItems = [...items];
        const isInterstate = isInterstateCheck();
        const gstRate = data.suggestedGstRate;
        const hsn = data.hsnCode;

        const calcs = calculateInvoiceItemTotals(
          item.rate,
          item.quantity,
          item.discountPercentage,
          gstRate,
          isInterstate
        );

        updatedItems[index] = {
          ...updatedItems[index],
          hsnCode: hsn,
          gstPercentage: gstRate,
          subtotal: calcs.subtotal,
          cgst: calcs.cgst,
          sgst: calcs.sgst,
          igst: calcs.igst,
          total: calcs.total
        };
        setItems(updatedItems);

        // Alert about HSN Classification
        if (data.reasoning) {
          console.log("Tax Classification reasoning: ", data.reasoning);
        }
      }
    } catch (e) {
      console.error("AI GST recommendation error: ", e);
    } finally {
      setSuggestingGstIdx(null);
    }
  };

  // Form Submission
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName) {
      alert("Please select or enter customer name.");
      return;
    }

    if (items.some(item => !item.name || item.rate <= 0 || item.quantity <= 0)) {
      alert("Please ensure all line items have a valid title, positive rate, and quantity.");
      return;
    }

    // Calculations for overall invoice totals
    const totalSubtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
    const totalDiscountAmount = items.reduce((sum, item) => {
      const raw = item.rate * item.quantity;
      return sum + (raw * (item.discountPercentage / 100));
    }, 0);
    const totalTaxAmount = items.reduce((sum, item) => {
      return sum + (item.cgst + item.sgst + item.igst);
    }, 0);
    const grandTotal = totalSubtotal + totalTaxAmount;

    const finalInvoice: Invoice = {
      id: invoiceId,
      number: invoiceNumber,
      date,
      dueDate,
      status,
      customer: {
        id: `c-${Date.now()}`,
        name: customerName,
        gstin: customerGSTIN,
        phone: customerPhone,
        email: customerEmail,
        address: customerAddress,
        state: customerState,
        country: customerCountry
      },
      items,
      taxType,
      currency: selectedCurrency,
      currencySymbol,
      paymentMethod,
      notes,
      terms,
      businessProfile,
      watermark,
      docType,
      subtotal: totalSubtotal,
      totalDiscount: totalDiscountAmount,
      totalTax: totalTaxAmount,
      grandTotal,
      createdAt: initialInvoice?.createdAt || new Date().toISOString().split("T")[0],
      updatedAt: new Date().toISOString().split("T")[0]
    };

    onSave(finalInvoice);
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-8 bg-white p-6 md:p-8 rounded-2xl border border-slate-200/80 shadow-md">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center space-x-2">
            <span>{initialInvoice ? "Edit Existing" : "Create Professional"} Document</span>
            <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-semibold capitalize">
              {docType}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">Configure customer billing records, items, and tax structures seamlessly.</p>
        </div>

        <div className="flex items-center space-x-2">
          <label className="text-xs text-slate-500 font-semibold uppercase">Document Type:</label>
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as DocType)}
            className="text-xs border border-slate-200 bg-white px-2.5 py-1.5 rounded-lg text-slate-800 font-bold focus:ring-1 focus:ring-emerald-500"
          >
            <option value={DocType.INVOICE}>Tax Invoice</option>
            <option value={DocType.QUOTE}>Quote Request</option>
            <option value={DocType.ESTIMATE}>Commercial Estimate</option>
            <option value={DocType.CREDIT_NOTE}>Credit Note Refund</option>
          </select>
        </div>
      </div>

      {/* Duplicate warning banner */}
      {duplicateWarning && (
        <div className="bg-rose-50 border border-rose-200 p-3 rounded-lg flex items-start space-x-2 text-rose-800 text-xs">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{duplicateWarning}</span>
        </div>
      )}

      {/* Core Invoice Metadata Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-400 tracking-wider mb-1">Doc Number</label>
          <input
            type="text"
            required
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-semibold focus:outline-emerald-500"
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-400 tracking-wider mb-1">Issue Date</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-400 tracking-wider mb-1">Due Date</label>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
          />
        </div>

        <div>
          <label className="block text-[10px] uppercase font-extrabold text-slate-400 tracking-wider mb-1">Tax Scheme</label>
          <select
            value={taxType}
            onChange={(e) => setTaxType(e.target.value as TaxType)}
            className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
          >
            <option value={TaxType.GST}>Indian GST (CGST/SGST/IGST)</option>
            <option value={TaxType.VAT}>Value Added Tax (VAT)</option>
            <option value={TaxType.SALES_TAX}>US Sales Tax</option>
            <option value={TaxType.NO_TAX}>No Tax / Exempt</option>
          </select>
        </div>
      </div>

      {/* Customer Information Module */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="text-sm font-bold text-slate-800">Customer Details (Recipient)</h3>
          
          {/* Quick Autocomplete Search */}
          <div className="relative">
            <div className="flex items-center space-x-1 text-xs text-slate-500">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search database..."
                value={customerSearchQuery}
                onChange={(e) => {
                  setCustomerSearchQuery(e.target.value);
                  setShowCustomerDropdown(true);
                }}
                onFocus={() => setShowCustomerDropdown(true)}
                className="border-b border-slate-200 bg-transparent py-0.5 focus:outline-none focus:border-emerald-500 font-medium w-40 text-xs"
              />
            </div>

            {/* Customer Dropdown */}
            {showCustomerDropdown && customerSearchQuery && (
              <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-xl z-20 overflow-hidden text-xs max-h-48 overflow-y-auto">
                <div className="p-1 bg-slate-50 text-[10px] text-slate-400 font-bold uppercase tracking-wide px-3 py-1 border-b border-slate-100">
                  Select customer profile
                </div>
                {customersList
                  .filter(c => c.name.toLowerCase().includes(customerSearchQuery.toLowerCase()))
                  .map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCustomer(c)}
                      className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100/60 transition block"
                    >
                      <p className="font-semibold text-slate-800">{c.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{c.email || "No email"}</p>
                    </button>
                  ))}
                {customersList.filter(c => c.name.toLowerCase().includes(customerSearchQuery.toLowerCase())).length === 0 && (
                  <div className="p-3 text-center text-slate-400">No customer profiles found.</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Client Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Company / Customer Name *</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
              placeholder="E.g. Wayne Enterprises Ltd."
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Customer Email</label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
              placeholder="e.g. finance@wayne.com"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Customer Phone</label>
            <input
              type="text"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
              placeholder="+91 99999 88888"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Billing Address</label>
            <input
              type="text"
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
              placeholder="Complete office or shipping address"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">GSTIN (Optional)</label>
            <input
              type="text"
              value={customerGSTIN}
              onChange={(e) => setCustomerGSTIN(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-mono"
              placeholder="E.g. 27AAAAA1111A1Z1"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">State / Province Code</label>
            <select
              value={customerState}
              onChange={(e) => setCustomerState(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
            >
              <option value="">Select state/code</option>
              <option value="Delhi (07)">Delhi (07)</option>
              <option value="Maharashtra (27)">Maharashtra (27)</option>
              <option value="Karnataka (29)">Karnataka (29)</option>
              <option value="Uttar Pradesh (09)">Uttar Pradesh (09)</option>
              <option value="Haryana (06)">Haryana (06)</option>
              <option value="Tamil Nadu (33)">Tamil Nadu (33)</option>
              <option value="Gujarat (24)">Gujarat (24)</option>
              <option value="Telangana (36)">Telangana (36)</option>
              <option value="Outside India">Overseas / Outside India</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Country</label>
            <input
              type="text"
              value={customerCountry}
              onChange={(e) => setCustomerCountry(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
              placeholder="India"
            />
          </div>
        </div>
      </div>

      {/* Invoice Items Module */}
      <div className="space-y-4">
        <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">Invoice Line Items</h3>
          <span className="text-[10px] text-slate-400 font-bold uppercase">Dynamic Calculation Enabled</span>
        </div>

        <div className="space-y-4">
          {items.map((item, idx) => (
            <div 
              key={item.id} 
              className="p-4 bg-slate-50 rounded-xl border border-slate-200/60 space-y-3 relative group"
            >
              {/* Row Header & Delete */}
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md">Line #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveItem(idx)}
                  className="text-rose-500 hover:text-rose-700 transition"
                  title="Remove this item"
                >
                  <Trash className="h-4 w-4" />
                </button>
              </div>

              {/* Title & Product autoselect */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                {/* Item Search & Description Input */}
                <div className="md:col-span-6 relative">
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1">Product Title / Description *</label>
                  <div className="flex">
                    <input
                      type="text"
                      required
                      value={item.name}
                      onChange={(e) => {
                        handleUpdateItemField(idx, "name", e.target.value);
                        setProductSearchQuery(e.target.value);
                        setFocusedItemIndex(idx);
                      }}
                      onFocus={() => {
                        setFocusedItemIndex(idx);
                        setProductSearchQuery(item.name);
                      }}
                      className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-l-lg text-slate-800 focus:outline-emerald-500"
                      placeholder="Type commodity title or service specs..."
                    />
                    
                    {/* AI Generate Description button */}
                    <button
                      type="button"
                      onClick={() => handleAIGenerateDescription(idx)}
                      disabled={generatingDescIdx === idx}
                      className="bg-slate-900 text-emerald-400 px-3 rounded-r-lg border border-slate-900 hover:bg-slate-850 flex items-center justify-center transition"
                      title="AI Generate professional billing details"
                    >
                      {generatingDescIdx === idx ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                      ) : (
                        <Cpu className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Autocomplete Product dropdown list */}
                  {focusedItemIndex === idx && productSearchQuery && (
                    <div className="absolute left-0 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-xl z-20 overflow-hidden text-xs max-h-40 overflow-y-auto">
                      <div className="p-1 bg-slate-50 text-[10px] text-slate-400 font-bold uppercase tracking-wide px-3 py-1 border-b border-slate-100">
                        Map from item catalog
                      </div>
                      {productsList
                        .filter(p => p.name.toLowerCase().includes(productSearchQuery.toLowerCase()))
                        .map(p => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectProduct(idx, p)}
                            className="w-full text-left px-3 py-2 hover:bg-emerald-50 border-b border-slate-100/60 transition block"
                          >
                            <p className="font-semibold text-slate-800">{p.name}</p>
                            <p className="text-[10px] text-slate-500">Rate: ₹{p.rate} | Stock: {p.stock} units</p>
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                {/* SKU */}
                <div className="md:col-span-2">
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1">SKU / Item code</label>
                  <input
                    type="text"
                    value={item.sku || ""}
                    onChange={(e) => handleUpdateItemField(idx, "sku", e.target.value)}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                    placeholder="E.g. SRV-01"
                  />
                </div>

                {/* HSN / SAC code */}
                <div className="md:col-span-2">
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1">HSN / SAC</label>
                  <input
                    type="text"
                    value={item.hsnCode || ""}
                    onChange={(e) => handleUpdateItemField(idx, "hsnCode", e.target.value)}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-mono"
                    placeholder="E.g. 998311"
                  />
                </div>

                {/* AI Tax Suggestion button */}
                <div className="md:col-span-2">
                  <button
                    type="button"
                    onClick={() => handleAISuggestTax(idx)}
                    disabled={suggestingGstIdx === idx}
                    className="w-full text-xs bg-slate-900 border border-slate-900 text-emerald-400 px-3 py-2 rounded-lg hover:bg-slate-850 font-semibold flex items-center justify-center space-x-1 transition disabled:opacity-50"
                  >
                    {suggestingGstIdx === idx ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin text-emerald-400" />
                        <span>Analysing...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3 w-3 text-emerald-400" />
                        <span>AI Suggest Tax</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Quantities, rates, tax grids */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3 pt-1">
                <div>
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1">Qty</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={item.quantity}
                    onChange={(e) => handleUpdateItemField(idx, "quantity", Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-slate-800 font-bold focus:outline-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1">Rate ({currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={item.rate}
                    onChange={(e) => handleUpdateItemField(idx, "rate", Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-slate-800 font-bold focus:outline-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1">Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={item.discountPercentage}
                    onChange={(e) => handleUpdateItemField(idx, "discountPercentage", Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1">Tax / GST %</label>
                  <select
                    value={item.gstPercentage}
                    onChange={(e) => handleUpdateItemField(idx, "gstPercentage", Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 bg-white px-3 py-1.5 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
                  >
                    <option value="0">0% Excluded</option>
                    <option value="5">5% (GST)</option>
                    <option value="12">12% (GST)</option>
                    <option value="18">18% (GST)</option>
                    <option value="28">28% (GST)</option>
                    <option value="10">10% VAT</option>
                    <option value="15">15% VAT</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-[9px] uppercase font-extrabold text-slate-400 mb-1 text-right">Computed Total ({currencySymbol})</label>
                  <p className="w-full text-xs bg-slate-100 px-3 py-1.5 rounded-lg text-slate-900 font-extrabold text-right border border-slate-200">
                    {item.total.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add Row Button */}
        <button
          type="button"
          onClick={() => handleAddItem()}
          className="flex items-center space-x-1.5 text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-4 py-2.5 rounded-xl font-bold transition w-full justify-center"
        >
          <Plus className="h-4 w-4" />
          <span>Add Custom Line Item</span>
        </button>
      </div>

      {/* Global Config (Currency, Payment methods, watermarks, notes) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Invoice Currency</label>
              <select
                value={selectedCurrency}
                onChange={(e) => handleCurrencyChange(e.target.value)}
                className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED (AED)</option>
                <option value="SAR">SAR (SR)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 font-medium focus:outline-emerald-500"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI QR Code">UPI Scan & Pay</option>
                <option value="PayPal Link">PayPal</option>
                <option value="Stripe Portal">Stripe Card</option>
                <option value="Cash Settlement">Cash</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Invoice Notes (Customer Visible)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
              placeholder="E.g. Thank you for choosing us."
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Terms & Conditions</label>
            <textarea
              rows={2}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full text-xs border border-slate-200 bg-white px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
              placeholder="Payment is expected within 15 days."
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3.5">
            <h4 className="text-xs uppercase font-extrabold text-slate-400 tracking-wide">Options & Security</h4>
            
            {/* Watermark checkbox */}
            <div className="flex items-center space-x-3 text-xs text-slate-700">
              <input
                id="watermarkCheck"
                type="checkbox"
                checked={watermark}
                onChange={(e) => setWatermark(e.target.checked)}
                className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
              />
              <label htmlFor="watermarkCheck" className="font-semibold select-none cursor-pointer">
                Apply Draft / Guest Watermark
              </label>
            </div>
            <p className="text-[10px] text-slate-400 pl-7 leading-normal">
              Applies a high-contrast diagonal draft watermarking to prevent client-side document exploitation until finalized.
            </p>

            <div className="border-t border-slate-200/50 pt-3">
              <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Document Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                className="text-xs border border-slate-200 bg-white px-2.5 py-1.5 rounded-lg text-slate-800 font-bold focus:ring-1 focus:ring-emerald-500"
              >
                <option value={InvoiceStatus.DRAFT}>Draft (Editable)</option>
                <option value={InvoiceStatus.PENDING}>Pending Collection</option>
                <option value={InvoiceStatus.PAID}>Paid & Settled</option>
                <option value={InvoiceStatus.OVERDUE}>Overdue Reminder</option>
                <option value={InvoiceStatus.CANCELLED}>Cancelled Void</option>
              </select>
            </div>
          </div>

          {/* Quick Computed summary */}
          <div className="bg-slate-900 p-4 rounded-xl text-white space-y-1.5 border border-slate-850">
            <div className="flex justify-between text-xs text-slate-400 font-medium">
              <span>Lines Subtotal:</span>
              <span>{currencySymbol}{items.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-rose-400 font-medium">
              <span>Aggregate Discount:</span>
              <span>-{currencySymbol}
                {items.reduce((sum, item) => {
                  const raw = item.rate * item.quantity;
                  return sum + (raw * (item.discountPercentage / 100));
                }, 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-emerald-400 font-medium">
              <span>GST / Taxes:</span>
              <span>{currencySymbol}
                {items.reduce((sum, item) => sum + (item.cgst + item.sgst + item.igst), 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t border-slate-850 pt-2 text-white">
              <span className="uppercase tracking-wide text-xs">Final Due:</span>
              <span className="text-base text-emerald-400 font-extrabold">
                {currencySymbol}
                {(
                  items.reduce((sum, item) => sum + item.subtotal, 0) + 
                  items.reduce((sum, item) => sum + (item.cgst + item.sgst + item.igst), 0)
                ).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-between border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-slate-600 hover:bg-slate-50 px-4 py-2.5 rounded-lg border border-slate-200 transition font-bold"
        >
          Cancel & Exit
        </button>

        <button
          type="submit"
          className="flex items-center space-x-1.5 text-xs bg-slate-900 text-white px-5 py-2.5 rounded-lg font-bold hover:bg-slate-800 transition shadow-lg"
        >
          <Save className="h-4 w-4" />
          <span>Save Document Details</span>
        </button>
      </div>
    </form>
  );
}
