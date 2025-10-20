import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  CircularProgress,
  Alert,
  Avatar,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';

export default function DepartementEmployees() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [depName, setDepName] = useState('');
  const [employes, setEmployes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Vous n’êtes plus authentifié.');
        setLoading(false);
        return;
      }
      try {
        const depRes = await fetch(
          `http://localhost:5000/api/departements/${id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (!depRes.ok) throw new Error('Département introuvable');
        const depData = await depRes.json();
        setDepName(depData.nom);

        const empRes = await fetch('http://localhost:5000/api/employes', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!empRes.ok)
          throw new Error('Erreur lors du chargement des employés');
        const empData = await empRes.json();
        setEmployes(empData.filter((e) => e.departementNom === depData.nom));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ mt: 4 }}>
        <Alert severity='error' sx={{ maxWidth: 600, margin: '0 auto' }}>
          {error}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant='h5'>
          Employés du département : <strong>{depName}</strong>
        </Typography>
        <Button
          variant='contained'
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate(-1)}
        >
          Retour
        </Button>
      </Box>

      {employes.length > 0 ? (
        <Grid container spacing={2}>
          {employes.map((emp) => (
            <Grid item xs={12} sm={6} md={4} key={emp.id}>
              <Card sx={{ display: 'flex', alignItems: 'center', p: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}>
                  <PersonIcon />
                </Avatar>
                <CardContent sx={{ p: 0 }}>
                  <Typography variant='subtitle1'>
                    {emp.prenom} {emp.nom}
                  </Typography>
                  <Typography variant='body2' color='text.secondary'>
                    {/* Département : {emp.departementNom} */}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Typography sx={{ mt: 2 }}>
          Aucun employé trouvé pour ce département.
        </Typography>
      )}
    </Box>
  );
}
