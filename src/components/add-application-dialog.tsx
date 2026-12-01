"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ApplicationStatus } from "@/db/schema";
import { StatusSelect } from "@/components/status-select";
import { normalizeUrl } from "@/lib/utils";

const labelClass =
  "text-xs font-semibold uppercase tracking-wider text-muted-foreground";

export interface NewApplicationInput {
  jobTitle: string;
  company: string;
  url: string | null;
  status: ApplicationStatus;
}

interface FormState {
  jobTitle: string;
  company: string;
  url: string;
  status: ApplicationStatus;
}

const emptyForm: FormState = {
  jobTitle: "",
  company: "",
  url: "",
  status: ApplicationStatus.APPLIED,
};

export function AddApplicationDialog({
  onCreate,
}: {
  onCreate: (input: NewApplicationInput) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setForm(emptyForm);
      setError(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const url = normalizeUrl(form.url);
    if (url === null) {
      setError("Enter a valid link, like company.com/careers/role");
      return;
    }

    setSaving(true);
    const ok = await onCreate({
      jobTitle: form.jobTitle.trim(),
      company: form.company.trim(),
      url: url || null,
      status: form.status,
    });
    setSaving(false);

    if (!ok) {
      setError("Could not save the application. Please try again.");
      return;
    }

    handleOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button className="flex items-center justify-center gap-2 shadow-xs font-medium shrink-0" />
        }
      >
        <Plus className="w-4 h-4" /> Add Application
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Application</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label htmlFor="add-job-title" className={labelClass}>
              Job Title
            </label>
            <Input
              id="add-job-title"
              required
              value={form.jobTitle}
              onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
              placeholder="e.g. Senior Frontend Engineer"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="add-company" className={labelClass}>
              Company
            </label>
            <Input
              id="add-company"
              required
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              placeholder="e.g. Stripe"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="add-url" className={labelClass}>
              Job Posting URL
            </label>
            <Input
              id="add-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="company.com/careers/role"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="add-status" className={labelClass}>
              Status
            </label>
            <StatusSelect
              id="add-status"
              value={form.status}
              onChange={(status) => setForm({ ...form, status })}
            />
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <Button type="submit" className="w-full mt-2" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            Save Application
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}