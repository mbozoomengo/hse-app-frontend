import React, { useEffect, useState, useMemo } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  CircularProgress,
  TextField,
} from '@mui/material';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import axios from 'axios';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);

export default function FormationChart() {
  const [formations, setFormations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchSujet, setSearchSujet] = useState('');

  useEffect(() => {
    const fetchFormations = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await axios.get('http://localhost:5000/api/formations', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFormations(res.data || []);
      } catch (err) {
        console.error('Erreur chargement formations:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFormations();
  }, []);

  const filtered = useMemo(
    () =>
      formations.filter((f) =>
        f.sujet?.toLowerCase().includes(searchSujet.toLowerCase()),
      ),
    [formations, searchSujet],
  );

  const formationsByDepartement = filtered.reduce((acc, f) => {
    acc[f.departement] = (acc[f.departement] || 0) + 1;
    return acc;
  }, {});

  const formationsByStatut = filtered.reduce((acc, f) => {
    const statut = f.statut || 'Non défini';
    acc[statut] = (acc[statut] || 0) + 1;
    return acc;
  }, {});

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant='h6' gutterBottom>
        Analyse des Formations
      </Typography>

      <TextField
        fullWidth
        label='Rechercher par sujet'
        size='small'
        sx={{ mb: 2 }}
        value={searchSujet}
        onChange={(e) => setSearchSujet(e.target.value)}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper elevation={2} sx={{ p: 2 }}>
              <Typography variant='subtitle1' gutterBottom>
                Formations par département
              </Typography>
              <Bar
                data={{
                  labels: Object.keys(formationsByDepartement),
                  datasets: [
                    {
                      label: 'Formations',
                      data: Object.values(formationsByDepartement),
                      backgroundColor: '#0288d1',
                    },
                  ],
                }}
              />
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper elevation={2} sx={{ p: 2 }}>
              <Typography variant='subtitle1' gutterBottom>
                Répartition par statut
              </Typography>
              <Pie
                data={{
                  labels: Object.keys(formationsByStatut),
                  datasets: [
                    {
                      data: Object.values(formationsByStatut),
                      backgroundColor: Object.keys(formationsByStatut).map(
                        (_, i) =>
                          `hsl(${
                            (i * 360) / Object.keys(formationsByStatut).length
                          }, 60%, 60%)`,
                      ),
                    },
                  ],
                }}
              />
            </Paper>
          </Grid>
        </Grid>
      )}
    </Paper>
  );
}
