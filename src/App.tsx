import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { MainLayout } from "@/components/Layout/MainLayout";
import { LoginPage } from "@/pages/Login";
import { DashboardPage } from "@/pages/Dashboard";
import { TaskListPage } from "@/pages/TaskList";
import { TaskCreatePage } from "@/pages/TaskCreate";
import { TaskDetailPage } from "@/pages/TaskDetail";
import { ResultsAnalysisPage } from "@/pages/ResultsAnalysis";
import { HardeningOptPage } from "@/pages/HardeningOpt";
import { ApprovalPage } from "@/pages/Approval";
import { AnalyticsPage } from "@/pages/Analytics";
import { SettingsPage } from "@/pages/Settings";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="dashboard/analytics" element={<AnalyticsPage />} />
          <Route path="tasks" element={<TaskListPage />} />
          <Route path="tasks/create" element={<TaskCreatePage />} />
          <Route path="tasks/:id" element={<TaskDetailPage />} />
          <Route path="tasks/:id/results" element={<ResultsAnalysisPage />} />
          <Route path="tasks/:id/hardening" element={<HardeningOptPage />} />
          <Route path="approval" element={<ApprovalPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
