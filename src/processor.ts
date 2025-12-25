import * as fs from 'fs';
import { MemoryEngine } from './memory/engine';
import { InvoiceInput, Output } from './memory/types';

export async function processInvoice(input: InvoiceInput, humanCorrection?: { field: string; approved: boolean }): Promise<Output> {
  const engine = new MemoryEngine();
  return engine.process(input, humanCorrection);
}

// For testing single
if (require.main === module) {
  const data = JSON.parse(fs.readFileSync('./src/data/invoices.json', 'utf8'));
  processInvoice(data[0] as InvoiceInput).then(console.log);
}