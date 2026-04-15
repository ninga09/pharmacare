import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import MainLayout from './components/layout/MainLayout'
import LoginPage from './pages/auth/LoginPage'
import Dashboard from './pages/Dashboard'
import PatientsPage from './pages/patients/PatientsPage'
import NewPatientPage from './pages/patients/NewPatientPage'
import PatientDetailPage from './pages/patients/PatientDetailPage'
import AppointmentsPage from './pages/appointments/AppointmentsPage'
import PaymentsPage from './pages/finances/PaymentsPage'
import InvoicesPage from './pages/finances/InvoicesPage'
import FinancesPage from './pages/finances/FinancesPage'
import WaitingRoomPage from './pages/waiting-room/WaitingRoomPage'
import TreatmentsPage from './pages/treatments/TreatmentsPage'
import SettingsPage from './pages/SettingsPage'
import StatisticsPage from './pages/StatisticsPage'
import ETimsConfigPage from './pages/finances/ETimsConfigPage'
import SupportPage from './pages/SupportPage'
import PermissionGuard from './components/auth/PermissionGuard'
import BackupPage from './pages/admin/BackupPage'
import { ShieldCheck } from 'lucide-react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from 'sonner'

function App() {
    const { isAuthenticated } = useAuthStore()

    return (
        <TooltipProvider>
            <Toaster position="top-right" richColors />
            <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
                <Routes>
                    <Route path="/login" element={!isAuthenticated ? <LoginPage /> : <Navigate to="/" />} />

                    <Route element={isAuthenticated ? <MainLayout /> : <Navigate to="/login" />}>
                        <Route path="/" element={<PermissionGuard permission="can_access_dashboard"><Dashboard /></PermissionGuard>} />

                        {/* Patients Module */}
                        <Route path="/patients" element={<PermissionGuard permission="can_access_patients"><PatientsPage /></PermissionGuard>} />
                        <Route path="/patients/new" element={<PermissionGuard permission="can_access_patients"><NewPatientPage /></PermissionGuard>} />
                        <Route path="/patients/:id" element={<PermissionGuard permission="can_access_patient_details"><PatientDetailPage /></PermissionGuard>} />

                        <Route path="/appointments" element={<PermissionGuard permission="can_access_appointments"><AppointmentsPage /></PermissionGuard>} />
                        <Route path="/waiting-room" element={<PermissionGuard permission="can_access_waiting_room"><WaitingRoomPage /></PermissionGuard>} />
                        <Route path="/treatments" element={<PermissionGuard permission="can_access_treatments"><TreatmentsPage /></PermissionGuard>} />
                        <Route path="/payments" element={<PermissionGuard permission="can_access_payments"><PaymentsPage /></PermissionGuard>} />
                        <Route path="/admin/finances" element={<PermissionGuard permission="can_access_finances"><FinancesPage /></PermissionGuard>} />
                        <Route path="/invoices" element={<PermissionGuard permission="can_access_invoices"><InvoicesPage /></PermissionGuard>} />
                        <Route path="/statistics" element={<PermissionGuard permission="can_access_statistics"><StatisticsPage /></PermissionGuard>} />
                        <Route path="/settings" element={<PermissionGuard permission="can_access_settings"><SettingsPage /></PermissionGuard>} />
                        <Route path="/kra" element={<PermissionGuard permission="can_access_kra"><ETimsConfigPage /></PermissionGuard>} />
                        <Route path="/backup" element={<PermissionGuard permission="can_access_backup"><BackupPage /></PermissionGuard>} />
                        <Route path="/support" element={<PermissionGuard permission="can_access_support"><SupportPage /></PermissionGuard>} />
                    </Route>
                </Routes>
            </Router>
        </TooltipProvider>
    )
}

export default App
