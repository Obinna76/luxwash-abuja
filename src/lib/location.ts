/** A spot the customer saved with "Use my current location". */
export type Location = { lat: number; lng: number };

/** Opens the spot in Google Maps. A plain link, so no API key or payment is needed. */
export const mapLink = (l: Location) => `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}`;
