 import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, Navigate } from 'react-router-dom';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        console.log('Token:', token); // Debug token
        if (!token) {
          setError('Please log in to access the dashboard');
          return;
        }
        const response = await axios.get('http://localhost:5000/api/users/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(response.data);
      } catch (err) {
        console.error('Error fetching user data:', err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          setError('Session expired. Please log in again.');
          navigate('/login');
        } else if (err.response?.status === 404) {
          setError('User not found. Please contact support.');
        } else {
          setError('Failed to load dashboard. Please try again.');
        }
      }
    };
    fetchUser();
  }, [navigate]);

  if (error && error.includes('log in')) {
    return <Navigate to="/login" replace />;
  }

  if (error) {
    return (
      <div className="p-4 text-red-500">
        {error}
        {error.includes('try again') && (
          <button
            className="ml-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!user) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold">Welcome, {user.username}</h1>
      <p>Role: {user.role}</p>
      {user.expertise && <p>Expertise: {user.expertise}</p>}
      {user.availability && <p>Availability: {user.availability}</p>}
      <div className="mt-4">
        <button
          className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600"
          onClick={() => navigate('/projects')}
        >
          View Projects
        </button>
      </div>
    </div>
  );
};

export default Dashboard;