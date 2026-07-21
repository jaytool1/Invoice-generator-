/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  ADMIN = "admin",
  USER = "user",
  GUEST = "guest",
}

export enum SubscriptionPlan {
  GUEST = "guest",
  FREE = "free",
  PRO = "pro",
}

export enum InvoiceStatus {
  DRAFT = "draft",
  PAID = "paid",
  PENDING = "pending",
  CANCELLED = "cancelled",
  OVERDUE = "overdue",
}

export enum TaxType {
  GST = "GST",
  VAT = "VAT",
  SALES_TAX = "Sales Tax",
  NO_TAX = "No Tax",
  CUSTOM = "Custom Tax",
}

export enum DocType {
  INVOICE = "invoice",
  QUOTE = "quote",
  ESTIMATE = "estimate",
  CREDIT_NOTE = "credit_note",
}

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branch: string;
  holderName: string;
}

export interface BusinessProfile {
  name: string;
  logo: string; // Base64 or placeholder URL
  signature: string; // Base64 or placeholder URL
  address: string;
  gstin: string;
  phone: string;
  email: string;
  website: string;
  bankDetails: BankDetails;
  upiId: string;
  upiQrEnabled: boolean;
}

export interface Customer {
  id: string;
  name: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  state: string;
  country: string;
  createdAt?: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  hsnCode: string;
  unit: string;
  rate: number;
  gstPercentage: number;
  description: string;
  stock: number;
  barcode?: string;
  imageUrl?: string;
}

export interface InvoiceItem {
  id: string;
  productId?: string;
  name: string;
  sku?: string;
  hsnCode?: string;
  quantity: number;
  rate: number;
  discountPercentage: number;
  gstPercentage: number;
  cgst: number;
  sgst: number;
  igst: number;
  subtotal: number;
  total: number;
}

export interface Invoice {
  id: string;
  number: string;
  date: string;
  dueDate: string;
  status: InvoiceStatus;
  customer: Customer;
  items: InvoiceItem[];
  taxType: TaxType;
  currency: string;
  currencySymbol: string;
  paymentMethod: string;
  notes: string;
  terms: string;
  businessProfile: BusinessProfile;
  watermark: boolean;
  docType: DocType;
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  grandTotal: number;
  upiQrUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  date: string;
  title: string;
  category: string;
  amount: number;
  paymentMode: string;
  remarks: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: "active" | "blocked";
  plan: SubscriptionPlan;
  createdAt: string;
  companyName?: string;
}

export interface SystemSettings {
  defaultCurrency: string;
  defaultTaxType: TaxType;
  invoicePrefix: string;
  allowGuestDownloads: boolean;
  watermarkText: string;
  systemGstRates: number[];
  supportEmail: string;
}
