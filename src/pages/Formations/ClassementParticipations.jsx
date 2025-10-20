// ClassementParticipations.jsx

import React, { useEffect, useState, useMemo } from 'react';
import {
  Box,
  Typography,
  TableContainer,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  CircularProgress,
  Card,
  CardContent,
  Chip,
  Tooltip,
  IconButton,
  Alert,
  Skeleton,
  LinearProgress,
  useMediaQuery,
  Divider,
  alpha,
} from '@mui/material';
import { Menu, MenuItem } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable'; 


import { useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import SchoolIcon from '@mui/icons-material/School';
import GroupsIcon from '@mui/icons-material/Groups';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

// Fonction pour déterminer la couleur de la cellule en fonction de la valeur
function getCellColor(value, theme) {
  if (value >= 95) {
    return theme.palette.success.dark;
  } else if (value >= 85) {
    return theme.palette.success.main;
  } else if (value >= 75) {
    return theme.palette.warning.main;
  } else if (value >= 65) {
    return theme.palette.warning.light;
  } else {
    return theme.palette.error.main;
  }
}

// Fonction pour déterminer la couleur de fond de la cellule
function getCellBackground(value, theme) {
  if (value >= 95) {
    return alpha(theme.palette.success.main, 0.15);
  } else if (value >= 85) {
    return alpha(theme.palette.success.main, 0.1);
  } else if (value >= 75) {
    return alpha(theme.palette.warning.main, 0.1);
  } else if (value >= 65) {
    return alpha(theme.palette.warning.light, 0.1);
  } else {
    return alpha(theme.palette.error.main, 0.07);
  }
}

// Fonction pour obtenir le suffix ordinal (1st, 2nd, 3rd, etc.)
function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function exportToCSV(data, filename = 'classement_participations.csv') {
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((field) => JSON.stringify(row[field] ?? '')).join(','),
  );
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n'); // UTF-8 BOM

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}


function exportToPDF(
  data,
  exportStats,
  filename = 'classement_participations.pdf',
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const headers = Object.keys(data[0]);
  const body = data.map((row, idx) => {
    return headers.map((h) => {
      if (h === 'Rang') {
        if (idx === 0) return '1er';
        if (idx === 1) return '2e';
        if (idx === 2) return '3e';        
        return `${idx + 1}e`;
      }
      return row[h] ?? 'N/A';
    });
  });
  const stats = {
    totalFormations: 3,
    totalDepartements: 14,
    highestParticipation: { rate: 100.0, dept: 'STRATEGY_AND_MANAGEMENT' },
    lowestParticipation: { rate: 12.5, dept: 'INSTRUMENTATION' },
  };

  // TITRE
  doc.setFontSize(16);
  doc.setTextColor(0, 0, 0);
  doc.text('Classement des participations', 14, 15);

  // INFOS STATISTIQUES
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  let y = 23;

  doc.text(`Formations : ${stats.totalFormations}`, 14, y);
  y += 6;


  doc.text(
    `Meilleur taux : ${stats.highestParticipation.rate.toFixed(1)}% (${
      stats.highestParticipation.dept
    })`,
    14,
    y,
  );
  y += 6;

  doc.text(
    `Taux le plus bas : ${stats.lowestParticipation.rate.toFixed(1)}% (${
      stats.lowestParticipation.dept
    })`,
    14,
    y,
  );
  y += 6;

  doc.text(`Date d'export : ${new Date().toLocaleDateString('fr-FR')}`, 14, y);
  

  // TABLEAU
  autoTable(doc, {
    head: [headers],
    body: body,
    startY: 36,
    margin: { left: 14, right: 14 },
    styles: {
      fontSize: 8,
      cellPadding: 2,
      valign: 'middle',
      halign: 'center',
    },
    headStyles: {
      fillColor: [41, 128, 185],
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: { fillColor: [245, 245, 245] },

    didParseCell: function (data) {
      const colIndex = data.column.index;
      const cell = data.cell;
      const text = cell.text[0];

      if (colIndex === 0) {
        if (text.includes('🥇')) cell.styles.textColor = [218, 165, 32];
        if (text.includes('🥈')) cell.styles.textColor = [192, 192, 192];
        if (text.includes('🥉')) cell.styles.textColor = [205, 127, 50];
      }

      if (colIndex >= 2 && text.endsWith('%')) {
        const val = parseFloat(text.replace('%', ''));
        if (val >= 95) {
          cell.styles.textColor = [0, 100, 0];
          cell.styles.fillColor = [220, 255, 220];
        } else if (val >= 85) {
          cell.styles.textColor = [0, 150, 0];
          cell.styles.fillColor = [235, 255, 235];
        } else if (val >= 65) {
          cell.styles.textColor = [255, 140, 0];
          cell.styles.fillColor = [255, 245, 225];
        } else if (val > 0) {
          cell.styles.textColor = [200, 0, 0];
          cell.styles.fillColor = [255, 225, 225];
        } else {
          cell.styles.textColor = [150, 150, 150];
        }
      }
    },
  });

  doc.save(filename);
}






// Fonction pour déterminer les médailles
function getMedalColor(position) {
  if (position === 1) return '#FFD700'; // Or
  if (position === 2) return '#C0C0C0'; // Argent
  if (position === 3) return '#CD7F32'; // Bronze
  return null;
}

export default function ClassementParticipations() {
  const theme = useTheme();
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = useState(null);
  const handleDownloadClick = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isTablet = useMediaQuery(theme.breakpoints.down('md'));

  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [deptNameToId, setDeptNameToId] = useState({});
  const [formNameToId, setFormNameToId] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState('desc');
  const [stats, setStats] = useState({
    totalFormations: 0,
    totalDepartements: 0,
    highestParticipation: { dept: '', rate: 0, formation: '' },
    lowestParticipation: { dept: '', rate: 100, formation: '' },
  });

  // Fonction pour rafraîchir les données
  const fetchData = async () => {
    setRefreshing(true);
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      // 1) Charger départements & formations terminées
      const [depsRes, formsRes] = await Promise.all([
        fetch(`${API_BASE}/departements`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE}/formations?statut=Terminé`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (!depsRes.ok)
        throw new Error('Impossible de charger les départements');
      if (!formsRes.ok) throw new Error('Impossible de charger les formations');

      const [departementsData, formationsData] = await Promise.all([
        depsRes.json(),
        formsRes.json(),
      ]);

      // Mise à jour des statistiques globales
      setStats((prev) => ({
        ...prev,
        totalFormations: formationsData.length,
        totalDepartements: departementsData.length,
      }));

      // 2) Construire les mappings nom → id
      const deptMap = {};
      departementsData.forEach((d) => {
        deptMap[d.nom] = d.id;
      });
      setDeptNameToId(deptMap);

      const formMap = {};
      formationsData.forEach((f) => {
        formMap[f.nom] = f.id;
      });
      setFormNameToId(formMap);

      // 3) Initialiser les colonnes (titres des formations)
      const formNames = formationsData.map((f) => f.nom);
      setColumns(formNames);

      // 4) Collecter les taux par département pour chaque formation
      // dataMap : { [deptName]: { departement: deptName, [formName]: taux } }
      const dataMap = {};
      let highestRate = { dept: '', rate: 0, formation: '' };
      let lowestRate = { dept: '', rate: 100, formation: '' };

      for (const f of formationsData) {
        const r = await fetch(`${API_BASE}/formations/${f.id}/seances`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!r.ok) continue;
        const sessions = await r.json();
        // sessions = [ { seance: {...}, statsParDepartement: [ {...}, … ] }, … ]

        // a) Agréger tous les statsParDepartement de toutes les séances pour cette formation
        //    formationDeptAccum : { [deptName]: { attendus: number, presents: number } }
        const formationDeptAccum = {};

        sessions.forEach((item) => {
          item.statsParDepartement.forEach((deptStat) => {
            const deptName = deptStat.departement_nom;
            if (!formationDeptAccum[deptName]) {
              formationDeptAccum[deptName] = { attendus: 0, presents: 0 };
            }
            formationDeptAccum[deptName].attendus += Number(
              deptStat.nb_attendus,
            );
            formationDeptAccum[deptName].presents += Number(
              deptStat.nb_presents,
            );
          });
        });

        // b) Pour chaque département de cette formation, calculer le taux
        Object.entries(formationDeptAccum).forEach(
          ([deptName, { attendus, presents }]) => {
            const taux = attendus > 0 ? (presents / attendus) * 100 : 0;

            // Mettre à jour les extrêmes (plus haut / plus bas)
            if (taux > highestRate.rate) {
              highestRate = { dept: deptName, rate: taux, formation: f.nom };
            }
            if (taux < lowestRate.rate && taux > 0) {
              lowestRate = { dept: deptName, rate: taux, formation: f.nom };
            }

            // Initialiser la ligne si besoin
            if (!dataMap[deptName]) {
              dataMap[deptName] = { departement: deptName };
            }
            // Stocker le taux arrondi pour cette formation
            dataMap[deptName][f.nom] = taux;
          },
        );
      }

      // 5) Calculer la moyenne globale pour chaque département (sur toutes les formations)
      Object.values(dataMap).forEach((dept) => {
        let total = 0;
        let count = 0;

        formNames.forEach((formName) => {
          if (dept[formName] !== undefined) {
            total += dept[formName];
            count++;
          }
        });

        dept.moyenne = count > 0 ? total / count : 0;
      });

      // 6) Mise à jour des statistiques extrêmes
      setStats((prev) => ({
        ...prev,
        highestParticipation: highestRate,
        lowestParticipation: lowestRate,
      }));

      // 7) Initialiser le tri sur la première formation
      const initSortCol = formNames.length > 0 ? formNames[0] : null;
      setSortColumn(initSortCol);

      // 8) Trier les départements sur le premier taux de formation
      const sortedRows = Object.values(dataMap).sort((a, b) => {
        const firstForm = formNames[0];
        const va = a[firstForm] !== undefined ? a[firstForm] : -1;
        const vb = b[firstForm] !== undefined ? b[firstForm] : -1;
        return vb - va;
      });
      setRows(sortedRows);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Chargement initial des données
  useEffect(() => {
    fetchData();
  }, []);

  // Tri des données
  const sortedRows = useMemo(() => {
    if (!sortColumn) return rows;
    return [...rows].sort((a, b) => {
      const va = a[sortColumn] !== undefined ? a[sortColumn] : -1;
      const vb = b[sortColumn] !== undefined ? b[sortColumn] : -1;
      return sortDirection === 'asc' ? va - vb : vb - va;
    });
  }, [rows, sortColumn, sortDirection]);

  // Gestion du clic sur l’en-tête de colonne pour trier
  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
  };

  // Rendu du squelette de chargement
  const renderSkeleton = () => (
    <Box sx={{ p: 3 }}>
      <Skeleton
        variant='rectangular'
        width='100%'
        height={50}
        sx={{ mb: 2, borderRadius: 1 }}
      />
      <Card elevation={2} sx={{ mb: 2, borderRadius: 2 }}>
        <CardContent
          sx={{
            display: 'flex',
            justifyContent: 'space-around',
            flexWrap: 'wrap',
          }}
        >
          {[1, 2, 3, 4].map((i) => (
            <Box key={i} sx={{ width: 200, m: 1 }}>
              <Skeleton variant='text' width='60%' height={24} />
              <Skeleton variant='text' width='40%' height={20} />
            </Box>
          ))}
        </CardContent>
      </Card>
      <TableContainer component={Paper} elevation={2} sx={{ borderRadius: 2 }}>
        <LinearProgress />
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>
                <Skeleton variant='text' width={30} />
              </TableCell>
              <TableCell>
                <Skeleton variant='text' width={150} />
              </TableCell>
              {[1, 2, 3].map((i) => (
                <TableCell key={i}>
                  <Skeleton variant='text' width={100} />
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {[1, 2, 3, 4, 5].map((i) => (
              <TableRow key={i}>
                <TableCell>
                  <Skeleton variant='text' width={20} />
                </TableCell>
                <TableCell>
                  <Skeleton variant='text' width={120} />
                </TableCell>
                {[1, 2, 3].map((j) => (
                  <TableCell key={j}>
                    <Skeleton variant='text' width={60} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );

  if (loading) {
    return renderSkeleton();
  }

  return (
    <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
      {/* --- En-tête avec statistiques --- */}
      <Card
        elevation={3}
        sx={{
          mb: 3,
          borderRadius: 2,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            backgroundColor: theme.palette.primary.main,
            height: '5px',
            width: '100%',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
        />
        <CardContent>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              mb: 3,
              flexWrap: 'wrap',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <EmojiEventsIcon
                sx={{
                  mr: 1,
                  fontSize: '2rem',
                  color: theme.palette.primary.main,
                }}
              />
              <Typography variant='h5' component='h1' fontWeight={500}>
                Classement des participations
              </Typography>
            </Box>
            <Box>
              <Tooltip title='Rafraîchir les données'>
                <IconButton
                  onClick={fetchData}
                  disabled={refreshing}
                  color='primary'
                  size='large'
                >
                  {refreshing ? (
                    <CircularProgress size={24} />
                  ) : (
                    <RefreshIcon />
                  )}
                </IconButton>
              </Tooltip>
              <Tooltip title='Exporter'>
                <IconButton color='primary' onClick={handleDownloadClick}>
                  <DownloadIcon />
                </IconButton>
              </Tooltip>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
              >
                <MenuItem
                  onClick={() => {
                    const exportData = sortedRows.map((row, idx) => ({
                      Rang: idx + 1,
                      Departement: row.departement,
                      ...columns.reduce((acc, col) => {
                        acc[col] =
                          row[col] !== undefined
                            ? `${row[col].toFixed(1)}%`
                            : 'N/A';
                        return acc;
                      }, {}),
                      Moyenne: `${row.moyenne?.toFixed(1) ?? '0.0'}%`,
                    }));

                    exportToCSV(exportData);
                    handleClose();
                  }}
                >
                  Exporter en CSV
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    const exportData = rows.map((row, idx) => ({
                      Rang: `${idx + 1}`,
                      Departement: row.departement,
                      ...columns.reduce((acc, col) => {
                        acc[col] = row[col]?.toFixed(1) ?? 'N/A';
                        return acc;
                      }, {}),
                      Moyenne: row.moyenne?.toFixed(1) ?? '0.0',
                    }));

                    const exportStats = {
                      totalFormations: columns.length,
                      totalDepartements: rows.length,
                      highestParticipation: stats.highestParticipation,
                      lowestParticipation: stats.lowestParticipation,
                    };

                    exportToPDF(exportData, exportStats);
                    handleClose();
                  }}
                >
                  Exporter en PDF
                </MenuItem>
              </Menu>
            </Box>
          </Box>

          <Divider sx={{ mb: 3 }} />

          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 3,
              justifyContent: { xs: 'center', md: 'space-between' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <SchoolIcon sx={{ color: theme.palette.primary.main, mr: 1 }} />
              <Box>
                <Typography variant='subtitle2' color='text.secondary'>
                  Formations
                </Typography>
                <Typography variant='h6'>{stats.totalFormations}</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <GroupsIcon sx={{ color: theme.palette.secondary.main, mr: 1 }} />
              <Box>
                <Typography variant='subtitle2' color='text.secondary'>
                  Departements
                </Typography>
                <Typography variant='h6'>{stats.totalDepartements}</Typography>
              </Box>
            </Box>

            <Box>
              <Typography variant='subtitle2' color='text.secondary'>
                Meilleur taux
              </Typography>
              <Typography
                variant='h6'
                sx={{ color: theme.palette.success.main }}
              >
                {stats.highestParticipation.rate.toFixed(1)}%
                <Typography component='span' variant='caption' sx={{ ml: 1 }}>
                  {stats.highestParticipation.dept &&
                    `(${stats.highestParticipation.dept})`}
                </Typography>
              </Typography>
            </Box>

            <Box>
              <Typography variant='subtitle2' color='text.secondary'>
                Taux le plus bas
              </Typography>
              <Typography variant='h6' sx={{ color: theme.palette.error.main }}>
                {stats.lowestParticipation.rate.toFixed(1)}%
                <Typography component='span' variant='caption' sx={{ ml: 1 }}>
                  {stats.lowestParticipation.dept &&
                    `(${stats.lowestParticipation.dept})`}
                </Typography>
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Message d'erreur si besoin */}
      {error && (
        <Alert
          severity='error'
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <IconButton
              aria-label='retry'
              color='inherit'
              size='small'
              onClick={fetchData}
            >
              <RefreshIcon fontSize='inherit' />
            </IconButton>
          }
        >
          {error}
        </Alert>
      )}

      {/* --- Tableau principal --- */}
      <Card elevation={2} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow
                sx={{
                  bgcolor:
                    theme.palette.mode === 'light'
                      ? alpha(theme.palette.primary.main, 0.05)
                      : alpha(theme.palette.primary.main, 0.2),
                }}
              >
                <TableCell
                  sx={{
                    fontWeight: 'bold',
                    minWidth: '50px',
                    backgroundColor:
                      theme.palette.mode === 'light'
                        ? alpha(theme.palette.primary.main, 0.08)
                        : alpha(theme.palette.primary.main, 0.25),
                  }}
                >
                  #
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 'bold',
                    minWidth: '150px',
                    backgroundColor:
                      theme.palette.mode === 'light'
                        ? alpha(theme.palette.primary.main, 0.08)
                        : alpha(theme.palette.primary.main, 0.25),
                  }}
                >
                  Departement
                </TableCell>

                {columns.map((name) => (
                  <TableCell
                    key={name}
                    align='center'
                    onClick={() => handleSort(name)}
                    sx={{
                      cursor: 'pointer',
                      minWidth: '120px',
                      fontWeight: sortColumn === name ? 'bold' : 'normal',
                      color:
                        sortColumn === name
                          ? theme.palette.primary.main
                          : 'inherit',
                      '&:hover': {
                        backgroundColor: alpha(
                          theme.palette.primary.main,
                          0.05,
                        ),
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {name}
                      {sortColumn === name && (
                        <Box component='span' sx={{ ml: 0.5 }}>
                          {sortDirection === 'asc' ? (
                            <ArrowUpwardIcon fontSize='small' />
                          ) : (
                            <ArrowDownwardIcon fontSize='small' />
                          )}
                        </Box>
                      )}
                    </Box>
                  </TableCell>
                ))}

                <TableCell
                  align='center'
                  onClick={() => handleSort('moyenne')}
                  sx={{
                    cursor: 'pointer',
                    minWidth: '100px',
                    fontWeight: sortColumn === 'moyenne' ? 'bold' : 'normal',
                    color:
                      sortColumn === 'moyenne'
                        ? theme.palette.primary.main
                        : 'inherit',
                    backgroundColor:
                      theme.palette.mode === 'light'
                        ? alpha(theme.palette.primary.main, 0.08)
                        : alpha(theme.palette.primary.main, 0.25),
                    '&:hover': {
                      backgroundColor: alpha(theme.palette.primary.main, 0.1),
                    },
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Tooltip title='Moyenne de tous les taux de participation'>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        Moyenne
                        <InfoOutlinedIcon fontSize='small' sx={{ ml: 0.5 }} />
                        {sortColumn === 'moyenne' && (
                          <Box component='span' sx={{ ml: 0.5 }}>
                            {sortDirection === 'asc' ? (
                              <ArrowUpwardIcon fontSize='small' />
                            ) : (
                              <ArrowDownwardIcon fontSize='small' />
                            )}
                          </Box>
                        )}
                      </Box>
                    </Tooltip>
                  </Box>
                </TableCell>

                <TableCell
                  align='center'
                  sx={{
                    fontWeight: 'bold',
                    minWidth: '80px',
                    backgroundColor:
                      theme.palette.mode === 'light'
                        ? alpha(theme.palette.primary.main, 0.08)
                        : alpha(theme.palette.primary.main, 0.25),
                  }}
                >
                  Rang
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {sortedRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length + 3}
                    align='center'
                    sx={{ py: 4 }}
                  >
                    <Typography variant='body1' color='text.secondary'>
                      Aucune donnée disponible
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                sortedRows.map((row, idx) => {
                  const medalColor = getMedalColor(idx + 1);

                  return (
                    <TableRow
                      key={row.departement}
                      sx={{
                        cursor: 'pointer',
                        '&:hover': {
                          backgroundColor: alpha(
                            theme.palette.primary.main,
                            0.03,
                          ),
                        },
                        ...(idx < 3 && {
                          backgroundColor: alpha(medalColor, 0.05),
                        }),
                      }}
                      hover
                      onClick={() =>
                        navigate(
                          `/departements/${
                            deptNameToId[row.departement] || ''
                          }/formations`,
                        )
                      }
                    >
                      <TableCell>
                        {idx < 3 ? (
                          <Chip
                            size='small'
                            label={idx + 1}
                            sx={{
                              backgroundColor: medalColor,
                              color: 'white',
                              fontWeight: 'bold',
                            }}
                          />
                        ) : (
                          idx + 1
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography fontWeight={idx < 3 ? 'bold' : 'normal'}>
                          {row.departement}
                        </Typography>
                      </TableCell>

                      {columns.map((name) => {
                        const value =
                          row[name] !== undefined ? row[name] : null;
                        return (
                          <TableCell
                            key={name}
                            align='center'
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(
                                `/formations/${
                                  formNameToId[name] || ''
                                }/rapport`,
                              );
                            }}
                            sx={{
                              cursor: 'pointer',
                              backgroundColor:
                                value !== null
                                  ? getCellBackground(value, theme)
                                  : 'transparent',
                              transition: 'all 0.2s',
                              '&:hover': {
                                backgroundColor: alpha(
                                  theme.palette.primary.main,
                                  0.1,
                                ),
                              },
                            }}
                          >
                            {value !== null ? (
                              <Typography
                                sx={{
                                  color: getCellColor(value, theme),
                                  fontWeight: value >= 90 ? 'bold' : 'normal',
                                }}
                              >
                                {value.toFixed(1)}%
                              </Typography>
                            ) : (
                              <Typography variant='body2' color='text.disabled'>
                                N/A
                              </Typography>
                            )}
                          </TableCell>
                        );
                      })}

                      {/* Colonne de moyenne */}
                      <TableCell
                        align='center'
                        sx={{
                          fontWeight: 'bold',
                          backgroundColor: getCellBackground(
                            row.moyenne || 0,
                            theme,
                          ),
                        }}
                      >
                        <Typography
                          sx={{
                            color: getCellColor(row.moyenne || 0, theme),
                            fontWeight: 'bold',
                          }}
                        >
                          {(row.moyenne || 0).toFixed(1)}%
                        </Typography>
                      </TableCell>

                      <TableCell align='center'>
                        <Typography
                          sx={{
                            color:
                              idx < 3
                                ? theme.palette.primary.main
                                : theme.palette.text.primary,
                            fontWeight: idx < 3 ? 'bold' : 'normal',
                          }}
                        >
                          {getOrdinal(idx + 1)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </Box>
      </Card>
    </Box>
  );
}
