// Customer support contacts, in one place.
// These were previously hard-coded inside the services help banner. Until the
// backend serves approved contact details (see the delivery report), this is
// the single source every support card reads from.
export const SUPPORT_PHONE_E164 = '918660583751';
export const SUPPORT_PHONE_DISPLAY = '+91 8660 583751';

export const supportCallUrl = () => `tel:+${SUPPORT_PHONE_E164}`;
export const supportWhatsAppUrl = () => `https://wa.me/${SUPPORT_PHONE_E164}`;
