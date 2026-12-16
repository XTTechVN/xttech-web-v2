// CSS của bản in phiếu nhập/xuất kho
export const RECEIPT_PRINT_CSS = `
  @page { size: A4 portrait; margin: 15mm; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    font-size: 12px;
    color: #1e293b;
    line-height: 1.5;
    margin: 0;
    padding: 0;
  }
  .company-header {
    display: flex;
    align-items: center;
    gap: 12px;
    border-bottom: 2px solid #0f172a;
    padding-bottom: 8px;
    margin-bottom: 16px;
  }
  .company-logo {
    max-height: 56px;
    max-width: 140px;
    object-fit: contain;
  }
  .company-name {
    font-size: 13.5px;
    font-weight: 800;
    text-transform: uppercase;
    color: #0f172a;
    letter-spacing: 0.3px;
  }
  .company-sub {
    font-size: 11px;
    color: #64748b;
  }
  .receipt-title {
    text-align: center;
    margin-bottom: 16px;
  }
  .receipt-title h2 {
    font-size: 18px;
    font-weight: 800;
    margin: 0 0 4px 0;
    color: #0f172a;
    letter-spacing: 0.5px;
  }
  .receipt-code {
    font-size: 13px;
    color: #334155;
  }
  .receipt-date {
    font-size: 11px;
    color: #64748b;
    font-style: italic;
  }
  .meta-box {
    background-color: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 6px;
    padding: 10px 14px;
    margin-bottom: 16px;
  }
  .meta-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 4px;
    font-size: 11.5px;
  }
  .items-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 24px;
    font-size: 11.5px;
  }
  .items-table th, .items-table td {
    border: 1px solid #cbd5e1;
    padding: 6px 8px;
  }
  .items-table th {
    background-color: #f1f5f9;
    font-weight: 700;
    color: #1e293b;
    text-align: left;
  }
  .items-table .total-row td {
    background-color: #f8fafc;
    border-top: 2px solid #94a3b8;
  }
  .signatures-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    text-align: center;
    margin-top: 30px;
    page-break-inside: avoid;
  }
  .sig-col b {
    display: block;
    font-size: 12px;
    margin-bottom: 2px;
  }
  .sig-note {
    font-size: 10px;
    color: #64748b;
    font-style: italic;
    margin-bottom: 55px;
  }
`;
