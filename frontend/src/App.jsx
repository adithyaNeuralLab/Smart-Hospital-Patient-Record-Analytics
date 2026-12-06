import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetails from './pages/PatientDetails';
import Doctors from './pages/Doctors';
import MedicalRecords from './pages/MedicalRecords';
import Admissions from './pages/Admissions';
import Laboratory from './pages/Laboratory';
import Prescriptions from './pages/Prescriptions';
import Appointments from './pages/Appointments';
import Billing from './pages/Billing';
import Analytics from './pages/Analytics';
import NotFound from './pages/NotFound';

const ProtectedRoute = ({ children, staffOnly = false }) => {
  const { user, isStaff } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (staffOnly && !isStaff) {
    return <Navigate to="/" replace />;
  }
  return children;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="patients" element={<Patients />} />
        <Route path="patients/:id" element={<PatientDetails />} />
        <Route
          path="doctors"
          element={
            <ProtectedRoute staffOnly>
              <Doctors />
            </ProtectedRoute>
          }
        />
        <Route path="appointments" element={<Appointments />} />
        <Route path="medical-records" element={<MedicalRecords />} />
        <Route
          path="admissions"
          element={
            <ProtectedRoute staffOnly>
              <Admissions />
            </ProtectedRoute>
          }
        />
        <Route path="laboratory" element={<Laboratory />} />
        <Route path="prescriptions" element={<Prescriptions />} />
        <Route path="billing" element={<Billing />} />
        <Route
          path="analytics"
          element={
            <ProtectedRoute staffOnly>
              <Analytics />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
