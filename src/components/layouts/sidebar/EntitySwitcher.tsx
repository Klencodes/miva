// components/sidebar/EntitySwitcher.tsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ChevronDown,
  Building2,
  Check,
  Loader2,
  Settings2,
  MapPin,
} from "lucide-react";
import { useStore } from "../../../core/contexts/StoreProvider";
import { useModal } from "../../../core/hooks/useModal";
import { Entity } from "../../../core/types";
import OrganisationManagementModal from "./OrganisationManagementModal";


interface EntitySwitcherProps {
  entity: Entity | null;
  setEntity: (entity: Entity) => void;
  storeEntities: Entity[];
  setStoreEntities: (entities: Entity[]) => void;
  displayEntities: Entity[];
  loading: boolean;
  onOpen: () => void;
  onSelectEntity: (selected: Entity) => void;
  onAddEntity: () => void;
}

const EntitySwitcher: React.FC<EntitySwitcherProps> = ({
  entity,
  setEntity,
  storeEntities,
  setStoreEntities,
  displayEntities,
  loading,
  onOpen,
  onSelectEntity,
  onAddEntity,
}) => {
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { openModal } = useModal();
  const { user } = useStore();

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleOpen = useCallback(() => {
    setOpen((prev) => !prev);
    if (!open) {
      onOpen(); // Fetch entities when opening dropdown
    }
  }, [open, onOpen]);

  const handleSelectEntity = useCallback(
    async (selected: Entity) => {
      if (selected.uuid === entity?.uuid) {
        setOpen(false);
        return;
      }

      setSwitching(selected.uuid);
      try {
        onSelectEntity(selected);
        setOpen(false);
      } catch (err) {
        console.error("Failed to switch entity:", err);
      } finally {
        setSwitching(null);
      }
    },
    [entity, onSelectEntity],
  );

  const handleManageOrganisations = async () => {
    setOpen(false);
    const result = await openModal(OrganisationManagementModal, {
      data: {
        entities: displayEntities,
        currentEntity: entity,
      },
      size: "xl",
      side: "right",
    });
    if (result?.success) {
      onAddEntity(); // Refresh the entity list
      if (result?.data?.selectedEntity) {
        onSelectEntity(result.data.selectedEntity);
      }
    }
  };

  // Display values
  const entityName = entity?.name || "Select Organisation";
  const entityInitial = entityName.charAt(0).toUpperCase();
  const isBranch = !!entity?.branch && entity.branch !== entity.name;

  return (
    <div ref={dropdownRef} className="relative">
      {/* Trigger button */}
      <button
        onClick={handleOpen}
        className="flex items-center gap-3 w-full px-3 py-2.5 text-left mt-4
          hover:bg-white/[0.05] transition-colors duration-200
          focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {/* Entity avatar */}
        <div
          className="w-7 h-7 rounded-md flex-shrink-0 flex items-center justify-center
          bg-gradient-to-br from-indigo-500 to-sky-500 text-white text-[11px] font-bold"
        >
          {entityInitial}
        </div>

        {/* Entity name & role */}
        <div className="flex-1 min-w-0">
          <p className="text-[13.5px] font-semibold text-text-light truncate">
            {entityName}
          </p>
          <p className="text-[11.5px] text-text truncate">
            {isBranch ? `Branch` : 'Organisation'}
          </p>
        </div>

        {/* Chevron */}
        <span
          className={`text-text-light flex-shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        >
          <ChevronDown size={14} />
        </span>
      </button>
      <div className="border-b border-border mt-4"></div>

      {/* Dropdown */}
      {open && (
        <div
          className="absolute top-full left-2 right-2 z-50
            bg-card border border-border rounded-xl shadow-xl
            overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150"
          role="listbox"
          aria-label="Select organisation"
        >
          {/* Header */}
          <div className="px-3 py-2 border-b border-border flex items-center justify-between">
            <p className="text-[10.5px] font-semibold tracking-[0.1em] uppercase text-text-light">
              Switch Organisation
            </p>
            {user?.role === "admin" && (
              <button
                onClick={handleManageOrganisations}
                className="flex items-center gap-1.5 text-[11px] text-primary hover:opacity-80 transition-opacity"
              >
                <Settings2 size={13} />
                Manage
              </button>
            )}
          </div>

          {/* Entity list - simplified view */}
          <div className="max-h-52 overflow-y-auto py-1">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-5 text-text-light">
                <Loader2 size={14} className="animate-spin" />
                <span className="text-[12px]">Loading...</span>
              </div>
            ) : displayEntities.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 py-5 px-3 text-center">
                <Building2 size={18} className="text-text-light opacity-50" />
                <p className="text-[12px] text-text-light">
                  No organisations found
                </p>
                {user?.role === "admin" && (
                  <button
                    onClick={handleManageOrganisations}
                    className="text-xs text-primary hover:underline mt-1"
                  >
                    Create your first organisation
                  </button>
                )}
              </div>
            ) : (
              // Simple list of all entities (organizations and branches)
              displayEntities.map((e: Entity) => {
                const isActive = e.uuid === entity?.uuid;
                const isSwitching = switching === e.uuid;
                const isBranchItem = !!e.branch && e.branch !== e.name;

                return (
                  <button
                    key={e.uuid}
                    role="option"
                    aria-selected={isActive}
                    onClick={() => handleSelectEntity(e)}
                    disabled={isSwitching}
                    className={[
                      "flex items-center gap-3 w-full px-3 py-2.5 text-left",
                      "transition-colors duration-150",
                      isActive
                        ? "bg-primary-30 text-primary"
                        : "hover:bg-white/[0.05] text-text-light",
                    ].join(" ")}
                  >
                    {/* Avatar */}
                    <div
                      className={[
                        "w-6 h-6 rounded-md flex-shrink-0 flex items-center justify-center",
                        "text-white text-[10px] font-bold",
                        isActive
                          ? isBranchItem
                            ? "bg-gradient-to-br from-emerald-500 to-teal-500"
                            : "bg-gradient-to-br from-indigo-500 to-sky-500"
                          : "bg-white/10",
                      ].join(" ")}
                    >
                      {isBranchItem ? (
                        <MapPin size={10} />
                      ) : (
                        e.name?.charAt(0).toUpperCase()
                      )}
                    </div>

                    {/* Name */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[12.5px] font-medium truncate">
                          {e.name}
                        </p>
                        {isBranchItem && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/5 text-text-light/60">
                            branch
                          </span>
                        )}
                      </div>
                      {e.branch && (
                        <p className="text-[10.5px] text-text truncate opacity-70">
                          {e.branch}
                        </p>
                      )}
                    </div>

                    {/* Active check / spinner */}
                    <span className="flex-shrink-0">
                      {isSwitching ? (
                        <Loader2
                          size={13}
                          className="animate-spin text-text-light"
                        />
                      ) : isActive ? (
                        <Check size={13} className="text-primary" />
                      ) : null}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer action - Manage Organisations */}
          {user?.role === "admin" && (
            <div className="border-t border-border p-1.5">
              <button
                onClick={handleManageOrganisations}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg
                  text-[12px] text-text-light hover:bg-white/[0.05]
                  transition-colors duration-150"
              >
                <Settings2 size={13} />
                Manage Organisations
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EntitySwitcher;