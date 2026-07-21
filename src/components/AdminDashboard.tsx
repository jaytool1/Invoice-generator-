/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { UserProfile, Invoice, UserRole, SubscriptionPlan, SystemSettings, TaxType } from "../types";
import { 
  subscribeToUsers, 
  updateUserProfile, 
  deleteUserProfile,
  subscribeToInvoices, 
  deleteInvoice,
  getGlobalSettings,
  updateGlobalSettings,
  backupDatabase,
  restoreDatabase
} from "../lib/firebaseStore";
import { 
  ShieldAlert, 
  Users, 
  FileText, 
  Settings, 
  Search, 
  Ban, 
  CheckCircle, 
  Trash2, 
  Database, 
  Download, 
  Upload, 
  TrendingUp, 
  Percent, 
  Coins, 
  Loader2, 
  Layers
} from "lucide-react";

interface AdminDashboardProps {
  currentUser: UserProfile;
  activeTabOverride?: string;
}

export default function AdminDashboard({ currentUser, activeTabOverride }: AdminDashboardProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allInvoices, setAllInvoices] = useState<Invoice[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>({
    defaultCurrency: "INR",
    defaultTaxType: TaxType.GST,
    invoicePrefix: "INV-2026-",
    allowGuestDownloads: true,
    watermarkText: "SMART INVOICE GUEST",
    systemGstRates: [0, 5, 12, 18, 28],
    supportEmail: "support@smartinvoice.com"
  });
  
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"users" | "invoices" | "settings" | "backup">("users");
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Sync activeTab with activeTabOverride
  useEffect(() => {
    if (activeTabOverride) {
      if (activeTabOverride === "admin_dashboard" || activeTabOverride === "admin_users") {
        setActiveTab("users");
      } else if (activeTabOverride === "admin_invoices") {
        setActiveTab("invoices");
      } else if (activeTabOverride === "admin_settings") {
        setActiveTab("settings");
      }
    }
  }, [activeTabOverride]);

  // New states for setting modification
  const [newGstRate, setNewGstRate] = useState("");
  const [supportEmailInput, setSupportEmailInput] = useState("");
  const [watermarkInput, setWatermarkInput] = useState("");
  const [prefixInput, setPrefixInput] = useState("");

  useEffect(() => {
    // 1. Subscribe to all user profiles in Firestore
    const unsubUsers = subscribeToUsers((list) => {
      setUsers(list);
    });

    // 2. Subscribe to all invoices in Firestore (as admin)
    const unsubInvoices = subscribeToInvoices("", UserRole.ADMIN, (list) => {
      setAllInvoices(list);
    });

    // 3. Load Global Settings
    getGlobalSettings().then((settings) => {
      if (settings) {
        setSystemSettings(settings);
        setSupportEmailInput(settings.supportEmail || "support@smartinvoice.com");
        setWatermarkInput(settings.watermarkText || "SMART INVOICE GUEST");
        setPrefixInput(settings.invoicePrefix || "INV-2026-");
      }
    });

    return () => {
      unsubUsers();
      unsubInvoices();
    };
  }, []);

  // Block/Unblock User profile
  const handleToggleBlockUser = async (userId: string, currentStatus: "active" | "blocked") => {
    try {
      const isBlock = currentStatus === "active";
      await updateUserProfile(userId, { status: isBlock ? "blocked" : "active" });
      setActionMessage(`User successfully ${isBlock ? "blocked" : "unbanned"}!`);
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert("Failed to modify user profile status: " + err.message);
    }
  };

  // Delete User profile
  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm("Are you absolutely sure you want to permanently delete this user account from the registry?")) return;
    try {
      await deleteUserProfile(userId);
      setActionMessage("User profile permanently deleted from Firestore!");
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert("Failed to delete user profile: " + err.message);
    }
  };

  // Change Subscription Plan
  const handleChangePlan = async (userId: string, plan: SubscriptionPlan) => {
    try {
      await updateUserProfile(userId, { plan });
      setActionMessage("SaaS Plan updated successfully!");
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert("Failed to update subscription tier: " + err.message);
    }
  };

  // Delete Invoice (Admin override)
  const handleDeleteInvoice = async (invoiceId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this invoice? This action is irreversible.")) return;
    try {
      await deleteInvoice(invoiceId);
      setActionMessage("Invoice deleted permanently!");
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert("Failed to delete invoice: " + err.message);
    }
  };

  // System Settings modifications
  const handleSaveSystemSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = {
        ...systemSettings,
        supportEmail: supportEmailInput,
        watermarkText: watermarkInput,
        invoicePrefix: prefixInput
      };
      await updateGlobalSettings(updated);
      setSystemSettings(updated);
      setActionMessage("Global System settings saved successfully!");
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert("Failed to update global configurations: " + err.message);
    }
  };

  const handleAddGstRate = async () => {
    const rate = parseFloat(newGstRate);
    if (isNaN(rate)) return;
    if (systemSettings.systemGstRates.includes(rate)) return;
    
    try {
      const updatedRates = [...systemSettings.systemGstRates, rate].sort((a, b) => a - b);
      const updated = { ...systemSettings, systemGstRates: updatedRates };
      await updateGlobalSettings(updated);
      setSystemSettings(updated);
      setNewGstRate("");
      setActionMessage(`Tax percentage ${rate}% added to system GST lists!`);
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert("Failed to add GST rate: " + err.message);
    }
  };

  const handleRemoveGstRate = async (rateToRemove: number) => {
    try {
      const updatedRates = systemSettings.systemGstRates.filter(r => r !== rateToRemove);
      const updated = { ...systemSettings, systemGstRates: updatedRates };
      await updateGlobalSettings(updated);
      setSystemSettings(updated);
      setActionMessage(`Tax rate ${rateToRemove}% removed from active options!`);
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert("Failed to remove tax rate: " + err.message);
    }
  };

  // Backup Database
  const handleDownloadBackup = async () => {
    setLoading(true);
    try {
      const backupJson = await backupDatabase();
      const blob = new Blob([backupJson], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `smart_invoice_db_backup_${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      alert("Failed to compile database backup: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Restore Database
  const handleUploadBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm("WARNING: Restoring the database will overwrite conflicting records with this backup file's state. Do you wish to continue?")) {
      return;
    }

    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const content = event.target?.result as string;
          await restoreDatabase(content);
          setActionMessage("Firestore database successfully restored from JSON backup!");
          setTimeout(() => setActionMessage(null), 3000);
        } catch (restoreErr: any) {
          alert("Restore parsing error: " + restoreErr.message);
        } finally {
          setLoading(false);
        }
      };
      reader.readAsText(file);
    } catch (err: any) {
      alert("File upload error: " + err.message);
      setLoading(false);
    }
  };

  // Summary Telemetries
  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.status === "active").length;
  const proUsersCount = users.filter(u => u.plan === SubscriptionPlan.PRO).length;
  const totalSalesVolume = allInvoices.reduce((sum, i) => sum + (i.grandTotal || 0), 0);

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 font-sans">
      {/* Intro administrative header */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none translate-x-12 -translate-y-4">
          <ShieldAlert className="h-64 w-64 text-amber-400" />
        </div>
        
        <div className="relative z-10 max-w-xl space-y-2">
          <div className="flex items-center space-x-2 text-amber-400 font-bold text-xs uppercase tracking-wider">
            <span>🛡️ System Administration Deck</span>
          </div>
          <h2 className="text-xl md:text-2xl font-extrabold tracking-tight">System Overseer Panel</h2>
          <p className="text-xs text-slate-400 leading-relaxed font-medium">
            Review live platform subscribers, override bad accounts, configure global tax slabs, and compile structural system backups.
          </p>
        </div>
      </div>

      {actionMessage && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs p-3.5 rounded-xl font-bold text-center">
          ✅ {actionMessage}
        </div>
      )}

      {/* System-wide stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Registered Accounts</span>
            <h3 className="text-xl font-extrabold text-slate-850 mt-1">{totalUsers} Users</h3>
            <p className="text-[10px] text-emerald-600 mt-1 font-bold">{activeUsers} Active</p>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <Users className="h-5 w-5 text-slate-600" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">SaaS Subscriptions</span>
            <h3 className="text-xl font-extrabold text-slate-850 mt-1">{proUsersCount} PRO</h3>
            <p className="text-[10px] text-slate-400 mt-1 font-semibold">{totalUsers - proUsersCount} Standard Free</p>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <Layers className="h-5 w-5 text-slate-600" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Invoices Generated</span>
            <h3 className="text-xl font-extrabold text-slate-850 mt-1">{allInvoices.length} Bills</h3>
            <p className="text-[10px] text-indigo-600 mt-1 font-bold">Live database sync</p>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <FileText className="h-5 w-5 text-slate-600" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Platform Transaction Volume</span>
            <h3 className="text-xl font-extrabold text-slate-850 mt-1">₹{totalSalesVolume.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</h3>
            <p className="text-[10px] text-emerald-600 mt-1 font-bold">Unified velocity</p>
          </div>
          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <TrendingUp className="h-5 w-5 text-slate-600" />
          </div>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="flex border-b border-slate-200 gap-4 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveTab("users")}
          className={`pb-2.5 text-xs font-bold uppercase tracking-wide border-b-2 transition flex items-center space-x-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === "users" ? "border-amber-500 text-slate-900" : "border-transparent text-slate-400"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>User Management</span>
        </button>
        <button
          onClick={() => setActiveTab("invoices")}
          className={`pb-2.5 text-xs font-bold uppercase tracking-wide border-b-2 transition flex items-center space-x-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === "invoices" ? "border-amber-500 text-slate-900" : "border-transparent text-slate-400"
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Invoice Records</span>
        </button>
        <button
          onClick={() => setActiveTab("settings")}
          className={`pb-2.5 text-xs font-bold uppercase tracking-wide border-b-2 transition flex items-center space-x-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === "settings" ? "border-amber-500 text-slate-900" : "border-transparent text-slate-400"
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>Global Settings</span>
        </button>
        <button
          onClick={() => setActiveTab("backup")}
          className={`pb-2.5 text-xs font-bold uppercase tracking-wide border-b-2 transition flex items-center space-x-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === "backup" ? "border-amber-500 text-slate-900" : "border-transparent text-slate-400"
          }`}
        >
          <Database className="h-4 w-4" />
          <span>Backup & Restore</span>
        </button>
      </div>

      {/* USER MANAGEMENT TAB */}
      {activeTab === "users" && (
        <div className="space-y-4">
          <div className="relative max-w-md bg-white p-2 rounded-lg border border-slate-200/80 shadow-xs">
            <Search className="absolute left-4 top-4.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search user profile indexes by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 text-xs w-full bg-slate-50 rounded-lg focus:bg-white focus:outline-amber-500 font-medium text-slate-800"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-extrabold uppercase tracking-wider text-[9px]">
                    <th className="py-3 px-4">User Identity Details</th>
                    <th className="py-3 px-4">User Authority</th>
                    <th className="py-3 px-4">SaaS Tier Plan</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-450 font-medium italic">No registered users logged.</td>
                    </tr>
                  ) : (
                    filteredUsers.map(usr => (
                      <tr key={usr.id} className="hover:bg-slate-50/50 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-800">{usr.name}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{usr.email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            usr.role === UserRole.ADMIN ? "bg-rose-50 text-rose-700 border border-rose-100" : "bg-slate-100 text-slate-600"
                          }`}>
                            {usr.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-700 capitalize">
                          {usr.role === UserRole.ADMIN ? (
                            "Infinite Enterprise"
                          ) : (
                            <select
                              value={usr.plan}
                              onChange={(e) => handleChangePlan(usr.id, e.target.value as SubscriptionPlan)}
                              className="text-xs bg-slate-50 border border-slate-200 rounded px-1.5 py-1 font-semibold text-slate-850 focus:outline-amber-500"
                            >
                              <option value={SubscriptionPlan.GUEST}>Standard Guest</option>
                              <option value={SubscriptionPlan.FREE}>Registered Free</option>
                              <option value={SubscriptionPlan.PRO}>PRO Premium</option>
                            </select>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            usr.status === "active" ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100"
                          }`}>
                            {usr.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right flex items-center justify-end space-x-2">
                          {usr.role !== UserRole.ADMIN ? (
                            <>
                              <button
                                onClick={() => handleToggleBlockUser(usr.id, usr.status)}
                                className={`text-[11px] font-bold px-2.5 py-1 rounded transition cursor-pointer flex items-center space-x-1 ${
                                  usr.status === "active"
                                    ? "text-rose-600 border border-rose-100 hover:bg-rose-50"
                                    : "text-emerald-600 border border-emerald-100 hover:bg-emerald-50"
                                }`}
                              >
                                {usr.status === "active" ? <Ban className="h-3 w-3" /> : <CheckCircle className="h-3 w-3" />}
                                <span>{usr.status === "active" ? "Suspend" : "Activate"}</span>
                              </button>
                              <button
                                onClick={() => handleDeleteUser(usr.id)}
                                className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-slate-100 transition cursor-pointer"
                                title="Delete user"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Self (Unmodifiable)</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INVOICE RECORDS TAB */}
      {activeTab === "invoices" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-400 font-extrabold uppercase tracking-wider text-[9px]">
                    <th className="py-3 px-4">Doc Type & Number</th>
                    <th className="py-3 px-4">Client Recipient</th>
                    <th className="py-3 px-4">Date Logged</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Grand Total</th>
                    <th className="py-3 px-4 text-right">Administrative override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {allInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-450 font-medium italic">No generated invoices in database.</td>
                    </tr>
                  ) : (
                    allInvoices.map(inv => (
                      <tr key={inv.id} className="hover:bg-slate-50/50 transition">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-800">{inv.number}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">{inv.docType}</p>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-700">{inv.customer?.name || "Unspecified"}</td>
                        <td className="py-3.5 px-4 text-slate-500 font-semibold">{inv.date}</td>
                        <td className="py-3.5 px-4 text-center">
                          <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${
                            inv.status === "paid" 
                              ? "bg-emerald-50 text-emerald-700 border-emerald-100" 
                              : inv.status === "pending"
                              ? "bg-amber-50 text-amber-700 border-amber-100"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                          {inv.currencySymbol || "₹"}{(inv.grandTotal || 0).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleDeleteInvoice(inv.id)}
                            className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 font-bold px-2.5 py-1 rounded transition cursor-pointer flex items-center space-x-1 ml-auto text-[11px] border border-rose-100"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Purge record</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL SETTINGS TAB */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-850 flex items-center space-x-1.5 border-b border-slate-100 pb-2">
              <Settings className="h-4.5 w-4.5 text-amber-500" />
              <span>Platform Rules Configurations</span>
            </h3>

            <form onSubmit={handleSaveSystemSettings} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Administrative Support Email</label>
                <input
                  type="email"
                  value={supportEmailInput}
                  onChange={(e) => setSupportEmailInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-amber-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Guest Download Watermark Label</label>
                <input
                  type="text"
                  value={watermarkInput}
                  onChange={(e) => setWatermarkInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-amber-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-1">Default Invoice Counter Prefix</label>
                <input
                  type="text"
                  value={prefixInput}
                  onChange={(e) => setPrefixInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-amber-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 px-4 rounded-lg text-center transition cursor-pointer"
              >
                Save Platforms Configurations
              </button>
            </form>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-850 flex items-center space-x-1.5 border-b border-slate-100 pb-2">
              <Percent className="h-4.5 w-4.5 text-amber-500" />
              <span>Configure System Tax Slabs (GST)</span>
            </h3>

            <p className="text-slate-400 text-xs leading-relaxed font-medium">
              Tax percentages available across all invoice creation sheets for clients:
            </p>

            <div className="flex flex-wrap gap-2">
              {systemSettings.systemGstRates.map((rate) => (
                <span
                  key={rate}
                  className="bg-slate-50 border border-slate-200 text-slate-800 px-2.5 py-1 rounded-lg text-xs font-bold flex items-center space-x-2"
                >
                  <span>{rate}%</span>
                  <button
                    onClick={() => handleRemoveGstRate(rate)}
                    className="text-slate-400 hover:text-rose-600 transition font-bold text-xs"
                    title="Delete rate"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <div className="flex space-x-2 pt-2">
              <input
                type="number"
                placeholder="E.g. 15"
                value={newGstRate}
                onChange={(e) => setNewGstRate(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white focus:outline-amber-500 w-24"
              />
              <button
                onClick={handleAddGstRate}
                className="bg-slate-900 hover:bg-slate-850 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition cursor-pointer"
              >
                Add Tax Slab (%)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BACKUP & RESTORE TAB */}
      {activeTab === "backup" && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs max-w-xl space-y-5">
          <h3 className="text-sm font-bold text-slate-850 flex items-center space-x-1.5 border-b border-slate-100 pb-2">
            <Database className="h-4.5 w-4.5 text-amber-500" />
            <span>Firestore Database Maintenance</span>
          </h3>

          <p className="text-slate-400 text-xs leading-relaxed font-medium">
            Deploy platform backup matrices, restore corrupted accounts database records in a batch write, or dump data collections into a structural JSON schema.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <button
              onClick={handleDownloadBackup}
              disabled={loading}
              className="bg-slate-900 hover:bg-slate-850 text-white font-bold p-4 rounded-xl transition flex flex-col items-center justify-center space-y-2 border border-slate-800 disabled:opacity-50 cursor-pointer text-center"
            >
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
              ) : (
                <Download className="h-6 w-6 text-amber-400" />
              )}
              <span className="text-xs font-bold block">Dump DB Backup (JSON)</span>
              <span className="text-[10px] text-slate-400 font-medium leading-normal block">Extract all users, companies, invoices, and expense logs from Firestore.</span>
            </button>

            <label className="bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold p-4 rounded-xl border border-slate-200 border-dashed transition flex flex-col items-center justify-center space-y-2 text-center cursor-pointer">
              {loading ? (
                <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
              ) : (
                <Upload className="h-6 w-6 text-amber-500" />
              )}
              <span className="text-xs font-bold block">Upload JSON Restore</span>
              <span className="text-[10px] text-slate-400 font-medium leading-normal block">Restore snapshot directly into active collection indexes using batches.</span>
              <input
                type="file"
                accept=".json"
                onChange={handleUploadBackup}
                disabled={loading}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
