// src/pages/ChangePassword.jsx
import React, { useState } from 'react';
import axios from 'axios';
import {
  Container,
  Paper,
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  Snackbar,
  CircularProgress,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';

const ChangePassword = () => {
  const userId = localStorage.getItem('userId');
  const token = localStorage.getItem('token');
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPwd !== confirmPwd) {
      setError('Les nouveaux mots de passe ne correspondent pas');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axios.patch(
        `http://localhost:5000/api/users/${userId}/password`,
        { oldPassword: oldPwd, newPassword: newPwd },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setSuccess(res.data.message);
      setOldPwd('');
      setNewPwd('');
      setConfirmPwd('');
      // Optionnel : rediriger ou déconnecter
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur inconnue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth='sm'>
      <Paper sx={{ mt: 4, p: 4 }}>
        <Typography variant='h6' mb={2}>
          Modifier mon mot de passe
        </Typography>
        <Box component='form' onSubmit={handleSubmit}>
          {error && (
            <Alert severity='error' sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity='success' sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}
          <TextField
            type='password'
            label='Ancien mot de passe'
            fullWidth
            required
            value={oldPwd}
            onChange={(e) => setOldPwd(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            type='password'
            label='Nouveau mot de passe'
            fullWidth
            required
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            type='password'
            label='Confirmer le mot de passe'
            fullWidth
            required
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            sx={{ mb: 3 }}
          />
          <Box sx={{ position: 'relative' }}>
            <Button
              type='submit'
              variant='contained'
              fullWidth
              disabled={loading}
            >
              Valider
            </Button>
            {loading && (
              <CircularProgress
                size={24}
                sx={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  mt: '-12px',
                  ml: '-12px',
                }}
              />
            )}
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default ChangePassword;
