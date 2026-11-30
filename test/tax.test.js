const test = require("node:test");
const assert = require("node:assert/strict");
const calculateTax = require("../utils/calculateTax");

test("extracts CGST and SGST from prices that already include GST", () => {
  const result = calculateTax(105, {
    gstEnabled: true,
    gstMode: "inclusive",
    cgstRate: 2.5,
    sgstRate: 2.5,
  });

  assert.deepEqual(result, {
    taxableAmount: 100,
    cgstAmount: 2.5,
    sgstAmount: 2.5,
    taxTotal: 5,
    total: 105,
  });
});

test("adds CGST and SGST when menu prices exclude GST", () => {
  const result = calculateTax(100, {
    gstEnabled: true,
    gstMode: "exclusive",
    cgstRate: 2.5,
    sgstRate: 2.5,
  });

  assert.deepEqual(result, {
    taxableAmount: 100,
    cgstAmount: 2.5,
    sgstAmount: 2.5,
    taxTotal: 5,
    total: 105,
  });
});

test("leaves totals unchanged when GST is disabled", () => {
  const result = calculateTax(100, {
    gstEnabled: false,
    gstMode: "exclusive",
    cgstRate: 2.5,
    sgstRate: 2.5,
  });

  assert.deepEqual(result, {
    taxableAmount: 100,
    cgstAmount: 0,
    sgstAmount: 0,
    taxTotal: 0,
    total: 100,
  });
});
