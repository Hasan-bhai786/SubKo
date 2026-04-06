import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Login from './pages/Login';
import ReviewSubmissions from './pages/ReviewSubmissions';
import ManualCredit from './pages/ManualCredit';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('adminToken'));

  const handleLogin = (newToken) => {
    localStorage.setItem('adminToken', newToken);
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setToken(null);
  };

  return (
    <Router>
      {token && (
        <div style={{ padding: '20px', background: '#ccc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <h1 style={{ margin: 0 }}>Admin Dashboard</h1>
            <nav style={{ display: 'flex', gap: '15px' }}>
              <Link to="/" style={{ textDecoration: 'none', color: '#000', fontWeight: 'bold' }}>Review Submissions</Link>
              <Link to="/credit" style={{ textDecoration: 'none', color: '#000', fontWeight: 'bold' }}>Manual Credit</Link>
            </nav>
          </div>
          <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#fff', border: '1px solid #999', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Logout</button>
        </div>
      )}
      <Routes>
        <Route path="/login" element={!token ? <Login onLogin={handleLogin} /> : <Navigate to="/" />} />
        <Route path="/" element={token ? <ReviewSubmissions /> : <Navigate to="/login" />} />
        <Route path="/credit" element={token ? <ManualCredit /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}
