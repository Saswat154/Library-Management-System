import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import {
  FiHome, FiBook, FiGrid, FiFeather, FiUsers, FiInbox,
  FiBookOpen, FiRotateCcw, FiDollarSign, FiCreditCard,
  FiFileText, FiBell, FiActivity, FiSettings, FiUser, FiClock
} from 'react-icons/fi';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

import AdminDashboard from './pages/admin/AdminDashboard';
import Books from './pages/admin/Books';
import Categories from './pages/admin/Categories';
import Authors from './pages/admin/Authors';
import Students from './pages/admin/Students';
import Requests from './pages/admin/Requests';
import IssuedBooks from './pages/admin/IssuedBooks';
import ReturnedBooks from './pages/admin/ReturnedBooks';
import Fines from './pages/admin/Fines';
import Payments from './pages/admin/Payments';
import Reports from './pages/admin/Reports';
import ActivityLogs from './pages/admin/ActivityLogs';
import Settings from './pages/admin/Settings';

import StudentDashboard from './pages/student/StudentDashboard';
import BrowseBooks from './pages/student/BrowseBooks';
import MyRequests from './pages/student/MyRequests';
import MyBorrowedBooks from './pages/student/MyBorrowedBooks';
import MyFines from './pages/student/MyFines';
import BorrowingHistory from './pages/student/BorrowingHistory';
import MyProfile from './pages/student/MyProfile';

import Notifications from './pages/shared/Notifications';

const adminNav = [
  { path: '/admin', label: 'Dashboard', icon: <FiHome />, end: true },
  { path: '/admin/books', label: 'Book Management', icon: <FiBook /> },
  { path: '/admin/categories', label: 'Categories', icon: <FiGrid /> },
  { path: '/admin/authors', label: 'Authors', icon: <FiFeather /> },
  { path: '/admin/students', label: 'Student Management', icon: <FiUsers /> },
  { path: '/admin/requests', label: 'Book Requests', icon: <FiInbox /> },
  { path: '/admin/issued', label: 'Issued Books', icon: <FiBookOpen /> },
  { path: '/admin/returned', label: 'Returned Books', icon: <FiRotateCcw /> },
  { path: '/admin/fines', label: 'Fine Management', icon: <FiDollarSign /> },
  { path: '/admin/payments', label: 'Payments', icon: <FiCreditCard /> },
  { path: '/admin/reports', label: 'Reports', icon: <FiFileText /> },
  { path: '/admin/notifications', label: 'Notifications', icon: <FiBell /> },
  { path: '/admin/logs', label: 'Activity Logs', icon: <FiActivity /> },
  { path: '/admin/settings', label: 'Settings', icon: <FiSettings /> }
];

const studentNav = [
  { path: '/student', label: 'Dashboard', icon: <FiHome />, end: true },
  { path: '/student/books', label: 'Browse Books', icon: <FiBook /> },
  { path: '/student/requests', label: 'My Book Requests', icon: <FiInbox /> },
  { path: '/student/borrowed', label: 'My Borrowed Books', icon: <FiBookOpen /> },
  { path: '/student/fines', label: 'My Fines', icon: <FiDollarSign /> },
  { path: '/student/history', label: 'Borrowing History', icon: <FiClock /> },
  { path: '/student/notifications', label: 'Notifications', icon: <FiBell /> },
  { path: '/student/profile', label: 'My Profile', icon: <FiUser /> }
];

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <DashboardLayout navItems={adminNav} panelTitle="Admin Panel" />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminDashboard />} />
              <Route path="books" element={<Books />} />
              <Route path="categories" element={<Categories />} />
              <Route path="authors" element={<Authors />} />
              <Route path="students" element={<Students />} />
              <Route path="requests" element={<Requests />} />
              <Route path="issued" element={<IssuedBooks />} />
              <Route path="returned" element={<ReturnedBooks />} />
              <Route path="fines" element={<Fines />} />
              <Route path="payments" element={<Payments />} />
              <Route path="reports" element={<Reports />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="logs" element={<ActivityLogs />} />
              <Route path="settings" element={<Settings />} />
            </Route>

            <Route
              path="/student"
              element={
                <ProtectedRoute role="student">
                  <DashboardLayout navItems={studentNav} panelTitle="Student Panel" />
                </ProtectedRoute>
              }
            >
              <Route index element={<StudentDashboard />} />
              <Route path="books" element={<BrowseBooks />} />
              <Route path="requests" element={<MyRequests />} />
              <Route path="borrowed" element={<MyBorrowedBooks />} />
              <Route path="fines" element={<MyFines />} />
              <Route path="history" element={<BorrowingHistory />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="profile" element={<MyProfile />} />
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
