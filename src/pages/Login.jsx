import React, { useState } from 'react';
import {
  TextField,
  Button,
  Box,
  Typography,
  Container,
  Paper,
  CircularProgress,
  IconButton,
  InputAdornment,
  Alert,
  Snackbar,
  Link,
  useTheme, // Import useTheme
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import axios from 'axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const navigate = useNavigate();
  const theme = useTheme(); // Hook pour accéder au thème

  const validateForm = () => {
    let isValid = true;

    // Email validation
    if (!email) {
      setEmailError('Email is required');
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Email is invalid');
      isValid = false;
    } else {
      setEmailError('');
    }

    // Password validation
    if (!password) {
      setPasswordError('Password is required');
      isValid = false;
    } else {
      setPasswordError('');
    }

    return isValid;
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
   const response = await axios.post(
     `${process.env.REACT_APP_API_URL}/api/login`,
     {
       email,
       password,
     },
   );



      setLoading(false);

      // Vérifiez que la réponse contient le rôle et le token
      if (response.data.userId) {
        localStorage.setItem('userId', response.data.userId);
        localStorage.setItem('userName', response.data.name || '');
        localStorage.setItem('role', response.data.role); // Stockage du rôle
      }

      if (response.data.token) {
        localStorage.setItem('token', response.data.token); // Stockage du token JWT
      }

      setSnackbarMessage('Login successful! Redirecting...');
      setSnackbarOpen(true);

      // Redirection après un message de succès
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000); // Augmenter le délai ici si nécessaire
    } catch (err) {
      setLoading(false);

      if (err.response) {
        setError(err.response.data.message || 'Login failed');
      } else if (err.code === 'ECONNABORTED') {
        setError('Request timeout. Please try again.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    }
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  return (
    <Container component='main' maxWidth='xs'>
      {' '}
      {/* Use component="main" for semantic correctness */}
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper
          variant='outlined' // Use outlined variant for border
          sx={{
            padding: 4,
            width: '100%',
            // borderRadius: 2, // Remove explicit border radius to use theme default (8px)
            // elevation: 3 // Remove explicit elevation to use theme default (0) or variant="outlined" style
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              mb: 3,
            }}
          >
            <LockOutlinedIcon
              sx={{
                fontSize: 40,
                color: 'primary.main',
                p: 1,
                borderRadius: '50%',
                bgcolor: theme.palette.primary.light, // Use theme palette
                mb: 1,
              }}
            />
            <Typography component='h1' variant='h5' fontWeight='bold'>
              Sign In
            </Typography>
            <Typography
              variant='body2'
              color='text.secondary'
              textAlign='center'
              mt={1}
            >
              Enter your credentials to access your account
            </Typography>
          </Box>

          {error && (
            <Alert severity='error' sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component='form' onSubmit={handleLogin} noValidate>
            <TextField
              margin='normal'
              required
              fullWidth
              id='email'
              label='Email Address'
              name='email'
              autoComplete='email'
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!emailError}
              helperText={emailError}
              InputProps={{
                startAdornment: (
                  <InputAdornment position='start'>
                    <EmailOutlinedIcon color='action' />
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              margin='normal'
              required
              fullWidth
              name='password'
              label='Password'
              type={showPassword ? 'text' : 'password'}
              id='password'
              autoComplete='current-password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={!!passwordError}
              helperText={passwordError}
              InputProps={{
                startAdornment: (
                  <InputAdornment position='start'>
                    <LockOutlinedIcon color='action' />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position='end'>
                    <IconButton
                      aria-label='toggle password visibility'
                      onClick={() => setShowPassword(!showPassword)}
                      edge='end'
                    >
                      {showPassword ? (
                        <VisibilityOffIcon />
                      ) : (
                        <VisibilityIcon />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

             <Box sx={{ textAlign: 'right', mt: 1 }}>
              <Link
                component='button'
                variant='body2'
                onClick={() => navigate('/change-password')}
                underline='hover'
              >
                Forgot password?
              </Link>
            </Box> 

            <Box sx={{ position: 'relative', mt: 2 }}>
              <Button
                type='submit'
                fullWidth
                variant='contained'
                size='large' // Use theme's defined sizes
                disabled={loading}
                sx={{
                  mt: 1,
                  mb: 2,
                  // Removed explicit py, borderRadius, textTransform, fontSize to rely on theme
                }}
              >
                Sign In
              </Button>
              {loading && (
                <CircularProgress
                  size={24}
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    marginTop: '-12px',
                    marginLeft: '-12px',
                  }}
                />
              )}
            </Box>

            <Box sx={{ textAlign: 'center', mt: 2 }}>
              <Typography variant='body2' display='inline'>
                Pas de compte?{' '}
              </Typography>
              <Link
                component='button'
                variant='body2'
                onClick={() => navigate('/validate')}
                fontWeight='medium'
                underline='hover'
              >
                Entrez un code d'invitation
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleSnackbarClose}
          severity='success'
          sx={{ width: '100%' }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Login;
