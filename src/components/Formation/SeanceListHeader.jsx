  
// SeanceListHeader.jsx
import React from 'react';
import { Box, Typography, Button } from '@mui/material';
import { School as SchoolIcon, Add as AddIcon, ExpandLess as ExpandLessIcon } from '@mui/icons-material';

export default function SeanceListHeader({
  seanceCount,
  formationStatus,
  showAddForm,
  onToggleAddForm,
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        mb: 3,
      }}
    >
      <Typography variant="h5" fontWeight="medium" color="text.primary">
        <SchoolIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
        Séances ({seanceCount})
      </Typography>
      {formationStatus !== 'Terminé' && (
        <Button
          variant="contained"
          startIcon={showAddForm ? <ExpandLessIcon /> : <AddIcon />}
          onClick={onToggleAddForm}
          color={showAddForm ? 'secondary' : 'primary'}
        >
          {showAddForm ? 'Masquer le formulaire' : 'Ajouter une séance'}
        </Button>
      )}
    </Box>
  );
}