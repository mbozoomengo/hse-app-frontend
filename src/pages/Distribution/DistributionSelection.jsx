// File: src/pages/Distribution/DistributionSelection.jsx
import React, { useMemo } from 'react';
import {
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  IconButton,
  Typography,
  RadioGroup,
  FormControlLabel,
  Radio,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  Checkbox as MuiCheckbox,
  Grid,
  Alert,
  Paper,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DoNotDisturbOnOutlinedIcon from '@mui/icons-material/DoNotDisturbOnOutlined';

const DistributionSelection = ({
  targetType,
  setTargetType,
  searchName,
  setSearchName,
  filterDept,
  setFilterDept,
  selectedDepartments,
  setSelectedDepartments,
  selectionModel,
  setSelectionModel,
  employees,
  departments,
  pageSize,
  setPageSize,
  onNext,
  isReceivedRecently, // Reçu pour la légende (même si non utilisé directement dans les lignes ici)
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const filteredEmployees = useMemo(
    () =>
      employees.filter((emp) => {
        const fullName = `${emp.nom || ''} ${emp.prenom || ''}`.toLowerCase();
        const matchesName = searchName
          ? fullName.includes(searchName.toLowerCase())
          : true;
        const matchesDept = filterDept
          ? (emp.departementNom?.trim() || '') === filterDept
          : true;
        return matchesName && matchesDept;
      }),
    [employees, searchName, filterDept],
  );

  const employeesInSelectedDeptsCount = useMemo(() => {
    if (targetType === 'department' && selectedDepartments.length > 0) {
      return employees.filter((emp) =>
        selectedDepartments.includes(emp.departementNom?.trim()),
      ).length;
    }
    return 0;
  }, [employees, selectedDepartments, targetType]);

  const columns = [
    { field: 'nom', headerName: 'Nom', flex: 1, minWidth: 150 },
    { field: 'prenom', headerName: 'Prénom', flex: 1, minWidth: 150 },
    { field: 'departement', headerName: 'Département', flex: 1, minWidth: 150 },
    
  ];

  const rows = filteredEmployees.map((emp) => ({
    id: emp.id,
    nom: emp.nom,
    prenom: emp.prenom,
    departement: emp.departementNom?.trim() || 'N/A',
  }));

  const isNextDisabled =
    targetType === 'employees'
      ? selectionModel.length === 0
      : selectedDepartments.length === 0;

  return (
    <Box component={Paper} elevation={0} sx={{ p: { xs: 1, sm: 2 } }}>
      <FormControl component='fieldset' sx={{ mb: 2 }}>
        <RadioGroup
          row
          aria-label='Type de cible'
          name='targetType'
          value={targetType}
          onChange={(e) => setTargetType(e.target.value)}
        >
          <FormControlLabel
            value='employees'
            control={<Radio />}
            label='Par employés'
          />
          <FormControlLabel
            value='department'
            control={<Radio />}
            label='Par départements entiers'
          />
        </RadioGroup>
      </FormControl>

      <Paper variant='outlined' sx={{ p: 2, mb: 2 }}>
        <Typography variant='subtitle2' gutterBottom>
          Filtres et sélection
        </Typography>
        <Grid container spacing={2} alignItems='center'>
          {targetType === 'employees' ? (
            <>
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                   sx={{ minWidth: 150 }}
                  id='search-name'
                  label='Rechercher par nom/prénom'
                  size='small'
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <FormControl  sx={{ minWidth: 150 }} size='small'>
                  <InputLabel id='filter-dept-label' shrink={filterDept !== ''}>
                    Département
                  </InputLabel>

                  <Select
                    labelId='filter-dept-label'
                    id='filter-dept'
                    value={filterDept}
                    label='Filtrer par département'
                    onChange={(e) => setFilterDept(e.target.value)}
                  >
                    <MenuItem value=''>
                      <em>Tous les départements</em>
                    </MenuItem>
                    {departments.map((d) => (
                      <MenuItem key={d.id} value={d.nom?.trim()}>
                        {d.nom?.trim()}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </>
          ) : (
            <Grid item xs={12} md={8}>
              <FormControl  sx={{ minWidth: 150 }} size='small'>
                <InputLabel id='select-depts-label'>
                  Sélectionner des départements
                </InputLabel>
                <Select
                  labelId='select-depts-label'
                  id='select-depts'
                  multiple
                  value={selectedDepartments}
                  onChange={(e) =>
                    setSelectedDepartments(
                      typeof e.target.value === 'string'
                        ? e.target.value.split(',')
                        : e.target.value,
                    )
                  }
                  label='Sélectionner des départements'
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((value) => (
                        <Chip key={value} label={value} size='small' />
                      ))}
                    </Box>
                  )}
                >
                  {departments.map((d) => (
                    <MenuItem key={d.id} value={d.nom?.trim()}>
                      <MuiCheckbox
                        checked={
                          selectedDepartments.indexOf(d.nom?.trim()) > -1
                        }
                      />
                      <ListItemText primary={d.nom?.trim()} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}
          <Grid
            item
            xs={12}
            sm={targetType === 'employees' ? 12 : 6}
            md={4}
            container
            alignItems='center'
            justifyContent='flex-end'
          >
            <Tooltip title="Info: Une distribution récente (moins de 3 mois) pour un employé et un équipement spécifique peut nécessiter une justification pour être outrepassée à l'étape suivante.">
              <IconButton aria-label='Information sur le délai de distribution'>
                <InfoOutlinedIcon />
              </IconButton>
            </Tooltip>
          </Grid>
        </Grid>
        {targetType === 'department' && selectedDepartments.length > 0 && (
          <Alert severity='info' sx={{ mt: 2 }}>
            {employeesInSelectedDeptsCount} employé(s) concerné(s) par les{' '}
            {selectedDepartments.length} département(s) sélectionné(s). Tous les
            équipements leur seront proposés à l'étape suivante.
          </Alert>
        )}
      </Paper>

      {targetType === 'employees' && (
        <>
          <Box sx={{ display: 'flex', gap: 2, mb: 1, flexWrap: 'wrap' }}>
            <Chip
              icon={<CheckCircleOutlineIcon />}
              label='Employé sélectionnable'
              size='small'
              color='success'
              variant='outlined'
            />
            <Chip
              icon={<DoNotDisturbOnOutlinedIcon />}
              label="Distribution récente (sera grisé à l'étape 2)"
              size='small'
              color='warning'
              variant='outlined'
            />
          </Box>

          {filteredEmployees.length === 0 && searchName ? (
            <Typography variant='body1' sx={{ my: 2 }}>
              Aucun employé ne correspond à vos critères de recherche.
            </Typography>
          ) : isMobile && filteredEmployees.length > 0 ? (
            <List
              dense
              component={Paper}
              variant='outlined'
              sx={{ maxHeight: 300, overflow: 'auto', mb: 2 }}
            >
              {rows.map((row) => (
                <ListItem
                  key={row.id}
                  button
                  onClick={() => {
                    const newSelectionModel = selectionModel.includes(row.id)
                      ? selectionModel.filter((id) => id !== row.id)
                      : [...selectionModel, row.id];
                    setSelectionModel(newSelectionModel);
                  }}
                >
                  <MuiCheckbox
                    edge='start'
                    checked={selectionModel.includes(row.id)}
                    tabIndex={-1}
                    disableRipple
                    inputProps={{
                      'aria-labelledby': `employee-label-${row.id}`,
                    }}
                  />
                  <ListItemText
                    id={`employee-label-${row.id}`}
                    primary={`${row.nom} ${row.prenom}`}
                    secondary={row.departement}
                  />
                </ListItem>
              ))}
            </List>
          ) : (
            <Box sx={{ height: 450, width: '100%', mb: 2 }}>
              <DataGrid
                aria-label='Liste des employés'
                rows={rows}
                columns={columns}
                pageSize={pageSize}
                onPageSizeChange={(newPageSize) => setPageSize(newPageSize)}
                rowsPerPageOptions={[5, 10, 20, 50]}
                checkboxSelection
                disableSelectionOnClick
                rowSelectionModel={selectionModel}
                onRowSelectionModelChange={(newModel) => {
                  setSelectionModel(newModel);
                }}
                components={{ Toolbar: GridToolbar }}
                // localeText={frFR.components.MuiDataGrid.defaultProps.localeText} // French localization
                sx={{ border: 1, borderColor: 'divider' }}
              />
            </Box>
          )}
        </>
      )}

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mt: 2,
        }}
      >
        <Typography variant='body2' color='text.secondary'>
          {targetType === 'employees'
            ? `${selectionModel.length} employé(s) sélectionné(s)`
            : `${selectedDepartments.length} département(s) sélectionné(s)`}
        </Typography>
        <Tooltip
          title={
            isNextDisabled
              ? targetType === 'employees'
                ? 'Veuillez sélectionner au moins un employé.'
                : 'Veuillez sélectionner au moins un département.'
              : "Passer à l'assignation"
          }
        >
          <span>
            {' '}
            {/* Span requis pour que Tooltip fonctionne sur un bouton désactivé */}
            <Button
              variant='contained'
              onClick={onNext}
              disabled={isNextDisabled}
            >
              Suivant &gt;
            </Button>
          </span>
        </Tooltip>
      </Box>
    </Box>
  );
};

export default DistributionSelection;
