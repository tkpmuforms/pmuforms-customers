/**
 * When an artist can't take new clients or appointments online right now, the
 * API answers 403 with this code and a message written for the client. The
 * client never hears why (it's the artist's plan); they're asked to contact
 * the artist directly.
 */
export const NOT_TAKING_BOOKINGS = "ARTIST_NOT_TAKING_BOOKINGS";

export const NOT_TAKING_BOOKINGS_MESSAGE =
  "This artist isn't taking new online bookings right now. Please contact them directly.";

/** The axios setup rejects with the response body; a raw axios error keeps it under response.data. */
export const isNotTakingBookings = (error) =>
  (error?.response?.data?.code ?? error?.code) === NOT_TAKING_BOOKINGS;

export const notTakingBookingsMessage = (error) => {
  const message = error?.response?.data?.message ?? error?.message;
  return typeof message === "string" && message.trim()
    ? message
    : NOT_TAKING_BOOKINGS_MESSAGE;
};
