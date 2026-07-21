/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Customer, 
  Product, 
  Invoice, 
  Expense, 
  UserProfile, 
  BusinessProfile, 
  InvoiceStatus, 
  TaxType, 
  DocType, 
  UserRole, 
  SubscriptionPlan,
  SystemSettings
} from "../types";

// Default System Settings
const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  defaultCurrency: "INR",
  defaultTaxType: TaxType.GST,
  invoicePrefix: "INV-2026-",
  allowGuestDownloads: true,
  watermarkText: "SMART INVOICE GUEST",
  systemGstRates: [0, 5, 12, 18, 28],
  supportEmail: "support@smartinvoice.com"
};

// Default Business Profile
const DEFAULT_BUSINESS_PROFILE: BusinessProfile = {
  name: "Apex Tech Solutions Private Limited",
  logo: "", // Empty to demonstrate upload, fallback visual logo in UI
  signature: "", // Empty signature upload
  address: "Block C, Sector 62, Noida, Uttar Pradesh, 201301",
  gstin: "09AAACA4321A1Z9",
  phone: "+91 98765 43210",
  email: "billing@apexsolutions.com",
  website: "www.apexsolutions.com",
  bankDetails: {
    bankName: "State Bank of India",
    accountNumber: "38472910384",
    ifscCode: "SBIN0001234",
    branch: "Noida Main Branch",
    holderName: "Apex Tech Solutions Pvt Ltd"
  },
  upiId: "apextech@sbi",
  upiQrEnabled: true,
};

// Sample Pre-populated Customers (Emptied for production empty state)
const DEFAULT_CUSTOMERS: Customer[] = [];

// Sample Pre-populated Products (Emptied for production empty state)
const DEFAULT_PRODUCTS: Product[] = [];

// Sample Pre-populated Expenses (Emptied for production empty state)
const DEFAULT_EXPENSES: Expense[] = [];

// Default Users (Emptied for production empty state)
const DEFAULT_USER_PROFILES: UserProfile[] = [];

// Create calculated invoice item totals helper
export function calculateInvoiceItemTotals(
  rate: number, 
  quantity: number, 
  discountPercentage: number, 
  gstPercentage: number,
  isInterstate: boolean = false
) {
  const rawSubtotal = rate * quantity;
  const discountAmount = rawSubtotal * (discountPercentage / 100);
  const subtotal = rawSubtotal - discountAmount;
  
  const taxAmount = subtotal * (gstPercentage / 100);
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (gstPercentage > 0) {
    if (isInterstate) {
      igst = taxAmount;
    } else {
      cgst = taxAmount / 2;
      sgst = taxAmount / 2;
    }
  }

  const total = subtotal + taxAmount;

  return {
    subtotal,
    cgst,
    sgst,
    igst,
    total
  };
}

// Sample Pre-populated Invoices (Emptied for production empty state)
const DEFAULT_INVOICES: Invoice[] = [];

// LocalStorage Keys
const KEYS = {
  CUSTOMERS: "smart_invoice_customers",
  PRODUCTS: "smart_invoice_products",
  INVOICES: "smart_invoice_invoices",
  EXPENSES: "smart_invoice_expenses",
  USER_PROFILES: "smart_invoice_profiles",
  SETTINGS: "smart_invoice_settings",
  BUSINESS: "smart_invoice_business_profile",
  CURRENT_USER: "smart_invoice_active_user",
};

export class MockStore {
  // Load settings
  static getSettings(): SystemSettings {
    const val = localStorage.getItem(KEYS.SETTINGS);
    if (!val) {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_SYSTEM_SETTINGS));
      return DEFAULT_SYSTEM_SETTINGS;
    }
    return JSON.parse(val);
  }

  // Save settings
  static saveSettings(settings: SystemSettings) {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  }

  // Load business profile
  static getBusinessProfile(): BusinessProfile {
    const val = localStorage.getItem(KEYS.BUSINESS);
    if (!val) {
      localStorage.setItem(KEYS.BUSINESS, JSON.stringify(DEFAULT_BUSINESS_PROFILE));
      return DEFAULT_BUSINESS_PROFILE;
    }
    return JSON.parse(val);
  }

  // Save business profile
  static saveBusinessProfile(profile: BusinessProfile) {
    localStorage.setItem(KEYS.BUSINESS, JSON.stringify(profile));
  }

  // Load Customers
  static getCustomers(): Customer[] {
    const val = localStorage.getItem(KEYS.CUSTOMERS);
    if (!val) {
      localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(DEFAULT_CUSTOMERS));
      return DEFAULT_CUSTOMERS;
    }
    return JSON.parse(val);
  }

  // Save Customer (singular)
  static saveCustomer(cust: Customer) {
    const customers = this.getCustomers();
    const idx = customers.findIndex(c => c.id === cust.id);
    if (idx > -1) {
      customers[idx] = cust;
    } else {
      customers.push(cust);
    }
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(customers));
  }

  // Save Customers (bulk array)
  static saveCustomers(list: Customer[]) {
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(list));
  }

  // Delete Customer
  static deleteCustomer(id: string) {
    const customers = this.getCustomers().filter(c => c.id !== id);
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(customers));
  }

  // Load Products
  static getProducts(): Product[] {
    const val = localStorage.getItem(KEYS.PRODUCTS);
    if (!val) {
      localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(DEFAULT_PRODUCTS));
      return DEFAULT_PRODUCTS;
    }
    return JSON.parse(val);
  }

  // Save Product (singular)
  static saveProduct(prod: Product) {
    const products = this.getProducts();
    const idx = products.findIndex(p => p.id === prod.id);
    if (idx > -1) {
      products[idx] = prod;
    } else {
      products.push(prod);
    }
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  }

  // Save Products (bulk array)
  static saveProducts(list: Product[]) {
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(list));
  }

  // Delete Product
  static deleteProduct(id: string) {
    const products = this.getProducts().filter(p => p.id !== id);
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  }

  // Load Expenses
  static getExpenses(): Expense[] {
    const val = localStorage.getItem(KEYS.EXPENSES);
    if (!val) {
      localStorage.setItem(KEYS.EXPENSES, JSON.stringify(DEFAULT_EXPENSES));
      return DEFAULT_EXPENSES;
    }
    return JSON.parse(val);
  }

  // Save Expense (singular)
  static saveExpense(exp: Expense) {
    const expenses = this.getExpenses();
    const idx = expenses.findIndex(e => e.id === exp.id);
    if (idx > -1) {
      expenses[idx] = exp;
    } else {
      expenses.push(exp);
    }
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(expenses));
  }

  // Save Expenses (bulk array)
  static saveExpenses(list: Expense[]) {
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(list));
  }

  // Delete Expense
  static deleteExpense(id: string) {
    const expenses = this.getExpenses().filter(e => e.id !== id);
    localStorage.setItem(KEYS.EXPENSES, JSON.stringify(expenses));
  }

  // Load User Profiles (For Admin user list)
  static getUserProfiles(): UserProfile[] {
    const val = localStorage.getItem(KEYS.USER_PROFILES);
    if (!val) {
      localStorage.setItem(KEYS.USER_PROFILES, JSON.stringify(DEFAULT_USER_PROFILES));
      return DEFAULT_USER_PROFILES;
    }
    return JSON.parse(val);
  }

  // Alias for getUserProfiles to match App
  static getUsers(): UserProfile[] {
    return this.getUserProfiles();
  }

  // Save User Profile (singular)
  static saveUserProfile(profile: UserProfile) {
    const profiles = this.getUserProfiles();
    const idx = profiles.findIndex(u => u.id === profile.id);
    if (idx > -1) {
      profiles[idx] = profile;
    } else {
      profiles.push(profile);
    }
    localStorage.setItem(KEYS.USER_PROFILES, JSON.stringify(profiles));
  }

  // Save Users (bulk array)
  static saveUsers(list: UserProfile[]) {
    localStorage.setItem(KEYS.USER_PROFILES, JSON.stringify(list));
  }

  // Delete User Profile
  static deleteUserProfile(id: string) {
    const profiles = this.getUserProfiles().filter(u => u.id !== id);
    localStorage.setItem(KEYS.USER_PROFILES, JSON.stringify(profiles));
  }

  // Load Invoices
  static getInvoices(): Invoice[] {
    const val = localStorage.getItem(KEYS.INVOICES);
    if (!val) {
      localStorage.setItem(KEYS.INVOICES, JSON.stringify(DEFAULT_INVOICES));
      return DEFAULT_INVOICES;
    }
    return JSON.parse(val);
  }

  // Save Invoice (singular)
  static saveInvoice(inv: Invoice) {
    const invoices = this.getInvoices();
    const idx = invoices.findIndex(i => i.id === inv.id);
    if (idx > -1) {
      invoices[idx] = inv;
    } else {
      invoices.push(inv);
    }
    localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices));
  }

  // Save Invoices (bulk array)
  static saveInvoices(list: Invoice[]) {
    localStorage.setItem(KEYS.INVOICES, JSON.stringify(list));
  }

  // Delete Invoice
  static deleteInvoice(id: string) {
    const invoices = this.getInvoices().filter(i => i.id !== id);
    localStorage.setItem(KEYS.INVOICES, JSON.stringify(invoices));
  }

  // Auth User Session State
  static getActiveUser(): UserProfile | null {
    const val = localStorage.getItem(KEYS.CURRENT_USER);
    if (!val) return null;
    return JSON.parse(val);
  }

  static setActiveUser(user: UserProfile | null) {
    if (!user) {
      localStorage.removeItem(KEYS.CURRENT_USER);
    } else {
      localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    }
  }

  // Helper to re-generate raw UPI QR links on totals modification
  static generateUpiQrUrl(upiId: string, amount: number, payeeName: string): string {
    const encodedPayee = encodeURIComponent(payeeName);
    const data = `upi://pay?pa=${upiId}&pn=${encodedPayee}&am=${amount.toFixed(2)}&cu=INR`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(data)}`;
  }
}
