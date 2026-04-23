import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    DollarSign, TrendingUp, TrendingDown, Wallet, Plus,
    Filter, Download, Search, CheckCircle2, AlertCircle,
    Calendar, ChevronLeft, ChevronRight, MoreVertical,
    ArrowUpRight, ArrowDownRight, Printer, PieChart,
    Banknote, CreditCard, Building2, UserCircle, History,
    LayoutGrid, List as ListIcon, MapPin, Phone, Mail,
    Edit3, Trash2, ArrowRight
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
    Select, SelectContent, SelectItem,
    SelectTrigger, SelectValue
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import api from '@/api/axios';
import { toast } from 'sonner';
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, addDays, subDays } from 'date-fns';

const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-KE', {
        style: 'decimal',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(num || 0) + ' Ksh';
};

const FinancesPage = () => {
    const queryClient = useQueryClient();
    const [period, setPeriod] = useState<'all' | 'day' | 'week' | 'month' | 'year'>('day');
    const [dateRange, setDateRange] = useState({
        start: format(new Date(), 'yyyy-MM-dd'),
        end: format(new Date(), 'yyyy-MM-dd')
    });
    const [activeTab, setActiveTab] = useState<'expenses' | 'journals' | 'revenue' | 'bank'>('expenses');
    const [revenueSubTab, setRevenueSubTab] = useState<'doctor' | 'procedure'>('doctor');
    const [journalSubTab, setJournalSubTab] = useState<'balance' | 'revenue' | 'expense'>('balance');
    const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<any>(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Fetch stats
    const { data: financeStats, isLoading: isStatsLoading } = useQuery({
        queryKey: ['finance-stats', dateRange.start, dateRange.end],
        queryFn: async () => {
            const response = await api.get('finances/stats/', {
                params: {
                    ...(period !== 'all' && {
                        start_date: dateRange.start,
                        end_date: dateRange.end
                    })
                }
            });
            return response.data;
        }
    });

    // Fetch bank accounts
    const { data: bankAccounts, isLoading: isAccountsLoading } = useQuery({
        queryKey: ['bank-accounts'],
        queryFn: async () => (await api.get('finances/bank-accounts/')).data,
    });

    // Fetch bank transactions
    const { data: bankTransactions, isLoading: isBankTransactionsLoading } = useQuery({
        queryKey: ['bank-transactions', dateRange.start, dateRange.end],
        queryFn: async () => {
            const response = await api.get('finances/bank-transactions/', {
                params: {
                    ...(period !== 'all' && {
                        start_date: dateRange.start,
                        end_date: dateRange.end
                    })
                }
            });
            return response.data || [];
        }
    });

    const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
    const [isBankDepositOpen, setIsBankDepositOpen] = useState(false);
    const [selectedBankAccountId, setSelectedBankAccountId] = useState<string>('all');

    // Fetch expenses
    const { data: expenses, isLoading: isExpensesLoading } = useQuery({
        queryKey: ['expenses', dateRange.start, dateRange.end, searchTerm],
        queryFn: async () => {
            const response = await api.get('finances/expenses/', {
                params: {
                    ...(period !== 'all' && {
                        start_date: dateRange.start,
                        end_date: dateRange.end,
                    }),
                    search: searchTerm
                }
            });
            return response.data;
        }
    });

    // Fetch payments (Revenue Journal)
    const { data: payments, isLoading: isPaymentsLoading } = useQuery({
        queryKey: ['finances-payments', dateRange.start, dateRange.end, searchTerm],
        queryFn: async () => {
            const response = await api.get('finances/payments/', {
                params: {
                    ...(period !== 'all' && {
                        start_date: dateRange.start,
                        end_date: dateRange.end,
                    }),
                    search: searchTerm
                }
            });
            return response.data;
        }
    });

    const addExpenseMutation = useMutation({
        mutationFn: (data: any) => {
            if (editingExpense) {
                return api.patch(`finances/expenses/${editingExpense.id}/`, data);
            }
            return api.post('finances/expenses/', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
            queryClient.invalidateQueries({ queryKey: ['finance-stats'] });
            setIsAddExpenseOpen(false);
            setEditingExpense(null);
            toast.success(editingExpense ? 'Expense updated successfully' : 'Expense recorded successfully');
        }
    });

    const deleteExpenseMutation = useMutation({
        mutationFn: (id: number) => api.delete(`finances/expenses/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
            queryClient.invalidateQueries({ queryKey: ['finance-stats'] });
            toast.success('Expense deleted');
        },
        onError: () => toast.error('Failed to delete expense')
    });

    const handlePeriodChange = (p: 'all' | 'day' | 'week' | 'month' | 'year') => {
        setPeriod(p);
        if (p === 'all') {
            setDateRange({ start: '', end: '' });
            return;
        }
        const now = new Date();
        let start, end;

        switch (p) {
            case 'day':
                start = startOfDay(now);
                end = endOfDay(now);
                break;
            case 'week':
                start = startOfWeek(now, { weekStartsOn: 1 });
                end = endOfWeek(now, { weekStartsOn: 1 });
                break;
            case 'month':
                start = startOfMonth(now);
                end = endOfMonth(now);
                break;
            case 'year':
                start = startOfYear(now);
                end = endOfYear(now);
                break;
        }

        setDateRange({
            start: format(start, 'yyyy-MM-dd'),
            end: format(end, 'yyyy-MM-dd')
        });
    };

    const handleDateChange = (type: 'start' | 'end', val: string) => {
        setDateRange(prev => ({ ...prev, [type]: val }));
    };


    // Fetch clinic settings for branding
    const { data: clinicSettings } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: async () => (await api.get('core/clinic-settings/current/')).data,
    });

    const handleExport = () => {
        let dataToExport: any[] = [];
        let filename = `${activeTab}_export_${format(new Date(), 'yyyyMMdd')}`;
        let headers: string[] = [];

        if (activeTab === 'expenses') {
            dataToExport = Array.isArray(expenses) ? expenses : (expenses?.results || []);
            headers = ['Date', 'Category', 'Reason', 'Beneficiary', 'Method', 'Amount (Ksh)'];
            dataToExport = dataToExport.map(ex => [
                format(new Date(ex.date), 'dd/MM/yyyy'),
                ex.category.replace(/_/g, ' '),
                ex.reason,
                ex.beneficiary || '',
                ex.payment_method_display || 'Cash',
                ex.amount
            ]);
        } else if (activeTab === 'revenue') {
            if (revenueSubTab === 'doctor') {
                dataToExport = financeStats?.breakdowns?.by_doctor || [];
                headers = ['Doctor Name', 'Total Revenue (Ksh)'];
                dataToExport = dataToExport.map(dr => [dr.name, dr.amount]);
            } else {
                dataToExport = financeStats?.breakdowns?.by_procedure || [];
                headers = ['Procedure Name', 'Total Revenue (Ksh)'];
                dataToExport = dataToExport.map(pr => [pr.name, pr.amount]);
            }
        } else if (activeTab === 'journals') {
            if (journalSubTab === 'balance') {
                dataToExport = financeStats?.journal || [];
                headers = ['Date', 'Revenue (Ksh)', 'Expenses (Ksh)', 'Net Balance (Ksh)'];
                dataToExport = dataToExport.map(d => [
                    format(new Date(d.date), 'dd/MM/yyyy'),
                    d.revenue,
                    d.expenses,
                    d.balance
                ]);
            } else if (journalSubTab === 'revenue') {
                dataToExport = Array.isArray(payments) ? payments : (payments?.results || []);
                headers = ['Date', 'Patient Name', 'Method', 'Reference No', 'Received By', 'Amount (Ksh)'];
                dataToExport = dataToExport.map(p => [
                    format(new Date(p.date), 'dd/MM/yyyy'),
                    p.patient_name,
                    p.method_display,
                    p.transaction_id || '',
                    p.received_by_name || '',
                    p.amount
                ]);
            } else { // expense journal
                dataToExport = Array.isArray(expenses) ? expenses : (expenses?.results || []);
                headers = ['Date', 'Category', 'Reason', 'Beneficiary', 'Amount (Ksh)'];
                dataToExport = dataToExport.map(ex => [
                    format(new Date(ex.date), 'dd/MM/yyyy'),
                    ex.category.replace(/_/g, ' '),
                    ex.reason,
                    ex.beneficiary || '',
                    ex.amount
                ]);
            }
        } else if (activeTab === 'bank') {
            dataToExport = bankTransactions || [];
            if (selectedBankAccountId !== 'all') {
                dataToExport = dataToExport.filter((bt: any) => bt.account === Number(selectedBankAccountId));
            }
            headers = ['Transaction ID', 'Account Name', 'Bank', 'Reference', 'Date', 'Amount (Ksh)'];
            dataToExport = dataToExport.map(bt => [
                `TR-${bt.id.toString().padStart(6, '0')}`,
                bt.account_name,
                bt.bank_name,
                bt.reference || '',
                format(new Date(bt.date), 'dd/MM/yyyy'),
                bt.amount
            ]);
        }

        if (dataToExport.length === 0) {
            toast.error("No data records found to export for the selected period.");
            return;
        }

        // CSV Generation
        const csvContent = [
            headers.join(','),
            ...dataToExport.map(row => row.map((cell: any) => {
                const safeValue = String(cell).replace(/"/g, '""');
                return `"${safeValue}"`;
            }).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `${filename}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        toast.success(`Exporting ${dataToExport.length} transactions as CSV`);
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Print Only Header */}
            <div className="hidden print:flex flex-col items-center text-center pb-10 border-b-2 border-slate-800 mb-10">
                <img
                    src={clinicSettings?.logo || `https://ui-avatars.com/api/?name=${encodeURIComponent(clinicSettings?.name || 'Clinic')}&background=00A8E8&color=fff&size=120&bold=true`}
                    alt="Logo"
                    className="w-32 h-32 object-contain mb-4"
                />
                <h1 className="text-4xl font-black text-[#0A1B39] tracking-tight">{clinicSettings?.name || 'SmileFlow Clinical Management'}</h1>
                <div className="mt-2 text-slate-500 font-bold text-sm">
                    <p className="flex items-center justify-center gap-2 mb-1">
                        <MapPin size={14} className="text-[#00A8E8]" /> {clinicSettings?.address}, {clinicSettings?.city}
                    </p>
                    <p className="flex items-center justify-center gap-4">
                        <span className="flex items-center gap-1.5"><Phone size={13} className="text-[#00A8E8]" /> {clinicSettings?.phone}</span>
                        <span className="flex items-center gap-1.5"><Mail size={13} className="text-[#00A8E8]" /> {clinicSettings?.email}</span>
                    </p>
                </div>

                <div className="mt-8 py-3 px-10 bg-slate-50 rounded-2xl border border-slate-100">
                    <h2 className="text-xl font-black uppercase tracking-widest text-[#0A1B39]">
                        {activeTab === 'journals' ? `${journalSubTab} Journal` : activeTab} Report
                    </h2>
                    <p className="text-[10px] font-black text-gray-400 mt-1 uppercase tracking-[0.2em]">
                        Period: {dateRange.start && dateRange.end
                            ? `${format(new Date(dateRange.start), 'dd MMMM yyyy')} — ${format(new Date(dateRange.end), 'dd MMMM yyyy')}`
                            : 'All Time Records'}
                    </p>
                </div>
            </div>

            {/* Header Section */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white p-8 rounded-[40px] shadow-sm border border-gray-100/50 print:hidden">
                <div className="flex items-center gap-5">
                    <div className="w-14 h-14 bg-blue-50 rounded-[22px] flex items-center justify-center text-[#00A8E8] shadow-inner">
                        <DollarSign size={28} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight">Finances</h1>
                        <p className="text-[11px] font-black text-gray-400 uppercase tracking-[0.2em] mt-1">Financial Operations & Treasury</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 bg-slate-50/50 p-2 rounded-3xl border border-gray-100">
                    <div className="flex bg-white p-1 rounded-2xl shadow-sm ring-1 ring-slate-100">
                        {(['all', 'day', 'week', 'month', 'year'] as const).map((p) => (
                            <button
                                key={p}
                                onClick={() => handlePeriodChange(p)}
                                className={cn(
                                    "px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all",
                                    period === p
                                        ? "bg-[#00A8E8] text-white shadow-lg shadow-blue-100"
                                        : "text-gray-400 hover:text-gray-600"
                                )}
                            >
                                {p}
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2 px-4 py-2">
                        <Input
                            type="date"
                            className="bg-white border-slate-100 rounded-xl h-10 w-40 font-bold text-[11px] focus:ring-[#00A8E8]/20 focus:border-[#00A8E8]"
                            value={dateRange.start}
                            onChange={(e) => handleDateChange('start', e.target.value)}
                        />
                        <ChevronRight size={14} className="text-gray-300" />
                        <Input
                            type="date"
                            className="bg-white border-slate-100 rounded-xl h-10 w-40 font-bold text-[11px] focus:ring-[#00A8E8]/20 focus:border-[#00A8E8]"
                            value={dateRange.end}
                            onChange={(e) => handleDateChange('end', e.target.value)}
                        />
                    </div>

                    <Button className="h-10 px-6 rounded-xl bg-white border border-slate-100 text-[#00A8E8] font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm">
                        <Filter size={14} className="mr-2" /> Filter
                    </Button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 print:hidden">
                {[
                    { label: 'Revenue', subLabel: 'Revenue', value: financeStats?.stats?.revenue, icon: TrendingUp, color: 'text-emerald-500', barCol: 'bg-emerald-500' },
                    { label: 'Expenses', subLabel: `Expenses (${(Array.isArray(expenses) ? expenses.length : expenses?.count) || 0})`, value: financeStats?.stats?.expenses, icon: TrendingDown, color: 'text-rose-500', barCol: 'bg-rose-500' },
                    { label: 'Net Balance', subLabel: 'Net Balance (period)', value: financeStats?.stats?.net_balance, icon: Wallet, color: 'text-blue-500', barCol: 'bg-blue-500' },
                    { label: 'Cash Register', subLabel: 'Cash Register (cumulative balance)', value: financeStats?.stats?.cash_register, icon: Banknote, color: 'text-amber-500', barCol: 'bg-amber-500' },
                ].map((stat, idx) => (
                    <Card key={idx} className={cn(
                        "border-0 shadow-lg shadow-gray-200/40 rounded-[35px] group hover:scale-[1.05] transition-all duration-500 bg-white overflow-hidden border-l-[6px]",
                        stat.barCol.replace('bg-', 'border-')
                    )}>
                        <CardContent className="p-8 flex items-center gap-6">
                            <div className={cn("w-14 h-14 rounded-[22px] bg-slate-50 flex items-center justify-center transition-transform duration-500 group-hover:scale-110")}>
                                <stat.icon size={26} className={stat.color} />
                            </div>
                            <div className="flex flex-col">
                                <h3 className="text-2xl font-black text-[#0A1B39] tracking-tight leading-none mb-1">
                                    {isStatsLoading ? '---' : formatCurrency(stat.value)}
                                </h3>
                                <p className="text-[11px] font-black text-gray-400 uppercase tracking-wider">{stat.subLabel}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Content Tabs & Actions */}
            <div className="space-y-6 print:m-0">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
                    <div className="flex bg-white/50 backdrop-blur-md p-1.5 rounded-[22px] border border-white shadow-sm ring-1 ring-slate-200/20">
                        {[
                            { id: 'expenses', label: 'Expenses', icon: TrendingDown },
                            { id: 'journals', label: 'Journals', icon: History },
                            { id: 'revenue', label: 'Revenue', icon: TrendingUp },
                            { id: 'bank', label: 'Bank', icon: Building2 },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={cn(
                                    "flex items-center gap-2 px-6 py-2.5 rounded-[18px] text-[11px] font-black uppercase tracking-widest transition-all",
                                    activeTab === tab.id
                                        ? "bg-white text-[#00A8E8] shadow-md ring-1 ring-slate-100"
                                        : "text-gray-400 hover:text-gray-600"
                                )}
                            >
                                <tab.icon size={14} className={activeTab === tab.id ? "text-[#00A8E8]" : "text-gray-300"} />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {activeTab === 'revenue' && (
                        <div className="flex gap-1 bg-white/30 backdrop-blur-sm p-1 rounded-2xl w-fit border border-white">
                            <button
                                onClick={() => setRevenueSubTab('doctor')}
                                className={cn(
                                    "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                    revenueSubTab === 'doctor' ? "bg-white text-[#00A8E8] shadow-sm" : "text-gray-400 opacity-50"
                                )}
                            >
                                By Doctor
                            </button>
                            <button
                                onClick={() => setRevenueSubTab('procedure')}
                                className={cn(
                                    "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                    revenueSubTab === 'procedure' ? "bg-white text-[#00A8E8] shadow-sm" : "text-gray-400 opacity-50"
                                )}
                            >
                                By Procedure
                            </button>
                        </div>
                    )}

                    {activeTab === 'journals' && (
                        <div className="flex gap-1 bg-white/30 backdrop-blur-sm p-1 rounded-2xl w-fit border border-white">
                            {(['balance', 'revenue', 'expense'] as const).map(jTab => (
                                <button
                                    key={jTab}
                                    onClick={() => setJournalSubTab(jTab)}
                                    className={cn(
                                        "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                                        journalSubTab === jTab ? "bg-white text-[#00A8E8] shadow-sm" : "text-gray-400 opacity-50"
                                    )}
                                >
                                    {jTab === 'balance' ? 'Balance' : jTab === 'revenue' ? 'Revenue Journal' : 'Expense Journal'}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="flex items-center gap-3">
                        <Button
                            onClick={handleExport}
                            className="h-12 px-6 rounded-2xl bg-white border border-slate-200 text-slate-600 font-black text-[11px] uppercase tracking-widest hover:bg-slate-50 gap-2 transition-all shadow-sm"
                        >
                            <Download size={16} /> Export
                        </Button>
                        <Button
                            onClick={() => setIsAddExpenseOpen(true)}
                            className="h-12 px-8 rounded-2xl bg-[#00A8E8] hover:bg-[#0096D1] text-white font-black text-[11px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-100 transition-all active:scale-95"
                        >
                            <Plus size={18} /> New Expense
                        </Button>
                    </div>
                </div>

                {/* Table Section */}
                <Card className="border-0 shadow-2xl shadow-gray-200/50 rounded-[40px] overflow-hidden bg-white">
                    <CardHeader className="p-8 pb-4 border-b border-gray-50 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-1.5 h-6 bg-[#00A8E8] rounded-full" />
                            <CardTitle className="text-xl font-black text-[#0A1B39] tracking-tight">
                                {activeTab === 'expenses' ? 'Expense List' :
                                    activeTab === 'journals' && journalSubTab === 'balance' ? 'Balance: Revenue - Expenses' :
                                        activeTab === 'journals' && journalSubTab === 'revenue' ? 'Revenue Journal' :
                                            activeTab === 'journals' && journalSubTab === 'expense' ? 'Expense Journal' :
                                                activeTab === 'revenue' ? `Revenue by ${revenueSubTab.charAt(0).toUpperCase() + revenueSubTab.slice(1)}` :
                                                    activeTab.charAt(0).toUpperCase() + activeTab.slice(1) + ' Registry'}
                            </CardTitle>
                        </div>
                        {activeTab === 'revenue' && (
                            <Badge className="bg-blue-50 text-[#00A8E8] border-0 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl">
                                Total: {formatCurrency(financeStats?.stats?.revenue)}
                            </Badge>
                        )}
                        <div className="flex items-center gap-4">
                            {activeTab === 'journals' && (
                                <Button
                                    onClick={handlePrint}
                                    variant="outline"
                                    className="h-10 px-6 rounded-xl border-slate-200 text-slate-600 font-black text-[10px] uppercase tracking-widest gap-2 hover:bg-slate-50 transition-all shadow-sm"
                                >
                                    <Printer size={14} /> Print
                                </Button>
                            )}
                            <div className="relative w-72 print:hidden">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={16} />
                                <Input
                                    placeholder="Search transactions..."
                                    className="h-11 pl-11 rounded-xl border-gray-100 bg-slate-50/50 font-medium text-sm focus:bg-white transition-all shadow-inner"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        {activeTab === 'bank' && (
                            <div className="flex items-center gap-3">
                                <select
                                    className="h-10 px-4 rounded-xl border border-slate-100 text-xs font-bold text-slate-500 outline-none focus:ring-2 focus:ring-[#00A8E8]/10"
                                    value={selectedBankAccountId}
                                    onChange={(e) => setSelectedBankAccountId(e.target.value)}
                                >
                                    <option value="all">All accounts</option>
                                    {bankAccounts?.map((acc: any) => (
                                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                </select>
                                <Button onClick={() => setIsAddAccountOpen(true)} variant="outline" className="h-10 px-6 rounded-xl text-[10px] font-black uppercase tracking-widest gap-2 bg-white">
                                    <Plus size={14} /> New account
                                </Button>
                                <Button onClick={() => setIsBankDepositOpen(true)} className="h-10 px-6 rounded-xl bg-[#00A8E8] text-white text-[10px] font-black uppercase tracking-widest gap-2">
                                    <Plus size={14} /> Bank deposit
                                </Button>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className={cn("bg-slate-50/50 text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] border-b border-gray-100", activeTab === 'journals' && "print:bg-white print:border-slate-800")}>
                                    <tr>
                                        {activeTab === 'expenses' || (activeTab === 'journals' && journalSubTab === 'expense') ? (
                                            <>
                                                <th className="px-10 py-5 text-left tracking-widest uppercase">Date</th>
                                                <th className="px-10 py-5 text-left tracking-widest uppercase">Category</th>
                                                <th className="px-10 py-5 text-left tracking-widest uppercase">Reason</th>
                                                {activeTab === 'expenses' && <th className="px-10 py-5 text-left tracking-widest uppercase">Beneficiary</th>}
                                                {activeTab === 'expenses' && <th className="px-10 py-5 text-left tracking-widest uppercase">Method</th>}
                                                <th className="px-10 py-5 text-right tracking-widest uppercase">Amount</th>
                                                {activeTab === 'expenses' && <th className="px-10 py-5 text-right tracking-widest uppercase print:hidden">Actions</th>}
                                            </>
                                        ) : activeTab === 'revenue' && revenueSubTab === 'procedure' ? (
                                            <>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Procedure</th>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Category</th>
                                                <th className="px-10 py-5 text-center uppercase tracking-widest">No. Performed</th>
                                                <th className="px-10 py-5 text-right uppercase tracking-widest font-mono">Avg. Price</th>
                                                <th className="px-10 py-5 text-right uppercase tracking-widest font-mono">Total Revenue</th>
                                                <th className="px-10 py-5 text-right uppercase tracking-widest">Revenue Share</th>
                                            </>
                                        ) : (activeTab === 'revenue' && revenueSubTab === 'doctor') || (activeTab === 'journals' && journalSubTab === 'revenue') ? (
                                            <>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Date</th>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Patient</th>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Doctor</th>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Method</th>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Reference</th>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Received By</th>
                                                <th className="px-10 py-5 text-right uppercase tracking-widest">Amount</th>
                                            </>
                                        ) : activeTab === 'journals' && journalSubTab === 'balance' ? (
                                            <>
                                                <th className="px-10 py-5 text-left uppercase tracking-widest">Date</th>
                                                <th className="px-10 py-5 text-right uppercase tracking-widest">Revenue</th>
                                                <th className="px-10 py-5 text-right uppercase tracking-widest">Expenses</th>
                                                <th className="px-10 py-5 text-right uppercase tracking-widest">Daily Balance</th>
                                            </>
                                        ) : activeTab === 'bank' ? (
                                            <>
                                                <th className="px-10 py-5 text-left">ID</th>
                                                <th className="px-10 py-5 text-left">Account / Ref</th>
                                                <th className="px-10 py-5 text-center">Date</th>
                                                <th className="px-10 py-5 text-right">Amount</th>
                                                <th className="px-10 py-5 text-right print:hidden">Actions</th>
                                            </>
                                        ) : (
                                            <>
                                                <th className="px-10 py-5 text-left">Registry Item</th>
                                                <th className="px-10 py-5 text-right">Value</th>
                                            </>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50/50">
                                    {(activeTab === 'expenses' || activeTab === 'revenue' || activeTab === 'journals') && (isExpensesLoading || isStatsLoading || isPaymentsLoading) ? (
                                        <tr><td colSpan={6} className="p-20 text-center font-black text-gray-300 uppercase tracking-widest animate-pulse italic">Accessing general ledger...</td></tr>
                                    ) : activeTab === 'expenses' || (activeTab === 'journals' && journalSubTab === 'expense') ? (
                                        <>
                                            {((Array.isArray(expenses) ? expenses : expenses?.results) || []).length === 0 ? (
                                                <tr><td colSpan={7} className="p-20 text-center text-gray-300 font-extrabold uppercase tracking-[0.2em] italic text-xs">No expense records found for this period</td></tr>
                                            ) : (Array.isArray(expenses) ? expenses : expenses?.results)?.map((expense: any) => (
                                                <tr key={expense.id} className="group hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-10 py-5 text-sm font-bold text-gray-500">{format(new Date(expense.date), 'dd/MM/yyyy')}</td>
                                                    <td className="px-10 py-5">
                                                        <span className={cn(
                                                            "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest",
                                                            expense.category === 'SALARY' || expense.category === 'SALARIES' ? "bg-amber-100/50 text-amber-700" :
                                                                expense.category === 'RENT' || expense.category === 'INSURANCE' ? "bg-purple-100/50 text-purple-700" :
                                                                    expense.category === 'SUPPLIES' || expense.category === 'DENTAL_SUPPLIES' ? "bg-blue-100/50 text-blue-700" :
                                                                        expense.category === 'EQUIPMENT' || expense.category === 'MAINTENANCE' ? "bg-emerald-100/50 text-emerald-700" :
                                                                            expense.category === 'UTILITIES' || expense.category === 'COMMUNICATION' ? "bg-cyan-100/50 text-cyan-700" :
                                                                                "bg-slate-100 text-slate-500"
                                                        )}>
                                                            {expense.category.replace(/_/g, ' ')}
                                                        </span>
                                                    </td>
                                                    <td className="px-10 py-5 text-sm font-black text-[#0A1B39]">{expense.reason}</td>
                                                    {activeTab === 'expenses' && <td className="px-10 py-5 text-sm font-bold text-gray-500">{expense.beneficiary || '-'}</td>}
                                                    {activeTab === 'expenses' && <td className="px-10 py-5 text-sm font-bold text-gray-400">{expense.payment_method_display || 'Cash'}</td>}
                                                    <td className="px-10 py-5 text-right font-black text-[#0A1B39]">{formatCurrency(expense.amount)}</td>
                                                    {activeTab === 'expenses' && (
                                                        <td className="px-10 py-5 text-right print:hidden">
                                                            <div className="flex flex-col items-end gap-1.5">
                                                                <Button
                                                                    variant="outline"
                                                                    size="icon"
                                                                    onClick={() => {
                                                                        setEditingExpense(expense);
                                                                        setIsAddExpenseOpen(true);
                                                                    }}
                                                                    className="h-9 w-9 rounded-xl text-slate-500 border-slate-200 bg-white hover:bg-slate-50 transition-all"
                                                                >
                                                                    <Edit3 size={16} />
                                                                </Button>
                                                                <Button
                                                                    size="icon"
                                                                    onClick={() => {
                                                                        if (confirm('Are you sure you want to delete this expense?')) {
                                                                            deleteExpenseMutation.mutate(expense.id);
                                                                        }
                                                                    }}
                                                                    disabled={deleteExpenseMutation.isPending}
                                                                    className="h-9 w-9 rounded-xl text-white bg-rose-500 hover:bg-rose-600 transition-all shadow-md shadow-rose-100"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                            <tr className="bg-slate-50 font-black">
                                                <td className="px-10 py-6 text-sm text-[#0A1B39]" colSpan={activeTab === 'expenses' ? 5 : 3}>
                                                    {activeTab === 'expenses' ? 'Period total:' : 'Total expenses:'}
                                                </td>
                                                <td className="px-10 py-6 text-right text-[#0A1B39] text-base">{formatCurrency(financeStats?.stats?.expenses)}</td>
                                                {activeTab === 'expenses' && <td className="print:hidden"></td>}
                                            </tr>
                                        </>
                                    ) : activeTab === 'revenue' && revenueSubTab === 'procedure' ? (
                                        <>
                                            {(financeStats?.breakdowns?.by_procedure || []).length === 0 ? (
                                                <tr><td colSpan={6} className="p-20 text-center text-gray-300 font-extrabold uppercase tracking-[0.2em] italic text-xs">No procedure analytics for this period</td></tr>
                                            ) : financeStats.breakdowns.by_procedure.map((item: any, i: number) => {
                                                const share = ((item.total / (financeStats?.stats?.revenue || 1)) * 100);
                                                return (
                                                    <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                                                        <td className="px-10 py-5 text-sm font-black text-[#0A1B39] uppercase tracking-tight">{item.name}</td>
                                                        <td className="px-10 py-5 text-sm font-bold text-gray-500 uppercase tracking-tighter">{item.category}</td>
                                                        <td className="px-10 py-5 text-center text-sm font-black text-[#0A1B39] font-mono">{item.count}</td>
                                                        <td className="px-10 py-5 text-right text-sm font-bold text-gray-400 font-mono italic">{formatCurrency(item.total / item.count)}</td>
                                                        <td className="px-10 py-5 text-right text-sm font-black text-[#0A1B39] font-mono">{formatCurrency(item.total)}</td>
                                                        <td className="px-10 py-5 text-right">
                                                            <div className="flex items-center justify-end gap-3">
                                                                <div className="w-24 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                                                    <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${share}%` }} />
                                                                </div>
                                                                <span className="text-[10px] font-black text-gray-400 w-10">{share.toFixed(1)}%</span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                            <tr className="bg-slate-50 border-t-2 border-slate-100 font-black">
                                                <td className="px-10 py-6 text-sm text-[#0A1B39] uppercase tracking-widest" colSpan={4}>Consolidated Procedure Revenue</td>
                                                <td className="px-10 py-6 text-right text-[#0A1B39] font-mono text-base">{formatCurrency(financeStats?.stats?.revenue)}</td>
                                                <td className="px-10 py-6 text-right text-emerald-600 font-black text-xs">100.0%</td>
                                            </tr>
                                        </>
                                    ) : (activeTab === 'revenue' && revenueSubTab === 'doctor') || (activeTab === 'journals' && journalSubTab === 'revenue') ? (
                                        <>
                                            {((activeTab === 'revenue' ? financeStats?.breakdowns?.by_doctor : (Array.isArray(payments) ? payments : payments?.results)) || []).length === 0 ? (
                                                <tr><td colSpan={7} className="p-20 text-center text-gray-300 font-extrabold uppercase tracking-[0.2em] italic text-xs">No revenue records found for this period</td></tr>
                                            ) : (activeTab === 'revenue' ? financeStats?.breakdowns?.by_doctor : (Array.isArray(payments) ? payments : payments?.results))?.map((item: any, i: number) => (
                                                <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-10 py-5 text-sm font-bold text-gray-500">{item.date ? format(new Date(item.date), 'dd/MM/yyyy') : '-'}</td>
                                                    <td className="px-10 py-5 text-sm font-black text-[#00A8E8]">
                                                        {activeTab === 'revenue' ? (item.patient_name || item.name) : (item.patient_name || '-')}
                                                    </td>
                                                    <td className="px-10 py-5 text-sm font-bold text-slate-500">
                                                        {activeTab === 'revenue' ? (revenueSubTab === 'doctor' ? item.name : '-') : (item.doctor_name || '-')}
                                                    </td>
                                                    <td className="px-10 py-5 text-sm font-semibold text-gray-500">{item.method_display || 'Clinical'}</td>
                                                    <td className="px-10 py-5 text-sm font-bold text-gray-400">{item.transaction_id || '-'}</td>
                                                    <td className="px-10 py-5 text-sm font-semibold text-gray-500">{item.received_by_name || '-'}</td>
                                                    <td className="px-10 py-5 text-right font-black text-[#0A1B39]">{formatCurrency(item.amount)}</td>
                                                </tr>
                                            ))}
                                            <tr className="bg-slate-50 border-t-2 border-slate-100 font-black">
                                                <td className="px-10 py-6 text-sm text-[#0A1B39] uppercase tracking-widest" colSpan={6}>Total revenue</td>
                                                <td className="px-10 py-6 text-right text-[#0A1B39] font-mono text-base">{formatCurrency(financeStats?.stats?.revenue)}</td>
                                            </tr>
                                        </>
                                    ) : (activeTab === 'journals' && journalSubTab === 'balance') ? (
                                        <>
                                            {financeStats?.journal?.map((day: any) => (
                                                <tr key={day.date} className="group hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-10 py-5 text-sm font-black text-[#0A1B39] tracking-tight">{format(new Date(day.date), 'dd/MM/yyyy')}</td>
                                                    <td className="px-10 py-5 text-right text-sm font-black font-mono">
                                                        {day.revenue > 0 ? <span className="text-emerald-600">+{formatCurrency(day.revenue)}</span> : <span className="text-gray-300">-</span>}
                                                    </td>
                                                    <td className="px-10 py-5 text-right text-sm font-black font-mono">
                                                        {day.expenses > 0 ? <span className="text-rose-500">-{formatCurrency(day.expenses)}</span> : <span className="text-gray-300">-</span>}
                                                    </td>
                                                    <td className={cn(
                                                        "px-10 py-5 text-right text-sm font-black font-mono",
                                                        day.balance > 0 ? "text-blue-600" : day.balance < 0 ? "text-rose-600" : "text-[#0A1B39]"
                                                    )}>
                                                        {day.balance > 0 ? '+' : ''}{day.balance !== 0 ? formatCurrency(day.balance) : <span className="text-gray-300">-</span>}
                                                    </td>
                                                </tr>
                                            ))}
                                            <tr className="bg-slate-50 border-t-2 border-slate-100 font-black">
                                                <td className="px-10 py-6 text-sm text-[#0A1B39] uppercase tracking-widest">PERIOD TOTAL</td>
                                                <td className="px-10 py-6 text-right text-[#0A1B39] font-mono">{formatCurrency(financeStats?.stats?.revenue)}</td>
                                                <td className="px-10 py-6 text-right text-[#0A1B39] font-mono">{formatCurrency(financeStats?.stats?.expenses)}</td>
                                                <td className="px-10 py-6 text-right text-[#0A1B39] font-mono">{formatCurrency(financeStats?.stats?.net_balance)}</td>
                                            </tr>
                                        </>
                                    ) : activeTab === 'bank' ? (
                                        !bankTransactions || bankTransactions.length === 0 ? (
                                            <tr><td colSpan={6} className="p-20 text-center text-gray-300 font-bold uppercase tracking-widest text-xs italic">No bank transactions for this period</td></tr>
                                        ) : (
                                            bankTransactions.filter((bt: any) => selectedBankAccountId === 'all' || bt.account === Number(selectedBankAccountId)).map((bt: any) => (
                                                <tr key={bt.id} className="group hover:bg-slate-50/50 transition-colors">
                                                    <td className="px-10 py-5"><span className="text-sm font-black text-[#0A1B39] font-mono">#TR-{bt.id.toString().padStart(6, '0')}</span></td>
                                                    <td className="px-10 py-5">
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-black text-[#0A1B39]">{bt.account_name}</span>
                                                            <span className="text-[10px] font-bold text-gray-400">Ref: {bt.reference || 'N/A'}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-10 py-5 text-center text-xs font-bold">{format(new Date(bt.date), 'dd MMM yyyy')}</td>
                                                    <td className="px-10 py-5 text-right font-black text-emerald-600">+{formatCurrency(bt.amount)}</td>
                                                    <td className="px-10 py-5 text-right print:hidden"></td>
                                                </tr>
                                            ))
                                        )
                                    ) : (
                                        <tr><td colSpan={6} className="p-20 text-center font-black text-gray-300 uppercase tracking-widest italic">{activeTab} module data pending sync</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Bank Info Banner */}
            {activeTab === 'bank' && (
                <div className="p-6 bg-blue-50/50 border border-blue-100 rounded-[24px] flex items-start gap-4 mb-8">
                    <div className="w-10 h-10 rounded-[14px] bg-white border border-blue-100 flex items-center justify-center text-[#00A8E8]">
                        <AlertCircle size={18} />
                    </div>
                    <div>
                        <p className="text-sm font-black text-[#0A1B39]">How it works:</p>
                        <p className="text-[11px] font-bold text-gray-500 mt-1 leading-relaxed">
                            Cash Register = cumulative net balance (all revenue - all expenses).
                            A bank deposit debits the cash register (creates an expense) and credits the bank account.
                        </p>
                    </div>
                </div>
            )}

            {/* Bank Accounts Grid */}
            {activeTab === 'bank' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    {bankAccounts?.map((account: any) => (
                        <Card key={account.id} className="rounded-[30px] border-0 shadow-lg shadow-blue-900/5 bg-white group hover:scale-[1.02] transition-all">
                            <CardContent className="p-8">
                                <div className="flex justify-between items-start mb-6">
                                    <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-[#00A8E8] transition-colors">
                                        <Building2 size={24} />
                                    </div>
                                    <Badge variant="secondary" className="bg-emerald-50 text-emerald-600 border-0 text-[9px] font-black uppercase tracking-widest px-2 py-1">Active</Badge>
                                </div>
                                <h4 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-1">{account.bank_name || 'Bank Account'}</h4>
                                <p className="text-lg font-black text-[#0A1B39] tracking-tight">{account.name}</p>
                                <div className="mt-8 pt-6 border-t border-slate-50">
                                    <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest block mb-2">Available Balance</span>
                                    <p className="text-2xl font-black text-[#00A8E8]">{formatCurrency(account.balance)}</p>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Add Expense Dialog */}
            <AddExpenseDialog
                open={isAddExpenseOpen}
                onOpenChange={(v) => {
                    setIsAddExpenseOpen(v);
                    if (!v) setEditingExpense(null);
                }}
                expense={editingExpense}
                onSuccess={() => {
                    queryClient.invalidateQueries({ queryKey: ['expenses'] });
                    queryClient.invalidateQueries({ queryKey: ['finance-stats'] });
                }}
            />
            {/* Bank Side Dialogs */}
            <AddBankAccountDialog
                open={isAddAccountOpen}
                onOpenChange={setIsAddAccountOpen}
                onSuccess={() => queryClient.invalidateQueries({ queryKey: ['bank-accounts'] })}
            />
            <AddBankDepositDialog
                open={isBankDepositOpen}
                onOpenChange={setIsBankDepositOpen}
                accounts={bankAccounts || []}
                cashBalance={financeStats?.stats?.cash_register || 0}
                onSuccess={() => {
                    queryClient.invalidateQueries({ queryKey: ['bank-transactions'] });
                    queryClient.invalidateQueries({ queryKey: ['bank-accounts'] });
                    queryClient.invalidateQueries({ queryKey: ['finance-stats'] });
                    queryClient.invalidateQueries({ queryKey: ['expenses'] });
                }}
            />
        </div>
    );
};

const AddBankAccountDialog = ({ open, onOpenChange, onSuccess }: { open: boolean, onOpenChange: (v: boolean) => void, onSuccess: () => void }) => {
    const [formData, setFormData] = useState({ name: '', bank_name: '', account_number: '' });
    const mutation = useMutation({
        mutationFn: (data: any) => api.post('finances/bank-accounts/', data),
        onSuccess: () => { onSuccess(); onOpenChange(false); setFormData({ name: '', bank_name: '', account_number: '' }); toast.success("Bank account created"); }
    });
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md rounded-3xl p-8">
                <DialogHeader>
                    <DialogTitle className="text-xl font-black">New Bank Account</DialogTitle>
                    <DialogDescription className="text-xs font-bold text-gray-400">Add a new financial account for the clinic.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2"><Label>Account Name / Label</Label><Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Main Operations Account" /></div>
                    <div className="space-y-2"><Label>Bank Name</Label><Input value={formData.bank_name} onChange={e => setFormData({ ...formData, bank_name: e.target.value })} placeholder="KCB / Equity / etc." /></div>
                    <div className="space-y-2"><Label>Account Number</Label><Input value={formData.account_number} onChange={e => setFormData({ ...formData, account_number: e.target.value })} placeholder="XXXX XXXX XXXX" /></div>
                </div>
                <DialogFooter><Button onClick={() => mutation.mutate(formData)} disabled={mutation.isPending} className="w-full bg-[#00A8E8]">Create Account</Button></DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const AddBankDepositDialog = ({ open, onOpenChange, accounts, onSuccess, cashBalance }: { open: boolean, onOpenChange: (v: boolean) => void, accounts: any[], onSuccess: () => void, cashBalance: number }) => {
    const [formData, setFormData] = useState({ account: '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), reference: '', notes: '' });
    const mutation = useMutation({
        mutationFn: (data: any) => api.post('finances/bank-transactions/', data),
        onSuccess: () => {
            onSuccess();
            onOpenChange(false);
            setFormData({ account: '', amount: '', date: format(new Date(), 'yyyy-MM-dd'), reference: '', notes: '' });
            toast.success("Funds deposited to bank");
        }
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl rounded-[32px] p-0 overflow-hidden border-0 shadow-2xl">
                <DialogHeader className="p-8 pb-0 flex flex-row items-center justify-between">
                    <DialogTitle className="text-2xl font-black text-[#0A1B39]">Bank Deposit</DialogTitle>
                </DialogHeader>

                <div className="p-8 space-y-8">
                    {/* Visual Flow Header */}
                    <div className="bg-slate-50/50 rounded-3xl p-6 flex items-center justify-between gap-4 border border-slate-50">
                        <div className="flex-1 bg-[#FFFBEB] border-2 border-[#FCD34D] rounded-2xl p-4 text-center">
                            <span className="text-[10px] font-black text-[#B45309] uppercase tracking-widest block mb-2">Source</span>
                            <p className="text-lg font-black text-[#92400E] mb-1">Cash Register</p>
                            <p className="text-[11px] font-bold text-[#D97706]">Balance: {formatCurrency(cashBalance)}</p>
                        </div>

                        <ArrowRight className="text-slate-300" size={32} strokeWidth={3} />

                        <div className="flex-1 bg-[#F0FDF4] border-2 border-[#86EFAC] rounded-2xl p-4 text-center">
                            <span className="text-[10px] font-black text-[#15803D] uppercase tracking-widest block mb-2">Destination</span>
                            <p className="text-lg font-black text-[#166534] mb-1">Bank account</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label className="text-sm font-black text-[#0A1B39]">Date *</Label>
                            <Input
                                type="date"
                                className="h-12 rounded-2xl border-slate-100 font-bold"
                                value={formData.date}
                                onChange={e => setFormData({ ...formData, date: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-black text-[#0A1B39]">Amount (Ksh) *</Label>
                            <Input
                                type="number"
                                className="h-12 rounded-2xl border-slate-100 font-bold"
                                placeholder={`Max: ${cashBalance}`}
                                value={formData.amount}
                                onChange={e => setFormData({ ...formData, amount: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm font-black text-[#0A1B39]">Destination bank account *</Label>
                        <select
                            className="flex h-12 w-full rounded-2xl border border-slate-100 bg-white px-4 py-2 font-bold text-sm outline-none focus:ring-2 focus:ring-[#00A8E8]/20 transition-all"
                            value={formData.account}
                            onChange={e => setFormData({ ...formData, account: e.target.value })}
                        >
                            <option value="">-- Select account --</option>
                            {accounts.map(acc => <option key={acc.id} value={acc.id}>{acc.name} ({acc.bank_name})</option>)}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm font-black text-[#0A1B39]">Description</Label>
                        <Input
                            className="h-12 rounded-2xl border-slate-100 font-bold"
                            placeholder="e.g. Weekly revenue deposit"
                            value={formData.notes}
                            onChange={e => setFormData({ ...formData, notes: e.target.value })}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm font-black text-[#0A1B39]">Reference / Slip no.</Label>
                        <Input
                            className="h-12 rounded-2xl border-slate-100 font-bold"
                            placeholder="Enter transaction reference"
                            value={formData.reference}
                            onChange={e => setFormData({ ...formData, reference: e.target.value })}
                        />
                    </div>
                </div>

                <div className="p-8 pt-0 flex gap-4">
                    <Button
                        variant="outline"
                        className="flex-1 h-12 rounded-2xl font-black uppercase tracking-widest border-slate-200 text-slate-500 hover:bg-slate-50"
                        onClick={() => onOpenChange(false)}
                    >
                        Cancel
                    </Button>
                    <Button
                        className="flex-1 h-12 rounded-2xl font-black uppercase tracking-widest bg-[#00A8E8] hover:bg-[#0096D1] shadow-lg shadow-blue-100"
                        onClick={() => mutation.mutate(formData)}
                        disabled={mutation.isPending || !formData.account || !formData.amount}
                    >
                        Make deposit
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
};

const AddExpenseDialog = ({ open, onOpenChange, onSuccess, expense }: { open: boolean, onOpenChange: (v: boolean) => void, onSuccess: () => void, expense?: any }) => {
    const [formData, setFormData] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        amount: '',
        category: '',
        payment_method: 'CASH',
        beneficiary: '',
        reason: '',
        description: ''
    });

    useEffect(() => {
        if (expense) {
            setFormData({
                date: expense.date,
                amount: expense.amount.toString(),
                category: expense.category,
                payment_method: expense.payment_method || 'CASH',
                beneficiary: expense.beneficiary || '',
                reason: expense.reason || '',
                description: expense.description || ''
            });
        } else {
            setFormData({
                date: format(new Date(), 'yyyy-MM-dd'),
                amount: '',
                category: '',
                payment_method: 'CASH',
                beneficiary: '',
                reason: '',
                description: ''
            });
        }
    }, [expense, open]);

    const mutation = useMutation({
        mutationFn: (data: any) => {
            if (expense) {
                return api.patch(`finances/expenses/${expense.id}/`, data);
            }
            return api.post('finances/expenses/', data);
        },
        onSuccess: () => {
            onSuccess();
            onOpenChange(false);
            toast.success(expense ? 'Expense updated' : 'Expense recorded');
        },
        onError: () => toast.error('Something went wrong')
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl rounded-[32px] p-0 overflow-hidden border-0 shadow-2xl bg-white text-[#0A1B39]">
                <DialogHeader className="p-8 bg-slate-50/50 border-b border-gray-100">
                    <DialogTitle className="text-xl font-black tracking-tight flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white border border-gray-100 flex items-center justify-center text-rose-500 shadow-sm">
                            <TrendingDown size={24} />
                        </div>
                        <div className="flex flex-col">
                            <span className="leading-tight">{expense ? 'Edit Expense' : 'Record Expense'}</span>
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">
                                {expense ? `Editing #EX-${expense.id.toString().padStart(4, '0')}` : 'Clinical Disbursement'}
                            </span>
                        </div>
                    </DialogTitle>
                    <DialogDescription className="hidden">Expenses and disbursements management.</DialogDescription>
                </DialogHeader>

                <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto">
                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Disbursement Date</Label>
                            <Input type="date" className="h-12 rounded-xl border-gray-100 bg-slate-50/50 font-bold focus:bg-white transition-all shadow-sm" value={formData.date} onChange={e => setFormData({ ...formData, date: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Amount (Ksh)</Label>
                            <Input type="number" placeholder="0.00" className="h-12 rounded-xl border-gray-100 bg-slate-50/50 font-bold focus:bg-white transition-all shadow-sm" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Category</Label>
                            <select value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })} className="w-full h-12 px-4 rounded-xl border border-gray-100 bg-slate-50/50 font-bold text-[12px] uppercase tracking-wider outline-none focus:bg-white transition-all">
                                <option value="">-- Select --</option>
                                <option value="BANK_TRANSFER">Bank Transfer</option>
                                <option value="DENTAL_SUPPLIES">Dental supplies</option>
                                <option value="UTILITIES">Electricity / Water</option>
                                <option value="EQUIPMENT">Equipment</option>
                                <option value="INSURANCE">Insurance</option>
                                <option value="COMMUNICATION">Internet / Phone</option>
                                <option value="LABORATORY">Laboratory</option>
                                <option value="MAINTENANCE">Maintenance</option>
                                <option value="OFFICE_SUPPLIES">Office supplies</option>
                                <option value="RENT">Rent</option>
                                <option value="SALARIES">Salaries</option>
                                <option value="TAXES">Taxes / Duties</option>
                                <option value="TRANSPORT">Transport</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Payment Method</Label>
                            <select value={formData.payment_method} onChange={e => setFormData({ ...formData, payment_method: e.target.value })} className="w-full h-12 px-4 rounded-xl border border-gray-100 bg-slate-50/50 font-bold text-[12px] uppercase tracking-wider outline-none focus:bg-white transition-all">
                                <option value="CASH">Cash</option>
                                <option value="CHECK">Check</option>
                                <option value="TRANSFER">Bank Transfer</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Beneficiary (Recipient)</Label>
                        <Input placeholder="Recipient name..." className="h-12 rounded-xl border-gray-100 bg-slate-50/50 font-bold focus:bg-white transition-all shadow-sm" value={formData.beneficiary} onChange={e => setFormData({ ...formData, beneficiary: e.target.value })} />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase text-gray-400 tracking-[0.2em] ml-1">Engagement Reason</Label>
                        <Input placeholder="What is this expense for?" className="h-12 rounded-xl border-gray-100 bg-slate-50/50 font-bold focus:bg-white transition-all shadow-sm" value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })} />
                    </div>
                </div>

                <DialogFooter className="p-8 bg-slate-50 border-t border-gray-100 flex flex-row items-center justify-end gap-3">
                    <Button variant="ghost" onClick={() => onOpenChange(false)} className="h-12 px-8 rounded-xl font-black uppercase text-[10px] tracking-widest text-slate-400 hover:text-slate-600 transition-all">
                        Cancel
                    </Button>
                    <Button onClick={() => mutation.mutate(formData)} disabled={mutation.isPending || !formData.amount || !formData.reason || !formData.category} className="h-12 px-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-black text-[10px] uppercase tracking-widest shadow-lg shadow-rose-100 transition-all active:scale-95">
                        {mutation.isPending ? "Saving..." : (expense ? "Update Expense" : "Submit Expense")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default FinancesPage;