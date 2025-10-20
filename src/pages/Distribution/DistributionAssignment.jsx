// File: src/pages/Distribution/DistributionAssignment.jsx
import React, { useState, useMemo } from 'react';
import {
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  FormControlLabel,
  Switch,
  TextField,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Box,
  Button,
  Checkbox,
  
  Tooltip,
  Chip,
  Pagination,
  Alert,
  Grid,
  useTheme,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import IndeterminateCheckBoxIcon from '@mui/icons-material/IndeterminateCheckBox';

const ITEMS_PER_PAGE_DEPT = 3; // Nombre de départements par page

const DistributionAssignment = ({
  groupedByDept = {},
  equipments = [],
  distributions = [], // historique
  assignments = {},
  isReceivedRecently,
  toggleAssignment,
  
  handleSelectDeptRow, // Ajouté pour sélection/désélection de tous les EPIs pour un département
  overrideEnabled,
  generalOverrideJustification, // Nom changé
  setOverrideEnabled,
  setGeneralOverrideJustification, // Nom changé
  openDeptRows,
  setOpenDeptRows,
  openEmpRows,
  setOpenEmpRows,
  onBack,
  onValidate,
}) => {
  const theme = useTheme();
  const deptEntries = useMemo(
    () => Object.entries(groupedByDept),
    [groupedByDept],
  );
  const [currentPageDept, setCurrentPageDept] = useState(1);

  const paginatedDeptEntries = useMemo(() => {
    const startIndex = (currentPageDept - 1) * ITEMS_PER_PAGE_DEPT;
    return deptEntries.slice(startIndex, startIndex + ITEMS_PER_PAGE_DEPT);
  }, [deptEntries, currentPageDept]);

  const pageCountDept = Math.ceil(deptEntries.length / ITEMS_PER_PAGE_DEPT);

  const violationCount = useMemo(() => {
    let count = 0;
    for (const empId in assignments) {
      for (const epiId in assignments[empId]) {
        if (
          assignments[empId][epiId] &&
          isReceivedRecently(Number(empId), Number(epiId))
        ) {
          count++;
        }
      }
    }
    return count;
  }, [assignments, isReceivedRecently]);

  const isValidateDisabled = violationCount > 0 && !overrideEnabled; // Vérifie seulement si la dérogation est activée

  const isOverrideActive = overrideEnabled && violationCount > 0;

  const isAssignmentValid = (empId, epiId) => {
    if (isOverrideActive) {
      return true; // Permet la distribution si l'override est activé
    }
    return !isReceivedRecently(empId, epiId); // Vérifie si la distribution a été faite récemment
  };

  // 1) Variante de getColumnSelectionState limitée à la page courante
  const getColumnSelectionStateOnPage = (epiId) => {
    let allChecked = true;
    let noneChecked = true;
    let hasRelevantEmp = false;

    paginatedDeptEntries.forEach(([_, emps]) => {
      emps.forEach((emp) => {
        const eligible = overrideEnabled || !isReceivedRecently(emp.id, epiId);
        if (!eligible) return;
        hasRelevantEmp = true;
        const checked = !!assignments[emp.id]?.[epiId];
        if (checked) noneChecked = false;
        else allChecked = false;
      });
    });

    if (!hasRelevantEmp) return 'none';
    if (allChecked) return 'all';
    if (noneChecked) return 'none';
    return 'indeterminate';
  };

  // 2) Handler local qui ne touche qu’UNE colonne (epiId) et UNIQUEMENT la page courante
  const handleSelectColumnOnPage = (epiId) => {
    const state = getColumnSelectionStateOnPage(epiId);
    const targetChecked = !(state === 'all'); // si tout est coché => on décoche, sinon on coche

    paginatedDeptEntries.forEach(([_, emps]) => {
      emps.forEach((emp) => {
        const eligible = overrideEnabled || !isReceivedRecently(emp.id, epiId);
        if (!eligible) return;

        const currently = !!assignments[emp.id]?.[epiId];
        // On n'appelle toggleAssignment que si on doit réellement changer l’état
        if (currently !== targetChecked) {
          toggleAssignment(emp.id, epiId);
        }
      });
    });
  };

  // Pour l'icône de l'en-tête de colonne
  const getColumnSelectionState = (epiId) => {
    let allChecked = true;
    let noneChecked = true;
    let hasRelevantEmp = false;

    deptEntries.forEach(([_, emps]) => {
      emps.forEach((emp) => {
        if (!isReceivedRecently(emp.id, epiId) || overrideEnabled) {
          hasRelevantEmp = true;
          if (assignments[emp.id]?.[epiId]) {
            noneChecked = false;
          } else {
            allChecked = false;
          }
        }
      });
    });
    if (!hasRelevantEmp) return 'none'; // Aucun employé éligible pour cet EPI
    if (allChecked) return 'all';
    if (noneChecked) return 'none';
    return 'indeterminate';
  };

  return (
    <Box component={Paper} elevation={0} sx={{ p: { xs: 1, sm: 2 } }}>
      <Accordion
        sx={{
          mb: 2,
          backgroundColor:
            theme.palette.mode === 'light'
              ? theme.palette.grey[50]
              : theme.palette.grey[900],
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon />}
          aria-controls='assignment-options-content'
          id='assignment-options-header'
        >
          <Typography>Options d'assignation et dérogations</Typography>
        </AccordionSummary>
        <AccordionDetails id='assignment-options-content'>
          <Grid container spacing={2} alignItems='center'>
            <Grid item xs={12} md={6}>
              <FormControlLabel
                control={
                  <Switch
                    checked={overrideEnabled}
                    onChange={(e) => setOverrideEnabled(e.target.checked)}
                    inputProps={{
                      'aria-label':
                        'Autoriser dérogation aux règles de distribution',
                    }}
                  />
                }
                label='Permettre la distribution malgré une réception récente (< 3 mois)'
              />
            </Grid>
            <Grid item xs={12} md={6}>
              {overrideEnabled && (
                <TextField
                  label='Justification générale pour les dérogations'
                  fullWidth
                  required={violationCount > 0}
                  multiline
                  rows={2}
                  value={generalOverrideJustification}
                  onChange={(e) =>
                    setGeneralOverrideJustification(e.target.value)
                  }
                  placeholder="Ex: Campagne de renouvellement spécifique, perte d'équipement..."
                  helperText={
                    violationCount > 0 && !generalOverrideJustification.trim()
                      ? 'Une justification est requise pour valider avec des dérogations.'
                      : "Cette justification s'appliquera à toutes les dérogations de cette étape."
                  }
                  error={
                    overrideEnabled &&
                    violationCount > 0 &&
                    !generalOverrideJustification.trim()
                  }
                  sx={{ mt: 1 }}
                />
              )}
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>

      <Paper
        variant='outlined'
        sx={{
          p: 1,
          mb: 2,
          display: 'flex',
          gap: 1,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <Chip
          label='Distribution en violation (rouge)'
          size='small'
          sx={{ backgroundColor: 'error.light', color: 'error.contrastText' }}
        />
        <Chip label='Distribution bloquée (gris)' size='small' />
        {violationCount > 0 && (
          <Typography variant='body2' color='error' sx={{ fontWeight: 'bold' }}>
            {violationCount} violation{violationCount > 1 ? 's' : ''} détectée
            {violationCount > 1 ? 's' : ''}.
            {overrideEnabled
              ? ' Veuillez justifier.'
              : ' Activez la dérogation et justifiez pour continuer.'}
          </Typography>
        )}
        {violationCount === 0 && (
          <Typography variant='body2' color='success.main'>
            Aucune violation détectée.
          </Typography>
        )}
      </Paper>

      <Alert severity='info' icon={<InfoOutlinedIcon />} sx={{ mt: 1, mb: 2 }}>
        <Typography variant='caption' display='block'>
          Cliquez sur l'en-tête d'une colonne d'équipement pour (dé)cocher tous
          les employés éligibles pour cet équipement.
        </Typography>
        <Typography variant='caption' display='block'>
          Cliquez sur <ExpandMoreIcon fontSize='inherit' /> à côté d'un
          département ou employé pour afficher/masquer les détails ou
          l'historique.
        </Typography>
      </Alert>

      <TableContainer
        component={Paper}
        sx={{
          maxHeight: '65vh',
          overflow: 'auto',
          border: 1,
          borderColor: 'divider',
        }}
      >
        <Table
          size='small'
          stickyHeader
          aria-label="Table d'assignation des équipements"
        >
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  minWidth: 250,
                  borderRight: '1px solid rgba(224, 224, 224, 1)',
                }}
              >
                <Typography variant='subtitle2'>
                  Département / Employé
                </Typography>
              </TableCell>
              {equipments.map((eq) => {
                const selectionState = getColumnSelectionStateOnPage(eq.id);
                let IconComponent = CheckBoxOutlineBlankIcon;
                if (selectionState === 'all') IconComponent = CheckBoxIcon;
                else if (selectionState === 'indeterminate')
                  IconComponent = IndeterminateCheckBoxIcon;

                return (
                  <Tooltip
                    key={eq.id}
                    title={`Cliquer pour (dé)sélectionner tous les employés éligibles pour ${eq.nom}`}
                    arrow
                  >
                    <TableCell
                      align='center'
                      onClick={() => handleSelectColumnOnPage(eq.id)}
                      sx={{
                        cursor: 'pointer',
                        '&:hover': { backgroundColor: 'action.hover' },
                        minWidth: 100,
                        pb: 0,
                      }}
                      aria-label={`(Dé)sélectionner tous pour ${eq.nom}`}
                    >
                      <Box
                        display='flex'
                        flexDirection='column'
                        alignItems='center'
                      >
                        <IconComponent
                          fontSize='small'
                          sx={{ mb: 0.5 }}
                          color={
                            selectionState !== 'none' ? 'primary' : 'disabled'
                          }
                        />
                        <Typography variant='body2' noWrap component='div'>
                          {eq.nom}
                        </Typography>
                        <Typography
                          variant='caption'
                          component='div'
                          color='textSecondary'
                        >
                          (Stock:{' '}
                          {eq.quantite !== undefined ? eq.quantite : 'N/A'})
                        </Typography>
                      </Box>
                    </TableCell>
                  </Tooltip>
                );
              })}
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedDeptEntries.length === 0 && (
              <TableRow>
                <TableCell colSpan={equipments.length + 1} align='center'>
                  <Typography sx={{ p: 3 }}>
                    Aucun employé sélectionné ou à afficher pour cette page.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {paginatedDeptEntries.map(([deptName, empsInDept]) => (
              <React.Fragment key={deptName}>
                <TableRow
                  hover
                  sx={{
                    backgroundColor:
                      theme.palette.mode === 'light'
                        ? theme.palette.grey[100]
                        : theme.palette.grey[800],
                  }}
                >
                  <TableCell
                    colSpan={equipments.length + 1}
                    sx={{
                      fontWeight: 'bold',
                      borderRight: '1px solid rgba(224, 224, 224, 1)',
                    }}
                    onClick={() => handleSelectDeptRow(deptName)} // Action pour sélectionner tous les EPIs pour ce département
                  >
                    <Box display='flex' alignItems='center'>
                      <IconButton
                        size='small'
                        onClick={(e) => {
                          e.stopPropagation(); // Empêche le handleSelectDeptRow de se déclencher
                          setOpenDeptRows((prev) => ({
                            ...prev,
                            [deptName]: !prev[deptName],
                          }));
                        }}
                        aria-expanded={!!openDeptRows[deptName]}
                        aria-controls={`department-content-${deptName.replace(
                          /\s+/g,
                          '-',
                        )}`}
                        aria-label={`${
                          openDeptRows[deptName] ? 'Réduire' : 'Développer'
                        } département ${deptName}`}
                      >
                        {openDeptRows[deptName] ? (
                          <ExpandLessIcon />
                        ) : (
                          <ExpandMoreIcon />
                        )}
                      </IconButton>
                      <Typography variant='subtitle1'>
                        {deptName} ({empsInDept.length} employé(s))
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>

                {openDeptRows[deptName] &&
                  empsInDept.map((emp) => {
                    const isEmpRowExpanded = !!openEmpRows[emp.id];
                    return (
                      <React.Fragment key={emp.id}>
                        <TableRow
                          hover
                          selected={isEmpRowExpanded}
                          id={`department-content-${deptName.replace(
                            /\s+/g,
                            '-',
                          )}`}
                        >
                          <TableCell
                            sx={{
                              pl: 2,
                              borderRight: '1px solid rgba(224, 224, 224, 1)',
                            }}
                          >
                            <Box display='flex' alignItems='center'>
                              <IconButton
                                size='small'
                                onClick={() =>
                                  setOpenEmpRows((prev) => ({
                                    ...prev,
                                    [emp.id]: !prev[emp.id],
                                  }))
                                }
                                aria-expanded={isEmpRowExpanded}
                                aria-controls={`employee-history-${emp.id}`}
                                aria-label={`${
                                  isEmpRowExpanded ? 'Réduire' : 'Développer'
                                } historique pour ${emp.nom} ${emp.prenom}`}
                              >
                                {isEmpRowExpanded ? (
                                  <ExpandLessIcon />
                                ) : (
                                  <ExpandMoreIcon />
                                )}
                              </IconButton>
                              <Typography variant='body2'>
                                {emp.nom} {emp.prenom}
                              </Typography>
                            </Box>
                          </TableCell>

                          {equipments.map((eq) => {
                            const receivedEqRecently = isReceivedRecently(
                              emp.id,
                              eq.id,
                            );
                            const isChecked = !!assignments[emp.id]?.[eq.id];
                            const isDisabled =
                              receivedEqRecently && !overrideEnabled;
                            return (
                              <TableCell
                                key={eq.id}
                                align='center'
                                sx={{ py: 0 }}
                              >
                                <Tooltip
                                  title={
                                    isDisabled
                                      ? 'Réception récente (<3 mois). Activez la dérogation pour permettre.'
                                      : isChecked
                                      ? `Désassigner ${eq.nom}`
                                      : `Assigner ${eq.nom}`
                                  }
                                >
                                  <span>
                                    {' '}
                                    {/* Requis pour Tooltip sur élément désactivé */}
                                    <Checkbox
                                      checked={isChecked}
                                      disabled={isDisabled}
                                      onChange={() =>
                                        toggleAssignment(emp.id, eq.id)
                                      }
                                      inputProps={{
                                        'aria-label': `Assigner ${eq.nom} à ${emp.nom} ${emp.prenom}`,
                                      }}
                                      sx={{
                                        color:
                                          receivedEqRecently && isChecked
                                            ? 'error.main'
                                            : undefined, // Couleur rouge si coché et en violation
                                        '&.Mui-disabled': {
                                          // Style pour la checkbox désactivée (non-override)
                                          color: receivedEqRecently
                                            ? theme.palette.action.disabled
                                            : undefined,
                                        },
                                        '&.Mui-checked.Mui-disabled': {
                                          // Pour s'assurer que la couleur rouge persiste si coché puis override désactivé
                                          color: receivedEqRecently
                                            ? 'error.main'
                                            : undefined,
                                        },
                                      }}
                                    />
                                  </span>
                                </Tooltip>
                              </TableCell>
                            );
                          })}
                        </TableRow>

                        {isEmpRowExpanded && (
                          <TableRow>
                            <TableCell
                              sx={{
                                pl: 4,
                                py: 1,
                                backgroundColor: theme.palette.action.hover,
                              }}
                              colSpan={equipments.length + 1}
                            >
                              <Typography
                                variant='subtitle2'
                                gutterBottom
                                id={`employee-history-${emp.id}`}
                              >
                                Historique des distributions pour {emp.nom}{' '}
                                {emp.prenom}:
                              </Typography>
                              {distributions.filter(
                                (d) => (d.employe_id ?? d.employeId) === emp.id,
                              ).length > 0 ? (
                                <Table
                                  size='small'
                                  aria-labelledby={`employee-history-${emp.id}`}
                                >
                                  <TableHead>
                                    <TableRow>
                                      <TableCell>Date</TableCell>
                                      <TableCell>Équipement(s)</TableCell>
                                      <TableCell>Qté (par type)</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {distributions
                                      .filter(
                                        (d) =>
                                          (d.employe_id ?? d.employeId) ===
                                          emp.id,
                                      )
                                      .sort(
                                        (a, b) =>
                                          new Date(b.date_distribution) -
                                          new Date(a.date_distribution),
                                      ) // Trier par date la plus récente
                                      .map((dist) => (
                                        <TableRow key={dist.id}>
                                          <TableCell>
                                            {new Date(
                                              dist.date_distribution,
                                            ).toLocaleDateString()}
                                          </TableCell>
                                          <TableCell>
                                            {dist.epiNames ||
                                              equipments
                                                .filter((e) =>
                                                  dist.epiIds?.includes(e.id),
                                                )
                                                .map((e) => e.nom)
                                                .join(', ') ||
                                              'N/A'}
                                          </TableCell>
                                          <TableCell>
                                            {Array.isArray(dist.epiIds)
                                              ? dist.epiIds.length
                                              : dist.epiIds
                                              ? 1
                                              : 0}
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                  </TableBody>
                                </Table>
                              ) : (
                                <Typography
                                  variant='body2'
                                  color='textSecondary'
                                >
                                  Aucune distribution antérieure enregistrée.
                                </Typography>
                              )}
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
              </React.Fragment>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {pageCountDept > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination
            count={pageCountDept}
            page={currentPageDept}
            onChange={(_, value) => setCurrentPageDept(value)}
            color='primary'
            size={useTheme().breakpoints.up('sm') ? 'medium' : 'small'}
            showFirstButton
            showLastButton
            aria-label='Pagination des départements'
          />
        </Box>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
        <Button onClick={onBack} variant='outlined'>
          &lt; Retour à la sélection
        </Button>
        <Tooltip
          title={
            isValidateDisabled
              ? overrideEnabled
                ? 'Veuillez fournir une justification générale pour les dérogations.'
                : 'Des violations existent. Activez la dérogation et justifiez, ou corrigez les assignations.'
              : 'Passer à la revue'
          }
        >
          <span>
            {' '}
            {/* Requis pour Tooltip sur bouton désactivé */}
            <Button
              variant='contained'
              onClick={onValidate}
              disabled={isValidateDisabled}
            >
              Valider et Passer à la Revue &gt;
            </Button>
          </span>
        </Tooltip>
      </Box>
    </Box>
  );
};

export default DistributionAssignment;
