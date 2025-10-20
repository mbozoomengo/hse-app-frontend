// File: src/pages/Distribution/DistributionReview.jsx
import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  Button,
  Alert,
  Snackbar,
  LinearProgress,
  Chip,
  Tooltip,
  Pagination,
  Grid,
  useTheme,
    Link,
    CircularProgress,
} from '@mui/material';
import axios from 'axios';
import { useAppAlert } from '../../context/AppAlertContext';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';

const ITEMS_PER_PAGE_REVIEW = 10;

const DistributionReview = ({
  selectedEmployeesList,
  equipments,
  assignments,
  isReceivedRecently,
  overrideEnabled,
  generalOverrideJustification, // Reçu de l'étape 2
  onBack,
  onSubmitAll,
  token, // Reçu pour les appels API
}) => {
  const theme = useTheme();
  const [justifs, setJustifs] = useState({}); // { "empId-epiId": "justification" }
  const [submissionStatus, setSubmissionStatus] = useState({}); // { "empId-epiId": "success" | "failed" | "pending" }
  const [currentPageReview, setCurrentPageReview] = useState(1);
  const firstErroredJustificationRef = useRef(null);
  const { pushAlert } = useAppAlert(); // 📍 Place à la racine du composant React

  const flatRows = useMemo(() => {
    const rows = [];
    selectedEmployeesList.forEach((emp) => {
      const empName = `${emp.nom} ${emp.prenom}`;
      const empAssignments = assignments[emp.id] || {};
      Object.entries(empAssignments).forEach(([epiIdStr, checked]) => {
        if (checked) {
          const epiId = Number(epiIdStr);
          const epi = equipments.find((e) => e.id === epiId);
          const violation = isReceivedRecently(emp.id, epiId);
          rows.push({
            key: `${emp.id}-${epiId}`, // Clé unique pour la ligne
            empId: emp.id,
            empName,
            epiId: epiId,
            epiName: epi?.nom || 'Équipement inconnu',
            violation,
            // La justification spécifique sera tirée de `justifs`
          });
        }
      });
    });
    return rows;
  }, [selectedEmployeesList, equipments, assignments, isReceivedRecently]);

  const paginatedFlatRows = useMemo(() => {
    const startIndex = (currentPageReview - 1) * ITEMS_PER_PAGE_REVIEW;
    return flatRows.slice(startIndex, startIndex + ITEMS_PER_PAGE_REVIEW);
  }, [flatRows, currentPageReview]);

  const pageCountReview = Math.ceil(flatRows.length / ITEMS_PER_PAGE_REVIEW);

  const totalDistributions = flatRows.length;
  const distinctEmployeesCount = new Set(flatRows.map((r) => r.empId)).size;
  const hasViolationsRequiringJustification = flatRows.some(
    (r) => r.violation && overrideEnabled,
  );

  const [errorGlobal, setErrorGlobal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info',
  });

  const isSubmitDisabled = useMemo(() => {
    if (submitting) return true;
    if (!overrideEnabled && flatRows.some((r) => r.violation)) return true; // Violations non gérées par override
    if (overrideEnabled) {
      // Vérifie si toutes les violations *JUSTIFIABLES* ont une justification
      const unJustifiedViolations = flatRows.some(
        (r) => r.violation && !justifs[r.key]?.trim(),
      );
      if (unJustifiedViolations) return true;
    }
    if (flatRows.length === 0) return true; // Rien à soumettre
    return false;
  }, [submitting, overrideEnabled, flatRows, justifs]);

  useEffect(() => {
    if (firstErroredJustificationRef.current) {
      firstErroredJustificationRef.current.focus();
      // Optionnel: scroll vers l'élément
      // firstErroredJustificationRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [submitting]); // Se déclenche après la tentative de soumission

 const handleSubmitAttempt = () => {
   firstErroredJustificationRef.current = null; // Reset

   // Si la dérogation est activée, aucune justification n'est requise
   if (overrideEnabled) {
     submitDistributions();
     return;
   }

   // Si overrideEnabled n'est pas activé, vérifiez que les justifications sont présentes
   for (const row of flatRows) {
     if (row.violation && !justifs[row.key]?.trim()) {
       setSnackbar({
         open: true,
         message: `Veuillez justifier la dérogation pour ${row.empName} - ${row.epiName}.`,
         severity: 'warning',
       });
       return;
     }
   }
   submitDistributions();
 };


const submitDistributions = async () => {
  setErrorGlobal(null);
  setSubmitting(true);
  setSubmissionStatus((prev) => {
    const newStatus = { ...prev };
    flatRows.forEach((row) => (newStatus[row.key] = 'pending'));
    return newStatus;
  });

  const distributionsToCreate = {};
  flatRows.forEach((row) => {
    if (!distributionsToCreate[row.empId]) {
      distributionsToCreate[row.empId] = { epiIds: [], justifications: {} };
    }
    distributionsToCreate[row.empId].epiIds.push(row.epiId);
    if (row.violation && overrideEnabled) {
      // Ne demandez pas de justification ici si la dérogation est activée
      distributionsToCreate[row.empId].justifications[row.epiId] = ''; // Pas de justification requise
    } else if (row.violation && !overrideEnabled && justifs[row.key]) {
      distributionsToCreate[row.empId].justifications[row.epiId] =
        justifs[row.key];
    }
  });

  if (
    generalOverrideJustification &&
    flatRows.some((r) => r.violation && overrideEnabled)
  ) {
    Object.values(distributionsToCreate).forEach((dist) => {
      dist.generalOverrideJustification = generalOverrideJustification;
    });
  }

  let allSuccessful = true;
  const promises = Object.entries(distributionsToCreate).map(
    ([empId, data]) => {
      const payload = {
        employeId: Number(empId),
        epiIds: data.epiIds,
        ...(overrideEnabled && {
          justifications: {}, // Justifications vides si overrideEnabled
        }),
        ...(data.generalOverrideJustification && {
          generalOverrideJustification: data.generalOverrideJustification,
        }),
      };
      return axios
        .post('http://localhost:5000/api/distributions', payload, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((response) => {
          data.epiIds.forEach((epiId) => {
            setSubmissionStatus((prev) => ({
              ...prev,
              [`${empId}-${epiId}`]: 'success',
            }));
          });

          return { empId, status: 'success', response };
        })
        .catch((error) => {
          allSuccessful = false;
          data.epiIds.forEach((epiId) => {
            setSubmissionStatus((prev) => ({
              ...prev,
              [`${empId}-${epiId}`]: 'failed',
            }));
          });
          return {
            empId,
            status: 'failed',
            error: error.message,
          };
        });
    },
  );

  const results = await Promise.allSettled(promises);
  setSubmitting(false);

  // Récupération des résultats et gestion des erreurs
  const failedSubmissions = results.filter(
    (r) => r.status === 'fulfilled' && r.value.status === 'failed',
  );

  if (failedSubmissions.length > 0) {
    const failedMessages = failedSubmissions
      .map((f) => `Employé ID ${f.value.empId}: ${f.value.error}`)
      .join('; ');
    setErrorGlobal(`Certaines distributions ont échoué. ${failedMessages}`);
    setSnackbar({
      open: true,
      message:
        'Certaines distributions ont échoué. Vérifiez les détails ci-dessus.',
      severity: 'error',
    });
  } else {
    setSnackbar({
      open: true,
      message: 'Toutes les distributions ont été créées avec succès !',
      severity: 'success',
    });
    onSubmitAll(); // Appel de la fonction parent
    window.location.reload(); // Recharge la page après soumission
  }
};


  const getRowStatusIcon = (key) => {
    const status = submissionStatus[key];
    if (status === 'success')
      return (
        <Tooltip title='Soumis avec succès'>
          <CheckCircleIcon color='success' />
        </Tooltip>
      );
    if (status === 'failed')
      return (
        <Tooltip title='Échec de la soumission'>
          <ErrorIcon color='error' />
        </Tooltip>
      );
    if (status === 'pending') return <CircularProgress size={20} />;
    return null;
  };

  return (
    <Box component={Paper} elevation={0} sx={{ p: { xs: 1, sm: 2 } }}>
      <Typography variant='h6' gutterBottom sx={{ mb: 2 }}>
        3. Revue et Confirmation des Distributions
      </Typography>

      <Paper variant='outlined' sx={{ p: 2, mb: 2 }}>
        <Typography variant='body1' gutterBottom>
          Vous êtes sur le point de créer <strong>{totalDistributions}</strong>{' '}
          distribution{totalDistributions !== 1 ? 's' : ''} pour{' '}
          <strong>{distinctEmployeesCount}</strong> employé
          {distinctEmployeesCount !== 1 ? 's' : ''}.
        </Typography>
        {generalOverrideJustification && (
          <Alert severity='info' sx={{ mt: 1 }}>
            <strong>
              Justification générale pour les dérogations (de l'étape 2) :
            </strong>{' '}
            {generalOverrideJustification}
          </Alert>
        )}
      </Paper>

      {/* Alertes violations */}
      {!overrideEnabled && flatRows.some((r) => r.violation) && (
        <Alert severity='error' sx={{ mb: 2 }}>
          Certaines attributions ne respectent pas le délai de 3 mois. Veuillez{' '}
          <Link component='button' variant='body2' onClick={onBack}>
            revenir en arrière
          </Link>{' '}
          pour ajuster ou activer la dérogation à l'étape précédente.
        </Alert>
      )}
      {overrideEnabled && hasViolationsRequiringJustification && (
        <Alert severity='warning' sx={{ mb: 2 }}>
          Des dérogations à la règle des 3 mois sont activées. Veuillez
          justifier individuellement chaque cas marqué en rouge ci-dessous.
        </Alert>
      )}
      {errorGlobal && (
        <Alert severity='error' sx={{ mb: 2 }}>
          {errorGlobal}
        </Alert>
      )}

      {flatRows.length === 0 ? (
        <Typography sx={{ my: 3, textAlign: 'center' }}>
          Aucune distribution à examiner. Veuillez vérifier les étapes
          précédentes.
        </Typography>
      ) : (
        <TableContainer
          component={Paper}
          sx={{ maxHeight: '60vh', border: 1, borderColor: 'divider' }}
        >
          <Table
            size='small'
            stickyHeader
            aria-label='Table de revue des distributions'
          >
            <TableHead>
              <TableRow>
                <TableCell>Employé</TableCell>
                <TableCell>Équipement</TableCell>
                <TableCell sx={{ width: '50px', textAlign: 'center' }}>
                  Qté
                </TableCell>
                {/* {overrideEnabled && hasViolationsRequiringJustification && (
                  <TableCell sx={{ minWidth: 250 }}>
                    Justification de la Dérogation
                  </TableCell>
                )} */}
                <TableCell sx={{ width: '80px', textAlign: 'center' }}>
                  Statut
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedFlatRows.map((row, index) => {
                const isViolation = row.violation;
                const needsJustification = isViolation && overrideEnabled;
                const justificationValue = justifs[row.key] || '';
                const isJustificationMissing =
                  needsJustification && !justificationValue.trim();

                return (
                  <TableRow
                    key={row.key}
                    hover
                    sx={{
                      backgroundColor: isViolation
                        ? theme.palette.warning.lighter
                        : 'transparent',
                    }}
                  >
                    <TableCell>{row.empName}</TableCell>
                    <TableCell>{row.epiName}</TableCell>
                    <TableCell sx={{ textAlign: 'center' }}>1</TableCell>
                    {overrideEnabled && hasViolationsRequiringJustification && (
                      <TableCell>
                        {needsJustification ? (
                          <TextField
                            fullWidth
                            required
                            size='small'
                            variant='outlined'
                            value={justificationValue}
                            onChange={(e) =>
                              setJustifs((prev) => ({
                                ...prev,
                                [row.key]: e.target.value,
                              }))
                            }
                            placeholder='Justification requise pour cette dérogation'
                            inputProps={{
                              'aria-label': `Justification pour ${row.empName} - ${row.epiName}`,
                            }}
                            error={isJustificationMissing && submitting} // Surligne si tentative de soumission et manquant
                            inputRef={
                              isJustificationMissing &&
                              submitting &&
                              !firstErroredJustificationRef.current
                                ? firstErroredJustificationRef
                                : null
                            }
                            helperText={
                              isJustificationMissing && submitting
                                ? 'Ce champ est requis.'
                                : ''
                            }
                          />
                        ) : (
                          <Typography
                            variant='body2'
                            color='textSecondary'
                            sx={{ pl: 1 }}
                          >
                            —
                          </Typography>
                        )}
                      </TableCell>
                    )}

                    <TableCell sx={{ textAlign: 'center' }}>
                      {getRowStatusIcon(row.key)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {pageCountReview > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination
            count={pageCountReview}
            page={currentPageReview}
            onChange={(_, value) => setCurrentPageReview(value)}
            color='primary'
            size={useTheme().breakpoints.up('sm') ? 'medium' : 'small'}
          />
        </Box>
      )}

      {submitting && <LinearProgress sx={{ my: 2 }} />}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
        <Button onClick={onBack} disabled={submitting} variant='outlined'>
          &lt; Retour à l'assignation
        </Button>
        <Tooltip
          title={
            isSubmitDisabled
              ? flatRows.length === 0
                ? 'Aucune distribution à soumettre.'
                : !overrideEnabled && flatRows.some((r) => r.violation)
                ? 'Des violations non autorisées existent.'
                : overrideEnabled &&
                  flatRows.some((r) => r.violation && !justifs[r.key]?.trim())
                ? 'Veuillez compléter toutes les justifications requises.'
                : 'Prêt à soumettre'
              : 'Soumettre toutes les distributions listées'
          }
        >
          <span>
            {' '}
            {/* Requis pour Tooltip sur bouton désactivé */}
            <Button
              variant='contained'
              onClick={handleSubmitAttempt}
              disabled={isSubmitDisabled}
              startIcon={
                submitting ? (
                  <CircularProgress size={20} color='inherit' />
                ) : null
              }
            >
              {submitting
                ? 'Soumission en cours…'
                : `Tout Envoyer (${totalDistributions})`}
            </Button>
          </span>
        </Tooltip>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
          variant='filled'
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default DistributionReview;
