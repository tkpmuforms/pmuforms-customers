import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { GoBackSvg } from "../../assets/svgs/DashboardSvg";
import Turnstile from "../../components/turnstile/Turnstile";
import { useSnackbar } from "../../context/SnackbarContext";
import useAuth from "../../context/useAuth";
import { sendMessage } from "../../services/services";
import "./contactUs.scss";

/** Same limits the API enforces. */
export const LIMITS = {
  firstName: { min: 1, max: 100 },
  email: { max: 254 },
  subject: { min: 2, max: 150 },
  message: { min: 10, max: 5000 },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LINK_OR_MARKUP = /https?:\/\/|www\.|[<>]/i;

export const validateContact = (data) => {
  const errors = {};
  const firstName = data.firstName.trim();
  const email = data.email.trim();
  const subject = data.subject.trim();
  const message = data.message.trim();

  if (!firstName) errors.firstName = "First name is required";
  else if (firstName.length > LIMITS.firstName.max)
    errors.firstName = `Use at most ${LIMITS.firstName.max} characters`;
  else if (LINK_OR_MARKUP.test(firstName))
    errors.firstName = "Name can't contain links or < > characters";

  if (!email) errors.email = "Email is required";
  else if (email.length > LIMITS.email.max || !EMAIL_PATTERN.test(email))
    errors.email = "Enter a valid email address";

  if (!subject) errors.subject = "Subject is required";
  else if (subject.length < LIMITS.subject.min)
    errors.subject = `Use at least ${LIMITS.subject.min} characters`;
  else if (subject.length > LIMITS.subject.max)
    errors.subject = `Use at most ${LIMITS.subject.max} characters`;

  if (!message) errors.message = "Message is required";
  else if (message.length < LIMITS.message.min)
    errors.message = `Please write at least ${LIMITS.message.min} characters`;
  else if (message.length > LIMITS.message.max)
    errors.message = `Use at most ${LIMITS.message.max} characters`;

  return errors;
};

/** Turns an API error (the response body) into something to show. */
const errorMessage = (error) => {
  if (error?.statusCode === 429) {
    return "You've sent several messages in a short time. Please wait a few minutes and try again.";
  }
  if (typeof error?.code === "string" && typeof error.message === "string") {
    return error.message;
  }
  if (Array.isArray(error?.message) && error.message.length) {
    return error.message[0];
  }
  return "Failed to send message";
};

const ContactUs = () => {
  const navigate = useNavigate();
  const { showAlert } = useSnackbar();
  const { user, isAuthenticated } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    subject: "",
    message: "",
  });
  // honeypot: hidden from people, so only bots fill it in
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState({});
  const [token, setToken] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const turnstile = useRef(null);

  const prefilledEmail = isAuthenticated ? user?.email || "" : "";
  const prefilledName = isAuthenticated
    ? user?.info?.client_name || user?.name || ""
    : "";

  useEffect(() => {
    if (isAuthenticated && user) {
      setFormData((prev) => ({
        ...prev,
        email: prefilledEmail || prev.email,
        firstName: prefilledName || prev.firstName,
      }));
    }
  }, [user, isAuthenticated, prefilledEmail, prefilledName]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const found = validateContact(formData);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (!token) {
      showAlert("error", "Please complete the verification check.");
      return;
    }

    setIsSubmitting(true);
    try {
      await sendMessage({
        email: formData.email.trim(),
        firstName: formData.firstName.trim(),
        subject: formData.subject.trim(),
        message: formData.message.trim(),
        turnstileToken: token,
        website,
      });
      setFormData({
        email: isAuthenticated ? formData.email : "",
        firstName: isAuthenticated ? formData.firstName : "",
        subject: "",
        message: "",
      });
      showAlert("success", "Message sent successfully");
    } catch (error) {
      console.error("Error sending message:", error);
      showAlert("error", errorMessage(error));
    } finally {
      // a token can only be used once, so get a fresh one for the next try
      setToken(null);
      turnstile.current?.reset();
      setIsSubmitting(false);
    }
  };

  const fieldError = (name) =>
    errors[name] ? (
      <span id={`${name}-error`} className="contact-us__error">
        {errors[name]}
      </span>
    ) : null;

  const describedBy = (name) => (errors[name] ? `${name}-error` : undefined);

  return (
    <div className="contact-us">
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: "10px",
          cursor: "pointer",
          marginBottom: "20px",
        }}
        onClick={() => navigate(-1)}
      >
        <GoBackSvg />
        <p>Go back</p>
      </div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="email">Email:</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            maxLength={LIMITS.email.max}
            placeholder="Enter your email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={describedBy("email")}
            disabled={Boolean(prefilledEmail)} // autofilled from the signed-in user
          />
          {fieldError("email")}
        </div>
        <div className="form-group">
          <label htmlFor="firstName">First Name:</label>
          <input
            type="text"
            id="firstName"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            required
            maxLength={LIMITS.firstName.max}
            placeholder="Enter your first name"
            autoComplete="given-name"
            aria-invalid={Boolean(errors.firstName)}
            aria-describedby={describedBy("firstName")}
            disabled={Boolean(prefilledName)} // autofilled from the signed-in user
          />
          {fieldError("firstName")}
        </div>
        <div className="form-group">
          <label htmlFor="subject">Subject:</label>
          <input
            type="text"
            id="subject"
            name="subject"
            value={formData.subject}
            onChange={handleChange}
            required
            maxLength={LIMITS.subject.max}
            placeholder="Enter subject"
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={describedBy("subject")}
          />
          {fieldError("subject")}
        </div>
        <div className="form-group">
          <label htmlFor="message">Message:</label>
          <textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            required
            maxLength={LIMITS.message.max}
            placeholder="Enter your message"
            aria-invalid={Boolean(errors.message)}
            aria-describedby={describedBy("message")}
          />
          {fieldError("message")}
        </div>

        {/* Honeypot. Kept off-screen rather than display:none, which some bots skip. */}
        <div className="contact-us__hp" aria-hidden="true">
          <label htmlFor="website">Leave this field empty</label>
          <input
            type="text"
            id="website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <Turnstile ref={turnstile} action="contact" onVerify={setToken} />

        <button type="submit" disabled={isSubmitting || !token}>
          {isSubmitting ? "Sending..." : "Submit"}
        </button>
      </form>
    </div>
  );
};

export default ContactUs;
