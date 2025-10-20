import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Box,
  Button,
  Card,
  CardHeader,
  CardContent,
  Container,
  Paper,
  Typography,
  CircularProgress,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  TablePagination,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Skeleton,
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

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });
  const [confirmDialog, setConfirmDialog] = useState({ open: false });

  // Fetch all data
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('Authentification expirée');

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

        const all = Array.isArray(distRes.data) ? distRes.data : [];
        const filtered = all
          .filter((d) => d.employe_id === empId)
          .sort(
            (a, b) =>
              new Date(b.date_distribution) - new Date(a.date_distribution),
          );
        setDistributions(filtered);

        setEpis(Array.isArray(epiRes.data) ? epiRes.data : []);
      } catch (err) {
        setError(err.message || 'Erreur de chargement.');
      } finally {
        setLoading(false);
      }
    })();
  }, [empId]);

  // Paginated distributions
  const paginatedDistributions = useMemo(() => {
    const start = page * rowsPerPage;
    return distributions.slice(start, start + rowsPerPage);
  }, [distributions, page, rowsPerPage]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const openConfirm = () => setConfirmDialog({ open: true });
  const closeConfirm = () => setConfirmDialog({ open: false });

  const handleDistribute = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        'http://localhost:5000/api/distributions',
        { employeId: empId, epiIds: selectedEpis.map((e) => e.id) },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setSnackbar({
        open: true,
        message: 'Distribution réussie',
        severity: 'success',
      });
      setSelectedEpis([]);
      // refetch distributions
      const distRes = await axios.get(
        'http://localhost:5000/api/distributions',
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const all = Array.isArray(distRes.data) ? distRes.data : [];
      const updated = all
        .filter((d) => d.employe_id === empId)
        .sort(
          (a, b) =>
            new Date(b.date_distribution) - new Date(a.date_distribution),
        );
      setDistributions(updated);
    } catch (err) {
      setSnackbar({
        open: true,
        message:
          err.response?.data?.message || 'Erreur lors de la distribution.',
        severity: 'error',
      });
    } finally {
      closeConfirm();
    }
  };

  const closeSnackbar = () => setSnackbar({ ...snackbar, open: false });

  // Render
  if (loading) {
    return (
      <Container maxWidth='md' sx={{ mt: 4 }}>
        <Skeleton variant='rectangular' height={40} sx={{ mb: 2 }} />
        <Skeleton variant='rectangular' height={200} />
      </Container>
    );
  }
  if (error) {
    return (
      <Container maxWidth='md' sx={{ mt: 4 }}>
        <Alert severity='error'>{error}</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth='md' sx={{ mt: 4, mb: 4 }}>
      <Button
        component={Link}
        to='/distribution-list'
        sx={{ mb: 2 }}
        aria-label='Retour à la liste des distributions'
      >
        Retour
      </Button>

      <Card sx={{ mb: 4 }}>
        <CardHeader title={`Détails — ${employee.nom} ${employee.prenom}`} />
        <CardContent>
          <Typography variant='body1'>
            <strong>Département :</strong> {employee.departementNom || 'N/A'}
          </Typography>
        </CardContent>
      </Card>

      <Paper sx={{ mb: 4, p: 2 }}>
        <Typography variant='h6'>Historique des distributions</Typography>
        <TableContainer>
          <Table aria-label='Historique des distributions'>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Équipements</TableCell>
                <TableCell>Date prochaine</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedDistributions.length > 0 ? (
                paginatedDistributions.map((d) => (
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
                    Aucune distribution.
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
          onPageChange={handleChangePage}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[10, 25, 50]}
          aria-label='Pagination historique distributions'
        />
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant='h6' gutterBottom>
          Nouvelle distribution
        </Typography>
        <Autocomplete
          multiple
          options={epis}
          getOptionLabel={(option) => option.nom}
          value={selectedEpis}
          onChange={(_, v) => setSelectedEpis(v)}
          renderInput={(params) => (
            <TextField {...params} label='Sélection EPI' />
          )}
          aria-label='Sélection des équipements à distribuer'
          sx={{ mb: 2, width: '100%' }}
        />
        <Box display='flex' gap={2}>
          <Button
            variant='contained'
            disabled={selectedEpis.length === 0}
            onClick={openConfirm}
            aria-label='Distribuer les équipements'
          >
            Distribuer
          </Button>
        </Box>
      </Paper>

      {/* Confirmation Dialog */}
      <Dialog
        open={confirmDialog.open}
        onClose={closeConfirm}
        aria-labelledby='confirm-distribute-dialog'
      >
        <DialogTitle id='confirm-distribute-dialog'>
          Confirmer la distribution
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Confirmez-vous la distribution de {selectedEpis.length}{' '}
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
    </Container>
  );
}
