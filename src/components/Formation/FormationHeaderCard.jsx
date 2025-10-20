  
// FormationHeaderCard.jsx
import React from 'react';
import { Paper, Box, Typography, Chip, Grid } from '@mui/material';
import { Person as PersonIcon, CalendarMonth as CalendarIcon, Assessment as AssessmentIcon } from '@mui/icons-material';

export default function FormationHeaderCard({ formation, formateurs, globalTaux, formatDate }) {
  if (!formation) return null;

  return (
    <Paper
      elevation={3}
      sx={{
        mb: 4,
        p: 3,
        borderRadius: 2,
        background: 'linear-gradient(to right, #f5f7fa, #e4e8f0)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2,
        }}
      >
        <Typography variant="h4" fontWeight="bold" color="primary.main">
          {formation.nom}
        </Typography>
        <Chip
          label={formation.statut}
          color={
            formation.statut === 'Terminé'
              ? 'success'
              : formation.statut === 'En cours'
              ? 'info'
              : 'warning'
          }
          sx={{ fontWeight: 'bold' }}
        />
      </Box>
      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Box display="flex" alignItems="center">
            <PersonIcon sx={{ mr: 1, color: 'action.active' }} />
            <Typography>
              <strong>Formateur :</strong>{' '}
              {formateurs.find((f) => f.id === formation.formateurId)?.nom || 'N/D'}
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} md={4}>
          <Box display="flex" alignItems="center">
            <CalendarIcon sx={{ mr: 1, color: 'action.active' }} />
            <Typography>
              <strong>Période :</strong> {formatDate(formation.date_debut)} –{' '}
              {formatDate(formation.date_fin)}
            </Typography>
          </Box>
        </Grid>
        <Grid item xs={12} md={4}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <AssessmentIcon color="primary" sx={{ mr: 1 }} />
            <Typography variant="body1">
              <strong>Taux global:</strong> {globalTaux}%
            </Typography>
          </Box>
        </Grid>
      </Grid>
    </Paper>
  );
}