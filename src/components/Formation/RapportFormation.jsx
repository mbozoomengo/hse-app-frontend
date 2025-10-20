// RapportFormation.jsx
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import SeanceDetails from '../../pages/Formations/seancedetails.jsx';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Alert,
  Container,
  Grid,
  Paper,
  Chip,
} from '@mui/material';

import PdfExportDialog from './PdfExportDialog';

// Composants tiers
import LoadingDisplay from './LoadingDisplay';
import FormationHeaderCard from './FormationHeaderCard';
import SeanceListHeader from './SeanceListHeader';
import SeanceListItem from './SeanceListItem';
import NoSeancesDisplay from './NoSeancesDisplay';
import SeanceForm from './SeanceForm';
import FormationSummaryAndActions from './FormationSummaryAndActions';
import NotificationSnackbar from './NotificationSnackbar';
import ConfirmationDialog from './ConfirmationDialog';
import TerminateWarningDialog from './TerminateWarningDialog';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

export default function RapportFormation() {
  const { id: formationId } = useParams();
  const navigate = useNavigate();

  

  // --- États principaux ---
  const [formation, setFormation] = useState(null);
  const [showPdfExport, setShowPdfExport] = useState(false);

  /**
   * Avant : seances = [ { id, date_seance, …, departements: [ { id, nom, employes: [...] }, … ] } ]
   * Maintenant : seances = [ { seance: {...}, statsParDepartement: [...] }, … ]
   */
  const [seances, setSeances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Pour afficher le détail d’une séance dans un dialog
  const [selectedSeanceId, setSelectedSeanceId] = useState(null);
  const [showSeanceDetails, setShowSeanceDetails] = useState(false);

  // États pour le formulaire d’ajout / édition
  const [dateSeance, setDateSeance] = useState('');
  const [commentaires, setCommentaires] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Notifications et dialogs
  const [notif, setNotif] = useState({ type: '', message: '' });
  const [openConfirm, setOpenConfirm] = useState(false); // { title, message, action } ou false
  const [openWarning, setOpenWarning] = useState(false);

  // Pour peupler le formulaire : liste des départements & liste des formateurs
  const [allDepartements, setAllDepartements] = useState([]);
  const [formateurs, setFormateurs] = useState([]);

  // Pour gérer la sélection des départements et la présence par département
  const [selectedDepartements, setSelectedDepartements] = useState([]);
  const [employesByDep, setEmployesByDep] = useState({});
  const [presenceState, setPresenceState] = useState({});

  // ---------------------------
  //  Effet pour la barre de chargement (animation)
  // ---------------------------
  useEffect(() => {
    if (loading && !formation) {
      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 10;
        if (progress >= 90) {
          progress = 90;
          clearInterval(interval);
        }
        setLoadingProgress(progress);
      }, 200);
      return () => clearInterval(interval);
    } else if (!loading && formation) {
      setLoadingProgress(100);
    }
  }, [loading, formation]);

  // ---------------------------
  //  Charger (en amont) les employés dès qu’on sélectionne un nouveau département
  // ---------------------------
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (selectedDepartements.length) {
      selectedDepartements.forEach((depId) => {
        if (!employesByDep[depId]) {
          fetch(`${API_BASE}/employes?departement_id=${depId}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((res) =>
              res.ok
                ? res.json()
                : Promise.reject('Erreur chargement employés par département'),
            )
            .then((data) =>
              setEmployesByDep((prev) => ({ ...prev, [depId]: data })),
            )
            .catch((err) =>
              console.error(
                'Erreur chargement employés par département :',
                err,
              ),
            );
        }
      });
    }
  }, [selectedDepartements, employesByDep]);

  // ---------------------------
  //  Chargement initial : formation, séances, départements, formateurs
  // ---------------------------
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    setLoading(true);
    setLoadingProgress(0);

    // 1) Charger les détails de la formation
    const fetchFormationData = fetch(`${API_BASE}/formations/${formationId}`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((res) =>
      res.ok ? res.json() : Promise.reject('Erreur chargement formation'),
    );

    // 2) Charger la liste des séances (nouveau format) : [{ seance, statsParDepartement }, …]
    const fetchSeancesData = fetch(
      `${API_BASE}/formations/${formationId}/seances`,
      { headers: { Authorization: `Bearer ${token}` } },
    ).then((res) =>
      res.ok ? res.json() : Promise.reject('Erreur chargement séances'),
    );

    // 3) Charger la liste des départements pour le formulaire
    const fetchAllDepartements = fetch(`${API_BASE}/departements`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) =>
        res.ok ? res.json() : Promise.reject('Erreur chargement départements'),
      )
      .then((json) => (Array.isArray(json) ? json : json.departements || []));

    // 4) Charger la liste des formateurs pour l’en-tête de la formation
    const fetchFormateurs = fetch(`${API_BASE}/personnels`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) =>
        res.ok ? res.json() : Promise.reject('Erreur chargement formateurs'),
      )
      .then((json) => (Array.isArray(json) ? json : json.personnels || []));

    Promise.all([
      fetchFormationData,
      fetchSeancesData,
      fetchAllDepartements,
      fetchFormateurs,
    ])
      .then(([formationData, seancesData, deptsData, formateursData]) => {
        setFormation(formationData);

        // ------------- ATTENTION -------------
        // seancesData est désormais un tableau de la forme :
        //  [ { seance: {...}, statsParDepartement: [...] }, … ]
        // On se contente de le stocker tel quel.
        setSeances(
          seancesData.sort(
            (a, b) =>
              new Date(a.seance.date_seance) - new Date(b.seance.date_seance),
          ),
        );

        setAllDepartements(deptsData);
        setFormateurs(formateursData);
      })
      .catch((err) => {
        setNotif({ type: 'error', message: String(err) });
        setFormation(null);
      })
      .finally(() => setTimeout(() => setLoading(false), 300));
  }, [formationId, navigate]);

  // ---------------------------
  //  1) Calcul du taux global pour l’ensemble des séances
  //     (inchangé, mais on doit puiser dans seance.nb_attendus / seance.nb_presents)
  // ---------------------------
  const globalTaux = useMemo(() => {
    if (!seances.length) return '0.00';
    const totals = seances.reduce(
      (acc, item) => ({
        attendus: acc.attendus + Number(item.seance.nb_attendus),
        presents: acc.presents + Number(item.seance.nb_presents),
      }),
      { attendus: 0, presents: 0 },
    );
    return totals.attendus
      ? ((totals.presents / totals.attendus) * 100).toFixed(2)
      : '0.00';
  }, [seances]);

  // ---------------------------
  //  2) Calcul des statistiques **par département** (agrégées sur toutes les séances)
  //     AVANT : on faisait seances.forEach(s => s.departements.forEach(dep =>…))
  //     MAINTENANT : on fait seances.forEach(item => item.statsParDepartement.forEach(depStat => …))
  // ---------------------------
  const deptStats = useMemo(() => {
    const statsMap = {};

    seances.forEach((item) => {
      // `item.statsParDepartement` est un tableau de
      //  { departement_id, departement_nom, nb_attendus, nb_presents, taux_participation }
      item.statsParDepartement.forEach((dep) => {
        const depId = dep.departement_id;
        const depNom = dep.departement_nom;
        const attendusCount = Number(dep.nb_attendus);
        const presentsCount = Number(dep.nb_presents);

        if (!statsMap[depId]) {
          statsMap[depId] = {
            id: depId,
            nom: depNom,
            attendus: 0,
            presents: 0,
          };
        }
        statsMap[depId].attendus += attendusCount;
        statsMap[depId].presents += presentsCount;
      });
    });

    return Object.values(statsMap).map((dep) => {
      const taux = dep.attendus
        ? ((dep.presents / dep.attendus) * 100).toFixed(2)
        : '0.00';
      return { ...dep, taux };
    });
  }, [seances]);

  // ---------------------------
  //  3) Outils utilitaires
  // ---------------------------
  const formatDate = useCallback((dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  }, []);

  const getTauxColor = useCallback((tauxValue) => {
    const value = parseFloat(tauxValue);
    if (value >= 90) return 'success.main';
    if (value >= 75) return 'info.main';
    if (value >= 50) return 'warning.main';
    return 'error.main';
  }, []);

  // Réinitialiser le formulaire d’ajout/édition
  const resetForm = useCallback(() => {
    setDateSeance('');
    setCommentaires('');
    setSelectedDepartements([]);
    setEmployesByDep({});
    setPresenceState({});
    setEditingSessionId(null);
    setValidationErrors({});
    setShowAddForm(false);
  }, []);

  // ---------------------------
  //  Gestion du clic “Modifier une séance”
  //    → on précharge dateSeance, commentaires,
  //      selectedDepartements & presenceState à partir d’une séance existante.
  //
  //    Or aujourd’hui, `seance.seance` ne contient plus `departements` complet,
  //    on doit recharger les employés depuis l’API et reconstruire presenceState
  //    en utilisant `statsParDepartement` pour deviner quels départements étaient présents.
  // ---------------------------
  const handleEditSeance = useCallback(
    (sessionId) => {
      // Trouver l’item correspondant
      const item = seances.find((x) => x.seance.id === sessionId);
      if (!item) return;

      const s = item.seance;
      setEditingSessionId(sessionId);
      setDateSeance(s.date_seance ? s.date_seance.split('T')[0] : '');
      setCommentaires(s.commentaires || '');

      // Charger la liste des départements participants à cette séance
      // → item.statsParDepartement est [ { departement_id, departement_nom, nb_attendus, nb_presents, taux_participation }, … ]
      const departementIds = item.statsParDepartement.map(
        (depStat) => depStat.departement_id,
      );
      setSelectedDepartements(departementIds);

      // Construire presenceState : on souhaite récupérer, pour chaque département,
      // la liste des employés et savoir si chacun était présent ou non.
      const initialPresenceState = {};
      const token = localStorage.getItem('token');

      Promise.all(
        departementIds.map((depId) =>
          fetch(`${API_BASE}/employes?departement_id=${depId}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((res) =>
              res.ok
                ? res.json()
                : Promise.reject('Erreur chargement employés par département'),
            )
            .then((employesDetailsList) => {
              // Mettre à jour employesByDep
              setEmployesByDep((prev) => ({
                ...prev,
                [depId]: employesDetailsList,
              }));

              // Construire presence pour ce département
              const presenceForDep = {};
              // On récupère la liste d’employés effectivement présents (depStat.nb_presents > 0)
              const presentIdsSet = new Set(
                // Pour chaque employe dans item.statsParDepartement, on n’a pas
                // la liste individuelle ici ! On n’a que des chiffres d’attendus / présents.
                // Du coup, on part du principe que tous les employés de la dépa
                // étaient présents si nb_presents === nb_attendus.
                // **Si vous souhaitez réellement récupérer qui était présent individuellement,
                // il faudrait un endpoint dédié /seances/:id/employes, etc.**
                // Pour l’instant, on marque tout “present:true” si le nombre correspond.
                // On suppose qu’à l’édition on va tout remettre à “présent = true” si taux === 100 %,
                // ou tout à “false” sinon… (à affiner selon besoin).
                employesDetailsList
                  .filter((emp, idx) => {
                    const depStat = item.statsParDepartement.find(
                      (d) => d.departement_id === depId,
                    );
                    // S’il y a autant de nb_presents que d’employés, on marque tous “true”.
                    if (!depStat) return false;
                    return idx < depStat.nb_presents;
                  })
                  .map((emp) => emp.id),
              );

              // Initialiser la présence par employé
              employesDetailsList.forEach((empDetail) => {
                const isPresent = presentIdsSet.has(empDetail.id);
                presenceForDep[empDetail.id] = isPresent;
              });

              // On considère “all” à true si chaque employé est marqué présent
              const allPresentInDep =
                Object.values(presenceForDep).every((v) => v === true) &&
                employesDetailsList.length > 0;

              initialPresenceState[depId] = {
                all: allPresentInDep,
                employes: presenceForDep,
                expanded: true,
              };
            })
            .catch((err) =>
              console.error(
                'Erreur pré-chargement présences pour édition :',
                err,
              ),
            ),
        ),
      ).then(() => {
        setPresenceState(initialPresenceState);
      });

      setShowAddForm(true);
    },
    [seances],
  );

  // ---------------------------
  //  Toggle affichage du formulaire
  // ---------------------------
  const handleToggleAddForm = useCallback(() => {
    if (showAddForm && editingSessionId) {
      resetForm();
    } else if (!showAddForm && editingSessionId) {
      resetForm();
    }
    setShowAddForm((prev) => !prev);
  }, [showAddForm, editingSessionId, resetForm]);

  const handleAddFirstSeance = useCallback(() => {
    resetForm();
    setShowAddForm(true);
  }, [resetForm]);

  // ---------------------------
  //  Gérer la sélection des départements dans le formulaire
  // ---------------------------
  const setSelectedDepartementsAndHandlePresence = useCallback(
    (newSelectedDepIds) => {
      setSelectedDepartements(newSelectedDepIds);
      setPresenceState((prevPresence) => {
        const newPresence = { ...prevPresence };
        // On supprime les départements qui ne sont plus sélectionnés
        Object.keys(prevPresence).forEach((depIdKey) => {
          if (!newSelectedDepIds.includes(parseInt(depIdKey, 10))) {
            delete newPresence[depIdKey];
          }
        });
        // On ajoute les nouveaux départements avec un état vide (all=false)
        newSelectedDepIds.forEach((id) => {
          if (!newPresence[id]) {
            newPresence[id] = { all: false, employes: {}, expanded: false };
          }
        });
        return newPresence;
      });
      // On nettoie également employesByDep pour les départements enlevés
      setEmployesByDep((prevEmpByDep) => {
        const newEmpByDep = { ...prevEmpByDep };
        Object.keys(prevEmpByDep).forEach((depIdKey) => {
          if (!newSelectedDepIds.includes(parseInt(depIdKey, 10))) {
            delete newEmpByDep[depIdKey];
          }
        });
        return newEmpByDep;
      });
    },
    [],
  );

  // ---------------------------
  //  Développement des handlers de présence (inchangés)
  // ---------------------------
  const handleToggleDepartmentExpand = useCallback((depId) => {
    setPresenceState((prev) => ({
      ...prev,
      [depId]: { ...prev[depId], expanded: !prev[depId]?.expanded },
    }));
  }, []);

  const handleToggleAllEmployesInDept = useCallback(
    (depId, isChecked) => {
      setPresenceState((prev) => ({
        ...prev,
        [depId]: {
          ...prev[depId],
          all: isChecked,
          employes: Object.fromEntries(
            (employesByDep[depId] || []).map((emp) => [emp.id, isChecked]),
          ),
        },
      }));
    },
    [employesByDep],
  );

  const handleToggleEmployePresence = useCallback(
    (depId, empId, isEmpChecked) => {
      setPresenceState((prev) => {
        const updatedEmployesPresence = {
          ...(prev[depId]?.employes || {}),
          [empId]: isEmpChecked,
        };
        const allManuallyChecked = (employesByDep[depId] || []).every(
          (employee) => updatedEmployesPresence[employee.id],
        );
        return {
          ...prev,
          [depId]: {
            ...prev[depId],
            employes: updatedEmployesPresence,
            all: allManuallyChecked,
          },
        };
      });
    },
    [employesByDep],
  );

  const handleExportPdf = useCallback(() => {
    setShowPdfExport(true);
  }, []);

  // ---------------------------
  //  Soumission du formulaire d’ajout / édition de séance
  // ---------------------------
  const submitSeance = async () => {
    setValidationErrors({});
    const currentErrors = {};

    if (!dateSeance) {
      currentErrors.dateSeance = 'La date de la séance est requise.';
    } else if (new Date(dateSeance) > new Date()) {
      currentErrors.dateSeance =
        'La date de la séance ne peut pas être dans le futur.';
    }
    if (selectedDepartements.length === 0) {
      currentErrors.departement =
        'Au moins un département doit être sélectionné.';
    }

    const nbPresentTotal = selectedDepartements.reduce((acc, depId) => {
      const presentCount = (employesByDep[depId] || []).filter(
        (emp) => presenceState[depId]?.employes?.[emp.id],
      ).length;
      return acc + presentCount;
    }, 0);

    if (selectedDepartements.length > 0 && nbPresentTotal === 0) {
      currentErrors.employes =
        'Au moins un employé doit être marqué comme présent.';
    }

    if (Object.keys(currentErrors).length > 0) {
      setValidationErrors(currentErrors);
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('token');
    try {
      // Construire la liste `departements` telle que le back attend :
      //   [ { id, nom, employes: [ { id, present }, … ] }, … ]
      const departementsPayload = selectedDepartements.map((depId) => ({
        id: depId,
        nom: allDepartements.find((d) => d.id === depId)?.nom || `ID:${depId}`,
        employes: (employesByDep[depId] || []).map((emp) => ({
          id: emp.id,
          present: !!presenceState[depId]?.employes?.[emp.id],
        })),
      }));

      // Calculer nb_attendus / nb_presents globales (même si le back les recalcule, on peut les envoyer)
      const nb_attendus = departementsPayload.reduce(
        (acc, dep) => acc + dep.employes.length,
        0,
      );
      const nb_presents = departementsPayload.reduce(
        (acc, dep) => acc + dep.employes.filter((e) => e.present).length,
        0,
      );

      const payload = {
        date_seance: dateSeance,
        commentaires,
        departements: departementsPayload,
        nb_attendus,
        nb_presents,
      };

      const url = editingSessionId
        ? `${API_BASE}/formations/${formationId}/seances/${editingSessionId}`
        : `${API_BASE}/formations/${formationId}/seances`;
      const method = editingSessionId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorData = await res
          .json()
          .catch(() => ({ message: 'Erreur soumission séance.' }));
        throw new Error(errorData.message || 'Une erreur est survenue.');
      }

      const data = await res.json();
      // data est désormais { seance: {...}, statsParDepartement: [...] }

      setSeances((prev) => {
        if (editingSessionId) {
          // En édition, on remplace l’ancienne entrée
          return prev
            .map((item) =>
              item.seance.id === data.seance.id
                ? {
                    seance: data.seance,
                    statsParDepartement: data.statsParDepartement,
                  }
                : item,
            )
            .sort(
              (a, b) =>
                new Date(a.seance.date_seance) - new Date(b.seance.date_seance),
            );
        } else {
          // En création, on ajoute puis on trie
          return [
            ...prev,
            {
              seance: data.seance,
              statsParDepartement: data.statsParDepartement,
            },
          ].sort(
            (a, b) =>
              new Date(a.seance.date_seance) - new Date(b.seance.date_seance),
          );
        }
      });

      setNotif({
        type: 'success',
        message: editingSessionId
          ? 'Séance modifiée'
          : 'Nouvelle séance ajoutée',
      });
      resetForm();
    } catch (err) {
      setNotif({
        type: 'error',
        message: err.message || 'Impossible de traiter la requête.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------------
  //  Suppression d’une séance
  // ---------------------------
  const handleDeleteSeance = async (sessionId) => {
    if (formation.statut === 'Terminé') {
      setNotif({
        type: 'info',
        message: 'Impossible de supprimer, formation terminée.',
      });
      return;
    }
    setOpenConfirm({
      title: 'Confirmer la suppression',
      message:
        'Êtes-vous sûr de vouloir supprimer cette séance ? Cette action est irréversible.',
      action: async () => {
        setOpenConfirm(false);
        setIsSubmitting(true);
        const token = localStorage.getItem('token');
        try {
          const res = await fetch(
            `${API_BASE}/formations/${formationId}/seances/${sessionId}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            },
          );
          if (!res.ok) {
            const errorData = await res
              .json()
              .catch(() => ({ message: 'Échec de la suppression.' }));
            throw new Error(errorData.message || 'Erreur suppression.');
          }
          setSeances((prev) =>
            prev.filter((item) => item.seance.id !== sessionId),
          );
          setNotif({ type: 'success', message: 'Séance supprimée' });
          if (
            seances.filter((item) => item.seance.id !== sessionId).length ===
              0 &&
            formation.statut !== 'Non terminé'
          ) {
            setFormation((prev) => ({ ...prev, statut: 'Non terminé' }));
          }
          if (editingSessionId === sessionId) resetForm();
        } catch (err) {
          setNotif({ type: 'error', message: err.message });
        } finally {
          setIsSubmitting(false);
        }
      },
    });
  };

  // ---------------------------
  //  Finaliser une formation (inchangé)
  // ---------------------------
  const handleTerminateFormation = () => {
    if (formation.statut === 'Terminé') {
      setNotif({
        type: 'info',
        message: 'La formation est déjà terminée.',
      });
      return;
    }
    if (seances.length === 0) {
      setNotif({
        type: 'warning',
        message: 'Ajoutez au moins une séance avant de terminer.',
      });
      return;
    }
    setOpenConfirm({
      title: 'Terminer cette formation ?',
      message:
        'Vous êtes sur le point de clôturer cette formation. Modifications futures limitées.',
      action: () => {
        setOpenConfirm(false);
        setOpenWarning(true);
      },
    });
  };

  const handleFinalTerminate = async () => {
    setOpenWarning(false);
    setIsSubmitting(true);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(
        `${API_BASE}/formations/${formationId}/terminer`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) {
        const errorData = await res
          .json()
          .catch(() => ({ message: 'Échec finalisation.' }));
        throw new Error(errorData.message || 'Erreur finalisation.');
      }
      setFormation((prev) => ({ ...prev, statut: 'Terminé' }));
      setNotif({
        type: 'success',
        message: 'Formation terminée avec succès.',
      });
    } catch (err) {
      setNotif({ type: 'error', message: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------------
  //  Afficher le détail d’une séance
  // ---------------------------
  const handleViewSeanceDetails = (seanceId) => {
    setSelectedSeanceId(seanceId);
    setShowSeanceDetails(true);
  };

  // ---------------------------
  //  RENVOI JSX
  // ---------------------------
  if (loading || !formation) {
    return (
      <LoadingDisplay
        loading={loading}
        loadingProgress={loadingProgress}
        formationExists={!!formation}
      />
    );
  }

  return (
    <Container maxWidth='lg' sx={{ py: 4 }}>
      {/* En-tête de la formation */}
      <FormationHeaderCard
        formation={formation}
        formateurs={formateurs}
        globalTaux={globalTaux}
        formatDate={formatDate}
      />

      {/* Message si formation terminée */}
      {formation.statut === 'Terminé' && (
        <Alert severity='info' variant='filled' sx={{ mb: 4, borderRadius: 2 }}>
          La formation est terminée. Modifications désactivées.
        </Alert>
      )}

      {/* --- SECTION : Taux de participation par département --- */}
      <Box sx={{ mb: 4 }}>
        <Paper elevation={2} sx={{ p: 3, borderRadius: 2, bgcolor: 'grey.50' }}>
          <Typography
            variant='h6'
            gutterBottom
            sx={{ mb: 2, fontWeight: 'medium' }}
          >
            Taux de participation par département
          </Typography>

          {deptStats.length === 0 ? (
            <Typography color='text.secondary'>
              Aucune séance enregistrée pour calculer les statistiques
              départementales.
            </Typography>
          ) : (
            <Grid container spacing={2}>
              {deptStats.map((dep) => (
                <Grid item xs={12} sm={6} md={4} key={dep.id}>
                  <Paper
                    elevation={1}
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      bgcolor: 'white',
                    }}
                  >
                    <Box>
                      <Typography variant='subtitle1' sx={{ fontWeight: 600 }}>
                        {dep.nom}
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        Présents : {dep.presents} / Attendus : {dep.attendus}
                      </Typography>
                    </Box>
                    <Chip
                      label={`${dep.taux}%`}
                      size='small'
                      sx={{
                        fontWeight: 'bold',
                        bgcolor: getTauxColor(dep.taux),
                        color: 'white',
                      }}
                    />
                  </Paper>
                </Grid>
              ))}
            </Grid>
          )}
        </Paper>
      </Box>

      {/* --- SECTION : Liste des séances --- */}
      <Box sx={{ mb: 4 }}>
        <SeanceListHeader
          seanceCount={seances.length}
          formationStatus={formation.statut}
          showAddForm={showAddForm}
          onToggleAddForm={handleToggleAddForm}
        />

        {seances.length === 0 ? (
          <NoSeancesDisplay
            formationStatus={formation.statut}
            onAddFirstSeance={handleAddFirstSeance}
          />
        ) : (
          <Grid container spacing={2}>
            {seances.map((item, i) => {
              // item = { seance: {...}, statsParDepartement: [...] }
              return (
                <SeanceListItem
                  key={item.seance.id}
                  seance={item.seance}
                  departements={
                    // Ne passer que les champs { id, nom } pour l’affichage des Chips
                    item.statsParDepartement.map((depStat) => ({
                      id: depStat.departement_id,
                      nom: depStat.departement_nom,
                    }))
                  }
                  index={i}
                  formationStatus={formation.statut}
                  onEditSeance={handleEditSeance}
                  onDeleteSeance={handleDeleteSeance}
                  onViewSeanceDetails={handleViewSeanceDetails}
                  formatDate={formatDate}
                  getTauxColor={getTauxColor}
                />
              );
            })}
          </Grid>
        )}
      </Box>

      {/* --- FORMULAIRE D’AJOUT / ÉDITION --- */}
      <SeanceForm
        showAddForm={showAddForm}
        formationStatus={formation.statut}
        editingSessionId={editingSessionId}
        dateSeance={dateSeance}
        setDateSeance={setDateSeance}
        commentaires={commentaires}
        setCommentaires={setCommentaires}
        selectedDepartements={selectedDepartements}
        setSelectedDepartementsAndHandlePresence={
          setSelectedDepartementsAndHandlePresence
        }
        allDepartements={allDepartements}
        employesByDep={employesByDep}
        presenceState={presenceState}
        handleToggleDepartmentExpand={handleToggleDepartmentExpand}
        handleToggleAllEmployesInDept={handleToggleAllEmployesInDept}
        handleToggleEmployePresence={handleToggleEmployePresence}
        validationErrors={validationErrors}
        isSubmitting={isSubmitting}
        submitSeance={submitSeance}
        resetForm={resetForm}
        getTauxColor={getTauxColor}
      />

      {/* --- PIED DE PAGE (Résumé & Actions) --- */}
      <FormationSummaryAndActions
        seanceCount={seances.length}
        globalTaux={globalTaux}
        formationStatus={formation.statut}
        isSubmitting={isSubmitting}
        onTerminateFormation={handleTerminateFormation}
        onExportPdf={handleExportPdf} // ← cette ligne est à ajouter ici
        getTauxColor={getTauxColor}
      />

      {/* --- SNACKBAR / DIALOGS --- */}
      <NotificationSnackbar
        notif={notif}
        onClose={() => setNotif({ type: '', message: '' })}
      />
      <ConfirmationDialog
        openData={openConfirm}
        onCancel={() => setOpenConfirm(false)}
        isSubmitting={isSubmitting}
      />
      <TerminateWarningDialog
        open={openWarning}
        onCancel={() => setOpenWarning(false)}
        onFinalTerminate={handleFinalTerminate}
        isSubmitting={isSubmitting}
      />

      {/* --- MODAL DÉTAILS D’UNE SÉANCE --- */}
      <SeanceDetails
        open={showSeanceDetails}
        onClose={() => setShowSeanceDetails(false)}
        seanceId={selectedSeanceId}
        formationId={formationId}
      />

      <PdfExportDialog
        open={showPdfExport}
        onClose={() => setShowPdfExport(false)}
        formation={formation}
        seances={seances}
        deptStats={deptStats}
        globalTaux={globalTaux}
        formatDate={formatDate}
        getTauxColor={getTauxColor}
        formateurs={formateurs}
      />
    </Container>
  );
}
