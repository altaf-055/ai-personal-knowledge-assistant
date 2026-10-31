"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  MessageSquare,
  Files,
  Database,
  BarChart3,
  Settings,
  Plus,
  Sparkles,
  Search,
  Bell,
  ChevronLeft,
  User,
  Menu,
  X,
  Check,
  CheckCircle2,
  FolderPlus,
  ExternalLink,
  Shield,
  Layers,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const sidebarLinks = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/documents", label: "Documents", icon: Files },
  { href: "/knowledge-bases", label: "Knowledge Bases", icon: Database },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userFullName, setUserFullName] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Fetch current user info
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email ?? null);
        setUserFullName(user.user_metadata?.full_name ?? null);
      }
    };
    fetchUser();
  }, [supabase.auth]);

  // Handle sign out
  const handleSignOut = async () => {
    setIsSigningOut(true);
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  // Create Workspace Modal state
  const [workspaceModalOpen, setWorkspaceModalOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newWorkspaceDesc, setNewWorkspaceDesc] = useState("");
  const [workspaceCreated, setWorkspaceCreated] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState("Default Workspace");

  // Keyboard shortcut for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setUserMenuOpen(false);
        setNotificationsOpen(false);
        setWorkspaceModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    setActiveWorkspace(newWorkspaceName);
    setWorkspaceCreated(true);
    setTimeout(() => {
      setWorkspaceCreated(false);
      setWorkspaceModalOpen(false);
      setNewWorkspaceName("");
      setNewWorkspaceDesc("");
    }, 1200);
  };

  const searchResults = [
    { title: "Dashboard Overview", href: "/dashboard", category: "Navigation" },
    { title: "Chat with Knowledge Base", href: "/chat", category: "AI Chat" },
    { title: "Document Library & Uploads", href: "/documents", category: "Documents" },
    { title: "Knowledge Bases & Vectors", href: "/knowledge-bases", category: "Knowledge" },
    { title: "Analytics & Usage Metrics", href: "/analytics", category: "Analytics" },
    { title: "System & AI Settings", href: "/settings", category: "Settings" },
  ].filter(
    (item) =>
      !searchQuery ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--background)]">
      {/* ─── Mobile Menu Backdrop ─── */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* ─── Left Sidebar ─── */}
      <motion.aside
        initial={false}
        animate={{
          width: sidebarCollapsed ? 76 : 260,
        }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--border)] bg-[var(--background-secondary)] transition-transform duration-200 lg:static lg:translate-x-0",
          mobileMenuOpen ? "translate-x-0 !w-[260px]" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo & App Name */}
        <div className="flex h-[64px] items-center justify-between border-b border-[var(--border)] px-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 overflow-hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 shadow-glow">
              <Sparkles className="h-4.5 w-4.5 text-white" />
            </div>
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <motion.div
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col leading-tight"
              >
                <span className="text-sm font-semibold tracking-tight text-white whitespace-nowrap">
                  AI Knowledge Assistant
                </span>
                <span className="text-[10px] text-blue-400 font-medium">
                  {activeWorkspace}
                </span>
              </motion.div>
            )}
          </Link>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1 text-[var(--foreground-muted)] hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
          <div className="px-2 pb-1 text-[10px] font-semibold tracking-wider text-[var(--foreground-muted)] uppercase">
            {(!sidebarCollapsed || mobileMenuOpen) && "Navigation"}
          </div>
          {sidebarLinks.map((link) => {
            const isActive =
              pathname === link.href ||
              (link.href !== "/dashboard" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "sidebar-link group",
                  isActive && "active",
                  sidebarCollapsed && !mobileMenuOpen && "justify-center px-0"
                )}
                title={sidebarCollapsed ? link.label : undefined}
              >
                <link.icon
                  className={cn(
                    "h-[18px] w-[18px] flex-shrink-0 transition-colors",
                    isActive
                      ? "text-blue-400"
                      : "text-[var(--foreground-muted)] group-hover:text-[var(--foreground-secondary)]"
                  )}
                />
                {(!sidebarCollapsed || mobileMenuOpen) && (
                  <span className="truncate text-sm font-medium">
                    {link.label}
                  </span>
                )}
                {isActive && (!sidebarCollapsed || mobileMenuOpen) && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Create Workspace Button */}
        <div className="border-t border-[var(--border)] p-3">
          <button
            onClick={() => setWorkspaceModalOpen(true)}
            className={cn(
              "flex w-full items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 px-3 py-2.5 text-sm font-medium text-white shadow-glow transition-all hover:shadow-glow-lg hover:brightness-110 active:scale-[0.98]",
              sidebarCollapsed && !mobileMenuOpen && "justify-center px-0"
            )}
            title="Create Workspace"
          >
            <Plus className="h-4 w-4 flex-shrink-0" />
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <span className="whitespace-nowrap">Create Workspace</span>
            )}
          </button>
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="hidden lg:flex absolute -right-3 top-[72px] z-40 h-6 w-6 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-muted)] shadow-sm hover:border-[var(--border-hover)] hover:text-white transition-colors"
          title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          <ChevronLeft
            className={cn(
              "h-3 w-3 transition-transform duration-200",
              sidebarCollapsed && "rotate-180"
            )}
          />
        </button>
      </motion.aside>

      {/* ─── Main Content Area ─── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Navigation Bar */}
        <header className="flex h-[64px] items-center justify-between border-b border-[var(--border)] bg-[var(--background-secondary)]/80 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            {/* Mobile hamburger button */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-[var(--foreground-muted)] hover:bg-[var(--surface)] hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Logo and Application name in top navbar */}
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-white hidden sm:inline">
                AI Knowledge Assistant
              </span>
              <span className="text-xs text-[var(--border-hover)] hidden sm:inline">/</span>
              <span className="text-xs font-medium text-[var(--foreground-secondary)] capitalize">
                {pathname.split("/").filter(Boolean).pop()?.replace("-", " ") || "Dashboard"}
              </span>
            </div>
          </div>

          {/* Right Header: Search Bar & Profile Avatar */}
          <div className="flex items-center gap-3">
            {/* Search Bar */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground-muted)] hover:border-[var(--border-hover)] hover:text-[var(--foreground-secondary)] transition-all shadow-sm"
            >
              <Search className="h-3.5 w-3.5 text-blue-400" />
              <span className="hidden sm:inline text-xs">Search documents & AI...</span>
              <kbd className="hidden rounded bg-[var(--background)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--foreground-muted)] border border-[var(--border)] sm:inline">
                ⌘K
              </kbd>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen(!notificationsOpen);
                  setUserMenuOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-muted)] hover:border-[var(--border-hover)] hover:text-white transition-colors"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute 1.5 -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_6px_rgba(59,130,246,0.8)]" />
              </button>

              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-80 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-elevated z-50"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--border)] pb-2 mb-2 px-1">
                      <span className="text-xs font-semibold text-white">Notifications</span>
                      <span className="text-[10px] text-blue-400">2 new</span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="rounded-lg bg-[var(--surface-hover)] p-2.5">
                        <p className="font-medium text-white">Vector indexing completed</p>
                        <p className="text-[11px] text-[var(--foreground-muted)] mt-0.5">
                          12 document chunks were successfully embedded into Supabase pgvector.
                        </p>
                      </div>
                      <div className="rounded-lg bg-[var(--surface-hover)] p-2.5">
                        <p className="font-medium text-white">New AI Model available</p>
                        <p className="text-[11px] text-[var(--foreground-muted)] mt-0.5">
                          Gemini 1.5 Pro & Claude 3.5 Sonnet retrieval ready.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile Avatar with Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  setUserMenuOpen(!userMenuOpen);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl p-1 hover:bg-[var(--surface)] transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-semibold text-white shadow-glow">
                  {userFullName ? userFullName.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
                </div>
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-elevated z-50"
                  >
                    <div className="border-b border-[var(--border)] px-3 py-2 mb-1">
                      <p className="text-xs font-semibold text-white truncate">
                        {userFullName || "Knowledge Assistant User"}
                      </p>
                      <p className="text-[11px] text-[var(--foreground-muted)] truncate">
                        {userEmail || "Not signed in"}
                      </p>
                    </div>

                    <Link
                      href="/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)] hover:text-white"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      Workspace Settings
                    </Link>
                    <Link
                      href="/documents"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)] hover:text-white"
                    >
                      <Files className="h-3.5 w-3.5" />
                      Document Library
                    </Link>

                    <div className="border-t border-[var(--border)] mt-1 pt-1">
                      <button
                        type="button"
                        disabled={isSigningOut}
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-red-400 hover:bg-red-500/10 cursor-pointer disabled:opacity-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        {isSigningOut ? "Signing out..." : "Sign Out"}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* ─── Search Overlay Modal (⌘K) ─── */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-md pt-[15vh] px-4"
              onClick={() => setSearchOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-elevated"
              >
                <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5">
                  <Search className="h-5 w-5 text-blue-400" />
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search documents, conversations, knowledge bases..."
                    className="flex-1 bg-transparent text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:outline-none"
                  />
                  <kbd className="rounded border border-[var(--border)] bg-[var(--background)] px-2 py-0.5 text-xs text-[var(--foreground-muted)]">
                    ESC
                  </kbd>
                </div>

                <div className="max-h-72 overflow-y-auto p-2">
                  <p className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-[var(--foreground-muted)] uppercase">
                    Quick Navigation & Results
                  </p>
                  {searchResults.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[var(--foreground-muted)]">
                      No results matching &ldquo;{searchQuery}&rdquo;
                    </div>
                  ) : (
                    searchResults.map((res) => (
                      <button
                        key={res.href}
                        onClick={() => {
                          router.push(res.href);
                          setSearchOpen(false);
                          setSearchQuery("");
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-colors hover:bg-[var(--surface-hover)] group"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-white font-medium group-hover:text-blue-300">
                            {res.title}
                          </span>
                        </div>
                        <span className="rounded bg-[var(--surface-active)] px-2 py-0.5 text-[10px] text-[var(--foreground-muted)]">
                          {res.category}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── Create Workspace Modal ─── */}
        <AnimatePresence>
          {workspaceModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
              onClick={() => setWorkspaceModalOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-elevated"
              >
                <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      <FolderPlus className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-white">Create New Workspace</h2>
                      <p className="text-xs text-[var(--foreground-muted)]">Organize distinct knowledge domains</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setWorkspaceModalOpen(false)}
                    className="rounded-lg p-1 text-[var(--foreground-muted)] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {workspaceCreated ? (
                  <div className="py-8 text-center">
                    <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400 animate-bounce" />
                    <p className="mt-3 text-sm font-semibold text-white">Workspace created!</p>
                    <p className="text-xs text-[var(--foreground-muted)] mt-1">Switched to {activeWorkspace}</p>
                  </div>
                ) : (
                  <form onSubmit={handleCreateWorkspace} className="mt-4 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                        Workspace Name
                      </label>
                      <input
                        required
                        value={newWorkspaceName}
                        onChange={(e) => setNewWorkspaceName(e.target.value)}
                        placeholder="e.g. Acme Engineering, Product Research..."
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--foreground-secondary)] mb-1">
                        Description (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={newWorkspaceDesc}
                        onChange={(e) => setNewWorkspaceDesc(e.target.value)}
                        placeholder="Purpose of this knowledge base workspace..."
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-white placeholder:text-[var(--foreground-muted)] focus:border-blue-500 focus:outline-none resize-none"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setWorkspaceModalOpen(false)}
                        className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white shadow-glow hover:bg-blue-500 transition-colors"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Create Workspace
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
