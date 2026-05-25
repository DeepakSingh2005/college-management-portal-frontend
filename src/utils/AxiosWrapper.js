import axios from "axios";
import { baseApiURL } from "../baseUrl";

const axiosWrapper = axios.create({
  baseURL: baseApiURL(),
  timeout: 60000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

const isBrowser = typeof window !== "undefined";

// Request interceptor to add auth token to all requests
axiosWrapper.interceptors.request.use(
  (config) => {
    const token = isBrowser ? localStorage.getItem("userToken") : null;

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
axiosWrapper.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.data?.message === "Invalid or expired token" &&
      error.response?.data?.success === false &&
      error.response?.data?.data === null &&
      isBrowser
    ) {
      localStorage.clear();
      window.location.href = "/";
    }

    // Handle network errors
    if (!error.response) {
      console.error(
        "Network Error:",
        error.message,
        "Base URL:",
        axiosWrapper.defaults.baseURL
      );
    }

    return Promise.reject(error);
  }
);

export default axiosWrapper;
