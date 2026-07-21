/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  ShoppingBag, 
  TrendingDown, 
  BarChart3, 
  Settings, 
  LogOut, 
  User, 
  Cpu, 
  FileCheck,
  ShieldCheck,
  HelpCircle,
  Menu,
  X
} from "lucide-react";
import { UserRole, UserProfile, SubscriptionPlan } from "../types";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: UserProfile | null;
  onLogout: () => void;
}

export default function Sidebar({ activeTab, setActiveTab, currentUser, onLogout }: SidebarProps) {
  const [isOpen, setIsOpen] = React.useState(true);

  if (!currentUser) return null;

  const role = currentUser.role;

  // Define navigation items based on User Role
  const navItems = role === UserRole.ADMIN 
    ? [
        { id: "admin_dashboard", label: "Admin Analytics", icon: ShieldCheck },
        { id: "admin_users", label: "Manage Users", icon: Users },
        { id: "admin_invoices", label: "All Invoices", icon: FileText },
        { id: "admin_settings", label: "System Config", icon: Settings },
      ]
    : [
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { id: "create", label: "Invoice Creator", icon: FileCheck },
        { id: "smart_scan", label: "AI Smart Scan", icon: Cpu },
        { id: "customers", label: "Customers", icon: Users },
        { id: "products", label: "Product Catalog", icon: ShoppingBag },
        { id: "expenses", label: "Expense Logs", icon: TrendingDown },
        { id: "reports", label: "Tax & Reports", icon: BarChart3 },
        { id: "settings", label: "Business Profile", icon: Settings },
      ];

  return (
    <>
      {/* Mobile Toggle Bar */}
      <div className="lg:hidden bg-slate-900 text-white flex items-center justify-between p-4 shadow-md sticky top-0 z-50">
        <div className="flex items-center space-x-2">
          <div className="bg-emerald-500 text-slate-900 p-1.5 rounded-lg font-bold text-lg tracking-tight">
            ⚡
          </div>
          <span className="font-semibold tracking-tight">Smart Invoice</span>
          <span className="bg-emerald-500/20 text-emerald-400 text-xs px-2 py-0.5 rounded-full font-medium border border-emerald-500/30">
            {role.toUpperCase()}
          </span>
        </div>
        <button 
          onClick={() => setIsOpen(!isOpen)} 
          className="p-1 hover:bg-slate-800 rounded-lg transition"
          aria-label="Toggle menu"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Sidebar Container */}
      <motion.aside 
        initial={{ x: -250 }}
        animate={{ x: isOpen ? 0 : -280 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 shadow-2xl lg:translate-x-0 lg:static lg:h-screen ${
          isOpen ? "block" : "hidden lg:flex"
        }`}
      >
        {/* Header Branding */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-emerald-500 text-slate-900 w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-emerald-500/20">
              ⚡
            </div>
            <div>
              <h1 className="font-bold text-white text-lg leading-tight tracking-tight">Smart Invoice</h1>
              <p className="text-xs text-slate-400 font-medium tracking-wide">Enterprise Billing Engine</p>
            </div>
          </div>
        </div>

        {/* User Info Capsule */}
        <div className="px-6 py-4 border-b border-slate-800/60 bg-slate-950/40">
          <div className="flex items-center space-x-3">
            <div className="bg-slate-800 p-2 rounded-lg border border-slate-700">
              <User className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">{currentUser.name}</p>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 tracking-wider">
                  {role}
                </span>
                {role === UserRole.USER && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wider uppercase ${
                    currentUser.plan === SubscriptionPlan.PRO 
                      ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30" 
                      : "bg-slate-700/50 text-slate-400"
                  }`}>
                    {currentUser.plan}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  // Auto-close sidebar on mobile after choosing
                  if (window.innerWidth < 1024) {
                    setIsOpen(false);
                  }
                }}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition duration-150 ${
                  isActive 
                    ? "bg-emerald-500 text-slate-950 font-semibold shadow-lg shadow-emerald-500/10" 
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-slate-950" : "text-slate-400"}`} />
                <span>{item.label}</span>
                {isActive && (
                  <motion.div 
                    layoutId="activeIndicator"
                    className="ml-auto w-1.5 h-5 bg-slate-950 rounded-full"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Support & Logout */}
        <div className="p-4 border-t border-slate-800 space-y-2 mt-auto">
          <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-800/80 text-center">
            <div className="flex items-center justify-center space-x-1.5 text-xs text-slate-400 mb-1">
              <HelpCircle className="h-3.5 w-3.5 text-slate-500" />
              <span>Need Assistance?</span>
            </div>
            <a 
              href="mailto:support@smartinvoice.com" 
              className="text-xs text-emerald-400 hover:underline font-medium block"
            >
              support@smartinvoice.com
            </a>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition duration-150"
          >
            <LogOut className="h-5 w-5 shrink-0 text-rose-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </motion.aside>

      {/* Backdrop for Mobile */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)} 
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-xs z-30"
        />
      )}
    </>
  );
}
