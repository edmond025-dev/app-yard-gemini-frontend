"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { LogoutButton } from "@/components/logout-button";

const PAGE_SIZE = 10;

interface PricingRule {
  id: number;
  platform: string;
  isSupported: boolean;
  minModules: number;
  maxModules: number;
  basePrice: number;
}

interface ReviewerItem {
  id: number;
  fullName: string;
  email: string;
  reviewerTitle: string | null;
  reviewerBio: string | null;
  reviewerRating: number;
  reviewerPayoutPct: number;
}

interface PipelineApp {
  id: number;
  title: string;
  platform: string;
  status: string;
  reviewerRating: number | null;
  declineReason: string | null;
  developer?: {
    id: number;
    fullName: string;
    email: string;
    strikeCount: number;
    isBanned: boolean;
  };
  category?: {
    name: string;
  };
}

function generateTempPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$";
  return Array.from(
    { length: 12 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join("");
}

function paginateItems<T>(items: T[], page: number, pageSize = PAGE_SIZE) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  return {
    pageItems: items.slice(startIndex, endIndex),
    currentPage: safePage,
    totalPages,
    totalItems,
    startIndex: totalItems === 0 ? 0 : startIndex + 1,
    endIndex,
  };
}

interface TimestampedRecord {
  id: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}

function getRecordTimestamp(item: TimestampedRecord): number {
  const rawDate = item.updatedAt ?? item.createdAt;
  if (rawDate) {
    const parsed = Date.parse(rawDate);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  return item.id;
}

function sortLatestFirst<T extends TimestampedRecord>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const diff = getRecordTimestamp(b) - getRecordTimestamp(a);
    return diff !== 0 ? diff : b.id - a.id;
  });
}

export default function AdminDashboardPage() {
  const [apps, setApps] = useState<PipelineApp[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [reviewers, setReviewers] = useState<ReviewerItem[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Pagination state (10 per page)
  const [appsPage, setAppsPage] = useState(1);
  const [rulesPage, setRulesPage] = useState(1);
  const [reviewersPage, setReviewersPage] = useState(1);

  // Reject reason input per app ID
  const [rejectReasons, setRejectReasons] = useState<Record<number, string>>(
    {},
  );

  // Pricing rule form
  const [rulePlatform, setRulePlatform] = useState("web");
  const [ruleSupported, setRuleSupported] = useState(true);
  const [minModules, setMinModules] = useState("1");
  const [maxModules, setMaxModules] = useState("15");
  const [basePrice, setBasePrice] = useState("25");

  // Reviewer form (create + edit)
  const [editingReviewerId, setEditingReviewerId] = useState<number | null>(
    null,
  );
  const [revName, setRevName] = useState("");
  const [revEmail, setRevEmail] = useState("");
  const [revPassword, setRevPassword] = useState("ReviewerPass123!");
  const [showRevPassword, setShowRevPassword] = useState(false);
  const [revTitle, setRevTitle] = useState("");
  const [revBio, setRevBio] = useState("");
  const [revPct, setRevPct] = useState("50");

  // Malware strike form
  const [strikeDevId, setStrikeDevId] = useState("");
  const [strikeReason, setStrikeReason] = useState("");
  const [fineAmount, setFineAmount] = useState("250");

  async function loadAdminData() {
    try {
      setError(null);
      const appQuery = statusFilter === "all" ? "" : `?status=${statusFilter}`;
      const [appList, rData, revData] = await Promise.all([
        apiFetch<PipelineApp[]>(`/admin/apps${appQuery}`),
        apiFetch<PricingRule[]>("/admin/pricing-rules"),
        apiFetch<ReviewerItem[]>("/admin/reviewers"),
      ]);
      setApps(appList);
      setRules(rData);
      setReviewers(revData);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    setAppsPage(1);
    loadAdminData();
  }, [statusFilter]);

  useEffect(() => {
    const maxAppsPage = Math.max(1, Math.ceil(apps.length / PAGE_SIZE));
    if (appsPage > maxAppsPage) setAppsPage(maxAppsPage);
  }, [apps.length, appsPage]);

  useEffect(() => {
    const maxRulesPage = Math.max(1, Math.ceil(rules.length / PAGE_SIZE));
    if (rulesPage > maxRulesPage) setRulesPage(maxRulesPage);
  }, [rules.length, rulesPage]);

  useEffect(() => {
    const maxReviewersPage = Math.max(
      1,
      Math.ceil(reviewers.length / PAGE_SIZE),
    );
    if (reviewersPage > maxReviewersPage) setReviewersPage(maxReviewersPage);
  }, [reviewers.length, reviewersPage]);

  const sortedApps = sortLatestFirst(apps);
  const sortedRules = sortLatestFirst(rules);
  const sortedReviewers = sortLatestFirst(reviewers);

  const appsPagination = paginateItems(sortedApps, appsPage);
  const rulesPagination = paginateItems(sortedRules, rulesPage);
  const reviewersPagination = paginateItems(sortedReviewers, reviewersPage);

  function startEditReviewer(rev: ReviewerItem) {
    setFeedback(null);
    setError(null);
    setEditingReviewerId(rev.id);
    setRevName(rev.fullName);
    setRevEmail(rev.email);
    setRevPassword("");
    setRevTitle(rev.reviewerTitle || "");
    setRevBio(rev.reviewerBio || "");
    setRevPct(String(rev.reviewerPayoutPct ?? 50));
  }

  function resetReviewerForm() {
    setEditingReviewerId(null);
    setRevName("");
    setRevEmail("");
    setRevPassword("ReviewerPass123!");
    setShowRevPassword(false);
    setRevTitle("");
    setRevBio("");
    setRevPct("50");
  }

  async function handleDecide(
    appId: number,
    decision: "approved" | "rejected",
  ) {
    setFeedback(null);
    setError(null);
    const reason = (rejectReasons[appId] || "").trim();

    if (decision === "rejected" && !reason) {
      setError(
        `Please enter a rejection reason for app #${appId} before rejecting.`,
      );
      return;
    }

    try {
      await apiFetch(`/admin/apps/${appId}/decision`, {
        method: "PATCH",
        body: JSON.stringify({
          decision,
          declineReason: decision === "rejected" ? reason : undefined,
        }),
      });
      setFeedback(`App #${appId} marked as "${decision}".`);
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handlePublish(appId: number) {
    setFeedback(null);
    setError(null);
    try {
      const res = await apiFetch<{ message: string }>(
        `/admin/apps/${appId}/publish`,
        {
          method: "POST",
        },
      );
      setFeedback(res.message);
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function savePricingRule(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      await apiFetch("/admin/pricing-rules", {
        method: "POST",
        body: JSON.stringify({
          platform: rulePlatform,
          isSupported: ruleSupported,
          minModules: Number(minModules),
          maxModules: Number(maxModules),
          basePrice: Number(basePrice),
        }),
      });
      setFeedback("Pricing rule saved.");
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function deletePricingRule(id: number) {
    try {
      await apiFetch(`/admin/pricing-rules/${id}`, {
        method: "DELETE",
      });
      setRules((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function saveReviewer(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);

    const trimmedPassword = revPassword.trim();
    if (!editingReviewerId && !trimmedPassword) {
      setError("Please provide an initial password for the new reviewer.");
      return;
    }

    try {
      if (editingReviewerId) {
        await apiFetch(`/admin/reviewers/${editingReviewerId}`, {
          method: "PATCH",
          body: JSON.stringify({
            fullName: revName,
            email: revEmail,
            ...(trimmedPassword ? { password: trimmedPassword } : {}),
            reviewerTitle: revTitle,
            reviewerBio: revBio,
            reviewerPayoutPct: Number(revPct),
          }),
        });
        setFeedback(`Reviewer "${revName}" updated.`);
      } else {
        await apiFetch("/admin/reviewers", {
          method: "POST",
          body: JSON.stringify({
            fullName: revName,
            email: revEmail,
            password: trimmedPassword,
            reviewerTitle: revTitle,
            reviewerBio: revBio,
            reviewerPayoutPct: Number(revPct),
          }),
        });
        setFeedback(
          `Reviewer "${revName}" created. Share their login email (${revEmail}) and password so they can sign in.`,
        );
      }

      resetReviewerForm();
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function submitStrike(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      const res = await apiFetch<{ actionTaken: string; strikeCount: number }>(
        `/admin/users/${strikeDevId}/strike`,
        {
          method: "POST",
          body: JSON.stringify({
            reason: strikeReason,
            fineAmount: Number(fineAmount),
          }),
        },
      );
      setFeedback(`Strike #${res.strikeCount} applied (${res.actionTaken}).`);
      setStrikeReason("");
      await loadAdminData();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Admin Control Center
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage the application pipeline, publish approved apps, set pricing
            rules & reviewer payouts, and enforce malware strikes.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LogoutButton />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border px-3 py-2 text-sm"
          >
            <option value="all">All Pipeline Stages</option>
            <option value="submitted">submitted</option>
            <option value="pending_payment">pending_payment</option>
            <option value="queued_for_review">queued_for_review</option>
            <option value="under_review">under_review</option>
            <option value="changes_requested">changes_requested</option>
            <option value="resubmitted">resubmitted</option>
            <option value="approved">approved</option>
            <option value="rejected">rejected</option>
            <option value="published">published</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-700">
          {feedback}
        </div>
      )}

      {/* Application Pipeline Table */}
      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            Application Pipeline ({appsPagination.totalItems})
          </h2>
          {appsPagination.totalItems > 0 && (
            <span className="text-xs text-muted-foreground">
              Showing {appsPagination.startIndex}–{appsPagination.endIndex} of{" "}
              {appsPagination.totalItems}
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">App</th>
                <th className="py-2 pr-4">Developer (ID)</th>
                <th className="py-2 pr-4">Platform</th>
                <th className="py-2 pr-4">QA Rating</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Rejection Reason</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {appsPagination.pageItems.map((app) => (
                <tr key={app.id}>
                  <td className="py-3 pr-4 font-medium">
                    #{app.id} · {app.title}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {app.developer?.fullName || "Unknown"} (#
                    {app.developer?.id ?? "?"})
                    {app.developer?.strikeCount
                      ? ` · ${app.developer.strikeCount} strike(s)`
                      : ""}
                  </td>
                  <td className="py-3 pr-4 uppercase">{app.platform}</td>
                  <td className="py-3 pr-4">
                    {app.reviewerRating ? `★ ${app.reviewerRating}` : "—"}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">
                      {app.status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <input
                      value={rejectReasons[app.id] ?? app.declineReason ?? ""}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({
                          ...prev,
                          [app.id]: e.target.value,
                        }))
                      }
                      placeholder="Required if rejecting..."
                      className="w-44 rounded border px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={() => handleDecide(app.id, "approved")}
                      className="rounded bg-black px-2.5 py-1 text-xs text-white hover:bg-slate-800"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleDecide(app.id, "rejected")}
                      className="rounded border border-red-300 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50"
                    >
                      Reject
                    </button>
                    {app.status === "approved" && (
                      <button
                        onClick={() => handlePublish(app.id)}
                        className="rounded bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-800"
                      >
                        Publish
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {appsPagination.pageItems.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="py-6 text-center text-muted-foreground"
                  >
                    No applications in this stage.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {appsPagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs">
            <span className="text-muted-foreground">
              Page {appsPagination.currentPage} of {appsPagination.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={appsPagination.currentPage <= 1}
                onClick={() => setAppsPage((p) => Math.max(1, p - 1))}
                className="rounded border px-3 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={
                  appsPagination.currentPage >= appsPagination.totalPages
                }
                onClick={() =>
                  setAppsPage((p) => Math.min(appsPagination.totalPages, p + 1))
                }
                className="rounded border px-3 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pricing Rules */}
        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">
              Pricing & Platform Rules ({rulesPagination.totalItems})
            </h2>
            {rulesPagination.totalItems > 0 && (
              <span className="text-xs text-muted-foreground">
                {rulesPagination.startIndex}–{rulesPagination.endIndex} of{" "}
                {rulesPagination.totalItems}
              </span>
            )}
          </div>

          <form onSubmit={savePricingRule} className="grid grid-cols-2 gap-3">
            <select
              value={rulePlatform}
              onChange={(e) => setRulePlatform(e.target.value)}
              className="rounded border px-3 py-2 text-sm"
            >
              <option value="web">Web</option>
              <option value="android">Android</option>
              <option value="windows">Windows</option>
              <option value="ios">iOS</option>
              <option value="gaming">Gaming</option>
            </select>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={ruleSupported}
                onChange={(e) => setRuleSupported(e.target.checked)}
              />
              Platform Supported
            </label>
            <input
              type="number"
              value={minModules}
              onChange={(e) => setMinModules(e.target.value)}
              placeholder="Min modules"
              className="rounded border px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={maxModules}
              onChange={(e) => setMaxModules(e.target.value)}
              placeholder="Max modules"
              className="rounded border px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.01"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="Base price ($)"
              className="col-span-2 rounded border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="col-span-2 rounded bg-black py-2 text-sm text-white"
            >
              Save Pricing Rule
            </button>
          </form>

          <div className="mt-4 space-y-1.5 text-xs">
            {rulesPagination.pageItems.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 rounded bg-slate-50 px-3 py-2"
              >
                <span className="font-medium uppercase">{r.platform}</span>
                <div className="flex items-center gap-3">
                  <span>
                    {r.isSupported
                      ? `$${r.basePrice} (${r.minModules}–${r.maxModules} mods)`
                      : "Unsupported"}
                  </span>
                  <button
                    type="button"
                    onClick={() => deletePricingRule(r.id)}
                    className="rounded border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {rulesPagination.totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs">
              <span className="text-muted-foreground">
                Page {rulesPagination.currentPage} of{" "}
                {rulesPagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={rulesPagination.currentPage <= 1}
                  onClick={() => setRulesPage((p) => Math.max(1, p - 1))}
                  className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={
                    rulesPagination.currentPage >= rulesPagination.totalPages
                  }
                  onClick={() =>
                    setRulesPage((p) =>
                      Math.min(rulesPagination.totalPages, p + 1),
                    )
                  }
                  className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Reviewers & Payout % */}
        <section className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">
                Reviewers & Payout Percentages ({reviewersPagination.totalItems}
                )
              </h2>
              {editingReviewerId && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  Editing #{editingReviewerId}
                </span>
              )}
            </div>
            {reviewersPagination.totalItems > 0 && (
              <span className="text-xs text-muted-foreground">
                {reviewersPagination.startIndex}–{reviewersPagination.endIndex}{" "}
                of {reviewersPagination.totalItems}
              </span>
            )}
          </div>

          <form onSubmit={saveReviewer} className="grid grid-cols-2 gap-3">
            <input
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="Reviewer full name"
              className="rounded border px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              value={revEmail}
              onChange={(e) => setRevEmail(e.target.value)}
              placeholder="Email"
              className="rounded border px-3 py-2 text-sm"
            />

            {/* Password field with Show/Hide and Generate */}
            <div className="col-span-2 flex items-center gap-2">
              <input
                required={!editingReviewerId}
                type={showRevPassword ? "text" : "password"}
                value={revPassword}
                onChange={(e) => setRevPassword(e.target.value)}
                placeholder={
                  editingReviewerId
                    ? "New password (leave blank to keep current)"
                    : "Initial login password"
                }
                className="flex-1 rounded border px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowRevPassword((prev) => !prev)}
                className="rounded border px-2.5 py-2 text-xs font-medium hover:bg-slate-50"
              >
                {showRevPassword ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRevPassword(generateTempPassword());
                  setShowRevPassword(true);
                }}
                className="rounded border px-2.5 py-2 text-xs font-medium hover:bg-slate-50"
              >
                Generate
              </button>
            </div>

            <input
              required
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Title (e.g., Security Auditor)"
              className="rounded border px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              min="0"
              max="100"
              value={revPct}
              onChange={(e) => setRevPct(e.target.value)}
              placeholder="Payout %"
              className="rounded border px-3 py-2 text-sm"
            />
            <input
              value={revBio}
              onChange={(e) => setRevBio(e.target.value)}
              placeholder="Short description / bio"
              className="col-span-2 rounded border px-3 py-2 text-sm"
            />

            <div className="col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded bg-black py-2 text-sm text-white hover:bg-slate-800"
              >
                {editingReviewerId ? "Update Reviewer" : "Add Reviewer"}
              </button>
              {editingReviewerId && (
                <button
                  type="button"
                  onClick={resetReviewerForm}
                  className="rounded border px-4 py-2 text-sm hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="mt-4 space-y-2 text-xs">
            {reviewersPagination.pageItems.map((rev) => (
              <div
                key={rev.id}
                className={`rounded border p-2.5 ${
                  editingReviewerId === rev.id ? "border-black bg-slate-50" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2 font-medium">
                  <div>
                    <span>
                      {rev.fullName} — {rev.reviewerTitle || "Reviewer"}
                    </span>
                    <div className="text-[11px] font-normal text-muted-foreground">
                      {rev.email}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span>
                      {rev.reviewerPayoutPct}% payout · ★ {rev.reviewerRating}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditReviewer(rev)}
                      className="rounded border bg-white px-2 py-1 text-xs font-medium hover:bg-slate-100"
                    >
                      Edit
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-muted-foreground">
                  {rev.reviewerBio || "No bio provided"}
                </p>
              </div>
            ))}
          </div>

          {reviewersPagination.totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between border-t pt-3 text-xs">
              <span className="text-muted-foreground">
                Page {reviewersPagination.currentPage} of{" "}
                {reviewersPagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={reviewersPagination.currentPage <= 1}
                  onClick={() => setReviewersPage((p) => Math.max(1, p - 1))}
                  className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={
                    reviewersPagination.currentPage >=
                    reviewersPagination.totalPages
                  }
                  onClick={() =>
                    setReviewersPage((p) =>
                      Math.min(reviewersPagination.totalPages, p + 1),
                    )
                  }
                  className="rounded border px-2.5 py-1 font-medium hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Malware / Privacy Strike Enforcement */}
        <section className="lg:col-span-2 rounded-xl border bg-card p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold">
            Malware & Data Privacy Strike
          </h2>
          <form
            onSubmit={submitStrike}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <input
              required
              type="number"
              value={strikeDevId}
              onChange={(e) => setStrikeDevId(e.target.value)}
              placeholder="Developer User ID"
              className="rounded border px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={fineAmount}
              onChange={(e) => setFineAmount(e.target.value)}
              placeholder="Strike 2 Fine Amount ($)"
              className="rounded border px-3 py-2 text-sm"
            />
            <input
              required
              value={strikeReason}
              onChange={(e) => setStrikeReason(e.target.value)}
              placeholder="Malware or silent data-collection reason..."
              className="rounded border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="sm:col-span-3 rounded bg-red-700 py-2 text-sm text-white hover:bg-red-800"
            >
              Issue Strike (1: Warn · 2: Heavy Fine · 3: Permanent Ban)
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
