// components/Header.tsx
import { Bell, InfoIcon, Menu, Moon, SunDimIcon } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useTheme } from "../../../core/contexts/ThemeProvider";
import { useNavigate } from "react-router-dom";
import { useStore } from "../../../core/contexts/StoreProvider";
import UserService from "../../../core/services/user";
import { eventService } from "../../../core/services/events";
import { Entity } from "../../../core/types";
import EntitySwitcher from "./EntitySwitcher";

// ─── Types ────────────────────────────────────────────────────────────────────
interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

// ─── Header Component ─────────────────────────────────────────────────────────
const Header: React.FC<HeaderProps> = ({ sidebarOpen, onToggleSidebar }) => {
  const { toggleTheme, isDark } = useTheme();
  const [online, setOnline] = useState<boolean>(true);
  const navigate = useNavigate();
  
  // ── Store ──────────────────────────────────────────────────────────────────
  const { 
    user, 
    entity, 
    branch, 
    setEntity, 
    setBranch, 
    setStoreEntities,
  } = useStore();

  // ── Local state ──────────────────────────────────────────────────────────
  const [localEntities, setLocalEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(false);

  // ── Online/Offline detection ──────────────────────────────────────────────
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if (!navigator.onLine) {
      handleOffline();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // ── Fetch entities ──────────────────────────────────────────────────────
  const fetchEntities = React.useCallback(async () => {
    if (localEntities.length > 0) {
      return localEntities.filter((e: Entity) => e.id !== "ALL_ENTITIES");
    }

    setLoading(true);
    try {
      const res = await UserService.getMyEntities();
      const entities: Entity[] = res?.results || [];

      const filteredEntities = entities.filter(
        (e: Entity) => e.id !== "ALL_ENTITIES",
      );

      setLocalEntities(filteredEntities);
      setStoreEntities(filteredEntities);

      if (!entity && filteredEntities.length > 0) {
        setEntity(filteredEntities[0]);
        eventService.triggerRefresh();
      }

      return filteredEntities;
    } catch (err) {
      console.error("Failed to load entities:", err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [localEntities, setStoreEntities, entity, setEntity]);

  // ── Handle entity selection ────────────────────────────────────────────
  const handleSelectEntity = React.useCallback(
    (selected: Entity) => {
      if (selected.id === entity?.id) return;
      setEntity(selected);
      eventService.triggerRefresh();
    },
    [entity, setEntity],
  );

  // ── Initial fetch ──────────────────────────────────────────────────────
  useEffect(() => {
    if (localEntities.length === 0) {
      fetchEntities();
    }
    // eslint-disable-next-line
  }, []);

  // ── Display entities ──────────────────────────────────────────────────
  const displayEntities = localEntities.filter(
    (e: Entity) => e.id !== "ALL_ENTITIES",
  );

  // ── Get user initials ──────────────────────────────────────────────────
  const getInitials = () => {
    if (user?.name) {
      return user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return "?";
  };

  return (
    <header
      className={[
        "fixed top-0 left-0 right-0 h-16 z-[100]",
        "backdrop-blur-xl",
        "border-b border-border",
        "flex items-center pr-4 gap-3",
        "bg-card",
        `${!online ? 'border-danger' : 'border-success'}`
      ].join(" ")}
    >
      {/* ── Logo ── */}
      <div className="flex items-center flex-shrink-0 w-[260px]">
        <div className="w-full h-[50px] flex items-center pl-4">
          <img
            src="/logo.png"
            alt="Logo"
            className="h-full w-auto object-contain"
          />
        </div>
      </div>

      {/* ── Toggle button ── */}
      <button
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
        aria-expanded={sidebarOpen}
        className="p-2 hover:bg-white/[0.05] rounded-lg transition-colors"
      >
        <Menu size={20} />
      </button>

      {/* ── Entity Switcher ── */}
      <div className="flex-1 min-w-[200px] max-w-[300px]">
        <EntitySwitcher
          user={user}
          entity={entity}
          branch={branch}
          setEntity={setEntity}
          setBranch={setBranch}
          storeEntities={localEntities}
          setStoreEntities={setLocalEntities}
          displayEntities={displayEntities}
          loading={loading}
          onOpen={fetchEntities}
          onSelectEntity={handleSelectEntity}
        />
      </div>

      {/* ── Right actions ── */}
      <div className="flex items-center gap-1.5 ml-auto">
        {/* Help */}
        <button 
          aria-label="Knowledge base" 
          onClick={() => navigate("/knowledge-base")}
          className="p-2 hover:bg-white/[0.05] rounded-lg transition-colors"
        >
          <InfoIcon size={19} />
        </button>

        {/* Theme toggle */}
        <button
          onClick={() => toggleTheme()}
          aria-label="Toggle theme"
          className="p-2 hover:bg-white/[0.05] rounded-lg transition-colors"
        >
          {isDark ? <SunDimIcon size={20} /> : <Moon size={20} />}
        </button>

        {/* Notifications */}
        <button 
          aria-label="Notifications" 
          className="relative p-2 hover:bg-white/[0.05] rounded-lg transition-colors" 
          onClick={() => navigate("/notifications")}
        >
          <Bell size={20} />
          <span
            className="absolute -top-1 right-0 w-[7px] h-[7px] rounded-full
              bg-danger border-[1.5px] border-danger"
            aria-hidden="true"
          />
        </button>

        {/* Divider */}
        <div className="w-px h-6 bg-white/[0.08] mx-1" aria-hidden="true" />

        {/* User avatar */}
        <button
          aria-label="Open user menu"
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0
            bg-gradient-to-br from-sky-400 to-indigo-400
            border-2 border-sky-400/30 text-white text-xs font-bold"
        >
          {getInitials()}
        </button>
      </div>
    </header>
  );
};

export default Header;