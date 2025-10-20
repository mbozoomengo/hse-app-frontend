// src/pages/Formations/FormationCreate.jsx
import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Divider,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Snackbar,
  Alert,
  Grid,
  CircularProgress,
  FormHelperText,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  Stack,
  Container,
  useTheme,
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
} from '@mui/material';
import {
  Save as SaveIcon,
  ArrowBack as ArrowBackIcon,
  ArrowForward as ArrowForwardIcon,
  School as SchoolIcon,
  Event as EventIcon,
  Person as PersonIcon,
  Description as DescriptionIcon,
  Cancel as CancelIcon,
  Edit as EditIcon,
  Done as DoneIcon,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export default function FormationCreate() {
  const navigate = useNavigate();
  const theme = useTheme();

  // États du formulaire
  const [nom, setNom] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [sujet, setSujet] = useState('');
  const [formateurId, setFormateurId] = useState('');

  // Validation
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // UI
  const [formateurs, setFormateurs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingFormateurs, setFetchingFormateurs] = useState(true);
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Fetch formateurs
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:5000/api/personnels', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Chargement formateurs impossible');
        const data = await res.json();
        setFormateurs(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message);
      } finally {
        setFetchingFormateurs(false);
      }
    })();
  }, [navigate]);

  const handleBlur = (field) => setTouched({ ...touched, [field]: true });

  const validateForm = () => {
    const newErrors = {};
    if (!nom.trim()) newErrors.nom = 'Le nom est requis';
    if (!dateDebut) newErrors.dateDebut = 'La date de début est requise';
    if (!dateFin) newErrors.dateFin = 'La date de fin est requise';
    if (dateDebut && dateFin && dateFin < dateDebut)
      newErrors.dateFin = 'La date de fin doit être ≥ date de début';
    if (!sujet.trim()) newErrors.sujet = 'La description est requise';
    if (!formateurId)
      newErrors.formateurId = 'Veuillez sélectionner un formateur';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    setTouched({
      nom: true,
      dateDebut: true,
      dateFin: true,
      sujet: true,
      formateurId: true,
    });
    if (!validateForm()) {
      setError('Veuillez corriger les erreurs');
      return;
    }
    setActiveStep(1);
  };

  const handleBack = () => setActiveStep(0);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/formations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nom,
          date_debut: dateDebut,
          date_fin: dateFin,
          sujet,
          formateurId,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Erreur création');
      }
      setSuccess('Formation créée avec succès');
      setTimeout(() => navigate('/formation-list'), 1000);
    } catch (err) {
      setError(err.message);
      setActiveStep(0);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (d) => {
    if (!d) return 'Non spécifiée';
    return new Date(d).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <Container maxWidth='md' sx={{ py: 4 }}>
      <Card elevation={4} sx={{ borderRadius: 2 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
          <Box display='flex' alignItems='center' mb={3}>
            <Avatar sx={{ bgcolor: theme.palette.primary.main, mr: 2 }}>
              <SchoolIcon />
            </Avatar>
            <Typography variant='h5'>Créer une formation</Typography>
          </Box>
          <Divider sx={{ mb: 3 }} />
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            <Step>
              <StepLabel>Infos</StepLabel>
            </Step>
            <Step>
              <StepLabel>Confirmation</StepLabel>
            </Step>
          </Stepper>

          {fetchingFormateurs ? (
            <Box display='flex' justifyContent='center'>
              <CircularProgress />
            </Box>
          ) : activeStep === 0 ? (
            // Étape 1
            <Box component='form' noValidate>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    label='Nom de la formation'
                    fullWidth
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    onBlur={() => handleBlur('nom')}
                    error={touched.nom && !!errors.nom}
                    helperText={touched.nom && errors.nom}
                    InputProps={{
                      startAdornment: <SchoolIcon sx={{ mr: 1 }} />,
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label='Date de début'
                    type='date'
                    fullWidth
                    required
                    InputLabelProps={{ shrink: true }}
                    value={dateDebut}
                    onChange={(e) => setDateDebut(e.target.value)}
                    onBlur={() => handleBlur('dateDebut')}
                    error={touched.dateDebut && !!errors.dateDebut}
                    helperText={touched.dateDebut && errors.dateDebut}
                    InputProps={{
                      startAdornment: <EventIcon sx={{ mr: 1 }} />,
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label='Date de fin'
                    type='date'
                    fullWidth
                    required
                    InputLabelProps={{ shrink: true }}
                    value={dateFin}
                    onChange={(e) => setDateFin(e.target.value)}
                    onBlur={() => handleBlur('dateFin')}
                    error={touched.dateFin && !!errors.dateFin}
                    helperText={touched.dateFin && errors.dateFin}
                    InputProps={{
                      startAdornment: <EventIcon sx={{ mr: 1 }} />,
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControl
                    fullWidth
                    required
                    error={touched.formateurId && !!errors.formateurId}
                  >
                    <InputLabel id='formateur-label'>Formateur</InputLabel>
                    <Select
                      labelId='formateur-label'
                      value={formateurId}
                      label='Formateur'
                      onChange={(e) => setFormateurId(e.target.value)}
                      onBlur={() => handleBlur('formateurId')}
                      startAdornment={<PersonIcon sx={{ mr: 1 }} />}
                    >
                      {formateurs.map((f) => (
                        <MenuItem key={f.id} value={f.id}>
                          {f.nom}
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText>
                      {touched.formateurId && errors.formateurId}
                    </FormHelperText>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label='Description'
                    multiline
                    rows={4}
                    fullWidth
                    required
                    value={sujet}
                    onChange={(e) => setSujet(e.target.value)}
                    onBlur={() => handleBlur('sujet')}
                    error={touched.sujet && !!errors.sujet}
                    helperText={touched.sujet && errors.sujet}
                    InputProps={{
                      startAdornment: <DescriptionIcon sx={{ mr: 1, mt: 1 }} />,
                    }}
                  />
                </Grid>
              </Grid>
              <Box
                display='flex'
                justifyContent='space-between'
                mt={4}
                pt={2}
                borderTop={`1px solid ${theme.palette.divider}`}
              >
                <Button
                  variant='outlined'
                  startIcon={<ArrowBackIcon />}
                  onClick={() => navigate(-1)}
                  disabled={loading}
                >
                  Retour
                </Button>
                <Button
                  variant='contained'
                  endIcon={<ArrowForwardIcon />}
                  onClick={handleNext}
                  disabled={loading}
                >
                  Continuer
                </Button>
              </Box>
            </Box>
          ) : (
            // Étape 2: confirmation
            <Box>
              <Typography variant='h6' gutterBottom>
                Confirmez vos données
              </Typography>
              <Card
                variant='outlined'
                sx={{ mb: 3, bgcolor: theme.palette.background.paper }}
              >
                <CardContent>
                  <List disablePadding>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar>
                          <SchoolIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText primary='Nom' secondary={nom} />
                    </ListItem>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar>
                          <EventIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary='Date début'
                        secondary={formatDate(dateDebut)}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar>
                          <EventIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary='Date fin'
                        secondary={formatDate(dateFin)}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar>
                          <PersonIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary='Formateur'
                        secondary={
                          formateurs.find((f) => f.id === formateurId)?.nom
                        }
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemAvatar>
                        <Avatar>
                          <DescriptionIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText primary='Description' secondary={sujet} />
                    </ListItem>
                  </List>
                </CardContent>
              </Card>
              <Box
                display='flex'
                justifyContent='space-between'
                mt={2}
                borderTop={`1px solid ${theme.palette.divider}`}
                pt={2}
              >
                <Stack direction='row' spacing={1}>
                  <Button
                    variant='outlined'
                    color='inherit'
                    startIcon={<CancelIcon />}
                    onClick={() => navigate(-1)}
                    disabled={loading}
                  >
                    Annuler
                  </Button>
                  <Button
                    variant='outlined'
                    startIcon={<EditIcon />}
                    onClick={handleBack}
                    disabled={loading}
                  >
                    Modifier
                  </Button>
                </Stack>
                <Button
                  variant='contained'
                  color='success'
                  startIcon={
                    loading ? <CircularProgress size={20} /> : <DoneIcon />
                  }
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  {loading ? 'Création...' : 'Terminer'}
                </Button>
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>
      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={() => setError(null)}
      >
        <Alert severity='error'>{error}</Alert>
      </Snackbar>
      <Snackbar
        open={!!success}
        autoHideDuration={3000}
        onClose={() => setSuccess(null)}
      >
        <Alert severity='success'>{success}</Alert>
      </Snackbar>
    </Container>
  );
}
