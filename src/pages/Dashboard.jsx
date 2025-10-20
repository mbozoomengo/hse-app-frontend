import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';
const token = localStorage.getItem('token');
const headers = token ? { Authorization: `Bearer ${token}` } : {};

const HSEDashboard = () => {
  const [periode, setPeriode] = useState('3mois');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // États pour les données réelles
  const [departements, setDepartements] = useState([]);
  const [formations, setFormations] = useState([]);
  const [employes, setEmployes] = useState([]);
  const [epi, setEpi] = useState([]);
  const [distributions, setDistributions] = useState([]);
  const [personnels, setPersonnels] = useState([]);
  const [seances, setSeances] = useState([]);

  const [filtres, setFiltres] = useState({
    typeEPI: '',
    departement: '',
  });

  // Mapping des icônes par type/nom d'EPI avec icônes en ligne fiables
  const getEpiIcon = (nom, type) => {
    const iconMap = {
      // Par nom d'EPI - Icônes depuis des sources en ligne fiables
      casque: 'https://img.icons8.com/color/96/safety-helmet.png',
      gant: 'https://img.icons8.com/color/96/safety-gloves.png',
      chaussure: 'https://img.icons8.com/color/96/steel-toe-boots.png',
      lunette: 'https://img.icons8.com/color/96/safety-glasses.png',
      masque: 'https://img.icons8.com/color/96/gas-mask.png',
      gilet: 'https://img.icons8.com/color/96/safety-vest.png',
      bouchon: 'https://img.icons8.com/color/96/ear-plugs.png',
      harnais: 'https://img.icons8.com/color/96/safety-harness.png',
      combinaison: 'https://img.icons8.com/color/96/hazmat-suit.png',

      // Par type d'EPI
      'protection tête': 'https://img.icons8.com/color/96/safety-helmet.png',
      'protection mains': 'https://img.icons8.com/color/96/safety-gloves.png',
      'protection pieds': 'https://img.icons8.com/color/96/steel-toe-boots.png',
      'protection yeux': 'https://img.icons8.com/color/96/safety-glasses.png',
      'protection respiratoire': 'https://img.icons8.com/color/96/gas-mask.png',
      'protection corps': 'https://img.icons8.com/color/96/safety-vest.png',
      'protection auditive': 'https://img.icons8.com/color/96/ear-plugs.png',
      'protection chute': 'https://img.icons8.com/color/96/safety-harness.png',

      // Icônes alternatives depuis d'autres sources fiables
      casque_alt:
        'https://cdn.jsdelivr.net/npm/heroicons@2.0.18/24/outline/shield-check.svg',
      gant_alt:
        'https://raw.githubusercontent.com/microsoft/fluentui-system-icons/main/assets/Hand/SVG/ic_fluent_hand_24_regular.svg',
      chaussure_alt:
        'https://raw.githubusercontent.com/tabler/tabler-icons/master/icons/shoe.svg',
      lunette_alt:
        'https://raw.githubusercontent.com/feathericons/feather/master/icons/eye.svg',

      // Icônes génériques pour les fallbacks
      protection_generale:
        'https://img.icons8.com/color/96/security-shield-green.png',
      equipement_securite:
        'https://raw.githubusercontent.com/microsoft/fluentui-system-icons/main/assets/Shield/SVG/ic_fluent_shield_24_regular.svg',
    };

    // Recherche par nom (en minuscules, mots-clés)
    const nomLower = (nom || '').toLowerCase();
    for (const [key, icon] of Object.entries(iconMap)) {
      if (nomLower.includes(key.replace('_alt', ''))) {
        return icon;
      }
    }

    // Recherche par type
    const typeLower = (type || '').toLowerCase();
    if (iconMap[typeLower]) {
      return iconMap[typeLower];
    }

    // Recherche par mots-clés plus flexibles
    if (
      nomLower.includes('casque') ||
      nomLower.includes('helmet') ||
      nomLower.includes('tête')
    ) {
      return iconMap.casque;
    }
    if (
      nomLower.includes('gant') ||
      nomLower.includes('glove') ||
      nomLower.includes('main')
    ) {
      return iconMap.gant;
    }
    if (
      nomLower.includes('chaussure') ||
      nomLower.includes('botte') ||
      nomLower.includes('pied')
    ) {
      return iconMap.chaussure;
    }
    if (
      nomLower.includes('lunette') ||
      nomLower.includes('œil') ||
      nomLower.includes('vision')
    ) {
      return iconMap.lunette;
    }
    if (
      nomLower.includes('masque') ||
      nomLower.includes('respiratoire') ||
      nomLower.includes('respir')
    ) {
      return iconMap.masque;
    }
    if (
      nomLower.includes('gilet') ||
      nomLower.includes('vest') ||
      nomLower.includes('corps')
    ) {
      return iconMap.gilet;
    }
    if (
      nomLower.includes('bouchon') ||
      nomLower.includes('oreille') ||
      nomLower.includes('auditif')
    ) {
      return iconMap.bouchon;
    }
    if (
      nomLower.includes('harnais') ||
      nomLower.includes('chute') ||
      nomLower.includes('hauteur')
    ) {
      return iconMap.harnais;
    }

    // Icône par défaut - protection générale
    return iconMap.protection_generale;
  };

  // Fonction utilitaire pour vérifier si une icône est disponible
  const checkIconAvailability = async (url) => {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      return response.ok;
    } catch (error) {
      console.warn(`Icône non disponible: ${url}`);
      return false;
    }
  };

  // Version avec fallback automatique
  const getEpiIconWithFallback = async (nom, type) => {
    const primaryIcon = getEpiIcon(nom, type);

    // Vérifier si l'icône principale est disponible
    const isAvailable = await checkIconAvailability(primaryIcon);

    if (isAvailable) {
      return primaryIcon;
    }

    // Fallback vers des icônes alternatives
    const fallbackIcons = [
      'https://raw.githubusercontent.com/microsoft/fluentui-system-icons/main/assets/Shield/SVG/ic_fluent_shield_24_regular.svg',
      'https://cdn.jsdelivr.net/npm/heroicons@2.0.18/24/outline/shield-check.svg',
      'https://raw.githubusercontent.com/tabler/tabler-icons/master/icons/shield.svg',
    ];

    for (const fallback of fallbackIcons) {
      const isAvailable = await checkIconAvailability(fallback);
      if (isAvailable) {
        return fallback;
      }
    }

    // Dernière option : une icône de base SVG encodée
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDJMMTMuMDkgOC4yNkwyMCA5TDEzLjA5IDE1Ljc0TDEyIDIyTDEwLjkxIDE1Ljc0TDQgOUwxMC45MSA4LjI2TDEyIDJaIiBzdHJva2U9IiM2Mzc1NjMiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIi8+Cjwvc3ZnPgo=';
  };

  // Chargement des données réelles
  useEffect(() => {
    const loadRealData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Chargement des données de base
        const [deptRes, formRes, empRes, epiRes, distRes, persRes] =
          await Promise.all([
            fetch(`${API_BASE}/departements`, { headers }),
            fetch(`${API_BASE}/formations`, { headers }),
            fetch(`${API_BASE}/employes`, { headers }),
            fetch(`${API_BASE}/epi`, { headers }),
            fetch(`${API_BASE}/distributions`, { headers }),
            fetch(`${API_BASE}/personnels`, { headers }),
          ]);

        // Vérification des réponses
        if (
          !deptRes.ok ||
          !formRes.ok ||
          !empRes.ok ||
          !epiRes.ok ||
          !distRes.ok ||
          !persRes.ok
        ) {
          throw new Error('Erreur lors du chargement des données de base');
        }

        const [deptData, formData, empData, epiData, distData, persData] =
          await Promise.all([
            deptRes.json(),
            formRes.json(),
            empRes.json(),
            epiRes.json(),
            distRes.json(),
            persRes.json(),
          ]);

        // Mise à jour des états avec vérification des types
        setDepartements(Array.isArray(deptData) ? deptData : []);
        setFormations(Array.isArray(formData) ? formData : []);
        setEmployes(Array.isArray(empData) ? empData : []);
        setEpi(Array.isArray(epiData) ? epiData : []);
        setDistributions(Array.isArray(distData) ? distData : []);
        setPersonnels(Array.isArray(persData) ? persData : []);

        // Chargement des séances pour chaque formation
        if (Array.isArray(formData) && formData.length > 0) {
          try {
            const seancesPromises = formData.map((formation) =>
              fetch(`${API_BASE}/formations/${formation.id}/seances`, {
                headers,
              })
                .then((res) => (res.ok ? res.json() : []))
                .catch(() => []),
            );
            const seancesResults = await Promise.all(seancesPromises);
            const toutesSeances = seancesResults.flat();
            setSeances(Array.isArray(toutesSeances) ? toutesSeances : []);
          } catch (err) {
            console.error('Erreur chargement séances:', err);
            setSeances([]);
          }
        }
      } catch (err) {
        console.error('Erreur chargement données :', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadRealData();
  }, [periode]);

  const handleFilterChange = (key, value) =>
    setFiltres((prev) => ({ ...prev, [key]: value }));

  // Fonction pour générer l'historique des formations par mois (données réelles)
  const getFormationsHistorique = () => {
    const moisStats = {};
    const today = new Date();

    // Initialiser les 6 derniers mois
    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      moisStats[key] = {
        label: date.toLocaleDateString('fr-FR', {
          month: 'short',
          year: '2-digit',
        }),
        formations: 0,
      };
    }

    // Compter les formations créées par mois
    formations.forEach((formation) => {
      if (formation.date_debut) {
        const date = new Date(formation.date_debut);
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        if (moisStats[key]) {
          moisStats[key].formations++;
        }
      }
    });

    const data = Object.values(moisStats);

    return {
      labels: data.map((m) => m.label),
      datasets: [
        {
          label: 'Formations créées',
          data: data.map((m) => m.formations),
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          tension: 0.1,
        },
      ],
    };
  };

  // Fonction pour l'évolution des distributions d'EPI (données réelles)
  const getDistributionsHistorique = () => {
    const moisStats = {};
    const today = new Date();

    // Initialiser les 6 derniers mois
    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      moisStats[key] = {
        label: date.toLocaleDateString('fr-FR', {
          month: 'short',
          year: '2-digit',
        }),
        distributions: 0,
      };
    }

    // Compter les distributions par mois
    distributions.forEach((distribution) => {
      if (distribution.date_distribution) {
        const date = new Date(distribution.date_distribution);
        const key = `${date.getFullYear()}-${date.getMonth()}`;
        if (moisStats[key]) {
          moisStats[key].distributions++;
        }
      }
    });

    const data = Object.values(moisStats);

    return {
      labels: data.map((m) => m.label),
      datasets: [
        {
          label: "Distributions d'EPI",
          data: data.map((m) => m.distributions),
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.2)',
          tension: 0.1,
        },
      ],
    };
  };

  // Répartition des employés par département (données réelles)
  const getRepartitionEmployes = () => {
    const stats = departements
      .map((dept) => {
        const count = employes.filter(
          (emp) =>
            emp.departement_id === dept.id || emp.departementNom === dept.nom,
        ).length;

        return {
          nom: dept.nom,
          count: count,
        };
      })
      .filter((stat) => stat.count > 0); // Filtrer les départements sans employés

    if (stats.length === 0) {
      return {
        labels: ['Aucune donnée'],
        datasets: [
          {
            data: [1],
            backgroundColor: ['rgba(200, 200, 200, 0.8)'],
            borderWidth: 1,
          },
        ],
      };
    }

    return {
      labels: stats.map((s) => s.nom),
      datasets: [
        {
          data: stats.map((s) => s.count),
          backgroundColor: [
            'rgba(255, 99, 132, 0.8)',
            'rgba(54, 162, 235, 0.8)',
            'rgba(255, 205, 86, 0.8)',
            'rgba(75, 192, 192, 0.8)',
            'rgba(153, 102, 255, 0.8)',
            'rgba(255, 159, 64, 0.8)',
          ],
          borderWidth: 1,
        },
      ],
    };
  };

  // Taux de participation moyen par département basé sur les séances réelles
  const getParticipationParDepartement = () => {
    const deptStats = {};

    // Initialiser les stats pour chaque département
    departements.forEach((dept) => {
      deptStats[dept.nom] = {
        totalAttendus: 0,
        totalPresents: 0,
      };
    });

    // Calculer les stats à partir des séances réelles
    seances.forEach((seance) => {
      if (
        seance.statsParDepartement &&
        Array.isArray(seance.statsParDepartement)
      ) {
        seance.statsParDepartement.forEach((stat) => {
          const deptNom = stat.departement_nom;
          if (deptStats[deptNom]) {
            deptStats[deptNom].totalAttendus += Number(stat.nb_attendus) || 0;
            deptStats[deptNom].totalPresents += Number(stat.nb_presents) || 0;
          }
        });
      } else if (
        seance.departement &&
        departements.find((d) => d.nom === seance.departement)
      ) {
        // Si les stats par département ne sont pas disponibles, utiliser les stats globales
        if (deptStats[seance.departement]) {
          deptStats[seance.departement].totalAttendus +=
            Number(seance.nb_attendus) || 0;
          deptStats[seance.departement].totalPresents +=
            Number(seance.nb_presents) || 0;
        }
      }
    });

    // Calculer les taux de participation
    const participationData = Object.entries(deptStats)
      .map(([nom, stats]) => {
        const taux =
          stats.totalAttendus > 0
            ? Math.round((stats.totalPresents / stats.totalAttendus) * 100)
            : 0;
        return { nom, taux, attendus: stats.totalAttendus };
      })
      .filter((data) => data.attendus > 0) // Filtrer les départements sans séances
      .sort((a, b) => b.taux - a.taux);

    if (participationData.length === 0) {
      return {
        labels: ['Aucune donnée'],
        datasets: [
          {
            label: 'Taux de participation (%)',
            data: [0],
            backgroundColor: 'rgba(200, 200, 200, 0.6)',
            borderColor: 'rgba(200, 200, 200, 1)',
            borderWidth: 1,
          },
        ],
      };
    }

    return {
      labels: participationData.map((p) => p.nom),
      datasets: [
        {
          label: 'Taux de participation (%)',
          data: participationData.map((p) => p.taux),
          backgroundColor: 'rgba(54, 162, 235, 0.6)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1,
        },
      ],
    };
  };

  // Filtrage des EPI
  const epiFiltered = epi.filter(
    (e) => !filtres.typeEPI || (e.type || e.nom).includes(filtres.typeEPI),
  );

  // Types d'EPI uniques pour le filtre
  const typesEPI = [...new Set(epi.map((e) => e.type || e.nom))].filter(
    Boolean,
  );

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          fontSize: 18,
        }}
      >
        Chargement des données...
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          color: '#d32f2f',
          fontSize: 18,
          textAlign: 'center',
          padding: 20,
        }}
      >
        <h2>Erreur de chargement</h2>
        <p>{error}</p>
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: 16,
            padding: '10px 20px',
            backgroundColor: '#1976d2',
            color: 'white',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
          }}
        >
          Recharger la page
        </button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 16,
          backgroundColor: '#1976d2',
          color: '#fff',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              background: '#fff',
              color: '#1976d2',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
              fontWeight: 'bold',
            }}
          >
            HSE
          </div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Tableau de bord HSE</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 14 }}>Total EPI: {epi.length}</span>
          <span style={{ fontSize: 14 }}>Employés: {employes.length}</span>
          <select
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
            style={{ padding: 8, borderRadius: 4, border: 'none' }}
          >
            <option value='1mois'>1 mois</option>
            <option value='3mois'>3 mois</option>
            <option value='6mois'>6 mois</option>
            <option value='1an'>1 an</option>
          </select>
        </div>
      </header>

      <main style={{ padding: 24 }}>
        {/* Filtres */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))',
            gap: 16,
            marginBottom: 24,
            background: '#fff',
            padding: 16,
            borderRadius: 8,
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          }}
        >
          <div>
            <label
              style={{
                fontSize: 12,
                color: '#555',
                display: 'block',
                marginBottom: 4,
              }}
            >
              Type/Nom EPI
            </label>
            <select
              value={filtres.typeEPI}
              onChange={(e) => handleFilterChange('typeEPI', e.target.value)}
              style={{
                width: '100%',
                padding: 8,
                borderRadius: 4,
                border: '1px solid #ccc',
              }}
            >
              <option value=''>Tous les types</option>
              {typesEPI.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              style={{
                fontSize: 12,
                color: '#555',
                display: 'block',
                marginBottom: 4,
              }}
            >
              Département
            </label>
            <select
              value={filtres.departement}
              onChange={(e) =>
                handleFilterChange('departement', e.target.value)
              }
              style={{
                width: '100%',
                padding: 8,
                borderRadius: 4,
                border: '1px solid #ccc',
              }}
            >
              <option value=''>Tous les départements</option>
              {departements.map((dept) => (
                <option key={dept.id} value={dept.nom}>
                  {dept.nom}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Vignettes de stock EPI avec icônes */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 16,
            marginBottom: 24,
          }}
        >
          {epiFiltered.length > 0 ? (
            epiFiltered.map((item) => {
              let bgColor = '#e0f2f1';
              let textColor = '#2e7d32';
              if (item.quantite <= 10) {
                bgColor = '#ffebee';
                textColor = '#c62828';
              } else if (item.quantite <= 30) {
                bgColor = '#fff3e0';
                textColor = '#ef6c00';
              }

              return (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: bgColor,
                    padding: 16,
                    borderRadius: 8,
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <img
                    src={getEpiIcon(item.nom, item.type)}
                    alt={item.nom}
                    style={{
                      width: 40,
                      height: 40,
                      marginBottom: 8,
                      filter: 'none',
                    }}
                    onError={(e) => {
                      // Fallback en cas d'erreur de chargement
                      e.target.style.display = 'none';
                      // Créer un élément de remplacement
                      const fallback = document.createElement('div');
                      fallback.style.cssText = `
                        width: 40px;
                        height: 40px;
                        margin-bottom: 8px;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        border-radius: 50%;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: white;
                        font-weight: bold;
                        font-size: 14px;
                      `;
                      fallback.textContent = (item.nom || 'EPI')
                        .charAt(0)
                        .toUpperCase();
                      e.target.parentNode.insertBefore(fallback, e.target);
                    }}
                  />
                  <h4 style={{ margin: 0, fontSize: 14, color: textColor }}>
                    {item.nom}
                  </h4>
                  {item.type && (
                    <p style={{ margin: '4px 0', fontSize: 12, color: '#666' }}>
                      {item.type}
                    </p>
                  )}
                  <p
                    style={{
                      margin: '8px 0 0',
                      fontSize: 18,
                      fontWeight: 'bold',
                      color: textColor,
                    }}
                  >
                    {item.quantite || 0} unités
                  </p>
                </div>
              );
            })
          ) : (
            <div
              style={{
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: 40,
                color: '#666',
              }}
            >
              Aucun EPI trouvé avec les filtres sélectionnés
            </div>
          )}
        </section>

        {/* Vignettes globales */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div
            style={{
              backgroundColor: '#e3f2fd',
              padding: 16,
              borderRadius: 8,
              textAlign: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16, color: '#1565c0' }}>
              Formations
            </h4>
            <p
              style={{
                fontSize: 20,
                fontWeight: 'bold',
                margin: 8,
                color: '#0d47a1',
              }}
            >
              {formations.length}
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#fff3e0',
              padding: 16,
              borderRadius: 8,
              textAlign: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16, color: '#ef6c00' }}>
              Séances
            </h4>
            <p
              style={{
                fontSize: 20,
                fontWeight: 'bold',
                margin: 8,
                color: '#e65100',
              }}
            >
              {seances.length}
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#ede7f6',
              padding: 16,
              borderRadius: 8,
              textAlign: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16, color: '#7b1fa2' }}>
              Employés
            </h4>
            <p
              style={{
                fontSize: 20,
                fontWeight: 'bold',
                margin: 8,
                color: '#4a148c',
              }}
            >
              {employes.length}
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#e8f5e9',
              padding: 16,
              borderRadius: 8,
              textAlign: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16, color: '#2e7d32' }}>
              Distributions
            </h4>
            <p
              style={{
                fontSize: 20,
                fontWeight: 'bold',
                margin: 8,
                color: '#1b5e20',
              }}
            >
              {distributions.length}
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#f3e5f5',
              padding: 16,
              borderRadius: 8,
              textAlign: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16, color: '#7b1fa2' }}>
              Départements
            </h4>
            <p
              style={{
                fontSize: 20,
                fontWeight: 'bold',
                margin: 8,
                color: '#4a148c',
              }}
            >
              {departements.length}
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#e0f7fa',
              padding: 16,
              borderRadius: 8,
              textAlign: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h4 style={{ margin: 0, fontSize: 16, color: '#00695c' }}>
              Personnel HSE
            </h4>
            <p
              style={{
                fontSize: 20,
                fontWeight: 'bold',
                margin: 8,
                color: '#004d40',
              }}
            >
              {personnels.length}
            </p>
          </div>
        </section>

        {/* Graphiques avec données réelles */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 24,
            marginBottom: 24,
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h3 style={{ marginBottom: 16, color: '#333' }}>
              Évolution des formations (6 derniers mois)
            </h3>
            <Line
              data={getFormationsHistorique()}
              options={{
                responsive: true,
                scales: {
                  y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Nombre de formations' },
                  },
                },
                plugins: {
                  legend: { display: true, position: 'top' },
                },
              }}
            />
          </div>

          <div
            style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h3 style={{ marginBottom: 16, color: '#333' }}>
              Évolution des distributions EPI (6 derniers mois)
            </h3>
            <Line
              data={getDistributionsHistorique()}
              options={{
                responsive: true,
                scales: {
                  y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Nombre de distributions' },
                  },
                },
                plugins: {
                  legend: { display: true, position: 'top' },
                },
              }}
            />
          </div>
        </section>

        <section
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 24,
            marginBottom: 24,
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h3 style={{ marginBottom: 16, color: '#333' }}>
              Répartition des employés par département
            </h3>
            <Doughnut
              data={getRepartitionEmployes()}
              options={{
                responsive: true,
                plugins: {
                  legend: { position: 'right' },
                },
              }}
            />
          </div>

          <div
            style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            }}
          >
            <h3 style={{ marginBottom: 16, color: '#333' }}>
              Taux de participation par département
            </h3>
            <Bar
              data={getParticipationParDepartement()}
              options={{
                responsive: true,
                scales: {
                  y: {
                    beginAtZero: true,
                    max: 100,
                    title: { display: true, text: 'Taux de participation (%)' },
                  },
                },
                plugins: {
                  legend: { display: false },
                },
              }}
            />
          </div>
        </section>
      </main>
    </div>
  );
};

export default HSEDashboard;