import React, { useEffect, useState, useMemo } from 'react';
import {
  Box, Grid, Paper, Typography, CircularProgress, TextField
} from '@mui/material';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import axios from 'axios';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export default function EmployeChart() {
  const [employes, setEmployes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEmployes = async () => {
      const token = localStorage.getItem('token');
      try {
        const res = await axios.get('http://localhost:5000/api/employes', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEmployes(res.data || []);
      } catch (err) {
        console.error('Erreur employés:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEmployes();
  }, []);

  const filtered = useMemo(() =>
    employes.filter((e) =>
      (e.nom + ' ' + e.prenom).toLowerCase().includes(search.toLowerCase())
    ), [employes, search]);

  const labels = filtered.map((e) => `${e.prenom} ${e.nom}`);
  const deptCounts = filtered.reduce((acc, emp) => {
    acc[emp.departementNom] = (acc[emp.departementNom] || 0) + 1;
    return acc;
  }, {});
  const pieChartData = {
    labels: Object.keys(deptCounts),
    datasets: [{ label: 'Départements', data: Object.values(deptCounts), backgroundColor: Object.keys(deptCounts).map((_, i) => `hsl(${(i * 360) / Object.keys(deptCounts).length}, 60%, 60%)`) }],
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>Analyse des Employés</Typography>
      <TextField
        label="Rechercher un employé"
        size="small"
        fullWidth
        sx={{ mb: 2 }}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? <CircularProgress /> : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Bar
              data={{
                labels,
                datasets: [{ label: 'Employés', data: labels.map(() => 1), backgroundColor: '#7b1fa2' }],
              }}
            />
          </Grid>
          <Grid item xs={12} md={6}><Pie data={pieChartData} /></Grid>
        </Grid>
      )}
    </Paper>
  );
}
