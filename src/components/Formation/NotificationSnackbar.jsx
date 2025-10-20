  
// NotificationSnackbar.jsx
import React from 'react';
import { Snackbar, Alert } from '@mui/material';


export default function NotificationSnackbar({ notif, onClose }) {
  return (
    <Snackbar
      open={!!notif.message}
      autoHideDuration={6000}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Alert
        severity={notif.type || 'info'}
        variant="filled"
        onClose={onClose}
        sx={{ width: '100%' }}
      >
        {notif.message}
      </Alert>
    </Snackbar>
  );
}