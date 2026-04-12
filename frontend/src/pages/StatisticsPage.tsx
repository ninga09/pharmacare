import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    TrendingUp, Users, Calendar, CheckCircle, Search, Download as ExportIcon,
    DollarSign, Activity, FileText, PieChart as PieChartIcon, Stethoscope,
    UserPlus, CreditCard as PaymentIcon, XCircle, Clock, Wallet, Smartphone, Landmark,
    AlertTriangle, ChevronRight, BarChart3
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import api from '@/api/axios';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

const StatisticsPage = () => {
    // -------------------------------------------------------------------------
    // 1. STATE & DATA FETCHING
    // -------------------------------------------------------------------------
    const [period, setPeriod] = useState('month');
    const [selectedDay, setSelectedDay] = useState(new Date().toISOString().split('T')[0]);
    const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');

    const dateParams = useMemo(() => {
        const params: any = { period };
        if (period === 'day') {
            params.start_date = selectedDay;
            params.end_date = selectedDay;
        } else if (period === 'week') {
            const d = new Date(selectedDay);
            const day = d.getDay();
            const diff = d.getDate() - day + (day === 0 ? -6 : 1);
            const start = new Date(d.setDate(diff));
            const end = new Date(new Date(start).setDate(start.getDate() + 6));
            params.start_date = start.toISOString().split('T')[0];
            params.end_date = end.toISOString().split('T')[0];
        } else if (period === 'month') {
            params.month = selectedMonth;
            params.year = selectedYear;
        } else if (period === 'year') {
            params.year = selectedYear;
        } else if (period === 'custom') {
            params.start_date = customStart;
            params.end_date = customEnd;
        }
        return params;
    }, [period, selectedDay, selectedMonth, selectedYear, customStart, customEnd]);

    const { data: stats, isLoading } = useQuery({
        queryKey: ['statistics', dateParams],
        queryFn: async () => {
            const response = await api.get('core/statistics/', { params: dateParams });
            return response.data;
        }
    });

    const { data: clinic } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: async () => {
            const response = await api.get('core/clinic-settings/current/');
            return response.data;
        }
    });

    // -------------------------------------------------------------------------
    // 2. FORMATTERS
    // -------------------------------------------------------------------------
    const formatCurrency = (val: number | undefined) => {
        if (val === undefined || val === null) return '0 Ksh';
        return new Intl.NumberFormat('en-KE', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(val).replace(/,/g, ' ') + ' Ksh';
    };

    const formatComplexCurrency = (val: number | undefined) => {
        if (val === undefined || val === null) return { value: '0', unit: 'Ksh' };
        return {
            value: new Intl.NumberFormat('en-KE', { minimumFractionDigits: 0 }).format(val).replace(/,/g, ' '),
            unit: 'Ksh'
        };
    };

    const handlePrint = () => {
        window.print();
    };

    const COLORS = ['#00A8E8', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
    const months = [
        { value: '1', label: 'January' }, { value: '2', label: 'February' },
        { value: '3', label: 'March' }, { value: '4', label: 'April' },
        { value: '5', label: 'May' }, { value: '6', label: 'June' },
        { value: '7', label: 'July' }, { value: '8', label: 'August' },
        { value: '9', label: 'September' }, { value: '10', label: 'October' },
        { value: '11', label: 'November' }, { value: '12', label: 'December' }
    ];
    const years = Array.from({ length: 10 }, (_, i) => (new Date().getFullYear() - i).toString());

    if (isLoading) return <div className="h-screen flex items-center justify-center">Loading Analytics...</div>;

    return (
        <div className="min-h-screen bg-[#F8FAFC] space-y-6 px-8 py-6 max-w-[1600px] mx-auto border-x border-slate-100">
            {/* INJECT PRINT STYLES */}
            <style>{`
                @media print {
                    @page { margin: 1cm; }
                    .no-print { display: none !important; }
                    body { background: white !important; margin: 0; padding: 0; font-family: 'Inter', sans-serif; }
                    .min-h-screen { min-height: auto !important; height: auto !important; background: white !important; }
                    .print-header { display: flex !important; }
                    .print-footer { display: flex !important; }
                    .card { border: 1px solid #f1f5f9 !important; box-shadow: none !important; break-inside: avoid; margin-bottom: 24px; }
                    .max-w-[1600px] { max-width: 100% !important; margin: 0 !important; padding: 0 !important; border: none !important; }
                    h1, h2, h3, h4 { color: #0A1B39 !important; }
                    .print-grid { display: block !important; }
                    .recharts-responsive-container { page-break-inside: avoid; }
                }
            `}</style>

            {/* --- CLINIC PRINT HEADER (Top of First Page) --- */}
            <div className="hidden print-header flex-col w-full mb-10">
                <div className="flex items-center justify-between border-b pb-4 border-slate-100 italic text-slate-400 text-[10px]">
                    <span>{new Date().toLocaleString('en-GB', { day: 'numeric', month: 'numeric', year: '2-digit', hour: 'numeric', minute: 'numeric', hour12: true })}</span>
                    <span>Statistics - {clinic?.name || 'Cabinet Dentaire'}</span>
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-500">DD</div>
                        <div className="flex flex-col items-start leading-none">
                            <span className="font-bold text-slate-900">Dr. Dentist</span>
                            <span className="text-[8px]">Admin</span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col items-center text-center mt-6">
                    <h2 className="text-[24px] font-black text-[#0A1B39] uppercase tracking-tighter">{clinic?.name || 'SMILEFLOW CLINIC'}</h2>
                    <div className="flex gap-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">
                        <span>{clinic?.address || 'Nairobi Medical Plaza'}</span>
                        <span>•</span>
                        <span>{clinic?.phone || '+254 000 000 000'}</span>
                        <span>•</span>
                        <span>{clinic?.email || 'OFFICE@CLINIC.PRO'}</span>
                    </div>
                </div>
            </div>

            {/* --- CLINIC PRINT FOOTER --- */}
            <div className="hidden print-footer fixed bottom-0 left-0 right-0 justify-between items-center px-10 py-4 text-[10px] text-slate-300 font-medium border-t border-slate-50">
                <span>https://pharmacare.app/kenya-clinic/statistics.php</span>
                <span>Page 1/4</span>
            </div>

            {/* --- HEADER --- */}
            <div className="flex items-center justify-between no-print mb-8">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#00A8E8] flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                        <TrendingUp size={28} />
                    </div>
                    <div>
                        <h1 className="text-[22px] font-black text-[#0A1B39] tracking-tighter leading-none">{clinic?.name || 'Statistics Dashboard'}</h1>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.35em] mt-1 text-left">Clinical Intelligence</p>
                    </div>
                </div>
                <Button
                    onClick={handlePrint}
                    variant="outline"
                    className="h-10 px-5 rounded-xl border-slate-200 text-[#0A1B39] font-medium hover:bg-slate-50 gap-2 flex items-center shadow-sm"
                >
                    <ExportIcon size={16} />
                    <span className="text-[13px]">Exporter</span>
                </Button>
            </div>

            {/* --- FILTER CONTROL PANEL --- */}
            <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white">
                <CardContent className="p-6 space-y-6">
                    <div className="flex items-center justify-between">
                        <div className="flex bg-[#F1F5F9] p-1 rounded-xl">
                            {['Day', 'Week', 'Month', 'Year', 'Custom'].map((p) => (
                                <button
                                    key={p}
                                    onClick={() => setPeriod(p.toLowerCase())}
                                    className={cn(
                                        "px-6 py-2 rounded-lg text-[13px] font-medium transition-all",
                                        period === p.toLowerCase()
                                            ? "bg-white text-[#00A8E8] shadow-sm"
                                            : "text-slate-500 hover:text-slate-800"
                                    )}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>

                        {/* Visual Date Badge (blue) */}
                        <div className="flex items-center gap-2 bg-[#E0F2FE] px-4 py-2 rounded-xl text-[#00A8E8]">
                            <Calendar size={16} />
                            <span className="text-[13px] font-semibold">
                                {period === 'month' && `${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}`}
                                {period === 'year' && selectedYear}
                                {period === 'day' && selectedDay}
                                {period === 'week' && `Range: ${dateParams.start_date}...`}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-10 pt-4">
                        {period === 'month' && (
                            <>
                                <div className="flex items-center gap-2">
                                    <Label className="text-[13px] font-medium text-slate-500">Month:</Label>
                                    <select
                                        className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-800 focus:outline-none"
                                        value={selectedMonth}
                                        onChange={(e) => setSelectedMonth(e.target.value)}
                                    >
                                        {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                                    </select>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Label className="text-[13px] font-medium text-slate-500">Year :</Label>
                                    <select
                                        className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-800 focus:outline-none"
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(e.target.value)}
                                    >
                                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                </div>
                            </>
                        )}
                        {(period === 'day' || period === 'week') && (
                            <div className="flex items-center gap-2">
                                <Label className="text-[13px] font-medium text-slate-500">Date :</Label>
                                <Input type="date" value={selectedDay} onChange={(e) => setSelectedDay(e.target.value)} className="w-40 h-10 rounded-lg border-slate-200 text-sm" />
                            </div>
                        )}
                        {period === 'custom' && (
                            <div className="flex items-center gap-4">
                                <Input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="w-40 h-10 rounded-lg border-slate-200 text-sm" />
                                <span className="text-slate-400">to</span>
                                <Input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="w-40 h-10 rounded-lg border-slate-200 text-sm" />
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* --- PRIMARY DATA CARDS (Top Borders) --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Revenue */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white border-t-4 border-[#0284C7] flex flex-col h-[180px]">
                    <CardContent className="p-6 flex flex-col justify-between flex-1">
                        <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] flex items-center justify-center text-[#0284C7]">
                            <DollarSign size={20} />
                        </div>
                        <div className="mt-4">
                            <p className="text-[13px] font-medium text-slate-400 mb-1">Revenue</p>
                            <h3 className="text-[26px] font-bold text-[#0A1B39] tracking-tight">{formatCurrency(stats?.summary?.revenue)}</h3>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-[12px] mt-2">
                            <Activity size={12} />
                            <span>{stats?.summary?.treatments_performed} treatment(s)</span>
                        </div>
                    </CardContent>
                </Card>

                {/* Collected */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white border-t-4 border-[#10B981] flex flex-col h-[180px] relative">
                    {stats?.summary?.revenue > 0 && (
                        <Badge className="absolute top-4 right-4 bg-[#FEF2F2] text-[#EF4444] border-0 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {Math.round((stats.summary.collected / stats.summary.revenue) * 100)}%
                        </Badge>
                    )}
                    <CardContent className="p-6 flex flex-col justify-between flex-1">
                        <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] flex items-center justify-center text-[#10B981]">
                            <CheckCircle size={20} />
                        </div>
                        <div className="mt-4">
                            <p className="text-[13px] font-medium text-slate-400 mb-1">Collected</p>
                            <h3 className="text-[26px] font-bold text-[#0A1B39] tracking-tight">{formatCurrency(stats?.summary?.collected)}</h3>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-[12px] mt-2">
                            <PaymentIcon size={12} />
                            <span>{stats?.tables?.payments_by_method?.length || 0} payment(s)</span>
                        </div>
                    </CardContent>
                </Card>

                {/* Pending */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white border-t-4 border-[#F59E0B] flex flex-col h-[180px]">
                    <CardContent className="p-6 flex flex-col justify-between flex-1">
                        <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] flex items-center justify-center text-[#F59E0B]">
                            <Clock size={20} />
                        </div>
                        <div className="mt-4">
                            <p className="text-[13px] font-medium text-slate-400 mb-1">Pending</p>
                            <h3 className="text-[26px] font-bold text-[#0A1B39] tracking-tight">{formatCurrency(stats?.summary?.pending)}</h3>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-[12px] mt-2">
                            <AlertTriangle size={12} />
                            <span>To collect</span>
                        </div>
                    </CardContent>
                </Card>

                {/* Treatments Performed */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white border-t-4 border-[#22D3EE] flex flex-col h-[180px]">
                    <CardContent className="p-6 flex flex-col justify-between flex-1">
                        <div className="w-10 h-10 rounded-xl bg-[#CFFAFE] flex items-center justify-center text-[#22D3EE]">
                            <FileText size={20} />
                        </div>
                        <div className="mt-4">
                            <p className="text-[13px] font-medium text-slate-400 mb-1">Treatments Performed</p>
                            <h3 className="text-[28px] font-bold text-[#0A1B39] tracking-tight">{stats?.summary?.treatments_performed}</h3>
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-[12px] mt-2">
                            <TrendingUp size={12} />
                            <span>For period</span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* --- SECONDARY METRICS ROW (Small Cards) --- */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Active Patients', val: stats?.sub_stats?.active_patients, icon: Users, color: 'blue', bg: 'bg-[#EBF8FF]', text: 'text-[#3182CE]' },
                    { label: 'New Patients', val: stats?.sub_stats?.new_patients, icon: UserPlus, color: 'green', bg: 'bg-[#F0FFF4]', text: 'text-[#38A169]' },
                    { label: 'Appointments', val: stats?.sub_stats?.appointments, icon: Calendar, color: 'cyan', bg: 'bg-[#E6FFFA]', text: 'text-[#319795]' },
                    { label: 'Completed', val: stats?.sub_stats?.completed_appointments, icon: CheckCircle, color: 'amber', bg: 'bg-[#FFFBEB]', text: 'text-[#D69E2E]', accent: 'border-t-4 border-[#ECC94B]' },
                ].map((m, i) => (
                    <Card key={i} className={cn("border-0 shadow-sm rounded-xl bg-white overflow-hidden flex items-center p-6 gap-6", m.accent)}>
                        <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", m.bg, m.text)}>
                            <m.icon size={22} />
                        </div>
                        <div>
                            <p className="text-[18px] font-bold text-[#0A1B39]">{m.val || 0}</p>
                            <p className="text-[12px] font-medium text-slate-400">{m.label}</p>
                        </div>
                    </Card>
                ))}
            </div>

            {/* --- CHARTS ROW --- */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Revenue Evolution */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white">
                    <CardHeader className="p-6 pb-2">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
                                <Activity size={18} />
                            </div>
                            <CardTitle className="text-[15px] font-bold text-[#0A1B39]">Revenue Evolution</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 h-[320px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={stats?.charts?.revenue_evolution}>
                                <defs>
                                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#00A8E8" stopOpacity={0.1} />
                                        <stop offset="95%" stopColor="#00A8E8" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                                <Tooltip />
                                <Area type="monotone" dataKey="total" stroke="#00A8E8" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" dot={{ r: 4, fill: '#00A8E8' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Distribution by Category */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white">
                    <CardHeader className="p-6 pb-2">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400">
                                <PieChartIcon size={18} />
                            </div>
                            <CardTitle className="text-[15px] font-bold text-[#0A1B39]">Distribution by Category</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 h-[320px] flex flex-col items-center relative">
                        <ResponsiveContainer width="100%" height="85%">
                            <PieChart>
                                <Pie
                                    data={stats?.charts?.category_distribution}
                                    cx="50%" cy="50%"
                                    innerRadius={70} outerRadius={100}
                                    paddingAngle={5} dataKey="count"
                                >
                                    {stats?.charts?.category_distribution?.map((_entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                            <span className="text-[20px] font-bold text-[#0A1B39]">{stats?.summary?.treatments_performed || 0}</span>
                            <span className="text-[11px] font-medium text-slate-400">Treatments</span>
                        </div>
                        <div className="flex justify-center flex-wrap gap-4 px-4 overflow-hidden h-10 mt-2">
                            {stats?.charts?.category_distribution?.slice(0, 3).map((item: any, index: number) => (
                                <div key={index} className="flex items-center gap-2">
                                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                    <span className="text-[11px] font-medium text-slate-500 uppercase">{item.name}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* --- APPOINTMENT SUB-STATS (Bottom Labels) --- */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: 'Total Appts', val: stats?.sub_stats?.appointments, icon: Calendar, color: 'border-b-4 border-[#3182CE]' },
                    { label: 'Completed', val: stats?.sub_stats?.completed_appointments, icon: CheckCircle, color: 'border-b-4 border-[#38A169]' },
                    { label: 'Cancelled', val: stats?.sub_stats?.cancelled_appointments, icon: XCircle, color: 'border-b-4 border-[#E53E3E]' },
                    { label: 'No-show', val: stats?.sub_stats?.noshow_appointments, icon: Clock, color: 'border-b-4 border-[#DD6B20]' },
                ].map((a, i) => (
                    <Card key={i} className={cn("border-0 shadow-sm rounded-xl bg-white overflow-hidden p-6 relative flex flex-col items-center justify-center h-[140px]", a.color)}>
                        <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center absolute top-4">
                            <a.icon size={18} className="text-[#3182CE]" />
                        </div>
                        <div className="mt-8 text-center">
                            <h4 className="text-[24px] font-bold text-[#0A1B39]">{a.val || 0}</h4>
                            <p className="text-[13px] font-medium text-slate-400">{a.label}</p>
                        </div>
                    </Card>
                ))}
            </div>

            {/* --- TABLES MATRIX (2x2 GRID) --- */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-12">

                {/* 1. Top Treatments */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white">
                    <CardHeader className="p-6 pb-4 border-b border-slate-50 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Stethoscope size={18} className="text-slate-400" />
                            <CardTitle className="text-[15px] font-bold text-[#0A1B39]">Top Treatments</CardTitle>
                        </div>
                        <Badge className="bg-slate-50 text-slate-400 border-0 text-[11px] font-bold px-2 py-0.5 rounded-md">1</Badge>
                    </CardHeader>
                    <CardContent className="p-0">
                        <table className="w-full">
                            <thead className="bg-[#F8FAFC] text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-left">TREATMENT</th>
                                    <th className="px-6 py-4 text-center">NB</th>
                                    <th className="px-6 py-4 text-right">TOTAL</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {stats?.tables?.top_treatments?.map((t: any, i: number) => {
                                    const amount = formatComplexCurrency(t.total);
                                    return (
                                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-magenta-500 bg-[#E11D48]" />
                                                    <span className="text-[13px] font-bold text-[#0A1B39] uppercase">{t.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 text-center text-[13px] font-normal text-slate-400">{t.nb}</td>
                                            <td className="px-6 py-5 text-right">
                                                <div className="flex flex-col leading-none">
                                                    <span className="text-[15px] font-bold text-[#0A1B39]">{amount.value}</span>
                                                    <span className="text-[11px] font-bold text-[#2563EB] mt-1">{amount.unit}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                {/* 2. Payments */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white">
                    <CardHeader className="p-6 pb-4 border-b border-slate-50 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <PaymentIcon size={18} className="text-slate-400" />
                            <CardTitle className="text-[15px] font-bold text-[#0A1B39]">Payments</CardTitle>
                        </div>
                        <Badge className="bg-slate-50 text-slate-400 border-0 text-[11px] font-bold px-2 py-0.5 rounded-md">2</Badge>
                    </CardHeader>
                    <CardContent className="p-0">
                        <table className="w-full">
                            <thead className="bg-[#F8FAFC] text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-left">METHOD</th>
                                    <th className="px-6 py-4 text-center">NB</th>
                                    <th className="px-6 py-4 text-right">TOTAL</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {stats?.tables?.payments_by_method?.map((p: any, i: number) => {
                                    const amount = formatComplexCurrency(p.total);
                                    return (
                                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-5 h-5 rounded flex items-center justify-center">
                                                        {p.method === 'CASH' ? '💵' : p.method === 'MPESA' ? '📱' : '🏦'}
                                                    </div>
                                                    <span className="text-[13px] font-bold text-[#0A1B39] uppercase leading-none">{p.method}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 text-center text-[13px] font-normal text-slate-400">{p.nb}</td>
                                            <td className="px-6 py-5 text-right">
                                                <div className="flex flex-col leading-none">
                                                    <span className="text-[15px] font-bold text-[#0A1B39]">{amount.value}</span>
                                                    <span className="text-[11px] font-bold text-[#2563EB] mt-1">{amount.unit}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                {/* 3. Top Patients */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white">
                    <CardHeader className="p-6 pb-4 border-b border-slate-50 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Users size={18} className="text-slate-400" />
                            <CardTitle className="text-[15px] font-bold text-[#0A1B39]">Top Patients</CardTitle>
                        </div>
                        <Badge className="bg-[#EFF6FF] text-[#2563EB] border-0 text-[10px] font-bold px-2 py-0.5 rounded-md">CA</Badge>
                    </CardHeader>
                    <CardContent className="p-0">
                        <table className="w-full">
                            <thead className="bg-[#F8FAFC] text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-left">PATIENT</th>
                                    <th className="px-6 py-4 text-center">ACTES</th>
                                    <th className="px-6 py-4 text-right">TOTAL</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {stats?.tables?.top_patients?.map((p: any, i: number) => {
                                    const amount = formatComplexCurrency(p.total);
                                    return (
                                        <tr key={i} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-5">
                                                <div className="flex flex-col">
                                                    <span className="text-[13px] font-bold text-[#0A1B39] uppercase leading-tight">{p.name}</span>
                                                    <span className="text-[10px] font-medium text-slate-300 uppercase">{p.id}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 text-center">
                                                <span className="bg-slate-50 px-2.5 py-1 rounded-md text-[13px] font-normal text-slate-400">{p.nb}</span>
                                            </td>
                                            <td className="px-6 py-5 text-right">
                                                <div className="flex flex-col leading-none">
                                                    <span className="text-[15px] font-bold text-[#0A1B39]">{amount.value}</span>
                                                    <span className="text-[11px] font-bold text-[#2563EB] mt-1">{amount.unit}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                {/* 4. New Patients */}
                <Card className="border-0 shadow-sm rounded-2xl overflow-hidden bg-white">
                    <CardHeader className="p-6 pb-4 border-b border-slate-50 flex flex-row items-center justify-between">
                        <div className="flex items-center gap-3">
                            <UserPlus size={18} className="text-slate-400" />
                            <CardTitle className="text-[15px] font-bold text-[#0A1B39]">New Patients</CardTitle>
                        </div>
                        <Badge className="bg-slate-50 text-slate-400 border-0 text-[11px] font-bold px-2 py-0.5 rounded-md">2</Badge>
                    </CardHeader>
                    <CardContent className="p-0">
                        <table className="w-full">
                            <thead className="bg-[#F8FAFC] text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                <tr>
                                    <th className="px-6 py-4 text-left">PATIENT</th>
                                    <th className="px-6 py-4 text-right">INSCRIPTION</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {stats?.tables?.new_patients?.map((p: any, i: number) => (
                                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-5">
                                            <div className="flex flex-col">
                                                <span className="text-[13px] font-bold text-[#0A1B39] uppercase leading-tight">{p.name}</span>
                                                <span className="text-[10px] font-medium text-slate-300 uppercase">{p.id}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-right text-[13px] font-normal text-slate-400">
                                            {new Date(p.inscription).toLocaleDateString('en-GB')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

            </div>
        </div>
    );
};

export default StatisticsPage;
