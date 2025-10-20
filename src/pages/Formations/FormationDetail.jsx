// src/pages/Formations/FormationDetail.jsx
import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  Divider,
  Box,
  CircularProgress,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Add as AddIcon,
  Edit as EditIcon,
  School as SchoolIcon,
  Event as EventIcon,
  Person as PersonIcon,
  Description as DescriptionIcon,
} from '@mui/icons-material';

export default function FormationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [formation, setFormation] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingSessions, setLoadingSessions] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`http://localhost:5000/api/formations/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setFormation(await res.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(
          `http://localhost:5000/api/formations/${id}/seances`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setSessions(await res.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSessions(false);
      }
    })();
  }, [id]);

  const globalRate = useMemo(() => {
    const { attendus, presents } = sessions.reduce(
      (acc, s) => ({
        attendus: acc.attendus + (+s.nb_attendus || 0),
        presents: acc.presents + (+s.nb_presents || 0),
      }),
      { attendus: 0, presents: 0 },
    );
    return attendus ? ((presents / attendus) * 100).toFixed(1) : '0.0';
  }, [sessions]);

  const fmt = (d) =>
    new Date(d).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  if (loading) {
    return (
      <Box display='flex' justifyContent='center' mt={10}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth='md' sx={{ py: 4 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ mb: 2 }}
      >
        Retour
      </Button>
      <Card elevation={3}>
        <CardContent>
          <Typography variant='h5' gutterBottom>
            Détails de la formation
          </Typography>
          <Divider sx={{ mb: 3 }} />
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant='subtitle2' color='text.secondary'>
                Nom
              </Typography>
              <Typography variant='body1'>{formation.nom}</Typography>
            </Grid>
          

            <Grid item xs={12} sm={6}>
              <Typography variant='subtitle2' color='text.secondary'>
                Date de début
              </Typography>
              <Typography variant='body1'>
                {fmt(formation.date_debut)}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant='subtitle2' color='text.secondary'>
                Date de fin
              </Typography>
              <Typography variant='body1'>{fmt(formation.date_fin)}</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant='subtitle2' color='text.secondary'>
                Formateur
              </Typography>
              <Typography variant='body1'>{formation.formateurNom}</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant='subtitle2' color='text.secondary'>
                Statut
              </Typography>
              <Chip
                label={formation.statut}
                size='small'
                color={formation.statut === 'Terminé' ? 'success' : 'primary'}
                variant={formation.statut === 'Terminé' ? 'filled' : 'outlined'}
                icon={<EventIcon />}
              />
            </Grid>
            <Grid item xs={12}>
              <Typography variant='subtitle2' color='text.secondary'>
                Description
              </Typography>
              <Typography variant='body2' sx={{ whiteSpace: 'pre-wrap' }}>
                {formation.sujet}
              </Typography>
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />
          <Box
            display='flex'
            justifyContent='space-between'
            alignItems='center'
          >
            <Typography variant='h6'>Séances ({sessions.length})</Typography>

            <Typography variant='h6'>
              Taux global:{' '}
              <Chip
                label={`${globalRate}%`}
                size='small'
                color={
                  globalRate >= 75
                    ? 'success'
                    : globalRate >= 50
                    ? 'warning'
                    : 'error'
                }
              />
            </Typography>
          </Box>

          {loadingSessions ? (
            <Box display='flex' justifyContent='center' py={4}>
              <CircularProgress />
            </Box>
          ) : sessions.length > 0 ? (
            sessions.map((s, idx) => {
              const rate = s.taux_participation
                ? parseFloat(s.taux_participation).toFixed(1)
                : '0.0';
              return (
                <Card key={s.id} variant='outlined' sx={{ mt: 2, p: 2 }}>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Typography variant='body2' color='text.secondary'>
                        Séance {idx + 1} –{' '}
                        {new Date(s.date_seance).toLocaleDateString()}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant='body2' color='text.secondary'>
                        Présents / Attendus
                      </Typography>
                      <Typography variant='body1'>
                        {s.nb_presents}/{s.nb_attendus}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant='body2' color='text.secondary'>
                        Département
                      </Typography>
                      <Typography variant='body1'>{s.departement}</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant='body2' color='text.secondary'>
                        Taux de participation
                      </Typography>
                      <Chip
                        label={`${rate}%`}
                        size='small'
                        color={
                          rate >= 75
                            ? 'success'
                            : rate >= 50
                            ? 'warning'
                            : 'error'
                        }
                        sx={{ mt: 0.5 }}
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant='body2' color='text.secondary'>
                        Commentaires
                      </Typography>
                      <Typography variant='body1'>
                        {s.commentaires || '—'}
                      </Typography>
                    </Grid>
                  </Grid>
                </Card>
              );
            })
          ) : (
            <Typography variant='body2' color='text.secondary' mt={2}>
              Aucune séance enregistrée.
            </Typography>
          )}

          <Box display='flex' justifyContent='flex-end' mt={4} gap={2}>
            {formation.statut !== 'Terminé' && (
              <Button
                variant='contained'
                startIcon={<AddIcon />}
                onClick={() => navigate(`/formations/${id}/rapport`)}
              >
                Ajouter séance
              </Button>
            )}
            {/* <Button
              variant='outlined'
              startIcon={<EditIcon />}
              onClick={() => navigate(`/formations/${id}/edit`)}
            >
              Modifier formation
            </Button> */}
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}
