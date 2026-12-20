export const money = (value: number, decimals = 0) => new Intl.NumberFormat('en-AU', {
  style: 'currency', currency: 'AUD', maximumFractionDigits: decimals, minimumFractionDigits: decimals,
}).format(value);
