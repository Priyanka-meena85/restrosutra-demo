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
        <h2 style="text-align:center;margin:0;">RESTRONEXA KOT</h2>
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
        <p style="text-align:center;font-size:11px;margin-top:14px;">Thank you! Powered by RestroNexa</p>
        <script>window.onload = function(){ window.print(); }</script>
      </body>
    </html>
  `);
  win.document.close();
}
