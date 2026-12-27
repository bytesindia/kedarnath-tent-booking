"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  IndianRupee,
  LogOut,
  MessageCircle,
  Mountain,
  Plus,
  RefreshCw,
  Settings,
  Tent,
  Trash2,
  X,
} from "lucide-react";
import type {
  Booking,
  NightAvailability,
  SiteSettings,
  Vendor,
  VendorPayout,
  VendorUnavailability,
} from "@/lib/types";
import {
  addDaysIso,
  buildPilgrimConfirmedWaText,
  buildPilgrimRequestWaText,
  buildRefundWaText,
  buildVendorAllocationWaText,
  buildWaLink,
  formatDisplayDate,
  formatINR,
} from "@/lib/utils";

type Tab = "bookings" | "inventory" | "vendors" | "finance" | "settings";

interface FinanceData {
  summary: {
    gross_collected: number;
    total_refunded: number;
    vendor_payable_total: number;
    confirmed_margin_total: number;
    confirmed_bed_nights: number;
    confirmed_bookings: number;
    pending_confirmations: number;
    cancelled_bookings: number;
    total_payouts_sent: number;
    vendor_pending_total: number;
  };
  vendorLedger: Array<{
    vendor_id: string;
    vendor_name: string;
    camp_name: string;
    total_payable: number;
    bed_nights: number;
    total_paid: number;
    pending_balance: number;
  }>;
  monthly: Array<{
    month: string;
    bookings_count: number;
    bed_nights: number;
    gross_booking_value: number;
    net_collected: number;
    vendor_payable: number;
    margin: number;
  }>;
  payouts: VendorPayout[];
}

export function AdminDashboard({
  adminEmail,
  initialSettings,
  defaultInventoryStart,
}: {
  adminEmail: string;
  initialSettings: SiteSettings;
  defaultInventoryStart: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("bookings");
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; msg: string } | null>(
    null
  );

  // Bookings
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQ, setSearchQ] = useState("");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const bookingDialogRef = useRef<HTMLDialogElement | null>(null);

  // Vendors & unavailability
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [unavailability, setUnavailability] = useState<VendorUnavailability[]>([]);
  const [newVendor, setNewVendor] = useState({
    name: "",
    camp_name: "",
    phone: "",
    whatsapp: "",
    location: "",
    distance_from_temple_m: 500,
    capacity_per_night: 20,
    inclusions: "Mattress, Woollen blankets, Waterproof tent",
    notes: "",
  });
  const [overrideForm, setOverrideForm] = useState({
    vendor_id: "",
    blocked_date: defaultInventoryStart,
    available_capacity: 0,
    reason: "",
  });

  // Inventory
  const [invStart, setInvStart] = useState(defaultInventoryStart);
  const [invDays, setInvDays] = useState(14);
  const [inventory, setInventory] = useState<NightAvailability[]>([]);

  // Finance
  const [finance, setFinance] = useState<FinanceData | null>(null);
  const [payoutForm, setPayoutForm] = useState({
    vendor_id: "",
    amount: 0,
    period_start: "",
    period_end: "",
    payment_mode: "upi" as "upi" | "bank_transfer" | "cash",
    reference: "",
    notes: "",
  });

  // Booking edit state inside modal
  const [editForm, setEditForm] = useState({
    vendor_id: "",
    payment_status: "pending" as Booking["payment_status"],
    amount_paid: 0,
    booking_status: "pending_payment" as Booking["booking_status"],
    check_in: "",
    nights: 1,
    persons: 1,
    actual_room_deduction: 0,
    refund_amount: 0,
    refund_reason: "",
    admin_notes: "",
  });

  const notify = (kind: "ok" | "err", msg: string) => {
    setToast({ kind, msg });
    window.setTimeout(() => setToast(null), 4000);
  };

  const loadBookings = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (searchQ.trim()) params.set("q", searchQ.trim());
    const res = await fetch(`/api/admin/bookings?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    const data = await res.json();
    setBookings(data.bookings ?? []);
  }, [statusFilter, searchQ, router]);

  const loadVendors = useCallback(async () => {
    const res = await fetch("/api/admin/vendors", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setVendors(data.vendors ?? []);
      setUnavailability(data.unavailability ?? []);
      if (data.vendors?.length && !overrideForm.vendor_id) {
        setOverrideForm((f) => ({ ...f, vendor_id: data.vendors[0].id }));
      }
      if (data.vendors?.length && !payoutForm.vendor_id) {
        setPayoutForm((f) => ({ ...f, vendor_id: data.vendors[0].id }));
      }
    }
  }, [overrideForm.vendor_id, payoutForm.vendor_id]);

  const loadInventory = useCallback(async () => {
    const end = addDaysIso(invStart, invDays - 1);
    const res = await fetch(
      `/api/availability?start=${encodeURIComponent(invStart)}&end=${encodeURIComponent(end)}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setInventory(data.nights ?? []);
    }
  }, [invStart, invDays]);

  const loadFinance = useCallback(async () => {
    const res = await fetch("/api/admin/finance", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setFinance(data);
    }
  }, []);

  useEffect(() => {
    loadBookings();
    loadVendors();
    loadFinance();
  }, [loadBookings, loadVendors, loadFinance]);

  useEffect(() => {
    if (tab === "inventory") loadInventory();
  }, [tab, loadInventory]);

  function openBookingModal(b: Booking) {
    setSelectedBooking(b);
    setEditForm({
      vendor_id: b.vendor_id ?? "",
      payment_status: b.payment_status,
      amount_paid: b.amount_paid,
      booking_status: b.booking_status,
      check_in: b.check_in,
      nights: b.nights,
      persons: b.persons,
      actual_room_deduction: b.actual_room_deduction,
      refund_amount: b.refund_amount,
      refund_reason: b.refund_reason ?? "",
      admin_notes: b.admin_notes ?? "",
    });
    window.setTimeout(() => bookingDialogRef.current?.showModal(), 0);
  }

  async function saveBookingEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBooking) return;
    const res = await fetch(`/api/admin/bookings/${selectedBooking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editForm,
        vendor_id: editForm.vendor_id || null,
        refund_reason: editForm.refund_reason || null,
        admin_notes: editForm.admin_notes || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data.error || "Update failed");
      return;
    }
    notify("ok", `Saved ${selectedBooking.booking_code}`);
    setSelectedBooking(data.booking);
    await Promise.all([loadBookings(), loadFinance()]);
  }

  async function handleAddVendor(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/vendors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newVendor,
        inclusions: newVendor.inclusions
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data.error || "Failed to add vendor");
      return;
    }
    notify("ok", `Added ${data.vendor.camp_name}`);
    setNewVendor({
      name: "",
      camp_name: "",
      phone: "",
      whatsapp: "",
      location: "",
      distance_from_temple_m: 500,
      capacity_per_night: 20,
      inclusions: "Mattress, Woollen blankets, Waterproof tent",
      notes: "",
    });
    loadVendors();
  }

  async function toggleVendorActive(v: Vendor) {
    const res = await fetch(`/api/admin/vendors/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !v.is_active }),
    });
    if (res.ok) {
      notify("ok", `${v.camp_name} ${!v.is_active ? "activated" : "paused"}`);
      loadVendors();
      loadInventory();
    }
  }

  async function handleDeleteVendor(v: Vendor) {
    const res = await fetch(`/api/admin/vendors/${v.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data.error || "Could not delete vendor");
      return;
    }
    notify("ok", `Deleted ${v.camp_name}`);
    loadVendors();
  }

  async function handleAddOverride(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/vendors/unavailability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(overrideForm),
    });
    if (!res.ok) {
      notify("err", "Failed to save date override");
      return;
    }
    notify("ok", "Date availability override saved");
    loadVendors();
    loadInventory();
  }

  async function handleDeleteOverride(id: string) {
    await fetch(`/api/admin/vendors/unavailability?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    loadVendors();
    loadInventory();
  }

  async function handleRecordPayout(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payoutForm),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data.error || "Could not record payout");
      return;
    }
    notify("ok", `Recorded payout of ${formatINR(payoutForm.amount)}`);
    setPayoutForm((f) => ({ ...f, amount: 0, reference: "", notes: "" }));
    loadFinance();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const data = await res.json();
    if (!res.ok) {
      notify("err", data.error || "Failed to save settings");
      return;
    }
    setSettings(data.settings);
    notify("ok", "Site settings saved");
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#faf7f2]">
      <header className="sticky top-0 z-20 border-b border-[#e4dbcc] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#b93815] text-white">
              <Mountain className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-base font-extrabold text-[#1e1b18]">
                {settings.brand_name} Admin
              </h1>
              <p className="text-xs text-[#5b5349]">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 rounded-lg border border-[#cfc5b4] px-3 py-1.5 text-xs font-semibold text-[#1e1b18] hover:bg-[#f2ece2]"
            >
              View Site <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-[#cfc5b4] px-3 py-1.5 text-xs font-semibold text-[#1e1b18] hover:bg-[#f2ece2]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>

        <nav
          aria-label="Admin sections"
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto border-t border-[#efe9dd] px-4 sm:px-6"
        >
          {(
            [
              ["bookings", "Bookings", ClipboardList],
              ["inventory", "Inventory", CalendarDays],
              ["vendors", "Tent Owners", Tent],
              ["finance", "Finance & Payouts", IndianRupee],
              ["settings", "Settings", Settings],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                tab === key
                  ? "border-[#b93815] text-[#b93815]"
                  : "border-transparent text-[#5b5349] hover:text-[#1e1b18]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 top-20 z-50 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-md ${
            toast.kind === "ok"
              ? "border-[#b9decb] bg-[#ecf6f1] text-[#165b3f]"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {toast.msg}
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* KPI Strip */}
        {finance && (
          <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
            <div className="rounded-xl border border-[#e4dbcc] bg-white p-4">
              <p className="text-xs font-medium text-[#5b5349]">Pending Vendor Confirm</p>
              <p className="mt-1 text-2xl font-extrabold text-[#b93815]">
                {finance.summary.pending_confirmations}
              </p>
            </div>
            <div className="rounded-xl border border-[#e4dbcc] bg-white p-4">
              <p className="text-xs font-medium text-[#5b5349]">Confirmed Bookings</p>
              <p className="mt-1 text-2xl font-extrabold text-[#165b3f]">
                {finance.summary.confirmed_bookings}
              </p>
            </div>
            <div className="rounded-xl border border-[#e4dbcc] bg-white p-4">
              <p className="text-xs font-medium text-[#5b5349]">Gross Collected</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1e1b18]">
                {formatINR(finance.summary.gross_collected)}
              </p>
            </div>
            <div className="rounded-xl border border-[#e4dbcc] bg-white p-4">
              <p className="text-xs font-medium text-[#5b5349]">Vendor Pending Payout</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1e1b18]">
                {formatINR(finance.summary.vendor_pending_total)}
              </p>
            </div>
            <div className="rounded-xl border border-[#e4dbcc] bg-white p-4">
              <p className="text-xs font-medium text-[#5b5349]">Confirmed Margin</p>
              <p className="mt-1 text-2xl font-extrabold text-[#165b3f]">
                {formatINR(finance.summary.confirmed_margin_total)}
              </p>
            </div>
          </section>
        )}

        {/* BOOKINGS TAB */}
        {tab === "bookings" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e4dbcc] bg-white p-4">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-10 rounded-lg border border-[#cfc5b4] px-3 text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="pending_payment">Pending Payment</option>
                <option value="pending_vendor_confirmation">
                  Pending Vendor Confirmation
                </option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <input
                type="search"
                aria-label="Search bookings"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search ID, name, phone, UTR..."
                className="min-h-10 flex-1 rounded-lg border border-[#cfc5b4] px-3 text-sm"
              />
              <button
                type="button"
                onClick={() => loadBookings()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#1e1b18] px-4 text-sm font-semibold text-white"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh
              </button>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Bookings table"
              className="table-wrapper rounded-xl border border-[#e4dbcc] bg-white shadow-xs"
            >
              <table className="text-left text-sm">
                <thead className="bg-[#f4eee4] text-xs uppercase text-[#4f473e]">
                  <tr>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Pilgrim</th>
                    <th className="px-4 py-3">Dates / Pax</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Camp</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9dd]">
                  {bookings.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-8 text-center text-[#5b5349]"
                      >
                        No bookings found yet.
                      </td>
                    </tr>
                  ) : (
                    bookings.map((b) => (
                      <tr key={b.id} className="hover:bg-[#faf7f2]">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold">
                          {b.booking_code}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold">{b.pilgrim_name}</div>
                          <div className="text-xs text-[#5b5349]">
                            {b.pilgrim_phone}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div>{formatDisplayDate(b.check_in)}</div>
                          <div className="text-xs text-[#5b5349]">
                            {b.nights}N • {b.persons} pax
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="font-semibold">
                            {formatINR(b.amount_paid)} /{" "}
                            {formatINR(b.total_amount)}
                          </div>
                          <div className="text-xs text-[#5b5349]">
                            {b.payment_status}
                            {b.payment_ref ? ` • ${b.payment_ref}` : ""}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="rounded-full border border-[#dfd5c4] bg-[#faf7f2] px-2.5 py-0.5 text-xs font-semibold">
                            {b.booking_status.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {b.vendor_camp_name ?? (
                            <span className="text-[#b93815]">Unassigned</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <button
                            type="button"
                            onClick={() => openBookingModal(b)}
                            className="rounded-lg bg-[#b93815] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#972c0f]"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* INVENTORY TAB */}
        {tab === "inventory" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#e4dbcc] bg-white p-4">
              <label className="text-sm font-semibold">
                Start Date{" "}
                <input
                  type="date"
                  value={invStart}
                  onChange={(e) => setInvStart(e.target.value)}
                  className="ml-2 min-h-10 rounded-lg border border-[#cfc5b4] px-2.5 text-sm font-normal"
                />
              </label>
              <select
                aria-label="Days to show"
                value={invDays}
                onChange={(e) => setInvDays(Number(e.target.value))}
                className="min-h-10 rounded-lg border border-[#cfc5b4] px-3 text-sm"
              >
                <option value={14}>14 days</option>
                <option value={30}>30 days</option>
                <option value={60}>60 days</option>
              </select>
              <button
                type="button"
                onClick={() => loadInventory()}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#1e1b18] px-4 text-sm font-semibold text-white"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Load
              </button>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Date inventory table"
              className="table-wrapper rounded-xl border border-[#e4dbcc] bg-white shadow-xs"
            >
              <table className="text-left text-sm">
                <thead className="bg-[#f4eee4] text-xs uppercase text-[#4f473e]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Total Capacity</th>
                    <th className="px-4 py-3">Confirmed</th>
                    <th className="px-4 py-3">Held / Pending</th>
                    <th className="px-4 py-3">Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efe9dd]">
                  {inventory.map((row) => (
                    <tr key={row.night_date}>
                      <th className="whitespace-nowrap px-4 py-3 font-semibold">
                        {formatDisplayDate(row.night_date)}
                      </th>
                      <td className="px-4 py-3">{row.total_capacity}</td>
                      <td className="px-4 py-3 text-[#165b3f] font-semibold">
                        {row.booked_count}
                      </td>
                      <td className="px-4 py-3 text-amber-800">
                        {row.held_count}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            row.remaining_count === 0
                              ? "bg-red-100 text-red-800"
                              : row.remaining_count <= 8
                              ? "bg-[#fff3ef] text-[#b93815]"
                              : "bg-[#ecf6f1] text-[#165b3f]"
                          }`}
                        >
                          {row.remaining_count} left
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* VENDORS TAB */}
        {tab === "vendors" && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-xl border border-[#e4dbcc] bg-white p-5">
                <h2 className="text-lg font-bold">Partner Tent Owners</h2>
                <div className="mt-4 space-y-3">
                  {vendors.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-4"
                    >
                      <div>
                        <p className="font-bold text-[#1e1b18]">
                          {v.camp_name}{" "}
                          {!v.is_active && (
                            <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-800">
                              Paused
                            </span>
                          )}
                          {v.is_sample && (
                            <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                              Sample
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#4f473e]">
                          {v.name} • {v.phone} • WA: {v.whatsapp}
                        </p>
                        <p className="mt-0.5 text-xs text-[#5b5349]">
                          {v.location} • {v.distance_from_temple_m}m • Capacity:{" "}
                          {v.capacity_per_night}/night
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => toggleVendorActive(v)}
                          className="rounded-lg border border-[#cfc5b4] bg-white px-2.5 py-1 text-xs font-semibold"
                        >
                          {v.is_active ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${v.camp_name}`}
                          onClick={() => handleDeleteVendor(v)}
                          className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {vendors.length === 0 && (
                    <p className="text-sm text-[#5b5349]">
                      No tent owners added yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#e4dbcc] bg-white p-5">
                <h3 className="text-base font-bold">Date Availability Overrides</h3>
                <form
                  onSubmit={handleAddOverride}
                  className="mt-3 grid gap-3 sm:grid-cols-4"
                >
                  <select
                    required
                    value={overrideForm.vendor_id}
                    onChange={(e) =>
                      setOverrideForm({ ...overrideForm, vendor_id: e.target.value })
                    }
                    className="min-h-10 rounded-lg border border-[#cfc5b4] px-2 text-sm"
                  >
                    <option value="">Select camp</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.camp_name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    required
                    value={overrideForm.blocked_date}
                    onChange={(e) =>
                      setOverrideForm({
                        ...overrideForm,
                        blocked_date: e.target.value,
                      })
                    }
                    className="min-h-10 rounded-lg border border-[#cfc5b4] px-2 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    required
                    placeholder="Available cap"
                    value={overrideForm.available_capacity}
                    onChange={(e) =>
                      setOverrideForm({
                        ...overrideForm,
                        available_capacity: Number(e.target.value),
                      })
                    }
                    className="min-h-10 rounded-lg border border-[#cfc5b4] px-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-10 rounded-lg bg-[#1e1b18] px-3 text-sm font-semibold text-white"
                  >
                    Save Override
                  </button>
                </form>

                {unavailability.length > 0 && (
                  <ul className="mt-4 space-y-2 text-xs">
                    {unavailability.map((u) => {
                      const v = vendors.find((x) => x.id === u.vendor_id);
                      return (
                        <li
                          key={u.id}
                          className="flex items-center justify-between rounded-lg border border-[#e4dbcc] px-3 py-2"
                        >
                          <span>
                            <strong>{v?.camp_name ?? "Camp"}</strong> •{" "}
                            {formatDisplayDate(u.blocked_date)} → Cap:{" "}
                            {u.available_capacity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteOverride(u.id)}
                            className="text-red-700 hover:underline"
                          >
                            Remove
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <form
                onSubmit={handleAddVendor}
                className="space-y-3 rounded-xl border border-[#e4dbcc] bg-white p-5"
              >
                <h2 className="flex items-center gap-1.5 text-lg font-bold">
                  <Plus className="h-5 w-5 text-[#b93815]" aria-hidden="true" />
                  Add Tent Owner
                </h2>
                <input
                  required
                  placeholder="Owner full name"
                  value={newVendor.name}
                  onChange={(e) => setNewVendor({ ...newVendor, name: e.target.value })}
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                />
                <input
                  required
                  placeholder="Camp name"
                  value={newVendor.camp_name}
                  onChange={(e) =>
                    setNewVendor({ ...newVendor, camp_name: e.target.value })
                  }
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Phone"
                    value={newVendor.phone}
                    onChange={(e) =>
                      setNewVendor({ ...newVendor, phone: e.target.value })
                    }
                    className="min-h-11 rounded-lg border border-[#cfc5b4] px-3 text-sm"
                  />
                  <input
                    required
                    placeholder="WhatsApp (91...)"
                    value={newVendor.whatsapp}
                    onChange={(e) =>
                      setNewVendor({ ...newVendor, whatsapp: e.target.value })
                    }
                    className="min-h-11 rounded-lg border border-[#cfc5b4] px-3 text-sm"
                  />
                </div>
                <input
                  required
                  placeholder="Location near temple"
                  value={newVendor.location}
                  onChange={(e) =>
                    setNewVendor({ ...newVendor, location: e.target.value })
                  }
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-medium text-[#5b5349]">
                    Distance (m)
                    <input
                      type="number"
                      min={0}
                      value={newVendor.distance_from_temple_m}
                      onChange={(e) =>
                        setNewVendor({
                          ...newVendor,
                          distance_from_temple_m: Number(e.target.value),
                        })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm text-[#1e1b18]"
                    />
                  </label>
                  <label className="text-xs font-medium text-[#5b5349]">
                    Capacity / night
                    <input
                      type="number"
                      min={1}
                      value={newVendor.capacity_per_night}
                      onChange={(e) =>
                        setNewVendor({
                          ...newVendor,
                          capacity_per_night: Number(e.target.value),
                        })
                      }
                      className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm text-[#1e1b18]"
                    />
                  </label>
                </div>
                <input
                  placeholder="Inclusions (comma separated)"
                  value={newVendor.inclusions}
                  onChange={(e) =>
                    setNewVendor({ ...newVendor, inclusions: e.target.value })
                  }
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                />
                <textarea
                  rows={2}
                  placeholder="Notes (agreement terms, payment cycle)"
                  value={newVendor.notes}
                  onChange={(e) =>
                    setNewVendor({ ...newVendor, notes: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#cfc5b4] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-11 w-full rounded-xl bg-[#b93815] text-sm font-bold text-white hover:bg-[#972c0f]"
                >
                  Save Tent Owner
                </button>
              </form>
            </div>
          </section>
        )}

        {/* FINANCE TAB */}
        {tab === "finance" && finance && (
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <div className="rounded-xl border border-[#e4dbcc] bg-white p-5">
                <h2 className="text-lg font-bold">Vendor Weekly Ledger</h2>
                <div className="table-wrapper mt-3">
                  <table className="text-left text-sm">
                    <thead className="bg-[#f4eee4] text-xs uppercase text-[#4f473e]">
                      <tr>
                        <th className="px-3 py-2">Camp</th>
                        <th className="px-3 py-2">Bed-Nights</th>
                        <th className="px-3 py-2">Payable</th>
                        <th className="px-3 py-2">Paid</th>
                        <th className="px-3 py-2">Pending</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#efe9dd]">
                      {finance.vendorLedger.map((v) => (
                        <tr key={v.vendor_id}>
                          <td className="px-3 py-2.5 font-semibold">
                            {v.camp_name}
                            <div className="text-xs font-normal text-[#5b5349]">
                              {v.vendor_name}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">{v.bed_nights}</td>
                          <td className="px-3 py-2.5">
                            {formatINR(v.total_payable)}
                          </td>
                          <td className="px-3 py-2.5 text-[#165b3f]">
                            {formatINR(v.total_paid)}
                          </td>
                          <td className="px-3 py-2.5 font-bold text-[#b93815]">
                            {formatINR(v.pending_balance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-[#e4dbcc] bg-white p-5">
                <h2 className="text-lg font-bold">Monthly Summary</h2>
                <div className="table-wrapper mt-3">
                  <table className="text-left text-sm">
                    <thead className="bg-[#f4eee4] text-xs uppercase text-[#4f473e]">
                      <tr>
                        <th className="px-3 py-2">Month</th>
                        <th className="px-3 py-2">Bookings</th>
                        <th className="px-3 py-2">Bed-Nights</th>
                        <th className="px-3 py-2">Booking Value</th>
                        <th className="px-3 py-2">Vendor</th>
                        <th className="px-3 py-2">Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#efe9dd]">
                      {finance.monthly.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-3 py-6 text-center text-[#5b5349]"
                          >
                            No confirmed bookings yet.
                          </td>
                        </tr>
                      ) : (
                        finance.monthly.map((m) => (
                          <tr key={m.month}>
                            <td className="px-3 py-2 font-semibold">{m.month}</td>
                            <td className="px-3 py-2">{m.bookings_count}</td>
                            <td className="px-3 py-2">{m.bed_nights}</td>
                            <td className="px-3 py-2">
                              {formatINR(m.gross_booking_value)}
                            </td>
                            <td className="px-3 py-2">
                              {formatINR(m.vendor_payable)}
                            </td>
                            <td className="px-3 py-2 font-bold text-[#165b3f]">
                              {formatINR(m.margin)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-4">
              <form
                onSubmit={handleRecordPayout}
                className="space-y-3 rounded-xl border border-[#e4dbcc] bg-white p-5"
              >
                <h2 className="text-lg font-bold">Record Vendor Payout</h2>
                <select
                  required
                  value={payoutForm.vendor_id}
                  onChange={(e) =>
                    setPayoutForm({ ...payoutForm, vendor_id: e.target.value })
                  }
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                >
                  <option value="">Select camp</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.camp_name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  placeholder="Amount (₹)"
                  value={payoutForm.amount || ""}
                  onChange={(e) =>
                    setPayoutForm({ ...payoutForm, amount: Number(e.target.value) })
                  }
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                />
                <select
                  value={payoutForm.payment_mode}
                  onChange={(e) =>
                    setPayoutForm({
                      ...payoutForm,
                      payment_mode: e.target.value as "upi" | "bank_transfer" | "cash",
                    })
                  }
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                >
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="cash">Cash</option>
                </select>
                <input
                  placeholder="UTR / Reference"
                  value={payoutForm.reference}
                  onChange={(e) =>
                    setPayoutForm({ ...payoutForm, reference: e.target.value })
                  }
                  className="min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-11 w-full rounded-xl bg-[#165b3f] text-sm font-bold text-white"
                >
                  Record Payout
                </button>
              </form>

              <div className="rounded-xl border border-[#e4dbcc] bg-white p-5">
                <h3 className="text-sm font-bold">Recent Payouts</h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {finance.payouts.length === 0 ? (
                    <li className="text-[#5b5349]">No payouts recorded yet.</li>
                  ) : (
                    finance.payouts.map((p) => (
                      <li
                        key={p.id}
                        className="rounded-lg border border-[#efe9dd] p-2.5"
                      >
                        <div className="flex justify-between font-semibold">
                          <span>{p.vendor_camp_name}</span>
                          <span className="text-[#165b3f]">
                            {formatINR(p.amount)}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[#5b5349]">
                          {p.payment_mode.toUpperCase()}
                          {p.reference ? ` • ${p.reference}` : ""}
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* SETTINGS TAB */}
        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="mx-auto max-w-3xl space-y-4 rounded-xl border border-[#e4dbcc] bg-white p-6"
          >
            <h2 className="text-xl font-bold">Site & Pricing Settings</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Brand Name
                <input
                  value={settings.brand_name}
                  onChange={(e) =>
                    setSettings({ ...settings, brand_name: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Instagram Handle
                <input
                  value={settings.instagram_handle}
                  onChange={(e) =>
                    setSettings({ ...settings, instagram_handle: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Customer Rate (₹ / person / night)
                <input
                  type="number"
                  value={settings.rate_per_person_night}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      rate_per_person_night: Number(e.target.value),
                    })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Vendor Rate (₹ / person / night)
                <input
                  type="number"
                  value={settings.vendor_rate_per_person_night}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      vendor_rate_per_person_night: Number(e.target.value),
                    })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Upfront Payment % (100 = Full Payment)
                <input
                  type="number"
                  min={10}
                  max={100}
                  value={settings.payment_percent_upfront}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payment_percent_upfront: Number(e.target.value),
                    })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Payment Mode
                <select
                  value={settings.payment_mode}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      payment_mode: e.target.value as SiteSettings["payment_mode"],
                    })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                >
                  <option value="auto">Auto (Razorpay if keys set, else UPI)</option>
                  <option value="razorpay">Razorpay Only</option>
                  <option value="upi_manual">Manual UPI QR + UTR</option>
                </select>
              </label>
              <label className="text-sm font-semibold">
                UPI ID (Fallback QR)
                <input
                  value={settings.upi_id}
                  onChange={(e) =>
                    setSettings({ ...settings, upi_id: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                UPI Payee Name
                <input
                  value={settings.upi_payee_name}
                  onChange={(e) =>
                    setSettings({ ...settings, upi_payee_name: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Support Phone
                <input
                  value={settings.support_phone}
                  onChange={(e) =>
                    setSettings({ ...settings, support_phone: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Support WhatsApp (91...)
                <input
                  value={settings.support_whatsapp}
                  onChange={(e) =>
                    setSettings({ ...settings, support_whatsapp: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Season Start Date
                <input
                  type="date"
                  value={settings.season_start}
                  onChange={(e) =>
                    setSettings({ ...settings, season_start: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Season End Date
                <input
                  type="date"
                  value={settings.season_end}
                  onChange={(e) =>
                    setSettings({ ...settings, season_end: e.target.value })
                  }
                  className="mt-1 min-h-11 w-full rounded-lg border border-[#cfc5b4] px-3 text-sm font-normal"
                />
              </label>
            </div>

            <label className="block text-sm font-semibold">
              Inclusions Summary
              <textarea
                rows={2}
                value={settings.inclusions_summary}
                onChange={(e) =>
                  setSettings({ ...settings, inclusions_summary: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#cfc5b4] px-3 py-2 text-sm font-normal"
              />
            </label>

            <label className="block text-sm font-semibold">
              Refund Policy Summary
              <textarea
                rows={4}
                value={settings.refund_policy_summary}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    refund_policy_summary: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-[#cfc5b4] px-3 py-2 text-sm font-normal"
              />
            </label>

            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={settings.show_sample_photo_notice}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    show_sample_photo_notice: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#b93815]"
              />
              Show “Sample visual — real 2027 photos pending” banner on hero image
            </label>

            <button
              type="submit"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#b93815] px-6 text-sm font-bold text-white hover:bg-[#972c0f]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Save Settings
            </button>
          </form>
        )}
      </main>

      {/* Booking Management Modal */}
      <dialog
        ref={bookingDialogRef}
        aria-labelledby="manage-booking-title"
        onClose={() => setSelectedBooking(null)}
        className="m-auto w-[min(95vw,600px)] rounded-2xl border border-[#e4dbcc] bg-white p-0 text-[#1e1b18] shadow-xl"
      >
        {selectedBooking && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#e4dbcc] pb-3">
              <div>
                <h1 id="manage-booking-title" className="text-lg font-extrabold">
                  {selectedBooking.booking_code} — {selectedBooking.pilgrim_name}
                </h1>
                <p className="text-xs text-[#5b5349]">
                  {selectedBooking.pilgrim_phone} •{" "}
                  {selectedBooking.payment_method.toUpperCase()} • Ref:{" "}
                  {selectedBooking.payment_ref ?? "—"}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => bookingDialogRef.current?.close()}
                className="rounded-lg p-1.5 text-[#5b5349] hover:bg-[#f2ece2]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* 1-Click WhatsApp Alerts */}
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={buildWaLink(
                  selectedBooking.pilgrim_whatsapp || selectedBooking.pilgrim_phone,
                  buildPilgrimRequestWaText(selectedBooking, settings)
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[#ecf6f1] px-2.5 py-1.5 text-xs font-semibold text-[#165b3f]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WA: Request Received
              </a>
              {selectedBooking.vendor_whatsapp && (
                <a
                  href={buildWaLink(
                    selectedBooking.vendor_whatsapp,
                    buildVendorAllocationWaText(selectedBooking)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WA: Ask Tent Owner
                </a>
              )}
              {selectedBooking.booking_status === "confirmed" && (
                <a
                  href={buildWaLink(
                    selectedBooking.pilgrim_whatsapp ||
                      selectedBooking.pilgrim_phone,
                    buildPilgrimConfirmedWaText(selectedBooking, settings)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#165b3f] px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WA: Send Confirmed Details
                </a>
              )}
              {selectedBooking.booking_status === "cancelled" && (
                <a
                  href={buildWaLink(
                    selectedBooking.pilgrim_whatsapp ||
                      selectedBooking.pilgrim_phone,
                    buildRefundWaText(selectedBooking, settings)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WA: Refund Update
                </a>
              )}
            </div>

            <form onSubmit={saveBookingEdit} className="mt-5 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">
                  Booking Status
                  <select
                    value={editForm.booking_status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        booking_status: e.target.value as Booking["booking_status"],
                      })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] px-2 text-sm font-normal"
                  >
                    <option value="pending_payment">Pending Payment</option>
                    <option value="pending_vendor_confirmation">
                      Pending Vendor Confirmation
                    </option>
                    <option value="confirmed">Confirmed (needs tent owner)</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Assign Tent Owner
                  <select
                    value={editForm.vendor_id}
                    onChange={(e) =>
                      setEditForm({ ...editForm, vendor_id: e.target.value })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] px-2 text-sm font-normal"
                  >
                    <option value="">— Unassigned —</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.camp_name} ({v.name})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Payment Status
                  <select
                    value={editForm.payment_status}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        payment_status: e.target.value as Booking["payment_status"],
                      })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] px-2 text-sm font-normal"
                  >
                    <option value="pending">Pending</option>
                    <option value="verification_pending">Verification Pending</option>
                    <option value="paid">Paid</option>
                    <option value="partially_refunded">Partially Refunded</option>
                    <option value="refunded">Refunded</option>
                    <option value="failed">Failed</option>
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Amount Paid (₹)
                  <input
                    type="number"
                    min={0}
                    value={editForm.amount_paid}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        amount_paid: Number(e.target.value),
                      })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] px-2 text-sm font-normal"
                  />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-semibold">
                  Check-in
                  <input
                    type="date"
                    value={editForm.check_in}
                    onChange={(e) =>
                      setEditForm({ ...editForm, check_in: e.target.value })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] px-2 text-sm font-normal"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Nights
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={editForm.nights}
                    onChange={(e) =>
                      setEditForm({ ...editForm, nights: Number(e.target.value) })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] px-2 text-sm font-normal"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Persons
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editForm.persons}
                    onChange={(e) =>
                      setEditForm({ ...editForm, persons: Number(e.target.value) })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] px-2 text-sm font-normal"
                  />
                </label>
              </div>

              <div className="grid gap-3 rounded-xl border border-[#e4dbcc] bg-[#faf7f2] p-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">
                  Actual Room Cost Deduction (₹)
                  <input
                    type="number"
                    min={0}
                    value={editForm.actual_room_deduction}
                    onChange={(e) => {
                      const ded = Number(e.target.value);
                      setEditForm({
                        ...editForm,
                        actual_room_deduction: ded,
                        refund_amount: Math.max(editForm.amount_paid - ded, 0),
                      });
                    }}
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] bg-white px-2 text-sm font-normal"
                  />
                </label>
                <label className="text-xs font-semibold">
                  Refund Amount (₹)
                  <input
                    type="number"
                    min={0}
                    value={editForm.refund_amount}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        refund_amount: Number(e.target.value),
                      })
                    }
                    className="mt-1 min-h-10 w-full rounded-lg border border-[#cfc5b4] bg-white px-2 text-sm font-normal"
                  />
                </label>
                <input
                  placeholder="Refund / cancellation reason"
                  value={editForm.refund_reason}
                  onChange={(e) =>
                    setEditForm({ ...editForm, refund_reason: e.target.value })
                  }
                  className="min-h-10 rounded-lg border border-[#cfc5b4] bg-white px-2 text-sm sm:col-span-2"
                />
              </div>

              <textarea
                rows={2}
                placeholder="Internal admin notes"
                value={editForm.admin_notes}
                onChange={(e) =>
                  setEditForm({ ...editForm, admin_notes: e.target.value })
                }
                className="w-full rounded-lg border border-[#cfc5b4] px-3 py-2 text-sm"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => bookingDialogRef.current?.close()}
                  className="min-h-10 rounded-lg border border-[#cfc5b4] px-4 text-sm font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="min-h-10 rounded-lg bg-[#b93815] px-5 text-sm font-bold text-white hover:bg-[#972c0f]"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}
      </dialog>
    </div>
  );
}
