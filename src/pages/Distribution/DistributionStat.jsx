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
import AssignmentIcon from '@mui/icons-material/Assignment';
import PeopleIcon from '@mui/icons-material/People';
import InventoryIcon from '@mui/icons-material/Inventory';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import CloseIcon from '@mui/icons-material/Close';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

export default function DistributionStat() {
  const theme = useTheme();

  // États de données
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Filtres
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [epiFilter, setEpiFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('lastMonth'); // 'lastMonth','lastQuarter','lastYear'

  // Dimensions des charts
  const [dimDistributions, setDimDistributions] = useState('employee'); // 'employee' | 'epi'
  const [dimEpiCount, setDimEpiCount] = useState('employee'); // idem

  // Options de filtre disponibles
  const employees = useMemo(
    () =>
      Array.from(new Set(distributions.map((d) => d.employeeName))).filter(
        Boolean,
      ),
    [distributions],
  );
  const epis = useMemo(() => {
    const all = distributions.flatMap((d) => d.epiNames.split(/,\s*/));
    return Array.from(new Set(all)).filter(Boolean);
  }, [distributions]);

  // Chargement des distributions
  const fetchData = async () => {
    setRefreshing(true);
    const token = localStorage.getItem('token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    try {
      const res = await axios.get(`${API_BASE}/distributions`, { headers });
      setDistributions(res.data || []);
    } catch (err) {
      console.error('Erreur chargement distributions :', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filtrage
  const filtered = useMemo(() => {
    const now = dayjs();
    let since = now.subtract(1, 'month');
    if (dateFilter === 'lastQuarter') since = now.subtract(3, 'month');
    if (dateFilter === 'lastYear') since = now.subtract(1, 'year');

    return distributions.filter((d) => {
      if (!dayjs(d.date_distribution).isAfter(since)) return false;
      if (employeeFilter && d.employeeName !== employeeFilter) return false;
      if (epiFilter && !d.epiNames.split(/,\s*/).includes(epiFilter))
        return false;
      return true;
    });
  }, [distributions, employeeFilter, epiFilter, dateFilter]);

  // Vignettes
  const totalDist = filtered.length;
  const uniqueEmp = new Set(filtered.map((d) => d.employeeName)).size;
  const totalEpiItems = filtered.reduce(
    (sum, d) => sum + d.epiNames.split(/,\s*/).length,
    0,
  );
  const upcoming = filtered.filter((d) =>
    dayjs(d.date_prochaine_distribution).isBefore(dayjs().add(1, 'month')),
  ).length;

  const hasActiveFilters =
    employeeFilter || epiFilter || dateFilter !== 'lastMonth';

  // Construire chart data
  const buildChartData = (dimension, metric) => {
    const groups = {};
    filtered.forEach((d) => {
      if (dimension === 'employee') {
        const key = d.employeeName;
        groups[key] =
          (groups[key] || 0) +
          (metric === 'epiCount' ? d.epiNames.split(/,\s*/).length : 1);
      } else {
        d.epiNames.split(/,\s*/).forEach((epi) => {
          groups[epi] = (groups[epi] || 0) + (metric === 'epiCount' ? 1 : 1);
        });
      }
    });
    const labels = Object.keys(groups);
    const data = Object.values(groups);
    const palette = [
      theme.palette.primary.main,
      theme.palette.secondary.main,
      theme.palette.success.main,
      theme.palette.info.main,
      theme.palette.warning.main,
      '#9c27b0',
      '#795548',
      '#607d8b',
      '#009688',
    ];
    const colors = labels.map((_, i) => palette[i % palette.length]);
    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderWidth: 2,
          borderColor: theme.palette.background.paper,
        },
      ],
    };
  };

  const chartOptions = {
    plugins: { legend: { position: 'right' } },
    cutout: '60%',
    responsive: true,
    maintainAspectRatio: false,
  };

  const resetFilters = () => {
    setEmployeeFilter('');
    setEpiFilter('');
    setDateFilter('lastMonth');
  };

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

  if (loading)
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
          Chargement des distributions...
        </Typography>
      </Box>
    );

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
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Typography variant='h4' component='h1' fontWeight='500'>
          Statistiques des distributions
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
          <Tooltip title='Rafraîchir'>
            <IconButton
              onClick={fetchData}
              disabled={refreshing}
              color='primary'
            >
              {' '}
              {refreshing ? (
                <CircularProgress size={24} />
              ) : (
                <RefreshIcon />
              )}{' '}
            </IconButton>
          </Tooltip>
          <Tooltip title={filtersOpen ? 'Masquer filtres' : 'Afficher filtres'}>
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
              <Grid item xs={12} sm={6} md={4}>
                <FormControl
                  size='small'
                  sx={{ minWidth: 150 }}
              
                >
                  <InputLabel>Employé</InputLabel>
                  <Select
                    value={employeeFilter}
                    label='Employé'
                    onChange={(e) => setEmployeeFilter(e.target.value)}
                  >
                    <MenuItem value=''>Tous</MenuItem>
                    {employees.map((e, i) => (
                      <MenuItem key={i} value={e}>
                        {e}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <FormControl size='small' sx={{ minWidth: 150 }} sx={{ minWidth: 180 }}>
                  <InputLabel>EPI</InputLabel>
                  <Select
                    value={epiFilter}
                    label='EPI'
                    onChange={(e) => setEpiFilter(e.target.value)}
                  >
                    <MenuItem value=''>Tous</MenuItem>
                    {epis.map((e, i) => (
                      <MenuItem key={i} value={e}>
                        {e}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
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
                md={3}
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
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[
          {
            title: 'Distributions',
            value: totalDist,
            icon: <AssignmentIcon />,
            color: theme.palette.primary.main,
          },
          {
            title: 'Employés',
            value: uniqueEmp,
            icon: <PeopleIcon />,
            color: theme.palette.success.main,
          },
          {
            title: 'EPI distribués',
            value: totalEpiItems,
            icon: <InventoryIcon />,
            color: theme.palette.info.main,
          },
          // {
          //   title: 'A venir dans 1m',
          //   value: upcoming,
          //   icon: <EventRepeatIcon />,
          //   color: theme.palette.secondary.main,
          // },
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
      <Grid container spacing={4}>
        {/* Première carte : Répartition des distributions */}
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
                  Répartition des distributions
                </Typography>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Grouper par</InputLabel>
                  <Select
                    value={dimDistributions}
                    label='Grouper par'
                    onChange={(e) => setDimDistributions(e.target.value)}
                  >
                    <MenuItem value='employee'>Employé</MenuItem>
                    <MenuItem value='epi'>EPI</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* Conteneur carré de 300×300 */}
              <Box
                sx={{
                  width: 300,
                  height: 300,
                  position: 'relative',
                  mx: 'auto',
                }}
              >
                {filtered.length > 0 ? (
                  <Doughnut
                    data={buildChartData(dimDistributions, 'count')}
                    options={chartOptions}
                    width={300}
                    height={300}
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
                      Aucune donnée
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Deuxième carte : Répartition des EPI */}
        {/* <Grid item xs={12} md={6}>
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
                <Typography variant='h6'>Répartition des EPI</Typography>
                <FormControl size='small' sx={{ minWidth: 150 }}>
                  <InputLabel>Grouper par</InputLabel>
                  <Select
                    value={dimEpiCount}
                    label='Grouper par'
                    onChange={(e) => setDimEpiCount(e.target.value)}
                  >
                    <MenuItem value='employee'>Employé</MenuItem>
                    <MenuItem value='epi'>EPI</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Box
                sx={{
                  width: 300,
                  height: 300,
                  position: 'relative',
                  mx: 'auto',
                }}
              >
                {filtered.length > 0 ? (
                  <Doughnut
                    data={buildChartData(dimEpiCount, 'epiCount')}
                    options={chartOptions}
                    width={300}
                    height={300}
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
                      Aucune donnée
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid> */}
      </Grid>
    </Box>
  );
}
