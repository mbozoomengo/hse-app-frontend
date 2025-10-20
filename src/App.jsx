import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import React, { useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import {
  styled,
  ThemeProvider,
  createTheme,
  alpha,
} from '@mui/material/styles';
import Box from '@mui/material/Box';
import CssBaseline from '@mui/material/CssBaseline';

// Auth
import Register from './pages/Register';
import Login from './pages/Login';
import ResetPassword from './pages/Reset-password.jsx';
import ChangePassword from './pages/ChangePassword.jsx';
import PrivateRoute from './components/PrivateRoute';

//Authorisation
import { ROLES } from './configs/roles';

// Layout
import Sidebar from './components/Sidebar'; // Contient AppBar + Drawer

// Pages (Assurez-vous que les chemins d'importation sont corrects)
import Dashboard from './pages/Dashboard';
import EpiList from './pages/Epi/EpiList';
import Departement from './pages/Departement/DepartementList';
import DepartementEmployees from './pages/Departement/DepartementEmployees';
import DepartementFormations from './pages/Departement/DepartementFormations';
import Formations from './pages/Formations/FormationsList';
import FormationsStat from './pages/Formations/FormationStat';
import RapportFormation from './components/Formation/RapportFormation'
import FormationCreate from './pages/Formations/FormationCreate';
import ClassementParticipations from './pages/Formations/ClassementParticipations.jsx';
import FormationsDetail from './pages/Formations/FormationDetail';
import Employe from './pages/Employe/EmployeList';
import PersonnelHse from './pages/PersonnelHse/PersonnelHseList';
import Distribution from './pages/Distribution/DistributionList';
import AuditLogsPage from './pages/AuditLogsPage';
import Validation from './pages/Validate';
import AddUser from './pages/users/Add_User';
import UsersList from './pages/users/UsersList';
import UserDetailsPage from './pages/users/UserDetailsPage';
import Profile from './pages/Profile';
import EpiDetail from './pages/Epi/EpiDetails';
import EmployeeDetail from './pages/Employe/EmployeeDetail';
import DistributionDetail from './pages/Distribution/DistributionDetail';
import DistributionCreate from './pages/Distribution/DistributionCreate';
import DistributionStat from './pages/Distribution/DistributionStat.jsx';
import { AppAlertProvider } from './context/AppAlertContext';

// --- Thème Style Google pour Application HSE/EPI ---
const hseGoogleTheme = createTheme({
  palette: {
    // -----------------------------
    // Couleurs “HSE” principales
    // -----------------------------
    primary: {
      main: '#0b5e52', // Vert “Sécurité” (conditions sûres, OK)
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#FFC107', // Orange “Avertissement” (attention requise)
      contrastText: '#202124',
    },

    // -----------------------------
    // Couleurs utilitaires HSE
    // -----------------------------
    success: {
      main: '#0b5e52', // Même vert “sécurité” pour les confirmations OK
    },
    warning: {
      main: '#FFC107', // Jaune/Orange pour avertissements
    },
    error: {
      main: '#D32F2F', // Rouge “danger” pour alertes critiques
    },
    info: {
      main: '#0288D1', // Bleu “info” pour informations générales
    },

    // -----------------------------
    // Fonds et textes
    // -----------------------------
    background: {
      default: '#F5F5F5', // Gris très clair pour l’arrière-plan global
      paper: '#FFFFFF', // Blanc pour les cartes / surfaces
    },
    text: {
      primary: '#212121', // Texte principal (très foncé)
      secondary: '#616161', // Texte secondaire (gris moyen)
    },
    divider: '#E0E0E0', // Gris pour les diviseurs
    action: {
      hover: alpha('#000000', 0.04),
      selected: '#E3F2FD', // Bleu très pâle pour la sélection
    },
  },

  // -----------------------------
  // Typographie
  // -----------------------------
  typography: {
    fontFamily: '"Roboto","Arial",sans-serif',
    fontSize: 14,
    h4: { fontWeight: 400, fontSize: '2rem', color: '#212121' },
    h5: { fontWeight: 500, fontSize: '1.5rem', color: '#212121' },
    h6: { fontWeight: 500, fontSize: '1.25rem', color: '#212121' },
    subtitle1: { fontSize: '1rem', fontWeight: 500, color: '#212121' },
    subtitle2: { fontSize: '0.875rem', color: '#616161' },
    body1: { fontSize: '0.875rem' }, // 14px
    body2: { fontSize: '0.8125rem', color: '#616161' }, // 13px
    button: { textTransform: 'none', fontWeight: 500 },
    caption: { fontSize: '0.75rem', color: '#616161' },
  },

  // -----------------------------
  // Forme / bordures
  // -----------------------------
  shape: {
    borderRadius: 8, // Coins arrondis standards
  },

  // -----------------------------
  // Composants MUI : styleOverrides
  // -----------------------------
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          zoom: '0.8', // Zoom léger pour agrandir visuellement
        },
      },
    },

    // ------------ MUI Button ------------
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          fontWeight: 500,
          padding: '6px 16px',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 1px 2px rgba(0,0,0,0.2), 0 1px 3px rgba(0,0,0,0.15)',
          },
        },
        containedPrimary: {
          '&:hover': {
            backgroundColor: '#218838', // Vert plus foncé pour hover
          },
        },
        outlinedPrimary: {
          borderColor: '#0b5e52',
          color: '#0b5e52',
          '&:hover': {
            backgroundColor: alpha('#0b5e52', 0.1),
            borderColor: '#0b5e52',
            boxShadow: 'none',
          },
        },
        textPrimary: {
          color: '#0b5e52',
          '&:hover': {
            backgroundColor: alpha('#0b5e52', 0.1),
            boxShadow: 'none',
          },
        },
      },
    },

    // ------------ MUI IconButton ------------
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: '#616161',
          padding: 8,
          '&:hover': {
            backgroundColor: alpha('#000000', 0.1),
          },
        },
        sizeSmall: {
          padding: 4,
        },
      },
    },

    // ------------ MUI Paper / Card ------------
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
        outlined: {
          border: '1px solid #E0E0E0',
        },
        elevation1: {
          boxShadow: '0 1px 2px rgba(0,0,0,0.2), 0 1px 3px rgba(0,0,0,0.15)',
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          padding: '16px 16px 8px 16px',
        },
        title: {
          fontSize: '1.1rem',
          fontWeight: 500,
        },
        subheader: {
          fontSize: '0.8rem',
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: '28px 26px 26px 26px',
          '&:last-child': {
            paddingBottom: '16px',
          },
        },
      },
    },

    // ------------ MUI Alert ------------
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 4,
          fontSize: '0.875rem',
        },
        standardSuccess: {
          backgroundColor: alpha('#0b5e52', 0.1),
          color: '#155724',
          '& .MuiAlert-icon': { color: '#0b5e52' },
        },
        standardWarning: {
          backgroundColor: alpha('#FFC107', 0.1),
          color: '#856404',
          '& .MuiAlert-icon': { color: '#FFC107' },
        },
        standardError: {
          backgroundColor: alpha('#D32F2F', 0.1),
          color: '#721C24',
          '& .MuiAlert-icon': { color: '#D32F2F' },
        },
        standardInfo: {
          backgroundColor: alpha('#0288D1', 0.1),
          color: '#0D47A1',
          '& .MuiAlert-icon': { color: '#0288D1' },
        },
      },
    },

    // ------------ MUI Table ------------
    MuiTableCell: {
      styleOverrides: {
        root: {
          padding: '12px 16px',
          fontSize: '0.8125rem',
          borderBottom: `1px solid #E0E0E0`,
          color: '#212121',
        },
        head: {
          fontWeight: 500,
          color: '#616161',
          backgroundColor: '#F5F5F5',
          borderBottomWidth: 1,
          padding: '8px 16px',
        },
        body: {
          color: '#424242',
        },
        sizeSmall: {
          padding: '6px 10px',
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          border: `1px solid #E0E0E0`,
          boxShadow: 'none',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:last-child td, &:last-child th': { borderBottom: 0 },
          '&:hover': { backgroundColor: '#F5F5F5' },
        },
        head: {
          '&:hover': { backgroundColor: 'inherit' },
        },
      },
    },

    // ------------ MUI TextField / Input ------------
    MuiTextField: {
      defaultProps: { variant: 'outlined', size: 'small' },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 4,
            backgroundColor: '#FFFFFF',
            fontSize: '0.875rem',
            '& fieldset': { borderColor: '#E0E0E0' },
            '&:hover fieldset': { borderColor: '#BDBDBD' },
            '&.Mui-focused fieldset': {
              borderColor: '#0288D1',
              borderWidth: 2,
            },
          },
          '& .MuiInputLabel-root': {
            fontSize: '0.875rem',
            color: '#616161',
            '&.Mui-focused': { color: '#0288D1' },
          },
          '& .MuiInputBase-input': { padding: '8.5px 14px' },
        },
      },
    },

    // ------------ MUI Tooltip ------------
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: alpha('#000000', 0.85),
          fontSize: '0.75rem',
        },
      },
    },

    // ------------ MUI Tabs ------------
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 500,
          minWidth: 'auto',
          padding: '12px 16px',
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: {
          height: 3,
          borderTopLeftRadius: 3,
          borderTopRightRadius: 3,
          backgroundColor: '#0288D1', // Souligner en bleu “info”
        },
      },
    },
  },
});
const drawerWidthStandard = 240;
const drawerWidthCollapsed = 72;

const MainContent = styled(Box, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
  flexGrow: 1,
  padding: theme.spacing(3), // 24px tout autour
  backgroundColor: theme.palette.background.default,
  marginLeft: open ? `${drawerWidthStandard}px` : `${drawerWidthCollapsed}px`,
  marginTop: `${theme.mixins.toolbar.minHeight}px`, // 64px pour l’AppBar
  minHeight: `calc(100vh - ${theme.mixins.toolbar.minHeight}px)`,
  width: `calc(100% - ${open ? drawerWidthStandard : drawerWidthCollapsed}px)`,
  maxWidth: '1200px',
  margin: 'auto',
  transition: theme.transitions.create(['margin-left', 'width'], {
    easing: theme.transitions.easing.sharp,
    duration: open
      ? theme.transitions.duration.enteringScreen
      : theme.transitions.duration.leavingScreen,
  }),
  [theme.breakpoints.down('sm')]: {
    marginLeft: 0,
    width: '100%',
  },
}));

// Layout Wrapper Component
const Layout = ({ children }) => {
  const location = useLocation();
  const isAuthPage = ['/login', '/register', '/reset-password', '/change-password'].includes(
    location.pathname,
  );
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(true);

  if (isAuthPage) {
    return children;
  } // Pas de layout sur les pages d'auth

  const handleDrawerToggle = () => setIsDrawerOpen(!isDrawerOpen);

  return (
    <Box sx={{ display: 'flex', height: '100vh' }}>
      <Sidebar
        open={isDrawerOpen}
        handleDrawerToggle={handleDrawerToggle}
        drawerWidthStandard={drawerWidthStandard}
        drawerWidthCollapsed={drawerWidthCollapsed}
      />
      <MainContent component='main' open={isDrawerOpen}>
        {children}
      </MainContent>
    </Box>
  );
};

function TokenExpiryHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return; // pas connecté

    try {
      const { exp } = jwtDecode(token); // exp en secondes depuis epoch
      const now = Date.now() / 1000; // en secondes

      if (exp <= now) {
        // déjà expiré
        const handleLogout = async () => {
          try {
            const token = localStorage.getItem('token');
            await axios.post(
              `${API_URL}/api/logout`,
              {},
              {
                headers: { Authorization: `Bearer ${token}` },
              },
            );
          } catch (err) {
            console.error('Erreur logout :', err);
          } finally {
            localStorage.clear();
            navigate('/login');
          }
        };
        
      } else {
        // planifier la déconnexion
        const msUntilExpiry = (exp - now) * 1000;
        setTimeout(() => {
          const handleLogout = async () => {
            try {
              const token = localStorage.getItem('token');
              await axios.post(
                `${API_URL}/api/logout`,
                {},
                {
                  headers: { Authorization: `Bearer ${token}` },
                },
              );
            } catch (err) {
              console.error('Erreur logout :', err);
            } finally {
              localStorage.clear();
              navigate('/login');
            }
          };
          
        }, msUntilExpiry);
      }
    } catch {
      // token malformé : nettoyer et rediriger
      const handleLogout = async () => {
        try {
          const token = localStorage.getItem('token');
          await axios.post(
            `${API_URL}/api/logout`,
            {},
            {
              headers: { Authorization: `Bearer ${token}` },
            },
          );
        } catch (err) {
          console.error('Erreur logout :', err);
        } finally {
          localStorage.clear();
          navigate('/login');
        }
      };
      
    }
  }, [navigate]);

  return null;
}

// --- App Component ---
const App = () => {
  return (
    <ThemeProvider theme={hseGoogleTheme}>
      <CssBaseline />
      <AppAlertProvider>
        <BrowserRouter>
          <TokenExpiryHandler />
          <Routes>
            {/* Pages sans Layout */}
            <Route path='/login' element={<Login />} />
            <Route path='/validate' element={<Validation />} />
            <Route
              path='/register'
              element={
                localStorage.getItem('isCodeValid') === 'true' ? (
                  <Register />
                ) : (
                  <Navigate to='/validate' />
                )
              }
            />
            <Route path='/reset-password' element={<ResetPassword />} />

            <Route path='/change-password' element={<ChangePassword />} />

            {/* Redirige systématiquement vers /login */}
            <Route path='/' element={<Navigate to='/login' replace />} />

            {/* Dashboard accessible par tous les utilisateurs */}
            <Route
              path='/dashboard'
              element={
                <PrivateRoute>
                  <Layout>
                    <Dashboard />
                  </Layout>
                </PrivateRoute>
              }
            />

            {/* Pages accessibles par tous les utilisateurs */}
            <Route
              path='/epi-list'
              element={
                <PrivateRoute>
                  <Layout>
                    <EpiList />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/epi-detail/:id'
              element={
                <PrivateRoute>
                  <Layout>
                    <EpiDetail />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/employes/:id'
              element={
                <PrivateRoute>
                  <Layout>
                    <EmployeeDetail />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/distributions/new'
              element={
                <PrivateRoute>
                  <Layout>
                    <DistributionCreate />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/distributions/:id'
              element={
                <PrivateRoute>
                  <Layout>
                    <DistributionDetail />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/distribution-stat'
              element={
                <PrivateRoute>
                  <Layout>
                    <DistributionStat />
                  </Layout>
                </PrivateRoute>
              }
            />

            <Route
              path='/departement-list'
              element={
                <PrivateRoute>
                  <Layout>
                    <Departement />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/departement-list/:id/employes'
              element={
                <PrivateRoute>
                  <Layout>
                    <DepartementEmployees />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/departements/:id/formations'
              element={
                <PrivateRoute>
                  <Layout>
                    <DepartementFormations />
                  </Layout>
                </PrivateRoute>
              }
            />

            <Route
              path='/employe-list'
              element={
                <PrivateRoute>
                  <Layout>
                    <Employe />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/distribution-list'
              element={
                <PrivateRoute>
                  <Layout>
                    <Distribution />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/formation-list'
              element={
                <PrivateRoute>
                  <Layout>
                    <Formations />
                  </Layout>
                </PrivateRoute>
              }
            />

            <Route
              path='/formation-stat'
              element={
                <PrivateRoute>
                  <Layout>
                    <FormationsStat />
                  </Layout>
                </PrivateRoute>
              }
            />

            <Route
              path='/classement-participations'
              element={
                <PrivateRoute>
                  <Layout>
                    <ClassementParticipations />
                  </Layout>
                </PrivateRoute>
              }
            ></Route>

            <Route
              path='/formations/:id/rapport'
              element={
                <PrivateRoute>
                  <Layout>
                    <RapportFormation />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/formation-create'
              element={
                <PrivateRoute>
                  <Layout>
                    <FormationCreate />
                  </Layout>
                </PrivateRoute>
              }
            ></Route>

            <Route
              path='/personnel-hse-list'
              element={
                <PrivateRoute>
                  <Layout>
                    <PersonnelHse />
                  </Layout>
                </PrivateRoute>
              }
            />
            <Route
              path='/formations/:id'
              element={
                <PrivateRoute>
                  <Layout>
                    <FormationsDetail />
                  </Layout>
                </PrivateRoute>
              }
            />

            {/* AuditLogsPage, accessible uniquement par Admin */}
            <Route
              path='/audit-logs'
              element={
                <PrivateRoute requiredRole={ROLES.ADMIN}>
                  <Layout>
                    <AuditLogsPage />
                  </Layout>
                </PrivateRoute>
              }
            />

            {/* Ajoutez vos autres routes ici */}

            {/* Ajout d'un utilisateur, accessible uniquement par Admin */}
            <Route
              path='/add_user'
              element={
                <PrivateRoute requiredRole={ROLES.ADMIN}>
                  <Layout>
                    <AddUser />
                  </Layout>
                </PrivateRoute>
              }
            />

            {/* /users-list correctement imbriqué */}
            <Route
              path='/users-list'
              element={
                <PrivateRoute requiredRole={ROLES.ADMIN}>
                  <Layout>
                    <UsersList />
                  </Layout>
                </PrivateRoute>
              }
            />
            {/* Détails de l'utilisateur, accessible uniquement par Admin */}
            <Route
              path='/users-list/:userId'
              element={
                <PrivateRoute requiredRole={ROLES.ADMIN}>
                  <Layout>
                    <UserDetailsPage />
                  </Layout>
                </PrivateRoute>
              }
            />
            {/* /*profile de l'utilisateur connecté */}
            <Route
              path='/profile'
              element={
                <PrivateRoute>
                  <Layout>
                    <Profile />
                  </Layout>
                </PrivateRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </AppAlertProvider>
    </ThemeProvider>
  );
};

export default App;
