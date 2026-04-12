import React, { useState, useEffect } from 'react';
import {
    ShieldCheck,
    Save,
    RefreshCcw,
    AlertTriangle,
    CheckCircle2,
    Building2,
    Cpu,
    Globe,
    History,
    Activity,
    Info,
    ChevronRight,
    Terminal,
    ArrowRightLeft,
    Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/api/axios';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

const ETimsConfigPage = () => {
    const queryClient = useQueryClient();
    const [isTesting, setIsTesting] = useState(false);

    // Fetch Configuration
    const { data: config, isLoading: configLoading } = useQuery({
        queryKey: ['tax-config'],
        queryFn: async () => (await api.get('finances/tax-config/')).data,
    });

    // Fetch Logs
    const { data: logs = [], isLoading: logsLoading } = useQuery({
        queryKey: ['etims-logs'],
        queryFn: async () => (await api.get('finances/etims-logs/')).data,
        refetchInterval: 5000, // Refetch logs every 5s
    });

    // Save Configuration Mutation
    const saveMutation = useMutation({
        mutationFn: (data: any) => api.patch('finances/tax-config/1/', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tax-config'] });
            toast.success("eTIMS settings updated successfully");
        },
        onError: () => toast.error("Failed to update eTIMS settings")
    });

    // Test Connection Mutation
    const testMutation = useMutation({
        mutationFn: () => api.post('finances/tax-config/test-connection/'),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['tax-config'] });
            queryClient.invalidateQueries({ queryKey: ['etims-logs'] });
            if (data.data.status === 'success') {
                toast.success("eTIMS Connection Successful");
            } else {
                toast.error("eTIMS Connection Failed");
            }
            setIsTesting(false);
        },
        onError: (err: any) => {
            queryClient.invalidateQueries({ queryKey: ['tax-config'] });
            queryClient.invalidateQueries({ queryKey: ['etims-logs'] });
            toast.error(err.response?.data?.message || "Connection Error");
            setIsTesting(false);
        }
    });

    const [formData, setFormData] = useState({
        business_name: '',
        vat_number: '',
        kra_pin: '',
        branch_id: '',
        device_serial: '',
        env_mode: 'sandbox',
        is_enabled: true
    });

    useEffect(() => {
        if (config) {
            setFormData({
                business_name: config.business_name || '',
                vat_number: config.vat_number || '',
                kra_pin: config.kra_pin || '',
                branch_id: config.branch_id || '',
                device_serial: config.device_serial || '',
                env_mode: config.env_mode || 'sandbox',
                is_enabled: config.is_enabled ?? true
            });
        }
    }, [config]);

    const handleSave = () => {
        saveMutation.mutate(formData);
    };

    const handleTest = () => {
        setIsTesting(true);
        testMutation.mutate();
    };

    if (configLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
                <div className="w-12 h-12 border-4 border-[#00A8E8]/20 border-t-[#00A8E8] rounded-full animate-spin" />
                <p className="text-gray-400 font-black uppercase tracking-widest text-[10px]">Loading eTIMS Protocol...</p>
            </div>
        );
    }

    return (
        <div className="max-w-[1200px] mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#00A8E8]/10 flex items-center justify-center text-[#00A8E8]">
                            <ShieldCheck size={24} strokeWidth={2.5} />
                        </div>
                        <h1 className="text-3xl font-black text-[#0A1B39] tracking-tight">eTIMS Tax Configuration</h1>
                    </div>
                    <p className="text-gray-500 text-sm font-medium ml-[52px]">Kenya Revenue Authority — Electronic Tax Invoice Management System</p>
                </div>

                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={handleTest}
                        disabled={isTesting}
                        className="h-12 px-6 rounded-2xl border-gray-200 bg-white text-gray-700 font-black text-[11px] uppercase tracking-widest hover:bg-gray-50 transition-all flex items-center gap-2"
                    >
                        {isTesting ? <RefreshCcw size={16} className="animate-spin" /> : <Activity size={16} />}
                        Test Connection
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={saveMutation.isPending}
                        className="h-12 px-8 rounded-2xl bg-[#00A8E8] text-white font-black text-[11px] uppercase tracking-widest hover:bg-[#0096D1] shadow-lg shadow-[#00A8E8]/20 transition-all flex items-center gap-2"
                    >
                        {saveMutation.isPending ? <RefreshCcw size={16} className="animate-spin" /> : <Save size={16} />}
                        Save Settings
                    </Button>
                </div>
            </div>

            {/* Status Alerts (Matching screenshots) */}
            <div className="space-y-3">
                {config?.cms_key_status === 'expired' && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-start gap-3 animate-in slide-in-from-top-2 duration-300">
                        <AlertTriangle className="text-rose-500 shrink-0 mt-0.5" size={18} />
                        <div className="space-y-1">
                            <p className="text-sm font-black text-rose-900">CMC Key expired — Click "Test Connection" to renew</p>
                            <p className="text-[11px] font-bold text-rose-500/70 leading-relaxed uppercase tracking-tight">Your Control Unit requires a fresh authentication handshake with KRA Servers.</p>
                        </div>
                    </div>
                )}

                {logs.length > 0 && logs[0].result_code === 'ERR' && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-start gap-3 animate-in slide-in-from-top-2 duration-300">
                        <Activity className="text-rose-500 shrink-0 mt-0.5" size={18} />
                        <div className="space-y-1">
                            <p className="text-sm font-black text-rose-900">Connection failed: {logs[0].endpoint}</p>
                            <div className="bg-white/50 p-2 rounded-lg border border-rose-100/50">
                                <code className="text-[10px] text-rose-600 font-mono break-all">{logs[0].message}</code>
                            </div>
                        </div>
                    </div>
                )}

                {config?.cms_key_status === 'valid' && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-start gap-3 animate-in slide-in-from-top-2 duration-300">
                        <CheckCircle2 className="text-emerald-500 shrink-0 mt-0.5" size={18} />
                        <div className="space-y-1">
                            <p className="text-sm font-black text-emerald-900">eTIMS Integration Active</p>
                            <p className="text-[11px] font-bold text-emerald-500/70 leading-relaxed uppercase tracking-tight">System is successfully synchronized. Last check: {config.last_connection_check ? new Date(config.last_connection_check).toLocaleString() : 'Just now'}</p>
                        </div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column - Configuration */}
                <div className="lg:col-span-2 space-y-8">
                    {/* KRA Credentials */}
                    <Card className="rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 overflow-hidden bg-white">
                        <div className="px-10 py-8 border-b border-gray-50 bg-slate-50/30 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-orange-50 flex items-center justify-center text-orange-500">
                                <Cpu size={18} strokeWidth={2.5} />
                            </div>
                            <h2 className="text-[16px] font-black text-[#0A1B39] tracking-tight uppercase">KRA Credentials</h2>
                        </div>
                        <div className="p-10 space-y-10">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-10">
                                <div className="space-y-3">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">KRA PIN <span className="text-rose-500 font-black">*</span></Label>
                                    <Input
                                        value={formData.kra_pin}
                                        onChange={(e) => setFormData({ ...formData, kra_pin: e.target.value })}
                                        placeholder="P051234567A"
                                        className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all text-lg"
                                    />
                                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest pl-1">Your clinic's KRA PIN (e.g. P051234567A)</p>
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Branch Office ID</Label>
                                    <Input
                                        value={formData.branch_id}
                                        onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
                                        placeholder="00"
                                        className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all text-lg"
                                    />
                                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest pl-1">Default "00" for main branch</p>
                                </div>
                                <div className="space-y-3 md:col-span-2">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Device Serial Number <span className="text-rose-500 font-black">*</span></Label>
                                    <Input
                                        value={formData.device_serial}
                                        onChange={(e) => setFormData({ ...formData, device_serial: e.target.value })}
                                        placeholder="TEST123456"
                                        className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all text-lg"
                                    />
                                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest pl-1">Assigned by KRA after OSCU registration</p>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Business Information */}
                    <Card className="rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 overflow-hidden bg-white">
                        <div className="px-10 py-8 border-b border-gray-50 bg-slate-50/30 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500">
                                <Building2 size={18} strokeWidth={2.5} />
                            </div>
                            <h2 className="text-[16px] font-black text-[#0A1B39] tracking-tight uppercase">Business Information</h2>
                        </div>
                        <div className="p-10 space-y-10">
                            <div className="space-y-10">
                                <div className="space-y-3">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Business Name <span className="text-rose-500 font-black">*</span></Label>
                                    <Input
                                        value={formData.business_name}
                                        onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                                        placeholder="Kenya Dental Clinic"
                                        className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">VAT Number</Label>
                                    <Input
                                        value={formData.vat_number}
                                        onChange={(e) => setFormData({ ...formData, vat_number: e.target.value })}
                                        placeholder="Optional — if VAT registered"
                                        className="h-14 rounded-2xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600 focus:ring-2 focus:ring-[#00A8E8]/10 transition-all"
                                    />
                                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest pl-1">Leave empty if not VAT registered</p>
                                </div>
                            </div>
                        </div>
                    </Card>
                </div>

                {/* Right Column - Integration Settings & Logs */}
                <div className="space-y-8">
                    {/* Integration Settings */}
                    <Card className="rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 overflow-hidden bg-white">
                        <div className="px-8 py-6 border-b border-gray-50 bg-slate-50/30 flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-purple-500">
                                <Globe size={18} strokeWidth={2.5} />
                            </div>
                            <h2 className="text-[14px] font-black text-[#0A1B39] tracking-tight uppercase">Integration</h2>
                        </div>
                        <div className="p-8 space-y-8">
                            <div className="space-y-3">
                                <Label className="text-[11px] font-black uppercase text-gray-500 tracking-widest pl-1">Environment Mode</Label>
                                <Select
                                    value={formData.env_mode}
                                    onValueChange={(v) => setFormData({ ...formData, env_mode: v })}
                                >
                                    <SelectTrigger className="h-12 rounded-xl border-gray-100 bg-[#FCFDFE] font-bold text-gray-600">
                                        <SelectValue placeholder="Select mode" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="sandbox" className="font-bold">Sandbox (Testing)</SelectItem>
                                        <SelectItem value="production" className="font-bold text-rose-500 underline">Production</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest pl-1">Use Sandbox for testing, switch to Production when ready</p>
                            </div>

                            <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] border border-blue-50/50">
                                <div className="space-y-1">
                                    <p className="text-xs font-black text-slate-800">Enable eTIMS Integration</p>
                                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-tight leading-3">
                                        Invoices sent automatically to KRA
                                    </p>
                                </div>
                                <Switch
                                    checked={formData.is_enabled}
                                    onCheckedChange={(v) => setFormData({ ...formData, is_enabled: v })}
                                />
                            </div>
                        </div>
                    </Card>

                    {/* Quick Stats */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-6 rounded-[32px] bg-white shadow-xl shadow-blue-900/5 border border-gray-50 border-white/50 space-y-2">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Today's Syncs</p>
                            <p className="text-3xl font-black text-[#0A1B39]">14</p>
                        </div>
                        <div className="p-6 rounded-[32px] bg-white shadow-xl shadow-blue-900/5 border border-gray-50 border-white/50 space-y-2">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Queue Status</p>
                            <p className="text-3xl font-black text-[#00A8E8]">Idle</p>
                        </div>
                    </div>
                </div>

                {/* Full Width - Recent Activity */}
                <div className="lg:col-span-3">
                    <Card className="rounded-[40px] border-0 shadow-2xl shadow-blue-900/5 overflow-hidden bg-white">
                        <div className="px-10 py-8 border-b border-gray-50 bg-slate-50/30 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-xl bg-cyan-50 flex items-center justify-center text-cyan-500">
                                    <History size={18} strokeWidth={2.5} />
                                </div>
                                <h2 className="text-[16px] font-black text-[#0A1B39] tracking-tight uppercase">Recent API Activity</h2>
                            </div>
                            <Button variant="ghost" className="text-[10px] font-black uppercase text-[#00A8E8] tracking-widest hover:bg-blue-50">
                                Clear Logs <ChevronRight size={14} className="ml-1" />
                            </Button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-[#F8FAFC]">
                                    <tr className="text-[10px] font-black text-[#64748B] uppercase tracking-[0.4em]">
                                        <th className="px-10 py-6">Date</th>
                                        <th className="px-10 py-6">Endpoint</th>
                                        <th className="px-10 py-6">Result</th>
                                        <th className="px-10 py-6">Message</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {logsLoading ? (
                                        <tr><td colSpan={4} className="px-10 py-20 text-center text-gray-300 font-black uppercase tracking-widest animate-pulse">Scanning OSCU logs...</td></tr>
                                    ) : logs.length === 0 ? (
                                        <tr><td colSpan={4} className="px-10 py-20 text-center text-gray-300 font-black uppercase tracking-widest">No API activity detected</td></tr>
                                    ) : (
                                        logs.map((log: any) => (
                                            <tr key={log.id} className="hover:bg-gray-50 transition-colors group">
                                                <td className="px-10 py-6 text-[11px] font-bold text-gray-400 font-mono">
                                                    {log.created_display || new Date(log.created).toLocaleString()}
                                                </td>
                                                <td className="px-10 py-6">
                                                    <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-mono text-slate-600">{log.endpoint}</span>
                                                </td>
                                                <td className="px-10 py-6">
                                                    <span className={cn(
                                                        "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest",
                                                        log.result_code === '000' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-500 font-mono"
                                                    )}>
                                                        {log.result_code}
                                                    </span>
                                                </td>
                                                <td className="px-10 py-6">
                                                    <p className={cn(
                                                        "text-[11px] font-medium leading-relaxed max-w-md",
                                                        log.result_code === '000' ? "text-gray-500" : "text-rose-500 italic font-mono"
                                                    )}>
                                                        {log.message}
                                                    </p>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            </div>

            {/* Footer Help */}
            <div className="flex items-center justify-center gap-8 py-10 opacity-30">
                <div className="flex items-center gap-2">
                    <Terminal size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">V2.4 Protocol</span>
                </div>
                <div className="flex items-center gap-2">
                    <ArrowRightLeft size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">SHA-256 Symmetric encryption</span>
                </div>
                <div className="flex items-center gap-2">
                    <Check size={14} />
                    <span className="text-[10px] font-black uppercase tracking-widest">NTSA/KRA Certified module</span>
                </div>
            </div>
        </div>
    );
};

export default ETimsConfigPage;
