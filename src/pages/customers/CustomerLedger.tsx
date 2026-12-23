import React, { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, CreditCard, Loader2, Plus } from "lucide-react";
import { formatDate, DateFormatEnums } from "../../core/utils/date-format";
import InvoiceService from "../../core/services/invoice";
import { useStore } from "../../core/contexts/StoreProvider";
import { useModal } from "../../core/hooks/useModal";
import PaymentModal from "../invoicing/PaymentModal";
import { eventService } from "../../core/services/events";

type LedgerPayment = {
  amount: number;
  method: string;
  reference?: string;
  bank_branch?: string;
  date?: string;
  notes?: string;
};

type LedgerInvoice = {
  id: string;
  number: string;
  currency?: string;
  total: number;
  amount_paid: number;
  remaining_balance: number;
  payment_status: string;
  date?: string;
  due_date?: string;
  payments?: LedgerPayment[];
  customer?: { name: string; email?: string; phone?: string; address?: string };
};

type LedgerSummary = {
  invoice_count: number;
  total_invoiced: number;
  total_paid: number;
  total_owing: number;
};

const PAGE_SIZE = 20;

const CustomerLedger: React.FC<{ customerName: string }> = ({ customerName }) => {
  const { branch, entity, user } = useStore();
  const { openModal } = useModal();
  const [summary, setSummary] = useState<LedgerSummary | null>(null);
  const [invoices, setInvoices] = useState<LedgerInvoice[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedInvoices, setExpandedInvoices] = useState<Set<string>>(new Set());

  const fetchLedger = useCallback(async (requestedPage: number) => {
    if (!customerName) return;
    try {
      setLoading(true);
      setError("");
      const response = await InvoiceService.getCustomerLedger(
        customerName,
        branch?.id,
        requestedPage,
        PAGE_SIZE,
      );
      if (!response.success) throw new Error(response.message || "Unable to load customer ledger");
      setSummary(response.results?.summary || null);
      setInvoices(response.results?.invoices || []);
      setExpandedInvoices(new Set());
      setTotalPages(response.total_page || 1);
      setPage(requestedPage);
    } catch (fetchError: any) {
      setError(fetchError.message || "Unable to load customer ledger");
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [branch?.id, customerName]);

  useEffect(() => {
    setPage(1);
    fetchLedger(1);
  }, [fetchLedger]);

  const currency = entity?.currency || "GHS";

  const recordPayment = async (invoice: LedgerInvoice) => {
    const result = await openModal(PaymentModal, {
      data: {
        invoice: {
          ...invoice,
          customer: invoice.customer || { name: customerName },
        },
      },
      side: "right",
      size: "xl",
    });
    if (result?.success) {
      await fetchLedger(page);
      eventService.triggerRefresh();
    }
  };

  const toggleInvoicePayments = (invoiceId: string) => {
    setExpandedInvoices((current) => {
      const next = new Set(current);
      if (next.has(invoiceId)) next.delete(invoiceId);
      else next.add(invoiceId);
      return next;
    });
  };

  return (
    <section className="bg-background border border-border rounded-lg overflow-hidden">
      <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-text">Customer ledger</h3>
          <p className="text-xs text-text-light mt-1">Invoice balances and payments received. Expand an invoice to view its payment records.</p>
        </div>
        {summary && (
          <div className="text-right">
            <p className="text-xs text-text-light">Balance due</p>
            <p className="font-bold text-amber-600">{currency} {summary.total_owing.toFixed(2)}</p>
          </div>
        )}
      </div>

      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 border-b border-border bg-card">
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-text-light">Invoices issued</p>
            <p className="text-base font-semibold text-text mt-1">{summary.invoice_count}</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-text-light">Total invoiced</p>
            <p className="text-base font-semibold text-text mt-1">{currency} {summary.total_invoiced.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-xs text-text-light">Payments received</p>
            <p className="text-base font-semibold text-emerald-600 mt-1">{currency} {summary.total_paid.toFixed(2)}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 p-8 text-sm text-text-light">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading ledger…
        </div>
      ) : error ? (
        <p className="p-5 text-sm text-red-600">{error}</p>
      ) : invoices.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-text">No invoices in this ledger yet</p>
          <p className="text-xs text-text-light mt-1">Issued invoices and their payments will appear here.</p>
        </div>
      ) : (
        <div>
          <div className="hidden md:grid grid-cols-[1.3fr_1fr_1fr_1fr_auto] gap-3 px-4 py-2 bg-background text-[11px] font-medium uppercase tracking-wide text-text-light">
            <span>Invoice</span><span>Invoice total</span><span>Paid so far</span><span>Balance due</span><span>Details</span>
          </div>
          <div className="divide-y divide-border">
            {invoices.map((invoice) => {
              const isExpanded = expandedInvoices.has(invoice.id);
              const invoiceCurrency = invoice.currency || currency;
              return (
                <article key={invoice.id}>
                  <div className="grid grid-cols-1 md:grid-cols-[1.3fr_1fr_1fr_1fr_auto] items-center gap-3 p-4">
                    <div>
                      <p className="font-medium text-text">{invoice.number}</p>
                      <p className="text-xs text-text-light mt-1">
                        {invoice.date ? formatDate(invoice.date, DateFormatEnums.SHORT_DATE) : "Date unavailable"}
                        {invoice.due_date ? ` · Due ${formatDate(invoice.due_date, DateFormatEnums.SHORT_DATE)}` : ""}
                      </p>
                    </div>
                    <div className="flex justify-between md:block text-sm">
                      <span className="md:hidden text-xs text-text-light">Invoice total</span>
                      <span className="font-medium text-text">{invoiceCurrency} {invoice.total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between md:block text-sm">
                      <span className="md:hidden text-xs text-text-light">Paid so far</span>
                      <span className="font-medium text-emerald-600">{invoiceCurrency} {invoice.amount_paid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between md:block text-sm">
                      <span className="md:hidden text-xs text-text-light">Balance due</span>
                      <span className={`font-semibold ${invoice.remaining_balance > 0 ? "text-amber-600" : "text-text"}`}>
                        {invoiceCurrency} {invoice.remaining_balance.toFixed(2)}
                      </span>
                      <span className="block text-[11px] text-text-light capitalize">{invoice.payment_status}</span>
                    </div>
                    <div className="flex items-center justify-between md:justify-end gap-2">
                      {user?.permissions?.can_edit_invoice && invoice.remaining_balance > 0 && (
                        <button
                          type="button"
                          onClick={() => recordPayment(invoice)}
                          className="inline-flex items-center gap-1 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                        >
                          <Plus className="w-3.5 h-3.5" /> Record payment
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleInvoicePayments(invoice.id)}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/5"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        Payments ({invoice.payments?.length || 0})
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border bg-background px-4 py-3">
                      <h4 className="text-xs font-semibold text-text mb-2">Payment records for {invoice.number}</h4>
                      {invoice.payments?.length ? (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[560px] text-left text-xs">
                            <thead className="text-text-light">
                              <tr><th className="py-2 pr-3 font-medium">Date</th><th className="py-2 pr-3 font-medium">Method</th><th className="py-2 pr-3 font-medium">Reference</th><th className="py-2 pr-3 font-medium">Notes</th><th className="py-2 text-right font-medium">Amount</th></tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {invoice.payments.map((payment, index) => (
                                <tr key={`${invoice.id}-payment-${payment.reference || index}`}>
                                  <td className="py-2 pr-3 text-text">{payment.date ? formatDate(payment.date, DateFormatEnums.SHORT_DATE) : "—"}</td>
                                  <td className="py-2 pr-3 text-text">{payment.method}</td>
                                  <td className="py-2 pr-3 text-text-light">{payment.reference || payment.bank_branch || "—"}</td>
                                  <td className="py-2 pr-3 text-text-light">{payment.notes || "—"}</td>
                                  <td className="py-2 text-right font-medium text-emerald-600">{invoiceCurrency} {payment.amount.toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-text-light">No payments have been recorded against this invoice.</p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {totalPages > 1 && !loading && (
        <div className="p-3 border-t border-border flex items-center justify-between">
          <button className="inline-flex items-center gap-1 text-xs text-primary disabled:opacity-40" disabled={page <= 1} onClick={() => fetchLedger(page - 1)}>
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-xs text-text-light">Page {page} of {totalPages}</span>
          <button className="inline-flex items-center gap-1 text-xs text-primary disabled:opacity-40" disabled={page >= totalPages} onClick={() => fetchLedger(page + 1)}>
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
};

export default CustomerLedger;
