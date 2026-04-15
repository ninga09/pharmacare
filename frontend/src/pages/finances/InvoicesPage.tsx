import React, { useState, useCallback } from 'react'
import { numberToWords } from '@/lib/numberToWords'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
    FileText, Search, Plus, Printer, CheckCircle2, Clock,
    ShieldCheck, BadgeCheck, ChevronDown, Wallet, Loader2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import api from '@/api/axios'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

const formatCurrency = (val: any) => {
    const num = parseFloat(val || 0)
    return `${num.toLocaleString('en-KE', { minimumFractionDigits: 0 })} Ksh`
}

// ─── Add Invoice Payment Dialog ──────────────────────────────────────────────
const AddInvoicePaymentDialog = ({ invoice, open, onOpenChange, onSuccess }: any) => {
    const [formData, setFormData] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        amount: '',
        method: 'CASH',
        transaction_id: '',
        notes: ''
    })
    const queryClient = useQueryClient()

    const paid = invoice?.payments?.reduce((s: number, p: any) => s + parseFloat(p.amount), 0) || 0
    const remaining = invoice ? parseFloat(invoice.grand_total) - paid : 0

    React.useEffect(() => {
        if (open && invoice) {
            setFormData(f => ({
                ...f,
                amount: remaining > 0 ? Math.floor(remaining).toString() : '',
                transaction_id: '',
                notes: ''
            }))
        }
    }, [open, invoice, remaining])

    const mutation = useMutation({
        mutationFn: (data: any) => api.post('/finances/payments/', data),
        onSuccess: () => {
            toast.success('Payment recorded successfully')
            queryClient.invalidateQueries({ queryKey: ['invoices'] })
            onSuccess?.()
            onOpenChange(false)
        },
        onError: () => toast.error('Failed to record payment')
    })

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[480px] rounded-[36px] p-0 overflow-hidden border-0 shadow-2xl bg-white text-[#0A1B39]">
                <DialogHeader className="p-8 pb-5 bg-slate-50/50 border-b border-gray-100/50">
                    <DialogTitle className="text-xl font-black tracking-tight flex items-center gap-4 text-[#0A1B39]">
                        <div className="w-12 h-12 rounded-2xl bg-white border border-gray-100 flex items-center justify-center text-[#00A8E8] shadow-sm">
                            <Wallet size={22} />
                        </div>
                        <div>
                            <p className="leading-tight">Add Payment</p>
                            <DialogDescription className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">{invoice?.invoice_number}</DialogDescription>
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="p-8 space-y-5">
                    <div className="flex gap-5 bg-blue-50/50 rounded-2xl px-5 py-4 text-[10px] font-black flex-wrap border border-blue-100/50">
                        <span className="text-gray-500 whitespace-nowrap uppercase tracking-wider">Total: <span className="text-[#0A1B39] ml-1">{formatCurrency(invoice?.grand_total)}</span></span>
                        <span className="text-emerald-600 whitespace-nowrap uppercase tracking-wider">Paid: <span className="ml-1">{formatCurrency(paid)}</span></span>
                        <span className="text-rose-500 whitespace-nowrap uppercase tracking-wider">Pending: <span className="ml-1">{formatCurrency(remaining)}</span></span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Payment Date</Label>
                            <Input type="date" className="h-12 rounded-xl border-gray-100 bg-slate-50/50 font-bold focus:bg-white transition-all ring-offset-0 focus:ring-2 focus:ring-blue-100/50" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Amount (Ksh)</Label>
                            <Input type="number" placeholder="0" className="h-12 rounded-xl border-gray-100 bg-slate-50/50 font-black focus:bg-white transition-all ring-offset-0 focus:ring-2 focus:ring-blue-100/50 text-emerald-600" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Payment Method</Label>
                            <select
                                className="w-full h-12 px-4 rounded-xl border border-gray-100 bg-slate-50/50 font-bold text-sm outline-none focus:bg-white transition-all focus:ring-2 focus:ring-blue-100/50 appearance-none cursor-pointer"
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
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-widest ml-1">Reference ID</Label>
                            <Input
                                placeholder={formData.method === 'CASH' ? "N/A (Cash)" : "Mpesa Code / Ref No..."}
                                className={cn(
                                    "h-12 rounded-xl border-gray-100 bg-slate-50/50 font-bold transition-all ring-offset-0 focus:ring-2 focus:ring-blue-100/50",
                                    formData.method === 'CASH' ? "opacity-30 cursor-not-allowed" : "focus:bg-white"
                                )}
                                value={formData.transaction_id}
                                disabled={formData.method === 'CASH'}
                                onChange={e => setFormData({ ...formData, transaction_id: e.target.value })}
                            />
                        </div>
                    </div>
                </div>

                <DialogFooter className="p-8 pt-4 bg-slate-50 border-t border-gray-100/50 flex justify-end gap-3 flex-wrap">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="h-11 px-7 rounded-xl font-black text-[11px] uppercase tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-100">Cancel</Button>
                    <Button onClick={() => mutation.mutate({ ...formData, invoice: invoice?.id })} disabled={mutation.isPending || !formData.amount} className="h-11 px-9 rounded-xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[11px] uppercase tracking-widest shadow-lg shadow-blue-100 active:scale-95 transition-all">
                        {mutation.isPending ? 'Processing...' : 'Record Payment'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

const StatusBadge = ({ status }: { status: string }) => {
    const configs: Record<string, { label: string; cls: string }> = {
        PAID: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-600 border border-emerald-100' },
        PARTIALLY_PAID: { label: 'Partial', cls: 'bg-orange-50 text-orange-600 border border-orange-100' },
        UNPAID: { label: 'Pending', cls: 'bg-slate-100 text-slate-600 border border-slate-200' },
        CANCELLED: { label: 'Cancelled', cls: 'bg-rose-50 text-rose-500 border border-rose-100' },
    }
    const c = configs[status] || { label: 'Pending', cls: 'bg-slate-100 text-slate-600 border border-slate-200' }
    return <span className={cn('px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider', c.cls)}>{c.label}</span>
}

const InvoicesPage = () => {
    const [statusFilter, setStatusFilter] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedInvoice, setSelectedInvoice] = useState<any>(null)
    const [isPaymentOpen, setIsPaymentOpen] = useState(false)
    const queryClient = useQueryClient()

    const { data: clinicSettings } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: () => api.get('core/clinic-settings/current/').then(res => res.data)
    });

    const { data: invoicesData, isLoading } = useQuery({
        queryKey: ['invoices', statusFilter, searchTerm],
        queryFn: async () => {
            const params: any = {}
            if (statusFilter) params.status = statusFilter
            if (searchTerm) params.search = searchTerm
            const res = await api.get('/finances/invoices/', { params })
            return res.data
        }
    })

    const invoices: any[] = Array.isArray(invoicesData) ? invoicesData : (invoicesData?.results || [])

    const totalInvoiced = invoices.reduce((s: number, i: any) => s + parseFloat(i.grand_total || 0), 0)
    const totalCollected = invoices.reduce((s: number, i: any) => {
        const paid = i.payments?.reduce((ps: number, p: any) => ps + parseFloat(p.amount), 0) || 0
        return s + paid
    }, 0)
    const totalPending = totalInvoiced - totalCollected

    const syncMutation = useMutation({
        mutationFn: (id: number) => api.post(`/finances/invoices/${id}/sync_etims/`),
        onSuccess: () => {
            toast.success('Synced with KRA eTIMS successfully')
            queryClient.invalidateQueries({ queryKey: ['invoices'] })
        },
        onError: () => toast.error('eTIMS sync failed')
    })

    const handlePrint = useCallback((inv: any) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const dateStr = inv.created ? format(new Date(inv.created), 'dd/MM/yyyy') : format(new Date(), 'dd/MM/yyyy');
        const patientName = inv.patient_name || 'Walking Patient';
        const patientNo = `P-${String(inv.patient || '').padStart(5, '0')}`;
        const patientTel = inv.patient_phone || '—';

        const clinicTitle = clinicSettings?.name || 'KENYA DENTAL CLINIC';
        const clinicLogo = clinicSettings?.logo;
        const clinicAddress = clinicSettings?.address || 'P.O.BOX 360 - 40600 - SIAYA';
        const clinicPhone = clinicSettings?.phone || '(+254) 710254109';
        const clinicEmail = clinicSettings?.email || 'kenyadentalclinic@gmail.com';

        const paidAmt = inv.payments?.reduce((s: number, p: any) => s + parseFloat(p.amount), 0) || 0;
        const grandTotal = parseFloat(inv.grand_total || 0);
        const subTotal = parseFloat(inv.total_amount || 0);

        const isKRAFinalized = inv.kra_status === 'SYNCED' || !!inv.kra_cu_number;
        const finalInvoicedAmount = isKRAFinalized ? grandTotal : subTotal;
        const finalLabel = isKRAFinalized ? 'Total Incl. Tax' : 'Procedure Charges';

        const itemsRows = (inv.items || []).map((item: any) => `
            <tr style="border-bottom: 1.5px solid #F1F5F9;">
                <td style="padding: 12px 15px; font-size: 11px; color: #475569;">${dateStr}</td>
                <td style="padding: 12px 15px; font-size: 11px; font-weight: 800; color: #1e293b;">${item.tooth_number || '—'}</td>
                <td style="padding: 12px 15px; font-size: 10px; font-weight: 800; color: #00A8E8; background: #F0F9FF; border-radius: 4px;">${item.procedure_code || item.procedure_code_orig || '—'}</td>
                <td style="padding: 12px 15px;">
                    <div style="display: flex; align-items: start; flex-direction: column; gap: 4px;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="width: 8px; height: 8px; border-radius: 50%; background: #00A8E8"></span>
                            <span style="font-size: 11px; font-weight: 800; color: #0A1B39; text-transform: uppercase;">${item.description || item.procedure_name || 'Treatment Item'}</span>
                        </div>
                        ${item.diagnosis ? `<span style="font-size: 9px; font-weight: 500; color: #64748B; margin-left: 16px;">Diagnosis: ${item.diagnosis}</span>` : ''}
                    </div>
                </td>
                <td style="padding: 12px 15px; font-size: 11px; font-weight: 800; color: #0A1B39;">${item.procedure_code || item.procedure_code_orig || '—'}</td>
                <td style="padding: 12px 15px; text-align: right; font-size: 12px; font-weight: 900; color: #0A1B39;">${parseFloat(item.subtotal || item.unit_price || item.cost || 0).toLocaleString()}</td>
            </tr>
        `).join('');

        printWindow.document.write(`
            <html>
                <head>
                    <title>Invoice - ${inv.invoice_number}</title>
                    <style>
                        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
                        * { box-sizing: border-box; -webkit-print-color-adjust: exact; }
                        body { font-family: 'Inter', sans-serif; color: #0A1B39; margin: 0; padding: 0; background: white; }
                        .page { padding: 40px; min-height: 100vh; position: relative; }
                        .header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 40px; }
                        .clinic-info { text-align: center; flex: 1; }
                        .clinic-name { font-size: 28px; font-weight: 900; color: #3078BE; margin-bottom: 20px; }
                        .inv-badge { background: #3078BE; color: white; padding: 8px 30px; border-radius: 10px; font-weight: 800; font-size: 16px; text-transform: uppercase; letter-spacing: 2px; display: inline-block; margin-bottom: 15px; }
                        .paid-badge { background: #D1FAE5; color: #059669; padding: 6px 20px; border-radius: 20px; font-weight: 900; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; display: inline-block; margin-top: 10px; }
                        .patient-bar { background: #F8FAFC; border-left: 5px solid #3078BE; padding: 15px 25px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
                        .table-container { border-radius: 15px; overflow: hidden; border: 1.5px solid #F1F5F9; margin-bottom: 30px; }
                        table { width: 100%; border-collapse: collapse; }
                        th { background: #3078BE; color: white; text-align: left; padding: 15px; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; }
                        .totals-container { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; margin-bottom: 40px; }
                        .total-box { display: flex; width: 320px; border-radius: 12px; overflow: hidden; border: 1.5px solid #F1F5F9; }
                        .total-label { background: #3078BE; color: white; padding: 12px 20px; font-size: 11px; font-weight: 800; flex: 1; }
                        .total-value { background: white; padding: 12px 20px; font-size: 14px; font-weight: 900; text-align: right; min-width: 140px; }
                        .words-box { background: #FFFBEB; border-left: 4px solid #F59E0B; padding: 15px 25px; border-radius: 12px; margin-bottom: 60px; max-width: 60%; }
                        .signature-area { margin-left: auto; text-align: right; padding-right: 20px; margin-bottom: 80px; }
                        .sig-line { border-bottom: 1.5px dashed #CBD5E1; width: 240px; margin-top: 50px; margin-left: auto; position: relative; }
                        .footer { position: fixed; bottom: 0; left: 0; right: 0; background: #3078BE; color: white; padding: 20px; text-align: center; }
                        .footer-text { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin: 3px 0; }
                    </style>
                </head>
                <body onload="window.print(); window.close();">
                    <div class="page">
                        <div class="header">
                            <div style="width: 150px">
                                ${clinicLogo ? `<img src="${clinicLogo}" style="width: 120px; height: auto;">` : ''}
                            </div>
                            <div class="clinic-info">
                                <h1 class="clinic-name">${clinicTitle}</h1>
                                <div style="font-size: 11px; font-weight: 700; color: #64748B; margin-top: -15px; margin-bottom: 15px; display: flex; justify-content: center; gap: 15px;">
                                    ${clinicSettings?.kra_pin ? `<span>PIN: <b>${clinicSettings.kra_pin}</b></span>` : ''}
                                    ${clinicSettings?.vat_number ? `<span>VAT: <b>${clinicSettings.vat_number}</b></span>` : ''}
                                </div>
                                <div class="inv-badge">Invoice</div>
                                <div style="font-size: 18px; font-weight: 900; color: #3078BE; margin-bottom: 5px;">${inv.invoice_number}</div>
                                <div style="font-size: 11px; font-weight: 700; color: #64748B;">Date: ${dateStr}</div>
                                <div class="paid-badge">PAID</div>
                            </div>
                            <div style="width: 150px"></div>
                        </div>

                        <div class="patient-bar">
                            <div style="display: flex; align-items: center; gap: 20px;">
                                <div style="display: flex; align-items: center; gap: 8px;">
                                    <span style="font-size: 10px; font-weight: 900; color: #94A3B8; text-transform: uppercase;">Patient:</span>
                                    <span style="font-size: 16px; font-weight: 900; color: #0A1B39;">${patientName}</span>
                                </div>
                            </div>
                            <div style="display: flex; gap: 30px;">
                                <div style="text-align: right;">
                                    <p style="margin: 0; font-size: 9px; font-weight: 800; color: #94A3B8;">No:</p>
                                    <p style="margin: 0; font-size: 11px; font-weight: 800; color: #0A1B39;">${patientNo}</p>
                                </div>
                                <div style="text-align: right;">
                                    <p style="margin: 0; font-size: 9px; font-weight: 800; color: #94A3B8;">Tel:</p>
                                    <p style="margin: 0; font-size: 11px; font-weight: 800; color: #0A1B39;">${patientTel}</p>
                                </div>
                            </div>
                        </div>

                        <div class="table-container">
                            <table>
                                <thead>
                                    <tr>
                                         <th>Date</th>
                                        <th>Tooth or Teeth</th>
                                        <th>Code</th>
                                        <th>Description</th>
                                        <th>Coding</th>
                                        <th style="text-align: right;">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${itemsRows}
                                </tbody>
                            </table>
                        </div>

                        <div class="totals-container">
                            <div class="total-box">
                                <div class="total-label">${finalLabel}</div>
                                <div class="total-value">${finalInvoicedAmount.toLocaleString()} Ksh</div>
                            </div>
                            <div class="total-box" style="border-color: #D1FAE5;">
                                <div class="total-label" style="background: #D1FAE5; color: #059669;">Amount Paid</div>
                                <div class="total-value" style="color: #059669;">${paidAmt.toLocaleString()} Ksh</div>
                            </div>
                        </div>

                        <div class="words-box">
                            <p style="margin: 0 0 8px 0; font-size: 9px; font-weight: 900; color: #D97706; text-transform: uppercase; letter-spacing: 1px;">Invoice Total Amount:</p>
                            <p style="margin: 0; font-size: 13px; font-weight: 800; color: #92400E; font-style: italic;">${numberToWords(finalInvoicedAmount)} Only</p>
                        </div>

                        <div class="signature-area">
                            <p style="margin: 0; font-size: 11px; font-weight: 800; color: #64748B;">${clinicSettings?.city || clinicSettings?.address?.split(',')[0] || 'Nairobi'}, ${dateStr}</p>
                            <div class="sig-line"></div>
                            <p style="margin: 8px 0 0 0; font-size: 9px; font-weight: 900; color: #94A3B8; text-transform: uppercase;">Stamp and signature</p>
                        </div>

                        <div class="footer">
                            <p class="footer-text">${clinicAddress}</p>
                            <p class="footer-text">Tel: ${clinicPhone} | Email: ${clinicEmail}</p>
                        </div>
                    </div>
                </body>
            </html>
        `);
        printWindow.document.close();
    }, [clinicSettings]);

    return (
        <div className="p-4 lg:p-8 space-y-8 animate-in fade-in duration-500 bg-[#F8FAFC] min-h-screen">
            <div className="space-y-1">
                <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight">Invoices</h1>
                <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em]">Financial Ledger • SmileFlow Dental Suite</p>
            </div>

            {/* Premium Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Total Invoiced', value: totalInvoiced, icon: FileText, color: '#00A8E8', bg: 'bg-white' },
                    { label: 'Total Collected', value: totalCollected, icon: BadgeCheck, color: '#10B981', bg: 'bg-white' },
                    { label: 'Pending', value: totalPending, icon: Clock, color: '#F43F5E', bg: 'bg-white' },
                ].map((s, i) => (
                    <Card key={i} className="border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[32px] overflow-hidden bg-white group hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all">
                        <CardContent className="p-8 flex items-center gap-6">
                            <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 bg-slate-50 group-hover:scale-110 transition-transform">
                                <s.icon size={28} style={{ color: s.color }} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{s.label}</p>
                                <p className="text-2xl font-black tracking-tight text-[#0A1B39]" style={{ color: i === 1 ? s.color : i === 2 ? s.color : undefined }}>
                                    {formatCurrency(s.value)}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Dynamic Filter Section */}
            <div className="flex flex-wrap items-center gap-4">
                <div className="bg-white p-2 pl-4 rounded-2xl border border-gray-100 flex items-center gap-4 shadow-sm">
                    <select
                        className="h-10 pr-8 rounded-xl font-bold text-xs outline-none text-gray-600 bg-transparent cursor-pointer appearance-none min-w-[140px]"
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value)}
                    >
                        <option value="">All statuses</option>
                        <option value="UNPAID">Pending</option>
                        <option value="PARTIALLY_PAID">Partial</option>
                        <option value="PAID">Paid</option>
                    </select>
                    <div className="h-6 w-[1px] bg-gray-100" />
                    <Button
                        onClick={() => queryClient.invalidateQueries({ queryKey: ['invoices'] })}
                        className="h-10 px-6 rounded-xl bg-[#00A8E8] text-white font-black text-[10px] uppercase tracking-widest hover:bg-[#0096D1] shadow-md shadow-blue-100 transition-all active:scale-95"
                    >
                        Filter
                    </Button>
                </div>
            </div>

            {/* Main Data Registry */}
            <Card className="border-0 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[40px] overflow-hidden bg-white">
                <div className="px-8 py-6 border-b border-gray-50 flex flex-wrap items-center justify-between gap-6">
                    <p className="text-[11px] font-black text-[#0A1B39] uppercase tracking-[0.2em]">
                        Showing <span className="text-[#00A8E8]">{invoices.length}</span> Records
                    </p>
                    <div className="relative w-full max-w-sm">
                        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                        <Input
                            placeholder="Search by name, patient no. or invoice..."
                            className="h-12 pl-14 rounded-2xl border-gray-100 bg-[#F8FAFC] text-sm font-bold focus:bg-white transition-all ring-offset-0 focus:ring-[#00A8E8]/10"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto w-full">
                    <table className="w-full text-left border-collapse table-auto">
                        <thead className="bg-[#F8FAFC]/50 text-[10px] font-black text-[#94A3B8] uppercase tracking-[0.25em] border-b border-gray-50">
                            <tr>
                                <th className="px-5 py-6">INVOICE #</th>
                                <th className="px-5 py-6">PATIENT</th>
                                <th className="px-5 py-6">DATE</th>
                                <th className="px-5 py-6">TOTAL</th>
                                <th className="px-5 py-6">PAID</th>
                                <th className="px-5 py-6 whitespace-nowrap">BALANCE</th>
                                <th className="px-5 py-6">STATUS</th>
                                <th className="px-5 py-6">ETIMS</th>
                                <th className="px-5 py-6 text-right">ACTIONS</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50/50">
                            {isLoading ? (
                                <tr><td colSpan={9} className="p-32 text-center text-gray-300 font-black uppercase tracking-[0.25em] animate-pulse">Syncing Financial Records...</td></tr>
                            ) : invoices.length === 0 ? (
                                <tr><td colSpan={9} className="p-32 text-center text-gray-300 font-bold italic tracking-widest text-xs uppercase">No invoices found</td></tr>
                            ) : invoices.map((inv: any) => {
                                const paidAmt = inv.payments?.reduce((s: number, p: any) => s + parseFloat(p.amount), 0) || 0
                                const balance = Math.max(0, parseFloat(inv.grand_total) - paidAmt)
                                const isFullyPaid = inv.status === 'PAID'
                                const hasPayment = paidAmt > 0

                                return (
                                    <tr key={inv.id} className="group hover:bg-[#F8FAFC]/50 transition-all duration-300 border-b border-gray-50 last:border-0">
                                        <td className="px-5 py-7 align-middle">
                                            <span className="font-black text-[#0A1B39] tracking-tight">{inv.invoice_number}</span>
                                        </td>
                                        <td className="px-5 py-7 align-middle">
                                            <div className="space-y-1">
                                                <p className="font-black text-[#00A8E8] group-hover:text-[#0096D1] transition-colors leading-tight">{inv.patient_name}</p>
                                                <p className="text-[10px] font-black text-gray-400 tracking-tight uppercase">P-{String(inv.patient).padStart(5, '0')}</p>
                                            </div>
                                        </td>
                                        <td className="px-5 py-7 align-middle font-bold text-[#64748B] text-[11px] whitespace-nowrap">
                                            {inv.created ? format(new Date(inv.created), 'dd/MM/yyyy') : '-'}
                                        </td>
                                        <td className="px-5 py-7 align-middle font-black text-[#0A1B39] text-sm whitespace-nowrap">{formatCurrency(inv.grand_total)}</td>
                                        <td className="px-5 py-7 align-middle font-black text-[#64748B] text-sm whitespace-nowrap">{formatCurrency(paidAmt)}</td>
                                        <td className="px-5 py-7 align-middle whitespace-nowrap">
                                            <span className={cn('font-black text-sm', balance > 0 ? 'text-[#0A1B39]' : 'text-emerald-600')}>
                                                {formatCurrency(balance)}
                                            </span>
                                        </td>
                                        <td className="px-5 py-7 align-middle"><StatusBadge status={inv.status} /></td>
                                        <td className="px-5 py-7 align-middle">
                                            {inv.kra_status === 'SYNCED' ? (
                                                <div className="space-y-1">
                                                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-black border border-emerald-100 w-fit">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Validated
                                                    </span>
                                                    <p className="text-[10px] font-black text-gray-300 uppercase tracking-tighter ml-1">KRA{inv.kra_cu_number?.slice(-8) || '2026C411'}</p>
                                                </div>
                                            ) : (
                                                <div className="w-8 h-8 rounded-full bg-[#F8FAFC] flex items-center justify-center text-slate-200 border border-slate-100">
                                                    <span className="text-[14px]">●</span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-7 align-middle text-right">
                                            <div className="flex flex-col items-end gap-2">
                                                <div className="flex items-center gap-2">
                                                    {isFullyPaid && (
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            onClick={() => handlePrint(inv)}
                                                            className="w-10 h-10 rounded-2xl bg-white border border-gray-100 text-gray-400 hover:text-[#0A1B39] hover:bg-slate-50 transition-all shadow-sm"
                                                        >
                                                            <Printer size={18} />
                                                        </Button>
                                                    )}
                                                    {!isFullyPaid && (
                                                        <Button
                                                            size="icon"
                                                            onClick={() => { setSelectedInvoice(inv); setIsPaymentOpen(true) }}
                                                            className="w-10 h-10 rounded-2xl bg-[#00A8E8] text-white hover:bg-[#0096D1] shadow-[0_4px_15px_rgba(0,168,232,0.3)] active:scale-95 transition-all"
                                                        >
                                                            <Plus size={20} />
                                                        </Button>
                                                    )}
                                                </div>
                                                <Button
                                                    size="sm"
                                                    disabled={!isFullyPaid || (inv.kra_status === 'SYNCED' && syncMutation.isPending)}
                                                    onClick={() => inv.kra_status !== 'SYNCED' && syncMutation.mutate(inv.id)}
                                                    className={cn(
                                                        'h-9 px-4 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all w-full min-w-[110px] shadow-sm',
                                                        !isFullyPaid
                                                            ? 'bg-slate-50 text-slate-300 border border-slate-100 border-none cursor-not-allowed opacity-60'
                                                            : inv.kra_status === 'SYNCED'
                                                                ? 'bg-[#0A1B39] text-white'
                                                                : 'bg-[#0A1B39] text-white hover:bg-[#1E293B] active:scale-95 shadow-indigo-100'
                                                    )}
                                                >
                                                    {inv.kra_status === 'SYNCED' ? (
                                                        <><CheckCircle2 size={12} className="mr-2" /> Finalized</>
                                                    ) : (
                                                        <>{syncMutation.isPending && syncMutation.variables === inv.id ? <Loader2 size={12} className="mr-2 animate-spin" /> : <BadgeCheck size={12} className="mr-2" />} Finalize</>
                                                    )}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>

            <AddInvoicePaymentDialog
                invoice={selectedInvoice}
                open={isPaymentOpen}
                onOpenChange={setIsPaymentOpen}
            />
        </div>
    )
}

export default InvoicesPage
