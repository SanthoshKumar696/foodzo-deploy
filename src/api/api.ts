import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
  type RawAxiosRequestHeaders,
} from "axios";

// Define your API base URLs
export const API_BASE_URLS = {
  userManagement:
   "https://foodzoaiusermanagementmultiennenttesting-bmc3bbgbaeephqc4.eastus2-01.azurewebsites.net/api",
  menuManagement:
    "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  LoginAuth:
    "https://foodzoaiusermanagementmultiennenttesting-bmc3bbgbaeephqc4.eastus2-01.azurewebsites.net/api",
  roleAuth:
    "https://foodzoaiusermanagementmultiennenttesting-bmc3bbgbaeephqc4.eastus2-01.azurewebsites.net/api/Role",
  permissionAuth:
   "https://foodzoaiusermanagementmultiennenttesting-bmc3bbgbaeephqc4.eastus2-01.azurewebsites.net/api",
  orders:
    "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  customerApi:
    "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  kotApi:
     "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  reports:
     "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  inventory:
   "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  tables:
   "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  kitchenDashboard:
    "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
  notifications:
   "https://azurewebapiuserpos-hnazbtaufyeeevgh.eastus2-01.azurewebsites.net/api",
};
 

// Configuration constants
const DEFAULT_TIMEOUT = 15000;
const MAX_RETRIES = 1;
const RETRY_DELAY = 2000;

// Type definitions
interface FailedRequest {
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
  config: AxiosRequestConfig;
}

interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  _retryCount?: number;
}

// Auth token management
let isRefreshing = false;
const failedRequests: FailedRequest[] = [];

// Token and CompanyId management
export const getAuthToken = (): string | null => {
  return localStorage.getItem("authToken");
};

export const getCompanyId = (): string | null => {
  return localStorage.getItem("companyId");
};

export const setAuthToken = (token: string): void => {
  localStorage.setItem("authToken", token);
};

export const setCompanyId = (companyId: string): void => {
  localStorage.setItem("companyId", companyId);
};

export const removeAuthToken = (): void => {
  localStorage.removeItem("authToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("userData");
  localStorage.removeItem("companyId");
};

export const getRefreshToken = (): string | null => {
  return localStorage.getItem("refreshToken");
};

export const setRefreshToken = (token: string): void => {
  localStorage.setItem("refreshToken", token);
};

export const getAuthHeaders = (): RawAxiosRequestHeaders => {
  const token = getAuthToken();
  const companyId = getCompanyId();
  const headers: RawAxiosRequestHeaders = {};

  if (token) {
    const cleanToken = token.startsWith("Bearer ") ? token.substring(7) : token;
    headers["Authorization"] = `Bearer ${cleanToken}`;
  }

  if (companyId) {
    headers["X-Company-Id"] = companyId;
  }

  return headers;
};

// Check if error is authentication related (should trigger logout)
const isAuthenticationError = (
  error: AxiosError,
  config: AxiosRequestConfig,
): boolean => {
  const status = error.response?.status;
  const url = config.url || "";
  const errorData = error.response?.data as any;

  // Always treat 401 as authentication error for non-public endpoints
  if (status === 401) {
    // Check if it's a public endpoint that shouldn't trigger logout
    const publicEndpoints = [
      "/User/Login",
      "/User/Register",
      "/User/ForgotPassword",
      "/User/ResetPassword",
      "/Public/",
    ];

    const isPublicEndpoint = publicEndpoints.some((endpoint) =>
      url.includes(endpoint),
    );

    // If it's not a public endpoint, treat it as authentication error
    if (!isPublicEndpoint) {
      return true;
    }
  }

  // Check for specific token-related error messages
  const tokenErrorMessages = [
    "token expired",
    "invalid token",
    "token not found",
    "unauthorized token",
    "token validation failed",
    "jwt expired",
    "invalid signature",
    "authentication failed",
  ];

  const errorMessage = (errorData?.message || errorData?.error || "")
    .toString()
    .toLowerCase();
  const hasTokenError = tokenErrorMessages.some((msg) =>
    errorMessage.includes(msg),
  );

  if (hasTokenError) {
    return true;
  }

  return false;
};

const shouldRetry = (error: AxiosError): boolean => {
  // Don't retry auth errors
  if (error.response?.status === 401 || error.response?.status === 403) {
    return false;
  }

  return !!(
    (
      error.code === "ECONNABORTED" || // Timeout
      error.code === "ECONNREFUSED" || // Connection refused
      (!error.response && error.code !== "ENOTFOUND") || // Network error (but not DNS issues)
      error.response?.status === 429 || // Rate limiting
      (error.response?.status &&
        error.response.status >= 500 &&
        error.response.status !== 503)
    ) // Server errors except service unavailable
  );
};

const getDelay = (retryCount: number): number => {
  return RETRY_DELAY * Math.pow(2, retryCount); // Exponential backoff
};

const getUserFriendlyErrorMessage = (error: AxiosError): string => {
  const status = error.response?.status;
  const data = error.response?.data as any;

  switch (status) {
    case 400:
      return data?.message || "Invalid request. Please check your input.";
    case 401:
      return "Access denied. You may not have permission for this action.";
    case 403:
      return "Forbidden. You don't have permission to perform this action.";
    case 404:
      return "The requested resource was not found.";
    case 409:
      return (
        data?.message || "Conflict. The resource already exists or is in use."
      );
    case 422:
      return data?.message || "Validation failed. Please check your input.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    case 500:
      return "Server error. Please try again later.";
    case 502:
    case 503:
    case 504:
      return "Service temporarily unavailable. Please try again later.";
    default:
      if (error.code === "ECONNABORTED") {
        return "Request timed out. Please check your connection and try again.";
      }
      if (error.code === "ERR_NETWORK") {
        return "Network error. Please check your connection.";
      }
      return data?.message || error.message || "An unexpected error occurred.";
  }
};

const processFailedRequests = (token: string | null, error?: any): void => {
  failedRequests.forEach(({ config, resolve, reject }) => {
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
      resolve(axios(config));
    } else {
      reject(error || new Error("Token refresh failed"));
    }
  });
  failedRequests.length = 0;
};

// Create axios instances with proper configuration
const createApiInstance = (
  baseURL: string,
  headers?: RawAxiosRequestHeaders,
): AxiosInstance => {
  const instance = axios.create({
    baseURL,
    timeout: DEFAULT_TIMEOUT,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  // Add request interceptor to include auth token
  instance.interceptors.request.use(
    (config: InternalAxiosRequestConfig) => {
      // Get auth token
      const token = getAuthToken();

      // Get company ID
      const companyId = getCompanyId();

      // Set Authorization header if token exists
      if (token) {
        const cleanToken = token.startsWith("Bearer ")
          ? token.substring(7)
          : token;
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${cleanToken}`;
      }

      // ALWAYS set X-Company-Id header if companyId exists (for multi-tenant)
      if (companyId) {
        config.headers = config.headers || {};
        config.headers["X-Company-Id"] = companyId;
      }

      // Add retry count to config (we'll cast it)
      const extendedConfig = config as ExtendedAxiosRequestConfig;
      extendedConfig._retryCount = (extendedConfig._retryCount || 0) as number;

      console.log(
        `🚀 API Request: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`,
        {
          headers: {
            ...config.headers,
            Authorization: config.headers?.Authorization
              ? "[HIDDEN]"
              : undefined,
            "X-Company-Id": config.headers?.["X-Company-Id"] || "Not Set",
          },
          data: config.data,
        },
      );

      return config;
    },
    (error: AxiosError) => {
      console.error("❌ Request interceptor error:", error);
      return Promise.reject(error);
    },
  );

  // Add response interceptor for error handling and token refresh
  instance.interceptors.response.use(
    (response: AxiosResponse) => {
      console.log(
        `✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`,
        {
          status: response.status,
          companyId: response.config.headers?.["X-Company-Id"],
          data: response.data,
        },
      );
      return response;
    },
    async (error: AxiosError) => {
      const originalRequest = error.config as ExtendedAxiosRequestConfig & {
        _retry?: boolean;
      };

      console.error(
        `❌ API Error: ${originalRequest.method?.toUpperCase()} ${originalRequest.url}`,
        {
          status: error.response?.status,
          companyId: originalRequest.headers?.["X-Company-Id"],
          message: (error.response?.data as any)?.message || error.message,
          data: error.response?.data,
        },
      );

      // Handle 401 Unauthorized - but be selective about when to logout
      if (error.response?.status === 401 && !originalRequest._retry) {
        // Check if this is actually an authentication error that requires logout
        if (isAuthenticationError(error, originalRequest)) {
          console.log(
            "🔐 Authentication error detected, attempting token refresh...",
          );

          if (isRefreshing) {
            return new Promise((resolve, reject) => {
              failedRequests.push({ config: originalRequest, resolve, reject });
            });
          }

          originalRequest._retry = true;
          isRefreshing = true;

          try {
            const refreshToken = getRefreshToken();
            if (!refreshToken) {
              throw new Error("No refresh token available");
            }

            console.log("🔄 Attempting to refresh token...");
            const response = await axios.post(
              "/User/refresh-token",
              { refreshToken },
              {
                baseURL: API_BASE_URLS.LoginAuth,
                headers: {
                  "X-API-KEY": API_KEYS.LoginAuth,
                },
              },
            );

            const { token: newToken, refreshToken: newRefreshToken } =
              response.data;

            setAuthToken(newToken);
            if (newRefreshToken) {
              setRefreshToken(newRefreshToken);
            }

            originalRequest.headers = {
              ...originalRequest.headers,
              Authorization: `Bearer ${newToken}`,
            };

            processFailedRequests(newToken);
            console.log(
              "✅ Token refreshed successfully, retrying original request...",
            );
            return instance(originalRequest);
          } catch (refreshError) {
            console.error("❌ Token refresh failed:", refreshError);
            processFailedRequests(null, refreshError);

            // Only logout if refresh actually failed
            removeAuthToken();

            // Only redirect if not already on login page
            if (
              typeof window !== "undefined" &&
              window.location.pathname !== "/login"
            ) {
              window.location.href = "/login";
            }

            return Promise.reject(refreshError);
          } finally {
            isRefreshing = false;
          }
        } else {
          // This is a permission error or other 401, not an auth error
          console.warn(
            "⚠️ Permission denied or API access error (not logging out):",
            {
              url: originalRequest.url,
              message: (error.response?.data as any)?.message || error.message,
            },
          );

          // Don't logout, just reject with a user-friendly error
          const enhancedError = {
            ...error,
            isPermissionError: true,
            userMessage:
              "You don't have permission to perform this action or the service is temporarily unavailable.",
          };
          return Promise.reject(enhancedError);
        }
      }

      // Handle retry logic for network errors (but not auth errors)
      if (
        shouldRetry(error) &&
        ((originalRequest as ExtendedAxiosRequestConfig)._retryCount || 0) <
          MAX_RETRIES
      ) {
        const retryCount =
          ((originalRequest as ExtendedAxiosRequestConfig)._retryCount || 0) +
          1;
        const delay = getDelay(retryCount);

        console.log(
          `🔄 Retrying request (${retryCount}/${MAX_RETRIES}) after ${delay}ms...`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));

        // Create new config with retry count
        const retryConfig: ExtendedAxiosRequestConfig = {
          ...originalRequest,
          _retryCount: retryCount,
        };

        return instance(retryConfig);
      }

      // Add user-friendly error messages
      const enhancedError = {
        ...error,
        userMessage: getUserFriendlyErrorMessage(error),
      };

      return Promise.reject(enhancedError);
    },
  );

  return instance;
};

const API_KEYS = {
  LoginAuth: "duWXstDiceN28uWJ504x+fBIrD6T/4ZUHn/wn49VKao=",
};

// Create API instances
export const userApi = createApiInstance(API_BASE_URLS.userManagement, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const menuApi = createApiInstance(API_BASE_URLS.menuManagement, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const LoginAuth = createApiInstance(API_BASE_URLS.LoginAuth, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const roleApi = createApiInstance(API_BASE_URLS.roleAuth, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const permissionApi = createApiInstance(API_BASE_URLS.permissionAuth, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const ordersApi = createApiInstance(API_BASE_URLS.orders, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const customerApi = createApiInstance(API_BASE_URLS.customerApi, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const kotApi = createApiInstance(API_BASE_URLS.kotApi, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const reportsApi = createApiInstance(API_BASE_URLS.reports, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const tableApi = createApiInstance(API_BASE_URLS.tables, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const notificationApi = createApiInstance(API_BASE_URLS.notifications, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const inventoryApi = createApiInstance(API_BASE_URLS.inventory, {
  "X-API-KEY": API_KEYS.LoginAuth,
});
export const kitchenDashboardApi = createApiInstance(
  API_BASE_URLS.kitchenDashboard,
  {
    "X-API-KEY": API_KEYS.LoginAuth,
  },
);

// Enhanced API service with better error handling
export const useApi = () => {
  const request = async (config: AxiosRequestConfig): Promise<any> => {
    try {
      const token = getAuthToken();
      const companyId = getCompanyId();

      // Create a new headers object with proper typing
      const headers: RawAxiosRequestHeaders = {
        "X-API-KEY": API_KEYS.LoginAuth,
      };

      // Add Authorization header if token exists
      if (token) {
        const cleanToken = token.startsWith("Bearer ")
          ? token.substring(7)
          : token;
        headers["Authorization"] = `Bearer ${cleanToken}`;
      }

      // ALWAYS add X-Company-Id header if companyId exists
      if (companyId) {
        headers["X-Company-Id"] = companyId;
      }

      // Merge with config headers
      const mergedHeaders = {
        ...headers,
        ...config.headers,
      };

      // Create enhanced config without _retryCount in the base config
      const enhancedConfig = {
        ...config,
        headers: mergedHeaders,
      };

      // Cast to ExtendedAxiosRequestConfig for _retryCount
      const extendedConfig = enhancedConfig as ExtendedAxiosRequestConfig;
      extendedConfig._retryCount = 0;

      const response = await axios(extendedConfig);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error("API request failed:", {
          url: error.config?.url,
          method: error.config?.method,
          companyId: error.config?.headers?.["X-Company-Id"],
          status: error.response?.status,
          message: error.message,
          data: error.response?.data,
        });

        // Only logout for actual authentication errors
        if (
          error.response?.status === 401 &&
          isAuthenticationError(error, error.config || {})
        ) {
          removeAuthToken();
          if (
            typeof window !== "undefined" &&
            window.location.pathname !== "/login"
          ) {
            window.location.href = "/login";
          }
        }

        if (error.response?.data) {
          throw error.response.data;
        }
      }
      throw error;
    }
  };

  return {
    get: (url: string, config?: AxiosRequestConfig) =>
      request({ method: "get", url, ...config }),
    post: (url: string, data?: any, config?: AxiosRequestConfig) =>
      request({ method: "post", url, data, ...config }),
    put: (url: string, data?: any, config?: AxiosRequestConfig) =>
      request({ method: "put", url, data, ...config }),
    delete: (url: string, config?: AxiosRequestConfig) =>
      request({ method: "delete", url, ...config }),
    patch: (url: string, data?: any, config?: AxiosRequestConfig) =>
      request({ method: "patch", url, data, ...config }),
    setAuthTokens: (
      token: string,
      refreshToken?: string,
      companyId?: string,
    ) => {
      setAuthToken(token);
      if (refreshToken) {
        setRefreshToken(refreshToken);
      }
      if (companyId) {
        setCompanyId(companyId);
      }
    },
    clearAuthTokens: () => {
      removeAuthToken();
    },
    getAuthHeaders: () => getAuthHeaders(),
  };
};

// Export everything in one clean export object
export default {
  userApi,
  menuApi,
  LoginAuth,
  roleApi,
  permissionApi,
  ordersApi,
  customerApi,
  reportsApi,
  inventoryApi,
  tableApi,
  kitchenDashboardApi,
  notificationApi,
  useApi,
  getAuthToken,
  setAuthToken,
  getCompanyId,
  setCompanyId,
  removeAuthToken,
  getRefreshToken,
  setRefreshToken,
  getAuthHeaders,
};
