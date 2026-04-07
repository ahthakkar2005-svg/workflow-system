import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import SubmitRequest from "./pages/Submit/SubmitRequest";
import Approvals from "./pages/Approvals/Approvals";
import MyRequests from "./pages/MyRequests";
import Workflows from "./pages/Workflows";
import UserManagement from "./pages/admin/UserManagement";
import AuditLogs from "./pages/admin/AuditLogs";
import EmployeeDirectory from "./pages/EmployeeDirectory";
import TeamCalendar from "./pages/TeamCalendar";
import Analytics from "./pages/Analytics";
import HolidayCalendar from "./pages/HolidayCalendar";
import SuggestionsComplaints from "./pages/SuggestionsComplaints";
import ProtectedRoute from "./components/ProtectedRoute";
import SocketProvider from "./components/SocketProvider";

function App() {
  return (
    <BrowserRouter>
      <SocketProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/submit" element={<ProtectedRoute><SubmitRequest /></ProtectedRoute>} />
          <Route path="/approvals" element={<ProtectedRoute><Approvals /></ProtectedRoute>} />
          <Route path="/my-requests" element={<ProtectedRoute><MyRequests /></ProtectedRoute>} />
          <Route path="/workflows" element={<ProtectedRoute><Workflows /></ProtectedRoute>} />
          <Route path="/employees" element={<ProtectedRoute><EmployeeDirectory /></ProtectedRoute>} />
          <Route path="/team-calendar" element={<ProtectedRoute><TeamCalendar /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
          <Route path="/holidays" element={<ProtectedRoute><HolidayCalendar /></ProtectedRoute>} />
          <Route path="/feedback" element={<ProtectedRoute><SuggestionsComplaints /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin/users" element={<ProtectedRoute><UserManagement /></ProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<ProtectedRoute><AuditLogs /></ProtectedRoute>} />
        </Routes>
      </SocketProvider>
    </BrowserRouter>
  );
}

export default App;
