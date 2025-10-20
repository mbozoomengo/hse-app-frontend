import * as React from 'react';
import { useNavigate } from 'react-router-dom';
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
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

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
  {
    id: 'nom',
    numeric: false,
    disablePadding: true,
    label: 'Nom du département',
  },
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
            padding={headCell.disablePadding ? 'none' : 'normal'}
          >
            <TableSortLabel
              active={orderBy === headCell.id}
              direction={orderBy === headCell.id ? order : 'asc'}
              onClick={createSortHandler(headCell.id)}
            >
              {headCell.label}
              {orderBy === headCell.id && (
                <Box component='span' sx={visuallyHidden}>
                  {order === 'desc' ? 'trié décroissant' : 'trié croissant'}
                </Box>
              )}
            </TableSortLabel>
          </TableCell>
        ))}
      </TableRow>
    </TableHead>
  );
}

export default function DepartementTable() {
  const navigate = useNavigate();
  const [departements, setDepartements] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [nom, setNom] = React.useState('');
  const [error, setError] = React.useState('');
  const [selectedDep, setSelectedDep] = React.useState(null);
  const [openCreate, setOpenCreate] = React.useState(false);
  const [openEdit, setOpenEdit] = React.useState(false);
  const [order, setOrder] = React.useState('asc');
  const [orderBy, setOrderBy] = React.useState('nom');
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(5);

  React.useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Vous n’êtes plus authentifié ; merci de vous reconnecter.');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/departements', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setDepartements(data);
    } catch (err) {
      setError('Erreur lors du chargement des départements');
      console.error('Erreur fetching départements:', err);
    }
  };

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const visibleRows = React.useMemo(() => {
    return [...departements]
      .filter((dep) => dep.nom.toLowerCase().includes(search.toLowerCase()))
      .sort(getComparator(order, orderBy))
      .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  }, [departements, order, orderBy, page, rowsPerPage, search]);

  const handleCreateSubmit = async () => {
    if (!nom.trim()) {
      setError('Le nom est obligatoire');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Vous n’êtes plus authentifié ; merci de vous reconnecter.');
      return;
    }

    try {
      const res = await fetch('http://localhost:5000/api/departements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nom }),
      });

      if (!res.ok) {
        const { message } = await res.json();
        setError(message);
        return;
      }

      setOpenCreate(false);
      setNom('');
      setError('');
      fetchData();
    } catch (err) {
      setError('Erreur lors de la création');
      console.error('Erreur création département :', err);
    }
  };

  const handleEditSubmit = async () => {
    if (!nom.trim()) {
      setError('Le nom est obligatoire');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Vous n’êtes plus authentifié ; merci de vous reconnecter.');
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:5000/api/departements/${selectedDep.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ nom }),
        },
      );

      if (!res.ok) {
        const { message } = await res.json();
        setError(message);
        return;
      }

      setOpenEdit(false);
      setNom('');
      setError('');
      fetchData();
    } catch (err) {
      setError('Erreur lors de la modification');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce département ?')) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Vous n’êtes plus authentifié ; merci de vous reconnecter.');
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/departements/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const { message } = await res.json();
        alert(message);
        return;
      }

      fetchData();
    } catch (err) {
      setError('Erreur lors de la suppression');
    }
  };
    const handleRowClick = (id) => {
      navigate(`/departement-list/${id}/employes`);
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
        <Typography variant='h6'>Liste des départements</Typography>
        <Button
          variant='contained'
          startIcon={<AddIcon />}
          onClick={() => {
            setNom('');
            setError('');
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
            onRequestSort={handleRequestSort}
          />
          <TableBody>
            {visibleRows.map((dep) => (
              <TableRow
                hover
                key={dep.id}
                onClick={() => handleRowClick(dep.id)}
                sx={{ cursor: 'pointer' }}
              >
                <TableCell padding='checkbox'>
                  <Checkbox />
                </TableCell>
                <TableCell padding='none'>{dep.nom}</TableCell>
                <TableCell align='right'>
                  <IconButton
                    color='primary'
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDep(dep);
                      setNom(dep.nom);
                      setOpenEdit(true);
                    }}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    color='error'
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(dep.id);
                    }}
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
        rowsPerPageOptions={[5, 10]}
        component='div'
        count={departements.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={(e, newPage) => setPage(newPage)}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value));
          setPage(0);
        }}
      />

      {/* Modal Création */}
      <Modal open={openCreate} onClose={() => setOpenCreate(false)}>
        <Box sx={modalStyle}>
          <Typography variant='h6' gutterBottom>
            Ajouter un département
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <TextField
            fullWidth
            label='Nom'
            value={nom}
            error={!!error}
            helperText={error}
            onChange={(e) => {
              setNom(e.target.value);
              setError('');
            }}
            sx={{ mb: 2 }}
          />
          <Button fullWidth variant='contained' onClick={handleCreateSubmit}>
            Créer
          </Button>
        </Box>
      </Modal>

      {/* Modal Édition */}
      <Modal open={openEdit} onClose={() => setOpenEdit(false)}>
        <Box sx={modalStyle}>
          <Typography variant='h6' gutterBottom>
            Modifier le département
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <TextField
            fullWidth
            label='Nom'
            value={nom}
            error={!!error}
            helperText={error}
            onChange={(e) => {
              setNom(e.target.value);
              setError('');
            }}
            sx={{ mb: 2 }}
          />
          <Button fullWidth variant='contained' onClick={handleEditSubmit}>
            Enregistrer
          </Button>
        </Box>
      </Modal>
    </Paper>
  );
}

const modalStyle = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  bgcolor: 'background.paper',
  p: 4,
  borderRadius: 2,
  boxShadow: 24,
};
