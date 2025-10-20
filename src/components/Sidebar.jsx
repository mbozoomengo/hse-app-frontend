import React, {
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  memo,
} from 'react';
import { styled, useTheme, alpha } from '@mui/material/styles';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

// Material UI Components
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Divider,
  Box,
  Avatar,
  Typography,
  Snackbar,
  Alert,
  useMediaQuery,
  Tooltip,
  Fade,
  Badge,
  Paper,
  Popper,
  Grow,
  ClickAwayListener,
  MenuList,
  MenuItem,
} from '@mui/material';

// Icons
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  BarChart as BarChartIcon,
  Hardware as HardwareIcon,
  People as PeopleIcon,
  AssignmentInd as AssignmentIndIcon,
  History as HistoryIcon,
  Logout as LogoutIcon,
  Brightness4 as Brightness4Icon,
  Brightness7 as Brightness7Icon,
  School as SchoolIcon,
  Business as BusinessIcon,
  PersonPin as PersonPinIcon,
  PersonAdd as PersonAddIcon,
  AccountCircle as AccountCircleIcon,
  Assessment as AssessmentIcon,
  Settings as SettingsIcon,
  AddCircle as AddCircleIcon,
  CheckCircle as CheckCircleIcon,
  PendingActions as PendingActionsIcon,
  GroupAdd as GroupAddIcon,
  Warning as WarningIcon,
  Notifications as NotificationsIcon,
  ArrowRight as ArrowRightIcon,
} from '@mui/icons-material';

// Contexte
import { ColorModeContext } from '../context/ColorModeContext';
import { useAppAlert } from '../context/AppAlertContext';

// Constants
const DRAWER_WIDTH = 240;
const COLLAPSED_WIDTH = 64;
const TRANSITION_DURATION = 225;
const SUBMENU_WIDTH = 200;

// Styled Components
const RootDrawer = styled(Drawer, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
  width: open ? DRAWER_WIDTH : COLLAPSED_WIDTH,
  flexShrink: 0,
  whiteSpace: 'nowrap',
  '& .MuiDrawer-paper': {
    width: open ? DRAWER_WIDTH : COLLAPSED_WIDTH,
    transition: theme.transitions.create('width', {
      easing: theme.transitions.easing.sharp,
      duration: TRANSITION_DURATION,
    }),
    overflowX: 'hidden',
    backgroundColor: theme.palette.background.paper,
    boxShadow: theme.shadows[3],
    zIndex: theme.zIndex.drawer,
  },
}));

const CascadingSubmenu = styled(Paper)(({ theme }) => ({
  minWidth: SUBMENU_WIDTH,
  maxWidth: 280,
  boxShadow: theme.shadows[8],
  border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
  borderRadius: 12,
  overflow: 'hidden',
  backgroundColor: theme.palette.background.paper,
  backdropFilter: 'blur(10px)',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: `linear-gradient(135deg, ${alpha(
      theme.palette.primary.main,
      0.05,
    )} 0%, ${alpha(theme.palette.background.paper, 0.95)} 100%)`,
    zIndex: -1,
  },
}));

const SubMenuItem = styled(MenuItem)(({ theme, active }) => ({
  padding: '10px 16px',
  borderRadius: 8,
  margin: '4px 8px',
  transition: theme.transitions.create(['background-color', 'transform'], {
    duration: 150,
  }),
  '&:hover': {
    backgroundColor: alpha(theme.palette.primary.main, 0.08),
    transform: 'translateX(4px)',
  },
  ...(active && {
    backgroundColor: alpha(theme.palette.primary.main, 0.12),
    color: theme.palette.primary.main,
    fontWeight: 600,
    '&:hover': {
      backgroundColor: alpha(theme.palette.primary.main, 0.16),
    },
  }),
}));

const NavItem = memo(({ item, open, pathname, isNested = false }) => {
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = useState(null);
  const [submenuOpen, setSubmenuOpen] = useState(false);
  const navigate = useNavigate();

  const isActive = item.path
    ? pathname === item.path
    : item.sub && item.sub.some((sub) => pathname === sub.path);

  const handleMouseEnter = (event) => {
    if (item.sub) {
      setAnchorEl(event.currentTarget);
      setSubmenuOpen(true);
    }
  };

  const handleMouseLeave = () => {
    setSubmenuOpen(false);
    setAnchorEl(null);
  };

  const handleItemClick = (path) => {
    if (path) {
      navigate(path);
      setSubmenuOpen(false);
      setAnchorEl(null);
    }
  };

  const handleMainItemClick = () => {
    if (item.path) {
      navigate(item.path);
    }
  };

  return (
    <Box
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      sx={{ position: 'relative' }}
    >
      <ListItemButton
        component={item.path ? Link : 'div'}
        to={item.path}
        onClick={handleMainItemClick}
        selected={isActive}
        sx={{
          px: isNested ? (open ? 4 : 2.5) : open ? 2 : 1.5,
          py: 1.2,
          minHeight: 48,
          transition: theme.transitions.create(
            ['background-color', 'transform'],
            {
              duration: 200,
            },
          ),
          borderRadius: open ? '12px' : '50%',
          mx: open ? 1 : 0.5,
          justifyContent: open ? 'initial' : 'center',
          position: 'relative',
          overflow: 'hidden',
          '&:hover': {
            backgroundColor: alpha(theme.palette.primary.main, 0.08),
            transform: open ? 'translateX(4px)' : 'scale(1.05)',
          },
          '&.Mui-selected': {
            backgroundColor: alpha(theme.palette.primary.main, 0.12),
            '&:hover': {
              backgroundColor: alpha(theme.palette.primary.main, 0.16),
            },
            '&::before': {
              content: '""',
              position: 'absolute',
              left: 0,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 4,
              height: 24,
              backgroundColor: theme.palette.primary.main,
              borderRadius: '0 4px 4px 0',
            },
          },
        }}
      >
        <Tooltip title={!open ? item.text : ''} placement='right' arrow>
          <ListItemIcon
            sx={{
              minWidth: 0,
              mr: open ? 2 : 'auto',
              justifyContent: 'center',
              color: isActive ? 'primary.main' : 'inherit',
              transition: theme.transitions.create('color', { duration: 200 }),
            }}
          >
            {item.icon}
          </ListItemIcon>
        </Tooltip>

        {open && (
          <Fade in={open}>
            <ListItemText
              primary={item.text}
              primaryTypographyProps={{
                noWrap: true,
                fontWeight: isActive ? 600 : 400,
              }}
            />
          </Fade>
        )}

        {item.sub && open && (
          <Fade in={open}>
            <ArrowRightIcon
              sx={{
                fontSize: 18,
                opacity: 0.7,
                transition: theme.transitions.create('transform', {
                  duration: 200,
                }),
                transform: submenuOpen ? 'rotate(90deg)' : 'rotate(0deg)',
              }}
            />
          </Fade>
        )}
      </ListItemButton>

      {/* Submenu en cascade */}
      {item.sub && (
        <Popper
          open={submenuOpen}
          anchorEl={anchorEl}
          placement={open ? 'right-start' : 'right'}
          transition
          disablePortal={false}
          modifiers={[
            {
              name: 'offset',
              options: {
                offset: [0, open ? 0 : -20],
              },
            },
            {
              name: 'preventOverflow',
              options: {
                boundary: 'viewport',
                padding: 8,
              },
            },
          ]}
          sx={{ zIndex: theme.zIndex.tooltip + 1 }}
        >
          {({ TransitionProps }) => (
            <Grow
              {...TransitionProps}
              style={{
                transformOrigin: 'left top',
              }}
            >
              <CascadingSubmenu>
                <ClickAwayListener onClickAway={handleMouseLeave}>
                  <MenuList dense>
                    {/* En-tête du submenu */}
                    <Box
                      sx={{
                        px: 2,
                        py: 1,
                        borderBottom: `1px solid ${alpha(
                          theme.palette.divider,
                          0.1,
                        )}`,
                        mb: 1,
                      }}
                    >
                      <Typography
                        variant='subtitle2'
                        color='primary'
                        sx={{ fontWeight: 600 }}
                      >
                        {item.text}
                      </Typography>
                    </Box>

                    {item.sub.map((subItem, index) => (
                      <SubMenuItem
                        key={subItem.text}
                        active={pathname === subItem.path}
                        onClick={() => handleItemClick(subItem.path)}
                        sx={{
                          animation: `fadeInUp 0.2s ease-out ${
                            index * 0.05
                          }s both`,
                        }}
                      >
                        <ListItemIcon
                          sx={{
                            minWidth: 36,
                            color:
                              pathname === subItem.path
                                ? 'primary.main'
                                : 'inherit',
                          }}
                        >
                          {subItem.icon}
                        </ListItemIcon>
                        <ListItemText
                          primary={subItem.text}
                          primaryTypographyProps={{
                            variant: 'body2',
                            fontWeight: pathname === subItem.path ? 600 : 400,
                          }}
                        />
                      </SubMenuItem>
                    ))}
                  </MenuList>
                </ClickAwayListener>
              </CascadingSubmenu>
            </Grow>
          )}
        </Popper>
      )}

      {/* Styles pour l'animation */}
      <style>
        {`
          @keyframes fadeInUp {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}
      </style>
    </Box>
  );
});

const NavSection = memo(({ title, items, open, pathname }) => {
  if (!items || items.length === 0) return null;

  return (
    <>
      {title && open && (
        <Typography
          variant='overline'
          sx={{
            px: 3,
            py: 1.5,
            display: 'block',
            color: 'text.secondary',
            fontWeight: 600,
            letterSpacing: 1.2,
          }}
        >
          {title}
        </Typography>
      )}
      <List disablePadding>
        {items.map((item) => (
          <NavItem
            key={item.text}
            item={item}
            open={open}
            pathname={pathname}
          />
        ))}
      </List>
    </>
  );
});

const UserSection = memo(({ open, userName, userRole, userInitials }) => {
  const theme = useTheme();

  if (!open) return null;

  return (
    <Fade in={open}>
      <Box
        sx={{
          textAlign: 'center',
          mb: 2,
          px: 2,
          transition: theme.transitions.create('opacity'),
        }}
      >
        <Avatar
          sx={{
            bgcolor: theme.palette.primary.main,
            mx: 'auto',
            width: 56,
            height: 56,
            fontSize: '1.25rem',
            boxShadow: theme.shadows[4],
            mb: 1,
            border: `3px solid ${alpha(theme.palette.primary.main, 0.1)}`,
          }}
        >
          {userInitials}
        </Avatar>
        <Typography variant='subtitle1' fontWeight={600} noWrap>
          {userName}
        </Typography>
        <Typography
          variant='caption'
          color='text.secondary'
          sx={{
            display: 'block',
            px: 1.5,
            py: 0.5,
            bgcolor: alpha(theme.palette.primary.main, 0.08),
            borderRadius: '12px',
            maxWidth: 'fit-content',
            mx: 'auto',
            border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
          }}
        >
          {userRole}
        </Typography>
      </Box>
    </Fade>
  );
});

// Composant pour les alertes amélioré
const AlertsSection = memo(({ alerts, open }) => {
  const theme = useTheme();
  const [alertsExpanded, setAlertsExpanded] = useState(false);

  if (!alerts || alerts.length === 0) return null;

  const handleToggleAlerts = () => {
    setAlertsExpanded(!alertsExpanded);
  };

  return (
    <Box sx={{ mx: open ? 2 : 1, my: 1 }}>
      {!open && (
        <Tooltip title={`${alerts.length} alertes critiques`} placement='right'>
          <IconButton
            onClick={handleToggleAlerts}
            sx={{
              width: '100%',
              height: 48,
              background: `linear-gradient(135deg, ${alpha(
                theme.palette.warning.main,
                0.1,
              )} 0%, ${alpha(theme.palette.warning.main, 0.05)} 100%)`,
              border: `1px solid ${alpha(theme.palette.warning.main, 0.3)}`,
              borderRadius: 3,
              transition: theme.transitions.create(
                ['background', 'transform'],
                {
                  duration: 200,
                },
              ),
              '&:hover': {
                background: `linear-gradient(135deg, ${alpha(
                  theme.palette.warning.main,
                  0.16,
                )} 0%, ${alpha(theme.palette.warning.main, 0.08)} 100%)`,
                transform: 'scale(1.05)',
              },
            }}
          >
            <Badge
              badgeContent={alerts.length}
              color='error'
              sx={{
                '& .MuiBadge-badge': {
                  animation: 'pulse 2s infinite',
                },
              }}
            >
              <WarningIcon color='warning' />
            </Badge>
          </IconButton>
        </Tooltip>
      )}

      {open && (
        <Paper
          elevation={2}
          sx={{
            borderRadius: 3,
            overflow: 'hidden',
            background: `linear-gradient(135deg, ${alpha(
              theme.palette.warning.main,
              0.08,
            )} 0%, ${alpha(theme.palette.warning.main, 0.03)} 100%)`,
            border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
          }}
        >
          <ListItemButton
            onClick={handleToggleAlerts}
            sx={{
              px: 2,
              py: 1.5,
              minHeight: 48,
              transition: theme.transitions.create('background-color', {
                duration: 200,
              }),
              '&:hover': {
                backgroundColor: alpha(theme.palette.warning.main, 0.1),
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 0, mr: 2 }}>
              <Badge
                badgeContent={alerts.length}
                color='error'
                sx={{
                  '& .MuiBadge-badge': {
                    animation: 'pulse 2s infinite',
                  },
                }}
              >
                <WarningIcon color='warning' />
              </Badge>
            </ListItemIcon>
            <ListItemText
              primary='Alertes critiques'
              primaryTypographyProps={{
                variant: 'subtitle2',
                color: 'warning.main',
                fontWeight: 600,
              }}
            />
          </ListItemButton>
        </Paper>
      )}

      <style>
        {`
          @keyframes pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.1); }
          }
        `}
      </style>
    </Box>
  );
});

export default function Sidebar() {
  const theme = useTheme();
  const colorMode = useContext(ColorModeContext);
  const { alerts } = useAppAlert();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [open, setOpen] = useState(!isMobile);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState({
    text: 'Déconnexion réussie',
    severity: 'success',
  });

  // Gestion des paramètres utilisateur
  const userName = localStorage.getItem('userName') || '';
  const userRole = localStorage.getItem('role') || '';
  const userInitials = useMemo(() => {
    return userName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [userName]);

  // Fermeture automatique sur mobile
  useEffect(() => {
    setOpen(!isMobile);
  }, [isMobile]);

  // Toggle du panneau latéral
  const toggleDrawer = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);

  // Gestion de la déconnexion
  const logout = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        await axios.post(
          'http://localhost:5000/api/logout',
          {},
          { headers: { Authorization: `Bearer ${token}` } },
        );
      }
      localStorage.clear();
      setSnackbarMessage({
        text: 'Déconnexion réussie',
        severity: 'success',
      });
      setSnackbarOpen(true);
      setTimeout(() => navigate('/login', { replace: true }), 1000);
    } catch (error) {
      console.error('Erreur lors de la déconnexion', error);
      setSnackbarMessage({
        text: 'Erreur lors de la déconnexion',
        severity: 'error',
      });
      setSnackbarOpen(true);
    }
  }, [navigate]);

  // Navigation Items
  const mainNavItems = [
    {
      text: 'Tableau de Bord',
      icon: <DashboardIcon />,
      path: '/dashboard',
    },
    {
      text: 'Distributions',
      icon: <AssignmentIndIcon />,
      sub: [
        {
          text: 'Historique',
          icon: <HistoryIcon />,
          path: '/distribution-list',
        },
        {
          text: 'Nouvelle distribution',
          icon: <AddCircleIcon />,
          path: '/distributions/new',
        },
        {
          text: 'Statistiques',
          icon: <BarChartIcon />,
          path: '/distribution-stat',
        },
      ],
    },
    {
      text: 'Formations',
      icon: <SchoolIcon />,
      sub: [
        {
          text: 'Création',
          icon: <AddCircleIcon />,
          path: '/formation-create',
        },
        {
          text: 'Liste',
          icon: <PendingActionsIcon />,
          path: '/formation-list',
        },
        {
          text: 'Classement',
          icon: <CheckCircleIcon />,
          path: '/classement-participations',
        },
        // {
        //   text: 'Statistiques',
        //   icon: <BarChartIcon />,
        //   path: '/formation-stat',
        // },
      ],
    },
  ];

  const secondaryNavItems = [
    {
      text: 'Configurations',
      icon: <SettingsIcon />,
      sub: [
        { text: 'EPI', icon: <HardwareIcon />, path: '/epi-list' },
        {
          text: 'Départements',
          icon: <BusinessIcon />,
          path: '/departement-list',
        },
        {
          text: 'Personnel HSE',
          icon: <PersonPinIcon />,
          path: '/personnel-hse-list',
        },
        {
          text: 'Employés',
          icon: <PeopleIcon />,
          path: '/employe-list',
        },
      ],
    },
    {
      text: 'Rapports & Logs',
      icon: <AssessmentIcon />,
      path: '/audit-logs',
      requiresRole: ['admin'],
    },
    {
      text: 'Gestion Utilisateurs',
      icon: <PeopleIcon />,
      requiresRole: ['admin'],
      sub: [
        {
          text: 'Ajouter Utilisateur',
          icon: <GroupAddIcon />,
          path: '/add_user',
        },
        {
          text: 'Liste Utilisateurs',
          icon: <PeopleIcon />,
          path: '/users-list',
        },
      ],
    },
  ];

  // Filtrer selon le rôle utilisateur
  const filteredSecondaryNavItems = useMemo(() => {
    return secondaryNavItems.filter((item) => {
      if (item.requiresRole && !item.requiresRole.includes(userRole)) {
        return false;
      }
      return true;
    });
  }, [secondaryNavItems, userRole]);

  return (
    <RootDrawer variant='permanent' open={open}>
      {/* Header avec logo et bouton toggle */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: open ? 'space-between' : 'center',
          p: 2,
          minHeight: 64,
          background: `linear-gradient(135deg, ${alpha(
            theme.palette.primary.main,
            0.05,
          )} 0%, transparent 100%)`,
        }}
      >
        {open && (
          <Fade in={open}>
            <Box display='flex' alignItems='center'>
              <Avatar
                alt='H'
                variant='rounded'
                sx={{
                  width: 32,
                  height: 32,
                  mr: 1,
                  background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.main} 100%)`,
                  boxShadow: theme.shadows[2],
                }}
              />
              <Typography variant='h6' fontWeight={700}>
                HSE App
              </Typography>
            </Box>
          </Fade>
        )}
        <Tooltip title={open ? 'Réduire' : 'Agrandir'}>
          <IconButton
            onClick={toggleDrawer}
            sx={{
              background: `linear-gradient(135deg, ${alpha(
                theme.palette.primary.main,
                0.08,
              )} 0%, ${alpha(theme.palette.primary.main, 0.04)} 100%)`,
              transition: theme.transitions.create(
                ['background', 'transform'],
                {
                  duration: 200,
                },
              ),
              '&:hover': {
                background: `linear-gradient(135deg, ${alpha(
                  theme.palette.primary.main,
                  0.12,
                )} 0%, ${alpha(theme.palette.primary.main, 0.08)} 100%)`,
                transform: 'scale(1.05)',
              },
            }}
          >
            <MenuIcon />
          </IconButton>
        </Tooltip>
      </Box>

      <Divider />

      {/* Section Utilisateur */}
      <UserSection
        open={open}
        userName={userName}
        userRole={userRole}
        userInitials={userInitials}
      />

      {/* Section Alertes */}
      <AlertsSection alerts={alerts} open={open} />

      <Divider sx={{ my: 1 }} />

      {/* Navigation principale */}
      <NavSection
        title={open ? 'Navigation principale' : ''}
        items={mainNavItems}
        open={open}
        pathname={location.pathname}
      />

      <Divider sx={{ my: 1 }} />

      {/* Profil utilisateur */}
      <List disablePadding>
        <NavItem
          item={{
            text: 'Mon Profil',
            icon: <AccountCircleIcon />,
            path: '/profile',
          }}
          open={open}
          pathname={location.pathname}
        />
      </List>

      <Divider sx={{ my: 1 }} />

      {/* Navigation secondaire */}
      <Box
        sx={{
          overflowY: 'auto',
          flexGrow: 1,
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: alpha(theme.palette.divider, 0.1),
            borderRadius: '3px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: alpha(theme.palette.primary.main, 0.2),
            borderRadius: '3px',
            '&:hover': {
              background: alpha(theme.palette.primary.main, 0.3),
            },
          },
        }}
      >
        <NavSection
          title={open ? 'Administration' : ''}
          items={filteredSecondaryNavItems}
          open={open}
          pathname={location.pathname}
        />
      </Box>

      <Divider />

      {/* Actions utilisateur */}
      <List disablePadding>
        <ListItemButton
          onClick={logout}
          sx={{
            px: open ? 2 : 1.5,
            py: 1.2,
            justifyContent: open ? 'initial' : 'center',
            minHeight: 48,
            borderRadius: open ? '12px' : '50%',
            mx: open ? 1 : 0.5,
            transition: theme.transitions.create(
              ['background-color', 'transform'],
              {
                duration: 200,
              },
            ),
            '&:hover': {
              backgroundColor: alpha(theme.palette.error.main, 0.08),
              transform: open ? 'translateX(4px)' : 'scale(1.05)',
            },
          }}
        >
          <Tooltip title={!open ? 'Déconnexion' : ''} placement='right'>
            <ListItemIcon
              sx={{
                minWidth: 0,
                mr: open ? 2 : 'auto',
                color: 'error.main',
              }}
            >
              <LogoutIcon />
            </ListItemIcon>
          </Tooltip>
          {open && (
            <Fade in={open}>
              <ListItemText
                primary='Déconnexion'
                primaryTypographyProps={{
                  color: 'error.main',
                  fontWeight: 500,
                }}
              />
            </Fade>
          )}
        </ListItemButton>
      </List>

      {/* Notification de déconnexion */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbarMessage.severity} sx={{ width: '100%' }}>
          {snackbarMessage.text}
        </Alert>
      </Snackbar>
    </RootDrawer>
  );
}
