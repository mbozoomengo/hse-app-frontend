import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Button,
  Checkbox,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Paper,
  Skeleton,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
  Select,
  MenuItem,
  
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

// Comparateurs de tri
function descendingComparator(a, b, orderBy) {
  if (b[orderBy] < a[orderBy]) return -1;
  if (b[orderBy] > a[orderBy]) return 1;
  return 0;
}
function getComparator(order, orderBy) {
  return order === 'desc'
    ? (a, b) => descendingComparator(a, b, orderBy)
    : (a, b) => -descendingComparator(a, b, orderBy);
}

const headCells = [
  { id: 'nom', label: 'Nom' },
  { id: 'prenom', label: 'Prénom' },
  { id: 'departementNom', label: 'Département' },
  { id: 'actions', label: 'Actions', disableSorting: true },
];

function EnhancedTableHead({
  numSelected,
  rowCount,
  order,
  orderBy,
  onSelectAllClick,
  onRequestSort,
}) {
  const createSortHandler = (property) => (event) =>
    onRequestSort(event, property);

  return (
    <TableHead>
      <TableRow>
        <TableCell padding='checkbox'>
          <Checkbox
            color='primary'
            indeterminate={numSelected > 0 && numSelected < rowCount}
            checked={rowCount > 0 && numSelected === rowCount}
            onChange={onSelectAllClick}
            inputProps={{ 'aria-label': 'select all employees' }}
          />
        </TableCell>
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            sortDirection={orderBy === headCell.id ? order : false}
            align={headCell.id === 'actions' ? 'right' : 'left'}
          >
            {headCell.disableSorting ? (
              headCell.label
            ) : (
              <TableSortLabel
                active={orderBy === headCell.id}
                direction={orderBy === headCell.id ? order : 'asc'}
                onClick={createSortHandler(headCell.id)}
              >
                {headCell.label}
                {orderBy === headCell.id ? (
                  <Box component='span' sx={visuallyHidden}>
                    {order === 'desc'
                      ? 'sorted descending'
                      : 'sorted ascending'}
                  </Box>
                ) : null}
              </TableSortLabel>
            )}
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
  );
}

export default function EmployeList() {
  const [employes, setEmployes] = useState([]);
  const [departements, setDepartements] = useState([]);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('nom');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null });
  const [openCreate, setOpenCreate] = useState(false);
  const [openEdit, setOpenEdit] = useState(false);
  const [currentEmp, setCurrentEmp] = useState({
    nom: '',
    prenom: '',
    departement_id: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    await Promise.all([fetchDepartements(), fetchEmployes()]);
    setLoading(false);
  };

  const fetchDepartements = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentification requise');
      const res = await fetch('http://localhost:5000/api/departements', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setDepartements(Array.isArray(data) ? data : []);
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  const fetchEmployes = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentification requise');
      const res = await fetch('http://localhost:5000/api/employes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setEmployes(Array.isArray(data) ? data : []);
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  // ---- Handlers Create/Edit ----
  const handleOpenCreate = () => {
    setCurrentEmp({ nom: '', prenom: '', departement_id: '' });
    setOpenCreate(true);
  };
  const handleCloseCreate = () => setOpenCreate(false);

  const handleOpenEdit = (emp) => {
    setCurrentEmp({
      id: emp.id,
      nom: emp.nom,
      prenom: emp.prenom,
      departement_id: emp.departement_id,
    });
    setOpenEdit(true);
  };
  const handleCloseEdit = () => setOpenEdit(false);

  const handleSubmitCreate = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/employes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nom: currentEmp.nom,
          prenom: currentEmp.prenom,
          departement_id: currentEmp.departement_id,
        }),
      });
      if (!res.ok) throw new Error('Erreur création');
      setSnackbar({ open: true, message: 'Employé créé', severity: 'success' });
      handleCloseCreate();
      fetchData();
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  const handleSubmitEdit = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `http://localhost:5000/api/employes/${currentEmp.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            nom: currentEmp.nom,
            prenom: currentEmp.prenom,
            departement_id: currentEmp.departement_id,
          }),
        },
      );
      if (!res.ok) throw new Error('Erreur mise à jour');
      setSnackbar({
        open: true,
        message: 'Employé modifié',
        severity: 'success',
      });
      handleCloseEdit();
      fetchData();
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = visibleRows.map((n) => n.id);
      setSelected(newSelected);
    } else {
      setSelected([]);
    }
  };

  const handleClick = (id) => {
    const selectedIndex = selected.indexOf(id);
    let newSelected = [];
    if (selectedIndex === -1) newSelected = selected.concat(id);
    else newSelected = selected.filter((s) => s !== id);
    setSelected(newSelected);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Créer un employé
  const handleCreate = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentification requise');

      const res = await fetch('http://localhost:5000/api/employes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nom: currentEmp.nom,
          prenom: currentEmp.prenom,
          departementId: currentEmp.departement_id, // <-- clé attendue par le controller
        }),
      });
      if (!res.ok) throw new Error('Erreur lors de la création');

      setSnackbar({ open: true, message: 'Employé créé', severity: 'success' });
      setOpenCreate(false);
      fetchData();
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  // Mettre à jour un employé
  const handleEdit = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentification requise');

      const res = await fetch(
        `http://localhost:5000/api/employes/${currentEmp.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            nom: currentEmp.nom,
            prenom: currentEmp.prenom,
            departementId: currentEmp.departement_id, // <-- clé attendue par le controller
          }),
        },
      );
      if (!res.ok) throw new Error('Erreur lors de la mise à jour');

      setSnackbar({
        open: true,
        message: 'Employé modifié',
        severity: 'success',
      });
      setOpenEdit(false);
      fetchData();
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  // Supprimer un employé
  const handleDelete = async (id) => {
    if (!window.confirm('Confirmer la suppression ?')) return;

    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentification expirée');

      const res = await fetch(`http://localhost:5000/api/employes/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Erreur lors de la suppression');

      setSnackbar({
        open: true,
        message: 'Employé supprimé',
        severity: 'success',
      });
      fetchData();
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  const confirmDelete = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Authentification expirée');
      await fetch(`http://localhost:5000/api/employes/${deleteDialog.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setSnackbar({
        open: true,
        message: 'Employé supprimé',
        severity: 'success',
      });
      fetchData();
    } catch (err) {
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
    setDeleteDialog({ open: false, id: null });
  };

  const closeSnackbar = () => setSnackbar({ ...snackbar, open: false });

  // Lignes filtrées + triées + pagination
  const visibleRows = useMemo(() => {
    return employes
      .filter((emp) => emp.nom.toLowerCase().includes(search.toLowerCase()))
      .sort(getComparator(order, orderBy))
      .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  }, [employes, search, order, orderBy, page, rowsPerPage]);

  const isSelected = (id) => selected.indexOf(id) !== -1;

  return (
    <Container maxWidth='lg' sx={{ mt: 3 }}>
      <Paper sx={{ p: 3, borderRadius: 2 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 2,
          }}
        >
          <Typography variant='h6'>Liste des employés</Typography>
          <Button
            variant='contained'
            startIcon={<AddIcon />}
            onClick={handleOpenCreate}
            aria-label='Ajouter un employé'
          >
            Ajouter
          </Button>
        </Box>

        <TextField
          label='🔍 Rechercher par nom'
          variant='outlined'
          size='small'
          fullWidth
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          sx={{ mb: 2 }}
        />

        <TableContainer>
          <Table>
            <EnhancedTableHead
              numSelected={selected.length}
              rowCount={visibleRows.length}
              order={order}
              orderBy={orderBy}
              onSelectAllClick={handleSelectAllClick}
              onRequestSort={handleRequestSort}
            />
            <TableBody>
              {loading
                ? Array.from({ length: rowsPerPage }).map((_, idx) => (
                    <TableRow key={idx}>
                      <TableCell padding='checkbox'>
                        <Skeleton
                          variant='rectangular'
                          width={24}
                          height={24}
                        />
                      </TableCell>
                      {headCells.slice(1).map((cell) => (
                        <TableCell key={cell.id}>
                          <Skeleton />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                : visibleRows.map((emp) => {
                    const isItemSelected = isSelected(emp.id);
                    return (
                      <TableRow hover key={emp.id} selected={isItemSelected}>
                        <TableCell padding='checkbox'>
                          <Checkbox
                            checked={isItemSelected}
                            onChange={() => handleClick(emp.id)}
                            inputProps={{
                              'aria-label': `select employee ${emp.nom} ${emp.prenom}`,
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/employes/${emp.id}`}
                            style={{ textDecoration: 'none', color: '#1976d2' }}
                          >
                            {emp.nom}
                          </Link>
                        </TableCell>
                        <TableCell>{emp.prenom}</TableCell>
                        <TableCell>
                          <Link
                            to={`/departement-list/${emp.departement_id}/employes`}
                            style={{ textDecoration: 'none', color: '#1976d2' }}
                          >
                            {emp.departementNom}
                          </Link>
                        </TableCell>
                        <TableCell align='right'>
                          <IconButton
                            aria-label='modifier'
                            onClick={() => handleOpenEdit(emp)}
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            aria-label='supprimer'
                            color='error'
                            onClick={() => handleDelete(emp.id)}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[5, 10]}
          component='div'
          count={employes.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />

        {/* Dialog Création */}
        <Dialog open={openCreate} onClose={handleCloseCreate}>
          <DialogTitle>Créer un employé</DialogTitle>
          <DialogContent>
            <TextField
              label='Nom'
              fullWidth
              margin='dense'
              value={currentEmp.nom}
              onChange={(e) =>
                setCurrentEmp({ ...currentEmp, nom: e.target.value })
              }
            />
            <TextField
              label='Prénom'
              fullWidth
              margin='dense'
              value={currentEmp.prenom}
              onChange={(e) =>
                setCurrentEmp({ ...currentEmp, prenom: e.target.value })
              }
            />
            <Select
              fullWidth
              margin='dense'
              displayEmpty
              value={currentEmp.departement_id}
              onChange={(e) =>
                setCurrentEmp({ ...currentEmp, departement_id: e.target.value })
              }
            >
              <MenuItem value='' disabled>
                Choisir un département
              </MenuItem>
              {departements.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.nom}
                </MenuItem>
              ))}
            </Select>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseCreate}>Annuler</Button>
            <Button variant='contained' onClick={handleCreate}>
              Créer
            </Button>
          </DialogActions>
        </Dialog>

        {/* Dialog Édition */}
        <Dialog open={openEdit} onClose={handleCloseEdit}>
          <DialogTitle>Modifier un employé</DialogTitle>
          <DialogContent>
            <TextField
              label='Nom'
              fullWidth
              margin='dense'
              value={currentEmp.nom}
              onChange={(e) =>
                setCurrentEmp({ ...currentEmp, nom: e.target.value })
              }
            />
            <TextField
              label='Prénom'
              fullWidth
              margin='dense'
              value={currentEmp.prenom}
              onChange={(e) =>
                setCurrentEmp({ ...currentEmp, prenom: e.target.value })
              }
            />
            <Select
              fullWidth
              margin='dense'
              value={currentEmp.departement_id}
              onChange={(e) =>
                setCurrentEmp({ ...currentEmp, departement_id: e.target.value })
              }
            >
              {departements.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.nom}
                </MenuItem>
              ))}
            </Select>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseEdit}>Annuler</Button>
            <Button variant='contained' onClick={handleEdit}>
              Enregistrer
            </Button>
          </DialogActions>
        </Dialog>

        {/* Confirmation Suppression */}
        <Dialog
          open={deleteDialog.open}
          onClose={() => setDeleteDialog({ open: false, id: null })}
        >
          <DialogTitle>Confirmer la suppression</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Voulez-vous vraiment supprimer cet employé ?
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialog({ open: false, id: null })}>
              Annuler
            </Button>
            <Button color='error' onClick={confirmDelete}>
              Supprimer
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={closeSnackbar}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            onClose={closeSnackbar}
            severity={snackbar.severity}
            sx={{ width: '100%' }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Paper>
    </Container>
  );
}
