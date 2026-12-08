import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { DashboardProvider } from './context/DashboardContext';
import BookAppointmentPage from './pages/BookAppointmentPage';
import LoginPage from './pages/LoginPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

export default function App() {
  return (
    <AuthProvider>
      <DashboardProvider>
        <BrowserRouter>
          <DashboardLayout>
            <Routes>
              <Route path="/" element={<LoginPage />} />

              <Route
                path="/book"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <BookAppointmentPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-appointments"
                element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <MyAppointmentsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/doctor"
                element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <Suspense
                      fallback={
                        <div className="state-box">Loading Doctor Panel...</div>
                      }
                    >
                      <DoctorPanel section="overview" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/doctor/appointments"
                element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <Suspense
                      fallback={
                        <div className="state-box">Loading Doctor Panel...</div>
                      }
                    >
                      <DoctorPanel section="appointments" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/doctor/availability"
                element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <Suspense
                      fallback={
                        <div className="state-box">Loading Doctor Panel...</div>
                      }
                    >
                      <DoctorPanel section="availability" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Suspense
                      fallback={
                        <div className="state-box">
                          Loading Admin Dashboard...
                        </div>
                      }
                    >
                      <AdminDashboard section="overview" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/doctors"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Suspense
                      fallback={
                        <div className="state-box">
                          Loading Admin Dashboard...
                        </div>
                      }
                    >
                      <AdminDashboard section="doctors" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/patients"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Suspense
                      fallback={
                        <div className="state-box">
                          Loading Admin Dashboard...
                        </div>
                      }
                    >
                      <AdminDashboard section="patients" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/appointments"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Suspense
                      fallback={
                        <div className="state-box">
                          Loading Admin Dashboard...
                        </div>
                      }
                    >
                      <AdminDashboard section="appointments" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/availability"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Suspense
                      fallback={
                        <div className="state-box">
                          Loading Admin Dashboard...
                        </div>
                      }
                    >
                      <AdminDashboard section="availability" />
                    </Suspense>
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </DashboardLayout>
        </BrowserRouter>
      </DashboardProvider>
    </AuthProvider>
  );
}
