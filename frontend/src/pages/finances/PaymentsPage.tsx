import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, startOfMonth, endOfMonth } from 'date-fns'
import {
    Plus, Search, Download, CreditCard, Banknote, CheckCircle2,
    Wallet, Receipt, ChevronDown, ChevronRight, DollarSign, FileText,
    Edit2, Printer, Trash2, X, Eye
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import api from '@/api/axios'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const formatCurrency = (val: any) => {
    const num = parseFloat(val || 0)
    return `${num.toLocaleString('en-KE', { minimumFractionDigits: 0 })} Ksh`
}

// ─── Add Global Payment Dialog ───────────────────────────────────────────────────
const AddGlobalPaymentDialog = ({ open, onOpenChange, prefillPatientId, onSuccess }: any) => {
    const [patientSearch, setPatientSearch] = useState('')
    const [selectedPatient, setSelectedPatient] = useState<any>(null)
    const [selectedInvoice, setSelectedInvoice] = useState<any>(null)
    const [formData, setFormData] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        amount: '',
        method: 'CASH',
        transaction_id: '',
        notes: ''
    })
    const queryClient = useQueryClient()

    // Patient search
    const { data: patientsData } = useQuery({
        queryKey: ['patients-search', patientSearch],
        queryFn: async () => {
            const res = await api.get('/patients/', { params: { search: patientSearch, page_size: 8 } })
            return res.data
        },
        enabled: patientSearch.length > 1 && !selectedPatient
    })

    // Patient's invoices (unpaid/partially paid)
    const { data: invoicesData } = useQuery({
        queryKey: ['patient-invoices', selectedPatient?.id],
        queryFn: async () => {
            const res = await api.get('/finances/invoices/', { params: { patient: selectedPatient.id } })
            return res.data
        },
        enabled: !!selectedPatient
    })

    // Auto-prefill if launched from a specific patient row
    useQuery({
        queryKey: ['prefill-patient', prefillPatientId],
        queryFn: async () => {
            const res = await api.get(`/patients/${prefillPatientId}/`)
            setSelectedPatient(res.data)
            return res.data
        },
        enabled: !!prefillPatientId && open
    })

    const mutation = useMutation({
        mutationFn: (data: any) => api.post('/finances/payments/', data),
        onSuccess: () => {
            toast.success('Payment recorded successfully')
            queryClient.invalidateQueries({ queryKey: ['payments'] })
            onSuccess?.()
            onOpenChange(false)
            setSelectedPatient(null)
            setSelectedInvoice(null)
            setPatientSearch('')
            setFormData({ date: format(new Date(), 'yyyy-MM-dd'), amount: '', method: 'CASH', transaction_id: '', notes: '' })
        },
        onError: () => toast.error('Failed to record payment')
    })

    const unpaidInvoices = (Array.isArray(invoicesData) ? invoicesData : (invoicesData?.results || [])).filter((inv: any) =>
        inv.status !== 'PAID' && inv.status !== 'CANCELLED'
    )

    const invoicePaid = selectedInvoice
        ? selectedInvoice.payments?.reduce((sum: number, p: any) => sum + parseFloat(p.amount), 0) || 0
        : 0
    const invoiceRemaining = selectedInvoice
        ? parseFloat(selectedInvoice.grand_total) - invoicePaid
        : 0

    const handleInvoiceSelect = (inv: any) => {
        const paid = inv.payments?.reduce((sum: number, p: any) => sum + parseFloat(p.amount), 0) || 0
        const remaining = parseFloat(inv.grand_total) - paid
        setSelectedInvoice(inv)
        setFormData(prev => ({ ...prev, amount: remaining.toFixed(0) }))
    }

    const handleSubmit = () => {
        if (!selectedInvoice) return toast.error('Please select an invoice')
        if (!formData.amount) return toast.error('Please enter an amount')
        mutation.mutate({ ...formData, invoice: selectedInvoice.id })
    }

    return (
        <Dialog open={open} onOpenChange={(v) => {
            onOpenChange(v)
            if (!v) { setSelectedPatient(null); setSelectedInvoice(null); setPatientSearch('') }
        }}>
            <DialogContent className="max-w-[560px] rounded-[40px] p-0 overflow-hidden border-0 shadow-2xl bg-white text-[#0A1B39]">
                <DialogHeader className="p-10 pb-6 bg-slate-50/50 border-b border-gray-100">
                    <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-white border border-gray-100 flex items-center justify-center text-[#00A8E8] shadow-sm">
                            <Wallet size={26} />
                        </div>
                        <div className="flex flex-col">
                            <span>New Payment</span>
                            <DialogDescription className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Record a Clinical Payment</DialogDescription>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="p-10 space-y-6 max-h-[65vh] overflow-y-auto">
                    {/* Patient Search */}
                    <div className="space-y-2.5">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Patient *</Label>
                        {selectedPatient ? (
                            <div className="flex items-center justify-between h-14 px-5 rounded-2xl border border-[#00A8E8]/30 bg-blue-50/30">
                                <div>
                                    <p className="font-black text-sm text-[#0A1B39]">{selectedPatient.first_name} {selectedPatient.last_name}</p>
                                    <p className="text-[10px] font-bold text-gray-400">P-{String(selectedPatient.id).padStart(5, '0')}</p>
                                </div>
                                {!prefillPatientId && (
                                    <Button variant="ghost" size="sm" onClick={() => { setSelectedPatient(null); setSelectedInvoice(null) }} className="text-gray-400 font-bold text-xs">Change</Button>
                                )}
                            </div>
                        ) : (
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                                <Input
                                    placeholder="Search patient by name..."
                                    className="h-14 pl-11 rounded-2xl border-gray-100 bg-slate-50/50 font-bold focus:bg-white transition-all"
                                    value={patientSearch}
                                    onChange={e => setPatientSearch(e.target.value)}
                                    autoFocus
                                />
                                {patientsData?.results?.length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border border-gray-100 shadow-2xl z-50 overflow-hidden">
                                        {patientsData.results.map((p: any) => (
                                            <button key={p.id} onClick={() => { setSelectedPatient(p); setPatientSearch('') }}
                                                className="w-full flex items-center gap-3 px-5 py-4 hover:bg-slate-50 transition-colors text-left">
                                                <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#00A8E8] font-black text-sm">{p.first_name[0]}</div>
                                                <div>
                                                    <p className="font-black text-sm text-[#0A1B39]">{p.first_name} {p.last_name}</p>
                                                    <p className="text-[10px] font-bold text-gray-400">P-{String(p.id).padStart(5, '0')}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Invoice Selector */}
                    {selectedPatient && (
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Invoice *</Label>
                            {unpaidInvoices.length === 0 ? (
                                <div className="h-14 px-5 rounded-2xl border border-gray-100 bg-slate-50/30 flex items-center text-sm font-bold text-gray-400">No outstanding invoices</div>
                            ) : (
                                <select
                                    className="w-full h-14 px-5 rounded-2xl border border-gray-100 bg-slate-50/50 font-bold text-sm outline-none focus:bg-white transition-all"
                                    onChange={e => {
                                        const inv = unpaidInvoices.find((i: any) => i.id === Number(e.target.value))
                                        if (inv) handleInvoiceSelect(inv)
                                    }}
                                    defaultValue=""
                                >
                                    <option value="" disabled>Select invoice...</option>
                                    {unpaidInvoices.map((inv: any) => {
                                        const paid = inv.payments?.reduce((s: number, p: any) => s + parseFloat(p.amount), 0) || 0
                                        const rem = parseFloat(inv.grand_total) - paid
                                        return (
                                            <option key={inv.id} value={inv.id}>
                                                {inv.invoice_number} — Total: {parseFloat(inv.grand_total).toLocaleString()} KSH | Remaining: {rem.toLocaleString()} KSH
                                            </option>
                                        )
                                    })}
                                </select>
                            )}
                            {selectedInvoice && (
                                <div className="flex gap-6 text-xs font-black text-gray-500 ml-1">
                                    <span>Total: <span className="text-[#0A1B39]">{parseFloat(selectedInvoice.grand_total).toLocaleString()} KSH</span></span>
                                    <span>Paid: <span className="text-emerald-600">{invoicePaid.toLocaleString()} KSH</span></span>
                                    <span>Remaining: <span className="text-rose-500">{invoiceRemaining.toLocaleString()} KSH</span></span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Date + Amount */}
                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Date *</Label>
                            <Input type="date" className="h-14 rounded-2xl border-gray-100 bg-slate-50/50 font-black focus:bg-white" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                        </div>
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Amount *</Label>
                            <Input type="number" placeholder="0" className="h-14 rounded-2xl border-gray-100 bg-slate-50/50 font-black focus:bg-white" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                        </div>
                    </div>

                    {/* Method + Reference */}
                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Method</Label>
                            <select
                                className="w-full h-14 px-5 rounded-2xl border border-gray-100 bg-slate-50/50 font-bold text-sm outline-none focus:bg-white transition-all"
                                value={formData.method}
                                onChange={e => {
                                    const m = e.target.value;
                                    setFormData({ ...formData, method: m, transaction_id: m === 'CASH' ? '' : formData.transaction_id });
                                }}
                            >
                                <option value="CASH">Cash</option>
                                <option value="MPESA">M-Pesa</option>
                                <option value="CARD">Card</option>
                                <option value="BANK">Bank Transfer</option>
                                <option value="INSURANCE">Insurance</option>
                            </select>
                        </div>
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Reference</Label>
                            <Input
                                placeholder={formData.method === 'CASH' ? "N/A (Cash)" : "Check / Ref. number..."}
                                className={cn(
                                    "h-14 rounded-2xl border-gray-100 bg-slate-50/50 font-bold transition-all",
                                    formData.method === 'CASH' ? "opacity-30 cursor-not-allowed" : "focus:bg-white"
                                )}
                                value={formData.transaction_id}
                                disabled={formData.method === 'CASH'}
                                onChange={e => setFormData({ ...formData, transaction_id: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="space-y-2.5">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Notes</Label>
                        <textarea className="w-full min-h-[90px] p-4 rounded-2xl border border-gray-100 bg-slate-50/50 font-medium text-sm outline-none focus:bg-white resize-none transition-all" placeholder="Optional notes..." value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
                    </div>
                </div>

                <DialogFooter className="p-10 pt-6 bg-slate-50 border-t border-gray-100 flex items-center justify-end gap-3">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="h-12 px-8 rounded-2xl font-black text-[11px] uppercase tracking-widest text-slate-400">Cancel</Button>
                    <Button onClick={handleSubmit} disabled={mutation.isPending || !selectedInvoice || !formData.amount} className="h-12 px-10 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-blue-100 active:scale-95">
                        {mutation.isPending ? 'Saving...' : 'Save Payment'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// ─── Edit Payment Dialog ─────────────────────────────────────────────────────────
const EditPaymentDialog = ({ open, onOpenChange, payment, onSuccess }: any) => {
    const [formData, setFormData] = useState({
        date: '',
        amount: '',
        method: '',
        transaction_id: '',
        notes: ''
    })
    const queryClient = useQueryClient()

    React.useEffect(() => {
        if (payment && open) {
            setFormData({
                date: format(new Date(payment.date), 'yyyy-MM-dd'),
                amount: payment.amount.toString(),
                method: payment.method,
                transaction_id: payment.transaction_id || '',
                notes: payment.notes || ''
            })
        }
    }, [payment, open])

    const mutation = useMutation({
        mutationFn: (data: any) => api.patch(`/finances/payments/${payment.id}/`, data),
        onSuccess: () => {
            toast.success('Payment updated successfully')
            queryClient.invalidateQueries({ queryKey: ['payments'] })
            queryClient.invalidateQueries({ queryKey: ['patient-payments-history'] })
            onSuccess?.()
            onOpenChange(false)
        },
        onError: () => toast.error('Failed to update payment')
    })

    const handleSubmit = () => {
        if (!formData.amount) return toast.error('Please enter an amount')
        mutation.mutate(formData)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[480px] rounded-[40px] p-0 overflow-hidden border-0 shadow-2xl bg-white">
                <DialogHeader className="p-10 pb-6 bg-[#FFA500]/5 border-b border-orange-100">
                    <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-4 text-[#FFA500]">
                        <div className="w-14 h-14 rounded-2xl bg-white border border-orange-100 flex items-center justify-center text-[#FFA500] shadow-sm">
                            <Edit2 size={26} />
                        </div>
                        <div className="flex flex-col">
                            <span>Edit Payment</span>
                            <DialogDescription className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Adjust Transaction Details</DialogDescription>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="p-10 space-y-6">
                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Date</Label>
                            <Input type="date" className="h-14 rounded-2xl border-gray-100 bg-slate-50/50 font-black focus:bg-white" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                        </div>
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Amount</Label>
                            <Input type="number" placeholder="0" className="h-14 rounded-2xl border-gray-100 bg-slate-50/50 font-black focus:bg-white" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Method</Label>
                            <select
                                className="w-full h-14 px-5 rounded-2xl border border-gray-100 bg-slate-50/50 font-bold text-sm outline-none focus:bg-white transition-all"
                                value={formData.method}
                                onChange={e => {
                                    const m = e.target.value;
                                    setFormData({ ...formData, method: m, transaction_id: m === 'CASH' ? '' : formData.transaction_id });
                                }}
                            >
                                <option value="CASH">Cash</option>
                                <option value="MPESA">M-Pesa</option>
                                <option value="CARD">Card</option>
                                <option value="BANK">Bank Transfer</option>
                            </select>
                        </div>
                        <div className="space-y-2.5">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Reference</Label>
                            <Input
                                placeholder={formData.method === 'CASH' ? "N/A (Cash)" : "Ref number..."}
                                className={cn(
                                    "h-14 rounded-2xl border-gray-100 bg-slate-50/50 font-bold transition-all",
                                    formData.method === 'CASH' ? "opacity-30 cursor-not-allowed" : "focus:bg-white"
                                )}
                                value={formData.transaction_id}
                                disabled={formData.method === 'CASH'}
                                onChange={e => setFormData({ ...formData, transaction_id: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2.5">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Notes</Label>
                        <textarea className="w-full min-h-[90px] p-4 rounded-2xl border border-gray-100 bg-slate-50/50 font-medium text-sm outline-none focus:bg-white resize-none transition-all" placeholder="Optional notes..." value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
                    </div>
                </div>

                <DialogFooter className="p-10 pt-6 bg-slate-50 border-t border-gray-100 flex items-center justify-end gap-3">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="h-12 px-8 rounded-2xl font-black text-[11px] uppercase tracking-widest text-slate-400">Cancel</Button>
                    <Button onClick={handleSubmit} disabled={mutation.isPending || !formData.amount} className="h-12 px-10 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-orange-100 active:scale-95">
                        {mutation.isPending ? 'Updating...' : 'Update Payment'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// ─── Patient Payments Dialog ─────────────────────────────────────────────────────────
const PatientPaymentsDialog = ({ open, onOpenChange, patientId, patientName, onDelete }: any) => {
    const { data: payments, isLoading } = useQuery({
        queryKey: ['patient-payments-history', patientId],
        queryFn: async () => {
            const res = await api.get('/finances/payments/', { params: { patient: patientId } })
            return res.data
        },
        enabled: !!patientId && open
    })

    const [editingPayment, setEditingPayment] = useState<any>(null)
    const [isEditOpen, setIsEditOpen] = useState(false)

    const allPayments = (Array.isArray(payments) ? payments : (payments?.results || [])).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
    const totalPaid = allPayments.reduce((acc: number, p: any) => acc + parseFloat(p.amount), 0)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[850px] rounded-[32px] p-0 overflow-hidden border-0 shadow-2xl bg-white text-[#0A1B39]">
                <DialogHeader className="p-8 pb-6 bg-[#0A1B39] text-white group">
                    <DialogTitle className="text-xl font-black tracking-tight flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                                <Receipt size={24} className="text-[#00A8E8]" />
                            </div>
                            <div className="flex flex-col">
                                <span>Payments — {patientName}</span>
                                <DialogDescription className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Transaction History & Audit</DialogDescription>
                            </div>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="p-0 overflow-x-auto min-h-[300px] max-h-[60vh] overflow-y-auto">
                    <table className="w-full text-sm text-left border-separate border-spacing-0">
                        <thead className="sticky top-0 z-10 bg-[#F8FAFC]/95 backdrop-blur-sm">
                            <tr className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                <th className="px-8 py-5 border-b border-gray-100">DATE</th>
                                <th className="px-8 py-5 border-b border-gray-100">AMOUNT</th>
                                <th className="px-8 py-5 border-b border-gray-100">METHOD</th>
                                <th className="px-8 py-5 border-b border-gray-100">REFERENCE</th>
                                <th className="px-8 py-5 border-b border-gray-100">RECEIVER</th>
                                <th className="px-8 py-5 border-b border-gray-100 text-right">ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50/50">
                            {isLoading ? (
                                <tr><td colSpan={5} className="px-8 py-20 text-center text-gray-300 font-bold uppercase animate-pulse tracking-[.3em]">Synching Ledger...</td></tr>
                            ) : allPayments.length === 0 ? (
                                <tr><td colSpan={5} className="px-8 py-24 text-center text-gray-300 font-bold uppercase italic tracking-widest opacity-50">Zero Transactions Recorded</td></tr>
                            ) : (
                                <>
                                    {allPayments.map((p: any) => (
                                        <tr key={p.id} className="hover:bg-slate-50/50 transition-colors font-medium group">
                                            <td className="px-8 py-5 text-gray-500 font-bold">{format(new Date(p.date), 'dd MMM yyyy')}</td>
                                            <td className="px-8 py-5 font-black text-[#0A1B39] text-base">{formatCurrency(p.amount)}</td>
                                            <td className="px-8 py-5">
                                                <Badge className="bg-slate-100 text-slate-600 border-0 font-bold rounded-lg uppercase text-[9px] tracking-widest">{p.method}</Badge>
                                            </td>
                                            <td className="px-8 py-5 font-mono text-xs text-gray-400 group-hover:text-gray-600 transition-colors">
                                                {p.method === 'CASH' ? 'N/A (Cash)' : (p.transaction_id || '—')}
                                            </td>
                                            <td className="px-8 py-5 text-gray-500 font-bold text-xs uppercase">{p.received_by_name || 'Dr Dentist'}</td>
                                            <td className="px-8 py-5 text-right">
                                                <div className="flex items-center justify-end gap-2 pr-1 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg bg-[#0A1B39] text-white hover:bg-slate-800 transition-all shadow-sm">
                                                        <Printer size={14} />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => { setEditingPayment(p); setIsEditOpen(true); }} className="h-8 w-8 rounded-lg bg-[#FFA500] text-white hover:bg-[#E87C00] transition-all shadow-sm">
                                                        <Edit2 size={14} />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => { if (confirm("Permanently delete this payment record? This action cannot be undone.")) onDelete(p.id) }} className="h-8 w-8 rounded-lg bg-gray-50 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all border border-gray-100">
                                                        <Trash2 size={14} />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    <tr className="bg-slate-50 font-black text-[#0A1B39] sticky bottom-0">
                                        <td className="px-8 py-6 uppercase tracking-widest text-gray-400 text-[10px]">TOTAL COLLECTED</td>
                                        <td className="px-8 py-6 text-xl tracking-tighter text-[#00A8E8]">{formatCurrency(totalPaid)}</td>
                                        <td colSpan={3}></td>
                                    </tr>
                                </>
                            )}
                        </tbody>
                    </table>
                </div>

                <DialogFooter className="p-6 bg-slate-50/50 border-t border-gray-100">
                    <Button onClick={() => onOpenChange(false)} className="h-10 px-8 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 font-black text-[11px] uppercase tracking-widest shadow-sm">
                        Close History
                    </Button>
                </DialogFooter>

                <EditPaymentDialog
                    open={isEditOpen}
                    onOpenChange={setIsEditOpen}
                    payment={editingPayment}
                    onSuccess={() => { /* Invalidation handled in mutation */ }}
                />
            </DialogContent>
        </Dialog>
    )
}

// ─── Main Payments Page ─────────────────────────────────────────────────────────
const PaymentsPage = () => {
    const today = new Date()
    const [dateFrom, setDateFrom] = useState(format(startOfMonth(today), 'yyyy-MM-dd'))
    const [dateTo, setDateTo] = useState(format(endOfMonth(today), 'yyyy-MM-dd'))
    const [methodFilter, setMethodFilter] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [isAddOpen, setIsAddOpen] = useState(false)
    const [prefillPatientId, setPrefillPatientId] = useState<number | null>(null)
    const [isHistoryOpen, setIsHistoryOpen] = useState(false)
    const [selectedHistoryPatient, setSelectedHistoryPatient] = useState<any>(null)
    const [expandedPatients, setExpandedPatients] = useState<Set<number>>(new Set())
    const queryClient = useQueryClient()

    const deletePaymentMutation = useMutation({
        mutationFn: (id: number) => api.delete(`/finances/payments/${id}/`),
        onSuccess: () => {
            toast.success('Payment deleted successfully')
            queryClient.invalidateQueries({ queryKey: ['payments'] })
        },
        onError: () => toast.error('Failed to delete payment')
    })

    const { data: payments, isLoading } = useQuery({
        queryKey: ['payments', dateFrom, dateTo, methodFilter],
        queryFn: async () => {
            const params: any = { start_date: dateFrom, end_date: dateTo }
            if (methodFilter) params.method = methodFilter
            const res = await api.get('/finances/payments/', { params })
            return res.data
        }
    })

    const allPayments: any[] = Array.isArray(payments) ? payments : (payments?.results || [])

    // Group payments by patient
    const patientGroups = useMemo(() => {
        const groups: Record<number, { patientName: string; patientId: number; payments: any[]; total: number; lastDate: string }> = {}
        allPayments.forEach(p => {
            const pid = p.patient || 0 // Use the new patient ID from serializer
            const name = p.patient_name || 'Unknown Patient'
            if (!groups[pid]) groups[pid] = { patientName: name, patientId: pid, payments: [], total: 0, lastDate: '' }
            groups[pid].payments.push(p)
            groups[pid].total += parseFloat(p.amount)
            if (!groups[pid].lastDate || p.date > groups[pid].lastDate) groups[pid].lastDate = p.date
        })
        return Object.values(groups).filter(g =>
            searchTerm === '' || g.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            `P-${String(g.patientId).padStart(5, '0')}`.includes(searchTerm)
        ).sort((a, b) => new Date(b.lastDate).getTime() - new Date(a.lastDate).getTime())
    }, [allPayments, searchTerm])

    const methodStats = useMemo(() => {
        const totals = { CASH: 0, MPESA: 0, CARD: 0, BANK: 0, INSURANCE: 0 }
        allPayments.forEach(p => {
            const m = p.method as keyof typeof totals
            if (totals[m] !== undefined) {
                totals[m] += parseFloat(p.amount)
            }
        })
        const periodTotal = Object.values(totals).reduce((a: number, b: number) => a + b, 0)
        return { ...totals, periodTotal }
    }, [allPayments])

    const togglePatient = (id: number) => {
        setExpandedPatients(prev => {
            const next = new Set(prev)
            next.has(id) ? next.delete(id) : next.add(id)
            return next
        })
    }

    const METHOD_COLORS: Record<string, string> = {
        CASH: 'bg-emerald-50 text-emerald-600 border border-emerald-100',
        MPESA: 'bg-green-50 text-green-700 border border-green-100',
        CARD: 'bg-blue-50 text-blue-600 border border-blue-100',
        BANK: 'bg-purple-50 text-purple-600 border border-purple-100',
        INSURANCE: 'bg-orange-50 text-orange-600 border border-orange-100',
    }

    const exportToCSV = () => {
        if (!allPayments.length) return;
        const headers = ["Date", "Patient", "Invoice", "Method", "Reference", "Receiver", "Amount", "Notes"];
        const rows = allPayments.map(p => [
            format(new Date(p.date), 'dd/MM/yyyy'),
            p.patient_name,
            p.invoice_number,
            p.method,
            p.transaction_id || '',
            p.received_by_name || 'Dr Dentist',
            p.amount,
            p.notes || ''
        ]);
        const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].map(e => e.join(",")).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Payments_${dateFrom}_to_${dateTo}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="space-y-1">
                    <h1 className="text-4xl font-black text-[#0A1B39] tracking-tighter uppercase">Financial Ledger</h1>
                    <div className="flex items-center gap-3">
                        <Badge className="bg-[#00A8E8]/10 text-[#00A8E8] border-0 font-black rounded-lg text-[10px] tracking-widest uppercase px-3">Dental Economics</Badge>
                        <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Transaction Audit Protocol</p>
                    </div>
                </div>
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <Button onClick={exportToCSV} variant="outline" className="flex-1 md:flex-none border-gray-100 text-[#0A1B39] font-black h-12 rounded-2xl px-6 hover:bg-slate-50 transition-all shadow-sm text-[11px] uppercase tracking-widest">
                        <Download size={16} className="mr-3" /> Export Ledger
                    </Button>
                    <Button onClick={() => { setPrefillPatientId(null); setIsAddOpen(true) }} className="flex-1 md:flex-none bg-[#0A1B39] hover:bg-[#00A8E8] text-white px-8 h-12 rounded-2xl flex items-center gap-3 shadow-xl transition-all font-black text-[11px] uppercase tracking-[.2em] active:scale-95 group">
                        <Plus size={20} className="group-hover:rotate-90 transition-transform" />
                        Record Payment
                    </Button>
                </div>
            </div>

            {/* Premium Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Cumulative Revenue', value: methodStats.periodTotal, icon: Wallet, color: 'from-blue-600 to-blue-400', shadow: 'shadow-blue-100' },
                    { label: 'Direct Cash', value: methodStats.CASH, icon: Banknote, color: 'from-emerald-600 to-emerald-400', shadow: 'shadow-emerald-100' },
                    { label: 'Digital Payments', value: methodStats.CARD + methodStats.MPESA, icon: CreditCard, color: 'from-orange-600 to-orange-400', shadow: 'shadow-orange-100' },
                    { label: 'Other / Claims', value: methodStats.BANK + methodStats.INSURANCE, icon: Receipt, color: 'from-slate-700 to-slate-500', shadow: 'shadow-slate-100' },
                ].map((s, i) => (
                    <Card key={i} className={cn("border-0 shadow-2xl rounded-[32px] overflow-hidden group hover:-translate-y-1 transition-all duration-300", s.shadow)}>
                        <CardContent className="p-8 flex items-center gap-6">
                            <div className={cn("w-16 h-16 rounded-[24px] flex items-center justify-center flex-shrink-0 bg-gradient-to-br text-white shadow-lg", s.color)}>
                                <s.icon className="w-8 h-8" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[.2em]">{s.label}</p>
                                <p className="text-2xl font-black text-[#0A1B39] tracking-tighter">{formatCurrency(s.value)}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Filter Bar */}
            <Card className="border-0 shadow-md shadow-gray-200/50 rounded-3xl">
                <CardContent className="p-6 flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3 text-sm font-black text-gray-500">
                        <span>From</span>
                        <Input type="date" className="h-10 rounded-xl border-gray-200 font-bold text-sm w-44" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                        <span>to</span>
                        <Input type="date" className="h-10 rounded-xl border-gray-200 font-bold text-sm w-44" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                    </div>
                    <select className="h-10 px-4 rounded-xl border border-gray-200 font-bold text-sm outline-none text-gray-500" value={methodFilter} onChange={e => setMethodFilter(e.target.value)}>
                        <option value="">All methods</option>
                        <option value="CASH">Cash</option>
                        <option value="MPESA">M-Pesa</option>
                        <option value="CARD">Card</option>
                        <option value="BANK">Bank Transfer</option>
                        <option value="INSURANCE">Insurance</option>
                    </select>
                    <Button onClick={() => queryClient.invalidateQueries({ queryKey: ['payments'] })} className="h-10 px-6 rounded-xl bg-[#00A8E8] text-white font-black text-[11px] uppercase tracking-widest">
                        Filter
                    </Button>
                </CardContent>
            </Card>

            {/* Patient-Grouped Payment Table */}
            <Card className="border-0 shadow-lg shadow-gray-200/50 rounded-3xl overflow-hidden">
                <div className="px-8 py-5 border-b border-gray-50 flex items-center justify-between">
                    <p className="text-sm font-black text-[#0A1B39]">
                        <span className="text-[#00A8E8]">{patientGroups.length}</span> patient(s) with payments
                    </p>
                    <div className="relative w-72">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={15} />
                        <Input placeholder="Search by name or patient number..." className="h-10 pl-10 rounded-xl border-gray-100 bg-slate-50/50 text-sm font-medium" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50/50 text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100">
                            <tr>
                                <th className="px-8 py-5">Last Payment</th>
                                <th className="px-8 py-5">Patient</th>
                                <th className="px-8 py-5">Summary</th>
                                <th className="px-8 py-5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50/50">
                            {isLoading ? (
                                <tr><td colSpan={5} className="p-20 text-center text-gray-300 font-bold uppercase tracking-widest animate-pulse">Loading ledger...</td></tr>
                            ) : patientGroups.length === 0 ? (
                                <tr><td colSpan={5} className="p-20 text-center text-gray-300 font-bold uppercase tracking-widest italic">No payment records found for this period</td></tr>
                            ) : patientGroups.map(group => {
                                const pid = group.patientId
                                const isExpanded = expandedPatients.has(pid)
                                return (
                                    <React.Fragment key={pid}>
                                        <tr className="group hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => togglePatient(pid)}>
                                            <td className="px-8 py-5 text-sm font-bold text-gray-500">
                                                {group.lastDate ? format(new Date(group.lastDate), 'dd/MM/yyyy') : '-'}
                                            </td>
                                            <td className="px-8 py-5">
                                                <div className="flex items-center gap-3">
                                                    {isExpanded ? <ChevronDown size={14} className="text-gray-400" /> : <ChevronRight size={14} className="text-gray-400" />}
                                                    <div>
                                                        <p className="font-black text-[#0A1B39]">{group.patientName}</p>
                                                        <p className="text-[10px] font-bold text-gray-400">P-{String(pid).padStart(5, '0')}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 font-black text-[#0A1B39]">
                                                <div className="flex flex-col">
                                                    <span className="text-[#00A8E8]">{formatCurrency(group.total)}</span>
                                                    <span className="text-[10px] text-gray-400 uppercase tracking-widest">{group.payments.length} transaction(s)</span>
                                                </div>
                                            </td>
                                            <td className="px-8 py-5 text-right flex items-center justify-end gap-2" onClick={e => e.stopPropagation()}>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    className="w-9 h-9 rounded-xl border border-blue-100 bg-blue-50/50 text-[#00A8E8] hover:bg-[#00A8E8] hover:text-white transition-all shadow-sm"
                                                    onClick={() => { setSelectedHistoryPatient(group); setIsHistoryOpen(true) }}
                                                >
                                                    <Eye size={16} />
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    className="w-9 h-9 rounded-xl bg-[#00A8E8] text-white hover:bg-[#0096D1] shadow-md shadow-blue-100"
                                                    onClick={() => { setPrefillPatientId(pid); setIsAddOpen(true) }}
                                                >
                                                    <Plus size={16} />
                                                </Button>
                                            </td>
                                        </tr>

                                        {/* Expanded Sub-rows */}
                                        {isExpanded && group.payments.map((p: any) => (
                                            <tr key={p.id} className="bg-blue-50/20">
                                                <td className="px-8 py-3 pl-16 text-xs text-gray-400 font-bold">
                                                    {p.date ? format(new Date(p.date), 'dd/MM/yyyy') : '-'}
                                                </td>
                                                <td className="px-8 py-3">
                                                    <span className="text-xs font-bold text-gray-500">{p.invoice_number}</span>
                                                </td>
                                                <td className="px-8 py-3 text-sm font-black text-emerald-600">+{formatCurrency(p.amount)}</td>
                                                <td className="px-8 py-3">
                                                    <span className={cn("px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest", METHOD_COLORS[p.method] || 'bg-gray-100 text-gray-500')}>
                                                        {p.method}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-3 text-xs text-gray-400 font-mono italic">
                                                    {p.method === 'CASH' ? 'N/A (Cash)' : (p.transaction_id || '-')}
                                                </td>
                                                <td className="px-8 py-3 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest">{p.received_by_name || 'Dr Dentist'}</td>
                                            </tr>
                                        ))}
                                    </React.Fragment>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>

            <PatientPaymentsDialog
                open={isHistoryOpen}
                onOpenChange={setIsHistoryOpen}
                patientId={selectedHistoryPatient?.patientId}
                patientName={selectedHistoryPatient?.patientName}
                onDelete={(id: number) => deletePaymentMutation.mutate(id)}
            />

            <AddGlobalPaymentDialog
                open={isAddOpen}
                onOpenChange={setIsAddOpen}
                prefillPatientId={prefillPatientId}
                onSuccess={() => queryClient.invalidateQueries({ queryKey: ['payments'] })}
            />
        </div>
    )
}

export default PaymentsPage

