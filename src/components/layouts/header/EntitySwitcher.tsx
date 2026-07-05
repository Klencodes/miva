// EntitySwitcher.tsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  ChevronDown,
  Building2,
  Check,
  Loader2,
  Settings2,
  MapPin,
  X,
  Search,
} from "lucide-react";
import { useModal } from "../../../core/hooks/useModal";
import { Entity, Branch, IUser } from "../../../core/types";
import OrganisationManagementModal from "./OrganisationManagementModal";
import CreateOrganisationModal from "./CreateOrganisationModal";
import CreateBranchModal from "./CreateBranchModal";

interface EntitySwitcherProps {
  entity: Entity | null;
  branch: Branch | null;
  setEntity: (entity: Entity) => void;
  setBranch: (branch: Branch | null) => void;
  storeEntities: Entity[];
  setStoreEntities: (entities: Entity[]) => void;
  displayEntities: Entity[];
  loading: boolean;
  onOpen: () => void;
  onSelectEntity: (selected: Entity) => void;
  user: IUser | null;
}

interface DisplayItem {
  id: string;
  name: string;
  type: "organisation" | "branch";
  parentName?: string;
  parentId?: string;
  isActive: boolean;
  isHeadquarters?: boolean;
}

const EntitySwitcher: React.FC<EntitySwitcherProps> = ({
  entity,
  branch,
  user,
  setBranch,
  displayEntities,
  loading,
  onOpen,
  onSelectEntity,
}) => {
  const [open, setOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const modalRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { openModal } = useModal();

  const displayItems = useMemo((): DisplayItem[] => {
    const items: DisplayItem[] = [];

    displayEntities.forEach((org) => {
      items.push({
        id: org.id,
        name: org.name || "Unnamed Organisation",
        type: "organisation",
        isActive: org.is_active !== false,
      });

      if (org.branches && Array.isArray(org.branches)) {
        org.branches.forEach((b: Branch) => {
          items.push({
            id: b.id,
            name: b.name || "Unnamed Branch",
            type: "branch",
            parentName: org.name,
            parentId: org.id,
            isActive: b.is_active !== false,
            isHeadquarters: b.is_headquarters === true,
          });
        });
      }
    });

    return items;
  }, [displayEntities]);

  // Filter by search — matches org name or branch name
  const filteredItems = useMemo(() => {
    if (!search.trim()) return displayItems;
    const q = search.toLowerCase();
    return displayItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.parentName?.toLowerCase().includes(q),
    );
  }, [displayItems, search]);

  // Close on Escape, focus search input on open
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);

    // slight delay so the modal is mounted before focusing
    const focusTimer = setTimeout(() => searchInputRef.current?.focus(), 50);

    // lock body scroll while modal is open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const handleOpen = useCallback(() => {
    setOpen(true);
    setSearch("");
    onOpen();
  }, [onOpen]);

  const handleClose = useCallback(() => {
    setOpen(false);
    setSearch("");
  }, []);

  // ── Handle entity/branch selection ──────────────────────────────────────
  const handleSelectEntity = useCallback(
    async (selected: DisplayItem) => {
      // ── Organisation selected ────────────────────────────────────────
      if (selected.type === "organisation") {
        const org = displayEntities.find((e) => e.id === selected.id);
        if (!org) {
          console.error("Entity not found:", selected.id);
          return;
        }
        if (org.id === entity?.id && !branch) {
          handleClose();
          return;
        }

        setSwitching(selected.id);
        try {
          onSelectEntity(org); // setEntity(org) — clears branch if entity changed
          handleClose();
        } catch (err) {
          console.error("Failed to switch entity:", err);
        } finally {
          setSwitching(null);
        }
        setBranch(null as Branch | null);
        return;
      }

      // ── Branch selected ──────────────────────────────────────────────
      // Find the branch directly across all entities first, then resolve
      // its parent entity via branch.entity_id — this lets a branch be
      // selected straight, without an entity already being active.
      let branchObj: Branch | undefined;
      let org: Entity | undefined;

      for (const e of displayEntities) {
        const found = e.branches?.find((b) => b.id === selected.id);
        if (found) {
          branchObj = found;
          break;
        }
      }

      if (branchObj) {
        org = displayEntities.find((e) => e.id === branchObj!.entity_id);
      }

      if (!org || !branchObj) {
        console.error("Branch not found:", selected.id);
        return;
      }

      if (branchObj.id === branch?.id) {
        handleClose();
        return;
      }

      setSwitching(selected.id);
      try {
        // Switch entity first if the branch's entity differs from (or if
        // no entity is currently active at all).
        if (org.id !== entity?.id) {
          onSelectEntity(org);
        }
        setBranch(branchObj);
        handleClose();
      } catch (err) {
        console.error("Failed to switch branch:", err);
      } finally {
        setSwitching(null);
      }
    },
    [entity, branch, displayEntities, onSelectEntity, setBranch, handleClose],
  );

  const handleManageOrganisations = async () => {
    handleClose();
    const result = await openModal(OrganisationManagementModal, {
      data: {
        entities: displayEntities,
        currentEntity: entity,
      },
      size: "xl",
      side: "right",
    });

    if (result?.action === "create_organisation") {
      const createOrgRes = await openModal(CreateOrganisationModal, {
        data: null,
        side: "right",
        size: "xl",
      });
      if (createOrgRes?.success && createOrgRes?.data) {
        onSelectEntity(createOrgRes?.data);
      }
    }

    if (result?.action === "create_branch") {
      const branchRes = await openModal(CreateBranchModal, {
        data: { entity_id: result.organisationId },
        side: "right",
        size: "xl",
      });
      if (branchRes?.success && branchRes?.data) {
        onOpen();
      }
    }

    if (result?.action === "edit_organisation") {
      const createOrgRes = await openModal(CreateOrganisationModal, {
        data: result.data,
        side: "right",
        size: "xl",
      });
      if (createOrgRes?.success && createOrgRes?.data) {
        onSelectEntity(createOrgRes?.data);
      }
    }

    if (result?.action === "edit_branch") {
      const branchRes = await openModal(CreateBranchModal, {
        data: result.data,
        side: "right",
        size: "xl",
      });
      if (branchRes?.success && branchRes?.data) {
        onOpen();
      }
    }
  };

  // ── Current display name / avatar ──────────────────────────────────────
  const currentDisplayName = branch
    ? `${entity?.name ?? ""} › ${branch.name}`
    : entity?.name || "Select Organisation";

  const isCurrentBranch = !!branch;

  const entityInitial = branch
    ? branch.name?.charAt(0).toUpperCase() || "B"
    : entity?.name?.charAt(0).toUpperCase() || "O";

  return (
    <>
      {/* Trigger button */}
      <div className="relative">
        <button
          onClick={handleOpen}
          className="flex items-center gap-3 w-full px-3 py-2.5 text-left mt-4
            hover:bg-white/[0.05] transition-colors duration-200
            focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          <div
            className={`w-7 h-7 rounded-md flex-shrink-0 flex items-center justify-center
              text-white text-[11px] font-bold ${
              isCurrentBranch
                ? "bg-gradient-to-br from-emerald-500 to-teal-500"
                : "bg-gradient-to-br from-indigo-500 to-sky-500"
            }`}
          >
            {isCurrentBranch ? <MapPin size={14} /> : entityInitial}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-[13.5px] font-semibold text-text-light truncate">
              {currentDisplayName}
            </p>
            <p className="text-[11.5px] text-text truncate">
              {isCurrentBranch ? "Branch" : "Organisation"}
            </p>
          </div>

          <span className="text-text-light flex-shrink-0">
            <ChevronDown size={14} />
          </span>
        </button>
        <div className="border-b border-border mt-4"></div>
      </div>

      {/* Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] px-4
            bg-black/50 backdrop-blur-sm
            animate-in fade-in duration-150"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Switch organisation"
            className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl
              overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-150"
          >
            {/* Header */}
            <div className="px-4 pt-4 pb-3 border-b border-border flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[14px] font-semibold text-text-light">
                  Switch Organisation
                </h2>
                <p className="text-[11.5px] text-text mt-0.5">
                  Choose an organisation or branch to work in
                </p>
              </div>
              <button
                onClick={handleClose}
                className="p-1.5 rounded-lg text-text-light hover:bg-white/[0.06] hover:text-text
                  transition-colors flex-shrink-0"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Search */}
            <div className="px-4 py-3 border-b border-border">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-light pointer-events-none"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search organisations or branches..."
                  className="w-full pl-9 pr-3 py-2 text-[13px] rounded-lg
                    bg-white/[0.04] border border-border
                    text-text placeholder:text-text-light
                    focus:outline-none focus:ring-2 focus:ring-sky-400/60 focus:border-transparent
                    transition-shadow"
                />
              </div>
            </div>

            {/* List */}
            <div className="max-h-[50vh] overflow-y-auto py-1.5">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-text-light">
                  <Loader2 size={16} className="animate-spin" />
                  <span className="text-[13px]">Loading...</span>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 px-4 text-center">
                  <Building2 size={22} className="text-text-light opacity-50" />
                  <p className="text-[13px] text-text-light">
                    {search
                      ? "No matches found"
                      : "No organisations found"}
                  </p>
                  {!search && user?.role === "admin" && (
                    <button
                      onClick={handleManageOrganisations}
                      className="text-xs text-primary hover:underline mt-1"
                    >
                      Create your first organisation
                    </button>
                  )}
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isItemActive =
                    item.type === "branch"
                      ? item.id === branch?.id
                      : item.id === entity?.id && !branch;
                  const isSwitching = switching === item.id;
                  const isBranch = item.type === "branch";

                  return (
                    <button
                      key={item.id}
                      role="option"
                      aria-selected={isItemActive}
                      onClick={() => handleSelectEntity(item)}
                      disabled={isSwitching}
                      className={[
                        "flex items-center gap-3 w-full px-4 py-2.5 text-left mx-1.5 my-0.5 rounded-lg",
                        "transition-colors duration-150",
                        isItemActive
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-white/[0.05] text-text-light",
                        isBranch ? "pl-8" : "",
                      ].join(" ")}
                      style={{ width: "calc(100% - 12px)" }}
                    >
                      <div
                        className={`w-7 h-7 rounded-md flex-shrink-0 flex items-center justify-center
                          text-white text-[11px] font-bold ${
                          isBranch
                            ? "bg-gradient-to-br from-emerald-500 to-teal-500"
                            : "bg-gradient-to-br from-indigo-500 to-sky-500"
                        }`}
                      >
                        {isBranch ? <MapPin size={12} /> : <Building2 size={12} />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[13px] font-medium truncate">
                            {item.name}
                          </p>
                          {isBranch && item.isHeadquarters && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 flex-shrink-0">
                              HQ
                            </span>
                          )}
                          {isBranch && !item.isHeadquarters && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/5 text-text-light/50 flex-shrink-0">
                              branch
                            </span>
                          )}
                        </div>
                        {isBranch && item.parentName && (
                          <p className="text-[11px] text-text truncate opacity-70">
                            {item.parentName}
                          </p>
                        )}
                      </div>

                      <span className="flex-shrink-0">
                        {isSwitching ? (
                          <Loader2 size={14} className="animate-spin text-text-light" />
                        ) : isItemActive ? (
                          <Check size={14} className="text-primary" />
                        ) : null}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer action - Manage Organisations */}
            {user?.role === "admin" && (
              <div className="border-t border-border p-2">
                <button
                  onClick={handleManageOrganisations}
                  className="flex items-center gap-2 w-full px-3 py-2.5 rounded-lg
                    text-[13px] font-medium text-text-light hover:bg-white/[0.05] hover:text-text
                    transition-colors duration-150"
                >
                  <Settings2 size={14} />
                  Manage Organisations
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default EntitySwitcher;