import axios from "axios";

/** Semua halaman admin berawalan ini. Sesuaikan jika route admin-mu berbeda. */
const ADMIN_PATH = "/adminbma";
const ADMIN_LOGIN_PATH = `${ADMIN_PATH}/login`;

const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = document.cookie
      .split("; ")
      .find((row) => row.startsWith("token="))
      ?.split("=")[1];

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined") {
      const status = error.response?.status;
      const url = error.config?.url ?? "";
      const path = window.location.pathname;

      /**
       * Aturan 401:
       * - /adminbma/login : request login itu sendiri -> abaikan
       * - /adminbma/me    : pengecekan auth di halaman publik (view-only jika 401) -> abaikan
       * - Selain itu: token tidak valid/kedaluwarsa -> hapus cookie token.
       *   Redirect ke login HANYA jika pengguna sedang berada di halaman admin.
       *   Di halaman publik tidak ada redirect; admin membuka URL login sendiri.
       */
      const isLoginRequest = url.includes("/adminbma/login");
      const isAuthCheck = url.includes("/adminbma/me");
      const inAdminArea =
        path.startsWith(ADMIN_PATH) && path !== ADMIN_LOGIN_PATH;

      if (status === 401 && !isLoginRequest && !isAuthCheck) {
        document.cookie = "token=; Path=/; Max-Age=0; SameSite=Lax";
        if (inAdminArea) {
          window.location.href = ADMIN_LOGIN_PATH;
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;