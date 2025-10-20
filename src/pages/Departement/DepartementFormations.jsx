import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Button,
  CircularProgress,
  Snackbar,
  Alert,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';

export default function DepartementFormations() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [deptName, setDeptName] = useState('');
  const [formations, setFormations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Non authentifié');
        setLoading(false);
        return;
      }
      try {
        // 1) Nom du département
        const depRes = await fetch(
          `http://localhost:5000/api/departements/${id}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!depRes.ok) throw new Error('Département introuvable');
        const depData = await depRes.json();
        setDeptName(depData.nom);

        // 2) Formations avec stats pour ce département
        const formRes = await fetch(
          `http://localhost:5000/api/departements/${id}/formations`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!formRes.ok) throw new Error('Erreur chargement formations');
        const formData = await formRes.json();
        // formData = [ { formation: {...}, stats: { taux_participation, nb_attendus, nb_presents } } ]

        const formatted = formData.map((item) => ({
          id: item.formation.id,
          nom: item.formation.nom,
          periode: item.formation.periode || 'N/A',
          statut: item.formation.statut,
          taux: item.stats?.taux_participation ?? '0.00',
        }));
        setFormations(formatted);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const columns = [
    { field: 'nom', headerName: 'Nom de la formation', flex: 1 },
    { field: 'periode', headerName: 'Période', flex: 1 },
    { field: 'statut', headerName: 'Statut', flex: 1 },
    {
      field: 'taux',
      headerName: 'Taux de participation',
      flex: 1,
      valueFormatter: (params) => `${params.value}%`,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      flex: 1,
      renderCell: (params) => (
        <Button
          size='small'
          variant='outlined'
          onClick={() => navigate(`/formations/${params.row.id}/rapport`)}
        >
          Rapport
        </Button>
      ),
    },
  ];

  if (loading) return <CircularProgress />;
  if (error) return <Alert severity='error'>{error}</Alert>;

  return (
    <Paper sx={{ p: 3 }}>
      <Box
        sx={{
          mb: 2,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Typography variant='h5'>
          Formations du département : {deptName}
        </Typography>
        <Button onClick={() => navigate(-1)}>Retour</Button>
      </Box>

      <DataGrid
        rows={formations}
        columns={columns}
        autoHeight
        pageSizeOptions={[5, 10]}
        disableRowSelectionOnClick
      />

      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={() => setError('')}
      >
        <Alert severity='error'>{error}</Alert>
      </Snackbar>
    </Paper>
  );
}
