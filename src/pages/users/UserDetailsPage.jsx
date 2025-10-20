import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Paper,
  Typography,
  Box,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
} from '@mui/material';
import axios from 'axios';

export default function UserDetailsPage() {
  const { userId } = useParams(); // Get the userId from the URL
  const [user, setUser] = useState(null);
  const [userActions, setUserActions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');

      try {
        // Fetch user details
        const userRes = await fetch(
          `http://localhost:5000/api/users/${userId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        const userData = await userRes.json();
        setUser(userData);

        // Fetch actions performed by the user
        const actionsRes = await axios.get(
          `http://localhost:5000/api/audit-logs/user/${userId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        setUserActions(actionsRes.data);

        setLoading(false);
      } catch (err) {
        console.error('Error fetching user details or actions:', err);
        setLoading(false);
      }
    };

    fetchData();
  }, [userId]);

  if (loading) {
    return <CircularProgress />;
  }

  if (!user) {
    return <Typography>Aucun utilisateur trouvé</Typography>;
  }

  return (
    <Paper variant='outlined' sx={{ p: 3 }}>
      <Typography variant='h4'>Détails de l'utilisateur</Typography>
      <Box sx={{ mt: 2 }}>
        <Typography variant='h6'>Nom: {user.name}</Typography>
        <Typography variant='h6'>Email: {user.email}</Typography>
        {/* Add other user details here */}
      </Box>

      <Box sx={{ mt: 4 }}>
        <Typography variant='h6'>Actions de l'utilisateur</Typography>
        {userActions.length === 0 ? (
          <Typography>
            Aucune action enregistrée pour cet utilisateur.
          </Typography>
        ) : (
          <TableContainer>
            <Table sx={{ minWidth: 650 }} aria-label='user actions table'>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>Table</TableCell>
                  <TableCell>Record ID</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Détails</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {userActions.map((action) => (
                  <TableRow key={action.id}>
                    <TableCell>{action.id}</TableCell>
                    <TableCell>{action.action_type}</TableCell>
                    <TableCell>{action.table_name}</TableCell>
                    <TableCell>{action.record_id}</TableCell>
                    <TableCell>
                      {new Date(action.timestamp).toLocaleString('fr-FR')}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant='outlined'
                        onClick={() =>
                          alert(
                            `Détails : ${JSON.stringify(
                              typeof action.details === 'string'
                                ? JSON.parse(action.details)
                                : action.details,
                              null,
                              2,
                            )}`,
                          )
                        }
                      >
                        Voir Détails
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>

            
            </Table>
          </TableContainer>
        )}
      </Box>
    </Paper>
  );
}
