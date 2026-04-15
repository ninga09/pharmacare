import React, { useState, useMemo, useEffect } from 'react';
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { toast } from 'sonner';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { format } from 'date-fns';
import { Save, CheckCircle2, AlertCircle, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AddPaymentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patientId: string;
    invoices: any[];
}

const formatKsh = (val: any) => {
    const num = parseFloat(val || 0);
    return `${num.toLocaleString('en-KE', { minimumFractionDigits: 0 })} Ksh`;
};

export const AddPaymentDialog = ({ open, onOpenChange, patientId, invoices }: AddPaymentDialogProps) => {
    const queryClient = useQueryClient();
    const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState('CASH');
    const [reference, setReference] = useState('');
    const [notes, setNotes] = useState('');
    const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('none');

    const pendingInvoices = useMemo(() => {
        return invoices.filter(inv => inv.status !== 'PAID' && inv.status !== 'paid');
    }, [invoices]);

    // Find the selected invoice object
    const selectedInvoice = useMemo(() => {
        if (selectedInvoiceId === 'none') return null;
        return invoices.find(inv => String(inv.id) === selectedInvoiceId) || null;
    }, [selectedInvoiceId, invoices]);

    // Calculate how much has already been paid on the selected invoice
    const alreadyPaid = useMemo(() => {
        if (!selectedInvoice) return 0;
        return (selectedInvoice.payments || []).reduce((acc: number, p: any) => acc + parseFloat(p.amount || 0), 0);
    }, [selectedInvoice]);

    const invoiceTotal = useMemo(() => parseFloat(selectedInvoice?.grand_total || 0), [selectedInvoice]);
    const remainingBalance = useMemo(() => Math.max(0, invoiceTotal - alreadyPaid), [invoiceTotal, alreadyPaid]);

    // Preview: what will the status be after this payment?
    const paymentAmount = parseFloat(amount || '0');
    const newTotalPaid = alreadyPaid + paymentAmount;
    const previewStatus = useMemo(() => {
        if (!selectedInvoice || paymentAmount <= 0) return null;
        if (newTotalPaid >= invoiceTotal) return 'PAID';
        if (newTotalPaid > 0) return 'PARTIAL';
        return null;
    }, [selectedInvoice, paymentAmount, newTotalPaid, invoiceTotal]);

    // Auto-fill amount when invoice is selected for the first time
    useEffect(() => {
        if (selectedInvoice && remainingBalance > 0) {
            setAmount(String(remainingBalance));
        }
    }, [selectedInvoiceId]);

    const submitMutation = useMutation({
        mutationFn: (data: any) => api.post('/finances/payments/', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['patient-payments', patientId] });
            queryClient.invalidateQueries({ queryKey: ['patient-invoices', patientId] });
            queryClient.invalidateQueries({ queryKey: ['patient', patientId] });
            toast.success("Payment recorded successfully");
            onOpenChange(false);
            resetForm();
        },
        onError: () => {
            toast.error("Failed to record payment");
        }
    });

    const resetForm = () => {
        setAmount('');
        setMethod('CASH');
        setReference('');
        setNotes('');
        setSelectedInvoiceId('none');
    };

    const handleSave = () => {
        if (!amount || parseFloat(amount) <= 0) {
            toast.error("Please enter a valid amount");
            return;
        }
        if (selectedInvoice && paymentAmount > remainingBalance + 0.01) {
            toast.error(`Amount exceeds outstanding balance of ${formatKsh(remainingBalance)}`);
            return;
        }

        submitMutation.mutate({
            invoice: selectedInvoiceId !== 'none' ? parseInt(selectedInvoiceId) : null,
            amount: parseFloat(amount),
            method: method,
            transaction_id: reference,
            notes: notes,
            date: new Date(date).toISOString()
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg p-0 overflow-hidden border-0 rounded-[32px] shadow-2xl">
                <DialogHeader className="p-8 border-b border-slate-50 bg-white">
                    <DialogTitle className="text-xl font-black text-[#0A1D37] tracking-tight">Record Payment</DialogTitle>
                    <DialogDescription className="text-xs text-slate-400 font-bold mt-1">
                        Link to an invoice to automatically track and update payment status.
                    </DialogDescription>
                </DialogHeader>

                <div className="p-8 space-y-5 bg-white max-h-[70vh] overflow-y-auto">

                    {/* Invoice Selector */}
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Link to Invoice</Label>
                        <Select value={selectedInvoiceId} onValueChange={(v) => { setSelectedInvoiceId(v); setAmount(''); }}>
                            <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50/30 font-bold">
                                <SelectValue placeholder="-- Standard Payment (No Invoice) --" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border-slate-100">
                                <SelectItem value="none">-- Standard Payment (No Invoice) --</SelectItem>
                                {pendingInvoices.map((inv) => (
                                    <SelectItem key={inv.id} value={String(inv.id)}>
                                        {inv.invoice_number || `INV-${inv.id}`} — {formatKsh(inv.grand_total)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Invoice Balance Summary — only shown when an invoice is linked */}
                    {selectedInvoice && (
                        <div className="rounded-2xl bg-[#F8FAFC] border border-slate-100 p-5 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Invoice Summary</p>
                            <div className="grid grid-cols-3 gap-4 text-center">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Total</p>
                                    <p className="text-sm font-black text-[#0A1D37]">{formatKsh(invoiceTotal)}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Paid</p>
                                    <p className="text-sm font-black text-emerald-600">{formatKsh(alreadyPaid)}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Remaining</p>
                                    <p className="text-sm font-black text-rose-500">{formatKsh(remainingBalance)}</p>
                                </div>
                            </div>
                            {remainingBalance > 0 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setAmount(String(remainingBalance))}
                                    className="w-full h-9 rounded-xl border-[#00A8E8]/30 text-[#00A8E8] bg-blue-50/30 hover:bg-blue-50 font-black text-[10px] uppercase tracking-widest gap-2 transition-all"
                                >
                                    <Zap size={12} /> Pay Full Outstanding Balance — {formatKsh(remainingBalance)}
                                </Button>
                            )}
                        </div>
                    )}

                    {/* Amount + Date */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Amount (Ksh)</Label>
                            <Input
                                type="number"
                                placeholder="0.00"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className={cn(
                                    "h-12 rounded-xl border-slate-100 bg-slate-50/30 focus:bg-white font-bold transition-all",
                                    selectedInvoice && paymentAmount > remainingBalance + 0.01 && "border-rose-300 focus-visible:ring-rose-300"
                                )}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Date</Label>
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="h-12 rounded-xl border-slate-100 bg-slate-50/30 focus:bg-white font-bold"
                            />
                        </div>
                    </div>

                    {/* Payment status preview */}
                    {previewStatus && (
                        <div className={cn(
                            "rounded-2xl border-2 p-4 flex items-center gap-3 animate-in fade-in duration-300",
                            previewStatus === 'PAID'
                                ? "bg-emerald-50 border-emerald-200"
                                : "bg-amber-50 border-amber-200"
                        )}>
                            {previewStatus === 'PAID'
                                ? <CheckCircle2 size={18} className="text-emerald-500 flex-shrink-0" />
                                : <AlertCircle size={18} className="text-amber-500 flex-shrink-0" />
                            }
                            <div>
                                <p className={cn("text-[11px] font-black uppercase tracking-widest", previewStatus === 'PAID' ? 'text-emerald-700' : 'text-amber-700')}>
                                    {previewStatus === 'PAID' ? 'Full Payment — Invoice will be marked PAID' : 'Partial Payment — Invoice will be marked PARTIALLY PAID'}
                                </p>
                                {previewStatus === 'PARTIAL' && (
                                    <p className="text-[10px] font-bold text-amber-600 mt-0.5">
                                        Remaining after payment: {formatKsh(remainingBalance - paymentAmount)}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Method + Reference */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Payment Method</Label>
                            <Select value={method} onValueChange={(v) => {
                                setMethod(v);
                                if (v === 'CASH') setReference('');
                            }}>
                                <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50/30 font-bold">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl border-slate-100">
                                    <SelectItem value="CASH">Cash</SelectItem>
                                    <SelectItem value="CARD">Credit Card</SelectItem>
                                    <SelectItem value="BANK">Bank Transfer / Check</SelectItem>
                                    <SelectItem value="MPESA">M-Pesa</SelectItem>
                                    <SelectItem value="INSURANCE">Insurance/Scheme</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Reference</Label>
                            <Input
                                placeholder={method === 'CASH' ? "N/A (Cash)" : "Receipt, transaction ID..."}
                                value={reference}
                                disabled={method === 'CASH'}
                                onChange={(e) => setReference(e.target.value)}
                                className={cn(
                                    "h-12 rounded-xl border-slate-100 bg-slate-50/30 font-bold transition-all",
                                    method === 'CASH' ? "opacity-30 cursor-not-allowed" : "focus:bg-white"
                                )}
                            />
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Notes</Label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Add internal payment notes..."
                            className="w-full min-h-[80px] p-4 rounded-xl border border-slate-100 bg-slate-50/30 focus:bg-white outline-none focus:ring-2 focus:ring-[#00A8E8]/30 font-bold text-sm transition-all resize-none"
                        />
                    </div>
                </div>

                <DialogFooter className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="rounded-xl h-12 px-8 font-black text-[10px] uppercase tracking-widest text-slate-400 hover:text-slate-600">Cancel</Button>
                    <Button
                        disabled={submitMutation.isPending || !amount || parseFloat(amount) <= 0}
                        onClick={handleSave}
                        className="h-12 px-10 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[10px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all active:scale-95"
                    >
                        {submitMutation.isPending ? "Saving..." : <><Save size={16} /> Record Payment</>}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
