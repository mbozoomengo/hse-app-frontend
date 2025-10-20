import * as React from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  Paper,
  Checkbox,
  TextField,
  Modal,
  Button,
  IconButton,
  Typography,
  Divider,
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import {
  Edit as EditIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';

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
  { id: 'nom', numeric: false, disablePadding: true, label: 'Nom' },
  { id: 'prenom', numeric: false, disablePadding: false, label: 'Prénom' },
  { id: 'actions', numeric: false, disablePadding: false, label: 'Actions' },
];

function EnhancedTableHead({ order, orderBy, onRequestSort }) {
  const createSortHandler = (property) => (event) => {
    onRequestSort(event, property);
  };

  return (
    <TableHead>
      <TableRow>
        <TableCell padding='checkbox'>
          <Checkbox color='primary' />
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
              {orderBy === headCell.id ? (
                <Box component='span' sx={visuallyHidden}>
                  {order === 'desc' ? 'tri décroissant' : 'tri croissant'}
                </Box>
              ) : null}
            </TableSortLabel>
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
  );
}

export default function PersonnelHseTable() {
  const [personnels, setPersonnels] = React.useState([]);
  const [order, setOrder] = React.useState('asc');
  const [orderBy, setOrderBy] = React.useState('nom');
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(5);
  const [search, setSearch] = React.useState('');
  const [openEditModal, setOpenEditModal] = React.useState(false);
  const [openCreate, setOpenCreate] = React.useState(false);
  const [selectedPersonnel, setSelectedPersonnel] = React.useState(null);
  const [nom, setNom] = React.useState('');
  const [prenom, setPrenom] = React.useState('');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      return alert('Tu n’es plus authentifié, merci de te reconnecter.');
    }

    try {
      const res = await fetch('http://localhost:5000/api/personnels', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`, // Ajouter le token à la requête
        },
      });
      const data = await res.json();
      setPersonnels(data);
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const validate = () => {
    if (!nom.trim()) {
      setError('Nom est requis.');
      return false;
    }
    if (nom.length < 2 && prenom.length < 2) {
      setError('Nom&Prénom doit avoir au moins 2 caractères.');
      return false;
    }
    const duplicate = personnels.find(
      (p) =>
        p.nom.toLowerCase() === nom.toLowerCase() &&
        p.prenom.toLowerCase() === prenom.toLowerCase() &&
        (!selectedPersonnel || p.id !== selectedPersonnel.id),
    );
    if (duplicate) {
      setError('Ce personnel existe déjà.');
      return false;
    }
    setError('');
    return true;
  };

  const visibleRows = React.useMemo(
    () =>
      personnels
        .filter((p) => p.nom.toLowerCase().includes(search.toLowerCase()))
        .sort(getComparator(order, orderBy))
        .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [personnels, order, orderBy, page, rowsPerPage, search],
  );

  const handleEdit = (p) => {
    setSelectedPersonnel(p);
    setNom(p.nom);
    setPrenom(p.prenom);
    setOpenEditModal(true);
    setError('');
  };

  const handleDelete = async (id) => {
    // Vérifier si l'utilisateur est authentifié avant de procéder
    const token = localStorage.getItem('token');
    if (!token) {
      return alert('Vous n’êtes plus authentifié, merci de vous reconnecter.');
    }

    // Confirmer la suppression
    if (!window.confirm('Confirmer la suppression ?')) return;

    try {
      await fetch(`http://localhost:5000/api/personnels/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`, // Ajouter le token à la requête
        },
      });
      fetchData(); // Recharger les données après suppression
    } catch (err) {
      console.error('Erreur suppression:', err);
    }
  };

  const handleEditSubmit = async () => {
    if (!validate()) return;

    // 1. Vérifier si l'utilisateur est authentifié
    const token = localStorage.getItem('token');
    if (!token) {
      return alert('Vous n’êtes plus authentifié, merci de vous reconnecter.');
    }

    try {
      // 2. Requête PATCH avec en-tête Authorization
      await fetch(
        `http://localhost:5000/api/personnels/${selectedPersonnel.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`, // Ajouter le token à la requête
          },
          body: JSON.stringify({ nom, prenom }),
        },
      );

      setOpenEditModal(false);
      fetchData();
    } catch (err) {
      console.error('Erreur modification:', err);
    }
  };

  const handleCreateSubmit = async () => {
    // 1. Validation des champs nom et prénom
    if (!nom.trim() || !prenom.trim()) {
      return alert('Nom et prénom requis');
    }

    // 2. Récupération du token JWT
    const token = localStorage.getItem('token');
    if (!token) {
      return alert('Vous n’êtes plus authentifié, merci de vous reconnecter.');
    }

    try {
      // 3. Requête POST avec en-tête Authorization
      const response = await fetch('http://localhost:5000/api/personnels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`, // Ajouter le token à la requête
        },
        body: JSON.stringify({
          nom,
          prenom,
        }),
      });

      // 4. Gestion des erreurs API
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || 'Erreur lors de la création du personnel',
        );
      }

      // 5. Succès : fermer la modale et recharger la liste
      setOpenCreate(false);
      setNom('');
      setPrenom('');
      fetchData();
    } catch (err) {
      // 6. Erreur réseau ou exception
      alert('Erreur : ' + err.message);
      console.error('Erreur création personnel :', err);
    }
  };

  const modalStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: 400,
    bgcolor: 'background.paper',
    p: 4,
    boxShadow: 24,
    borderRadius: 2,
  };

  return (
    <Paper sx={{ p: 3, borderRadius: 2 }}>
      <Box
        sx={{
          mb: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant='h6'>Liste du personnel </Typography>
        <Button
          variant='contained'
          startIcon={<AddIcon />}
          onClick={() => {
            setNom('');
            setPrenom('');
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

      <TableContainer>
        <Table>
          <EnhancedTableHead
            order={order}
            orderBy={orderBy}
            onRequestSort={(e, p) => {
              const isAsc = orderBy === p && order === 'asc';
              setOrder(isAsc ? 'desc' : 'asc');
              setOrderBy(p);
            }}
          />
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell padding='checkbox'>
                  <Checkbox checked={false} />
                </TableCell>
                <TableCell padding='none'>{row.nom}</TableCell>
                <TableCell align='right'>{row.prenom}</TableCell>
                <TableCell align='right'>
                  <IconButton color='primary' onClick={() => handleEdit(row)}>
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    color='error'
                    onClick={() => handleDelete(row.id)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        rowsPerPageOptions={[10, 25, 50]}
        component='div'
        count={personnels.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={(e, newPage) => setPage(newPage)}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
      />

      {/* Modal Modifier */}
      <Modal open={openEditModal} onClose={() => setOpenEditModal(false)}>
        <Box sx={modalStyle}>
          <Typography variant='h6'>Modifier Personnel HSE</Typography>
          <Divider sx={{ my: 2 }} />
          <TextField
            label='Nom'
            variant='outlined'
            fullWidth
            sx={{ mb: 2 }}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
          <TextField
            label='Prénom'
            variant='outlined'
            fullWidth
            sx={{ mb: 2 }}
            value={prenom}
            onChange={(e) => setPrenom(e.target.value)}
          />
          {error && <Typography color='error'>{error}</Typography>}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              variant='contained'
              color='primary'
              onClick={handleEditSubmit}
            >
              Enregistrer
            </Button>
            <Button
              variant='outlined'
              color='error'
              onClick={() => setOpenEditModal(false)}
            >
              Annuler
            </Button>
          </Box>
        </Box>
      </Modal>

      {/* Modal Créer */}
      <Modal open={openCreate} onClose={() => setOpenCreate(false)}>
        <Box sx={modalStyle}>
          <Typography variant='h6'>Créer un Personnel HSE</Typography>
          <Divider sx={{ my: 2 }} />
          <TextField
            label='Nom'
            variant='outlined'
            fullWidth
            sx={{ mb: 2 }}
            value={nom}
            onChange={(e) => setNom(e.target.value)}
          />
          <TextField
            label='Prénom'
            variant='outlined'
            fullWidth
            sx={{ mb: 2 }}
            value={prenom}
            onChange={(e) => setPrenom(e.target.value)}
          />
          {error && <Typography color='error'>{error}</Typography>}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              variant='contained'
              color='primary'
              onClick={handleCreateSubmit}
            >
              Créer
            </Button>
            <Button
              variant='outlined'
              color='error'
              onClick={() => setOpenCreate(false)}
            >
              Annuler
            </Button>
          </Box>
        </Box>
      </Modal>
    </Paper>
  );
}
