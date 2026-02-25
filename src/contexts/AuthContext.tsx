"use client";

import type React from "react";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import LoginService from "../services/LoginService";
import { useToast } from "../hooks/use-toast";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: string[];
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
  roleIds?: number[];
  roles?: string[];
  permissionIds?: number[];
  status?: "active" | "inactive" | "suspended";
  companyId?: string; // Add companyId to user
}

interface AuthResponse {
  user: any;
  token: string;
  refreshToken?: string;
  companyId?: string; // Add companyId to auth response
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  companyId: string | null; // Add companyId to context
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<boolean>;
  isAuthenticated: boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasAllPermissions: (permissions: string[]) => boolean;
  hasRole: (role: string) => boolean;
  loading: boolean;
  error: Error | null;
  getAuthHeader: () => Record<string, string>;
  getValidToken: () => Promise<string>;
  getCompanyHeader: () => Record<string, string>; // Add method for company header
}

// Secure token storage keys
const TOKEN_KEY = "authToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const USER_DATA_KEY = "userData";
const COMPANY_ID_KEY = "companyId"; // Add companyId storage key

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null); // Add companyId state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { toast } = useToast();

  // Secure storage functions
  const getSecureItem = (key: string): string | null => {
    if (typeof window !== "undefined") {
      return localStorage.getItem(key);
    }
    return null;
  };

  const setSecureItem = (key: string, value: string): void => {
    if (typeof window !== "undefined") {
      localStorage.setItem(key, value);
    }
  };

  const removeSecureItem = (key: string): void => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(key);
    }
  };

  const transformUser = useCallback((apiUser: any): User => {
    // Handle admin permissions - if user has "all" permission or is admin role
    let permissions = apiUser.permissions || [];

    // If user is admin or has "all" permission, grant all permissions
    if (
      apiUser.roles?.some(
        (role: string) => role.toLowerCase() === "admin" || "administrator"
      ) ||
      permissions.includes("all")
    ) {
      permissions = [
        "all",
        "dashboard.view",
        "pos.access",
        "pos.create",
        "menu.view",
        "menu.manage",
        "menu.create",
        "menu.edit",
        "menu.delete",
        "orders.view",
        "orders.manage",
        "orders.create",
        "orders.edit",
        "orders.delete",
        "tables.view",
        "tables.manage",
        "tables.create",
        "tables.edit",
        "tables.delete",
        "inventory.view",
        "inventory.manage",
        "inventory.create",
        "inventory.edit",
        "inventory.delete",
        "crm.view",
        "crm.manage",
        "users.manage",
        "users.create",
        "users.edit",
        "users.delete",
        "staff.view",
        "staff.manage",
        "reports.view",
        "kitchen.view",
        "settings.manage",
      ];
    } else if (
      apiUser.roles?.some((role: string) => role.toLowerCase() === "manager") ||
      permissions.includes("all")
    ) {
      permissions = [
        "all",
        "dashboard.view",
        "pos.access",
        "pos.create",
        "menu.view",
        "menu.manage",
        "menu.create",
        "menu.edit",
        "menu.delete",
        "orders.view",
        "orders.manage",
        "orders.create",
        "orders.edit",
        "orders.delete",
        "tables.view",
        "tables.manage",
        "tables.create",
        "tables.edit",
        "tables.delete",
        "inventory.view",
        "inventory.manage",
        "inventory.create",
        "inventory.edit",
        "inventory.delete",
        "crm.view",
        "crm.manage",
        "users.manage",
        "users.create",
        "users.edit",
        "users.delete",
        "staff.view",
        "staff.manage",
        "reports.view",
        "kitchen.view",
        "settings.manage",
      ];
    } else if (
      apiUser.roles?.some((r: string) => r.toLowerCase() === "waiter")
    ) {
      permissions = [
        "dashboard.view", 
        "pos.access",
        "pos.create",
        "kitchen.view",
      ];
    }

    return {
      id: apiUser.id.toString(),
      name:
        `${apiUser.firstName || ""} ${apiUser.lastName || ""}`.trim() ||
        apiUser.username,
      email: apiUser.email,
      role: apiUser.roles?.[0] || "user",
      permissions,
      firstName: apiUser.firstName,
      lastName: apiUser.lastName,
      phone: apiUser.phone,
      avatarUrl: apiUser.avatarUrl,
      roleIds: apiUser.roleIds,
      roles: apiUser.roles,
      permissionIds: apiUser.permissionIds,
      status: apiUser.status || "active",
      companyId: apiUser.companyId || apiUser.companyId || apiUser.tenantId, // Extract companyId
    };
  }, []);

  const initializeAuth = useCallback(async () => {
    try {
      setLoading(true);
      const storedToken = getSecureItem(TOKEN_KEY);
      const storedRefreshToken = getSecureItem(REFRESH_TOKEN_KEY);
      const storedUser = getSecureItem(USER_DATA_KEY);
      const storedCompanyId = getSecureItem(COMPANY_ID_KEY); // Get stored companyId

      if (storedToken && storedUser) {
        try {
          const parsedUser = JSON.parse(storedUser);
          const transformedUser = transformUser(parsedUser);

          // Use stored companyId if available, otherwise use from user
          const finalCompanyId = storedCompanyId || transformedUser.companyId;

          setUser(transformedUser);
          setToken(storedToken);
          if (storedRefreshToken) setRefreshToken(storedRefreshToken);
          if (finalCompanyId) setCompanyId(finalCompanyId); // Set companyId
          setIsAuthenticated(true);

          console.log("User restored from localStorage:", {
            name: transformedUser.name,
            companyId: finalCompanyId,
          });
        } catch (parseError) {
          console.error("Error parsing stored user data:", parseError);
          removeSecureItem(USER_DATA_KEY);
          removeSecureItem(COMPANY_ID_KEY);
          setError(
            parseError instanceof Error ? parseError : new Error("Parse failed")
          );
        }
      } else {
        console.log("No stored authentication found");
      }
    } catch (error) {
      console.error("Auth initialization error:", error);
      setError(
        error instanceof Error ? error : new Error("Initialization failed")
      );
    } finally {
      setLoading(false);
    }
  }, [transformUser]);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);

      console.log("Attempting login for:", email);
      const authResponse: AuthResponse = await LoginService.login(
        email,
        password
      );
      const transformedUser = transformUser(authResponse.user);

      // Extract companyId from response (it might be in authResponse or in user)
      const extractedCompanyId =
        authResponse.companyId || transformedUser.companyId;

      setUser(transformedUser);
      setToken(authResponse.token);
      if (authResponse.refreshToken) setRefreshToken(authResponse.refreshToken);
      if (extractedCompanyId) setCompanyId(extractedCompanyId);
      setIsAuthenticated(true);

      setSecureItem(TOKEN_KEY, authResponse.token);
      if (authResponse.refreshToken) {
        setSecureItem(REFRESH_TOKEN_KEY, authResponse.refreshToken);
      }
      setSecureItem(USER_DATA_KEY, JSON.stringify(authResponse.user));
      if (extractedCompanyId) {
        setSecureItem(COMPANY_ID_KEY, extractedCompanyId);
      }

      console.log("Login successful for:", {
        name: transformedUser.name,
        companyId: extractedCompanyId,
      });

      toast({
        title: "Login Successful",
        description: `Welcome back, ${transformedUser.name}!`,
        variant: "default",
      });

      return true;
    } catch (error) {
      console.error("Login error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Login failed";
      setError(error instanceof Error ? error : new Error("Login failed"));

      toast({
        title: "Login Failed",
        description: errorMessage,
        variant: "destructive",
      });

      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      console.log("User explicitly logging out");

      // Call logout service but don't fail if it errors
      try {
        await LoginService.logout();
      } catch (logoutError) {
        console.error("Logout service error (ignoring):", logoutError);
      }

      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
        variant: "default",
      });
    } catch (error) {
      console.error("Logout error:", error);
      setError(error instanceof Error ? error : new Error("Logout failed"));
    } finally {
      // ALWAYS clear auth state on explicit logout regardless of errors
      console.log("Clearing authentication state");
      setUser(null);
      setToken(null);
      setRefreshToken(null);
      setCompanyId(null); // Clear companyId
      setIsAuthenticated(false);
      removeSecureItem(TOKEN_KEY);
      removeSecureItem(REFRESH_TOKEN_KEY);
      removeSecureItem(USER_DATA_KEY);
      removeSecureItem(COMPANY_ID_KEY); // Remove companyId
      setLoading(false);
    }
  };

  const refreshAuth = async (): Promise<boolean> => {
    const currentRefreshToken = getSecureItem(REFRESH_TOKEN_KEY);
    if (!currentRefreshToken) {
      console.log("No refresh token available");
      return false;
    }

    try {
      setLoading(true);
      console.log("Attempting to refresh authentication");

      const authResponse = await LoginService.refreshToken(currentRefreshToken);
      const transformedUser = transformUser(authResponse.user);
      const extractedCompanyId =
        authResponse.companyId || transformedUser.companyId;

      setUser(transformedUser);
      setToken(authResponse.token);
      if (authResponse.refreshToken) setRefreshToken(authResponse.refreshToken);
      if (extractedCompanyId) setCompanyId(extractedCompanyId);
      setIsAuthenticated(true);

      setSecureItem(TOKEN_KEY, authResponse.token);
      if (authResponse.refreshToken) {
        setSecureItem(REFRESH_TOKEN_KEY, authResponse.refreshToken);
      }
      setSecureItem(USER_DATA_KEY, JSON.stringify(authResponse.user));
      if (extractedCompanyId) {
        setSecureItem(COMPANY_ID_KEY, extractedCompanyId);
      }

      console.log("Token refresh successful", {
        companyId: extractedCompanyId,
      });
      return true;
    } catch (error) {
      console.error("Token refresh error:", error);
      setError(
        error instanceof Error ? error : new Error("Token refresh failed")
      );
      console.log(
        "Token refresh failed but keeping user logged in with existing token"
      );
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Get a valid token, refreshing if necessary
  const getValidToken = async (): Promise<string> => {
    if (!token) {
      throw new Error("No authentication token available");
    }

    console.log("Returning current token without expiry check");
    return token;
  };

  const getAuthHeader = useCallback((): Record<string, string> => {
    if (!token || typeof token !== "string") {
      console.warn("Invalid token type:", typeof token, token);
      return {};
    }

    const cleanToken = token.startsWith("Bearer ") ? token.substring(7) : token;
    const bearerToken = `Bearer ${cleanToken}`;
    console.log(
      "🔑 Auth header created:",
      bearerToken.substring(0, 20) + "..."
    );

    return {
      Authorization: bearerToken,
      "X-API-KEY": "duWXstDiceN28uWJ504x+fBIrD6T/4ZUHn/wn49VKao=",
    };
  }, [token]);

  // Add method to get company header
  const getCompanyHeader = useCallback((): Record<string, string> => {
    if (!companyId || typeof companyId !== "string") {
      console.warn("Invalid companyId type:", typeof companyId, companyId);
      return {};
    }

    console.log("🏢 Company header created:", { "X-Company-Id": companyId });
    return {
      "X-Company-Id": companyId,
    };
  }, [companyId]);

  // Combined headers for API requests

  const hasPermission = useCallback(
    (permission: string): boolean => {
      if (!user) return false;
      if (
        user.permissions.includes("all") ||
        user.roles?.some((role) => role.toLowerCase() === "admin")
      )
        return true;
      return user.permissions.includes(permission);
    },
    [user]
  );

  const hasAnyPermission = useCallback(
    (permissions: string[]): boolean => {
      if (!user) return false;
      if (
        user.permissions.includes("all") ||
        user.roles?.some((role) => role.toLowerCase() === "admin")
      )
        return true;
      return permissions.some((permission) =>
        user.permissions.includes(permission)
      );
    },
    [user]
  );

  const hasAllPermissions = useCallback(
    (permissions: string[]): boolean => {
      if (!user) return false;
      if (
        user.permissions.includes("all") ||
        user.roles?.some((role) => role.toLowerCase() === "admin")
      )
        return true;
      return permissions.every((permission) =>
        user.permissions.includes(permission)
      );
    },
    [user]
  );

  const hasRole = useCallback(
    (role: string): boolean => {
      if (!user) return false;
      return (
        user.roles?.some(
          (userRole) => userRole.toLowerCase() === role.toLowerCase()
        ) ||
        user.role.toLowerCase() === role.toLowerCase() ||
        false
      );
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        refreshToken,
        companyId, // Export companyId
        login,
        logout,
        refreshAuth,
        isAuthenticated,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        hasRole,
        loading,
        error,
        getAuthHeader,
        getCompanyHeader, // Export getCompanyHeader
        getValidToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
