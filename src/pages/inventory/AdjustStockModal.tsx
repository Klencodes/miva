// components/inventory/AdjustStockModal.tsx
import React, { useState } from "react";
import { X, Package, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Input, Button } from "../../components/common";
import { useModal } from "../../core/hooks/useModal";
import InventoryService from "../../core/services/inventory";
import { InventoryItem } from "../../core/types";

interface AdjustStockForm {
  quantity: number;
  type: 'add' | 'subtract' | 'set';
  reason: string;
}
interface AdjustStockError {
  quantity: string;
}

const AdjustStockModal: React.FC = () => {
  const { modalData, modalRef } = useModal();
  const item = modalData?.item as InventoryItem;
  
  const [form, setForm] = useState<AdjustStockForm>({
    quantity: 0,
    type: 'set',
    reason: '',
  });
  const [errors, setErrors] = useState<Partial<AdjustStockError>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const newErrors: Partial<AdjustStockError> = {};
    if (!form.quantity || form.quantity <= 0) {
      newErrors.quantity = "Quantity must be greater than 0";
    }
    if (form.type === 'subtract' && form.quantity > item.quantity) {
      newErrors.quantity = `Cannot subtract more than current stock (${item.quantity})`;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      // Ensure quantity is a number
      const quantity = Number(form.quantity);
      
      const response = await InventoryService.adjustStock(item.id, {
        quantity: quantity,
        type: form.type,
        reason: form.reason || 'Manual adjustment',
      });

      if (response.success) {
        toast.success("Success", { description: "Stock adjusted successfully" });
        modalRef?.close({ success: true, data: response.results });
      } else {
        throw new Error(response.message || "Failed to adjust stock");
      }
    } catch (error: any) {
      toast.error("Error", { description: error.message || "Failed to adjust stock" });
    } finally {
      setLoading(false);
    }
  };

  // ── Fix: Parse quantity as number before calculations ─────────────────────
  const getResultingQuantity = () => {
    const quantity = Number(form.quantity) || 0;
    let result = Number(item.quantity) || 0;
    
    if (form.type === 'add') {
      result = result + quantity;
    } else if (form.type === 'subtract') {
      result = result - quantity;
    } else {
      result = quantity;
    }
    
    return Math.max(0, result);
  };

  // ── Format helper ──────────────────────────────────────────────────────────
  const formatNumber = (value: number) => {
    return Number.isInteger(value) ? value.toString() : value.toFixed(2);
  };

  return (
    <div className="w-full ">
      <div className="bg-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-text-light">Adjust Stock</h2>
            <p className="text-sm text-text-light/60">
              {item?.name}
            </p>
          </div>
          <button onClick={() => modalRef?.close()} className="p-1 hover:bg-white/[0.05] rounded-lg transition-colors">
            <X size={20} className="text-text-light" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-primary-5 border border-primary-20 rounded-lg p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-light">Current Stock</span>
              <span className="font-bold text-text">{formatNumber(item.quantity)} {item.unit}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-light mb-1.5">
              Adjustment Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['set', 'add', 'subtract'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, type }))}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    form.type === type
                      ? type === 'subtract' 
                        ? 'bg-rose-500 text-white'
                        : 'bg-primary text-white'
                      : 'bg-card border border-border text-text-light hover:bg-white/5'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <Input
            label={`Quantity to ${form.type} (${item.unit})`}
            type="number"
            placeholder="Enter quantity"
            value={form.quantity || ''}
            onChange={(value: string | number) => {
              const numValue = typeof value === 'string' ? parseFloat(value) : value;
              setForm(prev => ({ ...prev, quantity: isNaN(numValue) ? 0 : numValue }));
            }}
            error={errors.quantity}
            min={0}
            step={1}
            required
          />

          <Input
            label="Reason (Optional)"
            placeholder="Why are you adjusting stock?"
            value={form.reason}
            onChange={(value: string) => setForm(prev => ({ ...prev, reason: value }))}
          />

          <div className="bg-white/5 border border-border rounded-lg p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-text-light">Resulting Stock</span>
              <span className={`font-bold ${getResultingQuantity() < 0 ? 'text-rose-500' : 'text-text'}`}>
                {formatNumber(Math.max(0, getResultingQuantity()))} {item.unit}
              </span>
            </div>
          </div>

          {getResultingQuantity() < 0 && (
            <div className="flex items-center gap-2 text-rose-500 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>Resulting stock cannot be negative</span>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => modalRef?.close()}>
              Cancel
            </Button>
            <Button type="submit" loading={loading} disabled={getResultingQuantity() < 0}>
              Adjust Stock
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdjustStockModal;