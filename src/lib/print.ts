export function printThermalKot(order: {
  orderNumber: number;
  tableNumber?: number | null;
  orderType: string;
  createdAt: string;
  items: Array<{
    name: string;
    quantity: number;
    customizations?: Array<{ name: string }> | null;
  }>;
}) {
  const win = window.open('', '_blank', 'width=340,height=500');
  if (!win) return;

  const itemsHtml = order.items
    .map(
      (i) => `
      <div style="margin:6px 0;font-size:13px;">
        <strong>${i.quantity}x ${i.name}</strong>
        ${
          Array.isArray(i.customizations) && i.customizations.length > 0
            ? `<div style="font-size:11px;padding-left:10px;">-> ${i.customizations
                .map((c) => c.name)
                .join(', ')}</div>`
            : ''
        }
      </div>`
    )
    .join('');

  win.document.write(`
    <html>
      <head><title>KOT #${order.orderNumber}</title></head>
      <body style="font-family:monospace;width:280px;margin:0 auto;padding:10px;">
        <h2 style="text-align:center;margin:0;">RESTONEXA KOT</h2>
        <p style="text-align:center;font-size:12px;margin:4px 0;">
          Order #${order.orderNumber} | ${order.orderType} ${
    order.tableNumber ? `| Table #${order.tableNumber}` : ''
  }
        </p>
        <p style="text-align:center;font-size:11px;margin:0 0 8px;">${new Date(
          order.createdAt
        ).toLocaleTimeString('en-IN')}</p>
        <hr style="border-top:1px dashed #000;" />
        ${itemsHtml}
        <hr style="border-top:1px dashed #000;" />
        <script>window.onload = function(){ window.print(); }</script>
      </body>
    </html>
  `);
  win.document.close();
}

export function printGstBill(params: {
  restaurantName?: string;
  branchName?: string;
  gstNumber?: string | null;
  orderNumber: number;
  totalAmount: number;
}) {
  const win = window.open('', '_blank', 'width=360,height=520');
  if (!win) return;

  const subtotal = Math.round((params.totalAmount / 1.05) * 100) / 100;
  const cgst = Math.round(subtotal * 0.025 * 100) / 100;
  const sgst = cgst;

  win.document.write(`
    <html>
      <head><title>GST Invoice #${params.orderNumber}</title></head>
      <body style="font-family:monospace;width:290px;margin:0 auto;padding:12px;">
        <h2 style="text-align:center;margin:0;">${params.restaurantName || 'Spice Garden'}</h2>
        <p style="text-align:center;font-size:11px;margin:3px 0;">${params.branchName || ''}</p>
        <p style="text-align:center;font-size:11px;margin:0 0 8px;">GSTIN: ${
          params.gstNumber || '29AABCS1234F1Z5'
        }</p>
        <hr style="border-top:1px dashed #000;" />
        <div style="font-size:12px;margin:6px 0;">Bill No: INV-${params.orderNumber}</div>
        <div style="font-size:12px;margin:6px 0;">Date: ${new Date().toLocaleString('en-IN')}</div>
        <hr style="border-top:1px dashed #000;" />
        <div style="display:flex;justify-content:space-between;font-size:12px;"><span>Subtotal</span><span>Rs ${subtotal.toFixed(
          2
        )}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;"><span>CGST (2.5%)</span><span>Rs ${cgst.toFixed(
          2
        )}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;"><span>SGST (2.5%)</span><span>Rs ${sgst.toFixed(
          2
        )}</span></div>
        <hr style="border-top:1px dashed #000;" />
        <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:bold;"><span>GRAND TOTAL</span><span>Rs ${params.totalAmount.toFixed(
          2
        )}</span></div>
        <p style="text-align:center;font-size:11px;margin-top:14px;">Thank you! Powered by RestoNexa</p>
        <script>window.onload = function(){ window.print(); }</script>
      </body>
    </html>
  `);
  win.document.close();
}

export function printTableTents(params: {
  restaurantName: string;
  branchName: string;
  loyaltyTagline: string;
  tables: Array<{ tableNumber: number; qrDataUrl: string | null }>;
}) {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;

  const tenths = params.tables
    .filter((t) => t.qrDataUrl)
    .map(
      (t) => `
      <div class="tent">
        <div class="brand">${params.restaurantName}</div>
        <div class="branch">${params.branchName}</div>
        <img src="${t.qrDataUrl}" class="qr" alt="QR Table ${t.tableNumber}" />
        <div class="table-num">Table #${t.tableNumber}</div>
        <div class="scan">Scan to Order</div>
        <div class="loyalty">${params.loyaltyTagline}</div>
      </div>`
    )
    .join('');

  win.document.write(`
    <html>
      <head>
        <title>${params.restaurantName} — Table Tents</title>
        <style>
          @page { size: A4; margin: 10mm; }
          body { margin: 0; font-family: Georgia, serif; background: #FFF9ED; }
          .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12mm; padding: 8mm; }
          .tent {
            background: #14110E;
            color: #FFF9ED;
            border-radius: 10px;
            padding: 16px;
            text-align: center;
            break-inside: avoid;
            border: 2px solid #D4AF37;
          }
          .brand { font-size: 18px; font-weight: bold; color: #D4AF37; letter-spacing: 1px; }
          .branch { font-size: 11px; color: #D6C7AE; margin-top: 2px; }
          .qr { width: 140px; height: 140px; margin: 10px auto; display: block; border-radius: 8px; background: #FFF9ED; padding: 4px; }
          .table-num { font-size: 20px; font-weight: bold; color: #FFF9ED; margin-top: 4px; }
          .scan { font-size: 11px; color: #D4AF37; letter-spacing: 1px; text-transform: uppercase; margin-top: 4px; }
          .loyalty { font-size: 10px; color: #D6C7AE; margin-top: 8px; border-top: 1px solid #D4AF37/30; padding-top: 6px; }
          @media print { .grid { gap: 8mm; padding: 4mm; } }
        </style>
      </head>
      <body>
        <div class="grid">${tenths}</div>
        <script>window.onload = function(){ window.print(); }</script>
      </body>
    </html>
  `);
  win.document.close();
}
