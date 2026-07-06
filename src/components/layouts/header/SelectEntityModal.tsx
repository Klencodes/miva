import { useState, useMemo, useCallback } from "react";
import {
  X,
  Search,
  Building2,
  MapPin,
  Check,
  Settings2,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import { Button, Input } from "../../common";
import { useModal } from "../../../core/hooks/useModal";
import { Entity, Branch } from "../../../core/types";
import userService from "../../../core/services/user";

interface DisplayItem {
  id: string;
  name: string;
  type: "organisation" | "branch";
  parentName?: string;
  parentId?: string;
  isActive: boolean;
  isHeadquarters?: boolean;
  entityId?: string;
}

const SelectEntityModal = () => {
  const { modalRef, modalData } = useModal();
  const {
    currentEntity = null,
    currentBranch = null,
    user = null,
    onSelectEntity,
  } = modalData || {};

  const [switching, setSwitching] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [entities, setEntities] = useState<Entity[]>(modalData?.entities || []);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  const displayItems = useMemo((): DisplayItem[] => {
    const items: DisplayItem[] = [];

    entities.forEach((entity) => {
      items.push({
        id: entity.id,
        name: entity.name,
        type: "organisation",
        isActive: entity.is_active ?? true,
      });

      if (entity.branches && entity.branches.length > 0) {
        entity.branches.forEach((branch) => {
          items.push({
            id: branch.id,
            name: branch.name,
            type: "branch",
            parentName: entity.name,
            parentId: entity.id,
            isActive: branch.is_active ?? true,
            isHeadquarters: branch.is_headquarters || false,
            entityId: entity.id,
          });
        });
      }
    });

    return items;
  }, [entities]);

  const filteredItems = useMemo(() => {
    if (!search.trim()) return displayItems;
    const q = search.toLowerCase();
    return displayItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.parentName && item.parentName.toLowerCase().includes(q)),
    );
  }, [displayItems, search]);

  const handleSelectEntity = useCallback(
    async (item: DisplayItem) => {
      if (item.type === "organisation") {
        const org = entities.find((e: Entity) => e.id === item.id);
        if (!org) return;

        setSwitching(item.id);
        try {
          if (onSelectEntity) onSelectEntity(org, null);
          setTimeout(() => modalRef?.close(), 200);
        } catch (err) {
          console.error("Failed to switch entity:", err);
        } finally {
          setSwitching(null);
        }
        return;
      }

      const branchObj = entities
        .flatMap((e) => e.branches || [])
        .find((b: Branch) => b.id === item.id);

      if (!branchObj) return;

      const org = entities.find((e: Entity) => e.id === branchObj.entity_id);
      if (!org) return;

      setSwitching(item.id);
      try {
        if (onSelectEntity) onSelectEntity(org, branchObj);
        setTimeout(() => modalRef?.close(), 200);
      } catch (err) {
        console.error("Failed to switch branch:", err);
      } finally {
        setSwitching(null);
      }
    },
    [entities, onSelectEntity, modalRef],
  );

  const createOrganisation = () => {
    modalRef?.close({ action: "create_organisations" });
  };

  const handleManageOrganisations = useCallback(async () => {
    modalRef?.close({ action: "manage_organisations" });
  }, [modalRef]);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const response = await userService.getMyEntities();
      if (response.success) setEntities(response.results);
    } catch (error) {
      console.error("Failed to refresh entities:", error);
    } finally {
      setLoading(false);
    }
  };

  const isItemSelected = useCallback(
    (item: DisplayItem): boolean => {
      if (item.type === "organisation") {
        return item.id === currentEntity?.id && !currentBranch;
      } else {
        return item.id === currentBranch?.id;
      }
    },
    [currentEntity, currentBranch],
  );

  return (
    <div className="w-full flex items-center justify-center">
      <div
        className="w-full bg-card 
          overflow-hidden relative"
      >
        {/* Subtle ambient glow */}
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary-5 rounded-full blur-3xl pointer-events-none" />

        {/* Header - Enhanced with icon */}
        <div className="relative  border-b border-border/60 pb-2">
          <div className="flex items-start justify-between gap-3 p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div
                    className="w-9 h-9 rounded-xl bg-primary-10 
                    flex items-center justify-center shadow-sm shadow-primary/10"
                  >
                    <Sparkles
                      size={15}
                      className="text-primary"
                      strokeWidth={1.5}
                    />
                  </div>
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-text tracking-tight">
                    Switch Organisation
                  </h2>
                  <p className="text-[11.5px] text-text-light mt-0.5">
                    Choose an organisation or branch to work in
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={() => modalRef?.close()}
              className="p-1.5 -mr-1.5 -mt-1.5 rounded-lg text-text-light/50 
                hover:text-text hover:bg-white/[0.08] transition-all duration-200
                hover:scale-90 active:scale-95"
              aria-label="Close"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          <div className="px-4">
            <Input
              type="search"
              placeholder="Search organisations or locations…"
              value={search}
              onChange={(val: string) => setSearch(val)}
              prefixIcon={<Search size={15} />}
              suffixIcon={
                search && (
                  <button
                    onClick={() => setSearch("")}
                    className="mr-2 p-1 rounded-lg text-text-light/30 hover:text-text-light hover:bg-white/5 transition-all"
                  >
                    <X size={12} strokeWidth={2} />
                  </button>
                )
              }
            />
          </div>
        </div>

        {/* List - Enhanced with better interactions */}
        <div
          className="relative max-h-[340px] overflow-y-auto py-3 px-2 
          scrollbar-thin scrollbar-thumb-border/50 scrollbar-track-transparent
          hover:scrollbar-thumb-border/70"
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <div className="relative">
                <div
                  className="w-11 h-11 rounded-full border-2 border-border/50 border-t-primary 
                  animate-spin"
                />
                <div
                  className="absolute inset-0 rounded-full border-2 border-border/20 border-t-transparent 
                  animate-spin"
                  style={{
                    animationDuration: "1.5s",
                    animationDirection: "reverse",
                  }}
                />
              </div>
              <span className="text-[12px] text-text-light/60 font-medium animate-pulse">
                Loading organisations…
              </span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 px-4 text-center">
              <div
                className="w-14 h-14 bg-card border border-border/30 
                flex items-center justify-center"
              >
                <Building2
                  size={22}
                  className="text-text-light/30"
                  strokeWidth={1.5}
                />
              </div>
              <div>
                <p className="text-[13px] font-medium text-text-light/70">
                  {search ? "No matches found" : "No organisations found"}
                </p>
                <p className="text-[11.5px] text-text-light/50 mt-0.5">
                  {search
                    ? "Try adjusting your search"
                    : "Get started by creating one"}
                </p>
              </div>
              {!search && user?.role === "admin" && (
                <Button onClick={createOrganisation}>
                  <span className="text-base leading-none">+</span>
                  Create your first organisation
                </Button>
              )}
            </div>
          ) : (
            <ul role="listbox" className="space-y-1">
              {filteredItems.map((item: any) => {
                const isSelected = isItemSelected(item);
                const isSwitching = switching === item.id;
                const isBranch = item.type === "branch";
                const isHovered = hoveredItem === item.id;

                return (
                  <li key={`${item.type}-${item.id}`}>
                    <button
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectEntity(item)}
                      disabled={!!isSwitching}
                      onMouseEnter={() => setHoveredItem(item.id)}
                      onMouseLeave={() => setHoveredItem(null)}
                      className={`
                        group relative flex items-center gap-3 w-full px-3.5 py-2.5 text-left
                        transition-all duration-200 ease-out
                        ${
                          isSelected
                            ? "bg-primary-10 border border-primary ring-inset shadow-sm"
                            : "hover:bg-card/[0.04] active:scale-[0.99]"
                        }
                        ${isBranch ? "pl-8" : ""}
                        ${isSwitching ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                      `}
                      style={{
                        transform:
                          isHovered && !isSelected ? "scale(1.01)" : "scale(1)",
                      }}
                    >
                      {/* Selection indicator bar */}
                      {isSelected && (
                        <div
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 
                          bg-primary rounded-r-full shadow-sm"
                        />
                      )}

                      {/* Connector line for branches */}
                      {isBranch && (
                        <span className="w-4 h-px bg-border flex-shrink-0" />
                      )}

                      {/* Icon with enhanced styling */}
                      <div className="relative flex-shrink-0">
                        <div
                          className={`
                          absolute inset-0 rounded-xl blur transition-opacity duration-300
                          ${isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-50"}
                          ${isBranch ? "bg-emerald-500/20" : "bg-primary/20"}
                        `}
                        />
                        <div
                          className={`
                          relative w-9 h-9 rounded-xl flex items-center justify-center
                          text-white shadow-sm transition-all duration-200
                          ${isSelected ? "scale-105" : "group-hover:scale-105"}
                          ${
                            isBranch
                              ? "bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/20"
                              : "bg-gradient-to-br from-indigo-500 to-sky-500"
                          }
                        `}
                        >
                          {isBranch ? (
                            <MapPin size={14} strokeWidth={1.5} />
                          ) : (
                            <Building2 size={14} strokeWidth={1.5} />
                          )}
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p
                            className={`
                            text-[13px] font-medium truncate leading-tight transition-colors duration-200
                            ${isSelected ? "text-primary" : "text-text group-hover:text-text"}
                          `}
                          >
                            {item.name}
                          </p>
                          {isBranch && (
                            <span
                              className={`
                              text-[8.5px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 tracking-wide uppercase
                              transition-all duration-200
                              ${
                                item.isHeadquarters
                                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                                  : "bg-white/5 text-text-light/50 border border-border/30"
                              }
                            `}
                            >
                              {item.isHeadquarters ? "★ HQ" : "Branch"}
                            </span>
                          )}
                        </div>
                        {isBranch && item.parentName && (
                          <p className="text-[11px] text-text-light/60 truncate mt-0.5 flex items-center gap-1.5">
                            <span className="opacity-40">↳</span>
                            <span>{item.parentName}</span>
                          </p>
                        )}
                        {item.type === "organisation" && (
                          <p className="text-[11px] text-text-light/60 truncate mt-0.5 flex items-center gap-2">
                            <span
                              className={`
                              w-1.5 h-1.5 rounded-full flex-shrink-0 transition-all duration-200
                              ${
                                item.isActive
                                  ? "bg-emerald-500 shadow-sm shadow-emerald-500/30"
                                  : "bg-text-light/30"
                              }
                            `}
                            />
                            {item.isActive ? "Active" : "Inactive"}
                          </p>
                        )}
                      </div>

                      {/* Status indicator */}
                      <div className="flex-shrink-0 w-5 flex items-center justify-center">
                        {isSwitching ? (
                          <div className="w-5 h-5 rounded-full border-2 border-border/40 border-t-primary animate-spin" />
                        ) : isSelected ? (
                          <div className="relative">
                            <div className="absolute inset-0 bg-primary/20 rounded-full blur-sm" />
                            <div
                              className="relative w-5 h-5 rounded-full bg-primary/15 
                              flex items-center justify-center shadow-sm shadow-primary/20"
                            >
                              <Check
                                size={11}
                                className="text-primary"
                                strokeWidth={2.5}
                              />
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`
                            w-1.5 h-1.5 rounded-full bg-border transition-all duration-200
                            ${isHovered ? "bg-primary/40 scale-150" : ""}
                          `}
                          />
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer - Enhanced with better spacing */}
        {user?.role === "admin" && (
          <div className="relative px-2 py-2 border-t border-border/60 bg-white/[0.02]">
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={handleManageOrganisations}
                className="flex items-center gap-2.5 flex-1 px-3.5 py-2.5 rounded-xl
                  text-[12.5px] font-medium text-text-light hover:text-text
                  hover:bg-white/[0.05] transition-all duration-200 group"
              >
                <Settings2
                  size={14}
                  className="group-hover:rotate-90 transition-transform duration-300"
                  strokeWidth={1.5}
                />
                Manage Organisations
              </button>

              <button
                onClick={handleRefresh}
                disabled={loading}
                className="flex items-center justify-end gap-2.5 flex-1 px-3.5 py-2.5 rounded-xl
                  text-[12.5px] font-medium text-text-light hover:text-text
                  hover:bg-white/[0.05] transition-all duration-200 group"
              >
                <RefreshCcw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                  strokeWidth={1.5}
                />
                Refresh
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SelectEntityModal;
