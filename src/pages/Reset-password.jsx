import React, { useState } from 'react';
import { 
  TextField, 
  Button, 
  Container, 
  Typography, 
  CircularProgress, 
  Box,
  Paper,
  InputAdornment,
  Alert,
  Snackbar,
  Link,
  Stepper,
  Step,
  StepLabel,
  IconButton
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import KeyIcon from '@mui/icons-material/Key';
import axios from 'axios';

const ResetPassword = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [email, setEmail] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [emailError, setEmailError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');
  
  const navigate = useNavigate();

  const steps = ['Request Reset', 'Verify Code', 'Create New Password'];

  const validateEmail = () => {
    if (!email) {
      setEmailError('Email is required');
      return false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Email is invalid');
      return false;
    } else {
      setEmailError('');
      return true;
    }
  };

  const validateCode = () => {
    if (!verificationCode) {
      setCodeError('Verification code is required');
      return false;
    } else if (verificationCode.length < 6) {
      setCodeError('Verification code must be at least 6 characters');
      return false;
    } else {
      setCodeError('');
      return true;
    }
  };

  const validatePasswords = () => {
    let isValid = true;
    
    if (!newPassword) {
      setPasswordError('Password is required');
      isValid = false;
    } else if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      isValid = false;
    } else {
      setPasswordError('');
    }
    
    if (newPassword !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match');
      isValid = false;
    } else {
      setConfirmPasswordError('');
    }
    
    return isValid;
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    
    if (!validateEmail()) return;
    
    setLoading(true);
    setError('');

    // Demo only - in a real app, this would call the API
    setTimeout(() => {
      setLoading(false);
      setSnackbarMessage('If the email exists in our system, you will receive a verification code shortly.');
      setSnackbarSeverity('info');
      setSnackbarOpen(true);
      setActiveStep(1);
    }, 1500);
    
    /* In a real app, you would use something like:
    try {
      await axios.post('http://localhost:5000/api/request-reset', { email });
      setActiveStep(1);
      setSnackbarMessage('If the email exists in our system, you will receive a verification code shortly.');
      setSnackbarSeverity('info');
      setSnackbarOpen(true);
    } catch (error) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
    */
  };

  const handleVerifyCode = async (e) => {
    e.preventDefault();
    
    if (!validateCode()) return;
    
    setLoading(true);
    setError('');

    // Demo only - in a real app, this would call the API
    setTimeout(() => {
      setLoading(false);
      setActiveStep(2);
    }, 1500);
    
    /* In a real app:
    try {
      await axios.post('http://localhost:5000/api/verify-code', { 
        email, 
        code: verificationCode 
      });
      setActiveStep(2);
    } catch (error) {
      setError('Invalid or expired verification code');
    } finally {
      setLoading(false);
    }
    */
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    if (!validatePasswords()) return;
    
    setLoading(true);
    setError('');

    // Demo only - in a real app, this would call the API
    setTimeout(() => {
      setLoading(false);
      setSnackbarMessage('Password reset successful! You can now log in with your new password.');
      setSnackbarSeverity('success');
      setSnackbarOpen(true);
      
      // Redirect to login after a short delay
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    }, 1500);
    
    /* In a real app:
    try {
      await axios.post('http://localhost:5000/api/reset-password', {
        email,
        code: verificationCode,
        newPassword
      });
      
      setSnackbarMessage('Password reset successful! You can now log in with your new password.');
      setSnackbarSeverity('success');
      setSnackbarOpen(true);
      
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error) {
      setError('Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
    */
  };

  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Box component="form" onSubmit={handleRequestReset} noValidate>
            <Typography variant="body1" mb={2}>
              Enter your email address, and we'll send you a verification code to reset your password.
            </Typography>
            
            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email Address"
              name="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!emailError}
              helperText={emailError}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailOutlinedIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
            
            <Box sx={{ position: 'relative', mt: 3 }}>
              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                sx={{ 
                  mt: 1, 
                  mb: 2,
                  py: 1.5,
                  borderRadius: 1,
                  textTransform: 'none',
                  fontSize: '1rem'
                }}
              >
                Send Verification Code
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
          </Box>
        );
      
      case 1:
        return (
          <Box component="form" onSubmit={handleVerifyCode} noValidate>
            <Typography variant="body1" mb={2}>
              Enter the verification code sent to your email address.
            </Typography>
            
            <TextField
              margin="normal"
              required
              fullWidth
              id="verificationCode"
              label="Verification Code"
              name="verificationCode"
              autoFocus
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              error={!!codeError}
              helperText={codeError}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <KeyIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
              <Button
                onClick={() => setActiveStep(0)}
                variant="outlined"
                sx={{ 
                  py: 1.5,
                  px: 3,
                  borderRadius: 1,
                  textTransform: 'none'
                }}
              >
                Back
              </Button>
              
              <Box sx={{ position: 'relative' }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                  sx={{ 
                    py: 1.5,
                    px: 3,
                    borderRadius: 1,
                    textTransform: 'none'
                  }}
                >
                  Verify Code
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
            </Box>
          </Box>
        );
      
      case 2:
        return (
          <Box component="form" onSubmit={handleResetPassword} noValidate>
            <Typography variant="body1" mb={2}>
              Create a new password for your account.
            </Typography>
            
            <TextField
              margin="normal"
              required
              fullWidth
              name="              newPassword"
              label="New Password"
              type={showPassword ? 'text' : 'password'}
              id="newPassword"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={!!passwordError}
              helperText={passwordError}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlinedIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <TextField
              margin="normal"
              required
              fullWidth
              name="confirmPassword"
              label="Confirm Password"
              type={showConfirmPassword ? 'text' : 'password'}
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={!!confirmPasswordError}
              helperText={confirmPasswordError}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockResetOutlinedIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                    >
                      {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
              <Button
                onClick={() => setActiveStep(1)}
                variant="outlined"
                sx={{
                  py: 1.5,
                  px: 3,
                  borderRadius: 1,
                  textTransform: 'none',
                }}
              >
                Back
              </Button>

              <Box sx={{ position: 'relative' }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                  sx={{
                    py: 1.5,
                    px: 3,
                    borderRadius: 1,
                    textTransform: 'none',
                  }}
                >
                  Reset Password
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
            </Box>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Paper sx={{ padding: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Typography component="h1" variant="h5">
          Reset Password
        </Typography>

        <Stepper activeStep={activeStep} sx={{ width: '100%', mt: 2 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Box sx={{ width: '100%', mt: 2 }}>
          {renderStepContent(activeStep)}
        </Box>

        {error && (
          <Alert sx={{ mt: 2 }} severity="error">
            {error}
          </Alert>
        )}

        <Snackbar
          open={snackbarOpen}
          autoHideDuration={6000}
          onClose={handleSnackbarClose}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert onClose={handleSnackbarClose} severity={snackbarSeverity} sx={{ width: '100%' }}>
            {snackbarMessage}
          </Alert>
        </Snackbar>
      </Paper>
    </Container>
  );
};

export default ResetPassword;
