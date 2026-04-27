"use client"; // Required in Next.js to use React hooks

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { toast } from "sonner"; // User notifications
import { fetchWithRefresh } from "@/lib/api";

// Shared user shape used across the app
interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (userData: User) => void;
  logout: () => void;
}

// Auth context container
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider used at app root
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Validate the current session on initial load
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Auto-refresh avoids redirect loops when auth_token expired
        // but refresh_token is still valid.
        const res = await fetchWithRefresh("/api/auth/me");

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Error checking session", error);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Called by login form after a successful API response
  const login = (userData: User) => {
    setUser(userData);
  };

  // Clears session both server-side and client-side
  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Error logging out", error);
    } finally {
      setUser(null);
      toast.info("Sesion cerrada");

      // Use location.replace to avoid early router action issues
      if (typeof window !== "undefined") {
        window.location.replace("/login");
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Convenience hook for consuming auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe usarse dentro de un AuthProvider");
  }
  return context;
};
