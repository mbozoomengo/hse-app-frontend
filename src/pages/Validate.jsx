import React, { useState } from 'react';
import {
  TextField,
  Button,
  Box,
  Typography,
  Paper,
  Alert,
  Snackbar,
  Link,
} from '@mui/material';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Validation = () => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [isCodeValid, setIsCodeValid] = useState(false);
  const navigate = useNavigate();

  const handleValidation = async (e) => {
    e.preventDefault();

    if (!code) {
      setError('Code is required');
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/validate-invitation-code`,
        { code },
      );

      if (response.data.message === 'Code validé') {
        setSnackbarMessage(
          'Code validated successfully! You can now create your account.',
        );
        setSnackbarOpen(true);
        setIsCodeValid(true);
        localStorage.setItem('isCodeValid', 'true');
      }
    } catch (error) {
      setError('Invalid or already used invitation code.');
      console.error('Validation error:', error);
    }
  };

  const handleCreateAccount = () => {
    if (isCodeValid) {
      console.log('Navigating to /register');
      navigate('/register');
    } else {
      console.log('Cannot navigate: code is not valid');
    }
  };

  const handleGoToLogin = () => {
    console.log('Navigating to /login');
    navigate('/login');
  };

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
      }}
    >
      <Paper sx={{ padding: 4, width: '400px', borderRadius: 2 }}>
        <Typography variant='h5' sx={{ mb: 2, textAlign: 'center' }}>
          Entrez un code d'invitation
        </Typography>
        {error && (
          <Alert severity='error' sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Box component='form' onSubmit={handleValidation} noValidate>
          <TextField
            label='Invitation Code'
            fullWidth
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError('');
            }}
            sx={{ mb: 2 }}
          />

          <Button
            type='submit'
            fullWidth
            variant='contained'
            disabled={isCodeValid}
            sx={{ mb: 2 }}
          >
            Validate Code
          </Button>

          <Button
            type='button'
            fullWidth
            variant='contained'
            disabled={!isCodeValid}
            onClick={handleCreateAccount}
          >
            Create Account
          </Button>
        </Box>

        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Typography variant='body2'>
            Vous avez déjà un compte ?{' '}
            <Link
              component='button'
              variant='body2'
              onClick={handleGoToLogin}
              sx={{ color: 'primary.main', fontWeight: 500 }}
            >
              Connectez-vous
            </Link>
          </Typography>
        </Box>
      </Paper>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity='success'>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Validation;
