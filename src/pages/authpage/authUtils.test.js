import { auth, signInWithPopup } from "../../firebase/firebase";
import { createCustomer } from "../../services/services";
import { HandleSocialLogin, SignInSuccessWithAuthResult } from "./authUtils";

jest.mock("../../firebase/firebase", () => ({
  auth: { signOut: jest.fn(() => Promise.resolve()) },
  signInWithPopup: jest.fn(),
}));
jest.mock("../../services/services", () => ({
  createCustomer: jest.fn(),
  sendVerificationLink: jest.fn(),
}));

const blocked = {
  statusCode: 403,
  code: "ARTIST_NOT_TAKING_BOOKINGS",
  message:
    "This artist isn't taking new online bookings right now. Please contact them directly.",
};
const firebaseUser = {
  uid: "fb1",
  email: "jo@example.com",
  getIdToken: () => Promise.resolve("firebase-token"),
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  localStorage.setItem("businessUri", "glow-studio");
  jest.spyOn(console, "error").mockImplementation(() => {});
});

test("email sign-in: a calm notice, signed out of Firebase, nothing half-saved", async () => {
  createCustomer.mockRejectedValueOnce(blocked);
  const handleAuthSuccess = jest.fn();
  const showAlert = jest.fn();

  await SignInSuccessWithAuthResult(
    { user: firebaseUser },
    jest.fn(),
    handleAuthSuccess,
    showAlert
  );

  expect(createCustomer).toHaveBeenCalledWith({
    accessToken: "firebase-token",
    artistId: "glow-studio",
  });
  expect(showAlert).toHaveBeenCalledTimes(1);
  expect(showAlert).toHaveBeenCalledWith("info", blocked.message, {
    sticky: true,
  });
  expect(handleAuthSuccess).not.toHaveBeenCalled();
  expect(auth.signOut).toHaveBeenCalled();
  expect(localStorage.getItem("userEmail")).toBeNull();
  expect(localStorage.getItem("accessToken")).toBeNull();
  expect(localStorage.getItem("userId")).toBeNull();
  // they can still come back through the same artist link
  expect(localStorage.getItem("businessUri")).toBe("glow-studio");
});

test("Google sign-in: the same notice", async () => {
  signInWithPopup.mockResolvedValueOnce({ user: firebaseUser });
  createCustomer.mockRejectedValueOnce(blocked);
  const handleAuthSuccess = jest.fn();
  const showAlert = jest.fn();

  await HandleSocialLogin({}, jest.fn(), handleAuthSuccess, showAlert);

  expect(showAlert).toHaveBeenCalledWith("info", blocked.message, {
    sticky: true,
  });
  expect(handleAuthSuccess).not.toHaveBeenCalled();
  expect(auth.signOut).toHaveBeenCalled();
  expect(localStorage.getItem("userEmail")).toBeNull();
});

test("other sign-in errors are unchanged", async () => {
  createCustomer.mockRejectedValueOnce({ message: "Invalid token" });
  const showAlert = jest.fn();

  await SignInSuccessWithAuthResult(
    { user: firebaseUser },
    jest.fn(),
    jest.fn(),
    showAlert
  );

  expect(showAlert).toHaveBeenCalledWith("error", "Invalid token");
  expect(auth.signOut).not.toHaveBeenCalled();
});
