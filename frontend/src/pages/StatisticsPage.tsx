import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
    TrendingUp, Users, Calendar, CheckCircle, Download as ExportIcon,
    DollarSign, Activity, FileText, PieChart as PieChartIcon, Stethoscope,
    UserPlus, CreditCard as PaymentIcon, XCircle, Clock, Wallet, Ban,
    AlertTriangle, BarChart3, CheckCircle2, Loader2, Receipt, Pill,
    ArrowUpRight, Percent, Star, ThumbsDown, PhoneMissed, Timer, Hourglass,
    PlayCircle, UserCheck, ShieldCheck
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
    PieChart, Pie, Cell, AreaChart, Area, BarChart, Bar, Legend
} from 'recharts';

// ─── Helpers ───────────────────────────────────────────────────────────────
const fmtCurrency = (val: number | undefined) => {
    if (!val) return '0 Ksh';
    return new Intl.NumberFormat('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
        .format(val).replace(/,/g, ' ') + ' Ksh';
};

const fmtShort = (val: number | undefined) => {
    if (!val) return { value: '0', unit: 'Ksh' };
    return {
        value: new Intl.NumberFormat('en-KE', { minimumFractionDigits: 0 }).format(val).replace(/,/g, ' '),
        unit: 'Ksh'
    };
};

const APPT_COLORS: Record<string, string> = {
    Completed: '#10B981', Cancelled: '#EF4444', 'No-Show': '#F59E0B',
    Scheduled: '#3B82F6', Confirmed: '#8B5CF6', Arrived: '#06B6D4', 'In Progress': '#F97316',
};

const PIE_COLORS = ['#00A8E8', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

// ─── Stat Chip ─────────────────────────────────────────────────────────────
const StatChip = ({ label, value, icon: Icon, color, sub, accent }: {
    label: string; value: string | number; icon: any;
    color: string; sub?: string; accent?: string;
}) => (
    <Card className={cn('border-0 shadow-sm rounded-2xl bg-white overflow-hidden', accent)}>
        <CardContent className="p-5 flex items-center gap-4">
            <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', color)}>
                <Icon size={20} />
            </div>
            <div className="min-w-0">
                <p className="text-[22px] font-black text-[#0A1B39] leading-none truncate">{value}</p>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-1">{label}</p>
                {sub && <p className="text-[10px] text-slate-300 mt-0.5">{sub}</p>}
            </div>
        </CardContent>
    </Card>
);

// ─── Section Header ─────────────────────────────────────────────────────────
const SectionHeader = ({ icon: Icon, title, badge }: { icon: any; title: string; badge?: string }) => (
    <div className="flex items-center justify-between p-6 pb-4 border-b border-slate-50">
        <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
                <Icon size={18} />
            </div>
            <CardTitle className="text-[15px] font-black text-[#0A1B39] uppercase tracking-tight">{title}</CardTitle>
        </div>
        {badge && <Badge className="bg-[#E0F2FE] text-[#0284C7] border-0 text-[10px] font-black px-3 py-1 rounded-xl">{badge}</Badge>}
    </div>
);

// ─── Main Component ─────────────────────────────────────────────────────────
const StatisticsPage = () => {
    const [period, setPeriod] = useState('month');
    const [selectedDay, setSelectedDay] = useState(new Date().toISOString().split('T')[0]);
    const [selectedMonth, setSelectedMonth] = useState((new Date().getMonth() + 1).toString());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear().toString());
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');

    const months = [
        { value: '1', label: 'January' }, { value: '2', label: 'February' },
        { value: '3', label: 'March' }, { value: '4', label: 'April' },
        { value: '5', label: 'May' }, { value: '6', label: 'June' },
        { value: '7', label: 'July' }, { value: '8', label: 'August' },
        { value: '9', label: 'September' }, { value: '10', label: 'October' },
        { value: '11', label: 'November' }, { value: '12', label: 'December' },
    ];
    const years = Array.from({ length: 10 }, (_, i) => (new Date().getFullYear() - i).toString());

    const dateParams = useMemo(() => {
        const p: any = { period };
        if (period === 'day') { p.start_date = selectedDay; p.end_date = selectedDay; }
        else if (period === 'week') {
            const d = new Date(selectedDay); const day = d.getDay();
            const diff = d.getDate() - day + (day === 0 ? -6 : 1);
            const start = new Date(d.setDate(diff));
            const end = new Date(new Date(start).setDate(start.getDate() + 6));
            p.start_date = start.toISOString().split('T')[0];
            p.end_date = end.toISOString().split('T')[0];
        } else if (period === 'month') { p.month = selectedMonth; p.year = selectedYear; }
        else if (period === 'year') { p.year = selectedYear; }
        else if (period === 'custom') { p.start_date = customStart; p.end_date = customEnd; }
        return p;
    }, [period, selectedDay, selectedMonth, selectedYear, customStart, customEnd]);

    const { data: stats, isLoading } = useQuery({
        queryKey: ['statistics', dateParams],
        queryFn: () => api.get('core/statistics/', { params: dateParams }).then(r => r.data)
    });

    const { data: clinic } = useQuery({
        queryKey: ['clinic-settings'],
        queryFn: () => api.get('core/clinic-settings/current/').then(r => r.data)
    });

    const periodLabel = useMemo(() => {
        if (period === 'month') return `${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}`;
        if (period === 'year') return selectedYear;
        if (period === 'day') return selectedDay;
        if (period === 'week') return `Week of ${dateParams.start_date}`;
        if (period === 'custom' && customStart) return `${customStart} → ${customEnd}`;
        return '';
    }, [period, selectedMonth, selectedYear, selectedDay, dateParams, customStart, customEnd]);

    // Filter zero-count appointment types for charts
    const apptBreakdown = (stats?.charts?.appointment_breakdown || []).filter((a: any) => a.count > 0);
    const invStatus = (stats?.charts?.invoice_status || []).filter((a: any) => a.count > 0);

    if (isLoading) return (
        <div className="h-screen flex flex-col items-center justify-center gap-4 text-slate-400">
            <Loader2 size={36} className="animate-spin text-[#00A8E8]" />
            <p className="text-[11px] font-black uppercase tracking-widest">Loading Clinical Analytics...</p>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F8FAFC] space-y-8 px-6 py-8 max-w-[1700px] mx-auto">

            {/* ── HEADER ──────────────────────────────────────────────────────── */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#00A8E8] to-[#003B73] flex items-center justify-center text-white shadow-xl shadow-blue-200/40">
                        <BarChart3 size={28} />
                    </div>
                    <div>
                        <h1 className="text-[26px] font-black text-[#0A1B39] tracking-tighter leading-none">
                            {clinic?.name || 'Clinical Dashboard'}
                        </h1>
                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mt-1">
                            Statistics &amp; Analytics · {stats?.period?.label || periodLabel}
                        </p>
                    </div>
                </div>
                <Button onClick={() => window.print()} variant="outline"
                    className="h-11 px-6 rounded-xl border-slate-200 font-black text-[11px] uppercase tracking-widest gap-2 hover:bg-slate-50">
                    <ExportIcon size={16} /> Export
                </Button>
            </div>

            {/* ── FILTER PANEL ─────────────────────────────────────────────────── */}
            <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden">
                <CardContent className="p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1">
                            {['Day', 'Week', 'Month', 'Year', 'Custom'].map(p => (
                                <button key={p}
                                    onClick={() => setPeriod(p.toLowerCase())}
                                    className={cn(
                                        'px-5 py-2 rounded-xl text-[12px] font-black uppercase tracking-widest transition-all',
                                        period === p.toLowerCase()
                                            ? 'bg-white text-[#00A8E8] shadow-md'
                                            : 'text-slate-400 hover:text-slate-600'
                                    )}>
                                    {p}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 bg-[#E0F2FE] px-4 py-2 rounded-xl text-[#00A8E8]">
                            <Calendar size={15} />
                            <span className="text-[12px] font-black">{stats?.period?.label || periodLabel}</span>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-6">
                        {period === 'month' && (<>
                            <div className="flex items-center gap-2">
                                <Label className="text-[12px] font-black text-slate-400 uppercase tracking-widest">Month:</Label>
                                <select className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-[13px] font-bold text-slate-700 focus:outline-none"
                                    value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}>
                                    {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                                </select>
                            </div>
                            <div className="flex items-center gap-2">
                                <Label className="text-[12px] font-black text-slate-400 uppercase tracking-widest">Year:</Label>
                                <select className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-[13px] font-bold text-slate-700 focus:outline-none"
                                    value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
                                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </div>
                        </>)}
                        {period === 'year' && (
                            <div className="flex items-center gap-2">
                                <Label className="text-[12px] font-black text-slate-400 uppercase tracking-widest">Year:</Label>
                                <select className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-[13px] font-bold text-slate-700 focus:outline-none"
                                    value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
                                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                                </select>
                            </div>
                        )}
                        {(period === 'day' || period === 'week') && (
                            <div className="flex items-center gap-2">
                                <Label className="text-[12px] font-black text-slate-400 uppercase tracking-widest">Date:</Label>
                                <Input type="date" value={selectedDay} onChange={e => setSelectedDay(e.target.value)}
                                    className="w-44 h-10 rounded-xl border-slate-200 text-sm font-bold" />
                            </div>
                        )}
                        {period === 'custom' && (
                            <div className="flex items-center gap-3">
                                <Input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)}
                                    className="w-44 h-10 rounded-xl border-slate-200 text-sm font-bold" />
                                <span className="text-slate-300 font-black">→</span>
                                <Input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)}
                                    className="w-44 h-10 rounded-xl border-slate-200 text-sm font-bold" />
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* ── ROW 1: PRIMARY KPI CARDS ─────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
                <Card className="border-0 shadow-lg rounded-2xl bg-gradient-to-br from-[#003B73] to-[#00A8E8] text-white overflow-hidden col-span-2 md:col-span-1 lg:col-span-1">
                    <CardContent className="p-6 flex flex-col justify-between h-full min-h-[160px]">
                        <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center">
                            <DollarSign size={22} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-widest opacity-70 mb-1">Revenue</p>
                            <p className="text-[22px] font-black leading-none">{fmtCurrency(stats?.summary?.revenue)}</p>
                            <p className="text-[10px] opacity-60 mt-1">{stats?.summary?.invoice_count || 0} invoice(s)</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden border-t-4 border-emerald-400">
                    <CardContent className="p-5 flex flex-col gap-3 h-full min-h-[160px] justify-between">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                            <CheckCircle size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1">Collected</p>
                            <p className="text-[20px] font-black text-[#0A1B39] leading-none">{fmtCurrency(stats?.summary?.collected)}</p>
                            <p className="text-[10px] text-emerald-500 font-black mt-1">{stats?.summary?.collection_rate || 0}% rate</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden border-t-4 border-amber-400">
                    <CardContent className="p-5 flex flex-col gap-3 h-full min-h-[160px] justify-between">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500">
                            <Clock size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1">Pending</p>
                            <p className="text-[20px] font-black text-[#0A1B39] leading-none">{fmtCurrency(stats?.summary?.pending)}</p>
                            <p className="text-[10px] text-amber-500 font-black mt-1">Outstanding</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden border-t-4 border-cyan-400">
                    <CardContent className="p-5 flex flex-col gap-3 h-full min-h-[160px] justify-between">
                        <div className="w-10 h-10 rounded-xl bg-cyan-50 flex items-center justify-center text-cyan-500">
                            <Activity size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1">Avg Invoice</p>
                            <p className="text-[20px] font-black text-[#0A1B39] leading-none">{fmtCurrency(stats?.summary?.avg_invoice)}</p>
                            <p className="text-[10px] text-slate-400 font-bold mt-1">Per invoice</p>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden border-t-4 border-purple-400">
                    <CardContent className="p-5 flex flex-col gap-3 h-full min-h-[160px] justify-between">
                        <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-500">
                            <Stethoscope size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1">Treatments</p>
                            <p className="text-[28px] font-black text-[#0A1B39] leading-none">{stats?.summary?.treatments_performed || 0}</p>
                            <p className="text-[10px] text-slate-400 font-bold mt-1">Procedures done</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* ── ROW 2: PATIENT + OPERATIONAL CHIPS ───────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                <StatChip label="Active Patients" value={stats?.sub_stats?.active_patients || 0}
                    icon={Users} color="bg-blue-50 text-blue-500" accent="border-t-4 border-blue-100" />
                <StatChip label="New Patients" value={stats?.sub_stats?.new_patients || 0}
                    icon={UserPlus} color="bg-emerald-50 text-emerald-500" accent="border-t-4 border-emerald-100" />
                <StatChip label="Appointments" value={stats?.sub_stats?.appointments || 0}
                    icon={Calendar} color="bg-indigo-50 text-indigo-500" accent="border-t-4 border-indigo-100" />
                <StatChip label="Prescriptions" value={stats?.sub_stats?.prescriptions || 0}
                    icon={Pill} color="bg-pink-50 text-pink-500" accent="border-t-4 border-pink-100" />
                <StatChip label="Invoices Paid" value={stats?.sub_stats?.invoices_paid || 0}
                    icon={Receipt} color="bg-teal-50 text-teal-500" accent="border-t-4 border-teal-100" />
                <StatChip label="Consultations" value={stats?.summary?.consultations_completed || 0}
                    icon={ShieldCheck} color="bg-violet-50 text-violet-500" accent="border-t-4 border-violet-100" />
            </div>

            {/* ── ROW 3: APPOINTMENT STATUS BREAKDOWN ──────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                    { key: 'completed_appointments', label: 'Completed', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-200' },
                    { key: 'cancelled_appointments', label: 'Cancelled', icon: XCircle, color: 'text-rose-500', bg: 'bg-rose-50', border: 'border-rose-200' },
                    { key: 'noshow_appointments', label: 'No-Show', icon: PhoneMissed, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-200' },
                    { key: 'scheduled_appointments', label: 'Scheduled', icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50', border: 'border-blue-200' },
                    { key: 'confirmed_appointments', label: 'Confirmed', icon: CheckCircle, color: 'text-violet-500', bg: 'bg-violet-50', border: 'border-violet-200' },
                    { key: 'arrived_appointments', label: 'Arrived', icon: UserCheck, color: 'text-cyan-500', bg: 'bg-cyan-50', border: 'border-cyan-200' },
                    { key: 'inprogress_appointments', label: 'In Progress', icon: PlayCircle, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-200' },
                ].map((a, i) => (
                    <Card key={i} className={cn('border shadow-sm rounded-2xl bg-white overflow-hidden', a.border)}>
                        <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                            <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center mt-1', a.bg, a.color)}>
                                <a.icon size={18} />
                            </div>
                            <p className="text-[26px] font-black text-[#0A1B39] leading-none">
                                {stats?.sub_stats?.[a.key] || 0}
                            </p>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{a.label}</p>
                            {a.key === 'completed_appointments' && stats?.sub_stats?.completion_rate !== undefined && (
                                <Badge className="bg-emerald-100 text-emerald-700 border-0 text-[9px] font-black px-2 rounded-lg">
                                    {stats.sub_stats.completion_rate}%
                                </Badge>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* ── ROW 4: CHARTS (Revenue + Appointment Breakdown) ───────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Revenue Evolution */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white lg:col-span-2">
                    <SectionHeader icon={TrendingUp} title="Revenue Evolution" badge={periodLabel} />
                    <CardContent className="p-6 h-[320px] min-h-0 min-w-0 overflow-hidden">
                        <ResponsiveContainer width="100%" height="100%" debounce={50} minWidth={0} minHeight={0} key={stats ? 'ready' : 'loading'}>
                            <AreaChart data={stats?.charts?.revenue_evolution || []}>
                                <defs>
                                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#00A8E8" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#00A8E8" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 700 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                                <Tooltip formatter={(v: any) => [`${Number(v).toLocaleString()} Ksh`, 'Revenue']}
                                    contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: 12, fontWeight: 700 }} />
                                <Area type="monotone" dataKey="total" stroke="#00A8E8" strokeWidth={2.5}
                                    fillOpacity={1} fill="url(#revGrad)" dot={{ r: 4, fill: '#00A8E8', strokeWidth: 2, stroke: '#fff' }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Appointment Pie */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white">
                    <SectionHeader icon={PieChartIcon} title="Appointments" />
                    <CardContent className="p-6">
                        {apptBreakdown.length === 0 ? (
                            <div className="h-[260px] flex flex-col items-center justify-center gap-3 opacity-20">
                                <Calendar size={40} />
                                <p className="text-xs font-black uppercase tracking-widest">No appointment data</p>
                            </div>
                        ) : (
                            <>
                                <div className="h-[220px] min-h-0 min-w-0">
                                    <ResponsiveContainer width="100%" height="100%" debounce={50} minWidth={0} minHeight={0} key={stats ? 'ready' : 'loading'}>
                                        <PieChart>
                                            <Pie data={apptBreakdown} cx="50%" cy="50%"
                                                innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="count">
                                                {apptBreakdown.map((entry: any, i: number) => (
                                                    <Cell key={i} fill={entry.color || PIE_COLORS[i % PIE_COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip formatter={(v: any, n: any) => [v, n]}
                                                contentStyle={{ borderRadius: 12, border: 'none', fontSize: 11, fontWeight: 700 }} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2">
                                    {apptBreakdown.map((a: any, i: number) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                                style={{ backgroundColor: a.color || PIE_COLORS[i % PIE_COLORS.length] }} />
                                            <span className="text-[10px] font-black text-slate-500 uppercase truncate">{a.name}</span>
                                            <span className="text-[10px] font-black text-slate-400 ml-auto">{a.count}</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* ── ROW 5: INVOICE STATUS + CATEGORY DISTRIBUTION ────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Invoice Status */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white">
                    <SectionHeader icon={Receipt} title="Invoice Status" badge={`${stats?.sub_stats?.invoices_paid || 0} Paid`} />
                    <CardContent className="p-6 space-y-4">
                        {[
                            { key: 'invoices_paid', label: 'Paid', color: '#10B981', bg: 'bg-emerald-100' },
                            { key: 'invoices_partial', label: 'Partially Paid', color: '#F59E0B', bg: 'bg-amber-100' },
                            { key: 'invoices_unpaid', label: 'Unpaid / Pending', color: '#EF4444', bg: 'bg-rose-100' },
                        ].map(({ key, label, color, bg }) => {
                            const val = stats?.sub_stats?.[key] || 0;
                            const total = (stats?.sub_stats?.invoices_paid || 0) + (stats?.sub_stats?.invoices_partial || 0) + (stats?.sub_stats?.invoices_unpaid || 0);
                            const pct = total > 0 ? Math.round(val / total * 100) : 0;
                            return (
                                <div key={key} className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[12px] font-black text-slate-600 uppercase tracking-widest">{label}</span>
                                        <div className="flex items-center gap-3">
                                            <span className="text-[18px] font-black text-[#0A1B39]">{val}</span>
                                            <Badge className={cn('border-0 text-[10px] font-black px-2 rounded-lg', bg)} style={{ color }}>{pct}%</Badge>
                                        </div>
                                    </div>
                                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full rounded-full transition-all duration-700"
                                            style={{ width: `${pct}%`, backgroundColor: color }} />
                                    </div>
                                </div>
                            );
                        })}
                    </CardContent>
                </Card>

                {/* Category Distribution */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white">
                    <SectionHeader icon={PieChartIcon} title="Procedure Categories" />
                    <CardContent className="p-6 h-[300px] min-h-0 min-w-0 overflow-hidden">
                        {(stats?.charts?.category_distribution?.length || 0) === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center gap-3 opacity-20">
                                <Activity size={40} />
                                <p className="text-xs font-black uppercase tracking-widest">No procedure data</p>
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%" debounce={50} minWidth={0} minHeight={0} key={stats ? 'ready' : 'loading'}>
                                <BarChart data={stats?.charts?.category_distribution || []} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false}
                                        tick={{ fontSize: 10, fill: '#475569', fontWeight: 700 }} width={100} />
                                    <Tooltip contentStyle={{ borderRadius: 12, border: 'none', fontSize: 11, fontWeight: 700 }} />
                                    <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                                        {(stats?.charts?.category_distribution || []).map((_: any, i: number) => (
                                            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* ── ROW 6: TABLES GRID 2×2 ───────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-16">

                {/* Top Treatments */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden">
                    <SectionHeader icon={Stethoscope} title="Top Treatments" badge="By Revenue" />
                    <CardContent className="p-0">
                        {(stats?.tables?.top_treatments?.length || 0) === 0 ? (
                            <div className="p-10 text-center text-slate-300">
                                <Activity size={32} className="mx-auto mb-3 opacity-30" />
                                <p className="text-xs font-black uppercase tracking-widest">No procedures completed</p>
                            </div>
                        ) : (
                            <table className="w-full">
                                <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-3 text-left">Procedure</th>
                                        <th className="px-6 py-3 text-center">Count</th>
                                        <th className="px-6 py-3 text-right">Revenue</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {stats.tables.top_treatments.map((t: any, i: number) => {
                                        const amt = fmtShort(t.total);
                                        return (
                                            <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                                                        <span className="text-[13px] font-bold text-[#0A1B39] uppercase">{t.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <Badge className="bg-slate-100 text-slate-500 border-0 font-black text-[11px] rounded-lg">{t.nb}</Badge>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className="text-[14px] font-black text-[#0A1B39]">{amt.value}</span>
                                                    <span className="text-[10px] font-black text-[#00A8E8] ml-1">{amt.unit}</span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

                {/* Payments by Method */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden">
                    <SectionHeader icon={Wallet} title="Payments by Method" badge={`${stats?.tables?.payments_by_method?.length || 0} Methods`} />
                    <CardContent className="p-0">
                        {(stats?.tables?.payments_by_method?.length || 0) === 0 ? (
                            <div className="p-10 text-center text-slate-300">
                                <PaymentIcon size={32} className="mx-auto mb-3 opacity-30" />
                                <p className="text-xs font-black uppercase tracking-widest">No payments recorded</p>
                            </div>
                        ) : (
                            <table className="w-full">
                                <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-3 text-left">Method</th>
                                        <th className="px-6 py-3 text-center">Count</th>
                                        <th className="px-6 py-3 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {stats.tables.payments_by_method.map((p: any, i: number) => {
                                        const amt = fmtShort(p.total);
                                        const icon = p.method === 'CASH' ? '💵' : p.method === 'MPESA' ? '📱' : p.method === 'BANK' ? '🏦' : p.method === 'CHEQUE' ? '📄' : '💳';
                                        return (
                                            <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-xl">{icon}</span>
                                                        <span className="text-[13px] font-black text-[#0A1B39] uppercase">{p.method}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <Badge className="bg-slate-100 text-slate-500 border-0 font-black text-[11px] rounded-lg">{p.nb}</Badge>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className="text-[14px] font-black text-[#0A1B39]">{amt.value}</span>
                                                    <span className="text-[10px] font-black text-[#00A8E8] ml-1">{amt.unit}</span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

                {/* Top Patients */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden">
                    <SectionHeader icon={Users} title="Top Patients" badge="By Revenue" />
                    <CardContent className="p-0">
                        {(stats?.tables?.top_patients?.length || 0) === 0 ? (
                            <div className="p-10 text-center text-slate-300">
                                <Users size={32} className="mx-auto mb-3 opacity-30" />
                                <p className="text-xs font-black uppercase tracking-widest">No patient data</p>
                            </div>
                        ) : (
                            <table className="w-full">
                                <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-3 text-left">Patient</th>
                                        <th className="px-6 py-3 text-center">Invoices</th>
                                        <th className="px-6 py-3 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {stats.tables.top_patients.map((p: any, i: number) => {
                                        const amt = fmtShort(p.total);
                                        return (
                                            <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-[11px] font-black text-slate-500">
                                                            {p.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <p className="text-[13px] font-black text-[#0A1B39] uppercase leading-tight">{p.name}</p>
                                                            <p className="text-[10px] text-slate-400 font-bold">{p.id}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <Badge className="bg-blue-50 text-blue-500 border-0 font-black text-[11px] rounded-lg">{p.nb}</Badge>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className="text-[14px] font-black text-[#0A1B39]">{amt.value}</span>
                                                    <span className="text-[10px] font-black text-[#00A8E8] ml-1">{amt.unit}</span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

                {/* New Patients */}
                <Card className="border-0 shadow-sm rounded-2xl bg-white overflow-hidden">
                    <SectionHeader icon={UserPlus} title="New Patients" badge={`${stats?.sub_stats?.new_patients || 0} registered`} />
                    <CardContent className="p-0">
                        {(stats?.tables?.new_patients?.length || 0) === 0 ? (
                            <div className="p-10 text-center text-slate-300">
                                <UserPlus size={32} className="mx-auto mb-3 opacity-30" />
                                <p className="text-xs font-black uppercase tracking-widest">No new patients this period</p>
                            </div>
                        ) : (
                            <table className="w-full">
                                <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-3 text-left">Patient</th>
                                        <th className="px-6 py-3 text-right">Registered</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {stats.tables.new_patients.map((p: any, i: number) => (
                                        <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-[11px] font-black text-emerald-500">
                                                        {p.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <p className="text-[13px] font-black text-[#0A1B39] uppercase leading-tight">{p.name}</p>
                                                        <p className="text-[10px] text-slate-400 font-bold">{p.id}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="text-[12px] font-black text-slate-500">
                                                    {new Date(p.inscription).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

            </div>
        </div>
    );
};

export default StatisticsPage;
