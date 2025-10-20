import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import {
  Paper,
  Typography,
  Modal,
  Box,
  IconButton,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Button,
  CircularProgress,
  Snackbar,
  Alert,
  Divider,
  Stack,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
} from '@mui/material';
import {
  Visibility as VisibilityIcon,
  Clear as ClearIcon,
  Close as CloseIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';

// ========================================
// CONSTANTS
// ========================================

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const TABLE_HEAD_CELLS = [
  { id: 'id', numeric: false, disablePadding: false, label: 'ID' },
  { id: 'table_name', numeric: false, disablePadding: false, label: 'Table' },
  { id: 'action_type', numeric: false, disablePadding: false, label: 'Action' },
  {
    id: 'record_id',
    numeric: false,
    disablePadding: false,
    label: 'Record ID',
  },
  {
    id: 'userName',
    numeric: false,
    disablePadding: false,
    label: 'Utilisateur',
  },
  { id: 'timestamp', numeric: false, disablePadding: false, label: 'Date' },
  {
    id: 'details',
    numeric: false,
    disablePadding: false,
    label: 'Détails',
    sortable: false,
  },
];

const DEFAULT_ROWS_PER_PAGE = 25;
const ROWS_PER_PAGE_OPTIONS = [25, 50, 100, 200, 500];

// ========================================
// UTILITY FUNCTIONS
// ========================================

const formatDate = (value) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  return isNaN(date.getTime()) ? 'Date invalide' : DATE_FORMATTER.format(date);
};

const formatDateInCell = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return isNaN(date.getTime()) ? 'Date invalide' : DATE_FORMATTER.format(date);
};

const parseLogDetails = (details) => {
  if (!details) return {};
  try {
    return typeof details === 'string' ? JSON.parse(details) : details;
  } catch {
    return {};
  }
};

// ========================================
// SORTING UTILITIES
// ========================================

const descendingComparator = (a, b, orderBy) => {
  if (b[orderBy] < a[orderBy]) return -1;
  if (b[orderBy] > a[orderBy]) return 1;
  return 0;
};

const getComparator = (order, orderBy) => {
  return order === 'desc'
    ? (a, b) => descendingComparator(a, b, orderBy)
    : (a, b) => -descendingComparator(a, b, orderBy);
};

const stableSort = (array, comparator) => {
  const stabilizedThis = array.map((el, index) => [el, index]);
  stabilizedThis.sort((a, b) => {
    const order = comparator(a[0], b[0]);
    if (order !== 0) return order;
    return a[1] - b[1];
  });
  return stabilizedThis.map((el) => el[0]);
};

// ========================================
// API FUNCTIONS
// ========================================

const fetchAuditLogs = async () => {
  const token = localStorage.getItem('token');
  const response = await axios.get(`${API_URL}/api/audit-logs`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return response.data.map((log, i) => ({
    ...log,
    id: log.id || `${log.timestamp}-${i}-${Math.random()}`,
  }));
};

const fetchEmployeeName = async (employeId) => {
  const token = localStorage.getItem('token');
  const response = await axios.get(`${API_URL}/api/employes/${employeId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data.nom;
};

const fetchEpiNames = async (epiIds) => {
  const token = localStorage.getItem('token');
  const response = await axios.get(`${API_URL}/api/epi`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const matchedEpis = response.data.filter((epi) => epiIds.includes(epi.id));
  return matchedEpis.map((epi) => epi.nom);
};

// ========================================
// EXPORT FUNCTIONS
// ========================================

// ========================================
// EXPORT FUNCTIONS (REVISED)
// ========================================

/**
 * Traite un log pour extraire et aplatir ses détails dans un objet structuré.
 * Gère les différentes structures de données en fonction de la table source du log.
 * @param {object} log - L'entrée de log d'audit.
 * @returns {Promise<object>} Un objet contenant les détails aplatis pour le CSV.
 */
const flattenLogDetails = async (log) => {
  const details = parseLogDetails(log.details);
  // Initialise toutes les colonnes de détails possibles pour garantir une structure cohérente.
  const flatData = {
    nomEmploye: '',
    matricule: '',
    poste: '',
    nomDepartement: '',
    nomEpi: '',
    categorieEpi: '',
    dureeVieEpi: '',
    nomsEpiDistribues: '',
    quantiteDistribuee: '',
    ancienneValeur: '',
    nouvelleValeur: '',
  };

  if (!details) return flatData;

  // Gère le format standard pour les actions de mise à jour (UPDATE)
  if (details.old_data || details.new_data) {
    flatData.ancienneValeur = details.old_data ? JSON.stringify(details.old_data) : '';
    flatData.nouvelleValeur = details.new_data ? JSON.stringify(details.new_data) : '';
  }

  // Extrait les informations spécifiques en fonction du nom de la table
  try {
    switch (log.table_name) {
      case 'distributions':
        if (details.employeId) {
          flatData.nomEmploye = await fetchEmployeeName(details.employeId);
        }
        if (details.epiIds?.length > 0) {
          const epiNamesList = await fetchEpiNames(details.epiIds);
          flatData.nomsEpiDistribues = epiNamesList.join('; '); // Semicolon is a safer separator in CSV
        }
        flatData.quantiteDistribuee = details.quantite || '';
        break;

      case 'employes':
        flatData.nomEmploye = details.nom || '';
        flatData.matricule = details.matricule || '';
        flatData.poste = details.poste || '';
        if (details.departement) flatData.nomDepartement = details.departement;
        break;

      case 'epi':
        flatData.nomEpi = details.nom || '';
        flatData.categorieEpi = details.categorie || '';
        flatData.dureeVieEpi = details.duree_vie_jour || '';
        break;
        
      case 'departements':
        flatData.nomDepartement = details.nom || '';
        break;
        
      default:
        // Pour toute autre table, on peut tenter d'extraire des champs communs comme 'nom'
        if(details.nom) flatData.nomEpi = details.nom;
        break;
    }
  } catch (err) {
    console.error(`Erreur lors du traitement des détails pour le log ID ${log.id}:`, err);
  }

  return flatData;
};


/**
 * Génère le contenu CSV complet à partir d'une liste de logs d'audit.
 * @param {Array<object>} logs - La liste des entrées de log à exporter.
 * @returns {Promise<string>} Le contenu du fichier CSV sous forme de chaîne de caractères.
 */
const generateCSVContent = async (logs) => {
  // 1. Trier par date pour garder un ordre logique
  logs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  // 2. Définir les en-têtes nettoyés
  const headers = [
    'ID Log',
    'Table',
    'Action',
    'Date',
    'Utilisateur',
    'Cible (Employé/Département)',
    'Élément modifié (EPI/Formation...)',
    'Détail',
    'Ancien (JSON)',
    'Nouveau (JSON)',
  ];

  // 3. Mapper chaque log proprement
  const rows = await Promise.all(
    logs.map(async (log) => {
      const details = await flattenLogDetails(log);

      // Préparer les champs intelligemment en fonction du module
      let cible = '-';
      let element = '-';
      let detail = '-';

      switch (log.table_name) {
        case 'distributions':
          cible = details.nomEmploye || '-';
          element = details.nomEpi || '-';
          detail = details.nomsEpiDistribues || '-';
          break;
        case 'epis':
          element = details.nomEpi || '-';
          detail = details.categorieEpi || '-';
          break;
        case 'formation':
          element = details.nomFormation || details.nom || '-';
          detail = details.sujet || '-';
          break;
        case 'seance':
          element = details.date_seance || '-';
          detail = details.commentaires || '-';
          break;
        case 'departements':
          element = details.nomDepartement || details.nom || '-';
          break;
        case 'personnel_hse':
          cible = details.nomPersonnel || '-';
          break;
        case 'employes':
          cible = details.nomEmploye || '-';
          break;
      }

      return [
        log.id,
        log.table_name,
        log.action_type,
        `'${formatDateInCell(log.timestamp)}`,
        log.userName,
        cible,
        element,
        detail,
        details.ancienneValeur || '',
        details.nouvelleValeur || '',
      ];
    }),
  );

  // 4. Générer le CSV
  return [headers, ...rows]
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(','),
    )
    .join('\r\n');
};

const downloadCSV = (csvContent) => {
  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute(
    'download',
    `audit_logs_${new Date().toISOString().split('T')[0]}.csv`,
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// ========================================
// CUSTOM HOOKS
// ========================================

const useAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadLogs = async () => {
      try {
        const logsData = await fetchAuditLogs();
        setLogs(logsData);
      } catch (err) {
        setError(
          'Impossible de charger les logs. Veuillez réessayer plus tard.',
        );
        console.error('Erreur lors du chargement des logs:', err);
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, []);

  return { logs, loading, error, setError };
};

const useLogDetails = (log) => {
  const [epiNames, setEpiNames] = useState([]);
  const [employeName, setEmployeName] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchExtraDetails = async () => {
      if (!log || log.table_name !== 'distributions' || !log.details) {
        setEpiNames([]);
        setEmployeName(null);
        return;
      }

      setLoading(true);
      const parsed = parseLogDetails(log.details);

      try {
        // Fetch EPI names
        if (parsed.epiIds?.length) {
          const names = await fetchEpiNames(parsed.epiIds);
          setEpiNames(names);
        }

        // Fetch employee name
        if (parsed.employeId) {
          const name = await fetchEmployeeName(parsed.employeId);
          setEmployeName(name);
        }
      } catch (err) {
        console.error('Erreur lors du chargement des détails:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchExtraDetails();
  }, [log]);

  return { epiNames, employeName, loading };
};

// ========================================
// COMPONENTS
// ========================================

const FilterControls = ({ tableNames, filters, onChange, onClear }) => (
  <Grid container spacing={2} alignItems='center' sx={{ mb: 3 }}>
    <Grid item xs={12} sm={4}>
      <FormControl fullWidth size='large'>
        <InputLabel id='table-filter-label'>Table</InputLabel>
        <Select
          labelId='table-filter-label'
          value={filters.table}
          label='Table'
          onChange={(e) => onChange({ ...filters, table: e.target.value })}
          aria-label='Filtrer par table'
        >
          <MenuItem value=''>Toutes</MenuItem>
          {tableNames.map((name) => (
            <MenuItem key={name} value={name}>
              {name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Grid>

    <Grid item xs={12} sm={5}>
      <TextField
        fullWidth
        size='small'
        label='Rechercher un log'
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
        aria-label='Rechercher dans les logs'
        placeholder='ID, action, utilisateur, etc.'
      />
    </Grid>

    <Grid item xs={12} sm={3}>
      <Button
        variant='outlined'
        startIcon={<ClearIcon />}
        fullWidth
        size='small'
        onClick={onClear}
        aria-label='Effacer les filtres de recherche'
      >
        Effacer filtres
      </Button>
    </Grid>
  </Grid>
);

const LogDetailsRenderer = ({ details, epiNames, employeName }) => {
  if (!details) {
    return <Typography variant='body2'>N/A</Typography>;
  }

  const parsedDetails = parseLogDetails(details);

  if (typeof parsedDetails === 'object' && parsedDetails !== null) {
    return (
      <Box>
        {Object.entries(parsedDetails).map(([key, value]) => (
          <Typography
            key={key}
            variant='body2'
            sx={{ wordBreak: 'break-word' }}
          >
            <strong>{key}:</strong> {JSON.stringify(value, null, 2)}
          </Typography>
        ))}

        {epiNames.length > 0 && (
          <Typography variant='body2' sx={{ mt: 1 }}>
            <strong>Noms des EPI:</strong> {epiNames.join(', ')}
          </Typography>
        )}

        {employeName && (
          <Typography variant='body2' sx={{ mt: 1 }}>
            <strong>Bénéficiaire:</strong> {employeName}
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <Typography variant='body2' sx={{ wordBreak: 'break-word' }}>
      {String(details)}
    </Typography>
  );
};

const DetailsModal = ({ open, log, onClose }) => {
  const { epiNames, employeName } = useLogDetails(log);

  return (
    <Modal
      open={open}
      onClose={onClose}
      aria-labelledby='details-modal'
      closeAfterTransition
    >
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%,-50%)',
          bgcolor: 'background.paper',
          p: 3,
          width: '90%',
          maxWidth: 600,
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: 1,
          outline: 'none',
          boxShadow: 24,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 2,
          }}
        >
          <Typography id='details-modal' variant='h6'>
            Détails du Log
          </Typography>
          <IconButton onClick={onClose} aria-label='Fermer les détails'>
            <CloseIcon />
          </IconButton>
        </Box>

        {log && (
          <Stack spacing={1} divider={<Divider />}>
            <Typography>
              <strong>ID:</strong> {log.id}
            </Typography>
            <Typography>
              <strong>Action:</strong> {log.action_type}
            </Typography>
            <Typography>
              <strong>Table:</strong> {log.table_name}
            </Typography>
            <Typography>
              <strong>Record ID:</strong> {log.record_id}
            </Typography>
            <Typography>
              <strong>Utilisateur:</strong> {log.userName}
            </Typography>
            <Typography>
              <strong>Date:</strong> {formatDate(log.timestamp)}
            </Typography>
            <Typography variant='body2'>
              <strong>Détails:</strong>
            </Typography>
            <LogDetailsRenderer
              details={log.details}
              epiNames={epiNames}
              employeName={employeName}
            />
          </Stack>
        )}

        <Box sx={{ textAlign: 'right', mt: 3 }}>
          <Button onClick={onClose} variant='contained'>
            Fermer
          </Button>
        </Box>
      </Box>
    </Modal>
  );
};

const ExportButton = ({ filteredLogs, disabled }) => {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (filteredLogs.length === 0) return;

    setExporting(true);
    try {
      const csvContent = await generateCSVContent(filteredLogs);
      downloadCSV(csvContent);
    } catch (err) {
      console.error("Erreur lors de l'export:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      variant='outlined'
      startIcon={exporting ? <CircularProgress size={16} /> : <DownloadIcon />}
      onClick={handleExport}
      disabled={disabled || exporting}
    >
      {exporting ? 'Export en cours...' : 'Exporter en CSV'}
    </Button>
  );
};

const AuditTable = ({
  logs,
  order,
  orderBy,
  onRequestSort,
  onLogClick,
  page,
  rowsPerPage,
}) => {
  const emptyRows =
    page > 0 ? Math.max(0, (1 + page) * rowsPerPage - logs.length) : 0;
  const visibleRows = useMemo(
    () => logs.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [logs, page, rowsPerPage],
  );

  return (
    <TableContainer sx={{ maxHeight: 600, overflowY: 'auto' }}>
      <Table stickyHeader aria-label="table des logs d'audit">
        <TableHead>
          <TableRow>
            {TABLE_HEAD_CELLS.map((headCell) => (
              <TableCell
                key={headCell.id}
                align={headCell.numeric ? 'right' : 'left'}
                padding={headCell.disablePadding ? 'none' : 'normal'}
                sortDirection={orderBy === headCell.id ? order : false}
              >
                {headCell.sortable !== false ? (
                  <TableSortLabel
                    active={orderBy === headCell.id}
                    direction={orderBy === headCell.id ? order : 'asc'}
                    onClick={(event) => onRequestSort(event, headCell.id)}
                  >
                    {headCell.label}
                    {orderBy === headCell.id && (
                      <Box component='span' sx={{ visuallyHidden: true }}>
                        {order === 'desc'
                          ? 'trié par ordre décroissant'
                          : 'trié par ordre croissant'}
                      </Box>
                    )}
                  </TableSortLabel>
                ) : (
                  headCell.label
                )}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
          {visibleRows.length > 0 ? (
            visibleRows.map((row) => (
              <TableRow
                hover
                key={row.id}
                sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
              >
                <TableCell component='th' scope='row'>
                  {row.id}
                </TableCell>
                <TableCell>{row.table_name}</TableCell>
                <TableCell>{row.action_type}</TableCell>
                <TableCell>{row.record_id}</TableCell>
                <TableCell>{row.userName}</TableCell>
                <TableCell>{formatDateInCell(row.timestamp)}</TableCell>
                <TableCell>
                  <Tooltip title='Voir les détails'>
                    <IconButton
                      size='small'
                      aria-label='Voir les détails du log'
                      onClick={() => onLogClick(row)}
                    >
                      <VisibilityIcon fontSize='small' />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={TABLE_HEAD_CELLS.length}
                sx={{ textAlign: 'center', py: 5 }}
              >
                <Typography variant='body1' color='text.secondary'>
                  Aucun log trouvé. Ajustez vos filtres ou effectuez une
                  nouvelle recherche.
                </Typography>
              </TableCell>
            </TableRow>
          )}

          {emptyRows > 0 && (
            <TableRow style={{ height: 53 * emptyRows }}>
              <TableCell colSpan={TABLE_HEAD_CELLS.length} />
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

// ========================================
// MAIN COMPONENT
// ========================================

export default function AuditLogTable() {
  const { logs, loading, error, setError } = useAuditLogs();
  const [filters, setFilters] = useState({ table: '', search: '' });
  const [openLog, setOpenLog] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(DEFAULT_ROWS_PER_PAGE);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('timestamp');

  // Memoized values
  const tableNames = useMemo(
    () => [...new Set(logs.map((l) => l.table_name).filter(Boolean))],
    [logs],
  );

  const filteredLogs = useMemo(() => {
    const filtered = logs.filter((log) => {
      const matchesTable = !filters.table || log.table_name === filters.table;
      const matchesSearch =
        !filters.search ||
        [
          log.action_type,
          log.record_id,
          log.userName,
          log.table_name,
          log.details,
          formatDateInCell(log.timestamp),
        ].some((field) =>
          String(field || '')
            .toLowerCase()
            .includes(filters.search.toLowerCase()),
        );

      return matchesTable && matchesSearch;
    });

    return stableSort(filtered, getComparator(order, orderBy));
  }, [logs, filters, order, orderBy]);

  // Event handlers
  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleClearFilters = () => {
    setFilters({ table: '', search: '' });
    setPage(0);
  };

  // Render loading state
  if (loading) {
    return (
      <Paper sx={{ p: 3, m: 2 }} elevation={2}>
        <Typography variant='h5' component='h1' gutterBottom sx={{ mb: 3 }}>
          Journal des Actions d'Audit
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
          <CircularProgress aria-label='Chargement des logs' />
        </Box>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 3, m: 2 }} elevation={2}>
      <Typography variant='h5' component='h1' gutterBottom sx={{ mb: 3 }}>
        Journal des Actions d'Audit
      </Typography>

      <FilterControls
        tableNames={tableNames}
        filters={filters}
        onChange={setFilters}
        onClear={handleClearFilters}
      />

      <Box sx={{ width: '100%' }}>
        <Box sx={{ textAlign: 'right', mb: 2 }}>
          <ExportButton
            filteredLogs={filteredLogs}
            disabled={filteredLogs.length === 0}
          />
        </Box>

        <AuditTable
          logs={filteredLogs}
          order={order}
          orderBy={orderBy}
          onRequestSort={handleRequestSort}
          onLogClick={setOpenLog}
          page={page}
          rowsPerPage={rowsPerPage}
        />

        <TablePagination
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          component='div'
          count={filteredLogs.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage='Lignes par page :'
          labelDisplayedRows={({ from, to, count }) =>
            `${from}-${to} sur ${count !== -1 ? count : `plus de ${to}`}`
          }
        />
      </Box>

      <DetailsModal
        open={!!openLog}
        log={openLog}
        onClose={() => setOpenLog(null)}
      />

      <Snackbar
        open={!!error}
        autoHideDuration={6000}
        onClose={() => setError('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity='error' onClose={() => setError('')}>
          {error}
        </Alert>
      </Snackbar>
    </Paper>
  );
}
