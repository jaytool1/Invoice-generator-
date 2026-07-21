/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from "react";
import { Invoice, InvoiceStatus, TaxType, DocType } from "../types";
import { Download, Printer, Share2, Mail, CheckCircle2, Copy, Send, Check, Cpu } from "lucide-react";
import { motion } from "motion/react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

interface InvoiceLivePreviewProps {
  invoice: Invoice;
  onStatusChange?: (status: InvoiceStatus) => void;
  showActions?: boolean;
}

export default function InvoiceLivePreview({ invoice, onStatusChange, showActions = true }: InvoiceLivePreviewProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [draftEmail, setDraftEmail] = useState<{ subject: string; content: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  // Styles based on templates
  // Available templates: "Professional" | "Minimal" | "Corporate" | "Modern" | "Dark" | "Colorful"
  const [selectedTemplate, setSelectedTemplate] = useState<string>("Professional");

  // Calculate CGST / SGST / IGST totals
  const totalCGST = invoice.items.reduce((sum, item) => sum + item.cgst, 0);
  const totalSGST = invoice.items.reduce((sum, item) => sum + item.sgst, 0);
  const totalIGST = invoice.items.reduce((sum, item) => sum + item.igst, 0);

  // Generate Email Draft with AI (Express server route)
  const handleDraftEmail = async () => {
    setSharing(true);
    try {
      const response = await fetch("/api/ai/draft-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice,
          customer: invoice.customer,
          business: invoice.businessProfile,
          type: invoice.status === InvoiceStatus.OVERDUE ? "reminder" : "share"
        })
      });
      const data = await response.json();
      setDraftEmail({
        subject: data.subject || `Invoice Notification ${invoice.number}`,
        content: data.content || ""
      });
      setShowEmailModal(true);
    } catch (e) {
      console.error("Failed to draft email:", e);
    } finally {
      setSharing(false);
    }
  };

  // Send Email simulation
  const handleSendEmail = () => {
    setSendingEmail(true);
    setTimeout(() => {
      setSendingEmail(false);
      setSentSuccess(true);
      setTimeout(() => {
        setSentSuccess(false);
        setShowEmailModal(false);
      }, 1500);
    }, 1200);
  };

  // Download high-quality A4 PDF using html2canvas & jsPDF
  const handleDownloadPDF = async () => {
    if (!previewRef.current) return;
    setDownloading(true);

    try {
      // Temporarily hide action overlay and optimize render scale
      const element = previewRef.current;
      
      const canvas = await html2canvas(element, {
        scale: 2, // 2x scale for print resolution sharpness
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: selectedTemplate === "Dark" ? "#0f172a" : "#ffffff"
      });

      const imgData = canvas.toDataURL("image/png");
      
      // Standard A4 dimensions in mm: 210 x 297
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const pdfWidth = 210;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${invoice.docType.toUpperCase()}_${invoice.number}.pdf`);
    } catch (error) {
      console.error("Error creating PDF: ", error);
    } finally {
      setDownloading(false);
    }
  };

  // Print Invoice using standard window.print
  const handlePrint = () => {
    window.print();
  };

  // Copy Link
  const handleCopyLink = () => {
    const mockLink = `https://smartinvoice.com/view/${invoice.id}`;
    navigator.clipboard.writeText(mockLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Template Styling Configurations
  const getTemplateStyles = () => {
    switch (selectedTemplate) {
      case "Minimal":
        return {
          container: "bg-white text-slate-900 border border-slate-200 font-sans p-8 md:p-12",
          headerColor: "text-slate-900",
          accentBg: "bg-slate-100",
          accentText: "text-slate-800",
          tableHeader: "bg-slate-50 border-b border-slate-200 text-slate-800",
          rowBorder: "border-b border-slate-100",
          badgeColor: "bg-slate-200 text-slate-800"
        };
      case "Corporate":
        return {
          container: "bg-white text-slate-900 border-t-8 border-t-blue-900 border-x border-b border-slate-200 font-sans p-8 md:p-12",
          headerColor: "text-blue-900",
          accentBg: "bg-blue-50/60",
          accentText: "text-blue-950",
          tableHeader: "bg-blue-900 text-white",
          rowBorder: "border-b border-blue-50",
          badgeColor: "bg-blue-100 text-blue-900"
        };
      case "Modern":
        return {
          container: "bg-white text-slate-900 border border-slate-200 rounded-2xl font-sans p-8 md:p-12 shadow-sm",
          headerColor: "text-indigo-950",
          accentBg: "bg-gradient-to-r from-indigo-50 to-emerald-50/50",
          accentText: "text-indigo-950",
          tableHeader: "bg-slate-900 text-white rounded-lg",
          rowBorder: "border-b border-slate-100",
          badgeColor: "bg-indigo-100 text-indigo-900"
        };
      case "Dark":
        return {
          container: "bg-slate-900 text-slate-100 border border-slate-800 font-sans p-8 md:p-12",
          headerColor: "text-emerald-400",
          accentBg: "bg-slate-950/70 border border-slate-800",
          accentText: "text-slate-200",
          tableHeader: "bg-slate-950 text-emerald-400 border border-slate-800",
          rowBorder: "border-b border-slate-800",
          badgeColor: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
        };
      case "Colorful":
        return {
          container: "bg-white text-slate-900 border-t-8 border-t-amber-500 border-x border-b border-slate-200 font-sans p-8 md:p-12",
          headerColor: "text-amber-600",
          accentBg: "bg-rose-50/40",
          accentText: "text-rose-950",
          tableHeader: "bg-amber-500 text-white",
          rowBorder: "border-b border-rose-50",
          badgeColor: "bg-amber-100 text-amber-900"
        };
      case "Professional":
      default:
        return {
          container: "bg-white text-slate-900 border-t-8 border-t-emerald-600 border-x border-b border-slate-200 font-sans p-8 md:p-12",
          headerColor: "text-slate-900",
          accentBg: "bg-emerald-50/40",
          accentText: "text-emerald-950",
          tableHeader: "bg-slate-100 text-slate-800 border-b border-slate-200",
          rowBorder: "border-b border-slate-100",
          badgeColor: "bg-emerald-100 text-emerald-800"
        };
    }
  };

  const styles = getTemplateStyles();

  // Status Badge Styling Helper
  const getStatusColor = (status: InvoiceStatus) => {
    switch (status) {
      case InvoiceStatus.PAID:
        return "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20";
      case InvoiceStatus.PENDING:
        return "bg-amber-500/10 text-amber-600 border border-amber-500/20";
      case InvoiceStatus.OVERDUE:
        return "bg-rose-500/10 text-rose-600 border border-rose-500/20";
      case InvoiceStatus.CANCELLED:
        return "bg-slate-500/10 text-slate-600 border border-slate-500/20";
      case InvoiceStatus.DRAFT:
      default:
        return "bg-indigo-500/10 text-indigo-600 border border-indigo-500/20";
    }
  };

  return (
    <div id="live-invoice-preview-root" className="space-y-6">
      {/* Action Bar (Download, print, share, template switcher) */}
      {showActions && (
        <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Template:</span>
            <div className="flex flex-wrap gap-1">
              {["Professional", "Minimal", "Corporate", "Modern", "Dark", "Colorful"].map((tmpl) => (
                <button
                  key={tmpl}
                  onClick={() => setSelectedTemplate(tmpl)}
                  className={`text-xs px-2.5 py-1 rounded-full border transition ${
                    selectedTemplate === tmpl
                      ? "bg-slate-900 border-slate-900 text-white font-medium"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tmpl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onStatusChange && (
              <select
                value={invoice.status}
                onChange={(e) => onStatusChange(e.target.value as InvoiceStatus)}
                className="text-xs border border-slate-200 bg-white px-2.5 py-1.5 rounded-lg text-slate-700 font-medium focus:ring-1 focus:ring-emerald-500"
              >
                <option value={InvoiceStatus.DRAFT}>Draft</option>
                <option value={InvoiceStatus.PENDING}>Pending</option>
                <option value={InvoiceStatus.PAID}>Paid</option>
                <option value={InvoiceStatus.OVERDUE}>Overdue</option>
                <option value={InvoiceStatus.CANCELLED}>Cancelled</option>
              </select>
            )}

            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="flex items-center space-x-1 text-xs bg-emerald-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-emerald-700 transition disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{downloading ? "Rendering..." : "PDF"}</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center space-x-1 text-xs border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-50 transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>

            <button
              onClick={handleDraftEmail}
              disabled={sharing}
              className="flex items-center space-x-1 text-xs border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-50 transition"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{sharing ? "Drafting..." : "AI Email"}</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="flex items-center space-x-1 text-xs border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-medium hover:bg-slate-50 transition"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{copiedLink ? "Copied!" : "Share Link"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Invoice Document Block (A4 Sheet Container) */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-xl bg-slate-50/50 p-4">
        <div 
          ref={previewRef} 
          id="invoice-capture-area" 
          className={`mx-auto w-[210mm] min-h-[297mm] shadow-lg relative ${styles.container}`}
          style={{ boxSizing: "border-box" }}
        >
          {/* Watermark Overlay for Guest Users */}
          {invoice.watermark && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
              <div className="text-[60px] font-bold text-rose-500/5 uppercase rotate-[30deg] border-4 border-rose-500/5 px-12 py-4 tracking-widest text-center whitespace-nowrap">
                SMART INVOICE GUEST
              </div>
            </div>
          )}

          <div className="relative z-10 flex flex-col justify-between h-full space-y-8">
            {/* 1. Header (Logo & Doc Metadata) */}
            <div className="flex justify-between items-start">
              <div className="space-y-3">
                {invoice.businessProfile.logo ? (
                  <img 
                    src={invoice.businessProfile.logo} 
                    alt="Company Logo" 
                    className="max-h-16 max-w-[180px] object-contain rounded" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex items-center space-x-2">
                    <div className="bg-slate-900 text-white w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xl">
                      ⚡
                    </div>
                    <span className="font-bold text-slate-900 text-lg tracking-tight">
                      {invoice.businessProfile.name ? invoice.businessProfile.name.split(" ")[0] : "Apex"}
                    </span>
                  </div>
                )}
                
                {/* Business Address details */}
                <div className="text-xs text-slate-500 space-y-0.5 max-w-[280px]">
                  <p className="font-semibold text-slate-800">{invoice.businessProfile.name}</p>
                  <p className="whitespace-pre-line">{invoice.businessProfile.address}</p>
                  <p>Email: {invoice.businessProfile.email}</p>
                  <p>Phone: {invoice.businessProfile.phone}</p>
                  {invoice.businessProfile.gstin && (
                    <p className="font-medium text-slate-700">GSTIN: {invoice.businessProfile.gstin}</p>
                  )}
                </div>
              </div>

              {/* Invoice Meta details */}
              <div className="text-right space-y-1.5">
                <span className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full ${getStatusColor(invoice.status)}`}>
                  {invoice.status}
                </span>
                
                <h2 className={`text-3xl font-extrabold uppercase tracking-tight ${styles.headerColor}`}>
                  {invoice.docType === DocType.QUOTE ? "Quote" : 
                   invoice.docType === DocType.ESTIMATE ? "Estimate" : 
                   invoice.docType === DocType.CREDIT_NOTE ? "Credit Note" : "Invoice"}
                </h2>
                
                <p className="text-sm font-semibold text-slate-800">
                  #{invoice.number}
                </p>

                <div className="text-xs text-slate-500 space-y-1 mt-3">
                  <p>Issue Date: <strong className="text-slate-800">{invoice.date}</strong></p>
                  <p>Due Date: <strong className="text-slate-800">{invoice.dueDate}</strong></p>
                  {invoice.currency && (
                    <p>Currency: <strong className="text-slate-800">{invoice.currency} ({invoice.currencySymbol})</strong></p>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Bill To & Shipped To */}
            <div className={`grid grid-cols-2 gap-8 p-4 rounded-xl ${styles.accentBg} ${styles.accentText}`}>
              <div className="space-y-1">
                <h3 className="text-xs uppercase font-bold tracking-wider opacity-60">Bill To:</h3>
                <p className="text-sm font-bold">{invoice.customer.name}</p>
                <p className="text-xs whitespace-pre-line leading-relaxed opacity-90">{invoice.customer.address}</p>
                <div className="text-xs opacity-90 pt-1 space-y-0.5">
                  {invoice.customer.email && <p>Email: {invoice.customer.email}</p>}
                  {invoice.customer.phone && <p>Phone: {invoice.customer.phone}</p>}
                  {invoice.customer.gstin && (
                    <p className="font-semibold mt-0.5">GSTIN: {invoice.customer.gstin}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1 text-right">
                <h3 className="text-xs uppercase font-bold tracking-wider opacity-60">Supplier Details:</h3>
                <p className="text-sm font-bold">{invoice.businessProfile.name}</p>
                <p className="text-xs opacity-90">State: {invoice.businessProfile.address.split(",").slice(-2)[0]?.trim() || "N/A"}</p>
                <p className="text-xs opacity-90">Place of Supply: {invoice.customer.state || "N/A"}</p>
                {invoice.businessProfile.website && (
                  <p className="text-xs opacity-90 font-medium hover:underline">{invoice.businessProfile.website}</p>
                )}
              </div>
            </div>

            {/* 3. Items Table */}
            <div className="flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`text-xs font-semibold uppercase tracking-wider ${styles.tableHeader}`}>
                    <th className="py-2.5 px-3 rounded-l">#</th>
                    <th className="py-2.5 px-3">Item Name / HSN</th>
                    <th className="py-2.5 px-3 text-right">Qty</th>
                    <th className="py-2.5 px-3 text-right">Rate ({invoice.currencySymbol})</th>
                    <th className="py-2.5 px-3 text-right">Disc %</th>
                    {invoice.taxType === TaxType.GST && (
                      <>
                        <th className="py-2.5 px-3 text-right">GST %</th>
                        <th className="py-2.5 px-3 text-right">CGST/SGST</th>
                      </>
                    )}
                    <th className="py-2.5 px-3 text-right rounded-r">Total ({invoice.currencySymbol})</th>
                  </tr>
                </thead>
                <tbody className="text-xs">
                  {invoice.items.map((item, idx) => (
                    <tr key={item.id} className={styles.rowBorder}>
                      <td className="py-3 px-3 text-slate-500 font-medium">{idx + 1}</td>
                      <td className="py-3 px-3 max-w-[220px]">
                        <p className="font-bold text-slate-800">{item.name}</p>
                        {item.sku && <span className="text-[10px] text-slate-400 font-mono">SKU: {item.sku} </span>}
                        {item.hsnCode && <span className="text-[10px] text-slate-400 font-mono">| HSN/SAC: {item.hsnCode}</span>}
                      </td>
                      <td className="py-3 px-3 text-right text-slate-800 font-medium">{item.quantity}</td>
                      <td className="py-3 px-3 text-right text-slate-800">{item.rate.toFixed(2)}</td>
                      <td className="py-3 px-3 text-right text-slate-500">{item.discountPercentage}%</td>
                      {invoice.taxType === TaxType.GST && (
                        <>
                          <td className="py-3 px-3 text-right text-slate-500">{item.gstPercentage}%</td>
                          <td className="py-3 px-3 text-right text-slate-500">
                            {item.igst > 0 ? (
                              <p className="leading-none text-[10px]">IGST: {invoice.currencySymbol}{item.igst.toFixed(2)}</p>
                            ) : (
                              <div className="leading-tight text-[10px]">
                                <p>C: {invoice.currencySymbol}{item.cgst.toFixed(2)}</p>
                                <p>S: {invoice.currencySymbol}{item.sgst.toFixed(2)}</p>
                              </div>
                            )}
                          </td>
                        </>
                      )}
                      <td className="py-3 px-3 text-right font-bold text-slate-900">{item.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 4. Bottom Grid (Bank, QR & Totals Summary) */}
            <div className="grid grid-cols-5 gap-6 pt-6 border-t border-slate-100 items-start">
              {/* Bank Details & Signature (Cols 3) */}
              <div className="col-span-3 space-y-4">
                {/* Bank Details Card */}
                {invoice.businessProfile.bankDetails.bankName && (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60">
                    <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1.5">Bank Settlement Account</h4>
                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <p>Bank Name: <strong className="text-slate-800">{invoice.businessProfile.bankDetails.bankName}</strong></p>
                      <p>A/C Number: <strong className="text-slate-800">{invoice.businessProfile.bankDetails.accountNumber}</strong></p>
                      <p>IFSC Code: <strong className="text-slate-800">{invoice.businessProfile.bankDetails.ifscCode}</strong></p>
                      <p>Branch: <span className="text-slate-500">{invoice.businessProfile.bankDetails.branch}</span></p>
                      <p>Beneficiary: <span className="text-slate-700">{invoice.businessProfile.bankDetails.holderName}</span></p>
                    </div>
                  </div>
                )}

                {/* Terms and notes */}
                <div className="space-y-1.5 max-w-[320px]">
                  {invoice.notes && (
                    <div>
                      <h5 className="text-[10px] uppercase font-bold text-slate-400 tracking-wide">Notes:</h5>
                      <p className="text-[10px] text-slate-500 leading-relaxed">{invoice.notes}</p>
                    </div>
                  )}
                  {invoice.terms && (
                    <div>
                      <h5 className="text-[10px] uppercase font-bold text-slate-400 tracking-wide">Terms & Conditions:</h5>
                      <p className="text-[10px] text-slate-500 leading-relaxed">{invoice.terms}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* UPI QR Payment Scan (Col 1) */}
              <div className="col-span-1 flex flex-col items-center text-center justify-center border-l border-slate-100 pl-4">
                {invoice.businessProfile.upiId && invoice.businessProfile.upiQrEnabled && (
                  <>
                    <h4 className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-2">Scan & Pay (UPI)</h4>
                    <div className="bg-white p-1 rounded-lg border border-slate-200 shadow-xs">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(
                          `upi://pay?pa=${invoice.businessProfile.upiId}&pn=${encodeURIComponent(invoice.businessProfile.name)}&am=${invoice.grandTotal.toFixed(2)}&cu=INR`
                        )}`}
                        alt="UPI payment QR Code"
                        className="w-20 h-20"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <p className="text-[9px] text-slate-500 font-mono mt-1 mt-1.5 truncate max-w-[110px]">{invoice.businessProfile.upiId}</p>
                  </>
                )}
              </div>

              {/* Grand Totals Summary Card (Col 1) */}
              <div className="col-span-1 text-right space-y-1.5 min-w-[160px] ml-auto">
                <div className="text-xs space-y-1 text-slate-500">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="font-medium text-slate-800">{invoice.currencySymbol}{invoice.subtotal.toFixed(2)}</span>
                  </div>
                  {invoice.totalDiscount > 0 && (
                    <div className="flex justify-between text-rose-500">
                      <span>Discount:</span>
                      <span>-{invoice.currencySymbol}{invoice.totalDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  {invoice.taxType === TaxType.GST ? (
                    <>
                      {totalCGST > 0 && (
                        <div className="flex justify-between text-[11px]">
                          <span>CGST:</span>
                          <span>{invoice.currencySymbol}{totalCGST.toFixed(2)}</span>
                        </div>
                      )}
                      {totalSGST > 0 && (
                        <div className="flex justify-between text-[11px]">
                          <span>SGST:</span>
                          <span>{invoice.currencySymbol}{totalSGST.toFixed(2)}</span>
                        </div>
                      )}
                      {totalIGST > 0 && (
                        <div className="flex justify-between text-[11px]">
                          <span>IGST:</span>
                          <span>{invoice.currencySymbol}{totalIGST.toFixed(2)}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    invoice.totalTax > 0 && (
                      <div className="flex justify-between">
                        <span>Tax/VAT:</span>
                        <span>{invoice.currencySymbol}{invoice.totalTax.toFixed(2)}</span>
                      </div>
                    )
                  )}
                </div>

                <div className={`p-2 rounded-lg ${styles.accentBg} ${styles.accentText} mt-2 flex justify-between items-center border border-emerald-500/10`}>
                  <span className="text-[11px] font-bold uppercase tracking-wide">Total due:</span>
                  <span className="text-base font-extrabold">{invoice.currencySymbol}{invoice.grandTotal.toFixed(2)}</span>
                </div>

                {/* Signature slot */}
                {invoice.businessProfile.signature ? (
                  <div className="pt-4 text-center">
                    <img 
                      src={invoice.businessProfile.signature} 
                      alt="Authorized Signature" 
                      className="max-h-8 max-w-[120px] mx-auto object-contain" 
                      referrerPolicy="no-referrer"
                    />
                    <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider border-t border-slate-100 pt-1">Authorized Signatory</p>
                  </div>
                ) : (
                  <div className="pt-6 text-center">
                    <div className="h-6 border-b border-dashed border-slate-200 mx-auto w-24"></div>
                    <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider">Authorized Signatory</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Email sharing modal */}
      {showEmailModal && draftEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden"
          >
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Cpu className="h-5 w-5 text-emerald-400" />
                <span className="font-semibold text-sm">AI Generated Notification Draft</span>
              </div>
              <button 
                onClick={() => setShowEmailModal(false)}
                className="text-slate-400 hover:text-white text-xs font-semibold px-2 py-1 rounded hover:bg-slate-800"
              >
                Close
              </button>
            </div>
            
            <div className="p-5 space-y-4 text-xs text-slate-700">
              <p className="text-[11px] text-slate-500 leading-relaxed bg-emerald-50 text-emerald-800 p-2.5 rounded-lg border border-emerald-200/50">
                This email has been custom drafted based on the invoice terms, amounts, and dates by analyzing the relationship rules. You can edit and send.
              </p>

              <div>
                <label className="block text-slate-500 font-bold mb-1 uppercase tracking-wide text-[10px]">Recipient Customer:</label>
                <input 
                  type="text" 
                  value={`${invoice.customer.name} <${invoice.customer.email || 'no-email@customer.com'}>`}
                  disabled
                  className="w-full border border-slate-200 px-3 py-1.5 rounded bg-slate-50 font-medium text-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-bold mb-1 uppercase tracking-wide text-[10px]">Email Subject Line:</label>
                <input 
                  type="text" 
                  value={draftEmail.subject}
                  onChange={(e) => setDraftEmail({ ...draftEmail, subject: e.target.value })}
                  className="w-full border border-slate-200 px-3 py-1.5 rounded font-medium text-slate-800 focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-bold mb-1 uppercase tracking-wide text-[10px]">Email Body Message:</label>
                <textarea 
                  rows={6}
                  value={draftEmail.content}
                  onChange={(e) => setDraftEmail({ ...draftEmail, content: e.target.value })}
                  className="w-full border border-slate-200 px-3 py-1.5 rounded text-slate-800 leading-relaxed font-sans focus:outline-emerald-500"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-400">Ready to share</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowEmailModal(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-200/60 rounded-lg transition font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendEmail}
                  disabled={sendingEmail || sentSuccess}
                  className="px-4 py-1.5 text-xs bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium flex items-center space-x-1"
                >
                  {sendingEmail ? (
                    <span>Sending...</span>
                  ) : sentSuccess ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                      <span>Email Sent!</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>Send to Customer</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
