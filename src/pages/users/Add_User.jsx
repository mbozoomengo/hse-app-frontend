import React, { useState } from 'react';
import {
  TextField,
  Button,
  Box,
  Typography,
  Paper,
  Alert,
  Snackbar,
  Stack,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SaveAltIcon from '@mui/icons-material/SaveAlt';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import axios from 'axios';

const AddUser = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  const generateInvitationCode = async () => {
    try {
      const response = await axios.post(
        'http://localhost:5000/api/generate-invitation-code',
      );
      setCode(response.data.code);
      setSnackbarMessage(`Code généré : ${response.data.code}`);
      setSnackbarOpen(true);
    } catch (error) {
      setError('Erreur lors de la génération du code.');
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(code).then(() => {
      setSnackbarMessage('Code copié dans le presse-papier !');
      setSnackbarOpen(true);
    });
  };

  const handleSaveToFile = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'code_invitation.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSnackbarMessage('Code sauvegardé dans un fichier !');
    setSnackbarOpen(true);
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '100vh',
        bgcolor: '#f5f5f5',
        p: 2,
      }}
    >
      <Paper
        elevation={3}
        sx={{ p: 4, width: '100%', maxWidth: 500, borderRadius: 3 }}
      >
        <Typography variant='h5' textAlign='center' gutterBottom>
          Générer un code d'invitation
        </Typography>
        <Typography
          variant='body2'
          textAlign='center'
          color='text.secondary'
          sx={{ mb: 3 }}
        >
          Ce code est à transmettre à un utilisateur pour lui permettre
          de créer un compte.
        </Typography>

        <Button
          variant='contained'
          fullWidth
          onClick={generateInvitationCode}
          startIcon={<AutorenewIcon />}
          sx={{ mb: 3 }}
        >
          Générer le code
        </Button>

        {code && (
          <Box>
            <Box
              sx={{
                bgcolor: '#f0f0f0',
                border: '1px solid #ccc',
                p: 2,
                borderRadius: 2,
                textAlign: 'center',
                fontFamily: 'monospace',
                fontSize: '1.2rem',
              }}
            >
              {code}
            </Box>

            <Typography
              variant='body2'
              sx={{ mt: 1, mb: 2 }}
              color='text.secondary'
              textAlign='center'
            >
              Copiez ce code et envoyez-le à l’utilisateur concerné.
            </Typography>

            <Stack direction='row' spacing={2} justifyContent='center'>
              <Button
                variant='outlined'
                color='primary'
                onClick={handleCopyCode}
                startIcon={<ContentCopyIcon />}
              >
                Copier
              </Button>
              <Button
                variant='outlined'
                color='secondary'
                onClick={handleSaveToFile}
                startIcon={<SaveAltIcon />}
              >
                Sauvegarder
              </Button>
            </Stack>
          </Box>
        )}

        {error && (
          <Alert severity='error' sx={{ mt: 3 }}>
            {error}
          </Alert>
        )}
      </Paper>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbarOpen(false)}
          severity='success'
          variant='filled'
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default AddUser;
