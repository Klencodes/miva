// components/inventory/AddEditInventory.tsx
import React, { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { useModal } from "../../core/hooks/useModal";
import { Button, Input } from "../../components/common";
import { SelectOption } from "../../components/common/Input";
import { toast } from "sonner";
import { InvItemType, InvItemUnitType, InventoryItem, Supplier, Branch } from "../../core/types";
import InventoryService from "../../core/services/inventory";
import SupplierService from "../../core/services/supplier";
import * as XLSX from "xlsx";
import { Phone, Search, X, Download, MapPin, Trash2 } from "lucide-react";
import { useStore } from "../../core/contexts/StoreProvider";

interface InventoryFormData {
  name: string;
  part_number: string;
  type: InvItemType;
  unit: InvItemUnitType;
  quantity: string;
  reorder_threshold: string;
  cost: string;
  price: string;
  supplier: string;
  branch_id: string;
  image: string;
  metadata: Record<string, any>;
}

interface BulkInventoryItem {
  name: string;
  part_number?: string;
  type: InvItemType;
  unit: InvItemUnitType;
  quantity: number;
  reorder_threshold: number;
  cost: number;
  price: number;
  supplier?: string;
  branch_id?: string;
  image?: string;
  metadata?: Record<string, any>;
}

const initialFormState: InventoryFormData = {
  name: "",
  part_number: "",
  type: "other",
  unit: "pieces",
  quantity: "0",
  reorder_threshold: "5",
  cost: "0",
  price: "0",
  supplier: "",
  branch_id: "",
  image: "",
  metadata: {},
};

const typeOptions: SelectOption[] = [
  { value: "hose", label: "Hose" },
  { value: "fitting", label: "Fitting" },
  { value: "ferrule", label: "Ferrule" },
  { value: "assembly", label: "Assembly" },
  { value: "adapter", label: "Adapter" },
  { value: "coupling", label: "Coupling" },
  { value: "other", label: "Other" },
];

const unitOptions: SelectOption[] = [
  { value: "meters", label: "Meters" },
  { value: "feet", label: "Feet" },
  { value: "pieces", label: "Pieces" },
];

// Metadata examples
const metadataExamples = [
  {
    name: "Hydraulic Hose Specs",
    fields: {
      sae: "100R1AT",
      pressure: "250 bar",
      temperature: "-40°C to +100°C",
      material: "Rubber",
      inner_diameter: "12.7mm",
      outer_diameter: "19.5mm",
      bend_radius: "100mm",
      weight_per_meter: "0.8kg",
      manufacturer: "Parker",
      certification: "ISO 18752",
    },
  },
  {
    name: "Fitting Specs",
    fields: {
      thread_type: "BSP",
      thread_size: '1/2"',
      material: "Stainless Steel 316",
      pressure_rating: "3000 PSI",
      temperature_range: "-20°C to +200°C",
      surface_finish: "Zinc Plated",
      hex_size: "19mm",
      length: "42mm",
      weight: "0.15kg",
      standard: "DIN 2353",
    },
  },
  {
    name: "Ferrule Specs",
    fields: {
      hose_type: "EN853 1SN",
      material: "Carbon Steel",
      finish: "Zinc Plated",
      pressure_rating: "350 bar",
      crimp_diameter: "28.5mm",
      length: "32mm",
      weight: "0.08kg",
      applicable_hoses: "R2T-06, R2T-08",
      brand: "MIVA-CRIMP",
      stock_location: "Warehouse A",
    },
  },
];

const AddEditInventory: React.FC = () => {
  const { modalRef, modalData } = useModal();
  const { entity: currentEntity, branch: currentBranch } = useStore();
  const [form, setForm] = useState<InventoryFormData>({
    ...initialFormState,
    branch_id: modalData?.branch_id || currentBranch?.id || "",
  });
  const [errors, setErrors] = useState<Partial<InventoryFormData>>({});
  const [loading, setLoading] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [itemUuid, setItemUuid] = useState<string | null>(null);
  const [customMetadataKey, setCustomMetadataKey] = useState("");
  const [customMetadataValue, setCustomMetadataValue] = useState("");

  // ── Branch options ──────────────────────────────────────────────────────────
  const branchOptions: SelectOption[] = useMemo(() => {
    if (!currentEntity?.branches) return [];
    const branches = Array.isArray(currentEntity.branches) 
      ? currentEntity.branches 
      : currentEntity.branches ? [currentEntity.branches] : [];
    
    return branches.map((branch: Branch) => ({
      value: branch.id,
      label: branch.is_headquarters ? `${branch.name} (HQ)` : branch.name,
    }));
  }, [currentEntity?.branches]);

  // ── Supplier search states ──────────────────────────────────────────────────
  const [supplierSearch, setSupplierSearch] = useState("");
  const [showSupplierDropdown, setShowSupplierDropdown] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supplierLoading, setSupplierLoading] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const supplierDropdownRef = useRef<HTMLDivElement>(null);

  // Bulk upload states
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [bulkItems, setBulkItems] = useState<BulkInventoryItem[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [selectedExample, setSelectedExample] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Fetch suppliers ──────────────────────────────────────────────────────────
  const fetchSuppliers = useCallback(async (search: string = "") => {
    try {
      setSupplierLoading(true);
      const params: any = {
        page: 1,
        limit: 10,
      };

      if (search) {
        params.search = search;
      }

      const response = await SupplierService.getSuppliers(params);
      
      if (response.success) {
        setSuppliers(response.results || []);
      }
    } catch (error) {
      console.error("Error fetching suppliers:", error);
    } finally {
      setSupplierLoading(false);
    }
  }, []);

  // ── Debounced supplier search ─────────────────────────────────────────────
  useEffect(() => {
    const timer = setTimeout(() => {
      if (supplierSearch) {
        fetchSuppliers(supplierSearch);
      } else {
        fetchSuppliers("");
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [supplierSearch, fetchSuppliers]);

  // ── Click outside handler for supplier dropdown ──────────────────────────
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (supplierDropdownRef.current && !supplierDropdownRef.current.contains(event.target as Node)) {
        setShowSupplierDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initialize form with edit data if provided
  useEffect(() => {
    if (modalData?.item) {
      setIsEditMode(true);
      setItemUuid(modalData.item.id);
      const item = modalData.item as InventoryItem;

      if (item.supplier) {
        fetchSupplierName(item.supplier);
      }

      setForm({
        name: item.name || "",
        part_number: item.part_number || "",
        type: item.type || "other",
        unit: item.unit || "pieces",
        quantity: String(item.quantity || 0),
        reorder_threshold: String(item.reorder_threshold || 5),
        cost: String(item.cost || 0),
        price: String(item.price || 0),
        supplier: item.supplier || "",
        branch_id: item.branch_id || currentBranch?.id || "",
        image: item.image || "",
        metadata: item.metadata || {},
      });
    } else if (modalData?.branch_id) {
      setForm(prev => ({
        ...prev,
        branch_id: modalData.branch_id
      }));
    }
  }, [modalData, currentEntity, currentBranch]);

  // ── Fetch supplier name when editing ──────────────────────────────────────
  const fetchSupplierName = async (supplierId: string) => {
    try {
      const response = await SupplierService.getByUuid(supplierId);
      if (response.success) {
        const supplier = response.results?.supplier;
        if (supplier) {
          setSelectedSupplier(supplier);
          setSupplierSearch(supplier.name);
        }
      }
    } catch (error) {
      console.error("Error fetching supplier details:", error);
    }
  };

  const validate = useCallback(
    (data: InventoryFormData): Partial<InventoryFormData> => {
      const newErrors: Partial<InventoryFormData> = {};
      if (!data.name) newErrors.name = "Item name is required.";
      if (!data.branch_id) newErrors.branch_id = "Branch is required.";
      if (Number(data.quantity) < 0)
        newErrors.quantity = "Quantity cannot be negative.";
      if (Number(data.cost) < 0) newErrors.cost = "Cost cannot be negative.";
      if (Number(data.price) < 0) newErrors.price = "Price cannot be negative.";
      if (Number(data.reorder_threshold) < 0)
        newErrors.reorder_threshold = "Reorder threshold cannot be negative.";
      return newErrors;
    },
    [],
  );

  const handleChange = (name: keyof InventoryFormData) => (value: any) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  // ── Supplier selection handler ────────────────────────────────────────────
  const handleSelectSupplier = (supplier: Supplier) => {
    setForm(prev => ({
      ...prev,
      supplier: supplier.id
    }));
    setSelectedSupplier(supplier);
    setSupplierSearch(supplier.name);
    setShowSupplierDropdown(false);
  };

  // ── Clear supplier selection ──────────────────────────────────────────────
  const handleClearSupplier = () => {
    setForm(prev => ({
      ...prev,
      supplier: ""
    }));
    setSelectedSupplier(null);
    setSupplierSearch("");
  };

  // ── Clear all metadata ─────────────────────────────────────────────────────
  const handleClearMetadata = () => {
    setForm(prev => ({
      ...prev,
      metadata: {}
    }));
    setSelectedExample(null);
    toast.info("Metadata cleared", {
      description: "All metadata has been removed"
    });
  };

  const handleAddCustomMetadata = () => {
    if (customMetadataKey && customMetadataValue) {
      setForm((prev) => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          [customMetadataKey]: customMetadataValue,
        },
      }));
      setCustomMetadataKey("");
      setCustomMetadataValue("");
    }
  };

  const handleRemoveMetadata = (key: string) => {
    setForm((prev) => {
      const newMetadata = { ...prev.metadata };
      delete newMetadata[key];
      return { ...prev, metadata: newMetadata };
    });
  };

  const handleApplyExample = (exampleIndex: number) => {
    const example = metadataExamples[exampleIndex];
    setSelectedExample(exampleIndex);
    setForm((prev) => ({
      ...prev,
      metadata: { ...example.fields },
    }));
    toast.success("Example Applied", {
      description: `Applied "${example.name}" metadata template`,
    });
  };

  // ── Template Download Functions ───────────────────────────────────────────
  const downloadTemplate = (format: 'excel' | 'json') => {
    try {
      if (format === 'excel') {
        const wb = XLSX.utils.book_new();
        const exampleData = [
          {
            "Name": "Hydraulic Hose 1/2\"",
            "Part Number": "HOSE-001",
            "Type": "hose",
            "Unit": "meters",
            "Quantity": 50,
            "Reorder Threshold": 10,
            "Cost": 15.50,
            "Price": 25.00,
            "Supplier": "Parker Hydraulics",
            "Image URL": "https://example.com/hose.jpg",
            "Metadata": '{"sae":"100R1AT","pressure":"250 bar"}'
          }
        ];
        const ws = XLSX.utils.json_to_sheet(exampleData);
        ws['!cols'] = [
          { wch: 25 }, { wch: 20 }, { wch: 15 }, { wch: 12 },
          { wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 12 },
          { wch: 25 }, { wch: 30 }, { wch: 40 }
        ];
        XLSX.utils.book_append_sheet(wb, ws, "Inventory Items");
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/octet-stream' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'inventory_template.xlsx';
        link.click();
        URL.revokeObjectURL(link.href);
        toast.success("Template downloaded");
      } else {
        const templateData = [{
          name: "Example Hose",
          part_number: "HOSE-001",
          type: "hose",
          unit: "meters",
          quantity: 50,
          reorder_threshold: 10,
          cost: 15.50,
          price: 25.00,
          supplier: "Parker Hydraulics",
          image: "https://example.com/hose.jpg",
          metadata: { sae: "100R1AT", pressure: "250 bar" }
        }];
        const jsonStr = JSON.stringify(templateData, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'inventory_template.json';
        link.click();
        URL.revokeObjectURL(link.href);
        toast.success("Template downloaded");
      }
    } catch (error) {
      toast.error("Error", { description: "Failed to download template" });
    }
  };

  // ── File Upload Handler ──────────────────────────────────────────────────
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large", { description: "Please upload a file smaller than 10MB" });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        let data: any[] = [];
        const fileExtension = file.name.split('.').pop()?.toLowerCase();

        if (fileExtension === 'json') {
          const jsonData = JSON.parse(e.target?.result as string);
          data = Array.isArray(jsonData) ? jsonData : [jsonData];
        } else if (['xlsx', 'xls'].includes(fileExtension || '')) {
          const workbook = XLSX.read(e.target?.result, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          data = XLSX.utils.sheet_to_json(firstSheet);
        } else {
          toast.error("Invalid file format", {
            description: "Please upload a JSON or Excel file"
          });
          return;
        }

        const mappedItems: BulkInventoryItem[] = data.map((item: any) => {
          let metadata = {};
          if (item.metadata) {
            if (typeof item.metadata === 'string') {
              try { metadata = JSON.parse(item.metadata); } catch { metadata = { value: item.metadata }; }
            } else if (typeof item.metadata === 'object') {
              metadata = item.metadata;
            }
          }

          const getField = (field: string, defaultValue: any) => {
            const keys = Object.keys(item);
            const foundKey = keys.find(k => k.toLowerCase() === field.toLowerCase());
            return foundKey ? item[foundKey] : defaultValue;
          };

          return {
            branch_id: modalData?.branch_id || currentBranch?.id,
            name: getField('name', ''),
            part_number: getField('part_number', ''),
            type: (getField('type', 'other') || 'other').toLowerCase() as InvItemType,
            unit: (getField('unit', 'pieces') || 'pieces').toLowerCase() as InvItemUnitType,
            quantity: parseFloat(getField('quantity', 0)) || 0,
            reorder_threshold: parseFloat(getField('reorder_threshold', 5)) || 5,
            cost: parseFloat(getField('cost', 0)) || 0,
            price: parseFloat(getField('price', 0)) || 0,
            supplier: getField('supplier', ''),
            image: getField('image', ''),
            metadata: metadata,
          };
        });

        setBulkItems(mappedItems);
        toast.success("File uploaded", {
          description: `Found ${mappedItems.length} items ready to import`
        });
      } catch (error) {
        toast.error("Error parsing file", {
          description: "Please check the file format and try again"
        });
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };

    if (file.name.endsWith('.json')) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
    //eslint-disable-next-line
  }, []);

  // ── Bulk Submit Handler ────────────────────────────────────────────────────
  const handleBulkSubmit = async () => {
    if (bulkItems.length === 0) {
      toast.error("No items to import");
      return;
    }

    setBulkLoading(true);
    try {
      const response = await InventoryService.bulkCreate(bulkItems);
      if (response.success) {
        const createdCount = response.results?.success?.length || 0;
        const errorCount = response.results?.errors?.length || 0;
        toast.success(errorCount ? "Bulk import completed with errors" : "Bulk import successful", {
          description: `Created ${createdCount} item${createdCount === 1 ? "" : "s"}${errorCount ? `; ${errorCount} row${errorCount === 1 ? "" : "s"} failed` : ""}`,
        });
        modalRef?.close({ success: true, data: response.results });
      }
    } catch (error: any) {
      toast.error("Import failed", {
        description: error.message || "Failed to import items"
      });
    } finally {
      setBulkLoading(false);
    }
  };

  // ── Single Item Submit ────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newErrors = validate(form);
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast.error("Validation Error", {
        description: "Please correct the highlighted fields.",
      });
      return;
    }

    setLoading(true);

    try {
      const formData = {
        name: form.name,
        part_number: form.part_number || undefined,
        type: form.type as InvItemType,
        unit: form.unit as InvItemUnitType,
        quantity: Number(form.quantity),
        reorder_threshold: Number(form.reorder_threshold),
        cost: Number(form.cost),
        price: Number(form.price),
        supplier: form.supplier || undefined,
        branch_id: form.branch_id,
        image: form.image || undefined,
        metadata: form.metadata,
      };

      let response;
      if (isEditMode && itemUuid) {
        response = await InventoryService.update(itemUuid, formData);
      } else {
        response = await InventoryService.create(formData);
      }

      if (response.success) {
        toast.success("Success", {
          description: `Inventory item ${isEditMode ? "updated" : "created"} successfully!`,
        });
        modalRef?.close({ success: true, data: response.results });
      }
    } catch (error: any) {
      toast.error("Error", {
        description: error.message || `Failed to ${isEditMode ? "update" : "create"} inventory item.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = Object.keys(validate(form)).length === 0;

  // ── Check if branch_id is missing ──────────────────────────────────────────
  const isBranchMissing = !form.branch_id || form.branch_id === "";
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border px-6 py-4 flex justify-between items-center bg-card">
        <div>
          <h2 className="text-2xl text-text font-bold">
            {isEditMode ? "Edit Inventory Item" : "Add New Inventory Item"}
          </h2>
          <p className="text-md text-text-light mt-1">
            {isEditMode
              ? "Update your inventory item details."
              : "Add a new item to your inventory."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isEditMode && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowBulkUpload(!showBulkUpload)}
            >
              {showBulkUpload ? "Single Item" : "Bulk Upload"}
            </Button>
          )}
          <button
            onClick={() => modalRef?.dismiss()}
            className="w-8 h-8 rounded-full text-text-light hover:bg-background-50 transition-colors flex items-center justify-center"
          >
            <i className="ri-close-line text-xl"></i>
          </button>
        </div>
      </div>

      {/* Scrollable Form Body */}
      <div className="flex-1 overflow-y-auto space-y-6 pb-4 px-6">
        {showBulkUpload && !isEditMode ? (
          // Bulk Upload View
          <div className="space-y-6 py-4">
            <div className="bg-primary-5 p-4 rounded-lg border border-primary-20">
              <h3 className="font-semibold text-text mb-2">Bulk Upload Instructions</h3>
              <ul className="text-sm text-text-light space-y-1 list-disc list-inside">
                <li>Upload a JSON or Excel file with your inventory items</li>
                <li>Required fields: name, type, unit, quantity, cost, price</li>
                <li>Supports .json, .xlsx, .xls formats</li>
                <li>File size limit: 10MB</li>
              </ul>
            </div>

            {/* Template Downloads */}
            <div className="border border-border rounded-lg p-4">
              <h4 className="font-medium text-text mb-3">Download Templates</h4>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => downloadTemplate('excel')}>
                  <Download size={14} className="mr-1" /> Excel Template
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => downloadTemplate('json')}>
                  <Download size={14} className="mr-1" /> JSON Template
                </Button>
              </div>
            </div>

            {/* File Upload */}
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".json,.xlsx,.xls"
                className="hidden"
              />
              <div className="flex flex-col items-center gap-3">
                <i className="ri-upload-cloud-2-line text-4xl text-text-light"></i>
                <div>
                  <p className="text-text font-medium">Drop your file here or click to browse</p>
                  <p className="text-sm text-text-light">Supports .json, .xlsx, .xls (max 10MB)</p>
                </div>
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Choose File
                </Button>
              </div>
            </div>

            {/* Items Preview */}
            {bulkItems.length > 0 && (
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="bg-background p-3 border-b border-border flex justify-between items-center">
                  <span className="font-medium text-text">{bulkItems.length} items ready to import</span>
                  <Button type="button" variant="danger" size="sm" onClick={() => setBulkItems([])}>
                    Clear All
                  </Button>
                </div>
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full">
                    <thead className="bg-background sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-text-light">Name</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-text-light">Type</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-text-light">Qty</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-text-light">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {bulkItems.slice(0, 20).map((item, index) => (
                        <tr key={index} className="hover:bg-background">
                          <td className="px-3 py-2 text-sm text-text">{item.name}</td>
                          <td className="px-3 py-2 text-sm text-text-light">
                            <span className={`px-2 py-0.5 rounded-full text-xs ${
                              item.type === 'hose' ? 'bg-blue-100 text-blue-800' :
                              item.type === 'fitting' ? 'bg-green-100 text-green-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {item.type}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-sm text-right text-text">{item.quantity}</td>
                          <td className="px-3 py-2 text-sm text-right text-text">{currentEntity?.currency} {item.price.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => { setShowBulkUpload(false); setBulkItems([]); }}>
                Cancel
              </Button>
              <Button type="button" onClick={handleBulkSubmit} disabled={bulkItems.length === 0 || bulkLoading} loading={bulkLoading}>
                Import {bulkItems.length} Items
              </Button>
            </div>
          </div>
        ) : (
          // Single Item Form
          <form onSubmit={handleSubmit} className="space-y-6 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Column 1: Basic Info */}
              <div className="space-y-4 p-4 border border-border rounded-lg">
                <h3 className="font-semibold text-text mb-4">Basic Information</h3>

                <Input
                  label="Item Name"
                  placeholder="Enter item name"
                  required
                  name="name"
                  value={form.name}
                  onChange={handleChange("name")}
                  error={errors.name}
                />

                <Input
                  label="Part Number"
                  placeholder="HOSE-001"
                  name="part_number"
                  value={form.part_number}
                  onChange={handleChange("part_number")}
                />

                <Input
                  type="select"
                  label="Type"
                  required
                  selectOptions={typeOptions}
                  value={form.type}
                  onChange={handleChange("type")}
                />

                <Input
                  type="select"
                  label="Unit"
                  required
                  selectOptions={unitOptions}
                  value={form.unit}
                  onChange={handleChange("unit")}
                />

                <Input
                  type="number"
                  label="Quantity"
                  placeholder="0"
                  required
                  value={form.quantity}
                  onChange={handleChange("quantity")}
                  error={errors.quantity}
                  min={0}
                />

                <Input
                  type="number"
                  label="Reorder Threshold"
                  placeholder="5"
                  required
                  value={form.reorder_threshold}
                  onChange={handleChange("reorder_threshold")}
                  error={errors.reorder_threshold}
                  min={0}
                />

                {/* ── Branch Selection ── */}
                {branchOptions.length > 0 && isBranchMissing && (
                  <Input
                    type="select"
                    label="Branch"
                    placeholder="Select branch"
                    required
                    value={form.branch_id}
                    onChange={handleChange("branch_id")}
                    selectOptions={branchOptions}
                    prefixIcon={<MapPin size={14} />}
                    error={errors.branch_id}
                  />
                ) }
              </div>

              {/* Column 2: Pricing & Supplier */}
              <div className="space-y-4 p-4 border border-border rounded-lg">
                <h3 className="font-semibold text-text mb-4">Pricing & Supplier</h3>

                <Input
                  type="number"
                  label={`Cost (${currentEntity?.currency})`}
                  placeholder="0.00"
                  required
                  value={form.cost}
                  onChange={handleChange("cost")}
                  error={errors.cost}
                  min={0}
                  step={0.01}
                />

                <Input
                  type="number"
                  label={`Price (${currentEntity?.currency})`}
                  placeholder="0.00"
                  required
                  value={form.price}
                  onChange={handleChange("price")}
                  error={errors.price}
                  min={0}
                  step={0.01}
                />

                {/* Supplier Search */}
                <div className="relative" ref={supplierDropdownRef}>
                  <Input
                    type="search"
                    label="Supplier"
                    placeholder="Search supplier by name..."
                    value={supplierSearch}
                    onChange={(value: string) => {
                      setSupplierSearch(value);
                      setShowSupplierDropdown(true);
                      if (form.supplier && value !== selectedSupplier?.name) {
                        setForm(prev => ({ ...prev, supplier: "" }));
                        setSelectedSupplier(null);
                      }
                    }}
                    onFocus={() => {
                      setShowSupplierDropdown(true);
                      if (!supplierSearch) fetchSuppliers("");
                    }}
                    prefixIcon={<Search size={15} />}
                    suffixIcon={
                      form.supplier && (
                        <button type="button" onClick={handleClearSupplier} className="text-text-light hover:text-danger">
                          <X size={15} />
                        </button>
                      )
                    }
                  />

                  {showSupplierDropdown && (
                    <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto">
                      {supplierLoading ? (
                        <div className="p-4 text-center text-text-light">Loading suppliers...</div>
                      ) : suppliers.length > 0 ? (
                        suppliers.map((supplier) => (
                          <button
                            key={supplier.id}
                            type="button"
                            onClick={() => handleSelectSupplier(supplier)}
                            className="w-full text-left px-4 py-3 hover:bg-background transition-colors border-b border-border last:border-0"
                          >
                            <span className="font-medium text-text">{supplier.name}</span>
                            {supplier.email && <span className="text-xs text-text-light ml-2">{supplier.email}</span>}
                          </button>
                        ))
                      ) : (
                        <div className="p-4 text-center text-text-light">No suppliers found</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Selected Supplier Badge */}
                {form.supplier && selectedSupplier && (
                  <div className="flex items-center gap-2 p-2 bg-primary-5 rounded-lg border border-primary-20">
                    <div className="flex-1">
                      <div className="text-sm font-medium text-text">{selectedSupplier.name}</div>
                      {selectedSupplier.phone_number && (
                        <div className="flex items-center text-xs text-text-light">
                          <Phone size={12} className="mr-1" /> {selectedSupplier.phone_number}
                        </div>
                      )}
                    </div>
                    <button type="button" onClick={handleClearSupplier} className="text-text-light hover:text-danger">
                      <X size={16} />
                    </button>
                  </div>
                )}

                <Input
                  label="Image URL"
                  placeholder="https://example.com/image.jpg"
                  value={form.image}
                  onChange={handleChange("image")}
                />
              </div>
            </div>

            {/* Metadata Section */}
            <div className="border border-border rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-text">Metadata (Optional)</h3>
                {Object.keys(form.metadata).length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearMetadata}
                    className="flex items-center gap-1.5 text-sm text-rose-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={14} />
                    Clear All
                  </button>
                )}
              </div>

              {/* Templates */}
              <div className="mb-4">
                <h4 className="text-sm font-medium text-text mb-2">Quick Templates</h4>
                <div className="flex flex-wrap gap-2">
                  {metadataExamples.map((example, index) => (
                    <Button
                      key={index}
                      type="button"
                      variant={selectedExample === index ? "primary" : "outline"}
                      size="sm"
                      onClick={() => handleApplyExample(index)}
                    >
                      {example.name}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Custom Metadata */}
              <div className="border-t border-border pt-4 mt-4">
                <h4 className="text-sm font-medium text-text mb-3">Add Custom Metadata</h4>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <Input
                      label="Key"
                      placeholder="e.g., manufacturer, thread_size"
                      value={customMetadataKey}
                      onChange={(value) => setCustomMetadataKey(value.toLowerCase().replace(/\s+/g, "_"))}
                    />
                  </div>
                  <div className="flex-1">
                    <Input
                      label="Value"
                      placeholder="e.g., Parker, 3000 PSI"
                      value={customMetadataValue}
                      onChange={(value) => setCustomMetadataValue(value)}
                    />
                  </div>
                  <Button type="button" onClick={handleAddCustomMetadata} variant="outline" className="mt-6">
                    Add
                  </Button>
                </div>
              </div>

              {/* Current Metadata */}
              {Object.keys(form.metadata).length > 0 && (
                <div className="mt-4 border-t border-border pt-4">
                  <h4 className="text-sm font-medium text-text mb-2">Current Metadata</h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(form.metadata).map(([key, value]) => (
                      <div key={key} className="flex items-center gap-2 bg-background px-3 py-1.5 rounded-full border border-border">
                        <span className="text-xs font-medium text-text">{key}:</span>
                        <span className="text-xs text-text-light">{String(value)}</span>
                        <button type="button" onClick={() => handleRemoveMetadata(key)} className="text-text-light hover:text-danger">
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </form>
        )}
      </div>

      {/* Footer */}
      {!showBulkUpload && (
        <div className="flex justify-end p-4 border-t border-border bg-card">
          <Button
            type="submit"
            onClick={handleSubmit}
            disabled={!isFormValid || loading}
            loading={loading}
          >
            {isEditMode ? "Update Item" : "Add Item"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default AddEditInventory;