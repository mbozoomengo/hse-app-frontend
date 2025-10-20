// SeanceDetails.jsx

import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  Chip,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Assessment as AssessmentIcon,
  ExpandMore as ExpandMoreIcon,
  Close as CloseIcon,
  LocationOn as LocationIcon,
  CheckCircle as PresentIcon,
  Cancel as AbsentIcon,
} from '@mui/icons-material';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

export default function SeanceDetails({
  open,
  onClose,
  seanceId,
  formationId,
}) {
  const [seanceDetails, setSeanceDetails] = useState(null);
  const [deptEmployees, setDeptEmployees] = useState({}); // { deptId: [ { id, nom, prenom, present }, … ] }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && seanceId && formationId) {
      fetchSeanceDetails();
    }
  }, [open, seanceId, formationId]);

  const fetchSeanceDetails = async () => {
    setLoading(true);
    setError('');
    setSeanceDetails(null);
    setDeptEmployees({});

    const token = localStorage.getItem('token');
    try {
      // 1) Récupérer l’objet { seance, statsParDepartement }
      const response = await fetch(
        `${API_BASE}/formations/${formationId}/seances/${seanceId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!response.ok) {
        throw new Error('Erreur lors du chargement des détails de la séance');
      }
      const data = await response.json();
      // data = { seance: {...}, statsParDepartement: [ { departement_id, departement_nom, nb_attendus, nb_presents, taux_participation }, … ] }
      setSeanceDetails(data);

      // 2) Récupérer toutes les présences individuelles pour cette séance
      const presencesRes = await fetch(
        `${API_BASE}/seances/${seanceId}/presences`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!presencesRes.ok) {
        throw new Error('Erreur lors du chargement des présences');
      }
      const presencesList = await presencesRes.json();
      // presencesList = [ { employe_id: 44, nom: "X", prenom: "Y", departement_id: 6, departement_nom: "PRODUCTION", present: 1 }, … ]

      // Construire un map pour accéder rapidement au statut present par employe_id
      const presenceMap = presencesList.reduce((map, rec) => {
        map[rec.employe_id] = rec.present === 1;
        return map;
      }, {});

      // 3) Pour chaque département, récupérer la liste des employés,
      //    puis croiser avec presenceMap pour définir present: true/false
      const promises = data.statsParDepartement.map(async (dept) => {
        const deptId = dept.departement_id;
        // a) récupérer tous les employés du département
        const empRes = await fetch(
          `${API_BASE}/employes?departement_id=${deptId}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!empRes.ok) {
          throw new Error(
            `Erreur chargement employés pour le département ${deptId}`,
          );
        }
        const empList = await empRes.json();
        // empList = [ { id, nom, prenom, departement_id, … }, … ]

        // b) Ajouter le champ present pour chaque employé
        const merged = empList.map((emp) => ({
          id: emp.id,
          nom: emp.nom,
          prenom: emp.prenom,
          present: Boolean(presenceMap[emp.id]),
        }));

        return [deptId, merged];
      });

      // Attendre que toutes les requêtes soient terminées
      const results = await Promise.all(promises);
      // results = [ [ deptId1, [ {id, nom, prenom, present}, … ] ], [deptId2, [ … ] ], … ]

      // Construire un objet { [deptId]: [ …employés… ] }
      const deptEmpMap = results.reduce((obj, [deptId, empArr]) => {
        obj[deptId] = empArr;
        return obj;
      }, {});

      setDeptEmployees(deptEmpMap);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'long',
      });
    } catch {
      return dateStr;
    }
  };

  const getTauxColor = (taux) => {
    const value = parseFloat(taux);
    if (value >= 90) return 'success.main';
    if (value >= 75) return 'info.main';
    if (value >= 50) return 'warning.main';
    return 'error.main';
  };

  if (!open) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth='md'
      fullWidth
      PaperProps={{ sx: { borderRadius: 2, maxHeight: '90vh' } }}
    >
      <DialogTitle
        sx={{
          bgcolor: 'primary.main',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant='h6'>Détails de la séance</Typography>
        <Button onClick={onClose} sx={{ color: 'white', p: 1 }}>
          <CloseIcon />
        </Button>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        {loading && (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography>Chargement des détails...</Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ p: 3 }}>
            <Alert severity='error'>{error}</Alert>
          </Box>
        )}

        {seanceDetails && !loading && !error && (
          <Box sx={{ p: 3 }}>
            {/* En-tête global de la séance */}
            <Paper
              elevation={2}
              sx={{
                p: 3,
                mb: 3,
                borderRadius: 2,
                background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
              }}
            >
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <CalendarIcon sx={{ mr: 1, color: 'primary.main' }} />
                    <Typography variant='h6' color='primary'>
                      {formatDate(seanceDetails.seance.date_seance)}
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} md={6}>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <AssessmentIcon sx={{ mr: 1 }} />
                    <Typography variant='body1' sx={{ mr: 1 }}>
                      <strong>Taux global :</strong>
                    </Typography>
                    <Chip
                      label={`${seanceDetails.seance.taux_participation}%`}
                      sx={{
                        fontWeight: 'bold',
                        bgcolor: getTauxColor(
                          seanceDetails.seance.taux_participation,
                        ),
                        color: 'white',
                      }}
                    />
                  </Box>
                </Grid>

                <Grid item xs={12}>
                  <Grid container spacing={3}>
                    <Grid item xs={6} sm={3}>
                      <Typography variant='body2' color='text.secondary'>
                        Total attendus
                      </Typography>
                      <Typography variant='h6' color='primary'>
                        {seanceDetails.seance.nb_attendus}
                      </Typography>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Typography variant='body2' color='text.secondary'>
                        Total présents
                      </Typography>
                      <Typography variant='h6' color='success.main'>
                        {seanceDetails.seance.nb_presents}
                      </Typography>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Typography variant='body2' color='text.secondary'>
                        Absents
                      </Typography>
                      <Typography variant='h6' color='error.main'>
                        {seanceDetails.seance.nb_attendus -
                          seanceDetails.seance.nb_presents}
                      </Typography>
                    </Grid>
                    <Grid item xs={6} sm={3}>
                      <Typography variant='body2' color='text.secondary'>
                        Départements
                      </Typography>
                      <Typography variant='h6'>
                        {seanceDetails.statsParDepartement.length}
                      </Typography>
                    </Grid>
                  </Grid>
                </Grid>
              </Grid>
            </Paper>

            {/* Commentaires */}
            {seanceDetails.seance.commentaires && (
              <Paper elevation={1} sx={{ p: 2, mb: 3, borderRadius: 2 }}>
                <Typography variant='subtitle1' gutterBottom color='primary'>
                  <strong>Commentaires</strong>
                </Typography>
                <Typography variant='body2' color='text.secondary'>
                  {seanceDetails.seance.commentaires}
                </Typography>
              </Paper>
            )}

            {/* Détails par département */}
            <Typography
              variant='h6'
              gutterBottom
              sx={{
                mb: 2,
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <LocationIcon sx={{ mr: 1 }} />
              Présence par département
            </Typography>

            {seanceDetails.statsParDepartement.length > 0 ? (
              seanceDetails.statsParDepartement.map((deptStat) => {
                const deptId = deptStat.departement_id;
                // Construire le taux départemental
                const tauxDept = deptStat.nb_attendus
                  ? (
                      (deptStat.nb_presents / deptStat.nb_attendus) *
                      100
                    ).toFixed(2)
                  : '0.00';

                // Récupérer la liste d’employés pour ce département
                const employees = deptEmployees[deptId] || [];

                return (
                  <Accordion
                    key={deptId}
                    elevation={2}
                    sx={{
                      mb: 2,
                      borderRadius: 2,
                      '&:before': { display: 'none' },
                      '&.Mui-expanded': {
                        margin: '0 0 16px 0',
                      },
                    }}
                  >
                    <AccordionSummary
                      expandIcon={<ExpandMoreIcon />}
                      sx={{
                        bgcolor: 'grey.50',
                        borderRadius: '8px 8px 0 0',
                        '&.Mui-expanded': {
                          borderRadius: '8px 8px 0 0',
                        },
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          width: '100%',
                          pr: 2,
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <LocationIcon sx={{ mr: 1, color: 'primary.main' }} />
                          <Typography variant='subtitle1' fontWeight='bold'>
                            {deptStat.departement_nom}
                          </Typography>
                        </Box>

                        <Box
                          sx={{ display: 'flex', alignItems: 'center', gap: 2 }}
                        >
                          <Typography variant='body2' color='text.secondary'>
                            {deptStat.nb_presents}/{deptStat.nb_attendus}
                          </Typography>
                          <Chip
                            label={`${tauxDept}%`}
                            size='small'
                            sx={{
                              fontWeight: 'bold',
                              bgcolor: getTauxColor(tauxDept),
                              color: 'white',
                            }}
                          />
                        </Box>
                      </Box>
                    </AccordionSummary>

                    <AccordionDetails sx={{ pt: 1 }}>
                      {employees.length > 0 ? (
                        <Box>
                          {employees.map((emp) => (
                            <Box
                              key={emp.id}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                p: 1,
                                mb: 1,
                                borderRadius: 1,
                                bgcolor: emp.present
                                  ? 'success.50'
                                  : 'error.50',
                                border: '1px solid',
                                borderColor: emp.present
                                  ? 'success.light'
                                  : 'error.light',
                              }}
                            >
                              {emp.present ? (
                                <PresentIcon color='success' sx={{ mr: 1 }} />
                              ) : (
                                <AbsentIcon color='error' sx={{ mr: 1 }} />
                              )}
                              <Typography
                                variant='body1'
                                fontWeight={emp.present ? '600' : '400'}
                                color={
                                  emp.present ? 'success.dark' : 'error.dark'
                                }
                              >
                                {emp.nom} {emp.prenom}
                              </Typography>
                              <Chip
                                label={emp.present ? 'Présent' : 'Absent'}
                                size='small'
                                color={emp.present ? 'success' : 'error'}
                                variant='outlined'
                                sx={{ ml: 2 }}
                              />
                            </Box>
                          ))}
                        </Box>
                      ) : (
                        <Alert severity='info'>
                          Chargement des employés...
                        </Alert>
                      )}
                    </AccordionDetails>
                  </Accordion>
                );
              })
            ) : (
              <Alert severity='info' sx={{ mt: 2 }}>
                Aucun détail de département disponible pour cette séance.
              </Alert>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} variant='contained' color='primary'>
          Fermer
        </Button>
      </DialogActions>
    </Dialog>
  );
}
