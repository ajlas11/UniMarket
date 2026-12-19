export const fees = {
  standard: 399,
  express: 699,
  locker: 249,
  pickup: 0,
} as const;
export type Delivery = keyof typeof fees;
export const payments = ['card', 'paypal', 'applePay', 'cash'] as const;
export type Payment = (typeof payments)[number];
export const emptyAddress = {
  firstName: '',
  lastName: '',
  street: '',
  houseNumber: '',
  postalCode: '',
  city: '',
  country: '',
  phone: '',
};
export type Address = typeof emptyAddress;
export type Field = keyof Address;
export const fields = Object.keys(emptyAddress) as Field[];
export const savedAddress: Address = {
  firstName: 'Nika',
  lastName: 'Novak',
  street: 'Univerzitetna ulica',
  houseNumber: '12',
  postalCode: '1000',
  city: 'Ljubljana',
  country: 'Slovenija',
  phone: '+386 00 000 000',
};
export function validField(key: Field, value: string) {
  const text = value.trim();
  if (!text || text.length > 100) return false;
  switch (key) {
    case 'phone':
      return (
        /^\+?[\d ()-]+$/.test(text) &&
        /^\d{6,15}$/.test(text.replace(/\D/g, ''))
      );
    case 'postalCode':
      return /^(?=.*\d)[\p{L}\d][\p{L}\d -]{1,10}[\p{L}\d]$/u.test(text);
    case 'houseNumber':
      return /^\d[\d\p{L} /-]{0,11}$/u.test(text);
    default:
      return /\p{L}/u.test(text);
  }
}
export type Selection = {
  delivery: Delivery;
  payment: Payment;
  address?: Address;
};
export function quote(subtotal: number, delivery: Delivery) {
  const cents = fees[delivery];
  return {
    subtotal,
    shipping: cents / 100,
    grandTotal: (Math.round(subtotal * 100) + cents) / 100,
  };
}
export function checkoutDetails(subtotal: number, selection: Selection) {
  const { delivery, payment, address } = selection;
  if (!Object.hasOwn(fees, delivery) || !payments.includes(payment)) return;
  if (
    delivery !== 'pickup' &&
    (!address || !fields.every((key) => validField(key, address[key])))
  )
    return;
  const costs = quote(subtotal, delivery);
  return {
    ...costs,
    delivery,
    payment: costs.grandTotal === 0 ? null : payment,
    address: delivery === 'pickup' ? undefined : { ...address! },
  };
}
export type Details = NonNullable<ReturnType<typeof checkoutDetails>>;
