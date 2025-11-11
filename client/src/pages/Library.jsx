import React, { useState, useEffect } from "react";
import {
  Container,
  Typography,
  Box,
  Grid,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Alert,
  CircularProgress,
  AppBar,
  Toolbar,
  Chip,
  Stack,
} from "@mui/material";
import {
  Search as SearchIcon,
  Add as AddIcon,
  MenuBook as MenuBookIcon,
  LibraryBooks as LibraryBooksIcon,
  Logout as LogoutIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";
import BookCard from "../components/BookCard";
import BookForm from "../components/BookForm";

const categories = [
  "All",
  "Fiction",
  "Non-Fiction",
  "Science",
  "Technology",
  "History",
  "Biography",
  "Self-Help",
  "Business",
  "Education",
  "Other",
];

export default function Library() {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [showAvailableOnly, setShowAvailableOnly] = useState(false);
  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    fetchBooks();
    getUserRole();
  }, [searchTerm, selectedCategory, showAvailableOnly]);

  const getUserRole = () => {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    setUserRole(user.role || "");
  };

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchTerm) params.append("search", searchTerm);
      if (selectedCategory !== "All") params.append("category", selectedCategory);
      if (showAvailableOnly) params.append("available", "true");

      const response = await api.get(`/books?${params.toString()}`);
      setBooks(response.data.books);
      setError("");
    } catch (err) {
      console.error("Error fetching books:", err);
      setError("Failed to load books");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const handleBookAdded = () => {
    setOpenAddDialog(false);
    fetchBooks();
  };

  const handleBookUpdated = () => {
    fetchBooks();
  };

  return (
    <>
      <AppBar position="static" sx={{ mb: 4 }}>
        <Toolbar>
          <MenuBookIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Library Management System
          </Typography>
          <Button
            color="inherit"
            startIcon={<LibraryBooksIcon />}
            onClick={() => navigate("/my-books")}
            sx={{ mr: 2 }}
          >
            My Books
          </Button>
          <Button
            color="inherit"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {/* Header */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" gutterBottom>
            Library Catalog
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Browse and borrow books from our collection
          </Typography>
        </Box>

        {/* Filters */}
        <Paper sx={{ p: 3, mb: 4 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={5}>
              <TextField
                fullWidth
                placeholder="Search by title, author, or ISBN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth>
                <InputLabel>Category</InputLabel>
                <Select
                  value={selectedCategory}
                  label="Category"
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat} value={cat}>
                      {cat}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Button
                fullWidth
                variant={showAvailableOnly ? "contained" : "outlined"}
                onClick={() => setShowAvailableOnly(!showAvailableOnly)}
              >
                Available Only
              </Button>
            </Grid>
            {userRole === "teacher" && (
              <Grid item xs={12} md={2}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => setOpenAddDialog(true)}
                >
                  Add Book
                </Button>
              </Grid>
            )}
          </Grid>
        </Paper>

        {/* Stats */}
        <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
          <Chip
            label={`Total Books: ${books.length}`}
            color="primary"
            variant="outlined"
          />
          <Chip
            label={`Available: ${books.filter((b) => b.availableQuantity > 0).length}`}
            color="success"
            variant="outlined"
          />
        </Stack>

        {/* Error */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Loading */}
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : books.length === 0 ? (
          <Alert severity="info">
            No books found. {userRole === "teacher" && "Add some books to get started!"}
          </Alert>
        ) : (
          <Grid container spacing={3}>
            {books.map((book) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={book._id}>
                <BookCard
                  book={book}
                  onUpdate={handleBookUpdated}
                  userRole={userRole}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Container>

      {/* Add Book Dialog */}
      <BookForm
        open={openAddDialog}
        onClose={() => setOpenAddDialog(false)}
        onSuccess={handleBookAdded}
      />
    </>
  );
}
