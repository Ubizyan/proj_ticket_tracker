import { Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { VerifyPage } from './pages/VerifyPage';
import { TeamsPage } from './pages/TeamsPage';
import { EpicsPage } from './pages/EpicsPage';
import { BoardPage } from './pages/BoardPage';
import { TicketDetailsPage } from './pages/TicketDetailsPage';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/verify" element={<VerifyPage />} />

      {/* Authenticated app shell */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/board" element={<BoardPage />} />
          <Route path="/tickets/new" element={<TicketDetailsPage mode="new" />} />
          <Route path="/tickets/:id" element={<TicketDetailsPage mode="edit" />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/epics" element={<EpicsPage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/board" replace />} />
      <Route path="*" element={<Navigate to="/board" replace />} />
    </Routes>
  );
}
