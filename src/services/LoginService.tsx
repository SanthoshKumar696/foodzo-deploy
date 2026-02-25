import {
  LoginAuth,
  setAuthToken,
  removeAuthToken,
  setCompanyId,
} from "../api/api.js";

interface User {
  id: number;
  organizationId: number;
  username: string;
  email: string;
  emailVerifiedAt: string | null;
  firstName: string;
  lastName: string;
  phone: string;
  avatarUrl: string;
  roleIds: number[];
  roles: string[];
  permissionIds: number[];
  permissions: string[];
  status: string;
  companyId?: string;
}

interface AuthResponse {
  user: User;
  token: string;
  refreshToken?: string;
  apiKey?: string;
  companyId?: string;
}

interface RegisterData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
}

interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
  statusCode?: number;
  isNetworkError?: boolean;
  isTimeoutError?: boolean;
}

// Configuration constants
const API_TIMEOUT = 15000; // 15 seconds
const MAX_RETRIES = 2;
const RETRY_DELAY = 1000; // 1 second

// Store API key in memory
let apiKey: string | null = null;

const transformUserData = (userData: any): User => ({
  id: userData.id,
  organizationId: userData.organizationId,
  username: userData.username,
  email: userData.email,
  emailVerifiedAt: userData.emailVerifiedAt,
  firstName: userData.firstName,
  lastName: userData.lastName,
  phone: userData.phone,
  avatarUrl: userData.avatarUrl,
  roleIds: userData.roleIds || [],
  roles: userData.roles || [],
  permissionIds: userData.permissionIds || [],
  permissions: userData.permissions || [],
  status: userData.status,
  companyId: userData.companyId || userData.tenantId, // Add companyId to transformed user
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const handleApiError = (error: any, context: string): never => {
  let errorMessage = `${context} failed`;
  let errors: Record<string, string[]> | undefined;
  let statusCode: number | undefined;
  let isNetworkError = false;
  let isTimeoutError = false;

  if (error.code === "ECONNABORTED") {
    errorMessage = "Request timed out. Please check your network connection.";
    isTimeoutError = true;
    isNetworkError = true;
  } else if (
    error.code === "ERR_NETWORK" ||
    error.message === "Network Error"
  ) {
    errorMessage =
      "Cannot connect to server. Please check your network connection.";
    isNetworkError = true;
  } else if (error.response) {
    statusCode = error.response.status;
    errorMessage = error.response.data?.message || errorMessage;
    errors = error.response.data?.errors;

    if (statusCode === 400 && errors) {
      errorMessage =
        "Validation failed: " + Object.values(errors).flat().join(", ");
    }
  } else if (error.request) {
    errorMessage =
      "No response from server. The server may be down or not reachable.";
    isNetworkError = true;
  } else {
    errorMessage = error.message || errorMessage;
  }

  console.error(`${context} error:`, {
    message: errorMessage,
    errors,
    statusCode,
    isNetworkError,
    isTimeoutError,
    originalError: error,
  });

  const apiError: ApiError = {
    message: errorMessage,
    ...(errors && { errors }),
    ...(statusCode && { statusCode }),
    ...(isNetworkError && { isNetworkError }),
    ...(isTimeoutError && { isTimeoutError }),
  };

  throw apiError;
};

export const setApiKey = (key: string): void => {
  apiKey = key;
  LoginAuth.defaults.headers.common["X-API-KEY"] = key;
};

export const login = async (
  username: string,
  password: string,
  retries = MAX_RETRIES
): Promise<AuthResponse> => {
  try {
    console.log(
      `Attempting login (${MAX_RETRIES - retries + 1}/${MAX_RETRIES + 1})`
    );

    const response = await LoginAuth.post<any>(
      "/User/Login",
      {
        usernameOrEmail: username,
        password,
      },
      {
        headers: {
          ...(apiKey && { "X-API-KEY": apiKey }),
        },
        timeout: API_TIMEOUT,
      }
    );

    console.log("Login response received:", response.data);

    if (!response.data?.user || !response.data?.token?.accessToken) {
      throw new Error("Invalid response format from server");
    }

    // Extract the actual token from the nested structure
    const accessToken = response.data.token.accessToken;
    const refreshToken = response.data.token.refreshToken;

    // Extract companyId - check multiple possible locations
    const companyId =
      response.data.user.companyId ||
      response.data.companyId ||
      response.data.user.tenantId ||
      response.data.user.organizationId?.toString();

    const tokenToStore = accessToken.startsWith("Bearer ")
      ? accessToken.substring(7)
      : accessToken;
    setAuthToken(tokenToStore);

    // Save companyId to localStorage if it exists
    if (companyId) {
      setCompanyId(companyId);
    }

    if (refreshToken) {
      localStorage.setItem("refreshToken", refreshToken);
    }

    if (response.data.apiKey) {
      setApiKey(response.data.apiKey);
    }

    console.log("Auth token and companyId stored successfully", {
      companyId,
      hasCompanyId: !!companyId,
    });

    return {
      user: transformUserData(response.data.user),
      token: tokenToStore, // Return clean token without Bearer prefix
      refreshToken: refreshToken,
      apiKey: response.data.apiKey,
      companyId: companyId,
    };
  } catch (error: unknown) {
    if (
      retries > 0 &&
      error instanceof Error &&
      (error.message.includes("ECONNABORTED") ||
        error.message.includes("ERR_NETWORK"))
    ) {
      console.log(`Retrying login... (${retries} attempts remaining)`);
      await wait(RETRY_DELAY);
      return login(username, password, retries - 1);
    }
    return handleApiError(error, "Login");
  }
};

export const logout = async (): Promise<void> => {
  try {
    // Try to call logout endpoint if token exists
    const token = localStorage.getItem("authToken");
    if (token) {
      try {
        await LoginAuth.post(
          "/User/Logout",
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
              ...(apiKey && { "X-API-KEY": apiKey }),
            },
            timeout: 5000, // Shorter timeout for logout
          }
        );
      } catch (error) {
        console.warn(
          "Logout endpoint failed, but continuing with local cleanup:",
          error
        );
      }
    }
  } catch (error) {
    console.error("Logout error:", error);
  } finally {
    // Always clean up local storage
    removeAuthToken();
    apiKey = null;
    delete LoginAuth.defaults.headers.common["X-API-KEY"];
  }
};

export const getCurrentUser = async (): Promise<User | null> => {
  const token = localStorage.getItem("authToken");
  if (!token) return null;

  try {
    const response = await LoginAuth.get<{ user: User }>("/User/me", {
      headers: {
        Authorization: `Bearer ${token}`,
        ...(apiKey && { "X-API-KEY": apiKey }),
      },
      timeout: API_TIMEOUT,
    });

    if (!response.data?.user) {
      throw new Error("Invalid user data");
    }

    return transformUserData(response.data.user);
  } catch (error) {
    console.error("Failed to fetch current user:", error);
    removeAuthToken();
    apiKey = null;
    return null;
  }
};

export const refreshToken = async (
  refreshToken: string
): Promise<AuthResponse> => {
  try {
    const response = await LoginAuth.post<AuthResponse>(
      "/User/refresh-token",
      { refreshToken },
      {
        headers: {
          ...(apiKey && { "X-API-KEY": apiKey }),
        },
        timeout: API_TIMEOUT,
      }
    );

    const newToken = response.data?.token;
    if (!newToken) {
      throw new Error("No token received");
    }

    const tokenToStore = newToken.startsWith("Bearer ")
      ? newToken.substring(7)
      : newToken;
    setAuthToken(tokenToStore);

    // Extract and save companyId from refresh response if available
    const companyId = response.data.companyId || response.data.user?.companyId;
    if (companyId) {
      setCompanyId(companyId);
    }

    if (response.data.refreshToken) {
      localStorage.setItem("refreshToken", response.data.refreshToken);
    }

    return {
      user: transformUserData(response.data.user),
      token: tokenToStore, // Return clean token
      refreshToken: response.data.refreshToken,
      apiKey: response.data.apiKey,
      companyId: companyId,
    };
  } catch (error) {
    return handleApiError(error, "Token refresh");
  }
};

export const register = async (
  userData: RegisterData
): Promise<AuthResponse> => {
  try {
    const response = await LoginAuth.post<AuthResponse>(
      "/User/register",
      userData,
      {
        headers: {
          ...(apiKey && { "X-API-KEY": apiKey }),
        },
        timeout: API_TIMEOUT,
      }
    );

    if (!response.data?.user || !response.data?.token) {
      throw new Error("Invalid response format from server");
    }

    setAuthToken(response.data.token);

    if (response.data.refreshToken) {
      localStorage.setItem("refreshToken", response.data.refreshToken);
    }

    if (response.data.apiKey) {
      setApiKey(response.data.apiKey);
    }

    return {
      user: transformUserData(response.data.user),
      token: response.data.token,
      refreshToken: response.data.refreshToken,
      apiKey: response.data.apiKey,
    };
  } catch (error) {
    return handleApiError(error, "Registration");
  }
};

const AuthService = {
  login,
  logout,
  getCurrentUser,
  refreshToken,
  register,
  setApiKey,
};

export default AuthService;
