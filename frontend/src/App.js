import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import HighRisk from './pages/HighRisk';
import Predict from './pages/Predict';
import Layout from './components/Layout';
import '@/App.css';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/users" element={<Users />} />
            <Route path="/high-risk" element={<HighRisk />} />
            <Route path="/predict" element={<Predict />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </div>
  );
}

export default App;
