  
// DepartmentPresenceAccordion.jsx
import React from 'react';
import {
  Paper, Box, Typography, Collapse, Grid, FormControlLabel, Checkbox, IconButton, Chip
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';

export default function DepartmentPresenceAccordion({
  depId,
  department,
  employesInDept,
  presenceStateForDep, // { all: bool, employes: {empId: bool}, expanded: bool }
  onToggleExpand,
  onToggleAllEmployes,
  onToggleEmployePresence,
  getTauxColor,
}) {
  const presentsInDeptCount = employesInDept.filter(
    (emp) => presenceStateForDep?.employes?.[emp.id],
  ).length;
  const tauxDept = employesInDept.length
    ? ((presentsInDeptCount / employesInDept.length) * 100).toFixed(2)
    : '0.00';
  const isExpanded = !!presenceStateForDep?.expanded;

  return (
    <Paper
      elevation={1}
      sx={{
        border: '1px solid',
        borderColor: isExpanded ? 'primary.light' : 'grey.200',
        borderRadius: 1.5,
        overflow: 'hidden',
      }}
    >
      <Box
        onClick={() => onToggleExpand(depId)}
        sx={{
          p: 1.5,
          cursor: 'pointer',
          bgcolor: isExpanded ? 'primary.50' : 'grey.50',
          '&:hover': { bgcolor: isExpanded ? 'primary.100' : 'grey.100' },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 500,
              fontSize: '1.1rem',
              color: isExpanded ? 'primary.main' : 'text.primary',
            }}
          >
            {department?.nom || `Département ID: ${depId}`}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {employesInDept.length} employé{employesInDept.length !== 1 ? 's' : ''} ({presentsInDeptCount} présent{presentsInDeptCount !== 1 ? 's' : ''})
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            label={`${tauxDept}%`}
            size="small"
            sx={{ bgcolor: getTauxColor(tauxDept), color: 'white', fontWeight: 'bold' }}
          />
          <FormControlLabel
            label={<Typography variant="caption" sx={{ fontWeight: 500 }}>Tous</Typography>}
            labelPlacement="start"
            sx={{ ml: 0, mr: 0 }}
            control={
              <Checkbox
                size="small"
                checked={!!presenceStateForDep?.all && employesInDept.length > 0}
                indeterminate={
                  presentsInDeptCount > 0 &&
                  presentsInDeptCount < employesInDept.length &&
                  !presenceStateForDep?.all
                }
                onChange={(e) => onToggleAllEmployes(depId, e.target.checked)}
                onClick={(event) => event.stopPropagation()}
              />
            }
            onClick={(event) => event.stopPropagation()}
          />
          <IconButton
            size="small"
            sx={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
          >
            <ExpandMoreIcon />
          </IconButton>
        </Box>
      </Box>
      <Collapse in={isExpanded} timeout="auto" unmountOnExit>
        <Box sx={{ p: 1.5, maxHeight: 250, overflowY: 'auto', bgcolor: 'white' }}>
          {employesInDept.length > 0 ? (
            <Grid container spacing={1}>
              {employesInDept.map((emp) => (
                <Grid item xs={12} sm={6} md={4} key={emp.id}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 1,
                      border: '1px solid',
                      borderColor: presenceStateForDep?.employes?.[emp.id] ? 'success.light' : 'grey.200',
                      borderRadius: 1,
                      bgcolor: presenceStateForDep?.employes?.[emp.id] ? 'success.50' : 'background.paper',
                      cursor: 'pointer',
                      '&:hover': { borderColor: 'primary.main' },
                    }}
                    onClick={() => onToggleEmployePresence(depId, emp.id, !presenceStateForDep?.employes?.[emp.id])}
                  >
                    <FormControlLabel
                      sx={{ width: '100%', m: 0 }}
                      control={
                        <Checkbox
                          size="small"
                          checked={!!presenceStateForDep?.employes?.[emp.id]}
                          sx={{ p: 0.5, mr: 0.5 }}
                        />
                      }
                      label={
                        <Box>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: presenceStateForDep?.employes?.[emp.id] ? 500 : 400,
                              color: presenceStateForDep?.employes?.[emp.id] ? 'success.dark' : 'text.primary',
                            }}
                          >
                            {emp.nom || 'Nom'} {emp.prenom || ''}
                          </Typography>
                          {emp.poste && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {emp.poste}
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                  </Paper>
                </Grid>
              ))}
            </Grid>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
              Aucun employé à afficher pour ce département ou liste en cours de chargement.
            </Typography>
          )}
        </Box>
      </Collapse>
    </Paper>
  );
}