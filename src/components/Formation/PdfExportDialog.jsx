import React, { useState, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Divider,
  IconButton,
  TextField,
} from '@mui/material';
import { PictureAsPdf, Visibility, Download, Close } from '@mui/icons-material';

const PdfExportDialog = ({
  open,
  onClose,
  formation,
  seances,
  deptStats,
  globalTaux,
  formatDate,
  getTauxColor,
  formateurs,
  signatureUrl,
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const [visaDate, setVisaDate] = useState('');
  const [signatureFile, setSignatureFile] = useState(null);

  const handlePreview = () => {
    setShowPreview(true);
  };

  const handleDownloadPdf = () => {
    const printContent = document.getElementById('print-content');
    if (!printContent) {
      console.error("Contenu d'impression non trouvé");
      return;
    }

    const originalBody = document.body.innerHTML;
    const originalTitle = document.title;

    try {
      document.body.innerHTML = printContent.innerHTML;
      document.title = `Rapport_${formation?.nom || 'Formation'}_${new Date()
        .toLocaleDateString('fr-FR')
        .replace(/\//g, '-')}`;

      window.print();
    } catch (error) {
      console.error("Erreur lors de l'impression:", error);
    } finally {
      // Restaurer le contenu original
      document.body.innerHTML = originalBody;
      document.title = originalTitle;
      window.location.reload(); // Recharge pour restaurer les event listeners
    }
  };

  const handleSignatureUpload = (event) => {
    const file = event.target.files[0];
    if (file && file.type === 'image/png') {
      const reader = new FileReader();
      reader.onload = () => setSignatureFile(reader.result);
      reader.readAsDataURL(file);
    } else {
      alert('Veuillez sélectionner une image PNG.');
    }
  };

  const calculateTauxParticipation = (presents, attendus) => {
    return attendus ? ((presents / attendus) * 100).toFixed(2) : '0';
  };

  const generatePrintableContent = () => (
    <Box
      id='print-content'
      sx={{
        p: 4,
        bgcolor: 'white',
        color: 'black',
        fontFamily: 'Times New Roman, serif',
        fontSize: '14px',
      }}
    >
      {/* En-tête */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between', 
          alignItems: 'center',
          mb: 4,
        }}
      >
        <Box>
          <img
            src='/images/test.png'
            alt='Logo'
            style={{ height: 70 }}
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        </Box>
        <Typography variant='body1' sx={{ fontWeight: 'bold' }}>
          ID 0098-S2
        </Typography>
      </Box>

      {/* Titre principal */}
      <Typography
        variant='h5'
        align='center'
        sx={{
          fontWeight: 'bold',
          mb: 3,
          textTransform: 'uppercase',
          borderBottom: '2px solid black',
          pb: 1,
        }}
      >
        Rapport de formation
      </Typography>

      {/* Informations générales */}
      <Box sx={{ mb: 3 }}>
        <Typography variant='h6' sx={{ fontWeight: 'bold', mb: 1 }}>
          1. Informations générales
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Typography>
              <strong>Formation :</strong> {formation?.nom || 'Non renseigné'}
            </Typography>
            <Typography>
              <strong>Description :</strong>{' '}
              {formation?.description || 'Non renseigné'}
            </Typography>
            <Typography>
              <strong>Statut :</strong> {formation?.statut || 'En cours'}
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Typography>
              <strong>Créée le :</strong>{' '}
              {formation?.date_creation
                ? formatDate(formation.date_creation)
                : 'Non renseigné'}
            </Typography>
            <Typography>
              <strong>Formateurs :</strong>{' '}
              {formation?.formateur_ids && formateurs
                ? formation.formateur_ids
                    .map((id) => formateurs.find((f) => f.id === id)?.nom)
                    .filter(Boolean)
                    .join(', ') || 'Non assigné'
                : 'Non assigné'}
            </Typography>
            <Typography>
              <strong>Séances :</strong> {seances?.length || 0}
            </Typography>
          </Grid>
        </Grid>
      </Box>

      {/* Statistiques globales */}
      <Box sx={{ mb: 3 }}>
        <Typography variant='h6' sx={{ fontWeight: 'bold', mb: 1 }}>
          2. Bilan global
        </Typography>
        <Table size='small'>
          <TableBody>
            <TableRow>
              <TableCell>
                <strong>Participation moyenne</strong>
              </TableCell>
              <TableCell>{globalTaux || 0}%</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <strong>Séances tenues</strong>
              </TableCell>
              <TableCell>{seances?.length || 0}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell>
                <strong>Départements concernés</strong>
              </TableCell>
              <TableCell>{deptStats?.length || 0}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Box>

      {/* Participation par département */}
      {deptStats && deptStats.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant='h6' sx={{ fontWeight: 'bold', mb: 1 }}>
            3. Répartition par département
          </Typography>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <TableCell>
                  <strong>Département</strong>
                </TableCell>
                <TableCell align='center'>
                  <strong>Prévus</strong>
                </TableCell>
                <TableCell align='center'>
                  <strong>Présents</strong>
                </TableCell>
                <TableCell align='center'>
                  <strong>%</strong>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {deptStats.map((dept) => (
                <TableRow key={dept.id || dept.nom}>
                  <TableCell>{dept.nom || 'Département non défini'}</TableCell>
                  <TableCell align='center'>{dept.attendus || 0}</TableCell>
                  <TableCell align='center'>{dept.presents || 0}</TableCell>
                  <TableCell align='center'>{dept.taux || 0}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      {/* Détail des séances */}
      {seances && seances.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant='h6' sx={{ fontWeight: 'bold', mb: 1 }}>
            4. Compte-rendu des séances
          </Typography>
          {seances.map((item, index) => {
            const tauxParticipation = calculateTauxParticipation(
              item.seance?.nb_presents || 0,
              item.seance?.nb_attendus || 0,
            );

            const dateSeance = item.seance?.date_seance
              ? formatDate(item.seance.date_seance)
              : 'date à confirmer';

            const commentaires = item.seance?.commentaires?.trim();

            const depText = item.statsParDepartement?.length ? (
              <>
                <Typography variant='body2' sx={{ mt: 1, fontWeight: 'bold' }}>
                  Détail par département :
                </Typography>
                <ul style={{ marginTop: '4px', marginBottom: '8px' }}>
                  {item.statsParDepartement.map((dep, idx) => (
                    <li key={idx}>
                      Le département {dep.departement_nom || 'non identifié'} a
                      mobilisé {dep.nb_presents || 0} personne(s) sur les{' '}
                      {dep.nb_attendus || 0} initialement prévues
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Typography variant='body2' sx={{ mt: 1, fontStyle: 'italic' }}>
                Les données détaillées par département ne sont pas disponibles
                pour cette séance.
              </Typography>
            );

            const commentairesText = commentaires ? (
              <Typography variant='body2' sx={{ fontStyle: 'italic', mt: 1 }}>
                Observations : "{commentaires}"
              </Typography>
            ) : (
              <Typography variant='body2' sx={{ mt: 1, fontStyle: 'italic' }}>
                Aucune remarque particulière à signaler.
              </Typography>
            );

            return (
              <Box key={item.seance?.id || index} sx={{ mb: 3 }}>
                <Typography
                  variant='subtitle1'
                  sx={{ fontWeight: 'bold', mb: 1 }}
                >
                  Séance {index + 1}
                </Typography>
                <Typography variant='body2' sx={{ textAlign: 'justify' }}>
                  Cette séance s'est déroulée le <strong>{dateSeance}</strong>.
                  Nous avions prévu{' '}
                  <strong>{item.seance?.nb_attendus || 0}</strong> participants,
                  et <strong>{item.seance?.nb_presents || 0}</strong> personnes
                  se sont présentées, soit un taux de présence de{' '}
                  <strong>{tauxParticipation}%</strong>.
                </Typography>
                {depText}
                {commentairesText}
              </Box>
            );
          })}
        </Box>
      )}

      {/* Visa de validation */}
      <Box sx={{ mt: 6 }}>
        <Typography variant='h6' sx={{ fontWeight: 'bold', mb: 2 }}>
          5. Validation
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Typography>Responsable Formation :</Typography>
            <Box sx={{ borderBottom: '1px solid black', height: 30, mt: 1 }} />
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography>Date :</Typography>
            <Box sx={{ borderBottom: '1px solid black', height: 30, mt: 1 }}>
              {visaDate && (
                <Typography variant='body2' sx={{ pt: 0.5 }}>
                  {new Date(visaDate).toLocaleDateString('fr-FR')}
                </Typography>
              )}
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Typography>Signature :</Typography>
            <Box
              sx={{
                border: '1px solid #ccc',
                height: 60,
                mt: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: '#fafafa',
              }}
            >
              {signatureFile || signatureUrl ? (
                <img
                  src={signatureFile || signatureUrl}
                  alt='Signature'
                  style={{
                    maxHeight: 50,
                    maxWidth: '100%',
                    objectFit: 'contain',
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              ) : (
                <Typography variant='caption' color='text.secondary'>
                  À signer
                </Typography>
              )}
            </Box>
          </Grid>
        </Grid>
      </Box>

      {/* Pied de page */}
      <Box
        sx={{
          textAlign: 'center',
          mt: 5,
          pt: 2,
          borderTop: '1px solid #e0e0e0',
        }}
      >
        <Typography variant='body2' color='text.secondary'>
          Édité le {new Date().toLocaleDateString('fr-FR')}
        </Typography>
      </Box>
    </Box>
  );
  if (!showPreview) {
    return (
      <Dialog open={open} onClose={onClose} maxWidth='sm' fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PictureAsPdf color='primary' />
            Exporter en PDF
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant='body1' sx={{ mb: 2 }}>
            Générer un rapport PDF complet de la formation "
            {formation?.nom || 'Sans nom'}".
          </Typography>
          <Box sx={{ my: 2 }}>
            <Typography variant='body2' sx={{ mb: 1 }}>
              Uploader la signature du Responsable Formation (PNG uniquement) :
            </Typography>
            <input
              type='file'
              accept='image/png'
              onChange={handleSignatureUpload}
              style={{ width: '100%', padding: '8px' }}
            />
            {signatureFile && (
              <Box sx={{ mt: 1, textAlign: 'center' }}>
                <img
                  src={signatureFile}
                  alt='Aperçu signature'
                  style={{ maxHeight: 50, maxWidth: 200 }}
                />
              </Box>
            )}
          </Box>
          <TextField
            label='Date de validation'
            type='date'
            fullWidth
            size='small'
            InputLabelProps={{ shrink: true }}
            value={visaDate}
            onChange={(e) => setVisaDate(e.target.value)}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Annuler</Button>
          <Button
            variant='contained'
            startIcon={<Visibility />}
            onClick={handlePreview}
          >
            Prévisualiser
          </Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth='lg'
      fullWidth
      PaperProps={{ sx: { height: '90vh' } }}
    >
      <DialogTitle>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant='h6'>Prévisualisation du rapport PDF</Typography>
          <IconButton onClick={onClose}>
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ height: '100%', overflow: 'auto' }}>
          {generatePrintableContent()}
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: 2, borderTop: '1px solid #e0e0e0' }}>
        <Button onClick={() => setShowPreview(false)}>Modifier</Button>
        <Button
          variant='contained'
          startIcon={<Download />}
          onClick={handleDownloadPdf}
        >
          Télécharger PDF
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PdfExportDialog;
