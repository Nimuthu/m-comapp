// Formats a price in Sri Lankan rupees: 1540 -> "Rs. 1,540.00".
// Done by hand because number formatting (Intl) differs between Android and iOS engines.
export function formatPrice(amount: number): string {
  const [whole, cents] = amount.toFixed(2).split('.');
  return `Rs. ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
}
