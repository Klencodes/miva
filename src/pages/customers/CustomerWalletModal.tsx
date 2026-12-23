import React, { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CreditCard, Plus, Wallet } from "lucide-react";
import { Button, Input } from "../../components/common";
import { SelectOption } from "../../components/common/Input";
import { useModal } from "../../core/hooks/useModal";
import CustomerService from "../../core/services/customer";
import { Customer } from "../../core/types";
import { toast } from "sonner";
import { useStore } from "../../core/contexts/StoreProvider";
import { eventService } from "../../core/services/events";

type WalletTransaction = {
  id: string;
  type: "fund" | "invoice_payment" | "invoice_refund";
  amount: number;
  balance_after: number;
  method: string;
  reference?: string;
  invoice_number?: string;
  notes?: string;
  created_at: string;
};

const fundingOptions: SelectOption[] = [
  { value: "Cash", label: "Cash" },
  { value: "MoMo", label: "Mobile Money" },
  { value: "Bank", label: "Bank transfer" },
];

const CustomerWalletModal: React.FC = () => {
  const { modalData, modalRef } = useModal();
  const customer = modalData?.customer as Customer;
  const { entity } = useStore();
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [amount, setAmount] = useState<number>(0);
  const [method, setMethod] = useState<"Cash" | "MoMo" | "Bank">("Cash");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const refreshWallet = async () => {
    if (!customer?.id) return;
    setLoading(true);
    try {
      const response = await CustomerService.getWallet(customer.id);
      if (!response.success) throw new Error(response.message || "Unable to load wallet");
      setBalance(response.results?.balance || 0);
      setTransactions(response.results?.transactions || []);
    } catch (error: any) {
      toast.error("Wallet error", { description: error.message || "Unable to load customer wallet" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshWallet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer?.id]);

  const handleFund = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!customer?.id || !Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter an amount greater than zero");
      return;
    }

    setSaving(true);
    try {
      const response = await CustomerService.fundWallet(customer.id, {
        amount,
        method,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      if (!response.success) throw new Error(response.message || "Unable to add funds");
      setAmount(0);
      setReference("");
      setNotes("");
      await refreshWallet();
      eventService.triggerRefresh();
      toast.success("Funds added", { description: `${entity?.currency || "GHS"} ${Number(response.results?.balance || 0).toFixed(2)} available` });
    } catch (error: any) {
      toast.error("Unable to add funds", { description: error.message || "Please try again" });
    } finally {
      setSaving(false);
    }
  };

  const currency = entity?.currency || "GHS";

  return (
    <div className="flex max-h-[90vh] flex-col overflow-hidden">
      <header className="border-b border-border bg-card px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-10 p-2.5 text-primary"><Wallet className="h-5 w-5" /></div>
          <div>
            <h2 className="text-lg font-semibold text-text">Customer funds</h2>
            <p className="text-sm text-text-light">{customer?.name || "Customer"} · wallet and transaction history</p>
          </div>
        </div>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        <section className="rounded-xl border border-border bg-background p-4">
          <p className="text-sm text-text-light">Available customer balance</p>
          {loading ? (
            <div className="mt-2 h-8 w-40 animate-pulse rounded bg-border" />
          ) : (
            <p className="mt-1 text-3xl font-bold text-text">{currency} {balance.toFixed(2)}</p>
          )}
          <p className="mt-2 text-xs text-text-light">Funds can be applied to future invoices and the remaining amount stays in the wallet.</p>
        </section>

        <form onSubmit={handleFund} className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h3 className="font-semibold text-text">Add funds</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input type="number" label={`Amount (${currency})`} value={amount || ""} min={0.01} step={0.01} onChange={(value: number) => setAmount(Math.max(0, Number(value) || 0))} required />
            <Input type="select" label="Received via" value={method} onChange={(value: "Cash" | "MoMo" | "Bank") => setMethod(value)} selectOptions={fundingOptions} />
          </div>
          <Input label="Receipt / transaction reference (optional)" value={reference} onChange={setReference} placeholder="Receipt number or transaction ID" />
          <Input type="textarea" label="Notes (optional)" value={notes} onChange={setNotes} rows={2} placeholder="Add context for this deposit" />
          <div className="flex justify-end">
            <Button type="submit" disabled={saving || loading || amount <= 0}>
              {saving ? "Adding funds…" : <><Plus className="mr-1 h-4 w-4" /> Add funds</>}
            </Button>
          </div>
        </form>

        <section className="overflow-hidden rounded-xl border border-border">
          <div className="border-b border-border bg-background px-4 py-3">
            <h3 className="font-semibold text-text">Wallet activity</h3>
            <p className="text-xs text-text-light">Deposits and invoice payments, newest first</p>
          </div>
          {loading ? (
            <p className="p-4 text-sm text-text-light">Loading transactions…</p>
          ) : transactions.length === 0 ? (
            <p className="p-4 text-sm text-text-light">No wallet activity yet. Add funds to start a wallet history.</p>
          ) : (
            <div className="divide-y divide-border">
              {transactions.map((transaction) => {
                const credited = transaction.type === "fund" || transaction.type === "invoice_refund";
                const Icon = credited ? ArrowDownLeft : ArrowUpRight;
                const title = transaction.type === "fund"
                  ? "Funds added"
                  : transaction.type === "invoice_refund"
                    ? `Funds returned from cancelled invoice ${transaction.invoice_number || ""}`
                    : `Used on invoice ${transaction.invoice_number || ""}`;
                return (
                  <article key={transaction.id} className="flex items-start gap-3 p-4">
                    <span className={`mt-0.5 rounded-full p-2 ${credited ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-text">{title}</p>
                        <p className={`text-sm font-semibold ${credited ? "text-emerald-600" : "text-amber-600"}`}>{credited ? "+" : "−"}{currency} {transaction.amount.toFixed(2)}</p>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-text-light">
                        <span>{transaction.created_at ? new Date(transaction.created_at).toLocaleString() : "Date unavailable"}</span>
                        <span>·</span><span>{transaction.method}</span>
                        {transaction.reference && <><span>·</span><span>Ref: {transaction.reference}</span></>}
                      </div>
                      {transaction.notes && <p className="mt-1 text-xs text-text-light">{transaction.notes}</p>}
                      <p className="mt-1 flex items-center gap-1 text-xs text-text-light"><CreditCard className="h-3 w-3" /> Balance after: {currency} {transaction.balance_after.toFixed(2)}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <footer className="flex justify-end border-t border-border bg-card px-5 py-3">
        <Button variant="ghost" onClick={() => modalRef?.close({ success: true })}>Close</Button>
      </footer>
    </div>
  );
};

export default CustomerWalletModal;
