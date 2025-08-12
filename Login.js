 import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    console.log('Login attempt:', { username, password });

    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', {
        username,
        password,
      }, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 5000,
      });

      console.log('Login response:', response.data);
      const { token, user } = response.data;

      if (token) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        navigate('/dashboard');
      } else {
        throw new Error('No token received from server');
      }
    } catch (err) {
      // Clear log for debugging
      console.error(`Login failed: ${err.message}${err.response ? ` (Status: ${err.response.status}, Message: ${err.response.data?.error || 'No error message'})` : ''}`);

      if (err.response) {
        if (err.response.status === 401) {
          setError('Invalid username or password'); // Consider updating to 'Authentication failed - check server logs' for accuracy
        } else if (err.response.status === 404) {
          setError('Server endpoint not found. Check backend routes.');
        } else if (err.response.status === 500) {
          setError(`Server error: ${err.response.data.error || 'Unknown server error'}`);
        } else {
          setError(`Server error: ${err.response.status}`);
        }
      } else if (err.code === 'ECONNABORTED') {
        setError('Request timed out. Check if the server is running.');
      } else if (err.message === 'Network Error') {
        setError('Cannot connect to server. Is the backend running?');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    }
  };

  return (
    <div className="login-container">
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <div>
          <label>Username:</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div>
          <label>Password:</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {error && <p className="error">{error}</p>}
        <button type="submit">Login</button>
      </form>
    </div>
  );
};

export default Login;