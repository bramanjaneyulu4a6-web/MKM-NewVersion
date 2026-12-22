

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster, toast } from 'react-hot-toast'; // Import toast
import { io } from "socket.io-client";
import { jwtDecode } from "jwt-decode";
import  ClientStore  from './components/ClientStore';
import Login from './pages/Login'; 
import RefreshButton from "./components/RefreshButton";
import ProductLedger from "./components/ProductLedger";

// Socket configuration
export const socket = io("http://localhost:5000", {
  withCredentials: true, 
  autoConnect: false,
  transports: ['polling', 'websocket']
});

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function App() {
  useEffect(() => {
    const token = localStorage.getItem('token');
    
    if (token) {
      try {
        const user = jwtDecode(token);
        
        if (user && (user.godownId || user.role === 'admin')) {
          // 1. Establish connection
          socket.connect(); 

          socket.on("connect", () => {
            console.log("Connected to Socket Server");
            if (user.godownId) socket.emit("join-godown", user.godownId);
            if (user.role === 'admin') socket.emit("join-admin");
          });

          // 2. Global Listeners for Notifications
          socket.on("low_stock_alert", (data) => {
            toast.error(data.payload.message || "Low Stock Alert!", {
              duration: 5000,
              icon: '⚠️',
              style: {
                borderRadius: '10px',
                background: '#333',
                color: '#fff',
                fontWeight: 'bold'
              }
            });
          });

          socket.on("request_approved", (data) => {
            toast.success("Inventory request approved! Stock updated.", {
              duration: 4000,
              icon: '✅'
            });
            // Note: If you want to refresh data automatically on specific pages, 
            // you might want to use a state management tool or a custom event.
          });

          socket.on("request_rejected", (data) => {
            toast.error("Your inventory request was rejected.", {
              icon: '❌'
            });
          });
        }
      } catch (error) {
        console.error("Auth/Socket Error:", error);
        localStorage.removeItem('token');
      }
    }

    // Cleanup on unmount or token change
    return () => {
      socket.off("connect");
      socket.off("low_stock_alert");
      socket.off("request_approved");
      socket.off("request_rejected");
      socket.disconnect();
    };
  }, []);

  return (
   <Router>
  <Toaster
    position="top-center"
    toastOptions={{
      style: {
        fontFamily: 'sans-serif',
        fontSize: '14px',
      }
    }}
  />

  <Routes>
    <Route path="/login" element={<Login />} />

    <Route
  path="/"
  element={
    <ProtectedRoute>
      <ClientStore />
    </ProtectedRoute>
  }
/>

<Route
  path="/product-ledger"
  element={
    <ProtectedRoute>
      <ProductLedger />
    </ProtectedRoute>
  }
/>

    <Route path="*" element={<Navigate to="/" />} />
  </Routes>

  <RefreshButton />

</Router>
  );
}

export default App;