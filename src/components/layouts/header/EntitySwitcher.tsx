import React, { useCallback } from "react";
import {
  ChevronDown,
  MapPin,
} from "lucide-react";
import { useModal } from "../../../core/hooks/useModal";
import { Entity, Branch, IUser } from "../../../core/types";
import SelectEntityModal from "./SelectEntityModal";
import AddEditBranchModal from "./AddEditBranchModal";
import AddEditEntityModal from "./AddEditEntityModal";
import ManageEntityModal from "./ManageEntityModal";
import { useStore } from "../../../core/contexts/StoreProvider";

interface EntitySwitcherProps {
  entity: Entity | null;
  branch: Branch | null;
  setBranch: (branch: Branch | null) => void;
  displayEntities: Entity[];
  loading: boolean;
  onSelectEntity: (selected: Entity) => void;
  user: IUser | null;
}

const EntitySwitcher: React.FC<EntitySwitcherProps> = ({
  entity,
  branch,
  user,
  setBranch,
  displayEntities,
  loading,
  onSelectEntity,
}) => {
  const {entity: currentEntity} = useStore();
  const { openModal, modalRef } = useModal();

  // In EntitySwitcher.tsx - replace the handleOpen function

const handleOpen = useCallback(async () => {
  // Open the SelectEntityModal
  const result = await openModal(SelectEntityModal, {
    data: {
      entities: displayEntities,
      currentEntity: entity,
      currentBranch: branch,
      user: user,
      onSelectEntity: (selectedEntity: Entity, selectedBranch?: Branch | null) => {
        // This callback is called when user selects an entity/branch
        if (selectedEntity.id !== entity?.id) {
          onSelectEntity(selectedEntity);
        }
        if (selectedBranch) {
          setBranch(selectedBranch);
        } else if (selectedEntity.id !== entity?.id) {
          // If switching to a new entity without a branch, clear branch
          setBranch(null);
        }
      },
      loading: loading,
    },
    size: "lg",
    side: "center",
  });
  if(result?.action === "manage_organisations") {
    handleManageOrganisations();
  }
  if(result?.action === "create_organisations"){
    const createOrgRes = await openModal(AddEditEntityModal, {
      data: null,
      side: "right",
      size: "xl",
    });
    if (createOrgRes?.success && createOrgRes?.data) {
      onSelectEntity(createOrgRes.data);
    }
  }
  //eslint-disable-next-line
}, [openModal, displayEntities, entity, branch, user, onSelectEntity, setBranch, loading]);

  
  const handleManageOrganisations = async () => {
    
    const result = await openModal(ManageEntityModal, {
      data: {
        currentEntity: currentEntity,
      },
      size: "xl",
      side: "right"
    });

    if (result?.action === "create_organisation") {
      const createOrgRes = await openModal(AddEditEntityModal, {
        data: null,
        side: "right",
        size: "xl",
      });
      if (createOrgRes?.success && createOrgRes?.data) {
        if (onSelectEntity) {
          onSelectEntity(createOrgRes.data);
        }
        modalRef?.close();
      }
    }

    if (result?.action === "create_branch") {
      const branchRes = await openModal(AddEditBranchModal, {
        data: { entity_id: result.organisationId },
        side: "right",
        size: "xl",
      });
      if (branchRes?.success && branchRes?.data) {
        // Refresh or handle branch creation
       modalRef?.close();
      }
    }

    if (result?.action === "edit_organisation") {
      const createOrgRes = await openModal(AddEditEntityModal, {
        data: result.data,
        side: "right",
        size: "xl",
      });
      if (createOrgRes?.success && createOrgRes?.data) {
        if (onSelectEntity) {
          onSelectEntity(createOrgRes.data);
        }
        modalRef?.close();
      }
    }

    if (result?.action === "edit_branch") {
      const branchRes = await openModal(AddEditBranchModal, {
        data: result.data,
        side: "right",
        size: "xl",
      });
      if (branchRes?.success && branchRes?.data) {
        modalRef?.close();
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
          onClick={()=>handleOpen()}
          className="flex items-center gap-3 w-full px-3 py-2.5 text-left mt-4
            hover:bg-white/[0.05] transition-colors duration-200
            focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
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
        <div className=""></div>
      </div>


    </>
  );
};

export default EntitySwitcher;