import React, { useState, useMemo, useEffect } from "react";
import {
  Building2,
  MapPin,
  Plus,
  X,
  ChevronRight,
  Search,
  Trash2,
  Check,
  Loader2,
  Landmark,
  FolderTree,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "../../../core/contexts/StoreProvider";
import { useModal } from "../../../core/hooks/useModal";
import { eventService } from "../../../core/services/events";
import { Entity, Branch } from "../../../core/types";
import { Input, Button } from "../../common";
import userService from "../../../core/services/user";
import entityService from "../../../core/services/entity";

// --- Types ---
interface OrganisationWithBranches extends Entity {
  branches: Branch[];
}

interface OrgGroup {
  key: string;
  name: string;
  organisationId: string;
  branches: Branch[];
  isActive: boolean;
  registration_number?: string;
  tax_id?: string;
}

// --- Color Palette ---
const PALETTE = [
  { from: "from-indigo-500", to: "to-blue-500", bg: "bg-indigo-50 dark:bg-indigo-500/10", text: "text-indigo-600 dark:text-indigo-400", border: "border-indigo-200 dark:border-indigo-500/20" },
  { from: "from-violet-500", to: "to-fuchsia-500", bg: "bg-violet-50 dark:bg-violet-500/10", text: "text-violet-600 dark:text-violet-400", border: "border-violet-200 dark:border-violet-500/20" },
  { from: "from-teal-500", to: "to-emerald-500", bg: "bg-teal-50 dark:bg-teal-500/10", text: "text-teal-600 dark:text-teal-400", border: "border-teal-200 dark:border-teal-500/20" },
  { from: "from-amber-500", to: "to-orange-500", bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", border: "border-amber-200 dark:border-amber-500/20" },
  { from: "from-rose-500", to: "to-pink-500", bg: "bg-rose-50 dark:bg-rose-500/10", text: "text-rose-600 dark:text-rose-400", border: "border-rose-200 dark:border-rose-500/20" },
  { from: "from-cyan-500", to: "to-sky-500", bg: "bg-cyan-50 dark:bg-cyan-500/10", text: "text-cyan-600 dark:text-cyan-400", border: "border-cyan-200 dark:border-cyan-500/20" },
  { from: "from-emerald-500", to: "to-green-500", bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-500/20" },
];

const getPalette = (id: string) => {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE[hash % PALETTE.length];
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

const OrganisationCard: React.FC<{
  group: OrgGroup;
  isExpanded: boolean;
  isSelected: boolean;
  onToggle: () => void;
  onSelect: () => void;
  onAddBranch: () => void;
  onSelectBranch: (branchId: string) => void;
  isBranchSelected: (branchId: string) => boolean;
  pendingDeleteId: string | null;
  setPendingDeleteId: (id: string | null) => void;
  handleDeleteBranch: (branchId: string) => void;
  onEditOrganisation: () => void;
  onEditBranch: (branch: Branch) => void;
}> = ({
  group,
  isExpanded,
  isSelected,
  onToggle,
  onSelect,
  onAddBranch,
  onSelectBranch,
  isBranchSelected,
  pendingDeleteId,
  setPendingDeleteId,
  handleDeleteBranch,
  onEditOrganisation,
  onEditBranch,
}) => {
  const palette = getPalette(group.organisationId);
  const branchCount = group.branches.length;

  return (
    <div
      className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
        isSelected
          ? "border-primary/40 shadow-lg shadow-primary/5 ring-1 ring-primary/20"
          : "border-border hover:border-border/80 hover:shadow-md"
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-colors ${
          isSelected ? "bg-primary/[0.03]" : "hover:bg-white/[0.02]"
        }`}
        onClick={onSelect}
      >
        {/* Expand button */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className="p-1 rounded-lg hover:bg-white/5 transition-colors text-text-light/40 hover:text-text-light"
        >
          <ChevronRight
            size={16}
            className={`transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`}
          />
        </button>

        {/* Avatar */}
        <div
          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${palette.from} ${palette.to} flex items-center justify-center text-white text-xs font-bold shadow-sm flex-shrink-0`}
        >
          {initials(group.name)}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-text-light truncate">
              {group.name}
            </h3>
            {!group.isActive && (
              <span className="text-[10px] font-medium px-2 py-0.5 bg-rose-500/15 text-rose-400 rounded-full flex-shrink-0">
                Inactive
              </span>
            )}
            {isSelected && (
              <span className="flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 bg-primary/15 text-primary rounded-full flex-shrink-0">
                <Check size={10} /> Active
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-text-light/40 mt-0.5">
            <span>{branchCount} {branchCount === 1 ? "location" : "locations"}</span>
            {group.registration_number && (
              <>
                <span className="w-1 h-1 rounded-full bg-text-light/20" />
                <span className="truncate">Reg: {group.registration_number}</span>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onEditOrganisation}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors text-text-light/40 hover:text-text-light"
            title="Edit organisation"
          >
            <Pencil size={15} />
          </button>

          {/* <button
            onClick={onAddBranch}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors text-text-light/40 hover:text-text-light"
            title="Add location"
          >
            <Plus size={15} />
          </button> */}
        </div>
      </div>

      {/* Branches Grid */}
      {isExpanded && (
        <div className="border-t border-border/60">
          {group.branches.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <div className="flex flex-col items-center gap-2">
                <MapPin size={20} className="text-text-light/20" />
                <p className="text-sm text-text-light/40">No locations yet</p>
                <button
                  onClick={onAddBranch}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Add your first location
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col w-full">
              <div className="flex justify-end px-3 pt-3">
                <button
                  onClick={onAddBranch}
                  className="flex flex-row justify-center items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/15 transition-colors text-primary text-xs font-medium"
                  title="Add location"
                >
                  <Plus size={14} />
                  Add branch
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3">
                {group.branches.map((branch) => {
                  const isActive = isBranchSelected(branch.id);
                  const isHeadquarters = branch.is_headquarters === true;
                  const branchConfirming = pendingDeleteId === branch.id;
                  const branchPalette = isHeadquarters 
                    ? { bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", border: "border-amber-200 dark:border-amber-500/20" }
                    : { bg: "bg-white/5", text: "text-text-light/50", border: "border-border/40" };

                  return (
                    <div
                      key={branch.id}
                      onClick={() => onSelectBranch(branch.id)}
                      className={`group/branch relative rounded-xl border p-3.5 cursor-pointer transition-all duration-200 ${
                        isActive
                          ? "border-primary/40 bg-primary/[0.04] shadow-sm shadow-primary/5"
                          : "border-border/60 hover:border-border hover:bg-white/[0.02]"
                      }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-8 bg-primary rounded-r-full" />
                      )}

                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${branchPalette.bg}`}
                        >
                          {isHeadquarters ? (
                            <Landmark size={14} className={branchPalette.text} />
                          ) : (
                            <MapPin size={14} className={branchPalette.text} />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-text-light truncate">
                              {branch.name}
                            </p>
                            {isHeadquarters && (
                              <span className="text-[9px] font-medium px-1.5 py-0.5 bg-amber-500/15 text-amber-400 rounded-full flex-shrink-0">
                                HQ
                              </span>
                            )}
                            {!branch.is_active && (
                              <span className="text-[9px] font-medium px-1.5 py-0.5 bg-rose-500/15 text-rose-400 rounded-full flex-shrink-0">
                                Inactive
                              </span>
                            )}
                            {isActive && (
                              <span className="text-[9px] font-medium px-1.5 py-0.5 bg-primary/15 text-primary rounded-full flex-shrink-0">
                                Active
                              </span>
                            )}
                          </div>
                          {branch.address && (
                            <p className="text-xs text-text-light/40 truncate mt-0.5">
                              {branch.address}
                              {branch.city ? `, ${branch.city}` : ""}
                              {branch.country ? `, ${branch.country}` : ""}
                            </p>
                          )}
                          {branch.email && (
                            <p className="text-[10px] text-text-light/30 truncate mt-0.5">
                              {branch.email}
                              {branch.phone ? ` · ${branch.phone}` : ""}
                            </p>
                          )}
                        </div>

                        {/* Branch Actions */}
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => onEditBranch(branch)}
                            className="p-1.5 rounded-lg hover:bg-white/5 transition-colors text-text-light/20 hover:text-text-light opacity-0 group-hover/branch:opacity-100"
                            title="Edit location"
                          >
                            <Pencil size={12} />
                          </button>

                          {!isHeadquarters && (
                            <>
                              {branchConfirming ? (
                                <div className="flex items-center gap-1 bg-rose-500/10 rounded-lg px-2 py-1">
                                  <button
                                    onClick={() => handleDeleteBranch(branch.id)}
                                    className="px-1.5 py-0.5 text-[9px] font-medium text-rose-400 hover:bg-rose-500/15 rounded transition-colors"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    onClick={() => setPendingDeleteId(null)}
                                    className="px-1.5 py-0.5 text-[9px] font-medium text-text-light/40 hover:bg-white/5 rounded transition-colors"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setPendingDeleteId(branch.id)}
                                  className="p-1.5 rounded-lg hover:bg-rose-500/10 transition-colors text-text-light/20 hover:text-rose-400 opacity-0 group-hover/branch:opacity-100"
                                  title="Delete location"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// --- Main Modal ---
const OrganisationManagementModal = () => {
  const { modalData, modalRef } = useModal();
  const { setEntity, entity: currentEntity } = useStore();
  const [organisations, setOrganisations] = useState<OrganisationWithBranches[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedOrgs, setExpandedOrgs] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedOrganisationId, setSelectedOrganisationId] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const currentSelectedId = currentEntity?.id || modalData?.currentEntity?.id || null;

  const organizationGroups = useMemo((): OrgGroup[] => {
    return organisations.map((org) => ({
      key: org.id,
      name: org.name || "Unnamed organisation",
      organisationId: org.id,
      branches: org.branches || [],
      isActive: org.is_active !== false,
      registration_number: org.registration_number,
      tax_id: org.tax_id,
    }));
  }, [organisations]);

  const filteredOrganizations = useMemo(() => {
    if (!searchTerm) return organizationGroups;
    const search = searchTerm.toLowerCase();
    return organizationGroups.filter((group) => {
      if (group.name.toLowerCase().includes(search)) return true;
      return group.branches.some(
        (branch) =>
          branch.name?.toLowerCase().includes(search) ||
          branch.address?.toLowerCase().includes(search) ||
          branch.city?.toLowerCase().includes(search) ||
          branch.email?.toLowerCase().includes(search)
      );
    });
  }, [organizationGroups, searchTerm]);

  const totalBranchCount = useMemo(
    () => organizationGroups.reduce((sum, g) => sum + g.branches.length, 0),
    [organizationGroups]
  );

  const toggleOrg = (orgId: string) => {
    setExpandedOrgs((prev) => {
      const next = new Set(prev);
      next.has(orgId) ? next.delete(orgId) : next.add(orgId);
      return next;
    });
  };

  const fetchOrganisations = async () => {
    setLoading(true);
    try {
      const response = await userService.getMyEntities();
      const orgs = response?.results || [];
      setOrganisations(orgs);

      if (!selectedOrganisationId && orgs.length > 0) {
        const firstOrg = orgs[0];
        setSelectedOrganisationId(firstOrg.id);
        setExpandedOrgs(new Set([firstOrg.id]));
        if (firstOrg.branches.length > 0) {
          setSelectedBranchId(firstOrg.branches[0].id);
        }
      }
    } catch (error) {
      console.error("Failed to fetch organisations:", error);
      toast.error("Couldn't load organisations", {
        description: "Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrganisation = (entity?: Entity) => {
    modalRef?.close({ 
      action: entity ? "edit_organisation" : "create_organisation", 
      data: entity || null 
    });
  };

  const handleCreateBranch = (organisationId: string, branch?: Branch) => {
    modalRef?.close({ 
      action: branch ? "edit_branch" : "create_branch", 
      organisationId,
      data: branch ? { branch, organisation: organisations.find(o => o.id === organisationId) } : null
    });
  };

  const handleSelectOrganisation = (orgId: string) => {
    setSelectedOrganisationId(orgId);
    const org = organisations.find((o) => o.id === orgId);
    if (org) {
      setEntity(org);
      eventService.triggerRefresh();
      toast.success("Switched organisation", { description: org.name });
    }
  };

  const handleSelectBranch = (branchId: string, organisationId: string) => {
    setSelectedBranchId(branchId);
    const org = organisations.find((o) => o.id === organisationId);
    const branch = org?.branches.find((b) => b.id === branchId);
    if (branch) {
      setEntity({ ...org, ...branch } as Entity);
      eventService.triggerRefresh();
      toast.success("Switched location", {
        description: `${branch.name} · ${org?.name}`,
      });
    }
  };

  const handleDeleteBranch = async (branchId: string) => {
    setLoading(true);
    try {
      const response = await entityService.deleteBranch(branchId);
      if (response.success) {
        toast.success("Location deleted");
        await fetchOrganisations();
      } else {
        throw new Error(response.message || "Failed to delete");
      }
    } catch (error: any) {
      toast.error("Couldn't delete location", { description: error.message });
    } finally {
      setLoading(false);
      setPendingDeleteId(null);
    }
  };

  const isBranchSelected = (branchId: string): boolean =>
    branchId === selectedBranchId || branchId === currentSelectedId;

  useEffect(() => {
    fetchOrganisations();
    // eslint-disable-next-line
  }, []);

  return (
    <div className="w-full max-w-[960px] h-full flex flex-col">
      <div className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col h-full shadow-2xl shadow-black/20">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <FolderTree size={18} className="text-primary" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-light tracking-tight">
                Organisations
              </h2>
              <p className="text-xs text-text-light/50">
                {organizationGroups.length} {organizationGroups.length === 1 ? "organisation" : "organisations"} · {totalBranchCount} {totalBranchCount === 1 ? "location" : "locations"}
              </p>
            </div>
          </div>
          <button
            onClick={() => modalRef?.close()}
            className="p-2 hover:bg-white/[0.06] rounded-lg transition-colors text-text-light/60 hover:text-text-light"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Actions Bar */}
        <div className="px-6 py-3.5 border-b border-border flex items-center gap-3 flex-shrink-0 bg-white/[0.015]">
          <div className="flex-1 relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-light/35 pointer-events-none" />
            <Input
              placeholder="Search organisations or locations…"
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
          <Button
            onClick={() => handleCreateOrganisation()}
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <Plus size={15} />
            New organisation
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {loading && organizationGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 size={22} className="animate-spin text-primary" />
              <p className="text-sm text-text-light/40">Loading organisations…</p>
            </div>
          ) : filteredOrganizations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-6">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.04] flex items-center justify-center mb-4">
                <Building2 size={26} className="text-text-light/25" />
              </div>
              <h3 className="text-sm font-medium text-text-light">
                {searchTerm ? "No matches" : "No organisations yet"}
              </h3>
              <p className="text-xs text-text-light/50 mt-1 max-w-[280px]">
                {searchTerm
                  ? `Nothing matches "${searchTerm}". Try a different search term.`
                  : "Create an organisation to start managing its locations here."}
              </p>
              {!searchTerm && (
                <Button onClick={() => handleCreateOrganisation()} className="mt-5 flex items-center gap-2">
                  <Plus size={15} />
                  Create organisation
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrganizations.map((group) => {
                const org = organisations.find(o => o.id === group.organisationId);
                return (
                  <OrganisationCard
                    key={group.key}
                    group={group}
                    isExpanded={expandedOrgs.has(group.key)}
                    isSelected={
                      selectedOrganisationId === group.organisationId ||
                      (currentSelectedId &&
                        organisations.some((o) => o.id === currentSelectedId && o.id === group.organisationId))
                    }
                    onToggle={() => toggleOrg(group.key)}
                    onSelect={() => handleSelectOrganisation(group.organisationId)}
                    onAddBranch={() => handleCreateBranch(group.organisationId)}
                    onSelectBranch={(branchId) => handleSelectBranch(branchId, group.organisationId)}
                    isBranchSelected={isBranchSelected}
                    pendingDeleteId={pendingDeleteId}
                    setPendingDeleteId={setPendingDeleteId}
                    handleDeleteBranch={handleDeleteBranch}
                    onEditOrganisation={() => handleCreateOrganisation(org)}
                    onEditBranch={(branch) => handleCreateBranch(group.organisationId, branch)}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border flex-shrink-0 bg-white/[0.015] flex justify-between items-center">
          <p className="text-[10px] text-text-light/30">
            {filteredOrganizations.length} of {organizationGroups.length} organisations shown
          </p>
          <button
            onClick={() => {
              const allExpanded = new Set(organizationGroups.map(g => g.key));
              setExpandedOrgs(allExpanded);
            }}
            className="text-[10px] text-text-light/40 hover:text-text-light transition-colors"
          >
            Expand all
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrganisationManagementModal;