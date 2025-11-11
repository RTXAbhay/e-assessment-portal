import mongoose from "mongoose";

const borrowRecordSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  userName: {
    type: String,
    required: true,
  },
  borrowDate: {
    type: Date,
    default: Date.now,
  },
  dueDate: {
    type: Date,
    required: true,
  },
  returnDate: {
    type: Date,
    default: null,
  },
  status: {
    type: String,
    enum: ["borrowed", "returned", "overdue"],
    default: "borrowed",
  },
});

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    author: {
      type: String,
      required: true,
      trim: true,
    },
    isbn: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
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
      ],
    },
    description: {
      type: String,
      default: "",
    },
    coverImage: {
      type: String,
      default: "https://via.placeholder.com/300x400?text=No+Cover",
    },
    publisher: {
      type: String,
      default: "",
    },
    publishedYear: {
      type: Number,
      min: 1000,
      max: new Date().getFullYear() + 1,
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
    borrowRecords: [borrowRecordSchema],
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster searches
bookSchema.index({ title: "text", author: "text", isbn: "text" });

// Virtual for current borrowed count
bookSchema.virtual("borrowedCount").get(function () {
  return this.totalQuantity - this.availableQuantity;
});

// Method to check if book is available
bookSchema.methods.isAvailable = function () {
  return this.availableQuantity > 0;
};

// Method to borrow book
bookSchema.methods.borrowBook = function (userId, userName, daysToReturn = 14) {
  if (!this.isAvailable()) {
    throw new Error("Book is not available");
  }

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + daysToReturn);

  this.borrowRecords.push({
    userId,
    userName,
    dueDate,
    status: "borrowed",
  });

  this.availableQuantity -= 1;
  return this.save();
};

// Method to return book
bookSchema.methods.returnBook = function (userId) {
  const borrowRecord = this.borrowRecords.find(
    (record) =>
      record.userId.toString() === userId.toString() &&
      record.status === "borrowed"
  );

  if (!borrowRecord) {
    throw new Error("No active borrow record found for this user");
  }

  borrowRecord.returnDate = new Date();
  borrowRecord.status = "returned";
  this.availableQuantity += 1;

  return this.save();
};

const Book = mongoose.model("Book", bookSchema);

export default Book;
