// SeanceForm.jsx
import React from 'react';
import {
  Paper,
  Typography,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Alert,
  Card,
  CardContent,
  Divider,
  Chip,
  Stack,
  Avatar,
  ListItem,
  ListItemAvatar,
  Fade,
  Zoom,
} from '@mui/material';
import {
  Check as CheckIcon,
  Person as PersonIcon,
  CalendarToday as CalendarIcon,
  Business as BusinessIcon,
  Comment as CommentIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import DepartmentPresenceAccordion from './DepartmentPresenceAccordion';

// Composants stylés personnalisés
const StyledPaper = styled(Paper)(({ theme }) => ({
  background: `linear-gradient(135deg, ${theme.palette.background.paper} 0%, ${theme.palette.grey[50]} 100%)`,
  borderRadius: theme.spacing(2),
  overflow: 'hidden',
  position: 'relative',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '4px',
    background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
  },
}));

const FormSection = styled(Card)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  borderRadius: theme.spacing(1.5),
  border: `1px solid ${theme.palette.divider}`,
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: theme.shadows[4],
  },
}));

const SectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(2, 2, 1, 2),
  borderBottom: `1px solid ${theme.palette.divider}`,
  background: `linear-gradient(90deg, ${theme.palette.primary.main}08, transparent)`,
}));

const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: theme.spacing(1),
    transition: 'all 0.3s ease',
    '&:hover': {
      transform: 'translateY(-1px)',
    },
    '&.Mui-focused': {
      transform: 'translateY(-1px)',
      boxShadow: `0 4px 12px ${theme.palette.primary.main}20`,
    },
  },
}));

const StyledFormControl = styled(FormControl)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: theme.spacing(1),
    transition: 'all 0.3s ease',
    '&:hover': {
      transform: 'translateY(-1px)',
    },
    '&.Mui-focused': {
      transform: 'translateY(-1px)',
      boxShadow: `0 4px 12px ${theme.palette.primary.main}20`,
    },
  },
}));

const ActionButton = styled(Button)(({ theme }) => ({
  borderRadius: theme.spacing(3),
  padding: theme.spacing(1.5, 3),
  textTransform: 'none',
  fontWeight: 600,
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: theme.shadows[8],
  },
}));

const DepartmentChip = styled(Chip)(({ theme }) => ({
  margin: theme.spacing(0.25),
  borderRadius: theme.spacing(3),
  '& .MuiChip-avatar': {
    background: theme.palette.primary.main,
  },
}));

export default function SeanceForm({
  showAddForm,
  formationStatus,
  editingSessionId,
  dateSeance,
  setDateSeance,
  commentaires,
  setCommentaires,
  selectedDepartements,
  setSelectedDepartementsAndHandlePresence,
  allDepartements,
  employesByDep,
  presenceState,
  handleToggleDepartmentExpand,
  handleToggleAllEmployesInDept,
  handleToggleEmployePresence,
  validationErrors,
  isSubmitting,
  submitSeance,
  resetForm,
  getTauxColor,
}) {
  if (!showAddForm || formationStatus === 'Terminé') {
    return null;
  }

  const isEditing = !!editingSessionId;

  return (
    <Collapse in={showAddForm && formationStatus !== 'Terminé'}>
      <Fade in={showAddForm && formationStatus !== 'Terminé'} timeout={500}>
        <StyledPaper elevation={6} sx={{ mb: 4 }}>
          {/* Header avec animation */}
          <Box sx={{ p: 3, pb: 1 }}>
            <Stack
              direction='row'
              alignItems='center'
              spacing={2}
              sx={{ mb: 2 }}
            >
              <Avatar
                sx={{
                  bgcolor: isEditing ? 'warning.main' : 'primary.main',
                  width: 48,
                  height: 48,
                }}
              >
                {isEditing ? <EditIcon /> : <AddIcon />}
              </Avatar>
              <Box>
                <Typography
                  variant='h4'
                  color='primary.dark'
                  sx={{
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    mb: 0.5,
                  }}
                >
                  {isEditing ? 'Modifier la séance' : 'Nouvelle séance'}
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {isEditing
                    ? 'Modifiez les informations de la séance'
                    : 'Créez une nouvelle séance de formation'}
                </Typography>
              </Box>
            </Stack>
          </Box>

          <Box sx={{ px: 3, pb: 3 }}>
            {/* Section Informations de base */}
            <FormSection>
              <SectionHeader>
                <CalendarIcon color='primary' sx={{ mr: 1 }} />
                <Typography variant='h6' sx={{ fontWeight: 600 }}>
                  Informations de base
                </Typography>
              </SectionHeader>
              <CardContent>
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <StyledTextField
                      label='Date de la séance'
                      type='date'
                      value={dateSeance}
                      onChange={(e) => setDateSeance(e.target.value)}
                      error={!!validationErrors.dateSeance}
                      helperText={validationErrors.dateSeance}
                      InputLabelProps={{ shrink: true }}
                      required
                      disabled={isSubmitting}
                      InputProps={{
                        startAdornment: (
                          <CalendarIcon color='action' sx={{ mr: 1 }} />
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <StyledFormControl
                      sx={{ minWidth: 150 }}
                      required
                      error={!!validationErrors.departement}
                      disabled={isSubmitting}
                    >
                      <InputLabel id='departements-select-label'>
                        Départements participants
                      </InputLabel>
                      <Select
                        labelId='departements-select-label'
                        multiple
                        value={selectedDepartements}
                        label='Départements participants'
                        onChange={(e) =>
                          setSelectedDepartementsAndHandlePresence(
                            e.target.value,
                          )
                        }
                        renderValue={(selected) => (
                          <Box
                            sx={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 0.5,
                              maxHeight: 80,
                              overflowY: 'auto',
                            }}
                          >
                            {selected.map((id) => {
                              const dept = allDepartements.find(
                                (d) => d.id === id,
                              );
                              return (
                                <DepartmentChip
                                  key={id}
                                  label={dept?.nom || `ID:${id}`}
                                  size='small'
                                  avatar={
                                    <Avatar>
                                      <BusinessIcon fontSize='small' />
                                    </Avatar>
                                  }
                                />
                              );
                            })}
                          </Box>
                        )}
                        MenuProps={{
                          PaperProps: {
                            style: {
                              maxHeight: 48 * 4.5 + 8, // par ex. hauteur pour 4 à 5 éléments puis scroll
                              width: 300,
                            },
                          },
                        }}
                        sx={{
                          // le sélecteur “actif” garde le flex-wrap
                          '& .MuiSelect-select': {
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 0.5,
                          },
                        }}
                      >
                        {allDepartements.map((d) => (
                          <MenuItem key={d.id} value={d.id}>
                            <Checkbox
                              checked={selectedDepartements.indexOf(d.id) > -1}
                              color='primary'
                            />
                            <ListItemText primary={d.nom} />
                          </MenuItem>
                        ))}
                      </Select>
                      {validationErrors.departement && (
                        <Typography
                          color='error'
                          variant='caption'
                          sx={{ mt: 1, ml: 1 }}
                        >
                          {validationErrors.departement}
                        </Typography>
                      )}
                    </StyledFormControl>
                  </Grid>
                </Grid>
              </CardContent>
            </FormSection>

            {/* Section Présences */}
            {selectedDepartements.length > 0 && (
              <Zoom in={selectedDepartements.length > 0} timeout={300}>
                <FormSection>
                  <SectionHeader>
                    <PersonIcon color='primary' sx={{ mr: 1 }} />
                    <Typography variant='h6' sx={{ fontWeight: 600 }}>
                      Gestion de la présence
                    </Typography>
                    <Chip
                      label={`${selectedDepartements.length} département(s)`}
                      size='small'
                      color='primary'
                      sx={{ ml: 'auto' }}
                    />
                  </SectionHeader>
                  <CardContent>
                    {validationErrors.employes && (
                      <Alert
                        severity='error'
                        sx={{
                          mb: 2,
                          borderRadius: 1,
                          '& .MuiAlert-message': {
                            fontWeight: 500,
                          },
                        }}
                      >
                        {validationErrors.employes}
                      </Alert>
                    )}
                    <Stack spacing={2}>
                      {selectedDepartements.map((depId, index) => (
                        <Fade key={depId} in={true} timeout={300 + index * 100}>
                          <Box>
                            <DepartmentPresenceAccordion
                              depId={depId}
                              department={allDepartements.find(
                                (d) => d.id === depId,
                              )}
                              employesInDept={employesByDep[depId] || []}
                              presenceStateForDep={presenceState[depId]}
                              onToggleExpand={handleToggleDepartmentExpand}
                              onToggleAllEmployes={
                                handleToggleAllEmployesInDept
                              }
                              onToggleEmployePresence={
                                handleToggleEmployePresence
                              }
                              getTauxColor={getTauxColor}
                            />
                          </Box>
                        </Fade>
                      ))}
                    </Stack>
                  </CardContent>
                </FormSection>
              </Zoom>
            )}

            {/* Section Commentaires */}
            <FormSection>
              <SectionHeader>
                <CommentIcon color='primary' sx={{ mr: 1 }} />
                <Typography variant='h6' sx={{ fontWeight: 600 }}>
                  Commentaires
                </Typography>
                <Typography
                  variant='caption'
                  color='text.secondary'
                  sx={{ ml: 'auto' }}
                >
                  Optionnel
                </Typography>
              </SectionHeader>
              <CardContent>
                <StyledTextField
                  fullWidth
                  label='Commentaires sur la séance'
                  multiline
                  rows={4}
                  value={commentaires}
                  onChange={(e) => setCommentaires(e.target.value)}
                  disabled={isSubmitting}
                  placeholder='Ajoutez des notes ou observations sur cette séance...'
                />
              </CardContent>
            </FormSection>

            {/* Actions */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 2,
                mt: 3,
                pt: 2,
                borderTop: 1,
                borderColor: 'divider',
              }}
            >
              <ActionButton
                onClick={resetForm}
                variant='outlined'
                color='inherit'
                disabled={isSubmitting}
                startIcon={<CancelIcon />}
                size='large'
              >
                Annuler
              </ActionButton>
              <ActionButton
                onClick={submitSeance}
                variant='contained'
                color='primary'
                disabled={isSubmitting}
                startIcon={
                  isSubmitting ? (
                    <CircularProgress size={20} color='inherit' />
                  ) : (
                    <CheckIcon />
                  )
                }
                size='large'
                sx={{
                  minWidth: 140,
                  background: isEditing
                    ? 'linear-gradient(45deg, #ff9800, #f57c00)'
                    : 'linear-gradient(45deg, #2196f3, #1976d2)',
                  '&:hover': {
                    background: isEditing
                      ? 'linear-gradient(45deg, #f57c00, #ef6c00)'
                      : 'linear-gradient(45deg, #1976d2, #1565c0)',
                  },
                }}
              >
                {isSubmitting
                  ? isEditing
                    ? 'Modification...'
                    : 'Création...'
                  : isEditing
                  ? 'Modifier'
                  : 'Créer la séance'}
              </ActionButton>
            </Box>
          </Box>
        </StyledPaper>
      </Fade>
    </Collapse>
  );
}
