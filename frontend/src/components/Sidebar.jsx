import { useEffect, useRef, useState } from "react";
import {
  Plus,
  MessageSquare,
  LogOut,
  User,
  PenSquare,
  Menu,
  X,
  Trash2,
  Pencil,
  Check,
  Settings,
  Sun,
  Moon,
  Search
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import api from "../utils/axios";
import { hardReload } from "../utils/hardReload";
import { setUserData } from "../redux/user.slice";
import {
  createConversation,
  deleteConversation,
  getConversations,
  updateConversations
} from "../features/conversation.api";
import {
  addConversation,
  removeConversation,
  setConvTitle,
  setConversations,
  setSelectedConversation
} from "../redux/conversation.slice";
import { getMessages } from "../features/message.api";
import { setArtifacts, setMessages } from "../redux/message.slice";

export default function Sidebar({ onOpenAuth }) {
  const [hovered, setHovered] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("smartchat_theme") || "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("smartchat_theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);
  const [newName, setNewName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [settingsMsg, setSettingsMsg] = useState("");
  const [settingsErr, setSettingsErr] = useState("");
  const [settingsLoading, setSettingsLoading] = useState(false);

  const openSettings = () => {
    setNewName(userData?.name || "");
    setCurrentPassword("");
    setNewPassword("");
    setSettingsMsg("");
    setSettingsErr("");
    setShowSettings(true);
  };

  const handleUpdateName = async (e) => {
    e.preventDefault();
    setSettingsMsg("");
    setSettingsErr("");
    setSettingsLoading(true);
    try {
      const { data } = await api.patch("/api/auth/update-name", {
        name: newName
      });
      dispatch(setUserData(data.user));
      setSettingsMsg("Name updated successfully.");
    } catch (err) {
      setSettingsErr(
        err.response?.data?.message || err.message || "Failed to update name."
      );
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSettingsMsg("");
    setSettingsErr("");
    setSettingsLoading(true);
    try {
      const { data } = await api.patch("/api/auth/change-password", {
        currentPassword,
        newPassword
      });
      setCurrentPassword("");
      setNewPassword("");
      setSettingsMsg(data.message || "Password updated successfully.");
    } catch (err) {
      setSettingsErr(
        err.response?.data?.message ||
          err.message ||
          "Failed to change password."
      );
    } finally {
      setSettingsLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setSettingsErr("");
    setSettingsLoading(true);
    try {
      await api.delete("/api/auth/delete-account");
      setShowDeleteConfirm(false);
      setShowSettings(false);
      dispatch(setUserData(null));
      dispatch(setConversations([]));
      dispatch(setSelectedConversation(null));
      dispatch(setMessages([]));
      dispatch(setArtifacts([]));
    } catch (err) {
      setSettingsErr(
        err.response?.data?.message ||
          err.message ||
          "Failed to delete account."
      );
    } finally {
      setSettingsLoading(false);
    }
  };
  const { userData } = useSelector((state) => state.user);
  const { conversations, selectedConversation } = useSelector(
    (state) => state.conversation
  );
  const filteredConversations = searchQuery.trim()
    ? conversations.filter((chat) =>
        (chat.title || "").toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : conversations;
  const dispatch = useDispatch();
  const restoredConversation = useRef(false);

  const logout = async () => {
    try {
      await api.get("/api/auth/logout");
    } catch (error) {
      console.error(error);
    } finally {
      try {
        localStorage.removeItem("smartchat_selected_conv");
      } catch {
        // ignore storage errors
      }
      dispatch(setUserData(null));
      await hardReload();
    }
  };

  useEffect(() => {
    if (!userData?._id) {
      restoredConversation.current = false;
      return;
    }

    let cancelled = false;

    const fetchConversations = async () => {
      try {
        const data = await getConversations();
        if (cancelled) return;

        dispatch(setConversations(data));

        if (!restoredConversation.current) {
          restoredConversation.current = true;
          const savedConvId = localStorage.getItem("smartchat_selected_conv");
          if (savedConvId === "new") {
            dispatch(setSelectedConversation(null));
          } else if (data.length > 0) {
            const matched = savedConvId
              ? data.find((c) => c._id === savedConvId)
              : null;
            dispatch(setSelectedConversation(matched || data[0]));
          }
        }
      } catch (error) {
        if (!cancelled) {
          console.error(error);
        }
      }
    };

    fetchConversations();

    return () => {
      cancelled = true;
    };
  }, [userData?._id, dispatch]);

  const handleCreateConversation = () => {
    localStorage.setItem("smartchat_selected_conv", "new");
    dispatch(setSelectedConversation(null));
    dispatch(setMessages([]));
    dispatch(setArtifacts([]));
    setMobileOpen(false);
  };

  const handleSelectConversation = async (conversation) => {
    setMobileOpen(false);
    localStorage.setItem("smartchat_selected_conv", conversation._id);
    dispatch(setSelectedConversation(conversation));
    const messages = await getMessages(conversation._id);
    dispatch(setMessages(messages));
    const latestArtifactMessage = [...messages]
      .reverse()
      .find((msg) => msg.artifacts && msg.artifacts.length > 0);
    dispatch(setArtifacts(latestArtifactMessage ? latestArtifactMessage.artifacts : []));
  };

  const handleStartRename = (e, chat) => {
    e.stopPropagation();
    setEditingId(chat._id);
    setEditingTitle(chat.title || "");
  };

  const handleCancelRename = (e) => {
    e?.stopPropagation();
    setEditingId(null);
    setEditingTitle("");
  };

  const handleSaveRename = async (e, conversationId) => {
    e?.stopPropagation();
    const trimmed = editingTitle.trim();
    if (!trimmed) {
      handleCancelRename();
      return;
    }

    try {
      await updateConversations(conversationId, trimmed);
      dispatch(setConvTitle({ conversationId, title: trimmed }));
    } catch (error) {
      console.error("Failed to rename conversation:", error);
    } finally {
      setEditingId(null);
      setEditingTitle("");
    }
  };

  const handleDeleteConversation = async (e, conversationId) => {
    e.stopPropagation();

    try {
      await deleteConversation(conversationId);
      const deletingActive = selectedConversation?._id === conversationId;
      dispatch(removeConversation(conversationId));

      if (deletingActive) {
        dispatch(setMessages([]));
        dispatch(setArtifacts([]));
      }
    } catch (error) {
      console.error("Failed to delete conversation:", error);
    }
  };

  const PanelIcon = () => (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="9" y1="3" x2="9" y2="21" />
    </svg>
  );

  /* ── Collapsed rail — desktop only ── */
  const CollapsedRail = () => (
    <div className="hidden lg:flex flex-col items-center w-[56px] h-screen bg-[#f8fafc] border-r border-slate-200 py-4 gap-1 shrink-0">
      <button
        onClick={() => setCollapsed(false)}
        className="flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors duration-150 bg-transparent border-none cursor-pointer mb-1"
      >
        <PanelIcon />
      </button>

      <button
        onClick={handleCreateConversation}
        className="flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors duration-150 bg-transparent border-none cursor-pointer"
      >
        <Plus size={17} />
      </button>

      <div className="flex-1 flex flex-col items-center gap-1 overflow-y-auto w-full px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden mt-1">
        {conversations.map((chat) => {
          const isActive = selectedConversation?._id === chat._id;
          return (
            <button
              key={chat._id}
              onClick={() => handleSelectConversation(chat)}
              title={chat.title}
              className={`flex items-center justify-center w-9 h-9 rounded-xl transition-colors duration-150 border-none cursor-pointer
                ${isActive ? "bg-indigo-50 text-indigo-600" : "bg-transparent text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"}`}
            >
              <MessageSquare size={15} />
            </button>
          );
        })}
      </div>

      <div className="mt-auto">
        {userData && (
          <div className="relative">
            {userData.avatar ? (
              <img
                src={userData.avatar}
                alt={userData.name}
                className="w-8 h-8 rounded-[8px] object-cover border-2 border-indigo-200"
              />
            ) : (
              <div className="w-8 h-8 rounded-[8px] bg-slate-200 flex items-center justify-center">
                <User size={14} className="text-slate-600" />
              </div>
            )}
            <span className="absolute -bottom-px -right-px w-2 h-2 bg-emerald-500 rounded-full border-[1.5px] border-[#f8fafc] block" />
          </div>
        )}
      </div>
    </div>
  );

  /* ── Full sidebar content (rendered as JSX to preserve input focus) ── */
  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-slate-200">
        {/* Desktop collapse */}
        <button
          onClick={() => setCollapsed(true)}
          className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors duration-150 bg-transparent border-none cursor-pointer"
        >
          <PanelIcon />
        </button>

        {/* Mobile close */}
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors duration-150 bg-transparent border-none cursor-pointer"
        >
          <X size={15} />
        </button>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          <img
            src="/smartchat-logo.jpg"
            alt="SmartChat"
            className="h-7 w-7 rounded-lg object-cover border border-slate-200 shadow-sm shrink-0"
          />
          <span className="text-[16px] font-semibold text-slate-900 tracking-tight truncate">
            SmartChat
          </span>
        </div>

        <button
          onClick={handleCreateConversation}
          className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors duration-150 bg-transparent border-none cursor-pointer"
        >
          <PenSquare size={14} />
        </button>
      </div>

      {/* Search chats */}
      <div className="px-4 pt-3">
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-[12.5px] text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-400 transition-colors"
          />
        </div>
      </div>

      {/* New Chat */}
      <div className="px-4 pt-3 pb-1">
        <button
          onClick={handleCreateConversation}
          className="w-full flex items-center justify-center gap-2 text-sm font-medium text-white bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl py-[10px] border-none cursor-pointer hover:from-indigo-500 hover:to-violet-500 shadow-sm shadow-indigo-500/20 transition-all duration-150"
        >
          <Plus size={15} />
          New Chat
        </button>
      </div>

      {conversations.length == 0 ? (
        <div className="px-5 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-slate-400">
          No recent conversations
        </div>
      ) : (
        <p className="px-5 pt-4 pb-1.5 text-[10.5px] font-semibold uppercase tracking-widest text-slate-400">
          Recents
        </p>
      )}

      {/* Section label */}

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {filteredConversations.map((chat) => {
          const isActive = selectedConversation?._id === chat._id;
          const isHov = hovered === chat._id;
          return (
            <div
              key={chat._id}
              onClick={() => handleSelectConversation(chat)}
              onMouseEnter={() => setHovered(chat._id)}
              onMouseLeave={() => setHovered(null)}
              className={`flex items-center gap-2.5 cursor-pointer mb-0.5 px-3 py-2.5 rounded-[10px] border transition-colors duration-150
                ${isActive
                  ? "bg-white border-slate-200 shadow-xs"
                  : isHov
                    ? "bg-slate-200/50 border-transparent"
                    : "bg-transparent border-transparent"
                }`}
            >
              <div
                className={`flex items-center justify-center shrink-0 w-[28px] h-[28px] rounded-lg transition-colors duration-150
                ${isActive ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500"}`}
              >
                <MessageSquare size={13} />
              </div>
              {editingId === chat._id ? (
                <div
                  className="flex-1 min-w-0 flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    autoFocus
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveRename(e, chat._id);
                      if (e.key === "Escape") handleCancelRename(e);
                    }}
                    className="flex-1 min-w-0 bg-white border border-indigo-400 rounded-md px-2 py-0.5 text-[12.5px] text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Save title"
                    title="Save"
                    onClick={(e) => handleSaveRename(e, chat._id)}
                    className="shrink-0 flex items-center justify-center w-6 h-6 rounded-md border-none bg-transparent text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                  >
                    <Check size={13} />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel rename"
                    title="Cancel"
                    onClick={handleCancelRename}
                    className="shrink-0 flex items-center justify-center w-6 h-6 rounded-md border-none bg-transparent text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              ) : (
                <>
                  <p
                    className={`flex-1 min-w-0 text-[13px] font-medium truncate ${isActive ? "text-slate-900" : "text-slate-700"}`}
                  >
                    {chat.title}
                  </p>
                  <div
                    className={`shrink-0 flex items-center gap-0.5 transition-all duration-150 ${isHov || isActive ? "opacity-100" : "opacity-0 lg:opacity-0"
                      }`}
                  >
                    <button
                      type="button"
                      aria-label={`Rename ${chat.title}`}
                      title="Rename chat"
                      onClick={(e) => handleStartRename(e, chat)}
                      className="flex items-center justify-center w-6 h-6 rounded-md border-none bg-transparent text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer transition-colors"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${chat.title}`}
                      title="Delete chat"
                      onClick={(e) => handleDeleteConversation(e, chat._id)}
                      className="flex items-center justify-center w-6 h-6 rounded-md border-none bg-transparent text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Light / Dark Theme Switch */}
      <div className="px-3.5 pt-2.5 pb-1">
        <div className="smart-theme-toggle grid grid-cols-2 gap-1 rounded-xl bg-slate-100 border border-slate-200 p-1">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-medium border-none cursor-pointer transition-all ${
              theme === "light"
                ? "smart-theme-pill-active bg-white text-slate-900 shadow-xs"
                : "bg-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Sun size={13} />
            Light
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12px] font-medium border-none cursor-pointer transition-all ${
              theme === "dark"
                ? "smart-theme-pill-active bg-white text-slate-900 shadow-xs"
                : "bg-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Moon size={13} />
            Dark
          </button>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-2.5 my-2 h-px bg-slate-200" />

      {/* Footer */}
      <div className="px-3.5 py-3.5">
        {userData ? (
          <div className="flex items-center gap-2.5 cursor-pointer rounded-xl px-3 py-2.5 hover:bg-slate-200/60 transition-colors duration-150">
            <div className="relative shrink-0">
              {!userData?.avatar || imageError ? (
                <div className="w-9 h-9 rounded-[10px] bg-slate-200 flex items-center justify-center">
                  <User size={15} className="text-slate-600" />
                </div>
              ) : (
                <img
                  src={userData.avatar}
                  alt={userData.name}
                  className="w-9 h-9 rounded-[10px] object-cover border-2 border-indigo-200"
                  onError={() => setImageError(true)}
                />
              )}
              <span className="absolute -bottom-px -right-px w-[9px] h-[9px] bg-emerald-500 rounded-full border-2 border-[#f8fafc] block" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13.5px] font-semibold text-slate-900 truncate">
                {userData.name}
              </p>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={openSettings}
                title="Settings"
                aria-label="Settings"
                className="flex items-center justify-center w-7 h-7 rounded-[7px] border-none bg-transparent text-slate-500 cursor-pointer hover:bg-slate-200 hover:text-slate-800 transition-all duration-150"
              >
                <Settings size={14} />
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                title="Logout"
                aria-label="Logout"
                className="flex items-center justify-center w-7 h-7 rounded-[7px] border-none bg-transparent text-slate-500 cursor-pointer hover:bg-rose-100 hover:text-rose-600 transition-all duration-150"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="px-1">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuth?.();
              }}
              className="w-full flex items-center justify-center gap-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl py-[11px] cursor-pointer hover:bg-slate-50 transition-colors duration-150"
            >
              Login
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (collapsed) return <CollapsedRail />;

  return (
    <>
      {/* ── Mobile hamburger ── */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-50 flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shadow-sm transition-colors duration-150 cursor-pointer"
      >
        <Menu size={16} />
      </button>

      {/* ── Mobile backdrop ── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm"
        />
      )}

      {/* ── Sidebar panel ── */}
      <div
        className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-[270px] h-dvh lg:h-screen shrink-0
        bg-[#f8fafc] border-r border-slate-200
        transition-transform duration-250
        ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}
      >
        {sidebarContent}
      </div>

      {/* ── Logout Confirmation Modal ── */}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="w-full max-w-[360px] rounded-2xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/15 p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 border border-rose-200/70 shrink-0">
                <LogOut size={18} className="text-rose-600" />
              </div>
              <div>
                <h3 className="text-[15.5px] font-semibold text-slate-900">
                  Log out of SmartChat?
                </h3>
                <p className="text-[12.5px] text-slate-500">
                  You can sign back in anytime with Google.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 rounded-xl text-[13px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border-none cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  logout();
                }}
                className="px-4 py-2 rounded-xl text-[13px] font-medium text-white bg-rose-600 hover:bg-rose-700 border-none cursor-pointer transition-colors shadow-sm"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Settings Modal ── */}
      {showSettings && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/35 backdrop-blur-sm p-4"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="w-full max-w-[440px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/15 p-6 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 border border-indigo-200">
                  <Settings size={15} className="text-indigo-600" />
                </div>
                <h3 className="text-[16px] font-semibold text-slate-900">
                  Settings
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 bg-transparent border-none cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {userData && (
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                {userData.avatar ? (
                  <img
                    src={userData.avatar}
                    alt={userData.name}
                    className="h-10 w-10 rounded-xl object-cover border border-slate-200"
                    onError={(e) => e.currentTarget.remove()}
                  />
                ) : (
                  <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                    <User size={18} />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-slate-900 truncate">
                    {userData.name}
                  </p>
                  <p className="text-[12px] text-slate-500 truncate">
                    {userData.email}
                  </p>
                </div>
              </div>
            )}

            {settingsErr && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-[12.5px] text-rose-700">
                {settingsErr}
              </div>
            )}
            {settingsMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-[12.5px] text-emerald-700">
                {settingsMsg}
              </div>
            )}

            {/* Change Name */}
            <form onSubmit={handleUpdateName} className="flex flex-col gap-2">
              <label className="text-[12px] font-semibold text-slate-700 uppercase tracking-wide">
                Change Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  minLength={2}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Enter your name"
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 outline-none focus:bg-white focus:border-indigo-400"
                />
                <button
                  type="submit"
                  disabled={settingsLoading || !newName.trim()}
                  className="px-4 py-2 rounded-xl text-[12.5px] font-medium text-white bg-indigo-600 hover:bg-indigo-700 border-none cursor-pointer disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </form>

            {/* Change Password */}
            <form onSubmit={handleChangePassword} className="flex flex-col gap-2 pt-2 border-t border-slate-100">
              <label className="text-[12px] font-semibold text-slate-700 uppercase tracking-wide">
                Change Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 outline-none focus:bg-white focus:border-indigo-400"
              />
              <div className="flex gap-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 outline-none focus:bg-white focus:border-indigo-400"
                />
                <button
                  type="submit"
                  disabled={settingsLoading || newPassword.length < 6}
                  className="px-4 py-2 rounded-xl text-[12.5px] font-medium text-white bg-indigo-600 hover:bg-indigo-700 border-none cursor-pointer disabled:opacity-50"
                >
                  Update
                </button>
              </div>
            </form>

            {/* Theme Info */}
            <div className="flex items-center justify-between py-2 border-t border-slate-100 text-[13px]">
              <span className="text-slate-600">Theme</span>
              <span className="font-medium text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-full text-[11.5px]">
                Light (Default)
              </span>
            </div>

            {/* Danger Zone — Delete Account */}
            <div className="flex items-center justify-between rounded-xl bg-rose-50/70 border border-rose-200/80 p-3.5">
              <div>
                <p className="text-[13px] font-semibold text-rose-700">
                  Delete Account
                </p>
                <p className="text-[11.5px] text-rose-600/80">
                  Permanently remove your SmartChat account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-3.5 py-1.5 rounded-lg text-[12px] font-medium text-white bg-rose-600 hover:bg-rose-700 border-none cursor-pointer transition-colors"
              >
                Delete
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowSettings(false);
                  setShowLogoutConfirm(true);
                }}
                className="px-4 py-2 rounded-xl text-[13px] font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 cursor-pointer transition-colors"
              >
                Log out
              </button>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 rounded-xl text-[13px] font-medium text-white bg-slate-900 hover:bg-slate-800 border-none cursor-pointer transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Account Confirmation Modal ── */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="w-full max-w-[360px] rounded-2xl bg-white border border-rose-200 shadow-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 border border-rose-200 shrink-0">
                <Trash2 size={18} className="text-rose-600" />
              </div>
              <div>
                <h3 className="text-[15.5px] font-semibold text-slate-900">
                  Delete your account?
                </h3>
                <p className="text-[12.5px] text-slate-500">
                  This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl text-[13px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={settingsLoading}
                onClick={handleDeleteAccount}
                className="px-4 py-2 rounded-xl text-[13px] font-medium text-white bg-rose-600 hover:bg-rose-700 border-none cursor-pointer disabled:opacity-50"
              >
                {settingsLoading ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
