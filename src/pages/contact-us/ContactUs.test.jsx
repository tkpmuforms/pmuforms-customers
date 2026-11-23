import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import useAuth from "../../context/useAuth";
import { sendMessage } from "../../services/services";
import ContactUs from "./ContactUs";

const mockShowAlert = jest.fn();
// controls for the fake widget below
const mockWidget = { issue: null, reset: jest.fn() };

jest.mock("../../services/services", () => ({ sendMessage: jest.fn() }));
jest.mock("../../context/useAuth", () => jest.fn());
jest.mock("../../context/SnackbarContext", () => ({
  useSnackbar: () => ({ showAlert: mockShowAlert }),
}));
// Stand-in for Cloudflare's widget: the test decides when a token is issued.
jest.mock("../../components/turnstile/Turnstile", () => {
  const { forwardRef: fwd, useImperativeHandle: useHandle } = require("react");
  return {
    __esModule: true,
    default: fwd(function FakeTurnstile({ onVerify, action }, ref) {
      useHandle(ref, () => ({ reset: () => mockWidget.reset() }));
      mockWidget.issue = (token) => onVerify(token);
      return <div data-testid="turnstile" data-action={action} />;
    }),
  };
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <ContactUs />
    </MemoryRouter>
  );

const fill = (values = {}) => {
  const v = {
    email: "jane@example.com",
    firstName: "Jane",
    subject: "Booking question",
    message: "Can I move my appointment to next week?",
    ...values,
  };
  fireEvent.change(screen.getByLabelText("Email:"), { target: { value: v.email } });
  fireEvent.change(screen.getByLabelText("First Name:"), { target: { value: v.firstName } });
  fireEvent.change(screen.getByLabelText("Subject:"), { target: { value: v.subject } });
  fireEvent.change(screen.getByLabelText("Message:"), { target: { value: v.message } });
};

const pass = (token = "token-1") => act(() => mockWidget.issue(token));
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Submit" }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, "error").mockImplementation(() => {});
  useAuth.mockReturnValue({ user: null, isAuthenticated: false });
});

afterEach(() => console.error.mockRestore());

describe("Contact page", () => {
  it("can't be submitted until the verification check passes", () => {
    renderPage();
    fill();
    expect(screen.getByTestId("turnstile")).toHaveAttribute("data-action", "contact");
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    pass();
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });

  it("sends trimmed fields with the token, then resets the check", async () => {
    sendMessage.mockResolvedValue({ message: {} });
    renderPage();
    fill({ firstName: "  Jane ", message: "  Can I move my appointment to next week?  " });
    pass();
    submit();

    await waitFor(() => expect(mockShowAlert).toHaveBeenCalledWith("success", "Message sent successfully"));
    expect(sendMessage).toHaveBeenCalledWith({
      email: "jane@example.com",
      firstName: "Jane",
      subject: "Booking question",
      message: "Can I move my appointment to next week?",
      turnstileToken: "token-1",
      website: "",
    });
    // tokens are single use
    expect(mockWidget.reset).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    expect(screen.getByLabelText("Message:")).toHaveValue("");
  });

  it("checks the fields before sending", () => {
    renderPage();
    fill({ email: "jane@", message: "hi", firstName: "Visit www.spam.example" });
    pass();
    submit();

    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Please write at least 10 characters")).toBeInTheDocument();
    expect(screen.getByText("Name can't contain links or < > characters")).toBeInTheDocument();
    expect(screen.getByLabelText("Email:")).toHaveAttribute("aria-invalid", "true");
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("rejects a message that is only spaces, and caps the length", () => {
    renderPage();
    fill({ message: "      " });
    pass();
    submit();
    expect(screen.getByText("Message is required")).toBeInTheDocument();
    expect(screen.getByLabelText("Message:")).toHaveAttribute("maxLength", "5000");
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it("explains an expired check and asks for a new one", async () => {
    sendMessage.mockRejectedValue({
      statusCode: 400,
      code: "turnstile_expired",
      message: "The verification check expired. Please complete it again.",
    });
    renderPage();
    fill();
    pass();
    submit();

    await waitFor(() =>
      expect(mockShowAlert).toHaveBeenCalledWith(
        "error",
        "The verification check expired. Please complete it again."
      )
    );
    expect(mockWidget.reset).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    // what they typed is kept
    expect(screen.getByLabelText("Message:")).toHaveValue("Can I move my appointment to next week?");
  });

  it("explains the rate limit", async () => {
    sendMessage.mockRejectedValue({ statusCode: 429, message: "ThrottlerException: Too Many Requests" });
    renderPage();
    fill();
    pass();
    submit();
    await waitFor(() =>
      expect(mockShowAlert).toHaveBeenCalledWith("error", expect.stringContaining("wait a few minutes"))
    );
  });

  it("sends the hidden honeypot field so the server can reject bots", async () => {
    sendMessage.mockResolvedValue({});
    renderPage();
    fill();
    const honeypot = screen.getByLabelText("Leave this field empty");
    expect(honeypot).toHaveAttribute("tabIndex", "-1");
    // hidden from screen readers, so people never fill it in
    expect(screen.queryByRole("textbox", { name: "Leave this field empty" })).toBeNull();
    fireEvent.change(honeypot, { target: { value: "http://spam.example" } });
    pass();
    submit();
    await waitFor(() =>
      expect(sendMessage).toHaveBeenCalledWith(expect.objectContaining({ website: "http://spam.example" }))
    );
  });

  it("fills in and locks a signed-in client's details", () => {
    useAuth.mockReturnValue({
      isAuthenticated: true,
      user: { email: "client@example.com", info: { client_name: "Ada" } },
    });
    renderPage();
    expect(screen.getByLabelText("Email:")).toHaveValue("client@example.com");
    expect(screen.getByLabelText("Email:")).toBeDisabled();
    expect(screen.getByLabelText("First Name:")).toHaveValue("Ada");
  });
});
