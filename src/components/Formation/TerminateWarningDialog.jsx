 
// TerminateWarningDialog.jsx
import React from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button
} from '@mui/material';

export default function TerminateWarningDialog({ open, onCancel, onFinalTerminate, isSubmitting }) {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle sx={{ bgcolor: 'warning.main', color: 'white' }}>
        ⚠️ Attention !
      </DialogTitle>
      <DialogContent sx={{ pt: 2 }}> {/* Add padding top as in original */}
        <DialogContentText>
          Une fois la formation terminée :<br />
          • Les séances ne pourront plus être modifiées ni supprimées.<br />
          • Aucune nouvelle séance ne pourra être ajoutée.<br />
          Êtes-vous sûr de vouloir continuer ?
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel} disabled={isSubmitting}>Annuler</Button>
        <Button
          variant="contained"
          color="error"
          onClick={onFinalTerminate}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Finalisation...' : 'Terminer définitivement'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}