import React, { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { Button } from "../../components/common";
import CustomerService from "../../core/services/customer";
import { Customer } from "../../core/types";
import { useStore } from "../../core/contexts/StoreProvider";
import { useModal } from "../../core/hooks/useModal";
import { eventService } from "../../core/services/events";
import CustomerWalletModal from "./CustomerWalletModal";

type WalletActivity = {
  id: string;
  type: "fund" | "invoice_payment" | "invoice_refund";
  amount: number;
  method: string;
  invoice_number?: string;
  created_at: string;
};

const CustomerWalletPanel: React.FC<{ customer: Customer }> = ({ customer }) => {
  const { entity, user } = useStore();
  const { openModal } = useModal();
  const [balance, setBalance] = useState(0);
  const [activity, setActivity] = useState<WalletActivity[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWallet = useCallback(async () => {
    if (!customer.id || !entity?.id || entity.id === "ALL_ENTITIES") {
      setBalance(0);
      setActivity([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response = await CustomerService.getWallet(customer.id, 5);
      if (response.success) {
        setBalance(response.results?.balance || 0);
        setActivity(response.results?.transactions || []);
      }
    } catch (error) {
      console.error("Unable to load customer wallet:", error);
    } finally {
      setLoading(false);
    }
  }, [customer.id, entity?.id]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  useEffect(() => {
    eventService.onRefresh(loadWallet);
    return () => eventService.offRefresh(loadWallet);
  }, [loadWallet]);

  const openWallet = async () => {
    const result = await openModal(CustomerWalletModal, {
      data: { customer },
      size: "2xl",
      side: "right",
    });
    if (result?.success) await loadWallet();
  };

  const currency = entity?.currency || "GHS";
  const canFund = user?.permissions?.can_manage_customers && entity?.id !== "ALL_ENTITIES";

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-primary-10 p-2 text-primary"><Wallet className="h-5 w-5" /></span>
          <div>
            <h3 className="font-semibold text-text">Customer wallet</h3>
            <p className="text-xs text-text-light">Prepaid funds available for future invoices</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-xs text-text-light">Available</p>
            <p className="font-bold text-text">{loading ? "Loading…" : `${currency} ${balance.toFixed(2)}`}</p>
          </div>
          {canFund && <Button size="sm" onClick={openWallet}>Add funds / history</Button>}
        </div>
      </div>
      {entity?.id === "ALL_ENTITIES" ? (
        <p className="p-4 text-xs text-text-light">Select one organisation to view that organisation's wallet balance.</p>
      ) : activity.length ? (
        <div className="divide-y divide-border">
          {activity.slice(0, 3).map((transaction) => {
            const credited = transaction.type === "fund" || transaction.type === "invoice_refund";
            const Icon = credited ? ArrowDownLeft : ArrowUpRight;
            const title = transaction.type === "fund"
              ? "Funds added"
              : transaction.type === "invoice_refund"
                ? `Funds returned from invoice ${transaction.invoice_number || ""}`
                : `Used on invoice ${transaction.invoice_number || ""}`;
            return (
              <div key={transaction.id} className="flex items-center gap-3 px-4 py-3">
                <Icon className={`h-4 w-4 ${credited ? "text-emerald-600" : "text-amber-600"}`} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-text">{title}</p>
                  <p className="text-xs text-text-light">{transaction.created_at ? new Date(transaction.created_at).toLocaleDateString() : ""} · {transaction.method}</p>
                </div>
                <span className={`text-sm font-medium ${credited ? "text-emerald-600" : "text-amber-600"}`}>{credited ? "+" : "−"}{currency} {transaction.amount.toFixed(2)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="p-4 text-xs text-text-light">No wallet transactions yet. Wallet funds are separate from the customer's opening balance and invoice amounts due.</p>
      )}
    </section>
  );
};

export default CustomerWalletPanel;
