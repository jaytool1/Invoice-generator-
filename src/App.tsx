/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  UserProfile, 
  UserRole, 
  SubscriptionPlan, 
  Invoice, 
  Customer, 
  Product, 
  Expense, 
  InvoiceStatus, 
  DocType, 
  TaxType, 
  BusinessProfile 
} from "./types";
import { 
  auth, 
  signOut, 
  onAuthStateChanged 
} from "./lib/firebase";
import { 
  getUserProfile, 
  subscribeToInvoices, 
  subscribeToCustomers, 
  subscribeToProducts, 
  subscribeToExpenses, 
  subscribeToCompanyProfile, 
  saveInvoice, 
  deleteInvoice, 
  addCustomer, 
  deleteCustomer, 
  addProduct, 
  deleteProduct, 
  saveExpense, 
  deleteExpense, 
  saveCompanyProfile 
} from "./lib/firebaseStore";

import Sidebar from "./components/Sidebar";
import AuthScreen from "./components/AuthScreen";
import InvoiceLivePreview from "./components/InvoiceLivePreview";
import InvoiceCreator from "./components/InvoiceCreator";
import CustomerManager from "./components/CustomerManager";
import ProductManager from "./components/ProductManager";
import ExpensesTracker from "./components/ExpensesTracker";
import AISmartScan from "./components/AISmartScan";
import ReportsPanel from "./components/ReportsPanel";
import AdminDashboard from "./components/AdminDashboard";

import { 
  Plus, 
  Search, 
  Calendar, 
  FileText, 
  CheckCircle, 
  TrendingDown, 
  Eye, 
  Edit, 
  Trash, 
  HelpCircle, 
  User, 
  Settings, 
  AlertCircle, 
  RefreshCw, 
  LogOut, 
  Check, 
  Building, 
  CreditCard, 
  Sparkles, 
  Cpu 
} from "lucide-react";

export default function App() {
  // Session State
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [loadingSession, setLoadingSession] = useState(true);
  const [isAdminRoute, setIsAdminRoute] = useState(false);

  // In-memory synced states (real-time synchronized with Firestore)
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Selection states
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);

  // Business profile state (loaded for currently logged user, or Guest default)
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile>({
    name: "My Enterprise Inc.",
    logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=60", // default elegant graphic logo
    address: "",
    email: "",
    phone: "",
    website: "",
    gstin: "",
    upiId: "",
    upiQrEnabled: true,
    bankDetails: {
      bankName: "",
      accountNumber: "",
      ifscCode: "",
      branch: "",
      holderName: ""
    },
    signature: ""
  });

  // 1. URL Path / Hash Routing Checker
  useEffect(() => {
    const checkRoute = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#/admin/login")) {
        setIsAdminRoute(true);
        // If logged in as admin already, direct them to admin dashboard
        if (currentUser?.role === UserRole.ADMIN) {
          window.location.hash = "#/admin/dashboard";
        }
      } else if (hash.startsWith("#/admin/dashboard")) {
        setIsAdminRoute(false);
        if (currentUser && currentUser.role !== UserRole.ADMIN) {
          // If not admin, direct back to normal user area
          window.location.hash = "";
        }
      } else {
        setIsAdminRoute(false);
      }
    };

    checkRoute();
    window.addEventListener("hashchange", checkRoute);
    return () => window.removeEventListener("hashchange", checkRoute);
  }, [currentUser]);

  // 2. Real-time Firebase Auth state change subscription
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profile = await getUserProfile(firebaseUser.uid);
          if (profile) {
            if (profile.status === "blocked") {
              alert("Your user account has been suspended by the administration team.");
              await signOut(auth);
              setCurrentUser(null);
            } else {
              setCurrentUser(profile);
              // Setup default active tab based on role
              if (profile.role === UserRole.ADMIN) {
                setActiveTab("admin_dashboard");
                window.location.hash = "#/admin/dashboard";
              } else {
                setActiveTab("dashboard");
              }
            }
          } else {
            // Seeding if profile was deleted or missing
            const isDefaultAdmin = firebaseUser.email === "jayydv18@gmail.com";
            const role = isDefaultAdmin ? UserRole.ADMIN : UserRole.USER;
            const newProfile: UserProfile = {
              id: firebaseUser.uid,
              name: firebaseUser.displayName || (isDefaultAdmin ? "Jay Yadav (Admin)" : "Valued Member"),
              email: firebaseUser.email || "",
              role,
              plan: role === UserRole.ADMIN ? SubscriptionPlan.PRO : SubscriptionPlan.FREE,
              status: "active",
              createdAt: new Date().toISOString()
            };
            setCurrentUser(newProfile);
            if (role === UserRole.ADMIN) {
              setActiveTab("admin_dashboard");
              window.location.hash = "#/admin/dashboard";
            } else {
              setActiveTab("dashboard");
            }
          }
        } catch (e) {
          console.error("Error loading profile:", e);
        }
      } else {
        setCurrentUser(null);
      }
      setLoadingSession(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // 3. Subscribe to Firestore Collections on Successful Session Login
  useEffect(() => {
    if (!currentUser) {
      // Clear in-memory arrays when logged out
      setInvoices([]);
      setCustomers([]);
      setProducts([]);
      setExpenses([]);
      return;
    }

    const userId = currentUser.id;
    const role = currentUser.role;

    // A. Subscribe to Invoices
    const unsubInvoices = subscribeToInvoices(userId, role, (list) => {
      setInvoices(list);
    });

    // B. Subscribe to Customers
    const unsubCustomers = subscribeToCustomers(userId, role, (list) => {
      setCustomers(list);
    });

    // C. Subscribe to Products
    const unsubProducts = subscribeToProducts(userId, role, (list) => {
      setProducts(list);
    });

    // D. Subscribe to Expenses
    const unsubExpenses = subscribeToExpenses(userId, role, (list) => {
      setExpenses(list);
    });

    // E. Subscribe to Company Profile (only for standard users)
    let unsubCompany = () => {};
    if (role === UserRole.USER) {
      unsubCompany = subscribeToCompanyProfile(userId, (profile) => {
        if (profile) {
          setBusinessProfile(profile);
        } else {
          // Preset default values if none exist yet in database
          setBusinessProfile({
            name: "My Enterprise Inc.",
            logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&auto=format&fit=crop&q=60",
            address: "",
            email: currentUser.email,
            phone: "",
            website: "",
            gstin: "",
            upiId: "",
            upiQrEnabled: true,
            bankDetails: {
              bankName: "",
              accountNumber: "",
              ifscCode: "",
              branch: "",
              holderName: ""
            },
            signature: ""
          });
        }
      });
    }

    return () => {
      unsubInvoices();
      unsubCustomers();
      unsubProducts();
      unsubExpenses();
      unsubCompany();
    };
  }, [currentUser]);

  // ==========================================
  // 4. CRUD Event Handlers (Firestore Actions)
  // ==========================================

  const handleSaveInvoice = async (inv: Invoice) => {
    if (!currentUser) return;
    try {
      await saveInvoice(currentUser.id, inv);
      // Close editor and show detail preview
      setIsCreatingInvoice(false);
      setEditingInvoice(null);
      setSelectedInvoice(inv);
    } catch (e: any) {
      alert("Failed to preserve invoice: " + e.message);
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (window.confirm("Are you sure you want to permanently delete this invoice?")) {
      try {
        await deleteInvoice(id);
        if (selectedInvoice?.id === id) {
          setSelectedInvoice(null);
        }
      } catch (e: any) {
        alert("Failed to delete invoice: " + e.message);
      }
    }
  };

  const handleStatusChange = async (status: InvoiceStatus) => {
    if (!selectedInvoice) return;
    const updated = { ...selectedInvoice, status };
    await handleSaveInvoice(updated);
  };

  const handleSaveCustomer = async (cust: Customer) => {
    if (!currentUser) return;
    try {
      await addCustomer(currentUser.id, cust);
    } catch (e: any) {
      alert("Failed to save customer record: " + e.message);
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this customer?")) {
      try {
        await deleteCustomer(id);
      } catch (e: any) {
        alert("Failed to delete customer: " + e.message);
      }
    }
  };

  const handleSaveProduct = async (prod: Product) => {
    if (!currentUser) return;
    try {
      await addProduct(currentUser.id, prod);
    } catch (e: any) {
      alert("Failed to save product specification: " + e.message);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      try {
        await deleteProduct(id);
      } catch (e: any) {
        alert("Failed to delete product: " + e.message);
      }
    }
  };

  const handleAddExpense = async (exp: Expense) => {
    if (!currentUser) return;
    try {
      await saveExpense(currentUser.id, exp);
    } catch (e: any) {
      alert("Failed to save expense log: " + e.message);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this expense?")) {
      try {
        await deleteExpense(id);
      } catch (e: any) {
        alert("Failed to delete expense log: " + e.message);
      }
    }
  };

  // AI Smart Scan population callback
  const handlePopulateFromScan = (parsedData: any) => {
    const today = new Date().toISOString().split("T")[0];
    const due = new Date();
    due.setDate(due.getDate() + 15);

    // Form template items
    const parsedItems: any[] = (parsedData.items || []).map((item: any, idx: number) => {
      const rate = Number(item.rate) || 1000;
      const qty = Number(item.quantity) || 1;
      const gst = Number(item.gstPercentage) || 18;
      const disc = Number(item.discountPercentage) || 0;

      // Compute individual line totals
      const sub = rate * qty;
      const discAmt = sub * (disc / 100);
      const taxedSub = sub - discAmt;
      const taxTotal = taxedSub * (gst / 100);
      
      const isLocal = !(parsedData.customerState || "Maharashtra").toLowerCase().includes("outside");
      const cgst = isLocal ? taxTotal / 2 : 0;
      const sgst = isLocal ? taxTotal / 2 : 0;
      const igst = !isLocal ? taxTotal : 0;

      return {
        id: `item-parsed-${idx}-${Date.now()}`,
        name: item.name || "Parsed Consulting Service",
        sku: item.sku || `SKU-PARSED-${idx}`,
        hsnCode: item.hsnCode || "998311",
        quantity: qty,
        rate,
        discountPercentage: disc,
        gstPercentage: gst,
        cgst,
        sgst,
        igst,
        subtotal: taxedSub,
        total: taxedSub + taxTotal
      };
    });

    const mockInvoice: Invoice = {
      id: `inv-scanned-${Date.now()}`,
      number: `INV-2026-${String(invoices.length + 1).padStart(5, "0")}`,
      date: today,
      dueDate: due.toISOString().split("T")[0],
      status: InvoiceStatus.DRAFT,
      customer: {
        id: `c-scanned-${Date.now()}`,
        name: parsedData.customerName || "Extracted Corporate Customer",
        gstin: parsedData.customerGSTIN || "",
        phone: parsedData.customerPhone || "",
        email: parsedData.customerEmail || "",
        address: parsedData.customerAddress || "Extracted State/Office address",
        state: parsedData.customerState || "Maharashtra (27)",
        country: "India"
      },
      items: parsedItems,
      taxType: TaxType.GST,
      currency: "INR",
      currencySymbol: "₹",
      paymentMethod: "Bank Transfer",
      notes: "Auto-extracted with Gemini AI Smart Scan.",
      terms: "15 Days credit terms apply.",
      businessProfile,
      watermark: currentUser?.plan === SubscriptionPlan.GUEST,
      docType: DocType.INVOICE,
      subtotal: parsedItems.reduce((sum, i) => sum + i.subtotal, 0),
      totalDiscount: parsedItems.reduce((sum, i) => sum + (i.rate * i.quantity * (i.discountPercentage/100)), 0),
      totalTax: parsedItems.reduce((sum, i) => sum + (i.cgst + i.sgst + i.igst), 0),
      grandTotal: parsedItems.reduce((sum, i) => sum + i.total, 0),
      createdAt: today,
      updatedAt: today
    };

    setEditingInvoice(mockInvoice);
    setIsCreatingInvoice(true);
    setActiveTab("create");
  };

  // Change Profile Info Settings
  const handleSaveBusinessSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    try {
      await saveCompanyProfile(currentUser.id, businessProfile);
      alert("Business billing profiles successfully preserved in Firestore!");
    } catch (err: any) {
      alert("Failed to preserve settings: " + err.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    window.location.hash = "";
  };

  // Loading indicator for Session resolution
  if (loadingSession) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <RefreshCw className="h-10 w-10 animate-spin text-emerald-500" />
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Establishing secure database handshake...</p>
      </div>
    );
  }

  // Auth route screens gating
  if (!currentUser) {
    return <AuthScreen onLoginSuccess={setCurrentUser} isAdminRoute={isAdminRoute} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row font-sans text-slate-800">
      
      {/* 1. Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          // Reset view modifiers
          setIsCreatingInvoice(false);
          setEditingInvoice(null);
          setSelectedInvoice(null);
        }} 
        currentUser={currentUser} 
        onLogout={handleLogout} 
      />

      {/* 2. Main content container */}
      <main className="flex-1 overflow-y-auto h-screen p-4 md:p-8 lg:max-w-6xl xl:max-w-7xl mx-auto w-full">
        
        {/* Banner for Guest users */}
        {currentUser.plan === SubscriptionPlan.GUEST && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-4 rounded-xl mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-amber-800">
            <div className="flex items-center space-x-3">
              <span className="bg-amber-100 p-1.5 rounded-lg text-amber-800 font-bold text-base">⚠️</span>
              <div>
                <h4 className="font-bold">Guest Playground Mode Active</h4>
                <p className="text-amber-600 font-medium">Standard drafting watermarks are applied. Register a free account to unlock fully customized branding and custom currency.</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-lg transition shrink-0 text-[11px] cursor-pointer"
            >
              Sign Up Now
            </button>
          </div>
        )}

        {/* Dynamic Route views switching */}

        {/* A. User Dashboard */}
        {activeTab === "dashboard" && !isCreatingInvoice && !selectedInvoice && (
          <div className="space-y-6">
            
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Realized Billings (Paid)</span>
                  <h3 className="text-2xl font-extrabold text-slate-950 mt-1">
                    ₹{invoices.filter(i => i.status === "Paid" || i.status === "paid").reduce((sum, i) => sum + (i.grandTotal || 0), 0).toLocaleString()}
                  </h3>
                  <p className="text-[10px] text-emerald-600 font-bold mt-1">
                    From {invoices.filter(i => i.status === "Paid" || i.status === "paid").length} settled bills
                  </p>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                  <CheckCircle className="h-6 w-6 text-emerald-600" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Pending Receivables</span>
                  <h3 className="text-2xl font-extrabold text-slate-950 mt-1">
                    ₹{invoices.filter(i => i.status === "Pending" || i.status === "pending").reduce((sum, i) => sum + (i.grandTotal || 0), 0).toLocaleString()}
                  </h3>
                  <p className="text-[10px] text-amber-600 font-bold mt-1">
                    {invoices.filter(i => i.status === "Pending" || i.status === "pending").length} accounts outstanding
                  </p>
                </div>
                <div className="bg-amber-50 p-3 rounded-xl border border-amber-100">
                  <FileText className="h-6 w-6 text-amber-600" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Aggregate Invoiced</span>
                  <h3 className="text-2xl font-extrabold text-slate-950 mt-1">
                    ₹{invoices.reduce((sum, i) => sum + (i.grandTotal || 0), 0).toLocaleString()}
                  </h3>
                  <p className="text-[10px] text-slate-500 font-medium mt-1">
                    {invoices.length} total generated documents
                  </p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <TrendingDown className="h-6 w-6 text-slate-500 animate-pulse" />
                </div>
              </div>
            </div>

            {/* Invoices List table card */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs">
              
              {/* Header inside table */}
              <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Recent Generated Billings</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Verify issue states, tax calculations and print/share drafts immediately.</p>
                </div>

                <button
                  onClick={() => setIsCreatingInvoice(true)}
                  className="flex items-center space-x-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold transition shadow-xs cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Invoice</span>
                </button>
              </div>

              {/* Grid table */}
              {invoices.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <FileText className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                  <p className="font-bold">No active invoices found.</p>
                  <p className="text-xs text-slate-400 mt-1">Click Create Invoice to build your first professional billing document.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                        <th className="py-3.5 px-5">Invoice Reference</th>
                        <th className="py-3.5 px-5">Recipient Company</th>
                        <th className="py-3.5 px-5 text-center">Issue / Due Date</th>
                        <th className="py-3.5 px-5 text-center">Billing status</th>
                        <th className="py-3.5 px-5 text-right">Grand Total</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans font-medium text-slate-700">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-slate-50/50 transition">
                          <td className="py-4 px-5">
                            <p className="font-bold text-slate-900">#{inv.number}</p>
                            <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">{inv.docType}</p>
                          </td>
                          <td className="py-4 px-5 font-bold text-slate-800">{inv.customer?.name || "Unspecified"}</td>
                          <td className="py-4 px-5 text-center text-slate-500">
                            <p className="font-semibold">{inv.date}</p>
                            <p className="text-[10px] text-slate-400">Due: {inv.dueDate}</p>
                          </td>
                          <td className="py-4 px-5 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              inv.status === "paid" || inv.status === "Paid"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                                : inv.status === "pending" || inv.status === "Pending"
                                ? "bg-amber-50 text-amber-700 border border-amber-100" 
                                : "bg-slate-100 text-slate-600 border border-slate-250"
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right font-extrabold text-slate-900">
                            {inv.currencySymbol}{inv.grandTotal.toFixed(2)}
                          </td>
                          <td className="py-4 px-5 text-right">
                            <div className="flex justify-end space-x-1.5">
                              <button
                                onClick={() => setSelectedInvoice(inv)}
                                className="p-1 hover:bg-slate-100 rounded text-slate-600 transition cursor-pointer"
                                title="Live visual layout preview"
                              >
                                <Eye className="h-4.5 w-4.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingInvoice(inv);
                                  setIsCreatingInvoice(true);
                                }}
                                className="p-1 hover:bg-slate-100 rounded text-slate-600 transition cursor-pointer"
                                title="Edit specs"
                              >
                                <Edit className="h-4.5 w-4.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteInvoice(inv.id)}
                                className="p-1 hover:bg-rose-50 rounded text-rose-500 transition cursor-pointer"
                                title="Remove log"
                              >
                                <Trash className="h-4.5 w-4.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* B. Live Invoice Preview details */}
        {selectedInvoice && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setSelectedInvoice(null)}
                className="text-xs text-slate-600 hover:bg-white border border-slate-200 px-3 py-1.5 rounded-lg font-bold transition cursor-pointer"
              >
                ← Back to Dashboard
              </button>
              <span className="text-xs text-slate-400 font-semibold uppercase">Previewing Layout #{selectedInvoice.number}</span>
            </div>

            <InvoiceLivePreview 
              invoice={selectedInvoice} 
              onStatusChange={handleStatusChange} 
            />
          </div>
        )}

        {/* C. Create / Edit Invoice block */}
        {isCreatingInvoice && (
          <div className="space-y-4">
            <InvoiceCreator 
              businessProfile={businessProfile}
              initialInvoice={editingInvoice}
              watermarkDefault={currentUser.plan === SubscriptionPlan.GUEST}
              onSave={handleSaveInvoice}
              onCancel={() => {
                setIsCreatingInvoice(false);
                setEditingInvoice(null);
              }}
            />
          </div>
        )}

        {/* D. AI Smart Scan Tab */}
        {activeTab === "smart_scan" && (
          <AISmartScan onPopulate={handlePopulateFromScan} />
        )}

        {/* E. Customers Directory */}
        {activeTab === "customers" && (
          <CustomerManager 
            customers={customers} 
            onSaveCustomer={handleSaveCustomer} 
            onDeleteCustomer={handleDeleteCustomer} 
          />
        )}

        {/* F. Products Ledger */}
        {activeTab === "products" && (
          <ProductManager 
            products={products} 
            onSaveProduct={handleSaveProduct} 
            onDeleteProduct={handleDeleteProduct} 
          />
        )}

        {/* G. Expense Outflow logs */}
        {activeTab === "expenses" && (
          <ExpensesTracker 
            expenses={expenses} 
            onAddExpense={handleAddExpense} 
            onDeleteExpense={handleDeleteExpense} 
          />
        )}

        {/* H. Reports & Tax Panel */}
        {activeTab === "reports" && (
          <ReportsPanel invoices={invoices} />
        )}

        {/* I. Administrative Controls Panel */}
        {activeTab.startsWith("admin_") && currentUser.role === UserRole.ADMIN && (
          <AdminDashboard currentUser={currentUser} activeTabOverride={activeTab} />
        )}

        {/* J. Business settings profile */}
        {activeTab === "settings" && (
          <form onSubmit={handleSaveBusinessSettings} className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 space-y-6 text-xs shadow-md">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-800">Configure Business billing credentials</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Customize your authorized business address, GSTIN and UPI scanner settlements accounts.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Profile card fields */}
              <div className="md:col-span-2 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Company Registered Name</label>
                    <input
                      type="text"
                      value={businessProfile.name}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, name: e.target.value })}
                      className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Corporate Website</label>
                    <input
                      type="text"
                      value={businessProfile.website}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, website: e.target.value })}
                      className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Billing Email</label>
                    <input
                      type="email"
                      value={businessProfile.email}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, email: e.target.value })}
                      className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Billing phone</label>
                    <input
                      type="text"
                      value={businessProfile.phone}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, phone: e.target.value })}
                      className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Registered Address (State included)</label>
                  <textarea
                    rows={2}
                    value={businessProfile.address}
                    onChange={(e) => setBusinessProfile({ ...businessProfile, address: e.target.value })}
                    className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Corporate GSTIN (Indian Taxation)</label>
                    <input
                      type="text"
                      value={businessProfile.gstin}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, gstin: e.target.value })}
                      className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Settlement UPI ID</label>
                    <input
                      type="text"
                      value={businessProfile.upiId}
                      onChange={(e) => setBusinessProfile({ ...businessProfile, upiId: e.target.value })}
                      className="w-full text-xs border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:outline-emerald-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Settlement banking cards */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Settlement Bank Account</h4>
                
                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={businessProfile.bankDetails.bankName}
                    onChange={(e) => setBusinessProfile({
                      ...businessProfile,
                      bankDetails: { ...businessProfile.bankDetails, bankName: e.target.value }
                    })}
                    className="w-full text-xs bg-white border border-slate-200 px-2.5 py-1.5 rounded focus:outline-emerald-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">Account Number</label>
                  <input
                    type="text"
                    value={businessProfile.bankDetails.accountNumber}
                    onChange={(e) => setBusinessProfile({
                      ...businessProfile,
                      bankDetails: { ...businessProfile.bankDetails, accountNumber: e.target.value }
                    })}
                    className="w-full text-xs bg-white border border-slate-200 px-2.5 py-1.5 rounded focus:outline-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={businessProfile.bankDetails.ifscCode}
                    onChange={(e) => setBusinessProfile({
                      ...businessProfile,
                      bankDetails: { ...businessProfile.bankDetails, ifscCode: e.target.value }
                    })}
                    className="w-full text-xs bg-white border border-slate-200 px-2.5 py-1.5 rounded focus:outline-emerald-500 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase font-bold text-slate-500 mb-1">Beneficiary Account Name</label>
                  <input
                    type="text"
                    value={businessProfile.bankDetails.holderName}
                    onChange={(e) => setBusinessProfile({
                      ...businessProfile,
                      bankDetails: { ...businessProfile.bankDetails, holderName: e.target.value }
                    })}
                    className="w-full text-xs bg-white border border-slate-200 px-2.5 py-1.5 rounded focus:outline-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <button
                type="submit"
                className="bg-slate-900 text-white font-bold px-5 py-2.5 rounded-lg hover:bg-slate-800 transition shadow-sm cursor-pointer"
              >
                Save Profile Changes
              </button>
            </div>
          </form>
        )}

      </main>
    </div>
  );
}
