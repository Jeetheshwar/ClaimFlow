import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";

import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";
import { ClaimDetailPage } from "@/pages/ClaimDetailPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { useAuthStore } from "@/stores/auth";

function ProtectedRoute() {
  const token = useAuthStore((state) => state.token);
  const setUser = useAuthStore((state) => state.setUser);
  const logout = useAuthStore((state) => state.logout);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: api.me,
    enabled: Boolean(token)
  });

  useEffect(() => {
    if (meQuery.isSuccess) setUser(meQuery.data);
  }, [meQuery.data, meQuery.isSuccess, setUser]);

  if (!token) return <Navigate to="/login" replace />;
  if (meQuery.isError) {
    logout();
    return <Navigate to="/login" replace />;
  }
  return <AppShell />;
}

const router = createBrowserRouter([
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: "/dashboard", element: <DashboardPage /> },
      { path: "/claims/:claimId", element: <ClaimDetailPage /> },
      { path: "/settings", element: <SettingsPage /> }
    ]
  }
]);

export default function App() {
  return <RouterProvider router={router} />;
}
