"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, getStoredToken, setStoredToken } from "@/lib/api";

export interface StudentUser {
  id: string;
  email: string;
  name: string;
  is_demo: boolean;
  created_at: string;
}

export interface StudentProfile {
  user_id?: string;
  current_class: "Class 9" | "Class 10" | "Class 11" | "Class 12";
  educational_stage: string;
  stream:
    | "Undecided"
    | "Science (PCM)"
    | "Science (PCB)"
    | "Science (PCMB)"
    | "Commerce"
    | "Humanities / Arts"
    | "Vocational / Mixed";
  subjects: string[];
  favourite_subjects: string[];
  least_favourite_subjects: string[];
  hobbies: string[];
  extracurriculars: string[];
  existing_ambitions: string;
  discovery_intent: "specific_career" | "discover" | "multiple_interests";
  onboarding_completed: boolean;
  parental_consent_ack: boolean;
  updated_at?: string;
}

interface AuthResponse {
  access_token: string;
  user: StudentUser;
  profile: StudentProfile;
}

interface AuthContextValue {
  user: StudentUser | null;
  profile: StudentProfile | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
  loginDemo: (
    persona?:
      | "class10_undecided"
      | "class11_ambitious"
      | "class12_commerce"
      | "class9_explorative"
  ) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    parental_consent_ack: boolean;
  }) => Promise<void>;
  saveProfile: (payload: StudentProfile) => Promise<StudentProfile>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StudentUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest<{ user: StudentUser; profile: StudentProfile }>(
        "/api/auth/me"
      );
      setUser(data.user);
      setProfile(data.profile);
    } catch {
      setStoredToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const applyAuth = (data: AuthResponse) => {
    setStoredToken(data.access_token);
    setUser(data.user);
    setProfile(data.profile);
  };

  const loginDemo = async (
    persona:
      | "class10_undecided"
      | "class11_ambitious"
      | "class12_commerce"
      | "class9_explorative" = "class10_undecided"
  ) => {
    const data = await apiRequest<AuthResponse>("/api/auth/demo", {
      method: "POST",
      body: JSON.stringify({ persona }),
    });
    applyAuth(data);
  };

  const login = async (email: string, password: string) => {
    const data = await apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    applyAuth(data);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    parental_consent_ack: boolean;
  }) => {
    const data = await apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    applyAuth(data);
  };

  const saveProfile = async (payload: StudentProfile): Promise<StudentProfile> => {
    const data = await apiRequest<{ profile: StudentProfile }>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    setProfile(data.profile);
    return data.profile;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        refreshSession,
        loginDemo,
        login,
        register,
        saveProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
