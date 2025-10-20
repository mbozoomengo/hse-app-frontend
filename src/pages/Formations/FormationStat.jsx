import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stack,
  Button,
  useTheme,
  CircularProgress,
  Card,
  CardContent,
  Divider,
  IconButton,
  Chip,
  Fade,
  Tooltip,
  alpha,
} from '@mui/material';
import dayjs from 'dayjs';
import axios from 'axios';
import { Doughnut } from 'react-chartjs-2';
import Chart from 'chart.js/auto';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';
import SchoolIcon from '@mui/icons-material/School';
import PeopleIcon from '@mui/icons-material/People';
import PercentIcon from '@mui/icons-material/Percent';
import EventNoteIcon from '@mui/icons-material/EventNote';
import CloseIcon from '@mui/icons-material/Close';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

export default function FormationStat() {
  const theme = useTheme();

  // ─── États pour les listes de filtres ───────────────────────────────────────
  const [formations, setFormations] = useState([]);
  const [departements, setDepartements] = useState([]);
  const [rawSessions, setRawSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // ─── États des filtres ─────────────────────────────────────────────────────
  const [formationFilter, setFormationFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState(''); // '', 'Terminé', 'En cours'
  const [participationFilter, setParticipationFilter] = useState(0); // en % minimum
  const [dateFilter, setDateFilter] = useState('lastMonth'); // 'lastMonth','lastQuarter','lastYear'

  // ─── États pour les dimensions des charts ─────────────────────────────────
  const [dimSessions, setDimSessions] = useState('departement'); // 'departement' | 'formation' | 'statut'
  const [dimParticipants, setDimParticipants] = useState('departement');

  // ─── Chargement initial des données ────────────────────────────────────────
  const fetchData = async () => {
    setRefreshing(true);
    const token = localStorage.getItem('token');
    if (!token) {
      console.error('Vous devez être authentifié');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const headers = { Authorization: `Bearer ${token}` };

    try {
      // Formations & départements
      const [fRes, dRes] = await Promise.all([
        axios.get(`${API_BASE}/formations`, { headers }),
        axios.get(`${API_BASE}/departements`, { headers }),
      ]);

      const formationsData = fRes.data || [];
      const departementsData = dRes.data || [];

      // Séances pour chaque formation
      // Mapping nom → id pour les départements (à faire ici !)
      const deptNameToId = {};
      departementsData.forEach((d) => {
        deptNameToId[d.nom.trim()] = d.id;
      });

      // Séances pour chaque formation
      const sessionsPerFormation = await Promise.all(
        formationsData.map((f) =>
          axios.get(`${API_BASE}/formations/${f.id}/seances`, { headers }),
        ),
      );

      // Aplatir avec info formationId & formationStatut ET departementId
      let allSessions = sessionsPerFormation.flatMap((resp, idx) =>
        resp.data.flatMap((s) =>
          (s.departements || []).map((d) => ({
            ...s,
            sessionId: s.id, // garder l’id original
            formationId: formationsData[idx].id,
            formationNom: formationsData[idx].nom,
            formationStatut: formationsData[idx].statut,
            departement: d.nom,
            departementId: deptNameToId[d.nom.trim()] || null,
            nb_attendus: d.nb_attendus,
            nb_presents: d.nb_presents,
            taux_participation: d.taux_participation,
          })),
        ),
      );
      


      // Aplatir avec info formationId & formationStatut
      allSessions = sessionsPerFormation.flatMap((resp, idx) =>
        resp.data.map((s) => ({
          ...s,
          formationId: formationsData[idx].id,
          formationNom: formationsData[idx].nom,
          formationStatut: formationsData[idx].statut,
        })),
      );

      setFormations(formationsData);
      setDepartements(departementsData);
      setRawSessions(allSessions);
    } catch (err) {
      console.error('Erreur chargement des données :', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ─── Filtrer les séances en mémoire selon les filtres ────────────────────────
  const filtered = useMemo(() => {
    const now = dayjs();
    let since = now.subtract(1, 'month');
    if (dateFilter === 'lastQuarter') since = now.subtract(3, 'month');
    if (dateFilter === 'lastYear') since = now.subtract(1, 'year');

    return rawSessions.filter((s) => {
      if (!dayjs(s.date_seance).isAfter(since)) return false;
      if (formationFilter && s.formationId !== formationFilter) return false;
      if (deptFilter && s.departementId !== deptFilter) return false;
      if (statusFilter && s.formationStatut !== statusFilter) return false;
      const taux =
        s.nb_attendus > 0 ? (s.nb_presents / s.nb_attendus) * 100 : 0;
      return taux >= participationFilter;
    });
  }, [
    rawSessions,
    formationFilter,
    deptFilter,
    statusFilter,
    participationFilter,
    dateFilter,
  ]);

  // ─── Calcul des vignettes ───────────────────────────────────────────────────
  const totalSessions = filtered.length;
  const uniqueFormations = new Set(filtered.map((s) => s.formationId)).size;
  const avgParticipation = filtered.length
    ? (
        (filtered.reduce(
          (sum, s) => sum + (s.nb_presents / s.nb_attendus || 0),
          0,
        ) /
          filtered.length) *
        100
      ).toFixed(1)
    : 0;
  const totalParticipants = filtered.reduce((sum, s) => sum + s.nb_presents, 0);

  // ─── Vérifier si des filtres sont actifs ───────────────────────────────────
  const hasActiveFilters =
    formationFilter ||
    deptFilter ||
    statusFilter ||
    participationFilter > 0 ||
    dateFilter !== 'lastMonth';

  // ─── Helper pour construire les données d'un Doughnut chart ───────────────
  const buildChartData = (dimension, metric) => {
    const groups = {};
    filtered.forEach((s) => {
      const key =
        dimension === 'departement'
          ? s.departement
          : dimension === 'formation'
          ? s.formationNom
          : s.formationStatut;
      groups[key] =
        (groups[key] || 0) + (metric === 'participants' ? s.nb_presents : 1);
    });
    const labels = Object.keys(groups);
    const data = Object.values(groups);

    // Palette de couleurs harmonieuse
    const colorPalette = [
      theme.palette.primary.main,
      theme.palette.secondary.main,
      theme.palette.success.main,
      theme.palette.info.main,
      theme.palette.warning.main,
      '#9c27b0', // purple
      '#795548', // brown
      '#607d8b', // blue-grey
      '#009688', // teal
    ];

    const colors = labels.map((_, i) => colorPalette[i % colorPalette.length]);

    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: theme.palette.background.paper,
          hoverBorderColor: theme.palette.primary.light,
          hoverOffset: 10,
        },
      ],
    };
  };

  // ─── Options communes pour les graphiques ─────────────────────────────────
  const chartOptions = {
    plugins: {
      legend: {
        position: 'right',
        labels: {
          boxWidth: 15,
          padding: 15,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        backgroundColor: alpha(theme.palette.primary.main, 0.9),
        titleFont: {
          size: 14,
          weight: 'bold',
        },
        bodyFont: {
          size: 13,
        },
        padding: 10,
        cornerRadius: 8,
        displayColors: true,
        usePointStyle: true,
        callbacks: {
          label: function (context) {
            const value = context.raw;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = Math.round((value / total) * 100) + '%';
            return `${value} (${percentage})`;
          },
        },
      },
    },
    cutout: '60%',
    animation: {
      animateScale: true,
      animateRotate: true,
      duration: 1000,
    },
    responsive: true,
    maintainAspectRatio: false,
  };

  // ─── Réinitialiser les filtres ───────────────────────────────────────────
  const resetFilters = () => {
    setFormationFilter('');
    setDeptFilter('');
    setStatusFilter('');
    setParticipationFilter(0);
    setDateFilter('lastMonth');
  };

  // ─── Extraire la période lisible ────────────────────────────────────────
  const getPeriodLabel = () => {
    switch (dateFilter) {
      case 'lastMonth':
        return 'dernier mois';
      case 'lastQuarter':
        return 'dernier trimestre';
      case 'lastYear':
        return 'dernière année';
      default:
        return 'période';
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '80vh',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <CircularProgress size={60} />
        <Typography variant='h6' color='text.secondary'>
          Chargement des données...
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        p: { xs: 2, md: 3 },
        backgroundColor:
          theme.palette.mode === 'light'
            ? alpha(theme.palette.background.default, 0.8)
            : theme.palette.background.default,
        minHeight: '100vh',
      }}
    >
      {/* ─── HEADER ──────────────────────────────────────────────────────── */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Typography variant='h4' component='h1' fontWeight='500'>
          Statistiques des formations
          {hasActiveFilters && (
            <Chip
              label={`Filtres actifs (${getPeriodLabel()})`}
              size='small'
              color='primary'
              sx={{ ml: 2, fontWeight: 400 }}
            />
          )}
        </Typography>

        <Stack direction='row' spacing={1}>
          <Tooltip title='Rafraîchir les données'>
            <IconButton
              onClick={fetchData}
              disabled={refreshing}
              color='primary'
            >
              {refreshing ? <CircularProgress size={24} /> : <RefreshIcon />}
            </IconButton>
          </Tooltip>

          <Tooltip
            title={filtersOpen ? 'Masquer les filtres' : 'Afficher les filtres'}
          >
            <IconButton
              onClick={() => setFiltersOpen(!filtersOpen)}
              color={hasActiveFilters ? 'primary' : 'default'}
              sx={{
                bgcolor: hasActiveFilters
                  ? alpha(theme.palette.primary.main, 0.1)
                  : 'transparent',
              }}
            >
              <FilterListIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* ─── FILTRES ─────────────────────────────────────────────────────────── */}
      <Fade in={filtersOpen}>
        <Card
          elevation={3}
          sx={{
            mb: 4,
            borderRadius: 2,
            display: filtersOpen ? 'block' : 'none',
          }}
        >
          <CardContent>
            <Box
              sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}
            >
              <Typography variant='h6'>Filtres</Typography>
              <Button
                size='small'
                startIcon={<CloseIcon />}
                onClick={() => setFiltersOpen(false)}
              >
                Fermer
              </Button>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Formation</InputLabel>
                  <Select
                    value={formationFilter}
                    label='Formation'
                    onChange={(e) => setFormationFilter(e.target.value)}
                  >
                    <MenuItem value=''>Toutes</MenuItem>
                    {formations.map((f) => (
                      <MenuItem key={f.id} value={f.id}>
                        {f.nom}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* <Grid item xs={12} sm={6} md={2}>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Département</InputLabel>
                  <Select
                    value={deptFilter}
                    label='Département'
                    onChange={(e) => setDeptFilter(e.target.value)}
                  >
                    <MenuItem value=''>Tous</MenuItem>
                    {departements.map((d) => (
                      <MenuItem key={d.id} value={d.id}>
                        {d.nom}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid> */}

              <Grid item xs={12} sm={6} md={2}>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Statut</InputLabel>
                  <Select
                    value={statusFilter}
                    label='Statut'
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <MenuItem value=''>Tous</MenuItem>
                    <MenuItem value='Terminé'>Terminées</MenuItem>
                    <MenuItem value='En cours'>En cours</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Taux min.</InputLabel>
                  <Select
                    value={participationFilter}
                    label='Taux min.'
                    onChange={(e) =>
                      setParticipationFilter(Number(e.target.value))
                    }
                  >
                    <MenuItem value={0}>0 %</MenuItem>
                    <MenuItem value={50}>50 %</MenuItem>
                    <MenuItem value={75}>75 %</MenuItem>
                    <MenuItem value={90}>90 %</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Période</InputLabel>
                  <Select
                    value={dateFilter}
                    label='Période'
                    onChange={(e) => setDateFilter(e.target.value)}
                  >
                    <MenuItem value='lastMonth'>Dernier mois</MenuItem>
                    <MenuItem value='lastQuarter'>Dernier trimestre</MenuItem>
                    <MenuItem value='lastYear'>Dernière année</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid
                item
                xs={12}
                sm={6}
                md={2}
                sx={{ display: 'flex', alignItems: 'center' }}
              >
                <Button
                  variant='contained'
                  color='primary'
                  sx={{ minWidth: 150 }}
                  onClick={resetFilters}
                  sx={{ height: '40px' }}
                >
                  Réinitialiser
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Fade>

      {/* ─── VIGNETTES ───────────────────────────────────────────────────────── */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[
          {
            title: 'Sessions',
            value: totalSessions,
            icon: <EventNoteIcon />,
            color: theme.palette.primary.main,
          },
          {
            title: 'Formations',
            value: uniqueFormations,
            icon: <SchoolIcon />,
            color: theme.palette.success.main,
          },
          {
            title: 'Taux moyen',
            value: `${avgParticipation}%`,
            icon: <PercentIcon />,
            color: theme.palette.info.main,
          },
          {
            title: 'Participants',
            value: totalParticipants,
            icon: <PeopleIcon />,
            color: theme.palette.secondary.main,
          },
        ].map((v, i) => (
          <Grid item xs={12} sm={6} md={3} key={i}>
            <Card
              elevation={2}
              sx={{
                borderRadius: 2,
                height: '100%',
                transition: 'all 0.3s',
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: theme.shadows[6],
                },
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '4px',
                  backgroundColor: v.color,
                }}
              />
              <CardContent sx={{ p: 3 }}>
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography variant='h5' fontWeight='500' sx={{ mb: 1 }}>
                    {v.value}
                  </Typography>
                  <Box
                    sx={{
                      backgroundColor: alpha(v.color, 0.1),
                      borderRadius: '50%',
                      p: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: v.color,
                    }}
                  >
                    {v.icon}
                  </Box>
                </Box>
                <Typography
                  variant='subtitle1'
                  color='text.secondary'
                  fontWeight='400'
                >
                  {v.title}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* ─── DOUGHNUT CHARTS ──────────────────────────────────────────────────── */}
      <Grid container spacing={4}>
        {/* Séances par dimension */}
        <Grid item xs={12} md={6}>
          <Card elevation={2} sx={{ borderRadius: 2, height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 3,
                }}
              >
                <Typography variant='h6'>Répartition des séances</Typography>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Grouper par</InputLabel>
                  <Select
                    value={dimSessions}
                    label='Grouper par'
                    onChange={(e) => setDimSessions(e.target.value)}
                  >
                    <MenuItem value='departement'>Département</MenuItem>
                    <MenuItem value='formation'>Formation</MenuItem>
                    <MenuItem value='statut'>Statut</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <Divider sx={{ mb: 3 }} />
              <Box sx={{ height: 300, position: 'relative' }}>
                {filtered.length > 0 ? (
                  <Doughnut
                    data={buildChartData(dimSessions, 'count')}
                    options={chartOptions}
                  />
                ) : (
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      height: '100%',
                      flexDirection: 'column',
                    }}
                  >
                    <Typography variant='subtitle1' color='text.secondary'>
                      Aucune donnée disponible
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Participants par dimension */}
        <Grid item xs={12} md={6}>
          <Card elevation={2} sx={{ borderRadius: 2, height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 3,
                }}
              >
                <Typography variant='h6'>
                  Répartition des participants
                </Typography>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Grouper par</InputLabel>
                  <Select
                    value={dimParticipants}
                    label='Grouper par'
                    onChange={(e) => setDimParticipants(e.target.value)}
                  >
                    <MenuItem value='departement'>Département</MenuItem>
                    <MenuItem value='formation'>Formation</MenuItem>
                    <MenuItem value='statut'>Statut</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <Divider sx={{ mb: 3 }} />
              <Box sx={{ height: 300, position: 'relative' }}>
                {filtered.length > 0 ? (
                  <Doughnut
                    data={buildChartData(dimParticipants, 'participants')}
                    options={chartOptions}
                  />
                ) : (
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      height: '100%',
                      flexDirection: 'column',
                    }}
                  >
                    <Typography variant='subtitle1' color='text.secondary'>
                      Aucune donnée disponible
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
