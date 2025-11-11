import express from "express";
import Book from "../models/Book.js";
import User from "../models/User.js";

const router = express.Router();

// ── GET all books with filters ────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const { search, category, available } = req.query;
    let query = {};

    // Text search across title, author, ISBN
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { author: { $regex: search, $options: "i" } },
        { isbn: { $regex: search, $options: "i" } },
      ];
    }

    // Filter by category
    if (category && category !== "All") {
      query.category = category;
    }

    // Filter by availability
    if (available === "true") {
      query.availableQuantity = { $gt: 0 };
    }

    const books = await Book.find(query)
      .populate("addedBy", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, books });
  } catch (error) {
    console.error("Error fetching books:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── GET single book by ID ─────────────────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate("addedBy", "name email")
      .populate("borrowRecords.userId", "name email");

    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    }

    res.json({ success: true, book });
  } catch (error) {
    console.error("Error fetching book:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── POST create new book (teacher/admin only) ─────────────────────────────────
router.post("/", async (req, res) => {
  try {
    // Check if user is teacher or admin
    if (req.user.role !== "teacher" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only teachers can add books",
      });
    }

    const {
      title,
      author,
      isbn,
      category,
      description,
      coverImage,
      publisher,
      publishedYear,
      totalQuantity,
    } = req.body;

    // Check if ISBN already exists
    const existingBook = await Book.findOne({ isbn });
    if (existingBook) {
      return res.status(400).json({
        success: false,
        message: "Book with this ISBN already exists",
      });
    }

    const book = new Book({
      title,
      author,
      isbn,
      category,
      description,
      coverImage,
      publisher,
      publishedYear,
      totalQuantity: totalQuantity || 1,
      availableQuantity: totalQuantity || 1,
      addedBy: req.user.userId,
    });

    await book.save();

    res.status(201).json({
      success: true,
      message: "Book added successfully",
      book,
    });
  } catch (error) {
    console.error("Error creating book:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── PUT update book (teacher/admin only) ──────────────────────────────────────
router.put("/:id", async (req, res) => {
  try {
    // Check if user is teacher or admin
    if (req.user.role !== "teacher" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only teachers can update books",
      });
    }

    const {
      title,
      author,
      isbn,
      category,
      description,
      coverImage,
      publisher,
      publishedYear,
      totalQuantity,
    } = req.body;

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    }

    // Check if ISBN is being changed and if it already exists
    if (isbn && isbn !== book.isbn) {
      const existingBook = await Book.findOne({ isbn });
      if (existingBook) {
        return res.status(400).json({
          success: false,
          message: "Book with this ISBN already exists",
        });
      }
    }

    // Update fields
    if (title) book.title = title;
    if (author) book.author = author;
    if (isbn) book.isbn = isbn;
    if (category) book.category = category;
    if (description !== undefined) book.description = description;
    if (coverImage) book.coverImage = coverImage;
    if (publisher !== undefined) book.publisher = publisher;
    if (publishedYear) book.publishedYear = publishedYear;

    // Handle quantity updates
    if (totalQuantity !== undefined) {
      const borrowedCount = book.totalQuantity - book.availableQuantity;
      book.totalQuantity = totalQuantity;
      book.availableQuantity = Math.max(0, totalQuantity - borrowedCount);
    }

    await book.save();

    res.json({
      success: true,
      message: "Book updated successfully",
      book,
    });
  } catch (error) {
    console.error("Error updating book:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── DELETE book (teacher/admin only) ──────────────────────────────────────────
router.delete("/:id", async (req, res) => {
  try {
    // Check if user is teacher or admin
    if (req.user.role !== "teacher" && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only teachers can delete books",
      });
    }

    const book = await Book.findById(req.params.id);

    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    }

    // Check if book has active borrows
    const activeBorrows = book.borrowRecords.filter(
      (record) => record.status === "borrowed"
    );

    if (activeBorrows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete book with active borrows",
      });
    }

    await Book.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Book deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting book:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ── POST borrow book ──────────────────────────────────────────────────────────
router.post("/:id/borrow", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    }

    // Check if user already has this book borrowed
    const existingBorrow = book.borrowRecords.find(
      (record) =>
        record.userId.toString() === req.user.userId &&
        record.status === "borrowed"
    );

    if (existingBorrow) {
      return res.status(400).json({
        success: false,
        message: "You have already borrowed this book",
      });
    }

    // Check availability
    if (!book.isAvailable()) {
      return res.status(400).json({
        success: false,
        message: "Book is not available",
      });
    }

    // Get user details
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Borrow the book (default 14 days)
    await book.borrowBook(req.user.userId, user.name, 14);

    res.json({
      success: true,
      message: "Book borrowed successfully",
      book,
    });
  } catch (error) {
    console.error("Error borrowing book:", error);
    res
      .status(500)
      .json({ success: false, message: error.message || "Server error" });
  }
});

// ── POST return book ──────────────────────────────────────────────────────────
router.post("/:id/return", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res
        .status(404)
        .json({ success: false, message: "Book not found" });
    }

    // Return the book
    await book.returnBook(req.user.userId);

    res.json({
      success: true,
      message: "Book returned successfully",
      book,
    });
  } catch (error) {
    console.error("Error returning book:", error);
    res
      .status(500)
      .json({ success: false, message: error.message || "Server error" });
  }
});

// ── GET user's borrowed books ─────────────────────────────────────────────────
router.get("/user/my-books", async (req, res) => {
  try {
    const books = await Book.find({
      "borrowRecords.userId": req.user.userId,
      "borrowRecords.status": "borrowed",
    }).populate("addedBy", "name email");

    // Filter to only include the user's active borrow records
    const myBooks = books.map((book) => {
      const userBorrowRecord = book.borrowRecords.find(
        (record) =>
          record.userId.toString() === req.user.userId &&
          record.status === "borrowed"
      );

      return {
        ...book.toObject(),
        myBorrowRecord: userBorrowRecord,
      };
    });

    res.json({ success: true, books: myBooks });
  } catch (error) {
    console.error("Error fetching user books:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
