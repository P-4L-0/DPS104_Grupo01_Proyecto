// src/app/admin/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AdminLogin from "../components/AdminLogin";
import AdminReports from "../components/AdminReports";
import { useIssues } from "../context/IssuesContext";
import type { IssueStatus } from "../data/issues";

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";

export default function AdminPage() {
  const router = useRouter();
  const { issues, updateIssueStatus } = useIssues();
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);

  function handleLogin(username: string, password: string): boolean {
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      setAdminAuthenticated(true);
      return true;
    }
    return false;
  }

  function handleLogout() {
    router.replace("/");
  }

  function handleStatusChange(id: string, status: IssueStatus) {
    updateIssueStatus(id, status);
  }

  if (!adminAuthenticated) {
    return (
      <AdminLogin
        onLogin={handleLogin}
        onCancel={() => router.replace("/")}
      />
    );
  }

  return (
    <AdminReports
      issues={issues}
      onStatusChange={handleStatusChange}
      onOpenIssue={(id) => router.push(`/?issue=${id}`)}
      onLogout={handleLogout}
    />
  );
}