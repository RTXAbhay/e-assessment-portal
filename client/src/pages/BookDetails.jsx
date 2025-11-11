import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Button,
  Chip,
  Alert,
  CircularProgress,
  AppBar,
  Toolbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
} from "@mui/icons-material";
import { useNavigate, useParams } from "react-router-dom";
import api from "../utils/api";
import BookForm from "../components/BookForm";

export default function BookDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userId, setUserId] = useState("");
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);

  useEffect(() => {
    fetchBookDetails();
    getUserInfo();
  }, [id]);

  const getUserInfo = () => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    setUserRole(user.role || "");
    setUserId(user.id || "");
  };

  const fetchBookDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/books/${id}`);
      setBook(response.data.book);
      setError("");
    } catch (err) {
      console.error("Error fetching book details:", err);
      setError("Failed to load book details");
    } finally {
      setLoading(false);
    }
  };

  const handleBorrow = async () => {
    try {
      setError("");
      setSuccess("");
      await api.post(`/books/${id}/borrow`);
      setSuccess("Book borrowed successfully!");
      fetchBookDetails();
    } catch (err) {
      console.error("Error borrowing book:", err);
      setError(err.response?.data?.message || "Failed to borrow book");
    }
  };

  const handleReturn = async () => {
    try {
      setError("");
      setSuccess("");
      await api.post(`/books/${id}/return`);
      setSuccess("Book returned successfully!");
      fetchBookDetails();
    } catch (err) {
      console.error("Error returning book:", err);
      setError(err.response?.data?.message || "Failed to return book");
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/books/${id}`);
      navigate("/library");
    } catch (err) {
      console.error("Error deleting book:", err);
      setError(err.response?.data?.message || "Failed to delete book");
      setOpenDeleteDialog(false);
    }
  };

  const handleBookUpdated = () => {
    setOpenEditDialog(false);
    fetchBookDetails();
  };

  const hasActiveBorrow = () => {
    if (!book || !userId) return false;
    return book.borrowRecords?.some(
      (record) =>
        record.userId._id === userId && record.status === "borrowed"
    );
  };

  const getUserBorrowRecord = () => {
    if (!book || !userId) return null;
    return book.borrowRecords?.find(
      (record) =>
        record.userId._id === userId && record.status === "borrowed"
    );
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!book) {
    return (
      <Container>
        <Alert severity="error">Book not found</Alert>
      </Container>
    );
  }

  const borrowRecord = getUserBorrowRecord();

  return (
    <>
      <AppBar position="static" sx={{ mb: 4 }}>
        <Toolbar>
          <IconButton
            edge="start"
            color="inherit"
            onClick={() => navigate("/library")}
            sx={{ mr: 2 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Book Details
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
            {error}
          </Alert>
        )}
        {success && (
          <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess("")}>
            {success}
          </Alert>
        )}

        <Paper sx={{ p: 4 }}>
          <Grid container spacing={4}>
            {/* Book Cover */}
            <Grid item xs={12} md={4}>
              <Box
                component="img"
                src={book.coverImage}
                alt={book.title}
                sx={{
                  width: "100%",
                  height: "auto",
                  borderRadius: 2,
                  boxShadow: 3,
                }}
              />
            </Grid>

            {/* Book Info */}
            <Grid item xs={12} md={8}>
              <Box sx={{ mb: 2 }}>
                <Typography variant="h4" gutterBottom>
                  {book.title}
                </Typography>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  by {book.author}
                </Typography>
              </Box>

              <Box sx={{ mb: 3 }}>
                <Chip
                  label={book.category}
                  color="primary"
                  sx={{ mr: 1, mb: 1 }}
                />
                <Chip
                  label={
                    book.availableQuantity > 0
                      ? `${book.availableQuantity} Available`
                      : "Not Available"
                  }
                  color={book.availableQuantity > 0 ? "success" : "error"}
                  sx={{ mr: 1, mb: 1 }}
                />
              </Box>

              <Box sx={{ mb: 3 }}>
                <Typography variant="body1" paragraph>
                  <strong>ISBN:</strong> {book.isbn}
                </Typography>
                {book.publisher && (
                  <Typography variant="body1" paragraph>
                    <strong>Publisher:</strong> {book.publisher}
                  </Typography>
                )}
                {book.publishedYear && (
                  <Typography variant="body1" paragraph>
                    <strong>Published Year:</strong> {book.publishedYear}
                  </Typography>
                )}
                <Typography variant="body1" paragraph>
                  <strong>Total Copies:</strong> {book.totalQuantity}
                </Typography>
              </Box>

              {book.description && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Description
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    {book.description}
                  </Typography>
                </Box>
              )}

              {/* Borrow Info */}
              {borrowRecord && (
                <Alert severity="info" sx={{ mb: 3 }}>
                  <Typography variant="body2">
                    <strong>Borrowed on:</strong>{" "}
                    {new Date(borrowRecord.borrowDate).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Due date:</strong>{" "}
                    {new Date(borrowRecord.dueDate).toLocaleDateString()}
                  </Typography>
                </Alert>
              )}

              {/* Actions */}
              <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
                {userRole === "student" && (
                  <>
                    {hasActiveBorrow() ? (
                      <Button
                        variant="contained"
                        color="success"
                        onClick={handleReturn}
                      >
                        Return Book
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        onClick={handleBorrow}
                        disabled={book.availableQuantity === 0}
                      >
                        Borrow Book
                      </Button>
                    )}
                  </>
                )}

                {userRole === "teacher" && (
                  <>
                    <Button
                      variant="contained"
                      startIcon={<EditIcon />}
                      onClick={() => setOpenEditDialog(true)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => setOpenDeleteDialog(true)}
                    >
                      Delete
                    </Button>
                  </>
                )}
              </Box>
            </Grid>
          </Grid>

          {/* Borrow History (Teacher only) */}
          {userRole === "teacher" && book.borrowRecords?.length > 0 && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="h6" gutterBottom>
                Borrow History
              </Typography>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Borrow Date</TableCell>
                      <TableCell>Due Date</TableCell>
                      <TableCell>Return Date</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {book.borrowRecords.map((record, index) => (
                      <TableRow key={index}>
                        <TableCell>{record.userName}</TableCell>
                        <TableCell>
                          {new Date(record.borrowDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {new Date(record.dueDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {record.returnDate
                            ? new Date(record.returnDate).toLocaleDateString()
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={record.status}
                            color={
                              record.status === "returned"
                                ? "success"
                                : record.status === "overdue"
                                ? "error"
                                : "warning"
                            }
                            size="small"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Paper>
      </Container>

      {/* Edit Dialog */}
      <BookForm
        open={openEditDialog}
        onClose={() => setOpenEditDialog(false)}
        onSuccess={handleBookUpdated}
        bookToEdit={book}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <DialogTitle>Delete Book</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{book.title}"? This action cannot be
            undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDeleteDialog(false)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
