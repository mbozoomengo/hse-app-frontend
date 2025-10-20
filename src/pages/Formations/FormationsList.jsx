// src/pages/Formations/FormationsList.jsx
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Box,
  Button,
  TextField,
  Modal,
  Typography,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  Alert,
  IconButton,
  Tooltip,
  Card,
  CardContent,
  InputAdornment,
  Chip,
  Stack,
  Grid,
  CircularProgress,
  Skeleton,
  Badge,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as VisibilityIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Summarize as SummarizeIcon,
  Search as SearchIcon,
  Event as EventIcon,
  EventBusy as EventBusyIcon,
  School as SchoolIcon,
} from '@mui/icons-material';
import SaveIcon from '@mui/icons-material/Save';
import { DataGrid, GridToolbar } from '@mui/x-data-grid';
import { useTheme } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';

// Helper pour debounce (peut être mis dans un fichier utils)
function debounce(func, delay) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, delay);
  };
}

// Valeurs initiales pour le formulaire d'édition
const initialEditFormData = {
  nom: '',
  dateDebut: '',
  dateFin: '',
  periode: '',
  sujet: '',
  formateurId: '',
};

export default function FormationsList() {
  const navigate = useNavigate();
  const theme = useTheme();

  // — états principaux
  const [formations, setFormations] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [searchText, setSearchText] = useState(''); // Valeur immédiate du TextField
  const [debouncedSearch, setDebouncedSearch] = useState(''); // Pour le filtrage
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);

  // — pour l'expansion des lignes "séances"
  const [expanded, setExpanded] = useState({});
  const [sessionsByFormation, setSessionsByFormation] = useState({});
  const [loadingSessions, setLoadingSessions] = useState({});

  // — pour les modals
  const [openEdit, setOpenEdit] = useState(false);
  const [openView, setOpenView] = useState(false);
  const [openDeleteConfirm, setOpenDeleteConfirm] = useState(false);
  const [formationToDeleteId, setFormationToDeleteId] = useState(null);

  // — données pour Edit
  const [selectedFormation, setSelectedFormation] = useState(null);
  const [editFormData, setEditFormData] = useState(initialEditFormData);
  const [editSessions, setEditSessions] = useState([]);

  // — données pour View
  const [viewSessions, setViewSessions] = useState([]);
  const [viewGlobalRate, setViewGlobalRate] = useState('0.00');
  const [loadingModalContent, setLoadingModalContent] = useState(false);

  // — messages d'alerte
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const modalStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    width: { xs: '90%', sm: '80%', md: 650 },
    maxHeight: '90vh',
    overflowY: 'auto',
    bgcolor: 'background.paper',
    boxShadow: 24,
    p: { xs: 2, sm: 3, md: 4 },
    borderRadius: 2,
  };

  // Wrapper pour les appels API (pourrait être externalisé dans un service)
  const authenticatedFetch = useCallback(
    async (url, options = {}) => {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Non authentifié. Redirection vers la page de connexion...');
        setTimeout(() => navigate('/login'), 2000);
        throw new Error('Non authentifié');
      }
      const res = await fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${token}`,
          'Content-Type': options.body ? 'application/json' : undefined,
        },
      });
      if (!res.ok) {
        const errorData = await res
          .json()
          .catch(() => ({ message: `Erreur HTTP ${res.status}` }));
        throw new Error(errorData.message || `Erreur HTTP ${res.status}`);
      }
      return res.json();
    },
    [navigate],
  );

  const fetchFormations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authenticatedFetch(
        'http://localhost:5000/api/formations',
      );
      setFormations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.message ||
          'Une erreur est survenue lors du chargement des formations',
      );
    } finally {
      setLoading(false);
    }
  }, [authenticatedFetch]);

  const fetchFormateurs = useCallback(async () => {
    try {
      const data = await authenticatedFetch(
        'http://localhost:5000/api/personnels',
      );
      setFormateurs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Erreur formateurs:', err);
      setError('Erreur partielle: Impossible de charger les formateurs.');
    }
  }, [authenticatedFetch]);

  useEffect(() => {
    fetchFormations();
    fetchFormateurs();
  }, [fetchFormations, fetchFormateurs]);

  const debouncedSetSearch = useCallback(debounce(setDebouncedSearch, 300), []);

  const handleSearchChange = (event) => {
    setSearchText(event.target.value);
    debouncedSetSearch(event.target.value);
  };

  const toggleExpand = useCallback(
    async (id) => {
      const isOpen = !!expanded[id];
      if (isOpen) {
        setExpanded((e) => ({ ...e, [id]: false }));
      } else {
        if (!sessionsByFormation[id] || sessionsByFormation[id].length === 0) {
          setLoadingSessions((prev) => ({ ...prev, [id]: true }));
          try {
            // -- Ici on récupère un tableau d'objets { seance: {...}, statsParDepartement: [...] }
            const seances = await authenticatedFetch(
              `http://localhost:5000/api/formations/${id}/seances`,
            );
            setSessionsByFormation((s) => ({
              ...s,
              [id]: Array.isArray(seances) ? seances : [],
            }));
          } catch (err) {
            setError("Erreur lors du chargement des séances pour l'expansion");
          } finally {
            setLoadingSessions((prev) => ({ ...prev, [id]: false }));
          }
        }
        setExpanded((e) => ({ ...e, [id]: true }));
      }
    },
    [expanded, sessionsByFormation, authenticatedFetch],
  );

  const rows = useMemo(() => {
    return formations.flatMap((f) => {
      const formateur = formateurs.find((x) => x.id === f.formateurId);
      const base = {
        id: f.id,
        isSession: false,
        nom: f.nom,
        periode: f.periode
          ? new Date(f.periode).toLocaleDateString('fr-CA')
          : 'N/A',
        sujet: f.sujet,
        departement: '',
        formateurNom: formateur?.nom || 'N/D',
        formateurId: f.formateurId,
        statut: f.statut,
      };

      if (!expanded[f.id]) return [base];
      if (loadingSessions[f.id]) {
        return [
          base,
          {
            id: `${f.id}_loading`,
            isSession: true,
            parentId: f.id,
            nom: 'Chargement des séances...',
            isLoading: true,
          },
        ];
      }

      const currentSessions = sessionsByFormation[f.id] || [];
      if (currentSessions.length === 0) {
        return [
          base,
          {
            id: `${f.id}_empty`,
            isSession: true,
            parentId: f.id,
            nom: 'Aucune séance disponible',
            isEmpty: true,
          },
        ];
      }

      const sess = currentSessions.map((item, idx) => {
        // Désormais, item = { seance: {...}, statsParDepartement: [...] }
        const s = item.seance || {};
        const stats = item.statsParDepartement || [];

        // Coercition du taux global depuis s.taux_participation
        const raw = Number(s.taux_participation);
        const taux = !isNaN(raw) ? raw : 0;

        // Nombre de départements associés à cette séance
        const deptCount = stats.length;

        return {
          id: `${f.id}_s_${s.id}`,
          isSession: true,
          parentId: f.id,
          sessionId: s.id,
          nom: `Séance ${idx + 1}`,
          periode: s.date_seance
            ? new Date(s.date_seance).toLocaleDateString()
            : 'N/A',
          sujet: s.commentaires || '—',
          // On affiche le nombre de départements au lieu d’un seul libellé
          departement: deptCount > 0 ? `${deptCount} dép.` : 'N/D',
          // On affiche “Présents: X/Y” en utilisant s.nb_presents et s.nb_attendus
          formateurNom: `Présents: ${s.nb_presents || 0}/${s.nb_attendus || 0}`,
          // Affichage du taux global sous forme “Taux: XX.XX%”
          statut: `Taux: ${taux.toFixed(2)}%`,
        };
      });

      return [base, ...sess];
    });
  }, [formations, formateurs, expanded, sessionsByFormation, loadingSessions]);

  const columns = useMemo(
    () => [
      {
        field: '__expand',
        headerName: '',
        width: 60,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          if (params.row.isSession) return null;
          const sessionCount = sessionsByFormation[params.row.id]?.length || 0;
          const isLoading = loadingSessions[params.row.id];

          return (
            <IconButton
              size='small'
              onClick={() => toggleExpand(params.row.id)}
              color={expanded[params.row.id] ? 'primary' : 'default'}
              disabled={isLoading}
            >
              {isLoading ? (
                <CircularProgress size={20} />
              ) : sessionCount > 0 ? (
                <Badge
                  badgeContent={sessionCount}
                  color='primary'
                  sx={{
                    '.MuiBadge-badge': {
                      fontSize: '0.6rem',
                      p: '0 4px',
                      height: '16px',
                      minWidth: '16px',
                    },
                  }}
                >
                  {expanded[params.row.id] ? (
                    <ExpandLessIcon fontSize='small' />
                  ) : (
                    <ExpandMoreIcon fontSize='small' />
                  )}
                </Badge>
              ) : expanded[params.row.id] ? (
                <ExpandLessIcon fontSize='small' />
              ) : (
                <ExpandMoreIcon fontSize='small' />
              )}
            </IconButton>
          );
        },
      },
      {
        field: 'nom',
        headerName: 'Nom / Séance',
        flex: 1.5,
        maxWidth: 240,
        renderCell: (params) => {
          if (params.row.isLoading) return <Skeleton width='80%' />;
          if (params.row.isEmpty) {
            return (
              <Typography
                variant='body2'
                color='text.secondary'
                fontStyle='italic'
                sx={{ ml: params.row.isSession ? 2 : 0 }}
              >
                {params.value}
              </Typography>
            );
          }
          if (params.row.isSession) {
            return (
              <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
                <EventIcon
                  sx={{ mr: 1, fontSize: '1rem', color: 'text.secondary' }}
                />
                <Typography variant='body2' sx={{ fontSize: '0.8rem' }}>
                  {params.value}
                </Typography>
              </Box>
            );
          }
          return (
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <SchoolIcon sx={{ mr: 1.5, color: 'primary.main' }} />
              <Typography fontWeight='500'>{params.value}</Typography>
            </Box>
          );
        },
      },
      {
        field: 'sujet',
        headerName: 'Description / Détails Séance',
        flex: 2,
        maxWidth: 250,
        hide: true,
        renderCell: (params) => {
          if (params.row.isLoading) return <Skeleton width='100%' />;
          return (
            <Tooltip title={params.value} placement='bottom-start'>
              <Typography
                variant='body2'
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                  fontSize: params.row.isSession ? '0.8rem' : 'inherit',
                  color: params.row.isSession
                    ? 'text.secondary'
                    : 'text.primary',
                  fontStyle:
                    params.row.isSession && !params.value ? 'italic' : 'normal',
                }}
              >
                {params.value || (params.row.isSession ? 'Pas de détails' : '')}
              </Typography>
            </Tooltip>
          );
        },
      },
      {
        field: 'departement',
        headerName: 'Nb Départements',
        minWidth: 130,
        renderCell: (params) => {
          if (
            !params.row.isSession ||
            params.row.isLoading ||
            params.row.isEmpty
          )
            return null;
          return (
            <Chip
              label={params.value}
              size='small'
              variant='outlined'
              sx={{
                fontSize: '0.75rem',
                backgroundColor: theme.palette.background.default,
              }}
            />
          );
        },
      },
      {
        field: 'formateurNom',
        headerName: 'Formateur / Présence',
        flex: 1,
        maxWidth: 180,
        renderCell: (params) => {
          if (params.row.isLoading) return <Skeleton width='80%' />;
          return (
            <Typography
              variant='body2'
              sx={{ fontSize: params.row.isSession ? '0.8rem' : 'inherit' }}
            >
              {params.value}
            </Typography>
          );
        },
      },
      {
        field: 'statut',
        headerName: 'Statut / Taux',
        minWidth: 140,
        renderCell: (params) => {
          if (params.row.isLoading) return <Skeleton width='70px' />;
          if (params.row.isSession && params.value?.startsWith('Taux:')) {
            const taux = parseFloat(
              params.value.replace('Taux: ', '').replace('%', ''),
            );
            const color =
              taux >= 75 ? 'success' : taux >= 50 ? 'warning' : 'error';
            return (
              <Chip
                label={params.value}
                size='small'
                color={color}
                sx={{ fontSize: '0.7rem', fontWeight: 500 }}
              />
            );
          }
          return (
            <Chip
              label={params.value}
              size='small'
              color={params.value === 'Terminé' ? 'success' : 'primary'}
              variant={params.value === 'Terminé' ? 'filled' : 'outlined'}
              icon={
                params.value === 'Terminé' ? <EventBusyIcon /> : <EventIcon />
              }
            />
          );
        },
      },
      {
        field: 'actions',
        headerName: 'Actions',
        width: 180,
        sortable: false,
        filterable: false,
        renderCell: (params) => {
          if (
            params.row.isSession ||
            params.row.isLoading ||
            params.row.isEmpty
          )
            return null;
          return (
            <Stack direction='row' spacing={0.5}>
              <Tooltip title='Modifier'>
                <IconButton
                  size='small'
                  onClick={() => openEditModalHandler(params.row)}
                  color='primary'
                >
                  <EditIcon fontSize='small' />
                </IconButton>
              </Tooltip>
              <Tooltip title='Voir détails'>
                <IconButton
                  size='small'
                  color='info'
                  onClick={() => navigate(`/formations/${params.row.id}`)}
                >
                  <VisibilityIcon fontSize='small' />
                </IconButton>
              </Tooltip>
              <Tooltip title='Supprimer'>
                <IconButton
                  size='small'
                  onClick={() => handleDeleteConfirmation(params.id)}
                  color='error'
                >
                  <DeleteIcon fontSize='small' />
                </IconButton>
              </Tooltip>
              <Tooltip title='Rapport'>
                <IconButton
                  size='small'
                  onClick={() => handleTerminerClick(params.id)}
                  color='secondary'
                >
                  <SummarizeIcon fontSize='small' />
                </IconButton>
              </Tooltip>
            </Stack>
          );
        },
      },
    ],
    [sessionsByFormation, loadingSessions, expanded, theme, toggleExpand],
  );

  const navigateToCreate = () => navigate('/formation-create');

  const handleEditFormChange = (event) => {
    const { name, value } = event.target;
    setEditFormData((prev) => ({ ...prev, [name]: value }));
  };

  const openEditModalHandler = useCallback(
    async (formation) => {
      setSelectedFormation(formation);
      setLoadingModalContent(true);
      setOpenEdit(true);
      try {
        // Récupère le tableau { seance, statsParDepartement }
        const sess = await authenticatedFetch(
          `http://localhost:5000/api/formations/${formation.id}/seances`,
        );
        setEditSessions(Array.isArray(sess) ? sess : []);
        setEditFormData({
          nom: formation.nom,
          dateDebut: formation.date_debut?.split('T')[0] || '',
          dateFin: formation.date_fin?.split('T')[0] || '',
          periode:
            formation.periode && formation.periode !== 'N/A'
              ? formation.periode.split('T')[0]
              : '',
          sujet: formation.sujet,
          formateurId: formation.formateurId || '',
        });
      } catch (err) {
        setError(
          'Impossible de charger les données pour la modification: ' +
            err.message,
        );
        setOpenEdit(false);
      } finally {
        setLoadingModalContent(false);
      }
    },
    [authenticatedFetch],
  );

  const handleEditSubmit = async () => {
    if (!selectedFormation) return;
    try {
      const payload = {
        nom: editFormData.nom,
        date_debut: editFormData.dateDebut,
        date_fin: editFormData.dateFin,
        periode: editFormData.periode,
        sujet: editFormData.sujet,
        formateurId: editFormData.formateurId,
      };
      if (editSessions.length === 0 && payload.statut === 'Terminé') {
        setError(
          "Une formation sans séance ne peut pas être marquée comme 'Terminé'.",
        );
        return;
      }

      await authenticatedFetch(
        `http://localhost:5000/api/formations/${selectedFormation.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        },
      );
      setSuccess('Formation mise à jour avec succès');
      setOpenEdit(false);
      fetchFormations();
    } catch (err) {
      setError(err.message || 'Erreur de mise à jour');
    }
  };

  const handleDeleteConfirmation = (id) => {
    setFormationToDeleteId(id);
    setOpenDeleteConfirm(true);
  };

  const handleDelete = async () => {
    if (!formationToDeleteId) return;
    try {
      await authenticatedFetch(
        `http://localhost:5000/api/formations/${formationToDeleteId}`,
        {
          method: 'DELETE',
        },
      );
      setSuccess('Formation supprimée avec succès');
      fetchFormations();
    } catch (err) {
      setError(err.message || 'Erreur de suppression');
    } finally {
      setOpenDeleteConfirm(false);
      setFormationToDeleteId(null);
    }
  };

  const openViewModalHandler = useCallback(
    async (formation) => {
      setSelectedFormation(formation);
      setLoadingModalContent(true);
      setOpenView(true);
      try {
        // Récupère le tableau { seance, statsParDepartement }
        const seances = await authenticatedFetch(
          `http://localhost:5000/api/formations/${formation.id}/seances`,
        );
        setViewSessions(Array.isArray(seances) ? seances : []);

        const totals = (Array.isArray(seances) ? seances : []).reduce(
          (acc, item) => {
            const s = item.seance || {};
            return {
              attendus: acc.attendus + (Number(s.nb_attendus) || 0),
              presents: acc.presents + (Number(s.nb_presents) || 0),
            };
          },
          { attendus: 0, presents: 0 },
        );
        setViewGlobalRate(
          totals.attendus
            ? ((totals.presents / totals.attendus) * 100).toFixed(2)
            : '0.00',
        );
      } catch (err) {
        setError(
          'Impossible de charger les détails de la formation: ' + err.message,
        );
        setOpenView(false);
      } finally {
        setLoadingModalContent(false);
      }
    },
    [authenticatedFetch],
  );

  const handleTerminerClick = (id) => navigate(`/formations/${id}/rapport`);

  const handleCloseEditModal = () => {
    setOpenEdit(false);
  };

  const handleCloseViewModal = () => {
    setOpenView(false);
  };

  // Filtrage des lignes basé sur debouncedSearch
  const filteredRows = useMemo(() => {
    if (!debouncedSearch) return rows;
    const lowerSearch = debouncedSearch.toLowerCase();
    return rows
      .filter(
        (r) =>
          (!r.isSession &&
            (r.nom.toLowerCase().includes(lowerSearch) ||
              (r.sujet && r.sujet.toLowerCase().includes(lowerSearch)) ||
              (r.formateurNom &&
                r.formateurNom.toLowerCase().includes(lowerSearch)))) ||
          r.isSession,
      )
      .filter((r) => {
        if (r.isSession) {
          return rows.find(
            (parent) => parent.id === r.parentId && !parent.isSession,
          );
        }
        return true;
      });
  }, [rows, debouncedSearch]);

  return (
    <Box
      sx={{
        maxWidth: { xs: '100%', md: 1300 },
        mx: 'auto',
        p: { xs: 1, sm: 2 },
      }}
    >
      <Card
        elevation={3}
        sx={{
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <CardContent sx={{ p: { xs: 1.5, sm: 2, md: 3 } }}>
          <Snackbar
            open={!!error}
            autoHideDuration={6000}
            onClose={() => setError(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            <Alert
              severity='error'
              variant='filled'
              onClose={() => setError(null)}
              sx={{ width: '100%' }}
            >
              {error}
            </Alert>
          </Snackbar>
          <Snackbar
            open={!!success}
            autoHideDuration={4000}
            onClose={() => setSuccess(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          >
            <Alert
              severity='success'
              variant='filled'
              onClose={() => setSuccess(null)}
              sx={{ width: '100%' }}
            >
              {success}
            </Alert>
          </Snackbar>

          <Box
            sx={{
              mb: { xs: 2, md: 3 },
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: { xs: 'wrap', sm: 'nowrap' },
              gap: 2,
            }}
          >
            <Box display='flex' alignItems='center'>
              <SchoolIcon
                fontSize='large'
                color='primary'
                sx={{ mr: 1.5, display: { xs: 'none', sm: 'block' } }}
              />
              <Typography variant='h5' component='h1' fontWeight='600'>
                Liste des Formations
              </Typography>
            </Box>
            <Button
              variant='contained'
              startIcon={<AddIcon />}
              onClick={navigateToCreate}
              sx={{
                px: 2,
                py: 1,
                width: { xs: '100%', sm: 'auto' },
                order: { xs: 3, sm: 2 },
              }}
            >
              Créer Formation
            </Button>
          </Box>

          <TextField
            placeholder='Rechercher par nom, sujet, formateur…'
            size='small'
            fullWidth
            sx={{ mb: { xs: 2, md: 3 } }}
            value={searchText}
            onChange={handleSearchChange}
            InputProps={{
              startAdornment: (
                <InputAdornment position='start'>
                  <SearchIcon color='action' />
                </InputAdornment>
              ),
            }}
          />

          <Box sx={{ height: 650, width: '100%' }}>
            {loading ? (
              <Box
                display='flex'
                justifyContent='center'
                alignItems='center'
                height='100%'
              >
                <CircularProgress size={50} />
              </Box>
            ) : (
              <DataGrid
                rows={filteredRows}
                columns={columns}
                pageSize={pageSize}
                onPageSizeChange={(newPageSize) => setPageSize(newPageSize)}
                rowsPerPageOptions={[5, 10, 25, 50, 100]}
                components={{ Toolbar: GridToolbar }}
                density='compact'
                autoHeight={false}
                disableSelectionOnClick
                getRowId={(row) => row.id}
                getRowClassName={(params) =>
                  params.row.isSession ? 'formation-session-row' : ''
                }
                sx={{
                  border: 0,
                  '& .MuiDataGrid-toolbarContainer': { pb: 1 },
                  '& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within':
                    {
                      outline: 'none',
                    },
                  '& .MuiDataGrid-row:hover': {
                    backgroundColor: theme.palette.action.hover,
                  },
                  '& .MuiDataGrid-row.Mui-selected': {
                    backgroundColor: theme.palette.action.selected,
                  },
                  '& .MuiDataGrid-virtualScroller': { minHeight: '300px' },
                  '& .MuiDataGrid-columnHeaders': {
                    backgroundColor:
                      theme.palette.mode === 'light'
                        ? theme.palette.grey[200]
                        : theme.palette.grey[800],
                    color: theme.palette.text.primary,
                    fontWeight: 'bold',
                  },
                  '& .formation-session-row': {
                    backgroundColor:
                      theme.palette.mode === 'light'
                        ? theme.palette.grey[50]
                        : theme.palette.grey[900],
                    fontSize: '0.85rem',
                  },
                  '& .formation-session-row .MuiDataGrid-cell': {
                    paddingLeft: theme.spacing(1),
                  },
                }}
              />
            )}
          </Box>
        </CardContent>
      </Card>

      {/* Modal Édition */}
      <Modal open={openEdit} onClose={handleCloseEditModal}>
        <Box
          sx={{
            ...modalStyle,
            maxWidth: 600,
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <Typography
            variant='h6'
            sx={{ display: 'flex', alignItems: 'center' }}
          >
            <EditIcon sx={{ mr: 1 }} /> Modifier la Formation
          </Typography>
          <Divider />

          <Box
            component='form'
            sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}
          >
            <TextField
              name='nom'
              label='Nom de la formation'
              fullWidth
              required
              value={editFormData.nom}
              onChange={handleEditFormChange}
            />
            <TextField
              name='dateDebut'
              label='Date de début'
              type='date'
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={editFormData.dateDebut}
              onChange={handleEditFormChange}
            />
            <TextField
              name='dateFin'
              label='Date de fin'
              type='date'
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={editFormData.dateFin}
              onChange={handleEditFormChange}
            />
            <FormControl fullWidth required>
              <InputLabel>Formateur</InputLabel>
              <Select
                name='formateurId'
                value={editFormData.formateurId}
                label='Formateur'
                onChange={handleEditFormChange}
              >
                {formateurs.map((f) => (
                  <MenuItem key={f.id} value={f.id}>
                    {f.nom}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              name='sujet'
              label='Description'
              multiline
              rows={6}
              fullWidth
              required
              value={editFormData.sujet}
              onChange={handleEditFormChange}
            />
          </Box>

          <Box
            sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 3 }}
          >
            <Button variant='outlined' onClick={handleCloseEditModal}>
              Annuler
            </Button>
            <Button
              variant='contained'
              onClick={handleEditSubmit}
              startIcon={<SaveIcon />}
            >
              Sauvegarder
            </Button>
          </Box>
        </Box>
      </Modal>

      {/* Modal Consultation */}
      <Modal open={openView} onClose={handleCloseViewModal}>
        <Box sx={modalStyle}>
          <Typography
            variant='h6'
            sx={{ mb: 2, display: 'flex', alignItems: 'center' }}
          >
            <VisibilityIcon sx={{ mr: 1 }} />
            Détails de la Formation
          </Typography>
          <Divider sx={{ mb: 3 }} />
          {loadingModalContent ? (
            <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>
          ) : !selectedFormation ? (
            <Typography>Aucune formation sélectionnée.</Typography>
          ) : (
            <>
              <Card
                variant='outlined'
                sx={{
                  mb: 3,
                  p: 2,
                  backgroundColor: theme.palette.action.hover,
                }}
              >
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant='body2' color='text.secondary'>
                      Nom
                    </Typography>
                    <Typography variant='h6' component='p'>
                      {selectedFormation.nom}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant='body2' color='text.secondary'>
                      Date de fin
                    </Typography>
                    <Typography>{selectedFormation.periode}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant='body2' color='text.secondary'>
                      Formateur
                    </Typography>
                    <Typography>{selectedFormation.formateurNom}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant='body2' color='text.secondary'>
                      Statut
                    </Typography>
                    <Chip
                      label={selectedFormation.statut}
                      size='small'
                      color={
                        selectedFormation.statut === 'Terminé'
                          ? 'success'
                          : 'primary'
                      }
                      variant={
                        selectedFormation.statut === 'Terminé'
                          ? 'filled'
                          : 'outlined'
                      }
                      icon={
                        selectedFormation.statut === 'Terminé' ? (
                          <EventBusyIcon />
                        ) : (
                          <EventIcon />
                        )
                      }
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant='body2' color='text.secondary'>
                      Description
                    </Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                      {selectedFormation.sujet}
                    </Typography>
                  </Grid>
                </Grid>
              </Card>

              <Typography
                variant='subtitle1'
                sx={{ mt: 3, mb: 1.5, fontWeight: 500 }}
              >
                Séances ({viewSessions.length})
              </Typography>
              {viewSessions.length > 0 ? (
                <Box sx={{ maxHeight: '300px', overflowY: 'auto', pr: 1 }}>
                  {viewSessions.map((item, idx) => {
                    const s = item.seance || {};
                    const stats = item.statsParDepartement || [];
                    const raw = parseFloat(s.taux_participation);
                    const taux = !isNaN(raw) ? raw : 0;

                    return (
                      <Card key={s.id} variant='outlined' sx={{ mb: 2, p: 2 }}>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <Typography variant='body2' color='text.secondary'>
                              Date séance
                            </Typography>
                            <Typography>
                              {s.date_seance
                                ? new Date(s.date_seance).toLocaleDateString()
                                : 'N/A'}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <Typography variant='body2' color='text.secondary'>
                              Taux Participation
                            </Typography>
                            <Chip
                              label={`${taux.toFixed(1)}%`}
                              size='small'
                              color={
                                taux >= 75
                                  ? 'success'
                                  : taux >= 50
                                  ? 'warning'
                                  : 'error'
                              }
                              sx={{ mt: 0.5, fontSize: '0.75rem' }}
                            />
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant='body2' color='text.secondary'>
                              Départements impliqués
                            </Typography>
                            <Chip
                              label={`${stats.length} départements`}
                              size='small'
                              variant='outlined'
                              sx={{ mt: 0.5, fontSize: '0.75rem' }}
                            />
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant='body2' color='text.secondary'>
                              Commentaires
                            </Typography>
                            <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                              {s.commentaires || '—'}
                            </Typography>
                          </Grid>
                        </Grid>
                      </Card>
                    );
                  })}
                </Box>
              ) : (
                <Typography
                  variant='body2'
                  color='text.secondary'
                  sx={{ mb: 2, fontStyle: 'italic' }}
                >
                  Aucune séance enregistrée pour cette formation.
                </Typography>
              )}

              <Divider sx={{ my: 2 }} />
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mt: 2.5,
                }}
              >
                <Typography variant='subtitle1'>
                  Taux Global de Participation:{' '}
                  <Chip
                    label={`${viewGlobalRate}%`}
                    color={
                      Number(viewGlobalRate) >= 75
                        ? 'success'
                        : Number(viewGlobalRate) >= 50
                        ? 'warning'
                        : 'error'
                    }
                    sx={{ fontWeight: 'bold' }}
                  />
                </Typography>
                <Button variant='outlined' onClick={handleCloseViewModal}>
                  Fermer
                </Button>
              </Box>
            </>
          )}
        </Box>
      </Modal>

      {/* Modal de Confirmation de Suppression */}
      <Dialog
        open={openDeleteConfirm}
        onClose={() => setOpenDeleteConfirm(false)}
        aria-labelledby='alert-dialog-title'
        aria-describedby='alert-dialog-description'
      >
        <DialogTitle id='alert-dialog-title'>
          Confirmer la suppression
        </DialogTitle>
        <DialogContent>
          <DialogContentText id='alert-dialog-description'>
            Êtes-vous sûr de vouloir supprimer cette formation ? Cette action
            est irréversible.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: { xs: 1, sm: 2 } }}>
          <Button onClick={() => setOpenDeleteConfirm(false)} color='primary'>
            Annuler
          </Button>
          <Button
            onClick={handleDelete}
            color='error'
            variant='contained'
            autoFocus
          >
            Supprimer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
