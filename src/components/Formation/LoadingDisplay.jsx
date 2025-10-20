  
// LoadingDisplay.jsx
import React from 'react';
import { Container, CircularProgress, LinearProgress, Typography, Button, Alert } from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export default function LoadingDisplay({ loading, loadingProgress, formationExists }) {
  const navigate = useNavigate();

  if (loading && !formationExists) {
    return (
      <Container maxWidth="md" sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress sx={{ mb: 2 }} />
        {loadingProgress < 100 && (
          <LinearProgress
            variant="determinate"
            value={loadingProgress}
            sx={{ mb: 2 }}
          />
        )}
        <Typography>Chargement des données de la formation...</Typography>
      </Container>
    );
  }

  if (!loading && !formationExists) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Formation introuvable ou erreur lors du chargement. Veuillez vérifier
          l'identifiant ou votre connexion.
        </Alert>
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
        >
          Retour
        </Button>
      </Container>
    );
  }

  return null; // If not loading and formation exists, render nothing (main component will render)
}