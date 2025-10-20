import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  Typography,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { formatDate } from '../../utils/formatUtils';

export default function EpiDetail() {
  const { id } = useParams();
  const epiId = parseInt(id, 10);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const [epi, setEpi] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustError, setAdjustError] = useState('');
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success',
  });

  // Pagination historique
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const paginatedMovements = useMemo(() => {
    return movements.slice(
      page * rowsPerPage,
      page * rowsPerPage + rowsPerPage,
    );
  }, [movements, page, rowsPerPage]);

  // Snackbars
  const handleCloseSnackbar = (_, reason) => {
    if (reason === 'clickaway') return;
    setSnackbar({ ...snackbar, open: false });
  };

  // Chargement données EPI + historique
  useEffect(() => {
    (async () => {
      setLoading(true);
      const token = localStorage.getItem('token');
      try {
        if (!token) throw new Error('Non authentifié');
        const [epiRes, distRes] = await Promise.all([
          axios.get(`http://localhost:5000/api/epi/${id}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get('http://localhost:5000/api/distributions', {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setEpi(epiRes.data);
        // filtrer l’historique
        const list = (Array.isArray(distRes.data) ? distRes.data : [])
          .filter((d) => Array.isArray(d.epiIds) && d.epiIds.includes(epiId))
          .map((d) => ({
            date: d.date_distribution,
            type: 'Distribution',
            qty: d.epiIds.filter((eid) => eid === epiId).length,
            employeeName: d.employeeName || 'N/A',
          }))
          .sort((a, b) => new Date(b.date) - new Date(a.date));
        setMovements(list);
      } catch (err) {
        setSnackbar({
          open: true,
          message:
            err.response?.data?.message ||
            err.message ||
            'Erreur de chargement',
          severity: 'error',
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, epiId]);

  // Ajustement du stock
  const handleAdjust = async (delta) => {
    const qtyNum = parseInt(adjustQty, 10);
    if (!qtyNum || qtyNum <= 0) {
      setAdjustError('Veuillez saisir une quantité positive.');
      return;
    }
    if (delta < 0 && epi.quantite + delta * qtyNum < 0) {
      setAdjustError('Quantité insuffisante pour retirer.');
      return;
    }
    setAdjustError('');
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Non authentifié');
      const newQty = epi.quantite + delta * qtyNum;
      await axios.patch(
        `http://localhost:5000/api/epi/${id}`,
        { quantite: newQty },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setAdjustQty('');
      // rafraîchir
      const epiRes = await axios.get(`http://localhost:5000/api/epi/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEpi(epiRes.data);
      // ré-fetch historique
      const distRes = await axios.get(
        'http://localhost:5000/api/distributions',
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const list = (Array.isArray(distRes.data) ? distRes.data : [])
        .filter((d) => Array.isArray(d.epiIds) && d.epiIds.includes(epiId))
        .map((d) => ({
          date: d.date_distribution,
          type: 'Distribution',
          qty: d.epiIds.filter((eid) => eid === epiId).length,
          employeeName: d.employeeName || 'N/A',
        }))
        .sort((a, b) => new Date(b.date) - new Date(a.date));
      setMovements(list);

      setSnackbar({
        open: true,
        message: 'Stock ajusté.',
        severity: 'success',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.message || 'Erreur lors de la mise à jour',
        severity: 'error',
      });
    }
  };

  if (loading) {
    return (
      <Box display='flex' justifyContent='center' mt={4}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Button
        component={Link}
        to='/epi-list'
        variant='outlined'
        sx={{ mb: 2, px: 3, py: 1 }}
      >
        ← Retour à la liste
      </Button>

      <Card sx={{ mb: 4 }}>
        <CardContent>
          <Typography variant='h6' gutterBottom>
            Détails EPI — {epi.nom}
          </Typography>
          <Typography variant='body1' gutterBottom>
            <strong>Quantité actuelle :</strong> {epi.quantite}
          </Typography>

          <Box display='flex' alignItems='center' mt={2} flexWrap='wrap'>
            <TextField
              label='Quantité'
              type='number'
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              error={!!adjustError}
              helperText={adjustError}
              sx={{ width: 120, mr: 2 }}
            />
            <Button
              variant='contained'
              onClick={() => handleAdjust(1)}
              sx={{ px: 3, py: 1, mr: 1 }}
            >
              + Stock
            </Button>
            <Button
              variant='contained'
              color='error'
              onClick={() => handleAdjust(-1)}
              sx={{ px: 3, py: 1 }}
            >
              - Stock
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Typography variant='h6' gutterBottom>
        Historique des mouvements
      </Typography>

      {movements.length === 0 ? (
        <Typography align='center' color='text.secondary'>
          Aucun mouvement enregistré.
        </Typography>
      ) : isMobile ? (
        // Vue “cartes” pour mobile
        <Box>
          {paginatedMovements.map((m, idx) => (
            <Card key={idx} variant='outlined' sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant='subtitle2'>
                  {formatDate(m.date)}
                </Typography>
                <Typography>
                  {m.type} — {m.employeeName}
                </Typography>
                <Typography>Quantité : {m.qty}</Typography>
              </CardContent>
            </Card>
          ))}
          <TablePagination
            component='div'
            count={movements.length}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 25, 50]}
          />
        </Box>
      ) : (
        // Vue “table” pour desktop
        <Box sx={{ width: '100%', overflowX: 'auto' }}>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Reçu par</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align='right'>Quantité</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedMovements.map((m, idx) => (
                <TableRow key={idx}>
                  <TableCell>{formatDate(m.date)}</TableCell>
                  <TableCell>{m.employeeName}</TableCell>
                  <TableCell>{m.type}</TableCell>
                  <TableCell align='right'>{m.qty}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            component='div'
            count={movements.length}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 25, 50]}
          />
        </Box>
      )}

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
    </Box>
  );
}
