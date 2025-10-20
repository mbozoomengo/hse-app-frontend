// File: src/pages/Distribution/DistributionCreate.jsx
import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Paper,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';
import DistributionSelection from './DistributionSelection';
import DistributionAssignment from './DistributionAssignment';
import DistributionReview from './DistributionReview';

const steps = [
  'Sélection de la cible',
  'Assignation des équipements',
  'Revue et confirmation',
];

const DistributionCreate = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [targetType, setTargetType] = useState('employees');
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [equipments, setEquipments] = useState([]);
  const [distributions, setDistributions] = useState([]);
  const [searchName, setSearchName] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [selectionModel, setSelectionModel] = useState([]); // IDs des employés sélectionnés
  const [pageSize, setPageSize] = useState(5);
  const [assignments, setAssignments] = useState({}); // { empId: { epiId: true/false } }
  const [overrideEnabled, setOverrideEnabled] = useState(false);
  // Renommé pour clarté: justification globale pour l'étape d'assignation
  const [generalOverrideJustification, setGeneralOverrideJustification] =
    useState('');
  const [openDeptRows, setOpenDeptRows] = useState({});
  const [openEmpRows, setOpenEmpRows] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const token = localStorage.getItem('token'); // Assurez-vous que le token est géré correctement
  const headers = useMemo(
    () => ({ Authorization: `Bearer ${token}` }),
    [token],
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [empRes, deptRes, equipRes, distRes] = await Promise.all([
          axios.get('http://localhost:5000/api/employes', { headers }),
          axios.get('http://localhost:5000/api/departements', { headers }),
          axios.get('http://localhost:5000/api/epi', { headers }),
          axios.get('http://localhost:5000/api/distributions', { headers }),
        ]);
        setEmployees(empRes.data);
        setDepartments(deptRes.data);
        setEquipments(equipRes.data);
        setDistributions(distRes.data);
      } catch (err) {
        console.error('Erreur de chargement des données initiales:', err);
        setError(
          err.response?.data?.message ||
            'Une erreur est survenue lors du chargement des données. Veuillez vérifier la console et réessayer.',
        );
      } finally {
        setLoading(false);
      }
    };
    if (token) {
      fetchData();
    } else {
      setError("Token d'authentification manquant. Veuillez vous reconnecter.");
      setLoading(false);
    }
  }, [headers, token]);

  const selectedEmployeesList = useMemo(() => {
    if (targetType === 'employees') {
      return selectionModel
        .map((id) => employees.find((emp) => emp.id === id))
        .filter(Boolean);
    }
    // Si par département, tous les employés des départements sélectionnés
    return employees.filter((emp) =>
      selectedDepartments.includes(emp.departementNom?.trim()),
    );
  }, [targetType, selectionModel, selectedDepartments, employees]);

  const groupedByDept = useMemo(() => {
    return selectedEmployeesList.reduce((acc, emp) => {
      const dept = emp.departementNom?.trim() || 'Non spécifié';
      if (!acc[dept]) acc[dept] = [];
      acc[dept].push(emp);
      return acc;
    }, {});
  }, [selectedEmployeesList]);

  const isReceivedRecently = (empId, epiId) => {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    return distributions.some((d) => {
      const distDate = new Date(d.date_distribution);
      // Vérifie à la fois l'ID employé et si l'EPI est dans la liste des EPIs distribués ce jour-là.
      // Note: d.epiIds est supposé être un array d'IDs. Si c'est un seul ID, ajustez la condition.
      const employeeMatch = (d.employe_id ?? d.employeId) === empId;
      const epiMatch = Array.isArray(d.epiIds)
        ? d.epiIds.includes(epiId)
        : d.epiIds === epiId;

      return employeeMatch && epiMatch && distDate > threeMonthsAgo;
    });
  };

  const toggleAssignment = (empId, epiId) => {
    const receivedRecently = isReceivedRecently(empId, epiId);
    if (receivedRecently && !overrideEnabled) return; // Bloque si reçu récemment et override non activé

    setAssignments((prev) => {
      const empAssignments = prev[empId] || {};
      return {
        ...prev,
        [empId]: { ...empAssignments, [epiId]: !empAssignments[epiId] },
      };
    });
  };

  const handleSelectColumnDept = (departmentName, epiId) => {
    const empsInDept = groupedByDept[departmentName] || [];
    if (!empsInDept.length) return;

    // Détermine si tous les employés éligibles du département pour cet EPI sont déjà sélectionnés
    const allSelectedInDeptForEpi = empsInDept
      .filter((emp) => !isReceivedRecently(emp.id, epiId) || overrideEnabled) // ne considère que les employés éligibles
      .every((emp) => assignments[emp.id]?.[epiId]);

    const newAssignments = { ...assignments };
    empsInDept.forEach((emp) => {
      if (!isReceivedRecently(emp.id, epiId) || overrideEnabled) {
        newAssignments[emp.id] = {
          ...newAssignments[emp.id],
          [epiId]: !allSelectedInDeptForEpi,
        };
      }
    });
    setAssignments(newAssignments);
  };

  const handleSelectDeptRow = (departmentName) => {
    // Sélectionne/désélectionne tous les EPI pour tous les employés d'un département
    const empsInDept = groupedByDept[departmentName] || [];
    if (!empsInDept.length) return;

    // Détermine si tous les EPIs pour tous les employés éligibles du département sont déjà sélectionnés
    const allEpisForAllEmpsInDeptSelected = empsInDept.every((emp) =>
      equipments.every(
        (eq) =>
          !isReceivedRecently(emp.id, eq.id) || overrideEnabled
            ? assignments[emp.id]?.[eq.id]
            : true, // Ignorer non-éligibles non-overridden
      ),
    );

    const newAssignments = { ...assignments };
    empsInDept.forEach((emp) => {
      newAssignments[emp.id] = newAssignments[emp.id] || {};
      equipments.forEach((eq) => {
        if (!isReceivedRecently(emp.id, eq.id) || overrideEnabled) {
          newAssignments[emp.id][eq.id] = !allEpisForAllEmpsInDeptSelected;
        }
      });
    });
    setAssignments(newAssignments);
  };

  const handleNext = () => {
    // Validation spécifique à l'étape avant de passer à la suivante si nécessaire
    if (activeStep === 0) {
      // Après sélection
      // Si on passe de sélection par département à assignation,
      // initialiser les assignments pour les employés concernés peut être fait ici
      // ou laissé à l'utilisateur dans l'étape d'assignation.
      // Pour l'instant, on ne fait rien de spécial.
    }
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const handleResetAndGoHome = () => {
    setActiveStep(0);
    setTargetType('employees');
    setSearchName('');
    setFilterDept('');
    setSelectedDepartments([]);
    setSelectionModel([]);
    setAssignments({});
    setOverrideEnabled(false);
    setGeneralOverrideJustification('');
    // Idéalement, rediriger vers une page de liste ou d'accueil.
    // Pour cet exemple, on réinitialise juste.
    // history.push('/distribution-list'); // si vous utilisez react-router
    console.log('Processus terminé et réinitialisé.');
  };

  if (!token) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity='error'>
          {error ||
            "Token d'authentification manquant. Veuillez vous reconnecter."}
        </Alert>
      </Paper>
    );
  }

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '80vh',
        }}
      >
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Chargement des données...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center' }}>
        <Alert severity='error'>{error}</Alert>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: { xs: 1, sm: 2, md: 3 }, my: 2 }}>
      {/* <Typography
        variant='h5'
        component='h1'
        gutterBottom
        align='center'
        sx={{ mb: 3 }}
      >
        🧾 Formulaire d’Affectation Définitive d’Équipements
      </Typography> */}
      <Stepper
        activeStep={activeStep}
        sx={{ mb: { xs: 2, md: 4 } }}
        alternativeLabel
      >
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {activeStep === 0 && (
        <DistributionSelection
          targetType={targetType}
          setTargetType={(newType) => {
            setTargetType(newType);
            // Réinitialiser les sélections spécifiques au type précédent
            setSearchName('');
            setFilterDept('');
            setSelectedDepartments([]);
            setSelectionModel([]);
            setAssignments({}); // Important de réinitialiser les attributions si la cible change
          }}
          searchName={searchName}
          setSearchName={setSearchName}
          filterDept={filterDept}
          setFilterDept={setFilterDept}
          selectedDepartments={selectedDepartments}
          setSelectedDepartments={setSelectedDepartments}
          selectionModel={selectionModel}
          setSelectionModel={setSelectionModel}
          employees={employees}
          departments={departments}
          pageSize={pageSize}
          setPageSize={setPageSize}
          onNext={handleNext}
          isReceivedRecently={isReceivedRecently} // Passé pour la légende des états
        />
      )}

      {activeStep === 1 && (
        <DistributionAssignment
          groupedByDept={groupedByDept}
          equipments={equipments}
          distributions={distributions} // historique
          assignments={assignments}
          isReceivedRecently={isReceivedRecently}
          toggleAssignment={toggleAssignment}
          handleSelectColumnDept={handleSelectColumnDept}
          handleSelectDeptRow={handleSelectDeptRow}
          overrideEnabled={overrideEnabled}
          generalOverrideJustification={generalOverrideJustification}
          setOverrideEnabled={setOverrideEnabled}
          setGeneralOverrideJustification={setGeneralOverrideJustification}
          openDeptRows={openDeptRows}
          setOpenDeptRows={setOpenDeptRows}
          openEmpRows={openEmpRows}
          setOpenEmpRows={setOpenEmpRows}
          onBack={handleBack}
          onValidate={handleNext}
        />
      )}

      {activeStep === 2 && (
        <DistributionReview
          selectedEmployeesList={selectedEmployeesList}
          equipments={equipments}
          assignments={assignments}
          isReceivedRecently={isReceivedRecently}
          overrideEnabled={overrideEnabled}
          generalOverrideJustification={generalOverrideJustification} // Passé pour affichage
          onBack={handleBack}
          onSubmitAll={handleResetAndGoHome} // Redirige ou réinitialise après succès global
          token={token} // Passé pour les appels API
        />
      )}
    </Paper>
  );
};

export default DistributionCreate;
