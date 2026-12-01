"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Briefcase } from "lucide-react";
import { ApplicationStatus, JobApplication } from "@/db/schema";
import { MetricCard } from "../../components/metric-card";
import dynamic from "next/dynamic";
import { ProfileMenu } from "@/components/profile-menu";
import {
  getGroupStats,
  getStatusDetails,
  STATUS_OPTIONS,
} from "@/lib/application-status";
import { ApplicationDetailsDialog } from "@/components/application-details-dialog";
import { AddApplicationDialog, NewApplicationInput } from "@/components/add-application-dialog";

const JobApplicationTable = dynamic(
  () =>
    import("../../components/job-application-table").then(
      (mod) => mod.JobApplicationTable,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="py-12 text-center text-sm text-muted-foreground">
        Loading applications…
      </div>
    ),
  },
);

export default function JobTracker() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [editingApp, setEditingApp] = useState<JobApplication | null>(null);
  const [visibleApplications, setVisibleApplications] = useState<
    JobApplication[] | null
  >(null);
  const [decimals, setDecimals] = useState(0);

  const fetchApplications = async () => {
    const res = await fetch("/api/applications");
    const data = await res.json();
    setApplications(data);
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleCreate = async (input: NewApplicationInput) => {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) return false;
    await fetchApplications();
    return true;
  };

  const handleSave = async (application: JobApplication) => {
    await fetch("/api/applications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(application),
    });

    setEditingApp(null);
    fetchApplications();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/applications?id=${id}`, {
      method: "DELETE",
    });
    setApplications((prev) => prev.filter((app) => app.id !== id));
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: newStatus }),
    });

    setApplications((prev) =>
      prev.map((app) =>
        app.id === id
          ? { ...app, status: newStatus as JobApplication["status"] }
          : app,
      ),
    );
  };

  const handleBulkDelete = async (ids: string[]) => {
    const res = await fetch("/api/applications/bulk", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!res.ok) return false;
    setApplications((prev) => prev.filter((app) => !ids.includes(app.id)));
    return true;
  };

  const handleBulkStatusChange = async (
    ids: string[],
    status: ApplicationStatus,
  ) => {
    const res = await fetch("/api/applications/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids, status }),
    });
    if (!res.ok) return false;
    setApplications((prev) =>
      prev.map((app) => (ids.includes(app.id) ? { ...app, status } : app)),
    );
    return true;
  };

  const shown = visibleApplications ?? applications;
  const groupStats = useMemo(() => getGroupStats(shown), [shown]);
  const statusDetails = useMemo(() => getStatusDetails(shown), [shown]);

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/50">
      <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-6">
        {/* Main Title Banner */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Job Applications
            </h1>
            <p className="text-muted-foreground text-sm">
              Track, manage, and analyze your job search pipeline.
            </p>
          </div>
          <ProfileMenu />
        </div>

        {/* Quick Metrics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <MetricCard
            label="Total"
            value={shown.length}
            icon={Briefcase}
            color="slate"
            total={shown.length}
            showShare={false}
            statuses={statusDetails}
            decimals={decimals}
            onDecimalsChange={setDecimals}
          />
          {groupStats.map((group) => (
            <MetricCard
              key={group.id}
              label={group.label}
              value={group.count}
              icon={group.icon}
              color={group.color}
              total={shown.length}
              breakdown={group.breakdown}
              statuses={group.statuses}
              decimals={decimals}
              onDecimalsChange={setDecimals}
            />
          ))}
        </div>

        <JobApplicationTable
          data={applications}
          onFilteredRowsChange={setVisibleApplications}
          onView={setEditingApp}
          onDelete={handleDelete}
          onBulkDelete={handleBulkDelete}
          onBulkStatusChange={handleBulkStatusChange}
          toolbarActions={<AddApplicationDialog onCreate={handleCreate} />}
        />

        {/* Application Dialog */}
        <ApplicationDetailsDialog
          application={editingApp}
          onClose={() => setEditingApp(null)}
          onSave={handleSave}
        />
      </div>
    </div>
  );
}
