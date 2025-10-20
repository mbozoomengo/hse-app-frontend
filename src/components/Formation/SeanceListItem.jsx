// SeanceListItem.jsx
import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  CardActions,
  Box,
  Typography,
  Chip,
  Stack,
  Divider,
  Tooltip,
  IconButton,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';

/**
 * Avant, on passait un simple objet `seance` avec un champ `departements`.
 * Maintenant, on reçoit deux props :
 *  - seance : { id, date_seance, commentaires, nb_attendus, nb_presents, taux_participation, … }
 *  - departements : [ { id, nom, nb_attendus, nb_presents, taux_participation } , … ]
 */
export default function SeanceListItem({
  seance,
  departements = [],
  index,
  formationStatus,
  onEditSeance,
  onDeleteSeance,
  onViewSeanceDetails,
  formatDate,
  getTauxColor,
}) {
  return (
    <Grid item xs={12} key={seance.id}>
      <Card
        elevation={2}
        sx={{
          borderRadius: 2,
          transition: 'all 0.2s ease-in-out',
          border: '1px solid transparent',
          '&:hover': {
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            borderColor: 'primary.light',
            transform: 'translateY(-2px)',
          },
        }}
      >
        <CardContent
          onClick={() => onViewSeanceDetails(seance.id)}
          sx={{ cursor: 'pointer' }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              mb: 1.5,
            }}
          >
            <Box>
              <Typography
                variant='h6'
                fontWeight='bold'
                color='primary.dark'
                sx={{ mb: 0.5 }}
              >
                Séance {index + 1}
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  color: 'text.secondary',
                }}
              >
                <CalendarIcon fontSize='small' sx={{ mr: 0.5 }} />
                <Typography variant='body1'>
                  {formatDate(seance.date_seance)}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ textAlign: 'right' }}>
              <Chip
                label={`${seance.taux_participation || '0.00'}%`}
                size='small'
                sx={{
                  fontWeight: 'bold',
                  bgcolor: getTauxColor(seance.taux_participation),
                  color: 'white',
                  mb: 0.5,
                }}
              />
              <Typography
                variant='caption'
                display='block'
                color='text.secondary'
              >
                Présents : {seance.nb_presents} / Attendus :{' '}
                {seance.nb_attendus}
              </Typography>
            </Box>
          </Box>

          {/* Affichage des départements à partir de la prop `departements` */}
          {departements.length > 0 && (
            <Box sx={{ mt: 1, mb: 1.5 }}>
              <Typography variant='body2' sx={{ fontWeight: '500', mb: 0.5 }}>
                Départements :
              </Typography>
              <Stack direction='row' spacing={1} useFlexGap flexWrap='wrap'>
                {departements.map((dep) => (
                  <Chip
                    key={dep.id}
                    label={dep.nom}
                    size='small'
                    variant='outlined'
                  />
                ))}
              </Stack>
            </Box>
          )}

          {seance.commentaires && (
            <>
              <Divider sx={{ my: 1.5 }} />
              <Typography
                variant='body2'
                color='text.secondary'
                sx={{ fontStyle: 'italic' }}
              >
                "{seance.commentaires}"
              </Typography>
            </>
          )}
        </CardContent>

        {formationStatus !== 'Terminé' && (
          <CardActions
            sx={{
              justifyContent: 'flex-end',
              p: 1,
              bgcolor: 'grey.50',
              borderTop: '1px solid #eee',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Tooltip title='Modifier la séance'>
              <IconButton
                color='primary'
                size='small'
                onClick={() => onEditSeance(seance.id)}
              >
                <EditIcon fontSize='small' />
              </IconButton>
            </Tooltip>
            <Tooltip title='Supprimer la séance'>
              <IconButton
                color='error'
                size='small'
                onClick={() => onDeleteSeance(seance.id)}
              >
                <DeleteIcon fontSize='small' />
              </IconButton>
            </Tooltip>
          </CardActions>
        )}
      </Card>
    </Grid>
  );
}
