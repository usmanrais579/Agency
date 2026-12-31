import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { Dashboard } from '@/pages/Dashboard';
import { Clients } from '@/pages/Clients';
import { ClientDetails } from '@/pages/ClientDetails';
import { Projects } from '@/pages/Projects';
import { ProjectDetails } from '@/pages/ProjectDetails';
import { Services } from '@/pages/Services';
import { Payments } from '@/pages/Payments';
import { Tasks } from '@/pages/Tasks';
import { Invoices } from '@/pages/Invoices';
import { Files } from '@/pages/Files';
import { Reports } from '@/pages/Reports';
import { Team } from '@/pages/Team';
import { ActivityLogs } from '@/pages/ActivityLogs';
import { Settings } from '@/pages/Settings';
import { Login } from '@/pages/Login';
import { AppProvider } from '@/store/AppContext';
import { AuthProvider } from '@/store/AuthContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Login Route */}
            <Route path="/login" element={<Login />} />

            {/* Protected CRM Application Routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="clients" element={<Clients />} />
              <Route path="clients/:clientId" element={<ClientDetails />} />
              <Route path="projects" element={<Projects />} />
              <Route path="projects/:projectId" element={<ProjectDetails />} />
              <Route path="services" element={<Services />} />
              <Route path="payments" element={<Payments />} />
              <Route path="tasks" element={<Tasks />} />
              <Route path="invoices" element={<Invoices />} />
              <Route path="files" element={<Files />} />
              <Route 
                path="reports" 
                element={
                  <ProtectedRoute allowedRoles={['Admin', 'Accountant']}>
                    <Reports />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="team" 
                element={
                  <ProtectedRoute allowedRoles={['Admin', 'Project Manager']}>
                    <Team />
                  </ProtectedRoute>
                } 
              />
              <Route path="activity-logs" element={<ActivityLogs />} />
              <Route 
                path="settings" 
                element={
                  <ProtectedRoute allowedRoles={['Admin']}>
                    <Settings />
                  </ProtectedRoute>
                } 
              />
            </Route>

            {/* Fallback to root */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
