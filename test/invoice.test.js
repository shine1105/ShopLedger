'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');
const config = require('../config');

function item(id, name, sku, hsn, price, qty) {
  return {
    id,
    name,
    sku,
    hsn,
    price,
    qty,
    // The invoice reads gstRate as a percent; checkout accepts that form too.
    gstRate: config.tax.hsnSlabs[hsn]
  };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: order 1001 invoice figures for 5% and 18% items without a coupon',
    orderId: 1001,
    coupon: '',
    items: [
      item(8, 'Assam CTC Masala Chai 250g', 'BEV-001', '0902', 140, 2),
      item(2, 'Unpolished Toor Dal 1kg', 'GRN-002', '0713', 165, 2)
    ],
    invoice: {
      subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9,
      rows: [
        { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', qty: 2, price: 140, gstPercent: 18, line: 280, lineTax: 50.4 },
        { name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 16.5 }
      ]
    },
    checkout: { subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order 1002 invoice matches checkout SAVE10 discount and GST',
    orderId: 1002,
    coupon: 'SAVE10',
    items: [
      item(1, 'Indrayani Basmati Rice 5kg', 'GRN-001', '1006', 640, 1),
      item(4, 'Cold-Pressed Sunflower Oil 1L', 'OIL-001', '1512', 190, 2)
    ],
    invoice: {
      subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9,
      rows: [
        { name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 28.8 },
        { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', hsn: '1512', qty: 2, price: 190, gstPercent: 5, line: 380, lineTax: 17.1 }
      ]
    },
    checkout: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order 1004 invoice matches checkout SAVE10 discount cap',
    orderId: 1004,
    coupon: 'SAVE10',
    items: [
      item(5, 'Cold-Pressed Groundnut Oil 5L', 'OIL-002', '1508', 1120, 2)
    ],
    invoice: {
      subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
      rows: [
        { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
      ]
    },
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  },
  {
    name: 'CURRENT BEHAVIOUR: order 1008 all 18% items without a coupon',
    orderId: 1008,
    coupon: '',
    items: [
      item(8, 'Assam CTC Masala Chai 250g', 'BEV-001', '0902', 140, 1),
      item(12, 'Kokum Sherbet Concentrate 750ml', 'BEV-003', '2106', 180, 2)
    ],
    invoice: {
      subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590,
      rows: [
        { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, lineTax: 25.2 },
        { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, lineTax: 64.8 }
      ]
    },
    checkout: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const order = { id: scenario.orderId, coupon: scenario.coupon, items: scenario.items };
    const invoiceFigures = invoice.computeInvoiceFigures(order);
    const checkoutFigures = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.deepEqual(invoiceFigures, scenario.invoice);
    assert.deepEqual(
      {
        subtotal: checkoutFigures.subtotal,
        discount: checkoutFigures.discount,
        tax: checkoutFigures.tax,
        cgst: checkoutFigures.cgst,
        sgst: checkoutFigures.sgst,
        total: checkoutFigures.total
      },
      scenario.checkout
    );
  });
}

test('CORRECT BEHAVIOUR: invoice matches checkout HSN GST and capped coupon discount', () => {
  const items = [item(5, 'Cold-Pressed Groundnut Oil 5L', 'OIL-002', '1508', 1120, 2)];
  const order = { id: 1004, coupon: 'SAVE10', items };
  const expected = {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [
      { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
    ]
  };

  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const checkoutFigures = pricing.computeTotals(items, 'SAVE10');

  assert.deepEqual(invoiceFigures, expected);
  assert.deepEqual(
    {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total
    },
    {
      subtotal: expected.subtotal,
      discount: expected.discount,
      tax: expected.tax,
      cgst: expected.cgst,
      sgst: expected.sgst,
      total: expected.total
    }
  );
});
