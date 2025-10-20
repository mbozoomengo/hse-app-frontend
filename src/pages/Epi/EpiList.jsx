import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  Toolbar,
  IconButton,
  CircularProgress,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme,
  useMediaQuery,
  Card,
  CardContent,
  CardActions,
  Tooltip,
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { Link } from 'react-router-dom';
import {
  Edit as EditIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';

// Comparateurs pour tri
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

// Définition des colonnes
const headCells = [
  { id: 'nom', numeric: false, disablePadding: true, label: 'Nom' },
  { id: 'quantite', numeric: true, disablePadding: false, label: 'Quantité' },
  { id: 'actions', numeric: false, disablePadding: false, label: 'Actions' },
];

// En-tête de table avec checkbox “select all”
function EnhancedTableHead({
  numSelected,
  rowCount,
  onSelectAllClick,
  order,
  orderBy,
  onRequestSort,
}) {
  const theme = useTheme(); // <— voilà le fix

  const createSortHandler = (property) => (event) => {
    onRequestSort(event, property);
  };

  return (
    <TableHead>
      <TableRow
        sx={{
          position: 'sticky',
          top: 0,
          backgroundColor: theme.palette.background.paper,
          zIndex: 10,
        }}
      >
        <TableCell padding='checkbox'>
          <Checkbox
            color='primary'
            indeterminate={numSelected > 0 && numSelected < rowCount}
            checked={rowCount > 0 && numSelected === rowCount}
            onChange={onSelectAllClick}
            inputProps={{ 'aria-label': 'select all epis' }}
          />
        </TableCell>
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            align={headCell.numeric ? 'right' : 'left'}
            padding={headCell.disablePadding ? 'none' : 'normal'}
            sortDirection={orderBy === headCell.id ? order : false}
          >
            <TableSortLabel
              active={orderBy === headCell.id}
              direction={orderBy === headCell.id ? order : 'asc'}
              onClick={createSortHandler(headCell.id)}
            >
              {headCell.label}
              {orderBy === headCell.id && (
                <Box component='span' sx={visuallyHidden}>
                  {order === 'desc' ? 'tri décroissant' : 'tri croissant'}
                </Box>
              )}
            </TableSortLabel>
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
  );
}

function EnhancedTableToolbar({ numSelected, onBulkDelete, onBulkExport }) {
  return (
    <Toolbar
      sx={{
        pl: { sm: 2 },
        pr: { xs: 1, sm: 1 },
        ...(numSelected > 0 && {
          bgcolor: (theme) =>
            theme.palette.mode === 'light'
              ? theme.palette.primary.light
              : theme.palette.primary.dark,
        }),
      }}
    >
      {numSelected > 0 ? (
        <Typography
          sx={{ flex: '1 1 100%' }}
          color='inherit'
          variant='subtitle1'
        >
          {numSelected} sélectionné{numSelected > 1 ? 's' : ''}
        </Typography>
      ) : (
        <Typography sx={{ flex: '1 1 100%' }} variant='h6'>
          Liste des EPI
        </Typography>
      )}
    </Toolbar>
  );
}

export default function EpiList() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // États
  const [epis, setEpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });

  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('nom');
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const [openEdit, setOpenEdit] = useState(false);
  const [openCreate, setOpenCreate] = useState(false);
  const [selectedEpi, setSelectedEpi] = useState(null);
  const [nom, setNom] = useState('');
  const [quantite, setQuantite] = useState('');
  const [editLoading, setEditLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const handleDeleteClick = (id) => {
    setDeleteTargetId(id);
    setDeleteDialogOpen(true);
  };

  // Chargement des données
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return setSnackbar({
        open: true,
        message: 'Non authentifié. Veuillez vous reconnecter.',
        severity: 'error',
      });
    }
    try {
      const res = await fetch('http://localhost:5000/api/epi', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Erreur réseau');
      const data = await res.json();
      setEpis(data);
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Impossible de charger les EPI.',
        severity: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  // Tri
  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  // Sélection
  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelecteds = visibleRows.map((n) => n.id);
      setSelected(newSelecteds);
      return;
    }
    setSelected([]);
  };
  const handleClick = (event, id) => {
    const selectedIndex = selected.indexOf(id);
    let newSelected = [];
    if (selectedIndex === -1) {
      newSelected = newSelected.concat(selected, id);
    } else if (selectedIndex === 0) {
      newSelected = newSelected.concat(selected.slice(1));
    } else if (selectedIndex === selected.length - 1) {
      newSelected = newSelected.concat(selected.slice(0, -1));
    } else if (selectedIndex > 0) {
      newSelected = newSelected.concat(
        selected.slice(0, selectedIndex),
        selected.slice(selectedIndex + 1),
      );
    }
    setSelected(newSelected);
  };

  // Filtrage + pagination + tri
  const visibleRows = useMemo(() => {
    return [...epis]
      .filter((row) => row.nom.toLowerCase().includes(search.toLowerCase()))
      .sort(getComparator(order, orderBy))
      .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  }, [epis, search, order, orderBy, page, rowsPerPage]);

  // SnackBar
  const handleCloseSnackbar = (_, reason) => {
    if (reason === 'clickaway') return;
    setSnackbar({ ...snackbar, open: false });
  };

  const performDelete = async () => {
    const id = deleteTargetId;
    setDeleteDialogOpen(false);
    const token = localStorage.getItem('token');
    if (!token) {
      return setSnackbar({
        open: true,
        message: 'Non authentifié.',
        severity: 'error',
      });
    }
    try {
      const res = await fetch(`http://localhost:5000/api/epi/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      await fetchData();
      setSnackbar({
        open: true,
        message: 'EPI supprimé.',
        severity: 'success',
      });
    } catch {
      setSnackbar({
        open: true,
        message: 'Erreur lors de la suppression.',
        severity: 'error',
      });
    }
  };

  // Ouvre modal édition
  const handleEdit = (epi) => {
    setSelectedEpi(epi);
    setNom(epi.nom);
    setQuantite(epi.quantite);
    setOpenEdit(true);
  };

  // Submit édition
  const handleEditSubmit = async () => {
    const nomError = !nom.trim();
    const qtyError = isNaN(quantite) || quantite < 0;
    if (nomError || qtyError) return;
    setEditLoading(true);
    const token = localStorage.getItem('token');
    if (!token) {
      setSnackbar({
        open: true,
        message: 'Non authentifié.',
        severity: 'error',
      });
      setEditLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `http://localhost:5000/api/epi/${selectedEpi.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ nom, quantite: parseInt(quantite, 10) }),
        },
      );
      if (!res.ok) throw new Error();
      await fetchData();
      setOpenEdit(false);
      setSnackbar({ open: true, message: 'EPI modifié.', severity: 'success' });
    } catch {
      setSnackbar({
        open: true,
        message: 'Erreur lors de la modification.',
        severity: 'error',
      });
    } finally {
      setEditLoading(false);
    }
  };

  // Submit création
  const handleCreateSubmit = async () => {
    const nomError = !nom.trim();
    const qtyError = isNaN(quantite) || quantite < 0;
    if (nomError || qtyError) return;
    setCreateLoading(true);
    const token = localStorage.getItem('token');
    if (!token) {
      setSnackbar({
        open: true,
        message: 'Non authentifié.',
        severity: 'error',
      });
      setCreateLoading(false);
      return;
    }
    try {
      const res = await fetch('http://localhost:5000/api/epi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nom, quantite: parseInt(quantite, 10) }),
      });
      if (!res.ok) throw new Error();
      await fetchData();
      setOpenCreate(false);
      setSnackbar({ open: true, message: 'EPI créé.', severity: 'success' });
    } catch {
      setSnackbar({
        open: true,
        message: 'Erreur lors de la création.',
        severity: 'error',
      });
    } finally {
      setCreateLoading(false);
    }
  };

  // Erreurs inline
  const nomError = !nom.trim();
  const qtyError = isNaN(quantite) || quantite < 0;

  return (
    <Paper variant='outlined' sx={{ p: 3 }}>
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <EnhancedTableToolbar
          numSelected={selected.length}
          onBulkDelete={() => {
            /* open dialog bulk delete */
          }}
          onBulkExport={() => {
            /* exporter CSV*/
          }}
        />

        <Button
          variant='contained'
          startIcon={<AddIcon />}
          onClick={() => {
            setNom('');
            setQuantite('');
            setOpenCreate(true);
          }}
        >
          Ajouter
        </Button>
      </Box>

      <TextField
        label='🔍 Rechercher par nom'
        variant='outlined'
        size='small'
        fullWidth
        sx={{ mb: 2 }}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : isMobile ? (
        // Vue “cartes” pour mobile
        <Box>
          {visibleRows.map((row) => (
            <Card key={row.id} variant='outlined' sx={{ mb: 2 }}>
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Typography variant='h6'>{row.nom}</Typography>
                  <Checkbox
                    color='primary'
                    checked={selected.includes(row.id)}
                    onChange={(e) => handleClick(e, row.id)}
                    inputProps={{ 'aria-label': `select epi ${row.nom}` }}
                  />
                </Box>
                <Typography variant='body2'>
                  Quantité : {row.quantite}
                </Typography>
              </CardContent>
              <CardActions>
                <IconButton color='primary' onClick={() => handleEdit(row)}>
                  <EditIcon />
                </IconButton>

                <IconButton
                  color='error'
                  onClick={() => handleDeleteClick(row.id)}
                >
                  <DeleteIcon />
                </IconButton>
              </CardActions>
            </Card>
          ))}
        </Box>
      ) : (
        // Vue “table” pour desktop
        <Box sx={{ width: '100%', overflowX: 'auto' }}>
          <TableContainer component={Paper} variant='outlined'>
            <Table>
              <EnhancedTableHead
                numSelected={selected.length}
                rowCount={visibleRows.length}
                onSelectAllClick={handleSelectAllClick}
                order={order}
                orderBy={orderBy}
                onRequestSort={handleRequestSort}
              />
              <TableBody>
                {visibleRows.map((row) => {
                  const isItemSelected = selected.includes(row.id);
                  return (
                    <TableRow
                      hover
                      role='checkbox'
                      aria-checked={isItemSelected}
                      tabIndex={-1}
                      key={row.id}
                      selected={isItemSelected}
                    >
                      <TableCell padding='checkbox'>
                        <Checkbox
                          color='primary'
                          checked={isItemSelected}
                          onChange={(e) => handleClick(e, row.id)}
                          inputProps={{
                            'aria-labelledby': `epi-checkbox-${row.id}`,
                          }}
                        />
                      </TableCell>
                      <TableCell component='th' scope='row' padding='none'>
                        <Link to={`/epi-detail/${row.id}`}>{row.nom}</Link>
                      </TableCell>
                      <TableCell align='right'>{row.quantite}</TableCell>
                      <TableCell align='right'>
                        <IconButton
                          color='primary'
                          onClick={() => handleEdit(row)}
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          color='error'
                          onClick={() => handleDeleteClick(row.id)}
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
        </Box>
      )}

      {/* Pagination */}
      {!loading && (
        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component='div'
          count={epis.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      )}

      {/* Dialog Edit */}
      <Dialog open={openEdit} onClose={() => setOpenEdit(false)}>
        <DialogTitle>Modifier EPI</DialogTitle>
        <DialogContent>
          <TextField
            label='Nom'
            variant='outlined'
            fullWidth
            sx={{ mt: 1 }}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            error={nomError}
            helperText={nomError && 'Le nom est obligatoire.'}
          />
          <TextField
            label='Quantité'
            variant='outlined'
            fullWidth
            sx={{ mt: 2 }}
            type='number'
            value={quantite}
            onChange={(e) => setQuantite(e.target.value)}
            error={qtyError}
            helperText={qtyError && 'Quantité invalide.'}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleEditSubmit}
            disabled={editLoading || nomError || qtyError}
            variant='contained'
          >
            {editLoading ? <CircularProgress size={24} /> : 'Enregistrer'}
          </Button>
          <Button onClick={() => setOpenEdit(false)} variant='outlined'>
            Annuler
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Create */}
      <Dialog open={openCreate} onClose={() => setOpenCreate(false)}>
        <DialogTitle>Créer un EPI</DialogTitle>
        <DialogContent>
          <TextField
            label='Nom'
            variant='outlined'
            fullWidth
            sx={{ mt: 1 }}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            error={nomError}
            helperText={nomError && 'Le nom est obligatoire.'}
          />
          <TextField
            label='Quantité'
            variant='outlined'
            fullWidth
            sx={{ mt: 2 }}
            type='number'
            value={quantite}
            onChange={(e) => setQuantite(e.target.value)}
            error={qtyError}
            helperText={qtyError && 'Quantité invalide.'}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCreateSubmit}
            disabled={createLoading || nomError || qtyError}
            variant='contained'
          >
            {createLoading ? <CircularProgress size={24} /> : 'Créer'}
          </Button>
          <Button onClick={() => setOpenCreate(false)} variant='outlined'>
            Annuler
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Confirmer la suppression ?</DialogTitle>
        <DialogContent>
          <Typography>Voulez-vous vraiment supprimer cet EPI ?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Annuler</Button>
          <Button variant='contained' color='error' onClick={performDelete}>
            Supprimer
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
}
