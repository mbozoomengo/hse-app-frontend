import React from 'react';
import { Paper, Box, Typography, Chip, Grid, Alert } from '@mui/material';
import {
  Assessment as AssessmentIcon,
  Person as PersonIcon,
  CalendarMonth as CalendarIcon,
} from '@mui/icons-material';

const FormationHeader = ({ formation, formateurs, globalTaux }) => {
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <>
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
          <Typography variant='h4' fontWeight='bold' color='primary.main'>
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
            <Box display='flex' alignItems='center'>
              <PersonIcon sx={{ mr: 1, color: 'action.active' }} />
              <Typography>
                <strong>Formateur :</strong>{' '}
                {formateurs.find((f) => f.id === formation.formateurId)?.nom ||
                  'N/D'}
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box display='flex' alignItems='center'>
              <CalendarIcon sx={{ mr: 1, color: 'action.active' }} />
              <Typography>
                <strong>Période :</strong> {formatDate(formation.date_debut)} –{' '}
                {formatDate(formation.date_fin)}
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <AssessmentIcon color='primary' sx={{ mr: 1 }} />
              <Typography variant='body1'>
                <strong>Taux global:</strong> {globalTaux}%
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {formation.statut === 'Terminé' && (
        <Alert severity='info' variant='filled' sx={{ mb: 4, borderRadius: 2 }}>
          La formation est terminée. Toute modification ou ajout de département
          est désactivé.
        </Alert>
      )}
    </>
  );
};

export default FormationHeader;
