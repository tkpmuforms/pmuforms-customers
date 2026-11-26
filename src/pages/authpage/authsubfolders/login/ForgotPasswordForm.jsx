import { getAuth, sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
import "./forgotPasswordForm.scss";
import { useSnackbar } from "../../../../context/SnackbarContext";

const ForgotPasswordForm = ({ onCancel }) => {
  const [email, setEmail] = useState("");
  const { showAlert } = useSnackbar();

  const auth = getAuth();

  const handleInputChange = (e) => {
    setEmail(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await sendPasswordResetEmail(auth, email);
      showAlert(`Reset link sent to: ${email}`, "success");
      onCancel();
    } catch (error) {
      console.error("Error sending password reset email:", error.message);
      showAlert("Failed to send reset link. Please try again.", "error");
    }
  };

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-container">
        <h2>Forgot Password</h2>
        <p className="subtext">
          Provide us with your registered email so we can send you reset
          instructions.
        </p>

        <form onSubmit={handleSubmit} className="forgot-password-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={handleInputChange}
              placeholder="Enter registered email address"
              required
            />
          </div>

          <div className="switch-auth">
            <button onClick={onCancel} className="switch-auth-button">
              Back to Login
            </button>
          </div>
          <button type="submit" className="reset-button">
            Send Reset Link
          </button>
        </form>

        <div className="terms-text">
          By proceeding, you agree to our{" "}
          <a href="/terms-and-agreement">Terms of Service</a> and our{" "}
          <a href="/privacy-policy">Privacy Policy</a>.
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
