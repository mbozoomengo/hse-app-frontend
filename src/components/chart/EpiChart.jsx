import React, { useEffect, useState, useMemo } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  CircularProgress,
  TextField,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Slider,
  Button,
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
import dayjs from 'dayjs';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
);

export default function EpiChart() {
  const [epis, setEpis] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtres

  const [minQuantite, setMinQuantite] = useState(0);
  const [selectedNom, setSelectedNom] = useState('');
  const [dateRange, setDateRange] = useState([null, null]);

  // Charger les données
  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await axios.get('http://localhost:5000/api/epi', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEpis(res.data || []);
      } catch (err) {
        console.error('Erreur chargement EPI:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Données filtrées
  const filteredData = useMemo(() => {
    return epis.filter((epi) => {
      const matchNom =
        selectedNom === '' ||
        epi.nom.toLowerCase() === selectedNom.toLowerCase();

      const matchQuantite = epi.quantite >= minQuantite;
      const matchDate =
        !epi.date_expiration ||
        (!dateRange[0] && !dateRange[1]) ||
        (dateRange[0] &&
          dayjs(epi.date_expiration).isAfter(dayjs(dateRange[0]))) ||
        (dateRange[1] &&
          dayjs(epi.date_expiration).isBefore(dayjs(dateRange[1])));
      return matchNom  && matchQuantite && matchDate;
    });
  }, [epis,minQuantite, selectedNom, dateRange]);

  const labels = filteredData.map((e) => e.nom);
  const quantities = filteredData.map((e) => e.quantite);

  const barChartData = {
    labels,
    datasets: [
      {
        label: 'Quantité',
        data: quantities,
        backgroundColor: '#1976d2',
      },
    ],
  };

  const pieChartData = {
    labels,
    datasets: [
      {
        label: 'Répartition',
        data: quantities,
        backgroundColor: labels.map(
          (_, i) => `hsl(${(i * 360) / labels.length}, 60%, 60%)`,
        ),
        borderColor: '#fff',
        borderWidth: 1,
      },
    ],
  };

  const resetFilters = () => {
  
    setSelectedNom('');
    setMinQuantite(0);
    setDateRange([null, null]);
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant='h6' gutterBottom>
        Analyse des Équipements de Protection Individuelle (EPI)
      </Typography>

      {/* Filtres Power BI Style */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
       
        <Grid item xs={12} md={3}>
          <FormControl fullWidth size='small'>
            <InputLabel>Type EPI</InputLabel>
            <Select
              value={selectedNom}
              onChange={(e) => setSelectedNom(e.target.value)}
              label='Type EPI'
            >
              <MenuItem value=''>Tous</MenuItem>
              {[...new Set(epis.map((e) => e.nom))].map((nom) => (
                <MenuItem key={nom} value={nom}>
                  {nom}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={3}>
    
        </Grid>
        <Grid item xs={12} md={3}>
          <Button
            onClick={resetFilters}
            variant='outlined'
            fullWidth
            sx={{ height: '100%' }}
          >
            Réinitialiser
          </Button>
        </Grid>
      </Grid>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper elevation={2} sx={{ p: 2 }}>
              <Typography variant='subtitle1' gutterBottom>
                Quantité par EPI
              </Typography>
              <Bar data={barChartData} height={300} />
            </Paper>
          </Grid>
          {/* <Grid item xs={12} md={6}>
            <Paper elevation={2} sx={{ p: 2 }}>
              <Typography variant='subtitle1' gutterBottom>
                Répartition des EPI
              </Typography>
              <Pie data={pieChartData} />
            </Paper>
          </Grid> */}
        </Grid>
      )}
    </Paper>
  );
}
