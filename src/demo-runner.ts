import * as fs from 'fs';
import { processInvoice } from './processor';
import { InvoiceInput } from './memory/types';

// Define invoices separately to avoid self-reference
const invA001: InvoiceInput = {
  id: 'INV-A-001',
  vendor: 'Supplier GmbH',
  extracted: {
    invoiceNumber: 'INV-2024-001',
    invoiceDate: '12.01.2024',
    serviceDate: null,
    currency: 'EUR',
    netTotal: 2500,
    taxRate: 0.19,
    taxTotal: 475,
    grossTotal: 2975,
    lineItems: [{ sku: 'WIDGET-001', qty: 100, unitPrice: 25 }]
  },
  rawText: 'Rechnungsnr: INV-2024-001\nLeistungsdatum: 01.01.2024',
  pos: []
};

const invA002: InvoiceInput = {
  id: 'INV-A-002',
  vendor: 'Supplier GmbH',
  extracted: { ...invA001.extracted, invoiceNumber: 'INV-2024-002', invoiceDate: '13.01.2024' },
  rawText: 'Rechnungsnr: INV-2024-002\nLeistungsdatum: 02.01.2024',
  pos: []
};

const invA003: InvoiceInput = {
  id: 'INV-A-003',
  vendor: 'Supplier GmbH',
  extracted: { ...invA001.extracted, invoiceNumber: 'INV-2024-003', invoiceDate: '14.01.2024' },
  rawText: 'Rechnungsnr: INV-2024-003\nLeistungsdatum: 03.01.2024',
  pos: [{ id: 'PO-A-051', items: [{ sku: 'WIDGET-001' }] }]
};

const invB001: InvoiceInput = {
  id: 'INV-B-001',
  vendor: 'Parts AG',
  extracted: {
    invoiceNumber: 'INV-B-001',
    invoiceDate: '15.01.2024',
    serviceDate: null,
    currency: '',  // Missing
    netTotal: 1000,
    taxRate: 0.19,
    taxTotal: 0,  // Wrong
    grossTotal: 1190,
    lineItems: [{ sku: 'PART-XYZ', qty: 10, unitPrice: 100 }]
  },
  rawText: 'Rechnung: INV-B-001\nPrices incl. VAT',
  pos: []
};

const invC001: InvoiceInput = {
  id: 'INV-C-001',
  vendor: 'Freight & Co',
  extracted: {
    invoiceNumber: 'INV-C-001',
    invoiceDate: '20.01.2024',
    serviceDate: null,
    currency: 'EUR',
    netTotal: 500,
    taxRate: 0.19,
    taxTotal: 95,
    grossTotal: 595,
    lineItems: [{ sku: 'UNKNOWN', qty: 1, unitPrice: 500 }]
  },
  rawText: 'Rechnung: INV-C-001\nSeefracht/Shipping\nSkonto 2%',
  pos: []
};

// Duplicates: Same # as originals, same dates → diff=0
const invA004: InvoiceInput = {
  ...invA001,
  id: 'INV-A-004',
  extracted: { ...invA001.extracted, invoiceDate: '12.01.2024' }  // Same date
};

const invB004: InvoiceInput = {
  ...invB001,
  id: 'INV-B-004',
  extracted: { ...invB001.extracted, invoiceNumber: 'INV-B-001', invoiceDate: '15.01.2024' }  // Same as B-001
};

const invoices: InvoiceInput[] = [invA001, invA002, invA003, invB001, invC001, invA004, invB004];

// Write to file
fs.writeFileSync('./src/data/invoices.json', JSON.stringify(invoices, null, 2));

async function runDemo() {
  console.log('=== Flowbit AI Memory Demo: Learning Over Time ===\n');

  // Run 1: Supplier GmbH INV-A-001 (flags null serviceDate)
  console.log('--- Supplier GmbH: Before Learning (INV-A-001) ---');
  let output1 = await processInvoice(invoices[0]);
  console.log(JSON.stringify(output1, null, 2));
  // Simulate human review & learn
  await processInvoice(invoices[0], { field: 'Leistungsdatum', approved: true });

  // Run 2: Same vendor (applies learned mapping, higher conf)
  console.log('\n--- Supplier GmbH: After Learning (INV-A-002) ---');
  let output2 = await processInvoice(invoices[1]);
  console.log(JSON.stringify(output2, null, 2));

  // Run 3: PO match (pre-learn global for demo)
  await processInvoice(invoices[2], { field: 'po_match', approved: true });
  console.log('\n--- Supplier GmbH: PO Match After Learning (INV-A-003) ---');
  let output3 = await processInvoice(invoices[2]);
  console.log(JSON.stringify(output3, null, 2));

  // Run 4: Parts AG (VAT + currency flags → learn)
  console.log('\n--- Parts AG: Before Learning (INV-B-001) ---');
  let output4 = await processInvoice(invoices[3]);
  console.log(JSON.stringify(output4, null, 2));
  // Learn VAT & currency
  await processInvoice(invoices[3], { field: 'VAT_incl', approved: true });
  await processInvoice(invoices[3], { field: 'currency_recovery', approved: true });

  // Re-process to show improvement
  console.log('--- Parts AG: After Learning (Re-process INV-B-001) ---');
  let output4After = await processInvoice(invoices[3]);
  console.log(JSON.stringify(output4After, null, 2));

  // Run 5: Freight & Co (SKU + Skonto flags → learn)
  console.log('\n--- Freight & Co: Before Learning (INV-C-001) ---');
  let output5 = await processInvoice(invoices[4]);
  console.log(JSON.stringify(output5, null, 2));
  // Learn SKU & Skonto
  await processInvoice(invoices[4], { field: 'shipping_sku', approved: true });
  await processInvoice(invoices[4], { field: 'skonto_terms', approved: true });

  // Re-process to show improvement
  console.log('--- Freight & Co: After Learning (Re-process INV-C-001) ---');
  let output5After = await processInvoice(invoices[4]);
  console.log(JSON.stringify(output5After, null, 2));

  // Runs 6-7: Duplicates (flags, no new mem)
  console.log('\n--- Duplicate: INV-A-004 (same as A-001) ---');
  let output6 = await processInvoice(invoices[5]);
  console.log(JSON.stringify(output6, null, 2));

  console.log('\n--- Duplicate: INV-B-004 (same as B-001) ---');
  let output7 = await processInvoice(invoices[6]);
  console.log(JSON.stringify(output7, null, 2));

  console.log('\n=== Demo Complete. Restart Node & re-run to test persistence! ===');
}

runDemo().catch(console.error);