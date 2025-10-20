  
// FormationSummaryAndActions.jsx
import React from 'react';
import { Paper, Box, Typography, Chip, Stack, Button } from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { ArrowBack as ArrowBackIcon, Check as CheckIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export default function FormationSummaryAndActions({
  seanceCount,
  globalTaux,
  formationStatus,
  isSubmitting,
  onTerminateFormation,
  getTauxColor,
  onExportPdf,
}) {
  const navigate = useNavigate();

  return (
    <Paper elevation={2} sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50' }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant='h6' gutterBottom>
            Résumé de la formation
          </Typography>
          <Typography variant='body1'>
            <strong>Nombre de séances:</strong> {seanceCount}
          </Typography>
          <Typography variant='body1'>
            <strong>Taux de participation global:</strong>{' '}
            <Chip
              label={`${globalTaux}%`}
              size='small'
              sx={{
                fontWeight: 'bold',
                bgcolor: getTauxColor(globalTaux),
                color: 'white',
              }}
            />
          </Typography>
        </Box>
        <Stack direction='row' spacing={2}>
          <Button
            variant='outlined'
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate(-1)}
          >
            Retour
          </Button>
          <Button
            variant='outlined'
            startIcon={<PictureAsPdfIcon />}
            onClick={onExportPdf}
            sx={{
              borderColor: '#d32f2f',
              color: '#d32f2f',
              '&:hover': {
                borderColor: '#b71c1c',
                backgroundColor: 'rgba(211, 47, 47, 0.04)',
              },
            }}
          >
            Exporter rapport en PDF
          </Button>
          {formationStatus !== 'Terminé' && (
            <Button
              variant='contained'
              color='error'
              onClick={onTerminateFormation}
              disabled={seanceCount === 0 || isSubmitting}
              startIcon={<CheckIcon />}
            >
              Terminer la formation
            </Button>
          )}
        </Stack>
      </Box>
    </Paper>
  );
}

