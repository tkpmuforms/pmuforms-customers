import { Alert, Checkbox, CircularProgress } from "@mui/material";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { GoBackSvg } from "../../assets/svgs/DashboardSvg";
import { useSnackbar } from "../../context/SnackbarContext";
import { ROUTE_PATHS } from "../../routes/routes";
import { bookAppointment, getArtistServices } from "../../services/services";
import {
  isNotTakingBookings,
  notTakingBookingsMessage,
} from "../../utils/bookingErrors";
import "./bookAppointment.scss";

dayjs.extend(utc);
dayjs.extend(timezone);

const BookAppointment = () => {
  const param = useParams();
  const artistId = param?.artistId || localStorage?.getItem("artistId");
  const businessUri = localStorage?.getItem("businessUri");
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [appointmentDate, setAppointmentDate] = useState(
    dayjs().tz(dayjs.tz.guess()).startOf("day")
  );
  const [loading, setLoading] = useState(false);
  const [fetchingServices, setFetchingServices] = useState(true);
  // the artist isn't taking new online bookings: shown on the page, calmly
  const [notTakingBookings, setNotTakingBookings] = useState("");
  const { showAlert } = useSnackbar();

  const userTimezone = dayjs.tz.guess();

  useEffect(() => {
    const fetchInitialData = async () => {
      setFetchingServices(true);
      try {
        const res = await getArtistServices(artistId);
        if (res?.services) {
          setServices(res.services);
        }
      } catch (error) {
        console.error("Error fetching services:", error);
        if (showAlert) showAlert("error", "Failed to load services");
      } finally {
        setFetchingServices(false);
      }
    };

    fetchInitialData();
  }, []);

  const handleServiceChange = (service) => {
    if (!service) return;

    setSelectedServices((prevSelected) =>
      prevSelected?.includes(service)
        ? prevSelected.filter((s) => s !== service)
        : [...(prevSelected || []), service]
    );
  };

  const handleContinue = async (e) => {
    if (e) e.preventDefault();

    if (!appointmentDate) {
      showAlert("error", "Please select an appointment date.");
      return;
    }
    if ((selectedServices?.length || 0) === 0) {
      showAlert("error", "Please select at least one service.");
      return;
    }

    const utcAppointmentDate = dayjs(appointmentDate)
      .tz(userTimezone)
      .utc()
      .toISOString();

    const appointment = {
      appointmentDate: utcAppointmentDate,
      artistId: artistId,
      services: selectedServices?.map((service) => service?.id) || [],
    };

    try {
      setLoading(true);
      await bookAppointment(appointment).then((res) => {
        navigate(
          ROUTE_PATHS.DYNAMIC_FORMS.replace(
            ":businessUri",
            businessUri
          ).replace(":appointmentId", res?.appointment?.id)
        );
      });
    } catch (error) {
      if (isNotTakingBookings(error)) {
        setNotTakingBookings(notTakingBookingsMessage(error));
        return;
      }
      showAlert("error", "Error creating the appointment");
      console.error("Error creating the appointment:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div>
        <div className="header-container">
          <div
            className="go-back"
            onClick={(e) => {
              if (e) e.preventDefault();
              navigate(-1);
            }}
          >
            <GoBackSvg />
            <p>Go back to dashboard</p>
          </div>
        </div>

        <div className="book-appointment-page">
          <h1>Fill Out a New Form</h1>
          <p className="description">
            Important: Don't wait until the day of your appointment. Some of
            this information must be filled out a few days in advance.
          </p>

          {notTakingBookings && (
            <Alert
              severity="info"
              role="status"
              sx={{ textAlign: "left", marginBottom: "24px" }}
            >
              {notTakingBookings}
            </Alert>
          )}

          {fetchingServices ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <CircularProgress size={50} style={{ color: "#8e2d8e" }} />
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                if (e) e.preventDefault();
                handleContinue(e);
              }}
            >
              <div className="form-group">
                <p htmlFor="appointment-date">
                  What's the date of your upcoming appointment(s)?*
                </p>
                <div className="date-picker">
                  <DatePicker
                    value={appointmentDate}
                    shouldDisableDate={(date) =>
                      date
                        ?.startOf("day")
                        ?.isBefore(dayjs().tz(userTimezone).startOf("day"))
                    }
                    onChange={(newValue) => setAppointmentDate(newValue)}
                    slotProps={{
                      openPickerIcon: { fontSize: "small" },
                      openPickerButton: { color: "secondary" },
                      textField: {
                        variant: "outlined",
                        color: "secondary",
                        fullWidth: true,
                        size: "small",
                        sx: {
                          "& .MuiInputBase-root": {
                            border: "none",
                            borderRadius: "8px",
                            backgroundColor: "#f8f8f8",
                            boxShadow: "none",
                            padding: "5px 10px",
                          },
                          "& .MuiOutlinedInput-notchedOutline": {
                            border: "none",
                          },
                        },
                      },
                    }}
                    fullWidth
                  />
                </div>
              </div>

              <div className="form-group">
                <p>
                  Select services that you will be getting at your upcoming
                  appointment(s)*
                </p>
                <div className="services-list">
                  {services?.map((service) =>
                    service ? (
                      <div key={service?.id} className="checkbox-item">
                        <Checkbox
                          sx={{
                            color: "#800080",
                            "&.Mui-checked": {
                              color: "#800080",
                            },
                            "& .MuiSvgIcon-root": {
                              fontSize: 20,
                              borderRadius: "4px",
                            },
                          }}
                          checked={selectedServices?.includes(service) || false}
                          onChange={() => handleServiceChange(service)}
                        />
                        <label onClick={() => handleServiceChange(service)}>
                          {service?.service || "Service"}
                        </label>
                      </div>
                    ) : null
                  )}
                </div>
              </div>

              <div className="alert-box">
                <p>
                  If you have multiple appointments on the same day, select all
                  the services for the appointments on that day.
                </p>
              </div>

              <div className="button-group">
                <button
                  type="button"
                  className="go-back-button"
                  onClick={(e) => {
                    if (e) e.preventDefault();
                    navigate(-1);
                  }}
                >
                  Go Back
                </button>
                <button
                  type="submit"
                  className="continue-button"
                  disabled={loading || !!notTakingBookings}
                >
                  {loading ? "Processing..." : "Continue"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </LocalizationProvider>
  );
};

export default BookAppointment;
