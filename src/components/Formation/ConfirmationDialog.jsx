  
// ConfirmationDialog.jsx
import React from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button
} from '@mui/material';

export default function ConfirmationDialog({ openData, onCancel, isSubmitting }) {
  // openData is expected to be an object like { title, message, action } or false
  if (!openData) return null;

  return (
    <Dialog open={!!openData} onClose={onCancel}>
      <DialogTitle>{openData.title || 'Confirmation'}</DialogTitle>
      <DialogContent>
        <DialogContentText>{openData.message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={isSubmitting}>Annuler</Button>
        <Button
          variant="contained"
          onClick={() => {
            if (openData.action) openData.action();
          }}
          color="primary"
          disabled={isSubmitting}
        >
          {isSubmitting? 'Confirmation...' : 'Confirmer'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}