


import axios from "axios";

export const api = axios.create({
  
  baseURL: import.meta.env.VITE_API_URL || "https://mkm-newversion.onrender.com/api",
  withCredentials: true, // MANDATORY for Socket.io and Auth sync
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token"); 
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);