import React, { useEffect, useState, useMemo } from 'react';
import {
  Box, Grid, Paper, Typography, CircularProgress, FormControl,
  InputLabel, Select, MenuItem, Button
} from '@mui/material';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import axios from 'axios';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export default function DistributionChart() {
  const [distributions, setDistributions] = useState([]);
  const [selectedEmploye, setSelectedEmploye] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDistributions = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await axios.get('http://localhost:5000/api/distributions', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setDistributions(res.data || []);
      } catch (err) {
        console.error('Erreur distributions:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDistributions();
  }, []);

  const filtered = useMemo(() => {
    return distributions.filter((d) =>
      selectedEmploye === '' || d.employeeName === selectedEmploye
    );
  }, [distributions, selectedEmploye]);

  const labels = filtered.map((d, i) => `Dist. ${i + 1}`);
  const epiCounts = filtered.map((d) => d.epiIds.length);

  const barChartData = {
    labels,
    datasets: [{ label: 'Nombre d\'EPIs', data: epiCounts, backgroundColor: '#0288d1' }],
  };

  const pieChartData = {
    labels: filtered.map((d) => d.employeeName || 'Inconnu'),
    datasets: [{
      label: 'Distributions',
      data: filtered.map((d) => d.epiIds.length),
      backgroundColor: filtered.map((_, i) => `hsl(${(i * 360) / filtered.length}, 60%, 60%)`),
    }],
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>Analyse des Distributions</Typography>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={12} md={4}>
          <FormControl fullWidth size="small">
            <InputLabel>Employé</InputLabel>
            <Select value={selectedEmploye} onChange={(e) => setSelectedEmploye(e.target.value)}>
              <MenuItem value="">Tous</MenuItem>
              {[...new Set(distributions.map((d) => d.employeeName))].map((name) => (
                <MenuItem key={name} value={name}>{name}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} md={2}>
          <Button variant="outlined" onClick={() => setSelectedEmploye('')} fullWidth>Réinitialiser</Button>
        </Grid>
      </Grid>

      {loading ? <CircularProgress /> : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}><Bar data={barChartData} /></Grid>
          <Grid item xs={12} md={6}><Pie data={pieChartData} /></Grid>
        </Grid>
      )}
    </Paper>
  );
}
