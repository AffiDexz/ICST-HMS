import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import RoleRoute from './components/RoleRoute';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Rooms from './pages/Rooms';
import Complaints from './pages/Complaints';
import Fees from './pages/Fees';
import Notices from './pages/Notices';
import Notifications from './pages/Notifications';
import Reports from './pages/Reports';
import FeeStructure from './pages/FeeStructure';
import Users from './pages/Users';
import Settings from './pages/Settings';
import FeeReminders from './pages/FeeReminders';
import MyProfile from './pages/MyProfile';
import BedAllocation from './pages/BedAllocation';
import Hostels from './pages/Hostels';
import ModulePlaceholder from './pages/ModulePlaceholder';

const STAFF = ['Administrator', 'Warden'];

function Protected({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />

      <Route element={<Protected><Layout /></Protected>}>
        {/* All roles */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/complaints" element={<Complaints />} />
        <Route path="/fees" element={<Fees />} />
        <Route path="/fee-structure" element={<RoleRoute roles={STAFF}><FeeStructure /></RoleRoute>} />
        <Route path="/notices" element={<Notices />} />
        <Route path="/notifications" element={<Notifications />} />

        {/* Student only */}
        <Route path="/profile" element={<RoleRoute roles={['Student']}><MyProfile /></RoleRoute>} />

        {/* Administrator / Warden */}
        <Route path="/students" element={<RoleRoute roles={STAFF}><Students /></RoleRoute>} />
        <Route path="/rooms" element={<RoleRoute roles={STAFF}><Rooms /></RoleRoute>} />
        <Route path="/hostels" element={<RoleRoute roles={STAFF}><Hostels /></RoleRoute>} />
        <Route path="/beds" element={<RoleRoute roles={STAFF}><BedAllocation /></RoleRoute>} />
        <Route path="/attendance" element={<RoleRoute roles={STAFF}><ModulePlaceholder module="attendance" /></RoleRoute>} />
        <Route path="/reports" element={<RoleRoute roles={STAFF}><Reports /></RoleRoute>} />
        <Route path="/settings" element={<RoleRoute roles={STAFF}><Settings /></RoleRoute>} />

        {/* Administrator only */}
        <Route path="/reminders" element={<RoleRoute roles={['Administrator']}><FeeReminders /></RoleRoute>} />
        <Route path="/users" element={<RoleRoute roles={['Administrator']}><Users /></RoleRoute>} />
      </Route>

      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
