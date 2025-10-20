  
// NoSeancesDisplay.jsx
import React from 'react';
import { Paper, Typography, Button } from '@mui/material';
import { School as SchoolIcon, Add as AddIcon } from '@mui/icons-material';

export default function NoSeancesDisplay({ formationStatus, onAddFirstSeance }) {
  return (
    <Paper
      elevation={1}
      sx={{
        p: 4,
        textAlign: 'center',
        borderRadius: 2,
        bgcolor: 'grey.50',
      }}
    >
      <SchoolIcon sx={{ fontSize: 60, color: 'grey.400', mb: 2 }} />
      <Typography variant="h6" color="text.secondary">
        Aucune séance enregistrée
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Ajoutez une première séance pour démarrer le suivi de la formation.
      </Typography>
      {formationStatus !== 'Terminé' && (
        <Button
          variant="outlined"
          startIcon={<AddIcon />}
          onClick={onAddFirstSeance}
        >
          Ajouter une séance
        </Button>
      )}
    </Paper>
  );
}