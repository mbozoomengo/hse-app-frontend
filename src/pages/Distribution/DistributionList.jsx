import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  Paper,
  Checkbox,
  TextField,
  Modal,
  Button,
  IconButton,
  Typography,
  Divider,
  FormControl,
  Chip,
  Tooltip,
  Alert,
  CircularProgress,
  Autocomplete,
  Drawer,
  List,
  ListItem,
  ListItemText,
  ToggleButton,
  ToggleButtonGroup,
  Menu,
  MenuItem,
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import AddIcon from '@mui/icons-material/Add';
import FilterListIcon from '@mui/icons-material/FilterList';
import SearchIcon from '@mui/icons-material/Search';
import PersonIcon from '@mui/icons-material/Person';
import BusinessIcon from '@mui/icons-material/Business';
import SecurityIcon from '@mui/icons-material/Security';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import GetAppIcon from '@mui/icons-material/GetApp';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable'; // 👈 cette ligne est indispensable
import Papa from 'papaparse';
import { formatDate } from '../../utils/formatUtils';

// Composants pour une meilleure organisation
const TableToolbar = ({
  search,
  setSearch,
  handleCreate,
  handleOpenFilters,
  viewMode,
  setViewMode,
  handleExport,
}) => (
  <Box sx={{ mb: 2 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
      <Typography variant='h6' component='h2'>
        Historique des distributions
      </Typography>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button
          variant='contained'
          startIcon={<AddIcon />}
          onClick={handleCreate}
          color='primary'
        >
          Nouvelle distribution
        </Button>
        <Button
          variant='outlined'
          startIcon={<GetAppIcon />}
          onClick={handleExport}
        >
          Exporter
        </Button>
      </Box>
    </Box>

    {/* Modes d'affichage */}
    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
      <ToggleButtonGroup
        value={viewMode}
        exclusive
        onChange={(e, newMode) => newMode && setViewMode(newMode)}
        aria-label="mode d'affichage"
      >
        <ToggleButton value='date' aria-label='par date'>
          <CalendarTodayIcon sx={{ mr: 1 }} />
          Par Date
        </ToggleButton>
        <ToggleButton value='nom' aria-label='par nom'>
          <PersonIcon sx={{ mr: 1 }} />
          Par Nom
        </ToggleButton>
        <ToggleButton value='departement' aria-label='par département'>
          <BusinessIcon sx={{ mr: 1 }} />
          Par Département
        </ToggleButton>
        <ToggleButton value='epi' aria-label='par EPI'>
          <SecurityIcon sx={{ mr: 1 }} />
          Par EPI
        </ToggleButton>
      </ToggleButtonGroup>
    </Box>

    <Box sx={{ display: 'flex', gap: 1 }}>
      <TextField
        label='Rechercher'
        variant='outlined'
        size='small'
        fullWidth
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        InputProps={{
          startAdornment: <SearchIcon color='action' sx={{ mr: 1 }} />,
        }}
      />
      <Tooltip title='Filtres avancés'>
        <IconButton
          size='small'
          sx={{ border: 1, borderColor: 'divider' }}
          onClick={handleOpenFilters}
        >
          <FilterListIcon />
        </IconButton>
      </Tooltip>
    </Box>
  </Box>
);

const DistributionModal = ({
  open,
  onClose,
  title,
  form,
  setForm,
  onSubmit,
  employes,
  epis,
  isLoading,
}) => (
  <Modal open={open} onClose={onClose}>
    <Paper
      sx={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 400,
        p: 4,
        borderRadius: 2,
        outline: 'none',
      }}
    >
      <Typography variant='h6' gutterBottom>
        {title}
      </Typography>
      <Divider sx={{ mb: 2 }} />

      <FormControl fullWidth sx={{ mb: 2 }}>
        <Autocomplete
          options={employes}
          getOptionLabel={(o) => `${o.nom} ${o.prenom} - ${o.departementNom}`}
          value={employes.find((e) => e.id === form.employeId) || null}
          onChange={(e, v) => setForm({ ...form, employeId: v?.id || '' })}
          renderInput={(params) => (
            <TextField {...params} label='Employé' required />
          )}
          disabled={isLoading}
        />
      </FormControl>

      <FormControl fullWidth sx={{ mb: 2 }}>
        <Autocomplete
          multiple
          options={epis}
          getOptionLabel={(o) => `${o.nom} (Stock: ${o.quantite})`}
          value={epis.filter((e) => form.epiIds.includes(e.id))}
          onChange={(e, v) => setForm({ ...form, epiIds: v.map((x) => x.id) })}
          renderInput={(params) => (
            <TextField {...params} label='Équipements' required />
          )}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => (
              <Chip
                label={option.nom}
                size='small'
                {...getTagProps({ index })}
              />
            ))
          }
          disabled={isLoading}
        />
      </FormControl>

      <Button
        fullWidth
        variant='contained'
        onClick={onSubmit}
        disabled={!form.employeId || !form.epiIds.length || isLoading}
      >
        {isLoading ? <CircularProgress size={24} /> : 'Enregistrer'}
      </Button>
    </Paper>
  </Modal>
);

// Fonctions utilitaires
function descendingComparator(a, b, orderBy) {
  if (b[orderBy] < a[orderBy]) return -1;
  if (b[orderBy] > a[orderBy]) return 1;
  return 0;
}

function getComparator(order, orderBy) {
  return order === 'desc'
    ? (a, b) => descendingComparator(a, b, orderBy)
    : (a, b) => -descendingComparator(a, b, orderBy);
}

// Fonction pour grouper les données selon le mode d'affichage
function groupDataByMode(distributions, viewMode, epis) {
  const grouped = {};

  distributions.forEach((dist) => {
    let key;
    let groupName;

    switch (viewMode) {
      case 'date':
        const dateStr = new Date(dist.date_distribution).toLocaleDateString(
          'fr-FR',
        );
        key = dateStr;
        groupName = dateStr;
        break;
      case 'nom':
        key = `${dist.employe.nom} ${dist.employe.prenom}`;
        groupName = key;
        break;
      case 'departement':
        key = dist.employe.departementNom;
        groupName = key;
        break;
      case 'epi':
        // Pour les EPI, on crée un groupe pour chaque EPI de la distribution
        dist.epis.forEach((epiId) => {
          const epi = epis.find((e) => e.id === epiId);
          if (epi) {
            const epiKey = epi.nom;
            if (!grouped[epiKey]) {
              grouped[epiKey] = {
                groupName: epiKey,
                items: [],
              };
            }
            grouped[epiKey].items.push(dist);
          }
        });
        return; // Sortir de la fonction car on a déjà traité tous les EPI
      default:
        key = dist.id;
        groupName = key;
    }

    if (!grouped[key]) {
      grouped[key] = {
        groupName,
        items: [],
      };
    }
    grouped[key].items.push(dist);
  });

  return grouped;
}

// Composant principal
export default function DistributionTable() {
  // États
  const [distributions, setDistributions] = React.useState([]);
  const [employes, setEmployes] = React.useState([]);
  const [epis, setEpis] = React.useState([]);
  const [departements, setDepartements] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [form, setForm] = React.useState({ employeId: '', epiIds: [] });
  const [openCreate, setOpenCreate] = React.useState(false);
  const [order, setOrder] = React.useState('desc');
  const [orderBy, setOrderBy] = React.useState('date_distribution');
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [viewMode, setViewMode] = React.useState('date'); // Mode par défaut : date

  // États pour les filtres avancés
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [selectedDepartement, setSelectedDepartement] = React.useState(null);
  const [selectedEpiType, setSelectedEpiType] = React.useState(null);

  // État pour le menu d'export
  const [exportAnchorEl, setExportAnchorEl] = React.useState(null);

  // Chargement des données
  React.useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Session expirée. Veuillez vous reconnecter.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await Promise.all([
        fetchDistributions(token),
        fetchEmployes(token),
        fetchEPIs(token),
        fetchDepartements(token),
      ]);
    } catch (err) {
      setError('Erreur lors du chargement des données.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDistributions = async (token) => {
    try {
      const res = await fetch('http://localhost:5000/api/distributions', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error('Erreur réseau');

      const raw = await res.json();

      const grouped = [];
      raw.forEach((item) => {
        const distId = item.id;
        let existing = grouped.find((d) => d.id === distId);

        if (!existing) {
          existing = {
            id: distId,
            employe: { id: item.employe_id },
            epis: [...item.epiIds],
            date_distribution: item.date_distribution,
            date_prochaine_distribution: item.date_prochaine_distribution,
          };
          grouped.push(existing);
        } else {
          item.epiIds.forEach((epiId) => {
            if (!existing.epis.includes(epiId)) {
              existing.epis.push(epiId);
            }
          });
        }
      });

      const empRes = await fetch('http://localhost:5000/api/employes', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const employesData = await empRes.json();

      grouped.forEach((dist) => {
        const emp = employesData.find((e) => e.id === dist.employe.id);
        if (emp) {
          dist.employe = { ...emp };
        }
      });

      setDistributions(grouped);
    } catch (err) {
      console.error('Erreur fetch distributions:', err);
      throw err;
    }
  };

  const fetchEmployes = async (token) => {
    const res = await fetch('http://localhost:5000/api/employes', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setEmployes(data);
  };

  const fetchEPIs = async (token) => {
    const res = await fetch('http://localhost:5000/api/epi', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setEpis(data);
  };

  const fetchDepartements = async (token) => {
    const res = await fetch('http://localhost:5000/api/departements', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setDepartements(data);
  };

  // Fonctions d'export
  const handleExport = (event) => {
    setExportAnchorEl(event.currentTarget);
  };

  const prepareExportData = () => {
    return flattenedRows
      .filter((row) => !row.isGroupHeader)
      .map((row) => ({
        Nom: row.employe.nom,
        Prénom: row.employe.prenom,
        Département: row.employe.departementNom,
        Équipements: row.epis
          .map((id) => {
            const epi = epis.find((e) => e.id === id);
            return epi ? epi.nom : '';
          })
          .join(', '),
        'Date distribution': formatDate(row.date_distribution),
        'Prochaine distribution': formatDate(row.date_prochaine_distribution),
      }));
  };
  const getGroupLabel = (mode) => {
    switch (mode) {
      case 'date':
        return 'Date :';
      case 'nom':
        return 'Employé :';
      case 'departement':
        return 'Département :';
      case 'epi':
        return 'Équipement :';
      default:
        return 'Groupe :';
    }
  };
  
  

  const exportToPDF = () => {
    const doc = new jsPDF();
    let y = 20;

    doc.setFontSize(16);
    doc.text('Historique des distributions', 20, y);
    y += 10;
    doc.setFontSize(12);
    doc.text(`Mode d'affichage: ${viewMode}`, 20, y);
    y += 10;
    doc.text(`Date d'export: ${new Date().toLocaleDateString('fr-FR')}`, 20, y);
    y += 10;

    const tableColumns = [
      'Nom',
      'Prénom',
      'Département',
      'Équipements',
      'Date distribution',
      'Prochaine distribution',
    ];

    Object.entries(groupedData).forEach(([groupKey, group]) => {
      if (y > 260) {
        doc.addPage();
        y = 20;
      }

      // 🧾 Afficher le titre du groupe (avec icône selon le mode si tu veux)
      doc.setFontSize(13);
      doc.setTextColor(33, 37, 41);
      doc.text(`${getGroupLabel(viewMode)} ${group.groupName}`, 20, y);
      y += 8;

      const tableRows = group.items.map((row) => [
        row.employe.nom,
        row.employe.prenom,
        row.employe.departementNom,
        row.epis
          .map((id) => {
            const epi = epis.find((e) => e.id === id);
            return epi ? epi.nom : '';
          })
          .join(', '),
        formatDate(row.date_distribution),
        formatDate(row.date_prochaine_distribution),
      ]);

      autoTable(doc, {
        head: [tableColumns],
        body: tableRows,
        startY: y,
        margin: { left: 20, right: 20 },
        styles: { fontSize: 8 },
        headStyles: { fillColor: [66, 139, 202] },
        theme: 'striped',
        didDrawPage: (data) => {
          y = data.cursor.y + 10;
        },
      });
    });

    doc.save(
      `distributions_${viewMode}_${new Date().toISOString().split('T')[0]}.pdf`,
    );
  };
  

  const exportToCSV = () => {
    const data = prepareExportData();
    const csv = Papa.unparse(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `distributions_${viewMode}_${
          new Date().toISOString().split('T')[0]
        }.csv`,
      );
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    setExportAnchorEl(null);
  };

  // Gestionnaires d'événements
  const handleRequestSort = (_, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleCreate = () => {
    setForm({ employeId: '', epiIds: [] });
    setOpenCreate(true);
  };

  const handleCreateSubmit = async () => {
    if (!form.employeId || form.epiIds.length === 0) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Session expirée. Veuillez vous reconnecter.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('http://localhost:5000/api/distributions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          employeId: form.employeId,
          epiIds: form.epiIds,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Erreur lors de la création');
      }

      await fetchDistributions(token);
      setOpenCreate(false);
    } catch (err) {
      setError(`Erreur: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenFilters = () => {
    setFiltersOpen(true);
  };

  const handleCloseFilters = () => {
    setFiltersOpen(false);
  };

  const handleClearFilters = () => {
    setSelectedDepartement(null);
    setSelectedEpiType(null);
    setFiltersOpen(false);
  };

  // Filtrage et tri des données
  const filteredRows = React.useMemo(() => {
    let currentFilteredRows = distributions;

    // Filtre par recherche générale
    if (search) {
      currentFilteredRows = currentFilteredRows.filter(
        (dist) =>
          dist.employe.nom.toLowerCase().includes(search.toLowerCase()) ||
          dist.employe.prenom.toLowerCase().includes(search.toLowerCase()) ||
          dist.employe.departementNom
            .toLowerCase()
            .includes(search.toLowerCase()) ||
          epis
            .filter((epi) => dist.epis.includes(epi.id))
            .some((epi) =>
              epi.nom.toLowerCase().includes(search.toLowerCase()),
            ),
      );
    }

    // Filtre avancé par département
    if (selectedDepartement) {
      currentFilteredRows = currentFilteredRows.filter(
        (dist) => dist.employe.departementNom === selectedDepartement.nom,
      );
    }

    // Filtre avancé par type d'EPI
    if (selectedEpiType) {
      currentFilteredRows = currentFilteredRows.filter((dist) =>
        dist.epis.some((epiId) => {
          const epi = epis.find((e) => e.id === epiId);
          return epi && epi.nom === selectedEpiType.nom;
        }),
      );
    }

    return currentFilteredRows.sort(getComparator(order, orderBy));
  }, [
    distributions,
    order,
    orderBy,
    search,
    epis,
    selectedDepartement,
    selectedEpiType,
  ]);

  // Groupement des données selon le mode d'affichage
  const groupedData = React.useMemo(() => {
    return groupDataByMode(filteredRows, viewMode, epis);
  }, [filteredRows, viewMode, epis]);

  // Aplatissement des données groupées pour la pagination
  const flattenedRows = React.useMemo(() => {
    const flattened = [];
    Object.values(groupedData).forEach((group) => {
      // Ajouter un en-tête de groupe
      flattened.push({
        isGroupHeader: true,
        groupName: group.groupName,
        itemCount: group.items.length,
      });
      // Ajouter les éléments du groupe
      group.items.forEach((item) => {
        flattened.push({ ...item, isGroupHeader: false });
      });
    });
    return flattened;
  }, [groupedData]);

  const visibleRows = React.useMemo(
    () =>
      flattenedRows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [flattenedRows, page, rowsPerPage],
  );

  // Colonnes du tableau
  const headCells = [
    { id: 'nom', label: 'Nom / Prénom' },
    { id: 'departementNom', label: 'Département' },
    { id: 'epi', label: 'Équipements' },
    { id: 'date_distribution', label: 'Date distribution' },
    { id: 'date_prochaine_distribution', label: 'Prochaine distribution' },
  ];

  // Extraire les noms de départements uniques et les noms d'EPI pour les filtres
  const uniqueDepartementNames = Array.from(
    new Set(departements.map((d) => d.nom)),
  ).map((name) => ({ nom: name }));
  const uniqueEpiNames = Array.from(new Set(epis.map((e) => e.nom))).map(
    (name) => ({ nom: name }),
  );

  return (
    <Paper sx={{ p: 3, borderRadius: 2, maxWidth: '100%', overflow: 'hidden' }}>
      <TableToolbar
        search={search}
        setSearch={setSearch}
        handleCreate={handleCreate}
        handleOpenFilters={handleOpenFilters}
        viewMode={viewMode}
        setViewMode={setViewMode}
        handleExport={handleExport}
      />

      {error && (
        <Alert severity='error' sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {isLoading && !visibleRows.length ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <TableContainer sx={{ maxHeight: 440 }}>
            <Table stickyHeader size='small'>
              <TableHead>
                <TableRow>
                  <TableCell padding='checkbox'>
                    <Checkbox color='primary' />
                  </TableCell>
                  {headCells.map((cell) => (
                    <TableCell
                      key={cell.id}
                      sortDirection={orderBy === cell.id ? order : false}
                    >
                      <TableSortLabel
                        active={orderBy === cell.id}
                        direction={orderBy === cell.id ? order : 'asc'}
                        onClick={() => handleRequestSort(null, cell.id)}
                      >
                        {cell.label}
                        {orderBy === cell.id ? (
                          <Box component='span' sx={visuallyHidden}>
                            {order === 'desc'
                              ? 'trié décroissant'
                              : 'trié croissant'}
                          </Box>
                        ) : null}
                      </TableSortLabel>
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleRows.length > 0 ? (
                  visibleRows.map((row, index) => {
                    if (row.isGroupHeader) {
                      return (
                        <TableRow
                          key={`header-${index}`}
                          sx={{ backgroundColor: '#f5f5f5' }}
                        >
                          <TableCell
                            colSpan={6}
                            sx={{ fontWeight: 'bold', py: 1 }}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                              }}
                            >
                              {viewMode === 'date' && (
                                <CalendarTodayIcon color='primary' />
                              )}
                              {viewMode === 'nom' && (
                                <PersonIcon color='primary' />
                              )}
                              {viewMode === 'departement' && (
                                <BusinessIcon color='primary' />
                              )}
                              {viewMode === 'epi' && (
                                <SecurityIcon color='primary' />
                              )}
                              {row.groupName}
                              <Chip
                                size='small'
                                label={`${row.itemCount} distribution${
                                  row.itemCount > 1 ? 's' : ''
                                }`}
                                variant='outlined'
                              />
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    }

                    return (
                      <TableRow hover key={row.id}>
                        <TableCell padding='checkbox'>
                          <Checkbox />
                        </TableCell>
                        <TableCell>
                          <Box>
                            <Link
                              to={`/employes/${row.employe.id}`}
                              style={{
                                textDecoration: 'none',
                                fontWeight: 'bold',
                                color: 'primary.main',
                              }}
                            >
                              {row.employe.nom}
                            </Link>
                            <Typography variant='body2' color='text.secondary'>
                              {row.employe.prenom}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={row.employe.departementNom}
                            size='small'
                            variant='outlined'
                          />
                        </TableCell>
                        <TableCell>
                          <Box
                            sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}
                          >
                            {row.epis.map((id) => {
                              const epi = epis.find((e) => e.id === id);
                              return epi ? (
                                <Chip
                                  key={id}
                                  label={epi.nom}
                                  size='small'
                                  color='primary'
                                  variant='outlined'
                                />
                              ) : null;
                            })}
                          </Box>
                        </TableCell>
                        <TableCell>
                          {formatDate(row.date_distribution)}
                        </TableCell>
                        <TableCell>
                          {formatDate(row.date_prochaine_distribution)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align='center' sx={{ py: 3 }}>
                      {search || selectedDepartement || selectedEpiType
                        ? 'Aucun résultat trouvé avec les filtres appliqués.'
                        : 'Aucune distribution enregistrée.'}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            rowsPerPageOptions={[10, 25, 50]}
            component='div'
            count={flattenedRows.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            labelRowsPerPage='Lignes par page:'
            labelDisplayedRows={({ from, to, count }) =>
              `${from}-${to} sur ${count}`
            }
          />
        </>
      )}

      {/* Menu d'export */}
      <Menu
        anchorEl={exportAnchorEl}
        open={Boolean(exportAnchorEl)}
        onClose={() => setExportAnchorEl(null)}
      >
        <MenuItem onClick={exportToPDF}>Exporter en PDF</MenuItem>
        <MenuItem onClick={exportToCSV}>Exporter en CSV</MenuItem>
      </Menu>

      {/* Modales */}
      <DistributionModal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        title="Nouvelle distribution d'EPI"
        form={form}
        setForm={setForm}
        onSubmit={handleCreateSubmit}
        employes={employes}
        epis={epis}
        isLoading={isLoading}
      />

      {/* Drawer pour les filtres avancés */}
      <Drawer
        anchor='right'
        open={filtersOpen}
        onClose={handleCloseFilters}
        PaperProps={{
          sx: { width: 300, p: 3 },
        }}
      >
        <Typography variant='h6' gutterBottom>
          Filtres avancés
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <FormControl fullWidth sx={{ mb: 2 }}>
          <Autocomplete
            options={uniqueDepartementNames}
            getOptionLabel={(option) => option.nom}
            value={selectedDepartement}
            onChange={(event, newValue) => {
              setSelectedDepartement(newValue);
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label='Filtrer par Département'
                variant='outlined'
                size='small'
              />
            )}
            sx={{ mb: 2 }}
          />
        </FormControl>
        <FormControl fullWidth sx={{ mb: 2 }}>
          <Autocomplete
            options={uniqueEpiNames}
            getOptionLabel={(option) => option.nom}
            value={selectedEpiType}
            onChange={(event, newValue) => {
              setSelectedEpiType(newValue);
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Filtrer par Type d'EPI"
                variant='outlined'
                size='small'
              />
            )}
            sx={{ mb: 2 }}
          />
        </FormControl>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
          <Button variant='outlined' onClick={handleClearFilters}>
            Effacer les filtres
          </Button>
          <Button variant='contained' onClick={handleCloseFilters}>
            Appliquer
          </Button>
        </Box>{' '}
      </Drawer>
    </Paper>
  );
}
