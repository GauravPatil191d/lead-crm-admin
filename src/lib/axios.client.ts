
import axios from "axios";

const AxiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

AxiosClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error) && process.env.NODE_ENV !== "production") {
      console.error("[API request failed]", {
        method: error.config?.method?.toUpperCase(),
        endpoint: error.config?.url?.split("?")[0],
        status: error.response?.status,
        code: error.code,
        message: error.message,
      });
    }

    return Promise.reject(error);
  },
);

export default AxiosClient;
