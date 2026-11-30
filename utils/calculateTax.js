function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculateTax(amountAfterDiscount, settings) {
  const gstEnabled = settings.gstEnabled === true;
  const cgstRate = gstEnabled ? Number(settings.cgstRate) : 0;
  const sgstRate = gstEnabled ? Number(settings.sgstRate) : 0;
  const totalRate = cgstRate + sgstRate;
  let taxableAmount = amountAfterDiscount;
  let cgstAmount = 0;
  let sgstAmount = 0;

  if (gstEnabled && settings.gstMode === "inclusive") {
    const inclusiveDivisor = 100 + totalRate;
    cgstAmount = roundMoney((amountAfterDiscount * cgstRate) / inclusiveDivisor);
    sgstAmount = roundMoney((amountAfterDiscount * sgstRate) / inclusiveDivisor);
    taxableAmount = roundMoney(amountAfterDiscount - cgstAmount - sgstAmount);
  } else if (gstEnabled) {
    cgstAmount = roundMoney((amountAfterDiscount * cgstRate) / 100);
    sgstAmount = roundMoney((amountAfterDiscount * sgstRate) / 100);
  }

  const taxTotal = roundMoney(cgstAmount + sgstAmount);
  const total = gstEnabled && settings.gstMode === "inclusive"
    ? amountAfterDiscount
    : roundMoney(taxableAmount + taxTotal);

  return { taxableAmount, cgstAmount, sgstAmount, taxTotal, total };
}

module.exports = calculateTax;
