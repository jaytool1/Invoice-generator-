/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  db, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  getDocs, 
  addDoc,
  writeBatch
} from "./firebase";
import { 
  UserProfile, 
  BusinessProfile, 
  Customer, 
  Product, 
  Invoice, 
  Expense, 
  SystemSettings, 
  UserRole,
  SubscriptionPlan
} from "../types";

// ==========================================
// 1. User Profiles Collection
// ==========================================

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const docRef = doc(db, "users", uid);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return snap.data() as UserProfile;
  }
  return null;
}

export async function createUserProfile(profile: UserProfile): Promise<void> {
  await setDoc(doc(db, "users", profile.id), {
    ...profile,
    createdAt: profile.createdAt || new Date().toISOString()
  });
}

export async function updateUserProfile(uid: string, updates: Partial<UserProfile>): Promise<void> {
  const docRef = doc(db, "users", uid);
  await updateDoc(docRef, updates);
}

export async function deleteUserProfile(uid: string): Promise<void> {
  await deleteDoc(doc(db, "users", uid));
}

export function subscribeToUsers(callback: (users: UserProfile[]) => void) {
  const q = query(collection(db, "users"), orderBy("createdAt", "desc"));
  return onSnapshot(q, (snapshot) => {
    const list: UserProfile[] = [];
    snapshot.forEach((d) => {
      list.push(d.data() as UserProfile);
    });
    callback(list);
  });
}

// ==========================================
// 2. Business Profile / Companies
// ==========================================

export async function getCompanyProfile(userId: string): Promise<BusinessProfile | null> {
  const docRef = doc(db, "companies", userId);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return snap.data() as BusinessProfile;
  }
  return null;
}

export async function saveCompanyProfile(userId: string, profile: BusinessProfile): Promise<void> {
  await setDoc(doc(db, "companies", userId), {
    ...profile,
    userId // tie to user
  });
}

export function subscribeToCompanyProfile(userId: string, callback: (profile: BusinessProfile | null) => void) {
  return onSnapshot(doc(db, "companies", userId), (snap) => {
    if (snap.exists()) {
      callback(snap.data() as BusinessProfile);
    } else {
      callback(null);
    }
  });
}

// ==========================================
// 3. Customers Collection
// ==========================================

export async function addCustomer(userId: string, customer: Customer): Promise<void> {
  await setDoc(doc(db, "customers", customer.id), {
    ...customer,
    userId,
    createdAt: customer.createdAt || new Date().toISOString().split("T")[0]
  });
}

export async function deleteCustomer(customerId: string): Promise<void> {
  await deleteDoc(doc(db, "customers", customerId));
}

export function subscribeToCustomers(userId: string, role: UserRole, callback: (customers: Customer[]) => void) {
  const colRef = collection(db, "customers");
  const q = role === UserRole.ADMIN 
    ? query(colRef, orderBy("name", "asc"))
    : query(colRef, where("userId", "==", userId));

  return onSnapshot(q, (snapshot) => {
    const list: Customer[] = [];
    snapshot.forEach((d) => {
      const data = d.data();
      list.push({
        id: d.id,
        name: data.name || "",
        gstin: data.gstin || "",
        phone: data.phone || "",
        email: data.email || "",
        address: data.address || "",
        state: data.state || "",
        country: data.country || "India",
        createdAt: data.createdAt
      });
    });
    callback(list);
  });
}

// ==========================================
// 4. Products Collection
// ==========================================

export async function addProduct(userId: string, product: Product): Promise<void> {
  await setDoc(doc(db, "products", product.id), {
    ...product,
    userId
  });
}

export async function deleteProduct(productId: string): Promise<void> {
  await deleteDoc(doc(db, "products", productId));
}

export function subscribeToProducts(userId: string, role: UserRole, callback: (products: Product[]) => void) {
  const colRef = collection(db, "products");
  const q = role === UserRole.ADMIN
    ? query(colRef, orderBy("name", "asc"))
    : query(colRef, where("userId", "==", userId));

  return onSnapshot(q, (snapshot) => {
    const list: Product[] = [];
    snapshot.forEach((d) => {
      list.push(d.data() as Product);
    });
    callback(list);
  });
}

// ==========================================
// 5. Invoices Collection
// ==========================================

export async function saveInvoice(userId: string, invoice: Invoice): Promise<void> {
  await setDoc(doc(db, "invoices", invoice.id), {
    ...invoice,
    userId,
    updatedAt: new Date().toISOString().split("T")[0]
  });
}

export async function deleteInvoice(invoiceId: string): Promise<void> {
  await deleteDoc(doc(db, "invoices", invoiceId));
}

export function subscribeToInvoices(userId: string, role: UserRole, callback: (invoices: Invoice[]) => void) {
  const colRef = collection(db, "invoices");
  const q = role === UserRole.ADMIN
    ? query(colRef, orderBy("createdAt", "desc"))
    : query(colRef, where("userId", "==", userId));

  return onSnapshot(q, (snapshot) => {
    const list: Invoice[] = [];
    snapshot.forEach((d) => {
      list.push(d.data() as Invoice);
    });
    callback(list);
  });
}

// ==========================================
// 6. Expenses Collection
// ==========================================

export async function saveExpense(userId: string, expense: Expense): Promise<void> {
  await setDoc(doc(db, "expenses", expense.id), {
    ...expense,
    userId
  });
}

export async function deleteExpense(expenseId: string): Promise<void> {
  await deleteDoc(doc(db, "expenses", expenseId));
}

export function subscribeToExpenses(userId: string, role: UserRole, callback: (expenses: Expense[]) => void) {
  const colRef = collection(db, "expenses");
  const q = role === UserRole.ADMIN
    ? query(colRef, orderBy("date", "desc"))
    : query(colRef, where("userId", "==", userId));

  return onSnapshot(q, (snapshot) => {
    const list: Expense[] = [];
    snapshot.forEach((d) => {
      list.push(d.data() as Expense);
    });
    callback(list);
  });
}

// ==========================================
// 7. Global Settings (Admins configure)
// ==========================================

export async function getGlobalSettings(): Promise<SystemSettings | null> {
  const snap = await getDoc(doc(db, "settings", "global"));
  if (snap.exists()) {
    return snap.data() as SystemSettings;
  }
  return null;
}

export async function updateGlobalSettings(settings: SystemSettings): Promise<void> {
  await setDoc(doc(db, "settings", "global"), settings);
}

export function subscribeToGlobalSettings(callback: (settings: SystemSettings) => void) {
  return onSnapshot(doc(db, "settings", "global"), (snap) => {
    if (snap.exists()) {
      callback(snap.data() as SystemSettings);
    }
  });
}

// ==========================================
// 8. Database Backup & Restore Utility
// ==========================================

export async function backupDatabase(): Promise<string> {
  // Collect all data from all collections
  const backup: any = {
    users: [],
    companies: [],
    customers: [],
    products: [],
    invoices: [],
    expenses: [],
    settings: []
  };

  const collectionsList = ["users", "companies", "customers", "products", "invoices", "expenses"];
  for (const colName of collectionsList) {
    const snap = await getDocs(collection(db, colName));
    snap.forEach((doc) => {
      backup[colName].push({ id: doc.id, ...doc.data() });
    });
  }

  // Settings
  const settingsSnap = await getDoc(doc(db, "settings", "global"));
  if (settingsSnap.exists()) {
    backup.settings.push({ id: "global", ...settingsSnap.data() });
  }

  return JSON.stringify(backup, null, 2);
}

export async function restoreDatabase(jsonString: string): Promise<void> {
  const backup = JSON.parse(jsonString);
  const batch = writeBatch(db);

  // Restore collections
  const collectionsList = ["users", "companies", "customers", "products", "invoices", "expenses"];
  for (const colName of collectionsList) {
    if (Array.isArray(backup[colName])) {
      for (const item of backup[colName]) {
        const { id, ...data } = item;
        batch.set(doc(db, colName, id), data);
      }
    }
  }

  // Restore Settings
  if (Array.isArray(backup.settings) && backup.settings.length > 0) {
    const { id, ...data } = backup.settings[0];
    batch.set(doc(db, "settings", "global"), data);
  }

  await batch.commit();
}
