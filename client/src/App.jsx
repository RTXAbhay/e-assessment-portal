import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Landing      from "./pages/Landing";
import Login        from "./pages/Login";
import Register     from "./pages/Register";
import Teacher      from "./pages/Teacher";
import Student      from "./pages/Student";
import TestPage     from "./pages/TestPage";
import Library      from "./pages/Library";
import BookDetails  from "./pages/BookDetails";
import MyBooks      from "./pages/MyBooks";
import RequireAuth  from "./components/RequireAuth";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/"        element={<Landing />} />
        <Route path="/login"   element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Teacher-only */}
        <Route
          path="/teacher"
          element={
            <RequireAuth role="teacher">
              <Teacher />
            </RequireAuth>
          }
        />

        {/* Student-only */}
        <Route
          path="/student"
          element={
            <RequireAuth role="student">
              <Student />
            </RequireAuth>
          }
        />

        {/* Student-only test */}
        <Route
          path="/test/:subject"
          element={
            <RequireAuth role="student">
              <TestPage />
            </RequireAuth>
          }
        />

        {/* Library routes - accessible to both teachers and students */}
        <Route
          path="/library"
          element={
            <RequireAuth>
              <Library />
            </RequireAuth>
          }
        />
        <Route
          path="/book/:id"
          element={
            <RequireAuth>
              <BookDetails />
            </RequireAuth>
          }
        />
        <Route
          path="/my-books"
          element={
            <RequireAuth role="student">
              <MyBooks />
            </RequireAuth>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
