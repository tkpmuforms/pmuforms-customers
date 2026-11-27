import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { bookAppointment, getArtistServices } from "../../services/services";
import BookAppointment from "./BookAppointment";

const mockShowAlert = jest.fn();
jest.mock("../../services/services", () => ({
  bookAppointment: jest.fn(),
  getArtistServices: jest.fn(),
}));
jest.mock("../../context/SnackbarContext", () => ({
  useSnackbar: () => ({ showAlert: mockShowAlert }),
}));

const blocked = {
  statusCode: 403,
  code: "ARTIST_NOT_TAKING_BOOKINGS",
  message:
    "This artist isn't taking new online bookings right now. Please contact them directly.",
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/book/artist-1"]}>
      <Routes>
        <Route path="/book/:artistId" element={<BookAppointment />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
  getArtistServices.mockResolvedValue({
    services: [{ id: 1, service: "Microblading" }],
  });
});

const pickServiceAndContinue = async () => {
  fireEvent.click(await screen.findByText("Microblading"));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
};

test("an artist not taking online bookings: the message on the page, no error", async () => {
  bookAppointment.mockRejectedValueOnce(blocked);
  renderPage();
  await pickServiceAndContinue();

  expect(await screen.findByRole("status")).toHaveTextContent(blocked.message);
  expect(mockShowAlert).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  expect(screen.queryByText(/plan|upgrade|something went wrong/i)).toBeNull();
});

test("other booking errors still show the usual error", async () => {
  bookAppointment.mockRejectedValueOnce({ message: "Boom" });
  renderPage();
  await pickServiceAndContinue();

  await waitFor(() =>
    expect(mockShowAlert).toHaveBeenCalledWith(
      "error",
      "Error creating the appointment"
    )
  );
  expect(screen.getByRole("button", { name: "Continue" })).toBeEnabled();
  expect(screen.queryByRole("status")).toBeNull();
});
