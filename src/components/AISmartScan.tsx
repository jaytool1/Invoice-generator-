/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Cpu, Sparkles, Loader2, FileCheck, ArrowRight, ClipboardCheck, AlertCircle } from "lucide-react";
import { Invoice, DocType, InvoiceStatus, TaxType } from "../types";

interface AISmartScanProps {
  onPopulate: (parsedData: any) => void;
}

export default function AISmartScan({ onPopulate }: AISmartScanProps) {
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [parsedData, setParsedData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleScanText = async () => {
    if (!inputText.trim()) {
      alert("Please paste some unstructured invoice details or purchase logs first.");
      return;
    }

    setLoading(true);
    setError(null);
    setParsedData(null);

    try {
      const response = await fetch("/api/ai/smart-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText })
      });

      if (!response.ok) {
        throw new Error("Failed to contact the smart scanning parser endpoint.");
      }

      const data = await response.json();
      setParsedData(data);
    } catch (e: any) {
      console.error("Smart Scan Error: ", e);
      setError(e.message || "An unexpected error occurred during smart scanning parsing.");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyToCreator = () => {
    if (!parsedData) return;
    onPopulate(parsedData);
  };

  const loadSample = () => {
    setInputText(`Wayne Enterprises Ltd. ordered some items yesterday (State code Maharashtra). 
Please draft an invoice for Wayne Enterprises. The items purchased are:
1. 3 units of Custom Software Consulting Service at rate 12,500 rupees each. Suggest HSN 998311 with 18% GST.
2. 5 Commercial Wireless Router Hubs at rate 4,200 rupees each.
We will give Wayne a special 5% discount on the routers.`);
  };

  return (
    <div className="space-y-6">
      {/* Introduction */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none translate-x-12 -translate-y-4">
          <Cpu className="h-64 w-64 text-emerald-400" />
        </div>
        
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs uppercase tracking-wider">
            <Sparkles className="h-4 w-4 animate-pulse" />
            <span>AI Copilot Smart Scan</span>
          </div>
          <h2 className="text-xl md:text-2xl font-extrabold tracking-tight">Paste & Generate Invoices Instantly</h2>
          <p className="text-xs text-slate-300 leading-relaxed font-medium">
            Paste any unstructured purchase log, chat text, WhatsApp transaction detail, or raw purchase order. 
            Gemini will extract client information, states, list items, quantities, HSN codes, and auto-recommend tax lines.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Input box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-800">Unstructured Billing Input</h3>
            <button
              onClick={loadSample}
              type="button"
              className="text-[11px] text-emerald-600 hover:underline font-bold"
            >
              Load Demo Text
            </button>
          </div>

          <textarea
            rows={10}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="w-full text-xs border border-slate-200 px-3.5 py-2.5 rounded-xl text-slate-800 leading-relaxed font-sans focus:outline-emerald-500"
            placeholder="Paste your unstructured notes, order emails, or bill items details..."
          />

          <button
            onClick={handleScanText}
            disabled={loading}
            className="w-full text-xs bg-slate-900 hover:bg-slate-850 text-emerald-400 py-3 rounded-xl font-bold flex items-center justify-center space-x-2 shadow-md transition"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                <span>AI is extracting data parameters...</span>
              </>
            ) : (
              <>
                <Cpu className="h-4 w-4" />
                <span>Parse & Build Bill structure</span>
              </>
            )}
          </button>
        </div>

        {/* Results Panel */}
        <div className="space-y-4">
          {loading && (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-12 text-center flex flex-col items-center justify-center space-y-4 h-[350px]">
              <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
              <div>
                <h4 className="text-slate-800 font-bold text-xs">Analyzing Relationships</h4>
                <p className="text-slate-400 text-[10px] mt-1">Extracting entities, checking Indian GST state configurations, matching catalog entries...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="bg-rose-50 rounded-2xl border border-rose-200 p-6 flex items-start space-x-3 text-rose-800 text-xs h-[350px]">
              <AlertCircle className="h-5 w-5 mt-0.5 text-rose-600 shrink-0" />
              <div>
                <h4 className="font-bold">Extraction Parsing Error</h4>
                <p className="mt-1 leading-normal text-rose-600 font-medium">{error}</p>
                <button
                  onClick={handleScanText}
                  className="mt-4 px-4 py-2 bg-rose-600 text-white rounded-lg font-bold"
                >
                  Retry Scan
                </button>
              </div>
            </div>
          )}

          {!loading && !error && !parsedData && (
            <div className="bg-slate-50/50 rounded-2xl border border-slate-200/60 p-12 text-center flex flex-col items-center justify-center h-[350px]">
              <ClipboardCheck className="h-12 w-12 text-slate-300 mb-2" />
              <h4 className="text-slate-800 font-bold text-xs">Structured Extraction Output</h4>
              <p className="text-slate-400 text-[10px] mt-1 max-w-xs">Output results will appear here in clean JSON schema parameters ready for drafting.</p>
            </div>
          )}

          {!loading && !error && parsedData && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm h-fit">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                <div className="flex items-center space-x-2 text-emerald-600 font-bold">
                  <FileCheck className="h-4.5 w-4.5" />
                  <span className="text-xs">Extracted Parameters</span>
                </div>
                <span className="text-[10px] uppercase font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Success</span>
              </div>

              {/* Extracted customer card */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/50 text-xs space-y-1">
                <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Client Identity</span>
                <p className="font-bold text-slate-800">{parsedData.customerName || "N/A"}</p>
                {parsedData.customerState && <p className="text-slate-500">State Code: <strong className="text-slate-700">{parsedData.customerState}</strong></p>}
                {parsedData.customerEmail && <p className="text-slate-500">Email: {parsedData.customerEmail}</p>}
              </div>

              {/* Extracted items checklist */}
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Line Items Checklist</span>
                {parsedData.items && parsedData.items.map((item: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/50 text-xs flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-800">{item.name}</p>
                      <p className="text-[10px] text-slate-400">Qty: {item.quantity} | Rate: ₹{item.rate}</p>
                    </div>
                    <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                      {item.gstPercentage}% Tax
                    </span>
                  </div>
                ))}
              </div>

              {/* Populate Action Button */}
              <button
                onClick={handleApplyToCreator}
                type="button"
                className="w-full text-xs bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold flex items-center justify-center space-x-1.5 shadow-md transition"
              >
                <span>Draft Structured Invoice in Creator</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
