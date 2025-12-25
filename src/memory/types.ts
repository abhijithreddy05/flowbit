export interface ExtractedInvoice {
  invoiceNumber: string;
  invoiceDate: string;
  serviceDate?: string | null;
  currency: string;
  netTotal: number;
  taxRate: number;
  taxTotal: number;
  grossTotal: number;
  lineItems: { sku: string; qty: number; unitPrice: number }[];
}

export interface InvoiceInput {
  id: string;
  vendor: string;
  extracted: ExtractedInvoice;
  rawText: string;
  pos: any[];  // PO array
}

export interface MemoryEntry {
  id: string;
  type: 'vendor' | 'correction' | 'resolution';
  key: string;
  value: any;
  confidence: number;
  usageCount: number;
  lastUsed: Date;
  vendor?: string;
  resolution?: 'approved' | 'rejected' | 'auto';  // Added 'auto'
}

export interface Output {
  normalizedInvoice: ExtractedInvoice;
  proposedCorrections: string[];
  requiresHumanReview: boolean;
  reasoning: string;
  confidenceScore: number;
  memoryUpdates: string[];
  auditTrail: { step: 'recall' | 'apply' | 'decide' | 'learn'; timestamp: string; details: string }[];
}