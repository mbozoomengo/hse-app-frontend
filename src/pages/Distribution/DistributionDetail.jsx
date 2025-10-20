import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Box,
  Container,
  Card,
  CardHeader,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  CircularProgress,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
} from '@mui/material';
import Autocomplete from '@mui/material/Autocomplete';
import axios from 'axios';
import { formatDate } from '../../utils/formatUtils';

export default function EmployeeDetail() {
  const { id } = useParams();
  const empId = parseInt(id, 10);

  const [employee, setEmployee] = useState(null);
  const [distributions, setDistributions] = useState([]);
  const [epis, setEpis] = useState([]);
  const [selectedEpis, setSelectedEpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });
  const [confirmDialog, setConfirmDialog] = useState({ open: false });

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const [empRes, distRes, epiRes] = await Promise.all([
          axios.get(`http://localhost:5000/api/employes/${empId}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get('http://localhost:5000/api/distributions', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get('http://localhost:5000/api/epi', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setEmployee(empRes.data);
        const allDists = Array.isArray(distRes.data) ? distRes.data : [];
        setDistributions(
          allDists
            .filter((d) => d.employe_id === empId)
            .sort(
              (a, b) =>
                new Date(b.date_distribution) - new Date(a.date_distribution),
            ),
        );
        setEpis(Array.isArray(epiRes.data) ? epiRes.data : []);
      } catch (err) {
        setError(
          'Erreur de chargement : ' +
            (err.response?.data?.message || err.message),
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [empId]);

  const handlePageChange = (event, newPage) => setPage(newPage);
  const handleRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const openConfirm = () =>
    selectedEpis.length > 0 && setConfirmDialog({ open: true });
  const closeConfirm = () => setConfirmDialog({ open: false });

  const handleDistribute = async () => {
    closeConfirm();
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        'http://localhost:5000/api/distributions',
        { employeId: empId, epiIds: selectedEpis.map((e) => e.id) },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setSelectedEpis([]);
      setSnackbar({
        open: true,
        message: 'Distribution réussie',
        severity: 'success',
      });
      // recharge historique
      const res = await axios.get('http://localhost:5000/api/distributions', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const allD = Array.isArray(res.data) ? res.data : [];
      setDistributions(
        allD
          .filter((d) => d.employe_id === empId)
          .sort(
            (a, b) =>
              new Date(b.date_distribution) - new Date(a.date_distribution),
          ),
      );
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Erreur lors de la distribution',
        severity: 'error',
      });
    }
  };

  const closeSnackbar = () => setSnackbar((s) => ({ ...s, open: false }));

  if (loading)
    return (
      <Box display='flex' justifyContent='center' mt={4}>
        <CircularProgress />
      </Box>
    );
  if (error)
    return (
      <Typography color='error' align='center' mt={4}>
        {error}
      </Typography>
    );

  // pagination slicing
  const sliceDists = distributions.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );

  return (
    <Container maxWidth='md' sx={{ mt: 3, mb: 5 }}>
      <Button component={Link} to='/employe-list' sx={{ mb: 2 }}>
        ← Retour
      </Button>

      <Card sx={{ mb: 4 }}>
        <CardHeader title={`Profil: ${employee.nom} ${employee.prenom}`} />
        <CardContent>
          <Typography>
            <strong>Département:</strong> {employee.departementNom || 'N/A'}
          </Typography>
        </CardContent>
      </Card>

      <Typography variant='h6' gutterBottom>
        Historique des distributions
      </Typography>
      <TableContainer sx={{ mb: 2, maxHeight: 300 }}>
        <Table stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Équipements</TableCell>
              <TableCell>Date prochaine</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sliceDists.length ? (
              sliceDists.map((d) => (
                <TableRow key={d.id} hover>
                  <TableCell>{formatDate(d.date_distribution)}</TableCell>
                  <TableCell>{d.epiNames}</TableCell>
                  <TableCell>
                    {formatDate(d.date_prochaine_distribution)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} align='center'>
                  Aucune distribution
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component='div'
        count={distributions.length}
        page={page}
        onPageChange={handlePageChange}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleRowsPerPage}
        rowsPerPageOptions={[10, 25, 50]}
      />

      <Box sx={{ mt: 4 }}>
        <Typography variant='h6' gutterBottom>
          Nouvelle distribution
        </Typography>
        <Autocomplete
          multiple
          options={epis}
          getOptionLabel={(opt) => opt.nom}
          value={selectedEpis}
          onChange={(e, v) => setSelectedEpis(v)}
          renderInput={(params) => (
            <TextField
              {...params}
              label='Sélection EPI'
              placeholder='Choisir...'
            />
          )}
          sx={{ mb: 2, width: '100%' }}
          disableClearable
        />
        <Button
          variant='contained'
          onClick={openConfirm}
          disabled={selectedEpis.length === 0}
        >
          Distribuer
        </Button>
      </Box>

      {/* Confirmation Dialog */}
      <Dialog
        open={confirmDialog.open}
        onClose={closeConfirm}
        aria-labelledby='confirm-dialog-title'
      >
        <DialogTitle id='confirm-dialog-title'>
          Confirmer la distribution
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Êtes-vous sûr de vouloir distribuer {selectedEpis.length}{' '}
            équipement(s) ?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeConfirm}>Annuler</Button>
          <Button onClick={handleDistribute} variant='contained'>
            Confirmer
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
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
    </Container>
  );
}
