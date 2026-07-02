import React, { useState, useCallback, useEffect } from "react";
import {
  Building2,
  MapPin,
  Plus,
  X,
  ChevronRight,
  ChevronDown,
  Trash2,
  Check,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useStore } from "../../../core/contexts/StoreProvider";
import { useModal } from "../../../core/hooks/useModal";
import entity from "../../../core/services/entity";
import { eventService } from "../../../core/services/events";
import { Entity } from "../../../core/types";
import { Input, Button } from "../../common";
import CreateBranchModal from "./CreateBranchModal";
import CreateOrganisation from "../../../pages/auth/CreateOrganisation";

// --- Group entities by organisation name ---
interface OrgGroup {
  key: string;      // normalized name, used for React key + comparisons
  name: string;      // display name
  entities: Entity[]; // every entity (branch) that shares this name
}


const OrganisationManagementModal = () => {
  const { modalData, modalRef } = useModal();
  const { setEntity } = useStore();
  const [entities, setEntities] = useState<Entity[]>(modalData.entities || []);
  const [loading, setLoading] = useState(false);
  const [expandedOrgs, setExpandedOrgs] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEntity, setSelectedEntity] = useState<Entity | null>(modalData.currentEntity || null);


const getOrganizationGroups = useCallback((): OrgGroup[] => {
  const map = new Map<string, Entity[]>();

  entities.forEach((e) => {
    const key = (e.name || "Unnamed Organisation").trim().toLowerCase();
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  });

  return Array.from(map.entries()).map(([key, ents]) => ({
    key,
    name: ents[0].name || "Unnamed Organisation",
    entities: ents,
  }));
}, [entities]);

const organizationGroups = getOrganizationGroups();

// Filter groups based on search (matches org name or any branch/address within it)
const filteredOrganizations = organizationGroups.filter((group) => {
  if (!searchTerm) return true;
  const search = searchTerm.toLowerCase();

  if (group.name.toLowerCase().includes(search)) return true;

  return group.entities.some(
    (e) =>
      e.branch?.toLowerCase().includes(search) ||
      e.address?.toLowerCase().includes(search) ||
      e.city?.toLowerCase().includes(search)
  );
});
  const toggleOrg = (orgId: string) => {
    setExpandedOrgs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(orgId)) {
        newSet.delete(orgId);
      } else {
        newSet.add(orgId);
      }
      return newSet;
    });
  };

  const handleCreateOrganisation = async () => {
    // const result = await openModal(CreateOrganisation, {
    //   data: null,
    //   size: "xl",
    //   side: "right",
    // });
    // if (result?.success) {
    //   await refreshEntities();
    //   if (result?.data) {
    //     setSelectedEntity(result.data);
    //     setEntity(result.data);
    //     onSuccess({ selectedEntity: result.data });
    //   }
    // }
  };

  const handleCreateBranch = async (orgId?: string) => {
    // const result = await openModal(CreateBranchModal, {
    //   data: { parent_id: orgId },
    //   size: "lg",
    //   side: "right",
    // });
    // if (result?.success) {
    //   await refreshEntities();
    //   if (orgId) {
    //     setExpandedOrgs(prev => new Set(prev).add(orgId));
    //   }
    //   if (result?.data) {
    //     setSelectedEntity(result.data);
    //     setEntity(result.data);
    //     onSuccess({ selectedEntity: result.data });
    //   }
    // }
  };

  const refreshEntities = async () => {
    setLoading(true);
    try {
      // Fetch fresh entities
      const response = await entity.getEntities();
      const freshEntities = response?.results || [];
      setEntities(freshEntities);
    } catch (error) {
      console.error("Failed to refresh entities:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEntity = (selected: Entity) => {
    setSelectedEntity(selected);
    setEntity(selected);
    eventService.triggerRefresh();
    toast.success("Switched", {
      description: `Now viewing ${selected.name}`,
    });
    // onSuccess({ selectedEntity: selected });
    // onClose();
  };

  const handleDeleteEntity = async (entityToDelete: Entity) => {

    // if (result?.confirmed) {

    setLoading(true);
    try {
      const response = await entity.delete(entityToDelete.uuid);
      if (response.success) {
        toast.success("Deleted", {
          description: `${entityToDelete.name} has been deleted.`,
        });
        await refreshEntities();
      } else {
        throw new Error(response.message || "Failed to delete");
      }
    } catch (error: any) {
      toast.error("Error", {
        description: error.message || "Failed to delete entity.",
      });
    } finally {
      setLoading(false);
    }
// }
  };

  // Initial load
  useEffect(() => {
    refreshEntities();
  }, []);

  return (
    <div className="w-full max-w-[900px] h-full flex flex-col">
      <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-text-light">Manage Organisations</h2>
            <p className="text-sm text-text-light/60">
              Create and manage your organisations and branches
            </p>
          </div>
          <button
            onClick={()=>modalRef?.close()}
            className="p-1 hover:bg-white/[0.05] rounded-lg transition-colors"
          >
            <X size={20} className="text-text-light" />
          </button>
        </div>

        {/* Actions Bar */}
        <div className="px-6 py-3 border-b border-border flex items-center gap-3 flex-shrink-0">
          <div className="flex-1">
            <Input
              placeholder="Search organisations or branches..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
          <Button
            onClick={handleCreateOrganisation}
            className="flex items-center gap-2"
          >
            <Plus size={16} />
            New Organisation
          </Button>
          <Button
            variant="outline"
            onClick={() => handleCreateBranch()}
            className="flex items-center gap-2"
          >
            <MapPin size={16} />
            New Branch
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={24} className="animate-spin text-primary" />
            </div>
          ) : filteredOrganizations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Building2 size={48} className="text-text-light/30 mb-4" />
              <h3 className="text-lg font-medium text-text-light">No organisations found</h3>
              <p className="text-sm text-text-light/60 mt-1">
                {searchTerm ? "Try adjusting your search" : "Create your first organisation to get started"}
              </p>
              {!searchTerm && (
                <Button
                  onClick={handleCreateOrganisation}
                  className="mt-4"
                >
                  <Plus size={16} className="mr-2" />
                  Create Organisation
                </Button>
              )}
            </div>
          ) : (
          <div className="space-y-2">
  {filteredOrganizations.map((group) => {
    const isExpanded = expandedOrgs.has(group.key);
    // "Selected" at the org level = the currently active entity belongs to this group
    const isGroupSelected = group.entities.some(
      (e) => e.uuid === selectedEntity?.uuid
    );
    const branchCount = group.entities.length;

    return (
      <div
        key={group.key}
        className="border border-border rounded-lg overflow-hidden"
      >
        {/* Organisation header */}
        <div className="flex items-center gap-2 p-3 hover:bg-white/[0.03] transition-colors">
          <button
            onClick={() => toggleOrg(group.key)}
            className="p-1 hover:bg-white/[0.05] rounded transition-colors"
          >
            {isExpanded ? (
              <ChevronDown size={16} className="text-text-light" />
            ) : (
              <ChevronRight size={16} className="text-text-light" />
            )}
          </button>

          <div className="flex-1 flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-md bg-gradient-to-br from-indigo-500 to-sky-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              <Building2 size={14} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-light truncate">
                {group.name}
              </p>
              <p className="text-[10px] text-text-light/40">
                {branchCount} {branchCount === 1 ? "location" : "locations"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {isGroupSelected && (
              <span className="px-2 py-1 text-xs rounded bg-primary/20 text-primary flex items-center gap-1">
                <Check size={12} /> Active
              </span>
            )}
            <button
              onClick={() => handleCreateBranch(group.name)}
              className="p-1.5 hover:bg-white/[0.05] rounded transition-colors text-text-light"
              title="Add Branch"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* Branch/location list */}
        {isExpanded && (
          <div className="border-t border-border/50">
            {group.entities.map((item) => {
              const isItemSelected = selectedEntity?.uuid === item.uuid;
              const isBranchLabel = item.branch && item.branch !== item.name;

              return (
                <div
                  key={item.uuid}
                  className="flex items-center gap-3 pl-12 pr-3 py-2 hover:bg-white/[0.03] transition-colors"
                >
                  <div className="w-6 h-6 rounded-md bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0">
                    <MapPin size={10} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-text-light truncate">
                      {isBranchLabel ? item.branch : "Main"}
                    </p>
                    {item.address && (
                      <p className="text-xs text-text-light/60 truncate">
                        {item.address}
                        {item.city ? `, ${item.city}` : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleSelectEntity(item)}
                      className={[
                        "px-2 py-1 text-xs rounded transition-colors",
                        isItemSelected
                          ? "bg-primary/20 text-primary"
                          : "hover:bg-white/[0.05] text-text-light",
                      ].join(" ")}
                    >
                      {isItemSelected ? <Check size={14} /> : "Select"}
                    </button>
                    <button
                      onClick={() => handleDeleteEntity(item)}
                      className="p-1.5 hover:bg-rose-400/10 rounded transition-colors text-text-light hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  })}
</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrganisationManagementModal;