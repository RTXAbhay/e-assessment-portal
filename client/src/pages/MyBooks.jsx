import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Box,
  Grid,
  Alert,
  CircularProgress,
  AppBar,
  Toolbar,
  IconButton,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Button,
  Chip,
} from "@mui/material";
import {
  ArrowBack as ArrowBackIcon,
  CheckCircle as CheckCircleIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";

export default function MyBooks() {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchMyBooks();
  }, []);

  const fetchMyBooks = async () => {
    try {
      setLoading(true);
      const response = await api.get("/books/user/my-books");
      setBooks(response.data.books);
      setError("");
    } catch (err) {
      console.error("Error fetching my books:", err);
      setError("Failed to load your books");
    } finally {
      setLoading(false);
    }
  };

  const handleReturn = async (bookId) => {
    try {
      setError("");
      setSuccess("");
      await api.post(`/books/${bookId}/return`);
      setSuccess("Book returned successfully!");
      fetchMyBooks();
    } catch (err) {
      console.error("Error returning book:", err);
      setError(err.response?.data?.message || "Failed to return book");
    }
  };

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date();
  };

  const getDaysRemaining = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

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
            My Borrowed Books
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" gutterBottom>
            My Books
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage your borrowed books
          </Typography>
        </Box>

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

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : books.length === 0 ? (
          <Alert severity="info">
            You haven't borrowed any books yet. Visit the library to borrow books!
          </Alert>
        ) : (
          <Grid container spacing={3}>
            {books.map((book) => {
              const borrowRecord = book.myBorrowRecord;
              const daysRemaining = getDaysRemaining(borrowRecord.dueDate);
              const overdue = isOverdue(borrowRecord.dueDate);

              return (
                <Grid item xs={12} sm={6} md={4} key={book._id}>
                  <Card
                    sx={{
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      border: overdue ? "2px solid" : "none",
                      borderColor: "error.main",
                    }}
                  >
                    <CardMedia
                      component="img"
                      height="300"
                      image={book.coverImage}
                      alt={book.title}
                      sx={{ objectFit: "cover" }}
                    />
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Typography variant="h6" gutterBottom noWrap>
                        {book.title}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        gutterBottom
                      >
                        by {book.author}
                      </Typography>

                      <Box sx={{ mt: 2 }}>
                        <Typography variant="body2" gutterBottom>
                          <strong>Borrowed:</strong>{" "}
                          {new Date(borrowRecord.borrowDate).toLocaleDateString()}
                        </Typography>
                        <Typography variant="body2" gutterBottom>
                          <strong>Due:</strong>{" "}
                          {new Date(borrowRecord.dueDate).toLocaleDateString()}
                        </Typography>

                        {overdue ? (
                          <Chip
                            label={`Overdue by ${Math.abs(daysRemaining)} days`}
                            color="error"
                            size="small"
                            sx={{ mt: 1 }}
                          />
                        ) : daysRemaining <= 3 ? (
                          <Chip
                            label={`Due in ${daysRemaining} days`}
                            color="warning"
                            size="small"
                            sx={{ mt: 1 }}
                          />
                        ) : (
                          <Chip
                            label={`${daysRemaining} days remaining`}
                            color="success"
                            size="small"
                            sx={{ mt: 1 }}
                          />
                        )}
                      </Box>
                    </CardContent>
                    <CardActions sx={{ p: 2, pt: 0 }}>
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={() => navigate(`/book/${book._id}`)}
                      >
                        View Details
                      </Button>
                      <Button
                        fullWidth
                        variant="contained"
                        color="success"
                        startIcon={<CheckCircleIcon />}
                        onClick={() => handleReturn(book._id)}
                      >
                        Return
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Container>
    </>
  );
}
