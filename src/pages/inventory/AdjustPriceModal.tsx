// components/inventory/AdjustPriceModal.tsx
import React, { useState } from "react";
import { X, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { Input, Button } from "../../components/common";
import { useModal } from "../../core/hooks/useModal";
import InventoryService from "../../core/services/inventory";
import { InventoryItem } from "../../core/types";

interface AdjustPriceForm {
  cost: number;
  price: number;
}

interface AdjustPriceError {
  cost: string;
  price: string;
}

const AdjustPriceModal: React.FC = () => {
  const { modalData, modalRef } = useModal();
  const item = modalData?.item as InventoryItem;
  const currency = modalData?.currency;

  const [form, setForm] = useState<AdjustPriceForm>({
    cost: item?.cost || 0,
    price: item?.price || 0,
  });
  const [errors, setErrors] = useState<Partial<AdjustPriceError>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const newErrors: Partial<AdjustPriceError> = {};
    if (form.cost < 0) newErrors.cost = "Cost cannot be negative";
    if (form.price < 0) newErrors.price = "Price cannot be negative";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const response = await InventoryService.update(item.id, {
        cost: form.cost,
        price: form.price,
      });

      if (response.success) {
        toast.success("Success", { description: "Price updated successfully" });
        modalRef?.close({ success: true, data: response.results });
      } else {
        throw new Error(response.message || "Failed to update price");
      }
    } catch (error: any) {
      toast.error("Error", { description: error.message || "Failed to update price" });
    } finally {
      setLoading(false);
    }
  };

  const profitMargin = form.price - form.cost;
  const marginPercentage = form.cost > 0 ? (profitMargin / form.cost) * 100 : 0;

  return (
    <div className="w-full ">
      <div className="bg-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-text-light">Adjust Price</h2>
            <p className="text-sm text-text-light/60">
              {item?.name}
            </p>
          </div>
          <button onClick={() => modalRef?.close()} className="p-1 hover:bg-white/[0.05] rounded-lg transition-colors">
            <X size={20} className="text-text-light" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-primary-5 border border-primary-20 rounded-lg p-3">
              <div className="flex flex-col">
                <span className="text-xs text-text-light">Current Cost</span>
                <span className="font-bold text-text">{currency} {item?.cost?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
            <div className="bg-primary-5 border border-primary-20 rounded-lg p-3">
              <div className="flex flex-col">
                <span className="text-xs text-text-light">Current Price</span>
                <span className="font-bold text-text">{currency} {item?.price?.toFixed(2) || '0.00'}</span>
              </div>
            </div>
          </div>

          <Input
            label={`Cost (${currency})`}
            type="number"
            placeholder="0.00"
            value={form.cost}
            onChange={(value: number) => setForm(prev => ({ ...prev, cost: value || 0 }))}
            error={errors.cost}
            min={0}
            step={0.01}
            prefixIcon={<DollarSign size={16} />}
            required
          />

          <Input
            label={`Price (${currency})`}
            type="number"
            placeholder="0.00"
            value={form.price}
            onChange={(value: number) => setForm(prev => ({ ...prev, price: value || 0 }))}
            error={errors.price}
            min={0}
            step={0.01}
            prefixIcon={<DollarSign size={16} />}
            required
          />

          <div className="bg-white/5 border border-border rounded-lg p-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-text-light">Profit Margin</span>
                <p className={`font-bold ${profitMargin >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {currency} {profitMargin.toFixed(2)}
                </p>
              </div>
              <div>
                <span className="text-text-light">Margin %</span>
                <p className={`font-bold ${marginPercentage >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {marginPercentage.toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => modalRef?.close()}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Update Price
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdjustPriceModal;