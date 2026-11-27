import {
  isNotTakingBookings,
  NOT_TAKING_BOOKINGS_MESSAGE,
  notTakingBookingsMessage,
} from "./bookingErrors";

const body = {
  statusCode: 403,
  code: "ARTIST_NOT_TAKING_BOOKINGS",
  message:
    "This artist isn't taking new online bookings right now. Please contact them directly.",
};

test("spots the code on the rejected body or an axios error", () => {
  expect(isNotTakingBookings(body)).toBe(true);
  expect(isNotTakingBookings({ response: { data: body } })).toBe(true);
  expect(isNotTakingBookings({ statusCode: 403, message: "Forbidden" })).toBe(false);
  expect(isNotTakingBookings(undefined)).toBe(false);
});

test("uses the API's message, with a fallback", () => {
  expect(notTakingBookingsMessage(body)).toBe(body.message);
  expect(notTakingBookingsMessage({ code: body.code })).toBe(
    NOT_TAKING_BOOKINGS_MESSAGE
  );
});
