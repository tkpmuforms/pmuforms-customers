import React, { createContext, useContext, useState } from "react";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

const SnackbarContext = createContext();

export const useSnackbar = () => useContext(SnackbarContext);

export const SnackbarProvider = ({ children }) => {
  const [alert, setAlert] = useState({
    open: false,
    type: "success",
    message: "",
    sticky: false,
  });

  // { sticky: true } keeps a message up until it's closed, for news the
  // person needs time to read
  const showAlert = (type, message, options = {}) => {
    setAlert({ open: true, type, message, sticky: !!options.sticky });
  };

  const handleClose = (_event, reason) => {
    if (alert.sticky && reason === "clickaway") return;
    setAlert({ ...alert, open: false });
  };

  return (
    <SnackbarContext.Provider value={{ showAlert }}>
      {children}
      <Snackbar
        open={alert.open}
        autoHideDuration={alert.sticky ? null : 3000}
        onClose={handleClose}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        sx={{ zIndex: 9999 }}
      >
        <Alert
          onClose={handleClose}
          severity={alert.type}
          sx={{ width: "100%", zIndex: 9999 }}
        >
          {alert.message}
        </Alert>
      </Snackbar>
    </SnackbarContext.Provider>
  );
};
