// src/pages/Profile.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Container,
  Paper,
  Box,
  Button,
  Avatar,
  navigate,
  Typography,
  useTheme,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
    const navigate = useNavigate();
  const theme = useTheme();
  const userId = localStorage.getItem('userId');
  const token = localStorage.getItem('token');
  const [user, setUser] = useState(null);

  useEffect(() => {
    axios
      .get(`http://localhost:5000/api/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setUser(res.data))
      .catch((err) => console.error(err));
  }, [userId, token]);

  if (!user) return <Typography>Chargement…</Typography>;

  // Calcul des initiales (max. 2 lettres)
  const initials = user.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <Container component='main' maxWidth='sm'>
      <Paper sx={{ mt: 4, p: 4 }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Avatar
            sx={{
              width: 80,
              height: 80,
              bgcolor: theme.palette.primary.main,
              fontSize: '2rem',
            }}
          >
            {initials}
          </Avatar>
          <Typography variant='h5' mt={2}>
            {user.name}
          </Typography>
          <Typography variant='body1' color='text.secondary'>
            {user.email}
          </Typography>
        </Box>
        {/* Ici vous pouvez ajouter un formulaire d’édition du profil, etc. */}
      </Paper>
   
      <Button
        variant='outlined'
        fullWidth
        sx={{ mt: 3 }}
        onClick={() => navigate('/change-password')}
      >
        Modifier mot de passe
      </Button>
    </Container>
  );
};

export default Profile;
