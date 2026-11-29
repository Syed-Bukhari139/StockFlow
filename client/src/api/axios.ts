import axios from "axios";

// Central Axios configuration for StockFlow API
const api = axios.create({
  // Read API URL from environment variable.
  // Use localhost as the fallback for local development.
  baseURL:
    import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",

  // Default request headers
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach JWT token to API requests
api.interceptors.request.use(
  (config) => {
    // Retrieve token from browser local storage
    const token = localStorage.getItem("token");

    // Attach token if available
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

export default api;

